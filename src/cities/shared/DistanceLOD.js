import { BufferAttribute, BufferGeometry, Uint16BufferAttribute } from 'three';

// First sight uses the nominal distance. Apply each boundary independently
// so a cut can cross several tiers without stepping through them.
export function tierBoundary(at, tier, previous, lod) {
  if (previous === undefined) return at;
  return previous < tier ? at + lod.hysteresis : at - (lod.returnHysteresis ?? 0);
}

// The outermost distance at which another instance could need a finer
// tier. Hysteresis always uses the last frame, not the current candidate.
export function detailRadius(tier, previous, lod) {
  const at = tier === 3 ? lod.distantAt ?? Infinity : tier === 2 ? lod.farAt : lod.midAt;
  return tierBoundary(at, tier, previous, lod);
}

export function levelAt(distance, previous, lod) {
  // Hysteresis preserves boundary order. Test far first so near and mid
  // never check distant, and a far-only chunk needs just one test outside.
  if (distance > detailRadius(2, previous, lod)) {
    const at = lod.distantAt;
    return at != null && distance > tierBoundary(at, 3, previous, lod) ? 3 : 2;
  }
  return distance > detailRadius(1, previous, lod) ? 1 : 0;
}

// A shared source may be used by both three-tier and four-tier batches.
const standard = new WeakMap(), extended = new WeakMap();

/**
 * Lossless tiers for opaque, static triangle batches with ordinary materials.
 * Mid skips collapsed triangles (two identical positions). Far also reuses
 * exact vertex records across adjacent faces. The optional distant tier
 * looks back 16 faces to share corners across strips and fans. Only the
 * index changes, preserving winding, seams and draw order for both passes.
 * Do not opt in shaders that displace vertices or depend on gl_VertexID.
 */
export function compactLevels(geometry, distant = false) {
  const cache = distant ? extended : standard;
  if (cache.has(geometry)) return cache.get(geometry);
  const { index, attributes, drawRange, morphAttributes } = geometry;
  const attrs = Object.values(attributes);
  const p = attributes.position;
  if (!p || p.itemSize !== 3 || drawRange.start || drawRange.count !== Infinity ||
      Object.keys(morphAttributes).length || attrs.some(a => a.isInterleavedBufferAttribute)) return null;
  const count = index ? index.count : p.count;
  const positions = p.array;
  function samePosition(a, b) {
    const i = a * 3, j = b * 3;
    return positions[i] === positions[j] && positions[i + 1] === positions[j + 1] &&
      positions[i + 2] === positions[j + 2];
  }
  function sameOtherAttributes(a, b) {
    for (const attr of attrs) {
      if (attr === p) continue;
      const { array, itemSize } = attr;
      for (let j = 0; j < itemSize; j++) {
        if (array[a * itemSize + j] !== array[b * itemSize + j]) return false;
      }
    }
    return true;
  }
  // A bounded window keeps setup linear. Reuse only a complete match,
  // including normals, UVs, colours and any custom vertex attributes.
  function reuse(indices, faces) {
    // For the distant tier, link corners in the same position bucket.
    // The ring holds the search window plus the triangle being inserted.
    const latest = faces > 1 && typeof positions[0] === 'number' ? new Int32Array(128).fill(-1) : null;
    const previous = latest && new Int32Array((faces + 1) * 3);
    let result = indices;
    for (let face = 0; face < indices.length; face += 3) {
      const start = Math.max(0, face - faces * 3);
      for (let j = face; j < face + 3; j++) {
        const vertex = indices[j], offset = vertex * 3;
        const x = positions[offset], y = positions[offset + 1], z = positions[offset + 2];
        let k = face - 1, match = vertex;
        if (latest) {
          // Mix all axes so flat surfaces spread across buckets. Collisions
          // only add candidates: exact coordinates and attributes decide.
          const key = (x * 997 + y * 991 + z * 983) & (latest.length - 1);
          k = latest[key];
          previous[j % previous.length] = k;
          latest[key] = j;
        }
        // Walk newest to oldest, keeping the earliest match as before.
        for (; k >= start; k = previous ? previous[k % previous.length] : k - 1) {
          if (k >= face) continue;
          const candidate = result[k], at = candidate * 3;
          if (positions[at] !== x || positions[at + 1] !== y || positions[at + 2] !== z) continue;
          if (indices[k] === vertex || candidate === vertex) match = vertex;
          else if (sameOtherAttributes(vertex, candidate)) match = candidate;
          // Collapsed triangles are gone, so the adjacent face has at most
          // one corner at this position, even when its attributes differ.
          if (faces === 1) break;
        }
        if (match !== vertex) {
          if (result === indices) result = Array.isArray(indices) ? indices.slice() : Array.from(indices);
          result[j] = match;
        }
      }
    }
    return result;
  }

  // Non-indexed triangles can only reference vertices 0 through count - 1.
  // Reserve 65535 for primitive restart. Skip Three's full index-width scan
  // for each tier when even the original vertex list fits in 16 bits.
  const narrow = !index && count <= 65535;
  function variant(indices) {
    const g = new BufferGeometry();
    for (const [name, attr] of Object.entries(attributes)) g.setAttribute(name, attr);
    g.setIndex(narrow ? new Uint16BufferAttribute(indices, 1) : indices);
    return g;
  }

  // Share the first three tiers between batches. A later distant request
  // can search the far index directly, without repeating either earlier pass.
  let levels = standard.get(geometry), far;
  if (levels === undefined) {
    const mid = [];
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      if (samePosition(a, b) || samePosition(b, c) || samePosition(c, a)) continue;
      mid.push(a, b, c);
    }
    const middle = mid.length === count ? geometry : variant(mid);
    far = reuse(mid, 1);
    levels = [geometry, middle, far === mid ? middle : variant(far)];
    const result = levels[2] === geometry ? null : levels;
    standard.set(geometry, result);
    if (!distant) return result;
  }

  if (!far) {
    levels ??= [geometry, geometry, geometry];
    const attr = levels[2].index;
    // An unchanged source may have a custom index reader or no index.
    far = attr && attr.itemSize === 1 && !attr.normalized && attr.getX === BufferAttribute.prototype.getX
      ? attr.array : Array.from({ length: count }, (_, i) => attr ? attr.getX(i) : i);
  }
  const last = reuse(far, 16);
  const result = last === far && levels[2] === geometry ? null :
    [...levels, last === far ? levels[2] : variant(last)];
  extended.set(geometry, result);
  return result;
}
