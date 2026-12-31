import { FRONTAGE as t } from '../materials.js';
import { kindredElevation } from './Kindred.js';
import { balcony, brickFace, face, lights } from './StreetFront.js';

// Origin Circle project photographs, especially the view across the
// play court. Pairs of porches share a white pier and a deep fascia.
// The brick wings stand forward of the pale siding at the clipped ends.
const soffit = 3.12;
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
    lights(glass, back, a + 0.38, b - 0.38, 0.58, 2.51, 4, t.tires, i);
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

function upperBays({ mass, brick }, glass, f, count, pair, tone) {
  const { length, point, band } = f;
  const pitch = length / count;
  const l = pair * pitch, r = l + 2 * pitch, middle = l + pitch;
  // The two decks sit behind the brick reveals. Keep the division
  // between them below the continuous white soffit.
  band(0, length, soffit, 3.71, 0.86, tone);
  brickFace(brick, point(0, 0.86), point(length, 0.86), 3.71, tone, soffit);
  band(0, length, 3.63, 3.72, 0.91, t.precast);
  for (const [a, b] of [[0, l], [r, length]]) {
    band(a, b, 3.71, 14.38, 0.69, tone);
    brickFace(brick, point(a, 0.69), point(b, 0.69), 14.38, tone, 3.71, { offset: a, rise: 3.71 });
  }
  for (const x of [l, middle, r]) band(x - 0.083, x + 0.083, 3.71, 14.16, 1.24, t.lintel);
  const high = face(mass, point(0, 0.69), point(length, 0.69));
  for (let j = 0; j < count; j++) {
    const x = pitch * (j + 0.5);
    const porch = j === pair || j === pair + 1;
    for (const [floor, y] of [3.73, 7.06, 10.39].entries()) {
      if (porch) {
        const hinge = x + (j === pair ? 0.37 : -0.37);
        band(x - pitch / 2, x + pitch / 2, y, y + 3.33, 0.04, t.paint[0]);
        lights(glass, f, hinge - 0.98, hinge + 0.98, y + 0.08, y + 2.72, 2, t.tires, j + floor);
        band(hinge - 0.033, hinge + 0.033, y + 0.08, y + 2.72, 0.11, t.tires);
        balcony(f, x, pitch - 0.28, y, 1.22);
        band(x - pitch / 2, x + pitch / 2, y - 0.19, y, 1.35, t.slate, 1.27);
      } else {
        lights(glass, high, x - 1.04, x + 1.04, y + 0.7, y + 2.7, 2, t.tires, floor + j);
        high.panel(x - 1.04, x + 1.04, y + 1.91, y + 1.99, t.tires, 0.085);
        high.band(x - 1.12, x + 1.12, y + 0.61, y + 0.7, 0.108, t.cornice);
      }
    }
  }
  band(l, r, 13.72, 14.16, 1.43, t.lintel);
  band(0, length, 13.87, 14.38, 0, t.paint[0], -0.46);
  band(0, length, 14.1, 14.18, 1.46, t.lintel);
  band(0, length, 14.18, 14.53, 1.46, t.slate, -0.48);
  band(0, length, 14.53, 14.62, 1.49, t.paint[0], -0.52);
}

export function originCourt(shops, glass, outer, court) {
  const { mass, brick } = shops;
  // The west wall has a survey point at the axis of the driveway.
  // Span it with one clear opening, with piers either side of the turn.
  const west = face(mass, court[4], court[6]);
  const south = face(mass, court[7], court[8]);
  const east = face(mass, court[9], court[0]);
  const north = face(mass, court[1], court[2]);
  const ground = [
    ...court.slice(0, 5), ...arcade(shops, glass, west, [1.85, 10.8, 19.1, 27.2], buff, 0),
    court[6], court[7], ...arcade(shops, glass, south, [1.56, 8.67, 15.78, 22.89], buff),
    court[8], court[9], ...arcade(shops, glass, east, [1.7, 9.36, 17.03, 24.69], red),
  ];
  mass.block(outer, { holes: [ground], top: soffit, tone: t.slate, edges: false });
  mass.block(outer, { holes: [court], base: soffit, top: 13.9, tone: t.slate,
    roof: t.roofs[1], soffit: true, edges: false });
  for (const i of [0, 2, 3, 6, 8]) {
    const n = Math.round(face(mass, court[i], court[i + 1]).length / 4.4);
    kindredElevation(shops, glass, court[i], court[i + 1], false, [[0, 'panel', n]]);
  }
  // The garden side has windows all the way down to the grass.
  brickFace(brick, north.point(0), north.point(north.length), soffit, red);
  for (let i = 0; i < 8; i++) {
    const x = north.length * (i + 0.5) / 8;
    lights(glass, north, x - 1.04, x + 1.04, 0.75, 2.76, 2, t.tires, i);
    north.panel(x - 1.04, x + 1.04, 1.97, 2.05, t.tires, 0.085);
  }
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
