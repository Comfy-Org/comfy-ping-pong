import { createHash } from 'node:crypto';
import { across } from '../../src/cities/shared/Polygon.js';

export function projectPoint(geometry, project) {
  if (geometry?.type !== 'Point' || !Array.isArray(geometry.coordinates)) return;
  const [lon, lat] = geometry.coordinates;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
  const p = project(lat,lon);
  return p?.every(Number.isFinite) ? p : undefined;
}

const normalize = s => String(s ?? '').toLowerCase().replace(/\b(saint|st|street|avenue|ave|road|rd|boulevard|blvd|dr|drive|east|west|north|south|e|w|n|s)\b/g,'').replace(/[^a-z0-9]/g,'');
function nearest(lines, x, z, name, range) {
  let best;
  for (const road of lines) {
    const { pts, width } = road;
    for (let i = 1; i < pts.length; i++) {
      const [a,b] = pts[i-1], dx = pts[i][0]-a, dz = pts[i][1]-b;
      const length = Math.hypot(dx,dz);
      if (!length) continue;
      const u = dx/length, v = dz/length;
      const t = Math.min(length, Math.max(0, (x-a)*u + (z-b)*v));
      const px = a + t*u, pz = b + t*v, d = Math.hypot(x-px,z-pz);
      if (d > range) continue;
      const score = d - (name && normalize(road.name) === name ? 14 : 0);
      if (!best || score < best.score) best = { x:px, z:pz, u, v, width, score, road };
    }
  }
  return best;
}

// Heading points along local +Z. Reserve only a narrow strip by the
// curb, with an open walkway alongside it. Never snap across the border.
export function streetSnap({ roads, paths, buildings, inside, direction }) {
  const sidewalks = paths.filter(p => p.kind === 'sidewalk');
  function clear(x,z) {
    return inside(x,z) && !buildings.some(({box,ring}) => x >= box.minX && x <= box.maxX &&
      z >= box.minZ && z <= box.maxZ && across(ring,z).some(([a,b]) => x >= a && x <= b));
  }
  return ([x,z], kind, name, side, compass) => {
    if (!inside(x,z)) return;
    const road = nearest(roads,x,z,normalize(name),35);
    if (!road) return;
    const walk = ['scaffold','sidewalk','utility'].includes(kind);
    let { u,v } = road;
    const right = (z-road.z)*u - (x-road.x)*v;
    const dir = compass && direction(compass);
    if (!road.road.oneWay && (dir ? u*dir[0]+v*dir[1] < 0 : right < 0)) { u = -u; v = -v; }
    const sign = walk ? (right < 0 ? -1 : 1) * (u === road.u && v === road.v ? 1 : -1) : side === 'left' ? -1 : 1;
    const offset = walk ? road.width/2+0.78 : side === 'left' && !road.road.oneWay ? -0.55 : road.width/2-0.7;
    let px = road.x - sign*v*offset, pz = road.z + sign*u*offset;
    if (walk) {
      const path = nearest(sidewalks,px,pz,'',3.5);
      if (path && Math.abs(path.u*u+path.v*v) > .85) {
        const toCurb = ((road.z-path.z)*path.u - (road.x-path.x)*path.v) < 0 ? -1 : 1;
        const margin = Math.max(0,path.width/2-.48)*toCurb;
        px = path.x - path.v*margin;
        pz = path.z + path.u*margin;
        u = path.u; v = path.v;
      }
    }
    for (const a of [-3,0,3]) for (const b of [-.48,.48]) {
      if (!clear(px+a*u-b*v,pz+a*v+b*u)) return;
    }
    return { x:px,z:pz,heading:Math.atan2(u,v) };
  };
}

const ms = sec => Number.isFinite(sec) && sec > 0 ? sec * 1000 : null;
export function roadEvents(key, body, { project, bridge, snap }, now) {
  if (body?.type !== 'FeatureCollection' || !Array.isArray(body.features)) throw Error('Invalid feature collection');
  if (body.features.length && !body.features.some(f => f?.type === 'Feature' && f.properties && f.id != null))
    throw Error('Unknown street layer schema');
  const records = [], ids = new Set();
  let sourceAt = null;
  for (const feature of body.features) {
    const p = feature?.properties;
    if (feature?.type !== 'Feature' || !p || typeof p !== 'object' || feature.id == null || ids.has(feature.id) ||
        /waze|inrix/i.test(JSON.stringify(feature))) continue;
    const point = projectPoint(feature.geometry,project);
    if (!point) continue;
    const start = ms(p.start), end = ms(p.end), updated = ms(p.update);
    if (updated && updated > sourceAt) sourceAt = updated;
    if (key === 'bridges') {
      if (!bridge(feature.id,p.name,point)) continue;
      const status = String(p.status).toLowerCase();
      const state = /no scheduled openings/i.test(p.message_511) ? 'none' :
        ['open','active'].includes(status) ? 'open' :
        status === 'scheduled' && start && end > start ? 'scheduled' : 'none';
      // The crossing can be outside the playable area. Keep just the
      // sanitized operation window, never an off-map placement.
      records.push({ kind:'bridge',state,start,end });
      continue;
    }
    const work = key === 'work';
    if (work && !(start && start <= now && now < end)) continue;
    const message = String(p.message_511 ?? '');
    const side = /left (lane|shoulder)/i.test(message) ? 'left' : 'right';
    const closed = /closed|blocked|closure/i.test(message) && !/no lanes? (?:are )?closed/i.test(message);
    const compass = /\b([nsew])(?:b|orthbound|astbound|outhbound|estbound)\b/i.exec(p.route+' '+message)?.[1].toUpperCase();
    const kind = work ? 'work' : 'incident';
    const site = snap(point,kind,p.route,side,compass);
    if (!site) continue;
    ids.add(feature.id);
    const record = { ...site,kind,side,closed,start:work ? start : null,end:work ? end : null };
    // Cache an opaque join key across restarts. Never publish it.
    record.key = createHash('sha256').update(String(feature.id)).digest('hex').slice(0, 16);
    records.push(record);
  }
  return { records, sourceAt };
}

export function permitKind(type, kind) {
  const value = type+' '+kind;
  if (/temporary parking|driveway|portable storage|annual.*crane|crane.*annual|hauling/i.test(value)) return;
  if (/scaffold|covered (?:side)?walk|building (?:repair|work|maintenance)/i.test(value)) return 'scaffold';
  if (/sidewalk|pedestrian/i.test(value)) return 'sidewalk';
  if (/lane|street closure|road closure|travel way/i.test(value) ||
      (/closure/i.test(type) && /street|roadway|full road/i.test(kind))) return 'lane';
  if (/excavat|utility|trench|water main|sewer|fiber|bore/i.test(value)) return 'utility';
}

// Compare civil timestamps in the dataset's timezone. Resolve each
// boundary separately so an inclusive day can be 23 or 25 hours long.
export function permitClock(timeZone) {
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle:'short', timeStyle:'medium', hourCycle:'h23' });
  const local = time => format.format(time).replace(' ','T');
  function instant(text, end) {
    if (!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?)?$/.test(text)) return NaN;
    let wall = Date.parse(text + (text.length === 10 ? 'T00:00:00Z' : 'Z'));
    if (!Number.isFinite(wall)) return NaN;
    if (end && wall % 86400000 === 0) wall += 86400000;
    let utc = wall;
    for (let i = 0; i < 3; i++) utc += Math.floor(wall/1000)*1000 - Date.parse(local(utc)+'Z');
    return utc;
  }
  return { date: now => local(now).slice(0,10), instant };
}

export function permits(rows, { project, snap, calendar }, now) {
  if (!Array.isArray(rows)) throw Error('Invalid permit response');
  if (rows.length && !rows.some(r => typeof r?.type === 'string' && r.start_date && r.end_date))
    throw Error('Unknown permit schema');
  const records = [];
  for (const r of rows) {
    const point = projectPoint(r?.coordinates,project);
    const kind = permitKind(r?.type,r?.permit_kind);
    if (!point || !kind) continue;
    const start = calendar.instant(r.start_date), end = calendar.instant(r.end_date,true);
    if (!(start <= now && now < end)) continue;
    const site = snap(point,kind,r.street);
    if (!site || records.some(p => Math.hypot(p.x-site.x,p.z-site.z) < 6)) continue;
    records.push({ ...site,kind,start,end });
  }
  return { records };
}
