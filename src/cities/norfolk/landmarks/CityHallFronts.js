import { FRONTAGE as t } from '../materials.js';
import { doors, fanlight } from './NorthTrim.js';

// The hotel turns back beyond the survey. On the visible street side,
// group the paired lights behind continuous piers. Keep the cornice
// clear of the fanlights and the drip edge proud of the masonry.
export function hotelTrim(mass, f, base, top, floors, n, half) {
  const { length: w, panel, band } = f;
  const dy = (top - base) / floors, pitch = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch, a = x - half, b = x + half;
    for (const s of [-1, 1]) {
      const d = x + s * (half + 0.106);
      band(d - 0.074, d + 0.074, base + 0.16, top - 1.27, 0.153, t.precast);
    }
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, last = k === floors - 1;
      const head = y + dy - (last ? 1.48 : 0.98);
      band(a - 0.2, b + 0.2, y + 0.78, y + 0.906, 0.228, t.lintel);
      for (let m = 0; m < 5; m++) {
        const v = y + 0.19 + m * 0.082;
        panel(a + 0.16, b - 0.16, v, v + 0.037, t.roofs[1], 0.082);
      }
      if (last) {
        fanlight(mass, f, x, head, half, t.precast);
        band(x - 0.132, x + 0.132, head + half - 0.094, top - 0.21, 0.205, t.lintel);
      } else {
        band(a - 0.15, b + 0.15, head, head + 0.13, 0.138, t.precast);
      }
    }
    if (j) {
      const d = j * pitch, r = j % 3 === 0 ? 0.35 : 0.224;
      band(d - r, d + r, top - 1.18, top - 0.42, 0.305, t.lintel);
      band(d - r, d + r, base - 0.024, base + 0.61, 0.268, t.cornice);
    }
  }
  band(0, w, base - 0.09, base + 0.048, 0.41, t.cornice);
}

// The hotel canopy is cantilevered. Its tapered soffit, three copper
// fascias and inset lights stay above the pinched end of the walk.
function hotelCanopy(mass, { rect, band }, x, width) {
  const l = x - width, r = x + width;
  const rim = (d, z) => rect(l - d, r + d, z, 0.02);
  mass.loft(rim(0, 2.32), rim(0.14, 2.46), 3.13, 3.34, t.bronze, { soffit: true });
  band(l - 0.14, r + 0.14, 3.34, 3.71, 2.46, t.patina);
  band(l - 0.17, r + 0.17, 3.37, 3.42, 2.5, t.silver);
  band(l - 0.22, r + 0.22, 3.7, 3.83, 2.56, t.lintel);
  for (let i = -3; i <= 3; i++) {
    const a = x + i * (width - 0.25) / 3;
    band(a - 0.04, a + 0.04, 3.07, 3.14, 2.31, t.bronze, 0.15);
    for (const z of [0.72, 1.9]) band(a - 0.102, a + 0.102, 3.04, 3.075, z + 0.08, t.shop, z - 0.08);
  }
}

// Only the surveyed street faces. The museum and office returns
// run out of the circle before the rear of their respective blocks.
export function civicEntry(mass, f, id, x, pitch, top) {
  const { band, panel } = f;
  const hotel = id === 407402202, federal = id === 407402951;
  const w = pitch / 2;
  doors(f, x, Math.min(1.13, w - 0.25), t.bronze);
  for (const s of [-1, 1]) {
    const d = x + s * (w - 0.256);
    band(d - 0.176, d + 0.176, 0.13, 3.84, 0.211, t.lintel);
    band(d - 0.21, d + 0.21, 0.02, 0.61, 0.229, t.cornice);
    band(d - 0.218, d + 0.218, 3.01, 3.3, 0.24, t.precast);
  }
  if (hotel) hotelCanopy(mass, f, x, Math.min(4.52, pitch * 0.88));
  else if (federal) {
    band(x - pitch * 1.56, x + pitch * 1.56, 3.22, 3.48, 1.94, t.slate);
    band(x - pitch * 1.56, x + pitch * 1.56, 3.48, 3.68, 1.98, t.silver);
    for (let i = -4; i <= 4; i++) {
      const d = x + i * pitch / 3;
      band(d - 0.052, d + 0.052, 3.14, 3.23, 1.89, t.bronze);
      band(d - 0.081, d + 0.081, 3.12, 3.15, 1.36, t.shop, 1.14);
    }
    for (const s of [-1, 1]) {
      const d = x + s * pitch * 1.47;
      band(d - 0.18, d + 0.18, 0, 3.22, 1.52, t.precast, 1.12);
    }
  } else {
    band(x - pitch * 0.41 - 0.2, x + pitch * 0.41 + 0.2, 3.29, 3.61, 1.23, t.bronze);
    band(x - pitch * 0.41 - 0.28, x + pitch * 0.41 + 0.28, 3.61, 3.76, 1.3, t.lintel);
    // Restrained classical surround on the annex. Keep both end
    // pilasters and their capitals within the surveyed frontage.
    for (const s of [-1, 1]) {
      const d = x + s * (w - 0.265);
      band(d - 0.158, d + 0.158, 4.16, top - 0.55, 0.218, t.lintel);
      band(d - 0.217, d + 0.217, top - 0.91, top - 0.62, 0.265, t.precast);
    }
    for (let i = 0; i < 10; i++) {
      const a = x - w * 0.87 + i * w * 0.19;
      panel(a, a + 0.146, 3.48, 3.62, t.lintel, 1.239);
    }
  }
}

// Cable guards span the dark openings between the concrete piers.
// Keep the existing stair glazing clear at the end of the first bay.
export function garageBays(f, top, floors, count, stair) {
  const { length: w, band, panel } = f;
  const pitch = w / count, dy = top / floors;
  for (let i = 0; i < count; i++) {
    const a = i * pitch, b = a + pitch;
    if (stair && !i) continue;
    for (let j = 0; j < floors; j++) {
      const y = j * dy;
      panel(a + 0.3, b - 0.3, y + dy - 0.62, y + dy - 0.31, t.tires, 0.072);
      panel(a + 0.3, b - 0.3, y + 0.07, y + 0.76, t.masonry[2], 0.092, t.masonry[1]);
      panel(a + 0.46, b - 0.46, y + 0.18, y + 0.65, t.masonry[0], 0.112);
      for (let k = 1; k < 4; k++) {
        const x = a + k * pitch / 4;
        panel(x - 0.043, x + 0.043, y + 0.91, y + 1.65, t.slate, 0.141);
      }
      for (const h of [1.39, 1.61]) panel(a + 0.27, b - 0.27, y + h, y + h + 0.033, t.silver, 0.149);
    }
    if (!i || i % 3) continue;
    band(a - 0.192, a + 0.192, 0.37, top, 0.354, t.precast);
    band(a - 0.41, a + 0.41, top - 0.39, top + 0.29, 0.456, t.cornice);
    band(a - 0.5, a + 0.5, top + 0.29, top + 0.384, 0.49, t.lintel);
  }
  if (!stair || w < 6) return;
  const end = Math.min(6.1, w - 0.28);
  for (let j = 0; j < floors; j++) {
    const y = j * dy;
    band(0.35, end, y + 0.16, y + 0.28, 0.433, t.silver);
    panel(0.35, end, y + dy - 0.86, y + dy - 0.79, t.slate, 0.376);
  }
}
