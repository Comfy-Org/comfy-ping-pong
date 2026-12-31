import { gableBrick, gableRakes, shingleHip, shingleRoof } from './FreemasonJoinery.js';
import { FRONTAGE } from '../materials.js';
import { around, balcony, brickBlock, brickFace, face } from './StreetFront.js';
import { roundel } from './NorthTrim.js';

const { masonry, lintel, cornice, slate, windows, sky, bronze, roofs, awnings } = FRONTAGE;
const floor = 3.19, first = 3.82, eaves = first + 3 * floor;
const brick = masonry[0];

// White sash frames around dark lower lights and a reflected upper sash.
function sash(glass, { panel, point }, x, w, y, h, n, seed, depth = 0) {
  const left = x - w / 2;
  panel(left, left + w, y, y + h, lintel, depth + 0.048);
  const pitch = (w - 0.1) / n;
  for (let j = 0; j < n; j++) {
    const l = left + 0.1 + j * pitch, r = l + pitch - 0.1;
    const shade = windows[(j + 3 * seed) % windows.length];
    glass.panel(point(l), point(r), y + 0.09, y + h - 0.09, shade, depth + 0.078,
      (seed + j) % 5 ? sky : windows[1]);
  }
  panel(left, left + w, y + h * 0.62, y + h * 0.62 + 0.065, lintel, depth + 0.102);
}

// Turn the pickets and bottom rail into the recess. A light drip
// course separates the dark guard from the slab at each level.
function guardReturns({ band }, x, width, y, d) {
  for (const u of [x - width / 2, x + width / 2]) {
    band(u - 0.032, u + 0.032, y + 0.09, y + 0.16, d - 0.09, slate);
    for (let v = 0.13; v < d - 0.12; v += 0.176) {
      band(u - 0.016, u + 0.016, y + 0.16, y + 1.02, v + 0.038, slate, v);
    }
  }
  band(x - width / 2 - 0.09, x + width / 2 + 0.09, y - 0.074, y, d + 0.137, lintel, d + 0.08);
}

// A single double-hung window fills each face of the projecting bays.
// The lower light is clear. Only the upper sash carries the small panes.
function bayLight(glass, side, y, centre, seed, top) {
  const { length: w, panel, point, band } = side;
  const sill = y + 1.24, head = y + (top ? 2.71 : 2.96), rail = sill + 0.82;
  const l = 0.098, r = w - l, n = centre ? 4 : 3;
  const tint = windows[seed % windows.length];
  glass.panel(point(l), point(r), sill, rail, tint, 0.061, windows[1]);
  glass.panel(point(l), point(r), rail, head, tint, 0.045, sky);
  for (let j = 1; j < n; j++) {
    const x = l + (r - l) * j / n;
    panel(x - 0.014, x + 0.014, rail, head, lintel, 0.062);
  }
  const middle = (rail + head) / 2;
  panel(l, r, middle - 0.015, middle + 0.015, lintel, 0.067);
  band(l, r, rail - 0.043, rail + 0.032, 0.096, lintel);
  band(0, w, sill - 0.08, sill, 0.111, lintel);
  // Stepped stiles and an inset field between successive windows.
  panel(0.083, w - 0.083, y - 0.035, sill - 0.17, cornice, 0.022);
  panel(0.125, w - 0.125, y + 0.008, sill - 0.21, lintel, 0.035);
  for (const x of [0, w - 0.071]) band(x, x + 0.071, y - 0.2, head + 0.03, 0.076, lintel);
}

// Three storeys of continuous, canted oriels sit on the shop headers.
// Glaze the angled returns as well as the wide central light.
function oriel(mass, glass, { point, rect }, x, depth, levels = 3) {
  const bay = [point(x - 1.24, depth), point(x - 0.67, depth + 0.74),
    point(x + 0.67, depth + 0.74), point(x + 1.24, depth)];
  const top = first + levels * floor;
  const head = top - 0.4;
  mass.block(bay, { base: first - 0.29, top: head, tone: lintel, soffit: true, edges: false });
  // Shallow folded copper caps return to the brick below the cornice.
  // The drip follows all three faces, clear of the top sash.
  const rim = [point(x - 1.34, depth), point(x - 0.72, depth + 0.84),
    point(x + 0.72, depth + 0.84), point(x + 1.34, depth)];
  const fold = [point(x - 0.98, depth), point(x - 0.61, depth + 0.09),
    point(x + 0.61, depth + 0.09), point(x + 0.98, depth)];
  mass.block(rim, { base: head, top: head + 0.048, tone: FRONTAGE.awnings[1], soffit: true, edges: false });
  mass.loft(rim, fold, head + 0.048, top - 0.15, FRONTAGE.patina, { cap: true });

  // The skirt tapers back to the brick header. Its two knees line
  // up with the arrises where the angled lights meet the centre.
  const foot = [point(x - 1.06, depth), point(x - 0.59, depth + 0.24),
    point(x + 0.59, depth + 0.24), point(x + 1.06, depth)];
  mass.loft(foot, bay, first - 0.45, first - 0.29, cornice, { soffit: true });
  for (const u of [x - 0.67, x + 0.67]) {
    const knee = d => rect(u - 0.089, u + 0.089, d, 0.1);
    mass.loft(knee(0.24), knee(depth + 0.72), 3.05, first - 0.29, lintel, { soffit: true });
  }
  for (let i = 0; i < 3; i++) {
    const side = face(mass, bay[i], bay[i + 1]);
    for (let k = 0; k < levels; k++) {
      bayLight(glass, side, first + k * floor, i === 1, i + k, k === levels - 1);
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

// The Harbour pediments have grey lap siding inside deep white rakes.
// Clip both ends of each board to the pitch, leaving its lower edge
// proud of the next course. Return the metal flashing into the hip.
function harbourGable(mass, f, x, half, top = eaves, shingles, brickGable) {
  const { rect, band } = f;
  const base = top + .38, rise = top < eaves ? 2.23 : 2.76, depth = 1.28;
  const rear = shingles ? -8.24 : -6.6;
  const cut = (h, out, back) => {
    const r = Math.max(0.025, half * (1 - h / rise));
    return rect(x - r, x + r, out, back);
  };
  mass.loft(cut(0, depth, rear), cut(rise, depth, rear), base, base + rise, slate, { cap: true });
  if (brickGable) {
    gableBrick(brickGable, f, x, half, base, rise, brick, 1.31);
  } else {
    const step = rise / 12;
    for (let i = 0; i < 12; i++) {
      const a = step * i, b = a + step - .012;
      mass.loft(cut(a, 1.352, 1.274), cut(b, 1.303, 1.274), base + a, base + b,
        roofs[1], { soffit: true });
    }
  }
  const radius = half + .21, peak = base + rise + .13;
  const rake = gableRakes(mass, f, x, radius, base, peak);
  rake(-0.218, -0.143, 1.402, 1.26, cornice);
  rake(-0.143, 0, 1.458, 1.23, lintel);
  rake(0, 0.056, 1.49, shingles ? rear : -3.2, slate);
  if (shingles) shingleRoof(shingles, f, x, radius, 1.49, rear, base + .075, peak + .075);
  band(x - half - 0.15, x + half + 0.15, base - 0.26, base - 0.07, 1.44, lintel, -0.64);
  band(x - half - 0.22, x + half + 0.22, base - 0.07, base, 1.54, cornice, -0.64);
  band(x - half - 0.18, x + half + 0.18, base, base + 0.048, 1.49, lintel, 1.28);
}

function gableVent(mass, f, x, top) {
  // A rolled white rim stands clear of the clapboards. Stop the
  // angled blades on the chord inside the ring at each height.
  const y = top + 1.4;
  roundel(mass, f, x, y, 0.668, 1.383, lintel, 24);
  roundel(mass, f, x, y, 0.59, 1.397, slate, 24);
  for (let j = -6; j <= 6; j++) {
    const h = 0.084 * j, span = Math.sqrt(0.58 ** 2 - (Math.abs(h) + 0.03) ** 2);
    const cut = d => f.rect(x - span, x + span, d, 1.39);
    mass.loft(cut(1.449), cut(1.411), y + h - 0.029, y + h + 0.029, roofs[1], { cap: true });
  }
}

// The two Boush pavilions step forward of the clapboard gallery.
// Keep the whole ground floor behind the mapped line of the walk.
const setback = 1.46;
function pediment(mass, bricks, glass, f, x, half, shingles) {
  const { band, point } = f;
  const l = x - half, r = x + half;
  band(l, r, first - 0.32, eaves, 0.46, brick);
  brickFace(bricks, point(l, 0.46), point(r, 0.46), eaves, brick, first - 0.32);
  for (const sign of [-1, 1]) oriel(mass, glass, f, x + sign * half / 2, 0.44);
  // The white eaves sit directly over the heads of the two bays.
  band(l - 0.12, r + 0.12, eaves - 0.16, eaves + 0.14, 1.32, lintel);
  harbourGable(mass, f, x, half, eaves, shingles);
  gableVent(mass, f, x, eaves);
}

// Fit whole upright bricks over the casing, with a narrow mortar bed.
function soldierCourse({ band, panel }, l, r, base, top) {
  const count = Math.round((r - l) / 0.104), pitch = (r - l) / count;
  band(l, r, base, top, 0.059, cornice);
  for (let i = 0; i < count; i++) {
    const u = l + i * pitch;
    panel(u + 0.005, u + pitch - 0.005, base + 0.011, top - 0.011, i % 5 ? brick : masonry[1], 0.067);
  }
}

// The pairs of tall doors have a white casing inside a soldier
// course. Keep the middle gallery doors on their clapboard backing.
function balconyDoors(glass, f, x, w, y, seed, masonryWall) {
  const l = x - w / 2, r = x + w / 2, head = y + 2.43;
  sash(glass, f, x, w, y, 2.43, 2, seed);
  for (const u of [l, r]) f.band(u - 0.063, u + 0.063, y, head, 0.139, lintel);
  f.band(l - 0.063, r + 0.063, head, head + 0.064, 0.148, lintel);
  f.band(x - 0.044, x + 0.044, y, head, 0.117, lintel);
  for (const u of [x - 0.117, x + 0.117]) f.panel(u - 0.016, u + 0.016, y + 1.07, y + 1.29, bronze, 0.13);
  if (masonryWall) soldierCourse(f, l - 0.17, r + 0.17, head + 0.064, head + 0.284);
}

// The street ends have a pair of full height bays flanked by narrow
// balconies. Turn the stone sills round the exposed end of each wing.
function endWall(mass, bricks, glass, f, shingles) {
  const w = f.length, pitch = w / 4;
  pediment(mass, bricks, glass, f, w / 2, pitch, shingles);
  for (let j = 0; j < 4; j++) {
    const x = (j + 0.5) * pitch;
    sash(glass, f, x, pitch * 0.62, 0.84, 2.11, 2, j);
    f.band(x - pitch * 0.34, x + pitch * 0.34, 0.71, 0.84, 0.17, lintel);
    if (j === 1 || j === 2) continue;
    for (let k = 0; k < 3; k++) {
      const y = first + k * floor;
      balconyDoors(glass, f, x, 1.94, y, k + j, true);
      balcony(f, x, 2.62, y, 0.91);
      guardReturns(f, x, 2.62, y, 0.91);
    }
  }
}

function harbourWindow({ band, panel }, x, width, pitch) {
  const l = x - width / 2, r = x + width / 2;
  for (const t of [l, r]) band(t - 0.052, t + 0.052, 0.31, 3.14, 0.133, lintel);
  band(l - 0.09, r + 0.09, 0.714, 0.793, 0.205, lintel);
  // Tilt the slats behind the storefront mullions. Alternate open
  // and shaded lights along the brick street wall.
  for (let j = 0; j < 3; j++) {
    const a = l + j * width / 3 + 0.084, b = l + (j + 1) * width / 3 - 0.084;
    const stop = (Math.round(x / pitch) + j) % 3 ? 9 : 16;
    for (let i = 0; i < stop; i++) {
      const y = 2.975 - i * 0.114;
      panel(a, b, y, y + 0.054, cornice, 0.089, lintel);
    }
  }
  for (const u of [x - width / 6, x + width / 6]) {
    band(u - 0.041, u + 0.041, 0.79, 3.14, 0.164, lintel);
  }
}

// Each canopy shelters two bronze leaves and a narrow light on either
// side. Divide the transom on the jambs, keeping the glass behind the
// stops and clear of the brick plinth on the flush street fronts.
function shopEntrance(mass, glass, { point, rect, band, panel }, x, width, seed) {
  const half = width / 3, outer = width / 2, head = 2.36;
  const pane = (l, r, y, top, out) => glass.panel(point(l), point(r), y, top,
    windows[seed % windows.length], out, windows[1]);
  const sill = depth => rect(x - half - 0.06, x + half + 0.06, depth, 0);
  mass.loft(sill(0.295), sill(0.251), 0, 0.054, cornice, { cap: true });
  band(x - half, x + half, 0.054, 0.071, 0.226, FRONTAGE.silver);
  // A dark gasket closes the gap between the two meeting stiles.
  panel(x - 0.015, x + 0.015, 0.071, head, FRONTAGE.tires, 0.143);
  band(x - outer, x + outer, head, head + 0.096, 0.195, bronze);
  band(x - outer, x + outer, head + 0.096, head + 0.121, 0.205, cornice);
  band(x - outer, x + outer, 2.704, 2.79, 0.202, lintel);
  band(x - 0.029, x + 0.029, head + 0.12, 2.71, 0.156, bronze);

  for (const side of [-1, 1]) {
    const jamb = x + side * half, edge = x + side * outer;
    const l = Math.min(edge, jamb) + 0.052, r = Math.max(edge, jamb) - 0.052;
    band(edge - 0.075, edge + 0.075, 0, 2.79, 0.174, lintel);
    band(edge - 0.036, edge + 0.036, 0.38, 2.71, 0.201, cornice, 0.171);
    band(jamb - 0.052, jamb + 0.052, 0.054, 2.79, 0.211, bronze);
    band(l, r, 0, 0.36, 0.152, masonry[2]);
    band(l, r, 0.36, 0.425, 0.215, lintel);
    pane(l, r, 0.425, head, 0.088);
    pane(l, r, head + 0.12, 2.71, 0.088);
    for (const u of [l, r]) band(u - 0.024, u + 0.024, 0.425, head, 0.128, bronze);
    band(l, r, 1.085, 1.141, 0.136, bronze);

    const a = Math.min(x, jamb) + 0.009, b = Math.max(x, jamb) - 0.009;
    pane(a, b, head + 0.12, 2.71, 0.107);
    // Keep the kick plates ahead of the plinth and seat the pulls
    // on small backplates beside the meeting stiles.
    band(a, b, 0.071, head, 0.135, bronze);
    pane(a + 0.087, b - 0.087, 0.332, head - 0.094, 0.148);
    panel(a + 0.06, b - 0.06, 0.095, 0.284, FRONTAGE.silver, 0.151);
    for (const u of [a + 0.043, b - 0.043]) band(u - 0.043, u + 0.043, 0.071, head, 0.173, bronze, 0.134);
    for (const y of [0.31, head - 0.115]) band(a, b, y, y + 0.045, 0.165, bronze, 0.134);
    const pull = x + side * 0.138;
    band(pull - 0.024, pull + 0.024, 0.84, 1.532, 0.281, FRONTAGE.silver, 0.235);
    for (const y of [0.89, 1.43]) {
      band(pull - 0.041, pull + 0.041, y - 0.024, y + 0.076, 0.171, bronze, 0.135);
      band(pull - 0.024, pull + 0.024, y, y + 0.052, 0.241, FRONTAGE.silver, 0.17);
    }
  }
}

function harbourCanopy(mass, { band, rect }, x, width, pitch) {
  for (const side of [-1, 1]) {
    const u = x + side * width * 0.43;
    band(u - 0.14, u + 0.14, 2.742, 2.79, 1.38, lintel, 1.24);
  }
  band(x - pitch / 2, x + pitch / 2, 2.822, 2.86, 1.671, FRONTAGE.silver, 1.64);
  for (let j = -3; j <= 3; j++) {
    const u = x + j * pitch / 8;
    const seam = d => rect(u - 0.016, u + 0.016, d + 0.038, d - 0.013);
    mass.loft(seam(1.65), seam(0.22), 2.98, 3.61, slate, { cap: true });
  }
}

function streetFront(mass, bricks, glass, f, inset, shingles) {
  const { length: w, point } = f;
  const pitch = w / 10, left = 3 * pitch, right = 7 * pitch;
  const centre = inset ? face(mass, point(0, -setback), point(w, -setback)) : f;
  for (const [wall, l, r] of [[f, 0, left], [centre, left, right], [f, right, w]]) {
    wall.band(l, r, first - 0.4, first - 0.25, 0.2, masonry[2]);
    wall.band(l, r, eaves - 0.43, eaves - 0.23, 0.32, cornice);
  }
  centre.panel(left, right, first - 0.2, eaves - 0.43, cornice, 0.026);
  for (let y = first; y < eaves - 0.43; y += 0.22) {
    centre.panel(left, right, y, y + 0.036, roofs[1], 0.038);
  }
  if (inset) {
    // Brick piers carry the gallery roof across the recessed lobby.
    for (let j = 3; j <= 7; j++) {
      const x = pitch * j;
      f.band(x - 0.21, x + 0.21, 0, eaves, 0.04, brick, -0.46);
      brickFace(bricks, point(x - 0.21, 0.04), point(x + 0.21, 0.04), eaves, brick, 0, {});
      f.band(x - 0.26, x + 0.26, 0, 0.52, 0.12, masonry[2], -0.51);
    }
  }
  for (const j of [2, 8]) pediment(mass, bricks, glass, f, j * pitch, pitch, shingles);
  for (let j = 0; j < 10; j++) {
    const wall = j >= 3 && j < 7 ? centre : f;
    const { panel, band, rect } = wall;
    const x = (j + 0.5) * pitch;
    const entry = j === 4 || j === 5;
    const width = pitch * 0.68;
    if (entry) {
      shopEntrance(mass, glass, wall, x, width, j);
      harbourCanopy(mass, wall, x, width, pitch);
    } else {
      sash(glass, wall, x, width, 0.52, 2.59, 3, j);
      harbourWindow(wall, x, width, pitch);
      panel(x - width / 2, x + width / 2, 0.24, 0.74, lintel, 0.13);
      for (let i = -1; i <= 1; i++) {
        const t = x + width * i / 3;
        panel(t - width / 6 + 0.09, t + width / 6 - 0.09, 0.33, 0.66, cornice, 0.15);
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
      balconyDoors(glass, wall, x, 2.36, y, j + k, j === 0 || j === 9);
      balcony(wall, x, 3.13, y, 1.06);
      guardReturns(wall, x, 3.13, y, 1.06);
    }
  }
}

// The galleries face the parking court. Slender posts carry the deep
// shade of the upper decks, leaving the service lanes clear at grade.
function gallery(glass, f, floors) {
  const { band, panel, length: w } = f;
  const n = Math.round(w / 4.4);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n;
    band(x - 0.09, x + 0.09, 0, first, 0.24, lintel);
    band(x - 0.14, x + 0.14, first, first + floor * (floors - 1), 1.49, lintel, 1.19);
    for (let k = 0; k < floors; k++) {
      const y = k ? first + (k - 1) * floor : 0;
      panel(x - 1.37, x - 0.43, y, y + 2.46, bronze, 0.066, windows[0]);
      sash(glass, f, x + 1.12, 1.46, y + 0.72, 1.71, 2, j + k);
    }
  }
  const top = first + floor * (floors - 1);
  band(0, w, top - 0.21, top + 0.12, 1.51, lintel);
  for (let k = 1; k < floors; k++) {
    const y = first + (k - 1) * floor;
    band(0, w, y - 0.34, y, 1.56, lintel);
    band(0, w, y, y + 0.13, 1.42, cornice, 1.29);
    band(0, w, y + 0.96, y + 1.09, 1.46, lintel, 1.25);
    const count = Math.ceil(w / 0.17);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * w / count;
      panel(x - 0.031, x + 0.031, y + 0.13, y + 0.96, lintel, 1.36);
    }
  }
}

function hip(mass, f, run, width, top, shingles) {
  const half = width / 2;
  const foot = f.rect(-0.24, run + 0.24, 0.26, -width - 0.22);
  const ridge = f.rect(half, run - half, 0.09 - half, -half - 0.09);
  mass.loft(foot, ridge, top, top + 2.81, roofs[1], { cap: true });
  if (shingles) shingleHip(shingles, foot, ridge, top, top + 2.81);
  f.band(half - 0.13, run - half + 0.13, top + 2.74, top + 2.91, 0.26 - half, slate, -half - 0.26);
}

// Continue the bond across the foot of the gables and porches. Keep
// the brick skin and the sloping cap within the original plinth depth.
function dukePlinth(mass, bricks, f, l, r) {
  const foot = f.rect(l, r, 0.12, 0);
  f.band(l, r, 0, 0.24, 0.103, masonry[2]);
  brickFace(bricks, f.point(l, 0.103), f.point(r, 0.103), 0.24, masonry[2], 0, { offset: l });
  mass.loft(foot, foot, 0.24, 0.28, FRONTAGE.stone);
  mass.loft(foot, f.rect(l, r, 0.038, 0), 0.28, 0.32, cornice, { cap: true });
}

// The Duke Street pairs and tower triples share a three-over-one sash.
// Keep the short brick head below the knees of the projecting bays.
function dukeWindow(mass, glass, f, x, y, width, count) {
  const { band, point, rect } = f;
  const l = x - width / 2, r = x + width / 2, head = y + 2.04;
  const rail = y + 1.3, pitch = (width - 0.1) / count;
  soldierCourse(f, l - 0.08, r + 0.08, head, head + 0.16);
  band(l, r, y, head, 0.033, slate);
  band(l, r, head - 0.09, head, 0.116, lintel);
  band(l - 0.028, r + 0.028, head - 0.026, head, 0.137, cornice, 0.116);
  band(l, r, y, y + 0.088, 0.109, lintel);
  for (let i = 0; i <= count; i++) {
    const u = l + 0.05 + i * pitch;
    band(u - 0.05, u + 0.05, y + 0.088, head - 0.09, 0.097, cornice);
    band(u - 0.031, u + 0.031, y + 0.088, head - 0.09, 0.122, lintel, 0.097);
  }
  // The lower sash sits behind the divided upper lights. Return the
  // meeting rail and glazing bars into the stepped frame at both ends.
  for (let i = 0; i < count; i++) {
    const a = l + 0.1 + i * pitch, b = a + pitch - 0.1;
    glass.panel(point(a), point(b), y + 0.088, rail - 0.04, windows[(i + 3) % windows.length], 0.056, windows[1]);
    glass.panel(point(a), point(b), rail + 0.034, head - 0.09, windows[1], 0.079, sky);
    band(a, b, rail - 0.04, rail + 0.034, 0.115, lintel, 0.032);
    for (const t of [1 / 3, 2 / 3]) {
      const u = a + (b - a) * t;
      band(u - 0.014, u + 0.014, rail + 0.034, head - 0.09, 0.103, lintel, 0.074);
    }
  }

  // Pitch the sill out to a bevelled drip within the old projection.
  const sill = d => rect(l - 0.08, r + 0.08, d, 0);
  const nose = sill(0.15);
  mass.loft(sill(0.128), nose, y - 0.12, y - 0.098, cornice, { soffit: true });
  mass.loft(nose, nose, y - 0.098, y - 0.025, lintel);
  mass.loft(nose, sill(0.087), y - 0.025, y, lintel, { cap: true });
}

// The three-storey side on Duke has paired projecting windows, with
// white colonnades between them. The middle pediment stays in brick.
function dukePavilion(mass, bricks, glass, shingles, f, x, half, brickFront = false) {
  const top = eaves - floor;
  harbourGable(mass, f, x, half, top, shingles, brickFront ? bricks : null);
  gableVent(mass, f, x, top);
  for (const side of [-1, 1]) {
    const u = x + side * half / 2;
    oriel(mass, glass, f, u, .06, 2);
    dukeWindow(mass, glass, f, u, .84, 1.96, 2);
  }
}

function dukePorches(mass, glass, f, l, r) {
  const pitch = (r - l) / 2;
  const { band, panel, point, rect } = f;
  band(l, r, first - .3, eaves - floor - .23, .039, cornice);
  for (let y = first; y < eaves - floor - .36; y += .22) {
    panel(l, r, y, y + .036, lintel, .047);
  }
  for (let i = 0; i < 2; i++) {
    const x = l + (i + .5) * pitch;
    const width = pitch - .48;
    dukeWindow(mass, glass, f, x, .82, 1.87, 2);
    for (const y of [first, first + floor]) {
      balconyDoors(glass, f, x, 2.08, y, i, false);
      balcony(f, x, width, y, 1.22);
      guardReturns(f, x, width, y, 1.22);
      band(x - width / 2 - .09, x + width / 2 + .09, y - .26, y - .074, 1.35, lintel, .05);
      // A round shaft sits behind each end of the iron guard.
      for (const u of [x - width / 2 + .14, x + width / 2 - .14]) {
        const bottom = y === first ? 0 : first;
        const ring = radius => Array.from({ length: 12 }, (_, j) => {
          const a = Math.PI * j / 6;
          return point(u + radius * Math.cos(a), 1.01 - radius * Math.sin(a));
        });
        const block = rect(u - .172, u + .172, 1.182, .838);
        mass.loft(block, block, bottom, bottom + .15, lintel, { cap: true });
        mass.loft(ring(.136), ring(.114), bottom + .15, y - .43, lintel);
        mass.loft(ring(.114), ring(.165), y - .43, y - .35, cornice);
        mass.loft(block, block, y - .35, y - .26, lintel, { soffit: true });
      }
    }
  }
}

// A small attic window beneath a separate pyramidal cap turns the
// corner. The lower porch cornice stops at the tower's brick return.
function dukeTower(mass, bricks, glass, shingles, f, width) {
  const base = eaves - floor, top = base + 1.48;
  const tower = f.rect(0, width, .16, -width);
  mass.block(tower, { base, top, tone: brick, edges: false });
  f.band(0, width, 0, base, .16, brick);
  const x = width / 2;
  const front = face(mass, tower[0], tower[1]);
  for (const y of [.84, first + .67, first + floor + .67]) {
    dukeWindow(mass, glass, front, x, y, 2.52, 3);
  }
  around(mass, tower, (wall, i) => {
    brickFace(bricks, tower[i], tower[(i + 1) % 4], top, brick, i ? base : 0);
    sash(glass, wall, wall.length / 2, 1.18, base + .27, .89, 2, 0);
    wall.band(-.19, wall.length + .19, top - .21, top, .19, lintel);
  });
  const foot = f.rect(-.27, width + .27, .45, -width - .27);
  const peak = f.rect(x - .04, x + .04, -x + .12, -x + .04);
  mass.loft(foot, peak, top, top + 2.1, slate, { cap: true, soffit: true });
  shingleHip(shingles, foot, peak, top, top + 2.1);
}

// Split the U at the inner corner. The Duke Street wing steps down a
// storey while the two street elevations meet at the College Place turn.
export function freemasonHarbour(mass, bricks, { ring }, glass, shingles) {
  const west = [ring[0], ring[1], ...ring.slice(14)];
  const street = face(mass, ring[4], ring[5]);
  const l = street.length * 0.3, r = street.length * 0.7;
  const main = [...ring.slice(1, 5), street.point(l), street.point(l, -setback),
    street.point(r, -setback), street.point(r), ...ring.slice(5, 15)];
  brickBlock(mass, bricks, west, eaves - floor, masonry[2], 1);
  brickBlock(mass, bricks, main, eaves, brick);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    const floors = i === 0 || i >= 14 ? 3 : 4;
    const top = first + (floors - 1) * floor;
    if (w < 1.5) return;
    if (i === 15) {
      const width = 5.26;
      dukeTower(mass, bricks, glass, shingles, f, width);
      dukePlinth(mass, bricks, f, width, w);
      dukePorches(mass, glass, f, width, w);
      band(width, w, top - .23, top + .38, .56, lintel);
      return;
    }
    if (i === 17 || i === 19 || i === 21 || i === 23) {
      dukePlinth(mass, bricks, f, 0, w);
    } else if (i === 4) {
      band(0, l, 0, 0.32, 0.12, masonry[2]);
      band(r, w, 0, 0.32, 0.12, masonry[2]);
    } else band(0, w, 0, 0.32, 0.12, masonry[2]);
    band(0, w, top - 0.23, top + 0.14, 0.49, lintel, i === 4 ? -setback : -0.42);
    band(-0.16, w + 0.16, top + 0.14, top + 0.38, 0.64, cornice, -0.57);
    // The short returns (16 and 20) only step the wall out. Centre
    // the gables on the full faces between each pair of returns.
    if (i === 17 || i === 21) {
      dukePavilion(mass, bricks, glass, shingles, f, w / 2, w / 2);
    } else if (i === 19) {
      const half = 4.72;
      dukePavilion(mass, bricks, glass, shingles, f, w / 2, half, true);
      dukePorches(mass, glass, f, 0, w / 2 - half);
      dukePorches(mass, glass, f, w / 2 + half, w);
    } else if (i === 23) {
      for (const y of [.84, first + .67, first + floor + .67]) dukeWindow(mass, glass, f, w / 2, y, 2.08, 2);
    } else if (i === 4 || i === 12) {
      streetFront(mass, bricks, glass, f, i === 4);
    } else if (i === 3 || i === 11) {
      endWall(mass, bricks, glass, f);
    } else if (i < 3) {
      gallery(glass, f, floors);
    } else if (w > 3) {
      const n = Math.round(w / 3.47);
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n;
        for (let k = 0; k < floors; k++) {
          sash(glass, f, x, 1.53, 1.08 + k * floor, 1.99, 2, k + j);
        }
      }
      if (i === 24) {
        gable(mass, f, w / 2, Math.min(4.45, w * 0.42), top + 0.38, 3.17, 0.29);
      }
    } else {
      for (let k = 0; k < floors; k++) sash(glass, f, w / 2, w - 0.43, 1.07 + k * floor, 2, 1, i + k);
    }
  });

  // Cap the faceted bay where the Boush frontage steps out at the corner.
  const base = [ring[5], ring[6], ring[7], ring[8], ring[9], [-328, 401], [-328, 396.1]];
  const crown = base.map(([x, z]) => [-325 + (x + 325) * 0.1, 398.5 + (z - 398.5) * 0.1]);
  mass.loft(base, crown, eaves + 0.34, eaves + 2.34, slate, { cap: true });
  // A lower linking roof separates the two cross hips. Return the
  // ridge behind the taller gables instead of one unbroken roof plane.
  hip(mass, street, 77, 15.51, eaves);
  for (const x of [street.length * 0.2, street.length * 0.8]) {
    const foot = street.rect(x - 6.14, x + 6.14, 0.84, -15.61);
    const ridge = street.rect(x - 0.13, x + 0.13, -4.35, -10.6);
    mass.loft(foot, ridge, eaves + 0.13, eaves + 3.98, slate, { cap: true, soffit: true });
  }
  hip(mass, face(mass, ring[12], ring[13]), 52.34, 15.32, eaves);
  hip(mass, face(mass, ring[15], ring[24]), 61.1, 15.31, eaves - floor, shingles);
}

// One continuous hip turns both corners of the four-storey range.
// Pair the two courtyard valleys with the street hips at the same
// ridge nodes. The short end on Tazewell stops at the service lane.
function courtRoof(mass, shingles, ring) {
  const at = (i, x, z) => [ring[i][0] + x, ring[i][1] + z];
  const foot = [at(14, -0.5, -0.52), at(15, 0.54, -0.52), at(2, 0.53, 0.54),
    at(5, -0.51, 0.54), at(6, -0.51, -0.49), at(7, -0.53, -0.49),
    at(8, -0.52, 0.53), at(9, 0.42, 0.53)];
  const west = ring[14][0] + 7.48, east = (ring[1][0] + ring[8][0]) / 2;
  const north = (ring[15][1] + ring[8][1]) / 2, south = (ring[5][1] + ring[6][1]) / 2;
  const end = ring[5][0] + 7.19;
  const ridge = [[west, north - 0.12], [east + 0.12, north - 0.12],
    [east + 0.12, south + 0.12], [end, south + 0.12], [end, south - 0.12],
    [east - 0.12, south - 0.12], [east - 0.12, north + 0.12], [west, north + 0.12]];
  const base = eaves + 0.14, high = base + 3.04;
  mass.block(foot, { base: eaves - 0.21, top: base, tone: lintel, edges: false, soffit: true });
  mass.loft(foot, ridge, base, high, slate);
  shingleHip(shingles, foot, ridge, base, high);
  mass.block(ridge, { base: high - 0.09, top: high + 0.085, tone: slate, edges: false });
  const wing = face(mass, ring[11], ring[12]);
  hip(mass, wing, wing.length, 15.28, eaves - floor, shingles);
}

// Exposed ends of the lower wing. Return the gable around the
// corner with a short stack of French balconies on either side.
function courtEnd(mass, bricks, glass, shingles, f) {
  const w = f.length, middle = w / 2;
  dukePlinth(mass, bricks, f, 0, w);
  dukePavilion(mass, bricks, glass, shingles, f, middle, w * 0.255);
  for (const x of [w / 8, 7 * w / 8]) {
    dukeWindow(mass, glass, f, x, 0.84, 2.08, 2);
    for (const y of [first, first + floor]) {
      balconyDoors(glass, f, x, 2.04, y, 0, true);
      balcony(f, x, 2.66, y, 0.93);
      guardReturns(f, x, 2.66, y, 0.93);
    }
  }
}

// Open the high return facing Tazewell behind the white balcony
// slabs. The corner piers and the upper cornice stay on the survey.
function courtLoggia(mass, bricks, glass, f, top) {
  const { length, point, band } = f;
  const left = 0.86, pitch = (length - 2 * left) / 4;
  const back = face(mass, point(0, -setback), point(length, -setback));
  for (let i = 0; i <= 4; i++) {
    const x = left + i * pitch;
    band(x - 0.24, x + 0.24, 0, top, 0.07, brick, -setback);
    const [a, b, c, d] = f.rect(x - 0.24, x + 0.24, 0.07, -setback);
    for (const [p, q] of [[d, a], [a, b], [b, c]]) brickFace(bricks, p, q, top, brick, 0, { offset: x });
    band(x - 0.29, x + 0.29, 0, 0.46, 0.13, masonry[2], -0.33);
    if (i === 4) break;
    const mid = x + pitch / 2;
    dukeWindow(mass, glass, back, mid, 0.82, 2.19, 2);
    for (let j = 0; j < 3; j++) {
      const y = first + j * floor;
      balconyDoors(glass, back, mid, 2.28, y, i + j, true);
      balcony(back, mid, pitch - 0.55, y, setback - 0.12);
      band(x + 0.24, x + pitch - 0.24, y - 0.25, y - 0.1, -0.05, lintel, -setback);
    }
  }
}

// Across College Place the shopfront and the two residential
// galleries share their recesses with the actual perimeter wall.
export function heritageCourt(mass, bricks, { ring }, glass, shingles) {
  const main = [];
  around(mass, ring, (f, i) => {
    if (i > 9 && i < 13) return;
    main.push(ring[i]);
    if (i !== 1 && i !== 14 && i !== 4) return;
    const l = i === 4 ? 0.62 : f.length * 0.3, r = f.length - l;
    main.push(f.point(l), f.point(l, -setback), f.point(r, -setback), f.point(r));
  });
  brickBlock(mass, bricks, main, eaves, brick);
  brickBlock(mass, bricks, ring.slice(9, 14), eaves - floor, masonry[2], 4);
  around(mass, ring, (f, i) => {
    const { band, length: w } = f;
    if (w < 2.1) return;
    const floors = i >= 9 && i <= 12 ? 3 : 4;
    const top = first + floor * (floors - 1);
    const galleryFace = i === 1 || i === 14 || i === 4;
    band(0, w, top - 0.24, top + 0.12, 0.41, lintel, galleryFace ? -setback : -0.36);
    if (i === 1 || i === 14) streetFront(mass, bricks, glass, f, true, shingles);
    else if (i === 2 || i === 15 || i === 5) endWall(mass, bricks, glass, f, shingles);
    else if (i === 4) courtLoggia(mass, bricks, glass, f, top);
    else if (i >= 6 && i <= 9) gallery(glass, f, floors);
    else if (i === 10 || i === 12) courtEnd(mass, bricks, glass, shingles, f);
    else if (i === 11) {
      // Paired porches alternate with projecting white bays along the lower wing.
      dukePlinth(mass, bricks, f, 0, w);
      const span = w / 7;
      for (let j = 0; j < 7; j++) {
        if (j % 2) dukePorches(mass, glass, f, j * span, (j + 1) * span);
        else dukePavilion(mass, bricks, glass, shingles, f, (j + 0.5) * span, span / 2 - 0.22, j === 4);
      }
    } else {
      const n = Math.max(1, Math.round(w / 3.8));
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n;
        for (const y of [0.84, first + 0.64, first + floor + 0.64, first + 2 * floor + 0.64]) {
          dukeWindow(mass, glass, f, x, y, 1.94, 2);
        }
      }
    }
  });
  courtRoof(mass, shingles, ring);
}
