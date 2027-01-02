import { clamp, fresh, minute } from './EnvironmentData.js';
import { clipRing, inside } from './Clip.js';

function number(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return NaN;
  return /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(String(value).trim()) ? Number(value) : NaN;
}
function utc(time) {
  return /^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(time) ? Date.parse(time.replace(' ', 'T') + 'Z') : NaN;
}

export function temperature(body, now) {
  const row = body?.data?.[0], sourceAt = utc(row?.t), value = number(row?.v);
  if (body?.error || !fresh(sourceAt, now, 45) || !(value >= -60 && value <= 60)) throw Error('Unavailable temperature');
  return { sourceAt, value, count: 1 };
}

// The subordinate station reports extrema and slacks, not a continuous
// instrument reading. Convert once into signed metres per second.
export function predictions(body, now, station) {
  const rows = body?.current_predictions?.cp;
  if (body?.error || !Array.isArray(rows)) throw Error('Unavailable predictions');
  const events = rows.map(row => {
    const at = utc(row.Time), type = String(row.Type).toLowerCase();
    const unit = String(row.units ?? row.Units ?? body.current_predictions.units ?? 'cm/s').toLowerCase().split(',').at(-1).trim();
    const scale = /^(cm\/s|cm\/sec|centimeters per second)$/.test(unit) ? .01 :
      /^(m\/s|m\/sec|meters per second)$/.test(unit) ? 1 : /^(kt|knots?)$/.test(unit) ? .514444 : NaN;
    const speed = number(row.Velocity_Major) * scale;
    const bearing = number(speed < 0 ? row.meanEbbDir : row.meanFloodDir);
    if (!Number.isFinite(at) || !(Math.abs(speed) <= 6) || !(bearing >= 0 && bearing <= 360) ||
        !(speed === 0 ? type.includes('slack') : type.includes(speed > 0 ? 'flood' : 'ebb')))
      throw Error('Invalid current event');
    return { at, speed, bearing };
  }).sort((a,b) => a.at-b.at);
  if (!currentAt({ events }, now)) throw Error('No bracketing predictions');
  return { station, events, count: events.length, sourceAt: events[0].at };
}

export function currentAt(data, now) {
  if (!Array.isArray(data?.events) || data.stale || data.status === 'offline') return null;
  const i = data.events.findIndex(e => e?.at > now);
  if (i <= 0) return null;
  const a = data.events[i-1], b = data.events[i];
  if (!a || b.at-a.at > 9*60*minute || !(a.at <= now) ||
      ![a,b].every(e => Number.isFinite(e.at) && Number.isFinite(e.speed) && Math.abs(e.speed) <= 6 &&
        Number.isFinite(e.bearing) && e.bearing >= 0 && e.bearing <= 360)) return null;
  const t = (now-a.at)/(b.at-a.at);
  const speed = a.speed + (b.speed-a.speed) * (.5-.5*Math.cos(Math.PI*t));
  return { speed, bearing: a.speed ? a.bearing : b.bearing, sourceAt: a.at };
}

export function seaSmoke(data, now, hour, wind) {
  if (!data || data.stale || data.status === 'offline' || ![data.water, data.air].every(r =>
    fresh(r?.sourceAt, now, 45) && Number.isFinite(r.value))) return 0;
  return clamp((data.water.value-data.air.value-8)/6) * clamp((10-data.air.value)/7) *
    clamp(1-Math.abs(hour-7)/3) * clamp((20-wind)/15);
}

// Encoded coordinates are latitude first, in hundred-thousandths of a
// degree. Reject partial, runaway or malformed deltas before projection.
export function decodeLine(text, project) {
  if (typeof text !== 'string' || !text.length || text.length > 120000) throw Error('Invalid polyline');
  let i=0, lat=0, lon=0;
  function delta() {
    let value=0;
    for (let shift=0; shift<=25; shift+=5) {
      const c = text.charCodeAt(i++)-63;
      if (!(c >= 0 && c < 64)) throw Error('Incomplete polyline');
      value += (c & 31) * 2**shift;
      if (c < 32) return value & 1 ? -(value+1)/2 : value/2;
    }
    throw Error('Invalid delta');
  }
  const result = [];
  while (i < text.length) {
    lat += delta(); lon += delta();
    if (Math.abs(lat)>9000000 || Math.abs(lon)>18000000) throw Error('Invalid coordinates');
    result.push(project(lat/1e5, lon/1e5));
  }
  return result;
}

export function outageTile(data, { project, boundary }) {
  if (!Array.isArray(data?.file_data)) throw Error('Unknown outage tile');
  const points = [], areas = [];
  let clustered = false;
  for (const { geom, desc } of data.file_data) {
    if (!desc || !geom) throw Error('Missing outage geometry');
    if (desc.cluster === true) { clustered = true; continue; }
    if (/restored|resolved|closed|cancelled/i.test(desc.status) || desc.active === false) continue;
    const list = value => Array.isArray(value) ? value.flat(2) : value ? [value] : [];
    if (list(geom.a).length) {
      // Even-odd fill keeps holes and disjoint parts of the same record.
      const rings = [];
      for (const path of list(geom.a)) {
        const ring = decodeLine(path, project);
        if (ring.length > 2 && ring[0].every((v,i) => v === ring.at(-1)[i])) ring.pop();
        if (ring.length >= 3) rings.push(...clipRing(ring,boundary));
      }
      if (rings.length) areas.push(rings);
    } else {
      if (!geom.p) throw Error('Missing point');
      for (const p of list(geom.p)) for (const xy of decodeLine(p,project))
        if (inside(boundary,xy)) points.push(xy);
    }
  }
  return { points, areas, clustered, count:data.file_data.length };
}

// Refine only quadrants that intersect actual city land. At this scale
// Web Mercator tile borders are constant latitude or longitude.
export function outageTiles({ project, boundary }, parent = '') {
  const result = [];
  function visit(key, x, y, span) {
    const lon = u => u*360-180, lat = v => Math.atan(Math.sinh(Math.PI*(1-2*v)))*180/Math.PI;
    const corners = [[x,y],[x+span,y],[x+span,y+span],[x,y+span]].map(([u,v]) => project(lat(v),lon(u)));
    if (!clipRing(boundary,corners).length) return;
    if (key.length === (parent ? parent.length+1 : 10)) { result.push(key); return; }
    const half = span/2;
    for (let i=0;i<4;i++) if (key.length >= parent.length || +parent[key.length] === i)
      visit(key+i, x+(i%2)*half, y+(i>>1)*half, half);
  }
  visit('',0,0,1);
  return result;
}
