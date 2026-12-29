import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { brick, masonry, roofs, slate, stone, bronze, precast, cornice, lintel, patina, recess } = FRONTAGE;
const ARCH_STEPS = 18, PORTAL_TOP = 20.81;
const EAVE = 18.35, SETBACK = 3.92, RADIUS = 5.42;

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

// The metal screens turn the corner with the blind openings.
function lattice(mass, { band, rect }, l, r, sill, count) {
  const pitch = (r - l) / count;
  band(l, r, sill + 0.94, sill + 1.04, 0.48, patina, 0.35);
  const strut = u => rect(u - 0.047, u + 0.047, 0.43, 0.36);
  for (let i = 0; i < count; i++) {
    const a = strut(l + i * pitch), b = strut(l + (i + 1) * pitch);
    mass.loft(a, b, sill, sill + 0.94, patina);
    mass.loft(b, a, sill, sill + 0.94, patina);
  }
}

// Leave the brick at the back of the niches on the original wall plane.
// Build the outer skin around the openings so the piers, sills and vaults
// cast across the setbacks, including at grazing angles along the tracks.
function wing(mass, bricks, limestone, f, count) {
  const { length, point, band } = f;
  const pitch = length / count, depth = 0.66;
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
      band(l - 0.17, r + 0.17, sill - 0.14, sill, 0.8, brick[1]);
      start = r;
      // Return the architrave into the recess. The upper openings
      // have flat heads, the lower pair spring from brick imposts.
      if (!rise) {
        band(l - 0.13, r + 0.13, head, head + 0.19, 0.78, brick[1], 0.63);
        continue;
      }
      for (const u of [l, r]) {
        band(u - 0.19, u + 0.19, head - rise - 0.16, head - rise + 0.07, 0.81, brick[1], 0.58);
      }
      vault(mass, f, x, head - rise, half, rise, depth - 0.008, 0, masonry[1], 8);
      lattice(mass, f, l, r, sill, 2);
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

// The broad terra-cotta return faces the bend in the tracks. Carry the
// wings' stone base around it, then rise to a separate parapet above
// the blind arcade. The roof steps back behind the two end piers.
function trackCorner(mass, bricks, limestone, decks, f) {
  const { length, band, point, rect } = f;
  const spring = 11.06, sill = 6.12, top = PORTAL_TOP - 0.48;
  const shoulder = 1.48, pitch = (length - 2 * shoulder) / 3;
  const radius = (pitch - 1.04) / 2, front = 0.86;
  plinth(f, limestone);
  const clay = (l, r, base, head, out) => {
    band(l, r, base, head, out, masonry[0]);
    brickFace(bricks, point(l, out), point(r, out), head, masonry[0], base, { offset: l, rise: base });
  };
  clay(0, length, 4.94, sill, front);
  let start = 0;
  for (let i = 0; i < 3; i++) {
    const x = shoulder + pitch * (i + 0.5);
    const l = x - radius, r = x + radius;
    clay(start, l, sill, spring + radius, front);
    brickFace(bricks, point(l), point(r), spring + radius, masonry[2], sill, { offset: l, rise: sill });
    vault(mass, f, x, spring, radius, radius, front - 0.01, 0, masonry[0], 12);
    band(l - 0.18, r + 0.18, sill - 0.21, sill, 1.01, cornice);
    lattice(mass, f, l, r, sill, 3);
    for (const jamb of [l, r]) {
      band(jamb - 0.19, jamb + 0.19, spring - 0.26, spring, 1.02, precast, 0.52);
    }
    start = r;
  }
  clay(start, length, sill, spring + radius, front);
  clay(0, length, spring + radius, 13.73, front);
  band(0, length, 13.73, 14.03, 1.07, cornice);
  // Recess the wide brick field above the arches between the returns.
  const inset = shoulder + 0.82;
  clay(0, length, 14.03, 14.62, front);
  clay(0, inset, 14.62, 18.62, front);
  clay(inset, length - inset, 14.62, 18.62, 0.32);
  clay(length - inset, length, 14.62, 18.62, front);
  clay(0, length, 18.62, top - 1.13, front);
  for (const l of [0, length - shoulder]) {
    const r = l + shoulder;
    band(l, r, 4.94, top - 1.13, 1.08, precast, -0.25);
    brickFace(limestone, point(l, 1.08), point(r, 1.08), top - 1.13, lintel, 4.94, { scale: 11 });
    band(l - 0.06, r + 0.06, 13.73, 14.03, 1.18, lintel, 0.98);
  }
  // Return the crown onto the flat deck, including its hidden back.
  band(0, length, EAVE - 0.42, top - 0.22, 0, brick[0], -4.36);
  roofSheets(decks, rect(0, length, -1.23, -4.36), top - 0.2, 0);
  coping(f, top);
}

// Follow the same chords as the vaulted reveal. The dark rim and
// glass narrow together, behind the radial bars of the fanlight.
function fanlight(mass, glass, f, spring, radius) {
  const { length, rect, band } = f;
  const mid = length / 2;
  lights(glass, f, mid - radius, mid + radius, 5.65, spring, 4, bronze);
  const bar = x => rect(mid + x - 0.055, mid + x + 0.055, 0.2, 0.05);
  const pane = w => rect(mid - w, mid + w, 0.068, 0.04);
  for (let i = 0; i < ARCH_STEPS; i++) {
    const a = i * Math.PI / (2 * ARCH_STEPS), b = (i + 1) * Math.PI / (2 * ARCH_STEPS);
    const l = radius * Math.cos(a), r = radius * Math.cos(b);
    const y = spring + radius * Math.sin(a), top = spring + radius * Math.sin(b);
    glass.loft(pane(l), pane(Math.max(0.001, r)), y, top, FRONTAGE.windows[1]);
    for (const side of [-1, 1]) mass.loft(bar(side * l), bar(side * r), y, top, bronze);
  }
  for (const y of [8.55, spring]) band(mid - radius, mid + radius, y - 0.08, y + 0.08, 0.21, bronze);
  for (const side of [-1, 1]) {
    const x = side * radius / 2;
    band(mid + x - 0.06, mid + x + 0.06, 5.65, spring + radius * Math.sqrt(3) / 2, 0.19, bronze);
    mass.loft(bar(0), bar(side * radius * Math.SQRT1_2), spring, spring + radius * Math.SQRT1_2, bronze);
  }
  band(mid - 0.06, mid + 0.06, 5.65, spring + radius, 0.19, bronze);
}

// Nested stone and granite arches step back to a radial transom.
function entrance(mass, glass, limestone, f) {
  const { length, point, band } = f;
  const mid = length / 2, l = mid - RADIUS, r = mid + RADIUS;
  const spring = 11.06, crown = spring + RADIUS, top = PORTAL_TOP;
  for (const [a, b] of [[0, l], [r, length]]) {
    band(a, b, 0, top, 0.12, precast, -SETBACK);
    brickFace(limestone, point(a, 0.12), point(b, 0.12), top - 1.13, lintel, 0.52, { scale: 10.8 });
    band(a, b, 0, 0.52, 0.18, stone);
    for (const y of [1.47, 2.46, 3.45, 4.47, 8.43, spring, 15.38]) band(a, b, y, y + 0.06, 0.17, stone);
  }
  vault(mass, f, mid, spring, RADIUS, RADIUS, 0.12, -1.17, lintel, ARCH_STEPS);
  band(l, r, crown, top, 0.12, lintel, -SETBACK);
  // Recess the whole dark stone lining. The outer stone joints
  // break at the spring and rake towards the centre of the arch.
  for (const angle of [0.22, 0.62, 0.94, 1.34]) {
    for (const sign of [-1, 1]) {
      const joint = r => {
        const x = mid + sign * r * Math.cos(angle);
        return f.rect(x - 0.024, x + 0.024, 0.144, 0.1);
      };
      const end = Math.min((mid - 0.02) / Math.cos(angle), (top - 1.13 - spring) / Math.sin(angle));
      mass.loft(joint(RADIUS), joint(end), spring + RADIUS * Math.sin(angle),
        spring + end * Math.sin(angle), stone);
    }
  }
  const inner = RADIUS - 0.86;
  for (const [a, b] of [[l, mid - inner], [mid + inner, r]]) {
    band(a, b, 0, spring + inner, -1.18, slate, -SETBACK);
    for (let j = 0; j < 9; j++) {
      const y = 1.22 * j;
      band(a, b, y, y + 1.19, -1.14, j % 2 ? recess : slate, -1.2);
    }
  }
  vault(mass, f, mid, spring, inner, inner, -1.16, -SETBACK, slate, ARCH_STEPS);
  band(l, r, spring + inner, crown, -1.16, slate, -SETBACK);
  band(0, length, EAVE - 0.42, top, -SETBACK, precast, -7.1);
  band(0, length, top, top + 0.11, -1.28, patina, -7.26);
  coping(f, top);
  const doors = face(mass, point(l, -SETBACK), point(r, -SETBACK));
  for (const [a, b] of [[0.06, 3.25], [3.25, 4.52]]) {
    lights(glass, doors, RADIUS - inner, RADIUS + inner, a, b, 8, bronze);
    doors.band(0, 2 * RADIUS, Math.max(0, a - 0.07), a + 0.07, 0.15, bronze);
  }
  fanlight(mass, glass, doors, spring, inner);
  doors.band(0, RADIUS * 2, 0.02, 0.28, 0.14, bronze);
  for (let i = 1; i < 8; i++) {
    const t = RADIUS - inner + i * inner / 4;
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
  // The roof bridges both recesses. Return the high entrance walls
  // back to the membrane and close the parapet on the garage sides.
  roofSheets(decks, ring, EAVE - 0.38, 0, 1.08);
  for (const i of [0, 12]) {
    const { length, band } = wall(i);
    band(0, length, EAVE - 0.42, EAVE + 0.94, 0, precast, -0.48);
    band(0, length, EAVE + 0.94, EAVE + 1.06, 0.06, patina, -0.57);
  }
  for (const [i, count] of [[1, 3], [5, 1], [7, 4], [11, 3]]) {
    wing(mass, bricks, limestone, wall(i), count);
  }
  trackCorner(mass, bricks, limestone, decks, wall(6));
  for (const i of [6, 7]) corner(mass, wall(i - 1), wall(i));
  for (const i of [2, 4, 8, 10]) {
    const f = wall(i);
    f.band(0, f.length, 0, PORTAL_TOP, 0.05, precast, -0.26);
    coping(f, PORTAL_TOP);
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
