import { FRONTAGE } from '../materials.js';
import { around } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { cornice, lintel, precast, silver, sky, slate, windows } = FRONTAGE;

// The entrance canopy ties into the same cast face as the tower.
export const stairProjection = 0.87;
const reveal = 0.22;

// Two clear lights, a divided opal transom and a single pale panel
// across the landing. The centre bar stops at each solid floor band.
function stairWindow(glass, f, l, r, sill, head, last) {
  const { band, panel, point } = f;
  const mid = (l + r) / 2;
  const rail = last ? head : sill + 2.12;
  panel(l, r, sill, head, slate, 0.036);
  for (const a of [l, mid]) {
    const b = a + (r - l) / 2;
    glass.panel(point(a + 0.04), point(b - 0.04), sill + 0.04, rail - 0.04, windows[2], 0.058, windows[1]);
    if (!last) panel(a + 0.04, b - 0.04, rail + 0.04, rail + 0.82, sky, 0.062, silver);
  }
  const bar = y => band(l, r, y - 0.04, y + 0.04, 0.134, slate, 0.032);
  bar(sill);
  if (!last) {
    bar(rail);
    bar(rail + 0.86);
    panel(l + 0.04, r - 0.04, rail + 0.9, head - 0.04, sky, 0.062, silver);
  }
  band(mid - 0.04, mid + 0.04, sill, last ? head : rail + 0.86, 0.122, slate, 0.032);
}

// The wide top lights turn the corner just below the stone cornice.
// Carry each pale end pier past the dark perimeter frame.
function lantern(glass, { length: w, point, panel, band }, low, high) {
  const a = 0.54, b = w - a, pitch = (b - a) / 4;
  panel(a, b, low, high, slate, 0.036);
  for (let i = 0; i < 4; i++) {
    const l = a + i * pitch;
    glass.panel(point(l + 0.038), point(l + pitch - 0.038), low + 0.058, high - 0.044,
      windows[2], 0.06, windows[1]);
    if (i) band(l - 0.038, l + 0.038, low, high, 0.139, slate, 0.031);
  }
  for (const x of [a, b]) band(x - 0.044, x + 0.044, low, high, 0.147, slate);
  for (const y of [low, high]) band(a, b, y - 0.052, y + 0.052, 0.166, slate);
}

// A stone-framed vertical slot rises from the garage lobby, then
// widens into a glazed head above the two neighbouring balcony roofs.
export function bankStair(mass, glass, decks, f, x, base, shoulder, soffit, cap) {
  const footprint = d => f.rect(x - 2.67 - d, x + 2.67 + d, stairProjection + d, -5.4 - d);
  const shaft = footprint(0), neck = cap - 1.76, head = cap - 0.72;
  const rise = (shoulder - base) / 3;
  const levels = [base, base + rise, base + 2 * rise, shoulder, shoulder + rise, neck];
  mass.block(shaft, { base: soffit, top: head, tone: cornice, soffit: true });
  around(mass, shaft, (wall, i) => {
    const { length: w, band, point } = wall;
    // Mitre the stone returns through the corners, sharing the same
    // pitched shoulder on all four faces above the canopy anchors.
    const wrap = (a, b, d) => [point(a === 0 ? -d : a, d), point(b === w ? w + d : b, d),
      point(b), point(a)];
    const stone = (a, b, y, h) =>
      mass.block(wrap(a, b, reveal), { base: y, top: h, tone: lintel, edges: false, soffit: true });
    const foot = wrap(0, w, 0.027);
    mass.loft(foot, foot, soffit, base - 0.24, precast, { soffit: true });
    mass.loft(foot, wrap(0, w, reveal), base - 0.24, base, lintel, { cap: true });

    const l = w / 2 - 1.07, r = w - l;
    for (let j = 1; j < levels.length; j++) {
      const y = levels[j - 1], upper = levels[j];
      if (i === 0) {
        stairWindow(glass, wall, l, r, y, upper, upper === neck);
        stone(0, l, y + 0.014, upper - 0.014);
        stone(r, w, y + 0.014, upper - 0.014);
      } else stone(0, w, y + 0.014, upper - 0.014);
    }
    if (i === 0) {
      for (const t of [l, r]) band(t - 0.047, t + 0.047, base, neck, 0.153, slate, 0.028);
      band(l - 0.06, r + 0.06, base - 0.09, base, 0.257, precast);
    }
    stone(0, 0.54, neck, head);
    stone(w - 0.54, w, neck, head);
    lantern(glass, wall, neck, head);
  });

  // Continuous mitred courses keep the sides of the projecting
  // cornice closed. Roll the outer lip back onto the roof membrane.
  const course = (bottom, top, a, b, tone) =>
    mass.loft(footprint(a), footprint(b), cap + bottom, cap + top, tone, { cap: true, soffit: true });
  course(-0.72, -0.61, 0.29, 0.29, cornice);
  course(-0.61, -0.42, 0.36, 0.54, lintel);
  course(-0.42, -0.33, 0.54, 0.54, cornice);
  course(-0.33, -0.13, 0.85, 0.85, lintel);
  course(-0.13, -0.09, 0.8, 0.8, slate);
  course(-0.09, 0, 0.87, 0.83, precast);
  roofSheets(decks, footprint(0.54), cap + 0.024, 0);
}
