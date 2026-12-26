import { BufferGeometry } from 'three';

// Extend the previous tier only on the way out. A cut can skip tiers.
export function levelAt(distance, previous, { midAt, farAt, hysteresis }) {
  if (distance > farAt + (previous < 2 ? hysteresis : 0)) return 2;
  if (distance > midAt + (previous === 0 ? hysteresis : 0)) return 1;
  return 0;
}

const cache = new WeakMap();

/**
 * Lossless tiers for opaque, static triangle batches with ordinary materials.
 * Mid skips collapsed triangles (two identical positions). Far also reuses
 * exact vertex records across adjacent faces. Keep winding, seams and draw
 * order. Only the index changes, so the same tiers work for shadow passes.
 * Do not opt in shaders that displace vertices or depend on gl_VertexID.
 */
export function compactLevels(geometry) {
  if (cache.has(geometry)) return cache.get(geometry);
  const { index, attributes, drawRange, morphAttributes } = geometry;
  const attrs = Object.values(attributes);
  const p = attributes.position;
  if (!p || p.itemSize !== 3 || drawRange.start || drawRange.count !== Infinity ||
      Object.keys(morphAttributes).length || attrs.some(a => a.isInterleavedBufferAttribute)) return null;
  const count = index ? index.count : p.count;
  const same = (attr, a, b) => {
    const { array, itemSize } = attr;
    for (let j = 0; j < itemSize; j++) {
      if (array[a * itemSize + j] !== array[b * itemSize + j]) return false;
    }
    return true;
  };
  const mid = [];
  for (let i = 0; i < count; i += 3) {
    const a = index ? index.getX(i) : i;
    const b = index ? index.getX(i + 1) : i + 1;
    const c = index ? index.getX(i + 2) : i + 2;
    if (same(p, a, b) || same(p, b, c) || same(p, c, a)) continue;
    mid.push(a, b, c);
  }

  // Compare with the preceding triangle only. This catches the two
  // halves of a quad in linear time, without rounding any attributes.
  const far = mid.slice();
  let reused = false;
  for (let face = 3; face < mid.length; face += 3) {
    for (let j = face; j < face + 3; j++) {
      for (let k = face - 3; k < face; k++) {
        if (mid[j] === mid[k] || !same(p, mid[j], mid[k])) continue;
        if (attrs.every(attr => same(attr, mid[j], mid[k]))) {
          far[j] = far[k];
          reused = true;
          break;
        }
      }
    }
  }

  function variant(indices) {
    const g = new BufferGeometry();
    for (const [name, attr] of Object.entries(attributes)) g.setAttribute(name, attr);
    g.setIndex(indices);
    return g;
  }
  const middle = mid.length === count ? geometry : variant(mid);
  const levels = middle === geometry && !reused ? null : [geometry, middle, reused ? variant(far) : middle];
  cache.set(geometry, levels);
  return levels;
}
