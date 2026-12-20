import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { around } from './StreetFront.js';

const { precast, cornice, lintel, roofs, bronze } = FRONTAGE;

// The exhibition entrance has two inverted shells under one thin
// rectangular roof. Distribute the ribs along the four eaves so the
// coffers fan out continuously from the capital to the square perimeter.
function shell(mass, at, u, top) {
  const hub = at(u, 0.4);
  const rim = [];
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25 + j / 16, 0));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25, j / 8));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25 - j / 16, 1));
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25, 1 - j / 8));
  const level = (r) => top - 0.21 - 0.92 * (1 - r) ** 2;
  const point = (i, r) => {
    const [x, z] = rim[i % rim.length];
    return [hub[0] + r * (x - hub[0]), hub[1] + r * (z - hub[1])];
  };
  // The tapering radial webs and transverse beams have real depth,
  // with the dark inset lights just below the shell between them.
  const web = (a, b, width, y, h, rise = 0) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], w = width / (2 * Math.hypot(dx, dz));
    const side = (p, s) => [p[0] + dz * w * s, p[1] - dx * w * s];
    const loop = [side(a, 1), side(b, 1), side(b, -1), side(a, -1)];
    if (rise) {
      // Sweep the underside up the shell instead of stepping each rib.
      const start = [a[0] + dx * 0.001, a[1] + dz * 0.001];
      mass.loft([loop[0], side(start, 1), side(start, -1), loop[3]], loop, y, y + rise, precast);
    }
    mass.loft(loop, loop, y + rise, h, precast, { soffit: !rise });
  };
  const courses = [0.15, 0.28, 0.45, 0.63, 0.81, 1];
  for (let j = 1; j < courses.length; j++) {
    const r = courses[j - 1], s = courses[j];
    const lower = rim.map((_, i) => point(i, r)), upper = rim.map((_, i) => point(i, s));
    mass.loft(lower, upper, level(r), level(s), cornice, { soffit: j === 1 });
    for (let i = 0; i < rim.length; i++) {
      const a = point(i, r), b = point(i, s);
      web(b, point(i + 1, s), 0.103, level(s) - 0.14, level(s) + 0.03);
      if (j < 3 && i % 2) continue;
      web(a, b, 0.115, level(r) - 0.18, level(s) + 0.02, level(s) - level(r));
      if (j === 4 && i % 2 === 0) {
        const light = [point(i, 0.69), point(i, 0.74), point(i + 1, 0.74), point(i + 1, 0.69)];
        mass.loft(light, light, level(0.69) - 0.045, level(0.74), bronze, { soffit: true });
      }
    }
  }
}

// Keep both piers on the plaza side of the mapped sidewalk. Their
// square footings and collision boxes share the same centre.
export function exhibitionCanopy(mass, { ring, top }, shadows) {
  const [a, b, c, d] = ring;
  const mix = (p, q, t) => p.map((n, i) => n + t * (q[i] - n));
  const at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v);
  const piers = [];
  mass.block(ring, { base: top - 0.21, top, tone: precast, roof: roofs[2], edges: false });
  around(mass, ring, ({ length, band }) => {
    band(-0.04, length + 0.04, top - 0.23, top, 0.045, lintel, -0.18);
    band(0, length, top - 0.29, top - 0.23, 0.015, cornice, -0.13);
  });
  for (const u of [0.25, 0.75]) {
    shell(mass, at, u, top);
    const [x, z] = at(u, 0.4);
    const square = (r) => [
      at(u - r, 0.4 - 2 * r), at(u + r, 0.4 - 2 * r),
      at(u + r, 0.4 + 2 * r), at(u - r, 0.4 + 2 * r),
    ];
    mass.block(square(0.039), { top: 1.28, tone: cornice });
    mass.block(square(0.041), { base: 1.28, top: 1.45, tone: lintel });
    mass.loft(square(0.036), square(0.023), 1.45, top - 1.28, precast);
    mass.loft(square(0.023), square(0.048), top - 1.28, top - 1.03, lintel, { cap: true });
    shadows.pad(x, STREET, z, 1.79, 1.79, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.9);
    const half = 1.16;
    piers.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, name: 'wall' });
  }
  return piers;
}
