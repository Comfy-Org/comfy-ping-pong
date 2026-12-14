import * as THREE from 'three';
import { SLANT } from './hands.js';
import { solveLeg } from './Character.js';
import { PLAY } from '../config.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

/**
 * Playing at the table: how the racket is held and swung, and the arms that do it.
 *
 * The game moves the paddle's position (the middle of the blade) and that's where the ball is hit.
 * Everything here is for show: which way the racket faces, the hand that grips it, the stroke
 * before and after. At the moment of contact the blade is where the game has it, or the little bit
 * further it takes to be on the ball.
 *
 * Poses are written for a right-hander, in metres and as seen by the player: [out to the racket
 * side, up, ahead]. Left-handers get the mirror image.
 */

/**
 * Where the racket points (`tip`) and which way its forehand side faces (`face`). Backhand, that
 * side faces you: the back of the hand is toward the ball.
 */
const READY = { tip: [-0.3, 0.8, 0.55], face: [-0.8, -0.1, -0.6] };
const FOREHAND = { tip: [0.7, 0.62, 0.37], face: [-0.47, -0.12, 0.88] };
const BACKHAND = { tip: [-0.66, 0.67, 0.35], face: [-0.47, 0.05, -0.88] };
/** Waiting to serve: the racket drawn back beside the ball. */
const SERVE = { tip: [0.55, 0.6, 0.55], face: [-0.65, 0, 0.7] };
/** The match is paused: the racket hangs by the hip. */
const CARRY = { tip: [-0.1, -0.45, 0.88], face: [-1, 0, -0.1] };

/** How far out to the racket side the paddle is from the body, best for each stroke (m). */
const REACH = { ready: 0.14, fore: 0.5, back: -0.2, serve: 0.08, min: -0.28, max: 0.72 };
/** How far behind the paddle the body stands (m). */
const BEHIND = 0.36;

/** Strokes: how far the blade, its face (turning in, rad) and the chest (rad) go back and through. */
const STROKE = {
  fore: { back: [0.1, -0.08, -0.2], through: [-0.2, 0.17, 0.12], turnBack: -0.5, turnThrough: 0.75, chestBack: -0.35, chestThrough: 0.3 },
  back: { back: [-0.04, -0.06, -0.12], through: [0.15, 0.12, 0.16], turnBack: 0.35, turnThrough: -0.5, chestBack: 0.22, chestThrough: -0.14 },
};
const WINDUP = 0.42, TOP = 0.15; // how long before contact the backswing starts, and is furthest back (s)
const FOLLOW = 0.45; // how long the follow-through takes, there and back (s)

/** The stance: how far the knees bend it down, the feet are wider than standing, and turned out. */
const CROUCH = { down: 0.11, low: 0.1, wide: 0.07, out: 0.22 };
/** Shuffling along: a foot this far from where it should be steps there (m), in this long (s), this high (m). */
const SHUFFLE = { start: 0.07, time: 0.16, lift: 0.035 };

/** Celebrating a point, `t` seconds in: the stance, the racket and the fist of the free hand. */
export const CHEERS = {
  /** The free hand clenched and pumped, twice. */
  fist_pump(t) {
    const pump = t < 0.735 ? 0.5 + 0.5 * Math.cos((2 * Math.PI * (t - 0.12)) / 0.41) : 0; // 1 up → 0 down
    return {
      down: 0.1 - 0.05 * pump, lean: 0.14 - 0.1 * pump, twist: -0.25 + 0.12 * pump,
      racket: { at: [0.36, 0.98, 0.26], tip: READY.tip, face: READY.face, elbow: [0.75, -0.8, -0.2] },
      fist: { at: [-0.2, 1.14 + 0.2 * pump, 0.3], fingers: [0.2, 0.95, 0.2 - 0.35 * pump], palm: [0.55, 0, -0.85], elbow: [-0.5, -0.9, -0.1] },
    };
  },
  /** The racket held up high, and a flex of the other arm. */
  racket_up(t) {
    const beat = Math.sin((2 * Math.PI * t) / 0.45);
    return {
      down: 0.03 + 0.015 * beat, lean: -0.05, twist: 0.12,
      racket: { at: [0.34, 1.95 + 0.03 * beat, 0.12], tip: [0.12, 1, 0.1], face: [-0.15, -0.1, 1], elbow: [0.9, 0, 0.3] },
      fist: { at: [-0.4, 1.56 + 0.015 * beat, 0.1], fingers: [0.25, 0.95, 0], palm: [0.95, -0.2, -0.25], elbow: [-1, -0.35, -0.05] },
    };
  },
};
/** How long those last (s). */
export const CHEER = 1.6;

/** The fastest the racket is turned over between strokes (rad/s). */
const TURN = 14;

/** As far as a wrist bends (rad). */
const BEND = 1;

/** How long before contact the blade starts making for the ball itself (s). */
const MEET = 0.22;

/** From the middle of the blade to the middle of the handle (m). */
const GRIP = 0.125;

const _v = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();

/** The rotation whose x axis is along `a` and whose y axis is as near `b` as it can be, into `out`. */
export function frame(a, b, out) {
  _x.copy(a).normalize();
  _y.copy(b).addScaledVector(_x, -b.dot(_x)).normalize();
  _z.crossVectors(_x, _y);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

export function setWorldQuat(bone, q) {
  bone.parent.getWorldQuaternion(_q2).invert();
  bone.quaternion.copy(_q2.multiply(q));
  bone.updateMatrixWorld(true);
}

/** Turn a bone by `angle` about a world axis. */
export function turnBone(bone, axis, angle) {
  setWorldQuat(bone, bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(_q.setFromAxisAngle(axis, angle)));
}

/** One arm: shoulder, elbow, wrist, and the hand on the end of it. */
export class Arm {
  constructor(root, arm, fore, hand) {
    Object.assign(this, { root, arm, fore, hand: hand.bone, shape: hand });
    const inv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const at = (b) => root.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
    const rest = (b) => b.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv);
    const s = at(arm), e = at(fore), w = at(this.hand);
    this.upper = e.distanceTo(s);
    this.lower = w.distanceTo(e);
    // The elbow bends toward the thumb side.
    const bend = hand.thumb.clone().applyQuaternion(rest(this.hand));
    const away = (b, dir) => frame(dir, bend, new THREE.Quaternion()).invert().multiply(rest(b));
    this.armRest = away(arm, e.clone().sub(s));
    this.foreRest = away(fore, w.clone().sub(e));
    this.handRest = away(this.hand, w.clone().sub(e));
    this.scale = this.hand.getWorldScale(new THREE.Vector3()).x;
    /** How far the wrist is bent, and the forearm rolled (rad), as last posed. */
    this.wrist = this.roll = 0;
    this.line = new THREE.Vector3(); // which way the forearm points (world)
    this.along = new THREE.Vector3(); // and the hand
  }

  /**
   * Reach for `wrist` (world) with the elbow toward `pole`. `handQ` is how the hand should be
   * turned (world); `turn` how much of that to do, 0 leaving it in line with the forearm.
   */
  reach(wrist, handQ, pole, turn = 1) {
    const s = this.arm.getWorldPosition(new THREE.Vector3());
    const to = wrist.clone().sub(s);
    const { upper: a, lower: b } = this;
    const d = clamp(to.length(), Math.abs(a - b) + 0.02, (a + b) * 0.995);
    to.normalize();
    const cos = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const out = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const up = to.clone().multiplyScalar(cos).addScaledVector(out, Math.sqrt(1 - cos * cos)); // shoulder → elbow
    const low = to.clone().multiplyScalar(d).addScaledVector(up, -a).normalize(); // elbow → wrist
    const bend = low.clone().addScaledVector(up, -low.dot(up)); // which way the elbow bends
    setWorldQuat(this.arm, frame(up, bend, _q).multiply(this.armRest));
    const along = up.clone().multiplyScalar(-1); // the same plane, seen from the forearm
    const line = frame(low, along.addScaledVector(low, -along.dot(low)), new THREE.Quaternion());
    if (turn < 1) handQ = line.clone().multiply(this.handRest).slerp(handQ, turn);
    // Turning the hand over is mostly the forearm's doing: the wrist itself only bends.
    const rel = _q.copy(handQ).multiply(line.clone().multiply(this.handRest).invert());
    const roll = 2 * Math.atan2(rel.x * low.x + rel.y * low.y + rel.z * low.z, rel.w);
    this.roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    const twist = new THREE.Quaternion().setFromAxisAngle(low, this.roll * 0.7);
    setWorldQuat(this.fore, twist.multiply(line).multiply(this.foreRest));
    setWorldQuat(this.hand, handQ);
    this.line.copy(low);
    this.along.copy(this.shape.fingers).transformDirection(this.hand.matrixWorld);
    this.wrist = this.along.angleTo(low);
  }
}

export class TablePose {
  /** `p` is the Character (at rest), `hands` from shapeHands(). */
  constructor(p, hands) {
    this.p = p;
    this.hands = hands;
    const b = p.bones;
    const arms = { l: new Arm(p.root, b.leftArm, b.leftForeArm, hands.l), r: new Arm(p.root, b.rightArm, b.rightForeArm, hands.r) };
    this.side = p.hand > 0 ? 'r' : 'l';
    this.racket = arms[this.side];
    this.off = arms[this.side === 'r' ? 'l' : 'r'];
    // How the racket sits in the hand: the blade carries on along the handle, the forehand side
    // faces the way the palm does.
    const h = this.racket.shape;
    const tip = h.thumb.clone().multiplyScalar(Math.cos(SLANT)).addScaledVector(h.fingers, Math.sin(SLANT));
    this.inHand = this._racketQuat(tip, h.palm, new THREE.Quaternion());
    this.size = p.def.height / 1.78;
    this.stroke = 'fore'; // or 'back': which way they'll hit it
    this.turn = null; // the racket's orientation, eased (right-hander's frame)
    this.meet = new THREE.Vector3(); // the last bit of the way to the ball (see _meet)
    this.ball = null; // the ball being served, held in the other hand
    this.shift = new THREE.Vector3(); // how far the racket is held from where the game has it
    this.swung = null;
    this.fore = 1; // forehand (1) or backhand (0), or on the way between
    this.back = 0; // how far back the racket is drawn (0..1)
    this.twist = 0;
    this.low = 0; // how low the ball is being played: -1 high … 1 low
    this.cup = 0;
    this.carry = 0;
    this.feet = null; // where each foot is planted, and the step it's taking
  }

  /** The racket's rotation, from which way its tip and its forehand side point. */
  _racketQuat(tip, face, out) {
    _y.copy(tip).normalize();
    _z.copy(face).addScaledVector(_y, -face.dot(_y)).normalize().multiplyScalar(this.p.facing); // (the coloured side is on -z for the player at +z)
    _x.crossVectors(_y, _z);
    return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  }

  /** [out, up, ahead] for this player → world. */
  _world([r, u, f], out = new THREE.Vector3()) {
    const { facing, hand } = this.p;
    return out.set(-facing * hand * r, u, facing * f);
  }

  /** The ball was just hit. */
  swing(power = 0.5) {
    this.swung = { t: 0, kind: this.stroke, size: lerp(0.75, 1.25, clamp(power, 0, 1)) };
  }

  /** Back at the table after a walk. */
  reset() {
    this.turn = null;
    this.swung = null;
    this.cup = this.carry = this.back = 0;
    this.feet = null;
    this.shift.set(0, 0, 0);
    this.meet.set(0, 0, 0);
  }

  /** Put the body where it plays the ball best: called before the pose is worked out. */
  move(dt, cue) {
    const { root, paddle, facing, hand, hitPlaneZ } = this.p;
    const out = -facing * hand;
    const x = paddle.position.x;
    let rel = (x - root.position.x) * out;
    const coming = cue.hitIn < 0.9;
    // Forehand or backhand, by which side the paddle is on. Not changed with the ball on top of you.
    if (cue.serving || cue.toss) this.stroke = 'fore';
    else if (!this.swung && cue.hitIn > 0.1) {
      if (this.stroke === 'fore' && rel < 0.06) this.stroke = 'back';
      else if (this.stroke === 'back' && rel > 0.2) this.stroke = 'fore';
    }
    const want = cue.serving ? REACH.serve : coming || this.swung ? REACH[this.stroke] : REACH.ready;
    rel += (want - rel) * ease(cue.serving ? 8 : 4, dt);
    rel = clamp(rel, REACH.min, REACH.max);
    root.position.x = x - rel * out;
    root.position.z = hitPlaneZ - facing * BEHIND;
  }

  /** Pose the spine and both arms (the rest of the body at rest). */
  pose(dt, cue) {
    const { p, size } = this;
    const at = p.paddle.position, vel = p.paddle.velocity;
    if (this.swung && (this.swung.t += dt) > FOLLOW) this.swung = null;
    const coming = cue.hitIn < 0.9 || this.swung;
    const kind = this.swung?.kind ?? this.stroke;
    // (Changing between the two half way through a backswing takes a moment.)
    this.fore += clamp((kind === 'fore' ? 1 : 0) - this.fore, -dt / 0.14, dt / 0.14);
    const { fore } = this;
    const S = (key) => lerp(STROKE.back[key], STROKE.fore[key], fore);

    // Through the stroke: 1 furthest back … 0 contact … 1 furthest through.
    const h = cue.hitIn;
    const drawn = this.swung || h > WINDUP ? 0 : h < TOP ? Math.sin((Math.PI / 2) * (h / TOP)) : Math.cos((Math.PI / 2) * ((h - TOP) / (WINDUP - TOP))) ** 2;
    // (Hurried if the ball is on its way faster than that, and let down again if it isn't coming after all.)
    if (this.swung) this.back = 0;
    else this.back = Math.min(Math.max(drawn, h < WINDUP ? 0 : this.back - dt / 0.2), this.back + dt / 0.14);
    const { back } = this;
    const u = this.swung ? this.swung.t / FOLLOW : 0;
    const through = !this.swung ? 0 : this.swung.size * (u < 0.3 ? Math.sin((Math.PI / 2) * (u / 0.3)) : Math.cos((Math.PI / 2) * ((u - 0.3) / 0.7)) ** 2);

    // Which way the racket is held.
    const base = cue.paused ? CARRY : cue.serving ? SERVE : !coming ? READY : kind === 'fore' ? FOREHAND : BACKHAND;
    const tip = new THREE.Vector3(...base.tip), face = new THREE.Vector3(...base.face);
    if (coming && !cue.serving && !cue.paused) {
      // The tip drops for low balls and comes up for high ones.
      const lift = clamp((at.y - 1.05 * size) * 1.1, -0.35, 0.6);
      tip.applyAxisAngle(_v.set(0, 0, 1), lerp(-1, 1, fore) * lift);
    }
    const want = frame(tip, face, new THREE.Quaternion());
    this.turn ??= want.clone();
    this.turn.rotateTowards(want, Math.min(this.turn.angleTo(want) * ease(cue.paused ? 6 : 13, dt), TURN * dt));
    tip.set(1, 0, 0).applyQuaternion(this.turn);
    face.set(0, 1, 0).applyQuaternion(this.turn);
    // Turning in through the stroke, and leaning with the way it's moving.
    const turnIn = back * S('turnBack') + through * S('turnThrough');
    const side = -p.facing * p.hand;
    const roll = clamp(vel.x * side * 0.05, -0.3, 0.3) * (1 - this.carry);
    const close = coming ? clamp(vel.y * 0.08, -0.3, 0.3) : 0;
    for (const d of [tip, face]) {
      d.applyAxisAngle(_v.set(0, 0, 1), roll);
      d.applyAxisAngle(_v.set(1, 0, 0), close);
      d.applyAxisAngle(_v.set(0, 1, 0), -turnIn); // (these axes are [out, up, ahead], a left-handed set)
    }

    // Lean in, further for low balls; the chest turns with the stroke.
    const chest = back * S('chestBack') + through * S('chestThrough') + (coming ? lerp(0.16, -0.2, fore) : 0);
    this.twist += (chest - this.twist) * ease(18, dt);
    this.carry += ((cue.paused ? 1 : 0) - this.carry) * ease(6, dt);
    const low = clamp((1.0 * size - at.y) / 0.2, -1, 1);
    const ready = 1 - this.carry;
    this.low += (low - this.low) * ease(9, dt);
    if (p.legs) this._stand(dt, ready * (CROUCH.down + CROUCH.low * this.low) * size, ready);
    const lean = lerp(0.02, 0.2 + 0.08 * this.low, ready);
    turnBone(p.bones.spine, _v.set(p.facing, 0, 0), lean);
    turnBone(p.bones.spine, _v.set(0, 1, 0), this.twist * p.hand);

    // Where the blade is: where the game has it, plus the stroke.
    const hold = cue.serving ? _v.set(0.24, -0.05, -0.06) : _v.set(0, 0, 0);
    this.shift.lerp(hold, ease(cue.toss ? 16 : 10, dt));
    this._meet(dt, cue);
    const at3 = (key, i) => lerp(STROKE.back[key][i], STROKE.fore[key][i], fore);
    const move = [0, 1, 2].map((i) => back * at3('back', i) + through * at3('through', i) + this.shift.getComponent(i));
    const blade = this._world(move).add(at).add(this.meet);
    const wide = clamp((tip.x + 0.3) / 1.1, 0, 1);
    this._hold(blade, tip.toArray(), face.toArray(), [lerp(0.75, 0.25, wide), -0.8, lerp(0, -0.55, wide)], this.carry);

    // The other hand: up in front for balance, or under the ball before a serve.
    const rest = this._at([-0.2, lerp(1.0, 0.86, this.carry), lerp(0.24, 0.08, this.carry)]);
    this.cup += ((cue.serving ? 1 : 0) - this.cup) * ease(cue.serving ? 9 : 5, dt);
    const pole = this._world([-0.5, -0.8, -0.3]);
    const held = smoothstep(this.cup, 0, 1);
    if (cue.ball) this.ball = cue.ball;
    if (held > 0 && this.ball) {
      const palmUp = this._offHand([0.45, 0, 0.9], [0, 1, 0]);
      const under = this.ball.clone();
      under.y -= 0.024;
      under.sub(_v.copy(this.off.shape.cup).multiplyScalar(this.off.scale).applyQuaternion(palmUp));
      this.off.reach(rest.clone().lerp(under, held), palmUp, pole, held);
    } else this.off.reach(rest, _q.identity(), pole, 0);
    this.hands.set(this.side === 'r' ? 'l' : 'r', 'curl', lerp(0.8, 0.35, this.cup));
  }

  /**
   * The game is forgiving: a ball well off the middle of the blade still counts as hit. So the
   * blade goes that last bit to the ball itself. (Not to one that is going to miss.)
   */
  _meet(dt, cue) {
    if (!this.swung && cue.meets && cue.hitIn < MEET) {
      const to = _v.copy(cue.meets).sub(this.p.paddle.position).setZ(0);
      const far = to.length();
      const w = (1 - smoothstep(far, PLAY.reach, PLAY.reach * 1.4)) * smoothstep(MEET - cue.hitIn, 0, MEET * 0.8);
      this.meet.lerp(to.multiplyScalar(w), ease(40, dt));
    } else this.meet.multiplyScalar(1 - ease(this.swung ? 7 : 12, dt));
  }

  /** Celebrating a point: CHEERS[name], `t` seconds in (the body at rest otherwise). */
  cheer(dt, name, t) {
    const c = CHEERS[name](t);
    this.turn = null;
    this.swung = null;
    this.low = this.twist = 0;
    if (this.p.legs) this._stand(dt, c.down * this.size, 0.7);
    turnBone(this.p.bones.spine, _v.set(this.p.facing, 0, 0), c.lean);
    turnBone(this.p.bones.spine, _v.set(0, 1, 0), c.twist * this.p.hand);
    this._hold(this._at(c.racket.at), c.racket.tip, c.racket.face, c.racket.elbow);
    this.off.reach(this._at(c.fist.at), this._offHand(c.fist.fingers, c.fist.palm), this._world(c.fist.elbow));
    this.hands.set(this.side === 'r' ? 'l' : 'r', 'grip');
  }

  /** A clip has the body: make a fist of the free hand. */
  dance() {
    this.turn = null;
    this.feet = null;
    this.hands.set(this.side === 'r' ? 'l' : 'r', 'grip');
  }

  /** [out, up, ahead] from where the body stands → world, scaled to its height. */
  _at(v) {
    return this._world(v).multiplyScalar(this.size).add(this.p.root.position);
  }

  /**
   * Hold the blade at `at` (world), pointing as near `tip` and `face` as the wrist will bend.
   * `carry` (0..1) lowers the hand to the hip instead.
   */
  _hold(at, tip, face, elbow, carry = 0) {
    const { racket } = this;
    const tipW = this._world(tip).normalize(), faceW = this._world(face), pole = this._world(elbow);
    const hip = this._at([0.3, 0.8, 0.1]);
    for (let i = 0; i < 4; i++) {
      const handQ = this._racketQuat(tipW, faceW, new THREE.Quaternion()).multiply(_q.copy(this.inHand).invert());
      const wrist = at.clone().addScaledVector(tipW, -GRIP).sub(_v.copy(racket.shape.handle).multiplyScalar(racket.scale).applyQuaternion(handQ));
      racket.reach(wrist.lerp(hip, carry), handQ, pole);
      const over = racket.wrist - BEND;
      if (over < 0.01) break;
      // Too far: turn the racket, about the middle of its blade, the way that straightens the wrist.
      const axis = racket.along.clone().cross(racket.line).normalize();
      tipW.applyAxisAngle(axis, over);
      faceW.applyAxisAngle(axis, over);
    }
  }

  /** How the free hand is turned for its fingers and palm to point these ways. */
  _offHand(fingers, palm) {
    const o = this.off.shape;
    return frame(this._world(fingers), this._world(palm), new THREE.Quaternion()).multiply(frame(o.fingers, o.palm, _q).invert());
  }

  /** Knees bent and leaning in, the hips `down` m lower than standing; the feet shuffle along under the body. */
  _stand(dt, down, ready) {
    const { p, size } = this;
    const { hips, lUp, lLow, rUp, rLow } = p.legs;
    if (!p.feet.l || !p.feet.r || !p._ankleHome) return;
    const soles = { l: p.feet.l.getWorldQuaternion(new THREE.Quaternion()), r: p.feet.r.getWorldQuaternion(new THREE.Quaternion()) };
    const y = p.feet.l.getWorldPosition(_v).y;
    hips.position.add(hips.parent.worldToLocal(hips.getWorldPosition(new THREE.Vector3()).add(_v.set(0, -down, -p.facing * down * 0.5))).sub(hips.position));
    hips.updateMatrixWorld(true);
    turnBone(hips, _v.set(p.facing, 0, 0), 0.16 * ready);

    const home = (key) => {
      const s = key === 'l' ? 1 : -1; // the character's left is +x in its own frame
      return p.root.localToWorld(new THREE.Vector3(p._ankleHome[key].x + s * CROUCH.wide * ready * size, 0, p._ankleHome[key].z)).setY(y);
    };
    this.feet ??= { l: { at: home('l') }, r: { at: home('r') } };
    const busy = this.feet.l.step || this.feet.r.step;
    const off = (key) => Math.hypot(home(key).x - this.feet[key].at.x, home(key).z - this.feet[key].at.z);
    if (!busy) {
      // The one that has been left further behind goes first.
      const key = off('l') > off('r') ? 'l' : 'r';
      if (off(key) > SHUFFLE.start) this.feet[key].step = { t: 0, from: this.feet[key].at.clone() };
    }
    for (const [key, up, low] of [['l', lUp, lLow], ['r', rUp, rLow]]) {
      const f = this.feet[key], s = key === 'l' ? 1 : -1;
      const ankle = new THREE.Vector3();
      if (f.step) {
        // Quicker the further there is to go.
        f.step.t += (dt / SHUFFLE.time) * (1 + off(key));
        const u = Math.min(1, f.step.t);
        const to = home(key);
        f.at.lerpVectors(f.step.from, to, smoothstep(u, 0, 1));
        ankle.copy(f.at).setY(y + SHUFFLE.lift * Math.sin(Math.PI * u));
        if (u >= 1) f.step = null;
      } else {
        // (Never so far behind that the leg would have to stretch.)
        const h = home(key), d = off(key);
        if (d > 0.3) f.at.lerp(h, 1 - 0.3 / d);
        ankle.copy(f.at);
      }
      const turned = _q2.setFromAxisAngle(_v.set(0, 1, 0), s * CROUCH.out * ready).clone();
      solveLeg(up, low, p.feet[key], ankle, new THREE.Vector3(0, 0, p.facing).applyQuaternion(turned));
      setWorldQuat(p.feet[key], turned.multiply(soles[key]));
    }
  }

  /** The racket goes wherever the hand has ended up. */
  hold() {
    const { paddle } = this.p;
    const { hand, shape } = this.racket;
    const { pivot } = paddle;
    hand.getWorldQuaternion(pivot.quaternion).multiply(this.inHand);
    hand.localToWorld(pivot.position.copy(shape.handle));
    pivot.position.add(_v.set(0, GRIP, 0).applyQuaternion(pivot.quaternion)).sub(paddle.position);
    paddle.group.updateMatrixWorld(true);
    this.hands.set(this.side, 'grip');
  }

  /** Off for a walk: hands empty again. */
  letGo() {
    this.hands.set('l', 'curl');
    this.hands.set('r', 'curl');
  }
}
