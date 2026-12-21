import { FRONTAGE } from '../materials.js';
import { edge, edgeFrame } from './Frontage.js';
import { brickPanel } from './parts.js';

const { lintel, cornice, officeGlass, windows, sky, recess, slate, shop, silver, roofs } = FRONTAGE;

// Distances along a mapped face and out towards the walk. At grade
// the deepest reveal stays inside the walker's clearance from the wall.
export function face(mass, a, b) {
  const f = edge(mass, a, b);
  const panel = (l, r, y, h, tone, out, head) => mass.panel(f.point(l), f.point(r), y, h, tone, out, head);
  const rect = (l, r, front, back) => [f.point(l, front), f.point(r, front), f.point(r, back), f.point(l, back)];
  return { ...f, panel, rect };
}

export function around(mass, ring, draw) {
  ring.forEach((p, i) => draw(face(mass, p, ring[(i + 1) % ring.length]), i));
}

// The backing block closes the roof. Tint the running bond per
// building, keeping the brick skin behind the window frames.
export function brickBlock(mass, bricks, ring, top, tone, skip = -1) {
  mass.block(ring, { top, tone, roof: roofs[1] });
  ring.forEach((a, i) => {
    if (i !== skip) brickFace(bricks, a, ring[(i + 1) % ring.length], top, tone);
  });
}

export function brickFace(bricks, a, b, top, tone, base = 0, bond) {
  const { length: w, point } = edgeFrame(a, b);
  if (w < 2.5 && !bond) return;
  const [x, z] = point(w / 2, 0.017);
  bricks.add(brickPanel(w, top - base, tone, bond), x, (base + top) / 2, z, Math.atan2(b[1] - a[1], a[0] - b[0]));
}

// A run of glazing in the same reflective batch as the downtown towers.
// The narrow frames stay on the backing plane between the individual lights.
export function lights(glass, f, left, right, bottom, top, panes, frame, seed = 0) {
  const step = (right - left) / panes;
  f.panel(left, right, bottom, top, frame, 0.049);
  for (let j = 0; j < panes; j++) {
    const a = left + step * j;
    const tint = officeGlass[(j + seed) % 4];
    glass.panel(f.point(a + 0.038), f.point(a + step - 0.038), bottom + 0.07, top - 0.07,
      windows[seed % 3], 0.068, (j + seed) % 7 ? tint : sky);
  }
}

export function canopy(mass, f, l, r, low, high, depth, tone) {
  f.band(l, r, low - 0.19, low, depth, tone, depth - 0.1);
  mass.loft(f.rect(l, r, depth, 0), f.rect(l, r, 0.14, 0), low, high, tone, { cap: true, soffit: true });
}

// A narrow painted surround, upper sash and recessed reflective panes.
// Share the city glazing batch with the other corners on Granby and Boush.
export function sash(glass, { panel, point }, x, width, sill, head, seed, out = 0) {
  const a = x - width / 2, b = x + width / 2;
  panel(a - 0.1, b + 0.1, sill - 0.08, head + 0.08, recess, out + 0.04);
  panel(a, b, sill, head, lintel, out + 0.066);
  glass.panel(point(a + 0.075), point(b - 0.075), sill + 0.07, head - 0.07,
    windows[seed % 3], out + 0.085, seed % 7 ? sky : shop);
  const y = sill + (head - sill) * 0.56;
  panel(a, b, y, y + 0.068, lintel, out + 0.11);
  if (width > 1) panel(x - 0.025, x + 0.025, sill, head, lintel, out + 0.12);
}

// Sashes behind stone sills, with a transom across the upper lights.
export function windowBay({ panel, band }, x, w, y, h, seed, depth = 0, panes = 2) {
  const l = x - w / 2, r = x + w / 2;
  panel(l, r, y, y + h, recess, depth + 0.04);
  for (let i = 0; i < panes; i++) {
    const a = l + i * w / panes, b = a + w / panes;
    const k = (seed * 7 + i * 5) % 19;
    panel(a + 0.075, b - 0.075, y + 0.09, y + h - 0.09, windows[k % 3], depth + 0.067, k ? sky : shop);
  }
  panel(l, r, y + h * 0.66, y + h * 0.66 + 0.09, recess, depth + 0.093);
  band(l - 0.11, r + 0.11, y - 0.13, y, depth + 0.18, lintel, depth);
}

export function shopWindows({ panel }, x, w, door) {
  const l = x - w / 2, r = x + w / 2;
  panel(l, r, 0.04, 3.86, recess, 0.07);
  const n = door ? 4 : Math.round(w / 1.4);
  for (let i = 0; i < n; i++) {
    const a = l + i * w / n, b = a + w / n;
    const leaf = door && (i === 1 || i === 2);
    panel(a + 0.06, b - 0.06, leaf ? 0.1 : 0.45, 2.74, recess, 0.1, leaf ? shop : sky);
    panel(a + 0.06, b - 0.06, 2.86, 3.74, windows[0], 0.1, sky);
    if (leaf) {
      const t = i === 1 ? b - 0.18 : a + 0.18;
      panel(t - 0.038, t + 0.038, 0.93, 1.56, silver, 0.16);
    }
  }
}

export function storefront(f, x, w, door, shade) {
  shopWindows(f, x, w, door);
  if (door || shade) {
    const { band } = f;
    const l = x - w / 2, r = x + w / 2;
    band(l - 0.15, r + 0.15, 3.1, 3.32, door ? 1.62 : 0.88, shade || slate);
    band(l - 0.15, r + 0.15, 3.32, 3.39, door ? 1.64 : 0.89, cornice);
  }
}

export function balcony({ band, panel }, x, w, y, depth) {
  const l = x - w / 2, r = x + w / 2;
  band(l - 0.08, r + 0.08, y - 0.19, y, depth + 0.11, cornice);
  band(l, r, y + 1.02, y + 1.1, depth, slate, depth - 0.09);
  for (const t of [l, r]) {
    band(t - 0.04, t + 0.04, y, y + 1.1, depth, slate, depth - 0.09);
    band(t - 0.04, t + 0.04, y + 1.02, y + 1.1, depth - 0.09, slate);
  }
  panel(l, r, y + 0.09, y + 0.16, slate, depth);
  for (let t = l + 0.18; t < r; t += 0.18) panel(t, t + 0.045, y + 0.16, y + 1.02, slate, depth);
}
