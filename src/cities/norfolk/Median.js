import { FRONTAGE } from './materials.js';

// Sample both kerbs at the same station. Ease the planting down to a
// rounded nose over the final two metres before each crossing.
export function medianIsland(start, end, section, grass, kerbs, mass) {
  const left = [], right = [];
  function course(t, scale = 1) {
    const pair = section(t, scale);
    if (!pair) return;
    left.push(pair[0]);
    right.push(pair[1]);
  }
  for (let i = 0; i < 6; i++) {
    const t = i * Math.PI / 12;
    course(start + 2 * (1 - Math.cos(t)), Math.sin(t));
  }
  for (let t = start + 2; t < end - 2; t += 2) course(t);
  for (let i = 6; i >= 0; i--) {
    const t = i * Math.PI / 12;
    course(end - 2 * (1 - Math.cos(t)), Math.sin(t));
  }
  const loop = [...left, ...right.slice(1, -1).reverse()];
  if (loop.length < 3) return [[], []];
  grass.shape(loop);
  kerbs.ribbon([...loop, loop[0]], 0.47);
  // Adjacent lengths share their end sections, including around
  // the two radiused noses. This keeps daylight out of the joints.
  const normal = loop.map(([x, z], i) => {
    const [u, v] = loop[(i + 1) % loop.length];
    const length = Math.hypot(u - x, v - z);
    return [(v - z) / length, (x - u) / length];
  });
  const joints = loop.map(([x, z], i) => {
    const [a, b] = normal[(i + loop.length - 1) % loop.length], [c, d] = normal[i];
    const scale = 1 / (1 + a * c + b * d);
    return (w) => [x + w * (a + c) * scale, z + w * (b + d) * scale];
  });
  joints.forEach((p, i) => {
    const q = joints[(i + 1) % loop.length];
    const strip = (w) => [p(w), q(w), q(-w), p(-w)];
    mass.loft(strip(0.154), strip(0.128), 0, 0.108, FRONTAGE.cornice, { cap: true });
  });
  return [left, right];
}
