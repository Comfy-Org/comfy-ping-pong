import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { brick, masonry, roofs, slate, stone, bronze, precast, cornice, lintel, patina, recess } = FRONTAGE;
const EAVE = 18.35, SETBACK = 2.28, RADIUS = 4.15;

// A semicircular head cut through the full depth of the wall. Use
// the same section for the shallow blind arches in the brick wings.
function vault(mass, { rect }, centre, spring, radius, rise, front, back, tone, steps) {
  for (const side of [-1, 1]) {
    const section = t => {
      const a = centre + side * radius * Math.cos(t);
      const b = centre + side * (radius + 0.08);
      return rect(Math.min(a, b), Math.max(a, b), front, back);
    };
    for (let i = 0; i < steps; i++) {
      const a = i * Math.PI / (2 * steps), b = (i + 1) * Math.PI / (2 * steps);
      mass.loft(section(a), section(b), spring + rise * Math.sin(a), spring + rise * Math.sin(b), tone);
    }
  }
}

// Recessed brick panels sit between the taller cast stone piers.
// The small openings are blind, with a cream lattice across each sill.
function wing(mass, bricks, f, count) {
  const { length, point, band, rect } = f;
  const pitch = length / count;
  brickFace(bricks, point(0), point(length), EAVE, masonry[1], 0, {});
  band(0, length, 0, 0.48, 0.12, bronze);
  band(0, length, 0.48, 1.04, 0.16, stone);
  band(0, length, 1.04, 1.25, 0.2, cornice);
  for (let j = 0; j <= count; j++) {
    const t = pitch * j;
    const a = Math.max(0, t - 0.61), b = Math.min(length, t + 0.61);
    band(a, b, 1.25, EAVE - 0.92, 0.23, stone);
    for (let k = 0; k < 10; k++) {
      const y = 1.25 + 1.61 * k;
      band(a, b, y, y + 1.57, 0.36, precast, 0.21);
    }
  }
  for (let j = 0; j < count; j++) {
    for (const offset of [0.315, 0.685]) {
      const x = (j + offset) * pitch;
      // Deep side reveals and a brick-coloured back, without glass.
      for (const y of [1.65, 6.8, 13.46]) {
        const upper = y > 12, w = upper ? 0.83 : 1.11;
        const h = upper ? 1.63 : 2.71;
        band(x - w, x + w, y, y + h, 0.065, masonry[2]);
        band(x - w + 0.12, x + w - 0.12, y, y + h - 0.15, 0.079, brick[0]);
        for (const t of [x - w, x + w]) band(t - 0.092, t + 0.092, y, y + h, 0.24, brick[1]);
        band(x - w - 0.14, x + w + 0.14, y - 0.12, y, 0.27, precast);
        if (upper) {
          band(x - w - 0.12, x + w + 0.12, y + h - 0.07, y + h + 0.08, 0.29, brick[1]);
          continue;
        }
        vault(mass, f, x, y + h - 0.77, w, 0.78, 0.25, 0.08, masonry[1], 6);
        if (y < 6) continue;
        band(x - w, x + w, y + 0.93, y + 1.01, 0.31, lintel, 0.19);
        for (const s of [-1, 1]) {
          const strut = u => rect(u - 0.056, u + 0.056, 0.29, 0.22);
          mass.loft(strut(x + s * w), strut(x), y, y + 0.96, lintel);
          mass.loft(strut(x), strut(x + s * w), y, y + 0.96, lintel);
        }
      }
    }
  }
  coping(f, EAVE);
}

function coping({ length, band }, top) {
  band(-0.16, length + 0.16, top - 1.13, top - 0.91, 0.48, cornice, -0.24);
  band(-0.28, length + 0.28, top - 0.91, top - 0.32, 0.6, precast, -0.32);
  band(-0.43, length + 0.43, top - 0.32, top, 0.79, lintel, -0.39);
  band(-0.44, length + 0.44, top, top + 0.11, 0.81, patina, -0.43);
}

// Each taller entrance interrupts the long parapet. The glazing
// sits behind a deep stone vault with a projecting half-round hood.
function entrance(mass, glass, limestone, f) {
  const { length, point, band } = f;
  const mid = length / 2, l = mid - RADIUS, r = mid + RADIUS;
  const spring = 12.49, crown = spring + RADIUS, top = EAVE + 1.94;
  for (const [a, b] of [[0, l], [r, length]]) {
    band(a, b, 0, top, 0.18, precast, -SETBACK);
    brickFace(limestone, point(a, 0.18), point(b, 0.18), top - 1.13, lintel, 0.68, { scale: 9.8 });
    band(a, b, 0, 0.68, 0.24, stone);
    for (const y of [3.76, 7.47, 11.18, 14.89, 18.6]) band(a, b, y, y + 0.055, 0.23, stone);
  }
  vault(mass, f, mid, spring, RADIUS, RADIUS, 0.18, -SETBACK, precast, 16);
  band(l, r, crown, top, 0.18, precast, -SETBACK);
  band(0, length, EAVE - 0.1, top, -SETBACK, precast, -7.1);
  coping(f, top);
  const doors = face(mass, point(l, -SETBACK), point(r, -SETBACK));
  for (const [a, b, n] of [[0.06, 3.24, 8], [3.28, 5.02, 8], [5.08, 8.8, 4],
    [8.86, 12.45, 4], [12.51, crown, 4]]) {
    lights(glass, doors, 0, RADIUS * 2, a, b, n, slate);
    doors.band(0, RADIUS * 2, a - 0.06, a + 0.06, 0.15, bronze);
  }
  // Bronze kick plates and paired door rails below the glazed transom.
  doors.band(0, RADIUS * 2, 0.02, 0.28, 0.14, bronze);
  for (let i = 1; i < 8; i++) {
    const t = i * RADIUS / 4;
    doors.band(t - 0.047, t + 0.047, 0.25, 3.25, 0.14, bronze);
    if (i % 2) for (const x of [t - 0.15, t + 0.15]) doors.band(x - 0.034, x + 0.034, 0.94, 1.8, 0.22, cornice);
  }
  band(l, l + 0.05, 0, spring, 0.18, cornice, -SETBACK);
  band(r - 0.05, r, 0, spring, 0.18, cornice, -SETBACK);
  band(l, r, 0, 0.035, 0.17, stone, -SETBACK);
  const hood = (width, depth) => Array.from({ length: 25 }, (_, i) => {
    const a = i * Math.PI / 24;
    return point(mid - width * Math.cos(a), 0.14 + depth * Math.sin(a));
  });
  band(l, r, 4.22, 4.68, 0.19, cornice, -SETBACK);
  mass.loft(hood(4.19, 3.42), hood(4.61, 3.81), 4.22, 4.98, precast, { cap: true, soffit: true });
  mass.block(hood(4.72, 3.9), { base: 4.98, top: 5.21, tone: lintel, roof: patina, edges: false });
  mass.loft(hood(4.43, 3.69), hood(3.89, 3.24), 5.21, 5.46, cornice, { cap: true });
}

// Formerly a generic window grid. Carve only the render outline at
// the two portals, leaving the surveyed walking boundary in place.
export function southAnchor(mass, bricks, glass, decks, limestone, { ring }) {
  const shell = [];
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  for (let i = 0; i < ring.length; i++) {
    shell.push(ring[i]);
    if (i !== 3 && i !== 9) continue;
    const f = wall(i), mid = f.length / 2;
    for (const [t, d] of [[-RADIUS, 0], [-RADIUS, -SETBACK], [RADIUS, -SETBACK], [RADIUS, 0]]) {
      shell.push(f.point(mid + t, d));
    }
    entrance(mass, glass, limestone, f);
  }
  mass.block(shell, { top: EAVE - 0.42, tone: masonry[1], roof: roofs[2], edges: false });
  roofSheets(decks, shell, EAVE - 0.38, 0, 1.28);
  for (const [i, count] of [[1, 3], [5, 1], [6, 1], [7, 4], [11, 3]]) {
    wing(mass, bricks, wall(i), count);
  }
  for (const i of [2, 4, 8, 10]) {
    const f = wall(i);
    f.band(0, f.length, 0, EAVE + 1.94, 0.05, precast, -0.26);
    coping(f, EAVE + 1.94);
  }
  // The membrane runs uninterrupted between two low rows of air
  // handlers. The high side walls meet the adjoining parking deck.
  const spine = wall(12);
  for (const [start, count, depth] of [[5, 12, 7.2], [65, 9, 8.6]]) {
    for (let k = 0; k < count; k++) {
      const t = -(depth + k * 8.35);
      spine.band(start, start + 4.6, EAVE - 0.42, EAVE - 0.08, t, slate, t - 4);
      spine.band(start + 0.16, start + 4.44, EAVE - 0.08, EAVE + 1.38, t - 0.16, lintel, t - 3.84);
      for (const d of [0.5, 2.5]) {
        spine.band(start + d, start + d + 1.58, EAVE + 1.38, EAVE + 1.46, t - 0.6, recess, t - 3.4);
      }
    }
  }
}
