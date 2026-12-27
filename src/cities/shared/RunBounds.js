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
