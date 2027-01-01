import { encodePath, projectPath } from './MapPaths.js';

// A trip row is [service, pattern, arrival, departure, ...] in seconds.
// Keep the original order for simultaneous trips. Separate columns let
// gzip find repeated headways even when neighboring trips use different
// patterns. Trips with the same stop intervals share one timing profile.
function tripColumns(trips) {
  const ids = [], services = [], patterns = [], starts = [], profileIds = [], profiles = [];
  const byTimes = new Map();
  let lastId = 0, lastStart = 0;
  for (const [key, row] of Object.entries(trips)) {
    if (!Array.isArray(row) || row.length < 4 || row.length % 2 ||
        !row.every(n => Number.isSafeInteger(n) && n >= 0)) return;
    const [service, pattern, start, ...times] = row;
    // Delta only canonical numeric IDs. Other feed IDs (including leading
    // zeros) must match live updates verbatim and leave the baseline alone.
    const id = Number(key);
    if (Number.isSafeInteger(id) && id >= 0 && String(id) === key) {
      ids.push(id - lastId);
      lastId = id;
    } else ids.push(key);
    services.push(service);
    patterns.push(pattern);
    starts.push(start - lastStart);
    lastStart = start;
    const offsets = times.map(time => time - start);
    const signature = offsets.join(',');
    if (!byTimes.has(signature)) {
      byTimes.set(signature, profiles.length);
      profiles.push(offsets);
    }
    profileIds.push(byTimes.get(signature));
  }
  // Store whole minutes only if every start and stop offset is exact.
  const wholeMinutes = t => t % 60 === 0;
  if (starts.every(wholeMinutes) && profiles.every(row => row.every(wholeMinutes))) {
    const minutes = t => t / 60;
    return [ids, services, patterns, starts.map(minutes), profileIds, profiles.map(row => row.map(minutes)), 60];
  }
  return [ids, services, patterns, starts, profileIds, profiles];
}

// Routes often follow the same road at different distances from their
// origins. Share only the coordinates. Start each clipped part with its
// absolute distance, then store exact decimetre steps along that route.
function shapeColumns(shapes) {
  if (!shapes || typeof shapes !== 'object') return;
  const points = [], byPosition = new Map(), routes = [];
  for (const [id, parts] of Object.entries(shapes)) {
    if (!Array.isArray(parts)) return;
    const lines = [];
    for (const part of parts) {
      if (!Array.isArray(part)) return;
      const refs = [], steps = [];
      let previous = 0;
      for (const point of part) {
        if (!Array.isArray(point) || point.length !== 3) return;
        const [x, z, distance] = point, d = distance * 10;
        if (!Number.isFinite(x) || !Number.isFinite(z) ||
            !Number.isSafeInteger(d) || d < 0 || d / 10 !== distance) return;
        const key = x + ',' + z;
        if (!byPosition.has(key)) {
          byPosition.set(key, points.length);
          points.push([x, z]);
        }
        refs.push(byPosition.get(key));
        steps.push(d - previous);
        previous = d;
      }
      lines.push([refs, steps]);
    }
    routes.push([id, lines]);
  }
  return [points, routes];
}

// Points enter the dictionary in route order. Following a shared street
// usually advances one slot, or goes back one on the return trip. A packed
// coordinate string marks relative references, reset at each clipped part.
function relativeShapes([points, routes]) {
  const path = encodePath(points);
  if (typeof path !== 'string') return;
  function relativePart([refs, steps]) {
    return [refs.map((ref, i) => i ? ref - refs[i - 1] : ref), steps];
  }
  return [path, routes.map(([id, parts]) => [id, parts.map(relativePart)])];
}

function unpackShapes([points, routes]) {
  const relative = typeof points === 'string';
  if (relative) points = projectPath(points, point => point);
  function decodePart([refs, steps]) {
    let d = 0, index = 0;
    return refs.map((ref, i) => {
      d += steps[i];
      index = relative ? index + ref : ref;
      const [x, z] = points[index];
      return [x, z, d / 10];
    });
  }
  return Object.fromEntries(routes.map(([id, lines]) => [id, lines.map(decodePart)]));
}

// Only opted-in production imports change. Leave the source feed, dev
// server and any live replacement timetable in their ordinary row format.
export function cityTimetables(compressedSize) {
  return {
    name: 'city-timetables',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('.json?city-timetable')) return;
      const data = JSON.parse(source);
      if (!data.trips || Array.isArray(data.trips) || typeof data.trips !== 'object') return;
      const trips = tripColumns(data.trips);
      if (!trips || Array.isArray(data.shapes)) return;
      let packed = JSON.stringify({ ...data, trips });
      let best = compressedSize(packed);
      const columns = shapeColumns(data.shapes);
      if (columns) {
        for (const shapes of [columns, relativeShapes(columns)]) {
          if (!shapes) continue;
          const candidate = JSON.stringify({ ...data, trips, shapes });
          const size = compressedSize(candidate);
          if (size < best) {
            packed = candidate;
            best = size;
          }
        }
      }
      if (best < compressedSize(JSON.stringify(data))) return packed;
    },
  };
}

export function unpackTimetable(data) {
  if (!Array.isArray(data.trips)) return data;
  const [ids, services, patterns, starts, profileIds, profiles, unit = 1] = data.trips;
  let id = 0, start = 0;
  const trips = Object.fromEntries(ids.map((key, i) => {
    if (typeof key === 'number') {
      id += key;
      key = String(id);
    }
    start += starts[i] * unit;
    const times = profiles[profileIds[i]].map(offset => start + offset * unit);
    return [key, [services[i], patterns[i], start, ...times]];
  }));
  const result = { ...data, trips };
  if (Array.isArray(data.shapes)) result.shapes = unpackShapes(data.shapes);
  return result;
}

// Index the padded service intervals once per timetable. A bucket supplies
// candidates only. The caller still checks exact times, dates and closures.
const slot = seconds => Math.floor(seconds / 300);

export function tripWindows(trips, dwell) {
  const rows = Object.entries(trips), byId = new Map(), buckets = new Map(), fallback = [];
  rows.forEach(([id, row], i) => {
    byId.set(id, i);
    const first = slot(row[2] - dwell), last = slot(row.at(-1) + dwell);
    // Bound the index even for multi-day trips or a bad live replacement.
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || last - first > slot(86400)) {
      fallback.push(i);
      return;
    }
    for (let j = first; j <= last; j++) {
      if (!buckets.has(j)) buckets.set(j, []);
      buckets.get(j).push(i);
    }
  });
  return (days, fixes, changes) => {
    const selected = new Set(fallback);
    for (const day of days) {
      for (const i of buckets.get(slot(day.seconds)) ?? []) selected.add(i);
    }
    // Fixes and delays can move a trip entirely outside its scheduled
    // window. Deduplicate across service days and keep feed order.
    for (const id of fixes.keys()) if (byId.has(id)) selected.add(byId.get(id));
    for (const id in changes) if (byId.has(id)) selected.add(byId.get(id));
    return [...selected].sort((a, b) => a - b).map(i => rows[i]);
  };
}
