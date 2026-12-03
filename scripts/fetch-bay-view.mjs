#!/usr/bin/env node
// Builds public/assets/view/bayview.json: the real world around 201 Spear St, San Francisco,
// for the 3D view out of the office windows (src/world/BayView.js).
//
// Everything comes from OpenStreetMap (Overpass API) and is stored in metres east/north of the
// building's centre:
//   - buildings within ~1.6 km, with their heights (height tag, else levels × 3.4 m, else 10 m),
//     plus the tall towers further out (downtown Oakland, Salesforce, ...)
//   - the coastline (land is on the left of each way, which is how the renderer tells land from water)
//   - the Bay Bridge decks, the hill and island peaks (with elevations), and the Oakland port cranes
//
//   node scripts/fetch-bay-view.mjs
import { writeFile, mkdir } from 'node:fs/promises';

// The main Overpass server is often busy: fall back to the public mirrors.
const OVERPASS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://lz4.overpass-api.de/api/interpreter', 'https://overpass-api.de/api/interpreter'];
// 201 Spear St (centre of its footprint in OSM, way 288645263).
const ORIGIN = { lat: 37.791242, lon: -122.391977 };
const R = 6371000;
const toEN = (lat, lon) => [
  ((lon - ORIGIN.lon) * Math.PI) / 180 * R * Math.cos((ORIGIN.lat * Math.PI) / 180),
  ((lat - ORIGIN.lat) * Math.PI) / 180 * R,
];
const round = (v) => Math.round(v * 10) / 10;

async function query(q) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const url = OVERPASS[attempt % OVERPASS.length];
    let res = await fetch(url, {
      method: 'POST',
      headers: { 'User-Agent': 'bay-view-builder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(q),
    }).catch((e) => ({ ok: false, status: e.message }));
    if (res.ok) {
      try {
        const j = await res.json();
        // A timed-out or failed query still answers 200, with a remark and partial (often no) elements.
        if (!j.remark) return j.elements;
        res.status = j.remark.slice(0, 80);
      } catch {
        res.status = 'not JSON';
      }
    }
    console.warn(`${new URL(url).host}: ${res.status}, trying the next server…`);
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  throw new Error('overpass failed');
}

/** Ramer–Douglas–Peucker on [e, n] points. */
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    let best = -1;
    let bestD = tol;
    for (let i = a + 1; i < b; i++) {
      // A closed ring starts and ends on the same point: measure from that point instead.
      const d = len < 1e-9 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (d > bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const heightOf = (t) => {
  const h = parseFloat(t.height ?? t['building:height']);
  if (Number.isFinite(h)) return h;
  const lv = parseFloat(t['building:levels']);
  if (Number.isFinite(lv)) return lv * 3.4 + 1;
  return null;
};
const minHeightOf = (t) => {
  const h = parseFloat(t.min_height);
  if (Number.isFinite(h)) return h;
  const lv = parseFloat(t['building:min_level']);
  return Number.isFinite(lv) ? lv * 3.4 : 0;
};

const { lat, lon } = ORIGIN;
console.log('buildings…');
const near = await query(`[out:json][timeout:120];(way["building"](around:1600,${lat},${lon});way["building:part"](around:1600,${lat},${lon}););out body geom;`);
console.log('towers further out…');
const far = await query(`[out:json][timeout:120];(way["building"]["height"](37.76,-122.43,37.83,-122.25);way["building"]["building:levels"](37.76,-122.43,37.83,-122.25);way["building:part"]["height"](37.76,-122.43,37.83,-122.25););out body geom;`);
const buildings = [];
const seen = new Set();
for (const e of [...near, ...far]) {
  if (seen.has(e.id) || !e.geometry || e.id === 288645263) continue; // not our own building
  seen.add(e.id);
  const t = e.tags ?? {};
  // The Bay Bridge's towers and anchorages are mapped as buildings too: BayView models the bridge itself.
  if (t['bridge:support'] || t['bridge:part'] || t.man_made === 'bridge' || /^(bridge|anchorage|tower)$/.test(t.building ?? t['building:part'] ?? '')) continue;
  let h = heightOf(t);
  const pts = e.geometry.map((p) => toEN(p.lat, p.lon));
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const dist = Math.hypot(cx, cy);
  if (dist < 30) continue; // the parts of 201 Spear itself (its tower and podium are separate building:part ways)
  if (h === null) {
    if (dist > 1600 || t['building:part']) continue; // far away and unknown: skip
    h = 10;
  }
  if (dist > 1600 && h < 40) continue; // far out, only the towers matter
  const ring = simplify(pts, dist > 800 ? 3 : 1).map(([x, y]) => [round(x), round(y)]);
  if (ring.length < 4) continue;
  buildings.push({ p: ring, h: round(h), m: round(minHeightOf(t)), part: t['building:part'] ? 1 : 0, c: t['building:colour'] ?? t['building:material'] ?? null, n: t.name ?? null });
}
console.log(`${buildings.length} buildings`);

console.log('coastline…');
const coastEls = await query(`[out:json][timeout:180];way["natural"="coastline"](37.70,-122.56,37.95,-122.10);out geom;`);
const coast = coastEls.map((e) => simplify(e.geometry.map((p) => toEN(p.lat, p.lon)), 6).map(([x, y]) => [round(x), round(y)])).filter((w) => w.length >= 2);
console.log(`${coast.length} coastline ways`);

console.log('bay bridge…');
const bridgeEls = await query(`[out:json][timeout:120];way["highway"~"motorway"]["bridge"]["ref"~"I 80"](37.775,-122.40,37.83,-122.29);out body geom;`);
const bridge = bridgeEls
  .filter((e) => /motorway/.test(e.tags.highway))
  .map((e) => ({ layer: +(e.tags.layer ?? 0), pts: e.geometry.map((p) => toEN(p.lat, p.lon)).map(([x, y]) => [round(x), round(y)]) }));
console.log(`${bridge.length} bridge ways`);

console.log('peaks, cranes, landmarks…');
const misc = await query(`[out:json][timeout:120];(node["natural"="peak"]["ele"](37.70,-122.65,37.95,-121.85);node["man_made"="crane"](37.78,-122.34,37.83,-122.27);way["man_made"="crane"](37.78,-122.34,37.83,-122.27);nwr["tourism"="artwork"]["name"~"Cupid"](37.785,-122.40,37.80,-122.38););out tags center;`);
const peaks = [];
const cranes = [];
const art = [];
for (const e of misc) {
  const p = e.lat !== undefined ? e : e.center;
  if (!p) continue;
  const [x, y] = toEN(p.lat, p.lon);
  if (e.tags.natural === 'peak') peaks.push({ e: round(x), n: round(y), ele: parseFloat(e.tags.ele), name: e.tags.name ?? null });
  else if (e.tags.man_made === 'crane') cranes.push([round(x), round(y)]);
  else art.push({ e: round(x), n: round(y), name: e.tags.name });
}
console.log(`${peaks.length} peaks, ${cranes.length} cranes, ${art.length} artworks`);

const out = { origin: ORIGIN, source: '© OpenStreetMap contributors (ODbL)', buildings, coast, bridge, peaks, cranes, art };
const dir = new URL('../public/assets/view/', import.meta.url);
await mkdir(dir, { recursive: true });
const json = JSON.stringify(out);
await writeFile(new URL('bayview.json', dir), json);
console.log(`wrote public/assets/view/bayview.json (${(json.length / 1024).toFixed(0)} KB)`);
