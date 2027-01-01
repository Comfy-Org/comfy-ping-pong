import { Lane } from '../../../vehicles/Lane.js';

// Index the same OSM carriageways used by chart(), once for all
// patterns. Split roads already have separate one-way centre lines.
const cell = (x, z) => Math.floor(x / 48) * 100 + Math.floor(z / 48);
function streets(roads) {
  const grid = new Map();
  for (const { pts, name, width, oneWay, kind } of roads) {
    if (kind === 'service' || width < 4.9) continue;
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

function match(network, x, z, ux, uz, laneOffset, maxError, pullIn, curbGap) {
  let best = maxError ** 2, hit;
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
    const lane = laneOffset ? laneOffset(road) : Math.min(oneWay ? 2.9 : 4.8, outside);
    const offset = sign * (pullIn ? lane + pullIn * (width / 2 - curbGap - lane) : lane);
    hit = [a - dz * offset, b + dx * offset];
  }
  return hit;
}

// Leave a straight length for the wheelbase and both overhangs, then
// blend into the normal running lane over the next twenty metres.
function approach(metres) {
  const t = Math.max(0, Math.min(1, (38 - Math.abs(metres)) / 20));
  return t * t * (3 - 2 * t);
}

// Test the four separating axes of the bus and each painted crossing.
// Projecting only the door pads misses the nose on diagonal crosswalks.
export function crossingClear(p, dx, dz, { crossings, length, width }) {
  const along = length / 2 + .12, across = width / 2 + .08;
  for (const { pts, width } of crossings) for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [u, v] = pts[i];
    const a = (x + u) / 2 - p.x, b = (z + v) / 2 - p.z;
    const half = Math.hypot(u - x, v - z) / 2, side = width / 2;
    if (!half || Math.hypot(a, b) > half + side + along + across) continue;
    const tx = (u - x) / (2 * half), tz = (v - z) / (2 * half);
    const c = Math.abs(dx * tx + dz * tz), s = Math.abs(dx * tz - dz * tx);
    if (Math.abs(a * dx + b * dz) < along + c * half + s * side &&
        Math.abs(a * dz - b * dx) < across + s * half + c * side &&
        Math.abs(a * tx + b * tz) < half + c * along + s * across &&
        Math.abs(a * tz - b * tx) < side + s * along + c * across) return false;
  }
  return true;
}

// Search within the straight pull-in, giving priority to a clear front
// entrance close to the published station over a distant second door.
function landing(lane, s, curb, clear) {
  const { doors, wheelbase, gap } = curb;
  let best;
  // Decimetre steps catch narrow gaps between a rear planter and a
  // crosswalk ahead. This runs once per pattern, never per frame.
  for (let i = 0; i <= 200; i++) {
    const offset = Math.ceil(i / 2) / 10;
    if (offset > 5 && best) break;
    const at = s + (i % 2 ? offset : -offset);
    if (at < wheelbase / 2 || at > lane.length - wheelbase / 2) continue;
    const a = lane.at(at - wheelbase / 2, {}), b = lane.at(at + wheelbase / 2, {});
    const p = lane.at(at, {});
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
    if (curb.crossings && !crossingClear(p, dx, dz, curb)) continue;
    const pads = doors.map(along => {
      const x = p.x + dx * along - dz * (gap + .9);
      const z = p.z + dz * along + dx * (gap + .9);
      return clear(x, z, dx, dz) ? { x, z, dx, dz } : null;
    });
    if (pads.every(Boolean)) return { s: at, pads };
    if (!best && pads[0]) best = { s: at, pads };
  }
  return best;
}

function section(raw, height, signalLines, curb, calls, clear) {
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
  const lane = new Lane({ points, y: height, closed: false });
  // Keep both axles on a measured lane before drawing a boarding bus.
  const inset = curb ? curb.wheelbase / 2 : 0;
  const at = d => {
    // The timetable stores stop stations to the nearest metre.
    if (d < refs[0][0] - 0.5 || d > refs.at(-1)[0] + 0.5) return;
    d = Math.max(refs[0][0], Math.min(refs.at(-1)[0], d));
    const i = Math.max(1, refs.findIndex(([r]) => r >= d));
    const [a, l] = refs[i - 1], [b, r] = refs[i];
    const station = l + (r - l) * (d - a) / (b - a);
    if (!inset || station >= inset && station <= lane.length - inset) return station;
  };
  const distance = s => {
    const i = Math.max(1, refs.findIndex(([, along]) => along >= s));
    const [a, l] = refs[i - 1], [b, r] = refs[i];
    return a + (b - a) * (s - l) / (r - l);
  };
  const stops = [];
  for (const [id, seq, d] of calls) {
    const s = at(d);
    if (s == null) continue;
    const stop = { id, seq, s };
    if (curb && clear) {
      const dock = landing(lane, s, curb, clear);
      // A timing point at the survey edge can fall on the far side
      // of a junction. Never stage a dwell inside the crossing.
      if (!dock) continue;
      if (dock.s !== s) {
        // Re-anchor both directions of the distance lookup inside the
        // straight approach. Never move the ends of a clipped section.
        const left = refs.findLastIndex(([r]) => r < d - 12);
        const right = refs.findIndex(([r]) => r > d + 12);
        const l = Math.max(0, left), r = right < 0 ? refs.length - 1 : right;
        if (refs[l][0] < d && refs[r][0] > d && refs[l][1] < dock.s && refs[r][1] > dock.s) {
          refs.splice(l + 1, r - l - 1, [d, dock.s]);
        }
      }
      stop.s = at(d);
      if (stop.s == null || Math.abs(stop.s - dock.s) >= .001) continue;
      stop.pads = dock.pads;
    }
    stops.push(stop);
  }
  return { lane, at, distance, inset, calls: stops, signals: signalLines?.(lane) ?? [] };
}

export function routeMatcher({ roads, busInside, busPoint, bearing, height = 0, laneOffset,
  signalLines, terminal, terminalFix, hubStop, maxError = 24, curb }) {
  let network;
  function busRoute(data, pattern, clear) {
    const parts = [];
    const add = points => {
      const part = section(points, height, signalLines, curb, pattern.calls, clear);
      if (part) parts.push(part);
    };
    const hub = pattern.calls.findIndex(([stop]) => stop === hubStop);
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
          network ??= streets(roads);
          let pullIn = 0;
          if (curb) for (const [id, , d] of pattern.calls) {
            if (data.stops[id]) pullIn = Math.max(pullIn, approach(r - d));
          }
          const pos = match(network, u, v, (a - x) / length, (b - z) / length, laneOffset, maxError, pullIn, curb?.gap);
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
    return parts;
  }

  // At crossings, prefer the matching direction of the trip's own shape.
  // A stopped coach can report a stale heading, so stop identity wins.
  function projectBus(parts, fix) {
    const [x, z] = busPoint(fix.lat, fix.lon);
    const dock = terminalFix?.(parts, fix, x, z);
    if (dock) return dock;
    const heading = fix.bearing * Math.PI / 180 - bearing;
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
    if (hit?.part.inset && (hit.s < hit.part.inset || hit.s > hit.part.lane.length - hit.part.inset)) return;
    if (hit && fix.status === 1) {
      const stop = hit.part.calls.find(c => fix.sequence != null ? c.seq === fix.sequence : c.id === fix.stop);
      if (stop && Math.abs(stop.s - hit.s) < (stop.id === hubStop ? 135 : 26)) hit.s = stop.s;
    }
    return hit;
  }
  return { busRoute, projectBus };
}
