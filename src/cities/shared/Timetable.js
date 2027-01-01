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
  return [ids, services, patterns, starts, profileIds, profiles];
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
      if (!trips) return;
      const packed = JSON.stringify({ ...data, trips });
      if (compressedSize(packed) < compressedSize(JSON.stringify(data))) return packed;
    },
  };
}

export function unpackTimetable(data) {
  if (!Array.isArray(data.trips)) return data;
  const [ids, services, patterns, starts, profileIds, profiles] = data.trips;
  let id = 0, start = 0;
  const trips = Object.fromEntries(ids.map((key, i) => {
    if (typeof key === 'number') {
      id += key;
      key = String(id);
    }
    start += starts[i];
    const times = profiles[profileIds[i]].map(offset => start + offset);
    return [key, [services[i], patterns[i], start, ...times]];
  }));
  return { ...data, trips };
}
