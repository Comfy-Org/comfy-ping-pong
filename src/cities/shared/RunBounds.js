import { Box3, Frustum, Vector3 } from 'three';

// For affine transforms each input axis contributes independently to the
// world extrema. Keep Three's XYZ addition order, even for shear or reflection.
export function transformedBounds(box, matrix, bounds = new Box3()) {
  const e = matrix.elements;
  if (e[3] !== 0 || e[7] !== 0 || e[11] !== 0 || e[15] !== 1 || box.isEmpty()) {
    return bounds.copy(box).applyMatrix4(matrix);
  }
  // Ranges transform in place. Read both corners before writing any axis.
  const { x: minX, y: minY, z: minZ } = box.min;
  const { x: maxX, y: maxY, z: maxZ } = box.max;
  for (let i = 0; i < 3; i++) {
    const x0 = e[i] * minX, x1 = e[i] * maxX;
    const y0 = e[i + 4] * minY, y1 = e[i + 4] * maxY;
    const z0 = e[i + 8] * minZ, z1 = e[i + 8] * maxZ;
    bounds.min.setComponent(i, Math.min(x0, x1) + Math.min(y0, y1) + Math.min(z0, z1) + e[i + 12]);
    bounds.max.setComponent(i, Math.max(x0, x1) + Math.max(y0, y1) + Math.max(z0, z1) + e[i + 12]);
  }
  return bounds;
}

// Nearby objects and faces are often authored together. One conservative
// box per run lets us reject its members without sorting the source.
export function runBounds(boxes, size) {
  const runs = [];
  if (boxes.length <= size) return runs;
  for (let start = 0; start < boxes.length; start += size) {
    // Seed from the first child and write the parent only once. Keep
    // its corners independent even when the final run has one child.
    const first = boxes[start], end = Math.min(start + size, boxes.length);
    let { x: minX, y: minY, z: minZ } = first.min;
    let { x: maxX, y: maxY, z: maxZ } = first.max;
    for (let i = start + 1; i < end; i++) {
      const { min, max } = boxes[i];
      minX = Math.min(minX, min.x);
      minY = Math.min(minY, min.y);
      minZ = Math.min(minZ, min.z);
      maxX = Math.max(maxX, max.x);
      maxY = Math.max(maxY, max.y);
      maxZ = Math.max(maxZ, max.z);
    }
    runs.push(new Box3(new Vector3(minX, minY, minZ), new Vector3(maxX, maxY, maxZ)));
  }
  return runs;
}

export const ALL_PLANES = 0x3f;
const corner = new Vector3();

function outsidePlane(plane, min, max) {
  const { x, y, z } = plane.normal;
  corner.set(x > 0 ? max.x : min.x, y > 0 ? max.y : min.y, z > 0 ? max.z : min.z);
  return plane.distanceToPoint(corner) < 0;
}

// Return the separating plane, or -1 if the box intersects. A hint can
// reject a box early, but accepting it always requires all six planes.
export function rejectingPlane(view, box, first) {
  if (view.intersectsBox !== Frustum.prototype.intersectsBox) return view.intersectsBox(box) ? -1 : 0;
  const { min, max } = box;
  if (outsidePlane(view.planes[first], min, max)) return first;
  for (let i = 0; i < 6; i++) {
    if (i !== first && outsidePlane(view.planes[i], min, max)) return i;
  }
  return -1;
}

// -1 rejects the box, 0 accepts all descendants. Custom views can still
// use plain intersection tests without exposing individual camera planes.
export function clipMask(view, box, mask, leaf = false) {
  if (view.clipBox) return view.clipBox(box, mask, leaf);
  if (view.intersectsBox !== Frustum.prototype.intersectsBox) {
    if (!view.intersectsBox(box)) return -1;
    return !leaf && view.containsBox?.(box) ? 0 : mask;
  }

  return Math.max(-1, clipPlanes(view, box, mask, leaf, 0));
}

// Select once for a batch. Native frustums report the negated separating
// bit on rejection so siblings can try it first. Custom views ignore hints.
export function clipperFor(view) {
  return view && !view.clipBox && view.intersectsBox === Frustum.prototype.intersectsBox ? clipPlanes : clipMask;
}

function clipPlanes(view, box, mask, leaf, hint) {
  // A sibling's separating plane only changes test order. The parent
  // may already have resolved it, and containment still needs every bit.
  const { min, max } = box;
  const first = mask & hint;
  if (first && outsidePlane(view.planes[31 - Math.clz32(first)], min, max)) return -first;
  for (let bits = mask ^ first; bits; bits &= bits - 1) {
    const bit = bits & -bits;
    if (outsidePlane(view.planes[31 - Math.clz32(bit)], min, max)) return -bit;
  }
  if (leaf) return mask;

  // Children can skip every plane that contains the whole group.
  for (let bits = mask; bits; bits &= bits - 1) {
    const bit = bits & -bits;
    const plane = view.planes[31 - Math.clz32(bit)];
    const { x, y, z } = plane.normal;
    corner.set(x > 0 ? min.x : max.x, y > 0 ? min.y : max.y, z > 0 ? min.z : max.z);
    if (plane.distanceToPoint(corner) >= 0) mask &= ~bit;
  }
  return mask;
}
