import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { bar } from './NorthTrim.js';
import { rowDoors } from './YoungTerrace.js';

// Fit the storm doors to the back of each recess, clear of the stair landing.
function leaf({ band, panel }, x, y, out, side) {
  const pull = x + side * 0.37;
  for (const s of [-1, 1]) {
    const a = x + s * 0.46;
    panel(a - 0.043, a + 0.043, y + 0.09, y + 2.33, t.lintel, out + 0.025);
  }
  for (const h of [0.09, 0.91, 2.24]) panel(x - 0.47, x + 0.47, y + h, y + h + 0.09, t.lintel, out + 0.028);
  panel(x - 0.38, x + 0.38, y + 0.17, y + 0.82, t.recess, out);
  panel(x - 0.31, x + 0.31, y + 0.24, y + 0.76, t.slate, out + 0.017);
  panel(x - 0.027, x + 0.027, y + 1.03, y + 2.21, t.lintel, out + 0.029);
  panel(x - 0.43, x + 0.43, y + 1.6, y + 1.66, t.lintel, out + 0.033);
  band(pull - 0.032, pull + 0.032, y + 0.91, y + 1.15, out + 0.085, t.shop, out - 0.03);
}

// Divide each sash again inside the existing white meeting rails.
function muntins({ panel }, x, y, w, h) {
  for (const u of [x - w / 4, x + w / 4]) panel(u - 0.022, u + 0.022, y, y + h, t.lintel, 0.129);
}

// Trim the stacked entries in the same frame as the cast landing
// and open steel flight. Leave the lower stair-side wall unglazed.
function gable(mass, f, direction) {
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
    leaf(f, x, y, -0.26, direction);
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
export function lincolnRows(mass, { walls: ring, lincoln, direction }) {
  ring.forEach((p, i) => {
    const f = face(mass, p, ring[(i + 1) % 4]);
    if (i % 2 === 0) return gable(mass, f, direction);
    const { length: w, band, rect, panel } = f;
    const pairs = rowDoors(w, lincoln.pairs), pitch = w / pairs.length;
    rainwater(mass, f, pairs.length);
    for (const [j, x] of pairs.entries()) {
      serviceBox(f, x);
      for (const s of [-1, 1]) {
        const door = x + s * pitch * 0.18;
        leaf(f, door, 0, -0.306, -s);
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
