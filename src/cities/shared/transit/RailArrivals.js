import { fresh, minute } from '../EnvironmentData.js';

const list = value => value == null ? [] : Array.isArray(value) ? value : [value];
const order = (a,b) => a.time - b.time;

export function departures(json, station, now) {
  const root = json?.root;
  if (!root || root.error || !('station' in root)) throw Error('Invalid departures');
  const stop = list(root.station).find(s => s?.abbr === station);
  if (!stop && list(root.station).length) throw Error('Missing station');
  const arrivals = [];
  for (const group of list(stop?.etd)) for (const e of list(group?.estimate)) {
    if (!e || /^(1|true|yes|y)$/i.test(e.cancelflag)) continue;
    const value = String(e.minutes).trim();
    const minutes = /^leaving$/i.test(value) ? 0 : /^\d{1,3}$/.test(value) ? +value : NaN;
    if (!(minutes <= 120)) continue;
    const direction = /north/i.test(e.direction) ? 'north' : /south/i.test(e.direction) ? 'south' : null;
    const platform = [1,2].includes(+e.platform) ? +e.platform : direction === 'north' ? 1 : direction === 'south' ? 2 : null;
    if (!platform) continue;
    arrivals.push({ platform, direction: direction ?? (platform === 1 ? 'north' : 'south'),
      length: Number.isInteger(+e.length) && +e.length > 0 && +e.length <= 16 ? +e.length : null,
      time: now + minutes * minute, source: 'etd' });
  }
  return { sourceAt: now, arrivals: arrivals.sort(order) };
}

const compatible = (a,b) => (!a.platform || !b.platform || a.platform === b.platform) &&
  (!a.direction || !b.direction || a.direction === b.direction) && (!a.trip || !b.trip || a.trip === b.trip);
function nearest(pool, train) {
  let best, delta = 3 * minute + 1;
  for (const row of pool) {
    if (train.trip && row.trip === train.trip) return row;
    const d = Math.abs(train.time - row.time);
    if (compatible(train, row) && d < delta) { delta = d; best = row; }
  }
  return best;
}

// All clocks here are Unix milliseconds. Preserve one identity through ETD
// minute rounding, a precise stop update, and a subsequent ETD-only revision.
export function railSnapshot(feeds, previous, now, maxAge = 3) {
  const valid = f => f?.data && fresh(f.fetchedAt, now, maxAge) && fresh(f.data.sourceAt, now, maxAge);
  const sources = {};
  for (const [key, feed] of Object.entries(feeds)) {
    sources[key] = { sourceAt: feed?.data?.sourceAt ?? null, fetchedAt: feed?.fetchedAt ?? null,
      stale: !!feed?.failed || !valid(feed), count: feed?.data?.arrivals.length ?? 0 };
  }
  const good = Object.values(feeds).filter(f => valid(f) && !f.failed);
  const stale = !good.length;
  const active = stale ? Object.values(feeds).filter(valid) : good;
  const latest = active.sort((a,b) => b.fetchedAt - a.fetchedAt)[0];
  const at = latest?.fetchedAt ?? previous?.fetchedAt ?? null;
  const past = (previous?.history ?? []).filter(a => a.time > now - 7 * minute);
  const old = previous?.arrivals ?? [];
  for (const row of old) if (row.time <= now && row.time > now - 7 * minute &&
    row.time <= previous.fetchedAt + maxAge * minute) past.push(row);
  const candidates = new Set(active.includes(feeds.etd) ? feeds.etd.data.arrivals : []);
  const rows = [];
  if (active.includes(feeds.rail)) for (const train of feeds.rail.data.arrivals) {
    const match = nearest(candidates, train);
    candidates.delete(match);
    rows.push({ ...train, platform: train.platform ?? match?.platform ?? null,
      direction: train.direction ?? match?.direction ?? null, length: match?.length ?? null,
      source: match ? 'both' : 'gtfs' });
  }
  const available = new Set([...past, ...old.filter(a => a.time > now)]);
  const arrivals = [];
  for (const train of [...rows, ...candidates]) {
    const before = nearest(available, train);
    available.delete(before);
    if (before && past.includes(before)) continue;
    const trip = train.trip ?? before?.trip;
    const id = before?.id ?? (trip ? 't-' + trip : 'e-' + train.platform + '-' + train.time + '-' + arrivals.length);
    const event = { ...train, id, trip, length: train.length ?? before?.length ?? null };
    if (event.time > now) arrivals.push(event);
    else if (event.time > now - 7 * minute) past.push(event);
  }
  const history = [...new Map(past.map(a => [a.id, a])).values()].sort(order).slice(-24);
  const upcoming = arrivals.sort(order).slice(0, 48);
  return { sourceAt: latest?.data.sourceAt ?? previous?.sourceAt ?? null, fetchedAt: at,
    status: stale ? at ? 'cached' : 'offline' : 'live', stale,
    sources, count: upcoming.length, arrivals: upcoming, history };
}

export function waveDelay(id) {
  let seed = 0;
  for (const c of id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  return (180 + seed % 121) * 1000;
}

// Never catch up a paused tab or replay the previous hour on first load.
// Revising the expected minute changes the trigger, not the event identity.
export function arrivalClock(start, light, localTime) {
  const seen = new Map();
  let queue = [], lastWave = -Infinity, lastTrain = -Infinity;
  return (data, now, show, enter) => {
    if (!Array.isArray(data?.history) || !Array.isArray(data.arrivals) || !fresh(data.fetchedAt, now, 3) || !fresh(data.sourceAt, now, 3)) {
      queue = [];
      return;
    }
    for (const [id,t] of seen) if (now - t > 15 * minute) seen.delete(id);
    for (const event of [...data.history, ...data.arrivals]) {
      if (!event?.id || !Number.isFinite(event.time) || event.time > now || event.time < start) continue;
      const age = now - event.time;
      if (age < 14000 && !seen.has(event.id)) {
        seen.set(event.id, now);
        if (now - lastTrain > 12000) { show(event); lastTrain = now; }
      }
      const due = event.time + waveDelay(event.id);
      if (now < due || now - due > 12000 || seen.has('wave:' + event.id)) continue;
      seen.set('wave:' + event.id, now);
      if (now - lastWave < minute) continue;
      lastWave = now;
      const hour = localTime(now).hour;
      const count = hour < 6 || hour >= 22 ? 2 : light ? 3 : 5;
      queue = Array.from({ length: count }, (_, i) => now + i * 2800);
    }
    if (queue.length && queue[0] <= now) {
      if (now - queue[0] < 2500) enter();
      queue.shift();
    }
  };
}
