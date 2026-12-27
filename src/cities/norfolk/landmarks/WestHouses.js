import { stoopTrim, transom } from './Yarmouth.js';
import { FRONTAGE as t } from '../materials.js';

// Side-lit Federal doors and the bracketed hoods of the later rows.
// Restrict steps and porch rails to the deeper, brick-paved approaches.
// The Yarmouth row has separate entrances in the projecting returns.
const stoops = new Set([407401913, 407401914, 407401917, 407401919, 407401920,
  407401926, 407401941, 407403176, 407401933]);
const shutters = new Set([407401913, 407401917, 407401920, 407401918, 407401937,
  407401941, 407401953, 407403066, 407403176, 407401933]);

export function houseEntry(mass, f, id, x, half, head, trim, detailed, paint) {
  const { panel, band, rect } = f;
  const wide = half > 0.65, stoop = stoops.has(id);
  const leaf = Math.min(0.49, half - 0.14);
  const base = stoop ? 0.42 : 0.09;
  // Raised lower panels, narrow upper lights and a brass backplate.
  panel(x - leaf, x + leaf, base, 2.16, paint, 0.135);
  for (const s of [-1, 1]) {
    const a = x + s * leaf * 0.47, w = leaf * 0.37;
    panel(a - w, a + w, base + 0.1, 1.04, t.recess, 0.144);
    panel(a - w + 0.03, a + w - 0.03, base + 0.14, 1, paint, 0.15);
    panel(a - w, a + w, 1.21, 2.01, t.lancet, 0.145, t.windows[3]);
    if (wide) {
      const c = x + s * (leaf + 0.09);
      panel(c - 0.065, c + 0.065, base + 0.27, 2.1, t.lancet, 0.137, t.sky);
    }
    const j = x + s * half;
    band(j - 0.083, j + 0.083, base, head, 0.173, trim);
    band(j - 0.115, j + 0.115, base, base + 0.26, 0.2, t.lintel);
    band(j - 0.115, j + 0.115, head - 0.13, head, 0.21, t.lintel);
  }
  band(x + leaf - 0.1, x + leaf - 0.048, 1.07, 1.26, 0.184, t.shop, 0.134);
  if (detailed && stoop) {
    transom(mass, f, x, half, head, trim, id % 2 === 1);
    band(x - 0.159, x + 0.159, 1.083, 1.164, 0.173, t.shop, 0.134);
    panel(x - 0.124, x + 0.124, 1.105, 1.14, t.bronze, 0.18);
  } else {
    for (let k = -1; k <= 1; k++) {
      const a = x + k * (half - 0.11) / 2;
      panel(a - 0.017, a + 0.017, 2.16, head - 0.07, trim, 0.15);
    }
  }
  if (detailed) stoopTrim(mass, f, x, half, head, stoop && id % 2 === 0, trim);
  if (!stoop) return;

  // Keep the masonry landing inside the existing front garden.
  for (let k = 0; k < 3; k++) {
    const d = 1.43 - 0.3 * k, y = 0.14 * (k + 1);
    band(x - 0.84, x + 0.84, 0, y, d, t.masonry[2], k === 2 ? 0 : d - 0.3);
    band(x - 0.87, x + 0.87, y - 0.044, y + 0.008, d + 0.034, t.precast, d - 0.14);
  }
  for (const s of [-1, 1]) {
    const a = x + s * 0.789;
    for (let j = 0; j < 7; j++) {
      const d = 0.27 + j * 0.18;
      const top = 1.26 - Math.max(0, j - 3) * 0.13;
      const r = j === 0 || j === 6 ? 0.035 : 0.018;
      band(a - r, a + r, 0.12, top, d + r, t.tires, d - r);
    }
    band(a - 0.037, a + 0.037, 1.23, 1.3, 0.82, t.tires, 0.18);
    const rail = d => rect(a - 0.037, a + 0.037, d + 0.055, d - 0.055);
    mass.loft(rail(1.39), rail(0.81), 0.84, 1.3, t.tires, { cap: true, soffit: true });
    if (id % 2 === 0) {
      const pier = x + s * half;
      band(pier - 0.066, pier + 0.066, 0.42, head, 0.65, trim, 0.51);
      band(pier - 0.101, pier + 0.101, head - 0.13, head, 0.7, t.lintel, 0.47);
    }
  }
  if (id % 2 === 0) {
    const spring = head + 0.31;
    const gable = w => rect(x - w, x + w, 0.74, 0.015);
    mass.loft(gable(half + 0.225), gable(0.024), spring, spring + 0.45, trim);
    for (const s of [-1, 1]) {
      const rake = a => rect(a - 0.07, a + 0.07, 0.81, 0);
      mass.loft(rake(x + s * (half + 0.26)), rake(x), spring, spring + 0.51, t.lintel, { cap: true });
    }
  }
}

// The small lights, stone keys and louvres read from the opposite
// sidewalk. Use the existing sash and sill as the datum for each.
export function historicWindow(mass, f, id, l, r, sill, head, pitch, trim, row) {
  const { band, rect, panel } = f;
  const x = (l + r) / 2;
  for (const t of [0.2, 0.38, 0.78]) {
    const y = sill + (head - sill) * t;
    panel(l + 0.05, r - 0.05, y, y + 0.029, trim, 0.114);
  }
  const key = w => rect(x - w, x + w, 0.18, 0.112);
  mass.loft(key(0.081), key(0.138), head + 0.046, head + 0.284, t.lintel, { cap: true });
  if (!(shutters.has(id) || id % 3) || pitch - (r - l) < 1) return;
  for (const s of [-1, 1]) {
    const a = x + s * ((r - l) / 2 + 0.277);
    const tone = id % 2 ? t.slate : t.patina;
    band(a - 0.16, a + 0.16, sill, head, 0.084, tone, 0.046);
    // Solid fielded panels below the louvred shutters of the two rows.
    if (row && sill < 1) {
      const mid = sill + (head - sill) * 0.56;
      for (const [bottom, top] of [[sill, mid], [mid, head]]) {
        panel(a - 0.13, a + 0.13, bottom + 0.047, top - 0.047, t.tires, 0.093);
        band(a - 0.103, a + 0.103, bottom + 0.083, top - 0.083, 0.115, tone, 0.081);
      }
      for (const y of [sill + 0.16, head - 0.16]) {
        panel(a - 0.146, a + 0.146, y, y + 0.043, t.tires, 0.124);
      }
      continue;
    }
    for (let k = 1; k < 12; k++) {
      const y = sill + (head - sill) * k / 12;
      panel(a - 0.122, a + 0.122, y - 0.014, y + 0.014, t.tires, 0.089);
    }
  }
}
