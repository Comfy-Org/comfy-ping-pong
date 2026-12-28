import { FRONTAGE as t } from '../materials.js';
import { balconyDoor } from './ChurchStreet.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';

// The Bute end has a single recessed balcony stack over the side door.
// Leave the approach level and hang the canopy from the two wall piers.
export function sideEntry(glass, f) {
  const { length: w, panel, band } = f;
  panel(0, w, 0, 13.63, t.recess, 0.031);
  lights(glass, f, w / 2 - 1, w / 2 + 1, 0.05, 2.91, 2, t.silver);
  doors(f, w / 2, 1, t.silver);
  for (const x of [0, w - 0.52]) {
    band(x, x + 0.52, 0, 3.19, 0.21, t.slate);
    band(x + 0.16, x + 0.36, 1.49, 2.44, 0.279, t.tires);
    panel(x + 0.19, x + 0.33, 1.55, 2.38, t.silver, 0.29, t.lintel);
    band(x, x + 0.52, 3.71, 13.63, 1.23, t.windows[1]);
    for (const y of [5.74, 7.03, 9.12, 10.41, 12.5]) {
      panel(x, x + 0.52, y, y + 0.029, t.slate, 1.24);
    }
  }
  band(-0.14, w + 0.14, 3.15, 3.63, 1.98, t.slate);
  band(-0.18, w + 0.18, 3.63, 3.71, 2.02, t.tires);
  for (const y of [3.77, 7.15, 10.53]) {
    lights(glass, f, w * 0.26, w * 0.74, y + 0.09, y + 2.65, 2, t.silver);
    panel(w * 0.26, w * 0.74, y + 1.93, y + 2, t.silver, 0.102);
    balconyDoor(f, y);
    balcony(f, w / 2, w - 1.23, y, 1.09);
  }
  band(0, w, 13.63, 14.84, 1.23, t.windows[1], -1.18);
  band(0, w, 14.84, 14.96, 1.3, t.slate, -1.24);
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
