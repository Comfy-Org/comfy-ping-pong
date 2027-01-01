// No scene or network dependencies. Snapshot times are UTC milliseconds.
// Use civil time only at the boundary with CO-OPS and for the local clock.
export const minute = 60000;
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(n, hi));
export const fresh = (ms, now, minutes) => Number.isFinite(ms) && ms <= now + minute && now - ms <= minutes * minute;
export const fair = { cloud: 0.21, rain: 0, visibility: 16000, wind: 8, bearing: 230 };

export function environmentData({ latitude, longitude, timeZone }) {
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  function localTime(ms) {
    return Object.fromEntries(clock.formatToParts(ms).filter(p => p.type !== 'literal').map(p => [p.type, +p.value]));
  }

  // NOAA fractional-year approximation. UTC solar
  // minutes are equivalent to local clock minutes minus the local offset,
  // including on both sides of the skipped/repeated daylight-saving hour.
  function sunPosition(ms) {
    const year = new Date(ms).getUTCFullYear(), jan = Date.UTC(year, 0);
    const g = 2 * Math.PI * (ms - jan - 12 * 60 * minute) / (Date.UTC(year + 1, 0) - jan);
    const c = Math.cos, s = Math.sin, rad = Math.PI / 180;
    const eq = 229.18 * (0.000075 + 0.001868*c(g) - 0.032077*s(g) - 0.014615*c(2*g) - 0.040849*s(2*g));
    const dec = 0.006918 - 0.399912*c(g) + 0.070257*s(g) - 0.006758*c(2*g)
      + 0.000907*s(2*g) - 0.002697*c(3*g) + 0.00148*s(3*g);
    const lat = latitude * rad, hour = ((ms / minute % 1440 + eq) / 4 + longitude - 180) * rad;
    const up = s(lat)*s(dec) + c(lat)*c(dec)*c(hour);
    const east = -c(dec)*s(hour), north = c(lat)*s(dec) - s(lat)*c(dec)*c(hour);
    return { elevation: Math.asin(clamp(up, -1, 1)) / rad, bearing: (Math.atan2(east, north) / rad + 360) % 360 };
  }

  // Find the two crossings of the apparent upper limb, around solar noon
  // on this civil date. No assumptions about the local UTC or DST offset.
  function daylightHours(ms) {
    const { year, month, day } = localTime(ms);
    const noon = Date.UTC(year, month - 1, day, 12) - longitude * 4 * minute;
    function event(sign) {
      let a = noon, b = noon + sign * 720 * minute;
      if (sunPosition(a).elevation < -.833 || sunPosition(b).elevation > -.833) return null;
      for (let i = 0; i < 20; i++) {
        const mid = (a + b) / 2;
        if (sunPosition(mid).elevation > -.833) a = mid;
        else b = mid;
      }
      return Math.round((a + b) / 2);
    }
    return { sunrise: event(-1), sunset: event(1) };
  }
  return { localTime, sunPosition, daylightHours };
}

export function weatherAt(data, now) {
  if (!data || data.status === 'offline' || !fresh(data.fetchedAt, now, 16) ||
      !fresh(data.sourceAt, now, data.source === 'observation' ? 90 : 720)) return fair;
  const field = (key, max) => Number.isFinite(data[key]) ? clamp(data[key], 0, max) : fair[key];
  return { cloud: field('cloud', 1), rain: field('rain', 1), visibility: field('visibility', 100000),
    wind: field('wind', 160), bearing: field('bearing', 360) };
}

// Heights are metres above ground, speeds km/h. A gust is a peak,
// never a replacement for sustained wind. Humidity is a fraction.
export function skyWeather(data, now) {
  const weather = data?.stale ? fair : weatherAt(data, now);
  const valid = weather !== fair;
  const peak = valid && Number.isFinite(data.gust) ? data.gust : 0;
  const base = valid && Number.isFinite(data.cloudBase) ? data.cloudBase : 1800;
  const humidity = valid && Number.isFinite(data.humidity) ? clamp(data.humidity) : .55;
  return { ...weather, humidity, gust: clamp(peak, weather.wind, 160), cloudBase: clamp(base, 90, 11000) };
}

// A visual drying time constant in seconds. Shelter from sunlight and
// near-saturated air prolong the sheen. Keep the surface response bounded.
export function dryingTime(humidity, wind, sunshine = 0) {
  return 460 + 230 * clamp(humidity) - 160 * clamp(wind / 32) - 210 * clamp(sunshine);
}

export function approach(value, target, dt, seconds) {
  return value + (target - value) * -Math.expm1(-Math.max(0, dt) / seconds);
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

export function waterAt(data, now, { mid, scale, min, max }) {
  const rows = fresh(data?.predictedAt, now, 180) ? data.predictions : null;
  const tide = predictedAt(rows, now);
  const live = fresh(data?.sourceAt, now, 30) && fresh(data?.fetchedAt, now, 18) && Number.isFinite(data?.feet);
  // Carry the observed surge, not the whole sample, forward along the curve.
  const then = live ? predictedAt(rows, data.sourceAt) : null;
  const feet = live ? data.feet + (then !== null && tide !== null ? tide - then : 0) : tide;
  // Compress feet above MLLW about local mid-tide. The quay is painted
  // at grade, so keep travel within the shallow skirt below its coping.
  return { status: live ? 'live' : tide !== null ? 'predicted' : 'offline', feet,
    offset: feet === null ? 0 : clamp((feet - mid) * scale, min, max) };
}
