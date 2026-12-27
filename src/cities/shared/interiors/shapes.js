/**
 * Walls that aren't square to the scene, as the boxes a walker keeps out of.
 *
 * world/Explore.js stops a walker with boxes square to the scene ({ minX, maxX, minZ, maxZ }), and
 * keeps the camera out of the same. A room with a round wall, or with something standing at an
 * angle in it, is given to it as rows of such boxes: thin enough that where you're stopped is
 * where the wall is, give or take the height of a row.
 *
 *   rows(turned(x, z, 8, 2.4, turn), { step: 0.25 })          // a flight of stairs at an angle
 *   rows(band(cx, cz, r - 1, r + 2), { step: 0.3 })           // a round wall, all the way round
 *   rows(band(cx, cz, r - 4, r, a0, a1), { step: 0.3 })       // part of one
 *   fence(points, { wide: 0.08 })                             // a rail or a guard, post to post
 *   within(outline, x, z)                                     // is a place on a plate, a mat, a landing?
 *
 * Nothing here needs three.js, or a browser: a plan and a check can use it. Angles are measured as
 * the scene's are: a point at angle `a` on a circle is (cx + cos a · r, cz + sin a · r).
 */

const TURN = Math.PI * 2;

/** Points round part of a circle, from angle a0 to a1, one every `every` radians or closer. */
export function arc(cx, cz, r, a0 = 0, a1 = TURN, every = Math.PI / 96) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / every - 1e-9));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  });
}

/**
 * A ring between two radii, as outlines for rows(): the whole of it (its outer edge, and its inner
 * one as a hole), or with two angles the part between them. With r0 = 0 it's a disc, or a wedge.
 */
export function band(cx, cz, r0, r1, a0, a1, every) {
  if (a0 === undefined || Math.abs(a1 - a0) >= TURN - 1e-9) {
    const outer = arc(cx, cz, r1, 0, TURN, every).slice(0, -1);
    return r0 > 0 ? [outer, arc(cx, cz, r0, 0, TURN, every).slice(0, -1)] : [outer];
  }
  return [[...arc(cx, cz, r1, a0, a1, every), ...(r0 > 0 ? arc(cx, cz, r0, a1, a0, every) : [[cx, cz]])]];
}

/**
 * A w × d rectangle standing at (x, z), turned about the upright as everything in the scene is: its
 * own +z to (sin turn, cos turn), its own +x to (cos turn, −sin turn).
 */
export function turned(x, z, w, d, turn = 0) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
}

/** Is a turn square to the scene (so that a box turned by it is still a box)? */
export const square = (turn) => Math.abs(Math.sin(2 * turn)) < 0.035;

/** Where a line across at `z` is inside a shape, by its edges ([ax, az, bx, bz]; even-odd: an outline inside another is a hole): [[x0, x1], …]. */
function across(edges, z, into) {
  const xs = [];
  for (const [ax, az, bx, bz] of edges) if (az > z !== bz > z) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
  xs.sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i += 2) into.push([xs[i], xs[i + 1]]);
}

/**
 * Outlines ([x, z] points: one, or several) as boxes: a row every `step` metres or closer, each
 * row as wide as the shape is anywhere in it, and rows of the same width joined into one box (so a
 * rectangle square to the scene is a single box). Every point of the shape is in a box (to a tenth
 * of a millimetre, at a corner), and no box reaches further than a row's height beyond the shape:
 * `step` is how far out a wall can be.
 */
export function rows(shape, { step = 0.25, name = 'wall' } = {}) {
  const outlines = typeof shape[0]?.[0] === 'number' ? [shape] : shape;
  const edges = [];
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const outline of outlines)
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      edges.push([outline[j][0], outline[j][1], outline[i][0], outline[i][1]]);
      minZ = Math.min(minZ, outline[i][1]);
      maxZ = Math.max(maxZ, outline[i][1]);
    }
  if (!(maxZ > minZ)) return [];
  const n = Math.max(1, Math.ceil((maxZ - minZ) / step - 1e-9));
  const h = (maxZ - minZ) / n;
  const eps = Math.min(1e-4, h / 8);
  // Each row is only asked about the edges that pass through it (a round wall has hundreds, and hundreds of rows).
  const through = Array.from({ length: n }, () => []);
  const row = (z) => Math.min(n - 1, Math.max(0, Math.floor((z - minZ) / h)));
  for (const e of edges) for (let k = Math.max(0, row(Math.min(e[1], e[3])) - 1), to = Math.min(n - 1, row(Math.max(e[1], e[3])) + 1); k <= to; k++) through[k].push(e);

  const out = [];
  let open = [];
  for (let k = 0; k < n; k++) {
    const z0 = minZ + k * h;
    const z1 = k === n - 1 ? maxZ : z0 + h;
    // Looked at along both edges of the row, through its middle, and either side of any corner in
    // it: between those the outline is straight, so the widest of them is the widest anywhere.
    const lines = [z0 + eps, (z0 + z1) / 2, z1 - eps];
    const corners = [];
    for (const e of through[k])
      if (e[1] > z0 + 2 * eps && e[1] < z1 - 2 * eps) {
        lines.push(e[1] - eps, e[1] + eps);
        corners.push(e[1]);
      }
    lines.sort((p, q) => p - q);
    const found = [];
    let before = null;
    let last = -Infinity;
    for (const z of lines) {
      const here = [];
      across(through[k], z, here);
      for (const run of here) found.push([run[0], run[1]]);
      // Something thinner than the row is high, and slanting, is in a different place on each of
      // those lines, with none of it under the next: what's between two of them (straight, no
      // corner between) is in the box round the pair.
      if (before && before.length === here.length && !corners.some((c) => c > last && c < z))
        for (let i = 0; i < here.length; i++) if (here[i][0] > before[i][1] || before[i][0] > here[i][1]) found.push([Math.min(before[i][0], here[i][0]), Math.max(before[i][1], here[i][1])]);
      before = here;
      last = z;
    }
    found.sort((p, q) => p[0] - q[0]);
    const runs = [];
    for (const run of found) {
      if (runs.length && run[0] <= runs.at(-1)[1]) runs.at(-1)[1] = Math.max(runs.at(-1)[1], run[1]);
      else runs.push(run);
    }
    const next = [];
    for (const [x0, x1] of runs) {
      if (!(x1 - x0 > 1e-3)) continue;
      const same = open.find((b) => Math.abs(b.minX - x0) < 1e-6 && Math.abs(b.maxX - x1) < 1e-6);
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
  return out;
}

/**
 * A rail, a guard or a kerb as the boxes that stop a walker along it: a line of points on the plan
 * ([x, z], or [x, y, z] as kit.js's railing() takes them, a post at each), `wide` across, each
 * length of it running half that past its ends so that two meeting at a corner close it. Cut fine
 * (`step`): it's a thing you walk up to and lean on, and where you're stopped should be where it
 * is. Hand the same points to what draws the rail and the two can't come apart.
 */
export function fence(points, { wide = 0.08, step = 0.08, name = 'rail' } = {}) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = [points[i - 1][0], points[i - 1].at(-1)];
    const [bx, bz] = [points[i][0], points[i].at(-1)];
    const run = Math.hypot(bx - ax, bz - az);
    if (!(run > 1e-6)) continue;
    // (Each length on its own: two that lap over each other at a corner would be a hole there, to rows().)
    const turn = Math.atan2(bx - ax, bz - az);
    const shape = turned((ax + bx) / 2, (az + bz) / 2, wide, run + wide, turn);
    if (!square(turn)) out.push(...rows(shape, { step, name }));
    else out.push({ minX: Math.min(...shape.map((p) => p[0])), maxX: Math.max(...shape.map((p) => p[0])), minZ: Math.min(...shape.map((p) => p[1])), maxZ: Math.max(...shape.map((p) => p[1])), name });
  }
  return out;
}

/** The boxes that come within `reach` of a place, put into `into` (emptied first): the walls near you, of a great many. */
export function near(boxes, x, z, reach, into = []) {
  into.length = 0;
  for (const b of boxes) if (b.maxX > x - reach && b.minX < x + reach && b.maxZ > z - reach && b.minZ < z + reach) into.push(b);
  return into;
}

/**
 * Is a place within a shape: an outline ([x, z] points in order), or several (as rows() has them:
 * one inside another is a hole)? For what's laid over an outline rather than stood on it (kit.js:
 * plate()): where the ground is that much higher, or the floor's another surface.
 */
export function within(shape, x, z) {
  const outlines = typeof shape[0]?.[0] === 'number' ? [shape] : shape;
  let inside = false;
  for (const outline of outlines)
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [ax, az] = outline[j];
      const [bx, bz] = outline[i];
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) inside = !inside;
    }
  return inside;
}

/** Is a point in any of these boxes (or on the edge of one: rows share theirs), give or take `margin`? */
export function inside(boxes, x, z, margin = 0) {
  for (const b of boxes) if (x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin) return true;
  return false;
}
