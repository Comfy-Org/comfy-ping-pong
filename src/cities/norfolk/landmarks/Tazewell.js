import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { bar, doors } from './NorthTrim.js';

// Short commercial lots on West Tazewell and the service lane behind
// them. The corner across Granby is built with the civic block.
// Omit the corner returns onto Granby and the Market Street frontage.
const shops = new Map([
  [408624584, [3, 2]], [408624583, [0, 4]], [408624582, [3]], [408624581, [2, 3]],
  [408624579, [0]], [408624580, [0]],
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
    shopTrim(mass, f, x, (b - a) / 2, door, frame, stone);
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
  // Break the upper frieze into panels above the shop piers.
  const y = top - 0.86;
  for (let i = 0; i < count; i++) {
    const a = i * bay, b = a + bay;
    band(a + 0.22, b - 0.22, y, y + 0.103, 0.25, stone ? t.precast : t.masonry[2]);
    for (const x of [a + 0.29, b - 0.29]) {
      band(x - 0.11, x + 0.11, y - 0.086, top - 0.337, 0.338, t.cornice);
      band(x - 0.144, x + 0.144, y + 0.37, y + 0.463, 0.393, t.lintel);
    }
  }
  const teeth = Math.ceil(w / (stone ? 0.48 : 0.67));
  for (let j = 0; j < teeth; j++) {
    const x = w * (j + 0.5) / teeth;
    band(x - 0.096, x + 0.096, top - 0.535, top - 0.294, 0.324, t.lintel, 0.18);
  }
}

// Framed timber kick panels and smaller upper shop lights. Carry
// the paired doors out to the sidelights without widening the leaves.
function shopTrim(mass, f, x, half, door, frame, stone) {
  const { band, panel, rect } = f;
  const w = half * 2, leaf = Math.min(1.02, (w + 0.58) * 0.32);
  if (door) {
    for (const s of [-1, 1]) {
      const u = x + s * leaf * 0.5;
      panel(u - leaf * 0.46, u + leaf * 0.46, 0.36, 0.58, frame, 0.123);
      panel(u - 0.021, u + 0.021, 0.59, 2.41, frame, 0.125);
      for (const y of [0.91, 1.89]) panel(u - leaf * 0.48, u + leaf * 0.48, y, y + 0.044, frame, 0.129);
      if (half - leaf < 0.24) continue;
      const a = x + s * (leaf + half) / 2, r = (half - leaf) / 2;
      band(a - r, a + r, 0.075, 0.57, 0.155, frame);
      panel(a - r + 0.08, a + r - 0.08, 0.151, 0.49, t.recess, 0.169);
      panel(a - 0.024, a + 0.024, 0.58, 2.77, frame, 0.144);
    }
    band(x - half, x + half, 2.46, 2.53, 0.169, frame);
  } else {
    band(x - half, x + half, 0.411, 0.504, 0.204, stone ? t.lintel : t.stone);
    panel(x - half, x + half, 2.17, 2.213, frame, 0.132);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.123);
    const section = d => rect(u - 0.081, u + 0.081, d, 0.076);
    mass.loft(section(0.197), section(0.347), 3.25, 3.54, t.cornice);
    band(u - 0.115, u + 0.115, 3.54, 3.61, 0.391, t.lintel);
    if (!door) continue;
    band(u - 0.068, u + 0.068, 1.57, 2.08, 0.27, frame, 0.134);
    panel(u - 0.042, u + 0.042, 1.64, 2.012, t.shop, 0.284);
  }
}

// The west deck's stair fronts the narrow pavement. Fit the exit
// in the glazing, with the canopy cantilevered off the brick jambs.
export function deckExit(mass, { band, point }, right, dy, floors) {
  const centre = (0.48 + right) / 2;
  const frame = face(mass, point(0, 0.31), point(right, 0.31));
  doors(frame, centre, 1.06, t.bronze);
  for (let i = 0; i < floors; i++) {
    const y = i * dy;
    for (let j = 1; j <= 2; j++) {
      const x = 0.48 + j * (right - 0.48) / 3 - 0.045;
      band(x - 0.055, x + 0.055, y + (i ? 0.22 : 2.46), y + dy - 0.14, 0.407, t.silver, 0.31);
    }
    band(0.4, right, y + dy - 0.25, y + dy + 0.04, 0.458, t.slate, 0.27);
  }
  for (const s of [-1, 1]) {
    const u = centre + s * 1.06;
    band(u - 0.07, u + 0.07, 0.04, 2.52, 0.487, t.bronze, 0.313);
  }
  band(centre - 1.14, centre + 1.14, 2.41, 2.54, 0.481, t.bronze, 0.31);
  band(centre - 1.61, centre + 1.61, 2.76, 2.94, 1.21, t.slate, 0.15);
  band(centre - 1.66, centre + 1.66, 2.94, 3.02, 1.26, t.silver, 0.15);
  band(centre - 0.69, centre + 0.69, 2.72, 2.76, 0.96, t.lintel, 0.79);
}
