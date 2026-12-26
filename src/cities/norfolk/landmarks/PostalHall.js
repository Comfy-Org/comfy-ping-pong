import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';

// Church Street photographs in the Virginia Housing Aspire study, p. 22.
// The narrow white piers run right up to the deep fascia. Its shadow
// line turns the corner, but the adjacent long brick wall stays solid.
export function postalFront(mass, f, pitch) {
  const { band, panel, rect } = f;
  const left = 3, right = left + 8 * pitch;
  band(left - 0.23, right + 0.3, 4.08, 4.19, 0.96, t.silver);
  band(left - 0.24, right + 0.31, 6.5, 6.62, 1.02, t.lintel, -0.45);
  band(left, right, 3.91, 4.08, 0.36, t.tires);
  for (let j = 0; j < 8; j++) {
    const a = left + pitch * j, b = a + pitch;
    panel(a, a + 0.036, 4.21, 6.49, t.cornice, 0.92);
    band(a, b, 2.74, 2.84, 0.143, t.slate);
    for (let k = 1; k <= 3; k++) {
      const x = a + k * pitch / 4;
      band(x - 0.034, x + 0.034, 0.69, 3.91, 0.118, t.slate);
    }
    if (j === 4 || j === 5) {
      const x = (a + b) / 2;
      doors(f, x, pitch / 4, t.silver, 2.74);
      band(a, b, 0, 0.052, 0.38, t.cornice);
      for (const d of [a + 0.18, b - 0.18]) {
        band(d - 0.09, d + 0.09, 0, 3.38, 0.45, t.lintel);
        band(d - 0.12, d + 0.12, 0, 0.42, 0.48, t.cornice);
      }
    } else {
      band(a + 0.19, b, 0.29, 0.47, 0.174, t.slate);
    }
  }
  band(right - 0.18, right, 0, 4.08, 0.32, t.lintel);
  // Retain both entry bays over the centreline of the plaza walk.
  // The projecting aluminium hood is hung clear of the landing.
  const l = left + 4 * pitch, r = l + pitch * 2;
  band(l - 0.12, r + 0.12, 3.58, 3.69, 3.32, t.lintel);
  band(l, r, 3.34, 3.44, 3.27, t.slate, 3.04);
  for (let j = 0; j <= 8; j++) {
    const x = l + j * pitch / 4;
    band(x - 0.042, x + 0.042, 3.29, 3.39, 3.16, t.slate, 0.1);
    if (j % 2) band(x - 0.124, x + 0.124, 3.26, 3.31, 2.42, t.lintel, 0.81);
    else {
      const pin = d => rect(x - 0.025, x + 0.025, d, d - 0.07);
      mass.loft(pin(3.09), pin(0.86), 3.67, 4.38, t.silver);
    }
  }
}

// Sectional doors at both service courts. Narrow vision lights between
// the rails, side tracks, dock pads, and a folded drip edge at the head.
export function shutter(f, x, half) {
  const { band, panel } = f;
  const w = half - 0.21;
  for (let i = 1; i <= 8; i++) {
    const y = 0.17 + i * 0.409;
    if (y < 2.22 || y > 2.67) panel(x - w, x + w, y, y + 0.028, t.roofs[1], 0.117);
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + i * (w - 0.1) / 2;
    panel(a - 0.057, a + 0.057, 2.2, 2.69, t.silver, 0.131);
  }
  for (const s of [-1, 1]) {
    const a = x + s * (half - 0.1);
    band(a - 0.066, a + 0.066, 0.06, 3.91, 0.181, t.slate);
    band(a - 0.124, a + 0.124, 0.16, 0.88, 0.26, t.tires);
  }
  band(x - half - 0.21, x + half + 0.21, 4.19, 4.29, 0.64, t.silver);
  band(x - 0.51, x + 0.51, 3.91, 3.98, 0.49, t.shop, 0.24);
}

// The clerestory sits behind the street parapet. Shallow folded hoods
// subdivide the long glazed strips, with intake blades at the short ends.
export function clerestory({ length: w, band, panel }, end) {
  if (end) {
    for (const x of [w * 0.25, w * 0.75]) {
      panel(x - 2.1, x + 2.1, 6.49, 7.56, t.recess, 0.056);
      for (let j = 0; j < 6; j++) {
        const h = 6.53 + j * 0.168;
        band(x - 2.06, x + 2.06, h, h + 0.071, 0.19, t.silver);
      }
    }
  } else {
    band(0.7, w - 0.7, 6.44, 6.54, 0.27, t.slate);
    for (let i = 0; i <= 8; i++) {
      const x = 1 + (w - 2) * i / 8;
      band(x - 0.08, x + 0.08, 6.5, 7.73, 0.24, t.lintel);
    }
  }
}
