import { hotelAxis } from '../landmarks/CityHallHotel.js';
import { edgeFrame } from '../landmarks/Frontage.js';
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

function walkEdge([x, z], walk, side) {
  const d = side * walk.half;
  const [u, v] = walk.at(0, d), [p, q] = walk.at(1, d);
  return walk.at((x - u) * (p - u) + (z - v) * (q - v), d);
}

// Project the centre of the Tazewell stair doors to the near edge
// of the flags. Fit two inset grates in front of the kick plates.
export function deckLanding(mass, trim, ring, walk) {
  const wall = edgeFrame(ring[6], ring[7]);
  const x = (0.48 + 6.1) / 2; // same pair of jambs as deckExit
  const a = wall.point(x, 0.42);
  const { point, length } = edgeFrame(a, walkEdge(a, walk, 1));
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

// Carry the visitor centre posts down to the same joints as the
// paired doors. Stop on the building side of the through walk.
export function visitorLanding(trim, ring, walk) {
  const wall = edgeFrame(ring[13], ring[0]);
  const door = wall.point(wall.length / 2, 0.08);
  const { point, length } = edgeFrame(walkEdge(door, walk, -1), door);
  trim.landing({ at: point, length, width: 4.816, files: 4 });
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
