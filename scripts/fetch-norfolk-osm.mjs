#!/usr/bin/env node
// Builds src/cities/norfolk/osm-scope.json: downtown Norfolk, Virginia round Scope Plaza, for the
// Norfolk scene (src/cities/norfolk/Ground.js).
//
// From OpenStreetMap (Overpass API), in metres east/north of the origin below:
//   - every building footprint within RADIUS, with its height (or levels), name and holes
//     (Norfolk Scope's round arena and Chrysler Hall among them)
//   - streets and paths (centre lines, kind, lanes, width, bridges and tunnels)
//   - areas: plazas and other pedestrian paving, parks and grass, car parks, water
//   - points: trees, street lamps, fountains
//
// The file is kept in the repo, and the game is built from that copy: nothing is fetched when the
// game is built or played, so a build is the same every time. Run this only to take OpenStreetMap's
// newer word for the place, and read the diff before keeping it:
//
//   node scripts/fetch-norfolk-osm.mjs            # writes src/cities/norfolk/osm-scope.json
//   node scripts/fetch-norfolk-osm.mjs --waterfront # extend or refresh just the river approaches
//   node scripts/fetch-norfolk-osm.mjs --check    # says what the kept file has in it, and fetches nothing
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { toGame } from '../src/cities/norfolk/frame.js';

// Keep the original Scope survey stable when extending the walk to the river.
const waterfront = process.argv.includes('--waterfront');
const OUT = path.resolve(import.meta.dirname, '../src/cities/norfolk/osm-scope.json');
const waterfrontBox = [36.8433, -76.2966, 36.8501, -76.2871];
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.openstreetmap.fr/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
/** Scope Plaza: between Norfolk Scope's arena and Chrysler Hall. */
const ORIGIN = { lat: 36.8529, lon: -76.2869 };
const RADIUS = 620;
const R = 6371000;
const round = (v) => Math.round(v * 10) / 10;
const toEN = (lat, lon) => [round((((lon - ORIGIN.lon) * Math.PI) / 180) * R * Math.cos((ORIGIN.lat * Math.PI) / 180)), round((((lat - ORIGIN.lat) * Math.PI) / 180) * R)];

const summary = (d) =>
  `${d.buildings.length} buildings (${d.buildings.filter((b) => b.part).length} of them parts), ${d.streets.length} streets and paths (${d.streets.filter((s) => ROADS.has(s.kind)).length} for cars), ${d.areas.length} areas, ${d.points.length} points`;
const ROADS = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street', 'service', 'busway']);

if (process.argv.includes('--check')) {
  const d = JSON.parse(await readFile(OUT, 'utf8'));
  console.log(`${path.relative(process.cwd(), OUT)}: ${summary(d)}`);
  for (const name of ['Scope Arena', 'Chrysler Hall']) {
    const b = d.buildings.find((x) => (x.name ?? '').includes(name));
    console.log(`  ${name}: ${b ? `way/relation ${b.id}, ${b.p.length} points` : 'NOT THERE'}`);
  }
  process.exit(0);
}

async function query(q) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const url = OVERPASS[attempt % OVERPASS.length];
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'User-Agent': 'street-builder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(q),
    }).catch((e) => ({ ok: false, status: e.message }));
    let why = res.status;
    if (res.ok) {
      try {
        const j = await res.json();
        if (!j.remark) return j.elements;
        why = j.remark.slice(0, 80);
      } catch {
        why = 'not JSON';
      }
    }
    console.warn(`${new URL(url).host}: ${why}, trying the next server…`);
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  throw new Error('overpass failed');
}

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : undefined;
};
/** A building's height (m): as it's tagged, or from its floors, or not said (the scene decides: Ground.js). */
const heightOf = (t) => num(t.height ?? t['building:height']) ?? (num(t['building:levels']) !== undefined ? round(num(t['building:levels']) * 3.6 + 1) : undefined);
const minOf = (t) => num(t.min_height) ?? (num(t['building:min_level']) !== undefined ? round(num(t['building:min_level']) * 3.6) : undefined);
const pick = (t, keys) => Object.fromEntries(keys.filter((k) => t[k] !== undefined).map((k) => [k, t[k]]));
const line = (geometry) => geometry.filter(Boolean).map((g) => toEN(g.lat, g.lon));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/** A relation's member ways of one role, joined end to end into closed rings. */
function rings(members, role) {
  const ways = members.filter((m) => m.type === 'way' && (m.role || 'outer') === role && m.geometry?.length > 1).map((m) => line(m.geometry));
  const out = [];
  while (ways.length) {
    const ring = ways.shift();
    for (let grew = true; grew && !same(ring[0], ring.at(-1)); ) {
      grew = false;
      for (let i = 0; i < ways.length; i++) {
        const w = ways[i];
        if (same(w[0], ring.at(-1))) ring.push(...w.slice(1));
        else if (same(w.at(-1), ring.at(-1))) ring.push(...w.reverse().slice(1));
        else continue;
        ways.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (ring.length >= 4 && same(ring[0], ring.at(-1))) out.push(ring);
  }
  return out;
}

/** What an area is, in the scene's own few words (Ground.js paves by them). Nothing, if the scene has no use for it. */
function areaKind(t) {
  if (t.highway === 'pedestrian' || t['area:highway'] === 'pedestrian' || t.place === 'square' || t.man_made === 'pier') return 'plaza';
  if (t['area:highway'] === 'footway' || (t.highway === 'footway' && t.area === 'yes')) return 'plaza';
  if (t.leisure === 'park' || t.leisure === 'garden' || t.leisure === 'playground') return 'park';
  if (t.landuse === 'grass' || t.landuse === 'village_green' || t.landuse === 'recreation_ground' || t.natural === 'grassland' || t.leisure === 'pitch') return 'grass';
  if (t.amenity === 'parking' && t.parking !== 'multi-storey' && t.parking !== 'underground') return 'parking';
  if (t.natural === 'water' || t.waterway === 'riverbank' || t.waterway === 'dock' || t.landuse === 'basin') return 'water';
  if (t.landuse === 'cemetery' || t.amenity === 'grave_yard') return 'park';
  return null;
}
const pointKind = (t) => (t.natural === 'tree' ? 'tree' : t.highway === 'street_lamp' ? 'lamp' : t.amenity === 'fountain' ? 'fountain' : null);

const { lat, lon } = ORIGIN;
const near = waterfront ? `(${waterfrontBox.join(',')})` : `(around:${RADIUS},${lat},${lon})`;
const els = await query(`[out:json][timeout:180];(
  way["building"]${near};
  relation["building"]${near};
  way["building:part"]${near};
  relation["building:part"]${near};
  way["highway"]${near};
  way["area:highway"]${near};
  relation["highway"="pedestrian"]${near};
  way["place"="square"]${near};
  way["leisure"~"^(park|garden|playground|pitch)$"]${near};
  relation["leisure"~"^(park|garden)$"]${near};
  way["landuse"~"^(grass|village_green|recreation_ground|cemetery|basin)$"]${near};
  way["amenity"~"^(parking|grave_yard|fountain)$"]${near};
  way["natural"~"^(water|grassland)$"]${near};
  relation["natural"="water"]${near};
  way["man_made"="pier"]${near};
  node["natural"="tree"]${near};
  node["highway"="street_lamp"]${near};
  node["amenity"="fountain"]${near};
);out body geom;`);

const out = { source: '© OpenStreetMap contributors (ODbL)', fetched: new Date().toISOString().slice(0, 10), origin: ORIGIN, radius: RADIUS, buildings: [], streets: [], areas: [], points: [] };
const BUILDING_TAGS = ['name', 'building', 'amenity', 'tourism', 'leisure', 'religion', 'roof:shape', 'building:material', 'building:colour', 'roof:colour', 'start_date'];
const STREET_TAGS = ['name', 'ref', 'lanes', 'width', 'oneway', 'bridge', 'tunnel', 'layer', 'surface', 'sidewalk', 'footway', 'service', 'crossing', 'area', 'covered', 'indoor', 'level', 'access'];
const seen = new Set();
for (const e of els) {
  const t = e.tags ?? {};
  const key = `${e.type}/${e.id}`;
  if (seen.has(key)) continue;
  seen.add(key);
  // Closed shapes: a way's own ring, or a relation's outer rings with its holes.
  let shapes = [];
  if (e.type === 'way' && e.geometry) shapes = [{ p: line(e.geometry), holes: [] }];
  else if (e.type === 'relation' && e.members) {
    const inner = rings(e.members, 'inner');
    shapes = rings(e.members, 'outer').map((p) => ({ p, holes: inner }));
  }
  if (t.building || t['building:part']) {
    // (A building under way has no walls to stand yet; one that's a roof alone is drawn low and open another day.)
    if (t.building === 'construction' || t.building === 'proposed') continue;
    shapes.forEach(({ p, holes }, i) => {
      if (p.length < 4) return;
      const h = heightOf(t);
      const m = minOf(t);
      const levels = num(t['building:levels']);
      out.buildings.push({ id: e.id, ...(e.type === 'relation' && { rel: 1 }), ...(i > 0 && { piece: i }), p, ...(holes.length && { holes }), ...(h !== undefined && { h: round(h) }), ...(m !== undefined && m > 0 && { m: round(m) }), ...(levels !== undefined && { levels }), ...(t['building:part'] && !t.building && { part: 1 }), ...pick(t, BUILDING_TAGS) });
    });
    continue;
  }
  if (e.type === 'node') {
    const kind = pointKind(t);
    if (kind) out.points.push({ id: e.id, at: toEN(e.lat, e.lon), kind });
    continue;
  }
  const kind = areaKind(t);
  const closed = shapes.length > 0 && shapes[0].p.length >= 4 && same(shapes[0].p[0], shapes[0].p.at(-1));
  if (kind && closed) {
    for (const { p, holes } of shapes) out.areas.push({ id: e.id, ...(e.type === 'relation' && { rel: 1 }), p, ...(holes.length && { holes }), kind, ...pick(t, ['name', 'surface']) });
    continue;
  }
  if (e.type === 'way' && t.highway && !['construction', 'proposed', 'platform', 'elevator', 'corridor'].includes(t.highway)) out.streets.push({ id: e.id, p: line(e.geometry), kind: t.highway, ...pick(t, STREET_TAGS) });
}
for (const list of [out.buildings, out.streets, out.areas, out.points]) list.sort((a, b) => a.id - b.id || (a.piece ?? 0) - (b.piece ?? 0));

// Append only the connecting blocks. The shoreline, piers, park and
// market are already traced by WatersideWaterfront. Keep public street
// names but no business names, addresses or indoor circulation.
if (waterfront) {
  const core = JSON.parse(await readFile(OUT, 'utf8'));
  const landmarks = new Set([407401691, 407401709, 407402666, 407402683]);
  for (const key of ['buildings', 'streets', 'areas', 'points']) {
    const kept = core[key].filter(item => !item.waterfront);
    const ids = new Set(kept.map(item => item.id));
    for (const item of out[key]) {
      if (ids.has(item.id) || !item.p || item.indoor || item.part || landmarks.has(item.id)) continue;
      const pts = item.p.map(toGame);
      if (!pts.some(([x, z]) => x > -475 && x < 160 && z > 430 && z < 985)) continue;
      if (key === 'areas' && !['grass', 'parking'].includes(item.kind)) continue;
      if (item.name !== 'Waterside Drive' && pts.some(([x, z]) =>
        z > 985 || (x < -317 && z > 714) || (x < -155 && z > 953))) continue;
      if (key !== 'streets' || /[0-9]/.test(item.name)) delete item.name;
      kept.push({ ...item, waterfront: 1 });
    }
    core[key] = kept;
  }
  Object.assign(out, core, { waterfront: { bbox: waterfrontBox, fetched: out.fetched } });
}

await mkdir(path.dirname(OUT), { recursive: true });
// One thing to a line: a later fetch is then a diff that can be read.
const lines = (list) => (list.length ? `[\n${list.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]` : '[]');
const head = Object.entries(out).filter(([, v]) => !Array.isArray(v)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
const body = ['buildings', 'streets', 'areas', 'points'].map((k) => `  ${JSON.stringify(k)}: ${lines(out[k])}`);
await writeFile(OUT, `{\n${[...head, ...body].join(',\n')}\n}\n`);
console.log(`${path.relative(process.cwd(), OUT)}: ${summary(out)}`);
for (const name of ['Scope Arena', 'Chrysler Hall']) console.log(`  ${name}: ${out.buildings.some((b) => (b.name ?? '').includes(name)) ? 'there' : 'NOT THERE'}`);
