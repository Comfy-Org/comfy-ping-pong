import { FRONTAGE as t } from '../materials.js';
import { bar } from './NorthTrim.js';
import { face, lights } from './StreetFront.js';

// Dimensions in the frame of the visitor centre's City Hall frontage.
// The stairs rise into the footprint, behind the existing through walk.
export const visitorHalf = 3.21, visitorToe = 0.22, visitorPost = 2.408;
const recess = 3.06, rise = 0.16, run = 0.32, floor = 6 * rise;
const landing = visitorToe - 5 * run;

// The paired leaves sit below a deep transom, flanked by full-height
// sidelights. The narrow centre mullions line up with the posts above.
function screen(glass, f) {
  const { band, panel } = f;
  const x = visitorHalf, door = 1.1, head = floor + 2.56;
  for (const [l, r] of [[0, x - door], [x - door, x + door], [x + door, 2 * x]]) {
    lights(glass, f, l, r, floor + 0.04, head, 2, t.silver);
    lights(glass, f, l, r, head + 0.1, 4.84, 2, t.silver, 2);
    band(l, r, floor, floor + 0.082, 0.153, t.silver);
    band(l, r, head, head + 0.1, 0.164, t.paint[0]);
    band(l, r, 4.19, 4.26, 0.128, t.silver);
  }
  band(x - door - 0.14, x + door + 0.14, head + 0.04, head + 0.23, 0.28, t.lintel);
  for (const s of [-1, 1]) {
    const jamb = x + s * door, leaf = x + s * door / 2;
    band(jamb - 0.078, jamb + 0.078, floor, 4.89, 0.205, t.paint[0]);
    const post = x + s * visitorPost;
    band(post - 0.094, post + 0.094, floor, 4.89, 0.241, t.lintel);
    band(leaf - 0.49, leaf + 0.49, floor + 0.22, floor + 0.32, 0.145, t.silver);
    band(leaf - 0.49, leaf + 0.49, floor + 0.94, floor + 1.02, 0.132, t.silver);
    const pull = x + s * 0.14;
    for (const h of [floor + 0.96, floor + 1.46]) {
      band(pull - 0.032, pull + 0.032, h, h + 0.044, 0.211, t.silver, 0.065);
    }
    band(pull - 0.024, pull + 0.024, floor + 0.91, floor + 1.54, 0.232, t.shop, 0.189);
  }
  panel(x - 0.039, x + 0.039, floor, head, t.silver, 0.154);
}

// A level return at each end of the raked rail. Each shoe bears on
// a tread, with the middle post a full three runs up the flight.
function handrail(mass, f, u) {
  const rail = face(mass, f.point(u, visitorToe), f.point(u, landing));
  const low = rise + 0.91, high = floor + 0.91;
  for (const i of [0, 3, 5]) {
    const x = i * run + 0.085, y = (i + 1) * rise;
    rail.band(x - 0.061, x + 0.061, y, y + 0.041, 0.062, t.silver, -0.062);
    rail.band(x - 0.023, x + 0.023, y, y + 0.91, 0.023, t.paint[0], -0.023);
  }
  bar(mass, rail, 0.085, low, rail.length + 0.085, high, 0.053, 0.027, t.paint[0]);
  rail.band(-0.21, 0.092, low - 0.026, low + 0.026, 0.027, t.paint[0], -0.027);
  rail.band(-0.21, -0.158, 0.24, low, 0.027, t.paint[0], -0.027);
  rail.band(-0.21, 0.085, 0.21, 0.262, 0.027, t.paint[0], -0.027);
  rail.band(rail.length + 0.074, rail.length + 0.41, high - 0.026, high + 0.026, 0.027, t.paint[0], -0.027);
}

// The display-side screen follows the rake, then turns level at the
// landing. Set the glass behind it so the rails read in silhouette.
function displayReturn(mass, glass, f, l) {
  const side = face(mass, f.point(l + 0.11, visitorToe), f.point(l + 0.11, -recess));
  const end = side.length - 0.14, slope = visitorToe - landing;
  lights(glass, side, 0.15, end, floor, 4.76, 3, t.silver, 2);
  side.band(0.15, end, floor - 0.11, floor, 0.124, t.lintel);
  side.band(0.15, end, 3.52, 3.62, 0.121, t.paint[0]);
  for (const i of [0, 2, 5, 7, 9]) {
    const x = i * run + 0.067, y = Math.min(floor, (i + 1) * rise);
    side.band(x - 0.031, x + 0.031, y, y + 1.024, 0.227, t.paint[0], 0.171);
  }
  for (let i = 0; i < 7; i++) {
    const h = 0.16 + i * 0.14;
    bar(mass, side, 0.067, rise + h, slope + 0.067, floor + h, 0.046, 0.222, t.paint[0]);
    side.band(slope + 0.056, end, floor + h - 0.023, floor + h + 0.023, 0.222, t.paint[0], 0.176);
  }
}

export function visitorShell(mass, glass, ring, top, tone) {
  const f = face(mass, ring[13], ring[0]);
  const { point, band, rect } = f, x = f.length / 2;
  const l = x - visitorHalf, r = x + visitorHalf;
  const opening = rect(l, r, 0, -recess);
  mass.block([...ring, opening[0], opening[3], opening[2], opening[1]], { top, tone, roof: t.roofs[1] });
  mass.block(opening, { base: 4.89, top, tone: t.paint[0], roof: t.roofs[1], soffit: true, edges: false });
  screen(glass, face(mass, point(l, -recess), point(r, -recess)));

  // Recessed ceiling, panelled returns and inset pairs of lights.
  band(l, r, 4.818, 4.89, 0.24, t.cornice, -recess);
  for (const u of [l, r - 0.11]) {
    band(u, u + 0.11, 0, 4.82, 0.16, t.paint[0], -recess);
    for (const d of [-0.93, -2.23]) {
      const mid = u < x ? l + 1.11 : r - 1.11;
      band(mid - 0.101, mid + 0.101, 4.782, 4.82, d + 0.104, t.silver, d - 0.104);
      band(mid - 0.073, mid + 0.073, 4.773, 4.784, d + 0.076, t.shop, d - 0.076);
    }
  }
  for (let i = 0; i < 6; i++) {
    const d = visitorToe - i * run, h = (i + 1) * rise;
    const back = i === 5 ? -recess : d - run;
    band(l + 0.11, r - 0.11, 0, h, d, t.cornice, back);
    band(l + 0.11, r - 0.11, h - 0.036, h, d + 0.021, t.lintel, d);
  }
  for (const u of [x - 2.58, x, x + 2.58]) handrail(mass, f, u);

  displayReturn(mass, glass, f, l);
  const cut = d => rect(r - 0.367, r - 0.11, d, landing - 0.16);
  band(r - 0.367, r - 0.11, 0, 0.68, visitorToe + 0.08, t.precast, landing - 0.16);
  mass.loft(cut(visitorToe + 0.08), cut(landing), 0.68, 1.59, t.lintel, { cap: true });
  band(r - 0.367, r - 0.11, floor, 1.59, landing - 0.16, t.lintel, -recess);
}
