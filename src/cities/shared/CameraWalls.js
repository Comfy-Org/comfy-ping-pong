/**
 * Index a finished street's static walls. Keep the camera's list in cell
 * order, breaking ties in collider order, even for walls spanning many cells.
 * The extra margin covers movement between queries on either axis.
 */
export function cameraWalls(colliders, output, { cell, reach, margin }) {
  if (![cell, reach, margin].every(Number.isFinite) || cell <= 0 || reach < 0 || margin < 0) {
    throw new RangeError('Invalid camera wall grid dimensions');
  }
  const cells = new Map(), seen = new Set();
  const tile = n => Math.floor(n / cell);
  for (const wall of colliders) {
    if (wall.name !== 'wall') continue;
    const right = tile(wall.maxX), bottom = tile(wall.maxZ);
    for (let i = tile(wall.minX); i <= right; i++) {
      for (let j = tile(wall.minZ); j <= bottom; j++) {
        const key = `${i},${j}`;
        const list = cells.get(key);
        if (list) list.push(wall);
        else cells.set(key, [wall]);
      }
    }
  }

  const radius = reach + margin;
  let lastX = Infinity, lastZ = Infinity;
  return (x, z) => {
    if (Math.abs(lastX - x) < margin && Math.abs(lastZ - z) < margin) return;
    lastX = x;
    lastZ = z;
    output.length = 0;
    seen.clear();
    const right = tile(x + radius), bottom = tile(z + radius);
    for (let i = tile(x - radius); i <= right; i++) {
      for (let j = tile(z - radius); j <= bottom; j++) {
        const list = cells.get(`${i},${j}`);
        if (!list) continue;
        for (const wall of list) {
          if (wall.maxX <= x - radius || wall.minX >= x + radius ||
              wall.maxZ <= z - radius || wall.minZ >= z + radius || seen.has(wall)) continue;
          seen.add(wall);
          output.push(wall);
        }
      }
    }
  };
}
