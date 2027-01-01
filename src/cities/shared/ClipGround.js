import { ShapeUtils, Vector2 } from 'three';
import { area2, boxOf, within } from './Polygon.js';
import { Flat } from './StreetGeometry.js';

// Clip one ground triangle to a convex piece of the survey. Include
// points exactly on an edge (e.g. where a road ends at the limit).
function intersect(points, piece) {
  for (let i = 0; i < 3 && points.length; i++) {
    const [x, z] = piece[i], [u, v] = piece[(i + 1) % 3];
    const side = ([a, b]) => (u - x) * (b - z) - (v - z) * (a - x);
    const kept = [];
    let prev = points.at(-1), last = side(prev);
    for (const p of points) {
      const next = side(p);
      if ((next < 0) !== (last < 0)) {
        const t = last / (last - next);
        kept.push([prev[0] + t * (p[0] - prev[0]), prev[1] + t * (p[1] - prev[1])]);
      }
      if (next >= 0) kept.push(p);
      prev = p;
      last = next;
    }
    points = kept;
  }
  return points;
}

// A clipped road centre line can still have its paint and round caps
// outside the limit. Split only triangles near the survey perimeter.
export function clipGround(flat, boundary) {
  const edges = boundary.map((p, i) => boxOf([p, boundary[(i + 1) % boundary.length]]));
  const pieces = ShapeUtils.triangulateShape(boundary.map(p => new Vector2(...p)), []).map(indices => {
    const ring = indices.map(i => boundary[i]);
    return { ring: area2(ring) > 0 ? ring : ring.reverse(), box: boxOf(ring) };
  });
  const result = new Flat();
  const p = flat.at;
  for (let i = 0; i < p.length; i += 9) {
    const x = p[i], z = p[i + 2], u = p[i + 3], v = p[i + 5], a = p[i + 6], b = p[i + 8];
    const left = Math.min(x, u, a), right = Math.max(x, u, a);
    const top = Math.min(z, v, b), bottom = Math.max(z, v, b);
    const overlaps = box => left <= box.maxX && right >= box.minX && top <= box.maxZ && bottom >= box.minZ;
    if (!edges.some(overlaps)) {
      if (within(boundary, x, z)) result._tri(x, z, u, v, a, b);
      continue;
    }
    for (const { ring, box } of pieces) {
      if (!overlaps(box)) continue;
      const poly = intersect([[x, z], [u, v], [a, b]], ring);
      for (let j = 2; j < poly.length; j++) result._tri(...poly[0], ...poly[j - 1], ...poly[j]);
    }
  }
  return result;
}
