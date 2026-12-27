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
function hotelCanopy(mass, { rect, band }, x, pitch) {
  const width = Math.min(4.52, pitch * 0.88);
  const l = x - width, r = x + width;
  const rim = (d, z) => rect(l - d, r + d, z, 0.02);
  mass.loft(rim(0, 2.32), rim(0.14, 2.46), 3.13, 3.34, t.bronze, { soffit: true });
  band(l - 0.14, r + 0.14, 3.34, 3.71, 2.46, t.patina);
  band(l - 0.17, r + 0.17, 3.37, 3.42, 2.5, t.silver);
  band(l - 0.22, r + 0.22, 3.7, 3.83, 2.56, t.lintel);
  // Fold the copper back to a short flat ridge below the paired
  // windows. The seams on the two hips converge at the ridge ends.
  const roof = (a, b, d) => rect(a, b, d, 0.08);
  mass.loft(roof(l - 0.16, r + 0.16, 2.49), roof(l + 1.32, r - 1.32, 1.01),
    3.83, 4.456, t.patina, { cap: true });
  band(l + 1.25, r - 1.25, 4.451, 4.513, 1.079, t.bronze, 0.06);
  const fold = (u, d) => rect(u - 0.022, u + 0.022, d + 0.049, d - 0.022);
  for (let i = -6; i <= 6; i++) {
    const v = i * (width + 0.16) / 6;
    const u = Math.max(1.32 - width, Math.min(width - 1.32, v));
    mass.loft(fold(x + v, 2.49), fold(x + u, 1.01), 3.83, 4.465, t.bronze);
    band(x + v - 0.019, x + v + 0.019, 3.426, 3.704, 2.488, t.bronze, 2.45);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (pitch / 2 - 0.237);
    const brace = d => rect(u - 0.073, u + 0.073, d, d - 0.192);
    mass.loft(brace(0.316), brace(1.754), 2.632, 3.141, t.bronze);
    band(u - 0.128, u + 0.128, 2.54, 3.14, 0.263, t.bronze);
  }
  for (let i = -3; i <= 3; i++) {
    const a = x + i * (width - 0.25) / 3;
    band(a - 0.04, a + 0.04, 3.07, 3.14, 2.31, t.bronze, 0.15);
    for (const z of [0.72, 1.9]) band(a - 0.102, a + 0.102, 3.04, 3.075, z + 0.08, t.shop, z - 0.08);
  }
}

// A stone frame around the short City Hall projection. The upper
// triplets have fixed sun blades and a dark sill course. Align the
// divisions in the lower lights to the existing glass, including
// the wider pair of doors in the single street-facing bay.
export function civicBay({ band, panel }, x, pitch, head, door) {
  const half = pitch * 0.41, a = x - half, b = x + half;
  const span = (2 * half - 0.26) / 3;
  band(a - 0.053, b + 0.053, 4.391, 4.662, 0.279, t.cornice);
  band(a - 0.103, b + 0.103, 4.61, 4.691, 0.331, t.lintel);
  band(a, b, head - 0.57, head - 0.42, 0.317, t.precast);
  for (let j = 0; j <= 3; j++) {
    const u = a + 0.13 + j * span;
    band(u - 0.052, u + 0.052, 4.671, head - 0.517, 0.221, t.bronze);
    band(u - 0.029, u + 0.029, 4.69, head - 0.565, 0.288, t.silver, 0.202);
    band(u - 0.034, u + 0.034, head - 1.26, head - 1.193, 0.607, t.bronze, 0.19);
  }
  for (const depth of [0.348, 0.501, 0.653]) {
    band(a, b, head - 1.201, head - 1.119, depth, t.silver, depth - 0.109);
  }
  panel(a + 0.12, b - 0.12, head - 1.28, head - 1.186, t.bronze, 0.109);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.036);
    band(u - 0.091, u + 0.091, 4.185, head - 0.382, 0.228, t.precast);
    band(u - 0.143, u + 0.143, head - 0.773, head - 0.545, 0.326, t.lintel);
  }
  if (door) return;
  const l = x - pitch / 2 + 0.39, r = x + pitch / 2 - 0.39;
  const n = Math.max(2, Math.round((r - l) / 1.42));
  for (let j = 0; j <= n; j++) {
    const u = l + (r - l) * j / n;
    band(u - 0.042, u + 0.042, 0.454, 3.482, 0.139, t.bronze);
  }
  band(l - 0.089, r + 0.089, 0.321, 0.508, 0.197, t.lintel);
  panel(l, r, 1.012, 1.091, t.bronze, 0.135);
  band(l - 0.069, r + 0.069, 3.474, 3.609, 0.26, t.precast);
}

// Only the surveyed street faces. The museum and office returns
// run out of the circle before the rear of their respective blocks.
export function civicEntry(mass, f, id, x, pitch, top) {
  const { band, panel } = f;
  const hotel = id === 407402202;
  const w = pitch / 2;
  doors(f, x, Math.min(1.13, w - 0.25), t.bronze);
  for (const s of [-1, 1]) {
    const d = x + s * (w - 0.256);
    band(d - 0.176, d + 0.176, 0.13, 3.84, 0.211, t.lintel);
    band(d - 0.21, d + 0.21, 0.02, 0.61, 0.229, t.cornice);
    band(d - 0.218, d + 0.218, 3.01, 3.3, 0.24, t.precast);
  }
  if (hotel) hotelCanopy(mass, f, x, pitch);
  else {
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
    if (j) band(0.35, end, y + 0.16, y + 0.28, 0.433, t.silver);
    else {
      const x = (0.48 + end) / 2;
      band(0.35, x - 1.06, 0.02, 0.28, 0.433, t.silver);
      band(x + 1.06, end, 0.02, 0.28, 0.433, t.silver);
    }
    panel(0.35, end, y + dy - 0.86, y + dy - 0.79, t.slate, 0.376);
  }
}
