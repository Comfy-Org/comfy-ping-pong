import { axes, projectVehicle } from './TideRoute.js';
import timetable from './tide-schedule.json' with { type: 'json' };

const local = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit',
  day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
const clearance = 14.6, dwell = 18;
const clamp = (x, limit) => Math.min(limit, Math.max(0, x));

// Seconds are local service-day seconds, including GTFS times beyond 24:00.
// Ease in and out of a constant-speed run, with a level stop at each island.
function run(mont, mac, now, source) {
  const dir = +(mac < mont), axis = axes[dir];
  const a = Math.min(mont, mac), b = Math.max(mont, mac);
  const start = dir ? axis.length - clearance : clearance;
  const end = axis.length - start;
  const first = dir ? axis.mac : axis.mont, last = dir ? axis.mont : axis.mac;
  const t = now - a;
  if (t < -22 || now > b + dwell + 22) return;
  let distance;
  if (t < 0) distance = first + (start - first) * (t / 22) ** 2;
  else if (t <= dwell) distance = first;
  else if (now < b) {
    const span = b - a - dwell, u = t - dwell, ramp = Math.min(8, span / 2);
    const travel = u < ramp ? u * u / (2 * ramp) :
      (span - u < ramp ? span - ramp - (span - u) ** 2 / (2 * ramp) : u - ramp / 2);
    distance = first + (last - first) * travel / (span - ramp);
  } else distance = last + (end - last) * (Math.max(0, now - b - dwell) / 22) ** 2;
  return { dir, distance, source };
}

function activeRuns(now, schedule) {
  const parts = Object.fromEntries(local.formatToParts(now * 1000).map(p => [p.type, +p.value]));
  const seconds = parts.hour * 3600 + parts.minute * 60 + parts.second;
  const result = [];
  let inService = false;
  for (const offset of [0, 1]) {
    const day = new Date(Date.UTC(parts.year, parts.month - 1, parts.day - offset));
    const date = +day.toISOString().slice(0, 10).replaceAll('-', '');
    const t = seconds + offset * 86400;
    for (const service of schedule) {
      if (!(service.exceptions[date] ?? (date >= service.start && date <= service.end && service.days[day.getUTCDay()]))) continue;
      const runs = service.runs;
      if (!runs.length || t < runs[0][0] - 240 || t > runs.at(-1)[0] + 240) continue;
      inService = true;
      for (const [mont, mac] of runs) {
        if (t >= Math.min(mont, mac) - 22 && t <= Math.max(mont, mac) + dwell + 22)
          result.push([mont, mac, t]);
      }
    }
  }
  // Respect real headways. Outside service hours or past the published
  // calendar, alternate the tracks every five minutes.
  return inService ? result : null;
}

function scheduledCars(now, runs) {
  if (!runs) {
    const phase = now % 600;
    const car = phase < 300 ? run(22, 142, phase, 'loop') : run(142, 22, phase - 300, 'loop');
    return car ? [car] : [];
  }
  return runs.map(([mont, mac, t]) => run(mont, mac, t + now % 1, 'schedule')).filter(Boolean);
}

export function scheduledAt(now, schedule = timetable) {
  return scheduledCars(now, activeRuns(Math.floor(now), schedule));
}

// Work in metres along each track. A new GPS fix changes the target,
// never the drawn transform. Limit catch-up, stop before crossing an
// island even if two reports straddle it, and ignore backwards GPS jitter.
function follow(axis, prev, fix, now) {
  const sign = axis.dir ? -1 : 1;
  const { distance, time, stopped, speed } = fix;
  const stops = axis.dir ? [axis.mac, axis.mont] : [axis.mont, axis.mac];
  const near = stops.find(s => Math.abs(s - distance) <= (s === axis.mac ? 16 : 9));
  if (!prev || now - prev.now > 75 || (prev.distance - distance) * sign > 120) {
    prev = { distance: near ?? distance, now, time, raw: distance, rate: 4, next: 0 };
    while (prev.next < stops.length && (stops[prev.next] - prev.distance) * sign < 0) prev.next++;
  }
  if (time > prev.time) {
    prev.rate = clamp(sign * (distance - prev.raw) / (time - prev.time), 11);
    prev.time = time;
    prev.raw = distance;
  }
  const target = stopped || near != null ? near ?? distance :
    distance + sign * clamp(now - time, 20) * clamp(speed ?? prev.rate, 11);
  const dt = clamp(now - prev.now, 1);
  prev.now = now;
  const gap = (target - prev.distance) * sign;
  const stop = stops[prev.next];
  const remaining = stop == null ? Infinity : (stop - prev.distance) * sign;
  if (remaining < 0.05) {
    prev.distance = stop;
    prev.until ??= now + dwell;
    if (now >= prev.until && gap > 0) {
      prev.next++;
      prev.until = undefined;
    }
  } else {
    const rate = Math.min(12, Math.sqrt(2 * remaining), Math.max(0, gap / 4 + prev.rate));
    prev.distance += sign * Math.min(remaining, Math.max(0, gap), dt * rate);
  }
  return prev;
}

export function tideService() {
  let fixes = [], schedules = timetable, second, runs;
  const history = new Map();
  function receive(data) {
    if (!Array.isArray(data?.vehicles)) return;
    fixes = [];
    for (const fix of data.vehicles) {
      if (!Number.isFinite(fix?.time)) continue;
      const projected = projectVehicle(fix);
      if (projected) fixes.push({ ...fix, ...projected });
    }
    second = undefined;
    if (data.schedule?.length) schedules = data.schedule;
  }
  function sample(now) {
    const cars = [], active = new Set();
    for (const fix of fixes) {
      if (now - fix.time > 75 || fix.time > now + 10) continue;
      const { dir } = fix, axis = axes[dir], key = fix.run ?? dir;
      const state = follow(axis, history.get(key), fix, now);
      history.set(key, state);
      active.add(key);
      if (state.distance >= clearance && state.distance <= axis.length - clearance)
        cars.push({ dir, distance: state.distance, source: 'live' });
    }
    for (const key of history.keys()) if (!active.has(key)) history.delete(key);
    if (cars.length) return cars;
    if (second !== Math.floor(now)) {
      second = Math.floor(now);
      runs = activeRuns(second, schedules);
    }
    return scheduledCars(now, runs);
  }
  return { receive, sample };
}
