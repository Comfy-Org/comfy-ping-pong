import { FRONTAGE as t, leafTints } from '../materials.js';
import { openRail } from './FusionDuke.js';
import { displayInset, slidingDoor, streetFinish } from './ChurchStreet.js';
import { brickFace, face, lights, sash } from './StreetFront.js';

// The gold section midway along Church has a full-height window pier
// between two stacks of deep balconies. The bottom ones sit behind
// the garden bed, within the same reveal as the three above.
export const loggiaInset = 1.37;
const front = 0.42, brow = 13.54;
const decks = [0.27, 3.77, 7.15, 10.53];
const upperFace = 0.88, slab = 0.63;

function windowPier(mass, glass, f) {
  const { band, length: w, point } = f;
  const wall = face(mass, point(0, 0.16), point(w, 0.16));
  let base = 0.26;
  for (const [i, y] of decks.entries()) {
    const sill = i ? y + 0.52 : 0.58, head = y + 2.55;
    const half = i ? 0.89 : 1.21, l = w / 2 - half, r = w / 2 + half;
    band(0, w, base, sill, front, t.churchGold);
    for (const [a, b] of [[0, l], [r, w]]) band(a, b, sill, head, front, t.churchGold);
    lights(glass, wall, l, r, sill, head, 2, t.lintel, i);
    const rail = head - (i ? 0.92 : 0.49);
    wall.band(l, r, rail, rail + 0.067, 0.112, t.lintel);
    for (const x of [l, w / 2, r]) wall.band(x - 0.041, x + 0.041, sill, head, 0.136, t.lintel);
    band(l - 0.045, r + 0.045, sill - 0.077, sill, front + 0.052, t.lintel, 0.15);
    band(l, r, head - 0.055, head, front, t.lintel, 0.15);
    base = head;
  }
  band(0, w, base, brow, front, t.churchGold);
}

// Black mesh panels share one centre post. The post fixes to the slab
// face below the rail, with a short exposed tail in the street view.
export function balconyGuard(mass, f, l, r, y, line) {
  const { point, band } = f;
  const middle = (l + r) / 2;
  openRail(mass, point(l, line), point(r, line), y, y + 1.09, 2, t.tires);
  const wire = [point(l, line + 0.009), point(r, line + 0.009)];
  for (let j = 1; j < 8; j++) {
    const h = y + 0.11 + j * 0.113;
    mass.loft(wire, wire, h, h + 0.012, t.tires);
  }
  band(middle - 0.047, middle + 0.047, y - 0.198, y + 1.08, line + 0.061, t.tires, line - 0.028);
  for (const x of [l, middle, r]) {
    band(x - 0.067, x + 0.067, y, y + 0.046, line + 0.064, t.slate, line - 0.12);
  }
}

// The red corner has three balconies above an uninterrupted glazed
// storefront. Step the shell behind the doors and close the cut below
// the canopy so the street-level brick and glazing stay on their line.
export function towerPorch(mass, brick, glass, f, depth, top) {
  const { band, panel, point, length: w } = f;
  const inset = 0.94, l = 0.97, r = w - 0.49, red = t.paint[3];
  const back = face(mass, point(0, -inset), point(w, -inset));
  // Leave the shell joints behind the two jambs. Exposing the shell
  // at the reveal would put its concrete and the metal on one plane.
  const start = l - 0.06, end = r + 0.06;
  band(start, end, 0, 3.59, -displayInset, t.masonry[4], -inset);
  back.panel(l, r, 3.72, 13.55, red, 0.02);
  band(0, w, 13.55, top - 0.71, depth, red, -inset);
  band(r, w, 3.72, 13.55, depth, red, -inset);

  // Carry the bottom storey's brick and stone course around the
  // jamb. Above it the sheet joints line up with the adjacent sash.
  band(0, l, 3.72, 6.89, depth, t.masonry[4], -inset);
  brickFace(brick, point(0, depth), point(l, depth), 6.89, t.masonry[4], 3.72, { offset: w, rise: 0.13 });
  brickFace(brick, point(l, depth), point(l, -inset), 6.89, t.masonry[4], 3.72, { offset: w + l, rise: 0.13 });
  band(0, l, 6.89, 7.07, depth + 0.16, t.lintel, -inset);
  band(0, l, 7.07, 13.55, depth, red, -inset);
  for (const u of [l / 2, l, r]) {
    panel(u - 0.014, u + 0.014, u === r ? 3.72 : 7.07, top - 0.71, t.silver, depth + 0.029);
  }
  panel(0, w, 13.55, 13.58, t.silver, depth + 0.03);

  const door = l + 0.89, lamp = r - 0.47;
  for (const [i, y] of decks.entries()) {
    if (!i) continue;
    band(l, r, i === 1 ? 3.59 : y - 0.38, y, depth, red, -inset);
    band(l, r, y, y + 0.026, depth - 0.018, t.cornice, -inset);
    if (i > 1) {
      band(l, r, y - 0.41, y - 0.38, depth - 0.043, t.slate, -inset);
      panel((l + r) / 2 - 0.014, (l + r) / 2 + 0.014, y - 0.38, y, t.silver, depth + 0.018);
      for (const h of [y + 0.47, y + 2.6]) panel(0, l, h, h + 0.028, t.silver, depth + 0.03);
    }
    lights(glass, back, door - 0.51, door + 0.51, y + 0.08, y + 2.44, 1, t.slate);
    for (const u of [door - 0.51, door + 0.51]) back.band(u - 0.044, u + 0.044, y + 0.06, y + 2.44, 0.14, t.cornice);
    back.band(door - 0.57, door + 0.57, y + 2.44, y + 2.53, 0.17, t.cornice);
    back.band(door - 0.55, door + 0.55, y + 0.026, y + 0.085, 0.21, t.silver);
    back.band(door - 0.49, door + 0.49, y + 0.085, y + 0.36, 0.118, t.slate);
    back.band(door + 0.37, door + 0.41, y + 0.91, y + 1.22, 0.17, t.silver);
    back.band(lamp - 0.11, lamp + 0.11, y + 1.86, y + 2.12, 0.193, t.slate);
    back.panel(lamp - 0.067, lamp + 0.067, y + 1.9, y + 2.04, t.lintel, 0.201);
    balconyGuard(mass, f, l + 0.034, r - 0.034, y + 0.026, depth - 0.06);
  }
  const cut = [point(start), point(start, -inset), point(end, -inset), point(end)];
  return { left: l, right: r, cut };
}

// The upper balconies on Lincoln and Bute start above the brick
// storey. Back the ground window at its own depth below each stack.
const courtFloors = [3.64, 7.02, 10.4];
function courtStack(mass, glass, f, seed, reveal) {
  const { point, length: w, band } = f;
  const inset = 0.91, l = 0.21, r = w - l;
  const back = face(mass, point(0, -inset), point(w, -inset));
  const left = w * 0.26, right = w - left;
  band(0, w, 0, 3.46, -reveal, t.masonry[4], -inset);
  back.panel(l, r, 3.46, 13.56, t.slate, 0.024);
  for (const a of [0, r]) {
    band(a, a + l, 3.46, 13.56, 0.98, t.precast, -inset);
    band(a, a + l, 3.46, 13.56, 1.038, t.lintel, 0.98);
  }
  for (const y of courtFloors) {
    band(l, r, y - 0.21, y, 0.99, t.cornice, -inset);
    band(l, r, y - 0.17, y - 0.04, 1.026, t.slate, 0.98);
    lights(glass, back, left, right, y + 0.09, y + 2.68, 2, t.silver, seed);
    slidingDoor(back, y);
    for (const x of [left, right]) back.band(x - 0.047, x + 0.047, y + 0.07, y + 2.68, 0.136, t.silver);
    back.band(left, right, y + 2, y + 2.067, 0.112, t.silver);
    balconyGuard(mass, f, l + 0.025, r - 0.025, y, 0.87);
  }
  courtHood(f);
  for (const x of [w / 3, 2 * w / 3]) band(x - 0.018, x + 0.018, 14.2, 14.237, 1.2, t.slate, -1.21);
  return [point(0), point(0, -inset), point(w, -inset), point(w)];
}

// Carry the Church palette around Bute. The taller lap-sided end
// turns the corner above the brick base. Each coloured panel shares
// a lower metal hood with the adjacent recessed balconies.
const buteFaces = [
  ['siding', 'porch', 'green', 'siding', 'paired', 'paired'],
  ['paired', 'siding', 'grey', 'porch', 'green', 'siding'],
];

function courtHood({ band, length: w }) {
  band(0, w, 13.56, 13.91, 1.074, t.lintel, -1.19);
  band(0, w, 13.91, 14.14, 1.18, t.slate, -1.21);
  band(0, w, 14.14, 14.2, 1.21, t.silver, -1.23);
}

// Projection and parapet height above the mapped brick storey.
const courtProfiles = {
  green: [0.88, 13.56, t.rotundaGreen],
  grey: [0.88, 13.56, t.paint[1]],
  paired: [0.79, 14.99, t.lintel],
  siding: [0.39, 14.56, t.lintel],
  brick: [0.62, 14.69, t.masonry[0]],
  court: [0.39, 14.22, t.lintel],
};

function courtLights(mass, brick, formwork, glass, f, type, seed) {
  const { length: w, point, band } = f;
  const panel = type === 'green' || type === 'grey', clay = type === 'brick';
  const paired = type === 'paired', single = type === 'siding';
  const [depth, top, tone] = courtProfiles[type];
  const frame = clay || type === 'court' ? t.slate : t.lintel;
  const plane = d => face(mass, point(0, d), point(w, d));
  const wall = plane(depth), back = plane(depth - 0.26);
  const x = w / 2, l = single ? x - 0.63 : w * 0.26, r = w - l;
  const fill = (a, b, low, high) => {
    band(a, b, low, high, depth, tone);
    if (clay || type === 'court') {
      brickFace(clay ? brick : formwork, wall.point(a), wall.point(b), high, tone, low,
        { offset: a, rise: low - 3.59 });
    }
  };
  band(0, w, 3.44, 3.66, depth + (panel ? 0.11 : 0.27), t.lintel);
  fill(0, l, 3.66, top);
  fill(r, w, 3.66, top);
  if (panel) {
    for (const u of [l - 0.09, r + 0.09]) wall.panel(u - 0.011, u + 0.011, 3.66, top, t.silver, 0.013);
  } else if (!clay) {
    for (const u of [0.068, w - 0.068]) wall.band(u - 0.04, u + 0.04, 3.66, top, 0.078, t.precast);
  }
  let base = 3.66;
  for (const y of courtFloors) {
    const sill = y + 0.65, head = y + 2.68;
    fill(l, r, base, sill);
    base = head;
    lights(glass, back, l, r, sill, head, single ? 1 : 2, frame, seed);
    back.panel(l, r, head - 0.68, head - 0.614, frame, 0.113);
    if (!single) back.panel(x - 0.042, x + 0.042, sill, head, frame, 0.13);
    for (const u of [l, r]) back.band(u - 0.042, u + 0.042, sill, head, 0.13, frame);
    wall.band(l - 0.102, r + 0.102, sill - 0.09, sill, 0.159, frame, -0.26);
    wall.band(l - 0.102, r + 0.102, head, head + 0.093, 0.112, frame, -0.26);
    if (panel) {
      for (const h of [sill - 0.12, head + 0.11]) wall.panel(0, w, h, h + 0.022, t.silver, 0.014);
    } else streetFinish(wall, y, clay, l);
  }
  fill(l, r, base, top);
  if (panel) {
    courtHood(f);
  } else {
    band(0, w, 13.82, top, 0, tone, -1.19);
    band(0, w, top, top + (paired || single ? 0.105 : 0.26), depth + 0.22, t.slate, -1.21);
  }
}

// The Bute sashes sit in the brickwork, behind a continuous sill line.
// Close each cut above the brick storey unless a balcony opens over it.
function buteBase(brick, glass, f, seed, porch) {
  const { point, band, length: w } = f;
  const x = w / 2, l = x - 0.96, r = x + 0.96;
  const pier = (a, b, base, top) => {
    band(a, b, base, top, 0, t.masonry[4], -displayInset);
    brickFace(brick, point(a), point(b), top, t.masonry[4], base, { offset: a, rise: base });
  };
  pier(0, l, 0, 3.46);
  pier(r, w, 0, 3.46);
  pier(l, r, 0, 0.72);
  pier(l, r, 3.16, 3.46);
  band(l - 0.08, r + 0.08, 0.72, 0.87, 0.189, t.precast, -displayInset);
  band(l - 0.11, r + 0.11, 2.99, 3.16, 0.126, t.masonry[3], -displayInset);
  sash(glass, f, x, 1.83, 0.88, 2.95, seed, -displayInset);
  if (porch) return [];
  band(l, r, 3.44, 13.87, 0, t.precast, -displayInset);
  return [point(l), point(l, -displayInset), point(r, -displayInset), point(r)];
}

// Meet the two projections on the bisector of the surveyed corner.
// The belt and coping extend past the siding by different amounts.
function buteTurn(mass, a, b) {
  const origin = b.point(0);
  const wrap = (d, base, top, tone) => {
    const left = a.point(a.length, d), right = b.point(0, d);
    const dx = left[0] + right[0] - 2 * origin[0], dz = left[1] + right[1] - 2 * origin[1];
    const scale = 2 * d * d / (dx * dx + dz * dz);
    const tip = [origin[0] + dx * scale, origin[1] + dz * scale];
    mass.block([left, tip, right, origin], { base, top, tone, soffit: true, edges: false });
  };
  const [depth, top, tone] = courtProfiles.paired;
  wrap(depth + 0.27, 3.44, 3.66, t.lintel);
  wrap(depth, 3.66, top, tone);
  wrap(depth + 0.22, top, top + 0.105, t.slate);
}

function courtBay(edge, j) {
  if (buteFaces[edge]) return buteFaces[edge][j];
  if (edge === 4 && j % 5 === 2) return 'porch';
  return j % 10 >= 8 ? 'brick' : 'court';
}

export function courtWing(mass, brick, formwork, glass, ring, towerReturn) {
  const outline = [];
  for (let edge = 0; edge < 7; edge++) {
    const f = face(mass, edge === 0 ? towerReturn : ring[edge], ring[edge + 1]);
    const bays = buteFaces[edge];
    const count = bays ? bays.length : Math.round(f.length / 4.36), pitch = f.length / count;
    outline.push(ring[edge]);
    if (edge === 1) buteTurn(mass, face(mass, ring[0], ring[1]), f);
    for (let j = 0; j < count; j++) {
      const bay = face(mass, f.point(j * pitch), f.point((j + 1) * pitch));
      const type = courtBay(edge, j);
      if (bays) {
        outline.push(...buteBase(brick, glass, bay, j, type === 'porch'));
      } else {
        const x = pitch / 2;
        brickFace(brick, bay.point(0), bay.point(pitch), 3.46, t.masonry[4]);
        sash(glass, bay, x, 1.83, 0.88, 2.95, j);
        bay.band(x - 1.04, x + 1.04, 0.72, 0.87, 0.189, t.precast);
        bay.band(x - 1.07, x + 1.07, 2.99, 3.16, 0.126, t.masonry[3]);
      }
      if (type === 'porch') outline.push(...courtStack(mass, glass, bay, j + edge, bays ? displayInset : 0));
      else courtLights(mass, brick, formwork, glass, bay, type, j + edge);
    }
  }
  return outline;
}

function loggias(mass, glass, f, grey = false) {
  const { band, length: w, point } = f;
  const back = face(mass, point(0, -loggiaInset), point(w, -loggiaInset));
  const l = grey ? 0.31 : 0.19, r = w - l;
  const tone = grey ? t.paint[1] : t.churchGold;
  for (const [a, b] of [[0, l], [r, w]]) {
    band(a, b, 0.26, brow, front, tone, -loggiaInset);
    if (grey) band(a, b, decks[1] - slab, brow, upperFace, tone, front);
  }
  back.panel(l, r, 0.26, brow, grey ? t.glass : t.churchGold, 0.027);
  for (const [i, deck] of decks.entries()) {
    const line = grey && i ? upperFace : front;
    if (i) band(l, r, deck - (grey ? slab : 0.34), deck, line, tone, -loggiaInset);
    band(l, r, deck - 0.014, deck + 0.012, line - 0.016, t.cornice, -loggiaInset);
    lights(glass, back, w * 0.26, w * 0.74, deck + 0.09, deck + 2.68, 2, t.silver, i);
    slidingDoor(back, deck);
    back.band(w * 0.26, w * 0.74, deck + 1.98, deck + 2.045, 0.111, t.silver);
    if (grey && !i) continue;
    if (grey) {
      for (const u of [l, w / 2, r]) f.panel(u - 0.012, u + 0.012, deck - slab, deck, t.silver, line + 0.012);
    }
    balconyGuard(mass, f, l + 0.023, r - 0.023, deck, grey ? line - 0.084 : line);
  }
}

// Turn the brick screen out from the window pier, then run it along
// the outside of the existing hedge. The bed stops short of the walk.
function garden(mass, brick, { point, length: w }) {
  const outline = d => [
    point(w - 0.15 - d, front), point(w + 0.38 - d, 2.18 + d), point(2 * w, 2.18 + d),
    point(2 * w, 1.99 - d), point(w + 0.52 + d, 1.99 - d), point(w + 0.05 + d, front),
  ];
  const edge = outline(0);
  mass.block(edge, { top: 0.84, tone: t.masonry[4], edges: false });
  mass.block(outline(0.038), { base: 0.84, top: 0.926, tone: t.lintel, edges: false, soffit: true });
  for (let i = 0; i < 5; i++) {
    brickFace(brick, edge[i], edge[i + 1], 0.84, t.masonry[4], 0, { offset: i * 0.14 });
  }
  const bed = [point(-w, 2.18), edge[1], edge[0], point(-w, front)];
  mass.block(bed, { top: 0.035, tone: t.bronze, roof: t.bronze, edges: false });
  // Low sprays leave the ground-floor rails visible from the sidewalk.
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.56, d = 1.29 + 0.4 * Math.sin(i * 2.4);
    for (let j = 0; j < 8; j++) {
      const angle = i + j * 2.4, u = Math.cos(angle), v = Math.sin(angle);
      const cut = (r, half) => [-half, half].map(s => point(x + u * r - s * v, d + v * r + s * u));
      const h = 0.21 + 0.11 * Math.cos(i * 3 + j);
      const stem = cut(0.16, 0.064);
      mass.loft(cut(0.025, 0.031), stem, 0.03, h, leafTints[4]);
      mass.loft(stem, cut(0.29, 0.006), h, h + 0.087, leafTints[(j + i) % 4]);
    }
  }
}

export function goldBay(mass, brick, glass, f, open) {
  const { length: w, band, point } = f;
  const rear = open ? -loggiaInset : 0;
  band(0, w, 0, 0.26, front, t.paint[6], rear);
  brickFace(brick, point(0, front), point(w, front), 0.26, t.paint[6]);
  if (open) loggias(mass, glass, f);
  else {
    windowPier(mass, glass, f);
    garden(mass, brick, f);
  }

  // One deep charcoal fascia across all three bays, backed by a
  // setback pale parapet on the same line as the neighbouring siding.
  band(0, w, brow, 14.19, 1.07, t.slate, -loggiaInset);
  band(0, w, brow, brow + 0.064, 1.108, t.tires, 1.05);
  band(0, w, 14.19, 14.25, 1.114, t.paint[6], front);
  band(0, w, 14.19, 14.56, front, t.lintel, -1.19);
  band(0, w, 14.56, 14.665, front + 0.075, t.slate, -1.22);
}

// Church Street photographs show a continuous grid of sheet joints
// around the paired windows. The upper panels step out over a broader
// ground-floor light, leaving the planting strip clear at the base.
function streetWindows(mass, glass, f, tone) {
  const { length: w, point, band, panel } = f;
  const plane = d => face(mass, point(0, d - 0.24), point(w, d - 0.24));
  const ground = plane(front), upper = plane(upperFace);
  for (const [i, y] of decks.entries()) {
    const d = i ? upperFace : front, base = i ? y - slab : 0.26;
    const top = i === decks.length - 1 ? brow : decks[i + 1] - slab;
    const half = i ? 0.96 : 1.37, l = w / 2 - half, r = w / 2 + half;
    const sill = i ? y + 0.52 : 0.49, head = i ? y + 2.55 : 2.98;
    const back = i ? upper : ground;
    band(0, w, base, sill, d, tone);
    band(0, w, head, top, d, tone);
    for (const [a, b] of [[0, l], [r, w]]) band(a, b, sill, head, d, tone);
    lights(glass, back, l, r, sill, head, i ? 2 : 3, t.lintel, i);
    const rail = i ? sill + 1.04 : head - 0.52;
    back.band(l, r, rail, rail + 0.06, 0.105, t.lintel);
    for (const x of [l, r]) band(x - 0.033, x + 0.033, sill, head, d + 0.018, t.silver, d - 0.24);
    band(l - 0.042, r + 0.042, sill - 0.067, sill, d + 0.054, t.lintel, d - 0.24);
    for (const x of [0.04, l - 0.066, r + 0.066, w - 0.04]) {
      panel(x - 0.012, x + 0.012, base, top, t.silver, d + 0.012);
    }
    for (const h of [sill - 0.085, head + 0.043]) panel(0, w, h, h + 0.022, t.silver, d + 0.014);
    for (const [a, b] of [[base, sill - 0.08], [head + 0.05, top]]) {
      panel(w / 2 - 0.012, w / 2 + 0.012, a, b, t.silver, d + 0.012);
    }
  }
}

export function streetBay(mass, brick, glass, f, type) {
  const { length: w, point, band } = f;
  const porch = type === 'greyPorch';
  band(0, w, 0, 0.26, front, t.paint[6], porch ? -loggiaInset : 0);
  if (porch) {
    loggias(mass, glass, f, true);
    // The lowest opening has a brick screen below the sliding lights.
    band(0.31, w - 0.31, 0.28, 1.11, front, t.masonry[4], 0.18);
    brickFace(brick, point(0.31, front), point(w - 0.31, front), 1.11, t.masonry[4], 0.28);
    band(0.29, w - 0.29, 1.11, 1.19, 0.47, t.lintel, 0.14);
  } else streetWindows(mass, glass, f, type === 'aqua' ? t.rotundaGreen : t.paint[1]);

  // Fold the charcoal hood back to the lower roof. The lap-sided
  // bays at either end rise above it with their own narrow coping.
  band(0, w, brow, 14.23, 1.46, t.slate, -loggiaInset);
  band(0, w, brow - 0.047, brow, 1.49, t.tires, 0.86);
  band(0, w, 14.23, 14.31, 1.51, t.paint[6], -1.41);
}
