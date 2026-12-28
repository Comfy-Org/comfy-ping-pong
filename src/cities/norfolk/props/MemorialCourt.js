import { IcosahedronGeometry } from 'three';
import { FRONTAGE, leafTints } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { banks, panels } from './WalkRuns.js';
import { shopWalk } from './NorthCorners.js';

// Pockets of red flowers on the avenue side and along the ramp.
// Sit each cluster on the ellipsoid of an existing shrub, keeping
// both the foliage and the colour inside its spread.
function azaleas(mass, x, z, h, seed) {
  for (let i = 0; i < 7; i++) {
    const a = seed + i * 2.4, r = 0.16 + 0.037 * i;
    const u = x + r * Math.cos(a), v = z + r * Math.sin(a);
    const y = h * (0.64 + Math.sqrt(1 - (r / 0.56) ** 2));
    const crown = (cx, cz, radius, sides) => Array.from({ length: sides }, (_, k) => {
      const angle = a + k * 2 * Math.PI / sides;
      return [cx + radius * Math.cos(angle), cz + radius * Math.sin(angle)];
    });
    mass.loft(crown(u, v, 0.144, 4), crown(u, v, 0.057, 4), y - 0.076, y + 0.04, leafTints[i % 3], { cap: true });
    for (let k = 0; k < 3; k++) {
      const b = a + k * 2 * Math.PI / 3, dx = Math.cos(b), dz = Math.sin(b);
      const tone = (i + k) % 3 ? FRONTAGE.paint[3] : FRONTAGE.studioPaint[3];
      const bud = (spread, size) => crown(u + spread * dx, v + spread * dz, size, 3);
      mass.loft(bud(0.042, 0.062), bud(0.069, 0.026), y + 0.008, y + 0.089 - k * 0.017, tone, { cap: true });
    }
  }
}

// The two lawns in the register photographs are different shapes.
// Cut the garden side back for the diagonal walk to the visitor centre.
// Offset the kerbstones *into* each bed, keeping the brick flush outside.
function garden({ point, grass, mass, borders, shrubs, trees, shadows }, outline, tree, size, id, groups) {
  const bed = outline.map(([x, d]) => point(x, d));
  grass.shape(bed);
  banks(mass, borders, [...bed, bed[0]], 0, [1], true);
  trees.push({ id, at: point(...tree), size, clearance: 3.35, spreading: true });
  for (const [a, b, c, d, n] of groups) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const [x, z] = point(a + (c - a) * t, b + (d - b) * t);
      const h = 0.36 + 0.13 * Math.sin(x * 2.7 + z);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.59, h, 0.56), x, STREET + h * 0.68, z, z);
      if ((i + id) % 7 < 3) azaleas(mass, x, z, h, i + a);
      shadows.disc(x, STREET, z, 0.39, 0.9, 0.7);
    }
  }
}

export function memorialCourt(plan, { borders, downtown, landings, grass, brick, trees, crossingBed }, mass, clay, shrubs, shadows) {
  const hall = plan.buildings.find(b => b.id === 407402659).ring;
  const { point, length } = edgeFrame(hall[3], hall[4]);
  const middle = length / 2;
  const path = id => plan.paths.find(p => p.id === id).pts;
  const avenue = plan.roads.find(r => r.id === 47972859);
  const m = avenue.pts;
  const museum = path(611704393);
  const bank = path(611704395);
  const [, turn] = path(1216908589);
  const walk = (points, width) => shopWalk(clay, borders, mass, points, width);
  const header = (a, b) => banks(mass, borders, [a, b], 0, [1], false);

  // Widen the brick apron to the visitor centre walk. Let the two
  // mapped ramps own the ends of the crossing and turn the curb
  // short of each tactile sill.
  brick.shape([[22.96, 636.21], [15.85, 618.89], [30.7, 609.01], m[0], m[1],
    [66.7, 618.54], [78.49, 616.07], hall[4], hall[3], point(0, -3.3),
    point(-3.6, -3.3), point(-3.6, -23.7), point(-9, -23.7), point(-9, 8.5),
    point(-7.55, 8.7), point(-7.55, 27.6), [45.6, 638.1], [36.2, 637.3]]);
  grass.shape([[20.64, 619.48], [25.84, 617.3], [29.18, 625.81],
    [32.01, 629.47], [24.98, 631.16]]);
  const street = plan.roads.find(r => r.id === 1493526844);
  crossingBed.ribbon(street.pts.slice(-3), street.width, false);
  const west = plan.roads.find(r => r.id === 1037152976);
  // Trim only the corner where the two zebra landings meet.
  crossingBed.ribbon(west.pts.slice(-3), west.width, false);
  banks(mass, borders, [[41.76, 634.7], [42.44, 637.48]], 0, [1]);
  banks(mass, borders, [[30.69, 637.96], [29.98, 635.16]], 0, [-1]);
  panels(downtown, [bank[2], [46.16, 629.88], [46.57, 637.4]], 2.4);

  // Brick on the avenue, including the tight stretch by the plinth.
  // The raised lip gives way to a flush soldier course at the pinch.
  const pinch = [80.73, 606.86];
  banks(mass, borders, [[38.42, 623.17], m[1], [64.9, 612.99]], avenue.width, [-1]);
  banks(mass, borders, [[64.9, 612.99], m[2], pinch], avenue.width, [-1], false);
  banks(mass, borders, [pinch, m[3], m[4], [102.76, 598.47]], avenue.width, [-1]);
  const corner = [55.83, 622.62];
  walk([museum[3], corner, point(23, 0.2), point(23.48, -9.8), [105.04, 603.65]], 2.4);
  // Cover the old diagonal slab at the bend and cut its street edge
  // back to the lane. Keep the stone facing exposed along the gutter.
  crossingBed.ribbon(m.slice(0, 3), avenue.width, false);
  clay.shape([bank[2], [45.97, 626.78], [55.22, 620.72], corner, point(22.2, 9.9),
    point(13, 12), [56.16, 626.64]]);
  walk([point(-7.29, 6.11), point(-7.29, -13.54), point(-3.72, -13.54)], 2.64);

  // Continue the brick field across both mapped links. The darker
  // headers share their mitres at the turn beside the garden.
  walk([corner, turn, path(1216908590)[1]], 2.4);
  walk([bank[2], [56.16, 626.64], point(middle, 15.8), point(middle, 12.9)], 3.2);
  walk([point(21.88, 11.64), point(middle + 2.6, 11.64)], 2.55);

  // Five stone bays across the foot of the stair. A double border
  // and transverse header courses frame the brick approach.
  const pitch = (length - 0.24) / 5;
  for (let i = 0; i < 5; i++) {
    const x = 0.12 + (i + 0.5) * pitch;
    const apron = edgeFrame(point(x, 2.1), point(x, 0.04));
    landings.push({ at: apron.point, length: apron.length, width: pitch });
  }
  const l = middle - 2.6, r = middle + 2.6;
  clay.ribbon([point(middle, 2.1), point(middle, 13.9)], 5.2, false);
  for (const x of [l, r - 0.22]) header(point(x, 2.1), point(x, 13.9));
  for (const d of [2.1, 5, 7.9, 10.8, 13.7]) header(point(r, d), point(l, d));

  const beds = { point, grass, mass, borders, shrubs, trees, shadows };
  garden(beds, [[-5.63, -0.83], [-0.42, -0.83], [-0.42, 2.34], [6.5, 2.34],
    [6.5, 5.72], [5.7, 5.72], [4.2, 4.6], [-4.95, 4.6], [-5.63, 3.92]],
    [2.72, 3.46], 0.95, 407402659, [
      [-4.56, 0.06, -1.31, 0.06, 7], [-4.61, 0.66, -4.61, 3.3, 5],
      [-4.13, 3.58, 1.48, 3.58, 10], [3.8, 3.25, 5.51, 3.25, 4],
    ]);
  garden(beds, [[13.26, 2.35], [19.99, 2.35], [20.89, 3.25], [20.89, 8.1],
    [19.3, 9.69], [14.54, 9.69], [13.26, 8.41]],
    [17.31, 5.85], 1.14, 407402660, [
      [14.25, 3.38, 19.68, 3.38, 9], [19.88, 4.1, 19.88, 7.55, 7],
      [18.97, 8.58, 15.05, 8.58, 8], [14.32, 7.92, 14.32, 6.4, 4],
    ]);
}
