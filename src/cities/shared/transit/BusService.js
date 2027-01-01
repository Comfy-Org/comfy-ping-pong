import { tripWindows } from '../Timetable.js';

const fresh = (now, time, age) => now - time <= age && now - time >= -10;
const dwell = 12;

// Only trips in the current service window need a lane. Run rows contain
// service, pattern, then the arrival/departure pair for each timing point.
function active(data, candidates, snapshot, now, { serviceDays, fixAge = 75, updateAge = 180 }) {
  const days = serviceDays(now);
  const calendar = data.services.map(s => days.filter(d =>
    s.exceptions[d.date] ?? (+d.date >= s.start && +d.date <= s.end && s.days[d.weekday])));
  const fixes = new Map();
  for (const v of snapshot?.vehicles ?? []) {
    if (!(v.offMap || Number.isFinite(v.lat + v.lon) && Math.abs(v.lat) <= 90 && Math.abs(v.lon) <= 180)) continue;
    if (fresh(now, v.time, fixAge) && v.time > (fixes.get(v.trip)?.time ?? 0)) fixes.set(v.trip, v);
  }
  const closures = fresh(now, snapshot?.time, 180) ? snapshot.closures ?? [] : [];
  const runs = [];
  for (const [id, row] of candidates(days, fixes, snapshot?.trips)) {
    const pattern = data.patterns[row[1]], { calls, dir, route } = pattern;
    const change = snapshot?.trips?.[id];
    const report = fixes.get(id);
    const fix = report?.date && !days.some(d => d.date === report.date) ? null : report;
    const update = fresh(now, change?.time, updateAge) ? change : null;
    const delayFor = date => (update?.date && update.date !== date ? undefined : update?.delay) ?? fix?.delay ?? 0;
    const day = calendar[row[0]].find(d => d.seconds - delayFor(d.date) >= row[2] - dwell &&
      d.seconds - delayFor(d.date) < row.at(-1) + dwell);
    if (!day && !fix) continue;
    const date = fix?.date || day?.date;
    const applies = update && (!update.date || update.date === date);
    if (applies && update.canceled) continue;
    const skipped = new Set(applies ? update.skipped : []);
    const closed = closures.some(c => {
      if (c.trip && c.trip !== id || c.route && c.route !== route || c.dir != null && c.dir !== dir ||
          c.end && c.end <= now) return false;
      if (!c.stop) return true;
      for (const [stop, seq] of calls) if (stop === c.stop) skipped.add(seq);
      return false;
    });
    if (closed) continue;
    const timed = [];
    for (let i = 0; i < calls.length; i++) {
      const [, seq, d] = calls[i];
      if (skipped.has(seq)) continue;
      const arrival = row[2 + i * 2], departure = row[3 + i * 2];
      // Published times are rounded to minutes. Two stops in the same
      // minute still need travel time and distinct doors-open intervals.
      const prev = timed.at(-1);
      const a = prev ? Math.max(arrival, prev.end + Math.max(1, (d - prev.d) / 14)) : arrival - dwell;
      timed.push({ seq, d, start: a, end: Math.max(departure, a + dwell) });
    }
    if (timed.length) runs.push({ id, index: row[1], fix, skipped, timed, delay: delayFor(date),
      t: day && day.seconds - delayFor(date) });
  }
  return runs;
}

function scheduled(timed, t) {
  for (let i = 0; i < timed.length; i++) {
    const { start, end, d } = timed[i];
    if (t < start) {
      if (!i) return;
      const prev = timed[i - 1], span = start - prev.end, u = t - prev.end;
      const ramp = Math.min(5, span / 2);
      const distance = u < ramp ? u * u / (2 * ramp) :
        u > span - ramp ? span - ramp - (span - u) ** 2 / (2 * ramp) : u - ramp / 2;
      return prev.d + (d - prev.d) * distance / (span - ramp);
    }
    if (t <= end) return d;
  }
}

function scheduledTarget(id, parts, t, timed, skipped, delay) {
  const d = scheduled(timed, t);
  if (!Number.isFinite(d)) return;
  for (const part of parts) {
    const s = part.at(d);
    if (s != null) return { id, part, s, skipped, source: 'schedule', delay };
  }
}

// A two-minute feed can span several stops. Find the point on the
// timetable corresponding to the fix, then advance through that same
// eased, dwell-aware curve. Steer towards the delayed next arrival.
function anchor({ part, s }, timed, fix, dueClock) {
  const d = part.distance(s);
  let lo = timed[0].start, hi = timed.at(-1).end;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (scheduled(timed, mid) < d - .001) lo = mid;
    else hi = mid;
  }
  const stop = timed.find(c => Math.abs(c.d - d) < .05);
  const start = stop ? (fix.status === 1 ? stop.start : stop.end) : hi;
  const next = timed.find(c => c.d > d + .05);
  const span = next && next.start - dueClock;
  const rate = span > 1 ? Math.max(.6, Math.min(1.4, (next.start - start) / span)) : 1;
  return { start, rate };
}

export function busService(config, initial = { trips: {}, patterns: [], services: [] }) {
  const { busRoute, projectBus, fixAge = 75, predict = 20 } = config;
  let data = initial, snapshot, second, runs;
  let candidates = tripWindows(data.trips, dwell);
  const routes = new Map(), last = new Map();
  function receive(live, replacement) {
    if (!Array.isArray(live?.vehicles) || !Number.isFinite(live.time)) return;
    if (snapshot && live.time < snapshot.time) return;
    if (live.version && live.version !== data.version) {
      if (replacement?.version !== live.version || !replacement?.patterns?.length || !replacement.services?.length || !replacement.shapes || !replacement.trips) return;
      data = replacement;
      candidates = tripWindows(data.trips, dwell);
      routes.clear();
      last.clear();
    }
    snapshot = live;
    second = undefined;
  }
  function route(index) {
    if (!routes.has(index)) routes.set(index, busRoute(data, data.patterns[index]));
    return routes.get(index);
  }
  // Cities with static stop details use the very same lanes as the
  // drivers. Multiple daily patterns often share one physical stop.
  function landings({ grouped = false } = {}) {
    const stops = new Map();
    for (const index of data.patterns.keys()) {
      for (const part of route(index)) for (const call of part.calls) {
        if (call.pads && !stops.has(call.id)) stops.set(call.id, call.pads);
      }
    }
    const pads = [...stops.values()];
    return grouped ? pads : pads.flat().filter(Boolean);
  }
  function sample(now) {
    if (second !== Math.floor(now)) {
      second = Math.floor(now);
      runs = active(data, candidates, snapshot, second, config);
      for (const [id, v] of last) if (!fresh(now, v.time, fixAge)) last.delete(id);
    }
    const result = [];
    for (const { id, index, fix, t, timed, skipped, delay } of runs) {
      const parts = route(index);
      // An explicit off-map report suppresses the timetable ghost. A
      // malformed on-map fix should leave scheduled service available.
      if (fix?.offMap) { last.delete(id); continue; }
      if (fix) {
        let state = last.get(id);
        if (!state || fix.time > state.time) {
          const hit = projectBus(parts, fix);
          if (!hit && !config.holdLastFix) {
            last.delete(id);
            if (config.interpolate && t != null) {
              const target = scheduledTarget(id, parts, t + now - second, timed, skipped, delay);
              if (target) result.push(target);
            }
            continue;
          }
          if (hit) {
            const same = state?.part === hit.part;
            const speed = same ? (hit.s - state.s) / (fix.time - state.time) : 5;
            if (same && Math.abs(hit.s - state.s) < 4 && fix.status !== 1) hit.s = state.s;
            state = { ...hit, time: fix.time, speed: fix.status === 1 ? 0 :
              Math.max(0, Math.min(14, fix.speed ?? speed)) };
            if (config.interpolate) state.clock = anchor(hit, timed, fix, t + fix.time - second);
            last.set(id, state);
          }
        }
        if (state && fresh(now, state.time, fixAge)) {
          const { part, s, speed, time, clock } = state;
          if (clock) {
            const age = Math.max(0, now - time);
            const d = scheduled(timed, clock.start + age * clock.rate);
            const target = age === 0 ? s : Number.isFinite(d) ? part.at(d) : null;
            if (target != null) result.push({ id, part, s: Math.max(s, target), skipped, source: 'live', delay });
            continue;
          }
          const next = part.calls.find(c => c.s > s && !skipped.has(c.seq));
          // Between reports ease towards the delayed arrival. A GPS
          // report at the stop takes priority over the prediction.
          const due = next && timed.find(c => c.seq === next.seq);
          const remaining = due && due.start - (t + time - second);
          const rate = remaining > 0 ? Math.min(speed, (next.s - s) / remaining) : speed;
          const target = Math.min(s + rate * Math.max(0, Math.min(predict, now - time)), next?.s ?? part.lane.length);
          result.push({ id, part, s: target, skipped, source: 'live', delay });
        }
        continue;
      }
      const target = scheduledTarget(id, parts, t + now - second, timed, skipped, delay);
      if (target) result.push(target);
    }
    return result;
  }
  return { receive, sample, landings, get version() { return data.version; } };
}
