import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { studioBeds } from './WestCivic.js';
import { brickFace, face, lights } from './StreetFront.js';

const darkBrick = t.windows[3];

// The original studio on Duke has a broad, low concrete hood. Its
// pyramidal light sits on the hood, below the high slits in the hall.
function rooflight(mass, { rect, band }, x) {
  const rim = 4.07, peak = 5.76;
  band(x - 4.62, x + 4.62, 3.88, rim, 3.12, t.slate, 0.19);
  const apex = rect(x - 0.08, x + 0.08, 1.74, 1.58);
  mass.loft(rect(x - 4.53, x + 4.53, 3.05, 0.27), apex, rim, peak, t.sky, { cap: true });
  // Inclined standing seams converge on the ridge cap.
  for (let j = -4; j <= 4; j++) {
    const u = x + j * 1.13;
    mass.loft(rect(u - 0.036, u + 0.036, 3.08, 2.99), apex, rim, peak, j % 4 ? t.silver : t.slate);
  }
  band(x - 0.13, x + 0.13, peak, peak + 0.05, 1.78, t.slate, 1.54);
}

// Deep reveals on the pale wall, with two lights on the outside
// and a closer group of four towards the courtyard.
function clerestory({ band, panel, length: w }, h, slots) {
  let start = 0;
  for (const x of slots) {
    band(start, x - 0.15, 3.93, h, 0.19, t.lintel);
    band(x - 0.15, x + 0.15, 3.93, 4.51, 0.19, t.lintel);
    band(x - 0.15, x + 0.15, 5.85, h, 0.19, t.lintel);
    panel(x - 0.15, x + 0.15, 4.51, 5.85, t.tires, 0.039, t.glass);
    start = x + 0.15;
  }
  band(start, w, 3.93, h, 0.19, t.lintel);
  for (let i = 1; i < w / 1.22; i++) {
    const x = i * 1.22;
    if (slots.every(u => Math.abs(x - u) > 0.19)) panel(x - 0.01, x + 0.01, 3.93, h, t.precast, 0.199);
  }
  band(0, w, h, h + 0.08, 0.23, t.silver, -0.12);
}

function hood({ panel, band }, l, r, depth) {
  band(l, r, 3.09, 3.19, depth - 0.055, t.cornice);
  band(l, r, 3.19, 3.86, depth, t.lintel);
  band(l, r, 3.86, 3.93, depth + 0.035, t.paint[0]);
  const n = Math.ceil((r - l) / 3.8);
  for (let j = 0; j < n; j++) {
    const x = l + (r - l) * (j + 0.5) / n;
    const light = depth * 0.63;
    band(x - 0.16, x + 0.16, 3.055, 3.09, light + 0.16, t.slate, light - 0.16);
    band(x - 0.12, x + 0.12, 3.04, 3.055, light + 0.12, t.shop, light - 0.12);
    panel(x - 0.012, x + 0.012, 3.19, 3.86, t.precast, depth + 0.009);
  }
}

function storefront(glass, f, l, r, entrance = false) {
  const { band, panel } = f;
  const n = entrance ? 4 : Math.round((r - l) / 1.38);
  const pitch = (r - l) / n;
  lights(glass, f, l, r, entrance ? 0.06 : 0.37, 3.08, n, t.tires);
  for (let i = 1; i < n; i++) {
    const x = l + i * pitch;
    band(x - 0.034, x + 0.034, entrance ? 0.06 : 0.37, 3.09, 0.121, t.slate);
  }
  panel(l, r, 2.35, 2.43, t.slate, 0.129);
  if (entrance) doors(f, (l + r) / 2, pitch, t.slate, 2.35);
  else band(l, r, 0.23, 0.37, 0.163, t.precast);
}

// Edges run from the short north return around the street front
// and into the cut between the two studios. Keep the piers against
// the wall and carry only the overhead slab out over the pavement.
export function originalStudio(mass, glass, bricks, f, i, h) {
  const { band, panel, length: w } = f;
  const street = i === 9, court = i === 10;
  panel(0, w, 0, 3.09, t.cornice, 0.026, t.recess);
  if (i === 11) {
    // The darker glazed link closes the far end of the court.
    band(0, w, 3.09, 3.32, 1.51, t.silver);
    brickFace(bricks, f.point(0), f.point(w), h, darkBrick, 3.32);
    for (let j = 1; j < 6; j++) {
      const x = w * j / 6;
      panel(x - 0.018, x + 0.018, 3.32, h, t.tires, 0.037);
    }
    band(0, w, h, h + 0.08, 0.18, t.silver);
    storefront(glass, f, 0.08, w / 2 - 0.09, true);
    storefront(glass, f, w / 2 + 0.09, w - 0.08);
    return;
  }
  if (street) {
    hood(f, -1.24, w + 1.24, 3.36);
    clerestory(f, h, [5.4, 6.62, 18.9, 20.42, 21.94, 23.46]);
    rooflight(mass, f, 12.73);
    studioBeds(mass, f, [[0.38, 5.88], [11.22, w - 0.55]], 0.87);
    storefront(glass, f, 0.42, 6.18);
    storefront(glass, f, 6.56, 10.56, true);
    band(10.56, 16.79, 0.1, 3.09, 0.16, t.paint[0]);
    for (let j = 1; j < 8; j++) {
      const x = 10.56 + j * 6.23 / 8;
      panel(x - 0.012, x + 0.012, 0.1, 3.09, t.precast, 0.172);
    }
    storefront(glass, f, 17.19, w - 0.42);
    for (const x of [0.21, 6.37, 16.99, w - 0.21]) band(x - 0.21, x + 0.21, 0, 3.09, 0.23, t.lintel);
  } else {
    hood(f, -0.025, w + 0.025, 1.24);
    clerestory(f, h, court ? [2.2, 3.72, 5.24] : []);
    const bays = court ? 3 : 1;
    for (let j = 0; j < bays; j++) {
      const x = j * w / bays;
      band(x, x + 0.34, 0, 3.09, 0.21, t.lintel);
      storefront(glass, f, x + 0.34, x + w / bays - 0.13);
    }
    band(w - 0.13, w, 0, 3.09, 0.21, t.lintel);
  }
}

// Dark brick piers interrupt the two horizontal runs of glazing on
// Duke. Leave the projecting pale belts continuous in front of them.
export function studioPiers(bricks, { band, point, length: w }) {
  const bay = w / Math.round(w / 4.7);
  const span = w - 2.6 - 0.32;
  const pane = span / Math.round(span / 1.48);
  function pier(l, r, base, top, depth) {
    band(l, r, base, top, depth, t.slate);
    brickFace(bricks, point(l, depth), point(r, depth), top, darkBrick, base);
  }
  pier(0, bay / 2 - 1.73, 0.34, 3.21, 0.17);
  pier(bay, 2 * bay, 0.34, 3.21, 0.17);
  pier(3.5 * bay + 1.73, 4.5 * bay - 1.73, 0.34, 3.21, 0.17);
  pier(2.6 + pane, 2.6 + 5 * pane, 3.89, 6.64, 0.4);
  pier(2.6 + 10 * pane, 2.6 + 11 * pane, 3.89, 6.64, 0.4);
}

// At the garden end a taller brick bay wraps the corner. Cut the two
// curtain walls back to its jambs, using the last two bays of each run.
export function gardenTower(mass, bricks, glass, garden, side, top) {
  const corner = side.point(0);
  const a = garden.point(garden.length * 8 / 10), b = side.point(side.length * 2 / 9);
  const inner = a.map((v, i) => v + b[i] - corner[i]);
  const cap = top + 1.35;
  mass.block([a, corner, b, inner], { base: top, top: cap, tone: t.recess, roof: t.roofs[1] });
  for (const f of [face(mass, a, corner), face(mass, corner, b)]) {
    const { band, panel, point, length: w } = f;
    brickFace(bricks, point(0), point(w), cap, darkBrick);
    band(0, w, cap, cap + 0.09, 0.084, t.slate, -0.16);
    band(0, w, 0, 0.25, 0.095, t.slate);
    const x = w / 2;
    storefront(glass, f, x - 2.16, x + 2.16);
    band(x - 2.41, x + 2.41, 3.09, 3.26, 0.82, t.slate);
    band(x - 2.44, x + 2.44, 3.26, 3.32, 0.85, t.silver);
    lights(glass, f, x - 1.42, x + 1.42, 4.24, 7.08, 2, t.tires, 2);
    band(x - 1.53, x + 1.53, 4.13, 4.24, 0.34, t.slate);
    band(x - 1.53, x + 1.53, 7.08, 7.19, 0.34, t.slate);
    for (const u of [x - 1.47, x + 1.47]) band(u - 0.06, u + 0.06, 4.24, 7.08, 0.34, t.slate);
    panel(x - 0.044, x + 0.044, 4.24, 7.08, t.tires, 0.108);
  }
  return { garden: a, side: b };
}
