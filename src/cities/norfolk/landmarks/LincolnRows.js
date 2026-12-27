import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { rowDoors } from './YoungTerrace.js';

// Stay behind the jambs. The two end landings are deeper than the
// recesses along the courts, so measure from the back of each opening.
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

function gable(f) {
  const { length: w, band, panel } = f;
  const x = w / 2;
  for (const y of [0, 2.94]) leaf(f, x, y, -0.919, 1);
  band(x - 1.56, x + 1.56, 5.68, 5.84, 0.42, t.cornice);
  band(x - 0.51, x + 0.51, 6.22, 7.15, 0.421, t.lintel, 0.34);
  panel(x - 0.419, x + 0.419, 6.29, 7.08, t.recess, 0.434);
  for (let j = 0; j < 6; j++) {
    const y = 6.32 + 0.13 * j;
    band(x - 0.411, x + 0.411, y, y + 0.069, 0.49, t.precast, 0.423);
  }
  for (const s of [-1, 1]) {
    const a = x + 1.48 * s;
    band(a - 0.11, a + 0.11, 0, 5.67, 0.18, t.masonry[2]);
    band(a - 0.14, a + 0.14, 2.75, 2.94, 0.24, t.lintel);
    for (const y of [1.14, 4.11]) {
      const d = x + s * (x + 1.46) / 2;
      muntins(f, d, y, 1.85, 1.21);
      band(d - 1.01, d + 1.01, y + 1.21, y + 1.39, 0.16, t.masonry[0]);
    }
  }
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

// Only the two northern rows added by EastEdge. Their long walls
// start at nodes 1 and 3, even on the cropped Olney footprint.
export function lincolnRows(mass, ring) {
  ring.forEach((p, i) => {
    const f = face(mass, p, ring[(i + 1) % 4]);
    if (i % 2 === 0) return gable(f);
    const { length: w, band, rect, panel } = f;
    const pairs = rowDoors(w), pitch = w / pairs.length;
    rainwater(mass, f, pairs.length);
    for (const [j, x] of pairs.entries()) {
      // Surface-mounted service boxes and conduit on the party piers.
      band(x - 0.034, x + 0.034, 0.16, 5.81, 0.214, t.bronze, 0.12);
      band(x - 0.23, x + 0.23, 1.19, 1.84, 0.33, t.silver, 0.098);
      panel(x - 0.18, x + 0.18, 1.24, 1.78, t.cornice, 0.345);
      band(x - 0.26, x + 0.26, 1.84, 1.89, 0.38, t.slate);
      for (const s of [-1, 1]) {
        const door = x + s * pitch * 0.18;
        leaf(f, door, 0, -0.306, -s);
        const lamp = door - s * 0.993;
        band(lamp - 0.092, lamp + 0.092, 1.78, 2.14, 0.151, t.bronze);
        panel(lamp - 0.065, lamp + 0.065, 1.84, 2.09, t.shop, 0.162);
        band(door - 1.21, door + 1.21, 2.68, 2.74, 1.44, t.lintel, 1.36);
        for (const d of [door - 0.884, door + 0.884]) {
          const arm = z => rect(d - 0.041, d + 0.041, z, z - 0.128);
          mass.loft(arm(0.135), arm(1.16), 2.18, 2.63, t.bronze);
        }
        const a = x + s * pitch * 0.36;
        muntins(f, a, 0.91, 1.91, 1.43);
        muntins(f, x + s * pitch * 0.275, 3.9, 1.54, 1.61);
        const u = x + s * pitch * 0.45;
        panel(u - 0.022, u + 0.022, 4.08, 5.44, t.lintel, 0.129);
        if ((j * 2 + i + s) % 3 === 0) {
          band(u - 0.36, u + 0.36, 4.07, 4.54, 0.47, t.precast);
          panel(u - 0.32, u + 0.32, 4.11, 4.49, t.recess, 0.482);
          for (let k = 0; k < 5; k++) {
            const y = 4.13 + k * 0.074;
            panel(u - 0.32, u + 0.32, y, y + 0.03, t.silver, 0.49);
          }
        }
        band(a - 0.42, a + 0.42, 0.33, 0.58, 0.081, t.recess);
        for (const y of [0.37, 0.46]) panel(a - 0.41, a + 0.41, y, y + 0.03, t.cornice, 0.09);
      }
    }
  });
}
