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

// Power-of-two sizes allow masking. Keep the ring large enough for the
// full lookback window plus the triangle currently being inserted.
const DISTANT_FACES = 16;
const BUCKETS = 512;
const RING = 64;

// Keep one spare per offset width. An attribute getter can start a nested
// search, so the active table must stay out of the pool until we're done.
const spareLinks = new Map();
function takeLinks(OffsetArray) {
  const links = spareLinks.get(OffsetArray);
  if (!links) return new OffsetArray(BUCKETS + RING);
  spareLinks.set(OffsetArray, null);
  // Clearing the heads makes every old ring entry unreachable.
  return links.fill(0, 0, BUCKETS);
}

// A static source can reach each tier on a different frame. Share its
// attribute layout across those requests without extending its lifetime.
const prepared = new WeakMap();

// Read ordinary packed indices in place. Other layouts and custom readers
// need their decoded values in the same order as the source.
function readIndices(attr) {
  if (attr.itemSize === 1 && !attr.normalized && attr.getX === BufferAttribute.prototype.getX &&
      attr.array.length === attr.count) return attr.array;
  return Array.from({ length: attr.count }, (_, i) => attr.getX(i));
}

function indexPrefix(count, source, narrow = false) {
  const indices = narrow ? new Uint16Array(count) : new Array(count);
  for (let i = 0; i < count; i++) indices[i] = source ? source[i] : i;
  return indices;
}

/**
 * Lossless tiers for opaque, static triangle batches with ordinary materials.
 * Mid skips collapsed triangles (two identical positions). Far also reuses
 * exact vertex records across adjacent faces. The optional distant tier
 * looks back 16 faces to share corners across strips and fans. Only the
 * index changes, preserving winding, seams and draw order for both passes.
 * Do not opt in shaders that displace vertices or depend on gl_VertexID.
 */
export function compactLevels(geometry, distant = false) {
  const levels = levelsThrough(geometry, distant ? 3 : 2);
  return levels && levels.at(-1) !== geometry ? levels : null;
}

// Keep a stable prefix for each request. Identical entries let the caller
// skip a boundary without ruling out a change at a still-unbuilt tier.
export function levelsThrough(geometry, tier) {
  let entry = prepared.get(geometry);
  const cached = entry?.prefixes[tier];
  if (cached) return cached;
  const { index, attributes, drawRange, morphAttributes } = geometry;
  const p = attributes.position;
  if (!p || p.itemSize !== 3 || drawRange.start || drawRange.count !== Infinity ||
      Object.keys(morphAttributes).length) return null;
  // Each variant shares every attribute. Only the non-position attributes
  // need comparing after two corners have matched on XYZ.
  if (!entry) {
    const names = Object.keys(attributes);
    const otherAttrs = [];
    for (const name of names) {
      const attr = attributes[name];
      if (attr.isInterleavedBufferAttribute) return null;
      if (attr !== p) otherAttrs.push(attr);
    }
    entry = { names, otherAttrs, prefixes: new Array(4) };
    prepared.set(geometry, entry);
  }
  const { names, otherAttrs, prefixes } = entry;
  const count = index ? index.count : p.count;
  const positions = p.array;
  function samePosition(a, b) {
    const i = a * 3, j = b * 3;
    return positions[i] === positions[j] && positions[i + 1] === positions[j + 1] &&
      positions[i + 2] === positions[j + 2];
  }
  function sameOtherAttributes(a, b) {
    for (let i = 0; i < otherAttrs.length; i++) {
      const { array, itemSize } = otherAttrs[i];
      for (let j = 0; j < itemSize; j++) {
        if (array[a * itemSize + j] !== array[b * itemSize + j]) return false;
      }
    }
    return true;
  }
  // A bounded window keeps setup linear. Reuse only a complete match,
  // including normals, UVs, colours and any custom vertex attributes.
  function reuse(indices, faces) {
    const length = indices?.length ?? count;
    // Store one-based corner offsets (zero means empty) in a single table:
    // bucket heads first, followed by the ring of links to older corners.
    // The number of corners can exceed the number of distinct vertices.
    const OffsetArray = length <= 65535 ? Uint16Array : Uint32Array;
    const links = faces > 1 && typeof positions[0] === 'number' ? takeLinks(OffsetArray) : null;
    // Unindexed corners already have their source order. Materialize that
    // order only if a match changes it, then search the remapped corners.
    let result = indices;
    for (let face = 0; face < length; face += 3) {
      const start = Math.max(0, face - faces * 3);
      for (let j = face; j < face + 3; j++) {
        const vertex = indices ? indices[j] : j, offset = vertex * 3;
        const x = positions[offset], y = positions[offset + 1], z = positions[offset + 2];
        let k = face - 1, match = vertex;
        if (links) {
          // Use distinct scales so small offsets and diagonal edges spread
          // across buckets. Exact coordinates and attributes still decide.
          const key = (x * 13007 + y * 7919 + z * 3571) & (BUCKETS - 1);
          const head = links[key];
          links[BUCKETS + (j & (RING - 1))] = head;
          links[key] = j + 1;
          k = head - 1;
        }
        // Walk newest to oldest, keeping the earliest match as before.
        for (; k >= start; k = links ? links[BUCKETS + (k & (RING - 1))] - 1 : k - 1) {
          if (k >= face) continue;
          const candidate = result ? result[k] : k;
          // An original reference wins even if its corner was remapped.
          // Otherwise, repeated references to the current match are proven.
          if (candidate === vertex || (indices && indices[k] === vertex)) {
            match = vertex;
          } else if (candidate !== match) {
            const at = candidate * 3;
            if (positions[at] !== x || positions[at + 1] !== y || positions[at + 2] !== z) continue;
            if (sameOtherAttributes(vertex, candidate)) match = candidate;
          }
          // Collapsed triangles are gone, so the adjacent face has at most
          // one corner at this position, even when its attributes differ.
          if (faces === 1) break;
        }
        if (match !== vertex) {
          // Remapping keeps the length fixed, so a narrow tier can write
          // straight into its final buffer without mutating the prior tier.
          if (!result) result = indexPrefix(length, null, narrow);
          else if (result === indices) {
            // A remap can only pick existing indices. Keep packed 16-bit
            // data unless Three may need to widen it for primitive restart.
            if (narrow || (indices instanceof Uint16Array && !indices.includes(65535))) {
              result = new Uint16Array(indices);
            } else result = Array.isArray(indices) ? indices.slice() : Array.from(indices);
          }
          result[j] = match;
        }
      }
    }
    if (links) spareLinks.set(OffsetArray, links);
    return result;
  }

  // Non-indexed triangles can only reference vertices 0 through count - 1.
  // Reserve 65535 for primitive restart. Skip Three's full index-width scan
  // for each tier when even the original vertex list fits in 16 bits.
  const narrow = !index && count <= 65535;
  function variant(indices) {
    const g = new BufferGeometry();
    for (const name of names) g.setAttribute(name, attributes[name]);
    if (indices instanceof Uint16Array) g.setIndex(new BufferAttribute(indices, 1));
    else g.setIndex(narrow ? new Uint16BufferAttribute(indices, 1) : indices);
    return g;
  }

  let levels = prefixes[2] ?? prefixes[1], indices;
  if (!levels) {
    // Keep the source untouched. Copy its prefix only on the first removal.
    const source = index && readIndices(index);
    for (let i = 0; i < count; i += 3) {
      const a = source ? source[i] : i;
      const b = source ? source[i + 1] : i + 1;
      const c = source ? source[i + 2] : i + 2;
      if (samePosition(a, b) || samePosition(b, c) || samePosition(c, a)) {
        indices ??= indexPrefix(i, source);
      } else indices?.push(a, b, c);
    }
    levels = [geometry, indices ? variant(indices) : geometry];
    prefixes[1] = levels;
    // On a camera cut, use the already packed mid tier for a packed source.
    // Keep custom readers' decoded values on the ordinary array path.
    if (source instanceof Uint16Array) indices = levels[1].index.array;
    else indices ??= source;
  }

  // Resume from the last prepared index. On a camera cut the intermediate
  // indices are still local, so each pass can feed the next directly.
  while (levels.length <= tier) {
    const previous = levels.at(-1);
    if (!indices && previous.index) indices = readIndices(previous.index);
    const next = reuse(indices, levels.length === 2 ? 1 : DISTANT_FACES);
    levels = [...levels, next === indices ? previous : variant(next)];
    prefixes[levels.length - 1] = levels;
    indices = next;
  }
  // Once all tiers exist, only their stable lists are needed.
  if (tier === 3) entry.names = entry.otherAttrs = null;
  return levels;
}
