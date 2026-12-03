import * as THREE from 'three';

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
const EYE = GROUND + (FLOOR - 1) * 4.4 + 1.6; // eye height above the bay (m)
const FACING = (46 * Math.PI) / 180; // compass bearing of game -Z
// The middle of the office floor in the game, and the same spot in the real building
// (the office takes the north-east half of the floor plate).
const GAME_CENTER = { x: 2, y: 1.6, z: -13.6 };
const REAL_CENTER = { e: 8 * Math.sin(FACING), n: 8 * Math.cos(FACING) };
const EARTH = 6371000 / 0.87; // effective radius with normal atmospheric refraction

/** Real distance (m) → distance in the game (m). Near things just clear the windows; the far
 * horizon ends up ~190 m out. Monotonic, so nothing swaps places. */
const squash = (d) => 18 + 172 * (1 - Math.exp(-d / 2600));

const SUN = new THREE.Vector3(-0.55, 0.62, -0.56).normalize(); // afternoon sun from the south-west (real e, up, n)
const SKY_TOP = new THREE.Color('#6f9fd0');
const HAZE = new THREE.Color('#d9e3ea');

/** Real point (e, n, height above the bay) → game position. Writes into `out`. */
function toGame(e, n, h, out) {
  const de = e - REAL_CENTER.e;
  const dn = n - REAL_CENTER.n;
  const fwd = de * Math.sin(FACING) + dn * Math.cos(FACING);
  const right = de * Math.cos(FACING) - dn * Math.sin(FACING);
  const d = Math.max(1, Math.hypot(fwd, right));
  const s = squash(d) / d;
  const drop = (d * d) / (2 * EARTH);
  return out.set(GAME_CENTER.x + right * s, GAME_CENTER.y + (h - drop - EYE) * s, GAME_CENTER.z - fwd * s);
}
const realDist = (e, n) => Math.hypot(e - REAL_CENTER.e, n - REAL_CENTER.n);
/** How much of the far haze a point at real distance d gets. */
const hazeK = (d) => 1 - Math.exp(-d / 11000);

export async function loadBayView(parent) {
  const res = await fetch('/assets/view/bayview.json');
  if (!res.ok) throw new Error(`bayview.json: ${res.status}`);
  const data = await res.json();
  const group = new THREE.Group();
  group.name = 'bay-view';
  const coast = makeCoast(data.coast);
  group.add(buildSky());
  group.add(buildTerrain(coast, data.peaks));
  group.add(buildBuildings(data.buildings));
  group.add(buildBridge(data.bridge, coast));
  group.add(buildCranes(data.cranes));
  for (const a of data.art) if (/cupid/i.test(a.name)) group.add(buildCupidsSpan(a.e, a.n));
  const boats = buildBoats(coast);
  group.add(boats.group);
  group.traverse((o) => {
    if (o.material) o.material.fog = false;
    o.castShadow = o.receiveShadow = false;
    // Static: no per-frame matrix work, except the boats.
    o.matrixAutoUpdate = o === boats.group || o.parent === boats.group || o.parent?.parent === boats.group;
    o.updateMatrix();
  });
  group.updateMatrixWorld(true);
  parent.add(group);
  return { group, update: boats.update };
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
  const water = new THREE.Color('#3f6a85');
  const waterFar = new THREE.Color('#7f9fb4');
  const city = new THREE.Color('#9c9a92');
  const grass = new THREE.Color('#7d8a5a');
  const gold = new THREE.Color('#b09a62');
  const ridge = new THREE.Color('#5f6f4d');
  for (let i = 0; i <= RINGS; i++) {
    const r = R0 * Math.pow(R1 / R0, i / RINGS);
    for (let j = 0; j <= SEG; j++) {
      const a = (j / SEG) * Math.PI * 2;
      const e = REAL_CENTER.e + Math.sin(a) * r;
      const n = REAL_CENTER.n + Math.cos(a) * r;
      const s = coast.side(e, n);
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
      c.lerp(HAZE, hazeK(r));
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
    c.copy(HAZE).lerp(SKY_TOP, Math.pow(Math.max(0, y), 0.55));
    if (y < 0) c.copy(HAZE);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false }));
  m.position.set(GAME_CENTER.x, GAME_CENTER.y - 30, GAME_CENTER.z);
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
      const shade = 0.62 + 0.38 * Math.max(0, n3.x * SUN.x + n3.z * SUN.z);
      const wc = c.clone().multiplyScalar(shade).lerp(HAZE, haze);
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
    const rc = c.clone().multiplyScalar(0.8).lerp(HAZE, haze);
    for (const t of tris)
      for (const k of t) {
        toGame(ring[k][0], ring[k][1], top, v);
        roofs.pos.push(v.x, v.y, v.z);
        roofs.col.push(rc.r, rc.g, rc.b);
      }
  }
  const out = new THREE.Group();
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(walls.pos, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(walls.uv, 2));
  wg.setAttribute('color', new THREE.Float32BufferAttribute(walls.col, 3));
  out.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, map: facadeTexture(), side: THREE.DoubleSide })));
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
  const L = line.map((l) => l.p);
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
    const c = (d > s[ybiEnd] ? white : steel).clone().lerp(HAZE, hazeK(realDist(e1, n1)));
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

/** Cupid's Span in Rincon Park: a 18 m red bow and arrow half-buried in the grass. */
function buildCupidsSpan(e, n) {
  const pts = [];
  const v = new THREE.Vector3();
  const arc = [];
  for (let t = 0; t <= 1.0001; t += 1 / 20) {
    const a = Math.PI * (0.15 + 0.7 * t);
    arc.push([e + Math.cos(a) * 12, n + Math.cos(a) * 4, GROUND + Math.sin(a) * 18]);
  }
  for (let i = 1; i < arc.length; i++) pts.push(toGame(...arc[i - 1], v).clone(), toGame(...arc[i], v).clone());
  pts.push(toGame(arc[0][0], arc[0][1], arc[0][2], v).clone(), toGame(arc[arc.length - 1][0], arc[arc.length - 1][1], arc[arc.length - 1][2], v).clone()); // string
  pts.push(toGame(e - 14, n + 2, GROUND + 3, v).clone(), toGame(e + 12, n - 2, GROUND + 14, v).clone()); // arrow
  return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#c0392b' }));
}

/** A few sailboats and a ferry, drifting across the water (positions in real metres). */
function buildBoats(coast) {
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
      e = REAL_CENTER.e + Math.sin(a) * r;
      n = REAL_CENTER.n + Math.cos(a) * r;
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
  };
  return { group, update };
}
