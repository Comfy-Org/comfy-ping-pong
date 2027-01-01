// Intersect simple rings and open paths with a (possibly concave) survey limit.
// Split at every crossing, then classify the intervals, not just the vertices.
import { area2, within } from './Polygon.js';

const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
const forward = ring => area2(ring) > 0 ? ring : [...ring].reverse();

export function inside(ring, [x, z], epsilon = 1e-7) {
  if (within(ring, x, z)) return true;
  return ring.some(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - t * dx, z - az - t * dz) <= epsilon;
  });
}

export function clipPath(path, ring) {
  const result = [];
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], [bx, bz] = path[i];
    const dx = bx - x, dz = bz - z;
    const point = t => [x + dx * t, z + dz * t];
    const cuts = [0, 1];
    for (let j = 0; j < ring.length; j++) {
      const [u, v] = ring[j], [a, b] = ring[(j + 1) % ring.length];
      const ex = a - u, ez = b - v;
      const det = dx * ez - dz * ex;
      if (!det) continue;
      const t = ((u - x) * ez - (v - z) * ex) / det;
      const s = ((u - x) * dz - (v - z) * dx) / det;
      if (t > 0 && t < 1 && s >= 0 && s <= 1) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      const lo = cuts[k - 1], hi = cuts[k];
      const a = point(lo), b = point(hi);
      if (same(a, b) || !inside(ring, point((lo + hi) / 2))) continue;
      const last = result.at(-1);
      if (last && same(last.at(-1), a)) last.push(b);
      else result.push([a, b]);
    }
  }
  return result;
}

export function clipRing(subject, limit) {
  const a = forward(subject), b = forward(limit);
  const pieces = clipPath([...a, a[0]], b);
  if (pieces.length === 1 && same(pieces[0][0], pieces[0].at(-1))) return [pieces[0].slice(0, -1)];
  pieces.push(...clipPath([...b, b[0]], a));
  const rings = [];
  while (pieces.length) {
    const loop = pieces.pop();
    while (!same(loop.at(-1), loop[0])) {
      const i = pieces.findIndex(p => same(p[0], loop.at(-1)));
      if (i < 0) throw new Error('Unclosed survey intersection');
      loop.push(...pieces.splice(i, 1)[0].slice(1));
    }
    loop.pop();
    if (area2(loop) > 1e-6) rings.push(loop);
  }
  return rings;
}
