import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { bar } from './NorthTrim.js';

// Two mirrored doors under separate hoods per pair of flats. Share the
// spacing with the branches off the court walk, including the short row.
export function rowDoors(w, pairs = Math.round(w / 13.72)) {
  const pitch = w / pairs;
  return Array.from({ length: pairs }, (_, j) => (j + 0.5) * pitch);
}

// The court photographs show pale aluminium storm doors with two
// dark screens, a broad waist rail and a short solid kick plate.
// Mount the frame and latch behind the face of each brick opening.
function leaf(glass, { band, panel, point }, x, y, out, side) {
  const pull = x + side * 0.388;
  panel(x - 0.495, x + 0.495, y + 0.058, y + 2.34, t.paint[0], out + 0.019);
  for (const [bottom, top] of [[0.224, 0.943], [1.074, 2.231]]) {
    panel(x - 0.409, x + 0.409, y + bottom, y + top, t.slate, out + 0.033);
    panel(x - 0.374, x + 0.374, y + bottom + 0.035, y + top - 0.035, t.tires, out + 0.043, t.recess);
  }
  // The upper storm sash catches the sky. Keep the lower insect
  // screen dark and the two sliding channels inside the outer frame.
  glass.panel(point(x - 0.361), point(x + 0.361), y + 1.124, y + 2.18, t.windows[2], out + 0.054, t.sky);
  panel(x - 0.367, x + 0.367, y + 1.615, y + 1.66, t.paint[0], out + 0.068);
  for (const s of [-1, 1]) {
    const rail = x + s * 0.408;
    band(rail - 0.022, rail + 0.022, y + 0.218, y + 2.236, out + 0.079, t.silver, out + 0.019);
    const u = x + s * 0.506;
    panel(u - 0.029, u + 0.029, y + 0.048, y + 2.35, t.lintel, out + 0.077);
  }
  band(x - 0.54, x + 0.54, y + 2.31, y + 2.368, out + 0.101, t.lintel, out - 0.06);
  band(x - 0.503, x + 0.503, y + 0.048, y + 0.095, out + 0.106, t.silver, out - 0.04);
  band(pull - 0.034, pull + 0.034, y + 0.921, y + 1.134, out + 0.074, t.bronze, out);
  const handle = pull - side * 0.046;
  band(handle - 0.073, handle + 0.073, y + 1.001, y + 1.047, out + 0.121, t.shop, out + 0.068);
}

// The white paired sashes stand back from a soldier course. Carry
// the split between the two frames down onto the projecting sill.
function muntins({ panel, band }, x, y, w, h) {
  for (const u of [x - w / 2, x, x + w / 2]) {
    panel(u - 0.037, u + 0.037, y, y + h, t.paint[0], 0.144);
  }
  band(x - w / 2 - 0.05, x + w / 2 + 0.05, y + h - 0.064, y + h, 0.156, t.lintel, 0.054);
  panel(x - 0.012, x + 0.012, y - 0.103, y, t.stone, 0.191);
  for (const u of [x - w / 4, x + w / 4]) panel(u - 0.022, u + 0.022, y, y + h, t.lintel, 0.129);
}

// Trim the stacked entries in the same frame as the cast landing
// and open steel flight. Leave the lower stair-side wall unglazed.
function gable(mass, glass, f, direction) {
  const { length: w, band, panel } = f;
  const x = w / 2;
  // Fold the drip edge down over the bargeboards and return the
  // eave trim above the two corner windows.
  for (const s of [-1, 1]) {
    const tip = x + s * (x + 0.36);
    bar(mass, f, tip, 5.824, x, 7.439, 0.076, 0.412, t.cornice);
    const centre = tip - s * 0.405;
    band(centre - 0.405, centre + 0.405, 5.722, 5.82, 0.386, t.precast);
    const u = x + s * 0.809;
    const arm = d => f.rect(u - 0.034, u + 0.034, d, d - 0.103);
    mass.loft(arm(0.143), arm(1.1), 5.089, 5.44, t.bronze);
  }
  band(x - 1.115, x + 1.115, 5.49, 5.564, 1.373, t.precast, 1.311);
  for (const y of [0, 2.94]) {
    leaf(glass, f, x, y, -0.26, direction);
    const lamp = x + direction * 0.63;
    band(lamp - 0.064, lamp + 0.064, y + 1.74, y + 2.13, -0.19, t.bronze, -0.4);
    panel(lamp - 0.046, lamp + 0.046, y + 1.8, y + 2.07, t.shop, -0.179);
  }
  band(x - 0.46, x + 0.46, 6.18, 7.03, 0.107, t.lintel);
  panel(x - 0.38, x + 0.38, 6.25, 6.96, t.recess, 0.116);
  for (let j = 0; j < 6; j++) {
    const y = 6.26 + 0.12 * j;
    band(x - 0.374, x + 0.374, y, y + 0.059, 0.16, t.precast, 0.109);
  }
  for (const s of [-1, 1]) {
    const d = x + s * (x + 0.71) / 2;
    muntins(f, d, 4.1, 1.96, 1.22);
    if (s === direction) muntins(f, d, 1.06, 1.96, 1.25);
    band(d - 1.04, d + 1.04, 5.32, 5.49, 0.16, t.masonry[0]);
  }
}

// Folded seams follow the hips of the existing metal hoods, above
// the recessed doors. No post or plinth projects onto the paths.
function porchHood(mass, { rect, band }, x) {
  const seam = (u, d) => rect(x + u - 0.022, x + u + 0.022, d + 0.054, d - 0.036);
  for (const i of [-2, -1, 0, 1, 2]) {
    const u = i * 0.581;
    mass.loft(seam(u, 1.41), seam(Math.max(-0.39, Math.min(0.39, u)), 0.12),
      2.77, 3.458, t.tires, { cap: true });
  }
  band(x - 0.44, x + 0.44, 3.43, 3.514, 0.179, t.bronze);
  for (const s of [-1, 1]) {
    const u = x + s * 1.177;
    band(u - 0.027, u + 0.027, 2.68, 2.74, 1.416, t.lintel, 0.045);
  }
  band(x - 0.148, x + 0.148, 2.564, 2.614, 0.781, t.shop, 0.519);
}

// The gutter sits outboard of the fascia. Return each drop under
// the eaves and kick the foot out over a short concrete splash pad.
function rainwater(mass, { length: w, band, rect }, count) {
  band(-0.32, w + 0.32, 5.79, 5.91, 0.64, t.bronze, 0.44);
  band(-0.32, w + 0.32, 5.91, 5.95, 0.66, t.cornice, 0.6);
  for (let j = 0; j <= count; j++) {
    const a = Math.max(0.19, Math.min(j * w / count, w - 0.19));
    const elbow = d => rect(a - 0.052, a + 0.052, d, d - 0.121);
    band(a - 0.052, a + 0.052, 0.21, 5.61, 0.194, t.bronze, 0.073);
    mass.loft(elbow(0.194), elbow(0.61), 5.61, 5.81, t.bronze);
    mass.loft(elbow(0.46), elbow(0.194), 0.109, 0.21, t.bronze);
    band(a - 0.16, a + 0.16, 0, 0.063, 0.76, t.precast);
    for (const y of [0.52, 2.93, 5.51]) band(a - 0.072, a + 0.072, y, y + 0.064, 0.209, t.cornice);
  }
}

// Narrow window units sit on steel angles below the raised sash.
// The sleeve returns are visible from the paired door approaches.
function windowUnit(mass, { band, panel, rect }, x) {
  band(x - 0.36, x + 0.36, 4.07, 4.54, 0.51, t.paint[0]);
  band(x - 0.409, x + 0.409, 4.54, 4.609, 0.177, t.lintel);
  panel(x - 0.319, x + 0.319, 4.11, 4.49, t.recess, 0.522);
  for (let k = 0; k < 5; k++) {
    const y = 4.13 + k * 0.074;
    panel(x - 0.32, x + 0.32, y, y + 0.03, t.silver, 0.531);
  }
  for (const s of [-1, 1]) {
    const a = x + s * 0.269;
    const angle = d => rect(a - 0.024, a + 0.024, d, d - 0.061);
    mass.loft(angle(0.066), angle(0.488), 3.704, 4.032, t.slate);
    band(a - 0.031, a + 0.031, 4.018, 4.07, 0.524, t.slate);
    const side = x + s * 0.36;
    for (const d of [0.26, 0.338, 0.416]) {
      band(side - 0.013, side + 0.013, 4.14, 4.448, d, t.roofs[1], d - 0.044);
    }
  }
}

// Paired metal covers and surface conduit on the brick between the
// hoods, as in the north-facing court photographs (Aspire, p. 22).
function serviceBox({ band, panel }, x) {
  band(x - 0.034, x + 0.034, 0.16, 5.81, 0.214, t.bronze, 0.12);
  for (const y of [0.66, 2.13, 3.48, 5.29]) {
    band(x - 0.079, x + 0.079, y, y + 0.057, 0.228, t.silver, 0.137);
  }
  band(x - 0.277, x + 0.277, 1.19, 1.84, 0.33, t.roofs[1], 0.098);
  for (const u of [x - 0.133, x + 0.133]) {
    panel(u - 0.122, u + 0.122, 1.219, 1.814, t.silver, 0.345);
    panel(u - 0.018, u + 0.018, 1.27, 1.343, t.slate, 0.357);
    band(u - 0.022, u + 0.022, 1.89, 2.54, 0.147, t.silver, 0.081);
    band(u - 0.073, u + 0.073, 2.49, 2.658, 0.168, t.roofs[1]);
  }
  band(x - 0.303, x + 0.303, 1.84, 1.89, 0.38, t.slate);
}

// Only the two northern rows added by EastEdge. Their long walls
// start at nodes 1 and 3, even on the cropped Olney footprint.
export function lincolnRows(mass, glass, { walls: ring, lincoln, direction }) {
  ring.forEach((p, i) => {
    const f = face(mass, p, ring[(i + 1) % 4]);
    if (i % 2 === 0) return gable(mass, glass, f, direction);
    const { length: w, band, rect, panel } = f;
    const pairs = rowDoors(w, lincoln.pairs), pitch = w / pairs.length;
    rainwater(mass, f, pairs.length);
    for (const [j, x] of pairs.entries()) {
      serviceBox(f, x);
      for (const s of [-1, 1]) {
        const door = x + s * pitch * 0.18;
        leaf(glass, f, door, 0, -0.306, -s);
        porchHood(mass, f, door);
        const lamp = door - s * 0.993;
        band(lamp - 0.092, lamp + 0.092, 1.78, 2.14, 0.151, t.bronze);
        panel(lamp - 0.065, lamp + 0.065, 1.84, 2.09, t.shop, 0.162);
        band(door - 1.21, door + 1.21, 2.68, 2.74, 1.44, t.lintel, 1.36);
        const support = pitch < 10 ? 0.7 : 0.884;
        for (const d of [door - support, door + support]) {
          const arm = z => rect(d - 0.041, d + 0.041, z, z - 0.128);
          mass.loft(arm(0.135), arm(1.16), 2.18, 2.63, t.bronze);
        }
        const a = x + s * pitch * 0.36;
        muntins(f, a, 0.91, lincoln.lowerWidth, 1.43);
        muntins(f, x + s * lincoln.upperOffset, 3.9, 1.54, 1.61);
        const u = x + s * (pitch / 2 - 0.86);
        panel(u - 0.022, u + 0.022, 4.08, 5.44, t.lintel, 0.129);
        if ((j * 2 + i + s) % 3 === 0) windowUnit(mass, f, u);
        band(a - 0.42, a + 0.42, 0.33, 0.58, 0.081, t.recess);
        for (const y of [0.37, 0.46]) panel(a - 0.41, a + 0.41, y, y + 0.03, t.cornice, 0.09);
      }
    }
  });
}

// The Young Terrace frontage in the Aspire study (p. 22) has pale
// screen doors under individual dark hoods. Keep both the jambs and
// the kick plate inside the opening, including at the deeper end porch.
export function courtEntry(mass, f, x, depth, side, wall = 0) {
  const { band, panel, rect } = f;
  leaf(mass, f, x, 0, 0.084 - depth, side);
  const lamp = x + side * 0.98;
  band(lamp - 0.074, lamp + 0.074, 1.84, 2.14, wall + 0.132, t.bronze, wall);
  panel(lamp - 0.054, lamp + 0.054, 1.9, 2.09, t.shop, wall + 0.145);
  band(x - 1.18, x + 1.18, 2.61, 2.77, 1.41, t.bronze);
  mass.loft(rect(x - 1.18, x + 1.18, 1.41, 0), rect(x - 0.39, x + 0.39, 0.12, 0),
    2.77, 3.45, t.slate, { cap: true });
  porchHood(mass, f, x);
}

// The porch pad and the two smaller concrete pours stop at the
// near edge of the 1.35 m court walk. Leave its surface uninterrupted.
function courtPath(mass, { rect }, door) {
  const flag = (half, a, b) => {
    const rim = cut => rect(door - half + cut, door + half - cut, b - cut, a + cut);
    mass.loft(rim(0.004), rim(0.018), 0, 0.014, t.precast, { cap: true });
  };
  flag(1.12, 0, 1.52);
  flag(0.675, 1.52, 2.72);
  flag(0.675, 2.72, 4.6 - 0.675);
}

// Young Terrace in the Aspire neighbourhood photographs (p. 22).
// Keep the paired covers between the doors and the occasional window
// unit in one half of the upstairs sash, above the hip of the hood.
export function courtTrim(mass, f, pairs, seed) {
  const half = f.length / pairs.length / 2;
  rainwater(mass, f, pairs.length);
  for (const [j, x] of pairs.entries()) {
    serviceBox(f, x);
    for (const s of [-1, 1]) {
      const door = x + s * half * 0.36;
      courtPath(mass, f, door);
      muntins(f, x + s * half * 0.72, 0.91, 1.91, 1.43);
      muntins(f, door, 3.96, 1.78, 1.57);
      if ((j * 2 + seed + s) % 3 === 0) windowUnit(mass, f, door + s * 0.445);
    }
  }
}

// The gable walk is particularly tight on Lincoln. Recess the light
// and the door in the porch and keep the canopy above the footway.
export function courtGable(mass, f, depth, bay) {
  const { length, band, panel } = f;
  const x = length / 2;
  courtEntry(mass, f, x, depth, 1, -depth);
  band(x - 0.61, x + 0.61, 0, 2.43, 0.051 - depth, t.lintel, -depth);
  band(x - 1.48, x + 1.48, 2.49, 2.61, 0.071, t.cornice, -depth);
  for (const s of [-1, 1]) {
    const mid = x + s * (x + bay) / 2;
    for (const y of [1.14, 4.11]) muntins(f, mid, y, 1.85, 1.21);
    const tip = x + s * (x + 0.38);
    bar(mass, f, tip, 5.82, x, 6.9, 0.074, 0.407, t.cornice);
    // Box the open eave at the corner. The pale return stops at the
    // outside of the brickwork, beneath the dark projecting rake.
    const edge = x + s * (x - 0.02);
    band(Math.min(tip, edge), Math.max(tip, edge), 5.72, 5.84, 0.365, t.lintel, -0.35);
    band(tip - 0.065, tip + 0.065, 5.76, 5.94, 0.405, t.bronze, -0.34);
  }
  // Shallow metal service cover with a vertical feed under the rake.
  band(x - 0.034, x + 0.034, 4.31, 6.01, 0.104, t.bronze);
  band(x - 0.258, x + 0.258, 3.68, 4.39, 0.175, t.roofs[1]);
  panel(x - 0.228, x + 0.228, 3.71, 4.36, t.silver, 0.183);
  band(x - 0.28, x + 0.28, 4.39, 4.43, 0.208, t.slate);
  band(x - 0.48, x + 0.48, 6.01, 6.55, 0.099, t.lintel);
  panel(x - 0.412, x + 0.412, 6.07, 6.49, t.recess, 0.11);
  for (let j = 0; j < 4; j++) {
    const y = 6.08 + j * 0.107;
    band(x - 0.407, x + 0.407, y, y + 0.052, 0.154, t.precast, 0.103);
  }
}
