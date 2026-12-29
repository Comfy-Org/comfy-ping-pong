import { IcosahedronGeometry } from 'three';
import { edgeFrame } from '../landmarks/Frontage.js';

// The two museum houses sit at different angles to the public
// pavement. Set each walk out from the centre of its own stair.
export function freemasonCourts(buildings, paths, { landings, borders }, { shadows, shrubs, street, turf }) {
  const wall = (id, a, b) => {
    const { ring } = buildings.find(house => house.id === id);
    return edgeFrame(ring[a], ring[b]);
  };
  const hedge = (a, b, size) => {
    const { length, point } = edgeFrame(a, b);
    const count = Math.ceil(length / (size * 1.38));
    for (let j = 0; j < count; j++) {
      const [x, z] = point(length * (j + 0.5) / count, 0.037 * Math.sin(j * 3.7));
      const end = j === 0 || j === count - 1;
      const h = size * (end ? 1.24 : 0.84 + 0.093 * Math.cos(j));
      const leaf = new IcosahedronGeometry(1, 1).rotateY(j * 2.4).scale(size, h, size);
      shrubs.add(leaf, x, street + h * 0.67, z);
      shadows.disc(x, street, z, size * 0.64, size * 1.32, 0.59);
    }
  };

  // Brick headers splay out to the through walk at the gallery.
  // Keep both rows of planting outside the width of the brick steps.
  const gallery = wall(407402042, 1, 2);
  const at = (x, d) => gallery.point(gallery.length / 2 + x, d);
  const museumWalk = paths.find(p => p.id === 625191245);
  const pavement = edgeFrame(museumWalk.pts[5], museumWalk.pts[4]);
  const [ax, az] = pavement.point(0, -museumWalk.width / 2);
  const [bx, bz] = pavement.point(pavement.length, -museumWalk.width / 2);
  for (const side of [-1, 1]) {
    const edge = (d, w) => offset => at(side * (w + offset), d);
    const foot = offset => {
      const [x] = at(side * (2.95 + offset), 5.06);
      return [x, az + (bz - az) * (x - ax) / (bx - ax)];
    };
    borders.push({ width: 0, stations: [edge(1.27, 1.96), edge(2.81, 1.96), edge(3.94, 2.29), foot] });
    turf.shape([at(side * 2.28, 0.1), at(side * 6.78, 0.1), at(side * 6.78, 2.46),
      at(side * 2.85, 2.46), at(side * 2.28, 1.89)]);
    hedge(at(side * 2.94, 0.86), at(side * 6.23, 0.86), 0.716);
    hedge(at(side * 3.14, 1.86), at(side * 6.33, 1.86), 0.49);
  }

  // Stop the splayed flags on the inside brick course of the main
  // walk. The brick piers and clipped shrubs stay behind the nosing.
  const front = wall(407402283, 4, 5);
  const path = paths.find(p => p.id === 1477357005);
  const walk = edgeFrame(path.pts[0], path.pts[1]);
  const [x, z] = walk.point(0, -path.width / 2);
  const [u, v] = walk.point(walk.length, -path.width / 2);
  const toe = d => front.point(1.98 + d, 2.94);
  const foot = d => {
    const [a] = toe(d * 1.23);
    return [a, z + (v - z) * (a - x) / (u - x)];
  };
  const length = toe(0)[1] - foot(0)[1];
  landings.push({ length, width: 2.02, at(t, d) {
    const start = foot(d), end = toe(d);
    return start.map((p, i) => p + (end[i] - p) * t / length);
  } });
  turf.shape([front.point(4.11, 2.14), front.point(front.length + 0.39, 2.14),
    front.point(front.length + 0.39, 0.39), front.point(4.11, 0.39)]);
  hedge(front.point(4.47, 1.38), front.point(front.length - 0.09, 1.38), 0.39);

  // Border the running bond from the porch to the rear walk.
  // Keep the hedges back from the brick headers on both sides.
  const porch = wall(407401982, 10, 15);
  const start = d => porch.point(2.59 - d, 2.59);
  const end = d => [start(d)[0], 311.2 - 1.15];
  for (const offset of [-0.77, 0.55]) {
    borders.push({ width: 0, stations: [start, end].map(at => d => at(offset + d)) });
  }
  const [centre] = start(0);
  for (const s of [-1, 1]) {
    const row = (a, b, z) => hedge([centre + s * a, z], [centre + s * b, z], 0.53);
    row(1.57, s > 0 ? 5.03 : 9.17, 301.41);
    row(1.57, s > 0 ? 3.21 : 8.92, 306.19);
    hedge([centre + s * 1.57, 302.01], [centre + s * 1.57, 305.54], 0.45);
  }
}
