import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { fanlight, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// The three narrow lots have very different shop lines. Keep the mapped
// corners, folding the ground floor in under the original upper walls.
const row = new Map([
  [407401748, { edge: 5, head: 3.56, finish: t.slate, brick: t.masonry[2], shop: timber }],
  [407401733, { edge: 5, head: 3.16, finish: t.cornice, brick: t.masonry[0], shop: marquee }],
  [407403303, { edge: 2, head: 3.38, finish: t.precast, brick: t.brick[2], shop: corner }],
]);

function entry(f, trim) {
  const x = f.length / 2;
  f.band(x - 0.56, x + 0.56, 0.03, 2.51, 0.105, trim);
  f.panel(x - 0.46, x + 0.46, 0.24, 2.39, t.recess, 0.13, t.sky);
  f.band(x - 0.42, x - 0.38, 0.89, 1.48, 0.2, t.shop, 0.12);
}

function timber(mass, glass, f, inset) {
  const w = f.length;
  const [, door, windowReturn, display, , shop] = inset([[0.48, 0], [0.48, -1.08], [1.96, -1.08],
    [1.96, -0.24], [4.97, -0.24], [5.14, -0.56], [w - 0.41, -0.56], [w - 0.41, 0]]);
  const planks = (wall, y, count, depth) => {
    const tones = [t.brick[2], t.shop, t.stone, t.brick[0], t.cornice];
    for (let i = 0; i < count; i++) {
      const base = y + i * 0.16;
      wall.band(0, wall.length, base, base + 0.151, depth, tones[i % tones.length]);
    }
  };
  planks(f, 3.56, 6, 0.22);
  lights(glass, windowReturn, 0, windowReturn.length, 0.68, 2.74, 1, t.bronze);
  planks(display, 0.05, 4, 0.235);
  lights(glass, display, 0, display.length, 0.68, 2.74, 4, t.bronze);
  lights(glass, shop, 0, shop.length, 0.08, 2.74, 3, t.recess);
  entry(shop, t.bronze);
  const x = door.length / 2;
  door.band(x - 0.53, x + 0.53, 0.04, 2.48, 0.08, t.bronze);
  roundel(mass, door, x, 1.83, 0.39, 0.11, t.shop);
  door.panel(x - 0.48, x + 0.48, 0.1, 1.83, t.bronze, 0.128);
  fanlight(mass, door, x, 1.83, 0.39, t.recess);
  for (const s of [x - 0.22, x + 0.22]) door.panel(s - 0.17, s + 0.17, 0.23, 1.71, t.recess, 0.144);
  for (const s of [w * 0.27, w * 0.73]) {
    sash(glass, f, s, 1.55, 5.48, 7.94, 2);
    f.band(s - 1, s + 1, 5.31, 5.49, 0.21, t.cornice);
  }
}

function marquee(mass, glass, f, inset) {
  const w = f.length, x = w / 2, red = t.awnings[0];
  const [left, door, right] = inset([[x - 2, 0], [x - 0.79, -2.06],
    [x + 0.79, -2.06], [x + 2, 0]]);
  for (const cheek of [left, right]) {
    cheek.panel(0, cheek.length, 0.04, 0.48, t.cornice, 0.03);
    cheek.panel(0, cheek.length, 0.48, 3.16, t.stationBrick, 0.024, red);
  }
  door.panel(0, door.length, 0.05, 3.16, t.stationBrick, 0.025);
  entry(door, t.shop);
  roundel(mass, door, 0.79, 1.82, 0.41, 0.151, red);
  door.panel(0.38, 1.2, 0.45, 1.82, t.stationBrick, 0.16, red);
  for (const a of [0, x + 2]) {
    const b = a + x - 2;
    f.band(a, b, 0.03, 3.16, 0.04, t.lintel);
    f.panel(a + 0.22, b - 0.22, 0.48, 3.04, t.stationBrick, 0.07, red);
    f.band(a, b, 0.04, 0.48, 0.12, t.cornice);
  }
  // Stagger the joints across the pale facing and lift the central
  // parapet above the two shoulders.
  const crown = 13.56;
  f.band(x - 2.16, x + 2.16, 12.56, crown, 0.08, t.lintel, -0.41);
  for (let i = 0; i < 15; i++) {
    const y = 3.16 + i * 0.635;
    for (let a = i % 2 ? -w / 10 : 0; a < w - 0.01; a += w / 5) {
      f.panel(Math.max(0, a), Math.min(w, a + w / 5 - 0.022), y, y + 0.614, t.lintel, 0.018);
    }
  }
  for (const y of [5.13, 8.93]) {
    for (const s of [x - 2.29, x, x + 2.29]) {
      lights(glass, f, s - 0.88, s + 0.88, y, y + 2.52, 2, t.bronze, 3);
      f.band(s - 0.96, s + 0.96, y - 0.16, y, 0.22, t.precast);
      f.panel(s - 0.88, s + 0.88, y + 1.91, y + 2, t.bronze, 0.092);
    }
  }
  f.band(0, w, 12.04, 12.23, 0.26, t.precast);
  f.band(x - 2.25, x + 2.25, crown, crown + 0.13, 0.19, t.cornice, -0.52);
  f.band(x - 2.22, x + 2.22, 3.09, 3.18, 1.92, t.bronze);
  f.band(x - 2.19, x + 2.19, 3.18, 3.86, 1.89, red);
  const section = r => f.rect(x - r, x + r, 1.89, 0);
  const radius = i => 0.37 + 1.82 * Math.acos(i / 4 - 1) / Math.PI;
  for (let i = 0; i < 8; i++) {
    mass.loft(section(radius(i)), section(radius(i + 1)),
      3.86 + i * 0.075, 3.86 + (i + 1) * 0.075, red, { cap: i === 7 });
  }
}

function corner(mass, glass, f, inset) {
  const w = f.length;
  const [display, fold, door, side, bay] = inset([[0.2, 0], [1.72, 0], [2.76, -1.66],
    [4.62, -1.66], [4.62, -0.1], [w - 0.21, -0.1], [w - 0.21, 0]]);
  for (const wall of [display, fold, door]) {
    lights(glass, wall, 0, wall.length, 0.15, 3.38, wall === door ? 3 : 1, t.silver);
    wall.band(0, wall.length, 2.49, 2.57, 0.092, t.silver);
  }
  entry(door, t.silver);
  side.panel(0, side.length, 0.04, 3.38, t.masonry[2], 0.025);
  side.panel(0.06, side.length, 0.88, 2.21, t.recess, 0.05, t.sky);
  bay.band(0, bay.length, 0.04, 3.38, 0.12, t.masonry[2]);
  bay.panel(0.08, bay.length - 0.08, 0.88, 2.21, t.recess, 0.16, t.sky);
  for (const y of [0.82, 2.21]) bay.band(0, bay.length, y, y + 0.11, 0.26, t.lintel);
  f.band(0, w, 3.32, 3.61, 2.14, t.silver);
  f.band(0, w, 3.61, 3.68, 2.17, t.slate);
  const a = w / 2 - 1.84;
  lights(glass, f, a, w - a, 5.14, 7.37, 2, t.bronze);
  f.band(a - 0.13, w - a + 0.13, 4.92, 5.14, 0.27, t.lintel);
}

// Leave long stretches of running bond between the service entries and
// groups of upstairs windows. Only the two sides facing the lane open up.
function laneWall(glass, f, floors) {
  const w = f.length;
  for (const x of [2.2, w - 2.2]) {
    f.band(x - 0.68, x + 0.68, 0.04, 2.68, 0.06, t.recess);
    f.panel(x - 0.57, x + 0.57, 0.12, 2.53, t.roofs[1], 0.087);
    f.band(x - 0.82, x + 0.82, 2.68, 2.93, 0.17, t.cornice);
  }
  const bays = Math.floor(w / 6);
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * w / bays;
    for (let j = 0; j < floors; j++) {
      const y = 5 + j * 3.8;
      for (const dx of [-0.68, 0.68]) sash(glass, f, x + dx, 0.92, y, y + 2.18, i + j);
      f.band(x - 1.36, x + 1.36, y - 0.15, y, 0.17, t.cornice);
      f.band(x - 1.32, x + 1.32, y + 2.28, y + 2.5, 0.086, t.stone);
    }
  }
}

export function collegeShops(mass, bricks, decks, { id, ring, top }, glass) {
  const spec = row.get(id);
  if (!spec) return false;
  const { edge, head, finish, brick, shop } = spec;
  const f = face(mass, ring[edge], ring[(edge + 1) % ring.length]);
  const inset = profile => {
    const points = profile.map(([s, d]) => f.point(s, d));
    const outline = [...ring.slice(0, edge + 1), ...points, ...ring.slice(edge + 1)];
    mass.block(outline, { top: head, tone: t.recess, edges: false });
    return points.slice(1).map((p, i) => face(mass, points[i], p));
  };
  shop(mass, glass, f, inset);
  mass.block(ring, { base: head, top, tone: finish, roof: t.roofs[1], soffit: true, edges: false });
  roofSheets(decks, ring, top + 0.024, edge);
  around(mass, ring, (wall, i) => {
    const w = wall.length;
    if (w < 0.4) return;
    if (i !== edge) {
      brickFace(bricks, wall.point(0), wall.point(w), top + 0.26, brick, 0, { scale: 1 });
      wall.band(0, w, 0, 0.39, 0.052, t.cornice);
      if (shop === timber && i === 2) laneWall(glass, wall, 1);
      if (shop === marquee && i === 4) laneWall(glass, wall, 2);
    }
    const lip = i === edge ? 0.56 : 0.26;
    if (i === edge && shop === marquee) {
      for (const a of [0, w / 2 + 2.16]) {
        const end = a + w / 2 - 2.16;
        wall.band(a, end, top, top + lip, 0, t.lintel, -0.24);
        wall.band(a, end, top + lip, top + lip + 0.1, 0.19, t.cornice, -0.31);
      }
      return;
    }
    wall.band(0, w, top, top + lip, 0, i === edge ? finish : brick, -0.24);
    wall.band(0, w, top + lip, top + lip + 0.1, i === edge ? 0.19 : 0.065, t.cornice, -0.31);
  });
  // A stair head on the deep central lot and low roof monitors behind
  // the two shorter fronts. Keep the rear step in the mapped party wall.
  if (shop === marquee) {
    const stair = f.rect(0.42, 3.48, -21, -27);
    mass.block(stair, { base: top, top: top + 2.64, tone: brick });
    around(mass, stair, wall => brickFace(bricks, wall.point(0), wall.point(wall.length), top + 2.64, brick, top));
    f.band(0.25, 3.65, top + 2.64, top + 2.82, -20.83, t.cornice, -27.17);
  } else {
    for (const d of [-9, -15]) {
      f.band(1.98, 4.36, top, top + 0.41, d, t.slate, d - 3.4);
      mass.loft(f.rect(1.88, 4.46, d, d - 3.4), f.rect(2.93, 3.41, d, d - 3.4),
        top + 0.41, top + 1.05, t.silver, { cap: true });
    }
  }
  return true;
}
