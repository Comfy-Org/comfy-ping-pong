import { FRONTAGE as t } from '../materials.js';
import { bar, doors } from './NorthTrim.js';

// Short commercial lots on West Tazewell and the service lane behind
// them. Use the side of the Wells block facing East Tazewell only.
// Omit the corner returns onto Granby and the Market Street frontage.
const shops = new Map([
  [408624584, [3, 2]], [408624583, [0, 4]], [408624582, [3]], [408624581, [2, 3]],
  [408624578, [3]], [408624579, [0]], [408624580, [0]], [408721992, [1]],
]);

export function tazewellTrim(mass, f, id, edge, top, entry, count, n, floors) {
  if (!shops.get(id)?.includes(edge)) return;
  const { length: w, panel, band } = f;
  const bay = w / count, pitch = w / n, dy = (top - 4.1) / floors;
  const frame = id % 2 ? t.bronze : t.slate;
  const stone = id === 408624582 || id === 408624584;
  for (let j = 0; j < count; j++) {
    const a = j * bay + 0.29, b = (j + 1) * bay - 0.29, x = (a + b) / 2;
    const door = entry && j === Math.floor(count / 2);
    const panes = door ? 2 : Math.max(2, Math.round((b - a) / 1.42));
    const spacing = (b - a) / panes;
    // Individual transom lights over a framed timber stall riser.
    for (let i = 0; i < panes; i++) {
      const d = a + i * spacing;
      panel(d + spacing / 2 - 0.022, d + spacing / 2 + 0.022, 2.82, 3.47, frame, 0.118);
      if (i) band(d - 0.039, d + 0.039, 0.1, 3.52, 0.123, frame);
      if (door) continue;
      panel(d, d + spacing, 0.04, 0.36, frame, 0.104);
      panel(d + 0.087, d + spacing - 0.087, 0.11, 0.27, t.recess, 0.119);
    }
    if (door) doors(f, x, Math.min(1.02, bay * 0.32), frame);
    else if (stone && bay > 3.8) {
      band(a, b, 2.87, 2.99, 0.97, frame);
      for (const d of [a + 0.28, b - 0.28]) {
        const tether = z => f.rect(d - 0.023, d + 0.023, z, z - 0.068);
        mass.loft(tether(0.91), tether(0.163), 2.98, 3.61, t.bronze);
      }
    }
    for (const d of [a - 0.112, b + 0.112]) {
      band(d - 0.068, d + 0.068, 0.09, 3.56, 0.174, frame);
      band(d - 0.097, d + 0.097, 0.065, 0.47, 0.197, t.stone);
      band(d - 0.092, d + 0.092, 3.41, 3.61, 0.214, t.precast);
    }
  }
  const half = Math.min(0.89, pitch * 0.31);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch;
    for (let k = 0; k < floors; k++) {
      const sill = 4.1 + dy * (k + 0.19), head = 4.1 + dy * (k + 0.76);
      for (const s of [-1, 1]) {
        const d = x + s * (half + 0.066);
        band(d - 0.044, d + 0.044, sill - 0.06, head, 0.135, stone ? t.lintel : t.masonry[2]);
        const m = x + s * half / 2;
        panel(m - 0.018, m + 0.018, sill + 0.07, head - 0.07, t.lintel, 0.114);
      }
      if (stone) {
        band(x - half - 0.17, x + half + 0.17, head + 0.17, head + 0.258, 0.235, t.lintel);
        const key = r => f.rect(x - r, x + r, 0.244, 0.121);
        mass.loft(key(0.076), key(0.142), head, head + 0.294, t.precast, { cap: true });
      } else {
        for (const s of [-1, 1]) {
          bar(mass, f, x + s * (half + 0.096), head + 0.057, x, head + 0.248,
            0.106, 0.192, t.masonry[2]);
        }
      }
    }
  }
  const teeth = Math.ceil(w / (stone ? 0.48 : 0.67));
  for (let j = 0; j < teeth; j++) {
    const x = w * (j + 0.5) / teeth;
    band(x - 0.096, x + 0.096, top - 0.535, top - 0.294, 0.324, t.lintel, 0.18);
  }
}
