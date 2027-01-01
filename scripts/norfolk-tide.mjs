// node scripts/norfolk-tide.mjs --watch    local dev/preview snapshot, every 20 s
// node scripts/norfolk-tide.mjs --schedule refresh the offline timetable from HRT
// Without flags, publish just one snapshot. No server or build needs a network
// connection to start. Only the two station times ship with the game.
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { unzipSync } from 'three/addons/libs/fflate.module.js';

const root = new URL('../', import.meta.url);
const cache = new URL('var/tide/', root);
const snapshot = new URL('dist/__tide.json', root);
const day = 86400000;
const text = new TextDecoder();

// Only the scalar and length-delimited fields used by GTFS-realtime.
// Skip unknown fixed64s (including odometer), reject truncated records.
function fields(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 0;
  function uint() {
    let n = 0;
    for (let shift = 0; shift < 70 && i < bytes.length; shift += 7) {
      const v = bytes[i++];
      n += (v & 127) * 2 ** shift;
      if (v < 128) return n;
    }
    throw new Error('Bad GTFS varint');
  }
  const result = [];
  while (i < bytes.length) {
    const tag = uint(), key = tag >>> 3;
    let value;
    switch (tag & 7) {
      case 0: value = uint(); break;
      case 1: i += 8; break;
      case 2: {
        const size = uint();
        value = bytes.subarray(i, i + size);
        i += size;
        break;
      }
      case 5: value = view.getFloat32(i, true); i += 4; break;
      default: throw new Error('Bad GTFS field');
    }
    if (i > bytes.length || !key) throw new Error('Truncated GTFS message');
    result.push([key, value]);
  }
  return result;
}

const message = bytes => bytes ? Object.fromEntries(fields(bytes)) : {};
export function positions(bytes, { route, trips }) {
  const feed = fields(bytes);
  const time = message(feed.find(([key]) => key === 1)?.[1])[3];
  const vehicles = [];
  const runs = new Map(Object.keys(trips).map((id, i) => [id, i]));
  for (const [key, entity] of feed) {
    if (key !== 2) continue;
    const record = message(entity);
    if (!record[4] || record[2]) continue;
    const v = message(record[4]), trip = message(v[1]);
    const id = text.decode(trip[1]), dir = trips[id] ?? trip[6];
    if (trip[5] ? text.decode(trip[5]) !== route : trips[id] == null) continue;
    const p = message(v[2]);
    if (!Number.isFinite(p[1] + p[2]) || !(v[5] || time)) continue;
    // No vehicle identifiers, labels or unrelated feed entities leave the cache.
    vehicles.push({ run: runs.get(id), lat: p[1], lon: p[2], time: v[5] || time, dir, bearing: p[3], speed: p[5],
      stopped: v[4] === 1 });
  }
  return { time, vehicles };
}

const seconds = s => s.split(':').reduce((n, v) => 60 * n + Number(v), 0);
export function timetable(bytes) {
  const names = ['routes', 'trips', 'stop_times', 'calendar', 'calendar_dates'];
  const zip = unzipSync(bytes, { filter: f => names.some(n => f.name === n + '.txt') && f.originalSize < 64000000 });
  // The HRT stop_times file is much larger than the rail subset. Split only
  // matching rows, and read columns by name so reordering them is harmless.
  function* rows(name, keep = () => true) {
    const csv = text.decode(zip[name + '.txt']);
    const split = s => s.replace(/\r$/, '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v => v.replace(/^"|"$/g, ''));
    const lines = csv.matchAll(/[^\n]+/g);
    const header = split(lines.next().value[0]);
    for (const [line] of lines) {
      if (!keep(line)) continue;
      const values = split(line);
      yield Object.fromEntries(header.map((key, i) => [key, values[i]]));
    }
  }
  const route = [...rows('routes')].find(r => r.route_type === '0' && /tide light rail/i.test(r.route_long_name))?.route_id;
  if (!route) throw new Error('No Tide route');
  const rail = new Map(), trips = {};
  for (const r of rows('trips')) if (r.route_id === route) {
    rail.set(r.trip_id, { service: r.service_id });
    trips[r.trip_id] = Number(r.direction_id);
  }
  const mont = '8003', square = '8004';
  for (const r of rows('stop_times', line => line.includes(mont) || line.includes(square))) {
    const run = rail.get(r.trip_id);
    if (run && (r.stop_id === mont || r.stop_id === square)) run[r.stop_id] = seconds(r.arrival_time);
  }
  const services = new Map();
  for (const run of rail.values()) {
    if (!Number.isFinite(run[mont] + run[square])) continue;
    if (!services.has(run.service)) services.set(run.service, []);
    services.get(run.service).push([run[mont], run[square]]);
  }
  if (!services.size) throw new Error('No station times');
  const dates = [...rows('calendar_dates')];
  const schedule = [];
  for (const r of rows('calendar')) {
    const runs = services.get(r.service_id);
    if (!runs) continue;
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const exceptions = Object.fromEntries(dates.filter(d => d.service_id === r.service_id)
      .map(d => [d.date, d.exception_type === '1']));
    schedule.push({ start: +r.start_date, end: +r.end_date, days: days.map(k => +r[k]), exceptions,
      runs: runs.sort((a, b) => a[0] - b[0]) });
  }
  if (!schedule.length) throw new Error('No rail calendar');
  return { route, trips, schedule };
}

async function download(path) {
  const res = await fetch('https://gtfs.gohrt.com/' + path, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error('HRT HTTP ' + res.status);
  return new Uint8Array(await res.arrayBuffer());
}
async function publish(file, data) {
  const tmp = new URL(file.href + '.' + process.pid + '.tmp');
  await writeFile(tmp, JSON.stringify(data) + '\n');
  await rename(tmp, file);
}

async function main() {
  const watch = process.argv.includes('--watch'), generate = process.argv.includes('--schedule');
  await mkdir(cache, { recursive: true });
  // Keep a single writer even if the watch command is launched twice.
  // Leave an expired PID harmless after a reboot or an interrupted run.
  const pidFile = new URL('watch.pid', cache);
  if (!generate) {
    const pid = Number(await readFile(pidFile, 'utf8').catch(() => ''));
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        console.log('Tide watcher already running');
        return;
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    }
    if (watch) await publish(pidFile, process.pid);
  }
  const index = new URL('rail.json', cache);
  let rail, refresh = 0;
  try {
    rail = JSON.parse(await readFile(index, 'utf8'));
    refresh = (await stat(index)).mtimeMs + day;
  } catch { /* First use. */ }
  do {
    try {
      if (generate || Date.now() >= refresh) {
        refresh = Date.now() + 3600000;
        try {
          rail = timetable(await download('gtfs/google_transit.zip'));
          await publish(index, rail);
          refresh = Date.now() + day;
        } catch (err) {
          if (!rail || generate) {
            refresh = Date.now() + 60000;
            throw err;
          }
          console.warn('Using cached rail calendar:', err.message);
        }
      }
      if (generate) return publish(new URL('src/cities/norfolk/tide-schedule.json', root), rail.schedule);
      if (!rail) { await wait(Math.max(0, refresh - Date.now())); continue; }
      const live = positions(await download('gtfs-rt/VehiclePositions.pb'), rail);
      await mkdir(new URL('dist/', root), { recursive: true });
      await publish(snapshot, { ...live, schedule: rail.schedule });
    } catch (err) {
      if (!watch) throw err;
      console.warn('Tide snapshot:', err.message);
    }
    if (watch) await wait(20000);
  } while (watch);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
