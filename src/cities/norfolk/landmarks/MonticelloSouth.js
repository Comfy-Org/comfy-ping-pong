import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { brick, masonry, roofs, slate, stone, bronze, precast, cornice, lintel, patina, recess } = FRONTAGE;
const ARCH_STEPS = 18, PORTAL_TOP = 21.32;
const EAVE = 18.35, SETBACK = 3.92, RADIUS = 4.96;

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
function wing(mass, bricks, limestone, f, count, blankBay) {
  const { length, point, band } = f;
  const pitch = length / count, depth = 0.66;
  plinth(f, limestone);
  const panel = (a, b, low, high) => {
    band(a, b, low, high, depth, brick[0]);
    brickFace(bricks, point(a, depth), point(b, depth), high, brick[1], low, { offset: a, rise: low });
  };
  panel(0, length, 4.94, 6.36);
  // A recessed joint divides the tall arch course from the square
  // upper lights. Keep the same brick bond on either side of the cut.
  panel(0, length, 10.74, 11.86);
  band(0, length, 11.86, 11.96, depth - .09, masonry[2]);
  panel(0, length, 11.96, 13.68);
  panel(0, length, 15.85, EAVE - 1.13);
  const openings = [], squares = [];
  for (let j = 0; j < count; j++) {
    const mid = (j + 0.5) * pitch;
    openings.push(mid - 1.92, mid + 1.92);
    // The end panel abutting the lower arcade is solid over the two arches.
    if (j !== blankBay) squares.push(mid - 1.92, mid + 1.92);
  }
  for (const [sill, head, half, rise] of [[6.36, 10.74, 1.21, .94], [13.68, 15.85, .94, 0]]) {
    let start = 0;
    for (const x of rise ? openings : squares) {
      const l = x - half, r = x + half;
      panel(start, l, sill, head);
      brickFace(bricks, point(l), point(r), head, masonry[1], sill, { offset: l, rise: sill });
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
      vault(mass, f, x, head - rise, half, rise, depth - 0.008, 0, brick[1], 12);
      lattice(mass, f, l, r, sill, 2);
    }
    panel(start, length, sill, head);
  }
  for (let j = 0; j <= count; j++) {
    const t = pitch * j;
    const a = Math.max(0, t - 0.64), b = Math.min(length, t + 0.64);
    pier((low, high, out, tone) => band(a, b, low, high, out, tone, depth));
  }
  coping(mass, f, EAVE);
  // The higher rear parapet is set back from the projecting cornice.
  band(0, length, EAVE, EAVE + 1.58, -0.72, precast, -1.32);
  band(0, length, EAVE + 1.58, EAVE + 1.7, -0.63, cornice, -1.4);
}

function pier(course) {
  const step = (EAVE - 1.13 - 4.94) / 10;
  for (let k = 0; k < 10; k++) {
    const y = 4.94 + step * k;
    course(y, y + step - 0.057, 1.01, precast);
    course(y + step - 0.057, y + step, 0.70, stone);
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

function coping(mass, { length, band, rect }, top) {
  // The cornice flares out over a recessed frieze, then folds back
  // behind the drip. Keep the rake continuous over each group of bays.
  const course = (d, out) => rect(-d, length + d, out, -.46);
  band(-.19, length + .19, top - 1.13, top - .96, .97, cornice, -.46);
  mass.loft(course(.19, .97), course(.32, 1.09), top - .96, top - .77, precast, { cap: true });
  band(-.28, length + .28, top - .77, top - .45, .94, precast, -.46);
  mass.loft(course(.28, .94), course(.58, 1.26), top - .45, top - .19, lintel);
  band(-.58, length + .58, top - .19, top, 1.26, cornice, -.77);
  band(-.6, length + .6, top, top + .075, 1.28, roofs[1], -.79);
}

// The two entrances and the clipped corner have raised parapets.
// The main membrane runs between the short returns of each one.
function parapet(f, top, run) {
  const { length, band } = f;
  const low = EAVE - .42;
  band(0, length, low, top, 0, precast, -.46);
  for (const a of [0, length - .46]) {
    band(a, a + .46, low, top, -.46, precast, -run);
    band(a - .05, a + .51, top, top + .075, -.79, roofs[1], -run - .06);
  }
}

// The broad terra-cotta return faces the bend in the tracks. Carry the
// wings' stone base around it, then rise to a separate parapet above
// the blind arcade. The roof steps back behind the two end piers.
function trackCorner(mass, bricks, limestone, f) {
  const { length, band, point } = f;
  const spring = 11.06, sill = 6.12, top = PORTAL_TOP - 0.48;
  const shoulder = 1.48, pitch = (length - 2 * shoulder) / 3;
  const radius = (pitch - 1.04) / 2, front = 0.86;
  plinth(f, limestone);
  const clay = (l, r, base, head, out) => {
    band(l, r, base, head, out, brick[0]);
    brickFace(bricks, point(l, out), point(r, out), head, brick[1], base, { offset: l, rise: base });
  };
  clay(0, length, 4.94, sill, front);
  let start = 0;
  for (let i = 0; i < 3; i++) {
    const x = shoulder + pitch * (i + 0.5);
    const l = x - radius, r = x + radius;
    clay(start, l, sill, spring + radius, front);
    brickFace(bricks, point(l), point(r), spring + radius, masonry[1], sill, { offset: l, rise: sill });
    vault(mass, f, x, spring, radius, radius, front - 0.01, 0, brick[1], 12);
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
  // Return the paired square recesses from the avenue around the
  // chamfer. A broad, uninterrupted clay panel spans the centre arch.
  for (const x of [inset + .9, length - inset - .9]) {
    const l = x - .9, r = x + .9;
    clay(l, r, 14.62, 15.24, front);
    clay(l, r, 15.24, 17.43, .18);
    clay(l, r, 17.43, 18.62, front);
    band(l - .12, r + .12, 15.13, 15.24, .94, brick[0]);
  }
  clay(inset + 1.8, length - inset - 1.8, 14.62, 18.62, front);
  clay(length - inset, length, 14.62, 18.62, front);
  clay(0, length, 18.62, top - 1.13, front);
  for (const l of [0, length - shoulder]) {
    const r = l + shoulder;
    band(l, r, 4.94, top - 1.13, 1.08, precast, -0.25);
    brickFace(limestone, point(l, 1.08), point(r, 1.08), top - 1.13, lintel, 4.94, { scale: 11 });
    band(l - 0.06, r + 0.06, 13.73, 14.03, 1.18, lintel, 0.98);
  }
  parapet(f, top, 2.35);
  coping(mass, f, top);
}

// The upper glass sits just behind the polished surround. Only the
// lower doors run all the way back to the rear wall of the vestibule.
function fanlight(mass, glass, f, spring, radius, sill) {
  const { length, rect, band } = f;
  const mid = length / 2;
  const bar = x => rect(mid + x - .05, mid + x + .05, .17, .045);
  const pane = w => rect(mid - w, mid + w, .068, .04);
  const divisions = [-1, -.62, -.22, .22, .62, 1];
  for (let i = 1; i < divisions.length; i++) {
    lights(glass, f, mid + radius * divisions[i - 1], mid + radius * divisions[i], sill, spring, 1, bronze, 1);
  }
  for (let i = 0; i < ARCH_STEPS; i++) {
    const a = i * Math.PI / (2 * ARCH_STEPS), b = (i + 1) * Math.PI / (2 * ARCH_STEPS);
    const l = radius * Math.cos(a), r = radius * Math.cos(b);
    const y = spring + radius * Math.sin(a), top = spring + radius * Math.sin(b);
    glass.loft(pane(l), pane(Math.max(.001, r)), y, top, FRONTAGE.windows[1]);
    for (const side of [-1, 1]) mass.loft(bar(side * l), bar(side * r), y, top, bronze);
  }
  for (const y of [(sill + spring) / 2, spring]) band(0, length, y - .06, y + .06, .18, bronze);
  // Two concentric arcs, with the spokes starting at the small inner head.
  for (const side of [-1, 1]) {
    for (const ratio of [.22, .62]) {
      for (let i = 0; i < 9; i++) {
        const a = i * Math.PI / 18, b = (i + 1) * Math.PI / 18;
        const arc = t => bar(side * ratio * radius * Math.cos(t));
        mass.loft(arc(a), arc(b), spring + ratio * radius * Math.sin(a),
          spring + ratio * radius * Math.sin(b), bronze);
      }
    }
    const end = side * radius * Math.SQRT1_2;
    mass.loft(bar(.22 * end), bar(end), spring + .22 * Math.abs(end), spring + Math.abs(end), bronze);
    for (const ratio of [.22, .62]) {
      const x = mid + side * radius * ratio;
      band(x - .05, x + .05, sill, spring, .16, bronze);
    }
  }
  band(mid - .05, mid + .05, spring + .22 * radius, spring + radius, .16, bronze);
}

// The two small blind arches are cut into the plinth on either side
// of each portal. Carry the bed joints around to the dark door lining.
function portalSide(mass, f, a, b, spring) {
  const { band } = f;
  const axis = (a + b) / 2, radius = .71;
  const l = axis - radius, r = axis + radius;
  band(a + .025, b - .025, 0, 4.415, .02, cornice, -SETBACK);
  band(a, b, 0, .54, .16, precast, -.94);
  for (const [start, end] of [[a, l], [r, b]]) {
    for (const y of [.54, 1.52, 2.5, 3.48]) {
      band(start, end, y, y + .935, .17, lintel, -.94);
    }
  }
  band(l - .1, r + .1, .49, .66, .21, precast);
  vault(mass, f, axis, 2.77, radius, radius, .168, .025, lintel, 8);
  band(l, r, 3.48, 4.415, .17, lintel);
  band(a, b, 4.415, 4.47, .04, cornice, -SETBACK);
  band(a, b, 4.47, 4.69, .39, cornice, -SETBACK);
  band(a, b, 4.69, 4.94, .51, lintel, -SETBACK);
  band(a, b, 4.94, EAVE - .42, .12, lintel, -SETBACK);
  for (const y of [8.14, spring]) band(a, b, y, y + .035, .134, cornice);
}

// A broad curved fascia sits proud of a straight stone beam. Return
// its flat soffit right back to the doors, with a recessed lower lip.
function portalHood(mass, { band, point }, mid) {
  const hood = (width, depth) => Array.from({ length: 25 }, (_, i) => {
    const a = i * Math.PI / 24;
    return point(mid - width * Math.cos(a), .22 + depth * Math.sin(a));
  });
  const l = mid - RADIUS, r = mid + RADIUS;
  band(l, r, 4.48, 6.34, .23, precast, -SETBACK);
  band(l, r, 4.48, 4.64, .35, cornice, .23);
  band(l, r, 6.28, 6.48, .38, cornice, -1.64);
  const rim = hood(4.08, 3.38);
  mass.loft(hood(3.86, 3.16), rim, 4.48, 4.65, cornice, { soffit: true });
  mass.block(rim, { base: 4.65, top: 6.15, tone: lintel, edges: false });
  mass.loft(rim, hood(4.24, 3.54), 6.15, 6.34, precast, { cap: true });
  mass.block(hood(4.28, 3.58), { base: 6.34, top: 6.48, tone: cornice, roof: roofs[1], edges: false });
}

// Nested stone and granite arches step back to a radial transom.
function entrance(mass, glass, limestone, f) {
  const { length, point, band } = f;
  const mid = length / 2, l = mid - RADIUS, r = mid + RADIUS;
  const spring = 11.62, crown = spring + RADIUS, top = PORTAL_TOP;
  portalSide(mass, f, 0, l, spring);
  portalSide(mass, f, r, length, spring);
  vault(mass, f, mid, spring, RADIUS, RADIUS, .116, -1.17, lintel, ARCH_STEPS);
  band(l, r, crown, EAVE - .42, .12, lintel, -SETBACK);
  band(0, length, EAVE - .42, top, .12, lintel, 0);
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
  const inner = RADIUS - .86, sill = 6.48;
  for (const [a, b] of [[l, mid - inner], [mid + inner, r]]) {
    band(a + .025, b - .025, 0, 3.45, -.96, recess, -SETBACK);
    for (let j = 0; j < 3; j++) {
      const y = 1.15 * j;
      band(a, b, y, y + 1.09, -.88, slate, -SETBACK);
      brickFace(limestone, point(a, -.88), point(b, -.88), y + 1.09, FRONTAGE.windows[0], y, { scale: 8 });
    }
    band(a, b, sill, spring + inner, -1.16, slate, -SETBACK);
  }
  band(l, r, 3.45, 4.48, -.88, slate, -SETBACK);
  brickFace(limestone, point(l, -.88), point(r, -.88), 4.48, FRONTAGE.windows[0], 3.45, { scale: 8 });
  vault(mass, f, mid, spring, inner, inner, -1.16, -SETBACK, slate, ARCH_STEPS);
  band(l, r, spring + inner, crown, -1.16, slate, -SETBACK);
  const window = face(mass, point(mid - inner, -1.53), point(mid + inner, -1.53));
  fanlight(mass, glass, window, spring, inner, sill);
  portalHood(mass, f, mid);
  parapet(f, top, 2.84);
  coping(mass, f, top);
  const doors = face(mass, point(l, -SETBACK), point(r, -SETBACK));
  lights(glass, doors, RADIUS - inner, RADIUS + inner, .06, 3.45, 8, bronze);
  doors.band(0, 2 * RADIUS, 2.74, 2.88, .15, bronze);
  doors.band(0, RADIUS * 2, 0.02, 0.28, 0.14, bronze);
  for (let i = 1; i < 8; i++) {
    const t = RADIUS - inner + i * inner / 4;
    doors.band(t - 0.047, t + 0.047, 0.25, 3.45, 0.14, bronze);
    if (i % 2) for (const x of [t - 0.15, t + 0.15]) doors.band(x - 0.034, x + 0.034, 0.94, 1.8, 0.22, cornice);
  }
  band(l, r, 0, 0.035, 0.17, stone, -SETBACK);
}

// Two unequal banks of low paired-fan units flank a clear central
// membrane in the city aerial. Set them back from both portal returns.
// https://www.norfolk.gov/6267/MacArthur-Center
function roofPlant(mass, { band, point, rect }) {
  const bed = EAVE - .38;
  for (const [x, runs] of [[8.4, [11, 23, 36, 49, 62, 74, 85]],
    [71, [12, 25, 38, 52, 65, 79, 92]]]) {
    for (const d of runs) {
      const curb = rect(x - 1.85, x + 1.85, 2.48 - d, -2.48 - d);
      const casework = rect(x - 1.48, x + 1.48, 2.11 - d, -2.11 - d);
      mass.loft(curb, casework, bed, bed + .28, roofs[1]);
      band(x - 1.48, x + 1.48, bed + .28, bed + 1.67, 2.11 - d, lintel, -2.11 - d);
      band(x - 1.54, x + 1.54, bed + 1.67, bed + 1.8, 2.17 - d, cornice, -2.17 - d);
      for (const sign of [-1, 1]) {
        const fan = radius => Array.from({ length: 12 }, (_, i) => {
          const a = i * Math.PI / 6;
          return point(x + radius * Math.cos(a), sign * .98 - d - radius * Math.sin(a));
        });
        mass.loft(fan(.82), fan(.72), bed + 1.8, bed + 1.93, roofs[1], { cap: true });
        mass.block(fan(.57), { base: bed + 1.93, top: bed + 1.95, tone: recess, edges: false });
      }
    }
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
  roofSheets(decks, ring, EAVE - .38, 0, 2.38);
  for (const i of [0, 12]) {
    const { length, band } = wall(i);
    band(0, length, EAVE - 0.42, EAVE + 0.94, 0, precast, -0.48);
    band(0, length, EAVE + 0.94, EAVE + 1.06, 0.06, patina, -0.57);
  }
  for (const [i, count, blankBay] of [[1, 3, 0], [5, 1], [7, 4], [11, 3, 2]]) {
    wing(mass, bricks, limestone, wall(i), count, blankBay);
  }
  trackCorner(mass, bricks, limestone, wall(6));
  for (const i of [6, 7]) corner(mass, wall(i - 1), wall(i));
  for (const i of [2, 4, 8, 10]) {
    const f = wall(i);
    f.band(0, f.length, 0, PORTAL_TOP, 0.05, precast, -0.26);
    coping(mass, f, PORTAL_TOP);
  }
  roofPlant(mass, wall(12));
}
