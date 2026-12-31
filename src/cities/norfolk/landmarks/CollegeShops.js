import { laneWall } from './CollegeLane.js';
import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { fanlight, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// The three narrow lots have very different shop lines. Keep the mapped
// corners, folding the ground floor in under the original upper walls.
const row = new Map([
  [407401748, { edge: 5, lane: 2, head: 3.56, finish: t.slate, brick: t.masonry[2], shop: timber, upper: timberUpper }],
  [407401733, { edge: 5, lane: 4, head: 3.16, finish: t.cornice, brick: t.masonry[0], shop: marquee, upper: marqueeUpper }],
  [407403303, { edge: 2, head: 3.38, finish: t.precast, brick: t.brick[2], shop: corner, upper: cornerUpper }],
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
  for (const u of [0.08, 1.87, 4.92, w - 0.39]) {
    f.band(u, u + 0.25, 0, 3.56, 0.12, t.bronze, -0.25);
    f.band(u - 0.04, u + 0.29, 0, 0.32, 0.16, t.cornice, -0.26);
  }
  f.band(-0.03, w + 0.03, 4.52, 4.67, 0.33, t.bronze);
}

// The painted brick above the timber fascia turns back to each
// recessed sash. Carry the pale coping up over the centre panel.
function timberUpper(mass, glass, f, head, top, bricks) {
  const { band, point, length: w } = f;
  const depth = 0.32, back = face(mass, point(0, -depth), point(w, -depth));
  const skin = (a, b, low, high) => brickFace(bricks, point(a), point(b), high, t.slate, low,
    { rise: low, offset: w - b });
  const cuts = [];
  let start = 0;
  for (const x of [w * 0.27, w * 0.73]) {
    const l = x - 0.79, r = x + 0.79;
    cuts.push(point(l), back.point(l), back.point(r), point(r));
    skin(start, l, head, top);
    start = r;
    for (const [low, high] of [[head, 5.48], [7.94, top]]) {
      band(l, r, low, high, 0, t.slate, -depth);
      skin(l, r, low, high);
    }
    sash(glass, back, x, r - l, 5.48, 7.94, 2);
    band(l - 0.12, r + 0.12, 5.31, 5.48, 0.21, t.cornice, -depth);
    band(l - 0.1, r + 0.1, 7.94, 8.17, 0.11, t.precast, -depth);
    for (const u of [l, x, r]) back.band(u - 0.04, u + 0.04, 5.48, 7.94, 0.15, t.lintel);
  }
  skin(start, w, head, top);
  band(0, w, top - 0.84, top - 0.7, 0.23, t.cornice);
  for (let i = 0; i < 17; i++) {
    const x = (i + 0.5) * w / 17;
    band(x - 0.1, x + 0.1, top - 0.7, top - 0.43, 0.24, t.slate);
  }
  band(-0.04, w + 0.04, top - 0.43, top - 0.29, 0.34, t.precast);
  band(1.17, w - 1.17, top, top + 1.13, 0.23, t.slate, -0.47);
  brickFace(bricks, point(1.17, 0.23), point(w - 1.17, 0.23), top + 1.13, t.slate, top, { rise: top });
  band(1.09, w - 1.09, top + 1.13, top + 1.25, 0.32, t.cornice, -0.54);
  return cuts;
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
  // Lift the central parapet above the two shoulders.
  const crown = 13.56;
  f.band(x - 2.16, x + 2.16, 12.56, crown, 0.08, t.lintel, -0.41);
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

// The staggered facing stones stop at the window openings. Keep the
// joint pattern across the mullions and return the heads to the glass.
function marqueeUpper(mass, glass, f, head, top) {
  const { length: w, band, point } = f;
  const depth = 0.28, back = face(mass, point(0, -depth), point(w, -depth));
  const cuts = [], centres = [w / 2 - 2.29, w / 2, w / 2 + 2.29];
  for (const x of centres) {
    const a = x - 0.88, b = x + 0.88;
    cuts.push(point(a), back.point(a), back.point(b), point(b));
    let low = head;
    for (const y of [5.13, 8.93]) {
      band(a, b, low, y, 0, t.cornice, -depth);
      lights(glass, back, a, b, y, y + 2.52, 2, t.bronze, 3);
      band(a - 0.08, b + 0.08, y - 0.16, y, 0.22, t.precast, -depth);
      back.band(a, b, y + 1.91, y + 2, 0.115, t.bronze);
      back.band(x - 0.043, x + 0.043, y, y + 2.52, 0.136, t.bronze);
      low = y + 2.52;
    }
    band(a, b, low, top, 0, t.cornice, -depth);
  }
  // The two rows of four courses share the sash heights.
  for (let i = 0; i < 15; i++) {
    const y = head + i * 0.635;
    const window = (i >= 3 && i < 7) || (i >= 9 && i < 13);
    const panel = (l, r) => {
      if (r - l > 0.02) f.panel(l, r, y, y + 0.614, t.lintel, 0.026);
    };
    for (let a = i % 2 ? -w / 10 : 0; a < w - 0.01; a += w / 5) {
      let l = Math.max(0, a);
      const r = Math.min(w, a + w / 5 - 0.022);
      if (window) {
        for (const x of centres) {
          panel(l, Math.min(r, x - 0.88));
          l = Math.max(l, x + 0.88);
          if (l >= r) break;
        }
      }
      panel(l, r);
    }
  }
  return cuts;
}

// The College Place exterior photo shows a continuous folded display
// below a thin metal fascia. Keep the offset door on the existing axis.
function corner(mass, glass, f, inset) {
  const w = f.length;
  const [display, bevel, fold, door, side, bay] = inset([[0.2, 0], [1.31, 0],
    [1.94, -0.39], [2.76, -1.66], [4.62, -1.66], [4.62, -0.1], [w - 0.21, -0.1], [w - 0.21, 0]]);
  for (const wall of [display, bevel, fold, door]) {
    const { length, band } = wall;
    lights(glass, wall, 0, length, 0.15, 3.38, wall === door ? 3 : 1, t.silver);
    band(0, length, 0.03, 0.17, 0.11, t.slate);
    band(0, length, 2.49, 2.57, 0.11, t.silver);
    band(-0.034, 0.034, 0.08, 3.38, 0.124, t.silver);
  }
  entry(door, t.silver);
  for (const wall of [side, bay]) {
    const { length, band } = wall;
    band(0, length, 0.04, 3.38, 0.035, t.masonry[2]);
    lights(glass, wall, 0.08, length - 0.08, 0.82, 2.43, 1, t.bronze);
    for (const y of [0.74, 2.43]) band(-0.02, length + 0.045, y, y + 0.11, 0.19, t.lintel);
  }
  // Carry the soffit back to the heads of the recessed panes.
  f.band(0, w, 3.32, 3.57, 2.14, t.lintel, -1.67);
  f.band(0, w, 3.39, 3.61, 2.18, t.silver, 2.12);
  f.band(0, w, 3.61, 3.68, 2.19, t.slate);
  f.band(3.48, 3.9, 3.16, 3.32, -0.48, t.cornice, -0.9);
  f.band(3.51, 3.87, 3.11, 3.16, -0.51, t.lintel, -0.87);
  f.band(2.76, 4.62, 0, 0.02, 0.37, t.precast, -1.66);
}

function cornerUpper(mass, glass, f, head, top) {
  const { length: w, point, band } = f;
  const a = w / 2 - 1.84, b = w - a;
  const back = face(mass, point(a, -0.34), point(b, -0.34));
  band(a, b, head, 5.14, 0, t.precast, -0.34);
  band(a, b, 7.37, top, 0, t.precast, -0.34);
  lights(glass, back, 0, b - a, 5.14, 7.37, 2, t.bronze);
  back.band(1.8, 1.88, 5.14, 7.37, 0.14, t.bronze);
  band(a - 0.13, b + 0.13, 4.92, 5.14, 0.27, t.lintel, -0.34);
  band(a - 0.08, b + 0.08, 7.37, 7.49, 0.09, t.cornice, -0.34);
  return [point(a), point(a, -0.34), point(b, -0.34), point(b)];
}

// A glazed ridge on a flashed curb, with the standing seams following
// both pitches down to the long sides of the light.
function roofLight(mass, { rect, band }, top, d) {
  band(1.84, 4.5, top, top + 0.36, d + 0.08, t.slate, d - 3.48);
  const pitch = (a, b, rise, tone) => mass.loft(rect(1.91, 4.43, a, b), rect(3.09, 3.25, a, b),
    top + 0.36, top + rise, tone, { cap: true });
  pitch(d, d - 3.4, 1.08, t.windows[1]);
  for (let j = 0; j <= 5; j++) {
    const u = d - j * 0.68;
    pitch(u + 0.034, u - 0.034, 1.15, t.silver);
  }
  band(3.05, 3.29, top + 1.07, top + 1.17, d + 0.06, t.slate, d - 3.46);
}

export function collegeShops(mass, bricks, decks, { id, ring, top }, glass) {
  const spec = row.get(id);
  if (!spec) return false;
  const { edge, lane, head, finish, brick, shop } = spec;
  const f = face(mass, ring[edge], ring[(edge + 1) % ring.length]);
  const cuts = lane === undefined ? null : laneWall(mass, bricks, glass, ring, spec, top);
  const outline = (front, side) => ring.flatMap((p, i) => {
    if (i === edge) return [p, ...front];
    if (i === lane) return [p, ...side];
    return [p];
  });
  const inset = profile => {
    const points = profile.map(([s, d]) => f.point(s, d));
    mass.block(outline(points, cuts?.base), { top: head, tone: t.recess, edges: false });
    return points.slice(1).map((p, i) => face(mass, points[i], p));
  };
  shop(mass, glass, f, inset);
  const upper = spec.upper(mass, glass, f, head, top, bricks);
  mass.block(outline(upper, cuts?.upper), { base: head, top, tone: finish, roof: t.roofs[1], soffit: true, edges: false });
  roofSheets(decks, ring, top + 0.024, edge);
  around(mass, ring, (wall, i) => {
    const w = wall.length;
    if (w < 0.4) return;
    if (i !== edge && i !== lane) {
      brickFace(bricks, wall.point(0), wall.point(w), top + 0.26, brick, 0, { scale: 1 });
      wall.band(0, w, 0, 0.39, 0.052, t.cornice);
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
    roofLight(mass, f, top, -9);
  } else {
    for (const d of [-9, -15]) roofLight(mass, f, top, d);
  }
  return true;
}
