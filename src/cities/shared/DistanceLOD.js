import { BufferAttribute, BufferGeometry } from 'three';

// First sight uses the nominal distance. Apply each boundary independently
// so a cut can cross several tiers without stepping through them.
export function tierBoundary(at, tier, previous, lod) {
  if (previous === undefined) return at;
  if (previous < tier) return at + lod.hysteresis;
  const margin = tier === 3 ? lod.distantReturnHysteresis ?? lod.returnHysteresis : lod.returnHysteresis;
  return at - (margin ?? 0);
}

// On approach the distant tier must release no later than the far tier.
// Both chunk selection and instance searches rely on that ordering.
export function validDistantReturn({ distantAt, farAt, returnHysteresis = 0, distantReturnHysteresis: margin }) {
  return margin === undefined || (Number.isFinite(distantAt) && Number.isFinite(margin) &&
    margin >= 0 && distantAt - margin >= farAt - returnHysteresis);
}

// The outermost distance at which another instance could need a finer
// tier. Hysteresis always uses the last frame, not the current candidate.
export function detailRadius(tier, previous, lod) {
  const at = tier === 3 ? lod.distantAt ?? Infinity : tier === 2 ? lod.farAt ?? Infinity : lod.midAt;
  return tierBoundary(at, tier, previous, lod);
}

// Exact within the radius. A larger result is a lower bound sufficient
// to reject all finer tiers. Pass null for y to measure on the ground.
export function distanceToBox(box, position, y, radius) {
  // A gap beyond the search radius on any active axis rules out
  // finer tiers. Keep the full calculation for gaps that may underflow.
  const z = position.z;
  const dz = Math.max(box.min.z - z, 0, z - box.max.z);
  if (dz > radius && dz >= Number.EPSILON) return dz;
  const x = position.x;
  const dx = Math.max(box.min.x - x, 0, x - box.max.x);
  if (dx > radius && dx >= Number.EPSILON) return dx;
  let dy = 0;
  if (y !== null) {
    dy = Math.max(box.min.y - y, 0, y - box.max.y);
    if (dy > radius && dy >= Number.EPSILON) return dy;
  }
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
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

// After selecting a chunk tier, only its neighboring boundaries can be
// reached first. A far-only chunk goes straight from level 0 to level 2.
export function chunkTierMargin(distance, level, lod) {
  if (level === 0) return detailRadius(lod.midAt === Infinity ? 2 : 1, level, lod) - distance;
  const inward = distance - detailRadius(level, level, lod);
  if (level === 3 || (level === 2 && lod.distantAt === undefined)) return inward;
  return Math.min(inward, detailRadius(level + 1, level, lod) - distance);
}

// Power-of-two sizes allow masking. Keep the ring large enough for the
// full lookback window plus the triangle currently being inserted.
const DISTANT_FACES = 16;
// Static batches and cached range remaps can search farther than whole-mesh LOD.
const STATIC_FACES = 80;
const BUCKETS = 512;
const RING = 256;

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

function copyIndices(source, start, end, target, offset, base = 0) {
  for (let i = start; i < end; i++) target[offset++] = source ? source[i] : base + i;
  return offset;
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

/**
 * CityChunks build result for a single static, opaque Mesh. Both distance
 * tiers share its attributes and material. Give each distinct index its own
 * draw window so camera compaction can resume after a tier change.
 * Use the same vertex restrictions as compactLevels. Derive any range sizes
 * from each tier's index, since collapsed triangles can disappear.
 */
export function staticMeshTiers(group) {
  const result = { group };
  if (!group.isMesh || group.isInstancedMesh || group.isSkinnedMesh || group.isBatchedMesh ||
      group.children.length || Array.isArray(group.material) || group.material.transparent ||
      group.material.wireframe || group.material.displacementMap) return result;
  const levels = compactLevels(group.geometry, true);
  if (!levels) return result;
  // Combine collapsed-face removal with adjacent reuse for the mid tier.
  // Missing tiers already fall back to the preceding mesh in CityChunks.
  if (levels[2] !== group.geometry) {
    result.mid = group.clone(false);
    result.mid.geometry = levels[2];
  }
  if (levels[3] !== levels[2]) {
    result.far = group.clone(false);
    result.far.geometry = levels[3];
  }
  return result;
}

function sameYZ(positions, i, j) {
  return positions[i + 1] === positions[j + 1] && positions[i + 2] === positions[j + 2];
}

// Use the same bounded corner search for whole meshes and independently
// packed runs. A run starts with implicit indices relative to its own base.
function cornerMatcher(positions, otherAttrs, index, count, indexBuffer, size = 3) {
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
  return function reuse(indices, faces, fromSource, base = 0, length = indices?.length ?? count) {
    // Store one-based corner offsets (zero means empty) in a single table:
    // bucket heads first, followed by the ring of links to older corners.
    // The number of corners can exceed the number of distinct vertices.
    const OffsetArray = length <= 65535 ? Uint16Array : Uint32Array;
    const links = faces > 1 && typeof positions[0] === 'number' ? takeLinks(OffsetArray) : null;
    // Unindexed corners already have their source order. Materialize that
    // order only if a match changes it, then search the remapped corners.
    let result = indices, originals;
    // Only the lookup table needs the first face. A direct search has
    // no earlier corners to compare until the second face.
    for (let face = links ? 0 : size; face < length; face += size) {
      let start = Math.max(0, face - faces * size), last = face - 1;
      for (let j = face, end = Math.min(face + size, length); j < end; j++) {
        const vertex = indices ? indices[j] : base + j, offset = vertex * 3;
        const x = positions[offset];
        let y, z;
        let k = last, match = vertex;
        if (links) {
          y = positions[offset + 1];
          z = positions[offset + 2];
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
          const candidate = result ? result[k] : base + k;
          // Until the first remap the candidate is already the original.
          // Afterward an original reference still wins over its remap.
          if (candidate === vertex || (originals && originals[k] === vertex)) {
            match = vertex;
          } else if (candidate !== match) {
            const at = candidate * 3;
            // The hash already needed all three coordinates. Direct
            // searches can wait for an X match before reading Y and Z.
            if (positions[at] !== x) continue;
            const same = links ? positions[at + 1] === y && positions[at + 2] === z : sameYZ(positions, offset, at);
            if (!same) continue;
            if (sameOtherAttributes(vertex, candidate)) match = candidate;
          }
          // Each surviving triangle has distinct positions. Even a seam
          // consumes this position, so later corners can skip that endpoint.
          if (faces === 1) {
            if (k === last) last--;
            else if (k === start) start++;
            break;
          }
        }
        if (result === indices) {
          if (match === vertex) continue;
          // Trimming an unindexed source only removes faces, so its mid
          // indices cannot repeat. The far tier can introduce repeats.
          if (index || faces > 1) originals = indices;
          // Copy just the unchanged prefix before writing the remap.
          result = indexBuffer(length, indices, fromSource);
          copyIndices(indices, 0, j, result, 0, base);
        }
        result[j] = match;
      }
    }
    if (links) spareLinks.set(OffsetArray, links);
    return result;
  };
}

function unindexedMatcher(position, other, ArrayType, size) {
  return cornerMatcher(position.array, other, null, position.count, length => new ArrayType(length), size);
}

// A complete static batch can use the same bounded search as a visible
// range. The caller supplies word views so even signed zero stays distinct.
export function staticCornerIndices({ position, ...attrs }, ArrayType, wide, size) {
  const reuse = unindexedMatcher(position, Object.values(attrs), ArrayType, size);
  return reuse(null, wide ? STATIC_FACES : 1, false);
}

// A packed range keeps its original length, including collapsed faces, so
// neighboring ranges never move on a tier change. Search only on first use.
// The resulting indices are absolute and can be copied to any draw slot.
export function rangeMatcher(geometry, ArrayType) {
  const { position, ...attrs } = geometry.attributes;
  const other = Object.values(attrs);
  if (geometry.index || position.itemSize !== 3 || position.isInterleavedBufferAttribute ||
      other.some(a => a.isInterleavedBufferAttribute) || Object.keys(geometry.morphAttributes).length) return;
  const reuse = unindexedMatcher(position, other, ArrayType);
  // Reuse across long strips and fans, stopping at the range boundary.
  return (first, length, tier) => reuse(null, tier === 1 ? 1 : STATIC_FACES, false, first, length);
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
  // Each corner belongs to two edges. Read X once per corner and only
  // compare the other components on edges that could have collapsed.
  function collapsed(i, j, k) {
    const ax = positions[i], bx = positions[j];
    if (ax === bx && sameYZ(positions, i, j)) return true;
    const cx = positions[k];
    return (bx === cx && sameYZ(positions, j, k)) || (cx === ax && sameYZ(positions, k, i));
  }
  // Unindexed tiers only reference 0 through count - 1. Reserve the
  // all-ones index for WebGL primitive restart at each width.
  const NarrowArray = index || count > 65535 ? null : count <= 255 ? Uint8Array : Uint16Array;
  function indexBuffer(length, indices, fromSource) {
    // Only an original packed buffer needs a restart-index scan.
    if (NarrowArray) return new NarrowArray(length);
    if (indices instanceof Uint16Array && (!fromSource || !indices.includes(65535))) return new Uint16Array(length);
    return new Array(length);
  }

  const reuse = cornerMatcher(positions, otherAttrs, index, count, indexBuffer);
  function variant(indices) {
    const g = new BufferGeometry();
    for (const name of names) g.setAttribute(name, attributes[name]);
    g.setIndex(ArrayBuffer.isView(indices) ? new BufferAttribute(indices, 1) : indices);
    return g;
  }

  let levels = prefixes[2] ?? prefixes[1], indices;
  if (!levels) {
    // Record the runs between collapsed faces. Once we know the exact
    // length, narrow indices can go straight into their final buffer.
    const source = index && readIndices(index);
    let runs, start = 0, kept = 0;
    for (let i = 0; i < count; i += 3) {
      const a = source ? source[i] : i;
      const b = source ? source[i + 1] : i + 1;
      const c = source ? source[i + 2] : i + 2;
      if (!collapsed(a * 3, b * 3, c * 3)) continue;
      runs ??= [];
      if (start < i) {
        runs.push(start, i);
        kept += i - start;
      }
      start = i + 3;
    }
    if (runs) {
      indices = indexBuffer(kept + Math.max(0, count - start), source, true);
      let offset = 0;
      for (let i = 0; i < runs.length; i += 2) {
        offset = copyIndices(source, runs[i], runs[i + 1], indices, offset);
      }
      copyIndices(source, start, count, indices, offset);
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
    const next = reuse(indices, levels.length === 2 ? 1 : DISTANT_FACES, previous === geometry);
    levels = [...levels, next === indices ? previous : variant(next)];
    prefixes[levels.length - 1] = levels;
    indices = next;
  }
  // Once all tiers exist, only their stable lists are needed.
  if (tier === 3) entry.names = entry.otherAttrs = null;
  return levels;
}
