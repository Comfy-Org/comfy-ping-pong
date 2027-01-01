import { Lane } from '../../vehicles/Lane.js';
import { BEARING, CORE, edgeFrame } from './frame.js';
import { building, plan } from './plan.js';
import { waterfrontFloor } from './WaterfrontFloor.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { transitIslandId } from './TransitLayout.js';
import { busPoint } from './BusClock.js';

// Leave room for the entire body and mirrors, including on a turn.
const floor = waterfrontFloor();
export function busInside(x, z) {
  if (Math.abs(x) <= CORE.maxX - 8 && Math.abs(z) <= CORE.maxZ - 8) return true;
  for (const u of [x - 8, x, x + 8]) for (const v of [z - 8, z, z + 8]) {
    if (!floor.some(r => u >= r.minX && u <= r.maxX && v >= r.minZ && v <= r.maxZ)) return false;
  }
  return true;
}

// Index the same OSM carriageways used by chart(), once for all
// patterns. Split roads already have separate one-way centre lines.
const cell = (x, z) => Math.floor(x / 48) * 100 + Math.floor(z / 48);
let network;
function streets() {
  const grid = new Map();
  for (const { pts, name, width, oneWay, kind } of plan.roads) {
    if (!name || kind === 'service' || width < 4.9) continue;
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], [a, b] = pts[i];
      const len = Math.hypot(a - x, b - z);
      if (!len) continue;
      const lane = { x, z, len, dx: (a - x) / len, dz: (b - z) / len, width, oneWay, name };
      for (let u = Math.floor((Math.min(x, a) - 24) / 48); u <= Math.floor((Math.max(x, a) + 24) / 48); u++) {
        for (let v = Math.floor((Math.min(z, b) - 24) / 48); v <= Math.floor((Math.max(z, b) + 24) / 48); v++) {
          const key = u * 100 + v;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(lane);
        }
      }
    }
  }
  return grid;
}

function match(x, z, ux, uz) {
  network ??= streets();
  let best = 24 ** 2, hit;
  for (const road of network.get(cell(x, z)) ?? []) {
    const { dx, dz, len, oneWay, width } = road;
    const dot = dx * ux + dz * uz, sign = oneWay || dot >= 0 ? 1 : -1;
    if (sign * dot < 0.55) continue;
    const t = Math.max(0, Math.min(len, dx * (x - road.x) + dz * (z - road.z)));
    const a = road.x + dx * t, b = road.z + dz * t;
    const error = (x - a) ** 2 + (z - b) ** 2 + 290 * (1 - sign * dot);
    if (error >= best) continue;
    best = error;
    const outside = Math.max(0, width / 2 - 2.05);
    const offset = sign * (oneWay ? Math.min(2.9, outside) : Math.min(4.8, outside));
    hit = [a - dz * offset, b + dx * offset];
  }
  return hit;
}

// HRT publishes one point for the whole transit center. Approach via
// Transit Center Drive, pull into a free sawtooth and leave via Posey.
// Keep bays 3 and 21 for the two standing coaches in TransitPlatform.
function terminal(route, station, arrival, departure) {
  const island = building(transitIslandId).ring;
  const index = [25, 27, 29][Number(route) % 3 || 0];
  const { point, length } = edgeFrame(island[index], island[index + 1]);
  const dock = t => point(length / 2 + t, index === 29 ? 4.25 : 3.52);
  const bay = dock(0);
  const loop = plan.roads.find(r => r.id === 624554688).pts;
  // The mapped loop passes through the standing coaches. Follow
  // the passing lane along both long faces, outside their mirrors.
  const inlet = [[421, 99], ...loop.slice(1, 4), [398, 115], [384, 120], [370, 124],
    ...[[356, 129], [340, 134], [323, 140]].filter(([x]) => x > bay[0] + 14),
    dock(-6), dock(-4), dock(-2), bay];
  const outlet = [bay, dock(2), dock(4), dock(6),
    ...loop.slice(4, 8).filter(([x]) => x < bay[0] - 14), ...loop.slice(8, 15),
    [303, 112.75], [310, 110.65], [324, 107.75], [337, 105], ...loop.slice(17),
    [417, 88], [421, 96]];
  const stations = (line, start, end) => {
    let d = 0;
    const distances = line.map(([x, z], i) => i ? d += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]) : 0);
    return line.map(([x, z], i) => [x, z, start + (end - start) * distances[i] / d]);
  };
  return [...(arrival ? stations(inlet, station - 105, station) : [[...bay, station]]),
    ...(departure ? stations(outlet, station, station + 295).slice(1) : [])];
}

function section(raw) {
  // Round turns over a wheelbase. Keep the published distance at each
  // sample so timing stays continuous even when the road disappears.
  // Opposing road ends can produce a hook at a turn. Bridge a
  // short backtrack before smoothing and keep its timing station.
  for (let i = 1; i < raw.length - 1; i++) {
    const [x, z] = raw[i - 1], [u, v] = raw[i + 1], [a, b, d] = raw[i];
    if (Math.hypot(a - x, b - z) < 12 && (a - x) * (u - a) + (b - z) * (v - b) < 0)
      raw[i] = [(x + u) / 2, (z + v) / 2, d];
  }
  const points = [], refs = [];
  let s = 0;
  for (let i = 0; i < raw.length; i++) {
    const prev = raw[i - 1], next = raw[i + 1];
    const p = raw[i];
    const q = !prev || !next ? p.slice(0, 2) : [0, 1].map(k =>
      ((raw[i - 2] ?? prev)[k] + 4 * prev[k] + 6 * p[k] + 4 * next[k] + (raw[i + 2] ?? next)[k]) / 16);
    if (points.length) {
      const [x, z] = points.at(-1);
      const step = Math.hypot(x - q[0], z - q[1]);
      // Ignore a small reversal where two different carriageway
      // projections meet at a traffic island.
      if (step < 0.05 || next && (q[0] - x) * (next[0] - x) + (q[1] - z) * (next[1] - z) < 0) continue;
      s += step;
    }
    points.push(q);
    refs.push([p[2], s]);
  }
  if (s < 14) return;
  const lane = new Lane({ points, y: STREET, closed: false });
  const at = d => {
    // The timetable stores stop stations to the nearest metre.
    if (d < refs[0][0] - 0.5 || d > refs.at(-1)[0] + 0.5) return;
    d = Math.max(refs[0][0], Math.min(refs.at(-1)[0], d));
    const i = Math.max(1, refs.findIndex(([r]) => r >= d));
    const [a, l] = refs[i - 1], [b, r] = refs[i];
    return l + (r - l) * (d - a) / (b - a);
  };
  const signals = [];
  for (const [x, z, signal] of [[95.5, -133.8, 'saintPauls'], [69.1, -170, 'saintPauls'],
    [59, -142, 'brambleton'], [100, -168, 'brambleton']]) {
    const s = lane.project({ x, z }, 7);
    if (s == null) continue;
    const before = lane.at(s - 3, {}), after = lane.at(s + 3, {});
    if ((Math.abs(after.z - before.z) > Math.abs(after.x - before.x)) === (signal === 'saintPauls'))
      signals.push({ s, signal });
  }
  return { lane, at, calls: [], signals };
}

export function busRoute(data, pattern) {
  const parts = [];
  const add = points => {
    const part = section(points);
    if (part) parts.push(part);
  };
  const hub = pattern.calls.findIndex(([stop]) => stop === '0454');
  const berth = pattern.calls[hub]?.[2];
  if (hub >= 0) add(terminal(pattern.route, berth, hub > 0, hub < pattern.calls.length - 1));
  for (const shape of data.shapes[pattern.shape]) {
    let points = [];
    for (let i = 1; i < shape.length; i++) {
      const [x, z, d] = shape[i - 1], [a, b, end] = shape[i];
      const length = Math.hypot(a - x, b - z);
      const count = Math.ceil(length / 6);
      for (let j = i === 1 ? 0 : 1; j <= count; j++) {
        const t = j / count, r = d + (end - d) * t;
        const u = x + t * (a - x), v = z + t * (b - z);
        if (hub >= 0 && r > berth - 110 && r < berth + 385 || !busInside(u, v)) {
          if (points.length) { add(points); points = []; }
          continue;
        }
        const pos = match(u, v, (a - x) / length, (b - z) / length);
        if (!pos || !busInside(...pos)) continue;
        const last = points.at(-1);
        if (last && (r - last[2] > 22 || Math.hypot(pos[0] - last[0], pos[1] - last[1]) > 24)) {
          add(points);
          points = [];
        }
        points.push([...pos, r]);
      }
    }
    add(points);
  }
  for (const part of parts) {
    for (const [id, seq, distance] of pattern.calls) {
      const s = part.at(distance);
      if (s != null) part.calls.push({ id, seq, s });
    }
  }
  return parts;
}

// At crossings, prefer the matching direction of the trip's own shape.
// A stopped coach can report a stale heading, so stop identity wins.
export function projectBus(parts, fix) {
  const [x, z] = busPoint(fix.lat, fix.lon);
  // A stopped fix can refer to the common GTFS pin at the far
  // end of the island, beyond the normal street matching radius.
  if (fix.status === 1 && x > 280 && x < 428 && z > 75 && z < 162) {
    for (const part of parts) {
      const hub = part.calls.find(c => c.id === '0454' && (fix.stop === c.id || fix.sequence === c.seq));
      if (hub) return { part, s: hub.s };
    }
  }
  const heading = fix.bearing * Math.PI / 180 - BEARING;
  let best = Infinity, hit;
  for (const part of parts) {
    for (const seg of part.lane.segments) {
      const a = x - seg.x, b = z - seg.z;
      const t = Math.min(seg.len, Math.max(0, a * seg.dx + b * seg.dz));
      const error = (a - seg.dx * t) ** 2 + (b - seg.dz * t) ** 2;
      if (!(error < 44 ** 2)) continue;
      const dot = Math.sin(heading) * seg.dx - Math.cos(heading) * seg.dz;
      const score = error + (Number.isFinite(dot) && fix.status !== 1 ? 400 * (1 - dot) : 0);
      if (score < best) { best = score; hit = { part, s: seg.start + t }; }
    }
  }
  if (hit && fix.status === 1) {
    const stop = hit.part.calls.find(c => fix.sequence != null ? c.seq === fix.sequence : c.id === fix.stop);
    if (stop && Math.abs(stop.s - hit.s) < (stop.id === '0454' ? 135 : 26)) hit.s = stop.s;
  }
  return hit;
}
