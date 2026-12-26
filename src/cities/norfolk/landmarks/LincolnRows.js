import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { rowDoors } from './YoungTerrace.js';

// Stay behind the jambs. The two end landings are deeper than the
// recesses along the courts, so measure from the back of each opening.
function leaf({ band, panel }, x, y, out, side) {
  const pull = x + side * 0.37;
  panel(x - 0.38, x + 0.38, y + 0.17, y + 0.82, t.recess, out);
  panel(x - 0.31, x + 0.31, y + 0.24, y + 0.76, t.slate, out + 0.017);
  panel(x - 0.027, x + 0.027, y + 1.03, y + 2.21, t.lintel, out + 0.029);
  panel(x - 0.43, x + 0.43, y + 1.6, y + 1.66, t.lintel, out + 0.033);
  band(pull - 0.032, pull + 0.032, y + 0.91, y + 1.15, out + 0.085, t.shop, out - 0.03);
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
      band(d - 1.01, d + 1.01, y + 1.21, y + 1.39, 0.16, t.masonry[0]);
    }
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
    for (let j = 0; j <= pairs.length; j++) {
      const a = Math.max(0.19, Math.min(j * pitch, w - 0.19));
      band(a - 0.052, a + 0.052, 0.21, 5.83, 0.194, t.bronze, 0.073);
      for (const y of [0.52, 2.93, 5.51]) band(a - 0.072, a + 0.072, y, y + 0.064, 0.209, t.cornice);
    }
    for (const x of pairs) {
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
        for (const u of [a - 0.48, a + 0.48]) panel(u - 0.025, u + 0.025, 0.94, 2.33, t.lintel, 0.129);
        band(a - 0.42, a + 0.42, 0.33, 0.58, 0.081, t.recess);
        for (const y of [0.37, 0.46]) panel(a - 0.41, a + 0.41, y, y + 0.03, t.cornice, 0.09);
      }
    }
  });
}
