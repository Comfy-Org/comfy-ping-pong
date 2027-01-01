import { FRONTAGE as t } from '../materials.js';
import { courtSiding, laps } from './WoodCorner.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';

// Origin Circle project photographs, especially the view across the
// play court. Pairs of porches share a white pier and a deep fascia.
// The brick wings stand forward of the pale siding at the clipped ends.
const soffit = 3.12;
const storeys = [3.73, 7.06, 10.39];
const buff = t.masonry[3], red = t.masonry[0];

function arcade({ mass, brick }, glass, f, cuts, tone, drive = -1) {
  const { point, band, length } = f;
  const depth = 3.86, jamb = 0.62;
  const left = cuts[0] - jamb, right = cuts.at(-1) + jamb;
  // Set the back wall inside the shell. The edge of the concrete
  // floor stops on the survey line, including at the parking aisle.
  band(left, right, 0, 0.022, 0, t.cornice, -depth);
  band(left, right, 0.023, 0.44, 0.06 - depth, t.slate, -depth);
  band(left, right, soffit - 0.17, soffit, -0.1, t.precast, -depth);
  // Low spandrels span the parked bays. Stop them on both sides of
  // the driveway and carry only the beam and lights over its opening.
  const back = face(mass, point(0, -depth), point(length, -depth));
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1] + jamb, b = cuts[i] - jamb, mid = (a + b) / 2;
    if (i - 1 !== drive) {
      band(a, b, 0, 0.74, -0.08, tone, -0.41);
      brickFace(brick, point(a, -0.08), point(b, -0.08), 0.74, tone, 0, { offset: a });
      band(a, b, 0.74, 0.82, -0.04, t.precast, -0.45);
    }
    // Return the two frames against the column instead of glazing
    // straight through it. Keep the sills behind the parking aisle.
    for (const [l, r] of [[a + 0.38, mid - 0.16], [mid + 0.16, b - 0.38]]) {
      lights(glass, back, l, r, 0.58, 2.51, 2, t.tires, i);
      back.band(l, r, 1.94, 2.01, 0.12, t.tires);
      back.band(l, r, 0.49, 0.58, 0.18, t.precast);
    }
    band(mid - 0.16, mid + 0.16, 0, 2.95, -depth + 0.49, t.cornice, -depth);
    band(a, b, 2.67, 2.95, -1.06, t.cornice, -1.36);
    band(mid - 0.76, mid + 0.76, 2.61, 2.67, -1.09, t.lintel, -1.33);
  }
  for (const x of cuts) {
    const l = x - jamb, r = x + jamb;
    band(l, r, 0, soffit, 0, tone, -0.88);
    brickFace(brick, point(l), point(r), soffit, tone, 0, { offset: l });
    brickFace(brick, point(l, -0.88), point(l), soffit, tone, 0, { offset: l - 0.88 });
    brickFace(brick, point(r), point(r, -0.88), soffit, tone, 0, { offset: r });
    band(l, r, 0, 0.23, 0.035, t.cornice, -0.91);
    band(l, r, soffit - 0.13, soffit, 0.036, t.precast, -0.92);
  }
  for (const [a, b] of [[0, left], [right, length]]) {
    brickFace(brick, point(a), point(b), soffit, tone, 0, { offset: a });
  }
  return [point(left), point(left, -depth), point(right, -depth), point(right)];
}

// Keep the upper brickwork on its original projection. At garden
// level cut the backs of the openings into the footprint instead,
// so the reveals take no space from the path in front of the wall.
function brickWindows({ mass, brick }, glass, f, pitch, start, end, tone, cuts) {
  const { point, band, length } = f;
  const depth = cuts ? 0 : 0.69, inset = depth - 0.29;
  const base = cuts ? 0 : 3.71, top = cuts ? soffit : 14.1;
  const back = face(mass, point(0, inset), point(length, inset));
  const wall = (l, r, low, high, pier = false) => {
    // The ground shell already fills the spaces between the cuts.
    if (!cuts || !pier) band(l, r, low, high, depth, tone, cuts ? inset : 0);
    brickFace(brick, point(l, depth), point(r, depth), high, tone, low, { offset: length - r, rise: low });
  };
  const levels = cuts ? [0] : storeys;
  let startPier = start * pitch;
  for (let j = start; j < end; j++) {
    const x = (j + 0.5) * pitch, l = x - 1.04, r = x + 1.04;
    if (cuts) cuts.push(point(l), back.point(l), back.point(r), point(r));
    wall(startPier, l, base, top, true);
    startPier = r;
    let low = base;
    for (const [floor, y] of levels.entries()) {
      const sill = y + (cuts ? 0.75 : 0.7), head = y + (cuts ? 2.76 : 2.7);
      wall(l, r, low, sill);
      for (const [a, b] of [[point(l, depth), back.point(l)], [back.point(r), point(r, depth)]]) {
        brickFace(brick, a, b, head, tone, sill, { rise: sill });
      }
      lights(glass, back, l, r, sill, head, 2, t.tires, floor + j);
      back.panel(l, r, head - 0.79, head - 0.71, t.tires, 0.09);
      back.panel(x - 0.037, x + 0.037, sill, head, t.tires, 0.115);
      band(l - 0.08, r + 0.08, sill - 0.09, sill, cuts ? 0.08 : depth + 0.108, t.cornice, inset);
      band(l, r, head, head + 0.063, depth + 0.026, t.slate, inset);
      low = head;
    }
    wall(l, r, low, top);
  }
  wall(startPier, end * pitch, base, top, true);
}

// Use the lap spacing of the Wood Street return. The doors slide
// towards the shared pier, with a fixed light under the transom.
function porch(glass, f, a, b, side, seed) {
  const { band } = f;
  const x = (a + b) / 2, hinge = x + side * 0.37;
  const l = hinge - 0.98, r = hinge + 0.98;
  band(a, b, 3.71, 13.72, 0.04, t.paint[0]);
  for (const [floor, y] of storeys.entries()) {
    const head = y + 2.72;
    for (const [u, v] of [[a, l], [r, b]]) laps(f, u, v, y, y, y + 3.33, 0.04);
    laps(f, l, r, y, head, y + 3.33, 0.04);
    lights(glass, f, l, r, y + 0.08, head, 2, t.tires, floor + seed);
    for (const u of [l, hinge, r]) f.panel(u - 0.033, u + 0.033, y + 0.08, head, t.tires, 0.123);
    f.panel(l, r, head - 0.58, head - 0.51, t.tires, 0.112);
    band(l - 0.07, r + 0.07, head, head + 0.075, 0.18, t.silver);
    balcony(f, x, b - a - 0.28, y, 1.22);
    band(a, b, y - 0.19, y, 1.35, t.slate, 1.27);
    band(a, b, y - 0.22, y - 0.19, 1.32, t.lintel);
  }
}

function upperBays(shops, glass, f, count, pair, tone) {
  const { length, point, band } = f;
  const pitch = length / count;
  const l = pair * pitch, r = l + 2 * pitch, middle = l + pitch;
  band(0, length, soffit, 3.71, 0.86, tone);
  brickFace(shops.brick, point(0, 0.86), point(length, 0.86), 3.71, tone, soffit, { rise: soffit });
  band(0, length, 3.63, 3.72, 0.91, t.precast);
  brickWindows(shops, glass, f, pitch, 0, pair, tone);
  brickWindows(shops, glass, f, pitch, pair + 2, count, tone);
  porch(glass, f, l, middle, 1, pair);
  porch(glass, f, middle, r, -1, pair + 1);
  for (const x of [l, middle, r]) {
    band(x - 0.083, x + 0.083, 3.71, 13.72, 1.24, t.lintel);
    band(x - 0.13, x + 0.13, 3.55, 13.72, 1.38, t.precast, 1.22);
  }

  // Step the paired porch roof above the brick wings. Fold its metal
  // coping over the back of the upstand, leaving the roof deck clear.
  band(0, length, 13.87, 14.38, 0, t.paint[0], -0.46);
  for (const [a, b] of [[0, l], [r, length]]) {
    band(a, b, 14.1, 14.18, 1.08, t.lintel);
    band(a, b, 14.18, 14.53, 1.1, t.slate, -0.48);
    band(a, b, 14.53, 14.62, 1.14, t.paint[0], -0.52);
  }
  band(l - 0.13, r + 0.13, 13.72, 14.17, 1.62, t.lintel);
  band(l - 0.13, r + 0.13, 14.17, 14.92, 1.67, t.slate, -0.61);
  band(l - 0.18, r + 0.18, 14.92, 15.04, 1.72, t.paint[0], -0.68);
}

export function originCourt(shops, glass, outer, court) {
  const { mass } = shops;
  // The west wall has a survey point at the axis of the driveway.
  // Span it with one clear opening, with piers either side of the turn.
  const west = face(mass, court[4], court[6]);
  const south = face(mass, court[7], court[8]);
  const east = face(mass, court[9], court[0]);
  const north = face(mass, court[1], court[2]);
  const garden = [];
  brickWindows(shops, glass, north, north.length / 8, 0, 8, red, garden);
  const siding = i => courtSiding(shops, glass, face(mass, court[i], court[i + 1]), soffit);
  const ground = [
    court[0], ...siding(0), court[1], ...garden, court[2], ...siding(2), court[3], ...siding(3),
    court[4], ...arcade(shops, glass, west, [1.85, 10.8, 19.1, 27.2], buff, 0),
    court[6], ...siding(6), court[7], ...arcade(shops, glass, south, [1.56, 8.67, 15.78, 22.89], buff),
    court[8], ...siding(8), court[9], ...arcade(shops, glass, east, [1.7, 9.36, 17.03, 24.69], red),
  ];
  mass.block(outer, { holes: [ground], top: soffit, tone: t.slate, edges: false });
  mass.block(outer, { holes: [court], base: soffit, top: 13.9, tone: t.slate,
    roof: t.roofs[1], soffit: true, edges: false });
  upperBays(shops, glass, north, 8, 4, red);
  upperBays(shops, glass, west, 7, 2, buff);
  upperBays(shops, glass, south, 6, 2, buff);
  upperBays(shops, glass, east, 6, 2, red);
}

// In the aerial views the equipment is in short files of individual
// condensers down the middle of each wing, well below the stair head.
export function originPlant(mass, north, east, south) {
  for (const [wall, depth, starts] of [[north, 7.6, [9, 23, 36]], [east, 8.5, [8, 21, 34]],
    [south, 8, [12, 26, 40]]]) {
    const { rect, point } = wall;
    for (const start of starts) {
      const plinth = rect(start - 0.74, start + 3.94, -depth + 0.7, -depth - 0.7);
      mass.block(plinth, { base: 13.92, top: 14.06, tone: t.roofs[1], edges: false });
      for (const x of [start, start + 1.6, start + 3.2]) {
        const unit = r => rect(x - r, x + r, -depth + r, -depth - r);
        mass.block(unit(0.48), { base: 14.06, top: 14.82, tone: t.slate, edges: false });
        mass.block(unit(0.51), { base: 14.82, top: 14.9, tone: t.silver, edges: false });
        const fan = Array.from({ length: 8 }, (_, i) =>
          point(x + 0.38 * Math.cos(i * Math.PI / 4), -depth - 0.38 * Math.sin(i * Math.PI / 4)));
        mass.block(fan, { base: 14.9, top: 14.93, tone: t.tires, roof: t.recess, edges: false });
      }
    }
  }
}
