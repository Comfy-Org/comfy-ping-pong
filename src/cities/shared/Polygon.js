/** Return the spans [[x0, x1], …] inside an XZ ring at z, left to right. */
export function across(shape, z) {
  const xs = [];
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, az] = shape[j];
    const [bx, bz] = shape[i];
    if (az > z !== bz > z) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
  }
  xs.sort((a, b) => a - b);
  const runs = [];
  for (let i = 0; i + 1 < xs.length; i += 2) runs.push([xs[i], xs[i + 1]]);
  return runs;
}

// Keep only spans inside the ring for the whole strip, including the
// clearance on each side. Sample either side of turns to catch notches
// and preserve disjoint spans in the same row.
export function appendWalkableRows(rects, ring, start, end, clearance, step = 1) {
  if (![start, end, step, clearance].every(Number.isFinite) || step <= 0 || clearance < 0) {
    throw new RangeError('Invalid walkable row dimensions');
  }
  const turns = ring.flatMap(([, z]) => [z - 0.001, z + 0.001]);
  for (let minZ = start; minZ < end; minZ += step) {
    const maxZ = Math.min(minZ + step, end);
    if (maxZ <= minZ) throw new RangeError('Walkable row step too small');
    const lo = minZ - clearance, hi = maxZ + clearance;
    let runs = across(ring, lo);
    for (const z of [hi, ...turns.filter(t => t > lo && t < hi)]) {
      const spans = across(ring, z);
      runs = runs.flatMap(([a, b]) => spans.map(([c, d]) => [Math.max(a, c), Math.min(b, d)])
        .filter(([l, r]) => r - l > 2 * clearance));
    }
    for (const [a, b] of runs) {
      const minX = a + clearance, maxX = b - clearance;
      const last = rects.at(-1);
      if (last?.maxZ === minZ && last.minX === minX && last.maxX === maxX) last.maxZ = maxZ;
      else rects.push({ minX, maxX, minZ, maxZ });
    }
  }
}
