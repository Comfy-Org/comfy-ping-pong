import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The cars on the street outside the lobby, modelled procedurally on everyday San Francisco
 * traffic: a mid-size and a compact sedan, an electric fastback, a hatchback, two sizes of SUV,
 * a high-roof delivery van and a 40-foot Muni-style bus.
 *
 * Each body is a side profile (real dimensions in metres) extruded across the car's width with a
 * bevel. Wheel arches are cut into the sill. A narrower greenhouse sits on the beltline, and the
 * glass is set into it with painted pillars around it.
 *
 * Every car is 8 draw calls: body, glass, trim, lights and 4 wheels. Geometry is built once per
 * kind and paint once per colour, so 25 cars share a handful of buffers.
 *
 *   await loadCars();
 *   const { obj, len } = makeCar(i); // faces +Z, sits on y = 0
 *   obj.traverse((o) => o.userData.wheel && (o.rotation.x += dist / o.userData.radius));
 */

// ------------------------------------------------------------------ the fleet

/**
 * Real-car proportions. L/W/H overall, wb wheelbase, fo front overhang, r tyre radius, tw tyre width,
 * clr sill height, nose/belt/deck heights, and the greenhouse's z stations (cowl, roof front/rear,
 * deck) as offsets from the front (+) and back (−) of the car.
 */
const KINDS = {
  // Toyota Camry-ish mid-size sedan.
  sedan: {
    L: 4.88, W: 1.84, H: 1.44, wb: 2.82, fo: 0.98, r: 0.34, tw: 0.23, clr: 0.2,
    nose: 0.74, belt: 0.98, deck: 1.0,
    cowl: 1.62, roofF: 2.44, roofR: 3.56, deckZ: 4.22, bpillar: 0.48,
    lights: 'sedan',
  },
  // Honda Civic-ish compact.
  compact: {
    L: 4.55, W: 1.8, H: 1.41, wb: 2.73, fo: 0.92, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.7, belt: 0.95, deck: 0.97,
    cowl: 1.52, roofF: 2.3, roofR: 3.4, deckZ: 4.02, bpillar: 0.47,
    lights: 'sedan',
  },
  // Tesla Model 3-ish electric fastback: short nose, long sloping roof.
  fastback: {
    L: 4.72, W: 1.85, H: 1.44, wb: 2.88, fo: 0.86, r: 0.35, tw: 0.24, clr: 0.18,
    nose: 0.66, belt: 0.94, deck: 0.98,
    cowl: 1.38, roofF: 2.2, roofR: 3.3, deckZ: 4.36, bpillar: 0.5,
    lights: 'slim',
  },
  // VW Golf-ish hatchback: chopped tail.
  hatch: {
    L: 4.28, W: 1.79, H: 1.46, wb: 2.63, fo: 0.88, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.74, belt: 0.96, deck: 0.92,
    cowl: 1.5, roofF: 2.26, roofR: 3.86, deckZ: 4.18, bpillar: 0.52,
    lights: 'sedan', hatch: true,
  },
  // Toyota RAV4-ish compact SUV.
  suv: {
    L: 4.6, W: 1.86, H: 1.69, wb: 2.69, fo: 0.92, r: 0.37, tw: 0.24, clr: 0.3,
    nose: 0.98, belt: 1.12, deck: 1.06,
    cowl: 1.5, roofF: 2.2, roofR: 4.22, deckZ: 4.5, bpillar: 0.56,
    lights: 'suv', hatch: true,
  },
  // Ford Explorer-ish mid-size SUV.
  suvL: {
    L: 5.05, W: 1.99, H: 1.78, wb: 3.02, fo: 0.92, r: 0.39, tw: 0.26, clr: 0.32,
    nose: 1.05, belt: 1.18, deck: 1.12,
    cowl: 1.56, roofF: 2.3, roofR: 4.66, deckZ: 4.94, bpillar: 0.6,
    lights: 'suv', hatch: true,
  },
  // Mercedes Sprinter / Ford Transit-ish high-roof delivery van.
  van: {
    L: 5.93, W: 2.02, H: 2.72, wb: 3.66, fo: 1.0, r: 0.37, tw: 0.24, clr: 0.34,
    nose: 1.12, belt: 1.32, deck: 2.72,
    cowl: 0.86, roofF: 1.62, roofR: 1.62, deckZ: 2.05, bpillar: 0,
    lights: 'van', van: true,
  },
  // A 40-foot low-floor city bus in Muni's silver-and-red.
  bus: {
    L: 12.2, W: 2.59, H: 3.2, wb: 7.06, fo: 2.25, r: 0.5, tw: 0.3, clr: 0.3,
    lights: 'bus', bus: true,
  },
};

/** Which kind each car index gets: mostly sedans and SUVs, with a van and a bus every so often. */
const SEQ = ['sedan', 'suv', 'compact', 'fastback', 'hatch', 'suvL', 'sedan', 'van', 'suv', 'compact', 'fastback', 'sedan', 'hatch', 'bus', 'suv', 'suvL'];

/** SF street paint: mostly white, silver, grey and black, with some colour. */
const PAINT = ['#eeeeea', '#b9bdc1', '#1b1d20', '#5e6368', '#1f3350', '#8e1c21', '#f4f4f0', '#2e4a3c', '#9aa3ab', '#33475f', '#6b1f2a', '#d8d2c4', '#2a2c30', '#3f6ea3'];

const BUS_SILVER = '#c9ccce';
const MUNI_RED = '#b3232b';
const VAN_WHITE = '#f1f1ee';

// ------------------------------------------------------------------ public API

let ready = null;
const geoCache = new Map();
const paintCache = new Map();
let mats = null;

/** Builds the shared materials and each kind's geometry. Resolves when cars can be made. */
export function loadCars() {
  return (ready ??= Promise.resolve().then(() => {
    mats = {
      glass: new THREE.MeshStandardMaterial({ color: '#25313b', roughness: 0.06, metalness: 0.7 }),
      trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 }),
      lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
      wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.35 }),
    };
    for (const k of Object.keys(KINDS)) geoFor(k);
  }));
}

/** The kinds `makeCar` can build, for callers that want to pick (`makeCar(i, { kind: 'bus' })`). */
export const CAR_KINDS = Object.keys(KINDS);

/**
 * Car number `i`: { obj, len, width, height, kind }. `obj` faces +Z with its wheels on y = 0, and
 * its wheels are child meshes (`userData.wheel`, `userData.radius`) that spin about local x.
 * `opts.kind` forces a kind; `opts.parked` never gives a bus; `opts.color` overrides the paint.
 */
export function makeCar(i, opts = {}) {
  if (!mats) throw new Error('makeCar() before loadCars() resolved');
  let kind = opts.kind ?? SEQ[((i % SEQ.length) + SEQ.length) % SEQ.length];
  if (opts.parked && kind === 'bus') kind = 'sedan';
  const k = KINDS[kind];
  const g = geoFor(kind);

  const color = opts.color ?? (k.bus ? BUS_SILVER : k.van && i % 3 !== 0 ? VAN_WHITE : PAINT[(i * 5 + 3) % PAINT.length]);
  const obj = new THREE.Group();
  obj.name = `car:${kind}`;

  const body = new THREE.Mesh(g.body, paint(color));
  body.castShadow = true;
  body.receiveShadow = true;
  const glass = new THREE.Mesh(g.glass, mats.glass);
  const trim = new THREE.Mesh(g.trim, mats.trim);
  trim.castShadow = true;
  const lights = new THREE.Mesh(g.lights, mats.lights);
  obj.add(body, glass, trim, lights);

  for (const [x, z] of g.wheelAt) {
    const w = new THREE.Mesh(g.wheel, mats.wheel);
    w.position.set(x, k.r, z);
    w.rotation.x = (i * 1.7 + x * 3 + z) % (Math.PI * 2); // so the spokes don't all line up
    w.castShadow = true;
    w.userData.wheel = true;
    w.userData.radius = k.r;
    obj.add(w);
  }
  return { obj, len: k.L, width: k.W, height: k.H, kind };
}

function paint(color) {
  let m = paintCache.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.3 });
    paintCache.set(color, m);
  }
  return m;
}

// ------------------------------------------------------------------ building one kind

function geoFor(kind) {
  let g = geoCache.get(kind);
  if (!g) {
    const k = KINDS[kind];
    g = k.bus ? buildBus(k) : buildCar(k);
    geoCache.set(kind, g);
  }
  return g;
}

/** The front and rear axle z positions. */
function axles(k) {
  const zf = k.L / 2 - k.fo;
  return [zf, zf - k.wb];
}

/**
 * The sill line from back to front at height `clr`, with an arch cut over each axle.
 * Points are [z, y] and run rear → front.
 */
function sill(k, zs) {
  const pts = [];
  const R = k.r + 0.07;
  const s = Math.asin(Math.max(-1, (k.clr - k.r) / R));
  for (const za of [...zs].sort((a, b) => a - b)) {
    const n = 12;
    for (let j = 0; j <= n; j++) {
      const t = Math.PI - s - ((Math.PI - 2 * s) * j) / n;
      pts.push([za + R * Math.cos(t), k.r + R * Math.sin(t)]);
    }
  }
  return pts;
}

/** Extrudes a [z, y] profile (any winding) across x, centred, `w` wide, with rounded edges. */
function extrudeProfile(pts, w, bevel = 0.05) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const bt = Math.min(bevel, w / 4);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: w - 2 * bt,
    bevelEnabled: bevel > 0,
    bevelThickness: bt,
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8, // keep the outline where the profile says
    bevelSegments: 3,
    curveSegments: 6,
  });
  // Shape x → world z, extrusion → world x, centred on x = 0.
  geo.rotateY(-Math.PI / 2);
  geo.translate(w / 2 - bt, 0, 0);
  return geo;
}

/** Insets a convex [z, y] polygon by d (each edge moves inward, corners re-intersected). */
function inset(pts, d) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % n]];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = area > 0 ? 1 : -1;
  const lines = pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * sgn, ny = (dx / l) * sgn; // inward normal
    return { p: [a[0] + nx * d, a[1] + ny * d], v: [dx, dy] };
  });
  return lines.map((L1, i) => {
    const L0 = lines[(i - 1 + n) % n];
    const cr = L0.v[0] * L1.v[1] - L0.v[1] * L1.v[0];
    if (Math.abs(cr) < 1e-9) return L1.p;
    const t = ((L1.p[0] - L0.p[0]) * L1.v[1] - (L1.p[1] - L0.p[1]) * L1.v[0]) / cr;
    return [L0.p[0] + L0.v[0] * t, L0.p[1] + L0.v[1] * t];
  });
}

/** Keeps the part of a convex [z, y] polygon on the `keep` side (−1 below, +1 above) of z = z0. */
function clipZ(pts, z0, keep) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ina = (a[0] - z0) * keep >= 0, inb = (b[0] - z0) * keep >= 0;
    if (ina) out.push(a);
    if (ina !== inb) {
      const t = (z0 - a[0]) / (b[0] - a[0]);
      out.push([z0, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** A flat side panel (a window) in the plane x = x0, from a [z, y] polygon, facing ±x. */
function sidePanel(pts, x0, facing) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([z, y]) => [x0, y, z]), 3));
  geo.setIndex(tris.flat());
  geo.computeVertexNormals();
  if (Math.sign(geo.attributes.normal.getX(0)) !== facing) flip(geo);
  return geo;
}

/** A quad across the car between two [z, y] points, inset `ix` from each side of width w. */
function crossQuad(a, b, w, ix, lift = 0.006) {
  const dz = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dz, dy);
  // Outward normal of the slope: forwards on the front half of the car, backwards on the rear.
  let nz = -dy / l, ny = dz / l;
  if (nz * (a[0] + b[0]) < 0) { nz = -nz; ny = -ny; }
  const x = w / 2 - ix;
  const o = [nz * lift, ny * lift];
  const v = [
    [-x, a[1] + o[1], a[0] + o[0]], [x, a[1] + o[1], a[0] + o[0]],
    [x, b[1] + o[1], b[0] + o[0]], [-x, b[1] + o[1], b[0] + o[0]],
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  if (n.getY(0) * ny + n.getZ(0) * nz < 0) flip(geo);
  return geo;
}

function flip(geo) {
  const idx = geo.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, t);
    }
  } else {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, ...t);
    }
  }
  geo.computeVertexNormals();
}

/** A box with every vertex painted one colour (for the vertex-coloured trim and lights). */
function cbox(w, h, d, x, y, z, color, rx = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (rx) geo.rotateX(rx);
  geo.translate(x, y, z);
  return tint(geo, color);
}

function tint(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

/** Merge, dropping attributes some parts lack (ShapeGeometry and BoxGeometry both have uv/normal). */
function merge(list) {
  const keep = ['position', 'normal', 'color'];
  const clean = list.map((g) => {
    const gi = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(gi.attributes)) if (!keep.includes(name)) gi.deleteAttribute(name);
    if (!gi.attributes.normal) gi.computeVertexNormals();
    return gi;
  });
  const hasColor = clean.some((g) => g.attributes.color);
  if (!hasColor) for (const g of clean) g.deleteAttribute('color');
  const out = mergeGeometries(clean, false);
  out.computeBoundingSphere();
  return out;
}

/** The wheel: tyre, silver rim and five dark spoke gaps so it visibly turns. Axis along x. */
function wheelGeo(r, tw) {
  const parts = [];
  parts.push(tint(new THREE.CylinderGeometry(r, r, tw, 20, 1), '#141414'));
  parts.push(tint(new THREE.CylinderGeometry(r * 0.62, r * 0.62, tw + 0.012, 15, 1), '#a7abb0'));
  parts.push(tint(new THREE.CylinderGeometry(r * 0.16, r * 0.16, tw + 0.024, 8, 1), '#5a5e63'));
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    for (const side of [-1, 1]) {
      const b = new THREE.BoxGeometry(r * 0.2, 0.01, r * 0.3);
      b.translate(0, side * (tw / 2 + 0.008), r * 0.38);
      b.rotateY(a);
      parts.push(tint(b, '#26282b'));
    }
  }
  const g = merge(parts);
  g.rotateZ(Math.PI / 2);
  return g;
}

// ------------------------------------------------------------------ cars, SUVs, the van

function buildCar(k) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const z = (off) => F - off; // stations are measured back from the nose

  // Lower body, rear → along the sill → front → over the hood → beltline → deck → back down.
  const cowl = z(k.cowl), deckZ = z(k.deckZ);
  const lower = [
    [B + 0.06, k.clr + 0.12],
    [B + 0.2, k.clr],
    ...sill(k, [zr, zf]),
    [F - 0.2, k.clr],
    [F, k.clr + 0.16],
    [F + 0.02, k.nose - 0.2],
    [F - 0.08, k.nose - 0.02],
    [F - 0.3, k.nose + 0.03],
    [cowl, k.belt],
  ];
  if (k.van) {
    // Cab front, then the cargo box runs at roof height to the back doors.
    lower.push([deckZ, k.belt], [deckZ - 0.02, H - 0.04], [B + 0.08, H], [B, H - 0.12]);
  } else if (k.hatch) {
    lower.push([deckZ, k.belt], [B + 0.08, k.deck + 0.06], [B, k.deck - 0.1]);
  } else {
    lower.push([deckZ, k.belt], [deckZ - 0.15, k.deck], [B + 0.14, k.deck + 0.02], [B + 0.02, k.deck - 0.1]);
  }
  lower.push([B, k.clr + 0.3]);
  const body = [extrudeProfile(lower, W, k.van ? 0.1 : 0.13)];
  const glass = [];
  const trim = [];
  const lights = [];

  // Greenhouse: cowl → up the windshield → roof → down the back glass to the deck.
  const gw = W * (k.van ? 0.94 : 0.86);
  let gh;
  if (k.van) {
    const roofF = z(k.roofF);
    gh = [[deckZ, k.belt], [cowl, k.belt], [roofF, H - 0.05], [deckZ, H - 0.05]];
  } else {
    const roofF = z(k.roofF), roofR = z(k.roofR);
    const mid = (roofF + roofR) / 2;
    gh = [
      [deckZ, k.belt],
      [cowl, k.belt],
      [roofF, H - 0.03],
      [mid, H],
      [roofR, H - 0.03],
    ];
  }
  body.push(extrudeProfile(gh, gw, 0.08));

  // Side windows: the greenhouse inset by a frame, split by the B-pillar.
  const frame = 0.06;
  const win = inset(gh, frame);
  const sideX = gw / 2 + 0.004;
  let panes;
  const bz = k.van ? deckZ : (z(k.roofF) + z(k.roofR)) / 2 + 0.1; // B-pillar
  if (k.van) {
    panes = [win];
  } else {
    panes = [clipZ(win, bz + 0.05, 1), clipZ(win, bz - 0.05, -1)];
  }
  for (const pane of panes) if (pane.length >= 3) for (const s of [-1, 1]) glass.push(sidePanel(pane, s * sideX, s));

  // Windshield and back glass laid on the greenhouse's slopes.
  const ws = [[cowl - 0.02, k.belt + 0.04], gh[2]];
  glass.push(crossQuad(lerp2(ws[0], ws[1], 0.04), lerp2(ws[0], ws[1], 0.94), gw, 0.08));
  if (!k.van) {
    const bg = [gh[4], gh[0]];
    glass.push(crossQuad(lerp2(bg[0], bg[1], 0.08), lerp2(bg[0], bg[1], 0.9), gw, 0.1));
  }

  // Trim: grille and lower intake, bumpers' dark lips, mirrors, plates, door handles.
  const dark = '#18191b', plate = '#e9e7df', chrome = '#9ea3a8';
  trim.push(cbox(W * 0.5, 0.16, 0.06, 0, k.nose - 0.28, F - 0.01, dark));
  trim.push(cbox(W * 0.62, 0.1, 0.06, 0, k.clr + 0.1, F - 0.03, dark));
  trim.push(cbox(W * 0.86, 0.08, 0.06, 0, k.clr + 0.08, B + 0.04, dark));
  trim.push(cbox(0.31, 0.15, 0.02, 0, k.clr + 0.25, F + 0.01, plate));
  trim.push(cbox(0.31, 0.15, 0.02, 0, (k.van ? 0.75 : k.deck - 0.3), B - 0.01, plate));
  for (const s of [-1, 1]) {
    trim.push(cbox(0.1, 0.11, 0.2, s * (W / 2 + 0.06), k.belt + 0.08, cowl - 0.12, dark));
    for (const dz of k.van ? [cowl - 0.5] : [bz + 0.25, bz - 0.75]) {
      trim.push(cbox(0.02, 0.03, 0.16, s * (W / 2 + 0.005), k.belt - 0.08, dz, chrome));
    }
  }
  if (k.lights === 'suv' || k.van) {
    // Black arch cladding and side sills, the SUV/van tell.
    for (const s of [-1, 1]) trim.push(cbox(0.03, 0.12, k.wb - 2 * k.r - 0.2, s * (W / 2 + 0.005), k.clr + 0.07, (zf + zr) / 2, dark));
  }
  if (k.lights === 'suv') {
    for (const s of [-1, 1]) trim.push(cbox(0.05, 0.05, (z(k.roofR) - z(k.roofF)) * 0.9, s * gw * 0.36, H + 0.03, (z(k.roofF) + z(k.roofR)) / 2, dark));
  }
  if (k.van) {
    // Cargo door seams down the side.
    for (const s of [-1, 1]) {
      trim.push(cbox(0.012, H - k.clr - 0.5, 0.02, s * (W / 2 + 0.006), (H + k.clr) / 2, deckZ - 1.3, dark));
      trim.push(cbox(0.012, H - k.clr - 0.5, 0.02, s * (W / 2 + 0.006), (H + k.clr) / 2, B + 0.9, dark));
    }
    trim.push(cbox(0.02, H - k.clr - 0.4, 0.02, 0, (H + k.clr) / 2 + 0.05, B - 0.012, dark));
  }

  // Lights: headlights at the nose corners, tail lights wrapping the back.
  const head = '#fff6df', tail = '#c4121c', amber = '#ff9b2e';
  const hy = k.nose - 0.12;
  const slim = k.lights === 'slim';
  for (const s of [-1, 1]) {
    lights.push(cbox(slim ? 0.42 : 0.36, slim ? 0.06 : 0.12, 0.05, s * (W / 2 - (slim ? 0.3 : 0.28)), hy, F - 0.06, head));
    lights.push(cbox(0.1, 0.05, 0.05, s * (W / 2 - 0.08), hy - 0.1, F - 0.07, amber));
    const ty = k.van ? 1.1 : k.deck - 0.1;
    lights.push(cbox(0.08, k.van ? 0.5 : 0.1, k.van ? 0.06 : 0.26, s * (W / 2 - 0.02), ty, B + (k.van ? 0.03 : 0.17), tail));
    lights.push(cbox(slim ? 0.5 : 0.36, k.van ? 0.5 : 0.1, 0.04, s * (W / 2 - (slim ? 0.3 : 0.22)), ty, B + 0.02, tail));
  }
  if (slim) lights.push(cbox(W * 0.5, 0.03, 0.03, 0, k.deck - 0.08, B + 0.02, tail)); // full-width light bar
  if (k.van) lights.push(cbox(0.3, 0.04, 0.03, 0, H - 0.1, B - 0.01, tail)); // third brake light
  else lights.push(cbox(0.3, 0.03, 0.03, 0, H - 0.07, z(k.roofR) - 0.06, tail));

  return {
    body: merge(body),
    glass: merge(glass),
    trim: merge(trim),
    lights: merge(lights),
    wheel: wheelGeo(k.r, k.tw),
    wheelAt: [-1, 1].flatMap((s) => [zf, zr].map((zz) => [s * (W / 2 - k.tw / 2 - 0.04), zz])),
  };
}

function lerp2(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// ------------------------------------------------------------------ the bus

function buildBus(k) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;

  const lower = [
    [B + 0.05, k.clr + 0.1],
    [B + 0.25, k.clr],
    ...sill(k, [zr, zf]),
    [F - 0.15, k.clr],
    [F, k.clr + 0.15],
    [F + 0.03, 1.1],
    [F - 0.02, H - 0.55], // the windshield, raked back a touch
    [F - 0.15, H - 0.05],
    [F - 0.4, H],
    [B + 0.3, H],
    [B + 0.05, H - 0.08],
    [B, H - 0.4],
  ];
  const body = [extrudeProfile(lower, W, 0.1)];
  // Roof pods: the hybrid batteries and the A/C.
  body.push(cbox(W * 0.7, 0.32, 3.4, 0, H + 0.16, -1.2, '#fff'));
  body.push(cbox(W * 0.62, 0.26, 1.8, 0, H + 0.13, F - 3.0, '#fff'));
  for (const g of body.slice(1)) g.deleteAttribute('color');

  const glass = [];
  const trim = [];
  const lights = [];

  // The window band, front door to the engine bay, broken by body-coloured posts.
  const y0 = 1.3, y1 = H - 0.35;
  const front = F - 0.25;
  const rearEnd = B + 1.7;
  const door2 = zr + k.r + 0.9; // rear door just ahead of the back axle
  const x = W / 2 + 0.004;
  const posts = [];
  for (let zz = front - 1.35; zz > rearEnd + 0.3; zz -= 1.42) posts.push(zz);
  const edges = [front, ...posts, rearEnd];
  for (let i = 0; i < edges.length - 1; i++) {
    const z1 = edges[i] - 0.06, z0 = edges[i + 1] + 0.06;
    for (const s of [-1, 1]) {
      // Kerb side (+x is the bus's right): door glass runs down to the floor at the front and middle doors.
      const doorHere = s > 0 && (i === 0 || (z1 > door2 - 0.2 && z0 < door2 + 1.0));
      const bottom = doorHere ? k.clr + 0.12 : y0;
      glass.push(sidePanel([[z0, bottom], [z1, bottom], [z1, y1], [z0, y1]], s * (doorHere ? x + 0.008 : x), s));
    }
  }
  // Windshield and destination sign glass on the front face.
  glass.push(crossQuad([F + 0.03, 1.2], [F - 0.02, H - 0.6], W, 0.12, 0.012));

  // Muni red: a band under the windows and the skirt.
  const red = MUNI_RED, dark = '#17181a';
  for (const s of [-1, 1]) {
    trim.push(cbox(0.012, 0.32, L - 0.6, s * (W / 2 + 0.008), y0 - 0.22, 0, red));
    trim.push(cbox(0.012, 0.18, L - 0.8, s * (W / 2 + 0.008), k.clr + 0.12, 0, dark));
    trim.push(cbox(0.08, 0.36, 0.18, s * (W / 2 + 0.06), H - 0.7, F - 0.05, dark)); // mirrors
  }
  trim.push(cbox(W - 0.2, 0.32, 0.03, 0, 0.62, F + 0.02, red));
  trim.push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, F, dark));
  trim.push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, B, dark));
  trim.push(cbox(W * 0.8, 0.9, 0.02, 0, 1.25, B - 0.012, '#4a4d51')); // engine grille
  trim.push(cbox(0.9, 0.6, 0.12, 0, 0.85, F + 0.12, '#2b2d30')); // bike rack

  // Destination sign, headlights, tail lights.
  lights.push(cbox(W * 0.78, 0.24, 0.02, 0, H - 0.32, F - 0.06, '#ffb128'));
  for (const s of [-1, 1]) {
    lights.push(cbox(0.36, 0.14, 0.04, s * (W / 2 - 0.32), 0.55, F + 0.03, '#fff6df'));
    lights.push(cbox(0.12, 0.08, 0.04, s * (W / 2 - 0.1), 0.75, F + 0.03, '#ff9b2e'));
    lights.push(cbox(0.2, 0.42, 0.04, s * (W / 2 - 0.18), 0.9, B - 0.01, '#c4121c'));
  }

  return {
    body: merge(body),
    glass: merge(glass),
    trim: merge(trim),
    lights: merge(lights),
    wheel: wheelGeo(k.r, k.tw),
    wheelAt: [-1, 1].flatMap((s) => [zf, zr].map((zz) => [s * (W / 2 - k.tw / 2 - 0.08), zz])),
  };
}
