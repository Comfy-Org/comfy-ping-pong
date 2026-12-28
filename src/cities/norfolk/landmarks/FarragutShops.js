import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { canopy, lights } from './StreetFront.js';

// The six green hoods face the lawn. Align the seams to the window
// divisions, with a shallow valance and a stay inside each end.
export function parkAwning(mass, f, x, pitch, span) {
  const { band, rect } = f, half = pitch / 2 - 0.17;
  canopy(mass, f, x - half, x + half, 3.13, 3.58, 0.95, t.patina);
  band(x - half, x + half, 2.958, 2.989, 0.961, t.lintel, 0.927);
  for (const u of [x - span / 4, x, x + span / 4]) {
    const fold = d => rect(u - 0.015, u + 0.015, d, d - 0.043);
    mass.loft(fold(0.97), fold(0.16), 3.13, 3.58, t.slate);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.08);
    const brace = d => rect(u - 0.028, u + 0.028, d, d - 0.062);
    mass.loft(brace(0.127), brace(0.91), 2.623, 3.039, t.bronze);
    band(u - 0.05, u + 0.05, 3.046, 3.132, 0.882, t.bronze);
  }
}

// The shop bays narrow towards York. Keep both leaves the same width
// and take the difference up in the sidelights, including the transom.
export function shopDoor(mass, glass, f, x, span, head) {
  const { band, panel, rect } = f, half = span / 2, leaf = 0.86;
  lights(glass, f, x - leaf, x + leaf, 0.07, head, 2, t.bronze);
  doors(f, x, leaf, t.bronze, 2.29);
  band(x - half, x + half, 0.958, 1.035, 0.123, t.bronze);
  band(x - half, x + half, 2.375, 2.421, 0.155, t.bronze);
  panel(x - 0.036, x + 0.036, 2.42, head, t.bronze, 0.111);
  for (const s of [-1, 1]) {
    const jamb = x + s * leaf, end = x + s * half;
    const a = Math.min(jamb, end), b = Math.max(jamb, end);
    lights(glass, f, a, b, 0.48, head, 1, t.bronze, 1);
    band(jamb - 0.046, jamb + 0.046, 2.42, head, 0.143, t.bronze);
    band(a, b, 0.06, 0.48, 0.14, t.bronze);
    panel(a + 0.085, b - 0.085, 0.135, 0.39, t.recess, 0.151);
    band(a, b, 0.43, 0.513, 0.175, t.lintel);
    band(end - 0.1, end + 0.1, 0, head, 0.13, t.bronze);
    band(end - 0.071, end + 0.071, 1.54, 2.135, 0.213, t.slate, 0.108);
    panel(end - 0.048, end + 0.048, 1.605, 2.072, t.shop, 0.221);
    const u = end - s * 0.173;
    const tie = d => rect(u - 0.027, u + 0.027, d, d - 0.064);
    mass.loft(tie(0.927), tie(0.136), head + 0.26, head + 0.651, t.bronze);
    band(u - 0.079, u + 0.079, head + 0.576, head + 0.732, 0.268, t.silver);
  }
  // Fold the rim back under the hood. The two stays carry the load
  // above the glass without uprights on the brick approach.
  band(x - half - 0.32, x + half + 0.32, head, head + 0.18, 0.97, t.slate);
  band(x - half - 0.34, x + half + 0.34, head + 0.18, head + 0.26, 1, t.silver);
  band(x - half - 0.32, x + half + 0.32, head - 0.046, head, 0.97, t.bronze, 0.867);
  band(x - leaf, x + leaf, head - 0.03, head, 0.719, t.shop, 0.593);
}

// A narrow opening light above each fixed pane. The shop windows
// meet a low panelled base, while the parking side has higher sills.
export function shopLight({ band, panel }, x, span, sill, head, front) {
  const n = Math.round(span), pitch = span / n, l = x - span / 2, r = x + span / 2;
  if (!front) {
    band(l - 0.089, r + 0.089, sill - 0.124, sill, 0.182, t.precast);
    band(l - 0.09, r + 0.09, head, head + 0.151, 0.14, t.masonry[2]);
  }
  for (let j = 0; j < n; j++) {
    const a = l + pitch * j, mid = a + pitch / 2;
    if (j) band(a - 0.04, a + 0.04, sill, head, 0.135, t.slate);
    panel(mid - 0.019, mid + 0.019, head - 0.69, head, t.slate, 0.117);
    if (front) {
      panel(a, a + pitch, 0.037, 0.324, t.bronze, 0.083);
      panel(a + 0.083, a + pitch - 0.083, 0.104, 0.259, t.slate, 0.096);
    }
  }
  band(l, r, head - 0.78, head - 0.69, 0.158, t.slate, 0.101);
}

// Three steel casements below a soldier course. Sill ends project
// past the jambs, stopping short of the pale piers between bays.
export function shopSash(glass, f, x, width, dy, seed) {
  const { band, panel } = f, l = x - width / 2, r = x + width / 2;
  const sill = dy + 0.73, head = 2 * dy - 0.73;
  lights(glass, f, l, r, sill, head, 3, t.slate, seed);
  for (let j = 0; j <= 3; j++) {
    const u = l + width * j / 3;
    band(u - 0.044, u + 0.044, sill, head, 0.128, t.slate);
  }
  const rail = sill + (head - sill) * 0.66;
  band(l, r, rail, rail + 0.084, 0.148, t.slate);
  panel(l, r, sill + 0.68, sill + 0.719, t.slate, 0.098);
  band(l - 0.11, r + 0.11, sill - 0.13, sill, 0.18, t.lintel);
  band(l - 0.146, r + 0.146, head, head + 0.213, 0.126, t.masonry[2]);
  const count = Math.round((width + 0.292) / 0.186);
  for (let i = 1; i < count; i++) {
    const u = l - 0.146 + i * (width + 0.292) / count;
    panel(u - 0.009, u + 0.009, head, head + 0.213, t.cornice, 0.138);
  }
  band(l - 0.18, r + 0.18, head + 0.213, head + 0.288, 0.187, t.precast);
}
