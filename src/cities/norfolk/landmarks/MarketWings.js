import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { shopBank } from './MarketEntrance.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';

// The market's side elevations turn from the recessed river terrace
// to the drive. Measure both floors from the same column grid, including
// the portions where the terrace cuts away the lower few metres.
// Exterior references: https://www.buffaloconstruction.com/projects/waterside-district
function brick(mass, bricks, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, edges: false, soffit: base > 0 });
  around(mass, ring, f => brickFace(bricks, f.point(0), f.point(f.length), top, tone, base, { rise: base }));
}

// Horizontal stained boards close the service bays between glazing runs.
export function siding(f, a, b, base, top, seed) {
  const rows = Math.round((top - base) / 0.26);
  const dy = (top - base) / rows;
  for (let i = 0; i < rows; i++) {
    const y = base + i * dy;
    f.panel(a, b, y, y + dy - 0.018, t.masonry[(seed + i * 7) % 5 < 2 ? 1 : 0], 0.045, t.masonry[2]);
  }
  f.band(a, b, base, base + 0.19, 0.13, t.bronze);
}

// A timber lattice hangs from the wall above the doors. Keep the
// hangers on the masonry at each end and the whole pavement open.
function trellis(mass, shadows, f, a, b, depth) {
  const { band, point, rect } = f;
  const n = Math.ceil((b - a) / .39);
  for (let i = 0; i < n; i++) {
    const u = a + (i + .5) * (b - a) / n;
    band(u - .066, u + .066, 4.19, 4.41, depth - .08, t.masonry[1], -.44);
  }
  for (const d of [depth, depth / 2, .1]) {
    band(a, b, 4.02, 4.24, d, t.bronze, d - .14);
  }
  band(a, b, 4.23, 4.5, depth + .035, t.silver, depth - .12);
  const spans = Math.ceil((b - a) / 7);
  for (let i = 0; i <= spans; i++) {
    const u = a + .23 + (b - a - .46) * i / spans;
    band(u - .09, u + .09, 3.94, 4.19, depth, t.bronze, -.55);
    const end = i === 0 || i === spans;
    tube(mass, point(u, depth - .08), 4.47, point(u, end ? 0 : 1.61), end ? 7.86 : 4.81, .044, t.slate);
  }
  const pad = d => rect(a - d, b + d, depth - .34 + d, -.68 - d);
  shadows.patch(0, STREET, 0, 0, [[pad(0), .24], [pad(.78), .1], [pad(1.54), 0]]);
}

// Extend the river balcony around the west hip. Its outer rail
// returns diagonally to the wall at the first pair of tall doors.
function westDeck(mass, shadows, f, corner) {
  const { point, rect, band } = f;
  const lip = [corner, point(3.1, 3.16), point(14.8, 3.16), point(17.6, 1.46), point(17.6)];
  mass.block([...lip, point(0)], { base: 4.47, top: 4.94, tone: t.lintel,
    roof: t.cornice, edges: false, soffit: true });
  for (let i = 1; i < lip.length; i++) {
    const rail = face(mass, lip[i - 1], lip[i]), w = rail.length;
    rail.band(0, w, 5.99, 6.09, 0, t.bronze, -.12);
    for (const y of [5.17, 5.46, 5.75]) rail.band(0, w, y, y + .04, -.03, t.silver, -.08);
    const n = Math.ceil(w / 1.52);
    for (let j = 0; j <= n; j++) {
      const u = j * w / n;
      rail.band(u - .04, u + .04, 4.94, 6, 0, t.slate, -.11);
    }
  }
  // Transfer the balcony to two bearings outside the stair opening.
  // A deep edge beam spans the open stair.
  band(3.1, 14.8, 4.18, 4.48, 3.12, t.bronze, 2.87);
  for (const u of [6, 15.94]) {
    const reach = u === 6 ? 3.05 : 2.36;
    band(u - 0.19, u + 0.19, 0.96, 4.47, -1.13, t.bronze, -1.51);
    band(u - 0.16, u + 0.16, 4.11, 4.48, reach, t.bronze, -5.46);
    tube(mass, point(u, -1.21), 2.56, point(u, reach - 0.39), 4.21, 0.09, t.slate);
  }
  const shade = d => rect(2 - d, 16 + d, 2.64 + d, -.36 - d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), .33], [shade(.8), .16], [shade(1.65), 0]]);
}

// Recess the side sash behind a projecting steel surround. Fold the
// sill back to the glass and return the lintel onto the brickwork.
// The west bays carry a deeper masonry head facing Town Point.
function wingSash(mass, glass, f, a, b, sill, head, east) {
  const { band, point, rect } = f;
  const frame = east ? t.silver : t.bronze;
  const width = b - a, count = Math.round(width / 1.32);
  const rail = head - 1.02;
  band(a, b, sill, head, -0.6, t.recess, -0.73);
  for (let i = 0; i < count; i++) {
    const l = a + width * i / count, r = a + width * (i + 1) / count;
    const left = point(l + 0.046), right = point(r - 0.046);
    glass.panel(left, right, sill, rail, t.windows[2], -0.57, t.sky);
    glass.panel(left, right, rail + 0.11, head, t.slate, -0.57, t.windows[1]);
    if (i) band(l - 0.046, l + 0.046, sill, head, -0.39, frame, -0.61);
  }
  for (const x of [a, b]) band(x - 0.095, x + 0.095, sill - 0.12, head, 0.09, frame, -0.64);
  band(a, b, rail, rail + 0.11, -0.32, frame, -0.61);
  band(a - 0.1, b + 0.1, head - 0.09, head + 0.15, 0.21, frame, -0.61);
  mass.loft(rect(a - 0.09, b + 0.09, 0.23, -0.69), rect(a, b, -0.32, -0.69),
    sill - 0.19, sill, east ? t.lintel : t.cornice, { cap: true, soffit: true });
}

// The short western frontage has two timber-framed openings under
// a deep brick head. The suspended metal canopy spans both door banks
// and turns up against the sill course, with no posts on the walk.
function driveBays(mass, bricks, glass, shadows, f) {
  const { point, band, rect, length } = f;
  const mid = length / 2, timber = t.masonry[3], tone = t.masonry[1];
  for (const u of [0, mid, length]) {
    const a = Math.max(0, u - 0.56), b = Math.min(length, u + 0.56);
    brick(mass, bricks, rect(a, b, 0, -1.21), 0.62, 8.31, tone);
    band(a, b, 0, 0.62, 0.04, t.bronze, -1.21);
    const x = (a + b) / 2;
    tube(mass, point(x, 2.76), 4.63, point(x, 0), 8.93, 0.051, t.slate);
  }
  brick(mass, bricks, rect(0, length, 0, -0.8), 8.31, 10.21, tone);
  for (const x of [0, mid]) {
    const a = x + 0.56, b = x + mid - 0.56;
    shopBank(mass, glass, f, a, b, -1.14, x ? 2 : 1, timber);
    band(a, b, 4.29, 4.99, 0, t.bronze, -1.15);
    const wall = face(mass, point(a, -0.56), point(b, -0.56));
    lights(glass, wall, 0, wall.length, 4.99, 8.31, 3, t.bronze, 1);
    for (let i = 0; i <= 3; i++) {
      const u = a + (b - a) * i / 3;
      band(u - 0.082, u + 0.082, 4.96, 8.35, -0.12, timber, -0.6);
    }
    band(a, b, 7.62, 7.76, -0.15, timber, -0.6);
    band(a - 0.09, b + 0.09, 8.22, 8.39, 0.08, timber, -0.64);
  }
  const shade = d => rect(-d, length + d, 2.95 + d, -0.7 - d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.34], [shade(0.9), 0.16], [shade(1.7), 0]]);
}

export const eastDoors = { start: 13.4, end: 25.5 };
export const eastCourtStart = 32;

// The timber wall beside the doors folds out into a high window bay.
// Keep the pale metal head continuous around the two glazed returns.
// Exterior reference: https://www.buffaloconstruction.com/projects/waterside-district
function eastEntrance(mass, bricks, glass, shadows, f) {
  const { point, band, rect } = f;
  const { start, end } = eastDoors, mid = (start + end) / 2;
  for (const [a, b] of [[start + 0.52, mid - 0.16], [mid + 0.16, end - 0.52]]) {
    shopBank(mass, glass, f, a, b, -1.14, 2, t.bronze);
  }
  band(mid - 0.16, mid + 0.16, 0, 4.49, 0, t.bronze, -1.16);
  const jamb = eastCourtStart - 0.86;
  for (const [l, r] of [[start - 0.55, start + 0.55], [end - 0.55, jamb]]) {
    band(l, r, 0, 0.62, 0.04, t.bronze, -1.16);
    band(l, r, 0.62, 10.2, 0, t.masonry[2], -1.16);
    siding(f, l, r, 0.62, 9.74, 1);
    for (const u of [l, r - 0.09]) band(u, u + 0.09, 0.62, 9.74, 0.12, t.bronze, -0.14);
  }
  brick(mass, bricks, rect(jamb, eastCourtStart, 0, -1.23), 0, 10.2, t.masonry[4]);
  band(jamb, eastCourtStart, 0, 0.62, 0.05, t.bronze, -1.24);
  const bay = [point(start, 0), point(start + 1.74, 1.58),
    point(end - 1.74, 1.58), point(end, 0)];
  const outline = [...bay, point(end, -0.76), point(start, -0.76)];
  mass.block(outline, { base: 4.43, top: 8.65, tone: t.bronze, edges: false, soffit: true });
  const head = [point(start - 0.25), point(start + 1.6, 1.94),
    point(end - 1.6, 1.94), point(end + 0.25), ...outline.slice(4)];
  mass.loft(outline, head, 8.65, 10.23, t.paint[1]);
  for (let i = 0; i < 3; i++) {
    const wall = face(mass, bay[i], bay[i + 1]);
    const n = i === 1 ? 6 : 2, w = wall.length;
    lights(glass, wall, 0, w, 4.84, 8.64, n, t.slate, i);
    wall.band(0, w, 4.43, 4.84, 0.16, t.bronze, -0.16);
    wall.band(0, w, 8.62, 8.81, 0.21, t.lintel, -0.11);
    for (let j = 0; j <= n; j++) {
      const u = w * j / n;
      wall.band(u - 0.086, u + 0.086, 4.8, 8.68, 0.31, t.masonry[3], -0.09);
    }
  }
  trellis(mass, shadows, f, start - 0.25, end + 0.25, 3.64);
  // Carry the eave beyond the bay. The rake dies into the main hip
  // above the timber jambs, with a deep, dark soffit below the fold.
  const hood = rect(start - 0.6, end + 0.6, 3.24, 1.93);
  mass.loft(hood, rect(start - 0.6, end + 0.6, 1.81, 1.52),
    10.28, 10.97, t.roofs[0], { cap: true, soffit: true });
  band(start - 0.6, end + 0.6, 10.02, 10.28, 3.24, t.slate, 1.82);
  band(start - 0.62, end + 0.62, 10.21, 10.34, 3.28, t.silver, 3.18);
}

export function marketWing(mass, bricks, glass, shadows, plan, lip, i) {
  const f = face(mass, plan[i], plan[(i + 1) % plan.length]);
  if (i === 1) return driveBays(mass, bricks, glass, shadows, f);
  const { point, band, length: w, rect } = f;
  const east = i === 8, west = i === 19;
  const tone = east ? t.masonry[0] : t.masonry[1];
  if (w < 3.6) {
    brick(mass, bricks, rect(0, w, 0, -1.16), 0, 10.19, tone);
    return;
  }
  const cuts = east ? [0, eastDoors.start / 2, eastDoors.start]
    : west ? [0, 6, 11.8, 17.6, 24.4, 31.2, w] : [0, w / 2, w];
  const [x, z] = point(w / 2);
  shadows.pad(x, STREET, z, w, .36, Math.atan2(plan[i][1] - z, x - plan[i][0]), 1.42, .5);
  for (let k = 0; k < cuts.length; k++) {
    if (west && k < 3) continue; // recessed court and pale gallery above
    const a = cuts[k], b = cuts[k + 1];
    if (east && k === cuts.length - 1) break; // the entrance supplies the shared jamb
    const l = Math.max(0, a - 0.55), r = Math.min(w, a + 0.55);
    brick(mass, bricks, rect(l, r, 0, -1.23), 0, 10.2, tone);
    band(l, r, 0, 0.61, 0.045, t.bronze, -1.24);
    if (k === cuts.length - 1) break;
    const left = a + 0.51, right = b - 0.48;
    // Turn the timber shopfronts around the clipped corner. Keep the
    // double doors set back from the display lights on either side.
    if (!east && k === (west ? 3 : 0)) {
      shopBank(mass, glass, f, left, right, -1.14, k, t.masonry[3]);
    } else {
      // Broad folding lights over a continuous timber kick wall.
      const display = face(mass, point(left, -0.78), point(right, -0.78));
      const wood = t.masonry[3];
      siding(display, 0, display.length, 0, 0.74, k);
      display.band(0, display.length, 0.69, 0.81, 0.26, wood);
      lights(glass, display, 0, display.length, 0.81, 4.2, 5, t.bronze, k);
      for (let j = 0; j <= 5; j++) {
        const u = j * display.length / 5;
        display.band(u - 0.054, u + 0.054, 0.79, 4.26, 0.19, wood);
      }
      display.band(0, display.length, 2.87, 3.04, 0.22, wood);
    }
    const head = east ? 9.32 : 8.8;
    if (east) band(a, b, head, 10.19, -0.17, t.cornice, -0.75);
    else brick(mass, bricks, rect(a, b, -0.17, -0.75), head, 10.19, tone);
    wingSash(mass, glass, f, left, right, 5.39, head, east);
    band(a, b, 4.06, 4.46, -0.16, t.bronze, -1.19);
    band(a, b, 4.93, 5.2, -0.21, t.cornice, -0.71);
  }
  if (west) {
    westDeck(mass, shadows, f, lip[i]);
  } else if (east) {
    band(0, w, 9.86, 10.23, .44, t.lintel, -.52);
    band(0, w, 9.73, 9.86, .24, t.slate, -.21);
    eastEntrance(mass, bricks, glass, shadows, f);
    mass.loft(rect(0, eastDoors.start, 0.46, -0.25), rect(0, eastDoors.start, 1.31, -0.25),
      4.09, 4.49, t.recess, { soffit: true });
    band(0, eastDoors.start, 4.49, 4.94, 1.36, t.lintel, -0.25);
    band(0, eastDoors.start, 4.94, 5.02, 1.4, t.silver, -0.25);
  }
}
