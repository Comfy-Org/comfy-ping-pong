import { FRONTAGE as t } from '../materials.js';
import { bar } from './NorthTrim.js';
import { brickFace, face, lights, sash } from './StreetFront.js';

// Opposite the deck the brick footway is barely a metre wide. Keep
// the stall risers, stone sills and even the pier bases inside the lot.
const depth = 0.38;
function display(mass, glass, wall, back, l, r, seed) {
  const { panel, band } = back;
  const pitch = (r - l) / 4;
  lights(glass, back, l, r, 0.49, 2.72, 4, t.bronze, seed);
  lights(glass, back, l, r, 2.72, 3.51, 4, t.bronze, seed + 2);
  band(l, r, 0.04, 0.44, 0.104, t.bronze);
  band(l, r, 2.66, 2.79, 0.162, t.bronze);
  wall.band(l, r, 0, 0.068, -0.018, t.stone, -depth);
  wall.band(l, r, 0.4, 0.49, -0.026, t.precast, -depth);
  for (let j = 0; j < 4; j++) {
    const a = l + j * pitch, b = a + pitch, mid = (a + b) / 2;
    panel(a + 0.081, b - 0.081, 0.122, 0.33, t.recess, 0.12);
    if (j) band(a - 0.036, a + 0.036, 0.49, 3.51, 0.143, t.bronze);
    // Small diamond panes above the uninterrupted lower glass.
    for (const y of [2.81, 3.435]) {
      bar(mass, back, a, 3.123, mid, y, 0.026, 0.117, t.bronze);
      bar(mass, back, b, 3.123, mid, y, 0.026, 0.117, t.bronze);
    }
  }
}

// Each double sash sits in a brick reveal, with a tapered stone key
// between the two halves of the header and a projecting drip sill.
function upperSash(mass, glass, wall, back, x, half, sill, head, seed) {
  const { band, rect } = wall;
  const l = x - half, r = x + half;
  sash(glass, back, x, half * 2, sill, head, seed);
  for (const s of [-1, 1]) {
    const u = x + s * half / 2;
    back.panel(u - 0.018, u + 0.018, sill + 0.05, head - 0.06, t.lintel, 0.118);
    const end = x + s * (half - 0.13);
    const bracket = d => rect(end - 0.086, end + 0.086, d, 0.014);
    mass.loft(bracket(0.069), bracket(0.171), sill - 0.355, sill - 0.125, t.cornice);
  }
  band(l - 0.123, r + 0.123, sill - 0.125, sill, 0.203, t.lintel, -depth);
  band(l - 0.09, r + 0.09, head, head + 0.173, 0.115, t.precast, -depth);
  const key = radius => rect(x - radius, x + radius, 0.176, 0.032);
  mass.loft(key(0.081), key(0.149), head - 0.063, head + 0.22, t.lintel, { cap: true });
}

// Three suspended awnings share the middle piers. The outer two
// pairs of displays stay open to the sky at the lane and crossing.
function awnings(mass, { rect, band }, pitch) {
  for (let i = 2; i < 5; i++) {
    const l = i * pitch + 0.12, r = (i + 1) * pitch - 0.12;
    band(l, r, 3.44, 3.54, 1.04, t.patina, -depth);
    band(l, r, 3.407, 3.561, 1.092, t.bronze, 1.032);
    for (const u of [l + 0.175, r - 0.175]) {
      const stay = d => rect(u - 0.023, u + 0.023, d, d - 0.061);
      mass.loft(stay(0.986), stay(0.198), 3.54, 4.201, t.bronze);
      band(u - 0.074, u + 0.074, 4.124, 4.274, 0.205, t.bronze);
    }
  }
}

export function displayWall(mass, bricks, glass, ring, top, tone) {
  const wall = face(mass, ring[3], ring[4]);
  const { point, band, length: w } = wall;
  const back = face(mass, point(0, -depth), point(w, -depth));
  const pitch = w / 7;
  const sill = 4.1 + (top - 4.1) * 0.19, head = 4.1 + (top - 4.1) * 0.76;
  // Keep the recessed openings clear of the lane and the crossing
  // at opposite ends. Leave the two original corner returns in place.
  const start = 1.32, end = w - 1.26, step = (end - start) / 13;
  const core = ring.slice();
  core.splice(4, 0, point(start), point(start, -depth), point(end, -depth), point(end));
  mass.block(core, { top: head, tone, edges: false });
  mass.block(ring, { base: head, top, tone, roof: t.roofs[1], edges: false, soffit: true });

  // Lay the two storeys independently so seven display bays can carry
  // thirteen upper openings without breaking the running bond.
  const skin = (l, r, base, high) =>
    brickFace(bricks, point(l), point(r), high, tone, base, { offset: l, rise: base });
  skin(0, start, 0, top);
  skin(end, w, 0, top);
  skin(start, end, head, top);
  const lay = (l, r, base, high) => {
    band(l, r, base, high, 0, tone, -depth);
    skin(l, r, base, high);
  };
  for (let i = 0; i < 7; i++) {
    const u = i * pitch;
    const l = i ? u + 0.32 : start, r = Math.min(u + pitch - 0.32, end);
    display(mass, glass, wall, back, l, r, i);
    if (!i) continue;
    lay(u - 0.32, l, 0, 3.51);
    band(u - 0.175, u + 0.175, 0.09, 3.51, 0.038, t.precast);
    band(u - 0.257, u + 0.257, 3.28, 3.51, 0.123, t.cornice);
  }
  lay(start, end, 3.51, sill);
  band(0, w, 3.51, 3.97, 0.24, t.precast, -depth);
  band(0, w, 3.97, 4.08, 0.34, t.lintel);
  awnings(mass, wall, pitch);

  let prev = start;
  for (let j = 0; j < 13; j++) {
    const x = start + (j + 0.5) * step, half = 0.89;
    lay(prev, x - half, sill, head);
    upperSash(mass, glass, wall, back, x, half, sill, head, j);
    prev = x + half;
  }
  lay(prev, end, sill, head);
}
