import * as THREE from 'three';

/** Getting to a seat and away from it. */
const GO = {
  pace: 1.6, // walking speed (m/s)
  gain: 5, // how quickly you get up to it (m/s²)
  brake: 3,
  ahead: 0.14, // how far ahead along the way you face (m)
  reach: 0.62, // how close you get to a chair before you pull it out (m)
  turn: 0.22, // the last stretch to the seat, where you start turning your back to it (m)
  pull: 0.45, // seconds to pull a chair out, or slide in on it…
  slide: 0.8, // …or longer, if it's further than this in that time (m/s)
  near: 0.3, // already this close to the front of the seat: just sit (m)
};

/**
 * Someone on their way to a seat, on it, or getting up from it:
 *
 *   go    walking round to the front of it, pulling the chair out on the way
 *   sit   sitting down (Character animates that), then sliding in
 *   back  sliding back out
 *   up    standing up
 *   out   walking clear of the furniture; then `done`
 *
 * It moves `who.walk` like any other walking, so online the other player sees the same.
 */
export class Sitting {
  /**
   * @param route SeatRoute
   * @param info  () => what goes in walk.sit once you're there, or null if you can't sit after all
   */
  constructor(route, who, seat, info) {
    Object.assign(this, { route, who, seat, info, phase: 'go', done: false, way: null });
    /** Which way you'd like to go once you're up (a direction on the floor), if any. */
    this.steer = null;
    const w = who.walk;
    const from = { x: w.pos.x, z: w.pos.z };
    this.plan = route.plan(seat, from, who);
    /** No way there (someone's stood in it since you were offered the seat): up to the caller (chess sits you down regardless). */
    this.failed = !this.plan;
    this.plan ??= {};
    const { slide, front, path } = this.plan;
    this.slides = !!slide && (slide.x !== 0 || slide.z !== 0);
    /** How far the seat is along its slide: 0 in its place, 1 where you sit down. A bench stays put; only you slide. */
    this.k = this.slides && !seat.movable ? 1 : 0;
    // Right in front of it already: the sitting animation takes that last step back itself.
    const inFront = (from.x - seat.x) * seat.fx + (from.z - seat.z) * seat.fz > 0.3;
    if (path && !(inFront && Math.hypot(front.x - from.x, front.z - from.z) < GO.near)) {
      this.way = new Way(path);
      this.way.face = seat.yaw;
    }
    w.target = null;
    seat.user = this;
  }

  /** How far the seat is from its place. */
  get offset() {
    const e = this.k * this.k * (3 - 2 * this.k);
    return { x: (this.plan.slide?.x ?? 0) * e, z: (this.plan.slide?.z ?? 0) * e };
  }

  /** Get up, or never mind. */
  stand() {
    if (this.phase === 'go') this._walkOut();
    else if (this.phase === 'sit') this.phase = 'back';
  }

  update(dt) {
    const { who, seat, plan, slides } = this;
    const w = who.walk;
    if (this.done) return;
    if (!w) return this.release();
    const step = dt / Math.max(GO.pull, slides ? Math.hypot(plan.slide.x, plan.slide.z) / GO.slide : 0);
    if (this.phase === 'go') {
      // The chair comes out as you reach it, and you wait for it if you have to.
      let hold;
      if (slides && seat.movable) {
        this.by ??= this.way ? this.way.reaches(seat, GO.reach) : 0;
        if (!this.way || this.way.s > this.by - 0.3) this.k = Math.min(1, this.k + step);
        if (this.k < 0.7) hold = this.by;
      }
      const there = !this.way || walkAlong(who, this.way, dt, hold);
      if (there && (!slides || this.k === 1)) this._sitDown();
    } else if (this.phase === 'sit') {
      const anim = who._seatAnim;
      if (anim?.mode === 'sit' && anim.k > 0.9) this.k = Math.max(0, this.k - step);
    } else if (this.phase === 'back') {
      this.k = slides ? Math.min(1, this.k + step) : 0;
      if (slides && this.k < 1) return;
      const out = plan.front ?? { x: seat.x + seat.fx * 0.55, z: seat.z + seat.fz * 0.55 };
      w.sit = null;
      w.reach = null;
      w.pos.set(out.x, 0, out.z);
      w.yaw = seat.yaw;
      this.phase = 'up';
    } else if (this.phase === 'up') {
      if (!who._seatAnim) this._walkOut();
    } else {
      this.way.on = !!this.steer;
      if (walkAlong(who, this.way, dt)) this.release();
    }
  }

  _sitDown() {
    const { who, seat, plan } = this;
    const w = who.walk;
    const info = this.info();
    if (!info) return this._walkOut();
    const x = seat.x + seat.ox;
    const z = seat.z + seat.oz;
    Object.assign(w, { speed: 0, target: null });
    w.pos.set(x, 0, z);
    w.yaw = seat.yaw;
    w.sit = { ...info, x, z, yaw: seat.yaw, front: plan.front, seat };
    this.phase = 'sit';
  }

  /** From wherever you are to open floor. */
  _walkOut() {
    const { x, z } = this.who.walk.pos;
    const path = this.route.free(x, z) ? null : this.route.leave(this.seat, { x, z }, this.who, this.steer);
    if (!path) return this.release();
    this.way = new Way(path, this.way?.v);
    this.phase = 'out';
  }

  /** Nothing more to do with this seat (a chair goes back to its place by itself). */
  release() {
    this.done = true;
    if (this.seat.user === this) this.seat.user = null;
  }
}

/** Walks someone along a way, easing off at the end. Returns true once they're there. */
export function walkAlong(who, way, dt, hold) {
  const w = who.walk;
  const left = way.length - way.s;
  const turning = way.face !== undefined && left < GO.turn;
  // Facing well away from where you're heading, you turn first.
  const align = turning ? 1 : Math.cos(w.yaw - (w._body ?? w.yaw));
  let v = (way.on ? GO.pace : Math.min(GO.pace, Math.sqrt(2 * GO.brake * left) + 0.12)) * THREE.MathUtils.smoothstep(align, 0.1, 0.9);
  if (hold !== undefined) v = Math.min(v, Math.sqrt(2 * GO.brake * Math.max(0, hold - way.s)));
  way.v += THREE.MathUtils.clamp(v - way.v, -GO.gain * 2 * dt, GO.gain * dt);
  way.s = Math.min(way.length, way.s + way.v * dt);
  // Waiting for the chair: no further than that, and stood still there until it's out.
  if (hold !== undefined && way.s > hold) {
    way.s = Math.max(hold, way.s - way.v * dt);
    way.v = 0;
  }
  const p = way.at(way.s);
  const to = way.at(Math.min(way.length, way.s + GO.ahead));
  if (turning) w.yaw = way.face;
  else if (Math.hypot(to.x - p.x, to.z - p.z) > 0.03) w.yaw = Math.atan2(to.x - p.x, to.z - p.z);
  w.pos.set(p.x, 0, p.z);
  w.speed = way.v;
  return way.s >= way.length - 0.005;
}

/** A line to walk along, by distance from its start. `face`: which way to face at the end. `on`: you'll carry on from there, so don't slow down. */
export class Way {
  constructor(points, v = 0) {
    this.points = points;
    this.s = 0;
    this.v = v;
    this.sum = [0];
    for (let i = 1; i < points.length; i++) this.sum.push(this.sum[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
    this.length = this.sum[this.sum.length - 1];
  }

  at(s) {
    let i = 1;
    while (i < this.sum.length - 1 && this.sum[i] < s) i++;
    const u = Math.min(1, (s - this.sum[i - 1]) / Math.max(1e-6, this.sum[i] - this.sum[i - 1]));
    const a = this.points[i - 1], b = this.points[i];
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
  }

  /** How far along it first comes within `r` of a point. */
  reaches(p, r) {
    for (let s = 0; s < this.length; s += 0.05) {
      const q = this.at(s);
      if (Math.hypot(q.x - p.x, q.z - p.z) < r) return s;
    }
    return this.length;
  }
}
