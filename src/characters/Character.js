import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PLAY } from '../config.js';
import { Paddle } from '../entities/Paddle.js';
import { MocapPose, paceAt } from './MocapPose.js';
import { shapeHands } from './hands.js';
import { Drink } from './Drink.js';
import { CHEER, CHEERS, TablePose } from './TablePose.js';

/** Bone names on the Meshy humanoid rig (shared by Matt & Deep). */
export const RIG = {
  rightArm: 'RightArm',
  rightForeArm: 'RightForeArm',
  rightHand: 'RightHand',
  leftArm: 'LeftArm',
  leftForeArm: 'LeftForeArm',
  leftHand: 'LeftHand',
  spine: 'Spine01',
};

/** Leg bones, for fitting the feet to the floor. */
const LEGS = { hips: 'Hips', lUp: 'LeftUpLeg', lLow: 'LeftLeg', rUp: 'RightUpLeg', rLow: 'RightLeg' };

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _bp = new THREE.Vector3();
const _ep = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _bq = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const UP_W = new THREE.Vector3(0, 1, 0);
const _fwd = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _cur = new THREE.Vector3();

/**
 * Turning. `walk.yaw` is where the character wants to face (input or AI steering); a root
 * target sits `lead` m ahead of them along it. The body (root) yaw follows that target on a
 * critically damped spring with angular velocity and acceleration limits, so turns ease in and
 * out instead of snapping. Standing still, small changes are taken by the head and chest alone;
 * past `start` rad the body commits to the turn and the feet step round (see _planFeet).
 */
const TURN = {
  lead: 0.8,
  start: 0.6, // ~35°: standing, smaller turns are head and chest only
  kStand: 26, kWalk: 70, // spring stiffness (1/s²)
  vStand: 3.0, vWalk: 4.2, vJog: 5.5, vSprint: 4.4, // max angular speed (rad/s)
  aStand: 16, aWalk: 28, // max angular acceleration (rad/s²)
  twist: 0.75, // how far the hips may turn past the planted feet before a step catches up (rad)
  pivot: 2.1, // ~120°: the first step of a bigger turn pivots on the other foot's ball
  footLag: 0.7, // how far a planted foot's heading may lag the body's while walking (rad)
  toeIn: 0.4, toeOut: 0.65, // how far ahead of the body a foot may land pointing: outside, inside foot (rad)
  perStep: 1.15, // how far the body turns over each planted foot before it steps again (rad)
  cadence: 12, // the quickest it steps round (rad/s of the gait cycle: ~3.8 steps a second)
  apart: 0.19, // how far apart the ankles stay as one foot passes the other (m)
  lift: 0.055, // how high the feet lift, stepping round (m)
  chest: 0.32, // how much of the way round the chest turns ahead of the hips
  kChest: 60, // how quickly it does (spring stiffness, 1/s²)
  setOff: 0.06, // how far into its swing the first foot starts, setting off (of the gait cycle)
  slip: 0.3, // how far a planted foot may be from where the walk has it before it slips (m)
};
/**
 * Pushing off: a planted foot the leg can't reach (the body well past it, late in the step) lifts
 * its heel further to make up the distance, rolling over the ball of the foot. `reach` is how
 * straight the leg may get first (of its full length), `most` how far the heel lifts beyond the
 * recording (rad), `rate` how fast (rad/s).
 */
const PUSH = { reach: 0.997, most: 0.6, rate: 12 };
/** How quickly a foot that has let go of the floor takes up the swing (1/s): most of it in 0.15 s. */
const LIFT_OFF = 22;
/** How far through its swing a foot starts coming down to land (0 → 1). */
const LAND = 0.6;

/** How long it takes to flow between the walking and sitting poses (s). */
const POSE_EASE = 0.25;

/** The seated pose (see _seatLegs). */
const SEAT = {
  shin: 0.16, // how far the shins tip forward from upright (rad)
  kneesUp: 0.55, kneesDown: 0.4, // limits on the thighs' slope, as sines
  feetApart: 0.03, // how much wider than standing each foot goes (m)
  kneesApart: 0.16,
  turnFirst: 0.7, turned: 0.5, // further than this from facing out of the seat, turn first, until within this (rad)
  brisk: 1.5, // how much quicker than usual that turn is
  out: 0.4, // how far in front of the seat you stand to sit down (m)
  shuffle: 0.6, // how fast you step back to there (m/s)
  pace: 1.4, // how fast you get between where you stand and the front of the seat (m/s)
  twist: 0.3, // how much of a look to the side comes from the chest (as a share of the neck's)
};

/** When, as a share of the way through sitting down, the pose is at `k` (0 standing → 1 seated; see _updateSit). */
function seatTime(k, split) {
  return k < 0.35 ? (split * k) / 0.35 : split + ((1 - split) * (k - 0.35)) / 0.65;
}

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

const _ikH = new THREE.Vector3();
const _pin = { l: new THREE.Vector3(), r: new THREE.Vector3() };
const _ikK = new THREE.Vector3();
const _ikT = new THREE.Vector3();
const _ikV = new THREE.Vector3();
const _ikP = new THREE.Vector3();
const _knee = new THREE.Vector3();
const _footLeft = new THREE.Vector3();
const _gc = new THREE.Vector3();

/**
 * Two-bone leg IK: turn the thigh (`up`) and shin (`low`) so the ankle (`foot`) reaches
 * `target`, with the knee bending forward (`fwd`). Out of reach: the leg goes straight toward it.
 */
export function solveLeg(up, low, foot, target, fwd) {
  up.getWorldPosition(_ikH);
  low.getWorldPosition(_ikK);
  foot.getWorldPosition(_ikP);
  const l1 = _ikH.distanceTo(_ikK);
  const l2 = _ikK.distanceTo(_ikP);
  _ikV.subVectors(target, _ikH);
  const dist = _ikV.length();
  if (dist < 1e-4 || l1 < 1e-4 || l2 < 1e-4) return;
  _ikV.divideScalar(dist);
  const d = THREE.MathUtils.clamp(dist, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4);
  const cosB = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinB = Math.sqrt(1 - cosB * cosB);
  // Bend direction: forward, made perpendicular to the hip→ankle line.
  _ikP.copy(fwd).addScaledVector(_ikV, -fwd.dot(_ikV));
  if (_ikP.lengthSq() < 1e-8) return;
  _ikP.normalize();
  _ikK.copy(_ikH).addScaledVector(_ikV, l1 * cosB).addScaledVector(_ikP, l1 * sinB);
  alignBone(up, low, _dir.subVectors(_ikK, _ikH));
  _ikT.copy(_ikH).addScaledVector(_ikV, d);
  alignBone(low, foot, _dir.subVectors(_ikT, _ikK));
}

/** Turn `bone` (in world space) so the direction from it to `child` points along `dir`. */
function alignBone(bone, child, dir) {
  if (!bone || !child) return;
  bone.getWorldPosition(_bp);
  child.getWorldPosition(_ep);
  _cur.subVectors(_ep, _bp);
  if (_cur.lengthSq() < 1e-10) return;
  _q.setFromUnitVectors(_cur.normalize(), dir.normalize());
  bone.getWorldQuaternion(_bq).premultiply(_q);
  bone.parent.getWorldQuaternion(_pq).invert();
  bone.quaternion.copy(_pq.multiply(_bq));
  bone.updateMatrixWorld(true);
}
const _IDENT = new THREE.Quaternion();
const _footQ = new THREE.Quaternion();
const _toeQ = new THREE.Quaternion();
const _standQ = new THREE.Quaternion();
const _tipQ = new THREE.Quaternion();
const _headQ = new THREE.Quaternion();
const _axis = new THREE.Vector3();
const _rq = new THREE.Quaternion();
// Scratch for the face (look-at, blinks, jaw).
const _fq = new THREE.Quaternion();
const _fv = new THREE.Vector3();
const _fp = new THREE.Vector3();
const _fUp = new THREE.Vector3();
const _fAx = new THREE.Vector3();
const _lookP = new THREE.Vector3();
const _burnF = new THREE.Vector3();
const _burnR = new THREE.Vector3();
const _burnL = new THREE.Vector3();
const _burnW = new THREE.Vector3();

/**
 * Touching the fire, in seconds: a careful reach, the touch, the yank back, shaking the hand
 * out (the other hand holding the wrist), blowing on the fingers, then back to normal.
 */
export const BURN = { touch: 0.72, yank: 0.84, shake: [0.95, 2.45], blow: 2.75, end: 4.1 };

/** Rotate a bone by `angle` about a WORLD-space axis (works whatever the bone's local frame is). */
function rotateBoneWorld(bone, axis, angle) {
  _rq.setFromAxisAngle(axis, angle);
  bone.getWorldQuaternion(_bq).premultiply(_rq);
  bone.parent.getWorldQuaternion(_pq).invert();
  bone.quaternion.copy(_pq.multiply(_bq));
  bone.updateMatrixWorld(true);
}

/**
 * CCD IK over a bone chain (root → tip) so `effector` reaches `target` (world).
 * Works from any starting pose, which matters because the rig rests in a T-pose.
 */
function solveCCD(chain, effector, target, iterations = 8, weights = null) {
  for (let it = 0; it < iterations; it++) {
    for (let i = chain.length - 1; i >= 0; i--) {
      const bone = chain[i];
      bone.getWorldPosition(_bp);
      effector.getWorldPosition(_ep);
      _a.subVectors(_ep, _bp);
      _b.subVectors(target, _bp);
      if (_a.lengthSq() < 1e-8 || _b.lengthSq() < 1e-8) continue;
      _q.setFromUnitVectors(_a.normalize(), _b.normalize());
      if (weights && weights[i] < 1) _q.slerp(_IDENT, 1 - weights[i]);
      bone.getWorldQuaternion(_bq).premultiply(_q);
      bone.parent.getWorldQuaternion(_pq).invert();
      bone.quaternion.copy(_pq.multiply(_bq));
      bone.updateMatrixWorld(true);
    }
  }
}

/**
 * A player avatar. The paddle is the gameplay object (driven by a controller);
 * the body follows it. With a rigged model, the racket hand grips it and plays the
 * strokes (see TablePose), and emote clips take over during celebrations.
 */
export class Character {
  constructor(def, side) {
    this.def = def;
    this.side = side;
    this.facing = side === 0 ? -1 : 1; // direction toward the opponent along Z
    this.hitPlaneZ = side === 0 ? PLAY.hitPlaneZ : -PLAY.hitPlaneZ;
    this.hand = def.handedness === 'left' ? -1 : 1; // +1 right-handed, -1 left-handed

    this.root = new THREE.Group(); // world-space body anchor (feet)
    this.root.position.set(0, 0, this.hitPlaneZ - this.facing * 0.4);
    this.root.rotation.y = side === 0 ? Math.PI : 0; // models face +Z by convention

    this.paddle = new Paddle({ rubberColor: def.rubberColor, facing: this.facing });
    this.paddle.position.set(0, 1.0, this.hitPlaneZ);

    this.placeholder = this._buildPlaceholder(def.color);
    this.root.add(this.placeholder);
    this.arm = this._buildArm(def.color);
    this.label = this._buildLabel(def.name);
    this.root.add(this.label);

    this.model = null;
    this.mixer = null;
    this.clips = null;
    this.bones = null;
    this._rest = [];
    this._emote = null;
    this._bob = Math.random() * 10;
    this._mood = 0; // placeholder only: >0 celebrate, <0 sad (seconds remaining)
    this._ikTarget = new THREE.Vector3();
    /** At the table, what the game has going on for this player (see Game._cuePlayers). */
    this.cue = { hitIn: Infinity };
    this.table = null; // how they hold and swing the racket, once there's a rigged model
    this.drink = null; // a drink in the right hand: reaching for it, carrying it, sipping it
    /** Free-roam state while walking around the office (null = at the table). */
    this.walk = null;
    /** Height of the ground at (x, z), world: the feet plant on it. Flat floor unless a world sets one. */
    this.groundAt = () => 0;
    /** Big head mode (the Konami code): the head bone eases toward this scale. */
    this.headScale = 1;
    this._headNow = 1;

    this.ready = def.model
      ? this.loadModel(def.model).catch((e) => console.warn(`[${def.name}] model failed to load, keeping placeholder`, e))
      : Promise.resolve();
  }

  addTo(scene) {
    scene.add(this.root, this.paddle.group, this.arm);
  }

  // ---------------------------------------------------------------- models

  /** Swap the placeholder for a rigged glTF/GLB. Resolves when it's in the scene. */
  async loadModel(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const s = this.def.height / (box.max.y - box.min.y || 1);
    model.scale.setScalar(s);
    model.position.y = -box.min.y * s;
    model.rotation.y = this.def.modelYaw ?? 0;
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true;
        if (o.isSkinnedMesh) o.frustumCulled = false; // bounds don't follow bones
      }
    });

    if (this.model) this.root.remove(this.model);
    this.model = model;
    this.root.add(model);
    this.placeholder.visible = false;
    this.arm.visible = false;

    // Rig: bones for IK + a snapshot of the rest pose to reset to every frame.
    const find = (n) => model.getObjectByName(n);
    const b = Object.fromEntries(Object.entries(RIG).map(([k, n]) => [k, find(n)]));
    this.bones = Object.values(b).every(Boolean) ? b : null;
    if (!this.bones) console.warn(`[${this.def.name}] arm bones not found; IK disabled`);
    const l = Object.fromEntries(Object.entries(LEGS).map(([k, n]) => [k, find(n)]));
    this.legs = Object.values(l).every(Boolean) ? l : null;
    // Optional extras for a more natural walk (feet stay level, shoulders counter the hips).
    this.feet = { l: find('LeftFoot'), r: find('RightFoot') };
    this.toes = { l: find('LeftToeBase'), r: find('RightToeBase') };
    this.chest = find('Spine02');
    this.head = find('Head');
    this.neck = find('neck') ?? find('Neck');
    this._measureHead(model);
    this._initFace(model);
    this._hands = shapeHands(model);
    // Standing measurements the walk keeps to (body frame).
    if (this.feet.l && this.toes.l) {
      this.root.updateMatrixWorld(true);
      const ank = this.root.worldToLocal(this.feet.l.getWorldPosition(new THREE.Vector3()));
      this._ankleRestY = ank.y;
      this._soles = this._measureSoles(model);
      // Where each ankle stands (body frame, flat) and the ball of the foot relative to it: the
      // standing feet are planted at these and pivot about the ball.
      this._ankleHome = {};
      this._ballOff = {};
      for (const key of ['l', 'r']) {
        if (!this.feet[key] || !this.toes[key]) continue;
        const a = this.root.worldToLocal(this.feet[key].getWorldPosition(new THREE.Vector3()));
        const t = this.root.worldToLocal(this.toes[key].getWorldPosition(new THREE.Vector3()));
        this._ankleHome[key] = { x: a.x, z: a.z };
        this._ballOff[key] = { x: t.x - a.x, z: t.z - a.z };
      }
    }
    // Hip height in the body's own frame (rest pose) — used to seat the character on a chair.
    if (this.legs) {
      this.root.updateMatrixWorld(true);
      this._hipsRestY = this.root.worldToLocal(this.legs.hips.getWorldPosition(new THREE.Vector3())).y;
    }
    this._rest = [];
    model.traverse((o) => {
      if (o.isBone) this._rest.push([o, o.position.clone(), o.quaternion.clone()]);
    });
    if (this.bones && this._hands?.l && this._hands.r) this.table = new TablePose(this, this._hands);
    if (this.bones && this.head && this._hands?.r) this.drink = new Drink(this, this._hands);
    // The recorded idle, walk, jog and sprint, fitted to this skeleton.
    this.mocap = this._soles ? MocapPose.create(this.root, model) : null;
    if (this.mocap) {
      this._toeRest = { l: this.toes.l.quaternion.clone(), r: this.toes.r.quaternion.clone() };
      this.mocap.fit(this._soles);
      for (const [bone, pos, quat] of this._rest) (bone.position.copy(pos), bone.quaternion.copy(quat));
      this.root.updateMatrixWorld(true);
    }

    // Emote clips, keyed by their exported names.
    this.clips = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
    this.mixer = null;

    if (this._opacity !== undefined) this.setOpacity(this._opacity);
    return model;
  }

  /**
   * Fit a sphere to the head (hair and glasses included) from the vertices the Head bone
   * mostly drives, in the rest pose. The centre is kept in the bone's own frame so it follows
   * the head as it turns and grows; the radius is in metres at normal head size.
   */
  _measureHead(model) {
    this._headSphere = null;
    if (!this.head) return;
    this.root.updateMatrixWorld(true);
    const heads = new Set();
    this.head.traverse((o) => o.isBone && heads.add(o));
    const pts = [];
    model.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const pos = m.geometry.attributes.position;
      const ji = m.geometry.attributes.skinIndex;
      const wi = m.geometry.attributes.skinWeight;
      const bones = m.skeleton.bones;
      for (let i = 0; i < pos.count; i++) {
        let best = 0;
        let bw = -1;
        for (let k = 0; k < 4; k++) {
          const w = wi.getComponent(i, k);
          if (w > bw) (bw = w), (best = ji.getComponent(i, k));
        }
        if (!heads.has(bones[best])) continue;
        const v = new THREE.Vector3().fromBufferAttribute(pos, i);
        pts.push(m.applyBoneTransform(i, v).applyMatrix4(m.matrixWorld));
      }
    });
    if (pts.length < 20) return;
    const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length);
    // 95th percentile, so a stray vertex can't blow the sphere up.
    const d = pts.map((p) => p.distanceTo(c)).sort((a, b) => a - b);
    const radius = d[Math.floor(d.length * 0.95)];
    this._headSphere = { local: this.head.worldToLocal(c.clone()), radius };
  }

  /**
   * The head as a sphere in world space (big head mode included): writes the centre into
   * `out` and returns the radius, or 0 if this character has no measured head.
   */
  headSphere(out) {
    const h = this._headSphere;
    if (!h || !this.root.visible) return 0;
    this.head.localToWorld(out.copy(h.local));
    return h.radius * this._headNow;
  }

  /**
   * Where each foot touches the floor, from the skinned mesh at rest: the back of the heel and
   * the ball (under the ToeBase joint) in the foot bone's frame, the toe tip in the ToeBase
   * frame. The walk rolls the foot over these (heel → flat → ball) instead of pinning the ankle.
   */
  _measureSoles(model) {
    let mesh = null;
    model.traverse((o) => {
      if (o.isSkinnedMesh && !mesh) mesh = o;
    });
    if (!mesh) return null;
    this.root.updateMatrixWorld(true);
    const { position: pos, skinIndex: si, skinWeight: sw } = mesh.geometry.attributes;
    const out = {};
    const v = new THREE.Vector3();
    for (const key of ['l', 'r']) {
      const foot = this.feet[key];
      const toe = this.toes[key];
      if (!foot || !toe) return null;
      const fi = mesh.skeleton.bones.indexOf(foot);
      const ti = mesh.skeleton.bones.indexOf(toe);
      let minY = Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        let wt = 0;
        for (let k = 0; k < 4; k++) {
          const b = si.getComponent(i, k);
          if (b === fi || b === ti) wt += sw.getComponent(i, k);
        }
        if (wt < 0.5) continue;
        mesh.getVertexPosition(i, v);
        this.root.worldToLocal(mesh.localToWorld(v));
        minY = Math.min(minY, v.y);
        minZ = Math.min(minZ, v.z);
        maxZ = Math.max(maxZ, v.z);
      }
      if (!Number.isFinite(minY)) return null;
      const ank = this.root.worldToLocal(foot.getWorldPosition(new THREE.Vector3()));
      const ball = this.root.worldToLocal(toe.getWorldPosition(new THREE.Vector3()));
      // Body frame → bone frame (heel and ball ride on the foot; the tip on the toes).
      const inBone = (bone, x, z) => bone.worldToLocal(this.root.localToWorld(new THREE.Vector3(x, minY, z)));
      out[key] = {
        heel: inBone(foot, ank.x, minZ + 0.005 * (this.def.height / 1.78)),
        ball: inBone(foot, ball.x, ball.z),
        tip: inBone(toe, ball.x, maxZ - 0.01 * (this.def.height / 1.78)),
        floor: minY,
        toeRest: toe.quaternion.clone(),
        // The body's left, in the foot's frame: used to keep the sole level across.
        across: new THREE.Vector3(1, 0, 0)
          .applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()))
          .applyQuaternion(foot.getWorldQuaternion(new THREE.Quaternion()).invert()),
      };
    }
    return out;
  }

  // ------------------------------------------------------------- reactions

  swing(power) {
    this.paddle.swing();
    this.table?.swing(power);
  }

  /**
   * Play a named clip, or one of CHEERS; `loop` repeats until stopEmote(). Returns false if missing.
   * `walk`: the clip is played out on a walk too (the stream's dance: _poseClip): the walker stands
   * where they are and the clip has the body, until it's over or stopEmote(). (Without it, a clip
   * asked for while out walking is as it always was: the walk keeps the body.)
   */
  emote(name, { loop = false, walk = false } = {}) {
    if (CHEERS[name] && this.table) {
      this.stopEmote();
      this._emote = { cheer: name, t: 0, loop: THREE.LoopOnce, stop() {} };
      return true;
    }
    const clip = this.clips?.[name];
    if (!clip) return false;
    this._emote?.stop();
    // Fresh mixer per emote: three's PropertyMixer skips writes when a value is
    // unchanged since its last apply, which fights our per-frame pose reset.
    this._clipPose = null;
    this.mixer = new THREE.AnimationMixer(this.model);
    this.mixer.addEventListener('finished', (e) => {
      if (e.action === this._emote) this.stopEmote();
    });
    const action = this.mixer.clipAction(clip);
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = false;
    action.play(); // (_easePose fades it in and out)
    this._emote = action;
    this._emoteOnWalk = !!walk;
    return true;
  }

  stopEmote() {
    this._emote?.stop();
    this._emote = null;
    this._emoteOnWalk = false;
    this.mixer = null;
  }

  /** Won a point. */
  celebrate() {
    this._mood = 1.2;
    this.react('nod');
    const options = this.def.emotes?.point ?? [];
    if (options.length) this.emote(options[Math.floor(Math.random() * options.length)]);
  }

  /** Won the game. */
  celebrateWin() {
    this._mood = 3;
    this.react('cheer');
    if (this.def.emotes?.win) this.emote(this.def.emotes.win, { loop: true });
  }

  sulk() {
    this._mood = -1.2;
    this.react('shake');
  }

  /** Fade the body (used for the near-camera player so they don't block the view). */
  setOpacity(opacity) {
    this._opacity = opacity;
    const apply = (o) => {
      if (!o.isMesh || o === this._shell) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        m.transparent = opacity < 1;
        m.opacity = opacity;
        m.depthWrite = opacity >= 1;
      }
    };
    this.root.traverse(apply);
    this.arm.traverse(apply);
    this.label.material.opacity = 1;
    this._showShell(opacity < 1);
  }

  /**
   * Seen through, a body shows all its layers: the inside of the face from behind, the far arm
   * through the chest. So first draw it into the depth buffer alone; then only the surface nearest
   * the camera is left to fade.
   */
  _showShell(on) {
    if (on && !this._shell && this.model) {
      let mesh = null;
      this.model.traverse((o) => o.isSkinnedMesh && !mesh && (mesh = o));
      if (!mesh) return;
      // (A copy of the same material, so that both come out at exactly the same depth.)
      const material = mesh.material.clone();
      Object.assign(material, { colorWrite: false, depthWrite: true });
      const shell = (this._shell = new THREE.SkinnedMesh(mesh.geometry, material));
      shell.bind(mesh.skeleton, mesh.bindMatrix);
      shell.morphTargetDictionary = mesh.morphTargetDictionary;
      shell.morphTargetInfluences = mesh.morphTargetInfluences; // shared: they change together
      shell.frustumCulled = false;
      shell.raycast = () => {};
      this._shellOf = mesh;
      mesh.add(shell);
    }
    if (!this._shell) return;
    this._shell.visible = on;
    // After everything else that's see-through (the ball's trail, glass), or it would hide that.
    this._shell.renderOrder = on ? 4 : 0;
    this._shellOf.renderOrder = on ? 5 : 0;
  }

  // ---------------------------------------------------------------- walking

  /** Leave the table: the body is now driven by `walk` (position, heading, speed). */
  startWalking() {
    this.stopEmote();
    this.table?.letGo();
    this._mood = 0;
    this.walk = {
      pos: new THREE.Vector3(this.root.position.x, 0, this.root.position.z),
      yaw: this.root.rotation.y, // where they want to face (the root target's direction)
      _body: this.root.rotation.y, // where the body faces now (follows yaw; see _solveRoot)
      _bodyVel: 0,
      speed: 0,
      phase: 0,
      target: null, // remote players: latest network state to ease toward
    };
  }

  stopWalking() {
    this.walk = null;
    this._ease = null;
    this._seatAnim = null;
    this.root.visible = true;
    this.paddle.group.visible = true;
    // All three angles: leaning into turns (_updateWalk) can leave x and z at π, which on its own
    // turns the body right round.
    this.root.rotation.set(0, this.side === 0 ? Math.PI : 0, 0);
    this.root.position.y = 0;
    this.paddle.pivot.position.set(0, 0, 0);
    this._mode = null;
    this.table?.reset();
  }

  /** Network update for a remote walker. */
  setWalkTarget(x, z, yaw, speed) {
    if (!this.walk) this.startWalking();
    this.walk.target = { x, z, yaw, speed };
  }

  _updateWalk(dt) {
    const w = this.walk;
    w._frame = (w._frame ?? 0) + 1;
    if (w.target) {
      const a = Math.min(1, dt * 12);
      w.pos.x += (w.target.x - w.pos.x) * a;
      w.pos.z += (w.target.z - w.pos.z) * a;
      w.yaw += Math.atan2(Math.sin(w.target.yaw - w.yaw), Math.cos(w.target.yaw - w.yaw)) * a;
      w.speed += (w.target.speed - w.speed) * a;
    }
    // Sitting down and standing up are animated (see _updateSit).
    const anim = this._seatAnim;
    if (w.sit) {
      if (!anim || anim.mode !== 'sit' || anim.st !== w.sit) {
        const from = this._standAt ?? { x: w.pos.x, z: w.pos.z, yaw: w.yaw };
        // Already seated and just switching seat info (chess re-sync): no new animation.
        const instant = anim?.mode === 'sit' && Math.hypot(anim.st.x - w.sit.x, anim.st.z - w.sit.z) < 0.05;
        // Facing the seat (you walk up to it that way): step round on the spot first, like any
        // other turn, and sit once your back is to it. (walk.pos is the seat already.)
        const left = Math.abs(wrap(w.sit.yaw - from.yaw));
        // (Or halfway up from that same seat: just go back down.)
        const again = anim?.mode === 'stand' && Math.hypot(anim.st.x - w.sit.x, anim.st.z - w.sit.z) < 0.05;
        if (!instant && !again && this._standAt && w._body !== undefined && left > (w._toSit ? SEAT.turned : SEAT.turnFirst)) {
          w._toSit = true;
          this._seatAnim = null;
          // (Backing up to the seat as you turn, if you're in front of it.)
          const to = this._seatFront(w.sit, from);
          const far = to.room ? Math.hypot(to.x - from.x, to.z - from.z) : 0;
          const step = far > 0 ? Math.min(1, (SEAT.shuffle * dt) / far) : 0;
          const face = w.yaw;
          // Still walking up to it: come to a stop before turning.
          w.yaw = w._env > 0.12 ? from.yaw : w.sit.yaw;
          w.speed = 0;
          this._poseWalk(dt, from.x + (to.x - from.x) * step, from.z + (to.z - from.z) * step);
          w.yaw = face;
          return;
        }
        const start = again ? anim.end : from;
        const next = { mode: 'sit', t: 0, st: w.sit, from: start, ...this._seatPath(w.sit, start, 0.95) };
        next.t = instant ? 9 : again ? next.dur * seatTime(anim.k, next.split) : 0;
        this._seatAnim = next;
      }
      // The seat animation turns the body itself: start the turning solver afresh after it.
      w._toSit = false;
      w._body = undefined;
      w._stand = null;
      return this._updateSit(dt);
    }
    // Changed your mind while still turning round: carry on from where you are.
    if (w._toSit && this._standAt) w._behind = { x: this._standAt.x - w.pos.x, z: this._standAt.z - w.pos.z };
    w._toSit = false;
    if (anim?.mode === 'sit') {
      // (From wherever sitting down had got to.)
      const next = { mode: 'stand', st: anim.st, ...this._seatPath(anim.st, w.pos, 0.75) };
      next.t = next.dur * (1 - seatTime(anim.k ?? 1, next.split));
      this._seatAnim = next;
    }
    if (this._seatAnim?.mode === 'stand') {
      if (this._seatAnim.t < this._seatAnim.dur) return this._updateSit(dt);
      // Up, right in front of the seat: walk.pos is a step further out, so take that step.
      const { front } = this._seatAnim;
      w._behind = front.room ? { x: front.x - w.pos.x, z: front.z - w.pos.z } : null;
      this._seatAnim = null;
    }
    const b = w._behind;
    if (!b) return this._poseWalk(dt);
    const far = Math.hypot(b.x, b.z);
    const left = Math.max(0, 1 - (SEAT.shuffle * dt) / Math.max(far, 1e-6));
    b.x *= left;
    b.z *= left;
    if (left === 0 || far > 0.8) w._behind = null;
    this._poseWalk(dt, w.pos.x + b.x, w.pos.z + b.z);
  }

  /**
   * Standing, walking, jogging, sprinting and turning: the whole body, for where `walk` is now, or
   * with the body at (x, z) instead.
   */
  _poseWalk(dt, x, z) {
    const w = this.walk;
    if (x !== undefined) {
      const at = { x: w.pos.x, z: w.pos.z };
      w.pos.set(x, 0, z);
      this._poseWalk(dt);
      w.pos.set(at.x, 0, at.z);
      return;
    }
    // Where the body faces this frame (the root solver eases it toward walk.yaw).
    const yaw = this._solveRoot(dt);
    this._standAt = { x: w.pos.x, z: w.pos.z, yaw };
    // Out of the match the paddle is put away.
    this.paddle.group.visible = false;
    // Kinetics: the gait doesn't switch on and off with the speed. Its strength (env) springs
    // toward the speed: starting, it builds over a couple of steps; stopping, the legs keep
    // cycling a little while the stride shrinks, so you finish the step and settle onto both feet.
    // (Turning mid-walk keeps it going, however slowly you're moving: you step your way round.)
    const turn = THREE.MathUtils.smoothstep(Math.abs(w._bodyVel), 0.8, 2.5); // 0 straight on → 1 turning hard
    let envTarget = THREE.MathUtils.clamp(w.speed / 1.5, 0, 1);
    if (w._env > 0.15) envTarget = Math.max(envTarget, 0.4 * turn);
    w._env = w._env ?? envTarget;
    // Setting off: one foot lifts straight away and the other stays where it's planted. Standing,
    // the phase shows nowhere, so start it where the planted foot is nearly under the body, as it is.
    const rising = envTarget > w._env;
    if (rising && w._env === 0) {
      const step = w._stand?.step;
      const toLeft = wrap(w.yaw - (w._body ?? w.yaw)) > 0;
      const first = step ? (step.t < 0.6 === (step.key === 'l') ? 'l' : 'r') : w._stand?.last ? (w._stand.last === 'l' ? 'r' : 'l') : toLeft ? 'l' : 'r';
      const u = (this.mocap?.stance(0) ?? 0.57) + TURN.setOff;
      w.phase = Math.PI / 2 + (u + (first === 'l' ? 0 : 0.5)) * Math.PI * 2;
      w._stepK = undefined;
    }
    // (Winding down, it goes quicker once the body has all but stopped: no lingering mid-stride.)
    const settle = 4 + 4 * (1 - THREE.MathUtils.smoothstep(w.speed, 0.1, 0.6));
    w._env += (envTarget - w._env) * Math.min(1, dt * (envTarget > w._env ? 6 : w._toSit ? 9 : settle));
    if (w._env < 0.01) w._env = 0;
    const moving = w._env; // 0 standing → 1 walking
    const pace = paceAt(w.speed); // 0 walking → 1 jogging → 2 sprinting
    const jog = Math.min(1, pace);
    const cycleSpeed = Math.max(w.speed, w._env * 0.9);
    // Acceleration (smoothed): the body leans into speeding up and rocks back when stopping.
    w._acc = (w._acc ?? 0) + (((w.speed - (w._lastSpeed ?? w.speed)) / Math.max(dt, 1e-3)) - (w._acc ?? 0)) * Math.min(1, dt * 8);
    w._lastSpeed = w.speed;
    // How long a stride to take. People going slower take steps both shorter and fewer, each with
    // the square root of the speed; tight turns take shorter, quicker ones. The recordings are
    // toned down to match, so the stride is always the ground covered and the feet don't skate.
    const s = this.def.height / 1.78;
    const full = this.mocap?.stride(pace) ?? 1.5 * s;
    const tight = 1 - THREE.MathUtils.clamp(Math.abs(w._yawRate ?? 0) * 0.07, 0, 0.22);
    const natural = THREE.MathUtils.lerp(Math.min(1, (1.53 * s) / full), 1, jog);
    const gait = Math.sqrt(moving) * natural * tight;
    const stride = full * Math.max(0.3, gait);
    // Steps come from turning as well as from covering ground: often enough that no foot has to
    // swivel on the floor as the body comes round over it. Those steps are as short as the ground
    // really covered, down to stepping round on the spot.
    const turnSteps = moving > 0.12 ? (Math.abs(w._bodyVel) * Math.PI * 2 * (this.mocap?.stance(pace) ?? 0.57)) / TURN.perStep : 0;
    // (And sooner still if the foot on the floor is being left behind: see `strain` in the foot locks.)
    const straight = (cycleSpeed * Math.PI * 2) / stride;
    const round = Math.max(straight, Math.min(TURN.cadence, turnSteps)) * (1 + 0.6 * turn * THREE.MathUtils.smoothstep(w._strain ?? 0, 0.6, 1));
    w._quicker = (w._quicker ?? 0) + (round - straight - (w._quicker ?? 0)) * Math.min(1, dt * 14);
    const cadence = straight + w._quicker;
    w._strain = 0;
    w.phase += cadence * dt;
    const covered = cadence > 0.1 ? (w.speed * Math.PI * 2) / cadence / full : 0;
    const short = THREE.MathUtils.lerp(gait, Math.min(gait, covered), turn);
    w._reach = (w._reach ?? short) + (short - (w._reach ?? short)) * (turn > 0 ? Math.min(1, dt * 14) : Math.min(1, dt * 30));
    const reach = Math.min(gait, w._reach);
    // A heel lands each time a leg reaches the front of its swing (phase π/2, 3π/2, ...).
    const stepK = Math.floor((w.phase - Math.PI / 2) / Math.PI);
    if (w._stepK !== undefined && stepK !== w._stepK && (w.speed > 0.5 || (turn > 0.5 && moving > 0.12))) this.onStep?.(w.pos, w.speed);
    w._stepK = stepK;
    w.t = (w.t ?? 0) + dt;
    const ph = w.phase;
    // Turning: how fast the body's heading changes (smoothed), for leaning into turns.
    w._yawRate = (w._yawRate ?? 0) + (w._bodyVel - (w._yawRate ?? 0)) * Math.min(1, dt * 6);
    // Standing feet: planted, and stepping round when the body turns (or settling after a walk).
    const stood = w._stand;
    const plan = this._planFeet(dt, yaw, moving, rising);
    const setOff = stood && !plan && moving >= 0.12; // this frame, the walk takes the feet over
    w._flat = setOff ? 1 : Math.max(0, (w._flat ?? 0) - dt / 0.15);
    // (On a spring: the weight comes back off a foot as smoothly as it went onto it, even when a
    // step is cut short by setting off.)
    w._shift ??= { x: 0, z: 0, vx: 0, vz: 0 };
    for (const [axis, to] of [['x', plan?.shiftX ?? 0], ['z', plan?.shiftZ ?? 0]]) {
      const v = `v${axis}`, k = 16, off = w._shift[axis] - to;
      const c = w._shift[v] + k * off, e = Math.exp(-k * dt);
      w._shift[axis] = to + (off + c * dt) * e;
      w._shift[v] = (w._shift[v] - c * k * dt) * e;
    }
    // Standing still, the weight shifts slowly from foot to foot, and over the supporting foot
    // while the other steps. (Walking, the recorded hips do this.)
    const idle = 1 - moving;
    w._sway = (w._sway ?? 1) + ((plan?.step ? 0 : 1) - (w._sway ?? 1)) * Math.min(1, dt * 8);
    const side = Math.sin(w.t * 0.45) * 0.012 * idle * w._sway;
    this.root.position.set(w.pos.x + Math.cos(yaw) * side + w._shift.x, 0, w.pos.z - Math.sin(yaw) * side + w._shift.z);
    this.root.rotation.set(0, yaw, 0);
    // Lean into turns, more at speed (left turn = positive yaw rate = lean left).
    _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    const bank = THREE.MathUtils.clamp(-w._yawRate * w.speed * 0.025, -0.13 - 0.07 * (pace - jog), 0.13 + 0.07 * (pace - jog));
    this.root.rotateOnWorldAxis(_fwd, bank);
    this.root.updateMatrixWorld(true);

    if (!this.model) return;
    for (const [bone, pos, quat] of this._rest) {
      bone.position.copy(pos);
      bone.quaternion.copy(quat);
    }
    this.model.updateMatrixWorld(true);
    _axis.set(1, 0, 0).transformDirection(this.model.matrixWorld); // the character's left
    UP_W.set(0, 1, 0);
    if (!this.mocap) return;
    // The whole body, from the recorded idle, walk, jog and sprint (see MocapPose). Below, the feet are
    // fitted to the floor and a few reactions (turning, speeding up) are layered on top.
    // u = 0 is each leg's heel strike; the left heel lands at phase π/2, the right at 3π/2.
    const M = this.mocap;
    const uL = (((ph - Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1;
    const uR = (uL + 0.5) % 1;
    M.blend(uL, w.t + (this._seed ??= Math.random() * 100), reach, pace);
    this.drink?.overlay(M, dt);
    M.apply();

    if (this.legs) {
      const L = this.legs;
      _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      // Bending right over to reach a table (see Drink): at the hips, and the feet stay where they are.
      const hip = this.drink?.hip;
      if (hip) rotateBoneWorld(L.hips, _a.set(Math.cos(yaw), 0, -Math.sin(yaw)), hip);
      const end = M.stance(pace);
      const soles = this._soles;
      // A planted foot keeps the heading it landed with while the body turns over it (walking,
      // until it lets go; standing, until it steps), instead of swivelling on the floor.
      // A foot in the air swings ahead into the turn and lands pointing where the body will be
      // halfway through its time on the floor, so the body comes round over a foot that stays put.
      const onFloor = (end * Math.PI * 2) / Math.max(cadence, 3); // how long that is (s)
      const still = wrap(w.yaw - yaw); // how far there is to turn
      const coming = Math.sign(w._bodyVel) * Math.min(Math.abs(w._bodyVel) * onFloor, Math.max(0, still * Math.sign(w._bodyVel)) * 1.3);
      const ahead = (key) => {
        const u = key === 'l' ? uL : uR;
        if (w._locks?.[key] || moving < 0.12) return 0;
        const inside = coming > 0 === (key === 'l');
        const most = inside ? TURN.toeOut : TURN.toeIn;
        return THREE.MathUtils.clamp(coming * 0.55, -most, most) * (u < end ? 1 : THREE.MathUtils.smoothstep(u, end, end + 0.85 * (1 - end)));
      };
      const footYaw = (key) => {
        let fy = yaw + ahead(key);
        const lk = w._locks?.[key] ?? w._lifted?.[key];
        // (At most ~40° behind the body: past that the foot pivots on its pinned heel or ball.)
        // While it pivots, a foot pinned at the ball peels its heel (pinned at the heel, it lifts
        // its toes) rather than dragging the rest of the sole round on the floor.
        if (lk?.yaw !== undefined) {
          const raw = wrap(lk.yaw - yaw);
          const off = THREE.MathUtils.clamp(raw, -TURN.footLag, TURN.footLag);
          if (lk.frame !== w._frame) {
            lk.frame = w._frame;
            const pivoting = Math.abs(raw) > TURN.footLag - 0.02 && w._locks?.[key] === lk ? 1 : 0;
            lk.peel = (lk.peel ?? 0) + (pivoting - (lk.peel ?? 0)) * Math.min(1, dt * 14);
          }
          lk.yaw = yaw + off;
          fy += off * lk.hold;
        }
        return fy;
      };
      // Where a foot points in the end, standing feet included.
      const facing = (key) => {
        const fy = footYaw(key);
        const ov = plan?.feet[key];
        return ov ? fy + wrap(ov.yaw - fy) * plan.w : fy;
      };
      // Turn a foot to its heading: as recorded while walking, flat (or as the step has it) standing.
      const setFoot = (key) => {
        const foot = this.feet[key];
        const toe = this.toes[key];
        const lk = w._locks?.[key];
        const fy = footYaw(key);
        M.foot(key, _footQ).premultiply(_headQ.setFromAxisAngle(UP_W, fy));
        _toeQ.copy(_footQ).multiply(this._toeRest[key]);
        if (lk?.peel) _footQ.premultiply(_headQ.setFromAxisAngle(_footLeft.set(Math.cos(fy), 0, -Math.sin(fy)), lk.peel * lk.hold * (lk.mode === 'heel' ? -0.18 : 0.3)));
        // Pushing off, the heel lifts as far as the leg needs to reach (see `rise` in the foot locks).
        const rise = lk ? lk.rise : (w._lifted?.[key]?.rise ?? 0) * (w._lifted?.[key]?.hold ?? 0);
        if (rise > 1e-4) _footQ.premultiply(_headQ.setFromAxisAngle(_footLeft.set(Math.cos(fy), 0, -Math.sin(fy)), rise));
        if (w._flat > 0) {
          // Just set off: still flat on the floor, peeling up from there.
          M.restFoot(key, _standQ).premultiply(_headQ.setFromAxisAngle(UP_W, fy));
          const k = THREE.MathUtils.smoothstep(w._flat, 0, 1);
          _footQ.slerp(_standQ, k);
          _toeQ.slerp(_standQ.multiply(this._toeRest[key]), k);
        }
        const ov = plan?.feet[key];
        if (ov) {
          // Standing, the toes stay flat on the floor whenever the heel is up (pivots, steps).
          _headQ.setFromAxisAngle(UP_W, ov.yaw);
          _toeQ.slerp(M.restFoot(key, _standQ).premultiply(_headQ).multiply(this._toeRest[key]), plan.w);
          M.restFoot(key, _standQ).premultiply(_headQ);
          if (ov.pitch) _standQ.premultiply(_headQ.setFromAxisAngle(_footLeft.set(Math.cos(ov.yaw), 0, -Math.sin(ov.yaw)), ov.pitch));
          _footQ.slerp(_standQ, plan.w);
        }
        foot.parent.getWorldQuaternion(_pq).invert();
        foot.quaternion.copy(_pq.multiply(_footQ));
        toe.quaternion.copy(_footQ.invert().multiply(_toeQ));
        foot.updateMatrixWorld(true);
      };
      // Up and down with the ground underfoot (curbs, ramps).
      const under = Math.min(...['l', 'r'].map((key) => this.groundAt(this.feet[key].getWorldPosition(_a).x, _a.z)));
      w._ground = (w._ground ?? under) + (under - (w._ground ?? under)) * Math.min(1, dt * 12);
      this.root.position.y += w._ground;
      this.root.updateMatrixWorld(true);
      // Planted feet stay put. From heel strike to push-off the foot rolls over the floor like a
      // real one: first about the heel (toes coming down), then flat, then about the ball of the
      // foot as the heel lifts, toes flat. Whichever point is carrying the weight is pinned where
      // it touched down, and the leg bends and straightens to keep it there (two-bone IK), so the
      // feet never skate whatever the speed. The pin lets go smoothly just before the toe leaves.
      if (this.feet?.l && this.feet?.r) {
        const locks = (w._locks ??= {});
        const targets = {};
        // When a foot lets go it keeps the offset between where it was pinned and where the gait
        // has it (and its heading), and how fast that was changing: it leaves the floor from rest,
        // picking up the swing's speed over the first tenth of a second or two (the offset runs
        // down on a spring), instead of taking it on all at once, which snaps the knee.
        const lifted = (w._lifted ??= {});
        // Where the swinging foot is, swung ahead round the body with its heading, and going round
        // the foot on the floor rather than through it.
        const swung = (key, out) => {
          this.feet[key].getWorldPosition(out);
          const a = ahead(key);
          if (a) {
            const dx = out.x - w.pos.x, dz = out.z - w.pos.z, c = Math.cos(a), n = Math.sin(a);
            out.x = w.pos.x + c * dx + n * dz;
            out.z = w.pos.z - n * dx + c * dz;
          }
          const other = key === 'l' ? 'r' : 'l';
          if (turn > 0 && locks[other]?.at) {
            const side = key === 'l' ? 1 : -1;
            const lx = Math.cos(yaw) * side, lz = -Math.sin(yaw) * side; // out to this foot's side
            const ball = (k, fy, axis) => (axis === 'x' ? Math.cos(fy) * this._ballOff[k].x + Math.sin(fy) * this._ballOff[k].z : Math.cos(fy) * this._ballOff[k].z - Math.sin(fy) * this._ballOff[k].x);
            let push = 0;
            for (const front of [0, 1]) {
              const dx = out.x - locks[other].at.x + front * (ball(key, footYaw(key), 'x') - ball(other, locks[other].yaw, 'x'));
              const dz = out.z - locks[other].at.z + front * (ball(key, footYaw(key), 'z') - ball(other, locks[other].yaw, 'z'));
              const along = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (0.34 * s);
              const room = TURN.apart * s * Math.sqrt(Math.max(0, 1 - along * along));
              push = Math.max(push, room - (dx * lx + dz * lz));
            }
            out.x += lx * push * turn;
            out.z += lz * push * turn;
          }
          return out;
        };
        // Setting off from standing: carry on from exactly where each foot was. The one that swings
        // first leaves from there; the other is pinned there.
        if (setOff && w._ankles) {
          for (const key of ['l', 'r']) {
            const was = w._ankles[key];
            const off = new THREE.Vector3().subVectors(was.at, this.feet[key].getWorldPosition(_a));
            const u = key === 'l' ? uL : uR;
            lifted[key] = { off, vel: new THREE.Vector3(), yaw: was.yaw, hold: 1, t: 0 };
            locks[key] = null;
            if (u >= end || !soles) continue;
            locks[key] = { yaw: was.yaw, mode: 'heel', hold: 1 };
            lifted[key] = null;
            setFoot(key);
            this.feet[key].getWorldPosition(_a);
            this.feet[key].localToWorld(_b.copy(soles[key].heel));
            locks[key].x = was.at.x + _b.x - _a.x;
            locks[key].z = was.at.z + _b.z - _a.z;
          }
        }
        const legsOf = { l: [L.lUp, L.lLow], r: [L.rUp, L.rLow] };
        // Whether a foot pinned by its heel is behind the body and further than the leg reaches
        // (setting off, say, or a step cut short): time for its heel to come up.
        const leftBehind = (key, lk) => {
          const foot = this.feet[key];
          foot.getWorldPosition(_ikP);
          foot.localToWorld(_ikK.copy(soles[key].heel));
          legsOf[key][0].getWorldPosition(_ikH);
          const dx = lk.x + _ikP.x - _ikK.x - _ikH.x, dz = lk.z + _ikP.z - _ikK.z - _ikH.z;
          if (dx * Math.sin(yaw) + dz * Math.cos(yaw) > -0.05 * s) return false;
          return Math.hypot(dx, this.groundAt(lk.x, lk.z) + soles[key].floor + _ikP.y - _ikK.y - _ikH.y, dz) > M.straight[key] * PUSH.reach;
        };
        const aim = (key, u) => {
          if (u >= end || moving < 0.12) {
            const lk = locks[key];
            if (lk?.off && moving >= 0.12) lifted[key] = { off: lk.off.clone(), vel: (lk.vel ?? _a.set(0, 0, 0)).clone().clampLength(0, 8), yaw: footYaw(key), hold: 1, rise: lk.rise ?? 0, t: 0 };
            locks[key] = null;
            const lf = lifted[key];
            if (lf) {
              if (u >= end && moving >= 0.12) {
                const k = LIFT_OFF, e = Math.exp(-k * dt);
                for (const axis of ['x', 'y', 'z']) {
                  const c = lf.vel[axis] + k * lf.off[axis];
                  lf.off[axis] = (lf.off[axis] + c * dt) * e;
                  lf.vel[axis] = (lf.vel[axis] - c * k * dt) * e;
                }
                lf.t += dt;
                lf.hold = (1 + k * lf.t) * Math.exp(-k * lf.t);
              } else lf.hold = 0;
              if (lf.hold < 0.01) lifted[key] = null;
            }
            // Coming in to land: the foot is brought down onto the floor over the end of its swing,
            // so the heel is there as it's pinned rather than being snapped down to it (a stomp).
            // (The recordings have it a little above: the hips ride higher on these straighter legs.)
            const land = soles && u >= end && moving >= 0.12 ? THREE.MathUtils.smoothstep((u - end) / (1 - end), LAND, 1) : 0;
            if (!lifted[key] && !ahead(key) && !turn && !land) return;
            setFoot(key);
            swung(key, _pin[key]);
            if (lifted[key]) _pin[key].add(lf.off);
            if (land) {
              const foot = this.feet[key];
              foot.getWorldPosition(_a);
              let gap = Infinity;
              for (const part of ['heel', 'ball']) {
                foot.localToWorld(_b.copy(soles[key][part])).add(_pin[key]).sub(_a);
                gap = Math.min(gap, _b.y - this.groundAt(_b.x, _b.z) - soles[key].floor);
              }
              if (gap > 0) _pin[key].y -= gap * land;
            }
            return void (targets[key] = _pin[key]);
          }
          lifted[key] = null;
          // (The heel's extra lift is worked out afresh from the foot as recorded: see below.)
          const risen = locks[key]?.rise ?? 0;
          if (locks[key]) {
            locks[key].hold = 1;
            locks[key].rise = 0;
          }
          const foot = this.feet[key];
          const heelUp = M.heelUp(key);
          setFoot(key);
          foot.getWorldPosition(_a);
          if (!soles) {
            const lk = (locks[key] ??= { x: _a.x, z: _a.z });
            targets[key] = _pin[key].set(lk.x, _a.y, lk.z);
            return void (lk.off ??= new THREE.Vector3()).subVectors(targets[key], _a);
          }
          const sl = soles[key];
          let lk = locks[key];
          if (!lk) {
            const mode = heelUp ? 'ball' : 'heel';
            foot.localToWorld(_b.copy(sl[mode])).add(swung(key, _ikP).sub(_a));
            lk = locks[key] = { x: _b.x, z: _b.z, mode, yaw: footYaw(key), hold: 1 };
          } else if (lk.mode === 'heel' && (heelUp || (lk.peel > 0.05 && u > 0.1) || leftBehind(key, lk))) {
            // The heel starts to lift (or the foot to pivot, which it does on its ball, or the body
            // has gone on further than the leg reaches): hand the pin over to the ball of the (flat) foot.
            foot.localToWorld(_b.copy(sl.ball));
            foot.localToWorld(_ikP.copy(sl.heel));
            lk.x += _b.x - _ikP.x;
            lk.z += _b.z - _ikP.z;
            lk.mode = 'ball';
          }
          // Ankle = pinned contact point + (ankle − contact point) for the foot at this angle.
          foot.localToWorld(_b.copy(sl[lk.mode]));
          const floorY = this.groundAt(lk.x, lk.z) + sl.floor;
          // Pushing off, a leg at full stretch gets its extra reach the way a real one does: the heel
          // lifts further, rolling the foot over its ball, which brings the ankle up and forward
          // toward the hip. The knee meanwhile stays as bent as it was recorded, give or take what
          // it was out by when the foot came up onto its ball (`slack`)…
          let rise = 0, away = null, reach = 0;
          if (lk.mode === 'ball') {
            legsOf[key][0].getWorldPosition(_ikH);
            const most = M.straight[key] * PUSH.reach;
            const fy = footYaw(key);
            // (the ankle from the ball: `ay` up, `az` along the foot, `ax` across it)
            const dx = _a.x - _b.x, dz = _a.z - _b.z, ay = _a.y - _b.y;
            const az = dx * Math.sin(fy) + dz * Math.cos(fy), ax = dx * Math.cos(fy) - dz * Math.sin(fy);
            away = (e) => {
              const c = Math.cos(e), n = Math.sin(e);
              const z = ay * n + az * c;
              return Math.hypot(lk.x + ax * Math.cos(fy) + z * Math.sin(fy) - _ikH.x, floorY + ay * c - az * n - _ikH.y, lk.z - ax * Math.sin(fy) + z * Math.cos(fy) - _ikH.z);
            };
            const recorded = _ikH.distanceTo(_a);
            if (lk.slack === undefined) {
              lk.slack = Math.max(0, Math.min(away(0), most) - recorded);
              lk.from = u;
            }
            // (…which it makes up by the time it lets go, so the knee is already giving as it does.)
            reach = Math.min(recorded + lk.slack * (1 - THREE.MathUtils.smoothstep(u, lk.from, end)), most);
            if (away(0) > reach) {
              // (Up to where the ankle is right over the ball: past that it only comes down again.)
              let lo = 0, hi = THREE.MathUtils.clamp(1.4 - Math.atan2(ay, -az), 0, PUSH.most);
              if (away(hi) > reach) lo = hi;
              else for (let i = 0; i < 10; i++) away((lo + hi) / 2) > reach ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
              rise = hi;
            }
          }
          // (No faster than a heel really comes up or goes down, so it can't pop.)
          lk.rise = risen + THREE.MathUtils.clamp(rise - risen, -PUSH.rate * dt, PUSH.rate * dt);
          if (lk.rise > 1e-4) {
            setFoot(key);
            foot.localToWorld(_b.copy(sl[lk.mode]));
          }
          targets[key] = _pin[key].set(lk.x + _a.x - _b.x, floorY + _a.y - _b.y, lk.z + _a.z - _b.z);
          // A leg still short of its spot, the heel as high as it goes, leaves the floor: that's
          // the toes coming off at the end of the step. (It doesn't pull the hips down after it.)
          if (away) {
            const d = away(lk.rise);
            if (d > reach) targets[key].sub(_ikH).multiplyScalar(reach / d).add(_ikH);
          }
          (lk.off ??= new THREE.Vector3()).subVectors(targets[key], _a);
          // Turning sharply, the body can leave a planted foot far behind: past a point it slips
          // along after it, rather than stretching the leg or dragging the hips down.
          const far = Math.hypot(lk.off.x, lk.off.z);
          if (far > TURN.slip * s) {
            const k = 1 - (TURN.slip * s) / far;
            for (const axis of ['x', 'z']) {
              lk[axis] -= lk.off[axis] * k;
              targets[key][axis] -= lk.off[axis] * k;
              lk.off[axis] *= 1 - k;
            }
          }
          // (How fast the foot as recorded is leaving the pinned one: see `lifted`.)
          lk.vel ??= new THREE.Vector3();
          if (lk.was) lk.vel.subVectors(lk.off, lk.was).divideScalar(Math.max(dt, 1e-3));
          (lk.was ??= new THREE.Vector3()).copy(lk.off);
          (lk.at ??= new THREE.Vector3()).copy(targets[key]);
          w._strain = Math.max(w._strain, far / (TURN.slip * s), Math.abs(wrap(lk.yaw - yaw)) / TURN.footLag);
        };
        aim('l', uL);
        aim('r', uR);
        // Standing: the feet go where _planFeet has planted them (or along a step), blending in
        // as the walk winds down.
        if (plan) {
          for (const key of ['l', 'r']) {
            const ov = plan.feet[key];
            if (!ov) continue;
            setFoot(key);
            const planted = !!locks[key];
            const ww = planted ? plan.w : plan.w ** 2;
            // Where the ankle goes: the ball of the foot stays on its spot on the floor (so a heel
            // peeling up or a pivot rolls over the ball), lifted by however far the foot is in the air.
            const bo = this._ballOff[key];
            const c = Math.cos(ov.yaw), n = Math.sin(ov.yaw);
            const ballX = ov.x + c * bo.x + n * bo.z;
            const ballZ = ov.z - n * bo.x + c * bo.z;
            if (soles) {
              this.feet[key].getWorldPosition(_ikH);
              this.feet[key].localToWorld(_ikK.copy(soles[key].ball));
              _ikT.set(ballX + _ikH.x - _ikK.x, this.groundAt(ballX, ballZ) + soles[key].floor + _ikH.y - _ikK.y + ov.lift, ballZ + _ikH.z - _ikK.z);
            } else _ikT.set(ov.x, this.groundAt(ov.x, ov.z) + this._ankleRestY + ov.lift, ov.z);
            // A foot the gait has in the air lets go of its plant sooner, and lifts as it goes.
            if (!planted) _ikT.y += 0.04 * s * Math.sin(Math.PI * (1 - ww)) * (1 - plan.w);
            const from = planted ? _b.copy(targets[key]) : this.feet[key].getWorldPosition(_b);
            targets[key] = _pin[key].copy(from).lerp(_ikT, ww);
          }
        }
        // A planted foot out of the leg's reach (long strides, the heel up at push-off): sink
        // the hips just enough that it reaches, rather than leaving the foot hovering.
        let drop = 0;
        for (const key in targets) {
          legsOf[key][0].getWorldPosition(_a);
          const reach = M.straight[key];
          const t = targets[key];
          const h2 = (t.x - _a.x) ** 2 + (t.z - _a.z) ** 2;
          if (h2 < reach * reach) drop = Math.max(drop, _a.y - t.y - Math.sqrt(reach * reach - h2));
        }
        // (That goes for a swinging foot coming in to land too, so the hips are already down for it.)
        // On a spring, so the hips never jolt: down quickly, back up more slowly.
        drop = Math.min(drop, 0.09 * s);
        // (And the knees give for a hand reaching down.)
        drop += this.drink?.dip ?? 0;
        w._sink ??= drop;
        const kSink = drop > w._sink ? 500 : 120;
        w._sinkVel = (w._sinkVel ?? 0) + ((drop - w._sink) * kSink - 2 * Math.sqrt(kSink) * (w._sinkVel ?? 0)) * Math.min(dt, 0.02);
        w._sink += w._sinkVel * Math.min(dt, 0.02);
        if (w._sink > 0) {
          this.root.position.y -= w._sink;
          this.root.updateMatrixWorld(true);
        }
        // The IK foot solver. Each foot has a world-space ankle target (from its pinned contact
        // point, its standing plant or step, or the gait for a swinging foot), and is solved:
        //  1. two-bone IK, thigh and shin, with the knee bending the way it was recorded, turned
        //     partway toward where the foot faces (a turned-out foot turns its knee);
        //  2. ankle alignment: the foot is set to its own world heading and pitch, sole level across;
        //  3. ground correction: no heel or ball goes below the ground under it (with a little
        //     clearance mid-swing, so slow steps don't scuff), and the leg is solved again;
        //  4. the toes bend up to lie on the floor when the heel lifts, and spring back once off it.
        const kneeDir = (key) => {
          const m = wrap(facing(key) - yaw) * 0.6;
          return M.knee(key, _knee).applyAxisAngle(UP_W, yaw + m);
        };
        const footIK = (key, target) => {
          const [up, low] = legsOf[key];
          const foot = this.feet[key];
          const u = key === 'l' ? uL : uR;
          // Never past straight: these knees bend backwards if asked to (the bones of a straight
          // leg aren't in line), so a foot the hips haven't yet sunk to comes off its spot instead.
          const far = up.getWorldPosition(_ikH).distanceTo(target);
          if (far > M.straight[key]) target.sub(_ikH).multiplyScalar(M.straight[key] / far).add(_ikH);
          solveLeg(up, low, foot, target, kneeDir(key));
          setFoot(key);
          if (!soles) return;
          const sl = soles[key];
          const planted = !!locks[key] || (plan?.feet[key] && plan.w > 0.5);
          const swing = (u - end) / (1 - end);
          const high = Math.max(0.02, TURN.lift * turn) * Math.sin(Math.PI * swing) + 0.03 * jog * THREE.MathUtils.smoothstep(swing, 0, 0.1) * (1 - THREE.MathUtils.smoothstep(swing, 0.6, 0.9));
          // (The clearance comes in over the start of the swing and goes again as the foot lands: all
          // at once, those few millimetres snap a nearly straight knee.)
          const clear = planted || u < end ? 0 : (0.008 * THREE.MathUtils.smoothstep(swing, 0, 0.25) * (1 - THREE.MathUtils.smoothstep(swing, LAND, 1)) + high) * s * Math.min(1, moving * 4);
          const under = (bone, pt) => {
            bone.localToWorld(_gc.copy(pt));
            return this.groundAt(_gc.x, _gc.z) + sl.floor + clear - _gc.y;
          };
          const raise = Math.max(under(foot, sl.heel), under(foot, sl.ball));
          if (raise > 0.001) {
            solveLeg(up, low, foot, foot.getWorldPosition(_b).setY(_b.y + raise), kneeDir(key));
            setFoot(key);
          }
          const toe = this.toes[key];
          toe.getWorldPosition(_b);
          toe.localToWorld(_gc.copy(sl.tip));
          const len = _b.distanceTo(_gc);
          if (len < 1e-3) return;
          const slope = (y) => Math.asin(THREE.MathUtils.clamp((y - _b.y) / len, -1, 1));
          const flat = slope(this.groundAt(_gc.x, _gc.z) + sl.floor + clear) - slope(_gc.y);
          const bends = (w._toeBend ??= { l: 0, r: 0 });
          bends[key] = THREE.MathUtils.clamp(Math.max(flat, bends[key] * Math.exp(-dt * 16)), 0, 1.1);
          const fy = footYaw(key);
          if (bends[key] > 0.002) rotateBoneWorld(toe, _footLeft.set(Math.cos(fy), 0, -Math.sin(fy)), -bends[key]);
          // Pushing off hard, toes only bend so far: the foot rolls up over their tips.
          const deep = under(toe, sl.tip);
          if (deep > 0.001) {
            _tipQ.copy(toe.quaternion);
            solveLeg(up, low, foot, foot.getWorldPosition(_b).setY(_b.y + deep), kneeDir(key));
            setFoot(key);
            toe.quaternion.copy(_tipQ);
            toe.updateMatrixWorld(true);
          }
        };
        const ankles = (w._ankles ??= { l: { at: new THREE.Vector3() }, r: { at: new THREE.Vector3() } });
        for (const key of ['l', 'r']) {
          footIK(key, targets[key] ?? this.feet[key].getWorldPosition(_pin[key]));
          this.feet[key].getWorldPosition(ankles[key].at);
          ankles[key].yaw = facing(key);
        }
      }
      // Leaning into speeding up, and back when stopping.
      if (this.bones) rotateBoneWorld(this.bones.spine, _axis, THREE.MathUtils.clamp(w._acc * 0.03, -0.14, 0.1));
      // Turning is layered through the body: the head and eyes lead (see _updateFace), the chest
      // and spine follow them round, and the hips (the root) come last. While stepping round in
      // place the pelvis winds up a touch against the turn. The twist builds and unwinds on a
      // spring: a change of direction comes all at once, a body doesn't.
      const lead = THREE.MathUtils.clamp(wrap(w.yaw - yaw), -1.1, 1.1);
      const twist = lead * TURN.chest - (plan?.step ? w._bodyVel * 0.03 : 0);
      w._twist ??= 0;
      w._twistVel = (w._twistVel ?? 0) + ((twist - w._twist) * TURN.kChest - 2 * Math.sqrt(TURN.kChest) * (w._twistVel ?? 0)) * Math.min(dt, 0.03);
      w._twist += w._twistVel * Math.min(dt, 0.03);
      if (this.bones) rotateBoneWorld(this.bones.spine, UP_W, w._twist * 0.5);
      if (this.chest) rotateBoneWorld(this.chest, UP_W, w._twist * 0.5);
      // The head stays upright as the body banks.
      if (this.head) rotateBoneWorld(this.head, _fwd, -bank * 0.6);
    }

    if (this.bones) {
      const b = this.bones;
      _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      const burn = this._burn ? this._burnPose(dt, s) : null;
      if (burn) {
        // Elbows point down and out while the hands are up by the chest and face.
        this._ikTarget.copy(_burnL).multiplyScalar(s).applyMatrix4(this.root.matrixWorld);
        solveLeg(b.leftArm, b.leftForeArm, b.leftHand, this._ikTarget, _a.set(0, -1, 0).addScaledVector(_fwd, -0.4).addScaledVector(_axis, 0.5));
        this._ikTarget.copy(_burnR).multiplyScalar(s).applyMatrix4(this.root.matrixWorld);
        solveLeg(b.rightArm, b.rightForeArm, b.rightHand, this._ikTarget, _a.set(0, -1, 0).addScaledVector(_fwd, -0.4).addScaledVector(_axis, -0.5));
        rotateBoneWorld(b.rightHand, _axis, burn.flap);
      }
    }
  }

  /**
   * Touch the fire at world point `at` (the flame's edge): reach, burn, yank, shake it out,
   * blow on it. Walking only; the caller holds the body still meanwhile. Returns its length (s).
   */
  touchFire(at) {
    if (!this.walk) return 0;
    this._burn = { t: 0, at: at.clone(), screamed: false };
    this.lookAt(at, BURN.touch + 0.1);
    return BURN.end;
  }

  get burning() {
    return !!this._burn;
  }

  /**
   * One frame of the burn: leans the spine and leaves the hand targets (body space, unscaled:
   * +x the character's left, +z forward) in _burnL / _burnR. Returns { flap }, or null when done.
   */
  _burnPose(dt, s) {
    const B = this._burn;
    const t = (B.t += dt);
    if (t >= BURN.end) {
      this._burn = null;
      return null;
    }
    // The flame in body space, and how far the right hand can get toward it from the shoulder.
    const flame = this.root.worldToLocal(_burnF.copy(B.at)).divideScalar(s);
    const shoulder = _burnW.set(-0.18, 1.4, 0.02);
    const toward = flame.sub(shoulder);
    toward.setLength(Math.min(toward.length(), 0.72));
    const touch = toward.clone().add(shoulder);
    const near = toward.clone().multiplyScalar(0.72).add(shoulder);
    const rest = { r: [-0.21, 0.86, 0.03], l: [0.21, 0.86, 0.03] };
    const shakeAt = [-0.1, 1.14, 0.3];
    const mouth = [-0.03, 1.47, 0.2];
    // Keys: time, right hand, left hand (null: holds the right wrist), spine lean (+ = back).
    const keys = [
      [0, rest.r, rest.l, 0],
      [BURN.touch - 0.2, near.toArray(), rest.l, -0.42],
      [BURN.touch, touch.toArray(), [0.24, 0.9, 0.05], -0.5],
      [BURN.yank, [-0.15, 1.3, 0.1], [0.26, 1.0, 0.02], 0.2],
      [BURN.shake[0], shakeAt, null, 0.08],
      [BURN.shake[1], shakeAt, null, 0.04],
      [BURN.blow, mouth, null, -0.04],
      [BURN.end - 0.65, mouth, null, -0.04],
      [BURN.end, rest.r, rest.l, 0],
    ];
    let i = 0;
    while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
    const [t0, r0, l0, lean0] = keys[i];
    const [t1, r1, l1, lean1] = keys[i + 1];
    const k = THREE.MathUtils.smoothstep(t, t0, t1);
    _burnR.fromArray(r0).lerp(_burnW.fromArray(r1), k);
    // Shaking it out: fast up-down flicks with a floppy wrist, fading in and out.
    const [s0, s1] = BURN.shake;
    const e = t > s0 && t < s1 ? Math.sqrt(Math.sin((Math.PI * (t - s0)) / (s1 - s0))) : 0;
    _burnR.y += Math.sin(t * 40) * 0.06 * e;
    _burnR.x += Math.sin(t * 20 + 0.7) * 0.025 * e;
    // The left hand goes to the right wrist when its key says null.
    const grab = (l) => (l ? _burnW.fromArray(l) : _burnW.copy(_burnR).add(_burnF.set(0.08, -0.06, -0.01)));
    _burnL.copy(grab(l0));
    _burnL.lerp(grab(l1), k);
    const lean = THREE.MathUtils.lerp(lean0, lean1, k);
    if (this.bones) {
      _axis.set(1, 0, 0).transformDirection(this.model.matrixWorld);
      rotateBoneWorld(this.bones.spine, _axis, lean);
    }
    // Eyes on the hand once it's hurt; the mouth opens for the scream.
    if (t > BURN.touch && !B.screamed) {
      B.screamed = true;
      this.openJaw(1, 1.0);
    }
    if (t > BURN.yank && t < BURN.end - 0.5) this.lookAt(_burnW.copy(_burnR).multiplyScalar(s).applyMatrix4(this.root.matrixWorld), 0.3);
    if (t > BURN.blow && t < BURN.end - 0.6) this.openJaw(0.35, 0.15);
    return { flap: Math.sin(t * 40 + 1.2) * 0.7 * e };
  }

  /**
   * Root solver: ease the body's yaw toward the root target (a point TURN.lead m ahead along
   * walk.yaw) on a critically damped spring, with angular speed and acceleration limits.
   * Standing, turns under TURN.start are left to the head and chest, and the hips can't twist
   * more than TURN.twist past the planted feet: the steps have to catch up. Returns the yaw.
   */
  _solveRoot(dt) {
    const w = this.walk;
    const clamp = THREE.MathUtils.clamp;
    const lerp = THREE.MathUtils.lerp;
    // Fresh start, or a teleport (sitting down, the arcade, chess): face the target at once.
    const jumped = w._lastPos && Math.hypot(w.pos.x - w._lastPos.x, w.pos.z - w._lastPos.z) > 0.6;
    if (w._body === undefined || jumped) {
      w._body = w.yaw;
      w._bodyVel = 0;
      w._turning = false;
      w._stand = null;
    }
    (w._lastPos ??= new THREE.Vector3()).copy(w.pos);
    const lead = TURN.lead * (this.def.height / 1.78);
    (w.rootTarget ??= new THREE.Vector3()).set(w.pos.x + Math.sin(w.yaw) * lead, 0, w.pos.z + Math.cos(w.yaw) * lead);
    const err = wrap(Math.atan2(w.rootTarget.x - w.pos.x, w.rootTarget.z - w.pos.z) - w._body);
    const moving = w._env ?? 0;
    const pace = paceAt(w.speed);
    // Walking, the body always follows. Standing, it commits once the target is far enough
    // round, then finishes the turn.
    if (moving > 0.3 || Math.abs(err) > TURN.start || w._toSit) w._turning = true;
    else if (Math.abs(err) < 0.03 && Math.abs(w._bodyVel) < 0.2) w._turning = false;
    const goal = w._turning ? err : 0;
    const brisk = w._toSit ? SEAT.brisk : 1;
    const k = lerp(TURN.kStand * brisk, TURN.kWalk, moving);
    const maxV = lerp(TURN.vStand * brisk, TURN.vWalk, moving) + (TURN.vJog - TURN.vWalk) * Math.min(1, pace) + (TURN.vSprint - TURN.vJog) * Math.max(0, pace - 1);
    const maxA = lerp(TURN.aStand * brisk, TURN.aWalk, moving);
    const acc = clamp(k * goal - 2 * Math.sqrt(k) * w._bodyVel, -maxA, maxA);
    w._bodyVel = clamp(w._bodyVel + acc * dt, -maxV, maxV);
    let next = w._body + w._bodyVel * dt;
    // Planted feet hold the hips back: past TURN.twist from where the feet point, wait for a step.
    const st = w._stand;
    if (st?.l && st?.r && moving < 0.3) {
      const feet = Math.atan2(Math.sin(st.l.yaw) + Math.sin(st.r.yaw), Math.cos(st.l.yaw) + Math.cos(st.r.yaw));
      const off = wrap(next - feet);
      if (Math.abs(off) > TURN.twist) {
        next += (Math.sign(off) * TURN.twist - off) * Math.min(1, dt * 20);
        w._bodyVel *= Math.max(0, 1 - dt * 10);
      }
    }
    w._body = wrap(next);
    return w._body;
  }

  /**
   * Standing feet. Each foot is planted (ankle x/z and heading, world) and stays put while the
   * body turns over it. When a foot is too far from where it would stand under the body (moved
   * more than ~7 cm or turned more than ~25°), it steps there: heel peels up, the foot lifts and
   * swings round, and plants flat, aiming a little ahead of the body so a big turn takes 2–3
   * steps. The inside foot leads. Past TURN.pivot the first step is a pivot: the supporting
   * foot spins on its ball, heel up, as the other foot swings round. The body shifts its weight
   * over the supporting foot while the other is in the air.
   * Returns null while walking, else { w: blend weight, feet: { l, r }, step, shiftX, shiftZ }.
   */
  _planFeet(dt, yaw, moving, rising) {
    const w = this.walk;
    const homeL = this._ankleHome;
    // Coming to a stop, the standing feet fade in. Setting off, they hold until the walk takes over.
    const sw = rising ? (moving < 0.12 ? 1 : 0) : 1 - THREE.MathUtils.smoothstep(moving, 0.08, 0.22);
    if (!this.model || !homeL?.l || !homeL?.r || sw <= 0) return void (w._stand = null);
    const s = this.def.height / 1.78;
    const home = (key, hy, out) => {
      const h = homeL[key];
      const c = Math.cos(hy), n = Math.sin(hy);
      out.x = w.pos.x + c * h.x + n * h.z;
      out.z = w.pos.z - n * h.x + c * h.z;
      out.yaw = hy;
      return out;
    };
    let st = w._stand;
    if (!st) {
      // Start from where the feet are now (the end of a walk, say), not where they ought to be.
      st = w._stand = { l: null, r: null, step: null, last: null, count: 0 };
      for (const key of ['l', 'r']) {
        const foot = this.feet[key];
        foot.getWorldPosition(_fp);
        const known = Math.hypot(_fp.x - w.pos.x, _fp.z - w.pos.z) < 0.6;
        st[key] = known ? { x: _fp.x, z: _fp.z, yaw } : home(key, yaw, {});
      }
    }
    const err = wrap(w.yaw - yaw);
    // Steps aim where the body is about to face, up to ~35° beyond where it faces now.
    const aimYaw = yaw + (w._turning ? THREE.MathUtils.clamp(err, -0.6, 0.6) : 0);
    const h = { l: home('l', aimYaw, {}), r: home('r', aimYaw, {}) };
    // (No new steps once they're setting off: the walk takes over the feet.)
    if (!st.step && sw > 0.5 && w.speed < 0.3) {
      const score = (key) => Math.hypot(st[key].x - h[key].x, st[key].z - h[key].z) / (0.07 * s) + Math.abs(wrap(h[key].yaw - st[key].yaw)) / 0.42;
      const sl = score('l');
      const sr = score('r');
      if (Math.max(sl, sr) > 1) {
        // The foot on the inside of the turn goes first (left turn: left foot), then alternate.
        const inside = err > 0 ? 'l' : 'r';
        let key = sl > sr + 0.4 ? 'l' : sr > sl + 0.4 ? 'r' : w._turning && st.count === 0 ? inside : sl >= sr ? 'l' : 'r';
        const other = key === 'l' ? 'r' : 'l';
        if (st.last === key && (key === 'l' ? sr : sl) > 0.5) key = other;
        const turnLeft = Math.abs(wrap(w.yaw - st[key].yaw));
        st.step = {
          key,
          t: 0,
          dur: (0.3 + 0.08 * Math.min(1, turnLeft / 1.5)) / (w._toSit ? SEAT.brisk : 1),
          from: { ...st[key] },
          pivot: st.count === 0 && Math.abs(err) > TURN.pivot,
          pivotFrom: st[key === 'l' ? 'r' : 'l'].yaw,
        };
      } else if (!w._turning) st.count = 0;
    }
    const feet = { l: { ...st.l, lift: 0, pitch: 0 }, r: { ...st.r, lift: 0, pitch: 0 } };
    let shiftX = 0;
    let shiftZ = 0;
    const step = st.step;
    if (step) {
      step.t = Math.min(1, step.t + dt / step.dur);
      const u = step.t;
      // The heel peels up about the ball first (the ball stays put), then the foot lifts clear,
      // swings round and lands flat.
      const k = THREE.MathUtils.smootherstep(u, 0.2, 0.82);
      // Track where the body is turning to until the foot comes down, then commit to the spot.
      if (u < 0.7 || !step.to) step.to = { ...h[step.key] };
      const to = step.to;
      const f = feet[step.key];
      f.x = step.from.x + (to.x - step.from.x) * k;
      f.z = step.from.z + (to.z - step.from.z) * k;
      f.yaw = step.from.yaw + wrap(to.yaw - step.from.yaw) * k;
      f.pitch = 0.32 * Math.sin(Math.PI * Math.min(1, u / 0.5)) * (1 - THREE.MathUtils.smoothstep(u, 0.4, 0.75));
      const air = THREE.MathUtils.clamp((u - 0.15) / 0.8, 0, 1); // in the air a little past the swing: lands, then settles
      f.lift = 0.05 * s * Math.sin(Math.PI * air) ** 1.2;
      // The supporting foot: a pivot step spins it on its ball (heel up) toward the new heading.
      const supKey = step.key === 'l' ? 'r' : 'l';
      const sup = st[supKey];
      if (step.pivot) {
        const want = step.pivotFrom + THREE.MathUtils.clamp(wrap(aimYaw - step.pivotFrom), -0.9, 0.9) * THREE.MathUtils.smoothstep(u, 0.05, 0.85);
        const bo = this._ballOff[supKey];
        const rot = (a, out) => {
          const c = Math.cos(a), n = Math.sin(a);
          out.x = c * bo.x + n * bo.z;
          out.z = -n * bo.x + c * bo.z;
          return out;
        };
        // Keep the ball where it is: ankle = ball − (ball offset at the new heading).
        const o0 = rot(sup.yaw, {});
        const o1 = rot(want, {});
        sup.x += o0.x - o1.x;
        sup.z += o0.z - o1.z;
        sup.yaw = want;
        const heel = 0.2 * Math.sin(Math.PI * u);
        feet[supKey] = { ...sup, lift: 0, pitch: heel };
      }
      // Weight over the supporting foot while the other is up.
      const lean = 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15));
      shiftX = (sup.x - w.pos.x) * lean;
      shiftZ = (sup.z - w.pos.z) * lean;
      if (u >= 1) {
        st[step.key] = { x: to.x, z: to.z, yaw: to.yaw };
        st.last = step.key;
        st.count++;
        st.step = null;
      }
    }
    return { w: sw, feet, step, shiftX: shiftX * sw, shiftZ: shiftZ * sw };
  }

  /**
   * Where you stand to sit down, coming from (or getting up to) `spot`. In front of the seat
   * (`room`), it's where your feet rest once seated, so they stay put as the hips go back and
   * down. From beside or behind, where something may be in front, you squeeze in closer.
   */
  _seatFront(st, spot) {
    if (st.front) return { ...st.front, room: true }; // worked out on the way here (Seats)
    const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
    const dx = spot.x - st.x, dz = spot.z - st.z;
    const room = dx * fx + dz * fz > 0.3 && Math.abs(dx * fz - dz * fx) < 0.4;
    const out = room ? SEAT.out * (this.def.height / 1.78) : 0.2;
    return { x: st.x + fx * out, z: st.z + fz * out, room };
  }

  /** Where sitting down or standing up goes through, and how long it takes (getting round a chair takes longer). */
  _seatPath(st, spot, base) {
    const front = this._seatFront(st, spot);
    const far = Math.hypot(spot.x - front.x, spot.z - front.z);
    const move = THREE.MathUtils.clamp(far / SEAT.pace, 0.35 * base, 0.8);
    const dur = 0.65 * base + move;
    return { front, dur, split: move / dur };
  }

  /**
   * Seated at a table: walk.sit = { y: seat height, table: { x, z, top } }.
   * Thighs forward, shins down, hands resting on the table; walk.reach = { point, t }
   * sends the racket hand to a point for t seconds (e.g. moving a chess piece).
   */
  _updateSit(dt) {
    const w = this.walk;
    const anim = this._seatAnim;
    const st = anim.st;
    anim.t += dt;
    const D = Math.PI / 180;
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const smooth = (v) => v * v * (3 - 2 * v);
    // k: 0 standing → 1 seated. Sitting runs it forward, standing up runs it backward.
    const lin = clamp01(anim.t / anim.dur);
    let k = anim.mode === 'sit' ? lin : 1 - lin;
    k = anim.k = k < anim.split ? (0.35 * k) / anim.split : 0.35 + (0.65 * (k - anim.split)) / (1 - anim.split);
    // Path: the standing spot → just in front of the seat (turning to face away from the
    // chair) → back and down onto the seat. Standing up ends wherever walk.pos now is.
    const { x: frontX, z: frontZ, room } = anim.front;
    const end = (anim.end = anim.mode === 'sit' ? anim.from : { x: room ? frontX : w.pos.x, z: room ? frontZ : w.pos.z, yaw: w.yaw });
    // Lowering happens in the second half; standing up rises a little quicker (a push-off).
    const down = smooth(clamp01((k - 0.35) / 0.6));
    let x, z, yaw;
    if (k < 0.35) {
      const u = smooth(k / 0.35);
      x = end.x + (frontX - end.x) * u;
      z = end.z + (frontZ - end.z) * u;
      const dy = Math.atan2(Math.sin(st.yaw - end.yaw), Math.cos(st.yaw - end.yaw));
      yaw = end.yaw + dy * u;
    } else {
      x = frontX + (st.x - frontX) * down;
      z = frontZ + (st.z - frontZ) * down;
      yaw = st.yaw;
    }
    const bump = Math.sin(Math.PI * clamp01((k - 0.25) / 0.75)); // most bent / leaning mid-way
    const hipsY = this._hipsRestY ?? 0.95 * (this.def.height / 1.78);
    this.root.position.set(x, (st.y + 0.08 - hipsY) * down, z);
    this.root.rotation.set(0, yaw, 0); // all three: see stopWalking
    this.root.updateMatrixWorld(true);
    this.paddle.group.visible = false;
    w.speed = 0;
    if (!this.model) return;
    for (const [bone, pos, quat] of this._rest) {
      bone.position.copy(pos);
      bone.quaternion.copy(quat);
    }
    this.model.updateMatrixWorld(true);
    _axis.set(1, 0, 0).transformDirection(this.model.matrixWorld);
    if (this.legs) this._seatLegs(st, yaw, down);
    // Where the hands rest once seated: on the table, or with none in front, each on its own
    // thigh. (_axis is the character's left.)
    const onX = st.x + Math.sin(st.yaw) * 0.3;
    const onZ = st.z + Math.cos(st.yaw) * 0.3;
    const onY = (st.table?.top ?? 0.75) + 0.035;
    const lap = st.table && st.table.top - st.y < 0.15 && this.legs;
    const place = (side) => {
      if (!lap) return this._ikTarget.set(onX + _axis.x * 0.17 * side, onY, onZ + _axis.z * 0.17 * side);
      const L = this.legs;
      (side > 0 ? L.lUp : L.rUp).getWorldPosition(_a);
      (side > 0 ? L.lLow : L.rLow).getWorldPosition(_b);
      this._ikTarget.lerpVectors(_a, _b, 0.6).y += 0.105;
      return this._ikTarget;
    };
    // Arms: hang at the sides while moving, and come to rest as you settle.
    const seated = k >= 0.999;
    const rest = THREE.MathUtils.smoothstep(k, 0.6, 1);
    // Looking to the side, the chest comes round a little too (the hands stay where they are).
    // And leaning away from a neighbour's big head (set by Explore._leanSeatedHeads; + = left).
    const settle = (spine) => {
      if (this._face) rotateBoneWorld(spine, UP_W, this._face.yaw * SEAT.twist * rest);
      if (this.headLean) rotateBoneWorld(spine, _fwd.set(Math.sin(st.yaw), 0, Math.cos(st.yaw)), -this.headLean * rest);
    };
    if (!seated) {
      if (this.bones) {
        const b = this.bones;
        rotateBoneWorld(b.spine, _axis, 0.05 + 0.5 * bump + 0.07 * down);
        settle(b.spine);
        const s = this.def.height / 1.78;
        // Hands drift forward as you lean (reaching for the armrests / pushing off them).
        const hand = (sideX) => {
          _gc.set(sideX * s, (0.84 - 0.12 * bump) * s, (0.06 + 0.22 * bump) * s).applyMatrix4(this.root.matrixWorld);
          place(Math.sign(sideX)).lerp(_gc, 1 - rest);
        };
        hand(0.22);
        solveCCD([b.leftArm, b.leftForeArm], b.leftHand, this._ikTarget);
        hand(-0.22);
        solveCCD([b.rightArm, b.rightForeArm], b.rightHand, this._ikTarget);
      }
      return;
    }
    w.pos.set(st.x, 0, st.z);
    if (!this.bones) return;
    const b = this.bones;
    // Lean in over the table; a little more while reaching.
    const reaching = w.reach && w.reach.t > 0;
    rotateBoneWorld(b.spine, _axis, reaching ? 0.3 : 0.12);
    settle(b.spine);
    const racketIsRight = this.hand > 0;
    const [racket, off] = racketIsRight
      ? [[b.rightArm, b.rightForeArm, b.rightHand], [b.leftArm, b.leftForeArm, b.leftHand]]
      : [[b.leftArm, b.leftForeArm, b.leftHand], [b.rightArm, b.rightForeArm, b.rightHand]];
    place(racketIsRight ? 1 : -1);
    solveCCD([off[0], off[1]], off[2], this._ikTarget);
    if (reaching) {
      w.reach.t -= dt;
      this._ikTarget.copy(w.reach.point);
      this._ikTarget.y += 0.03;
      solveCCD([b.spine, racket[0], racket[1]], racket[2], this._ikTarget, 8, [0.3, 1, 1]);
    } else {
      place(racketIsRight ? -1 : 1);
      solveCCD([racket[0], racket[1]], racket[2], this._ikTarget);
    }
  }

  /**
   * Seated legs: the feet stay flat on the floor and the knees go where the seat's height puts
   * them (up on a low sofa, level on a desk chair); on a stool too high to reach, they hang.
   * `down` is how far into the seat the body is (0 standing, 1 seated).
   */
  _seatLegs(st, yaw, down) {
    const L = this.legs;
    const floor = this._ankleRestY ?? 0.15;
    _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    for (const [up, low, foot, side] of [[L.lUp, L.lLow, this.feet?.l, 1], [L.rUp, L.rLow, this.feet?.r, -1]]) {
      if (!foot) continue;
      foot.getWorldQuaternion(_footQ); // standing, so flat
      up.getWorldPosition(_a);
      low.getWorldPosition(_b);
      foot.getWorldPosition(_knee);
      const thigh = _a.distanceTo(_b);
      const shin = _b.distanceTo(_knee);
      // How far the thigh slopes down so a nearly upright shin just reaches the floor.
      const slope = Math.asin(THREE.MathUtils.clamp((_a.y - floor - shin * Math.cos(SEAT.shin)) / thigh, -SEAT.kneesUp, SEAT.kneesDown));
      const drop = _a.y - thigh * Math.sin(slope) - floor; // knee to ankle height
      const tip = drop > shin * Math.cos(SEAT.shin) ? SEAT.shin : Math.acos(THREE.MathUtils.clamp(drop / shin, 0.2, 1));
      let ahead = thigh * Math.cos(slope) + shin * Math.sin(tip);
      // Couches and booths are solid down to the floor: the ankles stay in front of the edge.
      if (st.edge != null) ahead = Math.max(ahead, st.edge + 0.06 - ((_a.x - st.x) * _fwd.x + (_a.z - st.z) * _fwd.z));
      const seatedY = Math.max(floor, floor + drop - shin * Math.cos(tip));
      // From where the foot stands now to where it rests when seated.
      const stand = (_knee.x - _a.x) * _fwd.x + (_knee.z - _a.z) * _fwd.z;
      const f = THREE.MathUtils.lerp(stand, ahead, down);
      const out = side * SEAT.feetApart * down;
      _knee.addScaledVector(_fwd, f - stand).addScaledVector(_axis, out).setY(THREE.MathUtils.lerp(floor, seatedY, down));
      _gc.copy(_fwd).addScaledVector(_axis, side * SEAT.kneesApart * down); // knees fall open a little
      solveLeg(up, low, foot, _knee, _gc);
      low.getWorldQuaternion(_pq).invert();
      foot.quaternion.copy(_pq.multiply(_footQ));
      foot.updateMatrixWorld(true);
    }
  }

  /** Remember the pose on screen, in case this frame switches between walking and sitting. */
  _savePose() {
    if (!this.model) return;
    const last = (this._lastPose ??= { root: new THREE.Vector3(), pos: new THREE.Vector3(), q: [] });
    last.root.copy(this.root.position);
    if (this.legs) last.pos.copy(this.legs.hips.position);
    // (The neck and head without the look: _updateFace adds that on top again.)
    this._rest.forEach(([bone], i) => (last.q[i] ??= new THREE.Quaternion()).copy(this._bare?.get(bone) ?? bone.quaternion));
  }

  /** Sitting down from mid-step, walking off from getting up, celebrating a point: flow from one pose to the other. */
  _easePose(dt) {
    if (!this.model) return;
    const mode = this._emote ?? (!this.walk ? 'table' : this._seatAnim ? 'seat' : 'walk');
    const last = this._lastPose;
    if (this._mode && mode !== this._mode && last.root.distanceTo(this.root.position) < 0.5) {
      this._ease = { t: 0, root: last.root.clone().sub(this.root.position), pos: last.pos.clone(), q: last.q.map((q) => q.clone()) };
    }
    this._mode = mode;
    const e = this._ease;
    if (!e) return;
    e.t += dt;
    const k = 1 - THREE.MathUtils.smoothstep(e.t, 0, POSE_EASE);
    if (k <= 0) return void (this._ease = null);
    this.root.position.addScaledVector(e.root, k);
    if (this.legs) this.legs.hips.position.lerp(e.pos, k);
    this._rest.forEach(([bone], i) => bone.quaternion.slerp(e.q[i], k));
    this.root.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------------- update

  update(dt) {
    this._updateHead(dt);
    if (this.walk) {
      this._savePose();
      this._updateWalk(dt);
      // An emote out on the walk (a dance): its clip has the body, where the walk has put it. (_easePose flows into it and out.)
      if (this._emoteOnWalk && this._emote && !this._emote.cheer && !this._seatAnim) this._poseClip(dt);
      // Sitting isn't posed from the recordings, so a drink in hand is put on afterwards.
      const st = this._seatAnim?.st;
      if (st && this.drink && this.mocap && this.model) this.drink.settle(this.mocap, dt, st.y, st.table?.top);
      this._easePose(dt);
      this._updateFace(dt);
      // (After the head has turned: a sip goes to where the mouth has ended up.)
      if (this.drink && !this.drink.idle && !this._burn) this.drink.pose(dt);
      return;
    }
    this._savePose();
    if (this.table) this.table.move(dt, this.cue);
    else {
      // Body stands beside the paddle on the side opposite the racket hand.
      const targetX = this.paddle.position.x + this.facing * this.hand * 0.24;
      this.root.position.x += (targetX - this.root.position.x) * Math.min(1, dt * 8);
      this.root.position.z = this.hitPlaneZ - this.facing * 0.3;
    }

    this._bob += dt;
    this._mood = Math.sign(this._mood) * Math.max(0, Math.abs(this._mood) - dt);
    if (this.placeholder.visible) {
      const hop = this._mood > 0 ? Math.abs(Math.sin(this._bob * 12)) * 0.15 : 0;
      const slump = this._mood < 0 ? 0.08 : 0;
      this.placeholder.position.y = Math.sin(this._bob * 3) * 0.01 + hop - slump;
      this.placeholder.rotation.x = this._mood < 0 ? 0.25 : 0;
    }

    this.paddle.update(dt);
    this.paddle.pivot.position.set(0, 0, 0);
    this.root.updateMatrixWorld(true);
    this.paddle.group.updateMatrixWorld(true);

    if (this.model) this._poseModel(dt);
    else if (this.arm.visible) this._updateArm();
    this._updateFace(dt);
  }

  /** Ease the head toward `headScale`, with a little wobble on the way. */
  _updateHead(dt) {
    const d = this.headScale - this._headNow;
    if (Math.abs(d) < 1e-3 && !this._headVel) return;
    this._headVel = ((this._headVel ?? 0) + d * 120 * dt) * Math.exp(-9 * dt);
    this._headNow += this._headVel * dt;
    if (Math.abs(d) < 1e-3 && Math.abs(this._headVel) < 1e-3) {
      this._headNow = this.headScale;
      this._headVel = 0;
    }
    this.head?.scale.setScalar(this._headNow);
    this._placeholderHead?.scale.setScalar(this._headNow);
  }

  /**
   * A clip playing while out walking: the whole body from the clip, standing where the walk has it
   * (and facing the way the walk has it face). At the table it's _poseModel that plays it.
   */
  _poseClip(dt) {
    if (!this.model || !this.mixer) return;
    // (From a clean pose, as _poseModel does: the mixer doesn't write a bone its clip is holding still.)
    for (const [bone, pos, quat] of this._clipPose || this._rest) {
      bone.position.copy(pos);
      bone.quaternion.copy(quat);
    }
    this.mixer.update(dt);
    // (The clip may have ended in that, and stopped itself: then the pose is the walk's again from the next frame.)
    if (!this.mixer) return;
    this._clipPose ??= this._rest.map(([bone]) => [bone, new THREE.Vector3(), new THREE.Quaternion()]);
    for (const [bone, pos, quat] of this._clipPose) {
      pos.copy(bone.position);
      quat.copy(bone.quaternion);
    }
    this.model.updateMatrixWorld(true);
  }

  _poseModel(dt) {
    const e = this._emote;
    if (e?.cheer && (e.t += dt) > CHEER) this.stopEmote();
    // Start from a clean pose, without last frame's easing, looking around and so on: the mixer
    // doesn't write a bone its clip is holding still, so those would add up.
    for (const [bone, pos, quat] of (this.mixer && this._clipPose) || this._rest) {
      bone.position.copy(pos);
      bone.quaternion.copy(quat);
    }
    if (this.mixer) {
      this.mixer.update(dt);
      this._clipPose ??= this._rest.map(([bone]) => [bone, new THREE.Vector3(), new THREE.Quaternion()]);
      for (const [bone, pos, quat] of this._clipPose) {
        pos.copy(bone.position);
        quat.copy(bone.quaternion);
      }
    }
    this.model.updateMatrixWorld(true);
    if (!this.table) return;
    if (this._emote?.cheer) this.table.cheer(dt, this._emote.cheer, this._emote.t);
    else if (this._emote) this.table.dance();
    else this.table.pose(dt, this.cue);
    this._easePose(dt);
    this.table.hold();
  }

  // ------------------------------------------------------------------ face

  /**
   * The rig has no face bones, so the face is the head and neck (look-at, idle motion,
   * gestures) plus two morph targets baked by tools/assets/node/add_face_morphs.mjs: `blink`
   * and `jawOpen`. Models without the morphs just skip the blink and jaw.
   */
  _initFace(model) {
    this._face = null;
    if (!this.head) return;
    this.root.updateMatrixWorld(true);
    // The body's forward (+Z of the root) in the head bone's own frame, rest pose.
    const inv = this.head.getWorldQuaternion(new THREE.Quaternion()).invert();
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(inv);
    const morphs = [];
    model.traverse((o) => {
      const d = o.isMesh && o.morphTargetDictionary;
      if (d && ('blink' in d || 'jawOpen' in d)) morphs.push(o);
    });
    this._face = {
      fwd,
      yaw: 0, pitch: 0, roll: 0, // eased look offset on top of the body's pose (rad)
      vYaw: 0, vPitch: 0, vRoll: 0,
      t: Math.random() * 100,
      wander: { yaw: 0, pitch: 0, roll: 0, t: 0 }, // small drifts of attention
      glance: null, // { point | char | camera, t } a short look at something else
      glanceIn: 3 + Math.random() * 5,
      forced: null, forcedT: 0,
      react: null,
      morphs,
      blink: { next: 1 + Math.random() * 3, t: -1, double: false },
      jaw: 0, jawAmt: 0, jawT: 0,
    };
  }

  /** A small head gesture: 'nod' (won a point), 'cheer' (won the game), 'shake' (lost a point). */
  react(kind) {
    if (!this._face) return;
    this._face.react = { kind, t: 0 };
    if (kind === 'nod') this.openJaw(0.55, 0.45);
    if (kind === 'cheer') this.openJaw(1, 1.3);
  }

  /** Open the mouth (0..1) for `seconds`, then let it close. */
  openJaw(amount, seconds) {
    if (!this._face) return;
    this._face.jawAmt = amount;
    this._face.jawT = seconds;
  }

  /** Look at a world point for a while, overriding the automatic choice. */
  lookAt(point, seconds = 1.5) {
    if (!this._face) return;
    this._face.forced = point.clone();
    this._face.forcedT = seconds;
  }

  /** Angle (rad) from the body's forward to a world point, in the horizontal plane. */
  _bearing(point) {
    _fv.copy(point).sub(this.root.position);
    const yaw = this.walk ? this.walk._body ?? this.walk.yaw : this.root.rotation.y;
    const a = Math.atan2(_fv.x, _fv.z) - yaw;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  }

  /** Where another character's eyes are (world). */
  _eyesOf(o, out) {
    return o.headSphere(out) ? out : out.copy(o.root.position).setY(o.root.position.y + o.def.height * 0.93);
  }

  /** What the head should look at this frame (world point), or null to look ahead. */
  _lookTarget(dt) {
    const f = this._face;
    const g = this.game;
    if (f.forcedT > 0) {
      f.forcedT -= dt;
      return f.forced;
    }
    // Now and then a short glance at someone else, or at the camera, if they're in view.
    f.glanceIn -= dt;
    // (Not while turning: you look where you're going.)
    const heading = this.walk && !this._seatAnim && this.walk._body !== undefined ? wrap(this.walk.yaw - this.walk._body) : 0;
    if (Math.abs(heading) > 0.35) {
      f.glance = null;
      f.glanceIn = Math.max(f.glanceIn, 1);
    }
    if (f.glance) {
      f.glance.t -= dt;
      if (f.glance.t <= 0) f.glance = null;
    } else if (f.glanceIn <= 0 && g) {
      f.glanceIn = 3 + Math.random() * 6;
      const busy = !this.walk && g.ball?.mesh.visible && !g.explore?.active && this._rallying();
      if (!busy) {
        const others = g.players.filter((o) => o !== this && o.root.visible);
        const opts = [];
        if (g.camera && this._bearing(g.camera.position) < 1.2) opts.push({ camera: true });
        for (const o of others) if (this._bearing(o.root.position) < 1.4) opts.push({ char: o });
        if (opts.length) f.glance = { ...opts[Math.floor(Math.random() * opts.length)], t: 1 + Math.random() * 1.5 };
      }
    }
    if (f.glance?.camera) return g.camera.position;
    if (f.glance?.char) return this._eyesOf(f.glance.char, _lookP);
    // At the table in a match: follow the ball. (Waiting while the other player walks
    // about: watch them instead.)
    if (!this.walk && g?.ball?.mesh.visible && !g.explore?.active) return g.ball.pos;
    const w = this.walk;
    if (w) {
      // Reaching (moving a chess piece): watch the hand's target. Seated: the screen or the board
      // in front of you. (Other seats' `table` is only a height for the hands, with no place.)
      if (w.reach && w.reach.t > 0) return w.reach.point;
      // Getting into or out of a seat: ahead.
      if (this._seatAnim && this._seatAnim.t < this._seatAnim.dur) return null;
      const st = this._seatAnim && w.sit;
      if (st?.look) return _lookP.copy(st.look);
      if (st?.table?.x !== undefined) return _lookP.set(st.table.x, st.table.top ?? 0.75, st.table.z);
      // On the move, or turning on the spot: look where you're going, so the head leads each turn.
      if (w._body !== undefined && (w.speed > 0.4 || Math.abs(heading) > 0.3)) return null;
    }
    {
      // Standing about (or waiting at the table): the nearest person close by and in front.
      let best = null;
      let bd = w ? 4 : 8;
      for (const o of g?.players ?? []) {
        if (o === this || !o.root.visible) continue;
        const d = o.root.position.distanceTo(this.root.position);
        if (d < bd && this._bearing(o.root.position) < (w?.sit ? 1 : 1.3)) (best = o), (bd = d);
      }
      if (best) return this._eyesOf(best, _lookP);
    }
    return null;
  }

  /** The ball is in play (so no glancing away). */
  _rallying() {
    const ph = this.game?.phase ?? this.game?.state;
    return ph === undefined || ph === 'rally' || ph === 'serve' || ph === 'toss';
  }

  /** Head and neck look-at, idle motion and gestures; then blinks and the jaw. Runs after the body is posed. */
  _updateFace(dt) {
    const f = this._face;
    if (!f || !this.model || !this.root.visible) return;
    dt = Math.min(dt, 0.05);
    f.t += dt;
    const clamp = THREE.MathUtils.clamp;

    // Where the head points now (after the body's pose), in the body's frame.
    this.root.getWorldQuaternion(_fq).invert();
    _fv.copy(f.fwd).applyQuaternion(this.head.getWorldQuaternion(_bq)).applyQuaternion(_fq);
    const yaw0 = Math.atan2(_fv.x, _fv.z);
    const pitch0 = Math.asin(clamp(_fv.y, -1, 1));

    // Attention drifts a little every couple of seconds.
    const wd = f.wander;
    wd.t -= dt;
    if (wd.t <= 0) {
      wd.t = 1.2 + Math.random() * 3;
      wd.yaw = (Math.random() - 0.5) * 0.5;
      wd.pitch = (Math.random() - 0.5) * 0.18;
      wd.roll = (Math.random() - 0.5) * 0.12;
    }
    const target = this._lookTarget(dt);
    const w = this.walk;
    // Nothing in particular to look at: ahead, or walking, where you're heading.
    const ahead = w && !this._seatAnim && w._body !== undefined ? clamp(wrap(w.yaw - w._body), -1.2, 1.2) : null;
    let ty = ahead === null ? wd.yaw : ahead + wd.yaw * 0.5 - yaw0;
    let tp = wd.pitch;
    let stiff = ahead === null ? 45 : 130; // quick enough to lead the body into a turn
    if (this._seatAnim) {
      // Seated, or on the way: eyes stay nearly level while the body leans.
      ty -= yaw0;
      tp -= (pitch0 - (this.drink?.back ?? 0)) * 0.75; // (but the head goes back for a sip)
    }
    if (target) {
      this.headSphere(_fp) || this.head.getWorldPosition(_fp);
      _fv.subVectors(target, _fp).applyQuaternion(_fq);
      // Necks turn about 70° each way and look up and down less.
      ty = clamp(Math.atan2(_fv.x, _fv.z), -1.2, 1.2) + wd.yaw * 0.15;
      tp = clamp(Math.atan2(_fv.y, Math.hypot(_fv.x, _fv.z)), -0.6, 0.4) + wd.pitch * 0.2;
      // Turned to the side, a neck can't look down as far: the chin would be on the shoulder.
      if (w) tp = Math.max(tp, -0.6 * (1 - 0.6 * Math.min(1, Math.abs(ty) / 1.2)));
      ty -= yaw0;
      tp -= pitch0;
      if (target === this.game?.ball?.pos) stiff = 110; // tracking the ball: quicker
    }
    ty = clamp(ty, -1.3, 1.3);
    tp = clamp(tp, -0.7, 0.5);
    // A big change of gaze often comes with a blink.
    if (Math.abs(ty - f.yaw) > 0.6 && f.blink.t < 0 && Math.random() < dt * 20) f.blink.next = 0;
    // Eyes hold steady on the world while the body turns under them: what the body turned since
    // the last frame is taken back out, so the head gets there first and waits, instead of being
    // carried past and swinging back.
    const base = Math.atan2(_fq.y, _fq.w) * -2 + yaw0; // (_fq: the body's heading, inverted)
    const turned = f.base === undefined ? 0 : wrap(base - f.base);
    f.base = base;
    if (!this._emote && Math.abs(turned) < 0.5) f.yaw = clamp(f.yaw - turned, -1.2, 1.2);
    // Critically damped springs: the head follows with a slight lag and settles without overshoot.
    const spring = (x, v, to, k) => v + ((to - x) * k - 2 * Math.sqrt(k) * v) * dt;
    f.vYaw = spring(f.yaw, f.vYaw, ty, stiff);
    f.vPitch = spring(f.pitch, f.vPitch, tp, stiff);
    f.vRoll = spring(f.roll, f.vRoll, wd.roll - ty * 0.08, 20); // heads tilt a touch into a turn
    f.yaw += f.vYaw * dt;
    f.pitch += f.vPitch * dt;
    f.roll += f.vRoll * dt;

    // Micro-motion: never quite still.
    const t = f.t;
    let Y = f.yaw + 0.012 * Math.sin(t * 0.73) + 0.006 * Math.sin(t * 1.91 + 1);
    let P = f.pitch + 0.01 * Math.sin(t * 0.97 + 2) + 0.005 * Math.sin(t * 2.3);
    let R = f.roll + 0.015 * Math.sin(t * 0.41 + 0.5);
    // Emotes animate the head themselves: keep only a little of the look on top.
    if (this._emote) (Y *= 0.3), (P *= 0.3), (R *= 0.3);

    // Gestures, layered on top.
    const r = f.react;
    if (r) {
      r.t += dt;
      const u = r.t;
      if (r.kind === 'nod') {
        P -= 0.2 * Math.max(0, Math.sin((u / 0.36) * Math.PI * 2)) * Math.max(0, 1 - u / 0.75);
        if (u > 0.75) f.react = null;
      } else if (r.kind === 'cheer') {
        P += 0.32 * Math.sin(Math.PI * Math.min(1, u / 1.4)) - 0.12 * Math.max(0, Math.sin(u * 14)) * Math.max(0, 1 - u / 1.4);
        if (u > 1.4) f.react = null;
      } else if (r.kind === 'shake') {
        Y += 0.2 * Math.sin((u / 0.42) * Math.PI * 2) * Math.max(0, 1 - u / 0.9);
        P -= 0.28 * THREE.MathUtils.smoothstep(u, 0.5, 1.0) * (1 - THREE.MathUtils.smoothstep(u, 2.0, 2.8));
        if (u > 2.8) f.react = null;
      }
    }

    // Turn the neck and head (40/60): yaw about the body's up, then pitch about the
    // body's left as turned by the yaw, then roll about where the face now points.
    this.root.getWorldQuaternion(_fq);
    _fUp.set(0, 1, 0).applyQuaternion(_fq);
    const parts = this.neck ? [[this.neck, 0.4], [this.head, 0.6]] : [[this.head, 1]];
    this._bare ??= new Map(parts.map(([bone]) => [bone, new THREE.Quaternion()]));
    for (const [bone] of parts) this._bare.get(bone)?.copy(bone.quaternion);
    for (const [bone, k] of parts) {
      rotateBoneWorld(bone, _fUp, Y * k);
      rotateBoneWorld(bone, _fAx.set(Math.cos(Y), 0, -Math.sin(Y)).applyQuaternion(_fq), -P * k);
      rotateBoneWorld(bone, _fAx.set(Math.sin(Y), 0, Math.cos(Y)).applyQuaternion(_fq), R * k);
    }

    this._updateMorphs(dt);
  }

  /** Random blinks (every 2–6 s, sometimes twice) and the jaw. */
  _updateMorphs(dt) {
    const f = this._face;
    if (!f.morphs.length) return;
    const b = f.blink;
    b.next -= dt;
    if (b.next <= 0 && b.t < 0) {
      b.t = 0;
      b.double = Math.random() < 0.2;
      b.next = 2 + Math.random() * 4;
    }
    // One blink: shut in 60 ms, open again over 110 ms.
    const one = (u) => (u < 0 ? 0 : u < 0.06 ? u / 0.06 : u < 0.08 ? 1 : u < 0.19 ? 1 - (u - 0.08) / 0.11 : 0);
    let lid = 0;
    if (b.t >= 0) {
      b.t += dt;
      lid = Math.max(one(b.t), b.double ? one(b.t - 0.26) : 0);
      if (b.t > (b.double ? 0.46 : 0.2)) b.t = -1;
    }
    // Lost a point: eyelids a little heavy for a moment.
    if (this._mood < 0) lid = Math.max(lid, 0.3);

    f.jawT -= dt;
    let jaw = f.jawT > 0 ? f.jawAmt : 0;
    // Celebrating (emotes): mouth open, moving with the cheer.
    if (this._emote) jaw = Math.max(jaw, 0.45 + 0.3 * Math.sin(f.t * 9) * Math.sin(f.t * 3.1));
    f.jaw += (jaw - f.jaw) * Math.min(1, dt * (jaw > f.jaw ? 18 : 10));

    for (const m of f.morphs) {
      const d = m.morphTargetDictionary;
      if (d.blink !== undefined) m.morphTargetInfluences[d.blink] = lid;
      if (d.jawOpen !== undefined) m.morphTargetInfluences[d.jawOpen] = f.jaw;
    }
  }

  // ----------------------------------------------------------- placeholder

  _buildPlaceholder(color) {
    const g = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe0b48c, roughness: 0.7 });

    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.7, 4, 8), pants);
      leg.position.set(lx, 0.42, 0);
      g.add(leg);
    }
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 6, 12), shirt);
    torso.position.y = 1.1;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), skin);
    head.position.y = 1.56;
    g.add(head);
    this._placeholderHead = head;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), skin);
    nose.position.set(0, 1.56, 0.12);
    g.add(nose);
    const off = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.45, 4, 8), shirt);
    off.position.set(0.25 * this.hand, 1.05, 0.05);
    off.rotation.z = 0.25 * this.hand;
    g.add(off);

    g.scale.setScalar(this.def.height / 1.78);
    g.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    return g;
  }

  _buildArm(color) {
    const geo = new THREE.CylinderGeometry(0.035, 0.03, 1, 10);
    geo.translate(0, 0.5, 0);
    const arm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    arm.castShadow = true;
    return arm;
  }

  _updateArm() {
    const shoulder = _a.set(-0.24 * this.hand, 1.36 * (this.def.height / 1.78), 0).applyMatrix4(this.root.matrixWorld);
    const grip = this.paddle.getGripWorld(_b);
    const dir = grip.sub(shoulder);
    const len = dir.length();
    this.arm.position.copy(shoulder);
    this.arm.quaternion.setFromUnitVectors(UP, dir.normalize());
    this.arm.scale.set(1, len, 1);
  }

  _buildLabel(name) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(28, 6, 200, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(name, 128, 33);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
    );
    sprite.scale.set(0.5, 0.125, 1);
    sprite.position.y = this.def.height + 0.2;
    return sprite;
  }
}
