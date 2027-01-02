// Public NWS observations and forecasts, and NOAA CO-OPS six-minute heights.
// Only the local watcher talks to these services. No raw reports go on screen.
import { mkdir, readFile, stat } from 'node:fs/promises';
import { received } from '../src/cities/shared/DataFlow.js';
import { responseJSON } from './shared/dataFlow.mjs';
import { clamp, fair, fresh, localTime, minute, waterAt } from '../src/cities/norfolk/EnvironmentData.js';

const number = v => typeof v === 'number' && Number.isFinite(v) ? v :
  typeof v === 'string' && /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(v.trim()) && Number.isFinite(+v) ? +v : null;

function quantity(q, kind) {
  const v = number(q?.value);
  if (v === null || v < 0 || q.qualityControl === 'X') return null;
  const unit = (q.unitCode ?? q.uom ?? '').split(':').at(-1).toLowerCase();
  if (kind === 'wind') return v * ({ 'm_s-1': 3.6, 'm/s': 3.6, kt: 1.852, kn: 1.852, mph: 1.609344, 'mi_h-1': 1.609344 }[unit] ?? 1);
  if (kind === 'visibility') return v * ({ km: 1000, mi: 1609.344, '[mi_i]': 1609.344 }[unit] ?? 1);
  if (kind === 'rain') return v * ({ m: 1000, cm: 10, in: 25.4 }[unit] ?? 1);
  return v;
}

function current(field, now) {
  for (const row of field?.values ?? []) {
    const [start, span] = row.validTime.split('/');
    const d = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(span);
    if (!d) continue;
    const hours = (Number(d[1]) || 0) * 24 + (Number(d[2]) || 0) + (Number(d[3]) || 0)/60 + (Number(d[4]) || 0)/3600;
    const delta = now - Date.parse(start);
    if (delta >= 0 && delta < hours * 60 * minute) return { value: row.value, hours, uom: field.uom };
  }
}

function coverage(text) {
  if (/overcast|^cloudy|fog/i.test(text)) return 1;
  if (/mostly cloudy|broken/i.test(text)) return 0.78;
  if (/partly|scattered/i.test(text)) return 0.45;
  if (/mostly (clear|sunny)|few/i.test(text)) return 0.2;
  if (/clear|sunny|fair/i.test(text)) return 0;
}
function rain(text, mm) {
  if (/rain|drizzle|showers?|thunder/i.test(text)) {
    const rate = /heavy|thunder/i.test(text) ? 0.95 : /drizzle/i.test(text) ? 0.16 : /light|slight/i.test(text) ? 0.31 : 0.58;
    return /chance|possible/i.test(text) ? rate * 0.4 : rate;
  }
  if (mm > 0) return clamp(Math.sqrt(mm / 12), 0.12, 1);
  if (mm === 0 || /clear|sunny|cloud|fair|fog|mist|haze|snow/i.test(text)) return 0;
}
function describe(rows) {
  return Array.isArray(rows) ? rows.map(r => [r.intensity, r.weather].join(' ')).join(' ') : '';
}
function report(text, visibility) {
  return visibility ?? (/fog/i.test(text) ? 500 : /mist|haze/i.test(text) ? 2500 : null);
}

// Parse each endpoint independently. An absent value never overrides
// a valid zero (calm wind, clear sky, or very low visibility).
export function weatherSource(kind, json, now) {
  const p = json?.properties;
  const obs = kind === 'observation';
  const at = Date.parse(obs ? p?.timestamp : p?.updateTime ?? p?.generatedAt);
  if (!fresh(at, now, obs ? 90 : 720)) throw Error('missing or old NWS time');
  let cloud, wind, bearing, visibility, wet;
  if (obs) {
    const layers = (p.cloudLayers ?? []).map(l => ({ CLR: 0, SKC: 0, FEW: 0.18, SCT: 0.43, BKN: 0.78, OVC: 1, VV: 1 })[l.amount]).filter(Number.isFinite);
    const text = describe(p.presentWeather) + ' ' + (p.textDescription ?? '');
    cloud = layers.length ? Math.max(...layers) : coverage(text.trim());
    wind = quantity(p.windSpeed, 'wind');
    bearing = quantity(p.windDirection);
    visibility = report(text, quantity(p.visibility, 'visibility'));
    wet = rain(text, quantity(p.precipitationLastHour, 'rain'));
  } else if (kind === 'grid') {
    const q = name => current(p[name], now);
    const cover = quantity(q('skyCover'));
    if (cover !== null) cloud = cover / 100;
    wind = quantity(q('windSpeed'), 'wind');
    bearing = quantity(q('windDirection'));
    const text = describe(q('weather')?.value);
    visibility = report(text, quantity(q('visibility'), 'visibility'));
    const amount = q('quantitativePrecipitation'), mm = quantity(amount, 'rain');
    wet = rain(text, mm === null ? null : mm / amount.hours);
  } else {
    const hour = p.periods.find(row => Date.parse(row.startTime) <= now && now < Date.parse(row.endTime));
    if (!hour) throw Error('no current hourly period');
    const text = hour.shortForecast ?? '';
    const speeds = hour.windSpeed?.match?.(/\d+(?:\.\d+)?/g)?.map(Number);
    if (speeds?.length) wind = speeds.reduce((a,b) => a+b) / speeds.length * (/mph/i.test(hour.windSpeed) ? 1.609344 : 1);
    const index = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ').indexOf(hour.windDirection);
    if (index >= 0) bearing = index * 22.5;
    cloud = coverage(text);
    visibility = report(text);
    wet = rain(text);
  }
  const values = Object.fromEntries(Object.entries({ cloud, wind, bearing, visibility, rain: wet }).filter(([,v]) => Number.isFinite(v)));
  if (!Object.keys(values).length) throw Error('empty NWS report');
  return { at, values, fetchedAt: now };
}

export function weatherSnapshot(sources, now) {
  const values = { ...fair }, times = {};
  let source, match;
  for (const key of ['hourly', 'grid', 'observation']) {
    const row = sources[key];
    if (!fresh(row?.fetchedAt, now, 16) || !fresh(row?.at, now, key === 'observation' ? 90 : 720)) continue;
    Object.assign(values, row.values);
    times[key] = row.at;
    source = key;
    match = row;
  }
  const stale = !fresh(match?.fetchedAt, now, 6);
  return { ...values, source, times, sourceAt: match?.at ?? null, fetchedAt: match?.fetchedAt ?? null,
    status: !source ? 'offline' : stale ? 'cached' : source === 'observation' ? 'live' : 'forecast', stale };
}

// Resolve Eastern wall times by round-tripping both possible offsets.
// During the repeated hour, a prediction series must remain monotonic.
// For a single observation choose the latest occurrence not in the future.
function easternTime(t, now, previous) {
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(t)) return null;
  const wall = Date.parse(t.replace(' ', 'T') + ':00Z');
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 16) !== t.replace(' ', 'T')) return null;
  for (const hours of previous === null ? [5,4] : [4,5]) {
    const ms = wall + hours * 3600000;
    if (previous === null ? ms > now + minute : ms <= previous) continue;
    const { year, month, day, hour, minute: m } = localTime(ms);
    if (Date.UTC(year, month - 1, day, hour, m) === wall) return ms;
  }
  return null;
}

export function waterSource(kind, json, now) {
  if (json?.error) throw Error('CO-OPS error');
  const measured = kind === 'measured', points = [];
  for (const row of (measured ? json?.data : json?.predictions) ?? []) {
    const at = easternTime(row?.t, now, measured ? null : points.at(-1)?.[0] ?? -Infinity);
    const feet = number(row?.v);
    if (at !== null && feet !== null) points.push([at, feet]);
  }
  if (measured) {
    const [sourceAt, feet] = points.at(-1) ?? [];
    if (!fresh(sourceAt, now, 30)) throw Error('missing or old water level');
    return { sourceAt, feet, fetchedAt: now };
  }
  if (points.length < 2) throw Error('empty predictions');
  if (points[0][0] > now || points.at(-1)[0] < now) throw Error('predictions out of range');
  return { predictions: points, predictedAt: now };
}

export function waterSnapshot({ measured, predictions }, now) {
  const data = { fetchedAt: null, sourceAt: null, ...measured, ...predictions };
  const { status } = waterAt(data, now);
  if (status === 'predicted') {
    // Do not relabel an expired measurement as fresh. Publish the time
    // of the curve sample and its download, without a measured height.
    const [sourceAt] = data.predictions.findLast(([ms]) => ms <= now);
    return { ...predictions, sourceAt, fetchedAt: data.predictedAt, status, stale: true };
  }
  const stale = status !== 'live' || !fresh(data.fetchedAt, now, 7);
  return { ...data, status: stale && status === 'live' ? 'cached' : status, stale };
}

const nws = 'https://api.weather.gov/';
const noaa = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?station=8638610&datum=MLLW&time_zone=lst_ldt&units=english&format=json&application=comfy-ping-pong';
function predictionURL(now) {
  const { year, month, day } = localTime(now);
  const date = d => new Date(Date.UTC(year, month - 1, day + d)).toISOString().slice(0,10).replaceAll('-', '');
  return noaa + '&product=predictions&begin_date=' + date(-1) + '&end_date=' + date(1);
}
const feeds = [
  ['observation', 5, nws + 'stations/KORF/observations/latest'],
  ['grid', 5, nws + 'gridpoints/AKQ/90,52'],
  ['hourly', 5, nws + 'gridpoints/AKQ/90,52/forecast/hourly'],
  ['measured', 6, noaa + '&product=water_level&date=latest'],
  ['predictions', 60, predictionURL],
];

async function request(url) {
  const headers = { 'User-Agent': 'comfy-ping-pong/1.0 Norfolk environment watcher',
    Accept: url.startsWith(nws) ? 'application/geo+json' : 'application/json' };
  return fetch(url, { headers, signal: AbortSignal.timeout(10000) });
}

// Count periods as received, including future ones, independently of
// which sample the scene uses. A grid record is one timed field value.
function recordsIn(key, data) {
  if (data?.error) return null;
  const p = data?.properties;
  if (key === 'observation') return Number.isFinite(Date.parse(p?.timestamp)) ? 1 : null;
  if (key === 'grid') {
    const fields = Object.values(p ?? {}).filter(f => Array.isArray(f?.values));
    return fields.length ? fields.reduce((n, f) => n + f.values.length, 0) : null;
  }
  const rows = key === 'measured' ? data?.data : key === 'predictions' ? data?.predictions : p?.periods;
  if (!Array.isArray(rows)) return null;
  const valid = key === 'hourly' ? r => r?.startTime && r.endTime : r => r?.t && r.v != null;
  return rows.every(valid) ? rows.length : null;
}

// Separate clocks, requests and serial publication queues. The 20-second
// heartbeat restores lost files after a build without calling either API.
export function environmentWatcher(dist, publish, { read = request, clock = Date.now, cache, flow } = {}) {
  const sources = {}, next = {}, writes = {}, previous = {};
  function save(name) {
    writes[name] = (writes[name] ?? Promise.resolve()).then(async () => {
      const file = new URL('__' + name + '.json', dist);
      const value = (name === 'weather' ? weatherSnapshot : waterSnapshot)(sources, clock());
      const key = JSON.stringify(value);
      if (previous[name] === key && await stat(file).catch(() => false)) return;
      await mkdir(dist, { recursive: true });
      await publish(file, value);
      previous[name] = key;
    }).catch(e => console.warn(name, e.message));
    return writes[name];
  }
  async function refresh([key, minutes, url]) {
    const now = clock();
    if (now < next[key]) return;
    const first = !next[key];
    next[key] = now + minutes * minute;
    const file = cache && new URL(key + '.json', cache);
    if (first && file) {
      // A restart must not spend another request on a fresh sample.
      try {
        const { attemptedAt, ...saved } = JSON.parse(await readFile(file, 'utf8'));
        const at = saved.fetchedAt ?? saved.predictedAt;
        if (fresh(at, now, minutes * 3)) sources[key] = saved;
        const last = attemptedAt ?? at;
        if (fresh(last, now, minutes)) {
          next[key] = last + minutes * minute;
          return save(key === 'predictions' || key === 'measured' ? 'water' : 'weather');
        }
      } catch { /* Cold start or interrupted cache. */ }
    }
    const weather = typeof url === 'string' && url.startsWith(nws);
    const sample = { attemptedAt: now, ok: false };
    try {
      const result = await read(typeof url === 'function' ? url(now) : url);
      const data = await responseJSON(result, sample);
      if (flow) {
        try {
          const records = sample.empty ? 0 : recordsIn(key, data);
          sample.ok = records !== null;
          sample.records = records ?? 0;
        } catch { console.warn('Data flow count unavailable'); }
      }
      if (!sample.empty) sources[key] = (weather ? weatherSource : waterSource)(key, data, clock());
    } catch {
      console.warn(key, 'environment reading unavailable');
    } finally {
      received(flow, weather ? 'weather' : 'water', sample);
    }
    // Keep the request clock separate from sample freshness. A failed
    // request neither resets the observation's age nor invites a retry
    // before the next slot if the watcher restarts.
    if (file) await publish(file, { ...sources[key], attemptedAt: now }).catch(e => console.warn(key, e.message));
    await save(weather ? 'weather' : 'water');
  }
  return () => Promise.allSettled([save('weather'), save('water'), ...feeds.map(refresh)]);
}
