import { current, quantity, number } from './environment.mjs';
import { fresh } from '../../src/cities/shared/EnvironmentData.js';

const names = ['visibility','ceilingHeight','ceiling','skyCover','temperature','dewpoint','relativeHumidity',
  'weather','snowfallAmount','snowLevel','probabilityOfPrecipitation'];
export function summitGrid(json, now) {
  const p = json?.properties;
  const sourceAt = Date.parse(p?.updateTime);
  if (!fresh(sourceAt, now, 24 * 60)) throw Error('Invalid forecast');
  const fields = {};
  for (const name of names) {
    const field = p[name];
    if (!Array.isArray(field?.values)) continue;
    // Only the next few intervals can be used before this cache expires.
    fields[name] = { uom: field.uom, values: field.values.filter(row =>
      typeof row?.validTime === 'string' && Date.parse(row.validTime.split('/')[0]) <= now + 10800000) };
  }
  if (!Object.values(fields).some(f => current(f, now))) throw Error('Missing forecast');
  return { sourceAt, fields, gridHeight: quantity(p.elevation, 'height') };
}

export function summitInterval({ fields }, now) {
  const read = key => current(fields[key], now);
  function degrees(q) {
    const v = number(q?.value);
    if (v == null) return null;
    return /degF$/i.test(q.uom) ? (v - 32) / 1.8 : /:K$/.test(q.uom) ? v - 273.15 : v;
  }
  const rows = read('weather')?.value;
  return { visibility: quantity(read('visibility'), 'visibility'),
    ceiling: quantity(read('ceilingHeight'), 'height') ?? quantity(read('ceiling'), 'height'),
    skyCover: quantity(read('skyCover')), temperature: degrees(read('temperature')), dewpoint: degrees(read('dewpoint')),
    humidity: quantity(read('relativeHumidity')), snowfall: quantity(read('snowfallAmount'), 'rain'),
    snowLevel: quantity(read('snowLevel'), 'height'), precipitation: quantity(read('probabilityOfPrecipitation')),
    weather: Array.isArray(rows) ? rows.map(r => r?.weather).join(' ').toLowerCase() : '' };
}
