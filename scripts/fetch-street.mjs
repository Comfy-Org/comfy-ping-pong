#!/usr/bin/env node
// Builds public/assets/view/street.json: the block around 201 Spear St at street level, for the
// ground floor and the street outside (src/world/Lobby.js).
//
// From OpenStreetMap (Overpass API), in metres east/north of 201 Spear's centre (the same origin
// as bayview.json):
//   - 201 Spear's own footprint
//   - buildings within ~220 m, with heights, colours, materials and names
//   - streets (centre lines, lanes, widths), footways, crossings
//   - street trees, lamps, benches, bus stops and other street furniture
//
//   node scripts/fetch-street.mjs
import { writeFile, mkdir } from 'node:fs/promises';

const OVERPASS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://overpass-api.de/api/interpreter'];
const ORIGIN = { lat: 37.791242, lon: -122.391977 };
const OWN = 288645263; // 201 Spear's footprint
const RADIUS = 220;
const R = 6371000;
const toEN = (lat, lon) => [round((((lon - ORIGIN.lon) * Math.PI) / 180) * R * Math.cos((ORIGIN.lat * Math.PI) / 180)), round((((lat - ORIGIN.lat) * Math.PI) / 180) * R)];
const round = (v) => Math.round(v * 10) / 10;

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

const heightOf = (t) => {
  const h = parseFloat(t.height ?? t['building:height']);
  if (Number.isFinite(h)) return h;
  const lv = parseFloat(t['building:levels']);
  return Number.isFinite(lv) ? lv * 3.6 : 10;
};
const minOf = (t) => {
  const h = parseFloat(t.min_height);
  if (Number.isFinite(h)) return h;
  const lv = parseFloat(t['building:min_level']);
  return Number.isFinite(lv) ? lv * 3.6 : 0;
};
const ring = (e) => e.geometry.map((g) => toEN(g.lat, g.lon));
const pick = (t, keys) => Object.fromEntries(keys.filter((k) => t[k] !== undefined).map((k) => [k, t[k]]));

const { lat, lon } = ORIGIN;
const els = await query(`[out:json][timeout:120];(
  way["building"](around:${RADIUS},${lat},${lon});
  way["building:part"](around:${RADIUS},${lat},${lon});
  way["highway"](around:${RADIUS},${lat},${lon});
  way["area:highway"](around:${RADIUS},${lat},${lon});
  node["natural"="tree"](around:${RADIUS},${lat},${lon});
  node["highway"~"street_lamp|crossing|traffic_signals|bus_stop"](around:${RADIUS},${lat},${lon});
  node["amenity"~"bench|waste_basket|bicycle_parking|fire_hydrant|post_box"](around:${RADIUS},${lat},${lon});
  node["emergency"="fire_hydrant"](around:${RADIUS},${lat},${lon});
  way["leisure"~"park|garden"](around:${RADIUS},${lat},${lon});
  way["landuse"](around:${RADIUS},${lat},${lon});
);out body geom;`);

const out = { origin: ORIGIN, source: '© OpenStreetMap contributors (ODbL)', own: null, buildings: [], streets: [], areas: [], points: [] };
for (const e of els) {
  const t = e.tags ?? {};
  if (e.type === 'way' && e.id === OWN) out.own = { p: ring(e), h: heightOf(t), tags: pick(t, ['name', 'height', 'building:levels', 'building:colour', 'building:material', 'roof:colour']) };
  else if (e.type === 'way' && (t.building || t['building:part'])) {
    out.buildings.push({ id: e.id, p: ring(e), h: round(heightOf(t)), m: round(minOf(t)), part: t['building:part'] ? 1 : 0, ...pick(t, ['name', 'building', 'building:colour', 'building:material', 'roof:colour', 'roof:shape', 'addr:housenumber', 'addr:street', 'shop', 'amenity']) });
  } else if (e.type === 'way' && t.highway) {
    out.streets.push({ id: e.id, p: ring(e), kind: t.highway, ...pick(t, ['name', 'lanes', 'width', 'oneway', 'footway', 'sidewalk', 'cycleway', 'cycleway:left', 'cycleway:right', 'parking:lane:both', 'parking:both', 'surface', 'tunnel', 'layer', 'service', 'crossing']) });
  } else if (e.type === 'way') {
    out.areas.push({ id: e.id, p: ring(e), ...pick(t, ['area:highway', 'leisure', 'landuse', 'name', 'surface']) });
  } else if (e.type === 'node') {
    out.points.push({ at: toEN(e.lat, e.lon), ...pick(t, ['natural', 'highway', 'amenity', 'emergency', 'crossing', 'name', 'species', 'leaf_type']) });
  }
}
await mkdir('public/assets/view', { recursive: true });
await writeFile('public/assets/view/street.json', JSON.stringify(out));
console.log(`own ${out.own ? 'yes' : 'no'}, ${out.buildings.length} buildings, ${out.streets.length} streets, ${out.areas.length} areas, ${out.points.length} points`);
