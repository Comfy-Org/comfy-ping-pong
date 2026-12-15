/**
 * Bocce, without the picture: the court, how the balls move, who's closest, and what the computer
 * throws. Nothing here knows about three.js or the page (game/Bocce.js is the part that does), so
 * all of it runs under plain node as well: the checks play whole games with it.
 *
 * The court is whatever outline it's given (the two by One Market are a little out of square): the
 * boards are its edges, and a ball stays inside them. Along the court is `s`, from the board you
 * throw over (0) to the far one; across it is `t`, to the thrower's left.
 *
 * A throw leaves the hand low, flies a little way, lands (and loses some of its pace doing it),
 * then rolls: slowing at a steady rate, as a ball does on packed sand, so it stops where you'd
 * expect it to and not long after. Balls knock one another on by their weights: a ball sends the
 * little pallino flying, and stops nearly dead against another ball.
 */

/** A bocce ball and the pallino: radius (m), weight (kg), and how fast each slows as it rolls (m/s²). */
export const BALL = { r: 0.0535, m: 0.92, roll: 1.25 };
export const JACK = { r: 0.032, m: 0.11, roll: 1.75 };
/** How a throw leaves the hand: this high (m), rising at this rate (m/s). */
export const RELEASE = { y: 0.3, up: 1.0 };
const G = 9.81;
/** How much of its speed a ball keeps: off another ball, off a board, and off the ground (which also takes some of its pace). */
const BOUNCE = { ball: 0.8, board: 0.42, ground: 0.28, scrub: 0.22, settle: 0.9 };
/** The physics runs in steps of this (s), however long a frame is. */
export const STEP = 1 / 120;
/** From the middle of a board to its face (m). */
const BOARD = 0.065;
/** How far out the pallino has to be thrown, and how far short of the far board (m). */
export const PALLINO = { near: 9, far: 3.5, side: 0.7 };
/** How far off the computer's throws are, by how good it is: in distance (m) and in direction (rad). */
export const LEVELS = { easy: { d: 0.8, a: 0.026 }, medium: { d: 0.42, a: 0.014 }, hard: { d: 0.2, a: 0.007 } };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A small seeded generator (the checks replay a game throw for throw). */
export function random(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** Bell-shaped about 0, one standard deviation wide. */
  next.bell = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return next;
}

// ------------------------------------------------------------------ the court

export class Court {
  /**
   * @param outline the boards' centre lines, corner to corner: [[x, z], …] (the last may repeat the first)
   * @param end which end you throw from: 0 or 1 (the two ends of its long side, in the order they're given)
   */
  constructor(outline, end = 0) {
    const pts = outline.map(([x, z]) => [x, z]);
    if (pts.length > 1 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-6) pts.pop();
    this.outline = pts;
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % pts.length];
      area += ax * bz - bx * az;
    }
    const turn = Math.sign(area) || 1;
    // Each board: inside it is nx·x + nz·z ≥ d (its face, not its middle).
    this.walls = [];
    let long = null;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % pts.length];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-6) continue;
      const nx = (-(bz - az) / len) * turn;
      const nz = ((bx - ax) / len) * turn;
      const wall = { nx, nz, d: nx * ax + nz * az + BOARD, a: [ax, az], b: [bx, bz], len };
      this.walls.push(wall);
      if (!long || len > long.len) long = wall;
    }
    // Along the court: the way its longest board runs, from the end you throw from.
    let ux = (long.b[0] - long.a[0]) / long.len;
    let uz = (long.b[1] - long.a[1]) / long.len;
    const ends = [...this.walls].sort((p, q) => Math.abs(q.nx * ux + q.nz * uz) - Math.abs(p.nx * ux + p.nz * uz)).slice(0, 2);
    // (The first end is the one its long board starts from.)
    ends.sort((p, q) => q.nx * ux + q.nz * uz - (p.nx * ux + p.nz * uz));
    if (end === 1) {
      ends.reverse();
      ux = -ux;
      uz = -uz;
    }
    this.end = end;
    this.u = [ux, uz];
    this.v = [uz, -ux]; // to the thrower's left
    this.yaw = Math.atan2(ux, uz);
    const [near, far] = ends;
    this.near = near;
    this.far = far;
    // Where it's measured from: the middle of the near board's face.
    const mx = (near.a[0] + near.b[0]) / 2 + near.nx * BOARD;
    const mz = (near.a[1] + near.b[1]) / 2 + near.nz * BOARD;
    this.o = [mx, mz];
    this.length = (far.d - far.nx * mx - far.nz * mz) / (far.nx * ux + far.nz * uz);
    // …but from the middle of its width a metre in, not of that board (they needn't be the same).
    const [lo, hi] = this.span(1, 0);
    this.o = [mx + this.v[0] * ((lo + hi) / 2), mz + this.v[1] * ((lo + hi) / 2)];
  }

  world(s, t = 0) {
    return [this.o[0] + this.u[0] * s + this.v[0] * t, this.o[1] + this.u[1] * s + this.v[1] * t];
  }

  local(x, z) {
    const dx = x - this.o[0];
    const dz = z - this.o[1];
    return [dx * this.u[0] + dz * this.u[1], dx * this.v[0] + dz * this.v[1]];
  }

  /** The room across the court at `s`, `pad` in from the side boards: [least t, most t]. */
  span(s, pad = 0) {
    let lo = -Infinity;
    let hi = Infinity;
    const px = this.o[0] + this.u[0] * s;
    const pz = this.o[1] + this.u[1] * s;
    for (const w of this.walls) {
      if (w === this.near || w === this.far) continue;
      const across = w.nx * this.v[0] + w.nz * this.v[1];
      if (Math.abs(across) < 1e-6) continue;
      const t = (w.d + pad - w.nx * px - w.nz * pz) / across;
      if (across > 0) lo = Math.max(lo, t);
      else hi = Math.min(hi, t);
    }
    return [lo, hi];
  }

  /** Is (x, z) inside the boards, with `pad` to spare? */
  holds(x, z, pad = 0) {
    return this.walls.every((w) => w.nx * x + w.nz * z - w.d >= pad - 1e-9);
  }
}

// ------------------------------------------------------------------ the balls

/** A ball: `side` 0 or 1, or −1 for the pallino. Not in play until it's thrown (`live`). */
export function makeBall(side, id = 0) {
  const kind = side < 0 ? JACK : BALL;
  return { id, side, r: kind.r, m: kind.m, roll: kind.roll, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, live: false, moving: false, spin: 0 };
}

/** Sets a ball going from (x, z): `speed` along `yaw` (the world's: 0 is +z). */
export function launch(ball, x, z, yaw, speed) {
  Object.assign(ball, { x, z, y: RELEASE.y, vx: Math.sin(yaw) * speed, vz: Math.cos(yaw) * speed, vy: RELEASE.up, live: true, moving: true });
}

/**
 * One step of STEP seconds for every ball in play. `events`, if given, collects what was heard:
 * { type: 'land' | 'clack' | 'board', speed, ball, other }.
 * Returns whether anything's still moving.
 */
export function step(court, balls, events = null) {
  const dt = STEP;
  let any = false;
  for (const b of balls) {
    if (!b.live || !b.moving) continue;
    if (b.y > 0 || b.vy > 0) {
      // In the air.
      b.vy -= G * dt;
      b.y += b.vy * dt;
      if (b.y <= 0) {
        const down = -b.vy;
        b.y = 0;
        b.vy = down > BOUNCE.settle ? down * BOUNCE.ground : 0;
        const v = Math.hypot(b.vx, b.vz);
        if (v > 0) {
          const keep = Math.max(0, v - BOUNCE.scrub * down) / v;
          b.vx *= keep;
          b.vz *= keep;
        }
        if (events && down > 0.5) events.push({ type: 'land', speed: down, ball: b });
      }
    } else {
      // Rolling: slower by the same amount every moment, to a stop.
      const v = Math.hypot(b.vx, b.vz);
      const less = b.roll * dt;
      if (v <= less) {
        b.vx = b.vz = 0;
        b.moving = false;
        continue;
      }
      b.vx *= (v - less) / v;
      b.vz *= (v - less) / v;
    }
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.spin += Math.hypot(b.vx, b.vz) * dt;
    // The boards.
    for (const w of court.walls) {
      const out = b.r - (w.nx * b.x + w.nz * b.z - w.d);
      if (out <= 0) continue;
      b.x += w.nx * out;
      b.z += w.nz * out;
      const into = b.vx * w.nx + b.vz * w.nz;
      if (into < 0) {
        b.vx -= (1 + BOUNCE.board) * into * w.nx;
        b.vz -= (1 + BOUNCE.board) * into * w.nz;
        // (Along the board it drags a little too.)
        b.vx *= 0.94;
        b.vz *= 0.94;
        if (events && into < -0.25) events.push({ type: 'board', speed: -into, ball: b });
      }
    }
    any = true;
  }
  if (!any) return false;
  // One another.
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (!a.live) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (!b.live || !(a.moving || b.moving)) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const reach = a.r + b.r;
      if (Math.abs(dx) >= reach || Math.abs(dz) >= reach) continue;
      const dy = b.y + b.r - (a.y + a.r);
      const d2 = dx * dx + dz * dz + dy * dy;
      if (d2 >= reach * reach || d2 < 1e-12) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const nz = dz / d;
      const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
      // Apart again, on the ground, each by the other's share of the weight.
      const flat = Math.hypot(dx, dz);
      if (flat > 1e-6) {
        const push = (Math.sqrt(Math.max(0, reach * reach - dy * dy)) - flat) / flat;
        const wa = b.m / (a.m + b.m);
        a.x -= dx * push * wa;
        a.z -= dz * push * wa;
        b.x += dx * push * (1 - wa);
        b.z += dz * push * (1 - wa);
      }
      if (closing >= 0) continue;
      const kick = (-(1 + BOUNCE.ball) * closing) / (1 / a.m + 1 / b.m);
      a.vx -= (kick / a.m) * nx;
      a.vz -= (kick / a.m) * nz;
      b.vx += (kick / b.m) * nx;
      b.vz += (kick / b.m) * nz;
      // (Up and down only for one that's in the air: a ball on the ground is on the ground.)
      if (a.y > 0) a.vy -= (kick / a.m) * ny;
      if (b.y > 0) b.vy += (kick / b.m) * ny;
      a.moving = b.moving = true;
      if (events) events.push({ type: 'clack', speed: -closing, ball: a, other: b });
    }
  }
  return true;
}

/** Runs it until everything's still (or `most` seconds are up). Returns how long that took (s). */
export function settle(court, balls, most = 20) {
  let n = 0;
  const limit = Math.ceil(most / STEP);
  while (n < limit && step(court, balls)) n++;
  return n * STEP;
}

// --------------------------------------------------------- how hard to throw

const reach = { ball: null, jack: null };

/** How far a throw of `speed` goes before it stops (m), with nothing in its way. */
export function rollOut(speed, kind = BALL) {
  let y = RELEASE.y;
  let vy = RELEASE.up;
  let v = speed;
  let d = 0;
  for (let n = 0; n < 6000 && v > 0; n++) {
    if (y > 0 || vy > 0) {
      vy -= G * STEP;
      y += vy * STEP;
      if (y <= 0) {
        const down = -vy;
        y = 0;
        vy = down > BOUNCE.settle ? down * BOUNCE.ground : 0;
        v = Math.max(0, v - BOUNCE.scrub * down);
      }
    } else {
      v -= kind.roll * STEP;
      if (v <= 0) break;
    }
    d += v * STEP;
  }
  return d;
}

/** How fast to throw for it to stop `distance` metres on (m/s). */
export function speedFor(distance, kind = BALL) {
  const key = kind === JACK ? 'jack' : 'ball';
  // (Worked out once: speeds a tenth of a metre a second apart, and between two of them it's as good as straight.)
  const table = (reach[key] ??= Array.from({ length: 181 }, (_, i) => rollOut(i * 0.1, kind)));
  let i = 1;
  while (i < table.length - 1 && table[i] < distance) i++;
  const k = clamp((distance - table[i - 1]) / Math.max(1e-9, table[i] - table[i - 1]), 0, 1);
  return (i - 1 + k) * 0.1;
}

// ------------------------------------------------------------------ the score

/**
 * Who's closest. `near`: each side's nearest ball to the pallino (m, between their middles; Infinity
 * with none in play). `lead`: the side that's closest (−1: nobody, or a dead heat). `points`: how
 * many of its balls are closer than the other side's best. `scoring`: those balls.
 */
export function standing(balls, jack) {
  const near = [Infinity, Infinity];
  const live = balls.filter((b) => b.live && b.side >= 0);
  if (!jack?.live) return { near, lead: -1, points: 0, scoring: [] };
  for (const b of live) {
    b.d = Math.hypot(b.x - jack.x, b.z - jack.z);
    near[b.side] = Math.min(near[b.side], b.d);
  }
  const lead = Math.abs(near[0] - near[1]) < 1e-4 || !live.length ? -1 : near[0] < near[1] ? 0 : 1;
  const scoring = lead < 0 ? [] : live.filter((b) => b.side === lead && b.d < near[1 - lead]);
  return { near, lead, points: scoring.length, scoring };
}

/**
 * Whose throw it is: the side that isn't closest throws until it is, or has no balls left.
 * `left`: how many each side still has. Returns −1 when the frame's over.
 */
export function nextThrow(state, left, last) {
  if (left[0] + left[1] === 0) return -1;
  let side = state.lead < 0 ? 1 - last : 1 - state.lead;
  if (!left[side]) side = 1 - side;
  return side;
}

// --------------------------------------------------------------- the computer

/**
 * Chooses a throw for `side` by trying a few out (on a copy of the court, to see where everything
 * ends up) and taking the one that leaves it best off, even thrown a little wrong. It's done a few
 * tries at a time: run(ms) until it returns true, then `best` is { a, d }: the way to throw (rad
 * from straight down the court, to the left) and how far on the ball's to stop (m).
 */
export class Plan {
  /** @param from where its throws leave the hand: [s, t] */
  constructor(court, balls, jack, side, from, level = LEVELS.medium) {
    Object.assign(this, { court, balls, jack, side, from, level });
    this.best = null;
    this._value = -Infinity;
    this._tries = this._candidates();
    this._i = 0;
  }

  /** The throw that would stop at court point (s, t): { a, d }. */
  aimAt(s, t) {
    const ds = s - this.from[0];
    const dt = t - this.from[1];
    return { a: Math.atan2(dt, ds), d: Math.hypot(ds, dt) };
  }

  _candidates() {
    const { court, balls, jack, side } = this;
    const [js, jt] = court.local(jack.x, jack.z);
    const out = [];
    const at = (s, t, extra = 0, kind = 'draw') => {
      const [lo, hi] = court.span(s, BALL.r + 0.02);
      const shot = this.aimAt(clamp(s, 0.5, court.length - BALL.r - 0.02), clamp(t, lo, hi));
      shot.d += extra;
      shot.kind = kind;
      out.push(shot);
    };
    // Up to the pallino: just short of it, either side of it, a little past.
    for (const [ds, dt] of [[-0.14, 0], [-0.3, 0], [-0.55, 0], [-0.12, 0.16], [-0.12, -0.16], [0.02, 0.2], [0.02, -0.2], [-0.15, 0.34], [-0.15, -0.34], [0.16, 0], [-0.9, 0]]) at(js + ds, jt + dt);
    // Through whatever of theirs is in the way or lying close: hard enough to carry on past it.
    const st = standing(balls, jack);
    for (const b of balls) {
      if (!b.live || b.side !== 1 - side || b.d > Math.max(1.2, st.near[side])) continue;
      const [bs, bt] = court.local(b.x, b.z);
      for (const extra of [1.2, 3, 5.5]) at(bs, bt, extra, 'hit');
    }
    // And at the pallino itself, to move it.
    for (const extra of [0.8, 2.2]) at(js, jt, extra, 'pallino');
    return out;
  }

  /** How good the court looks for this side once everything's stopped. */
  _worth(balls, jack) {
    const st = standing(balls, jack);
    const mine = st.near[this.side];
    const points = st.lead === this.side ? st.points : st.lead < 0 ? 0 : -st.points;
    return points - 0.35 * Math.min(mine, 4) + 0.1 * Math.min(st.near[1 - this.side], 4);
  }

  _try(shot, da, dd) {
    const { court } = this;
    const balls = this.balls.map((b) => ({ ...b }));
    const jack = balls.find((b) => b.side < 0);
    const ball = makeBall(this.side, -2);
    const a = shot.a + da;
    const [x, z] = court.world(this.from[0], this.from[1]);
    launch(ball, x, z, court.yaw + a, speedFor(Math.max(0.5, shot.d + dd)));
    balls.push(ball);
    settle(court, balls, 14);
    return this._worth(balls, jack);
  }

  /** A few more tries, for up to `ms`. True once it's decided. */
  run(ms = 2) {
    const t0 = performance.now();
    const { level } = this;
    while (this._i < this._tries.length) {
      const shot = this._tries[this._i++];
      // As aimed, and as it might come out: long and right, short and left.
      const worth = 0.5 * this._try(shot, 0, 0) + 0.25 * this._try(shot, level.a, level.d * 0.8) + 0.25 * this._try(shot, -level.a, -level.d * 0.8);
      if (worth > this._value) {
        this._value = worth;
        this.best = shot;
      }
      if (performance.now() - t0 >= ms) break;
    }
    return this._i >= this._tries.length;
  }
}

/** Where the computer puts the pallino when it's its to throw: { a, d }. */
export function pallinoThrow(court, from, rng) {
  const s = PALLINO.near + 1 + rng() * (court.length - PALLINO.far - PALLINO.near - 2);
  const [lo, hi] = court.span(s, PALLINO.side + 0.3);
  const t = lo + rng() * (hi - lo);
  return { a: Math.atan2(t - from[1], s - from[0]), d: Math.hypot(s - from[0], t - from[1]) };
}

/** A throw as it comes out of the computer's hand: `shot` with its level's unsteadiness. */
export function unsteady(shot, level, rng) {
  return { a: shot.a + rng.bell() * level.a, d: Math.max(1, shot.d + rng.bell() * level.d) };
}
