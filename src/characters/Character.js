import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PLAY } from '../config.js';
import { Paddle } from '../entities/Paddle.js';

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

/** Leg bones, used for the procedural walk cycle. */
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
 * One gait cycle per leg, from heel strike (u = 0) to the next. Angles in degrees: hip
 * (thigh forward of vertical), knee (bend), foot (toes up from flat). Shaped on normal human
 * gait data: walking spends ~60% of the cycle on the ground (a loading bend of the knee after
 * the heel lands, heel rise, push-off at ~62%, then a quick ~60° swing bend so the foot clears);
 * jogging has a shorter stance, a bigger swing and more knee all through.
 */
/** Stride (m per two steps) = a + b·min(speed, 1.6) + c·(speed − 1.6), tuned so planted feet don't slide. */
const STRIDE = [0.85, 0.3, 0.35];

const GAIT = {
  walk: [
    [0.0, 30, 4, 14],
    [0.1, 25, 15, 2],
    [0.3, 8, 8, 0],
    [0.48, -10, 6, -6],
    [0.56, -15, 22, -22],
    [0.64, -6, 42, -30],
    [0.74, 12, 60, -10],
    [0.87, 29, 30, 6],
  ],
  jog: [
    [0.0, 34, 18, 8],
    [0.14, 22, 38, 0],
    [0.3, -2, 24, -8],
    [0.4, -18, 26, -32],
    [0.55, 4, 88, -16],
    [0.72, 32, 98, 0],
    [0.86, 36, 50, 8],
  ],
};

/** Gait angles at cycle position u (0..1), blended walk → jog. Catmull-Rom between the keys. */
function gaitAt(u, jog) {
  const w = sampleGait(GAIT.walk, u);
  if (jog <= 0) return w;
  const j = sampleGait(GAIT.jog, u);
  return { hip: w.hip + (j.hip - w.hip) * jog, knee: w.knee + (j.knee - w.knee) * jog, foot: w.foot + (j.foot - w.foot) * jog };
}

function sampleGait(keys, u) {
  const n = keys.length;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (keys[k][0] <= u) i = k;
  const at = (k) => {
    const key = keys[((k % n) + n) % n];
    return [key[0] + Math.floor(k / n) * 1, key[1], key[2], key[3]];
  };
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
  const t = (u - p1[0]) / (p2[0] - p1[0] || 1);
  const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  return { hip: cr(p0[1], p1[1], p2[1], p3[1]), knee: cr(p0[2], p1[2], p2[2], p3[2]), foot: cr(p0[3], p1[3], p2[3], p3[3]) };
}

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
  vStand: 3.0, vWalk: 5.5, vJog: 7.5, // max angular speed (rad/s)
  aStand: 16, aWalk: 45, // max angular acceleration (rad/s²)
  twist: 0.75, // how far the hips may turn past the planted feet before a step catches up (rad)
  pivot: 2.1, // ~120°: the first step of a bigger turn pivots on the other foot's ball
  footLag: 0.7, // how far a planted foot's heading may lag the body's while walking (rad)
};

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Where in the gait cycle the foot leaves the ground: ~62% walking, ~42% jogging. */
function stanceEnd(jog) {
  return 0.6 - 0.18 * jog;
}

/**
 * A slow wander in about −1..1 that never quite repeats (three incommensurate sines). The walk
 * mixes a little of it into stride, sway, twist and arm swing so no two steps are identical.
 */
function drift(t, seed) {
  return 0.5 * Math.sin(t * 0.71 + seed) + 0.3 * Math.sin(t * 1.33 + seed * 2.1) + 0.2 * Math.sin(t * 2.07 + seed * 3.7);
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
function solveLeg(up, low, foot, target, fwd) {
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
 * the body follows it. With a rigged model, the right hand is IK'd onto the
 * paddle grip every frame and emote clips take over during celebrations.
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
    this._reach = new THREE.Vector3(); // learned body offset so the hand can reach the paddle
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
    this._addHandCurl(model);
    // Standing measurements the walk cycle keeps to: ankle height and the foot's angle (body frame).
    if (this.feet.l && this.toes.l) {
      this.root.updateMatrixWorld(true);
      const ank = this.root.worldToLocal(this.feet.l.getWorldPosition(new THREE.Vector3()));
      const toe = this.root.worldToLocal(this.toes.l.getWorldPosition(new THREE.Vector3()));
      this._ankleRestY = ank.y;
      this._footDir = toe.sub(ank).normalize();
      // Each foot's own standing direction (the two feet of a generated mesh aren't mirror images).
      this._footDirs = { l: this._footDir };
      if (this.feet.r && this.toes.r) {
        const ankR = this.root.worldToLocal(this.feet.r.getWorldPosition(new THREE.Vector3()));
        this._footDirs.r = this.root.worldToLocal(this.toes.r.getWorldPosition(new THREE.Vector3())).sub(ankR).normalize();
      }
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

  swing() {
    this.paddle.swing();
  }

  /** Play a named clip; `loop` repeats until stopEmote(). Returns false if missing. */
  emote(name, { loop = false, fade = 0.2 } = {}) {
    const clip = this.clips?.[name];
    if (!clip) return false;
    this._emote?.stop();
    // Fresh mixer per emote: three's PropertyMixer skips writes when a value is
    // unchanged since its last apply, which fights our per-frame IK pose reset.
    this.mixer = new THREE.AnimationMixer(this.model);
    this.mixer.addEventListener('finished', (e) => {
      if (e.action === this._emote) this.stopEmote();
    });
    const action = this.mixer.clipAction(clip);
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = false;
    action.fadeIn(fade).play();
    this._emote = action;
    return true;
  }

  stopEmote() {
    this._emote?.stop();
    this._emote = null;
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
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        m.transparent = opacity < 1;
        m.opacity = opacity;
        m.depthWrite = opacity >= 1;
      }
    };
    this.root.traverse(apply);
    this.arm.traverse(apply);
    this.label.material.opacity = 1;
  }

  // ---------------------------------------------------------------- walking

  /** Leave the table: the body is now driven by `walk` (position, heading, speed). */
  startWalking() {
    this.stopEmote();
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
    this._seatAnim = null;
    this.root.visible = true;
    this.paddle.group.visible = true;
    // All three angles: leaning into turns (_updateWalk) can leave x and z at π, which on its own
    // turns the body right round.
    this.root.rotation.set(0, this.side === 0 ? Math.PI : 0, 0);
    this.root.position.y = 0;
    this.paddle.pivot.position.set(0, 0, 0);
    this._reach.set(0, 0, 0);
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
        this._seatAnim = { mode: 'sit', t: instant ? 9 : 0, dur: 0.95, st: w.sit, from };
      }
      // The seat animation turns the body itself: start the turning solver afresh after it.
      w._body = undefined;
      w._stand = null;
      return this._updateSit(dt);
    }
    if (anim?.mode === 'sit') this._seatAnim = { mode: 'stand', t: 0, dur: 0.75, st: anim.st };
    if (this._seatAnim?.mode === 'stand') {
      if (this._seatAnim.t < this._seatAnim.dur) return this._updateSit(dt);
      this._seatAnim = null;
    }
    // Where the body faces this frame (the root solver eases it toward walk.yaw).
    const yaw = this._solveRoot(dt);
    this._standAt = { x: w.pos.x, z: w.pos.z, yaw };
    // Out of the match the paddle is put away.
    this.paddle.group.visible = false;
    // Stride (two steps) grows with speed. It's matched to how far the gait curves below carry
    // the body while a foot is planted, so the feet don't skate. Each person walks a little
    // differently (stride and swing vary by a few percent).
    this._gaitVar ??= 0.95 + Math.random() * 0.1;
    // Nobody walks like a metronome: the stride breathes by a couple of percent over a few
    // seconds (the hip swing scales with it, so planted feet still land where they're pinned),
    // and one arm swings a touch more than the other.
    this._seed ??= Math.random() * 100;
    this._armBias ??= (Math.random() - 0.5) * 0.16;
    const t = (w.t ?? 0) + dt;
    const stepVar = 1 + 0.025 * drift(t, this._seed);
    // Tight turns take shorter, quicker steps (the same speed, more of them).
    const tight = 1 - THREE.MathUtils.clamp(Math.abs(w._yawRate ?? 0) * 0.07, 0, 0.22);
    const stride = (STRIDE[0] + STRIDE[1] * Math.min(w.speed, 1.6) + STRIDE[2] * Math.max(0, w.speed - 1.6)) * (this.def.height / 1.78) * this._gaitVar * stepVar * tight;
    // Kinetics: the gait doesn't switch on and off with the speed. Its strength (env) springs
    // toward the speed: starting, it builds over a couple of steps; stopping, the legs keep
    // cycling a little while the stride shrinks, so you finish the step and settle onto both feet.
    const envTarget = THREE.MathUtils.clamp(w.speed / 1.5, 0, 1);
    w._env = w._env ?? envTarget;
    w._env += (envTarget - w._env) * Math.min(1, dt * (envTarget > w._env ? 6 : 4));
    if (w._env < 0.01) w._env = 0;
    const cycleSpeed = Math.max(w.speed, w._env * 0.9);
    // Acceleration (smoothed): the body leans into speeding up and rocks back when stopping.
    w._acc = (w._acc ?? 0) + (((w.speed - (w._lastSpeed ?? w.speed)) / Math.max(dt, 1e-3)) - (w._acc ?? 0)) * Math.min(1, dt * 8);
    w._lastSpeed = w.speed;
    w.phase += (cycleSpeed * Math.PI * 2 * dt) / stride;
    // A heel lands each time a leg reaches the front of its swing (phase π/2, 3π/2, ...).
    const stepK = Math.floor((w.phase - Math.PI / 2) / Math.PI);
    if (w._stepK !== undefined && stepK !== w._stepK && w.speed > 0.5) this.onStep?.(w.pos, w.speed);
    w._stepK = stepK;
    w.t = (w.t ?? 0) + dt;
    const moving = w._env; // 0 standing → 1 walking (eased: see the kinetics note above)
    const jog = THREE.MathUtils.clamp((w.speed - 1.6) / 1.7, 0, 1); // 0 walking → 1 jogging
    const ph = w.phase;
    // Turning: how fast the body's heading changes (smoothed), for leaning into turns.
    w._yawRate = (w._yawRate ?? 0) + (w._bodyVel - (w._yawRate ?? 0)) * Math.min(1, dt * 6);
    // Standing feet: planted, and stepping round when the body turns (or settling after a walk).
    const plan = this._planFeet(dt, yaw, moving);
    // The body shifts over the planted leg (peak at mid-stance; less when jogging). Standing
    // still, a slow weight shift from foot to foot, and over the supporting foot while the other
    // steps. (Height comes from planting the feet below.)
    const idle = 1 - moving;
    const side = Math.cos(ph - 1.1 * Math.PI) * 0.032 * moving * (1 - jog * 0.6) * (1 + 0.2 * drift(w.t, this._seed + 1)) + Math.sin(w.t * 0.45) * 0.012 * idle * (plan?.step ? 0 : 1);
    this.root.position.set(w.pos.x + Math.cos(yaw) * side + (plan?.shiftX ?? 0), 0, w.pos.z - Math.sin(yaw) * side + (plan?.shiftZ ?? 0));
    this.root.rotation.set(0, yaw, 0);
    // Lean into turns, more at speed (left turn = positive yaw rate = lean left).
    _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    const bank = THREE.MathUtils.clamp(-w._yawRate * w.speed * 0.025, -0.13, 0.13);
    this.root.rotateOnWorldAxis(_fwd, bank);
    this.root.updateMatrixWorld(true);

    if (!this.model) return;
    for (const [bone, pos, quat] of this._rest) {
      bone.position.copy(pos);
      bone.quaternion.copy(quat);
    }
    this.model.updateMatrixWorld(true);
    const s = this.def.height / 1.78;
    _axis.set(1, 0, 0).transformDirection(this.model.matrixWorld); // the character's left
    UP_W.set(0, 1, 0);

    if (this.legs) {
      const L = this.legs;
      const D = Math.PI / 180;
      // Pelvis: turns with the forward leg, and drops a little on the swinging leg's side
      // (the planted side stays up). The chest turns back the other way below.
      rotateBoneWorld(L.hips, UP_W, -Math.sin(ph) * (0.08 + 0.04 * jog) * moving * this._gaitVar * (1 + 0.15 * drift(w.t, this._seed + 2)));
      rotateBoneWorld(L.hips, _fwd, Math.cos(ph - 1.1 * Math.PI) * 0.065 * moving * (1 - 0.4 * jog) * (1 + 0.2 * drift(w.t, this._seed + 3)));
      // ...and rocks forward a little as each leg pushes off (twice per cycle), back as the heel lands.
      rotateBoneWorld(L.hips, _axis, Math.sin(ph * 2 + 0.6) * 0.025 * moving);
      // Legs follow measured gait curves (hip, knee and foot angle through one cycle; see GAIT).
      // u = 0 is this leg's heel strike; the left heel lands at phase π/2, the right at 3π/2.
      _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      const uL = (((ph - Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1;
      const legAngles = (u) => {
        const g = gaitAt(u, jog);
        const thigh = (2 + g.hip * this._gaitVar * stepVar) * moving + 3 * idle;
        const knee = 4 + (g.knee - 4) * moving;
        return { thigh: thigh * D, shin: (thigh - knee) * D, toe: -g.foot * moving * D };
      };
      const end = stanceEnd(jog);
      const soles = this._soles;
      // Toes, bent from the foot (negative = toes up). While the heel is up they bend to stay flat
      // on the floor; once the foot leaves they let go with a little flick, then lift ready for
      // the next heel strike and flatten as the foot comes down.
      const toeBend = (u, pitch) => {
        const ready = -0.14 * moving;
        if (u < end) return -Math.max(0, pitch) + ready * (1 - THREE.MathUtils.smoothstep(u, 0, 0.12));
        const s = (u - end) / (1 - end);
        const off = -Math.max(0, legAngles(end).toe);
        return off * Math.exp(-s * 14) + 0.12 * moving * Math.sin(Math.PI * Math.min(1, s / 0.45)) + ready * THREE.MathUtils.smoothstep(s, 0.55, 1);
      };
      // Foot: its standing angle pitched by the gait (toes up at heel strike, heel up at push-off),
      // then the toes. Set in world space, so the ankle flexes as the shin rolls over the foot.
      // A planted foot keeps the heading it landed with while the body turns over it (walking,
      // until it lets go; standing, until it steps), instead of swivelling on the floor.
      const footYaw = (key) => {
        let fy = yaw;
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
        if (plan?.feet[key]) fy += wrap(plan.feet[key].yaw - fy) * plan.w;
        return fy;
      };
      const setFoot = (key, u, pitch) => {
        const foot = this.feet[key];
        const toeBone = this.toes[key];
        const rest = this._footDirs?.[key] ?? this._footDir;
        if (!foot || !toeBone || !rest) return;
        const lk = w._locks?.[key];
        if (lk?.peel) pitch += lk.peel * lk.hold * (lk.mode === 'heel' ? -0.18 : 0.3);
        if (plan?.feet[key]) pitch += (plan.feet[key].pitch - pitch) * plan.w;
        if (soles) toeBone.quaternion.copy(soles[key].toeRest);
        // Pitch and toes bend about the foot's own left (not the body's: a foot turned well away
        // from the body would otherwise pitch its toes into the floor).
        const fy = footYaw(key);
        const left = _footLeft.set(Math.cos(fy), 0, -Math.sin(fy));
        _dir.copy(rest).applyAxisAngle(UP_W, fy);
        _dir.applyAxisAngle(left, pitch);
        alignBone(foot, toeBone, _dir);
        if (!soles) return;
        // Level the sole across (the leg's twist would otherwise tip the foot onto its edge).
        _b.copy(soles[key].across).transformDirection(foot.matrixWorld);
        _ikV.crossVectors(_dir, UP_W).normalize();
        if (_ikV.dot(_b) < 0) _ikV.negate();
        _b.addScaledVector(_dir, -_b.dot(_dir)).normalize();
        rotateBoneWorld(foot, _dir, Math.atan2(_ikP.crossVectors(_b, _ikV).dot(_dir), _b.dot(_ikV)));
        // Standing, the toes stay flat on the floor whenever the heel is up (pivots, steps).
        const tb = toeBend(u, pitch);
        rotateBoneWorld(toeBone, left, plan?.feet[key] ? tb + (-Math.max(0, pitch) - tb) * plan.w : tb);
      };
      const poseLeg = (key, up, low, u) => {
        const a = legAngles(u);
        alignBone(up, low, _dir.copy(_fwd).multiplyScalar(Math.sin(a.thigh)).setY(-Math.cos(a.thigh)));
        alignBone(low, this.feet[key], _dir.copy(_fwd).multiplyScalar(Math.sin(a.shin)).setY(-Math.cos(a.shin)));
        setFoot(key, u, a.toe);
      };
      const uR = (uL + 0.5) % 1;
      poseLeg('l', L.lUp, L.lLow, uL);
      poseLeg('r', L.rUp, L.rLow, uR);
      // Plant on the floor: the lowest point of either foot (heel, ball or toe tip) touches it.
      // This is what makes the body rise and fall naturally. Jogging has a moment with both
      // feet off the ground between steps: a small hop there.
      if (this.feet?.l && this.feet?.r && this._ankleRestY !== undefined) {
        let low;
        if (soles) {
          low = Infinity;
          for (const key of ['l', 'r']) {
            const sl = soles[key];
            for (const [bone, pt] of [[this.feet[key], sl.heel], [this.feet[key], sl.ball], [this.toes[key], sl.tip]]) {
              bone.localToWorld(_a.copy(pt));
              low = Math.min(low, _a.y - this.groundAt(_a.x, _a.z) - sl.floor);
            }
          }
        } else {
          low = Math.min(this.feet.l.getWorldPosition(_a).y, this.feet.r.getWorldPosition(_b).y) - this._ankleRestY;
        }
        const flight = (u) => (u >= end && u < 0.5 ? Math.sin((Math.PI * (u - end)) / (0.5 - end)) : 0);
        const hop = jog * moving * 0.045 * Math.max(flight(uL), flight(uR));
        this.root.position.y += hop - low;
        this.root.updateMatrixWorld(true);
      }
      // Planted feet stay put. From heel strike to push-off the foot rolls over the floor like a
      // real one: first about the heel (toes coming down), then flat, then about the ball of the
      // foot as the heel lifts, toes flat. Whichever point is carrying the weight is pinned where
      // it touched down, and the leg bends and straightens to keep it there (two-bone IK), so the
      // feet never skate whatever the speed. The pin lets go smoothly just before the toe leaves.
      if (this.feet?.l && this.feet?.r) {
        const locks = (w._locks ??= {});
        const targets = {};
        // When a foot lets go it keeps the offset between where it was pinned and where the gait
        // has it (and its heading), fading that out over the first part of the swing, once the
        // toes are off the floor, instead of sliding it away while they're still down.
        const lifted = (w._lifted ??= {});
        const fadeIn = (u) => 1 - THREE.MathUtils.smoothstep(u, end, end + 0.35 * (1 - end));
        const aim = (key, u) => {
          if (u >= end || moving < 0.12) {
            const lk = locks[key];
            if (lk?.off && moving >= 0.12) lifted[key] = { off: lk.off.clone(), yaw: footYaw(key), hold: 1 };
            locks[key] = null;
            const lf = lifted[key];
            if (!lf) return;
            lf.hold = u >= end && moving >= 0.12 ? fadeIn(u) : 0;
            if (lf.hold <= 0) return void (lifted[key] = null);
            const pitch = legAngles(u).toe;
            setFoot(key, u, pitch);
            return void (targets[key] = _pin[key].copy(this.feet[key].getWorldPosition(_a)).addScaledVector(lf.off, lf.hold));
          }
          lifted[key] = null;
          if (locks[key]) locks[key].hold = 1;
          const foot = this.feet[key];
          const pitch = legAngles(u).toe;
          setFoot(key, u, pitch);
          foot.getWorldPosition(_a);
          if (!soles) {
            const lk = (locks[key] ??= { x: _a.x, z: _a.z });
            targets[key] = _pin[key].set(lk.x, _a.y, lk.z);
            return void (lk.off ??= new THREE.Vector3()).subVectors(targets[key], _a);
          }
          const sl = soles[key];
          let lk = locks[key];
          if (!lk) {
            const mode = pitch > 0 ? 'ball' : 'heel';
            foot.localToWorld(_b.copy(sl[mode]));
            lk = locks[key] = { x: _b.x, z: _b.z, mode, yaw: footYaw(key), hold: 1 };
            // Setting off from standing: the foot is where it was planted, not where the gait has it.
            const ov = plan?.feet[key];
            if (ov && !plan.step) {
              lk.x += ov.x - _a.x;
              lk.z += ov.z - _a.z;
            }
          } else if (lk.mode === 'heel' && pitch > 0) {
            // The heel starts to lift: hand the pin over to the ball of the (flat) foot.
            foot.localToWorld(_b.copy(sl.ball));
            foot.localToWorld(_ikP.copy(sl.heel));
            lk.x += _b.x - _ikP.x;
            lk.z += _b.z - _ikP.z;
            lk.mode = 'ball';
          }
          // Ankle = pinned contact point + (ankle − contact point) for the foot at this angle.
          foot.localToWorld(_b.copy(sl[lk.mode]));
          targets[key] = _pin[key].set(lk.x + _a.x - _b.x, this.groundAt(lk.x, lk.z) + sl.floor + _a.y - _b.y, lk.z + _a.z - _b.z);
          (lk.off ??= new THREE.Vector3()).subVectors(targets[key], _a);
        };
        const legsOf = { l: [L.lUp, L.lLow], r: [L.rUp, L.rLow] };
        aim('l', uL);
        aim('r', uR);
        // Standing: the feet go where _planFeet has planted them (or along a step), blending in
        // as the walk winds down.
        if (plan) {
          for (const key of ['l', 'r']) {
            const ov = plan.feet[key];
            if (!ov) continue;
            const u = key === 'l' ? uL : uR;
            setFoot(key, u, legAngles(u).toe);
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
          const [up, low] = legsOf[key];
          up.getWorldPosition(_a);
          low.getWorldPosition(_b);
          const reach = (_a.distanceTo(_b) + _b.distanceTo(this.feet[key].getWorldPosition(_ikP))) * 0.998;
          const t = targets[key];
          const h2 = (t.x - _a.x) ** 2 + (t.z - _a.z) ** 2;
          if (h2 < reach * reach) drop = Math.max(drop, _a.y - t.y - Math.sqrt(reach * reach - h2));
        }
        // ...and a swinging foot about to land: the hips come down over the end of the swing so
        // the heel reaches the floor as it lands, instead of the body dropping all at once (a hard,
        // stompy step) when the heel is pinned.
        if (soles && moving >= 0.12) {
          for (const key of ['l', 'r']) {
            const u = key === 'l' ? uL : uR;
            if (locks[key] || targets[key] || u < end) continue;
            const k = THREE.MathUtils.smoothstep(u, end + 0.45 * (1 - end), 1);
            if (k <= 0) continue;
            const [up, low] = legsOf[key];
            const foot = this.feet[key];
            up.getWorldPosition(_a);
            low.getWorldPosition(_b);
            const reach = (_a.distanceTo(_b) + _b.distanceTo(foot.getWorldPosition(_ikP))) * 0.998;
            foot.localToWorld(_ikK.copy(soles[key].heel));
            const ty = this.groundAt(_ikK.x, _ikK.z) + soles[key].floor + _ikP.y - _ikK.y;
            const h2 = (_ikP.x - _a.x) ** 2 + (_ikP.z - _a.z) ** 2;
            if (h2 < reach * reach) drop = Math.max(drop, k * (_a.y - ty - Math.sqrt(reach * reach - h2)));
          }
        }
        // Soften the bob: vaulting over a straight stance leg lifts the hips ~6 cm. Keep about
        // 60% of the rise above the bottom of the stride (the stance knee bends a touch more).
        // Only ever lowered, so a planted foot always stays in reach.
        const rawY = this.root.position.y - drop;
        w._yBase = Math.min(rawY, (w._yBase ?? rawY) + dt * 0.08);
        const soften = Math.max(0, rawY - w._yBase) * 0.4 * moving * (1 - jog);
        // The hips go down at once when a foot needs them to. Stopping (the feet letting go of
        // their pins), they come back up over ~0.1 s rather than popping up in a frame; walking,
        // they follow the stride.
        const sink = drop + soften;
        w._sink = Math.max(sink, (w._sink ?? sink) + (sink - (w._sink ?? sink)) * Math.min(1, dt * (10 + 50 * moving)));
        if (w._sink > 0) {
          this.root.position.y -= w._sink;
          this.root.updateMatrixWorld(true);
        }
        // The IK foot solver. Each foot has a world-space ankle target (from its pinned contact
        // point, its standing plant or step, or the gait for a swinging foot), and is solved:
        //  1. two-bone IK, thigh and shin, with the knee's pole vector pointing forward, between
        //     where the body and the foot face (a turned-out foot turns its knee);
        //  2. ankle alignment: the foot is set to its own world heading and pitch, sole level across;
        //  3. ground correction: no heel, ball or toe tip goes below the ground under it. A planted
        //     foot bends its toes up to lie on the floor, or rises if the heel or ball is under; a
        //     swinging foot is lifted clear (with a little clearance mid-swing, so slow steps
        //     don't scuff), and the leg is solved again.
        const kneeDir = (key) => {
          const m = yaw + wrap(footYaw(key) - yaw) * 0.6;
          return _knee.set(Math.sin(m), 0, Math.cos(m));
        };
        const footIK = (key, target) => {
          const [up, low] = legsOf[key];
          const foot = this.feet[key];
          const u = key === 'l' ? uL : uR;
          solveLeg(up, low, foot, target, kneeDir(key));
          setFoot(key, u, legAngles(u).toe);
          if (!soles) return;
          const sl = soles[key];
          const planted = !!locks[key] || (plan?.feet[key] && plan.w > 0.5);
          const clear = planted || u < end ? 0 : (0.008 + 0.02 * Math.sin((Math.PI * (u - end)) / (1 - end))) * s * Math.min(1, moving * 4);
          const under = (bone, pt) => {
            bone.localToWorld(_gc.copy(pt));
            return this.groundAt(_gc.x, _gc.z) + sl.floor + clear - _gc.y;
          };
          const heelBall = Math.max(under(foot, sl.heel), under(foot, sl.ball));
          const raise = planted ? heelBall : Math.max(heelBall, under(this.toes[key], sl.tip));
          if (raise > 0.001) {
            solveLeg(up, low, foot, foot.getWorldPosition(_b).setY(_b.y + raise), kneeDir(key));
            setFoot(key, u, legAngles(u).toe);
          }
          // Toes of a planted foot: bend up just enough to lie on the floor.
          const tip = under(this.toes[key], sl.tip);
          if (planted && tip > 0.001) {
            const toe = this.toes[key];
            toe.getWorldPosition(_b);
            toe.localToWorld(_gc.copy(sl.tip));
            const len = _b.distanceTo(_gc);
            if (len > 1e-3) rotateBoneWorld(toe, _footLeft.set(Math.cos(footYaw(key)), 0, -Math.sin(footYaw(key))), -Math.asin(Math.min(1, tip / len)));
          }
        };
        for (const key of ['l', 'r']) footIK(key, targets[key] ?? this.feet[key].getWorldPosition(_pin[key]));
      }
      // Upper body: a slight forward lean (more jogging), level shoulders against the pelvis
      // drop, the chest counter-turning against the pelvis, and a small bounce of the torso on
      // each heel strike. Standing still: breathe.
      if (this.bones) {
        const bounce = Math.max(0, Math.cos(ph * 2 - Math.PI)) * 0.03 * moving;
        const inertia = THREE.MathUtils.clamp(w._acc * 0.03, -0.14, 0.1);
        // (Positive about the left axis is forward, as leaning over the table below. These were
        // negated, which had him walking leaning back with his head behind his hips.)
        rotateBoneWorld(this.bones.spine, _axis, 0.13 * moving + 0.08 * jog + bounce + inertia + 0.015 * drift(w.t, this._seed + 5) * moving);
        rotateBoneWorld(this.bones.spine, _fwd, -Math.cos(ph - 1.1 * Math.PI) * 0.04 * moving);
      }
      // Turning is layered through the body: the head and eyes lead (the look-at turns toward
      // the root target), then the chest and spine twist toward it, and the hips (the root) come
      // round last. While stepping round in place the pelvis winds up a touch against the turn.
      const lead = THREE.MathUtils.clamp(wrap(w.yaw - yaw), -1.1, 1.1);
      if (this.bones) rotateBoneWorld(this.bones.spine, UP_W, lead * 0.2 - (plan?.step ? w._bodyVel * 0.03 : 0));
      if (this.chest) rotateBoneWorld(this.chest, UP_W, lead * 0.28);
      if (this.chest) rotateBoneWorld(this.chest, UP_W, Math.sin(ph - 0.2) * (0.15 + 0.05 * jog) * moving * (1 + 0.15 * drift(w.t, this._seed + 6)));
      if (this.chest) rotateBoneWorld(this.chest, _axis, Math.sin(w.t * 1.6) * 0.012 * (0.4 + idle));
      // Head: steady while the body twists, and looks a little into a turn.
      if (this.head) {
        rotateBoneWorld(this.head, UP_W, -Math.sin(ph - 0.2) * 0.07 * moving + THREE.MathUtils.clamp(w._yawRate * 0.12, -0.3, 0.3));
        rotateBoneWorld(this.head, _fwd, -bank * 0.6);
        // The head rides forward with the lean but keeps the eyes up on where he's going.
        rotateBoneWorld(this.head, _axis, -(0.13 * moving + 0.08 * jog) * 0.6);
      }
    }

    if (this.bones) {
      const b = this.bones;
      // Arms swing opposite the legs like loose pendulums: a beat behind the legs, further
      // forward than back, the forward hand rising (elbow bends) and drifting toward the body's
      // middle, the back hand straighter and out a little. Jogging: elbows bent ~90°, faster.
      const lag = 0.35 - 0.2 * jog;
      const swing = Math.sin(ph - lag) * (0.2 + 0.1 * jog) * moving * this._gaitVar * (1 + 0.12 * drift(w.t, this._seed + 4));
      const hand = (sideX, sgn) => {
        const raw = swing * sgn * (1 + this._armBias * sgn);
        const f = raw > 0 ? raw : raw * 0.7;
        const fwdK = Math.max(0, f) / 0.3;
        const x = sideX * (1 - 0.22 * fwdK + 0.08 * Math.max(0, -f) / 0.2 - 0.12 * jog);
        // Jogging the hands ride high and close (elbows bent): the swing is shorter and lifted,
        // not the walking pendulum reaching out in front.
        const y = 0.86 + Math.max(0, f) * (0.42 - 0.12 * jog) + 0.24 * jog + Math.sin(w.t * 1.6) * 0.004 * idle;
        const z = f * (1 - 0.6 * jog) + 0.03 + 0.05 * jog;
        this._ikTarget.set(x * s, y * s, z * s).applyMatrix4(this.root.matrixWorld);
      };
      // Two-bone IK with the elbow aimed back and a little out, so it bends like an elbow
      // whatever the swing (a free CCD solve lets it flare sideways).
      _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      const burn = this._burn ? this._burnPose(dt, s) : null;
      if (burn) {
        // Elbows point down and out while the hands are up by the chest and face.
        this._ikTarget.copy(_burnL).multiplyScalar(s).applyMatrix4(this.root.matrixWorld);
        solveLeg(b.leftArm, b.leftForeArm, b.leftHand, this._ikTarget, _a.set(0, -1, 0).addScaledVector(_fwd, -0.4).addScaledVector(_axis, 0.5));
        this._ikTarget.copy(_burnR).multiplyScalar(s).applyMatrix4(this.root.matrixWorld);
        solveLeg(b.rightArm, b.rightForeArm, b.rightHand, this._ikTarget, _a.set(0, -1, 0).addScaledVector(_fwd, -0.4).addScaledVector(_axis, -0.5));
        rotateBoneWorld(b.rightHand, _axis, burn.flap);
        return;
      }
      hand(0.21, -1); // left hand forward with the right leg (sin < 0)
      solveLeg(b.leftArm, b.leftForeArm, b.leftHand, this._ikTarget, _a.copy(_fwd).negate().addScaledVector(_axis, 0.35));
      hand(-0.21, 1);
      solveLeg(b.rightArm, b.rightForeArm, b.rightHand, this._ikTarget, _a.copy(_fwd).negate().addScaledVector(_axis, -0.35));
      // Loose wrists: each hand trails its arm's swing a beat behind instead of riding rigidly.
      const trail = Math.cos(ph - lag - 0.5) * (0.22 - 0.1 * jog) * moving;
      rotateBoneWorld(b.leftHand, _axis, -trail);
      rotateBoneWorld(b.rightHand, _axis, trail);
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
    const jog = clamp((w.speed - 1.6) / 1.7, 0, 1);
    // Walking, the body always follows. Standing, it commits once the target is far enough
    // round, then finishes the turn.
    if (moving > 0.3 || Math.abs(err) > TURN.start) w._turning = true;
    else if (Math.abs(err) < 0.03 && Math.abs(w._bodyVel) < 0.2) w._turning = false;
    const goal = w._turning ? err : 0;
    const k = lerp(TURN.kStand, TURN.kWalk, moving);
    const maxV = lerp(TURN.vStand, TURN.vWalk, moving) + (TURN.vJog - TURN.vWalk) * jog;
    const maxA = lerp(TURN.aStand, TURN.aWalk, moving);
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
  _planFeet(dt, yaw, moving) {
    const w = this.walk;
    const homeL = this._ankleHome;
    const sw = 1 - THREE.MathUtils.smoothstep(moving, 0.08, 0.22);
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
          dur: 0.3 + 0.08 * Math.min(1, turnLeft / 1.5),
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
    const k = anim.mode === 'sit' ? lin : 1 - lin;
    // Path: the standing spot → just in front of the seat (turning to face away from the
    // chair) → back and down onto the seat. Standing up ends wherever walk.pos now is.
    const frontX = st.x + Math.sin(st.yaw) * 0.2;
    const frontZ = st.z + Math.cos(st.yaw) * 0.2;
    const end = anim.mode === 'sit' ? anim.from : { x: w.pos.x, z: w.pos.z, yaw: w.yaw };
    let x, z, yaw;
    if (k < 0.35) {
      const u = smooth(k / 0.35);
      x = end.x + (frontX - end.x) * u;
      z = end.z + (frontZ - end.z) * u;
      const dy = Math.atan2(Math.sin(st.yaw - end.yaw), Math.cos(st.yaw - end.yaw));
      yaw = end.yaw + dy * u;
    } else {
      const u = smooth((k - 0.35) / 0.65);
      x = frontX + (st.x - frontX) * u;
      z = frontZ + (st.z - frontZ) * u;
      yaw = st.yaw;
    }
    // Lowering happens in the second half; standing up rises a little quicker (a push-off).
    const down = smooth(clamp01((k - 0.3) / 0.62));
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
    if (this.legs) {
      // Absolute leg angles in the body's forward plane (same scheme as walking): standing
      // straight → knees bent with the shins tipped back under the body → seated.
      const L = this.legs;
      _fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
      const thigh = (4 + 78 * down) * D;
      const shin = (-6 * down - 30 * bump) * D;
      for (const [up, low] of [[L.lUp, L.lLow], [L.rUp, L.rLow]]) {
        const feet = up === L.lUp ? this.feet?.l : this.feet?.r;
        alignBone(up, low, _dir.copy(_fwd).multiplyScalar(Math.sin(thigh)).setY(-Math.cos(thigh)));
        // On a low seat (lounge chair, beanbag) shins hanging straight down would go through the
        // floor: swing them forward just enough that the ankle stays at its standing height.
        let a = shin;
        if (feet) {
          low.getWorldPosition(_a);
          const len = _a.distanceTo(feet.getWorldPosition(_b));
          if (this._ankleRestY !== undefined) {
            const drop = _a.y - this._ankleRestY;
            if (len > 1e-3 && drop < len * Math.cos(a)) a = Math.max(a, Math.acos(Math.max(-1, Math.min(1, drop / len))));
          }
          // Couches and booths are solid down to the floor: on the way down (and back up) the
          // shins mustn't swing back under the seat, so the ankles stay in front of its edge.
          if (st.edge != null && len > 1e-3) {
            const kneeF = (_a.x - st.x) * _fwd.x + (_a.z - st.z) * _fwd.z;
            const need = (st.edge + 0.06 - kneeF) / len;
            if (need > -1) a = Math.max(a, Math.asin(Math.min(1, need)));
          }
          a = Math.min(a, 80 * D);
        }
        alignBone(low, feet, _dir.copy(_fwd).multiplyScalar(Math.sin(a)).setY(-Math.cos(a)));
      }
    }
    // Arms: hang at the sides while moving; on the table (or lap) once seated.
    const seated = k >= 0.999;
    if (!seated) {
      if (this.bones) {
        const b = this.bones;
        rotateBoneWorld(b.spine, _axis, 0.05 + 0.5 * bump + 0.07 * down);
        const s = this.def.height / 1.78;
        // Hands drift forward as you lean (reaching for the armrests / pushing off them).
        const hand = (sideX) => this._ikTarget.set(sideX * s, (0.84 - 0.12 * bump) * s, (0.06 + 0.22 * bump) * s).applyMatrix4(this.root.matrixWorld);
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
    const fx = Math.sin(w.yaw);
    const fz = Math.cos(w.yaw);
    // Leaning away from a neighbour's big head (set by Explore._leanSeatedHeads; + = left).
    if (this.headLean) rotateBoneWorld(b.spine, _fwd.set(fx, 0, fz), -this.headLean);
    const cx = w.pos.x + fx * 0.3;
    const cz = w.pos.z + fz * 0.3;
    const y = (st.table?.top ?? 0.75) + 0.035;
    // _axis is the character's left.
    const place = (side) => this._ikTarget.set(cx + _axis.x * 0.17 * side, y, cz + _axis.z * 0.17 * side);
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

  // ---------------------------------------------------------------- update

  update(dt) {
    this._updateHead(dt);
    if (this.walk) {
      this._updateWalk(dt);
      return this._updateFace(dt);
    }
    const p = this.paddle.position;
    // Body stands beside the paddle on the side opposite the racket hand.
    const targetX = p.x + this.facing * this.hand * 0.24 + this._reach.x;
    this.root.position.x += (targetX - this.root.position.x) * Math.min(1, dt * 8);
    this.root.position.z = this.hitPlaneZ - this.facing * 0.3 + this._reach.z;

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

  _poseModel(dt) {
    if (this._emote) this.mixer.update(dt);
    else {
      for (const [bone, pos, quat] of this._rest) {
        bone.position.copy(pos);
        bone.quaternion.copy(quat);
      }
    }
    this.model.updateMatrixWorld(true);
    if (!this.bones) return;
    const b = this.bones;

    if (this._emote) {
      // Paddle rides in the hand during emotes (visual only — gameplay position is untouched).
      (this.hand > 0 ? b.rightHand : b.leftHand).getWorldPosition(_a);
      this.paddle.pivot.position.copy(_a.sub(this.paddle.position));
      this.paddle.group.updateMatrixWorld(true);
      return;
    }

    const s = this.def.height / 1.78;
    // Racket hand on the paddle grip (swing rotation included via the pivot).
    // The spine joins the chain at low weight, so low balls make them lean in.
    const [racket, off] = this.hand > 0
      ? [[b.rightArm, b.rightForeArm, b.rightHand], [b.leftArm, b.leftForeArm, b.leftHand]]
      : [[b.leftArm, b.leftForeArm, b.leftHand], [b.rightArm, b.rightForeArm, b.rightHand]];
    this.paddle.getGripWorld(this._ikTarget, -0.12);
    solveCCD([b.spine, racket[0], racket[1]], racket[2], this._ikTarget, 8, [0.35, 1, 1]);
    // Still short? Step the body toward the paddle over the next frames (xz only).
    racket[2].getWorldPosition(_a);
    _b.subVectors(this._ikTarget, _a);
    this._reach.x += _b.x * Math.min(1, dt * 6);
    this._reach.z += _b.z * Math.min(1, dt * 6);
    this._reach.multiplyScalar(1 - Math.min(1, dt * 0.5)).clampLength(0, 0.45);
    // Off hand hangs relaxed by the hip (local +X is the character's left).
    this._ikTarget.set(0.24 * s * this.hand, 0.86 * s, 0.08 * s).applyMatrix4(this.root.matrixWorld);
    solveCCD([off[0], off[1]], off[2], this._ikTarget);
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

  /**
   * The rig has no finger bones, so the hands were modelled flat with the fingers straight.
   * Bake a morph target per hand that curls the fingers, from the knuckles to the tips, toward
   * the palm in a smooth arc (a relaxed hand), and set it: hands hang loosely curled, not open.
   * Bind space: the hand's direction is wrist → fingertips, the palm side its thinnest axis.
   */
  _addHandCurl(model, { knuckle = 0.5, curl = 1.75, amount = 1 } = {}) {
    let mesh = null;
    model.traverse((o) => o.isSkinnedMesh && !mesh && (mesh = o));
    const geo = mesh?.geometry;
    if (!geo?.attributes.skinIndex || geo.userData.handCurl) return;
    const bones = mesh.skeleton.bones;
    const idx = (n) => bones.findIndex((b) => b.name === n);
    const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
    // (Not bindMatrixInverse: in 'attached' mode three keeps that as the mesh's current world inverse.)
    const bind = mesh.bindMatrix, unbind = mesh.bindMatrix.clone().invert();
    const origin = (i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert());
    const v = new THREE.Vector3();
    const relative = geo.morphTargetsRelative || !geo.morphAttributes.position?.length;
    const targets = {};
    for (const [key, hand, fore] of [['handCurlL', 'LeftHand', 'LeftForeArm'], ['handCurlR', 'RightHand', 'RightForeArm']]) {
      const h = idx(hand), f = idx(fore);
      if (h < 0 || f < 0) continue;
      const W = origin(h);
      const d = W.clone().sub(origin(f)).normalize();
      // The hand's vertices (bind space) and how much of each the hand bone carries.
      const pts = [];
      for (let i = 0; i < P.count; i++) {
        let wh = 0;
        for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === h) wh += SW.getComponent(i, k);
        if (wh > 0.05) pts.push([i, wh, v.fromBufferAttribute(P, i).applyMatrix4(bind).clone()]);
      }
      if (pts.length < 20) continue;
      let len = 0;
      for (const [, , p] of pts) len = Math.max(len, p.clone().sub(W).dot(d));
      // Refine the direction toward the middle of the fingers.
      const tip = new THREE.Vector3();
      let nt = 0;
      for (const [, , p] of pts) if (p.clone().sub(W).dot(d) > 0.75 * len) tip.add(p), nt++;
      if (nt) d.copy(tip.divideScalar(nt).sub(W).normalize());
      len = 0;
      for (const [, , p] of pts) len = Math.max(len, p.clone().sub(W).dot(d));
      // Palm normal: the thinnest direction across the fingers (2D PCA perpendicular to d).
      const e1 = new THREE.Vector3(0, 1, 0).cross(d);
      if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0).cross(d);
      e1.normalize();
      const e2 = d.clone().cross(e1).normalize();
      let sxx = 0, syy = 0, sxy = 0, mx = 0, my = 0, n = 0;
      const fing = pts.filter(([, , p]) => p.clone().sub(W).dot(d) > knuckle * len);
      for (const [, , p] of fing) { const q = p.clone().sub(W); mx += q.dot(e1); my += q.dot(e2); n++; }
      mx /= n; my /= n;
      for (const [, , p] of fing) { const q = p.clone().sub(W); const x = q.dot(e1) - mx, y = q.dot(e2) - my; sxx += x * x; syy += y * y; sxy += x * y; }
      const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy) + Math.PI / 2; // minor axis
      const nrm = e1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e2, Math.sin(ang)).normalize();
      // The palm faces in toward the body (and down) at rest.
      const inward = new THREE.Vector3(-Math.sign(W.x || 1), -0.3, 0);
      if (nrm.dot(inward) < 0) nrm.negate();
      const lat = d.clone().cross(nrm).normalize();
      const mid = fing.reduce((sum, [, , p]) => sum + p.clone().sub(W).dot(nrm), 0) / fing.length;
      const a0 = knuckle * len, fl = len - a0, c = curl / fl, R = 1 / c;
      const delta = new Float32Array(P.count * 3);
      for (const [i, wh, p] of pts) {
        const q = p.clone().sub(W);
        const a = q.dot(d);
        if (a <= a0) continue;
        const nn = q.dot(nrm) - mid, l = q.dot(lat);
        const th = c * (a - a0);
        const na = a0 + (R - nn) * Math.sin(th);
        const nn2 = R - (R - nn) * Math.cos(th);
        const np = W.clone().addScaledVector(d, na).addScaledVector(nrm, nn2 + mid).addScaledVector(lat, l);
        // Back to geometry space; weighted by how much the hand bone carries the vertex.
        const g0 = p.clone().applyMatrix4(unbind), g1 = np.applyMatrix4(unbind);
        g1.sub(g0).multiplyScalar(Math.min(1, wh));
        delta[i * 3] = g1.x; delta[i * 3 + 1] = g1.y; delta[i * 3 + 2] = g1.z;
      }
      if (!relative) for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) delta[i * 3 + k] += P.array[i * 3 + k];
      targets[key] = new THREE.BufferAttribute(delta, 3);
    }
    if (!Object.keys(targets).length) return;
    geo.morphAttributes.position ??= [];
    geo.morphTargetsRelative = relative;
    const normals = geo.morphAttributes.normal;
    mesh.morphTargetDictionary ??= {};
    mesh.morphTargetInfluences ??= [];
    for (const [key, attr] of Object.entries(targets)) {
      mesh.morphTargetDictionary[key] = geo.morphAttributes.position.length;
      geo.morphAttributes.position.push(attr);
      if (normals) normals.push(new THREE.BufferAttribute(new Float32Array(P.count * 3), 3));
      mesh.morphTargetInfluences.push(amount);
    }
    // Other morph attributes (the jaw's colour) need an entry per target too.
    for (const [name, list] of Object.entries(geo.morphAttributes)) {
      if (name === 'position' || name === 'normal') continue;
      while (list.length < geo.morphAttributes.position.length) list.push(new THREE.BufferAttribute(new Float32Array(list[0].count * list[0].itemSize), list[0].itemSize));
    }
    geo.userData.handCurl = true;
    this._hands = { mesh, amount };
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
      // Reaching (moving a chess piece): watch the hand's target. Seated: the table.
      if (w.reach && w.reach.t > 0) return w.reach.point;
      const st = this._seatAnim?.st;
      if (w.sit && st?.table) return _lookP.set(st.table.x ?? st.x, st.table.top ?? 0.75, st.table.z ?? st.z);
      // Turning: the head leads, looking toward the root target (a little further out, at eye level).
      if (!w.sit && w.rootTarget && w._body !== undefined && Math.abs(wrap(w.yaw - w._body)) > 0.3) {
        return _lookP.set(w.pos.x + Math.sin(w.yaw) * 3, this.def.height * 0.9, w.pos.z + Math.cos(w.yaw) * 3);
      }
    }
    {
      // Walking about (or waiting at the table): the nearest person close by and in front.
      let best = null;
      let bd = w ? 4 : 8;
      for (const o of g?.players ?? []) {
        if (o === this || !o.root.visible) continue;
        const d = o.root.position.distanceTo(this.root.position);
        if (d < bd && this._bearing(o.root.position) < 1.3) (best = o), (bd = d);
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
    let ty = wd.yaw;
    let tp = wd.pitch;
    let stiff = 45;
    if (target) {
      this.headSphere(_fp) || this.head.getWorldPosition(_fp);
      _fv.subVectors(target, _fp).applyQuaternion(_fq);
      // Necks turn about 70° each way and look up and down less.
      ty = clamp(Math.atan2(_fv.x, _fv.z), -1.2, 1.2) + wd.yaw * 0.15;
      tp = clamp(Math.atan2(_fv.y, Math.hypot(_fv.x, _fv.z)), -0.6, 0.4) + wd.pitch * 0.2;
      ty -= yaw0;
      tp -= pitch0;
      if (target === this.game?.ball?.pos) stiff = 110; // tracking the ball: quicker
    }
    ty = clamp(ty, -1.3, 1.3);
    tp = clamp(tp, -0.7, 0.5);
    // A big change of gaze often comes with a blink.
    if (Math.abs(ty - f.yaw) > 0.6 && f.blink.t < 0 && Math.random() < dt * 20) f.blink.next = 0;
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
