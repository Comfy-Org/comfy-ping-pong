import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';
import { loadingDoor } from './PostalHall.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { topLight } from './Yarmouth.js';

// Three steel-framed lights in each opening. Divide only the smaller
// opening lights above the rail.
function steelWindow(glass, f, x, width, sill, head, seed) {
  const { band, panel } = f, l = x - width / 2, r = x + width / 2;
  const rail = sill + (head - sill) * 0.66;
  lights(glass, f, l, r, sill, head, 3, t.slate, seed);
  band(l, r, rail, rail + 0.09, 0.156, t.slate);
  for (let j = 0; j <= 3; j++) {
    const u = l + j * width / 3;
    band(u - 0.047, u + 0.047, sill, head, 0.139, t.slate);
    if (j < 3) panel(u + width / 6 - 0.018, u + width / 6 + 0.018, rail + 0.09, head, t.slate, 0.117);
  }
  return rail;
}

// The red brick returns on Wood and Bute have a shallow string course
// above the windows. Stop the brick heads short of the storey band.
export function courtWindow(glass, f, x, pitch, seed, wood) {
  const { band, panel } = f, half = pitch * 0.34;
  if (wood) {
    steelWindow(glass, f, x, half * 2, 0.93, 3.14, seed);
    band(x - half - 0.11, x + half + 0.11, 0.8, 0.93, 0.18, t.lintel);
    for (const s of [-1, 1]) {
      const u = x + s * (half - 0.085);
      band(u - 0.103, u + 0.103, 0.631, 0.8, 0.134, t.cornice);
    }
  } else {
    // The mapped Bute walk meets the brickwork. Keep the original
    // opening at grade and fit the divided lights above its rail.
    windowBay(f, x, half * 2, 0.93, 2.21, seed, 0, 3);
    for (const u of [x - half * 2 / 3, x, x + half * 2 / 3]) {
      panel(u - 0.023, u + 0.023, 2.475, 3.14, t.slate, 0.111);
    }
  }
  const r = half + 0.14, count = Math.round(2 * r / 0.18);
  band(x - r, x + r, 3.14, 3.423, 0.128, t.masonry[2]);
  for (let j = 1; j < count; j++) {
    const u = x - r + 2 * r * j / count;
    panel(u - 0.01, u + 0.01, 3.14, 3.423, t.stone, 0.137);
  }
  band(x - r - 0.049, x + r + 0.049, 3.423, 3.502, 0.186, t.precast);
}

// The Olney walk in EastWalks ends 9.45 m along this wall. Centre
// the paired doors on it and divide the remaining frontage between
// the single display to the west and three on the clipped east end.
export function workshopFront({ mass, brick }, glass, f, top, tone) {
  const { length, point, band } = f;
  const axis = 9.45, first = axis - 2.9, last = axis + 2.9;
  const pitch = (length - last) / 3;
  const joints = [0, first, last, last + pitch, last + 2 * pitch, length];
  const returns = [];
  const pier = (l, r) => {
    brickFace(brick, point(l), point(r), top, tone, 0, { offset: length - r });
    band(l, r, 0, 0.38, 0.055, t.cornice);
  };
  let start = 0;
  for (let j = 0; j < joints.length - 1; j++) {
    const l = joints[j] + 0.32, r = joints[j + 1] - 0.32;
    const door = j === 1, depth = door ? 1.36 : 0.44;
    const left = door ? axis - 1.06 : l, right = door ? axis + 1.06 : r;
    const back = face(mass, point(0, -depth), point(length, -depth));
    const a = point(l), b = back.point(left), c = back.point(right), d = point(r);
    pier(start, l);
    start = r;
    returns.push(a, b, c, d);

    // Keep the transoms in the street plane. Fold the dark soffit
    // back to the glazing and continue the bond above each opening.
    const cut = [a, d, c, b];
    mass.block(cut, { base: 2.84, top, tone, edges: false });
    brickFace(brick, a, d, top, tone, 2.84, { offset: length - r, rise: 2.84 });
    mass.block(cut, { base: 2.75, top: 2.84, tone: t.slate, edges: false, soffit: true });
    workshopHead(mass, glass, f, l, r, door);
    if (door) {
      olneyEntry(mass, glass, f, back, cut, left, right, depth);
    } else {
      brickFace(brick, a, b, 2.75, tone, 0.48, { offset: length - l - depth, rise: 0.48 });
      brickFace(brick, c, d, 2.75, tone, 0.48, { offset: length - r, rise: 0.48 });
      lights(glass, back, l, r, 0.48, 2.75, 4, t.slate, j);
      back.band(l, r, 2.31, 2.398, 0.132, t.slate);
      band(l, r, 0, 0.43, 0.06, t.slate, -depth);
      // Align each sloping sill joint with the mullion above it.
      for (let k = 0; k < 4; k++) {
        const u = l + k * (r - l) / 4, v = l + (k + 1) * (r - l) / 4;
        const sill = out => f.rect(u + 0.008, v - 0.008, out, -depth);
        mass.loft(sill(0.164), sill(0.09 - depth), 0.43, 0.503, t.precast, { cap: true });
        f.panel(u + 0.092, v - 0.092, 0.096, 0.352, t.recess, 0.073);
        if (k) back.band(u - 0.043, u + 0.043, 0.48, 2.75, 0.147, t.slate);
      }
    }
  }
  pier(start, length);
  return returns;
}

// Match the steel rails on the Lincoln doors. The two glazed
// sidelights turn back from the brick piers to the narrower pair.
function olneyEntry(mass, glass, { band }, back, cut, left, right, depth) {
  const [a, d, c, b] = cut;
  const axis = (left + right) / 2;
  mass.block(cut, { top: 0.018, tone: t.precast, roof: t.precast, edges: false });
  for (const side of [face(mass, a, b), face(mass, c, d)]) {
    workshopSidelight(glass, side, t.slate);
    for (const u of [0.04, side.length - 0.04]) side.band(u - 0.04, u + 0.04, 0.04, 2.75, 0.158, t.slate);
    lights(glass, side, 0, side.length, 2.43, 2.75, 2, t.slate);
  }
  lights(glass, back, left, right, 0.04, 2.75, 2, t.slate);
  doors(back, axis, 1.01, t.slate);
  for (const side of [-1, 1]) {
    const x = axis + side * 0.51;
    back.band(x - 0.455, x + 0.455, 0.96, 1.042, 0.121, t.slate);
    back.panel(x - 0.436, x + 0.436, 0.106, 0.267, t.silver, 0.13);
  }
  back.band(left, right, 0.018, 0.036, 0.19, t.silver);
  // The three apron stones meet the existing brick-edged walk.
  for (const k of [-1, 0, 1]) {
    const x = axis + k * 2.8 / 3;
    band(x - 0.46, x + 0.46, 0, 0.018, 0.32, t.precast);
  }
  back.band(left, right, 0.018, 0.022, depth, t.slate, 0.19);
  for (let k = 0; k < 12; k++) {
    const out = 0.27 + k * 0.093;
    back.band(left + 0.06, right - 0.06, 0.022, 0.026, out, t.roofs[1], out - 0.039);
  }
}

// Hang the folded steel shades from the original frieze, clear of
// the walkway. A deeper hood covers the full entrance landing.
function workshopHead(mass, glass, f, l, r, door) {
  const { band, panel, rect } = f;
  const depth = door ? 1.64 : 0.89;
  lights(glass, f, l, r, 2.84, 3.86, 8, t.slate);
  for (let j = 1; j < 8; j++) {
    const u = l + j * (r - l) / 8;
    band(u - 0.027, u + 0.027, 2.84, 3.86, j % 2 ? 0.107 : 0.144, t.slate);
  }
  band(l, r, 2.75, 2.84, 0.175, t.slate);
  band(l - 0.15, r + 0.15, 3.1, 3.32, depth - 0.02, t.slate);
  band(l - 0.15, r + 0.15, 3.32, 3.39, depth, t.cornice);
  for (const u of [l + 0.18, r - 0.18]) {
    const stay = d => rect(u - 0.031, u + 0.031, d, d - 0.075);
    mass.loft(stay(depth - 0.07), stay(0.128), 3.36, 3.97, t.slate);
    band(u - 0.09, u + 0.09, 3.03, 3.11, depth - 0.1, t.bronze);

    band(u - 0.091, u + 0.091, 3.794, 4.049, 0.246, t.bronze);
    band(u - 0.14, u + 0.14, 4.049, 4.774, 0.153, t.masonry[1]);
    band(u - 0.19, u + 0.19, 4.774, 5.043, 0.219, t.precast);
  }
  const x = (l + r) / 2;
  if (door) band(x - 0.44, x + 0.44, 3.057, 3.11, 1.21, t.lintel, 0.97);
  band(l - 0.12, r + 0.12, 3.857, 3.999, 0.201, t.precast);
  panel(l + 0.429, r - 0.429, 4.146, 4.776, t.cornice, 0.052);
  panel(l + 0.511, r - 0.511, 4.223, 4.694, t.masonry[3], 0.068);
}

// The long buff walls turn several times between the loading doors
// and Olney. Fit each run to its own bearing, leaving brick at both
// ends so the inset steel frames never meet across a corner.
export function workshopWindows({ mass, brick }, glass, f, top, tone) {
  const { length, point, band, rect } = f;
  const count = Math.max(1, Math.round(length / 6.2)), pitch = length / count;
  const depth = 0.46, half = pitch * 0.35;
  const back = face(mass, point(0, -depth), point(length, -depth));
  const skin = (l, r, y, h) =>
    brickFace(brick, point(l), point(r), h, tone, y, { offset: length - r, rise: y });
  const returns = [];
  let start = 0;
  band(0, length, 0, 0.38, 0.055, t.cornice);
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * pitch, l = x - half, r = x + half;
    const a = point(l), b = back.point(l), c = back.point(r), d = point(r);
    returns.push(a, b, c, d);
    skin(start, l, 0, top);
    start = r;
    for (const [y, h] of [[0, 1.05], [3.8, top]]) {
      band(l, r, y, h, 0, tone, -depth);
      skin(l, r, y, h);
    }
    brickFace(brick, a, b, 3.8, tone, 1.05, { offset: length - l - depth, rise: 1.05 });
    brickFace(brick, c, d, 3.8, tone, 1.05, { offset: length - r, rise: 1.05 });
    const rail = steelWindow(glass, back, x, half * 2, 1.18, 3.8, j);
    back.panel(l, r, 2.011, 2.057, t.slate, 0.11);
    if (j % 2 === 0) topLight(mass, back, x, half / 3 - 0.08, rail, 3.8);
    // Three pitched sill stones, jointed beneath the steel uprights.
    for (let k = 0; k < 3; k++) {
      const u = l + k * 2 * half / 3, v = u + 2 * half / 3;
      const sill = out => rect(u + 0.006, v - 0.006, out, -depth);
      mass.loft(sill(0.16), sill(0.07 - depth), 1.05, 1.18, t.precast, { cap: true });
    }
    workshopHood(mass, f, x, half, depth, j);
  }
  skin(start, length, 0, top);
  return returns;
}

// A folded sun hood and two tapered brackets on the buff brick hall.
// Place the ventilation grilles in the wall below alternate sills.
function workshopHood(mass, { band, panel, rect }, x, half, depth, seed) {
  band(x - half - 0.17, x + half + 0.17, 3.8, 3.976, 0.224, t.precast, -depth);
  band(x - half - 0.21, x + half + 0.21, 3.976, 4.044, 0.569, t.slate);
  band(x - half - 0.21, x + half + 0.21, 4.044, 4.086, 0.59, t.silver, 0.483);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.098);
    const brace = d => rect(u - 0.048, u + 0.048, d, 0.073);
    band(u - 0.054, u + 0.054, 1.05, 3.8, 0.125, t.masonry[1]);
    mass.loft(brace(0.143), brace(0.535), 3.62, 3.976, t.slate);
  }
  if (seed % 2) return;
  panel(x - 0.69, x + 0.69, 0.493, 0.92, t.cornice, 0.06);
  panel(x - 0.634, x + 0.634, 0.548, 0.865, t.recess, 0.075);
  for (let i = 0; i < 4; i++) {
    const y = 0.567 + i * 0.076;
    panel(x - 0.623, x + 0.623, y, y + 0.037, t.slate, 0.093, t.silver);
  }
}

// Each walk on Lincoln ends at the last bay of a different wall.
// Set the shutters on the same line as the pedestrian doors, keeping
// the folded hoods, lights and rain heads on the original brick face.
export function workshopCourt({ mass, brick }, glass, f, top, tone) {
  const { length, point, band, panel, rect } = f;
  const n = Math.round(length / 6.2), pitch = length / n, half = pitch * 0.35;
  const x = length - pitch / 2, l = x - half, r = x + half;
  const leaf = 0.97, depth = 0.86, frame = t.awnings[2];
  const a = point(l), b = point(x - leaf, -depth), c = point(x + leaf, -depth), d = point(r);
  const opening = [a, d, c, b];
  const back = face(mass, point(0, -depth), point(length, -depth));

  const returns = [], jamb = half + 0.18, head = 3.97;
  const pier = (start, end) => {
    brickFace(brick, point(start), point(end), top, tone, 0, { offset: length - end });
    band(start, end, 0, 0.38, 0.055, t.cornice);
  };
  let start = 0;
  for (let j = 0; j < n - 1; j++) {
    const mid = (j + 0.5) * pitch, left = mid - jamb, right = mid + jamb;
    const p = point(left), q = back.point(left), u = back.point(right), v = point(right);
    returns.push(p, q, u, v);
    pier(start, left);
    start = right;

    // Continue the running bond from the header around both jambs.
    mass.block([p, v, u, q], { base: head, top, tone, edges: false, soffit: true });
    brickFace(brick, p, v, top, tone, head, { offset: length - right, rise: head });
    brickFace(brick, p, q, head, tone, 0, { offset: length - left - depth });
    brickFace(brick, u, v, head, tone, 0, { offset: length - right });
    band(left, right, head - 0.06, head, 0.029, t.slate, -depth);
    loadingDoor(glass, back, mid, half, f);
    workshopThreshold(mass, f, mid, half, jamb, depth);
  }
  pier(start, l);
  pier(r, length);
  for (let j = 1; j < n; j += 2) workshopOutlet(mass, f, j * pitch);

  mass.block(opening, { base: 2.55, top, tone, edges: false });
  brickFace(brick, a, d, top, tone, 2.55, { offset: length - r, rise: 2.55 });
  mass.block(opening, { base: 2.43, top: 2.55, tone: frame, edges: false, soffit: true });
  mass.block(opening, { top: 0.018, tone: t.precast, roof: t.precast, edges: false });

  band(l - 0.18, r + 0.18, 3.97, 4.23, 0.31, t.lintel);
  band(l - 0.21, r + 0.21, 4.19, 4.29, 0.37, t.silver);
  lights(glass, f, l, r, 2.72, 3.97, 4, t.slate, 2);
  band(l, r, 3.29, 3.36, 0.152, t.slate);
  for (let j = 0; j < 4; j++) {
    const u = l + (j + 0.5) * half / 2;
    band(u - 0.021, u + 0.021, 2.72, 3.97, 0.109, t.slate);
    if (j) band(u - half / 4 - 0.042, u - half / 4 + 0.042, 2.72, 3.97, 0.144, t.slate);
  }

  lights(glass, back, x - leaf, x + leaf, 0.049, 2.43, 2, frame, 3);
  doors(back, x, leaf, frame, 2.43);
  // Carry the mat to the end of the concrete walk. Its ribs sit
  // below the metal threshold and its sides stay inside the leaves.
  back.band(x - leaf, x + leaf, 0, 0.034, 0.171, t.silver);
  back.band(x - 0.89, x + 0.89, 0, 0.021, depth + 0.14, t.slate, 0.171);
  for (let j = 0; j < 10; j++) {
    const out = 0.252 + j * 0.078;
    back.band(x - 0.844, x + 0.844, 0.021, 0.028, out, t.roofs[1], out - 0.036);
  }
  band(l, r, 2.43, 2.55, 0.169, frame);
  for (const s of [-1, 1]) {
    const jamb = x + s * half, door = x + s * leaf / 2;
    const side = s < 0 ? face(mass, a, b) : face(mass, c, d);
    workshopSidelight(glass, side, frame);
    back.band(door - 0.43, door + 0.43, 0.96, 1.042, 0.121, frame);
    back.panel(door - 0.417, door + 0.417, 0.106, 0.267, t.silver, 0.13);
    band(jamb - 0.083, jamb + 0.083, 0.039, 3.97, 0.211, t.slate);
    band(jamb - 0.118, jamb + 0.118, 0, 0.62, 0.232, t.cornice);
    const lamp = jamb + s * 0.31;
    band(lamp - 0.099, lamp + 0.099, 1.69, 2.218, 0.16, t.slate);
    panel(lamp - 0.064, lamp + 0.064, 1.75, 2.15, t.lintel, 0.174, t.shop);

    // Suspend the folded hood from the lintel, clear of the walk.
    const tie = d => rect(jamb - 0.026, jamb + 0.026, d, d - 0.052);
    mass.loft(tie(1.49), tie(0.32), 2.71, 4.084, t.slate);
    band(jamb - 0.091, jamb + 0.091, 3.99, 4.176, 0.362, frame, 0.27);
    band(jamb - 0.068, jamb + 0.068, 2.47, 2.57, 1.57, t.slate);
  }
  band(l - 0.19, r + 0.19, 2.55, 2.728, 1.64, frame);
  for (let j = 0; j <= 6; j++) {
    const u = l + j * half / 3;
    band(u - 0.024, u + 0.024, 2.728, 2.766, 1.582, t.slate, 0.072);
  }
  band(l - 0.21, r + 0.21, 2.689, 2.765, 1.677, t.silver, 1.582);
  band(x - 0.63, x + 0.63, 2.51, 2.55, 1.12, t.lintel, 0.91);
  return [...returns, a, b, c, d];
}

// Pitch the concrete away from the bottom seal into a narrow trench
// inside the wall line. The steel angles protect the exposed corners
// and stop short of the rubber bumpers on the shutter tracks.
function workshopThreshold(mass, { band, rect }, x, half, jamb, depth) {
  const l = x - jamb, r = x + jamb;
  const slab = front => rect(l, r, front, -depth);
  mass.loft(slab(-0.212), slab(-depth + 0.18), 0.024, 0.052, t.precast, { cap: true });
  band(l, r, 0, 0.024, 0, t.precast, -depth);
  band(x - half, x + half, 0.052, 0.071, 0.19 - depth, t.tires, -depth);
  band(x - half, x + half, 0.024, 0.026, -0.024, t.slate, -0.212);
  for (let j = 0; j < 4; j++) {
    const a = x - half + j * half / 2, b = a + half / 2;
    for (const d of [0.04, 0.111, 0.182]) {
      band(a + 0.024, b - 0.024, 0.026, 0.03, -d, t.silver, -d - 0.02);
    }
  }
  for (const side of [-1, 1]) {
    const edge = x + side * jamb, post = edge + side * 0.046;
    band(post - 0.068, post + 0.068, 0, 1.24, 0.081, t.slate, -0.046);
    band(edge - 0.022, edge + 0.022, 0.024, 1.24, -0.046, t.slate, -0.38);
    for (const y of [0.18, 1.08]) {
      band(post - 0.026, post + 0.026, y, y + 0.052, 0.093, t.silver, 0.081);
    }
  }
}

// The sill, rail and infill turn with the glass at both jambs.
function workshopSidelight(glass, side, frame) {
  const w = side.length;
  lights(glass, side, 0, w, 0.62, 2.43, 2, t.slate, 1);
  side.band(0, w, 0.018, 0.57, 0.121, frame);
  side.panel(0.104, w - 0.104, 0.142, 0.466, t.recess, 0.137);
  side.band(0, w, 0.57, 0.65, 0.192, t.precast);
  side.band(0, w, 0.96, 1.042, 0.144, t.slate);
  side.band(w / 2 - 0.035, w / 2 + 0.035, 0.65, 2.43, 0.112, t.slate);
}

// Collect the roof runoff on the brick piers between paired bays.
// Set the leader and its iron shoe back from the shutter bumpers.
function workshopOutlet(mass, { band, rect }, x) {
  const box = (r, out) => rect(x - r, x + r, out, 0.071);
  band(x - 0.184, x + 0.184, 5.19, 5.48, 0.343, t.slate, -0.38);
  mass.loft(box(0.081, 0.196), box(0.244, 0.417), 4.81, 5.246, t.roofs[1]);
  band(x - 0.257, x + 0.257, 5.23, 5.306, 0.434, t.silver);
  band(x - 0.072, x + 0.072, 0.52, 4.82, 0.195, t.roofs[1], 0.061);
  for (const y of [0.72, 2.42, 4.49]) band(x - 0.11, x + 0.11, y, y + 0.064, 0.217, t.slate);
  band(x - 0.104, x + 0.104, 0, 0.634, 0.231, t.slate);
}

// Low, single-pitch roof lights over the Olney wing. The second run
// starts behind the first step in the court wall. Both stop before
// the oblique map cut and stay below the existing Lincoln monitor.
export function workshopRoof(mass, glass, decks, front, top) {
  for (const [l, r, eave] of [[2.1, 26.9, 2.1], [9.8, 24.4, 8.6]]) {
    const ridge = eave + 4.42, low = top + 0.31, high = top + 1.83;
    const plan = front.rect(l, r, -eave, -ridge);
    front.band(l - 0.12, r + 0.12, top, low, 0.12 - eave, t.slate, -ridge - 0.12);
    mass.loft(plan, front.rect(l, r, 0.05 - ridge, -ridge), low, high, t.roofs[1]);
    roofSheets(decks, plan, low + 0.025, 0, 0.84, (high - low) / (ridge - eave));
    const wall = face(mass, plan[2], plan[3]);
    const panes = Math.round(wall.length / 1.65), pitch = wall.length / panes;
    lights(glass, wall, 0, wall.length, low, high, panes, t.slate);
    wall.band(-0.1, wall.length + 0.1, high, high + 0.1, 0.14, t.silver, -0.21);
    wall.band(0, wall.length, low + 0.9, low + 0.96, 0.11, t.slate);
    for (let j = 0; j <= panes; j++) {
      const x = j * pitch;
      wall.band(x - 0.052, x + 0.052, low, high, 0.146, t.slate);
      const seam = d => wall.rect(x - 0.026, x + 0.026, d, d - 0.16);
      mass.loft(seam(eave - ridge + 0.16), seam(0.16), low + 0.067, high + 0.067, t.silver, { cap: true });
    }
  }
}

// The eight bays on each side sit behind the brick corners. Mitre the
// coping and base flashing so they turn without gaps at the four ends.
export function workshopMonitor({ mass, brick }, glass, ring, base) {
  const tone = t.masonry[2], top = 8.58, outline = [];
  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    const course = (out, back, low, high, colour) => {
      const plan = [point(-out, out), point(w + out, out), point(w - back, -back), point(back, -back)];
      mass.block(plan, { base: low, top: high, tone: colour, edges: false, soffit: true });
    };
    course(0.234, 0.093, 5.46, 5.61, t.slate);
    course(0.22, 0.29, 8.21, 8.69, t.lintel);
    course(0.274, 0.331, 8.69, 8.771, t.silver);

    const l = 1, r = w - 1, depth = 0.34;
    const back = face(mass, point(0, -depth), point(w, -depth));
    outline.push(ring[i], point(l), back.point(l), back.point(r), point(r));
    band(l, r, base, 6.02, 0, tone, -depth);
    band(l, r, 7.65, top, 0, tone, -depth);
    for (const [a, b, low, high] of [[0, l, 5.61, 8.21], [r, w, 5.61, 8.21],
      [l, r, 5.61, 6.02], [l, r, 7.65, 8.21]]) {
      brickFace(brick, point(a), point(b), high, tone, low, { offset: w - b, rise: low - base });
    }
    monitorLights(mass, glass, f, back, l, r, depth);
  });
  mass.block(outline, { base, top, tone, edges: false });
}

// The centre pair of top-hung vents tips out above the fixed lights.
// Each flashing slopes from the recessed frame to a folded drip edge.
function monitorLights(mass, glass, f, back, l, r, depth) {
  const pitch = (r - l) / 8, rail = 7.126, head = 7.65;
  lights(glass, back, l, r, 6.11, head, 8, t.bronze);
  back.band(l, r, rail, rail + 0.09, 0.141, t.bronze);
  f.band(l - 0.13, r + 0.13, head, head + 0.1, 0.243, t.slate, -depth);
  f.band(l - 0.11, r + 0.11, 5.98, 6.04, 0.18, t.lintel, -depth);
  for (let j = 0; j <= 8; j++) {
    const u = l + j * pitch;
    f.band(u - 0.056, u + 0.056, 5.61, 8.22, 0.209, t.bronze, -depth);
    if (j === 8) break;
    const x = u + pitch / 2, vent = j === 3 || j === 4;
    const sill = out => f.rect(u + 0.052, u + pitch - 0.052, out, -depth);
    mass.loft(sill(0.18), sill(0.08 - depth), 6.04, 6.13, t.lintel, { cap: true });
    back.band(x - 0.023, x + 0.023, 6.11, vent ? rail : head, 0.127, t.bronze);
    if (vent) {
      const half = pitch / 2 - 0.079;
      back.panel(x - half, x + half, rail + 0.09, head, t.recess, 0.085);
      topLight(mass, back, x, half, rail, head);
    }
  }
}
