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

export const area2 = (ring) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return a;
};

export const boxOf = (points) => {
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const [x, z] of points) {
    if (x < box.minX) box.minX = x;
    if (x > box.maxX) box.maxX = x;
    if (z < box.minZ) box.minZ = z;
    if (z > box.maxZ) box.maxZ = z;
  }
  return box;
};

// ------------------------------------------------------------------ a footprint, as boxes

/**
 * A footprint as boxes ({ minX, maxX, minZ, maxZ }): a row every `step` metres, each row as wide as
 * the shape is anywhere in it, and rows that are the same width joined into one box (a building
 * that's square to the scene is a single box). None is wider than `most`: the map in the corner of
 * the stream leaves out anything wider as a stand-in for a whole block (stream/Minimap.js).
 */
export function strips(shape, { step = 1.25, most = 40, name = 'wall' } = {}) {
  const { minZ, maxZ } = boxOf(shape);
  const out = [];
  let open = [];
  for (let z0 = Math.floor(minZ / step) * step; z0 < maxZ; z0 += step) {
    const z1 = z0 + step;
    const lines = [Math.max(z0, minZ) + 1e-3, (Math.max(z0, minZ) + Math.min(z1, maxZ)) / 2, Math.min(z1, maxZ) - 1e-3].map((z) => across(shape, z));
    // The row's runs: where the three lines agree on how many there are, each run at its widest; otherwise all of them, run together.
    let runs;
    if (lines.every((l) => l.length === lines[1].length)) runs = lines[1].map((_, i) => [Math.min(...lines.map((l) => l[i][0])), Math.max(...lines.map((l) => l[i][1]))]);
    else {
      runs = [];
      for (const run of lines.flat().sort((a, b) => a[0] - b[0])) {
        if (runs.length && run[0] <= runs.at(-1)[1]) runs.at(-1)[1] = Math.max(runs.at(-1)[1], run[1]);
        else runs.push([...run]);
      }
    }
    const next = [];
    for (const [x0, x1] of runs) {
      if (!(x1 - x0 > 0.02)) continue;
      const same = open.find((b) => Math.abs(b.minX - x0) < 0.06 && Math.abs(b.maxX - x1) < 0.06);
      if (same) {
        same.maxZ = z1;
        next.push(same);
        continue;
      }
      const box = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, name };
      out.push(box);
      next.push(box);
    }
    open = next;
  }
  const cut = [];
  for (const b of out) {
    const n = Math.ceil((b.maxX - b.minX) / most);
    if (n <= 1) cut.push(b);
    else for (let i = 0; i < n; i++) cut.push({ ...b, minX: b.minX + ((b.maxX - b.minX) * i) / n, maxX: b.minX + ((b.maxX - b.minX) * (i + 1)) / n });
  }
  return cut;
}

/** Is [x, z] inside a shape (and not in one of its holes)? */
export function within(shape, x, z, holes = []) {
  const inside = (ring) => {
    let on = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j];
      const [bx, bz] = ring[i];
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
    }
    return on;
  };
  return inside(shape) && !holes.some(inside);
}

// Minimap needs interleaved XZ coordinates and their bounds.
export function mapShape(points, more) {
  const pts = new Float32Array(points.length * 2);
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  points.forEach(([x, z], i) => {
    pts[2 * i] = x;
    pts[2 * i + 1] = z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  });
  return { pts, box: [minX, minZ, maxX, maxZ], ...more };
}
