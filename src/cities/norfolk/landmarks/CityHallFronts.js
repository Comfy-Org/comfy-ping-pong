import { FRONTAGE as t } from '../materials.js';
import { face, lights } from './StreetFront.js';

// Share the five upper openings with the brick cuts on the two
// short returns and the single wider bay above the entrance.
export const civicDepth = 0.32;
export function civicLayout(width) {
  const count = Math.max(1, Math.round(width / 5.6)), pitch = width / count;
  return Array.from({ length: count }, (_, index) => ({
    index, x: (index + 0.5) * pitch, pitch, half: pitch * 0.41,
  }));
}

// A stone frame around the short City Hall projection. The upper
// triplets have fixed sun blades and a dark sill course. Align the
// divisions in the lower lights to the existing glass, including
// the wider pair of doors in the single street-facing bay.
export function civicBay(mass, glass, f, bay, head, door) {
  const { x, pitch, half, index } = bay;
  const { point, rect, band, panel } = f;
  const a = x - half, b = x + half;
  const span = (2 * half - 0.26) / 3;
  const back = face(mass, point(a, -civicDepth), point(b, -civicDepth));
  const transom = head - 1.26;
  lights(glass, back, 0.13, 2 * half - 0.13, 4.7, transom, 3, t.slate, index);
  lights(glass, back, 0.13, 2 * half - 0.13, transom, head - 0.57, 3, t.slate, index + 1);
  back.band(0.09, 2 * half - 0.09, transom - 0.043, transom + 0.043, 0.139, t.bronze);
  band(a - 0.053, b + 0.053, 4.391, 4.662, 0.279, t.cornice);
  // A projecting drip and an inclined sill tucked under the glass.
  band(a - 0.103, b + 0.103, 4.61, 4.676, 0.331, t.lintel, -civicDepth);
  for (let j = 0; j < 3; j++) {
    const l = j === 0 ? a : a + 0.13 + j * span + 0.009;
    const r = j === 2 ? b : a + 0.13 + (j + 1) * span - 0.009;
    mass.loft(rect(l, r, 0.327, -civicDepth), rect(l, r, -0.206, -civicDepth),
      4.676, 4.749, t.precast, { cap: true });
  }
  band(a, b, head - 0.57, head - 0.42, 0.317, t.precast, -civicDepth);
  for (let j = 0; j <= 3; j++) {
    const u = a + 0.13 + j * span;
    band(u - 0.052, u + 0.052, 4.749, head - 0.57, -0.171, t.bronze, -civicDepth);
    band(u - 0.029, u + 0.029, 4.749, head - 0.57, -0.146, t.silver, -0.171);
    band(u - 0.034, u + 0.034, transom - 0.018, transom + 0.051, 0.642, t.bronze, -0.18);
  }
  // The folded noses sit on the outriggers. Leave daylight between
  // successive blades, with the high edges toward the transom.
  for (const d of [0.193, 0.423, 0.653]) {
    const blade = depth => rect(a, b, depth, depth - 0.031);
    mass.loft(blade(d), blade(d - 0.15), transom + 0.05, transom + 0.144,
      t.silver, { cap: true, soffit: true });
    band(a, b, transom + 0.018, transom + 0.054, d, t.lintel, d - 0.031);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.036);
    band(u - 0.091, u + 0.091, 4.185, head - 0.382, 0.228, t.precast, -civicDepth);
    const jamb = x + s * (half - 0.088);
    band(jamb - 0.035, jamb + 0.035, 4.7, head - 0.57, 0.065, t.cornice, -civicDepth);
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

// The short civic projection at the survey edge.
export function civicEntry(f, x, pitch, top) {
  const { band, panel } = f;
  const w = pitch / 2;
  for (const s of [-1, 1]) {
    const d = x + s * (w - 0.256);
    band(d - 0.176, d + 0.176, 0.13, 3.84, 0.211, t.lintel);
    band(d - 0.21, d + 0.21, 0.02, 0.61, 0.229, t.cornice);
    band(d - 0.218, d + 0.218, 3.01, 3.3, 0.24, t.precast);
  }
  band(x - pitch * 0.41 - 0.2, x + pitch * 0.41 + 0.2, 3.29, 3.61, 1.23, t.bronze);
  band(x - pitch * 0.41 - 0.28, x + pitch * 0.41 + 0.28, 3.61, 3.76, 1.3, t.lintel);
  // Keep the pilasters and capitals within the surveyed frontage.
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
