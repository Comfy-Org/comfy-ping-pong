import { visitorHalf, visitorToe } from '../landmarks/VisitorEntry.js';
import { hotelAxis } from '../landmarks/CityHallHotel.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { circle } from '../landmarks/MemorialDome.js';
import { FRONTAGE as t } from '../materials.js';

function stonework(mass, point) {
  return (l, r, near, far, base, top, tone, bevel = 0) => {
    const ring = d => [point(l + d, far - d), point(r - d, far - d),
      point(r - d, near + d), point(l + d, near + d)];
    mass.loft(ring(0), ring(bevel), base, top, tone, { cap: true, soffit: base > 0.1 });
  };
}

// Centre each root opening on its existing trunk, parallel to the
// garage walk. Seat the short iron end guards in the granite frame.
// Both long sides stay open, including the side by the parked cars.
export function avenueWell(mass, [x, z], walk) {
  const [a, b] = walk.at(0, 0), [u, v] = walk.at(1, 0);
  const { point } = edgeFrame([x, z], [x + u - a, z + v - b]);
  const block = stonework(mass, point);
  block(-1.23, 1.23, -0.75, 0.75, 0, 0.018, t.bronze);
  for (const side of [-1, 1]) {
    const end = side * 1.27, lip = side * 0.8;
    for (let j = -1; j <= 1; j++) {
      const mid = j * 0.79;
      block(mid - 0.39, mid + 0.39, lip - 0.085, lip + 0.085, 0, 0.068, t.precast, 0.013);
    }
    block(end - 0.086, end + 0.086, -0.885, 0.885, 0, 0.068, t.lintel, 0.014);
    for (const d of [-0.66, 0.66]) {
      block(end - 0.062, end + 0.062, d - 0.062, d + 0.062, 0.068, 0.16, t.slate, 0.012);
      block(end - 0.036, end + 0.036, d - 0.036, d + 0.036, 0.16, 0.55, t.tires);
      block(end - 0.05, end + 0.05, d - 0.05, d + 0.05, 0.55, 0.596, t.slate, 0.015);
    }
    for (const y of [0.21, 0.47]) block(end - 0.023, end + 0.023, -0.645, 0.645, y, y + 0.043, t.tires);
    for (const d of [-0.33, 0, 0.33]) block(end - 0.016, end + 0.016, d - 0.016, d + 0.016, 0.25, 0.48, t.slate);
  }
}

// Three passages between the tree wells. Pick up a full paving bay
// on the promenade and splay the last stone to the local curb angle.
export function vergeFlags(trim, walk, bank) {
  const step = walk.length / Math.round(walk.length / 2.1);
  for (const bay of [0, 15, 22]) {
    const start = walk.at((bay + 0.5) * step, -walk.half);
    const [x, z] = start;
    for (let j = 1; j < bank.length; j++) {
      const a = bank[j - 1](0.53), b = bank[j](0.53);
      const edge = edgeFrame(a, b);
      const along = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / edge.length;
      if (along < step / 2 || along > edge.length - step / 2) continue;
      const length = edgeFrame(start, edge.point(along)).length;
      const at = (s, d) => {
        const p = walk.at((bay + 0.5) * step + d, -walk.half), q = edge.point(along - d);
        return p.map((v, i) => v + (q[i] - v) * s / length);
      };
      trim.landing({ at, width: step, length });
      break;
    }
  }
}

function projectToWalk([x, z], at, d = 0) {
  const [u, v] = at(0, d), [p, q] = at(1, d);
  return at((x - u) * (p - u) + (z - v) * (q - v), d);
}

// Turn the flared foot, slender shaft and opal globe in one batch.
function globeLamp(mass, centre, iron, ribs) {
  const profile = [
    [0.19, 0.115], [0.19, 0.19], [0.16, 0.222], [0.14, 0.314],
    [0.192, 0.352], [0.192, 0.39], [0.112, 0.49], [0.091, 0.59],
    [0.071, 0.64], [0.057, 3.59], [0.099, 3.63], [0.099, 3.7],
    [0.151, 3.81], [0.151, 3.85], [0.113, 3.87],
    [0.172, 3.97, t.paint[0]], [0.195, 4.08, t.paint[0]],
    [0.159, 4.18, t.paint[0]], [0.052, 4.25, t.paint[0]],
    [0.062, 4.28], [0.022, 4.35],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1], [radius, top, tone = iron] = profile[i];
    mass.loft(circle(centre, r, 12), circle(centre, radius, 12), y, top, tone,
      { cap: i === profile.length - 1 });
  }
  // The narrow ribs follow the taper between the two collars.
  const foot = circle(centre, 0.069, 12), head = circle(centre, 0.055, 12);
  foot.forEach((p, i) => {
    mass.loft(circle(p, 0.009, 5), circle(head[i], 0.007, 5), 0.64, 3.59, ribs);
  });
}

// West Tazewell, looking at the three arches. The twin iron covers
// share a rectangular frame in the brick. Keep the plate flush and
// the lamp shoe entirely in the granite strip outside the through walk.
export function shopPaving(mass, { stations }) {
  const { point } = edgeFrame(stations.at(-1)(0), stations.at(-2)(0));
  const block = stonework(mass, point);
  block(0.56, 1.08, 0.035, 0.514, 0, 0.115, t.precast, 0.015);
  globeLamp(mass, point(0.82, 0.287), t.awnings[1], t.patina);

  block(3.36, 8.44, 0.34, 1.96, 0, 0.012, t.roofs[2], 0.008);
  block(3.42, 8.38, 0.4, 1.9, 0.012, 0.016, t.tires);
  for (let i = 0; i < 4; i++) {
    const x = 3.42 + i * 1.24;
    block(x + 0.008, x + 1.232, 0.414, 1.886, 0.016, 0.02, t.glass, 0.006);
  }
  for (const x of [4.04, 7.76]) {
    const rim = r => circle(point(x, 1.15), r, 20);
    mass.loft(rim(0.439), rim(0.426), 0.02, 0.023, t.roofs[1], { cap: true });
    mass.loft(rim(0.398), rim(0.391), 0.023, 0.026, t.bronze, { cap: true });
    for (const side of [-1, 1]) {
      const u = x + side * 0.312;
      block(u - 0.024, u + 0.024, 1.087, 1.213, 0.026, 0.028, t.tires);
    }
  }
  // A smaller paired hatch sits just inside the alley apron.
  block(-2.23, -1.39, 0.68, 1.92, 0, 0.014, t.bronze);
  for (const x of [-2.18, -1.8]) {
    block(x, x + 0.36, 0.73, 1.87, 0.014, 0.02, t.glass, 0.009);
    block(x + 0.123, x + 0.237, 0.81, 0.85, 0.02, 0.023, t.tires);
  }
}

// Project the centre of the Tazewell stair doors to the near edge
// of the flags. Fit two inset grates in front of the kick plates.
export function deckLanding(mass, trim, ring, walk) {
  const wall = edgeFrame(ring[6], ring[7]);
  const x = (0.48 + 6.1) / 2; // same pair of jambs as deckExit
  const a = wall.point(x, 0.42);
  const { point, length } = edgeFrame(a, projectToWalk(a, walk.at, walk.half));
  trim.landing({ at: point, length, width: 3.18 });
  const block = stonework(mass, point);
  for (const side of [-1, 1]) {
    const d = side * 0.53;
    block(0.085, 0.6, d - 0.5, d + 0.5, 0, 0.012, t.slate, 0.008);
    block(0.126, 0.559, d - 0.457, d + 0.457, 0.012, 0.016, t.tires);
    for (let i = 0; i < 7; i++) {
      const u = 0.148 + i * 0.061;
      block(u, u + 0.026, d - 0.452, d + 0.452, 0.016, 0.021, t.windows[1]);
    }
  }
}

// Carry the herringbone from the visitor centre steps to the curb.
// Project both ends onto the through walk so the adjoining concrete
// flags finish square, even though the wall and street diverge.
export function visitorLanding(mass, clay, trim, ring, { stations, width }, walk) {
  const wall = edgeFrame(ring[13], ring[0]);
  const curb = edgeFrame(stations[1](0), stations[2](0));
  const ends = [0, wall.length].map(u => projectToWalk(wall.point(u), walk.point));
  clay.shape([wall.point(0), wall.point(wall.length), ends[1], stations[2](width),
    stations[1](width), ends[0]]);

  // A narrow course of flush stone follows the full width of the stair.
  const length = 0.56;
  const at = (t, d) => wall.point(wall.length / 2 + d, visitorToe + length - t);
  trim.landing({ at, length, width: 2 * visitorHalf, files: 6 });

  // Both lamp shoes sit behind the curb face, outside the through walk.
  const block = stonework(mass, curb.point);
  for (const u of [0.15 * curb.length, 0.76 * curb.length]) {
    block(u - 0.265, u + 0.265, -0.59, -0.06, 0, 0.115, t.precast, 0.015);
    globeLamp(mass, curb.point(u, -0.325), t.tires, t.slate);
  }
  return ends;
}

// The flags narrow just past the doors. Fan the landing back from
// the last wide slab to the two jambs and keep its granite sill
// parallel to the wall. The through walk keeps its full width.
export function hotelLanding(mass, trim, trees, hotel, walk) {
  const { ring, id } = hotel;
  const wall = edgeFrame(ring[3], ring[4]);
  const x = hotelAxis(wall.length), width = 3.78;
  const street = d => walk.at(walk.length - 1.4 + d * 2.8 / width, -walk.half);
  const length = edgeFrame(street(0), wall.point(x, 0.09)).length;
  const at = (t, d) => {
    const end = wall.point(x + d, 0.09);
    return street(d).map((v, i) => v + (end[i] - v) * t / length);
  };
  trim.landing({ at, width, length, files: 3 });

  // The walk pinches against the flagstaff pier. Put the second
  // tree in the setback around the corner, clear of the narrow flags.
  const block = stonework(mass, wall.point);
  for (const [i, u, d] of [[0, 4.34, 1.35], [1, wall.length + 2.21, -2.1]]) {
    trees.push({ id: id + i, at: wall.point(u, d), size: 0.36 + i * 0.08, spreading: true, clearance: 2.62 });
    block(u - 0.81, u + 0.81, d - 0.55, d + 0.55, 0, 0.018, t.precast, 0.014);
    block(u - 0.69, u + 0.69, d - 0.45, d + 0.45, 0.018, 0.024, t.tires);
    for (let j = -6; j <= 6; j++) {
      const v = u + 0.104 * j;
      for (const side of [-1, 1]) {
        const cut = Math.abs(j) < 2 ? 0.18 : 0.014;
        const a = d + side * cut, b = d + side * 0.414;
        block(v - 0.029, v + 0.029, Math.min(a, b), Math.max(a, b), 0.024, 0.034, t.slate);
      }
    }
  }
}
