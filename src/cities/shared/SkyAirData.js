import { fresh, clamp } from './EnvironmentData.js';
import { inside, clipRing } from './Clip.js';

export const usable = (data, now, minutes) => !!data && !data.stale && data.status !== 'offline' &&
  fresh(data.sourceAt, now, minutes) && fresh(data.fetchedAt, now, minutes);

export function airFile(now, back) {
  const hour = new Date(now - back * 3600000).toISOString().slice(0,13).replace(/[-T]/g, '');
  return hour.slice(0,4) + '/' + hour.slice(0,8) + '/HourlyAQObs_' + hour + '.dat';
}

function csv(line) {
  return Array.from((line + ',').matchAll(/(?:"((?:[^"]|"")*)"|([^,]*)),/g),
    m => (m[1] ?? m[2]).replaceAll('""','"').trim());
}

export function airObservation(file, site, now) {
  const [header,...lines] = file.trim().split(/\r?\n/);
  const keys = csv(header), index = name => keys.indexOf(name);
  const columns = keys.map((key,i) => key.endsWith('_AQI') ? i : -1).filter(i => i >= 0);
  for (const line of lines) {
    if (!line.includes(site.id)) continue;
    const values = csv(line), field = name => values[index(name)];
    if (field('AQSID') !== site.id || field('StateName') !== site.state ||
        !(Math.abs(+field('Latitude') - site.lat) < .005 && Math.abs(+field('Longitude') - site.lon) < .005)) continue;
    const valid = v => /^\d+(?:\.\d+)?$/.test(v) && Number.isFinite(+v);
    const indices = columns.map(i => values[i]).filter(valid).map(Number);
    const date = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(field('ValidDate'));
    if (!date || !indices.length) continue;
    const sourceAt = Date.parse(date[3] + '-' + date[1] + '-' + date[2] + 'T' + field('ValidTime') + ':00Z');
    if (!fresh(sourceAt,now,180)) continue;
    return { aqi: Math.max(...indices), pm25: valid(field('PM25_AQI')) ? +field('PM25_AQI') : null,
      sourceAt, count: 1 };
  }
  throw Error('No current monitor reading');
}

export function airEffects(data, now) {
  if (!usable(data,now,180) || !Number.isFinite(data.aqi) ||
      (data.pm25 != null && !Number.isFinite(data.pm25))) return { haze: 0, smoke: 0 };
  const haze = clamp((data.aqi - 50) / 155);
  const smoke = clamp((data.aqi - 100) / 100) * (.55 + .45 * clamp((data.pm25 ?? 0) / 145));
  return { haze, smoke };
}

// Invert the city's rotation to form a small WGS84 query envelope.
export function outageEnvelope(origin, boundary, toward, padding = 55) {
  const degree = 6371000 * Math.PI / 180;
  const range = (angle, centre, scale) => {
    const [x,,z] = toward(angle);
    const values = boundary.map(([u,v]) => x*u+z*v);
    return [centre+(Math.min(...values)-padding)/scale,centre+(Math.max(...values)+padding)/scale];
  };
  const [west,east] = range(90,origin.lon,degree*Math.cos(origin.lat*Math.PI/180));
  const [south,north] = range(0,origin.lat,degree);
  return [west,south,east,north];
}

// ArcGIS rings use even/odd containment across islands and holes. Clip
// each ring separately, in game metres, before writing anything to disk.
export function outageRecords(features, polygons, { boundary, project }, now) {
  const records = [];
  const point = ([lon,lat]) => {
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon)>180 || Math.abs(lat)>90) throw Error('Bad coordinates');
    return project(lat,lon);
  };
  for (const { attributes:a, geometry:g } of features) {
    if (a?.OutageStatus !== 'Active' || !Number.isFinite(a.StartDate) || a.StartDate > now || !g) continue;
    const incident = a.IncidentId == null ? null : String(a.IncidentId);
    if (polygons) {
      const rings = [];
      for (const input of g.rings) {
        const path = input.map(point);
        if (path[0]?.[0] === path.at(-1)?.[0] && path[0]?.[1] === path.at(-1)?.[1]) path.pop();
        if (path.length >= 3) rings.push(...clipRing(path, boundary));
      }
      if (rings.length || incident) records.push({ incident, rings });
    } else {
      const at = point([g.x,g.y]);
      if (inside(boundary,at)) records.push({ incident, at });
    }
  }
  return records;
}

export function outageShapes(areas, points) {
  const covered = new Set(areas.map(a => a.incident).filter(Boolean));
  return { areas: areas.map(a => a.rings).filter(rings => rings.length), points: points.filter(p => !covered.has(p.incident)).map(p => p.at) };
}
