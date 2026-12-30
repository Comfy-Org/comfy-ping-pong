import { FRONTAGE as t } from '../materials.js';
import { balconyGuard } from './ChurchLoggias.js';
import { slidingDoor } from './ChurchStreet.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';
import { brickFace, face, lights } from './StreetFront.js';

// Carry the Church walk between the lamp piers to the Bute-end doors.
// Hide the shell cut inside the jambs, with the sliders above set back
// on the same line as the doors.
export function sideEntry(mass, glass, f) {
  const { length: w, panel, band, point } = f;
  const depth = 0.78, l = 0.52, r = w - l, mid = w / 2;
  const back = face(mass, point(0, -depth), point(w, -depth));
  back.panel(l, r, 0, 13.63, t.recess, 0.031);
  band(l, r, 0, 0.028, 0.03, t.precast, -depth);
  back.band(mid - 1, mid + 1, 0.028, 0.054, 0.24, t.silver);
  lights(glass, back, mid - 1, mid + 1, 0.054, 2.91, 2, t.silver);
  doors(back, mid, 1, t.silver);
  for (const [a, b] of [[l, mid - 1], [mid + 1, r]]) {
    lights(glass, back, a, b, 0.32, 2.91, 1, t.silver, 1);
    back.band(a, b, 0.028, 0.32, 0.12, t.slate);
    back.band(a, b, 0.29, 0.36, 0.16, t.silver);
    back.band(a, b, 2.42, 2.505, 0.141, t.silver);
  }
  for (const x of [mid - 1, mid, mid + 1]) {
    back.band(x - 0.036, x + 0.036, 2.505, 2.91, 0.12, t.silver);
  }
  back.band(l, r, 2.91, 3.15, 0.14, t.slate);
  for (const x of [0, r]) {
    band(x, x + l, 0, 3.15, 0.21, t.slate, -depth);
    band(x + 0.16, x + 0.36, 1.49, 2.44, 0.279, t.tires);
    panel(x + 0.19, x + 0.33, 1.55, 2.38, t.silver, 0.29, t.lintel);
    band(x, x + l, 3.71, 13.63, 1.23, t.windows[1], -depth);
    const jamb = x === 0 ? face(mass, point(l, 1.23), point(l, -depth))
      : face(mass, point(r, -depth), point(r, 1.23));
    for (const y of [5.74, 7.03, 9.12, 10.41, 12.5]) {
      panel(x, x + l, y, y + 0.029, t.slate, 1.24);
      jamb.panel(0, jamb.length, y, y + 0.029, t.slate, 0.01);
    }
  }
  // Repeat the folded lip and paired soffit lights of the corner canopy.
  band(-0.14, w + 0.14, 3.15, 3.63, 1.98, t.slate, -depth);
  band(-0.18, w + 0.18, 3.63, 3.71, 2.02, t.tires, -depth);
  band(-0.14, w + 0.14, 3.09, 3.15, 1.84, t.cornice, 1.69);
  for (const x of [mid - 1, mid + 1]) {
    band(x - 0.13, x + 0.13, 3.11, 3.15, 1.28, t.silver, 0.79);
    band(x - 0.09, x + 0.09, 3.09, 3.11, 1.23, t.shop, 0.84);
  }
  // The first slab rests on the canopy. Match the black mesh and
  // exposed centre posts on the other Church Street balconies.
  for (const [i, y] of [3.77, 7.15, 10.53].entries()) {
    band(l, r, i ? y - 0.21 : 3.71, y, 1.2, t.cornice, -depth);
    if (i) band(l, r, y - 0.155, y - 0.035, 1.21, t.slate, 1.16);
    lights(glass, back, w * 0.26, w * 0.74, y + 0.09, y + 2.65, 2, t.silver);
    back.panel(w * 0.26, w * 0.74, y + 1.93, y + 2, t.silver, 0.102);
    slidingDoor(back, y);
    balconyGuard(mass, f, l + 0.05, r - 0.05, y, 1.09);
  }
  band(0, w, 13.63, 14.84, 1.23, t.windows[1], -1.18);
  band(0, w, 14.84, 14.96, 1.3, t.slate, -1.24);
  return [point(l - 0.06), point(l - 0.06, -depth), point(r + 0.06, -depth), point(r + 0.06)];
}

// Pale brick continues through the second storey. The single lights
// nearest the corner sit one fold behind the paired Church windows.
function towerWindows(glass, f, pair, side) {
  const { length: w, band, panel } = f;
  const half = pair ? 0.91 : 0.555;
  const l = w / 2 - half, r = w / 2 + half;
  for (const y of [0.84, 4.29, 7.67, 11.05]) {
    const high = y + 2.03;
    lights(glass, f, l, r, y, high, pair ? 2 : 1, t.lintel);
    panel(l, r, high - 0.68, high - 0.616, t.lintel, 0.1);
    band(l - 0.06, r + 0.06, y - 0.07, y, 0.123, t.lintel);
    if (y < 7) band(l - 0.12, r + 0.12, high, high + 0.17, 0.14, t.lintel);
  }
  for (const y of [7.6, 9.73, 10.37, 10.98, 13.11, 13.78]) {
    panel(0, w, y, y + 0.024, t.silver, 0.018);
  }
  for (const x of [l, r, side ? r + 0.66 : l / 2]) {
    panel(x - 0.012, x + 0.012, 7.04, 14.92, t.silver, 0.017);
  }
}

// The mapped corner is oblique. Intersect each offset pair at the
// bisector so brick, sheet panels and the folded cap all turn together.
export function buteTower(mass, brick, glass, decks, church, bute) {
  const w = church.length, b = bute.length;
  const [x, z] = church.point(w);
  const [u, v] = church.point(w + 1);
  const [p, q] = bute.point(1);
  const mitre = ((u - x) * (q - z) - (v - z) * (p - x)) /
    (1 + (u - x) * (p - x) + (v - z) * (q - z));
  const fold = w * 0.56;
  const inner = [bute.point(b, -0.58), church.point(w - mitre * 0.58, -0.58), church.point(0, -0.58)];
  const rim = d => [church.point(0, d + 0.22), church.point(fold, d + 0.22),
    church.point(fold, d), church.point(w + mitre * d, d), bute.point(b, d)];
  const strip = (base, top, d, tone) => {
    const edge = rim(d);
    mass.block([...edge, ...inner],
      { base, top, tone, edges: false, soffit: true });
    return edge;
  };
  const walls = strip(0, 6.93, 0.045, t.masonry[4]);
  for (const i of [0, 2, 3]) {
    brickFace(brick, walls[i], walls[i + 1], 6.93, t.masonry[4], 0, { offset: i === 2 ? fold : 0 });
    towerWindows(glass, face(mass, walls[i], walls[i + 1]), i === 0, i === 3);
  }
  strip(6.93, 7.04, 0.147, t.lintel);
  strip(7.04, 14.92, 0.045, t.paint[3]);
  strip(14.92, 15, 0.86, t.tires);
  strip(15, 15.64, 0.81, t.slate);
  strip(15.64, 15.74, 0.88, t.tires);
  church.band(0, 0.29, 3.71, 14.92, 1.03, t.slate);
  bute.band(b - 0.41, b, 0, 3.59, 0.24, t.slate);
  bute.band(b - 0.41, b, 3.59, 14.92, 0.81, t.slate);
  // Return the cap around a shallow raised membrane behind the two faces.
  const deck = [church.point(0), church.point(w), bute.point(b), church.point(0, -5.73)];
  mass.block(deck, { base: 13.87, top: 15.16, tone: t.paint[1], roof: t.roofs[1], edges: false });
  roofSheets(decks, deck, 15.18, 0);
  for (const i of [2, 3]) {
    const rear = face(mass, deck[i], deck[(i + 1) % 4]);
    rear.band(0, rear.length, 15.16, 15.6, 0, t.paint[1], -0.28);
    rear.band(-0.055, rear.length + 0.055, 15.6, 15.71, 0.056, t.slate, -0.35);
  }
}
