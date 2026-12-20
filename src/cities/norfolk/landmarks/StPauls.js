import { FRONTAGE } from '../materials.js';
import { around, brickBlock, face, windowBay } from './StreetFront.js';

const { masonry, lintel, slate, precast, cornice, patina, bronze, shop, silver, lancet } = FRONTAGE;

// The three long blocks have the same plan, with shallow entrance
// recesses at the street and two projecting wings facing the courts.
function portico(mass, f, x, width, metal) {
  const { band, panel, rect } = f;
  const l = x - 1.08, r = x + 1.08;
  band(l, r, 0, 2.91, 0.09, bronze);
  for (const side of [-1, 1]) {
    const u = x + side * 0.5;
    panel(u - 0.43, u + 0.43, 0.16, 2.38, lancet, 0.115, shop);
    const pull = x + side * 0.17;
    panel(pull - 0.033, pull + 0.033, 0.78, 1.41, silver, 0.16);
    const t = x + side * 1.18;
    band(t - 0.12, t + 0.12, 0, 2.94, 0.21, lintel);
    band(t - 0.16, t + 0.16, 0, 0.36, 0.23, cornice);
  }
  panel(l + 0.07, r - 0.07, 2.48, 2.85, shop, 0.117);
  const half = width / 2 - 0.09;
  band(x - half, x + half, 2.94, 3.16, 1.72, lintel);
  mass.loft(rect(x - half, x + half, 1.76, 0), rect(x - half + 0.59, x + half - 0.59, 0.18, 0),
    3.16, 3.73, metal, { cap: true });
}

// Cross gables run back into the hip. The bargeboards stand clear of
// the triangular infill, with narrow horizontal louvres at the centre.
function gable(mass, { length: w, rect, band }, top, metal) {
  const h = 2.46, x = w / 2;
  mass.loft(rect(0, w, 0.19, -6.1), rect(x - 0.06, x + 0.06, 0.19, -6.1),
    top, top + h, precast, { cap: true });
  for (const side of [-1, 1]) {
    const strip = (t, depth, back, r) => rect(x + t * side - r, x + t * side + r, depth, back);
    mass.loft(strip(x + 0.26, 0.45, -6.28, 0.18), strip(0, 0.45, -6.28, 0.18),
      top - 0.05, top + h + 0.18, metal, { cap: true, soffit: true });
    mass.loft(strip(x + 0.24, 0.5, 0.29, 0.12), strip(0, 0.5, 0.29, 0.12),
      top - 0.1, top + h + 0.09, lintel, { cap: true, soffit: true });
  }
  band(x - 0.6, x + 0.6, top + 0.36, top + 1.21, 0.26, lintel);
  for (let j = 0; j < 4; j++) {
    const y = top + 0.5 + 0.17 * j;
    band(x - 0.49, x + 0.49, y, y + 0.102, 0.29, slate, 0.26);
  }
}

// The central pairs of windows sit in pale, three-sided bays, carried
// above the ground floor on a short splayed transition.
function oriel(mass, f, x, top, metal) {
  const plan = (d) => [f.point(x - 1.71, -0.1), f.point(x - 1.1, d),
    f.point(x + 1.1, d), f.point(x + 1.71, -0.1)];
  mass.loft(plan(0.23), plan(1.01), 3.15, 3.67, cornice, { soffit: true });
  const ring = plan(0.96);
  mass.block(ring, { base: 3.67, top: top - 0.62, tone: lintel });
  around(mass, ring, (wall, i) => {
    if (i === 3) return;
    const { length: w, band } = wall;
    for (const y of [4.14, 7.22]) {
      windowBay(wall, w / 2, w - 0.32, y, 2.03, i, 0, i === 1 ? 2 : 1);
      band(0, w, y - 0.35, y - 0.17, 0.16, precast);
    }
  });
  mass.loft(plan(1.18), plan(0.14), top - 0.62, top - 0.09, metal, { cap: true, soffit: true });
}

export function stPaulsCourt(mass, bricks, { ring, id }) {
  const top = id === 407402136 ? 10.23 : 10.06;
  const tone = id === 407402128 ? masonry[0] : masonry[2];
  const metal = id === 407402105 ? patina : slate;
  brickBlock(mass, bricks, ring, top, tone);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, top - 0.34, top, 0.37, lintel, -0.16);
    if (w < 1.5) return;
    band(0, w, 0, 0.56, 0.13, precast);
    band(0, w, 3.28, 3.46, 0.2, cornice);
    const door = i === 3 || i === 7;
    if (door) portico(mass, f, w / 2, w, metal);
    const n = i === 5 ? 4 : Math.max(1, Math.round(w / 3.15));
    const dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      const bay = i === 5 && (j === 0 || j === n - 1);
      if (bay) oriel(mass, f, x, top, metal);
      for (let k = door ? 1 : 0; k < (bay ? 1 : 3); k++) {
        const y = 0.92 + k * 3.09;
        const b = Math.min(dx * 0.59, 1.87);
        windowBay(f, x, b, y, 1.97, i * 3 + j + k, 0, b > 1.52 ? 2 : 1);
        band(x - b / 2 - 0.13, x + b / 2 + 0.13, y + 1.97, y + 2.18, 0.17, precast);
        if (i === 1 || i === 9 || i === 13 || i === 17) {
          band(x - 0.14, x + 0.14, y + 1.91, y + 2.28, 0.21, lintel);
        }
      }
    }
    if (i === 1 || i === 9 || i === 13 || i === 17) gable(mass, f, top, metal);
  });
  const { rect, band, length: w } = face(mass, ring[1], ring[10]);
  const eaves = rect(-0.42, w + 0.42, 0.43, -16.42);
  mass.block(eaves, { base: top - 0.14, top, tone: lintel, soffit: true, edges: false });
  mass.loft(eaves, rect(5.85, w - 5.85, -7.87, -8.14), top, top + 3.58, metal, { cap: true });
  band(5.74, w - 5.74, top + 3.58, top + 3.72, -7.82, metal, -8.19);
  for (const x of [9, w - 9]) {
    band(x - 0.74, x + 0.74, top, top + 4.12, -6.06, tone, -7.23);
    band(x - 0.86, x + 0.86, top + 4.12, top + 4.39, -5.95, cornice, -7.34);
  }
}
