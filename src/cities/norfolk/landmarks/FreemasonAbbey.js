import { PlaneGeometry } from 'three';
import { abbeyEntrance, blindRose } from './AbbeyEntrance.js';
import { FRONTAGE } from '../materials.js';
import { plan } from '../plan.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { gutter } from './NorfolkAcademy.js';
import { around, brickBlock, brickFace, face, lights } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

const { bronze, masonry, brick, slate, cornice, lintel, recess, windows, shop, roofs } = FRONTAGE;
const granite = masonry[4], trim = masonry[2], courses = { scale: 4.1 };

// Two curved sides meeting in a point. Keep the glass behind the stone
// surround and the whole opening within the wall clearance at grade.
function lancet(mass, f, x, r, base, spring, head = shop) {
  const { band, panel, rect } = f;
  const rise = r * 1.51;
  for (const [half, out, tone] of [[r + 0.14, 0.09, trim], [r, 0.12, bronze]]) {
    band(x - half, x + half, base, spring, out, tone);
    const section = t => {
      const w = Math.max(0.006, half * (Math.sqrt(4 - 3 * t * t) - 1));
      return rect(x - w, x + w, out, 0);
    };
    const h = rise + (half - r) * 1.8;
    for (let i = 0; i < 6; i++) {
      mass.loft(section(i / 6), section((i + 1) / 6), spring + h * i / 6, spring + h * (i + 1) / 6, tone);
    }
  }
  const w = r - 0.055;
  panel(x - w, x + w, base + 0.04, spring, windows[2], 0.14, shop);
  const light = half => rect(x - half, x + half, 0.14, 0.12);
  mass.loft(light(w), light(0.01), spring, spring + rise * 0.92, head);
  band(x - 0.034, x + 0.034, base, spring + rise * 0.83, 0.166, cornice);
  for (let y = spring; y > base + 0.4; y -= 0.94) {
    band(x - w, x + w, y - 0.041, y + 0.041, 0.17, bronze);
  }
  band(x - r - 0.2, x + r + 0.2, base - 0.13, base, 0.2, trim);
}

// The pointed arches sit below a continuous battlement. Leave the
// middle of the tower open above the inset roof, visible from Boush.
function tower(mass, bricks, f) {
  const w = 3.08, ring = f.rect(f.length - w, f.length, 0.065, 0.065 - w);
  mass.block(ring, { base: 7.26, top: 15.79, tone: granite, roof: slate, edges: false });
  around(mass, ring, (wall, i) => {
    const { point, band, rect } = wall, mid = w / 2;
    const base = i === 1 ? 0 : i === 0 ? 7.3 : 8;
    if (i < 2) band(0, w, base, 8, 0, granite, -0.16);
    brickFace(bricks, point(0), point(w), 15.79, granite, base, courses);
    if (i < 2) {
      lancet(mass, wall, mid, 0.39, 7.61, 9.54);
      if (i === 1) lancet(mass, wall, mid, 0.57, 1.48, 4.27);
      for (const x of [0.14, w - 0.14]) {
        band(x - 0.14, x + 0.14, 0, 11.45, 0.125, granite);
        band(x - 0.15, x + 0.15, 6.21, 6.49, 0.19, trim);
      }
    }
    band(-0.16, w + 0.16, 11.36, 11.65, 0.16, trim, -0.26);
    lancet(mass, wall, mid, 0.77, 11.82, 13.57);
    for (let j = 0; j < 9; j++) {
      const y = 11.9 + j * 0.26, half = j < 7 ? 0.72 : 0.58;
      band(mid - half, mid + half, y, y + 0.155, 0.2, cornice, 0.117);
    }
    band(mid - 0.044, mid + 0.044, 11.8, 14.52, 0.231, granite);
    for (const x of [0.2, w - 0.2]) {
      band(x - 0.2, x + 0.2, 11.64, 15.48, 0.12, granite, -0.41);
      const bar = t => rect(t - 0.09, t + 0.09, 0.21, -0.06);
      band(x - 0.21, x + 0.21, 14.92, 15.07, 0.21, trim);
      mass.loft(bar(x), bar(mid), 14.92, 15.66, trim, { cap: true, soffit: true });
    }
    band(0, w, 15.79, 16.08, 0.04, granite, -0.28);
    band(-0.07, w + 0.07, 16.08, 16.16, 0.08, cornice, -0.35);
    for (let j = 0; j < 4; j++) {
      const x = 0.23 + j * (w - 0.46) / 3;
      band(x - 0.23, x + 0.23, 16.16, 16.47, 0.04, granite, -0.4);
      band(x - 0.25, x + 0.25, 16.47, 16.55, 0.07, cornice, -0.43);
    }
  });
}

// Each ridge has its own pitch. Close the exposed back with brick
// courses cut to the rake, including the triangle above the lower roof.
function pitchedWing(mass, bricks, shingles, f, width, start, end, eave, peak) {
  const mid = width / 2, half = mid + 0.34, rise = peak - eave;
  const section = r => f.rect(mid - r, mid + r, -start, -end);
  mass.loft(section(half), section(0.028), eave - 0.11, peak - 0.11, slate, { cap: true, soffit: true });
  const rear = face(mass, f.point(width, -end), f.point(0, -end));
  const wall = brickPanel(width, rise, masonry[0], { rise: eave });
  const { position, uv } = wall.attributes;
  position.setX(0, 0);
  uv.setX(0, uv.getX(1) / 2);
  wall.setIndex([0, 2, 3]);
  const [x, z] = rear.point(mid, 0.017), [u, v] = rear.point(0, 0.017);
  bricks.add(wall, x, eave + rise / 2, z, Math.atan2(z - v, u - x));
  for (const side of [-1, 1]) {
    const roof = new PlaneGeometry(), { position, uv } = roof.attributes;
    const edge = mid + side * half;
    const [a, b] = side > 0 ? [start, end + 0.24] : [end + 0.24, start];
    for (let i = 0; i < 4; i++) {
      const [px, pz] = f.point(i < 2 ? mid : edge, -(i % 2 ? b : a));
      position.setXYZ(i, px, i < 2 ? peak : eave, pz);
      uv.setXY(i, uv.getX(i) * Math.abs(b - a) / 4.8, uv.getY(i) * Math.hypot(half, rise) / 2.8);
    }
    roof.setIndex([0, 1, 2, 2, 1, 3]);
    roof.computeVertexNormals();
    shingles.add(roof);
    const rake = t => f.rect(t - 0.12, t + 0.12, -end + 0.06, -end - 0.26);
    mass.loft(rake(edge), rake(mid), eave, peak, slate, { cap: true, soffit: true });
    f.band(edge - 0.08, edge + 0.08, eave - 0.22, eave + 0.034, -start, bronze, -end - 0.27);
  }
  f.band(mid - 0.12, mid + 0.12, peak - 0.2, peak + 0.07, -start, slate, -end - 0.27);
  return rear;
}

// The gold frame sits behind the projecting brick archivolt and
// the shoulder piers. Keep their bases inside the wall clearance.
function naveBays(mass, bricks, glass, wall, start, count) {
  const { length, band, panel, point } = wall, step = (length - start) / count;
  for (let i = 0; i < count; i++) {
    const t = start + i * step, x = t + step / 2;
    const l = x - 0.82, r = x + 0.82;
    lancet(mass, wall, x, 0.88, 1.41, 5.55, FRONTAGE.lancet);
    panel(l, r, 1.46, 5.56, brick[1], 0.178);
    for (let j = 0; j < 3; j++) {
      const a = l + j * (r - l) / 3;
      glass.panel(point(a + 0.033), point(a + (r - l) / 3 - 0.033), 1.52, 5.51,
        windows[2], 0.199, FRONTAGE.lancet);
    }
    for (const sign of [-1, 1]) {
      const t = x + sign * 0.274;
      panel(t - 0.03, t + 0.03, 5.55, 6.37, brick[1], 0.178);
    }
    panel(x - 0.48, x + 0.48, 6, 6.06, brick[1], 0.18);
    for (let j = 1; j <= 6; j++) {
      const y = 1.46 + j * 0.59;
      panel(l, r, y, y + (j === 3 ? 0.12 : 0.05), brick[1], 0.22);
    }
    band(l - 0.19, r + 0.19, 1.27, 1.41, 0.27, cornice);
    band(t, t + 0.46, 0, 7.56, 0.21, masonry[0]);
    brickFace(bricks, point(t, 0.21), point(t + 0.46, 0.21), 7.56, masonry[0], 0, { offset: t });
    band(t - 0.065, t + 0.525, 4.41, 4.63, 0.31, trim);
    band(t - 0.12, t + 0.58, 4.63, 4.78, 0.36, cornice);
  }
}

export function abbey(mass, bricks, { ring }, glass, decks, shingles) {
  const f = face(mass, ring[6], ring[7]);
  const { length: w, rect, point, band } = f;
  const mid = w / 2, eaves = 8, peak = 13.87;
  const join = face(mass, ring[1], ring[2]).point(1.42);
  const kitchen = [join, ...ring.slice(2, 5)];
  const split = face(mass, ring[6], ring[5]).point(21.51);
  const nave = [split, ...ring.slice(6, 9)];
  const wing = [...ring.slice(8), ...ring.slice(0, 2), join, ring[4], ring[5], split];
  mass.block(nave, { top: eaves, tone: masonry[0], edges: false });
  mass.block(wing, { top: 7.23, tone: masonry[0], edges: false });
  const back = pitchedWing(mass, bricks, shingles, f, w, 0.25, 21.51, eaves, peak);
  const rear = pitchedWing(mass, bricks, shingles, f, 11.18, 21.51, 29.94, 7.23, 10.98);
  lancet(mass, back, mid, 0.42, 11.26, 12.1);
  around(mass, wing, (wall, i) => {
    const { length, point, band } = wall;
    if (i === 7) return;
    brickFace(bricks, point(0), point(length), 7.23, masonry[0], 0, {});
    if (length < 1) return;
    band(0, length, 6.87, 7.11, 0.21, trim);
    if (i === 1 || i === 6) {
      for (const x of [length * 0.27, length * 0.73]) {
        lights(glass, wall, x - 0.88, x + 0.88, 1.37, 4.62, 3, bronze);
        for (const y of [2.83, 3.85]) band(x - 0.88, x + 0.88, y, y + 0.08, 0.12, bronze);
        band(x - 1, x + 1, 1.22, 1.37, 0.18, cornice);
        band(x - 1, x + 1, 4.62, 4.94, 0.15, trim);
      }
    }
  });
  for (const t of [2.4, 5.59, 8.78]) {
    lights(glass, rear, t - 0.63, t + 0.63, 5.54, 6.64, 2, bronze);
    rear.band(t - 0.72, t + 0.72, 5.43, 5.54, 0.16, cornice);
  }
  // The masonry service wing steps out under the lower gable. Return
  // the parapet along both sides and set the metal hood over the doors.
  brickBlock(mass, bricks, kitchen, 4.74, trim, 3);
  around(mass, kitchen, (wall, i) => {
    if (i === 3) return;
    const { length, band, panel } = wall;
    if (i === 1) {
      band(0, 1.17, 0, 0.37, 0.11, trim);
      band(3.58, length, 0, 0.37, 0.11, trim);
    } else {
      band(0, length, 0, 0.37, 0.11, trim);
    }
    band(0, length, 4.21, 4.46, 0.14, brick[2]);
    band(0, length, 4.46, 4.98, 0.08, masonry[0], -0.26);
    band(-0.15, length + 0.15, 4.98, 5.11, 0.17, cornice, -0.33);
    for (const t of [0, length - 0.45]) {
      band(t, t + 0.45, 0, 4.46, 0.18, trim);
      brickFace(bricks, wall.point(t, 0.18), wall.point(t + 0.45, 0.18), 4.46, trim, 0, { offset: t });
    }
    if (i === 1) {
      band(1.02, 3.73, 0, 0.08, 0.19, cornice);
      lights(glass, wall, 1.17, 3.58, 0.08, 2.92, 2, bronze);
      for (const x of [1.02, 3.58]) band(x, x + 0.15, 0.08, 3.04, 0.17, bronze);
      band(1.17, 3.58, 2.34, 2.45, 0.13, bronze);
      lights(glass, wall, 4.01, 5.96, 1.27, 2.92, 3, bronze);
      band(0.57, length - 0.57, 3.04, 3.26, 1.36, slate);
      band(0.51, length - 0.51, 3.26, 3.36, 1.42, bronze);
    } else {
      lights(glass, wall, 0.9, length - 0.9, 1.14, 3.18, 4, bronze);
      panel(0.9, length - 0.9, 2.56, 2.65, bronze, 0.12);
      band(0.8, length - 0.8, 1.01, 1.14, 0.18, cornice);
      band(0.8, length - 0.8, 3.18, 3.43, 0.14, brick[2]);
    }
  });
  roofSheets(decks, kitchen, 4.77, 1);
  mass.loft(rect(0, w, 0, -0.42), rect(mid - 0.035, mid + 0.035, 0, -0.42), eaves, peak, granite);
  // Continue the ashlar courses to the apex without stretching the bond.
  const a = point(0), b = point(w);
  brickFace(bricks, a, b, eaves, granite, 0, courses);
  const [px, pz] = point(mid, 0.017);
  const gable = brickPanel(w, peak - eaves, granite, courses);
  const pos = gable.attributes.position, tex = gable.attributes.uv;
  const repeat = tex.getX(1), height = tex.getY(0);
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * 0.006);
      tex.setX(i, repeat * (pos.getX(i) + mid) / w);
    }
    tex.setY(i, tex.getY(i) + height * eaves / (peak - eaves));
  }
  bricks.add(gable, px, (peak + eaves) / 2, pz, Math.atan2(b[1] - a[1], a[0] - b[0]));
  for (const x of [0, w]) {
    const cap = t => rect(t - 0.14, t + 0.14, 0.17, -0.52);
    const t = x ? 3.04 / mid : 0;
    mass.loft(cap(x + (mid - x) * t), cap(mid), eaves + (peak + 0.19 - eaves) * t,
      peak + 0.19, slate, { cap: true, soffit: true });
  }
  band(0, w - 2.53, 0, 0.52, 0.08, roofs[1]);
  // The three grouped lights share a stone sill. A narrower pane
  // sits behind the stepped reveals, with short keys at the jambs.
  for (const x of [1.48, 3.96, 4.98, 6]) {
    lancet(mass, f, x, 0.37, 1.76, 3.57, FRONTAGE.lancet);
    glass.panel(point(x - 0.23), point(x + 0.23), 1.78, 3.59, windows[2], 0.184, FRONTAGE.lancet);
    for (const side of [-1, 1]) {
      const u = x + side * 0.295;
      band(u - 0.063, u + 0.063, 1.76, 3.59, 0.202, trim);
      const key = x + side * 0.438;
      for (const y of [2.12, 2.96]) band(key - 0.072, key + 0.072, y, y + 0.28, 0.17, trim);
    }
  }
  band(3.39, 6.57, 1.54, 1.76, 0.222, trim);
  band(0.91, 2.05, 1.54, 1.76, 0.222, trim);
  blindRose(mass, bricks, f, mid - 0.62, 8.05);
  lancet(mass, f, mid, 0.16, 11.33, 12.12);
  abbeyEntrance(mass, bricks, f);
  tower(mass, bricks, f);
  for (const [a, b, start] of [[ring[7], ring[8], 3.05], [split, ring[6], 0]]) {
    const side = face(mass, a, b);
    brickFace(bricks, side.point(start), b, eaves, masonry[0]);
    side.band(start, side.length, 0, 0.79, 0.085, trim);
    side.band(start, side.length, 7.56, 7.83, 0.29, masonry[1]);
    naveBays(mass, bricks, glass, side, start, start ? 4 : 5);
  }
}

// The buff brick shop beside the Abbey has a deep display recess.
// Keep the two corner blades on the survey line and pull the glazing
// back behind them, with a second reveal at the paired entrance.
const shopBrick = masonry[3], display = -1.23, canopy = 4.88;

function displayFront(mass, bricks, glass, f) {
  const { length: w, point, band, rect } = f;
  const jamb = w - 1.36, door = jamb - 1.92;
  const screen = face(mass, point(0, display), point(w, display));
  const frame = FRONTAGE.tires;
  for (const [l, r] of [[0, 0.39], [jamb, jamb + 0.32], [w - 0.39, w]]) {
    const out = l === jamb ? display + 0.24 : 0;
    const pier = rect(l, r, out, display - 0.38);
    mass.block(pier, { top: canopy, tone: shopBrick, edges: false });
    around(mass, pier, ({ point, length }, i) => {
      if (i === 2 || (l === 0 && i === 3) || (r === w && i === 1)) return;
      brickFace(bricks, point(0), point(length), canopy, shopBrick, 0, { offset: l });
    });
  }
  // Large plate lights below a continuous transom. The narrow light
  // beyond the brick mullion returns at the church end of the canopy.
  for (const [l, r, count] of [[0.39, door, 2], [jamb + 0.32, w - 0.39, 1]]) {
    screen.band(l, r, 0, 0.31, 0.135, cornice, -0.12);
    for (const [a, b] of [[0.31, 2.96], [2.96, canopy]]) lights(glass, screen, l, r, a, b, count, frame, 2);
    for (let j = 0; j <= count; j++) {
      const x = l + j * (r - l) / count;
      screen.band(x - 0.038, x + 0.038, 0.31, canopy, 0.126, frame);
    }
  }
  lights(glass, screen, door, jamb, 2.96, canopy, 1, frame);
  screen.band(0.39, w - 0.39, 2.895, 3.013, 0.127, frame);
  screen.band(door, jamb, 2.28, 2.9, 0.1, slate, -0.28);
  for (const x of [door, jamb]) screen.band(x - 0.052, x + 0.052, 0, 2.9, 0.124, frame, -0.31);
  const entry = face(mass, point(door, display - 0.29), point(jamb, display - 0.29));
  lights(glass, entry, 0, 1.92, 0.04, 2.28, 2, frame, 2);
  for (const x of [0.48, 1.44]) {
    entry.band(x - 0.46, x + 0.46, 0.035, 0.144, 0.093, slate);
    entry.band(x - 0.42, x + 0.42, 0.89, 0.928, 0.12, FRONTAGE.silver, 0.07);
    const u = x < 1 ? x + 0.37 : x - 0.37;
    for (const y of [0.77, 1.5]) entry.band(u - 0.022, u + 0.022, y, y + 0.04, 0.19, frame, 0.06);
    entry.band(u - 0.02, u + 0.02, 0.73, 1.58, 0.215, FRONTAGE.silver, 0.173);
  }
  // A flush apron with the joints set out on the door stiles. Bevel
  // the last few centimetres of the threshold into the flagstones.
  const cuts = [0.39, (door + 0.39) / 2, door, jamb - 0.96, jamb, w - 0.39];
  shopWalk(mass, f, cuts);
  for (let i = 1; i < cuts.length; i++) {
    const back = i === 3 || i === 4 ? display - 0.21 : display;
    const l = cuts[i - 1], r = cuts[i] - 0.009;
    mass.loft(rect(l, r, 0.012, back), rect(l + 0.008, r - 0.008, 0, back + 0.01),
      0, 0.015, i % 2 ? roofs[2] : cornice, { cap: true });
  }
  mass.loft(rect(door, jamb, display + 0.045, display - 0.33), rect(door, jamb, display - 0.14, display - 0.33),
    0.013, 0.048, FRONTAGE.silver, { cap: true });
  // Fold the dark fascia back to the two brick ends. Four recessed
  // fittings sit on the outer half of the panelled soffit.
  const tray = (x, d) => rect(-x, w + x, d, display - 0.36);
  mass.loft(tray(0.07, 2.24), tray(0.22, 2.39), canopy, 5.08, slate, { soffit: true });
  band(-0.22, w + 0.22, 5.08, 5.2, 2.39, frame, display - 0.36);
  band(-0.29, w + 0.29, 5.2, 5.28, 2.46, slate, display - 0.36);
  mass.block(rect(-0.16, w + 0.16, 2.33, 0), { base: 5.28, top: 5.32, tone: recess, roof: slate, edges: false });
  for (let j = 0; j < 4; j++) {
    const x = (j + 0.5) * w / 4;
    band(j * w / 4 + 0.016, (j + 1) * w / 4 - 0.016, canopy - 0.034, canopy, 2.11, recess, display + 0.07);
    band(x - 0.149, x + 0.149, canopy - 0.057, canopy - 0.03, 1.49, frame, 1.192);
    band(x - 0.114, x + 0.114, canopy - 0.063, canopy - 0.056, 1.455, lintel, 1.227);
  }
}

// Keep the running bond continuous across the piers, spandrels and heads.
function shopWall(bricks, { band, point }) {
  return (l, r, base, head) => {
    band(l, r, base, head, 0, shopBrick, -0.265);
    brickFace(bricks, point(l), point(r), head, shopBrick, base, { offset: l, rise: base });
  };
}

// Group the steel sashes in pairs under three separate sloping
// hoods. Clip each triangular end plate back to its own wall cleat.
function shadedLights(mass, bricks, glass, f, top) {
  const { length: w, band, point, rect } = f;
  const sill = 5.76, head = 8.17;
  const field = shopWall(bricks, f);
  field(0, w, canopy, sill);
  field(0, w, head, top + 0.46);
  const wall = face(mass, point(0, -0.25), point(w, -0.25));
  let start = 0;
  for (const [x, n] of [[1.53, 2], [w / 2, 4], [w - 1.53, 2]]) {
    const l = x - n * 0.308, r = x + n * 0.308;
    field(start, l, sill, head);
    start = r;
    lights(glass, wall, l, r, sill, head, n, slate, n);
    for (let j = 1; j < 4; j++) {
      const y = sill + (head - sill) * j / 4;
      band(l, r, y - 0.024, y + 0.024, -0.124, slate, -0.21);
    }
    band(l - 0.064, r + 0.064, sill - 0.097, sill, 0.102, roofs[1], -0.27);
    const a = l - 0.143, b = r + 0.143;
    band(a, b, 8.09, 8.26, 0.083, slate, -0.13);
    const sheet = d => rect(a, b, d, d - 0.097);
    mass.loft(sheet(0.98), sheet(0.08), 7.68, 8.233, slate, { cap: true, soffit: true });
    band(a, b, 7.57, 7.69, 0.992, FRONTAGE.tires, 0.91);
    for (const u of [a, b - 0.042]) {
      const end = d => rect(u, u + 0.042, d, 0.005);
      mass.loft(end(0.062), end(0.971), 7.27, 7.6, recess, { soffit: true });
      mass.loft(end(0.971), end(0.065), 7.6, 8.21, recess);
      band(u, u + 0.042, 7.57, 7.63, 0.968, FRONTAGE.tires, -0.16);
    }
  }
  field(start, w, sill, head);
}

// Follow the south edge of the bend from the parking aisle to the
// Abbey, dropping the curb before the Boush crossing at the east end.
function shopWalk(mass, { point, length }, cuts) {
  const road = plan.roads.find(r => r.id === 1061019846);
  const drive = plan.roads.find(r => r.id === 927005855);
  const bend = road.pts.filter(([x]) => x > -358 && x < -325);
  const [x, z] = bend.pop(), [u, v] = bend.at(-1);
  const offset = drive.width / 2 + 0.24;
  bend.push([x + offset, z + offset * (v - z) / (u - x)]);
  const stops = bend.map(([x, z]) => d => [x, z + road.width / 2 + d]);
  sidewalkCurb(mass, stops, 0.29);
  for (let i = 1; i < stops.length; i++) gutter(mass, stops[i], stops[i - 1], true);

  // Run the entrance joints as far as the brick margin of the public walk.
  const { pts: [[ax, az], [bx, bz]], width } = plan.paths.find(p => p.id === 1492978518);
  const edge = (t, inset) => {
    const [x] = point(t);
    return [x, az + (bz - az) * (x - ax) / (bx - ax) - width / 2 + inset];
  };
  for (let i = 1; i < cuts.length; i++) {
    const l = i === 1 ? 0 : cuts[i - 1], r = i === cuts.length - 1 ? length : cuts[i];
    const flag = gap => [edge(l + gap, gap), edge(r - gap, gap),
      point(r - gap, 0.013 + gap), point(l + gap, 0.013 + gap)];
    mass.loft(flag(0.003), flag(0.011), 0, 0.015, i % 2 ? roofs[2] : cornice, { cap: true });
  }
}

// The long return faces the open lot. Build the brick piers on the
// footprint and set the two rows of steel windows inside the reveals.
function shopReturn(mass, bricks, glass, side, top) {
  const { length, band, rect, point } = side;
  const wall = face(mass, point(0, -0.23), point(length, -0.23));
  const field = shopWall(bricks, side);
  // Leave enough solid masonry to return past the recessed shopfront.
  const margin = 0.69, pitch = (length - 2 * margin) / 8;
  field(0, length, 0, 1.61);
  field(0, length, 4.09, 5.84);
  field(0, length, 7.82, top);
  for (let j = 0; j < 8; j++) {
    const x = margin + (j + 0.5) * pitch, l = x - 0.835, r = x + 0.835;
    for (const [sill, head] of [[1.61, 4.09], [5.84, 7.82]]) {
      field(j ? r - pitch : 0, l, sill, head);
      if (j === 7) field(r, length, sill, head);
      lights(glass, wall, l, r, sill, head, 3, slate, j);
      for (const t of [1 / 3, 2 / 3]) {
        const y = sill + (head - sill) * t;
        band(l, r, y - 0.024, y + 0.024, -0.11, slate, -0.19);
      }
      const ledge = d => rect(l - 0.075, r + 0.075, d, -0.24);
      band(l - 0.075, r + 0.075, sill - 0.14, sill - 0.064, 0.14, roofs[2], -0.24);
      mass.loft(ledge(0.14), ledge(-0.14), sill - 0.064, sill, cornice, { cap: true });
    }
  }
  band(0, length, 0, 0.28, 0.051, roofs[1]);
}

function shopTerrace(mass, f, top) {
  const { length: w, rect, band } = f;
  // A pale boarded deck between the front parapet step and stair.
  band(0.41, w - 0.41, top + 0.04, top + 0.14, -7, bronze, -15.5);
  for (let j = 0; j < 42; j++) {
    const d = -7.05 - j * 0.2;
    band(0.45, w - 0.45, top + 0.14, top + 0.18, d, j % 3 ? FRONTAGE.stone : brick[1], d - 0.188);
  }
  around(mass, rect(0.41, w - 0.41, -7, -15.41), ({ length, band }, i) => {
    // Stop the back rail at the stair jamb, leaving its door clear.
    const run = i === 2 ? length - (4.51 - 0.41) : length;
    const bays = Math.ceil(run / 1.55);
    for (const y of [0.36, 0.64, 0.92, 1.21]) {
      band(0, run, top + y, top + y + 0.043, 0.028, slate, -0.028);
    }
    for (let j = 0; j < bays + (i === 2 ? 1 : 0); j++) {
      const x = run * j / bays;
      band(x - 0.035, x + 0.035, top, top + 1.26, 0.035, slate, -0.035);
    }
  });
  // Two low louvred housings on the dark service roof behind the stair.
  for (const [x, d] of [[2.65, -22.1], [4.31, -26.08]]) {
    const box = pad => rect(x - 0.92 - pad, x + 0.92 + pad, d + pad, d - 1.78 - pad);
    mass.block(box(0.11), { base: top, top: top + 0.22, tone: slate, edges: false });
    mass.block(box(0), { base: top + 0.22, top: top + 0.99, tone: roofs[1], edges: false });
    around(mass, box(0), ({ length, panel }) => {
      for (const y of [0.41, 0.53, 0.65, 0.77]) panel(0.14, length - 0.14, top + y, top + y + 0.065, slate, 0.013);
    });
    mass.loft(box(0.062), box(0.012), top + 0.99, top + 1.08, roofs[3], { cap: true, soffit: true });
  }
}

export function abbeyNeighbor(mass, bricks, { ring }, glass, decks) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, band, rect } = f;
  const tone = shopBrick, top = 9.12;
  const side = face(mass, ring[1], ring[2]);
  const east = face(mass, ring[3], ring[0]);
  const back = depth => [ring[0], side.point(0, -0.25), side.point(side.length + depth, -0.25), east.point(-depth)];
  mass.block(back(display - 0.33), { top: canopy, tone: recess, edges: false });
  mass.block(back(-0.26), { base: canopy, top, tone, edges: false, soffit: true });
  for (const [l, r] of [[ring[3], ring[0]], [ring[0], ring[1]]]) {
    brickFace(bricks, l, r, top, tone);
  }
  displayFront(mass, bricks, glass, f);
  shadedLights(mass, bricks, glass, f, top);
  roofSheets(decks, ring, top + 0.035, 1, 1.68, 0, slate);
  for (const y of [4.99, 8.78]) east.band(0, east.length, y, y + 0.21, 0.13, masonry[1]);
  const rear = face(mass, ring[0], ring[1]);
  const pitch = rear.length / 3;
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * pitch;
    for (const y of [1.23, 5.76]) {
      lights(glass, rear, x - 0.86, x + 0.86, y, y + 2.06, 3, bronze, i);
      rear.panel(x - 0.86, x + 0.86, y + 1.42, y + 1.5, bronze, 0.11);
      rear.band(x - 0.93, x + 0.93, y - 0.14, y, 0.2, cornice);
    }
  }
  rear.band(0, rear.length, 4.26, 4.61, 0.17, brick[2]);
  shopReturn(mass, bricks, glass, side, top);
  // Step the parapet down at the roof terrace. The glazed stair
  // enclosure returns in brick towards the service lane.
  for (const wall of [side, rear, east]) {
    wall.band(0, wall.length, top - 0.08, top + 0.23, 0.04, tone, -0.29);
    wall.band(0, wall.length, top + 0.23, top + 0.34, 0.13, slate, -0.38);
    if (wall === rear) continue;
    const low = wall === side ? side.length - 7 : 0, high = low + 7;
    wall.band(low, high, top + 0.34, top + 0.68, 0.05, tone, -0.32);
    wall.band(low, high, top + 0.68, top + 0.79, 0.12, slate, -0.4);
  }
  band(-0.05, w + 0.05, top + 0.46, top + 0.53, 0.072, slate, -0.4);
  for (const x of [0, w - 0.39]) {
    const pier = rect(x, x + 0.39, 0.19, -0.32);
    mass.block(pier, { base: 5.28, top: top + 0.68, tone, edges: false });
    around(mass, pier, ({ point, length }, i) => {
      if (i !== 2) brickFace(bricks, point(0), point(length), top + 0.68, tone, 5.28, { offset: x, rise: 5.28 });
    });
    band(x - 0.05, x + 0.44, top + 0.68, top + 0.79, 0.24, slate, -0.4);
  }
  const stair = rect(0.77, 4.51, -15.5, -20.68);
  mass.block(stair, { base: top, top: top + 2.76, tone, edges: false });
  around(mass, stair, (wall, i) => {
    const { point, length, band } = wall;
    brickFace(bricks, point(0), point(length), top + 2.67, tone, top);
    if (i < 2) lights(glass, wall, 0.4, length - 0.4, top + 0.21, top + 2.41, i + 3, bronze);
    band(-0.16, length + 0.16, top + 2.63, top + 2.84, 0.19, slate, -0.26);
  });
  roofSheets(decks, stair, top + 2.8, 0);
  shopTerrace(mass, f, top);
}
