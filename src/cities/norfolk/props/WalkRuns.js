import { sidewalkCurb } from '../PlazaApproach.js';

// Follow the retained sidewalk centrelines. These use the same slab
// batch and mitred end cuts as the adjoining downtown walks.
export function panels(runs, points, width) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [a, b] = points[i];
    const length = Math.hypot(a - x, b - z);
    if (length < 1.2) continue;
    const u = (a - x) / length, v = (b - z) / length;
    const at = (t, d) => [x + t * u + d * v, z + t * v - d * u];
    runs.push({ at, length, half: width / 2, turn: Math.atan2(-v, u) });
  }
}

// A pair of banks along each uninterrupted run. Intersect the two
// offsets at a bend so the concrete and the lip share their end cuts.
export function banks(mass, borders, points, width, sides = [-1, 1], raised = true) {
  const angles = points.slice(1).map(([x, z], i) => Math.atan2(z - points[i][1], x - points[i][0]));
  for (const side of sides) {
    const stations = points.map(([x, z], i) => {
      const a = angles[i - 1] ?? angles[0], b = angles[i] ?? a;
      const scale = side / (1 + Math.cos(a - b));
      const nx = (Math.sin(a) + Math.sin(b)) * scale, nz = -(Math.cos(a) + Math.cos(b)) * scale;
      return d => [x + (width / 2 + d) * nx, z + (width / 2 + d) * nz];
    });
    if (raised) sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: raised ? 0.31 : 0 });
  }
}
