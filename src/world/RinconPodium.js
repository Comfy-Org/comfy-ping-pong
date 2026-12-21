import * as THREE from 'three';
import { beam } from './WaterfrontFixtures.js';

// Howard photo estimates in metres. Keep the projecting wings above the
// sidewalk, with their arcade supports behind the existing walking boundary.
const arcade = 7.35;
const terrace = 16.76;

export function rinconPodium(batch, footprint, walls, solid, materials, roof, otherFace) {
  // Join the two shoulders across the mapped canopy and omit the near-collinear
  // split in the Steuart wing. The canopy has its own pitched surface below.
  const ring = footprint.filter(([x, z], i) => {
    if (x > -40.1 && z > -41 && z < -28) return false;
    if (x < -38 || z > -58) return true;
    const [a, b] = footprint[(i + footprint.length - 1) % footprint.length];
    const [c, d] = footprint[(i + 1) % footprint.length];
    return Math.abs((x - a) * (d - b) - (z - b) * (c - a)) > .05 * Math.hypot(c - a, d - b);
  });
  // Recess the two end wings only. Keep one edge per tier for each bay.
  const setBack = limit => ring.map(([x, z]) => [x > -39.5 ? limit : x, z]);
  const base = walls(batch, setBack(-40.08));
  const upperRing = setBack(-40.42);
  const upper = walls(batch, upperRing);
  const stone = solid('#e8e3d6');
  const map = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp', import.meta.url).href);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(.24,.36);
  stone.map = map;
  stone.userData.wallTiling = true;
  const sash = materials.glass.clone();
  sash.color.set('#152129');
  sash.reflectivity = .07;
  const { trim, dark, frame, joint, glass, blueGlass, travertineShade } = materials;
  const m = { trim, dark, frame, joint, glass, blueGlass, travertineShade, stone, sash };
  for (const [i, w] of walls(batch, ring).entries()) {
    const [x, z] = w.origin;
    // Include the first return at either end so the setbacks wrap the corners.
    if (Math.max(x, x + w.tx * w.length) < -42) {
      otherFace(w);
    } else if (w.tz < -.99 && z > -34 && z + w.tz * w.length < -34) {
      entry(w, m, roof);
    } else if (w.length < 1.6) {
      // The two short returns belong to the arch, including its joint spacing.
      coursed(w, m, 0, w.length, 0, roof, -.85, 0, 14);
    } else {
      arcadeBays(base[i], m);
      ribbon(w, m, arcade, 12.44);
      ribbon(w, m, 12.44, terrace);
      ribbon(upper[i], m, terrace, roof);
    }
  }
  batch.floor(materials.travertineShade, ring, arcade - .01);
  batch.floor(materials.trim, ring, terrace - .01);
  batch.floor(materials.trim, upperRing, roof);
}

function coursed(w, m, a, b, y0, y1, back, front, rows) {
  w.box(m.stone, a, b, y0, y1, back, front);
  for (let i = 1; i < rows; i++) {
    const y = y0 + (y1 - y0) * i / rows;
    w.panel(m.joint, a, b, y - .022, y + .022, front + .006);
  }
}

function arcadeBays(w, m) {
  const L = w.length;
  if (L < 3.6) {
    coursed(w, m, 0, L, 0, arcade, -.98, 0, 5);
    return;
  }
  const count = Math.round(L / 5.3);
  const pier = .86;
  const pitch = (L - pier) / count;
  // Solid stone columns frame a darker clerestory above the shop windows.
  for (let i = 0; i <= count; i++) {
    const u = pitch * i;
    coursed(w, m, u, u + pier, 0, arcade, -1.16, 0, 5);
    if (i === count) break;
    const a = u + pier, b = u + pitch;
    w.box(m.travertineShade, a, b, 0, .38, -1.15, -.93);
    w.panel(m.glass, a, b, .38, 3.43, -1.12);
    w.box(m.dark, a, b, 3.43, 3.63, -1.15, -.24);
    w.box(m.travertineShade, a, b, 3.63, 4.28, -1.15, -.31);
    w.panel(m.sash, a, b, 4.28, arcade, -1.12);
    for (let j = 1; j < 4; j++) {
      const t = a + (b - a) * j / 4;
      w.box(m.frame, t - .033, t + .033, .38, arcade, -1.13, -1.02);
    }
    w.panel(m.frame, a, b, 2.87, 2.94, -1.08);
  }
}

function ribbon(w, m, bottom, top) {
  const L = w.length;
  if (L < 1) {
    coursed(w, m, 0, L, bottom, top, -.55, 0, 5);
    return;
  }
  const sill = top - 2.54, head = top - .56;
  coursed(w, m, 0, L, bottom, sill, -1, 0, 3);
  w.box(m.trim, 0, L, sill, sill + .09, -.58, .065);
  w.box(m.stone, 0, L, head, top, -1, 0);
  w.box(m.joint, 0, L, head - .1, head, -.55, -.045);
  const jamb = Math.min(.93, L * .16);
  for (const u of [0, L - jamb]) w.box(m.stone, u, u + jamb, sill + .09, head, -.56, 0);
  w.panel(m.sash, jamb, L - jamb, sill + .09, head, -.49);
  const panes = Math.max(1, Math.round((L - 2 * jamb) / 1.37));
  for (let j = 1; j < panes; j++) {
    const u = jamb + (L - 2 * jamb) * j / panes;
    w.box(m.frame, u - .034, u + .034, sill + .09, head, -.51, -.4);
  }
}

function entry(w, m, roof) {
  const { batch, length } = w;
  const mid = length / 2, radius = 5.86, spring = 15.2;
  const left = mid - radius, right = mid + radius;
  const arch = x => spring + Math.sqrt(Math.max(0, radius ** 2 - (x - mid) ** 2));
  // A single arched screen replaces the generic office bays across this opening.
  for (const [a, b] of [[0, left], [right, length]]) coursed(w, m, a, b, 0, roof, -1.24, 0, 14);
  const screen = m.blueGlass.clone();
  screen.color.set('#567591');
  screen.reflectivity = .26;
  const point = (u, d) => w.point(u, arch(u), d);
  for (let i = 0; i < 36; i++) {
    const a = mid - radius * Math.cos(Math.PI * i / 36);
    const b = mid - radius * Math.cos(Math.PI * (i + 1) / 36);
    batch.quad(screen, w.point(a, 3.5, -.26), w.point(b, 3.5, -.26), point(b, -.26), point(a, -.26));
    batch.quad(m.stone, point(a, 0), point(b, 0), w.point(b, roof, 0), w.point(a, roof, 0));
    batch.quad(m.joint, point(a, 0), point(a, -.26), point(b, -.26), point(b, 0));
    beam(batch, m.trim, point(a, .04), point(b, .04), .23);
  }
  for (let i = 0; i <= 12; i++) {
    const u = left + i * radius / 6;
    w.box(m.frame, u - .044, u + .044, 3.5, arch(u), -.27, -.14);
  }
  for (let y = 5.4; y < spring + radius; y += 1.64) {
    const half = Math.sqrt(radius ** 2 - Math.max(0, y + .07 - spring) ** 2);
    w.panel(m.frame, mid - half, mid + half, y, y + .07, -.2);
  }
  w.box(m.dark, left, right, 3.2, 3.5, -1.24, -.18);
  const door = radius / 5;
  w.panel(m.sash, left, mid - door, 0, 3.2, -1.18);
  w.panel(m.sash, mid + door, right, 0, 3.2, -1.18);
  w.panel(m.blueGlass, mid - door, mid + door, 0, 3.2, -1.18);
  for (const side of [-1, 1]) {
    const u = mid + side * door;
    w.box(m.frame, u - .09, u + .09, 0, 2.71, -1.2, -.94);
    const pull = mid + side * .16;
    w.box(m.trim, pull - .026, pull + .026, .64, 1.84, -1.18, -1.02);
  }
  for (let i = -4; i <= 4; i++) {
    if (Math.abs(i) === 1) continue;
    const u = mid + i * door;
    w.box(m.frame, u - .045, u + .045, 0, 3.2, -1.2, -1.08);
  }
  w.box(m.frame, left, right, 2.62, 2.71, -1.2, -1.07);
  for (const u of [left, mid + door]) w.box(m.dark, u, u + radius - door, 0, .19, -1.2, -1.03);
  canopy(w, m, mid);
}

function canopy(w, m, mid) {
  // Three glazed slopes share the hip rafters. Keep the eave inside the curb.
  const high = 6.94, low = 3.81, depth = 4.36;
  const back = -.24;
  const top = u => w.point(mid + u, high, back);
  const edge = u => w.point(mid + u, low, depth);
  const glass = m.blueGlass.clone();
  glass.color.set('#9fb9c9');
  glass.reflectivity = .3;
  const { batch } = w;
  const bar = (a, b) => beam(batch, m.frame, a, b, .087);
  batch.quad(glass, top(-3.3), top(3.3), edge(5.3), edge(-5.3));
  for (let i = -4; i <= 4; i++) bar(top(i * 3.3 / 4), edge(i * 5.3 / 4));
  for (const side of [-1, 1]) {
    const apex = top(side * 3.3);
    const hip = d => w.point(mid + side * 5.3, low, d);
    batch.triangle(glass, apex, hip(back), hip(depth));
    for (let i = 0; i < 4; i++) bar(apex, hip(back + i * (depth - back) / 4));
    bar(hip(back), hip(depth));
  }
  for (const t of [.25,.5,.75]) {
    const u = 3.3 + 2 * t, y = high + (low - high) * t, d = back + (depth - back) * t;
    bar(w.point(mid - u, y, d), w.point(mid + u, y, d));
    for (const x of [mid - u, mid + u]) bar(w.point(x, y, back), w.point(x, y, d));
  }
  w.box(m.frame, mid - 5.37, mid + 5.37, low - .22, low + .03, depth - .14, depth + .05);
  w.box(m.dark, mid - 5.37, mid + 5.37, low - .26, low - .22, depth - .16, depth + .06);
}
