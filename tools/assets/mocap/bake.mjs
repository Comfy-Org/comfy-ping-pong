/**
 * Bake motion capture into the characters' idle, walk, jog and sprint → src/characters/walkClips.json.
 *
 *   node tools/assets/mocap/bake.mjs <folder with the source files>
 *
 * Sources (see README.md here for where to get them):
 *   walk  CMU motion capture library, subject 07 (about 1.35 m/s)
 *   jog   CMU motion capture library, subject 35 (about 3.4 m/s)
 *   sprint  CMU motion capture library, subject 127 (the steps at 4 m/s and up)
 *   idle  100STYLE, Neutral_ID
 *
 * Walk and jog are one stride each (left heel strike to the next), averaged over every clean
 * stride in the recordings and over left and right, so they loop with no seam and no limp. The
 * sprints are too short for whole strides, so that one is put together from single steps.
 *
 * (Don't go by the labels for fast ones: subjects 139, 141 and 143 say 120 fps but were recorded at
 * 60. In the air they "fall" at 40 m/s², and they're really jogs.)
 *
 * What's stored doesn't depend on the skeleton: for each joint, how far it is turned from a
 * standard T-pose (arms out along ±X, legs straight down, facing +Z), in the body's frame. Any
 * character can play it once its own rest pose is lined up with that T-pose (MocapPose.js).
 */
import { readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { readAsf, readAmc } from './asf.mjs';
import { readBvh } from './bvh.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node tools/assets/mocap/bake.mjs <folder with the source files>');
const OUT = path.resolve(import.meta.dirname, '../../../src/characters/walkClips.json');
const N = 48; // samples per stride
const IDLE = { fps: 12, seconds: 9, fade: 2 };

/** Our joint → the bone that drives it, in each source. */
const JOINTS = {
  Hips: ['root', 'Hips'],
  Spine02: ['lowerback', 'Chest'],
  Spine01: ['upperback', 'Chest2'],
  Spine: ['thorax', 'Chest4'],
  neck: ['lowerneck', 'Neck'],
  Head: ['head', 'Head'],
  LeftShoulder: ['lclavicle', 'LeftCollar'],
  LeftArm: ['lhumerus', 'LeftShoulder'],
  LeftForeArm: ['lradius', 'LeftElbow'],
  LeftHand: ['lwrist', 'LeftWrist'],
  RightShoulder: ['rclavicle', 'RightCollar'],
  RightArm: ['rhumerus', 'RightShoulder'],
  RightForeArm: ['rradius', 'RightElbow'],
  RightHand: ['rwrist', 'RightWrist'],
  LeftUpLeg: ['lfemur', 'LeftHip'],
  LeftLeg: ['ltibia', 'LeftKnee'],
  LeftFoot: ['lfoot', 'LeftAnkle'],
  RightUpLeg: ['rfemur', 'RightHip'],
  RightLeg: ['rtibia', 'RightKnee'],
  RightFoot: ['rfoot', 'RightAnkle'],
  // (Not the toes: they're too noisy in the recordings. The game bends them on the floor.)
};
const NAMES = Object.keys(JOINTS);
const other = (n) => (n.startsWith('Left') ? n.replace('Left', 'Right') : n.replace('Right', 'Left'));
/** Where each limb points in the standard T-pose (CMU's rest legs are splayed 20°). */
const tposeDir = (n) =>
  /Arm|Hand/.test(n) ? new THREE.Vector3(n.startsWith('Left') ? 1 : -1, 0, 0) : /UpLeg|Leg$/.test(n) ? new THREE.Vector3(0, -1, 0) : null;

const Y = new THREE.Vector3(0, 1, 0);
const quat = () => new THREE.Quaternion();
const yawOf = (q) => {
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  return Math.atan2(f.x, f.z);
};
const aboutY = (a) => quat().setFromAxisAngle(Y, a);

function mean(qs) {
  const s = [0, 0, 0, 0];
  for (const q of qs) {
    const k = q.dot(qs[0]) < 0 ? -1 : 1;
    q.toArray().forEach((v, i) => (s[i] += v * k));
  }
  return quat().fromArray(s).normalize();
}

/** A pose with left and right swapped. */
const mirror = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
const flipped = (p) => ({ hips: new THREE.Vector3(-p.hips.x, p.hips.y, p.hips.z), q: Object.fromEntries(NAMES.map((n) => [n, mirror(p.q[other(n)])])) });

/** Per joint: from the standard T-pose to a CMU skeleton's rest pose. */
const alignment = (asf) =>
  Object.fromEntries(
    NAMES.map((n) => {
      const d = tposeDir(n);
      return [n, d ? quat().setFromUnitVectors(d, asf.bones[JOINTS[n][0]].dir.clone().normalize()) : quat()];
    })
  );

// ------------------------------------------------------------------ strides

/** Every clean stride in a set of CMU trials, resampled to N + 1 poses in the body's frame. */
function strides(subject, trials) {
  const asf = readAsf(path.join(dir, `${subject}.asf`));
  const leg = asf.bones.lfemur.len + asf.bones.ltibia.len;
  const align = alignment(asf);
  const out = [];
  for (const trial of trials) {
    const fr = readAmc(path.join(dir, `${subject}_${trial}.amc`), asf);
    const way = fr.at(-1).start.root.clone().sub(fr[0].start.root).setY(0).normalize();
    // Heel strikes: where the ankle is furthest ahead of the hips (Zeni et al. 2008).
    const ahead = fr.map((f) => f.end.ltibia.clone().sub(f.start.root).dot(way));
    const strikes = ahead.map((_, i) => i).filter((i) => i > 12 && i < fr.length - 12 && ahead[i] > 0.1 && ahead.slice(Math.max(0, i - 25), i + 26).every((v) => v <= ahead[i]));
    for (let k = 1; k < strikes.length; k++) {
      const [a, b] = [strikes[k - 1], strikes[k]];
      if (b - a < 50) continue;
      const p0 = fr[a].start.root, p1 = fr[b].start.root;
      const travel = p1.clone().sub(p0).setY(0);
      const turn = aboutY(-Math.atan2(travel.x, travel.z));
      const poses = [];
      for (let i = 0; i <= N; i++) {
        const t = a + ((b - a) * i) / N;
        const f = Math.min(fr.length - 2, Math.floor(t));
        const u = t - f;
        const at = p0.clone().addScaledVector(travel, i / N);
        const hips = fr[f].start.root.clone().lerp(fr[f + 1].start.root, u).sub(at).applyQuaternion(turn);
        hips.y = fr[f].start.root.clone().lerp(fr[f + 1].start.root, u).y;
        const q = {};
        for (const n of NAMES) {
          const src = JOINTS[n][0];
          q[n] = fr[f].rot[src].clone().slerp(fr[f + 1].rot[src], u).premultiply(turn).multiply(align[n]);
        }
        const left = (bone) => fr[f].end[bone].clone().lerp(fr[f + 1].end[bone], u);
        poses.push({ hips: hips.divideScalar(leg), q, heel: left('ltibia'), ball: left('lfoot') });
      }
      const seconds = (b - a) / 120;
      const speed = travel.length() / seconds;
      // When the left foot is down: its heel or its ball is (nearly) still. A jogger's foot is
      // furthest ahead a moment before it lands, so that isn't quite where the stride starts.
      const slowest = (i) => Math.min(...['heel', 'ball'].map((k) => poses[i + 1][k].distanceTo(poses[i][k]))) / (seconds / N) / speed;
      let on = Math.round(N * 0.2), off = on;
      while (on > 0 && slowest(on - 1) < 0.6) on--; // (the ankle still rolls forward as the heel lands)
      while (off < N && slowest(off) < 0.35) off++;
      out.push({ trial, seconds, stride: travel.length() / leg, speed, on: on / N, stance: (off - on) / N, poses });
    }
  }
  return out;
}

/**
 * The same from single steps, one foot landing to the other, for takes too short to hold a whole
 * stride: the other half of each is its mirror image. Only steps at `least` m/s or faster.
 */
function strideFromSteps(subject, trials, least) {
  const asf = readAsf(path.join(dir, `${subject}.asf`));
  const leg = asf.bones.lfemur.len + asf.bones.ltibia.len;
  const align = alignment(asf);
  const H = N / 2;
  const out = [];
  for (const trial of trials) {
    const fr = readAmc(path.join(dir, `${subject}_${trial}.amc`), asf);
    const way = fr.at(-1).start.root.clone().sub(fr[0].start.root).setY(0).normalize();
    const turn = aboutY(-Math.atan2(way.x, way.z));
    // When each foot is down: its heel or its ball is (nearly) still.
    const down = [];
    for (const s of ['l', 'r']) {
      const speed = (i) => Math.min(...['tibia', 'foot'].map((b) => fr[i + 1].end[s + b].distanceTo(fr[i - 1].end[s + b]) * 60));
      for (let i = 1, on = 0; i < fr.length - 1; i++) {
        const still = speed(i) < 1.6;
        if (still && !on) on = i;
        if (on && (!still || i === fr.length - 2)) {
          if (i - on > 8) down.push({ s, on, off: i });
          on = 0;
        }
      }
    }
    down.sort((a, b) => a.on - b.on);
    for (let k = 1; k < down.length; k++) {
      const [a, b] = [down[k - 1], down[k]];
      const p0 = fr[a.on].start.root, p1 = fr[b.on].start.root;
      const travel = way.clone().multiplyScalar(p1.clone().sub(p0).dot(way));
      const seconds = (b.on - a.on) / 120;
      const speed = travel.length() / seconds;
      if (a.s === b.s || a.on < 3 || speed < least) continue;
      const flip = a.s === 'r';
      let poses = [];
      for (let i = 0; i <= H; i++) {
        const t = a.on + ((b.on - a.on) * i) / H;
        const f = Math.min(fr.length - 2, Math.floor(t));
        const u = t - f;
        const hips = fr[f].start.root.clone().lerp(fr[f + 1].start.root, u);
        const { y } = hips;
        hips.sub(p0).addScaledVector(travel, -i / H).applyQuaternion(turn).setY(y);
        const q = {};
        for (const n of NAMES) q[n] = fr[f].rot[JOINTS[n][0]].clone().slerp(fr[f + 1].rot[JOINTS[n][0]], u).premultiply(turn).multiply(align[n]);
        poses.push(flip ? flipped({ hips, q }) : { hips, q });
      }
      // Sideways, the hips swing as far one way on one step as the other way on the next.
      const off = (poses[0].hips.x + poses[H].hips.x) / 2;
      for (const p of poses) p.hips.x -= off;
      // The step ends as the mirror image of how it began: spread the small difference over it.
      const end = flipped(poses[0]);
      const gap = end.hips.clone().sub(poses[H].hips);
      const gapQ = Object.fromEntries(NAMES.map((n) => [n, end.q[n].clone().multiply(poses[H].q[n].clone().invert())]));
      poses = poses.map((p, i) => ({
        hips: p.hips.clone().addScaledVector(gap, i / H).divideScalar(leg),
        q: Object.fromEntries(NAMES.map((n) => [n, p.q[n].clone().premultiply(quat().slerp(gapQ[n], i / H))])),
      }));
      for (let i = 1; i <= H; i++) poses.push(flipped(poses[i]));
      out.push({ trial, seconds: seconds * 2, stride: (travel.length() * 2) / leg, speed, on: 0, stance: (a.off - a.on) / (b.on - a.on) / 2, poses });
      console.log(`  ${subject}_${trial} ${a.s} at ${(a.on / 120).toFixed(2)} s: ${speed.toFixed(2)} m/s, ${(1 / seconds).toFixed(1)} steps a second`);
    }
  }
  return out;
}

/** The average stride: over all of them, and over left and right (mirrored, half a stride later). */
function averageStride(list, label) {
  const med = (f) => list.map(f).sort((a, b) => a - b)[list.length >> 1];
  const t = med((s) => s.seconds);
  const keep = list.filter((s) => Math.abs(s.seconds / t - 1) < 0.08);
  const avg = (f) => keep.reduce((s, c) => s + f(c), 0) / keep.length;
  let poses = [];
  for (let i = 0; i <= N; i++) {
    poses.push({
      hips: new THREE.Vector3(avg((c) => c.poses[i].hips.x), avg((c) => c.poses[i].hips.y), avg((c) => c.poses[i].hips.z)),
      q: Object.fromEntries(NAMES.map((n) => [n, mean(keep.map((c) => c.poses[i].q[n]))])),
    });
  }
  // Close the loop: spread the small gap between the last pose and the first over the stride.
  const gap = poses[0].hips.clone().sub(poses[N].hips);
  const gapQ = Object.fromEntries(NAMES.map((n) => [n, poses[0].q[n].clone().multiply(poses[N].q[n].clone().invert())]));
  poses = poses.slice(0, N).map((p, i) => ({
    hips: p.hips.clone().addScaledVector(gap, i / N),
    q: Object.fromEntries(NAMES.map((n) => [n, p.q[n].clone().premultiply(quat().slerp(gapQ[n], i / N))])),
  }));
  // Start the loop where the left foot lands.
  const on = Math.round(avg((c) => c.on) * N);
  poses = poses.map((_, i) => poses[(i + on) % N]);
  poses = poses.map((p, i) => {
    const m = poses[(i + N / 2) % N];
    return {
      hips: new THREE.Vector3((p.hips.x - m.hips.x) / 2, (p.hips.y + m.hips.y) / 2, (p.hips.z + m.hips.z) / 2),
      q: Object.fromEntries(NAMES.map((n) => [n, mean([p.q[n], mirror(m.q[other(n)])])])),
    };
  });
  const clip = { seconds: avg((c) => c.seconds), stride: avg((c) => c.stride), stance: avg((c) => c.stance), poses };
  console.log(`${label}: ${keep.length} of ${list.length} strides, ${clip.seconds.toFixed(2)} s, ${avg((c) => c.speed).toFixed(2)} m/s, ${clip.stride.toFixed(2)} leg lengths, lands ${((on / N) * 100).toFixed(0)}% in, foot down ${(clip.stance * 100).toFixed(0)}%`);
  return clip;
}

// --------------------------------------------------------------------- idle

/** A few seconds of standing, with the end cross-faded into the start. */
function idleClip() {
  const m = readBvh(path.join(dir, 'Neutral_ID.bvh'));
  const I = m.index;
  const leg = m.joints[I.LeftKnee].offset.length() + m.joints[I.LeftAnkle].offset.length();
  const step = 1 / IDLE.fps / m.dt;
  const count = IDLE.fps * IDLE.seconds;
  const fade = IDLE.fps * IDLE.fade;
  const first = 655; // Frame_Cuts.csv: where the idle starts
  const side = m.pos[first][I.LeftHip].clone().sub(m.pos[first][I.RightHip]);
  const turn = aboutY(-Math.atan2(-side.z, side.x));
  const origin = m.pos[first][I.Hips].clone().setY(0);
  const at = (i) => {
    const f = Math.round(first + i * step);
    return {
      hips: m.pos[f][I.Hips].clone().sub(origin).applyQuaternion(turn).divideScalar(leg),
      q: Object.fromEntries(NAMES.map((n) => [n, m.rot[f][I[JOINTS[n][1]]].clone().premultiply(turn)])),
    };
  };
  const poses = [];
  for (let i = 0; i < count; i++) {
    const p = at(i);
    // The start is blended in from what follows the end, so the end runs into it.
    if (i < fade) {
      const late = at(i + count);
      const k = THREE.MathUtils.smoothstep(i, 0, fade);
      p.hips.lerpVectors(late.hips, p.hips, k);
      for (const n of NAMES) p.q[n] = late.q[n].clone().slerp(p.q[n], k);
    }
    poses.push(p);
  }
  console.log(`idle: ${IDLE.seconds} s`);
  return { seconds: IDLE.seconds, stride: 0, stance: 1, poses };
}

// ------------------------------------------------------------- calibration

/**
 * Take out what belongs to the actor's markers rather than the motion: a foot standing flat should
 * come out flat, and the head level and facing ahead on average.
 */
function calibrate(clip) {
  const { poses } = clip;
  const n = poses.length;
  const loop = clip.stride > 0;
  for (const side of ['Left', 'Right']) {
    const from = loop ? (side === 'Left' ? 0 : n / 2) : 0;
    const flat = loop ? range(Math.round(n * clip.stance * 0.35), Math.round(n * clip.stance * 0.55)).map((i) => poses[(from + i) % n]) : poses;
    const m = mean(flat.map((p) => p.q[`${side}Foot`]));
    const fix = m.clone().invert().multiply(aboutY(yawOf(m)));
    for (const p of poses) p.q[`${side}Foot`].multiply(fix);
  }
  // Hips, spine and head: no sideways tilt or turn on average (keep the lean). The head: level too.
  for (const j of ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head']) {
    const m = mean(poses.map((p) => p.q[j]));
    const up = Y.clone().applyQuaternion(m);
    const want = quat().setFromAxisAngle(new THREE.Vector3(1, 0, 0), j === 'Head' ? 0 : Math.atan2(up.z, up.y));
    const fix = m.clone().invert().multiply(want);
    for (const p of poses) p.q[j].multiply(fix);
    console.log(`  ${j.padEnd(8)} leans ${THREE.MathUtils.radToDeg(Math.atan2(up.z, up.y)).toFixed(1)}°`);
  }
  // Collarbones: only how they move, relative to the chest (the actor's shoulders aren't ours).
  for (const j of ['LeftShoulder', 'RightShoulder']) {
    const rel = poses.map((p) => p.q.Spine.clone().invert().multiply(p.q[j]));
    const back = mean(rel).invert();
    poses.forEach((p, i) => p.q[j].copy(p.q.Spine).multiply(rel[i].multiply(back)));
  }
}
/** Stand a runner up straighter by `angle` (rad): the trunk and the arms as one, the legs left alone. */
function straighten(clip, angle) {
  const back = (k) => quat().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -angle * k);
  for (const p of clip.poses)
    for (const n of NAMES) if (n !== 'Head' && !/Leg|Foot/.test(n)) p.q[n].premultiply(back(n === 'Hips' ? 0.7 : 1));
}
function range(a, b) {
  return Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => a + i);
}

// ------------------------------------------------------------------- write

const trials = (s, list) => list.filter((t) => readdirSync(dir).includes(`${s}_${t}.amc`));
const clips = {
  idle: idleClip(),
  walk: averageStride(strides('07', trials('07', ['01', '02', '06', '09'])), 'walk'),
  jog: averageStride(strides('35', trials('35', ['17', '18', '19', '20', '21', '22', '23', '24', '25', '26'])), 'jog'),
  sprint: averageStride(strideFromSteps('127', trials('127', ['06', '07', '08']), 4), 'sprint'),
};
// They were still getting up to speed, leaning well into it. At a steady sprint you're more upright.
straighten(clips.sprint, 0.23);
const out = { joints: NAMES, clips: {} };
for (const [name, clip] of Object.entries(clips)) {
  calibrate(clip);
  const q = new Int16Array(clip.poses.length * NAMES.length * 4);
  let k = 0;
  let prev = null;
  for (const p of clip.poses) {
    for (const n of NAMES) {
      const r = p.q[n].normalize();
      if (prev && prev.q[n].dot(r) < 0) r.set(-r.x, -r.y, -r.z, -r.w);
      for (const v of r.toArray()) q[k++] = Math.round(v * 32767);
    }
    prev = p;
  }
  out.clips[name] = {
    frames: clip.poses.length,
    seconds: +clip.seconds.toFixed(4),
    stride: +clip.stride.toFixed(4), // leg lengths per stride
    stance: +clip.stance.toFixed(3), // how much of it each foot is on the floor
    hips: clip.poses.flatMap((p) => p.hips.toArray().map((v) => +v.toFixed(4))), // leg lengths, from the floor
    rot: Buffer.from(q.buffer).toString('base64'), // int16 quaternions: frames × joints × xyzw
  };
}
// One line per clip, so a re-bake is a readable diff.
const lines = Object.entries(out.clips).map(([k, c]) => `  ${JSON.stringify(k)}: ${JSON.stringify(c)}`);
writeFileSync(OUT, `{\n"joints": ${JSON.stringify(NAMES)},\n"clips": {\n${lines.join(',\n')}\n}\n}\n`);
console.log(`wrote ${path.relative(process.cwd(), OUT)}`);
