import { IcosahedronGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { face } from '../landmarks/StreetFront.js';
import { edgeFrame } from '../landmarks/Frontage.js';

// Use the planting and shadow batches already shared by the street.
// Keep the low beds against walls or in the wide parts of the islands.
export function southCourts(plan, { mass, shrubs, shadows, pave, brick, grass, landing }) {
  const frame = (id, i) => {
    const r = plan.buildings.find(b => b.id === id).ring;
    return face(mass, r[i], r[(i + 1) % r.length]);
  };
  const hedge = (a, b, height, base = 0) => {
    const { length, point } = edgeFrame(a, b);
    const n = Math.ceil(length / 0.81);
    for (let i = 0; i <= n; i++) {
      const [x, z] = point(i * length / n, 0.068 * Math.sin(i * 2));
      const h = height * (1 + 0.21 * Math.sin(x + 3 * z));
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.53, h, 0.48), x, STREET + base + h * 0.64, z, x);
      shadows.disc(x, STREET, z, 0.32, 0.83, 0.68);
    }
  };
  const planter = (f, l, r, d) => {
    f.band(l, r, 0, 0.31, d + 0.69, t.precast, d - 0.69);
    f.band(l - 0.04, r + 0.04, 0.31, 0.404, d + 0.73, t.lintel, d - 0.73);
    f.band(l + 0.1, r - 0.1, 0.404, 0.43, d + 0.58, t.bronze, d - 0.58);
    hedge(f.point(l + 0.56, d), f.point(r - 0.56, d), 0.4, 0.43);
  };

  // Duke Grace has an offset door at the back of the notch. The court
  // narrows on the right. Leave the whole right side for the approach.
  const duke = frame(1180514588, 4), x = duke.length * 0.75;
  brick.shape(duke.rect(0, duke.length, 13.54, 0));
  pave([duke.point(x, 0.13), duke.point(x, 8.1), duke.point(x, 13.74)], 2.53);
  planter(duke, 0.68, 3.65, 2.26);
  planter(duke, 0.68, 3.65, 5.74);

  const grace = frame(1367399195, 7), door = grace.length * 8.5 / 16;
  brick.shape(grace.rect(0, grace.length, 5.68, 0));
  pave([grace.point(door, 0.1), grace.point(door, 9.05)], 3.16);
  pave([grace.point(1.6, 4.28), grace.point(grace.length - 1.1, 4.28)], 2.18);
  for (const [a, b] of [[5, 14], [20, 32], [45, 53], [59, 69]]) planter(grace, a, b, 1.64);
  const olney = frame(1367399195, 5);
  // Continuous path outside the art panels. Clip the planting at the
  // ends of each run so the return walks remain usable at both corners.
  pave([olney.point(0.4, 3.44), olney.point(olney.length - 1.4, 3.44)], 2.21);
  for (const [a, b] of [[1, 13.6], [15.1, 32.55], [34.41, 47], [48.3, 61.63]]) {
    grass.shape(olney.rect(a, b, 1.95, 0.56));
    hedge(olney.point(a + 0.49, 1.23), olney.point(b - 0.49, 1.23), 0.285);
  }
  const side = frame(1367399195, 6);
  for (const [a, b] of [[11, 17], [22, 30], [33, 39]]) planter(side, a, b, 1.44);
  pave([olney.point(olney.length - 1.4, 3.44), [-472.32, -204.82],
    side.point(2.46, 3.47), side.point(side.length, 3.51), grace.point(1.6, 4.28)], 2.08);

  // The two Llewellyn carriageways diverge at the survey rim. Fill
  // the bare triangular tip at the crossing with a flush refuge.
  const cross = plan.paths.find(p => p.id === 1304305175).pts;
  const island = edgeFrame(cross[1], cross[2]);
  landing(island.point(5.27), island.point(island.length - 3.66), 3.16);
  hedge([-543.3, -293.86], [-530.42, -299.84], 0.28);
  hedge([-521.26, -327.02], [-520.68, -324.66], 0.37);
  hedge([-531.6, -281.24], [-524.27, -284.26], 0.37);
}
