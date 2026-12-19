import * as THREE from 'three';

/**
 * Finds the way on foot to a seat, and away from it again.
 *
 * It reads the furniture's real shape (not the boxes Explore collides with, which are too big for
 * anything turned or L-shaped), so you go round a chair and between it and the table, never
 * through them. Most chairs are tucked in too close to stand in front of: those are pulled out
 * first, just as far as it takes. Benches can't move, so if there's no room in front you sit down
 * at the open end and slide along.
 */
const CELL = 0.05;
const MARGIN = 2.4; // how far round the seat and you to look for a way (m)
const LOW = 0.1, HIGH = 1.3; // what's in a walker's way (m above the floor)
const SKIN = 0.1; // how close the middle of the body can pass to something (turned sideways)
const ROOMY = 0.3; // …and how close it prefers to
const LEGS = 0.08; // your own seat can be this much closer: only your legs are next to it
const FRONT = 0.4; // how far in front of the seat you stand (Character's SEAT.out)
const PULL = 0.7; // the furthest a chair is pulled out
const TIGHT = 14; // how much longer a way round is worth it to avoid squeezing through

const _v = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export class SeatRoute {
  constructor(explore) {
    this.explore = explore;
    this._shapes = new Map(); // one per model
  }

  /**
   * The way from `from` to sitting on `seat`: { path, front, slide }. `front` is where you turn
   * and sit down; `slide` is where the seat is as you do, relative to where it ends up.
   * Null if there's no way there.
   */
  plan(seat, from, self) {
    const grid = this._grid(seat, from, seat.obj, self);
    const rx = Math.cos(seat.yaw), rz = -Math.sin(seat.yaw); // to the seated person's left
    let best = null;
    for (const o of this._options(seat)) {
      if (best && o.cost + Math.hypot(seat.x - from.x, seat.z - from.z) * 0.5 > best.cost) continue;
      const slide = { x: seat.fx * o.f + rx * o.a, z: seat.fz * o.f + rz * o.a };
      const front = { x: seat.x + slide.x + seat.fx * o.out + rx * o.beside, z: seat.z + slide.z + seat.fz * o.out + rz * o.beside };
      // Room to stand there, whatever your own seat is doing (the backs of your legs touch it).
      const room = grid.at(grid.others, front.x, front.z);
      if (room < SKIN) continue;
      if (seat.movable && o.f && !this._canPull(grid, seat, slide)) continue;
      grid.place(seat.obj, seat.movable ? slide : null, seat);
      const way = grid.find(from, (i) => i === grid.cell(front.x, front.z), front);
      if (!way) continue;
      const cost = way.cost + o.cost + Math.max(0, 0.18 - room) * 8;
      if (!best || cost < best.cost) best = { cost, front, slide, path: grid.smooth(way.cells, from, front) };
    }
    return best;
  }

  /** Whether there's a way to it from anywhere you can press F (some are in rooms you can't get into). */
  reachable(seat, spot) {
    if (this.free(seat.stand.x, seat.stand.z, 0.26) && this.plan(seat, seat.stand)) return true;
    for (const r of [0.75, 0.95, 1.15])
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const at = { x: seat.x + Math.sin(a) * r, z: seat.z + Math.cos(a) * r };
        if (Math.hypot(at.x - spot.x, at.z - spot.z) < spot.r && this.free(at.x, at.z) && this.plan(seat, at)) return true;
      }
    return false;
  }

  /**
   * The way from `from` (in front of the seat) to the nearest place you can walk about freely;
   * over towards `want` (a direction), unless that's a long way round.
   */
  leave(seat, from, self, want) {
    const grid = this._grid(seat, from, seat.obj, self);
    grid.place(seat.obj, seat.movable ? { x: seat.ox ?? 0, z: seat.oz ?? 0 } : null, seat);
    let way = grid.find(from, (i) => this.free(grid.x(i), grid.z(i)));
    if (!way) return null;
    if (want) {
      const over = grid.find(from, (i) => (grid.x(i) - from.x) * want.x + (grid.z(i) - from.z) * want.z > 0.3 && this.free(grid.x(i), grid.z(i)));
      if (over && over.cost < way.cost + 1.5) way = over;
    }
    const last = way.cells[way.cells.length - 1];
    return grid.smooth(way.cells, from, { x: grid.x(last), z: grid.z(last) });
  }

  /** A way across the room, round whatever's in it. */
  to(from, to, self) {
    const grid = this._grid(from, to, null, self);
    const way = grid.find(from, (i) => i === grid.cell(to.x, to.z), to);
    return way && grid.smooth(way.cells, from, to);
  }

  /** Whether a walker can stand here as far as Explore's collisions go. */
  free(x, z, R = 0.27) {
    const ex = this.explore;
    return (
      (ex.rects ?? []).some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) &&
      !(ex.colliders ?? []).some((c) => x > c.minX - R && x < c.maxX + R && z > c.minZ - R && z < c.maxZ + R)
    );
  }

  /** Ways to sit down: f and a move the seat back and along, and you stand `out` in front of it and `beside` it. */
  _options(seat) {
    const list = [];
    if (seat.movable) {
      for (let d = 0; d <= PULL; d += CELL * 2) list.push({ f: -d, a: 0, out: FRONT, beside: 0, cost: d * 1.5 });
      // Boxed in, front and back: from beside it.
      for (const s of [-1, 1]) for (const d of [0, 0.1]) list.push({ f: -d, a: 0, out: 0.05, beside: s * 0.48, cost: 4 + d });
      return list;
    }
    for (const out of [FRONT, 0.34, 0.28, 0.22]) {
      list.push({ f: 0, a: 0, out, beside: 0, cost: (FRONT - out) * 3 });
      if (!seat.ends) continue;
      // Further along the bench, or down on its very end from beside it.
      for (const [end, s] of [[seat.ends[0], -1], [seat.ends[1], 1]]) {
        const most = Math.max(0, s * end - 0.25);
        for (let a = 0.35; a < most; a += 0.35) list.push({ f: 0, a: s * a, out, beside: 0, cost: 0.4 + a * 1.2 + (FRONT - out) * 3 });
        if (out === 0.22) list.push({ f: 0, a: s * most, out: 0.16, beside: s * 0.5, cost: 1.2 + most * 1.2 });
      }
    }
    return list;
  }

  /** Whether the chair itself has room to come out that far. */
  _canPull(grid, seat, slide) {
    const pts = this._points(seat.obj, seat);
    // All the way out, not just where it ends up: it mustn't pass through anything on the way.
    const steps = Math.max(1, Math.ceil(Math.hypot(slide.x, slide.z) / CELL));
    for (let i = 0; i < pts.length; i += 3) {
      if (grid.at(grid.others, pts[i], pts[i + 2]) < CELL) continue;
      for (let k = 1; k <= steps; k++) if (grid.at(grid.others, pts[i] + (slide.x * k) / steps, pts[i + 2] + (slide.z * k) / steps) < CELL) return false;
    }
    return true;
  }

  /** Points [x, y, z, …] over a prop's surface where it would be in a walker's way; `seat`'s own are from where it's tucked in. */
  _points(obj, seat) {
    let key = null;
    obj.traverse((o) => (key ??= o.isMesh ? o.geometry : null));
    let shape = this._shapes.get(key);
    if (!shape) this._shapes.set(key, (shape = surfacePoints(obj)));
    const out = new Float32Array(shape.length);
    const dx = seat?.movable && seat.obj === obj ? (seat.ox ?? 0) : 0;
    const dz = seat?.movable && seat.obj === obj ? (seat.oz ?? 0) : 0;
    obj.updateWorldMatrix(true, false);
    for (let i = 0; i < shape.length; i += 3) {
      _v.fromArray(shape, i).applyMatrix4(obj.matrixWorld);
      out[i] = _v.x - dx;
      out[i + 1] = _v.y;
      out[i + 2] = _v.z - dz;
    }
    return out;
  }

  /** The floor round the seat and you, with everything but the seat itself on it. */
  _grid(seat, from, own, self) {
    const ex = this.explore;
    const grid = new Grid(
      Math.min(seat.x, from.x) - MARGIN, Math.max(seat.x, from.x) + MARGIN,
      Math.min(seat.z, from.z) - MARGIN, Math.max(seat.z, from.z) + MARGIN
    );
    const solid = grid.others;
    for (const c of ex.colliders) {
      if (c.obj === own || c.maxX < grid.minX || c.minX > grid.maxX || c.maxZ < grid.minZ || c.minZ > grid.maxZ) continue;
      if (c.obj) grid.mark(solid, this._points(c.obj));
      else grid.markBox(solid, c);
    }
    for (const p of ex.game?.players ?? []) {
      if (p === self || !p.root.visible || p.walk?.sit) continue;
      const { x, z } = p.walk?.pos ?? p.root.position;
      grid.markBox(solid, { minX: x - 0.12, maxX: x + 0.12, minZ: z - 0.12, maxZ: z + 0.12 });
    }
    grid.spread(solid);
    // The walkable rooms stop a body's width short of the walls.
    for (let i = 0; i < solid.length; i++) {
      const x = grid.x(i), z = grid.z(i);
      if (!ex.rects.some((r) => x > r.minX - 0.12 && x < r.maxX + 0.12 && z > r.minZ - 0.12 && z < r.maxZ + 0.12)) solid[i] = 0;
    }
    grid.route = this;
    return grid;
  }
}

/** A patch of floor in CELL squares; each layer holds the distance to the nearest solid thing. */
class Grid {
  constructor(minX, maxX, minZ, maxZ) {
    Object.assign(this, { minX, maxX, minZ, maxZ });
    this.w = Math.ceil((maxX - minX) / CELL) + 1;
    this.h = Math.ceil((maxZ - minZ) / CELL) + 1;
    this.others = new Float32Array(this.w * this.h).fill(9);
    this.room = this.others;
  }

  cell(x, z) {
    const i = Math.round((x - this.minX) / CELL), j = Math.round((z - this.minZ) / CELL);
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i;
  }

  x(i) { return this.minX + (i % this.w) * CELL; }
  z(i) { return this.minZ + Math.floor(i / this.w) * CELL; }

  at(layer, x, z) {
    const i = this.cell(x, z);
    return i < 0 ? 0 : layer[i];
  }

  mark(layer, pts, dx = 0, dz = 0) {
    for (let k = 0; k < pts.length; k += 3) {
      const i = this.cell(pts[k] + dx, pts[k + 2] + dz);
      if (i >= 0) layer[i] = 0;
    }
  }

  markBox(layer, c) {
    for (let x = Math.max(c.minX, this.minX); x <= Math.min(c.maxX, this.maxX) + CELL / 2; x += CELL)
      for (let z = Math.max(c.minZ, this.minZ); z <= Math.min(c.maxZ, this.maxZ) + CELL / 2; z += CELL) {
        const i = this.cell(Math.min(x, c.maxX), Math.min(z, c.maxZ));
        if (i >= 0) layer[i] = 0;
      }
  }

  /** From which squares are solid to how far each one is from any (two sweeps, close enough). */
  spread(d) {
    const { w, h } = this;
    const A = CELL, B = CELL * Math.SQRT2;
    const pull = (i, j, ok, c) => ok && d[j] + c < d[i] && (d[i] = d[j] + c);
    for (let i = 0; i < w * h; i++) {
      const x = i % w;
      pull(i, i - 1, x > 0, A);
      pull(i, i - w, i >= w, A);
      pull(i, i - w - 1, i >= w && x > 0, B);
      pull(i, i - w + 1, i >= w && x < w - 1, B);
    }
    for (let i = w * h - 1; i >= 0; i--) {
      const x = i % w;
      pull(i, i + 1, x < w - 1, A);
      pull(i, i + w, i + w < w * h, A);
      pull(i, i + w + 1, i + w < w * h && x < w - 1, B);
      pull(i, i + w - 1, i + w < w * h && x > 0, B);
    }
  }

  /** Puts your own seat on the floor, moved by `slide`. */
  place(obj, slide, seat) {
    const own = new Float32Array(this.others.length).fill(9);
    this.mark(own, this.route._points(obj, seat), slide?.x, slide?.z);
    this.spread(own);
    this.room = own;
    for (let i = 0; i < own.length; i++) own[i] = Math.min(this.others[i], own[i] + LEGS);
  }

  /** The easiest way from a point to the first square `done` accepts: { cells, cost }. Keeps clear of things where it can. */
  find(from, done, toward) {
    const { w, h, room } = this;
    const start = this.cell(from.x, from.z);
    if (start < 0) return null;
    const cost = new Float32Array(w * h).fill(Infinity);
    const back = new Int32Array(w * h).fill(-1);
    const heap = new Heap();
    cost[start] = 0;
    heap.push(start, 0);
    const guess = (i) => (toward ? Math.hypot(this.x(i) - toward.x, this.z(i) - toward.z) : 0);
    while (heap.size) {
      const i = heap.pop();
      if (room[i] < 0) continue;
      if (done(i)) {
        const cells = [i];
        while (back[cells[0]] >= 0) cells.unshift(back[cells[0]]);
        return { cells, cost: cost[i] };
      }
      const x = i % w;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const n = i + dj * w + di;
          if ((!di && !dj) || x + di < 0 || x + di >= w || n < 0 || n >= w * h) continue;
          // (Starting somewhere tight, like in front of your seat, you can always head for more room.)
          if (room[n] < SKIN && !(room[n] >= room[i] && cost[i] < 0.6)) continue;
          const tight = Math.max(0, 1 - room[n] / ROOMY);
          const c = cost[i] + (di && dj ? CELL * Math.SQRT2 : CELL) * (1 + TIGHT * tight * tight);
          if (c >= cost[n] - 1e-6) continue;
          cost[n] = c;
          back[n] = i;
          heap.push(n, c + guess(n));
        }
    }
    return null;
  }

  /** Pulls the zigzag of squares into a smooth line, as far as the furniture lets it. */
  smooth(cells, from, to) {
    const p = cells.map((i) => ({ x: this.x(i), z: this.z(i), room: Math.min(this.room[i], ROOMY) }));
    p[0] = { x: from.x, z: from.z, room: 0 };
    if (p.length === 1) p.push({});
    p[p.length - 1] = { x: to.x, z: to.z, room: 0 };
    for (let n = 0; n < 120; n++)
      for (let i = 1; i < p.length - 1; i++) {
        const x = p[i].x * 0.4 + (p[i - 1].x + p[i + 1].x) * 0.3;
        const z = p[i].z * 0.4 + (p[i - 1].z + p[i + 1].z) * 0.3;
        if (this.at(this.room, x, z) < p[i].room - CELL * 0.5) continue;
        p[i].x = x;
        p[i].z = z;
      }
    return p.map(({ x, z }) => ({ x, z }));
  }
}

/** Points every CELL or so over a model's surface, in its own frame, where a walker would meet it. */
function surfacePoints(obj) {
  const seen = new Set();
  const out = [];
  obj.updateMatrixWorld(true);
  const inv = obj.matrixWorld.clone().invert();
  const toObj = new THREE.Matrix4();
  const step = CELL * 0.9;
  obj.traverse((o) => {
    const pos = o.isMesh && o.geometry?.attributes.position;
    if (!pos) return;
    toObj.multiplyMatrices(inv, o.matrixWorld);
    const index = o.geometry.index;
    const n = index ? index.count : pos.count;
    const at = (v, k) => v.fromBufferAttribute(pos, index ? index.getX(k) : k).applyMatrix4(toObj);
    for (let k = 0; k + 2 < n; k += 3) {
      at(_a, k);
      at(_b, k + 1);
      at(_c, k + 2);
      const nu = Math.max(1, Math.ceil(Math.max(_a.distanceTo(_b), _a.distanceTo(_c), _b.distanceTo(_c)) / step));
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nu - i; j++) {
          const u = i / nu, v = j / nu;
          _v.copy(_a).multiplyScalar(1 - u - v).addScaledVector(_b, u).addScaledVector(_c, v);
          const y = _v.y + obj.position.y;
          if (y < LOW || y > HIGH) continue;
          const id = `${Math.round(_v.x / step)},${Math.round(_v.z / step)}`;
          if (seen.has(id)) continue;
          seen.add(id);
          out.push(_v.x, _v.y, _v.z);
        }
    }
  });
  return new Float32Array(out);
}

/** A small binary heap: lowest cost first. */
class Heap {
  constructor() {
    this.items = [];
    this.costs = [];
  }

  get size() { return this.items.length; }

  push(item, cost) {
    const { items, costs } = this;
    let i = items.length;
    items.push(item);
    costs.push(cost);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (costs[up] <= cost) break;
      items[i] = items[up];
      costs[i] = costs[up];
      i = up;
    }
    items[i] = item;
    costs[i] = cost;
  }

  pop() {
    const { items, costs } = this;
    const top = items[0];
    const item = items.pop();
    const cost = costs.pop();
    const n = items.length;
    if (!n) return top;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= n) break;
      if (c + 1 < n && costs[c + 1] < costs[c]) c++;
      if (costs[c] >= cost) break;
      items[i] = items[c];
      costs[i] = costs[c];
      i = c;
    }
    items[i] = item;
    costs[i] = cost;
    return top;
  }
}
