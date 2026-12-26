import { FRONTAGE as t } from '../materials.js';

// A small moulding in the plane of a facade. Loft between the two
// horizontal cuts, so inclined bars share the wall's depth and angle.
export function bar(mass, f, x, y, u, v, width, depth, tone) {
  const r = width / 2;
  if (Math.abs(v - y) < width) {
    const h = (y + v) / 2;
    f.band(Math.min(x, u), Math.max(x, u), h - r, h + r, depth, tone, depth - width);
    return;
  }
  const dx = r * Math.hypot(1, (u - x) / (v - y));
  const section = a => f.rect(a - dx, a + dx, depth, depth - width);
  const [lo, hi] = y < v ? [x, u] : [u, x];
  mass.loft(section(lo), section(hi), Math.min(y, v), Math.max(y, v), tone, { cap: true, soffit: true });
}

// A roundel built up from the sill, including the lower half. The
// rim and the inset glass can be layered without separate meshes.
export function roundel(mass, f, x, y, r, depth, tone, steps = 16) {
  const cut = a => {
    const w = Math.max(0.004, r * Math.cos(a));
    return f.rect(x - w, x + w, depth, depth - 0.062);
  };
  for (let i = 0; i < steps; i++) {
    const a = Math.PI * (i / steps - 0.5), b = a + Math.PI / steps;
    mass.loft(cut(a), cut(b), y + r * Math.sin(a), y + r * Math.sin(b), tone);
  }
}

export function fanlight(mass, f, x, y, r, trim, depth = 0.202) {
  for (let i = 1; i < 6; i++) {
    const a = i * Math.PI / 6;
    bar(mass, f, x, y, x + r * Math.cos(a), y + r * Math.sin(a), 0.039, depth, trim);
  }
  f.band(x - r, x + r, y - 0.045, y + 0.034, depth, trim, 0.11);
}

export function doors(f, x, half, frame, top = 2.42) {
  const { band, panel } = f;
  band(x - half, x + half, top, top + 0.085, 0.141, frame);
  for (const sign of [-1, 1]) {
    const edge = x + sign * half, handle = x + sign * 0.15;
    band(edge - 0.046, edge + 0.046, 0.06, top, 0.143, frame);
    band(handle - 0.027, handle + 0.027, 0.89, 1.51, 0.189, t.shop, 0.129);
    for (const y of [0.93, 1.47]) {
      band(handle - 0.04, handle + 0.04, y, y + 0.04, 0.15, frame, 0.066);
    }
  }
  panel(x - half, x + half, 0.08, 0.31, frame, 0.11, t.cornice);
  panel(x - 0.057, x + 0.057, 0.07, top, frame, 0.12);
}
