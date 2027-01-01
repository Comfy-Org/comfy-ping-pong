// The GTFS archive is read only by the local watcher. Keep trip IDs
// for joins, never stop names, destination text, labels or vehicle IDs.
import { clipPath, inside } from '../../src/cities/shared/Clip.js';
import { createHash } from 'node:crypto';
import { fields, message, seconds, table, text } from './gtfs.mjs';

const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Measure on the whole shape, including excursions off the map. Keep
// disjoint stretches separate so the bus never takes an imaginary chord.
function measure(points, nearby) {
  points.sort((a, b) => a[2] - b[2]);
  const parts = [];
  let d = 0, part;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], prev = points[i - 1];
    if (!prev) { p[2] = 0; continue; }
    const length = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    d += length;
    p[2] = Math.round(d * 10) / 10;
    if (length < 0.1) continue;
    const n = Math.ceil(length / 80);
    let keep = false;
    for (let j = 0; j <= n && !keep; j++) {
      keep = nearby(prev[0] + (p[0] - prev[0]) * j / n, prev[1] + (p[1] - prev[1]) * j / n);
    }
    if (!keep) { part = null; continue; }
    if (!part) parts.push(part = [prev]);
    part.push(p);
  }
  return parts;
}

function station(points, [x, z], minimum) {
  let best = Infinity, result = minimum;
  for (let i = 1; i < points.length; i++) {
    const [a, b, s] = points[i - 1], [u, v, end] = points[i];
    // On a return working the same curb can be passed twice. Stop
    // searching once the first close approach is behind us.
    if (best < 30 ** 2 && s > result + 100) break;
    if (end < minimum || end === s) continue;
    const dx = u - a, dz = v - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    const error = (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2;
    if (error < best) {
      best = error;
      result = Math.max(minimum, Math.round(s + (end - s) * t));
    }
  }
  return result;
}

// Carry measured distance through each intersection with a concave
// survey. A loop may leave and return through the very same street.
function clipMeasured(points, boundary) {
  const parts = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b, d] = points[i - 1], [x, z, end] = points[i];
    const len = Math.hypot(x - a, z - b);
    for (const path of clipPath([points[i - 1], points[i]], boundary)) {
      const [start, finish] = path.map(([u, v]) =>
        [u, v, d + (end - d) * Math.hypot(u - a, v - b) / len]);
      const prev = parts.at(-1);
      if (prev && Math.abs(prev.at(-1)[2] - start[2]) < 1e-5) prev.push(finish);
      else parts.push([start, finish]);
    }
  }
  return parts;
}

export function busTimetable(bytes, { busPoint, nearby, boundary }) {
  const point = (lat, lon) => busPoint(+lat, +lon).map(v => Math.round(v * 10) / 10);
  const rows = table(bytes, ['routes', 'trips', 'shapes', 'stops', 'stop_times', 'calendar', 'calendar_dates']);
  const routes = new Set([...rows('routes')].filter(r => r.route_type === '3').map(r => r.route_id));
  const all = new Map(), locations = new Map(), candidates = new Map();
  for (const t of rows('trips')) {
    if (!routes.has(t.route_id)) continue;
    candidates.set(t.trip_id, { ...t, calls: [] });
    if (!all.has(t.shape_id)) all.set(t.shape_id, []);
  }
  for (const p of rows('shapes')) all.get(p.shape_id)?.push([...point(p.shape_pt_lat, p.shape_pt_lon), +p.shape_pt_sequence]);
  const shapes = {}, stops = {}, trips = {}, patterns = [], services = [];
  for (const [id, line] of all) {
    const parts = measure(line, boundary ? () => true : nearby);
    const visible = boundary ? parts.flatMap(p => clipMeasured(p, boundary)) : parts;
    if (visible.length) shapes[id] = visible;
  }
  for (const [id, t] of candidates) if (!shapes[t.shape_id]) candidates.delete(id);
  for (const s of rows('stops')) locations.set(s.stop_id, point(s.stop_lat, s.stop_lon));
  for (const r of rows('stop_times')) {
    const t = candidates.get(r.trip_id);
    if (t && locations.has(r.stop_id) && r.arrival_time) {
      t.calls.push([r.stop_id, +r.stop_sequence, seconds(r.arrival_time), seconds(r.departure_time || r.arrival_time)]);
    }
  }
  const calendar = new Map();
  for (const r of rows('calendar')) calendar.set(r.service_id, {
    start: +r.start_date, end: +r.end_date, days: days.map(d => +r[d]), exceptions: {},
  });
  for (const r of rows('calendar_dates')) {
    if (!calendar.has(r.service_id)) calendar.set(r.service_id, { start: 0, end: 0, days: [], exceptions: {} });
    calendar.get(r.service_id).exceptions[r.date] = r.exception_type === '1';
  }
  const templates = new Map(), calendars = new Map();
  for (const [id, t] of candidates) {
    const { calls, shape_id: shape, service_id: service, route_id: route } = t;
    if (calls.length < 2 || !calendar.has(service)) continue;
    calls.sort((a, b) => a[1] - b[1]);
    const key = [route, shape, t.direction_id, ...calls.map(([stop, seq]) => stop + ':' + seq)].join('/');
    if (!templates.has(key)) {
      const line = all.get(shape);
      let d = 0;
      const stations = calls.map(([stop, seq]) => [stop, seq, d = station(line, locations.get(stop), d)]);
      // Retain one timing point either side of each visible section.
      const keep = stations.flatMap(([, , s], i) => shapes[shape].some(part =>
        (stations[i + 1]?.[2] ?? s) >= part[0][2] - 1 && (stations[i - 1]?.[2] ?? s) <= part.at(-1)[2] + 1) ? [i] : []);
      const selected = keep.map(i => stations[i]);
      for (const [stop] of selected) {
        const p = locations.get(stop);
        if (!boundary || inside(boundary, p)) stops[stop] = p;
      }
      templates.set(key, { keep, index: patterns.length });
      patterns.push({ route, dir: +t.direction_id || 0, shape, calls: selected });
    }
    const { keep, index } = templates.get(key);
    if (keep.length < 2) continue;
    if (!calendars.has(service)) calendars.set(service, services.push(calendar.get(service)) - 1);
    trips[id] = [calendars.get(service), index, ...keep.flatMap(i => calls[i].slice(2))];
  }
  if (!Object.keys(trips).length) throw new Error('No downtown bus trips');
  const data = { services, shapes, stops, patterns, trips };
  data.version = createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 16);
  return data;
}

const repeated = (bytes, key) => fields(bytes).filter(([k]) => k === key).map(([, v]) => message(v));
function feed(bytes, key) {
  if (!bytes) return { records: [] };
  const parts = fields(bytes);
  const time = message(parts.find(([k]) => k === 1)?.[1])[3];
  const records = [];
  for (const [k, v] of parts) {
    if (k !== 2) continue;
    const entity = message(v);
    if (!entity[2] && entity[key]) records.push(entity[key]);
  }
  return { time, records };
}

function tripInfo(data, descriptor) {
  const trip = text.decode(descriptor[1]), run = data.trips[trip];
  if (!Array.isArray(run)) return;
  const pattern = data.patterns[run[1]];
  if (descriptor[5] && text.decode(descriptor[5]) !== pattern.route) return;
  return { trip, run, pattern, date: text.decode(descriptor[3]) || undefined };
}

// Prefer an explicit trip delay. Otherwise compare the next prediction
// with the matching event on that service day, including after midnight.
function changes(update, info, now, serviceDays) {
  const { date, run, pattern } = info;
  const change = { date, time: update[4] || now, skipped: [] };
  const relationship = message(update[1])[4];
  if (relationship === 3 || relationship === 7) change.canceled = true;
  let best = Infinity;
  for (const row of repeated(update.bytes, 2)) {
    const id = text.decode(row[4]);
    const i = pattern.calls.findIndex(([s, seq]) => row[1] != null ? seq === row[1] : s === id);
    if (i < 0 || row[5] === 2) continue;
    if (row[5] === 1) { change.skipped.push(pattern.calls[i][1]); continue; }
    for (const k of [2, 3]) {
      const event = message(row[k]);
      let delay = event[1];
      if (delay == null && event[2]) {
        const due = run[2 * i + k];
        const day = serviceDays(event[2]).find(d => date ? d.date === date : Math.abs(d.seconds - due) < 43200);
        if (day) delay = day.seconds - due;
      }
      const ahead = (event[2] ?? now) - now;
      const score = ahead < 0 ? 86400 - ahead : ahead;
      if (delay != null && score < best) { change.delay = delay; best = score; }
    }
  }
  if (update[5] != null) change.delay = update[5];
  return change;
}

export function busSnapshot({ busPoint, nearby, contains, serviceDays, updateAge = 180, fixAge = 75 },
  data, vehicles, updates, alerts, now = Math.floor(Date.now() / 1000)) {
  const fixes = new Map(), trips = {}, closures = [], assignments = new Map();
  // Optional feeds fail independently of one another and of positions.
  try {
    const source = feed(updates, 3);
    for (const bytes of source.records) {
      const u = message(bytes), info = tripInfo(data, message(u[1]));
      if (!info) continue;
      const change = changes({ ...u, bytes }, info, source.time || now, serviceDays);
      if (now - change.time > updateAge || change.time > now + 10) continue;
      trips[info.trip] = change;
      const vehicle = message(u[3])[1];
      if (vehicle) assignments.set(text.decode(vehicle), info);
    }
  } catch (e) { console.warn('Invalid bus predictions'); }
  try {
    const source = feed(alerts, 5);
    for (const bytes of source.records) {
      if (message(bytes)[6] !== 1) continue; // NO_SERVICE
      const periods = repeated(bytes, 1);
      const active = periods.find(p => (!p[1] || now >= p[1]) && (!p[2] || now < p[2]));
      if (periods.length && !active) continue;
      for (const sel of repeated(bytes, 5)) {
        const desc = message(sel[4]);
        const route = text.decode(sel[2] || desc[5]), trip = text.decode(desc[1]), stop = text.decode(sel[5]);
        if (sel[3] != null && sel[3] !== 3 || !(route || trip || stop)) continue;
        if (trip && !data.trips[trip] || stop && !data.stops[stop]) continue;
        if (route && !data.patterns.some(p => p.route === route)) continue;
        closures.push({ route, trip, stop, dir: sel[6] ?? desc[6], end: active?.[2] });
      }
    }
  } catch (e) { console.warn('Invalid bus alerts'); }
  const source = feed(vehicles, 4);
  for (const bytes of source.records) {
    const v = message(bytes), desc = message(v[1]), p = message(v[2]);
    const info = tripInfo(data, desc) ?? (!desc[1] && assignments.get(text.decode(message(v[8])[1])));
    if (!info || !Number.isFinite(p[1] + p[2]) || Math.abs(p[1]) > 90 || Math.abs(p[2]) > 180) continue;
    const xy = busPoint(p[1], p[2]);
    if (!contains && !nearby(...xy)) continue;
    const { trip, date, pattern: { route, dir, calls } } = info;
    const time = v[5] || source.time;
    if (!time || now - time > fixAge || time > now + 10 || time <= (fixes.get(trip)?.time ?? 0)) continue;
    if (desc[4] === 3 || desc[4] === 7) { trips[trip] = { canceled: true, time, date }; continue; }
    if (contains && !contains(...xy)) {
      fixes.set(trip, { trip, time, date, offMap: true });
      continue;
    }
    const stop = text.decode(v[7]) || calls.find(([, seq]) => seq === v[3])?.[0];
    fixes.set(trip, { key: trip, trip, date, route, dir, time, lat: p[1], lon: p[2],
      bearing: Number.isFinite(p[3]) ? p[3] : undefined,
      speed: Number.isFinite(p[5]) && p[5] >= 0 ? p[5] : undefined, stop, status: v[4], sequence: v[3], delay: trips[trip]?.delay });
  }
  return { version: data.version, time: source.time || now, vehicles: [...fixes.values()], trips, closures };
}
