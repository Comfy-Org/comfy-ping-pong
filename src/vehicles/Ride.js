/**
 * How a vehicle's body moves on its springs. It dips its nose when it brakes and sits back when it
 * pulls away, leans out of a bend, and takes a moment to settle after each. The wheels stay on the
 * road: only what rides on them moves (`lean` in Cars.js), and only close to.
 *
 * No three.js here: this is the arithmetic, for Traffic.js to step and for a test to read.
 */

/**
 * What a kind rides like (`k` is its entry in KINDS):
 *
 *   base, track   the wheelbase and the distance between a pair of wheels, metres
 *   rate          how fast the body bounces on its springs, in cycles a second
 *   damping       1 comes to rest without passing it; less overshoots once and settles
 *   dive, sway    how far the body moves at an axle for each m/s² of braking, and at a wheel for
 *                 each m/s² of cornering, metres
 *   reach         the most of each it is ever asked for. The two together, with what the springs
 *                 overshoot by, stay inside a wheel arch's room (ARCH_ROOM in Kinds.js), so no
 *                 tyre meets its arch.
 *
 * A bus or a truck is heavier on softer springs: slower, and it nods less for its length.
 */
export function rideOf(k) {
  const heavy = !!(k.bus || k.box), tall = heavy || !!k.van;
  return {
    base: k.wb, track: k.W - k.tw,
    rate: heavy ? 1.0 : tall ? 1.15 : 1.35,
    damping: heavy ? 0.6 : 0.5,
    dive: heavy ? 0.006 : 0.008,
    sway: 0.0075,
    reach: [0.03, 0.018],
  };
}

/** What a body may pass its reach by as it settles, as a share of it. */
export const OVERSHOOT = 0.17;
const STEP = 1 / 120, REST = 1e-6;
const clamp = (value, most) => Math.max(-most, Math.min(most, value));

/**
 * One vehicle's body on its springs. `pitch` is how far its nose is down and `roll` how far its +x
 * side is up, radians; both are 0 at rest.
 */
export class Ride {
  constructor(spec) {
    this.spec = spec;
    this.pitch = this.roll = 0;
    this.pitching = this.rolling = 0;
  }

  /**
   * `dt` seconds on, under `along` (m/s², + as it gathers speed) and `across` (m/s², + as it is
   * pulled towards its +x side by a bend that way). Braking puts the nose down; a bend leans the
   * body out of it. Any `dt` will do: a long one is taken in short steps.
   */
  step(dt, along = 0, across = 0) {
    if (!(dt > 0)) return this;
    const { base, track, rate, damping, dive, sway, reach } = this.spec;
    const nose = clamp(-dive * along, reach[0]) / (base / 2);
    const side = clamp(sway * across, reach[1]) / (track / 2);
    const w = 2 * Math.PI * rate;
    for (let left = Math.min(dt, 1); left > 1e-9; left -= STEP) {
      const h = Math.min(left, STEP);
      this.pitching += (w * w * (nose - this.pitch) - 2 * damping * w * this.pitching) * h;
      this.pitch += this.pitching * h;
      this.rolling += (w * w * (side - this.roll) - 2 * damping * w * this.rolling) * h;
      this.roll += this.rolling * h;
    }
    // (A guard, not the ride: the springs above don't get here by themselves.)
    this.pitch = clamp(this.pitch, reach[0] * (1 + OVERSHOOT) / (base / 2));
    this.roll = clamp(this.roll, reach[1] * (1 + OVERSHOOT) / (track / 2));
    // Come to rest, it is at rest: level, and not for ever a little less off it.
    if (!nose && Math.abs(this.pitch) < REST && Math.abs(this.pitching) < REST) this.pitch = this.pitching = 0;
    if (!side && Math.abs(this.roll) < REST && Math.abs(this.rolling) < REST) this.roll = this.rolling = 0;
    return this;
  }

  /** How far the body has moved at an axle and at a wheel, metres: for checking against the arches. */
  get travel() {
    return [Math.abs(this.pitch) * this.spec.base / 2, Math.abs(this.roll) * this.spec.track / 2];
  }
}
