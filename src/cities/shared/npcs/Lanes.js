/**
 * The traffic, as people on foot need to know it: where each lane runs, what's driving along it,
 * and which light holds it.
 *
 * A city gives its lanes the way vehicles/Lane.js takes them, with whatever's on each:
 *
 *   { points: [[x, z], …], closed, stops: [{ index | s, signal, setback? }], vehicles }
 *
 *   points     the line a vehicle's middle follows. `closed`: the last point runs on to the first
 *   stops      where the lane is held at a light: `index` of the point (or `s`, metres along), and
 *              the light's name
 *   vehicles   what's on it now: an array, or a function that returns one, of { s, speed, len }:
 *              how far along the lane its middle is (m), how fast it's going (m/s), how long it is
 *              (vehicles/Traffic.js keeps exactly these on every car in a route's queue)
 *
 * and, for the lights, one function: signalAt(name, seconds) → 'g' | 'y' | 'r', what that light shows
 * at that time. It's asked about times to come as well as now, which is how somebody at the kerb
 * knows whether there's time to get over.
 *
 * Where a lane runs over a path is a gate (mark): the place a person has to be sure of before
 * stepping out.
 *
 * Nothing here needs three.js, or a browser.
 */

/** How far past its stop line a lane is still held by that light (m): the crossing on the far side of the junction too. */
const HELD = 60;
/** What a driver setting off can do (m/s², m/s): the soonest a standing car could arrive. */
const PULL = 2.5;
const TOP = 12;
/** How much road a car takes to each side of the middle of its lane, and the room a person leaves it (m). */
const NEAR = 1;
/** How long after a light goes green its drivers let the last of the people over (s). */
const GRACE = 2;

const NONE = [];

export class Lanes {
  constructor(lanes = [], { signalAt = null } = {}) {
    this.signalAt = signalAt;
    this.lines = lanes.map((lane, index) => {
      const { points, closed = false } = lane;
      const segs = [];
      let length = 0;
      for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
        const [x, z] = points[i];
        const [a, b] = points[(i + 1) % points.length];
        const len = Math.hypot(a - x, b - z);
        if (!(len > 1e-3)) continue;
        segs.push({ x, z, dx: (a - x) / len, dz: (b - z) / len, len, start: length, index: i });
        length += len;
      }
      const wrap = (s) => ((s % length) + length) % length;
      const stops = (lane.stops ?? []).map(({ index: at, s, signal, setback = 0 }) => {
        const from = s ?? segs.find((seg) => seg.index >= at)?.start ?? length;
        return { s: closed ? wrap(from - setback) : from - setback, signal };
      });
      return { index, segs, length, closed, stops, vehicles: lane.vehicles ?? NONE };
    });
  }

  /** What's on a lane now. */
  on(line) {
    const v = line.vehicles;
    return (typeof v === 'function' ? v() : v) ?? NONE;
  }

  /**
   * Finds every place a lane runs over a path, and leaves a gate on that edge:
   *
   *   { lane, t, s, k, stop }
   *
   *   t      how far along the lane it is, and `s` how far along the edge
   *   k      how much of a step to the edge's left is a step along the lane (−1…1)
   *   stop   the stop line that holds this lane short of here, when there's one: { s, signal, ahead }
   */
  mark(graph) {
    let count = 0;
    for (const edge of graph.edges) edge.gates.length = 0;
    for (const line of this.lines) {
      for (const seg of line.segs) {
        const minX = Math.min(seg.x, seg.x + seg.dx * seg.len);
        const maxX = Math.max(seg.x, seg.x + seg.dx * seg.len);
        const minZ = Math.min(seg.z, seg.z + seg.dz * seg.len);
        const maxZ = Math.max(seg.z, seg.z + seg.dz * seg.len);
        for (const e of graph.edges) {
          const bx = e.ax + e.ex * e.len;
          const bz = e.az + e.ez * e.len;
          if (Math.max(e.ax, bx) < minX || Math.min(e.ax, bx) > maxX || Math.max(e.az, bz) < minZ || Math.min(e.az, bz) > maxZ) continue;
          const cross = e.ex * seg.dz - e.ez * seg.dx;
          if (Math.abs(cross) < 0.05) continue; // side by side, not over
          const px = seg.x - e.ax;
          const pz = seg.z - e.az;
          const s = (px * seg.dz - pz * seg.dx) / cross;
          const t = (px * e.ez - pz * e.ex) / cross;
          if (s < 0 || s > e.len || t < 0 || t >= seg.len) continue;
          const at = seg.start + t;
          let stop = null;
          for (const bar of line.stops) {
            let ahead = at - bar.s;
            if (line.closed && ahead < 0) ahead += line.length;
            if (ahead >= 0 && ahead <= HELD && (!stop || ahead < stop.ahead)) stop = { s: bar.s, signal: bar.signal, ahead };
          }
          e.gates.push({ lane: line.index, t: at, s, k: e.ez * seg.dx - e.ex * seg.dz, stop });
          count++;
        }
      }
    }
    for (const edge of graph.edges) if (edge.gates.length > 1) edge.gates.sort((a, b) => a.s - b.s);
    return count;
  }

  /** How far ahead of a vehicle's middle a place on its lane is (m): negative once it's gone by. */
  ahead(line, vehicle, t) {
    let d = t - vehicle.s;
    if (line.closed) {
      d = ((d % line.length) + line.length) % line.length;
      if (d > line.length / 2) d -= line.length;
    }
    return d;
  }

  /** Is this light red from now for `span` seconds more? */
  red(signal, now, span) {
    const at = this.signalAt;
    if (!at) return false;
    for (let t = 0; t < span; t++) if (at(signal, now + t) !== 'r') return false;
    return at(signal, now + span) === 'r';
  }

  /**
   * Would stepping out at a gate be out of turn, or in front of something? `clearBy`: how many
   * seconds from now the person will be over and clear of this lane.
   *
   * A lane that's held by a light here is the light's to say: it has to be red, and stay red until
   * the person is all but over (its drivers let the last of them finish, and Crowd.js has those
   * hurry). An empty road on a green light is still not their turn. Then the vehicles: true if one
   * is on the gate, or could be there before the person is clear with `spare` seconds in hand. One
   * waiting behind the stop line of a light that's red doesn't count.
   */
  threat(gate, clearBy, now, spare = 1.5) {
    const line = this.lines[gate.lane];
    const lit = !!gate.stop && !!this.signalAt;
    if (lit && !this.red(gate.stop.signal, now, Math.max(0, clearBy - GRACE))) return true;
    for (const v of this.on(line)) {
      const half = (v.len ?? v.length ?? 4.5) / 2;
      const d = this.ahead(line, v, gate.t);
      if (d < -(half + NEAR)) continue; // gone by
      if (d <= half + NEAR) return true; // on it
      if (lit && d - half >= gate.stop.ahead - 0.5) continue; // behind its stop line
      if (arrival(d - half - NEAR, v.speed ?? 0) < clearBy + spare) return true;
    }
    return false;
  }

  /**
   * The room at a gate this instant: how far short of it the nearest vehicle's nose is (`out.nose`)
   * and how far beyond it the nearest tail (`out.tail`), in metres along the lane. Either is
   * negative when a vehicle is standing over the gate; Infinity when there's none that side.
   */
  room(gate, out) {
    const line = this.lines[gate.lane];
    out.nose = out.tail = Infinity;
    for (const v of this.on(line)) {
      const half = (v.len ?? v.length ?? 4.5) / 2;
      const d = this.ahead(line, v, gate.t);
      if (d >= 0) out.nose = Math.min(out.nose, d - half);
      else out.tail = Math.min(out.tail, -d - half);
    }
    return out;
  }

  /** Is the lane at a gate held at a red light this instant? (A person crossing in front of it isn't in anyone's way.) */
  held(gate, now) {
    return !!gate.stop && this.signalAt?.(gate.stop.signal, now) === 'r';
  }
}

/** The soonest a vehicle going `speed` could cover `gap` metres, pulling away as hard as a driver does (s). */
export function arrival(gap, speed) {
  if (gap <= 0) return 0;
  const v = Math.min(TOP, Math.max(0, speed));
  const t1 = (TOP - v) / PULL;
  const d1 = v * t1 + 0.5 * PULL * t1 * t1;
  if (gap <= d1) return (-v + Math.sqrt(v * v + 2 * PULL * gap)) / PULL;
  return t1 + (gap - d1) / TOP;
}
