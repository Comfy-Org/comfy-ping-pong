import { FRONTAGE as t } from '../materials.js';
import { around } from './StreetFront.js';
import { roofSheets } from './parts.js';

// The architects' aerial view shows a lower pale membrane behind the
// screen. Only the long hall fills the enclosure. The narrow strip at
// the tower end is open down to the roof over the studios.
export function studioRoof(mass, decks, garden, top) {
  const { rect, band } = garden;
  const cap = top + 4.13;
  const hall = rect(3.4, 24.5, -4.3, -30.7);
  mass.block(hall, { base: top, top: cap - 1.16, tone: t.recess, edges: false });
  roofSheets(decks, hall, cap - 1.13, 0, 1.98);
  around(mass, hall, ({ band, length: w }) => {
    band(0, w, cap - 1.16, cap - 0.93, 0.04, t.roofs[1], -0.12);
  });

  // Solid staggered panels alternate with open metal grids on Duke
  // and across the service strip. Leave the sky visible through both.
  const perimeter = rect(2.67, 31.8, -3.7, -31.5);
  around(mass, perimeter, (f, i) => {
    const { length: w, band, panel } = f;
    // Each run ends at the given station. The open bays turn both
    // corners beside the equipment and flank the solid Duke panel.
    const spans = [
      [[w - 6.9, false], [w, true]],
      [[w, true]],
      [[6.9, true], [w, false]],
      [[8.4, true], [16.5, false], [w, true]],
    ][i];
    const rows = 8, pitch = (cap - top - 0.24) / rows;
    for (const [j, [r, open]] of spans.entries()) {
      const l = j ? spans[j - 1][0] : 0;
      if (open) {
        const n = Math.ceil((r - l) / 0.51);
        for (let k = 0; k <= n; k++) {
          const x = l + (r - l) * k / n;
          if (k < n) {
            const mid = x + (r - l) / (2 * n);
            panel(mid - 0.016, mid + 0.016, top + 0.18, cap, t.roofs[1], 0.015);
          }
          const thick = k % 5 === 0 || k === n;
          const half = thick ? 0.066 : 0.027;
          band(x - half, x + half, top + (thick ? 0 : 0.18), cap, 0.023, t.slate, thick ? -0.16 : -0.035);
        }
        for (let k = 0; k < rows; k++) {
          const y = top + 0.18 + k * pitch;
          band(l, r, y, y + 0.068, 0.055, t.roofs[1], -0.072);
          panel(l, r, y + 0.25, y + 0.286, t.roofs[1], 0.049);
        }
      } else {
        band(l, r, top, cap, 0, t.slate, -0.16);
        for (let k = 0; k < rows; k++) {
          const y = top + 0.18 + k * pitch;
          for (let u = l - k % 2 * 1.48; u < r; u += 2.96) {
            panel(Math.max(l, u) + 0.012, Math.min(r, u + 2.96) - 0.012, y, y + pitch - 0.023,
              t.roofs[1], 0.028);
          }
        }
      }
    }
    band(-0.06, w + 0.06, cap - 0.072, cap + 0.026, 0.088, t.slate, -0.19);
  });

  // The equipment is set down in the narrow open service aisle.
  for (const x of [26.2, 29.7]) {
    band(x - 1.04, x + 1.04, top, top + 0.28, -7.5, t.slate, -27.6);
    for (let i = 0; i < 4; i++) {
      const d = -8.12 - i * 4.95;
      band(x - 0.92, x + 0.92, top + 0.28, top + 1.78, d, t.roofs[1], d - 3.89);
      band(x - 0.97, x + 0.97, top + 1.78, top + 1.89, d + 0.05, t.silver, d - 3.94);
      for (const v of [d - 1, d - 2.89]) {
        band(x - 0.67, x + 0.67, top + 1.89, top + 1.97, v + 0.68, t.recess, v - 0.68);
      }
    }
  }
}
