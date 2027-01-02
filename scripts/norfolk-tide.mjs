// node scripts/norfolk-tide.mjs --watch    local dev/preview snapshot, every 20 s
// node scripts/norfolk-tide.mjs --schedule refresh the offline timetable from HRT
// Without flags, publish just one snapshot. No server or build needs a network
// connection to start. Norfolk can start with the bundled timetables.
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { fields, message, seconds, table, text } from './hrt-gtfs.mjs';
import { received } from '../src/cities/shared/DataFlow.js';
import { norfolkFlow } from '../src/cities/norfolk/DataFlow.js';
import { flowWriter } from './shared/dataFlow.mjs';
import { ferryWatcher, streetWatcher, retryTime } from './shared/streetWatcher.mjs';
import { serviceDays } from '../src/cities/norfolk/BusClock.js';
import { environmentWatcher } from './norfolk-environment.mjs';
import { busSnapshot, busTimetable } from './norfolk-buses.mjs';

const root = new URL('../', import.meta.url);
const cache = new URL('var/tide/', root);
const snapshot = new URL('dist/__tide.json', root);
const day = 86400000;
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

export function timetable(bytes) {
  const names = ['routes', 'trips', 'stop_times', 'calendar', 'calendar_dates'];
  const rows = table(bytes, names);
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

// One response per input, regardless of the number of consumers. Leave
// malformed bytes to the existing parsers so their fallback is unchanged.
export async function download(path, flow, request = fetch) {
  const archive = path.endsWith('.zip');
  const sample = { attemptedAt: Date.now(), bytes: 0 };
  let bytes;
  try {
    const res = await request('https://gtfs.gohrt.com/' + path, { signal: AbortSignal.timeout(12000),
      headers: { 'User-Agent': 'comfy-ping-pong/1.0 Norfolk transit watcher' } });
    bytes = new Uint8Array(await res.arrayBuffer());
    sample.bytes = bytes.byteLength;
    if (!res.ok) throw Object.assign(new Error('HRT HTTP ' + res.status), { retryAt: retryTime(res, Date.now(), 3600000) });
  } catch (error) {
    received(flow, archive ? 'schedules' : 'transit', { ...sample, ok: false });
    throw error;
  }
  if (flow && !archive) {
    try {
      let records = 0;
      for (const [key, entity] of fields(bytes)) {
        if (key !== 2) continue;
        if (!(entity instanceof Uint8Array)) throw Error('Invalid GTFS entity');
        records++;
      }
      received(flow, 'transit', { ...sample, records });
    } catch {
      received(flow, 'transit', { ...sample, ok: false });
    }
  }
  // Both timetable parsers below share the archive and report once after parsing.
  return bytes;
}
export async function publish(file, data) {
  const tmp = new URL(file.href + '.' + process.pid + '.tmp');
  await writeFile(tmp, JSON.stringify(data) + '\n');
  await rename(tmp, file);
}

// One archive, two independent parsers. Schedules contribute bytes only.
// A readable table suffices even if one mode has no service in the archive.
export async function refreshSchedules(tables, { start, generate, flow, request, shared }) {
  let parsed = false;
  let retry = 0;
  const archive = await (shared ?? download('gtfs/google_transit.zip', flow, request)).catch(err => {
    if (generate) throw err;
    retry = err.retryAt || 0;
    console.warn('HRT static data:', err.message);
  });
  for (const [state, file, parse] of tables) {
    if (!generate && state.next > start) continue;
    state.next = Math.max(retry, start + (state.data ? 3600000 : 60000));
    if (!archive) continue;
    try {
      const data = parse(archive);
      parsed = true;
      await publish(file, data);
      state.data = data;
      state.next = start + day;
    } catch (err) {
      if (generate) throw err;
      console.warn(file.pathname, err.message);
    }
  }
  if (archive) received(flow, 'schedules', { attemptedAt: start, bytes: archive.byteLength,
    ok: parsed || !archive.byteLength });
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
  // No environment request is on the transit polling path.
  const archive = () => download('gtfs/google_transit.zip', flow);
  let flow, ferry;
  if (watch) {
    try {
      flow = flowWriter(norfolkFlow, { file: new URL('dist/__dataflow.json', root),
        journal: new URL('dataflow.json', cache), publish });
      void flow.tick();
      setInterval(flow.tick, 1000).unref();
    } catch { console.warn('Data flow startup unavailable'); }
    const dist = new URL('dist/', root);
    try {
      const traffic = new Worker(new URL('./norfolk-traffic.mjs', import.meta.url), { argv:['--watch'] });
      traffic.on('message', ({ sample,until }) => {
        if (sample) received(flow,'roads',sample);
        else flow?.creditUntil('roads','traffic',until);
      });
      traffic.on('error', () => console.warn('Road flow worker unavailable'));
      traffic.unref();
    } catch { console.warn('Road flow startup unavailable'); }
    ferry = ferryWatcher({ dist, cache, publish, serviceDays, flow, download: archive,
      worker: new URL('./norfolk-ferry.mjs', import.meta.url) });
    void import('./norfolk-streets.mjs').then(({ streetFeeds }) => {
      const streets = streetWatcher(streetFeeds, { dist, cache, publish, flow });
      const poll = () => void streets().catch(() => console.warn('Street snapshot unavailable'));
      poll();
      setInterval(poll, 20000).unref();
    }).catch(() => console.warn('Street feed startup unavailable'));
    void import('./norfolk-sky.mjs').then(({ localSky }) => {
      const sky = localSky({ dist, cache, publish, flow });
      const poll = () => void sky().catch(() => console.warn('Sky snapshot unavailable'));
      poll();
      setInterval(poll, 20000).unref();
    }).catch(() => console.warn('Sky watcher unavailable'));
    const tick = environmentWatcher(new URL('dist/', root), publish, { cache, flow });
    void tick();
    setInterval(tick, 20000).unref();

    // Keep even module initialization off the transit and weather paths.
    void Promise.all([import('../src/cities/shared/AircraftWatcher.js'), import('../src/cities/norfolk/Aircraft.js')])
      .then(([{ aircraftWatcher }, { airspace }]) => {
        const planes = aircraftWatcher(airspace, new URL('dist/', root), publish, { cache, flow });
        void planes();
        setInterval(planes, 5000).unref();
      }).catch(error => console.warn('Aircraft startup:', error.message));
  }
  const railFile = new URL('rail.json', cache), busFile = new URL('buses.json', cache);
  const busSchedule = new URL('dist/__bus-schedule.json', root);
  const busLive = new URL('dist/__buses.json', root);
  async function cached(file) {
    try {
      return { data: JSON.parse(await readFile(file, 'utf8')), next: (await stat(file)).mtimeMs + day };
    } catch { return { next: 0 }; }
  }
  const rail = await cached(railFile), buses = await cached(busFile);
  let published;
  do {
    const start = Date.now();
    // A single GTFS download supplies both modes. Retain each last good
    // cache independently if a table changes or one parser rejects it.
    const shared = generate || Math.min(rail.next, buses.next) <= start ? archive() : null;
    void ferry?.(shared);
    if (shared) {
      await refreshSchedules([[rail, railFile, timetable], [buses, busFile, busTimetable]], { start, generate, flow, shared });
    }
    if (generate) {
      await publish(new URL('src/cities/norfolk/tide-schedule.json', root), rail.data.schedule);
      return publish(new URL('src/cities/norfolk/bus-schedule.json', root), buses.data);
    }
    try {
      await mkdir(new URL('dist/', root), { recursive: true });
      const request = name => download('gtfs-rt/' + name + '.pb', flow).catch(err => {
        console.warn(name, err.message);
      });
      const updates = request('TripUpdates'), alerts = request('Alerts');
      const fixes = await request('VehiclePositions');
      try {
        if (rail.data && fixes) {
          const live = positions(fixes, rail.data);
          await publish(snapshot, { ...live, schedule: rail.data.schedule });
        }
      } catch (err) { console.warn('Tide snapshot:', err.message); }
      if (buses.data) {
        // A build empties dist. Restore the matching timetable before
        // advertising its version, without resending it every poll.
        if (published !== buses.data.version || !await stat(busSchedule).catch(() => false)) {
          await publish(busSchedule, buses.data);
          published = buses.data.version;
        }
        const live = busSnapshot(buses.data, fixes, await updates, await alerts);
        await publish(busLive, live);
      }
    } catch (err) {
      if (!watch) throw err;
      console.warn('HRT snapshot:', err.message);
    }
    if (watch) await wait(Math.max(0, start + 20000 - Date.now()));
  } while (watch);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
