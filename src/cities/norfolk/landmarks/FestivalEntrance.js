import { IcosahedronGeometry } from 'three';
import { STREET } from './Podium.js';

// Clip the two planted strips to the widening entrance fan and the
// straight through walk. All foliage stays behind the curb and away
// from the brick header on the walker side.
export function festivalBeds(shrubs, shadows, grass, edge, walkX) {
  for (const [start, end] of [[129.3, 141.9], [151.35, 162]]) {
    const outside = z => edge(z, 0.43)[0], inside = z => walkX(z) - 1.31;
    grass.shape([[outside(start), start], [outside(end), end],
      [inside(end - 0.48), end - 0.48], [inside(start + 0.48), start + 0.48]]);
    const count = Math.round((end - start) / 0.6);
    for (let i = 1; i < count; i++) {
      const z = start + i * (end - start) / count;
      const x = (outside(z) + inside(z)) / 2;
      const r = Math.min(0.39, (inside(z) - outside(z)) * 0.47);
      const h = i <= 2 || i >= count - 2 ? 0.375 : 0.195 + 0.054 * Math.sin(2.42 * i);
      const tuft = new IcosahedronGeometry(1, 1).rotateY(i * 1.72).scale(r, h, 0.425);
      shrubs.add(tuft, x, STREET + h * 0.42, z);
      shadows.disc(x, STREET, z, r * 0.75, 0.24, 0.49);
    }
  }
}
