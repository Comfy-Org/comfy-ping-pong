import { Box3 } from 'three';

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

// -1 rejects the box, 0 accepts all descendants. Custom views can still
// use plain intersection tests without exposing individual camera planes.
export function clipMask(view, box, mask, leaf = false) {
  if (view.clipBox) return view.clipBox(box, mask, leaf);
  if (!view.intersectsBox(box)) return -1;
  return !leaf && view.containsBox?.(box) ? 0 : mask;
}
