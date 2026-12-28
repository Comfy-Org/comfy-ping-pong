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

// Project the centre of the Tazewell stair doors to the near edge
// of the flags. Fit two inset grates in front of the kick plates.
export function deckLanding(mass, trim, ring, walk) {
  const wall = edgeFrame(ring[6], ring[7]);
  const x = (0.48 + 6.1) / 2; // same pair of jambs as deckExit
  const a = wall.point(x, 0.42);
  const [u, v] = walk.at(0, walk.half), [p, q] = walk.at(1, walk.half);
  const along = (a[0] - u) * (p - u) + (a[1] - v) * (q - v);
  const { point, length } = edgeFrame(a, walk.at(along, walk.half));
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
