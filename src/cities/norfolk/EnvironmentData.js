// No scene or network dependencies. Snapshot times are UTC milliseconds.
// Use civil time only at the boundary with CO-OPS and for the local clock.
export const minute = 60000;
const eastern = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit',
  day: '2-digit', hour: '2-digit', minute: '2-digit',
});
export function localTime(ms) {
  return Object.fromEntries(eastern.formatToParts(ms).filter(p => p.type !== 'literal').map(p => [p.type, +p.value]));
}

export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(n, hi));
export const fresh = (ms, now, minutes) => Number.isFinite(ms) && ms <= now + minute && now - ms <= minutes * minute;
export const fair = { cloud: 0.21, rain: 0, visibility: 16000, wind: 8, bearing: 230 };

// NOAA fractional-year approximation at downtown Norfolk. UTC solar
// minutes are equivalent to local clock minutes minus the Eastern offset,
// including on both sides of the skipped/repeated daylight-saving hour.
export function sunPosition(ms) {
  const year = new Date(ms).getUTCFullYear(), jan = Date.UTC(year, 0);
  const g = 2 * Math.PI * (ms - jan - 12 * 60 * minute) / (Date.UTC(year + 1, 0) - jan);
  const c = Math.cos, s = Math.sin, rad = Math.PI / 180;
  const eq = 229.18 * (0.000075 + 0.001868*c(g) - 0.032077*s(g) - 0.014615*c(2*g) - 0.040849*s(2*g));
  const dec = 0.006918 - 0.399912*c(g) + 0.070257*s(g) - 0.006758*c(2*g)
    + 0.000907*s(2*g) - 0.002697*c(3*g) + 0.00148*s(3*g);
  const lat = 36.846 * rad, hour = ((ms / minute % 1440 + eq) / 4 - 76.288 - 180) * rad;
  const up = s(lat)*s(dec) + c(lat)*c(dec)*c(hour);
  const east = -c(dec)*s(hour), north = c(lat)*s(dec) - s(lat)*c(dec)*c(hour);
  return { elevation: Math.asin(clamp(up, -1, 1)) / rad, bearing: (Math.atan2(east, north) / rad + 360) % 360 };
}

export function weatherAt(data, now) {
  if (!data || data.status === 'offline' || !fresh(data.fetchedAt, now, 16) ||
      !fresh(data.sourceAt, now, data.source === 'observation' ? 90 : 720)) return fair;
  const field = (key, max) => Number.isFinite(data[key]) ? clamp(data[key], 0, max) : fair[key];
  return { cloud: field('cloud', 1), rain: field('rain', 1), visibility: field('visibility', 100000),
    wind: field('wind', 160), bearing: field('bearing', 360) };
}

export function predictedAt(rows, ms) {
  if (!Array.isArray(rows) || !rows.length) return null;
  let low = 0, high = rows.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (rows[mid]?.[0] < ms) low = mid + 1;
    else high = mid;
  }
  const [b, v] = Array.isArray(rows[low]) ? rows[low] : [];
  if (b === ms && Number.isFinite(v)) return v;
  const [a, u] = Array.isArray(rows[low - 1]) ? rows[low - 1] : [];
  if (![a,b,u,v].every(Number.isFinite) || !(a < ms && ms < b) || b - a > 12 * minute) return null;
  return u + (v - u) * (ms - a) / (b - a);
}

export function waterAt(data, now) {
  const rows = fresh(data?.predictedAt, now, 180) ? data.predictions : null;
  const tide = predictedAt(rows, now);
  const live = fresh(data?.sourceAt, now, 30) && fresh(data?.fetchedAt, now, 18) && Number.isFinite(data?.feet);
  // Carry the observed surge, not the whole sample, forward along the curve.
  const then = live ? predictedAt(rows, data.sourceAt) : null;
  const feet = live ? data.feet + (then !== null && tide !== null ? tide - then : 0) : tide;
  // Compress feet above MLLW about local mid-tide. The quay is painted
  // at grade, so keep travel within the shallow skirt below its coping.
  return { status: live ? 'live' : tide !== null ? 'predicted' : 'offline', feet,
    offset: feet === null ? 0 : clamp((feet - 1.4) * 0.095, -0.18, 0.14) };
}

export function approach(value, target, dt, seconds) {
  return value + (target - value) * -Math.expm1(-Math.max(0, dt) / seconds);
}
