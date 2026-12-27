/**
 * Where people walk, as a graph: sidewalks, crossings and footpaths, joined where they meet.
 *
 * A city gives its paths the way a map has them, as lines down the middle with a width:
 *
 *   { id, kind, pts: [[x, z], …], width, signal? }
 *
 *   kind     'sidewalk'   beside a street
 *            'crossing'   over one, kerb to kerb (a run of them end to end is one way over)
 *            'path'       anything else on foot: a park's path, a plaza, the island in a boulevard
 *            'steps'
 *   signal   for a crossing, the name of the vehicles' light over it, when the city has one there:
 *            people set off only while that light is red (Crowd.js)
 *
 * Every stretch between two points is an edge, straight, and every point a node. Lines that share a
 * point are joined there, as OpenStreetMap's are, and a city that draws its own (San Francisco) only
 * has to end one line where the next begins.
 *
 * Nothing here needs three.js, or a browser.
 */

/** How much of a path's width is walked on to each side of its middle, once a person's own width is taken off (m). */
const SHOULDER = 0.3;
/** How far apart a path's clear width is measured along it (m): nearer than a person is wide, so nothing's stepped over. */
const STATION = 0.5;
/** How far to each side of where a path should be clear a way round is still looked for (m). */
const ROUND = 0.9;
/** The width two people need to pass each other, middle to middle with a little over (m). */
const PASS = 1.2;
/** How far apart across a path its clear width is felt for (m). */
const FEEL = 0.15;
/** How fast the clear width may narrow or widen along a path (m a metre): people begin to go round a post before they reach it. */
export const FUNNEL = 0.7;
/** What it costs a way along a path that one station's clear run doesn't lead into the next's: more than any path's worth of good runs. */
const APART = 1e9;

export const KINDS = ['sidewalk', 'crossing', 'path', 'steps'];

/** Does an edge go over a roadway anywhere? A crossing does, and so does anything a lane or a light has been marked on. */
export const wet = (edge) => edge.kind === 'crossing' || edge.gates.length > 0 || !!edge.signal;

export class WalkGraph {
  /**
   * @param paths the city's paths (above)
   * @param inside (x, z) → is this ground people can be on? Paths are kept only where it says so.
   *   Without one, all of every path is kept.
   * @param snap points nearer than this are one node (m)
   * @param least a piece of the network shorter than this, joined to nothing else, is left out (m):
   *   nobody paces the same twenty metres all day
   */
  constructor(paths, { inside = null, snap = 0.25, least = 80 } = {}) {
    const nodes = [];
    const edges = [];
    const at = new Map();
    const joined = new Set();
    const node = (x, z) => {
      const key = `${Math.round(x / snap)},${Math.round(z / snap)}`;
      let n = at.get(key);
      if (n === undefined) {
        n = nodes.length;
        nodes.push({ x, z, y: 0, edges: [] });
        at.set(key, n);
      }
      return n;
    };
    for (const path of paths) {
      const kind = KINDS.includes(path.kind) ? path.kind : 'path';
      const width = path.width > 0 ? path.width : 2.2;
      let last = null;
      for (const [x, z] of path.pts) {
        if (!Number.isFinite(x) || !Number.isFinite(z) || (inside && !inside(x, z))) {
          last = null;
          continue;
        }
        const n = node(x, z);
        if (last !== null && last !== n) {
          const a = nodes[last];
          const b = nodes[n];
          const len = Math.hypot(b.x - a.x, b.z - a.z);
          const key = last < n ? `${last}:${n}` : `${n}:${last}`;
          // (All of it on ground people can be on, not only its two ends.)
          let whole = len > 0.05 && !joined.has(key);
          if (whole && inside) for (let s = 2; s < len && whole; s += 2) whole = inside(a.x + ((b.x - a.x) * s) / len, a.z + ((b.z - a.z) * s) / len);
          if (whole) {
            joined.add(key);
            edges.push({
              a: last, b: n, len, kind, width,
              ax: a.x, az: a.z, ex: (b.x - a.x) / len, ez: (b.z - a.z) / len,
              /** How far to each side of the middle people walk. */
              half: Math.max(0.15, width / 2 - SHOULDER),
              way: path.id ?? null,
              signal: path.signal ?? null,
              /** Where a lane of traffic runs over it (Lanes.js: mark). */
              gates: [],
              /** Where along it the ground is dry, if it goes over a roadway (kerbs). */
              dry: null,
              /** Its clear width, a station at a time: filled in when it's first asked for (clear). */
              lo: null, hi: null, open: true,
            });
          }
        }
        last = n;
      }
    }
    // Keep the pieces worth walking: every part of the network at least `least` long.
    const piece = new Int32Array(nodes.length).fill(-1);
    const near = nodes.map(() => []);
    edges.forEach((e, i) => (near[e.a].push(i), near[e.b].push(i)));
    const lengths = [];
    for (let start = 0; start < nodes.length; start++) {
      if (piece[start] >= 0 || !near[start].length) continue;
      const id = lengths.length;
      const seen = new Set();
      const stack = [start];
      piece[start] = id;
      while (stack.length) {
        const n = stack.pop();
        for (const i of near[n]) {
          seen.add(i);
          const other = edges[i].a === n ? edges[i].b : edges[i].a;
          if (piece[other] < 0) {
            piece[other] = id;
            stack.push(other);
          }
        }
      }
      let total = 0;
      for (const i of seen) total += edges[i].len;
      lengths.push(total);
    }
    const renumber = new Int32Array(nodes.length).fill(-1);
    this.nodes = [];
    this.edges = [];
    /** Metres of path in all. */
    this.length = 0;
    for (const e of edges) {
      if (lengths[piece[e.a]] < least) continue;
      for (const end of ['a', 'b']) {
        if (renumber[e[end]] < 0) {
          renumber[e[end]] = this.nodes.length;
          this.nodes.push(nodes[e[end]]);
        }
        e[end] = renumber[e[end]];
      }
      e.index = this.edges.length;
      this.edges.push(e);
      this.nodes[e.a].edges.push(e);
      this.nodes[e.b].edges.push(e);
      this.length += e.len;
    }
    this.pieces = lengths.filter((l) => l >= least).length;
    this._grid = null;
    /** What the city says of its ground, for stepping off a path to get round something (clear). */
    this.inside = inside;
    this.road = null;
  }

  /** Gives every node its height from the city's ground: (x, z) → y. */
  level(groundAt) {
    for (const n of this.nodes) n.y = groundAt(n.x, n.z) || 0;
    return this;
  }

  /**
   * Finds the dry ground along every edge that goes over a roadway (a crossing, or anywhere a lane
   * has left a gate: Lanes.js), from the city's own answer to "is this roadway?": the kerb at each
   * end, and any island in the middle. Each is a stretch of the edge, [from, to] in metres from its
   * `a` end, kept as `edge.dry`. People wait for traffic on dry ground and nowhere else, and an
   * island wide enough to stand on makes two crossings of one (Crowd.js).
   *
   * Without this, a crossing is taken to be roadway from end to end: people wait where it begins.
   */
  kerbs(road) {
    this.road = road ?? null;
    for (const e of this.edges) {
      e.dry = null;
      if (!road || !wet(e)) continue;
      const dry = [];
      let from = null;
      const n = Math.max(1, Math.ceil(e.len / 0.5));
      for (let i = 0; i <= n; i++) {
        const s = (e.len * i) / n;
        if (!road(e.ax + e.ex * s, e.az + e.ez * s)) {
          if (from === null) from = s;
        } else if (from !== null) {
          dry.push([from, (e.len * (i - 1)) / n]);
          from = null;
        }
      }
      if (from !== null) dry.push([from, e.len]);
      // (Wide enough to stand on, or the very end of the edge, where the sidewalk it joins carries on.)
      e.dry = dry.filter(([a, b]) => b - a >= 1 || a === 0 || b === e.len);
    }
    return this;
  }

  /** The other end of an edge from node `n`. */
  far(edge, n) {
    return edge.a === n ? edge.b : edge.a;
  }

  /** A point `s` metres along an edge from its `a` end and `u` metres to the left of its middle → out.x, out.z. */
  point(edge, s, u, out) {
    out.x = edge.ax + edge.ex * s + edge.ez * u;
    out.z = edge.az + edge.ez * s - edge.ex * u;
    return out;
  }

  /** The height of the ground along an edge, between its two ends'. */
  height(edge, s) {
    const a = this.nodes[edge.a].y;
    return a + (this.nodes[edge.b].y - a) * (s / edge.len);
  }

  /**
   * How much of an edge's width is clear of what stands on it, measured once and kept: at each
   * station along it, the furthest left and right of the middle a person can be (`edge.lo`,
   * `edge.hi`; left is positive). A tree in the sidewalk narrows it there, and for a few metres
   * before and after, so people drift round. An edge with no way through at all is shut
   * (`edge.open` false), and nobody is sent down it.
   *
   * What's clear at each station and no more, before that drifting is allowed for, is kept beside
   * it where anything stands on the edge at all (`edge.free`: lo and hi in pairs, station by
   * station). `lo` and `hi` are where the point a person follows may run; `free` is what the person
   * is clear of themselves, a step behind it (Crowd.js, `_astray`).
   *
   * Where what's left of the path is too narrow for two to pass, the open ground beside it is taken
   * in as well, as much as two need and no more: off the side of the path, but not onto a roadway
   * (kerbs), nor off the ground the city says people can be on (`inside`), unless that's the only
   * way round there is. A path that's blocked right across where it runs, with clear ground next to
   * it, goes round by that ground, the same way.
   *
   * Where there's more than one clear run across the path (either side of a planter), the one kept
   * at each station is one that leads on from the station before, so the way round is the same way
   * from end to end. A path with no such way along it is shut like any other with no way through.
   *
   * @param obstacles the city's colliders (Obstacles.js); with none, the whole width is clear
   * @param radius a person's own half-width (m)
   */
  clear(edge, obstacles = null, radius = 0.28) {
    if (edge.lo) return edge.open;
    const n = Math.max(1, Math.ceil(edge.len / STATION));
    const lo = (edge.lo = new Float32Array(n + 1));
    const hi = (edge.hi = new Float32Array(n + 1));
    const H = edge.half;
    lo.fill(-H);
    hi.fill(H);
    if (!obstacles || !obstacles.count) return true;
    const reach = H + ROUND;
    const free = new Float32Array((n + 1) * 2); // what's clear at each station, before any rounding off
    for (let i = 0; i <= n; i++) {
      free[i * 2] = -H;
      free[i * 2 + 1] = H;
    }
    const count = Math.round((reach * 2) / FEEL) + 1;
    const runs = new Array(n + 1);
    const { inside, road } = this;
    const over = wet(edge); // (a crossing's own ground is roadway: what's beside it may be too)
    let cx = 0;
    let cz = 0;
    /** Ground a person may step onto, off the side of the path? */
    const fair = (u) => {
      if (u >= -H && u <= H) return true;
      const x = cx + edge.ez * u;
      const z = cz - edge.ex * u;
      return (!inside || inside(x, z)) && (over || !road || !road(x, z));
    };
    for (let i = 0; i <= n; i++) {
      const s = (edge.len * i) / n;
      cx = edge.ax + edge.ex * s;
      cz = edge.az + edge.ez * s;
      if (!obstacles.blocked(cx, cz, reach + radius)) continue; // nothing anywhere near
      // Every clear run across the path here, and what each is worth: the widest that's on the
      // path is best; failing that, the nearest one beside it.
      const found = (runs[i] = []);
      const take = (from, to) => {
        const a = Math.max(from, -H);
        const b = Math.min(to, H);
        let run;
        if (b >= a) {
          run = { score: 10 + (b - a), lo: a, hi: b, from, to, cost: 0, prev: null };
          if (b - a < PASS) {
            // Squeezed, with open ground to one side or both: enough of that for two to pass.
            let up = b;
            for (let u = b + FEEL; u <= to + 1e-6 && fair(u); u += FEEL) up = Math.min(u, to);
            let down = a;
            for (let u = a - FEEL; u >= from - 1e-6 && fair(u); u -= FEEL) down = Math.max(u, from);
            run.hi = Math.min(up, Math.max(b, a + PASS));
            run.lo = Math.max(down, Math.min(a, run.hi - PASS));
          }
        } else {
          // Wholly off the path: the side of it nearest, and as much of it as two need.
          const left = from > H;
          const near = left ? from : to;
          const end = left ? to : from;
          const step = left ? FEEL : -FEEL;
          let far = near;
          if (fair(near)) for (let u = near + step; (left ? u <= end + 1e-6 : u >= end - 1e-6) && Math.abs(u - near) <= PASS + 1e-6 && fair(u); u += step) far = left ? Math.min(u, end) : Math.max(u, end);
          run = { score: -Math.abs(near) - (fair(near) ? 0 : 5), lo: Math.min(near, far), hi: Math.max(near, far), from, to, cost: 0, prev: null };
        }
        found.push(run);
      };
      let start = null;
      for (let k = 0; k < count; k++) {
        const u = -reach + k * FEEL;
        if (!obstacles.blocked(cx + edge.ez * u, cz - edge.ex * u, radius)) {
          if (start === null) start = u;
        } else if (start !== null) {
          take(start, u - FEEL);
          start = null;
        }
      }
      if (start !== null) take(start, reach);
      if (!found.length) {
        edge.open = false;
        return false;
      }
    }
    // One run at each station, so that each leads into the next: the best of them that do. (The
    // nearest way round a planter at one station and the nearest at the next can be opposite sides
    // of it.) One leads into the next if some of what's clear is in front of both. If no choice of
    // them joins up from end to end, there's no way through.
    let before = null;
    for (let i = 0; i <= n; i++) {
      const here = (runs[i] ??= [{ score: 10 + H * 2, lo: -H, hi: H, from: -reach, to: reach, cost: 0, prev: null }]); // (nothing near: all of it)
      for (const run of here) {
        run.cost = -run.score;
        if (!before) continue;
        let least = Infinity;
        for (const prev of before) {
          const cost = prev.cost + (Math.min(run.to, prev.to) < Math.max(run.from, prev.from) ? APART : 0);
          if (cost < least) {
            least = cost;
            run.prev = prev;
          }
        }
        run.cost += least;
      }
      before = here;
    }
    let run = before.reduce((a, b) => (b.cost < a.cost ? b : a));
    if (run.cost >= APART / 2) {
      edge.open = false;
      return false;
    }
    let any = false;
    for (let i = n; i >= 0; i--) {
      lo[i] = free[i * 2] = run.lo;
      hi[i] = free[i * 2 + 1] = run.hi;
      if (run.lo > 1e-3 - H || run.hi < H - 1e-3) any = true;
      run = run.prev;
    }
    // (Kept as it is too, before any rounding off, where anything stands on the edge at all.)
    edge.free = any ? free : null;
    // Begin to go round before the thing is reached.
    const slack = (FUNNEL * edge.len) / n;
    for (let i = 1; i <= n; i++) {
      lo[i] = Math.max(lo[i], lo[i - 1] - slack);
      hi[i] = Math.min(hi[i], hi[i - 1] + slack);
    }
    for (let i = n - 1; i >= 0; i--) {
      lo[i] = Math.max(lo[i], lo[i + 1] - slack);
      hi[i] = Math.min(hi[i], hi[i + 1] + slack);
    }
    // Where it can't be gone round that gently, it's gone round sharply: by all that's clear there, whatever the stations before it say.
    for (let i = 0; i <= n; i++) {
      if (lo[i] <= hi[i]) continue;
      lo[i] = free[i * 2];
      hi[i] = free[i * 2 + 1];
    }
    return true;
  }

  /** The clear width at `s` along an edge, once it's been measured (clear): [left-most, right-most] as `out.lo`, `out.hi`. */
  width(edge, s, out) {
    if (!edge.lo) {
      out.lo = -edge.half;
      out.hi = edge.half;
      return out;
    }
    const n = edge.lo.length - 1;
    const i = Math.max(0, Math.min(n, Math.round((s / edge.len) * n)));
    out.lo = edge.lo[i];
    out.hi = edge.hi[i];
    return out;
  }

  /** The edge nearest a point, within `reach`: { edge, s, d }, or null. (For a city placing someone, and the checks.) */
  nearest(x, z, reach = 30) {
    const CELL = 24;
    if (!this._grid) {
      this._grid = new Map();
      for (const e of this.edges) {
        const bx = e.ax + e.ex * e.len;
        const bz = e.az + e.ez * e.len;
        for (let i = Math.floor(Math.min(e.ax, bx) / CELL); i <= Math.floor(Math.max(e.ax, bx) / CELL); i++)
          for (let j = Math.floor(Math.min(e.az, bz) / CELL); j <= Math.floor(Math.max(e.az, bz) / CELL); j++) {
            const key = i * 65536 + j;
            const list = this._grid.get(key);
            if (list) list.push(e);
            else this._grid.set(key, [e]);
          }
      }
    }
    let best = null;
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++)
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++)
        for (const e of this._grid.get(i * 65536 + j) ?? []) {
          const s = Math.max(0, Math.min(e.len, (x - e.ax) * e.ex + (z - e.az) * e.ez));
          const d = Math.hypot(x - e.ax - e.ex * s, z - e.az - e.ez * s);
          if (d <= reach && (!best || d < best.d)) best = { edge: e, s, d };
        }
    return best;
  }
}
