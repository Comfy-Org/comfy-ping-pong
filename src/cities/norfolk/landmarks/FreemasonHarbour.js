import { FRONTAGE } from '../materials.js';
import { around, balcony, brickBlock, brickFace, face } from './StreetFront.js';

const { masonry, lintel, cornice, slate, windows, sky, bronze, roofs, awnings } = FRONTAGE;
const floor = 3.19, first = 3.82, eaves = first + 3 * floor;
const brick = masonry[0];

// White sash frames around dark lower lights and a reflected upper sash.
function sash({ panel }, x, w, y, h, n, seed, depth = 0) {
  const left = x - w / 2;
  panel(left, left + w, y, y + h, lintel, depth + 0.048);
  const pitch = (w - 0.1) / n;
  for (let j = 0; j < n; j++) {
    const l = left + 0.1 + j * pitch, r = l + pitch - 0.1;
    const shade = windows[(j + 3 * seed) % windows.length];
    panel(l, r, y + 0.09, y + h - 0.09, shade, depth + 0.078, (seed + j) % 5 ? sky : windows[1]);
  }
  panel(left, left + w, y + h * 0.62, y + h * 0.62 + 0.065, lintel, depth + 0.102);
}

// Three storeys of continuous, canted oriels sit on the shop headers.
// Glaze the angled returns as well as the wide central light.
function oriel(mass, { point }, x, depth) {
  const bay = [point(x - 1.24, depth), point(x - 0.67, depth + 0.74),
    point(x + 0.67, depth + 0.74), point(x + 1.24, depth)];
  mass.block(bay, { base: first - 0.29, top: eaves, tone: lintel, soffit: true, edges: false });
  for (let i = 0; i < 3; i++) {
    const side = face(mass, bay[i], bay[i + 1]);
    const w = side.length;
    for (let k = 0; k < 3; k++) {
      const y = first + k * floor;
      sash(side, w / 2, w - 0.08, y + 0.88, 1.91, i === 1 ? 2 : 1, i + k);
      side.panel(0.1, w - 0.1, y - 0.16, y + 0.77, cornice, 0.028);
      side.panel(0.15, w - 0.15, y - 0.1, y + 0.71, lintel, 0.052);
    }
  }
}

// Clapboard pediments with a sloping metal roof extending back into the hip.
function gable(mass, { rect, band, panel }, x, half, base, rise, depth) {
  const section = (r, d) => rect(x - r, x + r, d, -6.6);
  mass.loft(section(half, depth), section(0.05, depth), base, base + rise, roofs[1], { cap: true });
  const rake = (r, side) => rect(x + r * side - 0.22, x + r * side + 0.22, depth + 0.13, depth - 0.14);
  for (const side of [-1, 1]) {
    mass.loft(rake(half + 0.18, side), rake(0, side), base, base + rise + 0.14, lintel, { cap: true, soffit: true });
  }
  for (let y = 0.08; y < rise - 0.08; y += 0.21) {
    const r = half * (1 - y / rise);
    panel(x - r, x + r, base + y, base + y + 0.046, cornice, depth + 0.03);
  }
  band(x - half - 0.22, x + half + 0.22, base - 0.26, base, depth + 0.25, lintel, -0.64);
}

// Two broad gables punctuate each long elevation. The paired bay stacks
// come forward of the brickwork, with open balconies in between them.
function streetFront(mass, bricks, f) {
  const { band, rect, length: w, point } = f;
  const pitch = w / 10;
  band(0, w, first - 0.4, first - 0.25, 0.2, masonry[2]);
  band(0, w, eaves - 0.43, eaves - 0.23, 0.32, cornice);
  // Pale siding backs the central balcony stack above the canopies.
  const left = 3 * pitch, right = 7 * pitch;
  f.panel(left, right, first - 0.2, eaves - 0.43, cornice, 0.026);
  for (let y = first; y < eaves - 0.43; y += 0.22) {
    f.panel(left, right, y, y + 0.036, roofs[1], 0.038);
  }
  for (const j of [2, 8]) {
    const x = j * pitch, l = x - pitch, r = x + pitch;
    band(l, r, first - 0.32, eaves, 0.46, brick);
    brickFace(bricks, point(l, 0.46), point(r, 0.46), eaves, brick, first - 0.32);
    gable(mass, f, x, pitch, eaves + 0.38, 2.54, 1.04);
    for (const s of [-1, 1]) oriel(mass, f, x + s * pitch / 2, 0.44);
  }
  for (let j = 0; j < 10; j++) {
    const x = (j + 0.5) * pitch;
    const entry = j === 4 || j === 5;
    const width = pitch * 0.68;
    sash(f, x, width, entry ? 0.06 : 0.52, entry ? 3.05 : 2.59, 3, j);
    // Panelled bases and a pair of doors under each canopy.
    if (entry) {
      const half = width / 3;
      f.panel(x - half, x + half, 0.04, 2.54, bronze, 0.13);
      for (const offset of [-half, 0]) {
        const a = x + offset;
        f.panel(a + 0.09, a + half - 0.09, 0.23, 2.45, slate, 0.16, windows[1]);
      }
    } else {
      f.panel(x - width / 2, x + width / 2, 0.24, 0.74, lintel, 0.13);
      for (let i = -1; i <= 1; i++) {
        const t = x + width * i / 3;
        f.panel(t - width / 6 + 0.09, t + width / 6 - 0.09, 0.33, 0.66, cornice, 0.15);
      }
    }
    band(x - width / 2 - 0.09, x + width / 2 + 0.09, 3.14, 3.38, 0.15, masonry[2]);
    if (entry) {
      const hood = d => rect(x - pitch / 2, x + pitch / 2, d, 0);
      mass.loft(hood(1.65), hood(0.22), 2.98, 3.61, awnings[2], { cap: true, soffit: true });
      band(x - pitch / 2, x + pitch / 2, 2.79, 2.98, 1.65, slate);
    }
    if (j === 1 || j === 2 || j === 7 || j === 8) continue;
    for (let k = 0; k < 3; k++) {
      const y = first + k * floor;
      sash(f, x, 2.36, y, 2.43, 2, j + k);
      balcony(f, x, 3.13, y, 1.06);
    }
  }
}

// The galleries face the parking court. Slender posts carry the deep
// shade of the upper decks, leaving the service lanes clear at grade.
function gallery(f, floors) {
  const { band, panel, length: w } = f;
  const n = Math.round(w / 4.4);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n;
    band(x - 0.09, x + 0.09, 0, first, 0.24, lintel);
    band(x - 0.09, x + 0.09, first, first + floor * (floors - 1), 1.24, lintel, 1.06);
    for (let k = 0; k < floors; k++) {
      const y = k ? first + (k - 1) * floor : 0;
      panel(x - 1.37, x - 0.43, y, y + 2.46, bronze, 0.066, windows[0]);
      sash(f, x + 1.12, 1.46, y + 0.72, 1.71, 2, j + k);
    }
  }
  const top = first + floor * (floors - 1);
  band(0, w, top - 0.21, top + 0.12, 1.51, lintel);
  for (let k = 1; k < floors; k++) {
    const y = first + (k - 1) * floor;
    balcony(f, w / 2, w - 0.7, y, 1.28);
  }
}

// Split the U at the inner corner. The Duke Street wing steps down a
// storey while the two street elevations meet at the College Place turn.
export function freemasonHarbour(mass, bricks, { ring }) {
  const west = [ring[0], ring[1], ...ring.slice(14)];
  const main = ring.slice(1, 15);
  brickBlock(mass, bricks, west, eaves - floor, masonry[2], 1);
  brickBlock(mass, bricks, main, eaves, brick);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    const floors = i === 0 || i >= 14 ? 3 : 4;
    const top = first + (floors - 1) * floor;
    if (w < 1.5) return;
    band(0, w, 0, 0.32, 0.12, masonry[2]);
    band(0, w, top - 0.23, top + 0.14, 0.49, lintel, -0.42);
    band(-0.16, w + 0.16, top + 0.14, top + 0.38, 0.64, cornice, -0.57);
    if (i === 4 || i === 12) {
      streetFront(mass, bricks, f);
    } else if (i < 3) {
      gallery(f, floors);
    } else if (w > 3) {
      const n = Math.round(w / 3.47);
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n;
        if (i === 11 && j === 0) oriel(mass, f, x, 0);
        for (let k = 0; k < floors; k++) {
          if (i === 11 && j === 0 && k) continue;
          sash(f, x, 1.53, 1.08 + k * floor, 1.99, 2, k + j);
        }
      }
      if (i === 3 || i === 16 || i === 20 || i === 24) {
        gable(mass, f, w / 2, Math.min(4.45, w * 0.42), top + 0.38, 3.17, 0.29);
      }
    } else {
      for (let k = 0; k < floors; k++) sash(f, w / 2, w - 0.43, 1.07 + k * floor, 2, 1, i + k);
    }
  });

  // Intersect three full hips over the wings. Offset the ridges by
  // half the wing depth so the diagonal valleys meet at the court.
  function hip(f, run, width, top) {
    const half = width / 2;
    const foot = f.rect(-0.24, run + 0.24, 0.26, -width - 0.22);
    const ridge = f.rect(half, run - half, 0.09 - half, -half - 0.09);
    mass.loft(foot, ridge, top, top + 2.81, roofs[1], { cap: true });
    f.band(half - 0.13, run - half + 0.13, top + 2.74, top + 2.91, 0.26 - half, slate, -half - 0.26);
  }
  // Cap the faceted bay where the Boush frontage steps out at the corner.
  const base = [ring[5], ring[6], ring[7], ring[8], ring[9], [-328, 401], [-328, 396.1]];
  const crown = base.map(([x, z]) => [-325 + (x + 325) * 0.1, 398.5 + (z - 398.5) * 0.1]);
  mass.loft(base, crown, eaves + 0.34, eaves + 2.34, slate, { cap: true });
  hip(face(mass, ring[4], ring[5]), 77, 15.51, eaves);
  hip(face(mass, ring[12], ring[13]), 52.34, 15.32, eaves);
  hip(face(mass, ring[15], ring[24]), 61.1, 15.31, eaves - floor);
}
