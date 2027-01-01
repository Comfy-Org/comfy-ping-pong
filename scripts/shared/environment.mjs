// Public NWS observations and forecasts.
// Only the local watcher talks to these services. No raw reports go on screen.
import { mkdir, readFile, stat } from 'node:fs/promises';
import { clamp, fair, fresh, minute } from '../../src/cities/shared/EnvironmentData.js';

export const number = v => typeof v === 'number' && Number.isFinite(v) ? v :
  typeof v === 'string' && /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(v.trim()) && Number.isFinite(+v) ? +v : null;

export function quantity(q, kind) {
  const v = number(q?.value);
  if (v === null || v < 0 || q.qualityControl === 'X') return null;
  const unit = (q.unitCode ?? q.uom ?? '').split(':').at(-1).toLowerCase();
  if (kind === 'wind') return v * ({ 'm_s-1': 3.6, 'm/s': 3.6, kt: 1.852, kn: 1.852, mph: 1.609344, 'mi_h-1': 1.609344 }[unit] ?? 1);
  if (kind === 'height') return v * ({ ft: .3048, '[ft_i]': .3048, km: 1000 }[unit] ?? 1);
  if (kind === 'visibility') return v * ({ km: 1000, mi: 1609.344, '[mi_i]': 1609.344 }[unit] ?? 1);
  if (kind === 'rain') return v * ({ m: 1000, cm: 10, in: 25.4 }[unit] ?? 1);
  return v;
}

function humidity(q) {
  const percent = quantity(q);
  return percent !== null && percent <= 100 ? percent / 100 : null;
}

export function current(field, now) {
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
export function weatherSource(kind, json, now, detailed = false) {
  const p = json?.properties;
  const obs = kind === 'observation';
  const at = Date.parse(obs ? p?.timestamp : p?.updateTime ?? p?.generatedAt);
  if (!fresh(at, now, obs ? 90 : 720)) throw Error('missing or old NWS time');
  let cloud, wind, bearing, visibility, wet, gust, cloudBase, moisture;
  if (obs) {
    const decks = Array.isArray(p.cloudLayers) ? p.cloudLayers.filter(Boolean) : [];
    const layers = decks.map(l => ({ CLR: 0, SKC: 0, FEW: 0.18, SCT: 0.43, BKN: 0.78, OVC: 1, VV: 1 })[l.amount]).filter(Number.isFinite);
    const text = describe(p.presentWeather) + ' ' + (p.textDescription ?? '');
    cloud = layers.length ? Math.max(...layers) : coverage(text.trim());
    if (detailed) {
      // Use the lowest measured cloud deck. Clear reports can have
      // a base of zero, which would otherwise look like ground fog.
      const bases = decks.filter(l => /^(FEW|SCT|BKN|OVC|VV)$/.test(l.amount))
        .map(l => quantity(l.base, 'height')).filter(Number.isFinite);
      if (bases.length) cloudBase = Math.min(...bases);
      gust = quantity(p.windGust, 'wind');
      moisture = humidity(p.relativeHumidity);
    }
    wind = quantity(p.windSpeed, 'wind');
    bearing = quantity(p.windDirection);
    visibility = report(text, quantity(p.visibility, 'visibility'));
    wet = rain(text, quantity(p.precipitationLastHour, 'rain'));
  } else if (kind === 'grid') {
    const q = name => current(p[name], now);
    const cover = quantity(q('skyCover'));
    if (cover !== null) cloud = cover / 100;
    if (detailed) {
      cloudBase = quantity(q('ceiling'), 'height');
      gust = quantity(q('windGust'), 'wind');
      moisture = humidity(q('relativeHumidity'));
    }
    wind = quantity(q('windSpeed'), 'wind');
    bearing = quantity(q('windDirection'));
    const text = describe(q('weather')?.value);
    visibility = report(text, quantity(q('visibility'), 'visibility'));
    const amount = q('quantitativePrecipitation'), mm = quantity(amount, 'rain');
    wet = rain(text, mm === null ? null : mm / amount.hours);
  } else {
    const hour = p.periods.find(row => Date.parse(row.startTime) <= now && now < Date.parse(row.endTime));
    if (!hour) throw Error('no current hourly period');
    if (detailed) moisture = humidity(hour.relativeHumidity);
    const text = hour.shortForecast ?? '';
    const speeds = hour.windSpeed?.match?.(/\d+(?:\.\d+)?/g)?.map(Number);
    if (speeds?.length) wind = speeds.reduce((a,b) => a+b) / speeds.length * (/mph/i.test(hour.windSpeed) ? 1.609344 : 1);
    const index = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ').indexOf(hour.windDirection);
    if (index >= 0) bearing = index * 22.5;
    cloud = coverage(text);
    visibility = report(text);
    wet = rain(text);
  }
  const values = Object.fromEntries(Object.entries({ cloud, wind, bearing, visibility, rain: wet, gust, cloudBase, humidity: moisture }).filter(([,v]) => Number.isFinite(v)));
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

const nws = 'https://api.weather.gov/';
async function request(url, agent) {
  const headers = { 'User-Agent': agent,
    Accept: url.startsWith(nws) ? 'application/geo+json' : 'application/json' };
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json();
}

// Each endpoint keeps its own cadence and each file a serial write queue.
// The heartbeat restores a lost snapshot without changing sample times.
export function watchEnvironment(dist, publish, { station, grid, agent, prefix = '', water, detailed = false },
  { read = url => request(url, agent), clock = Date.now, cache } = {}) {
  const forecast = nws + 'gridpoints/' + grid;
  const feeds = [
    ['observation', 5, nws + 'stations/' + station + '/observations/latest'],
    ['grid', 5, forecast],
    ['hourly', 5, forecast + '/forecast/hourly'],
    ...(water?.feeds ?? []),
  ];
  const pending = new Set();
  const sources = {}, next = {}, writes = {}, previous = {};
  function save(name) {
    writes[name] = (writes[name] ?? Promise.resolve()).then(async () => {
      const file = new URL('__' + prefix + name + '.json', dist);
      const value = (name === 'weather' ? weatherSnapshot : water.snapshot)(sources, clock());
      const key = JSON.stringify(value);
      if (previous[name] === key && await stat(file).catch(() => false)) return;
      await mkdir(dist, { recursive: true });
      await publish(file, value);
      previous[name] = key;
    }).catch(e => console.warn(name, e.message));
    return writes[name];
  }
  async function refresh(feed) {
    const [key, minutes] = feed;
    const now = clock();
    if (pending.has(key)) return;
    if (now < next[key]) return;
    const first = !next[key];
    next[key] = now + minutes * minute;
    pending.add(key);
    try { await sample(feed, first, now); } finally { pending.delete(key); }
  }
  async function sample([key, minutes, url], first, now) {
    const weather = typeof url === 'string' && url.startsWith(nws);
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
          return save(weather ? 'weather' : 'water');
        }
      } catch { /* Cold start or interrupted cache. */ }
    }
    try {
      const data = await read(typeof url === 'function' ? url(now) : url);
      sources[key] = weather ? weatherSource(key, data, clock(), detailed) : water.parse(key, data, clock());
    } catch (e) { console.warn(key, e.message); }
    // Keep the request clock separate from sample freshness. A failed
    // request neither resets the observation's age nor invites a retry
    // before the next slot if the watcher restarts.
    if (file) await publish(file, { ...sources[key], attemptedAt: now }).catch(e => console.warn(key, e.message));
    await save(weather ? 'weather' : 'water');
  }
  return () => Promise.allSettled([save('weather'), water && save('water'), ...feeds.map(refresh)]);
}
