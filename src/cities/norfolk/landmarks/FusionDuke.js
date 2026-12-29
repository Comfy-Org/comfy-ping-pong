import { FRONTAGE as t } from '../materials.js';
import { guard } from './FusionTerraces.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

// The pale end of the Grace frontage is on the adjoining Duke footprint.
// The lower, metal-clad bay carries three balconies and the open terrace.
// Its taller neighbour has four tiers of glass in a single white reveal.
function glazing(glass, f, l, r, base, head, seed) {
  lights(glass, f, l, r, base, head, 3, t.tires, seed);
  for (let k = 0; k <= 3; k++) {
    const x = l + k * (r - l) / 3;
    f.band(x - 0.032, x + 0.032, base, head, 0.124, t.tires);
  }
  for (const y of [base + 0.42, head - 0.48]) f.panel(l, r, y, y + 0.061, t.tires, 0.107);
}

// Break the concrete base at the full-height windows on both streets.
function podium(glass, f, width, windows) {
  const { band } = f;
  const pier = (a, b) => {
    band(a, b, 0, 1.04, 0.069, t.cornice);
    band(a, b, 1.04, 1.09, 0.094, t.precast);
  };
  let start = 0;
  for (const [l, r] of windows) {
    pier(start, l);
    glazing(glass, f, l, r, 0.14, 2.73, 2);
    band(l - 0.07, r + 0.07, 0.05, 0.14, 0.17, t.slate);
    band(l - 0.05, r + 0.05, 2.73, 2.81, 0.14, t.bronze);
    start = r;
  }
  pier(start, width);
}

// A cross-street or elevated view sees the back of the far rail.
// Give the pickets two faces without doubling the solid posts and bars.
export function openRail(mass, a, b, base, top, bays, tone) {
  const { band, point, length } = face(mass, a, b);
  const panel = (l, r, low, high, colour, d) => {
    const strip = [point(l, d), point(r, d)];
    mass.loft(strip, strip, low, high, colour);
  };
  guard({ band, panel }, 0, length, base, top, 0, bays, tone);
}

function balconies(mass, glass, f, a, b, top, depth) {
  const { band, point, panel } = f;
  const l = a + 0.26, r = b - 0.26;
  band(a, b, top / 4, top, 0.061, t.paint[1]);
  const back = face(mass, point(a, 0.061), point(b, 0.061));
  for (let i = 1; i <= 3; i++) {
    const y = i * top / 4;
    glazing(glass, back, 0.72, b - a - 0.72, y + 0.14, y + 2.79, i);
    panel(a, b, y + 3.04, y + 3.068, t.slate, 0.074);
    band(l, r, y - 0.13, y + 0.11, depth, t.lintel);
    band(l, r, y - 0.15, y + 0.12, depth + 0.05, t.slate, depth - 0.04);
    const x = (l + r) / 2;
    band(x - 0.1, x + 0.1, y - 0.145, y - 0.13, 0.86, t.shop, 0.66);
    guard(f, l, r, y + 0.11, y + 1.19, depth - 0.08, 4, t.tires);
    for (const u of [l, r]) {
      openRail(mass, point(u, 0.09), point(u, depth - 0.08), y + 0.11, y + 1.19, 1, t.tires);
    }
  }
}

// The terrace rail turns down Duke. Keep the deck, poles and sagging
// light strand on the roof side of the two parapets.
function terrace(mass, glass, f, split, y) {
  const { band, point, length: w } = f;
  const l = split + 0.12, r = w - 0.27;
  band(split, w, y, y + 0.14, 0.09, t.slate, -6.6);
  band(split, r, y + 0.14, y + 0.18, -0.14, t.precast, -6.44);
  const access = face(mass, point(split), point(split, -6.28));
  lights(glass, access, 1.38, 4.98, y + 0.19, y + 2.26, 4, t.slate);
  for (const x of [2.28, 3.18, 4.08]) access.band(x - 0.036, x + 0.036, y + 0.18, y + 2.26, 0.103, t.slate);
  for (const x of [3.05, 3.31]) access.band(x - 0.026, x + 0.026, y + 1.05, y + 1.54, 0.15, t.silver, 0.09);
  access.band(1.24, 5.12, y + 2.26, y + 2.36, 0.33, t.slate);
  const sides = [point(l, -0.28), point(r, -0.28), point(r, -6.28), point(l, -6.28)];
  for (let i = 0; i < 3; i++) openRail(mass, sides[i], sides[i + 1], y + 0.18, y + 1.31, 4, t.slate);
  for (const x of [l, r]) band(x - 0.043, x + 0.043, y + 0.18, y + 2.77, -0.33, t.silver, -0.42);
  const x = i => l + (r - l) * i / 12;
  const h = i => y + 2.64 - 0.48 * Math.sin(Math.PI * i / 12);
  const wire = i => f.rect(x(i) - 0.013, x(i) + 0.013, -0.36, -0.39);
  // Loft both halves uphill from the lowest point of the cable.
  for (let i = 0; i < 12; i++) {
    const a = i < 6 ? i + 1 : i, b = i < 6 ? i : i + 1;
    mass.loft(wire(a), wire(b), h(a), h(b), t.slate);
    if (i) band(x(i) - 0.042, x(i) + 0.042, h(i) - 0.083, h(i), -0.33, t.lintel, -0.42);
  }
}

export function fusionEnd(mass, glass, bricks, decks, f, top) {
  const { band, point, panel, length: w } = f;
  const split = w * 0.54, base = top / 4, high = top + 2.72;
  const l = 2.82, r = split - 2.58;
  brickFace(bricks, point(0), point(w), base, t.masonry[4]);
  podium(glass, f, w, [[l, r], [split + 1.19, w - 1.31]]);
  balconies(mass, glass, f, split, w, top, 1.48);
  terrace(mass, glass, f, split, top);

  // Return the raised roof inside the narrow wing. The back of the
  // parapet and its membrane are also visible from the court.
  const roof = f.rect(0, split, 0, -7.14);
  mass.block(roof, { base: top, top: high - 0.39, tone: t.lintel, roof: t.roofs[1], edges: false });
  roofSheets(decks, roof, high - 0.37, 0);
  around(mass, roof, ({ band, length }) => {
    band(0, length, high - 0.39, high, 0, t.lintel, -0.21);
    band(-0.04, length + 0.04, high, high + 0.078, 0.044, t.slate, -0.25);
  });
  const step = (high - 1.24 - base) / 4;
  band(l, r, base, high - 1.24, 0.085, t.slate);
  const reveal = face(mass, point(l, 0.085), point(r, 0.085));
  for (let i = 0; i < 4; i++) {
    const y = base + i * step;
    glazing(glass, reveal, 0, r - l, y + 0.09, y + step - 0.49, i);
    panel(l, r, y + step - 0.26, y + step - 0.23, t.tires, 0.107);
  }
  const brow = base + 2 * step;
  for (const [a, b, start] of [[0, l, 1.86], [r, split, r]]) {
    band(a, b, base, high, 0.42, t.lintel);
    panel(a, b, base + step, base + step + 0.031, t.cornice, 0.43);
    band(start, b, brow, high - 0.78, 0.81, t.lintel, 0.42);
    panel(start, b, brow + step, brow + step + 0.031, t.cornice, 0.82);
  }
  band(l, r, high - 1.24, high, 0.42, t.lintel);
  band(1.86, split, brow - 0.43, brow, 0.81, t.lintel);
  band(1.86, split, high - 1.24, high - 0.78, 0.81, t.lintel);
  band(-0.03, split + 0.03, high, high + 0.078, 0.46, t.slate, 0.04);
}

// Continue around the corner for two Duke bays. The existing ground
// openings, string course and main entrance stay on their original grid.
export function fusionReturn(mass, glass, f, pitch, top) {
  const base = top / 4 + 0.04;
  podium(glass, f, 2 * pitch, [[0.89, pitch - 0.89], [pitch + 0.89, 2 * pitch - 0.89]]);
  f.band(0, pitch, base, top - 0.23, 0.11, t.lintel);
  const frame = face(mass, f.point(0, 0.11), f.point(pitch, 0.11));
  for (let i = 1; i < 4; i++) {
    const y = top * i / 4;
    glazing(glass, frame, 0.93, pitch - 0.93, y + 0.34, y + 2.91, i);
  }
  balconies(mass, glass, f, pitch, 2 * pitch, top, 1.22);
  f.band(pitch, 2 * pitch, top - 0.26, top + 0.35, 1.31, t.lintel, -0.27);
  f.band(pitch, 2 * pitch, top + 0.35, top + 0.42, 1.37, t.slate, -0.33);
}
