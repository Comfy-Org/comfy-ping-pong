import { FRONTAGE as t } from '../materials.js';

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
