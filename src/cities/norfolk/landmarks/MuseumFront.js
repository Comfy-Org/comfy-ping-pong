import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { face, lights, sash } from './StreetFront.js';

// Thin white panel joints, paired casements and rows of small raised
// squares between floors, as on the NEON District exterior photograph.
function cladding({ panel }, left, right, count) {
  for (let i = 1; i < count; i++) {
    const x = left + (right - left) * i / count;
    panel(x - 0.013, x + 0.013, 3.34, 13.81, t.silver, 0.016);
  }
  for (const h of [6.68, 10.04, 13.4]) panel(left, right, h - 0.014, h + 0.014, t.silver, 0.017);
}

function casements(glass, wall, x, seed) {
  const { band, panel } = wall;
  for (let j = 0; j < 3; j++) {
    const y = 4.03 + 3.36 * j;
    sash(glass, wall, x, 1.73, y, y + 1.79, seed + j);
    band(x - 0.94, x + 0.94, y - 0.1, y - 0.04, 0.134, t.silver);
    for (const u of [x - 0.89, x + 0.89]) {
      panel(u - 0.036, u + 0.036, y - 0.04, y + 1.87, t.paint[0], 0.097);
    }
    if (j) for (let k = -1; k <= 1; k++) {
      const u = x + k * 0.52;
      band(u - 0.09, u + 0.09, y - 0.51, y - 0.33, 0.063, t.paint[0]);
    }
  }
}

// A new, unlettered arrangement of colour fields on the blank end
// panel. Keep the joints visible between the painted rectangles.
function colourField({ panel }, x) {
  const colours = [...t.studioPaint, t.wilsonBlue, t.rotundaGreen];
  for (const [u, v, w, h, colour] of [
    [-2, 2, 2, 1, 7], [0, 2, 1, 1, 2], [1, 1, 1, 2, 4],
    [-2, 1, 1, 1, 0], [-1, 0, 1, 2, 6], [0, 0, 1, 1, 3],
    [1, -1, 1, 1, 1], [-2, -2, 2, 1, 2], [0, -2, 1, 1, 5],
    [-1, -3, 1, 1, 3], [-2, -0.5, 0.5, 0.5, 4], [0, -3, 0.5, 0.5, 7],
  ]) {
    const l = x + u * 1.12, y = 8.4 + v * 1.12;
    panel(l + 0.018, l + w * 1.12 - 0.018, y + 0.018, y + h * 1.12 - 0.018, colours[colour], 0.028);
  }
}

export function boulevardEnd(mass, glass, wall) {
  const { length: w, band, point } = wall;
  const x = w / 2;
  // The parking core already ends on the lot line. Bring the gallery
  // skin and its glass forward together to avoid coincident surfaces.
  const front = face(mass, point(0, 0.064), point(w, 0.064));
  front.band(3.22, w - 3.22, 0, 3.12, 0, t.paint[0], -3);
  // Return the plinth at the glass and align the narrow reveals
  // with the ends of the two solid panels either side of the entry.
  for (const [a, b] of [[3.22, x - 2.6], [x + 2.6, w - 3.22]]) {
    front.band(a, b, 0, 0.21, 0.037, t.silver);
    for (let i = 1; i < 4; i++) {
      const u = a + (b - a) * i / 4;
      front.panel(u - 0.013, u + 0.013, 0.21, 3.12, t.cornice, 0.015);
    }
  }
  lights(glass, front, x - 2.6, x + 2.6, 0.035, 2.88, 4, t.slate);
  doors(front, x, 1.3, t.slate, 2.3);
  front.band(x - 2.6, x + 2.6, 2.3, 2.39, 0.143, t.slate);
  front.band(x - 2.84, x + 2.84, 2.88, 2.99, 0.47, t.silver);
  front.band(x - 2.84, x + 2.84, 2.84, 2.88, 0.47, t.slate, 0.39);
  front.band(x - 1.32, x + 1.32, 0, 0.034, 0.22, t.silver);
  for (const s of [-1, 1]) {
    const jamb = x + s * 2.62;
    front.band(jamb - 0.071, jamb + 0.071, 0.02, 2.88, 0.145, t.slate);
    const lamp = x + s * 3.14;
    front.band(lamp - 0.09, lamp + 0.09, 1.7, 2.16, 0.13, t.slate);
    front.panel(lamp - 0.067, lamp + 0.067, 1.79, 2.07, t.shop, 0.141);
    const pier = x + s * (x - 0.58);
    band(pier - 0.28, pier + 0.28, 0, 3.12, -0.21, t.paint[3], -0.88);
    casements(glass, wall, x + s * (x - 5.5), s + 4);
  }
  cladding(wall, 0, w, 12);
  colourField(wall, x);
  band(0, w, 3.12, 3.32, 0.025, t.silver, -0.11);
  band(0, w, 13.82, 13.97, 0.08, t.silver, -0.34);
  band(-0.08, w + 0.08, 13.97, 14.04, 0.115, t.lintel, -0.39);
}

// The first bay behind each red pier turns into the parking court.
// Keep the screen and service leaf behind the columns, on the core
// face. The exposed band carries the floor over the open edge.
export function parkingEdge(mass, wall, a, b, first) {
  const x = (a + b) / 2;
  wall.band(x - 0.34, x + 0.34, 0, 0.18, -0.17, t.cornice, -0.92);
  wall.band(x - 0.32, x + 0.32, 2.84, 3.12, -0.17, t.paint[3], -0.92);
  wall.band(x - 0.24, x + 0.24, 2.87, 3.12, -0.87, t.paint[1], -4.8);
  wall.band(a, b, 3.12, 3.32, 0.025, t.silver, -0.09);
  if (!first) return;
  const core = face(mass, wall.point(a, -4.8), wall.point(b, -4.8));
  const w = b - a;
  core.panel(0, w, 0, 3.12, t.paint[0], 0.024);
  core.panel(0.31, w - 2.21, 0.19, 2.56, t.slate, 0.048);
  for (let i = 0; i < 13; i++) {
    const y = 0.26 + i * 0.179;
    core.band(0.37, w - 2.27, y, y + 0.083, 0.122, t.paint[1], 0.046);
  }
  core.panel(w - 1.76, w - 0.43, 0.04, 2.47, t.slate, 0.05);
  core.panel(w - 1.69, w - 0.5, 0.08, 2.4, t.paint[1], 0.069);
  core.band(w - 0.72, w - 0.65, 0.89, 1.21, 0.156, t.slate, 0.066);
}

export function boulevardBay(glass, wall, a, b, index) {
  cladding(wall, a, b, 4);
  for (const side of [-1, 1]) casements(glass, wall, (a + b) / 2 + side * 1.91, index);
  wall.band(a, b, 13.97, 14.04, 0.115, t.lintel, -1.65);
}

// A full-height fin divides the two recessed balconies. Its bright
// returns change colour by floor. The slim downpipe stays outboard.
export function loggias(mass, glass, wall, a, b, index) {
  const { point, band, panel } = wall;
  const back = face(mass, point(a, -1.51), point(b, -1.51));
  const mid = (a + b) / 2, half = (b - a) / 2;
  const colours = [t.studioPaint[0], t.studioPaint[4], t.neonHouse];
  for (let j = 0; j < 3; j++) {
    const y = 3.32 + 3.36 * j;
    back.panel(0, b - a, y, y + 3.16, t.paint[0], 0.02);
    band(mid - 0.075, mid + 0.075, y, y + 3.16, -0.041, colours[(index + j) % 3], -1.51);
    band(a, b, y + 3.16, y + 3.36, 0.08, t.paint[0], -1.55);
    for (const l of [0.44, half + 0.44]) {
      lights(glass, back, l, l + half - 0.88, y + 0.05, y + 2.5, 3, t.lintel, j + index);
    }
    for (const h of [0.095, 1.04]) band(a, b, y + h, y + h + 0.053, 0.055, t.lintel, -0.019);
    for (let k = 1; k < 48; k++) {
      const u = a + k * (b - a) / 48;
      if (k % 12 === 0) band(u - 0.031, u + 0.031, y, y + 1.05, 0.067, t.lintel, -0.024);
      else panel(u - 0.015, u + 0.015, y + 0.13, y + 1.04, t.lintel, 0.024);
    }
  }
  band(mid - 0.052, mid + 0.052, 3.12, 13.91, 0.164, t.paint[3], 0.073);
  band(a, b, 13.4, 13.97, 0, t.exchangeStone, -1.55);
  band(a, b, 13.97, 14.04, 0.115, t.lintel, -1.65);
}
