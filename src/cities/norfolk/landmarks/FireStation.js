import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { building, plan } from '../plan.js';
import { carriagewayEdges } from '../Median.js';
import { curb, sidewalkCurb, terraceCurb } from '../PlazaApproach.js';
import { edgeFrame } from './Frontage.js';
import { STREET } from './Podium.js';
import { around, brickFace, face } from './StreetFront.js';

export const stationId = 407402677;
const { masonry, lintel, slate, silver, exchangeStone, cornice, windows, officeGlass, recess } = FRONTAGE;
const brick = masonry[0], base = 2.56;

// Distances along the boulevard from the Wood Street corner, then
// back towards the parking court. The apron is at negative depth.
function axes(ring) {
  return edgeFrame(ring[7], ring[2]).point;
}

// Straddle the pitch plane so the seams meet the sheet all the way down.
function standingSeam(mass, { rect }, x, y, stop, pitch) {
  const seam = d => rect(x - 0.024, x + 0.024, 0.105 - d, -0.09 - d);
  mass.loft(seam(0), seam(stop), y, y + pitch * stop, windows[3], { cap: true });
}

// The apparatus hall runs into the taller block above the last door.
// Extend just the street slope there, carrying its seam spacing right
// through the junction instead of leaving a second hip under the wall.
function hip(mass, p, l, r, front, back, y, rise, wing) {
  const outline = d => [p(l + d, back - d), p(r - d, back - d), p(r - d, front + d), p(l + d, front + d)];
  const run = (r - l) / 2 - 0.12, pitch = rise / run;
  const eaves = outline(0), ridge = outline(run);
  mass.block(eaves, { base: y - 0.26, top: y, tone: slate, soffit: true, edges: false });
  mass.loft(eaves, ridge, y, y + rise, silver, { cap: true });
  mass.block(outline(run - 0.07), { base: y + rise, top: y + rise + 0.13, tone: silver, edges: false });
  around(mass, eaves, (f, i) => {
    const { length } = f;
    const extension = wing && i === 2 ? wing.end - r : 0;
    const tie = extension ? wing.wall - front : 0;
    if (extension) {
      f.band(-extension, 0, y - 0.26, y, 0, slate, -tie);
      mass.loft(f.rect(-extension, 0, 0, -tie), f.rect(-extension, tie, -tie + 0.02, -tie),
        y, y + tie * pitch, silver, { cap: true });
    }
    f.band(-extension, length, y - 0.19, y - 0.04, 0.045, windows[3], -0.05);
    f.band(-extension, length, y - 0.04, y + 0.045, 0.085, silver, -0.05);
    const n = Math.ceil((length + extension) / 0.7);
    for (let j = 1; j < n; j++) {
      const x = (length + extension) * j / n - extension;
      standingSeam(mass, f, x, y, Math.min(Math.max(x, tie), length - x, run), pitch);
    }
    // A folded batten covers the cut ends on both adjoining pitches.
    // Start inside the upper wall where it takes the place of a hip.
    const diag = face(mass, eaves[i], ridge[i]);
    const cap = d => diag.rect(d - 0.09, d + 0.32, 0.102, -0.102);
    mass.loft(cap(tie * Math.SQRT2), cap(diag.length), y + tie * pitch + 0.036,
      y + rise + 0.036, silver, { cap: true });
  });
}

// Reflect the same surroundings as the downtown glass. The garage
// doors have silver sections, with a dark reveal behind each frame.
function glazing(glass, { point, band }, l, r, low, high, cols, rows, d) {
  const dx = (r - l) / cols, dy = (high - low) / rows;
  band(l, r, low, high, d, silver, d - 0.13);
  for (let j = 0; j < cols; j++) {
    const x = l + j * dx;
    const a = point(x + 0.035), b = point(x + dx - 0.035);
    for (let k = 0; k < rows; k++) {
      const y = low + k * dy;
      glass.panel(a, b, y + 0.04, y + dy - 0.04, k ? windows[2] : recess,
        d + 0.024, officeGlass[(j + 2 * k) % 4]);
    }
  }
}

function masonryPanel(bricks, f, l, r, y, h, d = 0, back = -0.83) {
  f.band(l, r, y, h, d, brick, back);
  brickFace(bricks, f.point(l, d), f.point(r, d), h, brick, y,
    { scale: 0.96, offset: f.length - r, rise: y - base });
}

// The square brick insets sit one course below the top of the
// pale facing. Cut the stone round each opening so the jamb and
// head cast a shadow across the running bond, even on the long walls.
function plinth(bricks, f, l, r, back, insets = []) {
  const { band, panel, point } = f;
  const low = 1.52, high = 2.2;
  band(l, r, 0, base, -0.084, cornice, back);
  band(l, r, 0, 0.155, 0.036, FRONTAGE.precast, -0.084);
  band(l, r, 0.155, low, 0.06, exchangeStone, -0.084);
  band(l, r, high, base, 0.06, exchangeStone, -0.084);
  const cuts = [l];
  for (const x of insets) {
    const half = Math.min(0.34, x - l - 0.06, r - x - 0.06);
    const a = x - half, b = x + half;
    cuts.push(a, b);
    brickFace(bricks, point(a, -0.069), point(b, -0.069), high, brick, low,
      { scale: 0.96, offset: f.length - b, rise: low - base });
    band(a, b, low, low + 0.033, 0.066, silver, -0.084);
  }
  cuts.push(r);
  for (let j = 1; j < cuts.length; j += 2) {
    const a = cuts[j - 1], b = cuts[j];
    band(a, b, low, high, 0.06, exchangeStone, -0.084);
    const n = Math.max(1, Math.round((b - a) / 0.72));
    for (let k = 1; k < n; k++) {
      const x = a + k * (b - a) / n;
      panel(x - 0.009, x + 0.009, 0.155, base, silver, 0.072);
    }
    panel(a, b, 1.851, 1.869, silver, 0.072);
  }
  for (const x of cuts.slice(1, -1)) {
    panel(x - 0.009, x + 0.009, 0.155, low, silver, 0.072);
    panel(x - 0.009, x + 0.009, high, base, silver, 0.072);
  }
  for (const y of [0.482, 1.17]) panel(l, r, y, y + 0.018, silver, 0.072);
}

// Fold the silver flashing over a dark fascia. The light is tucked
// behind the drip edge, centred on the opening rather than the canopy.
function hood({ band }, l, r, low, high, front, back, centre) {
  band(l, r, low, high - 0.055, front - 0.05, slate, back);
  band(l, r, high - 0.055, high, front, silver, back);
  band(l, r, low - 0.04, high - 0.055, front, silver, front - 0.085);
  band(l + 0.05, r - 0.05, low - 0.018, low, front - 0.11, silver, back);
  const d = (front + back) / 2;
  band(centre - 0.76, centre + 0.76, low - 0.045, low - 0.018, d + 0.14, recess, d - 0.14);
  band(centre - 0.71, centre + 0.71, low - 0.052, low - 0.045, d + 0.095, lintel, d - 0.095);
}

// The Wood walk and the transit path end at the same size door pair.
// Absorb the different opening widths in the fixed sidelights.
function entryDoors(glass, f, l, r, depth, head) {
  const { band, panel } = f;
  const mid = (l + r) / 2, left = mid - 1.04, right = mid + 1.04;
  const frame = depth + 0.075, sill = depth + 0.23;
  glazing(glass, f, left, right, 2.27, head, 2, 1, depth);
  band(l, r, 2.21, 2.31, frame, slate, depth - 0.1);
  for (const [a, b] of [[l, left], [right, r]]) {
    glazing(glass, f, a, b, 2.27, head, 1, 1, depth);
    glazing(glass, f, a, b, 0.23, 2.21, 1, 1, depth);
    band(a, b, 0, 0.23, frame, slate, depth - 0.12);
  }
  for (const x of [left, right]) band(x - 0.05, x + 0.05, 0, head, frame + 0.02, silver, depth - 0.1);
  glazing(glass, f, left, right, 0.035, 2.21, 2, 1, depth);
  band(left, right, 0, 0.035, sill, silver, depth - 0.12);
  band(mid - 0.012, mid + 0.012, 0.035, 2.21, frame, recess, depth);
  for (const side of [-1, 1]) {
    const a = side < 0 ? left + 0.05 : mid + 0.012, b = side < 0 ? mid - 0.012 : right - 0.05;
    const x = mid + side * 0.076;
    band(a, b, 0.035, 0.23, frame, silver, depth);
    panel(a + 0.025, b - 0.025, 0.066, 0.2, windows[3], frame + 0.006);
    band(a, b, 0.94, 1.03, frame, silver, depth);
    band(x - 0.064, x + 0.064, 0.23, 2.21, frame + 0.006, silver, depth);
    for (const y of [0.88, 1.4]) band(x - 0.024, x + 0.024, y, y + 0.04, frame + 0.102, slate, frame);
    band(x - 0.019, x + 0.019, 0.84, 1.48, frame + 0.13, slate, frame + 0.094);
  }
  // Return the sill across the recess. Keep the rubber field and
  // its ribs on separate planes at the long view down the walk.
  band(left, right, 0, 0.012, sill + 1.09, silver, sill);
  band(left + 0.03, right - 0.03, 0.012, 0.022, sill + 1.06, FRONTAGE.tires, sill + 0.03);
  for (let i = 0; i < 15; i++) {
    const d = sill + 0.073 + i * 0.067;
    band(left + 0.04, right - 0.04, 0.022, 0.032, d + 0.03, slate, d);
  }
}

// Each threshold falls from the door seal to its own apron slab.
// Break the pour at the channel. The grate sections follow the pitch
// of the lights above, including the narrower pair on each side wall.
function engineSill(mass, { band, rect }, l, r, cols) {
  const lip = d => rect(l, r, d, -0.72);
  band(l, r, 0, 0.014, 0.05, cornice, -0.72);
  mass.loft(lip(0.05), lip(-0.056), 0.014, 0.029, cornice);
  mass.loft(lip(-0.056), lip(-0.229), 0.029, 0.052, FRONTAGE.tires);
  mass.loft(lip(-0.229), lip(-0.496), 0.052, 0.09, cornice, { cap: true });
  // Recess the slots between the two continuous edge angles. Keep
  // the metal just above the fall so the slots read from the walk.
  for (const [d, y] of [[-0.051, 0.029], [-0.208, 0.05]]) {
    band(l, r, y - 0.01, y + 0.006, d, slate, d - 0.026);
  }
  for (let i = 0; i < 3; i++) {
    const d = -0.084 - 0.043 * i, y = 0.034 + i * 0.0057;
    band(l + 0.07, r - 0.07, y - 0.003, y + 0.006, d, FRONTAGE.roofs[1], d - 0.025);
  }
  // Span the long bars with a single casting at each division.
  // Sink both ends into the edge angles, following the same fall.
  const pitch = (r - l - 0.14) / cols;
  for (let j = 0; j <= cols; j++) {
    const x = l + 0.07 + j * pitch;
    const rib = d => rect(x - 0.03, x + 0.03, d, d - 0.056);
    mass.loft(rib(-0.055), rib(-0.196), 0.034, 0.055, slate, { cap: true });
  }
}

// The doors are full-height glazed sections behind the masonry. Return
// the running bond down the jambs, with the stone base below it.
function engineDoor(mass, bricks, glass, f, l, r) {
  const { band, point, panel } = f;
  const head = 4.93, depth = -0.6, guide = 0.14;
  band(l, r, 0, head, depth - 0.08, recess, -0.96);
  for (const x of [l, r]) {
    const a = point(x), b = point(x, depth);
    const jamb = x === l ? face(mass, a, b) : face(mass, b, a);
    brickFace(bricks, jamb.point(0), jamb.point(jamb.length), head, brick, base,
      { scale: 0.96, offset: f.length - x, rise: 0 });
    // Turn the four stone courses into the opening. Stop the
    // joint shadows at the guide rather than behind the glass.
    const start = x === l ? -0.06 : guide, end = x === l ? -depth - guide : -depth + 0.06;
    jamb.band(x === l ? -0.036 : start, x === r ? -depth + 0.036 : end, 0, 0.155, 0.017, FRONTAGE.precast);
    jamb.band(start, end, 0.155, base, 0.024, exchangeStone);
    for (const y of [0.482, 1.17, 1.851]) jamb.panel(start, end, y, y + 0.018, silver, 0.029);
  }
  // Raised guide channels frame the thin horizontal seals between
  // moving sections. Seat the lower rail on a rubber weather strip.
  const bottom = 0.09, top = head - 0.06;
  // Five lights across the full apparatus doors. The narrow
  // service doors use three at the same approximate module.
  const cols = r - l > 3 ? 5 : 3;
  glazing(glass, f, l + 0.07, r - 0.07, bottom, top, cols, 8, depth);
  for (const x of [l, r - 0.11]) {
    band(x, x + 0.11, bottom, head, depth + guide, slate, depth - 0.09);
    band(x + 0.021, x + 0.089, bottom, head, depth + 0.158, silver, depth + guide);
    band(x + 0.036, x + 0.074, bottom, 0.47, depth + 0.17, recess, depth + 0.158);
  }
  // Pale rails stand proud of the glass. Keep a narrow gasket
  // below each section and run the outer tracks into the hood.
  for (let i = 1; i < cols; i++) {
    const x = l + 0.07 + i * (r - l - 0.14) / cols;
    band(x - 0.046, x + 0.046, 0.32, head, depth + 0.033, recess, depth);
    band(x - 0.034, x + 0.034, 0.32, head, depth + 0.063, silver, depth + 0.033);
  }
  for (let j = 1; j < 8; j++) {
    const y = bottom + (top - bottom) * j / 8;
    band(l + 0.11, r - 0.11, y - 0.032, y + 0.032, depth + 0.081, lintel, depth);
    band(l + 0.11, r - 0.11, y - 0.045, y - 0.029, depth + 0.085, slate, depth + 0.03);
  }
  band(l + 0.11, r - 0.11, bottom, 0.157, depth + 0.085, FRONTAGE.tires, depth);
  band(l + 0.11, r - 0.11, 0.157, 0.32, depth + 0.062, silver, depth);
  // Fold the bottom extrusion over the rubber and set a dark
  // recessed lift pocket in the centre of each leaf.
  band(l + 0.11, r - 0.11, 0.157, 0.185, depth + 0.092, lintel, depth + 0.062);
  const mid = (l + r) / 2;
  band(mid - 0.18, mid + 0.18, 0.202, 0.298, depth + 0.074, recess, depth + 0.062);
  panel(mid - 0.156, mid + 0.156, 0.211, 0.28, FRONTAGE.tires, depth + 0.078);
  band(mid - 0.17, mid + 0.17, 0.268, 0.302, depth + 0.103, silver, depth + 0.074);
  engineSill(mass, f, l, r, cols);
  hood(f, l - 0.14, r + 0.14, head - 0.03, head + 0.29, 0.81, depth, (l + r) / 2);
}

// A deep silver-lined eave spans the recessed doors. Taper the
// brackets up from the brick piers to the outer edge of the lining.
// The eave stays straight even where the door line steps in.
function soffit(mass, f, count, eave, reach) {
  const span = f.length / count;
  const lining = (l, r) => [f.point(l, reach(l)), f.point(r, reach(r)), f.point(r), f.point(l)];
  for (let j = 0; j < count; j++) {
    mass.block(lining(j * span + 0.012, (j + 1) * span - 0.012),
      { base: eave - 0.065, top: eave, tone: silver, soffit: true, edges: false });
  }
}

function bracket(mass, f, mid, eave, reach) {
  const arm = out => f.rect(mid - 0.095, mid + 0.095, out, -0.025);
  const tip = reach - 0.06;
  mass.loft(arm(0.18), arm(tip * 0.37), eave - 0.96, eave - 0.44, silver, { soffit: true });
  mass.loft(arm(tip * 0.37), arm(tip), eave - 0.44, eave - 0.15, silver);
  f.band(mid - 0.14, mid + 0.14, eave - 0.15, eave - 0.06, tip, lintel);
}

function bays(mass, bricks, glass, f, count, eave, reach) {
  const { length: w } = f;
  const span = w / count, half = 2.04;
  masonryPanel(bricks, f, 0, w, 4.93, eave, 0, -1);
  soffit(mass, f, 2 * count, eave, reach);
  let last = 0;
  for (let i = 0; i <= count; i++) {
    const x = span * (i + 0.5), l = x - half, r = x + half;
    const end = i === count ? w : l;
    const mid = (last + end) / 2;
    plinth(bricks, f, last, end, -1, [mid]);
    masonryPanel(bricks, f, last, end, base, 4.93, 0, -1);
    bracket(mass, f, mid, eave, reach(mid));
    if (i === count) break;
    engineDoor(mass, bricks, glass, f, l, r);
    last = r;
  }
}

// Carry the brick bond into the deep reveals. The projecting caps sit
// on the glazing joints and support the folded shade above each bank.
function sideWindows(mass, bricks, glass, f, l, r, end) {
  const { point, band, rect } = f;
  const sill = 3.04, head = 5.31, depth = -0.52, pitch = (r - l) / 5;
  masonryPanel(bricks, f, l, r, base, 2.94, -0.18);
  masonryPanel(bricks, f, l, r, 5.48, end, -0.18);
  for (const x of [l, r]) {
    const a = point(x), b = point(x, depth);
    brickFace(bricks, x === l ? a : b, x === l ? b : a, head, brick, sill,
      { scale: 0.96, offset: f.length - x + (x === l ? depth : 0), rise: sill - base });
  }
  glazing(glass, f, l, r, sill, head, 5, 3, depth);
  for (let j = 1; j < 3; j++) {
    const y = sill + j * (head - sill) / 3;
    band(l, r, y - 0.032, y + 0.032, -0.345, silver, depth);
  }
  for (let i = 0; i <= 5; i++) {
    const x = l + i * pitch;
    const a = Math.max(l, x - 0.042), b = Math.min(r, x + 0.042);
    band(a, b, sill, head, -0.315, slate, depth);
    band(a + 0.008, b - 0.008, sill, head, -0.286, silver, -0.315);
    if (i > 0 && i < 5) {
      const rib = d => rect(x - 0.027, x + 0.027, d, -0.31);
      mass.loft(rib(-0.21), rib(0.39), 5.11, head, silver, { soffit: true });
    }
  }

  // Pitch the cast sill away from the glass. The shade replaces the
  // bottom of the upper brick panel so its soffit stays clear of brick.
  mass.loft(rect(l, r, 0.09, -0.84), rect(l, r, -0.32, -0.84),
    2.995, sill, lintel, { cap: true });
  band(l, r, 2.94, 2.995, 0.09, lintel, -0.84);
  band(l, r, sill, sill + 0.042, -0.302, silver, -0.52);
  band(l, r, head, 5.44, 0.435, slate, -0.83);
  band(l, r, 5.44, 5.48, 0.47, silver, -0.83);
  band(l, r, head - 0.025, 5.38, 0.47, silver, 0.417);
}

// Two side portals straddle the drive. Build the returns and recessed
// window banks around actual openings in the wall, including the door
// at the end of the footpath from Wood.
function sideWall(mass, bricks, glass, f, end, first, entrance, reach) {
  const { length: w } = f;
  const a = first ? 3.1 : 0, b = first ? w : w - 3.1;
  const start = first ? 0 : b, stop = start + 3.1;
  engineDoor(mass, bricks, glass, f, start + 0.24, stop - 0.24);
  masonryPanel(bricks, f, start, stop, 4.93, end);
  for (const l of [start, stop - 0.24]) {
    plinth(bricks, f, l, l + 0.24, -0.86);
    masonryPanel(bricks, f, l, l + 0.24, base, 4.93);
  }
  const insets = [];
  // Align the upper brick pier with the Wood entrance. Keep both
  // sidelights in the shade of the deep stone returns and metal hood.
  if (entrance) {
    entryDoors(glass, f, 14.06, 16.72, -0.56, base);
    for (const x of [13.73, 16.72]) {
      f.band(x, x + 0.33, 0, base, 0.19, exchangeStone, -0.69);
      for (const y of [0.482, 1.17, 1.851]) f.panel(x, x + 0.33, y, y + 0.018, silver, 0.202);
    }
    hood(f, 13.58, 17.2, base, 2.84, 1.94, -0.64, 15.39);
  }
  const n = Math.round((b - a) / 7);
  const cuts = Array.from({ length: n + 1 }, (_, j) => entrance && j === 2 ? 15.39 : a + j * (b - a) / n);
  soffit(mass, f, n * 3, end, reach);
  for (const t of cuts) {
    const x = Math.min(w - 0.31, Math.max(0.31, t));
    bracket(mass, f, x, end, reach(x));
  }
  for (let j = 0; j < n; j++) {
    const x = (cuts[j] + cuts[j + 1]) / 2;
    const half = Math.min(2.21, x - cuts[j] - 0.74);
    const l = x - half, r = x + half;
    if (!entrance || Math.abs(x - 15.4) > 4) {
      insets.push(x - 0.68, x + 0.68);
    }
    masonryPanel(bricks, f, cuts[j], l, base, end);
    masonryPanel(bricks, f, r, cuts[j + 1], base, end);
    sideWindows(mass, bricks, glass, f, l, r, end);
  }
  if (entrance) {
    plinth(bricks, f, a, 14.06, -0.86, insets.filter(t => t < 14.06));
    plinth(bricks, f, 16.72, b, -0.86, insets.filter(t => t > 16.72));
  } else plinth(bricks, f, a, b, -0.86, insets);
}

// Wrap the stair corner in a single course of cast sills. Carry the
// window divisions into the plinth and project the main pressure caps
// ahead of the smaller silver glazing bars.
function cornerWindows(glass, f, l, r, count, back) {
  const { band, panel } = f;
  const pitch = (r - l) / count;
  band(l, r, 0, 1, 0.06, exchangeStone, back);
  band(l, r, 2.31, base, 0.06, exchangeStone, back);
  glazing(glass, f, l, r, 1, 2.31, count, 2, 0.06);
  // The boulevard face starts at the outer brick arris. Run its
  // mouldings past the corner by the projection of the lobby trim.
  const trim = (y, top, depth, tone) =>
    band(l === 0 ? 0.06 - depth : l, r, y, top, depth, tone, 0);
  trim(0, 0.15, 0.085, cornice);
  trim(0.84, 0.89, 0.072, slate);
  trim(0.89, 1.01, 0.17, lintel);
  trim(2.31, 2.39, 0.14, silver);
  for (let j = 0; j <= count; j++) {
    const x = l + j * pitch;
    const start = x === 0 ? -0.09 : x - 0.035;
    band(start, Math.min(r, x + 0.035), 1.01, 2.31, j % 2 ? 0.112 : 0.15, silver, 0);
    if (j && j < count) panel(x - 0.01, x + 0.01, 0.15, 0.84, windows[3], 0.065);
  }
}

// The two upper banks have paired opening lights at each end of
// the bottom row. Set their stiles proud of the fixed silver grid.
function lobbySash(glass, f, l, r, head) {
  const { band } = f;
  const sill = 5.46, pitch = (r - l) / 7, rise = (head - sill) / 3;
  glazing(glass, f, l, r, sill, head, 7, 3, -1.06);
  band(l, r, 5.39, 5.48, -0.69, silver, -1.22);
  for (let i = 1; i < 7; i++) {
    const x = l + i * pitch;
    band(x - 0.034, x + 0.034, 5.48, head, -0.95, silver, -1.07);
  }
  for (const i of [1, 2]) {
    const y = sill + i * rise;
    band(l, r, y - 0.037, y + 0.037, -0.98, silver, -1.07);
  }
  for (const i of [0, 1, 5, 6]) {
    const a = l + i * pitch + 0.036, b = l + (i + 1) * pitch - 0.036;
    const y = sill + 0.04, top = sill + rise - 0.04;
    for (const x of [a, b - 0.057]) band(x, x + 0.057, y, top, -0.97, silver, -1.05);
    for (const h of [y, top - 0.065]) band(a + 0.057, b - 0.057, h, h + 0.065, -0.97, silver, -1.05);
  }
}

// Return the lining around the hip, leaving a dark reveal at the
// fascia. Two downlights sit over the upper sash, clear of the joints.
function lobbyRoof(mass, p, head) {
  const rear = 26.28, eave = 41.14, street = -1.49, court = 21.74;
  const y = head + 0.26, rise = 2.96;
  hip(mass, p, rear, eave, street, court, y, rise);

  // Two low ventilators break the light metal plane above the entry.
  // Sink the square boots into the pitch and keep their cowls level.
  const run = (eave - rear) / 2 - 0.12;
  for (const d of [7.1, 12.65]) {
    const x = (eave + rear) / 2 + 1.22, top = y + (eave - x) * rise / run;
    const box = w => [p(x - w, d + w), p(x + w, d + w), p(x + w, d - w), p(x - w, d - w)];
    mass.loft(box(0.47), box(0.35), top - 0.23, top + 0.2, windows[3], { cap: true });
    mass.block(box(0.31), { base: top + 0.2, top: top + 0.48, tone: recess, edges: false });
    mass.loft(box(0.43), box(0.26), top + 0.48, top + 0.64, silver, { cap: true, soffit: true });
  }
  const { band, point, length } = face(mass, p(eave, court), p(eave, street));
  const pitch = (length - 0.2) / 9;
  band(0.1, length - 0.1, head - 0.055, head, -2.61, silver, rear - eave + 0.1);
  for (let i = 0; i < 9; i++) {
    const a = 0.1 + i * pitch;
    band(a + 0.014, a + pitch - 0.014, head - 0.055, head, -0.1, silver, -2.58);
    if (i !== 3 && i !== 5) continue;
    const [x, z] = point(a + pitch / 2, -1.06);
    const disc = (radius, drop, tone) => {
      const rim = Array.from({ length: 12 }, (_, j) => {
        const angle = j * Math.PI / 6;
        return [x + radius * Math.cos(angle), z + radius * Math.sin(angle)];
      });
      mass.block(rim, { base: head - drop, top: head, tone, soffit: true, edges: false });
    };
    disc(0.16, 0.08, recess);
    disc(0.115, 0.085, lintel);
  }
}

// The public wing turns the corner towards the transit walk. Bring
// the stair piers through both floors and set the lobby back a full
// bay under the brick bridge. Keep the ground line on the survey.
function publicWing(mass, bricks, glass, p) {
  const end = 20.4, front = 39.65, head = 8.53;
  const lobby = face(mass, p(front, end), p(front, 0));
  const { band, panel } = lobby;
  const pier = 3.64, mid = end / 2, far = end - pier;
  // Solid backing stops behind the entrance. Close the return over
  // the last engine door up to the hip, clear of the lower roof.
  band(0.39, end - 0.39, 0, head, -2.13, brick, -7.8);
  band(0.39, end - 1.46, 5.94, head, -7.8, brick, -11.95);
  // Continue the two terminal piers and the recessed brick courses
  // around the high return. Counterflashing closes the low roof.
  const wall = face(mass, p(27.17, 1.04), p(27.17, end));
  const bay = wall.length / 4;
  for (let i = 0; i <= 4; i++) {
    const left = Math.max(0, i * bay - 0.46), right = Math.min(wall.length, i * bay + 0.46);
    masonryPanel(bricks, wall, left, right, 5.94, head);
    if (i < 4) masonryPanel(bricks, wall, right, (i + 1) * bay - 0.46, 5.94, head, -0.22);
  }
  wall.band(0, wall.length, 6.46, 6.72, 0.1, windows[3], -0.31);
  wall.band(0, wall.length, 6.72, 6.79, 0.14, silver, -0.31);
  const join = face(mass, p(31.87, 1.04), p(27.17, 1.04));
  // Sink the high lights into the step above the last engine bay.
  // Turn their sill down over the standing seams of the lower hip.
  masonryPanel(bricks, join, 0, 0.31, 5.94, head);
  masonryPanel(bricks, join, 3.14, join.length, 5.94, head);
  masonryPanel(bricks, join, 0.31, 3.14, 5.94, 6.77);
  masonryPanel(bricks, join, 0.31, 3.14, 8.19, head);
  glazing(glass, join, 0.31, 3.14, 6.77, 8.19, 3, 2, -0.22);
  join.band(0.25, 3.2, 6.73, 6.82, 0.15, silver, -0.31);
  join.band(0.25, 3.2, 6.61, 6.73, 0.15, windows[3], 0.07);

  // Stair slots interrupt the bond instead of sitting on top of it.
  // A continuous stone datum wraps around to the boulevard.
  for (const a of [0, far]) {
    const b = a + pier, x = a + pier / 2;
    if (a === far) {
      cornerWindows(glass, lobby, a, b, 4, -2.16);
      const reveal = face(mass, p(front - 2, pier), p(front, pier));
      glazing(glass, reveal, 0, 2, 1, 2.31, 2, 2, 0.08);
    } else {
      // Stop the outer return before the brick inset on the court.
      plinth(bricks, lobby, a, b, -0.48, [x - 1.05, x + 1.05]);
      band(a + 0.35, b, 0, base, -0.48, exchangeStone, -2.16);
    }
    // Only the inner jambs reach back to the lobby. Stop the outside
    // ones short of the recessed sash around the two corners.
    masonryPanel(bricks, lobby, a, x - 0.39, base, head, 0.06, a === 0 ? -1.14 : -2.16);
    masonryPanel(bricks, lobby, x + 0.39, b, base, head, 0.06, a === far ? -1.14 : -2.16);
    glazing(glass, lobby, x - 0.39, x + 0.39, base, head, 1, 7, -0.19);
    for (const side of [-1, 1]) {
      const u = x + side * 0.39;
      const outer = lobby.point(u, 0.06), inner = lobby.point(u, -0.19);
      brickFace(bricks, side < 0 ? outer : inner, side < 0 ? inner : outer, head, brick, base,
        { scale: 0.96, offset: end - u });
      band(u - 0.036, u + 0.036, base, head, -0.062, silver, -0.21);
    }
  }
  // Tall banks of sash sit back between the towers. The centre panel
  // lines up with the single structural pier under the spandrel.
  masonryPanel(bricks, lobby, pier, far, 3.2, 5.42, -0.76, -2.16);
  band(pier, far, 5.42, head, -1.19, slate, -2.17);
  band(mid - 0.66, mid + 0.66, 5.42, head, -0.81, exchangeStone, -1.26);
  for (const y of [6.48, 7.5]) panel(mid - 0.66, mid + 0.66, y - 0.012, y + 0.012, silver, -0.8);
  lobbySash(glass, lobby, pier, mid - 0.66, head);
  lobbySash(glass, lobby, mid + 0.66, far, head);
  const doorStart = 6.56, doorEnd = mid - 0.5;
  hood(lobby, pier, far, 2.91, 3.2, -0.5, -2.16, (doorStart + doorEnd) / 2);
  // Pale facing wraps from the canopy down both returns of the
  // centre pier. Keep the shadow joints continuous around its corners.
  band(pier, far, 2.87, 3.2, -0.47, exchangeStone, -0.6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = mid + side * (0.5 + i * (mid - pier - 0.5) / 3);
      panel(x - 0.012, x + 0.012, 2.87, 3.2, silver, -0.46);
    }
  }
  band(mid - 0.48, mid + 0.48, 0, 2.91, -0.5, silver, -2.16);
  for (let i = 0; i < 4; i++) {
    band(mid - 0.5, mid + 0.5, i * 0.72, i * 0.72 + 0.7, -0.47, exchangeStone, -2.16);
  }
  masonryPanel(bricks, lobby, pier, doorStart, 0, 2.91, -1.91, -2.16);
  entryDoors(glass, lobby, doorStart, doorEnd, -1.99, 2.91);
  glazing(glass, lobby, mid + 0.5, far, 0.07, 2.86, 6, 3, -1.99);
  band(mid + 0.5, far, 0, 0.07, -1.52, cornice, -2.17);

  // A glazed corner wraps from the appliance apron into the recessed
  // entry. The other stair has a solid base facing the rear court.
  const street = face(mass, p(front + 0.06, 0), p(31.85, 0));
  const court = face(mass, p(27.17, end), p(front + 0.06, end));
  for (const f of [street, court]) {
    const w = f.length;
    if (f === street) {
      cornerWindows(glass, f, 0, w, 8, -0.3);
    } else {
      // Turn the plinth around the court and seat the ribbon behind
      // the end piers, below the same projecting sill as the upper bank.
      const first = 1.2, last = w - 2.28;
      plinth(bricks, f, 0, first, -0.58);
      plinth(bricks, f, last, w, -0.32, [w - 1.14]);
      f.band(first, last, 0, 0.155, 0.036, FRONTAGE.precast, -0.58);
      f.band(first, last, 0.155, 1, 0.06, exchangeStone, -0.58);
      f.band(first, last, 2.31, base, 0.06, exchangeStone, -0.58);
      f.band(first, last, 0.89, 1.01, 0.17, lintel, -0.58);
      glazing(glass, f, first, last, 1, 2.31, 8, 2, -0.19);
      for (let j = 1; j < 8; j++) {
        const x = first + j * (last - first) / 8;
        f.band(x - 0.044, x + 0.044, 1.01, 2.31, -0.048, silver, -0.19);
        f.panel(x - 0.01, x + 0.01, 0.155, 0.89, windows[3], 0.072);
      }
    }
    const l = f === street ? 1.36 : 1.74, r = w - l;
    masonryPanel(bricks, f, 0, l, base, head);
    masonryPanel(bricks, f, r, w, base, head);
    masonryPanel(bricks, f, l, r, base, 4.92, -0.07);
    const cols = Math.round(r - l);
    glazing(glass, f, l, r, 4.92, head, cols, 4, -0.21);
    f.band(l, r, 4.74, 4.82, 0.02, slate, -0.14);
    f.band(l, r, 4.82, 4.94, 0.13, silver, -0.42);
    for (let i = 0; i <= cols; i++) {
      const x = l + i * (r - l) / cols;
      f.band(x - 0.038, x + 0.038, 4.94, head, -0.068, silver, -0.21);
    }
  }
  lobbyRoof(mass, p, head);
}

export function fireStation(mass, bricks, glass, { ring }) {
  const p = axes(ring);
  // Inset the door backing, leaving solid returns between the five
  // openings on St Pauls and the four facing the parking court.
  // Stop the elbow behind both recessed bands of court glazing.
  const eave = 5.94, front = -1.24, back = 52.64, wood = -1.16, court = 28.46;
  const core = [p(0.86, 0.87), p(1.32, 33.17), p(1.51, 50.59), p(26.68, 50.23),
    p(26.31, 19.98), p(31.86, 19.98), p(31.86, 1.92), p(8, 2.16), p(8, 0.8)];
  mass.block(core, { top: eave, tone: brick, edges: false });
  // Keep the eaves straight above the surveyed changes in wall
  // bearing. Measure the lining and each bracket to the same drip.
  const reach = (f, [x, z], [a, b]) => t => {
    const [u, v] = f.point(t);
    return Math.abs((u - x) * (b - z) - (v - z) * (a - x)) - 0.12;
  };
  for (const [i, n] of [[6, 1], [4, 4], [9, 4]]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const lip = i === 9 ? back : front;
    bays(mass, bricks, glass, f, n, eave, reach(f, p(0, lip), p(1, lip)));
  }
  for (const i of [3, 5]) {
    const f = face(mass, ring[i], ring[i + 1]);
    f.band(0, f.length, 0, base, 0.04, exchangeStone, -0.32);
    masonryPanel(bricks, f, 0, f.length, base, eave, 0.04, -0.32);
  }
  for (const i of [7, 8, 10, 11]) {
    const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const edge = i < 9 ? wood : court;
    sideWall(mass, bricks, glass, f, eave, i === 8 || i === 11, i === 7, reach(f, p(edge, 0), p(edge, 1)));
  }
  hip(mass, p, wood, court, front, back, eave + 0.26, 3.56, { end: 31.85, wall: 1.04 });
  publicWing(mass, bricks, glass, p);
}

// Return the sidewalk brick into the lawn around each tree guard.
// The verge varies in width. Cut the street side square to the mapped
// walk and taper the bricks to the existing circular stone rim.
function treeBorder(mass, runs, [x, z], radius) {
  const half = radius + 0.23;
  for (const { at, length, half: walk } of runs) {
    const [a, b] = at(0, walk), [u, v] = at(1, walk);
    const t = (x - a) * (u - a) + (z - b) * (v - b);
    const d = (x - a) * (v - b) - (z - b) * (u - a);
    if (t < half || t > length - half || d < radius || d > radius + 0.45) continue;
    const corners = [[-half, -d], [half, -d], [half, half], [-half, half]];
    const bed = corners.map(([s, r]) => at(t + s, walk + d + r)).reverse();
    mass.block(bed, { top: 0.003, tone: slate, roof: slate, edges: false });
    for (let side = 0; side < 4; side++) {
      const [l, m] = corners[side], [r, n] = corners[(side + 1) % 4];
      const count = 2 * Math.round(Math.hypot(r - l, n - m) / 0.32) + 1;
      const point = (i, inner) => {
        const s = l + (r - l) * i / count, h = m + (n - m) * i / count;
        const k = inner ? radius / Math.hypot(s, h) : 1;
        return at(t + k * s, walk + d + k * h);
      };
      for (let j = 0; j < count; j++) {
        const tile = gap => [point(j + gap, false), point(j + gap, true),
          point(j + 1 - gap, true), point(j + 1 - gap, false)];
        const tone = j === (count - 1) / 2 ? cornice : FRONTAGE.brick[(side + j) % 3];
        mass.loft(tile(0.008), tile(0.036), 0.003, 0.011, tone, { cap: true });
      }
    }
    break;
  }
}

// Centre of the through sidewalk, on its two surveyed bearings.
const walkDepth = s => -9.914 + (s - 27.41) * (s < 27.41 ? -0.0176 : 0.0344);

// The lane width changes at the engine apron. The transit
// approach already builds the raised south bank. Share its last cut
// with the flush sill and follow the same mitres along the gutter.
function apronEdge(p, mass, kerbs) {
  const bank = (id, low, high) => carriagewayEdges(plan.roads.find(r => r.id === id))
    .right.filter(at => at(0)[1] > low && at(0)[1] < high);
  const wood = bank(1055886016, 86, 100), lawn = bank(1477357010, 123, 142);
  kerbs.ribbon(wood.map(at => at(0.16)), 0.68, false);
  sidewalkCurb(mass, wood, 0.32);

  // The road-side lip dips towards the narrow channel at the joint.
  // Keep it inside the painted shoulder and below both curb returns.
  const gutter = (a, b) => {
    const strip = (outer, inner) => [a(outer), b(outer), b(inner), a(inner)];
    mass.loft(strip(-0.2, 0), strip(-0.18, 0), 0, 0.008, FRONTAGE.roofs[1], { cap: true });
    mass.loft(strip(-0.1, 0), strip(-0.035, 0), 0.008, 0.018, cornice, { cap: true });
  };
  for (const row of [wood, lawn]) {
    for (let j = 1; j < row.length; j++) gutter(row[j - 1], row[j]);
  }
  const start = lawn.at(-1), end = wood[0];
  const { length, point } = edgeFrame(start(0), end(0));
  const files = Math.round(length / 1.55);
  const [x0, z0] = p(0, 0), [u, v] = p(1, 0);
  const cut = t => {
    const [x, z] = point(t);
    const s = (x - x0) * (u - x0) + (z - z0) * (v - z0);
    return [[x, z], p(s, walkDepth(s) - 1.215)];
  };
  for (let i = 0; i < files; i++) {
    const a = i * length / files, b = (i + 1) * length / files;
    gutter(d => point(a, -d), d => point(b, -d));
    const slab = gap => [...cut(a + gap).reverse(), ...cut(b - gap)];
    kerbs.shape(slab(0));
    mass.loft(slab(0), slab(0.012), 0, 0.014, FRONTAGE.roofs[2], { cap: true });
  }
}

// The two public walks and their diagonal shortcut are painted over
// the lawns. Keep the service driveway, fire apron and crossings flush.
export function stationGround(avenues, kerbs, asphalt, mass, shadows) {
  const { walks, grass, brick: paving } = avenues;
  const { ring } = building(stationId);
  const p = axes(ring);
  const shape = (layer, pts) => layer.shape(pts.map(([x, d]) => p(x, d)));
  const rim = pts => curb(pts.map(([x, d]) => p(x, d)), kerbs, mass);

  // Keep the five exits free of generated boulevard trees. Filter after
  // placement so the seed sequence on the rest of the street is stable.
  const [x, z] = ring[7], [u, v] = p(1, 0);
  avenues.trees = avenues.trees.filter(({ at: [a, b], boulevard }) => {
    if (!boulevard) return true;
    const along = (a - x) * (u - x) + (b - z) * (v - z);
    const depth = (a - x) * (v - z) - (b - z) * (u - x);
    if (depth < -12 || depth > 0) return true;
    if (along >= -1 && along <= 32) return false;
    if (along > -21 && along < 52 && !boulevard.apron) {
      // The station's open lawn wells keep their fitted brick edges.
      boulevard.verge = true;
      treeBorder(mass, avenues.saintPauls.runs, [a, b], boulevard.radius);
    }
    return true;
  });

  shape(grass, [[-26, -12.3], [-2.52, -11.91], [-2.52, -10.55], [-0.85, -7.1], [-0.84, 12.1], [-2.36, 13.95],
    [-2.28, 16.64], [-0.68, 18.2], [-0.45, 28.18], [-3.42, 30.94], [-27.25, 30.1]]);
  shape(grass, [[-27.2, 34.3], [-2.7, 35.06], [-0.51, 37.32], [-0.32, 50.6],
    [-3.1, 53.7], [-24, 54.05], [-25.65, 48.68]]);
  shape(paving, [[-2.53, -10.6], [30.08, -11.06], [32.44, 2.3], [-0.64, 1.2]]);
  shape(walks, [[-2.52, -10.58], [30.07, -11.04], [31.8, -7.43], [31.8, 2.26],
    [0, 1], [0, -7.34]]);
  // Meet the Wood sidewalk on its mapped centreline. The wider
  // landing is square to the recessed entrance under the canopy.
  const woodWalk = plan.paths.find(path => path.id === 1324742433);
  const path = edgeFrame(...woodWalk.pts);
  const door = edgeFrame(ring[7], ring[8]);
  const start = 1.28, sill = 15.39;
  const landing = (t, d) => door.point(sill + d, 3.52 - t);
  const run = edgeFrame(path.point(start), landing(0, 0)).length;
  const approach = (t, d) => {
    const [a, b] = path.point(start, d), [c, e] = landing(0, d);
    return [a + (c - a) * t / run, b + (e - b) * t / run];
  };
  avenues.landings.push({ length: run, width: woodWalk.width, at: approach });
  avenues.landings.push({ width: 4.36, length: 3.88, files: 3, at: landing });
  walks.shape([landing(0, -2.18), landing(0, 2.18), landing(3.88, 2.18), landing(3.88, -2.18)]);
  const droppedCurb = bank => {
    const edge = bank.map(([s, d]) => p(s, d));
    kerbs.ribbon(edge, 0.68, false);
    sidewalkCurb(mass, terraceCurb(edge), 0.3);
  };
  for (const side of [-1, 1]) {
    const lip = [0.12, 3.42].map(t => door.point(sill + side * 2.34, t));
    kerbs.ribbon(lip, 0.31, false);
    sidewalkCurb(mass, terraceCurb(lip), 0.24);
  }
  apronEdge(p, mass, kerbs);

  // Carry the apron to the recessed thresholds. The two fronts have
  // slightly different bearings, with a step back at the second bay.
  for (const [lo, hi, near, far, files] of [[-0.25, 8, 0.64, 0.53, 3], [8, 32.08, 1.89, 1.61, 8]]) {
    const width = hi - lo, length = near + 8.4;
    avenues.landings.push({ width, length, files, at(t, d) {
      const s = (lo + hi) / 2 - d;
      const walk = walkDepth(s) + 1.2;
      const sill = near + (far - near) * (s - lo) / width;
      return p(s, walk + t / length * (sill - walk));
    } });
  }

  // The asphalt and the granite share a quarter-round at each side of
  // the drive. Stop the raised returns before the through sidewalk and
  // start them again on its far side, then flare out to the side doors.
  for (const sign of [-1, 1]) {
    const at = (x, width) => [x, 32.21 + sign * width];
    const turn = Array.from({ length: 9 }, (_, i) => {
      const t = i * Math.PI / 16;
      return at(-24.29 - 2.93 * Math.cos(t), 4.82 - 2.62 * Math.sin(t));
    });
    const flare = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return at(-4.5 + 5.01 * t, 2.77 + 1.26 * t * t * (3 - 2 * t));
    });
    shape(asphalt, [at(-28.2, 0), ...turn, ...flare, at(1.17, 4.03), at(1.17, 0)]);
    const wood = sign < 0
      ? [[-25.95, -6.45], [-26.76, 16.83]]
      : [[-12.95, 82.2], [-22.26, 59.04], [-24.61, 53.27], [-26.02, 49.74], [-26.12, 48.98],
        [-26.14, 44.68], [-26.62, 41.29]];
    droppedCurb([...wood, ...turn.slice(0, 6)]);
    droppedCurb([at(-22.64, 2.25), ...flare]);
  }

  // Set the public entrance into a lawn, with a paved return to the
  // transit path and a direct link back out to the boulevard.
  shape(grass, [[32.1, -7.91], [30.07, -11.03], [30.07, -11.58], [52.1, -11.78], [53.7, 5.61],
    [58.48, 10.01], [52.37, 18.22], [51.6, 30.83], [41.92, 31.65], [40.46, 19.86],
    [40.41, -0.48], [32.1, -0.48]]);
  shape(paving, [[39.56, 2.1], [44.72, 2.1], [47.15, 7.71], [54.68, 8.33],
    [54.18, 12.27], [46.36, 12.5], [44.51, 18.2], [39.56, 18.2]]);
  walks.ribbon([p(43.56, -9.54), p(43.56, 10.18), p(60.45, 10.18)], 2.55);
  // Both approaches meet a full-width landing in front of the doors.
  // Its last course runs under the recess, behind the centre pier.
  avenues.landings.push({ width: 2.55, length: 11.79, at: (t, d) => p(43.56 - d, t - 8.15) });
  avenues.landings.push({ width: 2.55, length: 14.5, at: (t, d) => p(59.6 - t, 10.18 - d) });
  avenues.landings.push({ width: 13.12, length: 7.54, files: 8, at: (t, d) => p(45.1 - t, 10.2 - d) });
  // Lay two rows of paving behind the four apparatus bays. Keep the
  // outer edge behind the planted parking island and wheel stops.
  const rear = edgeFrame(ring[9], ring[10]);
  const tail = (t, d) => rear.point(t, 1.45 + d);
  walks.shape([tail(0, -2.05), tail(0, 2.05), tail(rear.length, 2.05), tail(rear.length, -2.05)]);
  // Run lengthwise so the parking clearance follows the edge of
  // the apron instead of spanning the entire depth of the lot.
  avenues.landings.push({ width: 4.1, length: rear.length, files: 2, at: tail });

  // Return the grass along Wood to the parking aisle. Continue the
  // gutter around the bend without cutting across the mapped walk.
  shape(grass, [[-24, 53.67], [-2.25, 50.74], [2.34, 54.86], [2.34, 69.66],
    [4.4, 71.94], [9.88, 72.42], [10.33, 80.44], [7.66, 84.1], [-8.1, 90.8]]);
  shape(grass, [[28.45, 36.26], [34.58, 36.26], [36.51, 37.91], [48.1, 64.77],
    [47.26, 66.57], [19.71, 79.25], [17.52, 77.99], [17.4, 71.83],
    [26.16, 71.83], [29.34, 69.54], [29.34, 54.52], [28.47, 52]]);
  rim([[28.65, 35.95], [34.71, 36.13], [36.18, 36.89], [37.14, 38.45],
    [48.41, 64.62], [48.32, 65.94], [47.25, 66.89], [19.81, 79.57]]);
  shape(grass, [[40.22, 36.27], [40.85, 33.29], [43.17, 32.05], [51.19, 32.05],
    [53.42, 34.65], [57.36, 49.93], [55.73, 58.33], [52.33, 61.32]]);
  rim([[28.51, 31.77], [37.15, 32], [38.45, 32.29], [39.44, 33.26], [51.89, 62.13]]);
  // Widen the throat where the return meets the rear drive.
  shape(asphalt, [[35.32, 32.44], [39.32, 32.52], [41.41, 37.91], [37.17, 39.56],
    [36.18, 36.89], [34.71, 36.13]]);
  shape(asphalt, [[47.38, 65.31], [51.84, 63.02], [52.26, 67.11], [48.32, 70.56], [46.39, 67.29]]);
  // Follow the inside corner around the glazed return. The two
  // flagstone runs meet on a mitre and end before the side bays.
  shape(paving, [[27.12, 20.24], [40.02, 20.19], [42.35, 31.35], [27.22, 32.24]]);
  const width = 2.16;
  for (const [length, along] of [[12.3, true], [9.04, false]]) {
    const at = (t, d) => {
      const across = width / 2 + (along ? d : -d);
      const run = across + t / length * (length - across);
      return along ? p(27.36 + run, 20.4 + across) : p(27.36 + across, 20.4 + run);
    };
    avenues.landings.push({ length, width, at });
  }
}

// Use the same clipped foliage on the boulevard and Wood lawns. Keep
// the low fringe back from the tree wells and both public entrances.
export function stationPlanting(shrubs, shadows) {
  const p = axes(building(stationId).ring);
  const crown = (t, d, r, h) => {
    const [x, z] = p(t, d);
    const foliage = new IcosahedronGeometry(1, 1).rotateY(t).scale(r, h, r * 0.93);
    shrubs.add(foliage, x, STREET + 0.43 * h, z);
    shadows.disc(x, STREET, z, r * 0.82, 0.5, 0.52);
  };
  for (const [start, depth, count, guard] of [[-19, -5, 7, true], [-18, 19.8, 8],
    [33.4, -3.4, 5], [46.9, -4, 3], [46.8, 5, 3], [43, 20.66, 5]]) {
    for (let i = 0; i < count; i++) {
      const t = start + i * 1.55, d = depth + 0.14 * Math.sin(i * 1.8);
      const h = 0.71 + 0.12 * Math.cos(t * 3);
      crown(t, d + 0.17, 1.04, h);
      const atTree = guard && i === count - 1;
      for (const s of [-1, 1]) {
        crown(t + s * 0.42, d - (atTree ? 0.16 : 0.61), 0.53, h * (0.54 + s * 0.11));
      }
    }
  }
}
