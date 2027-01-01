import timetable from './bus-schedule.json?city-timetable' with { type: 'json' };
import { tripWindows, unpackTimetable } from '../shared/Timetable.js';
import { serviceDays } from './BusClock.js';
import { busRoute, projectBus } from './BusRoute.js';

const fresh = (now, time, age) => now - time <= age && now - time >= -10;
const dwell = 12;

// Only trips in the current service window need a lane. Run rows contain
// service, pattern, then the arrival/departure pair for each timing point.
function active(data, candidates, snapshot, now) {
  const days = serviceDays(now);
  const calendar = data.services.map(s => days.filter(d =>
    s.exceptions[d.date] ?? (+d.date >= s.start && +d.date <= s.end && s.days[d.weekday])));
  const fixes = new Map();
  for (const v of snapshot?.vehicles ?? []) {
    if (fresh(now, v.time, 75) && v.time > (fixes.get(v.trip)?.time ?? 0)) fixes.set(v.trip, v);
  }
  const closures = fresh(now, snapshot?.time, 180) ? snapshot.closures ?? [] : [];
  const runs = [];
  for (const [id, row] of candidates(days, fixes, snapshot?.trips)) {
    const pattern = data.patterns[row[1]], { calls, dir, route } = pattern;
    const change = snapshot?.trips?.[id];
    const fix = fixes.get(id);
    const update = fresh(now, change?.time, 180) ? change : null;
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
    if (timed.length) runs.push({ id, index: row[1], fix, skipped, timed, t: day && day.seconds - delayFor(date) });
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

export function busService(initial = timetable) {
  let data = unpackTimetable(initial), snapshot, second, runs;
  let candidates = tripWindows(data.trips, dwell);
  const routes = new Map(), last = new Map();
  function receive(live, replacement) {
    if (!Array.isArray(live?.vehicles)) return;
    if (live.version && live.version !== data.version) {
      if (replacement?.version !== live.version || !replacement?.patterns?.length || !replacement.trips) return;
      data = replacement;
      candidates = tripWindows(data.trips, dwell);
      routes.clear();
      last.clear();
    }
    if (snapshot && live.time < snapshot.time) return;
    snapshot = live;
    second = undefined;
  }
  function sample(now) {
    if (second !== Math.floor(now)) {
      second = Math.floor(now);
      runs = active(data, candidates, snapshot, second);
      for (const [id, v] of last) if (!fresh(now, v.time, 75)) last.delete(id);
    }
    const result = [];
    for (const { id, index, fix, t, timed, skipped } of runs) {
      if (!routes.has(index)) routes.set(index, busRoute(data, data.patterns[index]));
      const parts = routes.get(index);
      if (fix) {
        let state = last.get(id);
        if (!state || fix.time > state.time) {
          const hit = projectBus(parts, fix);
          if (hit) {
            const same = state?.part === hit.part;
            const speed = same ? (hit.s - state.s) / (fix.time - state.time) : 5;
            if (same && Math.abs(hit.s - state.s) < 4 && fix.status !== 1) hit.s = state.s;
            state = { ...hit, time: fix.time, speed: fix.status === 1 ? 0 :
              Math.max(0, Math.min(14, fix.speed ?? speed)) };
            last.set(id, state);
          }
        }
        if (state && fresh(now, state.time, 75)) {
          const { part, s, speed, time } = state;
          const next = part.calls.find(c => c.s > s && !skipped.has(c.seq));
          // Between reports ease towards the delayed arrival. A GPS
          // report at the stop takes priority over the prediction.
          const due = next && timed.find(c => c.seq === next.seq);
          const remaining = due && due.start - (t + time - second);
          const rate = remaining > 0 ? Math.min(speed, (next.s - s) / remaining) : speed;
          const target = Math.min(s + rate * Math.max(0, Math.min(20, now - time)), next?.s ?? part.lane.length);
          result.push({ id, part, s: target, skipped, source: 'live' });
        }
        // A valid report on an off-map portion suppresses its timetable ghost.
        continue;
      }
      const d = scheduled(timed, t + now - second);
      if (!Number.isFinite(d)) continue;
      for (const part of parts) {
        const s = part.at(d);
        if (s == null) continue;
        result.push({ id, part, s, skipped, source: 'schedule' });
        break;
      }
    }
    return result;
  }
  return { receive, sample, get version() { return data.version; } };
}
