import { FRONTAGE } from '../materials.js';
import { around } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { cornice, lintel, precast, silver, sky, slate, windows, lancet } = FRONTAGE;

// The entrance canopy ties into the same cast face as the tower.
export const stairProjection = 0.87;
const reveal = 0.22;
const corner = 0.34;

// The broad middle transom bridges the meeting stile. Narrow lights
// flank it and an opaque blue-grey panel hides each landing edge.
function stairWindow(glass, f, l, r, sill, head, last) {
  const { band, panel, point } = f;
  const mid = (l + r) / 2;
  const rail = last ? head : sill + 2.12;
  panel(l, r, sill, head, slate, 0.036);
  for (const a of [l, mid]) {
    const b = a + (r - l) / 2;
    glass.panel(point(a + 0.04), point(b - 0.04), sill + 0.04, rail - 0.04, lancet, 0.058, sky);
  }
  const bar = y => {
    band(l, r, y - 0.04, y + 0.04, 0.134, slate, 0.032);
    band(l, r, y + 0.021, y + 0.04, 0.15, windows[3], 0.134);
  };
  bar(sill);
  band(mid - 0.04, mid + 0.04, sill, rail, 0.122, slate, 0.032);
  if (!last) {
    const cuts = [l, l + 0.39, r - 0.39, r];
    for (let j = 1; j < cuts.length; j++) {
      const a = cuts[j - 1], b = cuts[j];
      glass.panel(point(a + 0.026), point(b - 0.026), rail + 0.04, rail + 0.82, sky, 0.062, silver);
      if (j > 1) band(a - 0.026, a + 0.026, rail, rail + 0.86, 0.116, slate, 0.032);
    }
    bar(rail);
    bar(rail + 0.86);
    panel(l + 0.04, r - 0.04, rail + 0.9, head - 0.04, silver, 0.062, sky);
  }
}

// The wide top lights turn the corner just below the stone cornice.
// Carry each pale end pier past the dark perimeter frame.
function lantern(glass, { length: w, point, panel, band }, low, high) {
  const a = corner, b = w - a, pitch = (b - a) / 4, rail = high - 0.41;
  panel(a, b, low, high, slate, 0.036);
  for (let i = 0; i < 4; i++) {
    const l = a + i * pitch;
    const left = point(l + 0.038), right = point(l + pitch - 0.038);
    glass.panel(left, right, low + 0.058, rail - 0.035, windows[1], 0.06, sky);
    glass.panel(left, right, rail + 0.035, high - 0.052, sky, 0.071, silver);
    if (i) band(l - 0.038, l + 0.038, low, high, 0.139, slate, 0.031);
  }
  band(a, b, rail - 0.035, rail + 0.035, 0.16, slate, 0.032);
  for (const x of [a, b]) band(x - 0.044, x + 0.044, low, high, 0.147, slate);
  for (const y of [low, high]) band(a, b, y - 0.052, y + 0.052, 0.166, slate);
}

// A stone-framed vertical slot rises from the garage lobby, then
// widens into a glazed head above the two neighbouring balcony roofs.
export function bankStair(mass, glass, decks, f, x, base, rise, soffit, cap) {
  const footprint = d => f.rect(x - 2.67 - d, x + 2.67 + d, stairProjection + d, -5.4 - d);
  const shaft = footprint(0), neck = cap - 2.12, head = cap - 0.72;
  const levels = [base, base + rise, base + 2 * rise, base + 3 * rise, neck];
  mass.block(shaft, { base: soffit, top: head, tone: cornice, soffit: true });
  around(mass, shaft, (wall, i) => {
    const { length: w, band, point, panel } = wall;
    // Mitre the stone returns through the corners, sharing the same
    // pitched shoulder on all four faces above the canopy anchors.
    const wrap = (a, b, d) => [point(a === 0 ? -d : a, d), point(b === w ? w + d : b, d),
      point(b), point(a)];
    const stone = (a, b, y, h) =>
      mass.block(wrap(a, b, reveal), { base: y, top: h, tone: lintel, edges: false, soffit: true });
    const foot = wrap(0, w, 0.027);
    mass.loft(foot, foot, soffit, base - 0.24, precast, { soffit: true });
    mass.loft(foot, wrap(0, w, reveal), base - 0.24, base, lintel, { cap: true });

    // Return the dressed corner stones past the edge of the shaft.
    // Carry the joints at the stair transoms round onto both flanks.
    const l = w / 2 - 1.21, r = w - l;
    const joint = (a, b, y) => panel(a, b, y - 0.011, y + 0.011, cornice, reveal + 0.005);
    const pier = (a, b) => {
      // One backing per pier keeps the landing joints as shallow
      // as the rest of the stonework when viewed from below.
      stone(a, b, base, neck);
      const left = a === 0 ? -reveal : a, right = b === w ? w + reveal : b;
      for (const u of [corner, w - corner]) {
        if (u > a && u < b) panel(u - 0.011, u + 0.011, base, neck, cornice, reveal + 0.005);
      }
      for (let j = 1; j < levels.length; j++) {
        const y = levels[j - 1];
        if (j > 1) joint(left, right, y);
        for (const h of [1.06, 2.12, 2.98]) {
          if (y + h < levels[j] - 0.1) joint(left, right, y + h);
        }
      }
    };
    if (i === 0) {
      pier(0, l);
      pier(r, w);
      for (let j = 1; j < levels.length; j++) {
        stairWindow(glass, wall, l, r, levels[j - 1], levels[j], levels[j] === neck);
      }
      for (const t of [l, r]) {
        band(t - 0.047, t + 0.047, base, neck, 0.153, slate, 0.028);
        band(t - 0.021, t + 0.021, base, neck, 0.17, windows[2], 0.153);
      }
      band(l - 0.06, r + 0.06, base - 0.09, base, 0.257, precast);
    } else pier(0, w);
    stone(0, corner, neck, head);
    stone(w - corner, w, neck, head);
    lantern(glass, wall, neck, head);
  });

  // A continuous sloping sill separates the lantern from the narrow
  // stair slot, with a thin drip casting shade across the glass.
  mass.loft(footprint(0.268), footprint(0.268), neck - 0.178, neck - 0.145, cornice, { soffit: true });
  mass.loft(footprint(0.303), footprint(0.303), neck - 0.145, neck - 0.046, lintel, { soffit: true });
  mass.loft(footprint(0.303), footprint(0.212), neck - 0.046, neck, precast, { cap: true });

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
