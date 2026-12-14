import * as THREE from 'three';
import data from './walkClips.json';

/**
 * Plays the recorded idle, walk, jog and sprint (walkClips.json, baked from motion capture by
 * tools/assets/mocap/bake.mjs) on a character's skeleton, blended by weight.
 *
 * The clips say how far each joint is turned from a standard T-pose, in the body's frame, so
 * each character only needs its own rest pose lined up with that T-pose, done once here. The
 * walk, the jog and the sprint are one stride each, starting as the left foot lands.
 */
const J = Object.fromEntries(data.joints.map((n, i) => [n, i]));
/** Where each joint is in a pose's list (MocapPose.q). */
export const JOINT = J;
const CLIPS = Object.fromEntries(
  Object.entries(data.clips).map(([name, c]) => {
    const bytes = Uint8Array.from(atob(c.rot), (ch) => ch.charCodeAt(0));
    return [name, { ...c, rot: new Int16Array(bytes.buffer) }];
  })
);
/** Each joint's parent in the chain; the limbs' next joint, to see which way they point at rest. */
const PARENT = {
  Spine02: 'Hips', Spine01: 'Spine02', Spine: 'Spine01', neck: 'Spine', Head: 'neck',
  LeftShoulder: 'Spine', LeftArm: 'LeftShoulder', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm',
  RightShoulder: 'Spine', RightArm: 'RightShoulder', RightForeArm: 'RightArm', RightHand: 'RightForeArm',
  LeftUpLeg: 'Hips', LeftLeg: 'LeftUpLeg', LeftFoot: 'LeftLeg',
  RightUpLeg: 'Hips', RightLeg: 'RightUpLeg', RightFoot: 'RightLeg',
};
const NEXT = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' };

/** The ways of getting about, slowest first. A `pace` says how far along them you are: 0 walking, 1 jogging, 2 sprinting. */
const GAITS = ['walk', 'jog', 'sprint'];
/** The pace that goes with a speed (m/s). */
export function paceAt(speed) {
  const { clamp } = THREE.MathUtils;
  return clamp((speed - 1.6) / 1.7, 0, 1) + clamp((speed - 3.4) / 1.5, 0, 1);
}

/**
 * How much of the recorded knee bend to take out of a leg that's carrying weight: motion capture
 * reads knees as more bent than they look, and the walker's gave more than most people's do.
 */
const STRAIGHTEN = { walk: 0.55, jog: 0.45, sprint: 0.45 };
/**
 * How freely the hips' height is reshaped through a step, on top of being raised or lowered as a
 * whole (the smaller, the freer). Walking, it has to be: that's what keeps both feet in reach
 * while they're both down. Running, the recorded bounce is the thing to keep.
 */
const RESHAPE = { walk: 0.01, jog: 3, sprint: 3 };
/**
 * Pushing off, a leg at full stretch reaches further by lifting its heel, rolling over the ball of
 * the foot (Character does it, as far as each step needs). How much of that to count on (rad) when
 * working out how high the hips can ride.
 */
const PUSH_OFF = 0.45;

const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();

export class MocapPose {
  /** `root` is the character's group (facing +Z in its own frame) with `model` in it, at rest. */
  static create(root, model) {
    const bones = data.joints.map((n) => model.getObjectByName(n));
    return bones.every(Boolean) ? new MocapPose(root, bones) : null;
  }

  constructor(root, bones) {
    this.toes = { l: 'Left', r: 'Right' };
    for (const key in this.toes) this.toes[key] = root.getObjectByName(`${this.toes[key]}ToeBase`);
    this.root = root;
    this.bones = bones;
    root.updateMatrixWorld(true);
    const inv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const q = bones.map((b) => b.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv));
    const at = (n) => root.worldToLocal(bones[J[n]].getWorldPosition(new THREE.Vector3()));
    const dir = (a, b) => at(b).sub(at(a)).normalize();

    // The legs. Straight in the recordings has to mean straight as the character was modelled, and
    // its skeleton doesn't say so: riggers put the knee joint toward the front of the knee and the
    // ankle wherever in the foot, so the thigh and shin bones of a visibly straight leg are at an
    // angle (some 20° here), and not the same angle left and right. So a leg is lined up whole,
    // hip to ankle, by the average of the two sides: the same recorded pose then looks the same on
    // both, and a recorded straight knee is a straight one, not one bent backwards.
    const line = (side) => at(`${side}Foot`).sub(at(`${side}UpLeg`));
    const [ll, lr] = [line('Left'), line('Right')];
    const down = new THREE.Vector3((ll.x - lr.x) / 2, (ll.y + lr.y) / 2, (ll.z + lr.z) / 2).normalize();
    const legFix = {
      Left: new THREE.Quaternion().setFromUnitVectors(down, _v.set(0, -1, 0)),
      Right: new THREE.Quaternion().setFromUnitVectors(down.clone().setX(-down.x), _v.set(0, -1, 0)),
    };
    /** How long each leg is, hip to ankle, at its straightest (m), and the two on average. */
    this.straight = { l: ll.length(), r: lr.length() };
    this.leg = (this.straight.l + this.straight.r) / 2;

    /** Per joint: its rest orientation, as it is and (below)… */
    this.restRaw = q;
    /** …once the rest pose is lined up with the T-pose. */
    this.rest = data.joints.map((n, i) => {
      const [, side, part] = n.match(/^(Left|Right)(\w+)$/) ?? [];
      const fix = new THREE.Quaternion();
      if (/Arm|Hand/.test(part)) {
        const limb = part === 'Hand' ? 'ForeArm' : part;
        fix.setFromUnitVectors(dir(side + limb, side + NEXT[limb]), _v.set(side === 'Left' ? 1 : -1, 0, 0));
      } else if (/Leg/.test(part)) fix.copy(legFix[side]);
      else if (part === 'Foot') {
        const d = root.worldToLocal(this.toes[side === 'Left' ? 'l' : 'r'].getWorldPosition(new THREE.Vector3())).sub(at(n));
        fix.setFromAxisAngle(UP, -Math.atan2(d.x, d.z));
      }
      return fix.multiply(q[i]);
    });
    this.parent = data.joints.map((n) => J[PARENT[n]] ?? -1);
    const hips = bones[J.Hips];
    this.above = hips.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv).invert();
    this.hipsRest = hips.position.clone();
    this.hipsScale = hips.parent.getWorldScale(new THREE.Vector3()).x;

    /** The blended pose: joint orientations in the body's frame, and the hips' offset (m). */
    this.q = data.joints.map(() => new THREE.Quaternion());
    this.hips = new THREE.Vector3();
    /**
     * How each clip is fitted to this body (see fit): the stride it really covers (m), how much of
     * it a foot is down, and how far to move the hips up and forward, as curves that repeat every
     * step ([1, cos, sin, cos 2, sin 2] weights).
     */
    this.fits = Object.fromEntries(Object.entries(CLIPS).map(([k, c]) => [k, { stride: c.stride * this.leg, stance: c.stance, up: [0, 0, 0, 0, 0], ahead: [0, 0, 0, 0, 0] }]));
    this.meanY = Object.fromEntries(Object.entries(CLIPS).map(([k, c]) => [k, c.hips.reduce((s, v, i) => s + (i % 3 === 1 ? v : 0), 0) / c.frames]));
  }

  /** Stride in metres at full weight, and how much of it a foot is on the floor. */
  stride(pace) {
    return this._between('stride', pace);
  }
  stance(pace) {
    return this._between('stance', pace);
  }
  _between(what, pace) {
    const i = pace > 1 ? 1 : 0;
    return THREE.MathUtils.lerp(this.fits[GAITS[i]][what], this.fits[GAITS[i + 1]][what], pace - i);
  }

  /**
   * Work out the pose: `u` is how far through the stride (0..1, 0 = left heel strike), `t` the
   * time for the idle (s), `moving` 0 standing → 1 on the move, `pace` which way of moving.
   */
  blend(u, t, moving, pace) {
    const parts = [
      ['idle', t / CLIPS.idle.seconds, 1 - moving],
      ...GAITS.map((name, i) => [name, u, moving * Math.max(0, 1 - Math.abs(pace - i))]),
    ].filter((p) => p[2] > 1e-3);
    for (const q of this.q) q.set(0, 0, 0, 0);
    this.hips.set(0, 0, 0);
    for (const [name, at, weight] of parts) {
      const c = CLIPS[name];
      const { up, ahead } = this.fits[name];
      wave(at).forEach((v, i) => {
        this.hips.y += weight * v * up[i];
        this.hips.z += weight * v * ahead[i];
      });
      const x = (at - Math.floor(at)) * c.frames;
      const a = Math.floor(x) % c.frames;
      const b = (a + 1) % c.frames;
      for (const [f, k] of [[a, (1 - x + Math.floor(x)) * weight], [b, (x - Math.floor(x)) * weight]]) {
        this.hips.x += c.hips[f * 3] * this.leg * k;
        this.hips.y += ((c.hips[f * 3 + 1] - this.meanY[name]) * this.leg) * k;
        this.hips.z += c.hips[f * 3 + 2] * this.leg * k;
        let i = f * this.q.length * 4;
        for (const q of this.q) {
          const s = (c.rot[i] * q.x + c.rot[i + 1] * q.y + c.rot[i + 2] * q.z + c.rot[i + 3] * q.w < 0 ? -k : k) / 32767;
          q.x += c.rot[i++] * s;
          q.y += c.rot[i++] * s;
          q.z += c.rot[i++] * s;
          q.w += c.rot[i++] * s;
        }
      }
    }
    for (const q of this.q) q.normalize();
  }

  /** Put the blended pose on the skeleton. */
  apply() {
    const world = (this._world ??= this.q.map(() => new THREE.Quaternion()));
    this.bones.forEach((bone, i) => {
      world[i].copy(this.q[i]).multiply(this.rest[i]);
      const up = this.parent[i];
      bone.quaternion.copy(up < 0 ? this.above : _q.copy(world[up]).invert()).multiply(world[i]);
    });
    const hips = this.bones[J.Hips];
    hips.position.copy(this.hipsRest).add(_v.copy(this.hips).applyQuaternion(this.above).divideScalar(this.hipsScale));
    hips.updateMatrixWorld(true);
  }

  /**
   * Fit the clips to this character's legs, which aren't the actors': work out how far a stride
   * really carries this body, and move the hips (smoothly, the same way every step) so that the
   * feet stay on one spot on the floor, within the legs' reach, all the time they're down (counting
   * on the heel lifting as a foot pushes off). What little is left over is corrected while
   * walking, with IK. `soles` is Character._measureSoles.
   */
  fit(soles) {
    const N = 48;
    const on = (bone, pt) => this.root.worldToLocal(bone.localToWorld(new THREE.Vector3().copy(pt)));
    const pose = (name, u) => {
      this.blend(u, u * CLIPS[name].seconds, name === 'idle' ? 0 : 1, Math.max(0, GAITS.indexOf(name)));
      this.apply();
    };
    const look = (key) => {
      const side = key === 'l' ? 'Left' : 'Right';
      const b = (n) => this.bones[J[side + n]];
      const joint = (n) => on(b(n), _v.set(0, 0, 0));
      const sl = soles[key];
      const heel = on(b('Foot'), sl.heel), ball = on(b('Foot'), sl.ball);
      return { heel, ball, gap: Math.min(heel.y, ball.y) - sl.floor, hip: joint('UpLeg'), ankle: joint('Foot'), heelUp: this.heelUp(key) };
    };
    for (const name of Object.keys(CLIPS)) {
      const f = this.fits[name];
      if (name === 'idle') {
        let sum = 0;
        for (let i = 0; i < N; i++) {
          pose(name, i / N);
          sum += Math.max(look('l').gap, look('r').gap);
        }
        f.up[0] = -sum / N;
        continue;
      }
      // Follow the point each foot stands on (the heel, then the ball) through its time on the
      // floor. It should go back past the body at a steady speed: that speed is the stride, and
      // the hips make up for the rest.
      const down = Math.floor(f.stance * N);
      const follow = (each) => {
        for (const key of ['l', 'r']) {
          let pin = null, ballNow = false, from = down;
          for (let i = 0; i <= down; i++) {
            const u = i / N;
            pose(name, u + (key === 'l' ? 0 : 0.5));
            const p = look(key);
            pin ??= p.heelUp ? p.ball.z : p.heel.z;
            if (p.heelUp && !ballNow && i > 0) pin += p.ball.z - p.heel.z;
            if (p.heelUp && !ballNow) from = i;
            ballNow ||= p.heelUp;
            // (and how far through its time up on the ball of the foot, 0 → 1)
            each(u, (ballNow ? p.ball.z : p.heel.z) - pin, p, ballNow ? (i - from + 1) / (down - from + 1) : 0, key);
          }
        }
      };
      let rows = [];
      const w0 = wave(0);
      follow((u, back) => rows.push([[u, ...wave(u).map((v, i) => v - w0[i]).slice(1)], -back]));
      const [stride, ...ahead] = leastSquares(rows, [0, 0.01, 0.01, 0.01, 0.01]);
      f.stride = stride;
      f.ahead = [0, ...ahead];
      // The hips' height: what gives each leg standing on the floor the bend it was recorded with,
      // or rather a little less (motion capture reads knees as more bent than they look), and
      // never out of its reach.
      rows = [];
      const at = new Map();
      follow((u, back, p, onBall, key) => {
        const slip = -f.stride * u - back;
        const full = this.straight[key];
        const bent = p.hip.distanceTo(p.ankle);
        // How far the hips have to come up (+) or down for the leg to be `leg` long, the heel
        // lifted a further `lift` (rad) over the ball of the foot.
        const raise = (leg, lift = 0) => {
          const y = p.ankle.y - p.ball.y, z = p.ankle.z - p.ball.z;
          const c = Math.cos(lift), n = Math.sin(lift);
          const ay = p.ball.y + y * c - z * n, az = p.ball.z + y * n + z * c;
          const across = (p.ankle.x - p.hip.x) ** 2 + (az + slip - p.hip.z) ** 2;
          return Math.sqrt(Math.max(0, leg * leg - across)) - (p.hip.y - (ay - p.gap));
        };
        const step = Math.round(u * N) % (N / 2);
        if (!at.has(step)) at.set(step, { want: [], most: Infinity });
        const a = at.get(step);
        const lift = PUSH_OFF * onBall;
        a.want.push(raise(Math.min(full * 0.998, bent + (full - bent) * STRAIGHTEN[name]), lift / 2));
        a.most = Math.min(a.most, raise(full * 0.998, lift));
      });
      for (const [i, { want, most }] of at) rows.push([wave(i / N), Math.min(most, want.reduce((s, v) => s + v, 0) / want.length)]);
      f.up = leastSquares(rows, [0, ...Array(4).fill(RESHAPE[name])]);
    }
  }

  /** Whether a foot is up on its ball rather than down on its heel, as recorded. */
  heelUp(side) {
    return this.footPitch(side) > 0.06;
  }

  /** The blended orientation of a foot (side 'l' | 'r'), in the body's frame, into `out`. */
  foot(side, out) {
    const i = J[side === 'l' ? 'LeftFoot' : 'RightFoot'];
    return out.copy(this.q[i]).multiply(this.rest[i]);
  }
  /** The same for the character's own rest pose (standing flat). */
  restFoot(side, out) {
    return out.copy(this.restRaw[J[side === 'l' ? 'LeftFoot' : 'RightFoot']]);
  }

  /** How far a foot's heel is up (+) or its toes are (−), in radians. */
  footPitch(side) {
    return -Math.asin(THREE.MathUtils.clamp(_v.set(0, 0, 1).applyQuaternion(this.q[J[side === 'l' ? 'LeftFoot' : 'RightFoot']]).y, -1, 1));
  }

  /** Which way a knee bends, in the body's frame, into `out`. */
  knee(side, out) {
    return out.set(0, 0, 1).applyQuaternion(this.q[J[side === 'l' ? 'LeftLeg' : 'RightLeg']]);
  }
}

/** The curves a clip's lift is made of: steady, and one and two waves per step (two steps a stride). */
function wave(u) {
  const a = u * Math.PI * 4;
  return [1, Math.cos(a), Math.sin(a), Math.cos(2 * a), Math.sin(2 * a)];
}

/** Weights for the curves that best match rows of [curves, value], each lightly damped by `damp`. */
function leastSquares(rows, damp) {
  const n = damp.length;
  const m = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n + 1 }, (_, c) => rows.reduce((s, [w, v]) => s + w[r] * (c < n ? w[c] : v), 0) + (r === c ? rows.length * damp[r] : 0))
  );
  for (let r = 0; r < n; r++) {
    for (let k = 0; k < n; k++) {
      if (k === r) continue;
      const f = m[k][r] / m[r][r];
      for (let c = r; c <= n; c++) m[k][c] -= f * m[r][c];
    }
  }
  return m.map((row, r) => row[n] / row[r]);
}
