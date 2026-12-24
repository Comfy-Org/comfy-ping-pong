import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, windowBay } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

const { bronze, masonry, brick, slate, cornice, lintel, recess, windows, shop, awnings, roofs } = FRONTAGE;
const granite = masonry[4], trim = masonry[2], courses = { scale: 4.1 };

// Two curved sides meeting in a point. Keep the glass behind the stone
// surround and the whole opening within the wall clearance at grade.
function lancet(mass, f, x, r, base, spring, door = false, head = shop) {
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
  panel(x - w, x + w, base + 0.04, spring, door ? trim : windows[2], 0.14, door ? awnings[0] : shop);
  if (!door) {
    const light = half => rect(x - half, x + half, 0.14, 0.12);
    mass.loft(light(w), light(0.01), spring, spring + rise * 0.92, head);
  }
  band(x - 0.034, x + 0.034, base, spring + rise * 0.83, 0.166, door ? bronze : cornice);
  for (let y = spring; y > base + 0.4; y -= door ? 2.18 : 0.94) {
    band(x - w, x + w, y - 0.041, y + 0.041, 0.17, bronze);
  }
  if (!door) band(x - r - 0.2, x + r + 0.2, base - 0.13, base, 0.2, trim);
}

// The blind rose straddles the eaves. Cut its two concentric discs in
// courses so it shares the massing mesh with the surrounding gable.
function rose(mass, f, x, y) {
  for (const [r, depth, tone] of [[1.91, 0.085, trim], [1.62, 0.11, FRONTAGE.stone]]) {
    const slice = a => {
      const w = Math.max(0.005, r * Math.cos(a));
      return f.rect(x - w, x + w, depth, 0);
    };
    for (let i = -12; i < 12; i++) {
      const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      mass.loft(slice(a), slice(b), y + r * Math.sin(a), y + r * Math.sin(b), tone);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, t = x + 1.89 * Math.cos(a), h = y + 1.89 * Math.sin(a);
    f.band(t - 0.2, t + 0.2, h - 0.2, h + 0.2, 0.098, trim);
  }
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
    lancet(mass, wall, x, 0.88, 1.41, 5.55, false, FRONTAGE.lancet);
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
  band(0, w, 0, 0.52, 0.08, roofs[1]);
  for (const x of [1.48, 3.96, 4.98, 6]) lancet(mass, f, x, 0.37, 1.47, 3.85);
  rose(mass, f, mid - 0.62, 8.05);
  lancet(mass, f, mid, 0.16, 11.33, 12.12);
  const entry = w - 1.54;
  lancet(mass, f, entry, 1.04, 0.02, 3.26, true);
  for (const side of [-1, 1]) {
    const rake = t => rect(t - 0.14, t + 0.14, 0.56, -0.04);
    mass.loft(rake(entry + side * 1.64), rake(entry), 3.56, 6.17, trim, { cap: true, soffit: true });
  }
  tower(mass, bricks, f);
  for (const [a, b, start] of [[ring[7], ring[8], 3.05], [split, ring[6], 0]]) {
    const side = face(mass, a, b);
    brickFace(bricks, side.point(start), b, eaves, masonry[0]);
    side.band(start, side.length, 0, 0.79, 0.085, trim);
    side.band(start, side.length, 7.56, 7.83, 0.29, masonry[1]);
    naveBays(mass, bricks, glass, side, start, start ? 4 : 5);
  }
}

// The shopfront is a single deep glazed opening
// below the canopy. The upper apartment has its own set-back roof deck.
export function abbeyNeighbor(mass, bricks, { ring }, glass, decks) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, band, rect, panel } = f;
  const tone = brick[0], top = 9.12;
  brickBlock(mass, bricks, ring, top, tone);
  roofSheets(decks, ring, top + 0.035, 1);
  for (const t of [0, w - 0.42]) {
    band(t, t + 0.42, 0, top + 0.29, 0.19, tone, -0.38);
  }
  panel(0.45, w - 0.45, 0, 5.05, recess, 0.052);
  for (let j = 0; j < 5; j++) {
    const l = 0.49 + j * (w - 0.98) / 5;
    const r = l + (w - 0.98) / 5 - 0.071;
    panel(l, r, 0.15, 2.72, slate, 0.081, j === 3 ? shop : windows[3]);
    panel(l, r, 2.81, 4.93, windows[2], 0.081, FRONTAGE.sky);
  }
  band(5.14, 5.49, 0, 5.11, 0.18, tone);
  band(-0.18, w + 0.18, 4.99, 5.25, 2.51, slate);
  band(-0.24, w + 0.24, 5.25, 5.37, 2.62, recess);
  for (const [x, half] of [[1.71, 0.59], [w / 2, 1.05], [w - 1.71, 0.59]]) {
    windowBay(f, x, 2 * half, 5.79, 1.97, 2, 0, half > 1 ? 4 : 2);
    mass.loft(rect(x - half - 0.13, x + half + 0.13, 0.94, 0), rect(x - half - 0.13, x + half + 0.13, 0.09, 0),
      7.63, 8.09, slate, { cap: true, soffit: true });
  }
  band(0, w, top, top + 0.14, 0.22, slate, -0.41);
  const east = face(mass, ring[3], ring[0]);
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
  const side = face(mass, ring[1], ring[2]);
  for (let j = 0; j < 8; j++) {
    const x = (j + 0.5) * side.length / 8;
    windowBay(side, x, 1.67, 5.84, 1.98, j);
    windowBay(side, x, 1.67, 1.61, 2.48, j + 2);
  }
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
  band(0, w, top + 0.14, top + 0.68, 0.05, tone, -0.32);
  band(-0.11, w + 0.11, top + 0.68, top + 0.79, 0.12, slate, -0.4);
  const stair = rect(0.77, 4.51, -15.5, -20.68);
  mass.block(stair, { base: top, top: top + 2.76, tone, edges: false });
  around(mass, stair, (wall, i) => {
    const { point, length, band } = wall;
    brickFace(bricks, point(0), point(length), top + 2.67, tone, top);
    if (i < 2) lights(glass, wall, 0.4, length - 0.4, top + 0.21, top + 2.41, i + 3, bronze);
    band(-0.16, length + 0.16, top + 2.63, top + 2.84, 0.19, slate, -0.26);
  });
  roofSheets(decks, stair, top + 2.8, 0);
  around(mass, rect(0.41, w - 0.41, -7, -15.41), ({ length, band }) => {
    band(0, length, top + 0.95, top + 1.06, 0.06, slate, -0.06);
    for (let j = 0; j < 5; j++) {
      const x = j * length / 5;
      band(x, x + 0.07, top, top + 0.95, 0.05, slate, -0.04);
    }
  });
}
