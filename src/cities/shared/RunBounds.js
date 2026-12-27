import { Box3, Frustum, Vector3 } from 'three';

// Nearby objects and faces are often authored together. One conservative
// box per run lets us reject its members without sorting the source.
export function runBounds(boxes, size) {
  const runs = [];
  if (boxes.length <= size) return runs;
  for (let start = 0; start < boxes.length; start += size) {
    const bounds = new Box3(), end = Math.min(start + size, boxes.length);
    for (let i = start; i < end; i++) bounds.union(boxes[i]);
    runs.push(bounds);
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

  // Reject first so hidden groups never need nearest-corner tests.
  // Both loops visit only active planes, lowest set bit first.
  const { min, max } = box;
  for (let bits = mask; bits; bits &= bits - 1) {
    const i = 31 - Math.clz32(bits & -bits);
    if (outsidePlane(view.planes[i], min, max)) return -1;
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
