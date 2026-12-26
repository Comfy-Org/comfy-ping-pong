/**
 * What stands in a walker's way, sorted by where it is.
 *
 * A city already keeps this for its own walker: boxes on the ground, { minX, maxX, minZ, maxZ }, that
 * world/Explore.js pushes your character out of (a street's `colliders`). A crowd asks the same
 * boxes the same question many more times a frame, so they're put in squares of ground first, and
 * a question only looks at the boxes in the squares it touches.
 *
 * Nothing here needs three.js, or a browser.
 */
export class Obstacles {
  /**
   * @param boxes the city's colliders, as Explore has them. They're read once, here.
   * @param cell how big a square of ground is (m)
   */
  constructor(boxes = [], cell = 8) {
    this.cell = cell;
    this.count = 0;
    this._cells = new Map();
    for (const box of boxes) {
      if (!box || !(box.maxX >= box.minX) || !(box.maxZ >= box.minZ)) continue;
      this.count++;
      const i1 = Math.floor(box.maxX / cell);
      const j1 = Math.floor(box.maxZ / cell);
      for (let i = Math.floor(box.minX / cell); i <= i1; i++)
        for (let j = Math.floor(box.minZ / cell); j <= j1; j++) {
          const key = i * 65536 + j;
          const list = this._cells.get(key);
          if (list) list.push(box);
          else this._cells.set(key, [box]);
        }
    }
  }

  /** Does a disc of radius `r` at (x, z) touch anything? */
  blocked(x, z, r = 0) {
    const cell = this.cell;
    const i1 = Math.floor((x + r) / cell);
    const j1 = Math.floor((z + r) / cell);
    for (let i = Math.floor((x - r) / cell); i <= i1; i++)
      for (let j = Math.floor((z - r) / cell); j <= j1; j++) {
        const list = this._cells.get(i * 65536 + j);
        if (!list) continue;
        for (const b of list) {
          // (The nearest point of the box to the disc's middle.)
          const dx = x - (x < b.minX ? b.minX : x > b.maxX ? b.maxX : x);
          const dz = z - (z < b.minZ ? b.minZ : z > b.maxZ ? b.maxZ : z);
          if (dx * dx + dz * dz < r * r || (dx === 0 && dz === 0)) return true;
        }
      }
    return false;
  }

  /**
   * Moves a disc out of whatever it's in, the short way: `p.x` and `p.z` are changed where it was.
   * True if it had to be moved.
   */
  resolve(p, r) {
    const cell = this.cell;
    let moved = false;
    // (Twice: out of one box can be into the next, in a corner.)
    for (let pass = 0; pass < 2; pass++) {
      let hit = false;
      const i1 = Math.floor((p.x + r) / cell);
      const j1 = Math.floor((p.z + r) / cell);
      for (let i = Math.floor((p.x - r) / cell); i <= i1; i++)
        for (let j = Math.floor((p.z - r) / cell); j <= j1; j++) {
          const list = this._cells.get(i * 65536 + j);
          if (!list) continue;
          for (const b of list) {
            const nx = p.x < b.minX ? b.minX : p.x > b.maxX ? b.maxX : p.x;
            const nz = p.z < b.minZ ? b.minZ : p.z > b.maxZ ? b.maxZ : p.z;
            const dx = p.x - nx;
            const dz = p.z - nz;
            const d2 = dx * dx + dz * dz;
            if (d2 >= r * r) continue;
            hit = true;
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2);
              p.x = nx + (dx / d) * r;
              p.z = nz + (dz / d) * r;
            } else {
              // Right inside it: out through the nearest side.
              const left = p.x - b.minX;
              const right = b.maxX - p.x;
              const back = p.z - b.minZ;
              const front = b.maxZ - p.z;
              const least = Math.min(left, right, back, front);
              if (least === left) p.x = b.minX - r;
              else if (least === right) p.x = b.maxX + r;
              else if (least === back) p.z = b.minZ - r;
              else p.z = b.maxZ + r;
            }
          }
        }
      if (!hit) break;
      moved = true;
    }
    return moved;
  }
}
