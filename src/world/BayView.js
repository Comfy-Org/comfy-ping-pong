import * as THREE from 'three';
import { buildCupidsSpan } from './CupidsSpan.js';
import { pixelRatio } from '../render/DynamicResolution.js';

/**
 * The real view out of the office windows at 201 Spear St, San Francisco, as a 3D miniature.
 *
 * Data: public/assets/view/bayview.json (scripts/fetch-bay-view.mjs, © OpenStreetMap contributors, ODbL):
 * building footprints and heights, the coastline, the Bay Bridge decks, peaks, port cranes.
 * Positions there are metres east/north of the building's centre.
 *
 * How it fits in the game: everything keeps its true compass bearing, but its distance is
 * compressed (see `squash`) and the object is scaled down by the same factor, so from the
 * middle of the office it covers exactly the same angle of your view as the real thing does
 * from up on our floor (eye ~66 m above the water). The curvature of the Earth is included
 * (Mount Diablo, 45 km out, sits ~140 m lower than a flat map would put it). The office's long
 * window wall (game -Z) is the building's north-east face, bearing 46°.
 */

const GROUND = 3; // the street is ~3 m above the water
// Which floor the office is on (of 18; 201 Spear is 81 m tall, so ~4.4 m a floor). From the
// 17th your eye clears One Steuart Lane across Spear St (67 m) and the bay opens up over its roof.
const FLOOR = 17;
const FACING = (44 * Math.PI) / 180; // compass bearing of game -Z (the footprint's faces are at 44° and 314°)
const EARTH = 6371000 / 0.87; // effective radius with normal atmospheric refraction

/**
 * Where the world is seen from: the spot in the game (`center`, at eye level) and the same spot
 * in the real building (`real`, metres east/north of its centre), the eye height above the bay,
 * how close the nearest things may come (`near`, game metres) and the light (`dusk`).
 * The default is the office: the middle of the hall, in the north-west half of the floor plate.
 */
export function makeView({ floor = FLOOR, eye, center = { x: 2, y: 1.6, z: -13.6 }, real, near = 18, dusk = false } = {}) {
  return {
    eye: eye ?? GROUND + (floor - 1) * 4.4 + 1.6,
    center,
    // The hall's centre: 7.6 m in from the north-east face and 12.6 m in from the north-west
    // face, measured from the footprint's centroid (the Lora Lounge is the building's north corner).
    real: real ?? { e: -3.8, n: 14.2 },
    near,
    dusk,
    // Sun (real e, up, n): mid-afternoon from the south-west, or just setting in the west-south-west.
    sun: dusk ? new THREE.Vector3(-0.86, 0.06, -0.5).normalize() : new THREE.Vector3(-0.55, 0.62, -0.56).normalize(),
    skyTop: new THREE.Color(dusk ? '#33447a' : '#6f9fd0'),
    haze: new THREE.Color(dusk ? '#d9a39a' : '#d9e3ea'),
  };
}
let V = makeView();

/** Real distance (m) → distance in the game (m). Near things just clear the windows; the far
 * horizon ends up ~170 m further out. Monotonic, so nothing swaps places. */
const squash = (d) => V.near + 172 * (1 - Math.exp(-d / 2600));

/** Real point (e, n, height above the bay) → game position. Writes into `out`. */
function toGame(e, n, h, out) {
  const de = e - V.real.e;
  const dn = n - V.real.n;
  const fwd = de * Math.sin(FACING) + dn * Math.cos(FACING);
  const right = de * Math.cos(FACING) - dn * Math.sin(FACING);
  const d = Math.max(1, Math.hypot(fwd, right));
  const s = squash(d) / d;
  const drop = (d * d) / (2 * EARTH);
  return out.set(V.center.x + right * s, V.center.y + (h - drop - V.eye) * s, V.center.z - fwd * s);
}
const realDist = (e, n) => Math.hypot(e - V.real.e, n - V.real.n);
/** How much of the far haze a point at real distance d gets. */
const hazeK = (d) => 1 - Math.exp(-d / 11000);

let dataP = null;
const loadData = () =>
  (dataP ??= fetch('/assets/view/bayview.json').then((res) => {
    if (!res.ok) throw new Error(`bayview.json: ${res.status}`);
    return res.json();
  }));

/**
 * Build the view into `parent`. `opts` picks the viewpoint (see makeView); with `dusk` the sun is
 * setting, and setNight(0…1) takes it on into the night: the city's windows and streets light
 * up, the bridge's lights come on, stars come out.
 */
export async function loadBayView(parent, opts = {}) {
  let data;
  try {
    data = await loadData();
  } catch (e) {
    dataP = null;
    throw e;
  }
  await opts.breathe?.();
  V = makeView(opts);
  const view = V;
  const group = new THREE.Group();
  group.name = 'bay-view';
  // (A caller that has the time passes `breathe`: the view's then built a stage a frame. `V` is put back
  // after each wait, in case another view was built meanwhile.)
  const breath = async () => {
    await opts.breathe?.();
    V = view;
  };
  const coast = makeCoast(data.coast);
  const sky = view.dusk ? buildDuskSky() : { mesh: buildSky() };
  group.add(sky.mesh);
  if (opts.breathe) await breath();
  group.add(buildTerrain(coast, data.peaks));
  if (opts.breathe) await breath();
  const buildings = buildBuildings(data.buildings);
  group.add(buildings);
  if (opts.breathe) await breath();
  const bridge = buildBridge(data.bridge, coast);
  group.add(bridge);
  group.add(buildCranes(data.cranes));
  for (const a of data.art) if (/cupid/i.test(a.name)) group.add(parkSculpture(a.e, a.n));
  if (opts.breathe) await breath();
  const boats = buildBoats(coast);
  group.add(boats.group);
  if (opts.breathe) await breath();
  const night = view.dusk ? buildNight(group, coast, data, bridge.userData.lights, sky) : null;
  if (opts.breathe) await breath();
  group.traverse((o) => {
    if (o.material) o.material.fog = false;
    o.castShadow = o.receiveShadow = false;
    // Static: no per-frame matrix work, except the boats.
    o.matrixAutoUpdate = o === boats.group || o.parent === boats.group || o.parent?.parent === boats.group;
    o.updateMatrix();
  });
  group.updateMatrixWorld(true);
  parent.add(group);
  V = makeView();
  return {
    group,
    view,
    update: (dt) => night?.update(dt), // the boats keep their own clock
    setNight: (k) => night?.setNight(k),
  };
}

// ------------------------------------------------------------------ land and water

/** Coastline segments in a spatial hash; land is on the left of each way. */
function makeCoast(ways) {
  const CELL = 400;
  const segs = [];
  const grid = new Map();
  const key = (i, j) => i * 100003 + j;
  for (const w of ways)
    for (let k = 0; k + 1 < w.length; k++) {
      const [ax, ay] = w[k];
      const [bx, by] = w[k + 1];
      const idx = segs.length;
      segs.push([ax, ay, bx, by]);
      const i0 = Math.floor(Math.min(ax, bx) / CELL), i1 = Math.floor(Math.max(ax, bx) / CELL);
      const j0 = Math.floor(Math.min(ay, by) / CELL), j1 = Math.floor(Math.max(ay, by) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) (grid.get(key(i, j)) ?? grid.set(key(i, j), []).get(key(i, j))).push(idx);
    }
  /** Signed distance to the shore: > 0 on land, < 0 on water (metres). */
  const side = (x, y) => {
    const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
    let best = Infinity, sign = 1; // far beyond any shore we have: the hills (land)
    for (let r = 0; r < 30; r++) {
      for (let i = ci - r; i <= ci + r; i++)
        for (let j = cj - r; j <= cj + r; j += i === ci - r || i === ci + r ? 1 : 2 * r || 1) {
          const list = grid.get(key(i, j));
          if (!list) continue;
          for (const idx of list) {
            const [ax, ay, bx, by] = segs[idx];
            const dx = bx - ax, dy = by - ay;
            const L = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
            const px = ax + dx * t - x, py = ay + dy * t - y;
            const d = Math.hypot(px, py);
            // Ties at a shared corner: prefer the segment the point is more squarely beside.
            if (d < best - 1e-6) {
              best = d;
              sign = dx * (y - ay) - dy * (x - ax) > 0 ? 1 : -1;
            }
          }
        }
      if (best < r * CELL) break; // nothing in a further ring can be closer
    }
    return best === Infinity ? 1e5 : sign * best;
  };
  return { side };
}

/** Ground height (m above the bay) on land: a cone of terrain around each peak, unioned. */
function landHeight(e, n, peaks) {
  let h = GROUND + 2;
  for (const p of peaks) {
    const r = Math.max(700, p.ele * 11);
    const d = Math.hypot(e - p.e, n - p.n);
    if (d < r) h = Math.max(h, p.ele * Math.pow(1 - d / r, 1.35) + GROUND);
  }
  return h;
}

const shores = new Map(); // where the view's from → each terrain point's distance from the shore

/** One polar grid around the office: water (blue) and land (grey city, green and gold hills). */
function buildTerrain(coast, peaks) {
  const RINGS = 150;
  const SEG = 360;
  const R0 = 25;
  const R1 = 60000;
  const pos = [];
  const col = [];
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  const dusk = V.dusk;
  const water = new THREE.Color(dusk ? '#2c4768' : '#3f6a85');
  const waterFar = new THREE.Color(dusk ? '#b98f9e' : '#7f9fb4'); // far water mirrors the sky
  const city = new THREE.Color(dusk ? '#7c7178' : '#9c9a92');
  const grass = new THREE.Color(dusk ? '#76694a' : '#7d8a5a');
  const gold = new THREE.Color(dusk ? '#d08a56' : '#b09a62'); // the East Bay hills catch the last sun
  const ridge = new THREE.Color(dusk ? '#7a5a50' : '#5f6f4d');
  // (How far each point is from the shore is the slow part, and the same from every floor: worked out once.)
  const where = `${V.real.e},${V.real.n},${RINGS},${SEG},${R0},${R1}`;
  const known = shores.get(where);
  const sides = known ?? new Float64Array((RINGS + 1) * (SEG + 1));
  if (!known) shores.set(where, sides);
  for (let i = 0; i <= RINGS; i++) {
    const r = R0 * Math.pow(R1 / R0, i / RINGS);
    for (let j = 0; j <= SEG; j++) {
      const a = (j / SEG) * Math.PI * 2;
      const e = V.real.e + Math.sin(a) * r;
      const n = V.real.n + Math.cos(a) * r;
      const s = known ? sides[i * (SEG + 1) + j] : (sides[i * (SEG + 1) + j] = coast.side(e, n));
      let h = 0;
      if (s > 0) {
        h = landHeight(e, n, peaks);
        // Shores rise gently instead of standing up like walls.
        h = Math.min(h, GROUND + s * 0.4 + (h - GROUND) * Math.min(1, s / 300));
        const hill = Math.min(1, Math.max(0, (h - 40) / 250));
        c.copy(city).lerp(gold, hill * 0.6).lerp(grass, hill * 0.5);
        if (h > 300) c.lerp(ridge, Math.min(1, (h - 300) / 400));
      } else {
        c.copy(water).lerp(waterFar, Math.min(1, r / 6000));
      }
      c.lerp(V.haze, hazeK(r));
      toGame(e, n, h, v);
      pos.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
  }
  const idx = [];
  const W = SEG + 1;
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < SEG; j++) {
      const a = i * W + j, b = a + 1, cc = a + W, d = cc + 1;
      idx.push(a, cc, b, b, cc, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

function buildSky() {
  const g = new THREE.SphereGeometry(400, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const col = [];
  const p = g.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 400;
    c.copy(V.haze).lerp(V.skyTop, Math.pow(Math.max(0, y), 0.55));
    if (y < 0) c.copy(V.haze);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false }));
  m.position.set(V.center.x, V.center.y - 30, V.center.z);
  m.renderOrder = -10;
  return m;
}

// ------------------------------------------------------------------ buildings

/** Windows: a pale frame with a dark pane per floor (3.4 m) and bay (3 m). */
function facadeTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#5d6a76';
  x.fillRect(8, 14, 48, 38);
  x.fillStyle = '#7c8b97';
  x.fillRect(8, 14, 48, 10);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const SUNSET_GOLD = new THREE.Color('#ffb070');
const ROOF_TAR = new THREE.Color('#4f5154');
const frac = (x) => x - Math.floor(x);
const DUSK_SHADE = new THREE.Color('#c4bcd6');

/** Night windows: 8×8 bays per tile, about a third of them lit (warm, a few cool). */
function litWindowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, 256, 256);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const r = rnd();
      if (r > 0.36) continue;
      const k = 0.45 + rnd() * 0.55;
      const warm = rnd() < 0.8;
      x.fillStyle = warm ? `rgb(${255 * k | 0},${200 * k | 0},${120 * k | 0})` : `rgb(${190 * k | 0},${215 * k | 0},${255 * k | 0})`;
      x.fillRect(i * 32 + 4, j * 32 + 7, 24, 18);
    }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 8, 1 / 8);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const PALETTE = ['#c9c4b8', '#b9b6ae', '#d6d0c2', '#a9b1b7', '#c2b49c', '#d9d6cf', '#9fa9b2', '#bdb3a3'];
const BRICK = '#9a5a43';

function buildBuildings(list) {
  const walls = { pos: [], uv: [], col: [] };
  const roofs = { pos: [], col: [] };
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  const n3 = new THREE.Vector3();
  for (const b of list) {
    const ring = b.p[0][0] === b.p[b.p.length - 1][0] && b.p[0][1] === b.p[b.p.length - 1][1] ? b.p.slice(0, -1) : b.p.slice();
    if (ring.length < 3) continue;
    // Counter-clockwise (seen from above), so wall normals point out.
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[(i + 1) % ring.length];
      area += x1 * y2 - x2 * y1;
    }
    if (area < 0) ring.reverse();
    const top = b.h + GROUND;
    const base = (b.m || 0) + GROUND;
    let hash = 0;
    for (const ch of String(b.n ?? b.p[0][0])) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
    const material = String(b.c ?? '').toLowerCase();
    const tall = b.h > 60;
    c.set(/brick|red/.test(material) ? BRICK : material.startsWith('#') ? material : tall && hash % 3 === 0 ? '#93a4b3' : PALETTE[Math.abs(hash) % PALETTE.length]);
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const haze = hazeK(realDist(cx, cy));
    let run = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[(i + 1) % ring.length];
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 0.01) continue;
      // Wall normal (real e, up, n) → sun shading, baked in.
      n3.set(y2 - y1, 0, -(x2 - x1)).normalize();
      const facing = Math.max(0, n3.x * V.sun.x + n3.z * V.sun.z);
      const wc = c.clone();
      // Low sun: walls facing it glow gold, the rest go cool and dim.
      if (V.dusk) wc.multiplyScalar(0.5 + 0.7 * facing).lerp(SUNSET_GOLD, facing * 0.45).multiply(DUSK_SHADE);
      else wc.multiplyScalar(0.62 + 0.38 * facing);
      wc.lerp(V.haze, haze);
      const quad = [
        [x1, y1, base, run],
        [x2, y2, base, run + len],
        [x2, y2, top, run + len],
        [x1, y1, top, run],
      ];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [qe, qn, qh, qu] = quad[k];
        toGame(qe, qn, qh, v);
        walls.pos.push(v.x, v.y, v.z);
        walls.uv.push(qu / 3, (qh - GROUND) / 3.4);
        walls.col.push(wc.r, wc.g, wc.b);
      }
      run += len;
    }
    // Roof.
    const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, y]) => new THREE.Vector2(x, y)), []);
    // Roofs read darker than walls (tar, gravel, membrane), each a little different, so a big
    // flat one doesn't look like a slab of wall colour.
    const vary = 0.85 + 0.3 * frac(Math.sin(ring[0][0] * 12.9898 + ring[0][1] * 78.233) * 43758.5453);
    const rc = c.clone().multiplyScalar(0.55 * vary).lerp(ROOF_TAR, 0.45).lerp(V.haze, haze);
    if (V.dusk) rc.multiply(DUSK_SHADE);
    for (const t of tris)
      for (const k of t) {
        toGame(ring[k][0], ring[k][1], top, v);
        roofs.pos.push(v.x, v.y, v.z);
        roofs.col.push(rc.r, rc.g, rc.b);
      }
    // Bigger roofs get a mechanical penthouse: a plain box a third the size, set back from the edge.
    let minE = Infinity, maxE = -Infinity, minN = Infinity, maxN = -Infinity;
    for (const [x, y] of ring) (minE = Math.min(minE, x)), (maxE = Math.max(maxE, x)), (minN = Math.min(minN, y)), (maxN = Math.max(maxN, y));
    const we = maxE - minE;
    const wn = maxN - minN;
    if (we * wn > 600 && top - base > 18) {
      const ce = (minE + maxE) / 2, cn = (minN + maxN) / 2;
      const he = we * 0.17, hn = wn * 0.17;
      const ph = top + 3 + 2 * vary;
      const pc = c.clone().multiplyScalar(0.7 * vary).lerp(V.haze, haze);
      if (V.dusk) pc.multiply(DUSK_SHADE);
      const corners = [[ce - he, cn - hn], [ce + he, cn - hn], [ce + he, cn + hn], [ce - he, cn + hn]];
      for (let i = 0; i < 4; i++) {
        const [a1, b1] = corners[i];
        const [a2, b2] = corners[(i + 1) % 4];
        for (const [qe, qn, qh] of [[a1, b1, top], [a2, b2, top], [a2, b2, ph], [a1, b1, top], [a2, b2, ph], [a1, b1, ph]]) {
          toGame(qe, qn, qh, v);
          walls.pos.push(v.x, v.y, v.z);
          walls.uv.push(0.05, 0.05); // the facade texture's plain margin: no windows
          walls.col.push(pc.r, pc.g, pc.b);
        }
      }
      for (const k of [0, 1, 2, 0, 2, 3]) {
        toGame(corners[k][0], corners[k][1], ph, v);
        roofs.pos.push(v.x, v.y, v.z);
        roofs.col.push(rc.r * 0.9, rc.g * 0.9, rc.b * 0.9);
      }
    }
  }
  const out = new THREE.Group();
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(walls.pos, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(walls.uv, 2));
  wg.setAttribute('color', new THREE.Float32BufferAttribute(walls.col, 3));
  out.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, map: facadeTexture(), side: THREE.DoubleSide })));
  if (V.dusk) {
    // Lit windows, added on top of the walls; they fade in as night falls (setNight).
    const lit = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ map: litWindowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    lit.name = 'lit-windows';
    lit.renderOrder = 1;
    out.add(lit);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(roofs.pos, 3));
  rg.setAttribute('color', new THREE.Float32BufferAttribute(roofs.col, 3));
  out.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  return out;
}

// ------------------------------------------------------------------ the Bay Bridge

/**
 * West span (SF → Yerba Buena Island): two suspension bridges back to back. From the San
 * Francisco anchorage: side span 354 m, tower, main span 704 m, tower, side span 354 m, the
 * concrete centre anchorage, then the same again to the island. Towers ~160 m, decks ~58–70 m
 * over the water. East of the island: the white self-anchored suspension tower (160 m) and the
 * long skyway down to Oakland. The deck lines come from OSM; the rest from those dimensions.
 */
function buildBridge(ways, coast) {
  const out = new THREE.Group();
  out.userData.lights = { hangers: [], deck: [] };
  if (!ways.length) return out;
  // One centre line: the longest chain of points, ordered west → east.
  const pts = [];
  for (const w of ways) for (const p of w.pts) pts.push(p);
  // Sort along the bridge's general direction (WSW → ENE).
  const dir = { e: Math.cos(0.5), n: Math.sin(0.5) };
  const along = (p) => p[0] * dir.e + p[1] * dir.n;
  pts.sort((a, b) => along(a) - along(b));
  // Thin to one point per ~25 m and smooth the two decks/directions into one line.
  const line = [];
  for (const p of pts) {
    const last = line[line.length - 1];
    if (!last || along(p) - along(last.p) > 25) line.push({ p: [...p], k: 1 });
    else {
      last.p[0] = (last.p[0] * last.k + p[0]) / (last.k + 1);
      last.p[1] = (last.p[1] * last.k + p[1]) / (last.k + 1);
      last.k++;
    }
  }
  // OSM draws the west span as one 2 km segment with both ends on land: resample every 25 m so
  // the land/water scan below finds where it leaves the shore.
  const L = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[i].p;
    const q = line[i + 1]?.p;
    L.push(p);
    if (!q) break;
    const n = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 25);
    for (let k = 1; k < n; k++) L.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  }
  // Distance along the line, and where it leaves San Francisco and reaches the island.
  const s = [0];
  for (let i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const land = L.map((p) => coast.side(p[0], p[1]) > 0);
  let sfShore = 0;
  while (sfShore < L.length - 1 && land[sfShore]) sfShore++;
  let ybi = sfShore;
  while (ybi < L.length - 1 && !land[ybi]) ybi++;
  let ybiEnd = ybi;
  while (ybiEnd < L.length - 1 && land[ybiEnd]) ybiEnd++;
  const at = (dist) => {
    let i = 1;
    while (i < s.length - 1 && s[i] < dist) i++;
    const t = (dist - s[i - 1]) / (s[i] - s[i - 1] || 1);
    return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t];
  };
  // The SF anchorage sits ~150 m inland on Rincon Hill; the island anchorage at the island's shore.
  const sA = s[sfShore] - 150;
  const sB = s[ybi];
  const k = (sB - sA) / 2824;
  const piers = [0, 354, 1058, 1412, 1766, 2470, 2824].map((d) => sA + d * k);
  const deckH = (d) => {
    if (d < sA) return Math.max(GROUND + 4, 52 - (sA - d) * 0.06); // the approach down Rincon Hill
    if (d <= sB) return 58 + 8 * Math.sin(((d - sA) / (sB - sA)) * Math.PI);
    if (d <= s[ybiEnd]) return 60; // across the island (tunnel portal)
    return Math.max(GROUND + 8, 58 - (d - s[ybiEnd]) * 0.014); // the skyway down to Oakland
  };
  const steel = new THREE.Color('#a9b0b5');
  const white = new THREE.Color('#e9ece9');
  const mats = { steel: new THREE.MeshBasicMaterial({ color: steel }), white: new THREE.MeshBasicMaterial({ color: white }), concrete: new THREE.MeshBasicMaterial({ color: '#b8b4aa' }) };
  const v = new THREE.Vector3();
  const box = (e, n, h0, h1, w, dpt, ang, mat) => {
    // A box in real space (w across, dpt along, from h0 to h1), mapped corner by corner.
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const corner = (u, t, h) => toGame(e + u * ca * w / 2 - t * sa * dpt / 2, n - u * sa * w / 2 - t * ca * dpt / 2, h, new THREE.Vector3());
    const c = [];
    for (const h of [h0, h1]) for (const [u, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.push(corner(u, t, h));
    const g = new THREE.BufferGeometry().setFromPoints(c);
    g.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7, 0, 3, 2, 0, 2, 1]);
    return new THREE.Mesh(g, mat);
  };
  // Heading of the line at a point (radians, compass, across = perpendicular).
  const heading = (d) => {
    const a = at(d - 20), b = at(d + 20);
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  };
  // Deck: a ribbon 20 m wide, 9 m deep (the double-deck truss), steel grey west, pale east.
  const deck = { pos: [], col: [] };
  const step = 30;
  for (let d = Math.max(0, sA - 900); d < s[s.length - 1] - step; d += step) {
    const h1 = deckH(d), h2 = deckH(d + step);
    const [e1, n1] = at(d);
    const [e2, n2] = at(d + step);
    const hd = heading(d);
    const ox = Math.cos(hd) * 10, oy = -Math.sin(hd) * 10;
    const c = (d > s[ybiEnd] ? white : steel).clone().lerp(V.haze, hazeK(realDist(e1, n1)));
    const quads = [
      [[e1 - ox, n1 - oy, h1], [e2 - ox, n2 - oy, h2], [e2 + ox, n2 + oy, h2], [e1 + ox, n1 + oy, h1]], // top
      [[e1 - ox, n1 - oy, h1 - 9], [e2 - ox, n2 - oy, h2 - 9], [e2 - ox, n2 - oy, h2], [e1 - ox, n1 - oy, h1]], // side
      [[e1 + ox, n1 + oy, h1 - 9], [e2 + ox, n2 + oy, h2 - 9], [e2 + ox, n2 + oy, h2], [e1 + ox, n1 + oy, h1]], // side
    ];
    for (const q of quads)
      for (const k2 of [0, 1, 2, 0, 2, 3]) {
        toGame(q[k2][0], q[k2][1], q[k2][2], v);
        deck.pos.push(v.x, v.y, v.z);
        deck.col.push(c.r, c.g, c.b);
      }
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(deck.pos, 3));
  dg.setAttribute('color', new THREE.Float32BufferAttribute(deck.col, 3));
  out.add(new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // Piers of the skyway and island approaches (every ~150 m east of the island).
  for (let d = s[ybiEnd] + 600; d < s[s.length - 1] - 200; d += 160) {
    const [e, n] = at(d);
    if (coast.side(e, n) > 0) continue;
    out.add(box(e, n, 0, deckH(d) - 9, 6, 4, heading(d), mats.white));
  }
  // West span: anchorages, towers, cables, suspenders.
  const TOWER = 160;
  const tops = piers.map((d, i) => (i === 0 ? 50 : i === 6 ? 70 : i === 3 ? 88 : TOWER));
  piers.forEach((d, i) => {
    const [e, n] = at(d);
    const hd = heading(d);
    if (i === 0 || i === 6) out.add(box(e, n, GROUND, tops[i], 30, 40, hd, mats.concrete));
    else if (i === 3) {
      out.add(box(e, n, 0, 70, 44, 60, hd, mats.concrete));
      out.add(box(e, n, 70, tops[i], 30, 26, hd, mats.steel));
    } else {
      // Two legs 24 m apart across the deck, braced with crossbeams.
      for (const side of [-1, 1]) {
        const le = e + Math.cos(hd) * 12 * side, ln = n - Math.sin(hd) * 12 * side;
        out.add(box(le, ln, 0, TOWER, 4, 6, hd, mats.steel));
      }
      for (const h of [deckH(d) + 14, 100, 125, TOWER - 4]) out.add(box(e, n, h - 2, h + 2, 26, 4, hd, mats.steel));
      out.add(box(e, n, 0, 12, 34, 20, hd, mats.concrete)); // the pier at the waterline
    }
  });
  const cable = [];
  const hanger = [];
  for (let i = 0; i < 6; i++) {
    const d0 = piers[i], d1 = piers[i + 1];
    const main = i === 1 || i === 4;
    const sag = main ? 0 : 0.35;
    for (const side of [-1, 1]) {
      let prev = null;
      for (let t = 0; t <= 1.0001; t += 1 / 24) {
        const d = d0 + (d1 - d0) * t;
        const [e, n] = at(d);
        const hd = heading(d);
        const ce = e + Math.cos(hd) * 11 * side, cn = n - Math.sin(hd) * 11 * side;
        // Parabola between the two tops; main spans dip to just above the deck.
        const straight = tops[i] + (tops[i + 1] - tops[i]) * t;
        const low = main ? deckH(d) + 4 : straight - (straight - deckH(d)) * sag;
        const h = straight - (straight - low) * 4 * t * (1 - t);
        const p = toGame(ce, cn, h, new THREE.Vector3());
        if (prev) cable.push(prev, p);
        prev = p;
        if (t > 0.02 && t < 0.98) hanger.push(p, toGame(ce, cn, deckH(d), new THREE.Vector3()));
      }
    }
  }
  // Where the lights go at night: the LEDs strung down every suspender of the west span
  // (The Bay Lights), and the roadway lamps along the deck.
  const deckLamps = [];
  for (let d = Math.max(0, sA - 600); d < s[s.length - 1] - 40; d += 45) {
    const [e, n] = at(d);
    const hd = heading(d);
    for (const side of [-1, 1]) deckLamps.push(toGame(e + Math.cos(hd) * 9 * side, n - Math.sin(hd) * 9 * side, deckH(d) + 3, new THREE.Vector3()));
  }
  out.userData.lights = { hangers: hanger, deck: deckLamps };
  out.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cable), new THREE.LineBasicMaterial({ color: '#8e979d' })));
  out.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hanger), new THREE.LineBasicMaterial({ color: '#a3abb0', transparent: true, opacity: 0.5 })));
  // East span: the white single-tower suspension bridge just east of the island.
  if (ybiEnd < L.length - 2) {
    const dT = s[ybiEnd] + 380;
    const [e, n] = at(dT);
    const hd = heading(dT);
    for (const side of [-1, 1]) out.add(box(e + Math.cos(hd) * 5 * side, n - Math.sin(hd) * 5 * side, 0, 160, 4, 4, hd, mats.white));
    const sas = [];
    for (const side of [-1, 1])
      for (let t = -1; t <= 1.0001; t += 1 / 16) {
        const d = dT + t * (t < 0 ? 180 : 385);
        const [ce, cn] = at(d);
        const hh = 160 - (160 - deckH(d) - 3) * Math.min(1, Math.abs(t) * 1.6) ** 0.6;
        sas.push(toGame(ce + Math.cos(hd) * 13 * side, cn - Math.sin(hd) * 13 * side, hh, new THREE.Vector3()));
      }
    const segs = [];
    for (let i = 1; i < sas.length; i++) if (i % 33 !== 0) segs.push(sas[i - 1], sas[i]);
    out.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), new THREE.LineBasicMaterial({ color: '#f4f6f4' })));
  }
  return out;
}

// ------------------------------------------------------------------ port cranes, Cupid's Span, boats

/** Oakland's container cranes: tall A-frames with their booms raised, facing the water. */
function buildCranes(list) {
  const out = new THREE.Group();
  const geo = { pos: [] };
  const v = new THREE.Vector3();
  const seg = (a, b) => geo.pos.push(...toGame(...a, v).toArray(), ...toGame(...b, v).toArray());
  for (const [e, n] of list) {
    // Booms point west, out over the berth; raised at ~80°.
    for (const side of [-1, 1]) {
      const n0 = n + side * 9;
      seg([e - 12, n0, 0], [e - 12, n0, 48]);
      seg([e + 12, n0, 0], [e + 12, n0, 48]);
      seg([e - 12, n0, 48], [e + 12, n0, 48]);
      seg([e + 12, n0, 48], [e + 4, n0, 78]);
      seg([e - 12, n0, 48], [e + 4, n0, 78]);
      seg([e - 14, n0, 50], [e - 24, n0, 118]); // raised boom
      seg([e + 4, n0, 78], [e - 24, n0, 118]);
    }
    seg([e - 24, n - 9, 118], [e - 24, n + 9, 118]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(geo.pos, 3));
  out.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c26a4a' })));
  return out;
}

function parkSculpture(e,n) {
  const sculpture = buildCupidsSpan(), d = realDist(e,n);
  sculpture.position.copy(toGame(e,n,GROUND+1.25,new THREE.Vector3()));
  sculpture.scale.setScalar(squash(d)/d);
  return sculpture;
}

/** A few sailboats and a ferry, drifting across the water (positions in real metres). */
function buildBoats(coast) {
  const view = V; // the boats move later, when another view may be current
  const group = new THREE.Group();
  const boats = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const sailGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.6, 0, 0)]);
  const hullGeo = new THREE.BoxGeometry(1, 0.25, 0.3);
  for (let i = 0; i < 14; i++) {
    let e = 0, n = 0;
    for (let tries = 0; tries < 50; tries++) {
      const a = (rnd() * 1.4 - 0.25) * Math.PI; // the bay side: north-west round to south-east
      const r = 500 + rnd() * 5000;
      e = V.real.e + Math.sin(a) * r;
      n = V.real.n + Math.cos(a) * r;
      if (coast.side(e, n) < -150) break;
    }
    const ferry = i < 2;
    const size = ferry ? 40 : 9 + rnd() * 5;
    const obj = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, new THREE.MeshBasicMaterial({ color: ferry ? '#f2f2ee' : '#ffffff' }));
    hull.scale.set(size, size * (ferry ? 1.4 : 1), size * 0.35);
    obj.add(hull);
    if (!ferry) {
      const sail = new THREE.Mesh(sailGeo, new THREE.MeshBasicMaterial({ color: '#fbfbf8', side: THREE.DoubleSide }));
      sail.scale.setScalar(size * 1.3);
      obj.add(sail);
    }
    group.add(obj);
    const heading = rnd() * Math.PI * 2;
    boats.push({ obj, e, n, size, speed: ferry ? 9 : 2.5 + rnd() * 2, heading, coast });
  }
  const v = new THREE.Vector3();
  const place = (b) => {
    const d = realDist(b.e, b.n);
    const s = squash(d) / d;
    toGame(b.e, b.n, 0, v);
    b.obj.position.copy(v);
    b.obj.scale.setScalar(s);
    b.obj.rotation.y = FACING - b.heading;
  };
  boats.forEach(place);
  // They move whenever they're drawn (the first hull's render hook keeps the clock).
  let last = performance.now();
  boats[0].obj.children[0].onBeforeRender = () => {
    const now = performance.now();
    update(Math.min(0.1, (now - last) / 1000));
    last = now;
  };
  const update = (dt) => {
    const prev = V;
    V = view;
    for (const b of boats) {
      const ne = b.e + Math.sin(b.heading) * b.speed * dt;
      const nn = b.n + Math.cos(b.heading) * b.speed * dt;
      // Turn away from the shore.
      if (coast.side(ne, nn) > -120 || realDist(ne, nn) > 7000) b.heading += Math.PI * (0.6 + 0.4 * Math.random());
      else {
        b.e = ne;
        b.n = nn;
      }
      place(b);
    }
    V = prev;
  };
  return { group, update };
}

// ------------------------------------------------------------------ dusk into night

/** Real (e, up, n) direction → game direction. */
export function realDirToGame(d, out = new THREE.Vector3()) {
  const fwd = d.x * Math.sin(FACING) + d.z * Math.cos(FACING);
  const right = d.x * Math.cos(FACING) - d.z * Math.sin(FACING);
  return out.set(right, d.y, -fwd).normalize();
}

/**
 * The sky at sunset, and the same sky after dark (cross-faded by setNight): orange where the sun
 * went down, the pink Belt of Venus opposite, deep blue overhead; then stars and a rising moon.
 */
function buildDuskSky() {
  const R = 400;
  const mesh = new THREE.Group();
  const sun = realDirToGame(V.sun);
  const sunFlat = new THREE.Vector3(sun.x, 0, sun.z).normalize();
  const make = (night) => {
    const g = new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const p = g.attributes.position;
    const col = [];
    const c = new THREE.Color();
    const d = new THREE.Vector3();
    const belt = new THREE.Color(night ? '#1b2142' : '#d899a6');
    const glow = new THREE.Color(night ? '#5a3448' : '#ff9a52');
    const top = new THREE.Color(night ? '#050817' : '#2f4580');
    const sunHalo = new THREE.Color('#ffe2a8');
    for (let i = 0; i < p.count; i++) {
      d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      const flat = Math.hypot(d.x, d.z) > 1e-6 ? (d.x * sunFlat.x + d.z * sunFlat.z) / Math.hypot(d.x, d.z) : 0;
      const w = Math.pow((flat + 1) / 2, night ? 4 : 2.4);
      const up = Math.max(0, d.y);
      c.copy(belt).lerp(glow, w).lerp(top, Math.pow(up, night ? 0.35 : 0.5));
      if (!night) c.lerp(sunHalo, Math.pow(Math.max(0, d.dot(sun)), 18) * 0.8);
      if (d.y < 0) c.copy(belt).lerp(glow, w * 0.6);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, transparent: night, opacity: night ? 0 : 1 }));
    m.renderOrder = night ? -9 : -10;
    return m;
  };
  const dusk = make(false);
  const night = make(true);
  mesh.add(dusk, night);
  // The sun itself, a swollen orange disc just touching the hills.
  const disc = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#ffc27a', transparent: true, depthWrite: false }));
  disc.position.copy(sun).multiplyScalar(R * 0.95);
  disc.lookAt(0, 0, 0);
  disc.renderOrder = -8;
  mesh.add(disc);
  // Stars.
  const sp = [];
  const sc = [];
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    const y = 0.06 + Math.pow(rnd(), 0.7) * 0.94;
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    sp.push(Math.cos(a) * r * R * 0.97, y * R * 0.97, Math.sin(a) * r * R * 0.97);
    const k = 0.35 + rnd() * 0.65;
    sc.push(k, k, k * (0.9 + rnd() * 0.2));
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  stars.renderOrder = -7;
  mesh.add(stars);
  // A full moon coming up over the East Bay hills (bearing ~75°).
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  const grd = x.createRadialGradient(64, 64, 20, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,248,230,1)');
  grd.addColorStop(0.42, 'rgba(255,244,220,1)');
  grd.addColorStop(0.5, 'rgba(255,240,210,0.35)');
  grd.addColorStop(1, 'rgba(255,240,210,0)');
  x.fillStyle = grd;
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(200,190,175,0.35)';
  for (const [cx, cy, r] of [[52, 54, 9], [74, 70, 7], [60, 80, 5], [80, 48, 5]]) {
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false }));
  const mb = (75 * Math.PI) / 180;
  const md = realDirToGame(new THREE.Vector3(Math.sin(mb), 0.16, Math.cos(mb)).normalize());
  moon.position.copy(md).multiplyScalar(R * 0.93);
  moon.scale.setScalar(26);
  moon.renderOrder = -6;
  mesh.add(moon);
  mesh.position.set(V.center.x, V.center.y - 30, V.center.z);
  return {
    mesh,
    setNight(k) {
      night.material.opacity = Math.min(1, k * 1.15);
      disc.material.opacity = Math.max(0, 1 - k * 3);
      disc.position.copy(sun).multiplyScalar(R * 0.95).y -= k * 40; // it sinks
      disc.updateMatrix();
      stars.material.opacity = Math.max(0, (k - 0.35) / 0.65);
      moon.material.opacity = Math.max(0, (k - 0.2) / 0.5);
    },
  };
}

/**
 * Night lights: the city's streets (points scattered over the land, sodium orange and white),
 * red beacons on the towers, the deck lamps on the bridge, and The Bay Lights — the LEDs on the
 * west span's suspenders, rippling in slow patterns. Everything else dims toward night blue.
 */
function buildNight(group, coast, data, lights, sky) {
  const view = V;
  const dimmers = [];
  group.traverse((o) => {
    const m = o.material;
    if (!m || o.name === 'lit-windows' || o.parent === sky.mesh || o === sky.mesh) return;
    for (const mm of Array.isArray(m) ? m : [m]) if (mm.color && !mm.userData.day) dimmers.push(mm), (mm.userData.day = mm.color.clone());
  });
  const litWin = [];
  group.traverse((o) => o.name === 'lit-windows' && litWin.push(o.material));
  const NIGHT = new THREE.Color('#262c48');

  const pointsShader = (size) =>
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uSize: { value: size }, uPixelRatio: pixelRatio },
      vertexShader: `
        uniform float uTime; uniform float uOn; uniform float uSize; uniform float uPixelRatio;
        attribute vec3 color; attribute float aKind; attribute float aA; attribute float aB;
        varying vec3 vC; varying float vB;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float b = 1.0;
          if (aKind > 2.5) {
            // The Bay Lights: slow waves running along the span, and a sparkle.
            float w1 = pow(0.5 + 0.5 * sin(aA * 70.0 - uTime * 1.3 + aB * 5.0), 5.0);
            float w2 = 0.5 + 0.5 * sin(aA * 17.0 + uTime * 0.6 - aB * 2.0);
            float sp = step(0.992, hash(vec2(aA * 97.0, aB * 13.0 + floor(uTime * 6.0))));
            b = 0.08 + 0.92 * w1 * (0.4 + 0.6 * w2) + sp;
          } else if (aKind > 1.5) {
            b = step(0.55, fract(uTime * 0.5 + aA)); // aviation beacons blink
          } else {
            b = 0.75 + 0.25 * sin(uTime * (1.0 + aA * 3.0) + aA * 40.0); // a little shimmer in the air
          }
          vB = b * uOn; vC = color;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = uSize * uPixelRatio * (aKind > 0.5 && aKind < 1.5 ? 1.6 : 1.0) * (0.6 + 0.4 * aB * step(aKind, 0.5) + step(0.5, aKind) * 0.4);
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vB;
        void main() {
          if (vB < 0.01) discard;
          float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vC * vB, a * min(1.0, vB));
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const P = { pos: [], col: [], kind: [], a: [], b: [] };
  const add = (v, color, kind, a, b) => {
    P.pos.push(v.x, v.y, v.z);
    P.col.push(color.r, color.g, color.b);
    P.kind.push(kind);
    P.a.push(a);
    P.b.push(b);
  };
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const v = new THREE.Vector3();
  const sodium = new THREE.Color('#ffae55');
  const white = new THREE.Color('#fff0d2');
  const cool = new THREE.Color('#b8d2ff');
  // Streets: denser close by, out to the far shore.
  for (let i = 0; i < 14000; i++) {
    const r = Math.exp(Math.log(120) + Math.pow(rnd(), 0.85) * (Math.log(32000) - Math.log(120)));
    const ang = rnd() * Math.PI * 2;
    const e = view.real.e + Math.sin(ang) * r;
    const n = view.real.n + Math.cos(ang) * r;
    if (coast.side(e, n) < 25) continue;
    const h = landHeight(e, n, data.peaks);
    if (h > 260 && rnd() < 0.85) continue; // the high ridges are parkland: dark
    toGame(e, n, h + 2, v);
    const pick = rnd();
    add(v, pick < 0.68 ? sodium : pick < 0.95 ? white : cool, 0, rnd(), Math.max(0.15, 1 - r / 9000));
  }
  // Red beacons on the tall towers.
  const red = new THREE.Color('#ff3a2a');
  for (const b of data.buildings) {
    if (b.h < 110) continue;
    const ring = b.p;
    const cx = ring.reduce((s2, p2) => s2 + p2[0], 0) / ring.length;
    const cy = ring.reduce((s2, p2) => s2 + p2[1], 0) / ring.length;
    toGame(cx, cy, b.h + GROUND + 2, v);
    add(v, red, 2, rnd(), 1);
  }
  // Bridge deck lamps.
  const amber = new THREE.Color('#ffc46e');
  for (const p of lights.deck) add(p, amber, 1, rnd(), 1);
  // The Bay Lights: points down every suspender.
  const led = new THREE.Color('#e6f0ff');
  const H = lights.hangers;
  for (let i = 0; i + 1 < H.length; i += 2) {
    const top = H[i];
    const bot = H[i + 1];
    const along = i / H.length;
    for (let k = 0; k < 7; k++) {
      v.lerpVectors(top, bot, (k + 0.5) / 7);
      add(v, led, 3, along, k / 6);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(P.kind, 1));
  g.setAttribute('aA', new THREE.Float32BufferAttribute(P.a, 1));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(P.b, 1));
  const mat = pointsShader(2.2);
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 2;
  group.add(pts);
  let t = 0;
  return {
    update(dt) {
      t += dt;
      mat.uniforms.uTime.value = t;
    },
    setNight(k) {
      const dim = Math.min(1, k * 1.1);
      for (const m of dimmers) m.color.copy(m.userData.day).lerp(m.userData.day.clone().multiply(NIGHT), dim);
      for (const m of litWin) m.opacity = Math.min(1, Math.max(0, (k - 0.1) / 0.6));
      mat.uniforms.uOn.value = Math.min(1, Math.max(0, (k - 0.15) / 0.45));
      sky.setNight?.(k);
    },
  };
}
