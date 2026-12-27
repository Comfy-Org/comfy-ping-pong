import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { brick, masonry, roofs, slate, stone, bronze, precast, cornice, lintel, patina, recess } = FRONTAGE;
const EAVE = 18.35, SETBACK = 3.26, RADIUS = 4.86;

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

// The lower storey is a continuous rusticated plinth, including the
// clipped corner. Keep all relief at grade inside the walking clearance.
function plinth({ length, band, point }, limestone) {
  band(0, length, 0, 0.48, 0.14, stone);
  band(0, length, 0.48, 4.47, 0.045, precast);
  brickFace(limestone, point(0, 0.045), point(length, 0.045), 4.47, precast, 0.48, { scale: 9 });
  for (let i = 1; i <= 3; i++) {
    const y = 0.48 + 0.99 * i;
    band(0, length, y, y + 0.055, 0.09, stone);
  }
  band(0, length, 4.47, 4.69, 0.43, cornice);
  band(0, length, 4.69, 4.94, 0.79, lintel);
}

// Leave the brick at the back of the niches on the original wall plane.
// Build the outer skin around the openings so the piers, sills and vaults
// cast across the setbacks, including at grazing angles along the tracks.
function wing(mass, bricks, limestone, f, count) {
  const { length, point, band, rect } = f;
  const pitch = length / count, depth = 0.54;
  plinth(f, limestone);
  const panel = (a, b, low, high) => {
    band(a, b, low, high, depth, masonry[0]);
    brickFace(bricks, point(a, depth), point(b, depth), high, masonry[1], low, { offset: a, rise: low });
  };
  panel(0, length, 4.94, 6.12);
  panel(0, length, 10.38, 13.16);
  panel(0, length, 15.47, EAVE - 1.13);
  const openings = [];
  for (let j = 0; j < count; j++) {
    const mid = (j + 0.5) * pitch;
    openings.push(mid - 1.92, mid + 1.92);
  }
  for (const [sill, head, half, rise] of [[6.12, 10.38, 1.21, 0.83], [13.16, 15.47, 0.94, 0]]) {
    let start = 0;
    for (const x of openings) {
      const l = x - half, r = x + half;
      panel(start, l, sill, head);
      brickFace(bricks, point(l), point(r), head, masonry[2], sill, { offset: l, rise: sill });
      band(l - 0.17, r + 0.17, sill - 0.14, sill, 0.66, brick[1]);
      start = r;
      if (!rise) continue;
      vault(mass, f, x, head - rise, half, rise, depth - 0.008, 0, masonry[1], 8);
      // Dark metal lattice recessed behind the lip of the opening.
      band(l, r, sill + 0.94, sill + 1.04, 0.48, patina, 0.35);
      for (const a of [l, x]) {
        const strut = u => rect(u - 0.047, u + 0.047, 0.43, 0.36);
        for (const side of [0, 1]) {
          mass.loft(strut(a + half * side), strut(a + half * (1 - side)), sill, sill + 0.94, patina);
        }
      }
    }
    panel(start, length, sill, head);
  }
  for (let j = 0; j <= count; j++) {
    const t = pitch * j;
    const a = Math.max(0, t - 0.64), b = Math.min(length, t + 0.64);
    pier((low, high, out, tone) => band(a, b, low, high, out, tone, depth));
  }
  coping(f, EAVE);
  // Hide the membrane edge behind the second, inset line of fascia.
  band(0, length, EAVE, EAVE + 1.05, -0.38, precast, -1.21);
  band(0, length, EAVE + 1.05, EAVE + 1.16, -0.29, patina, -1.29);
}

function pier(course) {
  const step = (EAVE - 1.13 - 4.94) / 8;
  for (let k = 0; k < 8; k++) {
    const y = 4.94 + step * k;
    course(y, y + step - 0.043, 0.91, precast);
    course(y + step - 0.043, y + step, 0.67, stone);
  }
}

// Close the wedges where the clipped corner changes bearing. Extend
// each projecting course to the intersection of its two outer faces.
function corner(mass, left, right) {
  const [x, z] = right.point(0);
  const a = left.point(left.length, 1), b = right.point(0, 1);
  const scale = 1 / (1 + (a[0] - x) * (b[0] - x) + (a[1] - z) * (b[1] - z));
  const course = (base, top, d, tone) => {
    const tip = [x + (a[0] + b[0] - 2 * x) * scale * d, z + (a[1] + b[1] - 2 * z) * scale * d];
    mass.block([left.point(left.length, d), tip, right.point(0, d), [x, z]],
      { base, top, tone, edges: false, soffit: true });
  };
  course(0, 0.48, 0.14, stone);
  course(0.48, 4.47, 0.06, precast);
  course(4.47, 4.69, 0.43, cornice);
  course(4.69, 4.94, 0.79, lintel);
  pier(course);
}

function coping({ length, band }, top) {
  band(-0.19, length + 0.19, top - 1.13, top - 0.91, 0.96, cornice, -0.45);
  band(-0.33, length + 0.33, top - 0.91, top - 0.32, 1.08, precast, -0.45);
  band(-0.58, length + 0.58, top - 0.32, top, 1.21, lintel, -1.26);
  band(-0.59, length + 0.59, top, top + 0.11, 1.23, patina, -1.28);
}

// Nested stone and granite arches step back to a radial transom. Hide
// the rectangular corners of the glazing behind the inner arch.
function entrance(mass, glass, limestone, f) {
  const { length, point, band } = f;
  const mid = length / 2, l = mid - RADIUS, r = mid + RADIUS;
  const spring = 11.42, crown = spring + RADIUS, top = EAVE + 1.94;
  for (const [a, b] of [[0, l], [r, length]]) {
    band(a, b, 0, top, 0.12, precast, -SETBACK);
    brickFace(limestone, point(a, 0.12), point(b, 0.12), top - 1.13, lintel, 0.52, { scale: 10.8 });
    band(a, b, 0, 0.52, 0.18, stone);
    for (const y of [1.47, 2.46, 3.45, 4.47, 8.43, spring, 15.38]) band(a, b, y, y + 0.06, 0.17, stone);
  }
  vault(mass, f, mid, spring, RADIUS, RADIUS, 0.12, -1.17, precast, 18);
  band(l, r, crown, top, 0.12, precast, -SETBACK);
  const inner = RADIUS - 0.58;
  for (const [a, b] of [[l, l + 0.58], [r - 0.58, r]]) band(a, b, 0, spring + inner, -1.18, slate, -SETBACK);
  vault(mass, f, mid, spring, inner, inner, -1.16, -SETBACK, slate, 18);
  band(l, r, spring + inner, crown, -1.16, slate, -SETBACK);
  band(0, length, EAVE - 0.42, top, -SETBACK, precast, -7.1);
  coping(f, top);
  const doors = face(mass, point(l, -SETBACK), point(r, -SETBACK));
  for (const [a, b, n] of [[0.06, 3.25, 8], [3.25, 4.52, 8], [5.65, 8.63, 4],
    [8.63, spring, 4], [spring, spring + inner, 4]]) {
    lights(glass, doors, 0.58, 2 * RADIUS - 0.58, a, b, n, bronze);
    doors.band(0, 2 * RADIUS, Math.max(0, a - 0.07), a + 0.07, 0.15, bronze);
  }
  for (const side of [-1, 1]) {
    const bar = t => doors.rect(t - 0.054, t + 0.054, 0.16, 0.085);
    mass.loft(bar(RADIUS), bar(RADIUS + side * inner * 0.707), spring, spring + inner * 0.707, bronze);
  }
  doors.band(0, RADIUS * 2, 0.02, 0.28, 0.14, bronze);
  for (let i = 1; i < 8; i++) {
    const t = 0.58 + i * inner / 4;
    doors.band(t - 0.047, t + 0.047, 0.25, 3.25, 0.14, bronze);
    if (i % 2) for (const x of [t - 0.15, t + 0.15]) doors.band(x - 0.034, x + 0.034, 0.94, 1.8, 0.22, cornice);
  }
  band(l, r, 0, 0.035, 0.17, stone, -SETBACK);
  const hood = (width, depth) => Array.from({ length: 33 }, (_, i) => {
    const a = i * Math.PI / 32;
    return point(mid - width * Math.cos(a), 0.12 + depth * Math.sin(a));
  });
  band(l, r, 4.37, 5.72, 0.12, slate, -SETBACK);
  mass.block(hood(4.66, 3.68), { base: 4.31, top: 4.39, tone: cornice, edges: false, soffit: true });
  // A cylindrical drum with a rolled bronze rim above the door recess.
  for (const [base, h, width, depth, tone] of [
    [4.37, 4.54, 4.96, 3.95, bronze], [4.54, 5.53, 4.85, 3.84, lintel],
    [5.53, 5.68, 4.96, 3.95, bronze], [5.68, 5.77, 4.89, 3.88, patina],
  ]) {
    mass.block(hood(width, depth), { base, top: h, tone, edges: false, soffit: true });
  }
}

// Recess the two portals behind the surveyed walking boundary.
export function southAnchor(mass, bricks, glass, decks, limestone, { ring }) {
  const shell = [];
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  for (let i = 0; i < ring.length; i++) {
    shell.push(ring[i]);
    if (i !== 3 && i !== 9) continue;
    const f = wall(i), mid = f.length / 2;
    // Leave room for the two jamb returns so the backing never
    // coincides with the exposed stone inside the opening.
    const cut = RADIUS + 0.18;
    for (const [t, d] of [[-cut, 0], [-cut, -SETBACK], [cut, -SETBACK], [cut, 0]]) {
      shell.push(f.point(mid + t, d));
    }
    entrance(mass, glass, limestone, f);
  }
  mass.block(shell, { top: EAVE - 0.42, tone: masonry[1], roof: roofs[2], edges: false });
  roofSheets(decks, shell, EAVE - 0.38, 0, 1.28);
  for (const [i, count] of [[1, 3], [5, 1], [6, 1], [7, 4], [11, 3]]) {
    wing(mass, bricks, limestone, wall(i), count);
  }
  for (const i of [6, 7]) corner(mass, wall(i - 1), wall(i));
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
