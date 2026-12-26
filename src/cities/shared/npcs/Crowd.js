import { seeded, clamp, wrap } from './random.js';
import { wet } from './WalkGraph.js';

/**
 * The people themselves: who's where, where each is going, and how they keep out of each other's
 * way and out from under the traffic. No picture of them is made here (Figures.js draws what this
 * works out), and nothing here needs three.js or a browser, so a check can walk a crowd for an hour
 * in a second.
 *
 * HOW ONE WALKS. Each person follows a point that runs ahead of them down the middle of the path,
 * a little to the right of it as people do: the point keeps to the path exactly, turning its corners
 * square, and the person walks toward it at their own pace, which rounds the corners off. Where they
 * are along the way is a count of metres since they set out (`odo`), so everything ahead of them
 * (the next crossing, the place to wait for it) is a number to compare with that.
 *
 * WHERE THEY GO. Nowhere in particular: at each joining of paths, mostly straight on, sometimes a
 * turn, now and then over a crossing; back the way they came from a dead end.
 *
 * EACH OTHER. Someone coming the other way: both keep right. Someone slower ahead: round them where
 * there's room, behind them where there isn't. Anyone given in `people` (the players) is gone round
 * the same way, with more room. Nobody waits for ever: after a few seconds stuck, a person edges
 * through, or turns back.
 *
 * TRAFFIC. Where a lane of traffic runs over the path ahead (a gate: Lanes.js), a person stops at
 * the kerb before it and looks: at every vehicle that could reach any lane of the crossing before
 * they're over it, and at the light that holds those lanes, now and for as long as crossing takes.
 * Only when all of it is clear do they set out, briskly; caught out halfway, they hurry. A crossing
 * the city has given a light of its own (`signal` on the path) is waited at the same way.
 * `inRoad` is the people on a carriageway that isn't held at a red: the list a city hands its
 * traffic, so that cars stop for them as they do for a player.
 */

/** How far ahead of a person the point they follow runs (m). */
const LEASH = 1.1;
/** A person's own half-width (m), and the room one leaves another, and a player. */
const BODY = 0.28;
const ROOM = 0.72;
const BERTH = 0.9;
/** The least room beside someone to go past them without brushing (m, middle to middle). */
const PASSING = 0.56;
/** How fast a person steps aside (m/s). */
const SIDESTEP = 0.9;
/** How far before the nearest lane the wait is, when there's no kerb to wait at (m). */
const BACK = 3;
/** A lane's half-width as a person counts it: clear of it this far past its middle (m). */
const LANE = 2.4;
/** How far ahead the way is kept planned (m). */
const AHEAD = 40;
/** A hurry (m/s). */
const JOG = 2.6;

const KIND_WEIGHT = { sidewalk: 1, path: 0.8, steps: 0.5, crossing: 0.4 };
const NONE = [];

export class Crowd {
  /**
   * @param graph where they walk (WalkGraph.js)
   * @param obstacles what stands in the way (Obstacles.js), or null
   * @param lanes the traffic (Lanes.js, already marked on the graph), or null
   * @param groundAt (x, z) → y, or null for flat ground
   * @param max how many people there can be at once
   * @param pace the slowest and fastest anyone ambles (m/s)
   */
  constructor({ graph, obstacles = null, lanes = null, groundAt = null, max = 64, seed = 1, pace = [1.05, 1.55] }) {
    this.graph = graph;
    this.obstacles = obstacles;
    this.lanes = lanes;
    this.groundAt = groundAt;
    this.pace = pace;
    this.random = seeded(seed);
    this.time = 0;
    this.count = 0;
    /** Everyone there could be: `active` says who's there now. A person keeps their place in this list for life. */
    this.agents = Array.from({ length: max }, (_, id) => ({ id, active: false, plan: [], pending: [], road: { x: 0, y: 0, z: 0 } }));
    /** The people on a carriageway that traffic isn't being held off: { x, y, z } each. */
    this.inRoad = [];
    this._people = [];
    this._hash = new Map();
    this._w = { lo: 0, hi: 0 };
    this._room = { nose: 0, tail: 0 };
    this._p = { x: 0, z: 0 };
    this._frame = 0;
  }

  // ------------------------------------------------------------------ coming and going

  /**
   * Puts someone on an edge, `s` metres along it, walking toward its `b` end (dir 1) or its `a`
   * end (−1). Returns them, or null if everyone's out already or the edge is shut.
   */
  spawn(edge, s, dir = 1) {
    if (this.count >= this.agents.length || !this.graph.clear(edge, this.obstacles, BODY)) return null;
    const a = this.agents.find((x) => !x.active);
    const r = this.random;
    const sigma = dir > 0 ? s : edge.len - s;
    a.active = true;
    a.seed = (r() * 4294967296) >>> 0;
    a.pref = this.pace[0] + (this.pace[1] - this.pace[0]) * r();
    a.speed = a.pref * 0.9;
    a.side = BODY + 0.05 + r() * Math.max(0, edge.half - BODY - 0.1); // how far right of the middle they like to walk
    a.lat = a.side;
    a.odo = sigma;
    a.plan.length = a.pending.length = 0;
    a.plan.push({ edge, dir, start: 0 });
    a.hold = a.crossing = null;
    a.pause = a.blocked = a.squeeze = a.turned = a.jam = 0;
    a.patience = 1.5 + r() * 2;
    a.blocker = 0;
    a.tier = 0;
    a.at = a.lat;
    a.phase = r() * Math.PI * 2;
    a.look = 0;
    a.waiting = false;
    a.vx = a.vz = 0;
    this._gates(a, a.plan[0]);
    this._carrot(a);
    a.x = this._p.x;
    a.z = this._p.z;
    a.heading = Math.atan2(edge.ex * dir, edge.ez * dir);
    a.y = this.groundAt ? this.groundAt(a.x, a.z) || 0 : this.graph.height(edge, s);
    this.count++;
    return a;
  }

  remove(a) {
    if (!a.active) return;
    a.active = false;
    a.plan.length = a.pending.length = 0;
    a.hold = a.crossing = null;
    this.count--;
  }

  clear() {
    for (const a of this.agents) this.remove(a);
    this.inRoad.length = 0;
  }

  // ------------------------------------------------------------------ the way ahead

  /** Where the path goes on from the end of a step: mostly straight ahead, sometimes a turn, and back again from a dead end. */
  _next(step) {
    const { graph } = this;
    const { edge, dir } = step;
    const at = dir > 0 ? edge.b : edge.a;
    const fx = edge.ex * dir;
    const fz = edge.ez * dir;
    let total = 0;
    const ways = [];
    for (const e of graph.nodes[at].edges) {
      if (e === edge || !graph.clear(e, this.obstacles, BODY)) continue;
      const d = e.a === at ? 1 : -1;
      const straight = (1 + fx * e.ex * d + fz * e.ez * d) / 2; // 1 dead ahead … 0 straight back
      // (Halfway over a road, the rest of the crossing is where you're going.)
      const w = edge.kind === 'crossing' && e.kind === 'crossing' ? 4 : (0.15 + straight * straight) * (KIND_WEIGHT[e.kind] ?? 0.8);
      ways.push(e, d, w);
      total += w;
    }
    if (!ways.length) return { edge, dir: -dir, start: step.start + edge.len };
    let pick = this.random() * total;
    let i = 0;
    for (; i < ways.length - 3; i += 3) if ((pick -= ways[i + 2]) < 0) break;
    return { edge: ways[i], dir: ways[i + 1], start: step.start + edge.len };
  }

  /** What has to be looked at before walking a step: each lane over it, and its own light if it has one. */
  _gates(a, step) {
    const { edge, dir, start } = step;
    if (edge.signal) a.pending.push({ gate: null, signal: edge.signal, odo: start + Math.min(1.5, edge.len / 2), end: start + edge.len, dir });
    const n = edge.gates.length;
    for (let i = 0; i < n; i++) {
      const gate = edge.gates[dir > 0 ? i : n - 1 - i];
      const odo = start + (dir > 0 ? gate.s : edge.len - gate.s);
      a.pending.push({ gate, signal: null, odo, end: odo + LANE, dir });
    }
    if (edge.signal && n) a.pending.sort((p, q) => p.odo - q.odo);
  }

  /** Keeps the way planned a little ahead, and through to the far kerb of any crossing it's reached. */
  _extend(a) {
    const plan = a.plan;
    for (let guard = 0; guard < 16; guard++) {
      const last = plan[plan.length - 1];
      if (last.start + last.edge.len >= a.odo + AHEAD && last.edge.kind !== 'crossing') break;
      if (plan.length >= 24) break;
      const step = this._next(last);
      plan.push(step);
      this._gates(a, step);
    }
  }

  /** Turns back the way they came, from where the point they follow is now. */
  _turn(a) {
    const { edge, dir, start } = a.plan[0];
    const sigma = clamp(a.odo - start, 0, edge.len);
    a.plan.length = a.pending.length = 0;
    a.plan.push({ edge, dir: -dir, start: a.odo - (edge.len - sigma) });
    a.hold = a.crossing = null;
    a.waiting = false;
    a.turned = 8;
    this._gates(a, a.plan[0]);
    // (What's behind them now on this edge isn't theirs to wait for.)
    while (a.pending.length && a.pending[0].odo < a.odo) a.pending.shift();
  }

  /** The point a person follows → this._p, kept inside the path's clear width. Returns its step. */
  _carrot(a) {
    const plan = a.plan;
    while (plan.length > 1 && a.odo - plan[0].start > plan[0].edge.len) plan.shift();
    const step = plan[0];
    const e = step.edge;
    const sigma = clamp(a.odo - step.start, 0, e.len);
    const s = step.dir > 0 ? sigma : e.len - sigma;
    const w = this.graph.width(e, s, this._w);
    // (To a person's right is the edge's left when they're walking it backwards.)
    let lo = step.dir > 0 ? -w.hi : w.lo;
    let hi = step.dir > 0 ? -w.lo : w.hi;
    if (a.latMin > lo) lo = Math.min(a.latMin, hi);
    if (a.latMax < hi) hi = Math.max(a.latMax, lo);
    const lat = clamp(a.lat, lo, hi);
    this._p.x = e.ax + e.ex * s - step.dir * e.ez * lat;
    this._p.z = e.az + e.ez * s + step.dir * e.ex * lat;
    a.lo = lo;
    a.hi = hi;
    return step;
  }

  // ------------------------------------------------------------------ the road

  /**
   * The nearest dry ground on the way at or before `odo`, looking back from step `i`: where to stand
   * and wait, a little in from its edge. null if the way is roadway right back to where they are.
   */
  _kerb(a, i, odo) {
    const plan = a.plan;
    for (let j = i; j >= 0; j--) {
      const { edge, dir, start } = plan[j];
      const upTo = Math.min(odo - start, edge.len);
      if (upTo < 0) continue;
      if (!wet(edge)) return start + upTo - 0.3; // (a sidewalk: its end is the kerb)
      let best = null;
      for (const [s0, s1] of edge.dry ?? NONE) {
        const lo = dir > 0 ? s0 : edge.len - s1;
        const hi = Math.min(dir > 0 ? s1 : edge.len - s0, upTo);
        if (hi >= lo && (best === null || hi > best)) best = Math.max(lo, hi - 0.35, (lo + hi) / 2 - 0.35);
      }
      if (best !== null) return start + best;
    }
    return null;
  }

  /** Is there an island to stand on, on the way between two places? (A stretch of dry ground a pace and a half long.) */
  _island(a, from, to) {
    for (const { edge, dir, start } of a.plan) {
      if (start > to) break;
      if (start + edge.len < from) continue;
      if (!wet(edge)) {
        if (Math.min(to, start + edge.len) - Math.max(from, start) >= 1.5) return true;
        continue;
      }
      for (const [s0, s1] of edge.dry ?? NONE) {
        const lo = start + (dir > 0 ? s0 : edge.len - s1);
        const hi = start + (dir > 0 ? s1 : edge.len - s0);
        if (Math.min(hi, to) - Math.max(lo, from) >= 1.5) return true;
      }
    }
    return false;
  }

  /**
   * The next thing ahead to wait for, with everything that has to be clear at once: every lane
   * from this kerb to the next dry ground, be that the far kerb or an island halfway.
   */
  _hold(a, here) {
    const first = a.pending[0];
    const plan = a.plan;
    let i = 0;
    while (i < plan.length - 1 && plan[i].start + plan[i].edge.len < first.odo) i++;
    const group = [first];
    let end = first.end;
    for (let n = 1; n < a.pending.length; n++) {
      const p = a.pending[n];
      const before = group[group.length - 1];
      // (Anything this side of where the last one ends is part of the same go, island or no.)
      if (p.odo > end && (p.odo - before.odo > 40 || this._island(a, before.odo + LANE / 2, p.odo - LANE / 2))) break;
      group.push(p);
      end = Math.max(end, p.end);
    }
    const kerb = this._kerb(a, i, first.odo - LANE / 2) ?? first.odo - BACK;
    const r = this.random;
    a.hold = { odo: Math.max(here, Math.min(kerb, first.odo - LANE)), group, end, wait: 0, timer: 0, patience: 45 + r() * 30, look: r() < 0.4 ? 0.3 + r() * 0.9 : 0 };
  }

  /** Is everything a person is waiting for clear, for as long as it'll take them to get over it? */
  _clear(a, here, pace) {
    const { lanes } = this;
    for (const p of a.hold.group) {
      const over = Math.max(0, p.end - here) / pace + 0.4;
      if (p.gate ? lanes.threat(p.gate, over, this.time) : !lanes.red(p.signal, this.time, over + 0.5)) return false;
    }
    return true;
  }

  /** Halfway over: is anything coming, or the light about to change? And is there a car standing in the way? */
  _cross(a, here, dt) {
    const c = a.crossing;
    const { lanes } = this;
    if (here > c.end) {
      a.crossing = null;
      return Infinity;
    }
    let limit = Infinity;
    c.timer -= dt;
    const look = c.timer <= 0;
    if (look) {
      c.timer = 0.3;
      c.hurry = false;
    }
    let exposed = false;
    for (const p of c.group) {
      if (p.end < here) continue;
      if (!p.gate) {
        if (look && !lanes.red(p.signal, this.time, Math.max(0, p.end - here) / c.pace)) c.hurry = true;
        continue;
      }
      if (!lanes.held(p.gate, this.time)) exposed = true;
      if (look && lanes.threat(p.gate, Math.max(0, p.end - here) / c.pace, this.time, 0.5)) c.hurry = true;
      // A car standing on the crossing, or with its nose over the line: round the end of it, or wait for it to go.
      const d = p.odo - here;
      if (d > 4.5 || d < -1.2) continue;
      const room = lanes.room(p.gate, this._room);
      if (room.nose > 2.5 && room.tail > 2.5) continue;
      const kr = -p.dir * p.gate.k; // a step to their right, along the lane
      const need = BODY + 0.4;
      let lo = -Infinity;
      let hi = Infinity;
      if (Math.abs(kr) > 0.35) {
        const a0 = (need - room.nose) / kr;
        const a1 = (room.tail - need) / kr;
        lo = Math.min(a0, a1);
        hi = Math.max(a0, a1);
        if (kr > 0 ? a0 > a1 : a1 > a0) lo = Infinity; // no room either end
      } else if (room.nose < need || room.tail < need) lo = Infinity;
      if (lo > a.hi || hi < a.lo) {
        if (d > 1.2) limit = Math.min(limit, p.odo - 1.6);
      } else {
        a.latMin = lo;
        a.latMax = hi;
      }
    }
    if (exposed && here > c.from) {
      a.road.x = a.x;
      a.road.y = a.y;
      a.road.z = a.z;
      this.inRoad.push(a.road);
    }
    return limit;
  }

  // ------------------------------------------------------------------ each other

  /** One other person, as `a` sees them: which way to step for them (a.shift) and how fast it's safe to go (a.top). */
  _mind(a, o, person, fx, fz) {
    const dx = o.x - a.x;
    const dz = o.z - a.z;
    const f = dx * fx + dz * fz;
    if (f < -0.5) return; // behind: theirs to mind
    const going = o.vx * fx + o.vz * fz; // their speed, the way I'm going
    const oncoming = going < -0.25;
    if (f > (oncoming ? 6 : 3.2)) return;
    const side = -dx * fz + dz * fx; // how far to my right they are
    const room = person ? BERTH : ROOM;
    const off = Math.abs(side);
    if (off >= room) return;
    // Step aside: each to their right for someone coming; and round someone going my way on the
    // side I'm on already, if the path has room for me there, the other side of them if it hasn't.
    let way;
    if (oncoming) way = side > 0.3 ? -1 : 1;
    else {
      const there = a.at + side; // where they are across the path
      const right = a.hi - there;
      const left = there - a.lo;
      const mine = off > 0.12 ? (side > 0 ? -1 : 1) : left > right ? -1 : 1;
      if ((mine > 0 ? right : left) >= PASSING) way = mine;
      else if ((mine > 0 ? left : right) >= PASSING) way = -mine;
      else way = left > right ? -1 : 1;
    }
    const want = side + way * room; // from where I am, to that far clear of them
    if (Math.abs(want) > Math.abs(a.shift)) a.shift = want;
    // And not into them, while there isn't the room yet: a step behind someone going my way, and
    // short of someone coming. (Whoever's in front goes on; of two side by side, one does.)
    if (off >= (person ? 0.62 : 0.5) || (a.squeeze > 0 && !person) || f < 0) return;
    if (!person && !oncoming && f < 0.35 && a.id < o.id && dx * Math.sin(o.heading) + dz * Math.cos(o.heading) <= 0) return;
    const v = Math.max(0, Math.max(0, going) + (f - (person ? 0.85 : 0.68)) * 1.5);
    if (v < a.top) {
      a.top = v;
      a.blocker = person ? 2 : 1;
    }
  }

  /** Everyone near enough to matter: sets a.shift (which way to step) and returns how fast `a` may go for them. */
  _others(a, fx, fz) {
    a.top = Infinity;
    a.shift = 0;
    a.blocker = 0;
    const ci = Math.floor(a.x / 3);
    const cj = Math.floor(a.z / 3);
    for (let i = ci - 2; i <= ci + 2; i++)
      for (let j = cj - 2; j <= cj + 2; j++) {
        const list = this._hash.get(i * 65536 + j);
        if (list) for (const o of list) if (o !== a) this._mind(a, o, false, fx, fz);
      }
    for (const o of this._people) if ((o.x - a.x) ** 2 + (o.z - a.z) ** 2 < 49) this._mind(a, o, true, fx, fz);
    return a.top;
  }

  // ------------------------------------------------------------------ a frame

  /**
   * Everyone on by `dt` seconds.
   *
   * @param time the city's clock for its lights (s); its own count of seconds if none is given
   * @param people who else is about, to be kept clear of: [{ x, z }] (the players). Holes in the list are passed over
   * @param tierAt (x, z) → 0 near, 1, 2 far, 3 out of sight: how much care each person is walked
   *   with (Cells.js). Far off they keep to the middle of the path and mind only the traffic; out of
   *   sight they stand still (whoever looks after the crowd takes them away). Without it, everyone's near.
   */
  update(dt, { time, people = null, tierAt = null } = {}) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1); // (a tab that's been away doesn't send everyone through a wall)
    this.time = time ?? this.time + dt;
    this._frame++;
    this.inRoad.length = 0;
    // The players, and how fast each is going (from where they were last frame).
    const seen = this._people;
    let n = 0;
    for (const p of people ?? []) {
      if (!p) continue;
      const o = (seen[n] ??= { x: p.x, z: p.z, vx: 0, vz: 0 });
      const near = Math.hypot(p.x - o.x, p.z - o.z) < 2; // (not a jump to somewhere else)
      o.vx = near ? (p.x - o.x) / dt : 0;
      o.vz = near ? (p.z - o.z) / dt : 0;
      o.x = p.x;
      o.z = p.z;
      n++;
    }
    seen.length = n;
    const hash = this._hash;
    for (const list of hash.values()) list.length = 0;
    for (const a of this.agents) {
      if (!a.active) continue;
      a.tier = tierAt ? tierAt(a.x, a.z) : 0;
      if (a.tier > 1) continue;
      const key = Math.floor(a.x / 3) * 65536 + Math.floor(a.z / 3);
      const list = hash.get(key);
      if (list) list.push(a);
      else hash.set(key, [a]);
    }
    for (const a of this.agents) if (a.active && a.tier < 3) this._step(a, dt);
  }

  _step(a, dt) {
    const near = a.tier < 2;
    const r = this.random;
    this._extend(a);
    a.latMin = -Infinity;
    a.latMax = Infinity;
    this._carrot(a);
    let dx = this._p.x - a.x;
    let dz = this._p.z - a.z;
    let gap = Math.hypot(dx, dz);
    const here = a.odo - (near ? Math.min(gap, LEASH) : 0); // how far they've come themselves
    while (a.pending.length && a.pending[0].end < here && !a.crossing) a.pending.shift(); // (behind them already)

    // The road: what's ahead to wait for, and whether it's clear.
    let limit = Infinity;
    let pace = a.pref;
    a.waiting = false;
    if (a.crossing) {
      limit = this._cross(a, here, dt);
      if (a.crossing) pace = a.crossing.hurry ? JOG : a.crossing.pace;
    }
    if (!a.crossing && this.lanes) {
      if (!a.hold && a.pending.length && a.pending[0].odo - here < 30) this._hold(a, here);
      const h = a.hold;
      if (h) {
        limit = Math.min(limit, h.odo);
        if (h.odo - here < 2.2) {
          h.timer -= dt;
          if (h.timer <= 0) {
            h.timer = 0.3;
            const brisk = clamp(a.pref * 1.25, 1.35, 1.9);
            if (h.look <= 0 && this._clear(a, here, brisk)) {
              a.crossing = { group: h.group, from: h.group[0].odo - LANE, end: h.end, pace: brisk, hurry: false, timer: 0.3 };
              a.pending.splice(0, h.group.length);
              a.hold = null;
              limit = Infinity;
              pace = brisk;
            }
          }
          if (a.hold && a.speed < 0.15) {
            a.waiting = true;
            h.wait += dt;
            h.look -= dt;
            if (h.wait > h.patience) this._turn(a); // it's never going to clear: somewhere else, then
          }
        }
      }
    } else if (!this.lanes) a.pending.length = 0;

    // A rest at a dead end, before going back.
    if (a.pause > 0) {
      limit = Math.min(limit, a.odo);
      if (a.speed < 0.1) a.pause -= dt;
    }

    // Each other.
    let top = pace;
    if (near) {
      // (How far across the path they are themselves: the point they follow is a step ahead of them.)
      const { edge, dir } = a.plan[0];
      a.at = dir * ((a.z - edge.az) * edge.ex - (a.x - edge.ax) * edge.ez);
      if (Math.abs(a.at - a.lat) > 0.6) a.at = a.lat; // (round a corner from it: no telling)
      const others = this._others(a, Math.sin(a.heading), Math.cos(a.heading));
      if (others < top) top = others;
      // Where on the path to be: their own side of it, or far enough from whoever's in the way,
      // counted from where they are themselves (the point they follow is a step ahead of them).
      const goal = a.shift ? a.at + a.shift : a.side;
      a.lat += clamp(clamp(goal, a.lo, a.hi) - a.lat, -SIDESTEP * dt, SIDESTEP * dt);
      // Stuck behind someone: edge through after a while; behind a player, try going back instead.
      if (others < 0.2 && !a.waiting && a.pause <= 0) a.blocked += dt;
      else a.blocked = Math.max(0, a.blocked - dt * 2);
      if (a.blocked > a.patience) {
        a.blocked = 0;
        if (a.blocker === 2 && !a.crossing && a.turned <= 0) this._turn(a);
        else a.squeeze = 2.5;
      }
      if (a.squeeze > 0) {
        a.squeeze -= dt;
        top = Math.min(pace, Math.max(top, 0.7));
      }
    } else a.lat += clamp(a.side - a.lat, -SIDESTEP * dt, SIDESTEP * dt);
    if (a.turned > 0) a.turned -= dt;

    // The point they follow, kept a pace ahead.
    const last = a.plan[0];
    this._carrot(a); // (where it is now they've stepped aside, or been kept clear of a car's nose)
    dx = this._p.x - a.x;
    dz = this._p.z - a.z;
    gap = Math.hypot(dx, dz);
    if (near) {
      for (let guard = 0; guard < 12 && gap < LEASH && a.odo < limit - 1e-3; guard++) {
        a.odo = Math.min(limit, a.odo + Math.max(0.12, LEASH - gap));
        this._carrot(a);
        dx = this._p.x - a.x;
        dz = this._p.z - a.z;
        gap = Math.hypot(dx, dz);
      }
    } else {
      a.odo = Math.min(limit, a.odo + a.speed * dt);
      this._carrot(a);
    }
    if (a.plan[0] !== last && a.plan[0].edge === last.edge) a.pause = 2 + r() * 5; // (a dead end: stand a moment)

    // Walking.
    const x0 = a.x;
    const z0 = a.z;
    if (near) {
      let want = top;
      if (a.odo >= limit - 1e-3) want = Math.min(want, Math.max(0, gap - 0.06) * 2.2); // draw up at it
      let err = 0;
      if (gap > 0.1) {
        err = wrap(Math.atan2(dx, dz) - a.heading);
        const turn = (2.5 + 3.5 * Math.min(1, a.speed)) * dt;
        a.heading = wrap(a.heading + clamp(err, -turn, turn));
        want *= Math.max(0.2, Math.cos(err)); // slow into a sharp turn
      } else want = 0;
      a.speed += clamp(want - a.speed, -3.5 * dt, 1.8 * dt);
      if (a.speed < 0) a.speed = 0;
      a.x += Math.sin(a.heading) * a.speed * dt;
      a.z += Math.cos(a.heading) * a.speed * dt;
      if (this.obstacles?.resolve(a, BODY)) a.speed *= 0.9;
    } else {
      const step = a.plan[0];
      const want = a.odo >= limit - 1e-3 ? 0 : pace;
      a.speed += clamp(want - a.speed, -3.5 * dt, 1.8 * dt);
      a.x = this._p.x;
      a.z = this._p.z;
      a.heading = Math.atan2(step.edge.ex * step.dir, step.edge.ez * step.dir);
    }
    const moved = Math.hypot(a.x - x0, a.z - z0);
    a.vx = (a.x - x0) / dt;
    a.vz = (a.z - z0) / dt;
    // Walking and getting nowhere (up against something the path's width didn't allow for): back
    // the way they came, and if that's no good either, they're not kept.
    if (near && a.speed > 0.15 && moved < a.speed * dt * 0.3) {
      a.jam += dt;
      if (a.jam > 3) {
        a.jam = 0;
        if (a.turned > 0) return void this.remove(a);
        this._turn(a);
      }
    } else if (a.jam > 0) a.jam = Math.max(0, a.jam - dt);
    a.phase += (moved / (0.62 + 0.12 * a.pref)) * Math.PI; // one stride, two steps
    // Waiting at the kerb, people look up and down the road.
    const gaze = a.waiting ? Math.sin(this.time * 1.7 + a.id) * 0.95 : 0;
    a.look += (gaze - a.look) * Math.min(1, dt * 4);

    // The ground under them. (Far off, only every few frames: it's a long question in a big city.)
    if (this.groundAt) {
      if (near || (this._frame + a.id) % 8 === 0) a.ground = this.groundAt(a.x, a.z) || 0;
      a.y += ((a.ground ?? a.y) - a.y) * Math.min(1, dt * 14);
    } else {
      const step = a.plan[0];
      const sigma = clamp(a.odo - step.start, 0, step.edge.len);
      a.y = this.graph.height(step.edge, step.dir > 0 ? sigma : step.edge.len - sigma);
    }
  }
}
