import { FRONTAGE as t, leafTints } from '../materials.js';
import { openRail } from './FusionDuke.js';
import { slidingDoor } from './ChurchStreet.js';
import { brickFace, face, lights } from './StreetFront.js';

// The gold section midway along Church has a full-height window pier
// between two stacks of deep balconies. The bottom ones sit behind
// the garden bed, within the same reveal as the three above.
export const loggiaInset = 1.37;
const front = 0.42, brow = 13.54;
const decks = [0.27, 3.77, 7.15, 10.53];

function windowPier(mass, glass, f) {
  const { band, length: w, point } = f;
  const wall = face(mass, point(0, 0.16), point(w, 0.16));
  let base = 0.26;
  for (const [i, y] of decks.entries()) {
    const sill = i ? y + 0.52 : 0.58, head = y + 2.55;
    const half = i ? 0.89 : 1.21, l = w / 2 - half, r = w / 2 + half;
    band(0, w, base, sill, front, t.churchGold);
    for (const [a, b] of [[0, l], [r, w]]) band(a, b, sill, head, front, t.churchGold);
    lights(glass, wall, l, r, sill, head, 2, t.lintel, i);
    const rail = head - (i ? 0.92 : 0.49);
    wall.band(l, r, rail, rail + 0.067, 0.112, t.lintel);
    for (const x of [l, w / 2, r]) wall.band(x - 0.041, x + 0.041, sill, head, 0.136, t.lintel);
    band(l - 0.045, r + 0.045, sill - 0.077, sill, front + 0.052, t.lintel, 0.15);
    band(l, r, head - 0.055, head, front, t.lintel, 0.15);
    base = head;
  }
  band(0, w, base, brow, front, t.churchGold);
}

// Black mesh panels share one centre post. The post fixes to the slab
// face below the rail, with a short exposed tail in the street view.
function balconyGuard(mass, f, l, r, y) {
  const { point, band } = f;
  const middle = (l + r) / 2;
  openRail(mass, point(l, front), point(r, front), y, y + 1.09, 2, t.tires);
  const wire = [point(l, front + 0.009), point(r, front + 0.009)];
  for (let j = 1; j < 8; j++) {
    const h = y + 0.11 + j * 0.113;
    mass.loft(wire, wire, h, h + 0.012, t.tires);
  }
  band(middle - 0.047, middle + 0.047, y - 0.198, y + 1.08, front + 0.061, t.tires, front - 0.028);
  for (const x of [l, middle, r]) {
    band(x - 0.067, x + 0.067, y, y + 0.046, front + 0.064, t.slate, front - 0.12);
  }
}

function loggias(mass, glass, f) {
  const { band, length: w, point } = f;
  const back = face(mass, point(0, -loggiaInset), point(w, -loggiaInset));
  const l = 0.19, r = w - l;
  for (const [a, b] of [[0, l], [r, w]]) band(a, b, 0.26, brow, front, t.churchGold, -loggiaInset);
  back.panel(l, r, 0.26, brow, t.churchGold, 0.027);
  for (const [i, deck] of decks.entries()) {
    if (i) band(l, r, deck - 0.34, deck, front, t.churchGold, -loggiaInset);
    band(l, r, deck - 0.014, deck + 0.012, front - 0.016, t.cornice, -loggiaInset);
    lights(glass, back, w * 0.26, w * 0.74, deck + 0.09, deck + 2.68, 2, t.silver, i);
    slidingDoor(back, deck);
    back.band(w * 0.26, w * 0.74, deck + 1.98, deck + 2.045, 0.111, t.silver);
    balconyGuard(mass, f, l + 0.023, r - 0.023, deck);
  }
}

// Turn the brick screen out from the window pier, then run it along
// the outside of the existing hedge. The bed stops short of the walk.
function garden(mass, brick, { point, length: w }) {
  const outline = d => [
    point(w - 0.15 - d, front), point(w + 0.38 - d, 2.18 + d), point(2 * w, 2.18 + d),
    point(2 * w, 1.99 - d), point(w + 0.52 + d, 1.99 - d), point(w + 0.05 + d, front),
  ];
  const edge = outline(0);
  mass.block(edge, { top: 0.84, tone: t.masonry[4], edges: false });
  mass.block(outline(0.038), { base: 0.84, top: 0.926, tone: t.lintel, edges: false, soffit: true });
  for (let i = 0; i < 5; i++) {
    brickFace(brick, edge[i], edge[i + 1], 0.84, t.masonry[4], 0, { offset: i * 0.14 });
  }
  const bed = [point(-w, 2.18), edge[1], edge[0], point(-w, front)];
  mass.block(bed, { top: 0.035, tone: t.bronze, roof: t.bronze, edges: false });
  // Low sprays leave the ground-floor rails visible from the sidewalk.
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.56, d = 1.29 + 0.4 * Math.sin(i * 2.4);
    for (let j = 0; j < 8; j++) {
      const angle = i + j * 2.4, u = Math.cos(angle), v = Math.sin(angle);
      const cut = (r, half) => [-half, half].map(s => point(x + u * r - s * v, d + v * r + s * u));
      const h = 0.21 + 0.11 * Math.cos(i * 3 + j);
      const stem = cut(0.16, 0.064);
      mass.loft(cut(0.025, 0.031), stem, 0.03, h, leafTints[4]);
      mass.loft(stem, cut(0.29, 0.006), h, h + 0.087, leafTints[(j + i) % 4]);
    }
  }
}

export function goldBay(mass, brick, glass, f, open) {
  const { length: w, band, point } = f;
  const rear = open ? -loggiaInset : 0;
  band(0, w, 0, 0.26, front, t.paint[6], rear);
  brickFace(brick, point(0, front), point(w, front), 0.26, t.paint[6]);
  if (open) loggias(mass, glass, f);
  else {
    windowPier(mass, glass, f);
    garden(mass, brick, f);
  }

  // One deep charcoal fascia across all three bays, backed by a
  // setback pale parapet on the same line as the neighbouring siding.
  band(0, w, brow, 14.19, 1.07, t.slate, -loggiaInset);
  band(0, w, brow, brow + 0.064, 1.108, t.tires, 1.05);
  band(0, w, 14.19, 14.25, 1.114, t.paint[6], front);
  band(0, w, 14.19, 14.56, front, t.lintel, -1.19);
  band(0, w, 14.56, 14.665, front + 0.075, t.slate, -1.22);
}
