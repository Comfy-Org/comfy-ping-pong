/**
 * Finding the way, for the stream's walker (stream/Stream.js).
 *
 * This is the route finder the scooter checks drive by (tests/scooter-lib.mjs: NAV), moved into
 * the game: what's walkable is read from Explore's own lists (the rectangles a walker's centre
 * keeps to, and the boxes it's pushed out of), a route is A* over a grid laid on them with room to
 * spare from every edge, and it's then pulled straight wherever there's a clear line.
 *
 * It only reads. Nothing here moves anybody: the walker is still moved by Explore, a step at a
 * time through its own collide(), so wherever a route goes the walker can't leave the floor.
 *
 * Two things differ from the checks' copy, because this one runs while the picture's being drawn:
 * the search keeps its open list in a heap, and it's done a few milliseconds a frame (`run(ms)`),
 * so that finding the way along a mile of waterfront never holds a frame up.
 */

/** A walker's own radius (world/Explore.js). */
const R = 0.26;
/** The floor's lists are sorted into squares this size (m), so a question about one point looks at a handful of them. */
const B = 8;
const K = 16384;
const key = (i, j) => i * K + j;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function bucket(list, pad) {
  const m = new Map();
  for (const r of list)
    for (let i = Math.floor((r.minX - pad) / B); i <= Math.floor((r.maxX + pad) / B); i++)
      for (let j = Math.floor((r.minZ - pad) / B); j <= Math.floor((r.maxZ + pad) / B); j++) {
        const k = key(i, j);
        let a = m.get(k);
        if (!a) m.set(k, (a = []));
        a.push(r);
      }
  return m;
}

export class Nav {
  /**
   * `cell`: the grid's spacing (m). `room`: the least a route keeps from the floor's edge and from
   * anything solid (m). `wide`: what it keeps where it can; a cell with less than that to spare
   * costs `squeeze` times as much to cross, so a route holds to the middle of a sidewalk and takes
   * a narrow gap only where there's no other way (the waterfront isn't joined up without a few).
   * `avoid(x, z)`: somewhere not to go even though it's floor (a scooter's route keeps out of rooms).
   * `through(box)`: a solid thing that isn't in the way (a door that opens as you come up to it).
   * `dear(x, z)`: ground to keep off where there's another way (a roadway): it costs `toll` times
   * as much, so a route keeps to the sidewalk and crosses a street straight over, once.
   */
  constructor(explore, { cell = 0.75, room = 0.3, wide = 0.8, squeeze = 4, avoid = null, through = null, dear = null, toll = 8 } = {}) {
    this.ex = explore;
    this.C = cell;
    this.room = room;
    this.wide = Math.max(wide, room);
    this.squeeze = squeeze;
    this.avoid = avoid;
    this.through = through;
    this.dear = dear;
    this.toll = toll;
    this._stamp = [];
  }

  /** Explore's lists as they are now: they're other lists on another floor, and they grow as a floor's built. */
  _fresh() {
    const { rects, colliders } = this.ex;
    const s = this._stamp;
    if (s[0] === rects && s[1] === rects.length && s[2] === colliders && s[3] === colliders.length) return;
    this._stamp = [rects, rects.length, colliders, colliders.length];
    this._rects = bucket(rects, 0);
    this._solids = bucket(this.through ? colliders.filter((c) => !this.through(c)) : colliders, R + this.wide + 0.1);
    this._clear = new Map();
  }

  /** Floor a walker's centre may be on? */
  floor(x, z) {
    this._fresh();
    const list = this._rects.get(key(Math.floor(x / B), Math.floor(z / B)));
    if (list) for (const r of list) if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
    return false;
  }

  /** Is anything solid within `pad` of a walker stood here? */
  solid(x, z, pad = 0) {
    this._fresh();
    const list = this._solids.get(key(Math.floor(x / B), Math.floor(z / B)));
    if (!list) return false;
    const keep = (R + pad) ** 2 - 1e-9;
    for (const c of list) {
      const dx = x - clamp(x, c.minX, c.maxX);
      const dz = z - clamp(z, c.minZ, c.maxZ);
      if (dx * dx + dz * dz < keep) return true;
    }
    return false;
  }

  /** Somewhere a walker can stand. */
  stand(x, z) {
    return this.floor(x, z) && !this.solid(x, z);
  }

  /** Floor, with `m` to spare all round. */
  open(x, z, m = this.room) {
    return this.floor(x, z) && this.floor(x + m, z) && this.floor(x - m, z) && this.floor(x, z + m) && this.floor(x, z - m) && !this.solid(x, z, m) && !this.avoid?.(x, z);
  }

  /** A cell of the grid: 0 no way through, 1 open, 2 a squeeze; and 4 more if it's dear. */
  _cell(i, j) {
    const k = key(i, j);
    let v = this._clear.get(k);
    if (v === undefined) {
      const x = i * this.C;
      const z = j * this.C;
      v = !this.open(x, z, this.room) ? 0 : this.wide <= this.room || this.open(x, z, this.wide) ? 1 : 2;
      if (v && this.dear?.(x, z)) v |= 4;
      this._clear.set(k, v);
    }
    return v;
  }

  /** Is the ground here dear (by the cell it's in)? */
  _dear(p) {
    return !!this.dear && (this._cell(Math.round(p[0] / this.C), Math.round(p[1] / this.C)) & 4) !== 0;
  }

  /** How much there is to spare at a point, up to `most` (m). */
  spare(x, z, most = 1.2) {
    let m = 0;
    while (m < most && this.open(x, z, m + 0.1)) m += 0.1;
    return m;
  }

  /**
   * A clear line from a to b, with `m` to spare all along it? (Looked at every quarter of a metre, or closer.)
   * `kerb`: and not over dear ground, unless it's dear at both ends (a straight line mustn't cut the
   * corner across a street the search went round; within a crossing it may).
   */
  sight(a, b, m = this.room * 0.85, kerb = false) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(d / Math.min(0.25, this.C / 3)));
    const off = kerb && this.dear && !(this._dear(a) && this._dear(b));
    const p = [0, 0];
    for (let i = 0; i <= n; i++) {
      p[0] = a[0] + ((b[0] - a[0]) * i) / n;
      p[1] = a[1] + ((b[1] - a[1]) * i) / n;
      if (!this.open(p[0], p[1], m) || (off && this._dear(p))) return false;
    }
    return true;
  }

  /** The nearest clear cell to a point, within `span` cells of it: [i, j], or null. */
  snap(p, span = 8) {
    this._fresh();
    const C = this.C;
    let best = null;
    let bd = Infinity;
    const ci = Math.round(p[0] / C);
    const cj = Math.round(p[1] / C);
    for (let i = -span; i <= span; i++)
      for (let j = -span; j <= span; j++) {
        if (!this._cell(ci + i, cj + j)) continue;
        const d = Math.hypot((ci + i) * C - p[0], (cj + j) * C - p[1]);
        if (d < bd) (bd = d), (best = [ci + i, cj + j]);
      }
    return best;
  }

  /**
   * The way from `from` to `to` ([x, z] each), found a little at a time: call run(ms) each frame
   * until it returns true. Then `path` is the points to walk through, in order, beginning where
   * you are; or null if there's no way (`failed`).
   *
   * Where `to` itself can't be walked to (it's been built on, or it's on a traffic island of its
   * own), the way goes to the nearest place that can be, if that's within `near` of it (`short`
   * says so, and by how much). So a stop set down by hand needn't be exactly right, and stays
   * good when the street round it changes.
   */
  route(from, to, { most = 600000, near = 45 } = {}) {
    this._fresh();
    const C = this.C;
    const job = { path: null, done: false, failed: false, tried: 0, length: 0, short: 0 };
    const a = this.snap(from);
    // (No clear cell by it: the search is toward where it is, and ends as near as it gets.)
    const b = this.snap(to) ?? [Math.round(to[0] / C), Math.round(to[1] / C)];
    const fail = () => ((job.done = job.failed = true), true);
    if (!a) {
      job.run = fail;
      fail();
      return job;
    }
    let nearest = key(a[0], a[1]);
    let nearestD = Math.hypot(a[0] * C - to[0], a[1] * C - to[1]);
    const h = (i, j) => {
      const di = Math.abs(i - b[0]);
      const dj = Math.abs(j - b[1]);
      return (Math.max(di, dj) + 0.41421 * Math.min(di, dj)) * 1.2;
    };
    const heap = new Heap();
    const cost = new Map([[key(a[0], a[1]), 0]]);
    const came = new Map();
    heap.push(h(a[0], a[1]), 0, a[0], a[1]);
    let stage = 0;
    let cells = null;
    let pts = null;
    let out = null;
    let at = 0;
    job.run = (ms = 3) => {
      if (job.done) return true;
      const until = performance.now() + ms;
      if (stage === 0) {
        // The search.
        let n = 0;
        for (;;) {
          if (!heap.size || job.tried > most) {
            // Everywhere that can be reached has been looked at, and it isn't one of them.
            if (nearestD > near) return fail();
            job.short = nearestD;
            b[0] = Math.round(nearest / K);
            b[1] = nearest - b[0] * K;
            break;
          }
          if ((++n & 63) === 0 && performance.now() > until) return false;
          const [, gc, ci, cj] = heap.pop();
          if (ci === b[0] && cj === b[1]) break;
          if (gc > (cost.get(key(ci, cj)) ?? Infinity)) continue;
          job.tried++;
          const off = Math.hypot(ci * C - to[0], cj * C - to[1]);
          if (off < nearestD) (nearestD = off), (nearest = key(ci, cj));
          for (let di = -1; di <= 1; di++)
            for (let dj = -1; dj <= 1; dj++) {
              if (!di && !dj) continue;
              const ni = ci + di;
              const nj = cj + dj;
              const kind = this._cell(ni, nj);
              if (!kind) continue;
              // (Not across a corner.)
              if (di && dj && !(this._cell(ci + di, cj) && this._cell(ci, cj + dj))) continue;
              const ng = gc + (di && dj ? 1.41421 : 1) * ((kind & 3) === 2 ? this.squeeze : 1) * (kind & 4 ? this.toll : 1);
              const k = key(ni, nj);
              if (ng >= (cost.get(k) ?? Infinity)) continue;
              cost.set(k, ng);
              came.set(k, key(ci, cj));
              heap.push(ng + h(ni, nj), ng, ni, nj);
            }
        }
        // Back along it.
        cells = [key(b[0], b[1])];
        const first = key(a[0], a[1]);
        while (cells[cells.length - 1] !== first) cells.push(came.get(cells[cells.length - 1]));
        cells.reverse();
        pts = [from, ...cells.map((k) => { const i = Math.round(k / K); return [i * C, (k - i * K) * C]; })];
        out = [pts[0]];
        stage = 1;
      }
      if (stage === 1) {
        // Pulled straight: from each point, on to the furthest one there's a clear line to with room to spare
        // (so a straight doesn't undo the search's keeping to the middle); through a squeeze, the furthest
        // of the next few there's any line to at all.
        const wide = this.wide * 0.9;
        while (at < pts.length - 1) {
          let j = Math.min(pts.length - 1, at + 80);
          while (j > at + 1 && !this.sight(pts[at], pts[j], wide, true)) j--;
          if (j === at + 1) {
            j = Math.min(pts.length - 1, at + 10);
            while (j > at + 1 && !this.sight(pts[at], pts[j], undefined, true)) j--;
          }
          out.push(pts[j]);
          at = j;
          if (performance.now() > until && at < pts.length - 1) return false;
        }
        // And on to the very spot that was asked for, where that's a clear step from the last cell.
        const last = out[out.length - 1];
        if (!job.short && Math.hypot(to[0] - last[0], to[1] - last[1]) > 0.05 && this.stand(to[0], to[1]) && this.sight(last, to)) out.push(to);
        job.path = out;
        for (let i = 1; i < out.length; i++) job.length += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
        job.done = true;
      }
      return true;
    };
    return job;
  }
}

/** A path, and how far along it you are. */
export class Follower {
  constructor(path) {
    this.path = path;
    this.acc = [0];
    for (let i = 1; i < path.length; i++) this.acc.push(this.acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    this.len = this.acc[this.acc.length - 1];
    this.s = 0;
  }

  /** The point `s` metres along. */
  at(s) {
    const { path, acc } = this;
    if (path.length < 2) return path[0];
    s = clamp(s, 0, this.len);
    let i = 1;
    while (i < acc.length - 1 && acc[i] < s) i++;
    const t = (s - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]);
    return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t];
  }

  /** Which way the path's heading `s` metres along (rad: 0 is +z). */
  heading(s) {
    const p = this.at(s);
    const q = this.at(Math.min(this.len, s + 1));
    return Math.atan2(q[0] - p[0], q[1] - p[1]);
  }

  /**
   * From (x, z), going at `v`: where to head. Returns the way to go (a unit vector, dx and dz), how
   * far is left, how far off the line you are, and how much the way bends over the next stretch (rad).
   * `ahead`: how far in front to aim, where there's a straight to aim along (m; more the faster you go).
   */
  step(x, z, v = 1.5, yaw = null) {
    // Progress: the nearest point of the path, a little either side of where it was.
    let best = this.s;
    let bd = Infinity;
    for (let s = Math.max(0, this.s - 2); s <= Math.min(this.len, this.s + 14); s += 0.25) {
      const p = this.at(s);
      const d = Math.hypot(p[0] - x, p[1] - z);
      if (d < bd) (bd = d), (best = s);
    }
    this.s = best;
    // Aim a little ahead, but not past a corner: up to it first, then on.
    let ahead = clamp(1.2 + v * 0.75, 1.6, 9);
    let i = 1;
    while (i < this.acc.length - 1 && this.acc[i] <= this.s + 1e-6) i++;
    const toCorner = this.acc[i] - this.s;
    if (i < this.acc.length - 1 && toCorner < ahead) {
      const a = this.path[i - 1];
      const b = this.path[i];
      const c = this.path[i + 1];
      const turn = Math.abs(wrap(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1])));
      if (turn > 0.35) ahead = Math.max(0.35, Math.min(ahead, toCorner + (v > 4 ? 1.6 : 0.45)));
    }
    const aim = this.at(this.s + ahead);
    const d = Math.hypot(aim[0] - x, aim[1] - z) || 1;
    const dir = Math.atan2(aim[0] - x, aim[1] - z);
    let bend = 0;
    if (yaw !== null)
      for (const far of [6, 10, 14, 20]) {
        const p = this.at(this.s + far);
        const q = this.at(this.s + far + 2);
        bend = Math.max(bend, Math.abs(wrap(Math.atan2(q[0] - p[0], q[1] - p[1]) - yaw)) * (far <= 14 ? 1 : 0.6));
      }
    return { dx: (aim[0] - x) / d, dz: (aim[1] - z) / d, dir, left: this.len - this.s, off: bd, bend };
  }
}

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The search's open list: the least first. Four numbers an entry, kept flat. */
class Heap {
  constructor() {
    this.a = [];
    this.size = 0;
  }
  push(f, g, i, j) {
    const a = this.a;
    let n = this.size++;
    a[n] = [f, g, i, j];
    while (n > 0) {
      const p = (n - 1) >> 1;
      if (a[p][0] <= a[n][0]) break;
      [a[p], a[n]] = [a[n], a[p]];
      n = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a[--this.size];
    a.length = this.size;
    if (this.size) {
      a[0] = last;
      let n = 0;
      for (;;) {
        const l = 2 * n + 1;
        const r = l + 1;
        let m = n;
        if (l < this.size && a[l][0] < a[m][0]) m = l;
        if (r < this.size && a[r][0] < a[m][0]) m = r;
        if (m === n) break;
        [a[m], a[n]] = [a[n], a[m]];
        n = m;
      }
    }
    return top;
  }
}
