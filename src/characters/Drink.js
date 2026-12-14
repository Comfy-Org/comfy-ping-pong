import * as THREE from 'three';
import data from './actionClips.json';
import { JOINT } from './MocapPose.js';
import { Arm, frame, setWorldQuat, turnBone } from './TablePose.js';

/**
 * A drink in the right hand: reaching out to take one, carrying it about, and sipping from it.
 *
 * The sip is a recording (actionClips.json, baked from motion capture by
 * tools/assets/mocap/bake_actions.mjs) of the trunk, the head and the right arm, laid over
 * whatever the rest of the body is doing, so a character can drink standing, on the move or
 * sitting down. The recording starts and ends in the pose the can is carried in.
 *
 * The actor's arm isn't the character's, so two things are put right afterwards, the way feet
 * are put on the floor: the can is kept upright however the hand came out, and during a sip it's
 * brought to this character's own mouth and tipped there.
 */
const CLIP = (() => {
  const c = data.clips.drink;
  const bytes = Uint8Array.from(atob(c.rot), (ch) => ch.charCodeAt(0));
  return { ...c, rot: new Int16Array(bytes.buffer) };
})();
const WIDTH = data.joints.length * 4;
/** The joints that only add how they moved to what they were doing; the arm's are taken as recorded. */
const ADDED = new Set(['Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'RightShoulder']);
const FIRST = data.joints.map((_, j) => new THREE.Quaternion().fromArray(CLIP.rot, j * 4).normalize().invert());

/**
 * A drinks can (m): how tall, how far from its middle the lip you drink from is (the opening in
 * a can's top; the rim of a cup), and how far up it's held. Anything else that's drunk from is
 * described the same way, and should be about as wide where it's held (hands.js shapes the
 * fingers round a can).
 */
export const CAN = { height: 0.122, rim: 0.024, heldAt: 0.058 };
/** How far a can is tipped (rad) as it reaches the mouth, and at the end of a long sip. */
const TIP = [0.6, 1.15];
/** The mouth, from the middle of the head: ahead and down, in head radii. */
const MOUTH = { ahead: 0.78, down: 0.52 };
/**
 * Carried, the can is held lower and the elbow closer in than the actor had them between sips:
 * how far down (m, for a body 1.75 m tall), and how much of the way the elbow is brought down.
 * Sitting, its foot stays at least `overSeat` (m) above the seat.
 */
const CARRIED = { lower: 0.09, tuck: 0.55, overSeat: 0.27 };
/**
 * Bending toward what's reached for: the back takes this much of it (rad) and the rest is at the
 * hips. On your feet, past `from` the knees give as well, as far as `most` (m) by `full`: how
 * you get a hand down to a table. (Character.js does both of those, before it fits the feet to
 * the floor.)
 */
export const BACK_BEND = 0.3;
export const DIP = { from: 0.35, full: 1.1, most: 0.32 };
/** How far the knees give for a bend of `lean` (m). */
export const dipFor = (lean) => DIP.most * THREE.MathUtils.clamp((lean - DIP.from) / (DIP.full - DIP.from), 0, 1);
/** A sip lifts the elbow less than the actor's did: how much of the way down it's kept. */
const SIPPED = 0.3;
/** The actor drained a bottle, head right back. A sip from a can takes this much of that. */
const BACK = 0.6;

const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _a = new THREE.Quaternion();
const _b = new THREE.Quaternion();
const _v = new THREE.Vector3();
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export class Drink {
  /** `p` is the Character (at rest), `hands` from shapeHands(). */
  constructor(p, hands) {
    this.p = p;
    this.hands = hands;
    const b = p.bones;
    this.arm = new Arm(p.root, b.rightArm, b.rightForeArm, hands.r);
    const h = hands.r;
    // Where a can sits in the hand (the hand's own frame and units): upright along the thumb,
    // the fingers round it.
    this.axis = h.thumb.clone().normalize();
    this.middle = h.hold.clone();
    this.inHand = frame(h.thumb, h.palm, new THREE.Quaternion());
    this.stood = new THREE.Quaternion().setFromUnitVectors(UP, this.axis);
    // Which way the head faces and where its top is, in its own frame.
    const unturn = p.head.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(p.root.getWorldQuaternion(_q));
    this.ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(unturn);
    this.crown = new THREE.Vector3(0, 1, 0).applyQuaternion(unturn);

    /** The can in the hand (an Object3D with its origin under its middle), or null. */
    this.can = null;
    this.shape = CAN;
    this.holder = new THREE.Group();
    this.holder.name = 'drink in hand';
    this.carry = 0; // how much the arm is in the carrying pose (0..1)
    this.t = -1; // how far into a sip (s), or -1
    this.near = this.tilt = 0;
    this.back = 0; // how far a sip has the head tipped back just now (rad)
    this.over = null; // sitting down: the height the can is kept above (m)
    this.to = null; // what the hand is reaching for (world), and how much it is (0..1)
    this.at = new THREE.Vector3();
    this.out = 0;
    this.lean = this.leanTo = 0;
  }

  /**
   * Reach out to take hold of something upright, a can or a handle, with its middle at `point`
   * (world), bending `lean` (rad) toward it (see BACK_BEND). null: let the arm go back.
   */
  reach(point, lean = 0) {
    this.to = point;
    if (point) this.at.copy(point);
    this.leanTo = point ? lean : 0;
  }

  /** How close the hand has got to what it's reaching for (m). */
  get gap() {
    return this.to ? _v.copy(this.middle).applyMatrix4(this.arm.hand.matrixWorld).distanceTo(this.to) : Infinity;
  }

  /** Take hold of `can` (it's put in the hand, wherever it was). `shape`: see CAN. */
  take(can, shape = CAN) {
    if (this.can && this.can !== can) this.can.removeFromParent();
    this.can = can;
    this.shape = shape;
    this.holder.add(can);
    can.position.set(0, 0, 0);
    can.quaternion.identity();
    can.scale.setScalar(1);
    this.p.root.parent?.add(this.holder);
    this.hands.set('r', 'hold');
    this._place();
  }

  /** Let go of it: returns the can, in nobody's hand. */
  release() {
    const can = this.can;
    if (!can) return null;
    this.can = null;
    this.t = -1;
    can.removeFromParent();
    this.holder.removeFromParent();
    this.hands.set('r', 'curl');
    return can;
  }

  /** Have a sip, if there's a drink in hand and one isn't on its way already. */
  sip() {
    if (!this.can || this.t >= 0) return false;
    this.t = 0;
    return true;
  }

  get sipping() {
    return this.t >= 0;
  }

  /** On your feet: how much of the bend is at the hips (rad), and how far the knees give (m). */
  get hip() {
    return this.over === null ? this.lean - THREE.MathUtils.clamp(this.lean, -BACK_BEND, BACK_BEND) : 0;
  }

  get dip() {
    return this.over === null ? dipFor(this.lean) : 0;
  }

  /** Nothing in the hand and nothing being reached for: the arm's its own again. */
  get idle() {
    return !this.can && !this.to && this.carry < 1e-3 && this.out < 1e-3 && Math.abs(this.lean) < 1e-3;
  }

  /**
   * Move the carrying and the sip on by `dt`. Then, for each recorded joint, `each(name, q, added)`
   * gets where the recording has it now: as it is (the arm), or `added`, how far it's turned
   * since the recording began (the trunk and the head). Nothing in hand: nothing's called.
   */
  _play(dt, each) {
    this.carry += ((this.can ? 1 : 0) - this.carry) * ease(7, dt);
    if (!this.can && this.carry < 1e-3) this.carry = 0;
    if (this.t >= 0 && (this.t += dt) >= CLIP.seconds) this.t = -1;
    this.near = this.tilt = this.back = 0;
    if (!this.carry) return;
    const x = this.t < 0 ? 0 : (this.t / CLIP.seconds) * (CLIP.frames - 1);
    const f = Math.min(Math.floor(x), CLIP.frames - 2);
    const k = x - f;
    this.near = THREE.MathUtils.lerp(CLIP.near[f], CLIP.near[f + 1], k);
    this.tilt = THREE.MathUtils.lerp(CLIP.tilt[f], CLIP.tilt[f + 1], k);
    data.joints.forEach((name, j) => {
      _a.fromArray(CLIP.rot, f * WIDTH + j * 4);
      _b.fromArray(CLIP.rot, (f + 1) * WIDTH + j * 4);
      if (_a.dot(_b) < 0) _b.set(-_b.x, -_b.y, -_b.z, -_b.w);
      _a.set(_a.x + (_b.x - _a.x) * k, _a.y + (_b.y - _a.y) * k, _a.z + (_b.z - _a.z) * k, _a.w + (_b.w - _a.w) * k).normalize();
      const added = ADDED.has(name);
      if (added) _a.copy(_b.identity().slerp(_a.multiply(FIRST[j]), BACK));
      if (name === 'Head') this.back = Math.asin(THREE.MathUtils.clamp(_v.set(0, 0, 1).applyQuaternion(_a).y, -1, 1)) * this.carry;
      each(name, _a, added);
    });
  }

  /**
   * Lay the carrying arm, and a sip, over the pose `M` (a MocapPose) has blended, before it's
   * applied.
   */
  overlay(M, dt) {
    this.over = null;
    this._play(dt, (name, q, added) => {
      const now = M.q[JOINT[name]];
      now.slerp(added ? q.multiply(now) : q, this.carry);
    });
  }

  /**
   * The same on a body that was posed some other way (sitting down): straight onto its bones,
   * through `M` (its MocapPose), which knows how they line up with the recording. `seat` is how
   * high the seat is (m), and `table` the top of a desk in front, if there is one.
   */
  settle(M, dt, seat, table = 0) {
    // Clear of your lap, and of a table you've pulled up to.
    this.over = Math.max(seat + CARRIED.overSeat, table);
    const turn = this.p.root.getWorldQuaternion(new THREE.Quaternion());
    const unturn = turn.clone().invert();
    // (How each joint is before any of them is touched: turning one carries the rest with it.)
    const was = (this._was ??= data.joints.map(() => new THREE.Quaternion()));
    data.joints.forEach((name, j) => M.bones[JOINT[name]].getWorldQuaternion(was[j]));
    let j = 0;
    this._play(dt, (name, q, added) => {
      const i = JOINT[name];
      if (added) _q.copy(turn).multiply(q).multiply(unturn).multiply(was[j]);
      else _q.copy(turn).multiply(q).multiply(M.rest[i]);
      setWorldQuat(M.bones[i], was[j++].slerp(_q, this.carry));
    });
  }

  /** Once the body is posed, head and all: the hand to what it's reaching for, and the can to the mouth. */
  pose(dt) {
    this.out += ((this.to ? 1 : 0) - this.out) * ease(this.to ? 9 : 6, dt);
    this.lean += (this.leanTo - this.lean) * ease(6, dt);
    if (!this.to && this.out < 1e-3) this.out = 0;
    if (!this.carry && !this.out && Math.abs(this.lean) < 1e-3) return;
    const { p, arm } = this;
    const left = new THREE.Vector3(1, 0, 0).transformDirection(p.model.matrixWorld);
    const fwd = new THREE.Vector3(0, 0, 1).transformDirection(p.model.matrixWorld);
    if (Math.abs(this.lean) > 1e-3) {
      const back = THREE.MathUtils.clamp(this.lean, -BACK_BEND, BACK_BEND);
      // Sitting, the rest of the bend is at the hips here: the legs stay as they are on the seat.
      const L = this.over !== null && back !== this.lean ? p.legs : null;
      if (L) {
        turnBone(L.hips, left, this.lean - back);
        for (const leg of [L.lUp, L.rUp]) turnBone(leg, left, back - this.lean);
      }
      turnBone(p.bones.spine, left, back);
    }

    // The arm as it came out.
    const shoulder = arm.arm.getWorldPosition(new THREE.Vector3());
    const elbow = arm.fore.getWorldPosition(new THREE.Vector3());
    const wrist = arm.hand.getWorldPosition(new THREE.Vector3());
    const handQ = arm.hand.getWorldQuaternion(new THREE.Quaternion());
    const pole = elbow.sub(shoulder).addScaledVector(_v.subVectors(wrist, shoulder).normalize(), -elbow.dot(_v));
    if (pole.lengthSq() < 1e-6) pole.set(0, -1, 0);
    pole.normalize();
    // From the wrist to the middle of whatever's held, the hand turned to `q`.
    const held = (q) => this.middle.clone().multiplyScalar(arm.scale).applyQuaternion(q);

    if (this.carry) {
      // Upright, however the hand was turned; tipped back toward the face as it nears the mouth.
      const tip = this.near * THREE.MathUtils.lerp(TIP[0], TIP[1], this.tilt);
      const axis = UP.clone().multiplyScalar(Math.cos(tip)).addScaledVector(fwd, -Math.sin(tip));
      const upright = _a.setFromUnitVectors(_v.copy(this.axis).applyQuaternion(handQ), axis).multiply(handQ);
      // At the mouth the palm faces across the body, the fingers round the front of the can.
      const fit = frame(axis, left, new THREE.Quaternion()).multiply(_q.copy(this.inHand).invert());
      const q = upright.slerp(fit, this.near);
      handQ.slerp(q, this.carry);
      // The lip of the can, on the side nearest the face, goes to the mouth.
      const head = new THREE.Vector3();
      const r = p.headSphere(head);
      if (r && this.near > 1e-3) {
        const headQ = p.head.getWorldQuaternion(_q);
        const mouth = head.addScaledVector(_v.copy(this.ahead).applyQuaternion(headQ), r * MOUTH.ahead);
        mouth.addScaledVector(_v.copy(this.crown).applyQuaternion(headQ), -r * MOUTH.down);
        const back = fwd.clone().multiplyScalar(-1);
        back.addScaledVector(axis, -back.dot(axis)).normalize();
        const lip = held(fit).addScaledVector(axis, this.shape.height - this.shape.heldAt).addScaledVector(back, this.shape.rim);
        wrist.lerp(mouth.sub(lip), this.near * this.carry);
      }
      const tucked = _v.set(0, -1, 0).addScaledVector(left, -0.3).addScaledVector(fwd, -0.25).normalize();
      pole.lerp(tucked, this.carry * THREE.MathUtils.lerp(CARRIED.tuck, SIPPED, this.near)).normalize();
      wrist.y -= CARRIED.lower * (p.def.height / 1.75) * this.carry * (1 - this.near);
    }
    if (this.out) {
      // Fingers forward, thumb up, the palm across: a hand closing on something upright.
      const grip = frame(UP, left, new THREE.Quaternion()).multiply(_q.copy(this.inHand).invert());
      wrist.lerp(_v.copy(this.at).sub(held(grip)), this.out);
      handQ.slerp(grip, this.out);
      pole.lerp(_v.set(0, -1, 0).addScaledVector(left, -0.7).addScaledVector(fwd, -0.3), this.out).normalize();
    }
    // Sitting down, the can is held up off your lap and whatever table is in front.
    if (this.over !== null && this.carry) {
      const base = wrist.y + held(handQ).y - this.shape.heldAt * _v.copy(this.axis).applyQuaternion(handQ).y;
      // (Unless it's on its way down onto that table.)
      wrist.y += Math.max(0, this.over + 0.004 - base) * this.carry * (1 - this.out);
    }
    arm.reach(wrist, handQ, pole);
    this._place();
  }

  /** Put the can where the hand is. */
  _place() {
    if (!this.can) return;
    const { arm, holder } = this;
    arm.hand.updateWorldMatrix(true, false);
    const q = arm.hand.getWorldQuaternion(_q);
    holder.position.copy(this.middle).applyMatrix4(arm.hand.matrixWorld).addScaledVector(_v.copy(this.axis).applyQuaternion(q), -this.shape.heldAt);
    holder.quaternion.copy(q).multiply(this.stood);
    const parent = holder.parent;
    if (parent && parent.parent) {
      // (Wherever the holder hangs, it's placed in the world.)
      parent.updateWorldMatrix(true, false);
      parent.worldToLocal(holder.position);
      holder.quaternion.premultiply(parent.getWorldQuaternion(_a).invert());
    }
    holder.visible = this.p.root.visible;
  }
}
