/**
 * Bakes src/characters/actionClips.json: things a character does with their upper body while the
 * legs carry on as they were (standing, or walking about). From motion capture:
 *
 *   drink  CMU motion capture library, subject 13, trial 09 ("drink soda"): the first sip
 *
 * Stored the way the walks are (bake.mjs): for each joint, how far it is turned from a standard
 * T-pose, in the body's frame. A clip starts and ends in the same pose, the one the drink is
 * carried in, so it can be played from there whenever. Along with it go two curves read off the
 * actor's hand: `near`, how close the drink is to the mouth (0..1), and `tilt`, how far it's
 * tipped up once it's there (0..1). The game uses them to bring the can to the character's own
 * mouth, which isn't where the actor's was.
 *
 * Usage (from the repo root): node tools/assets/mocap/bake_actions.mjs <folder with the source files>
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { readAsf, readAmc } from './asf.mjs';
import { JOINTS, aboutY, alignment, yawOf } from './joints.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node tools/assets/mocap/bake_actions.mjs <folder with the source files>');
const OUT = path.resolve(import.meta.dirname, '../../../src/characters/actionClips.json');

const FPS = 30;
const SOURCE_FPS = 120;
/** The trunk and the right arm. (The hand from the recording's hand bone: its wrist only twists.) */
const NAMES = ['Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];
const bone = (n) => (n === 'RightHand' ? 'rhand' : JOINTS[n][0]);

/**
 * One sip: from `from` to `to` (s) of a trial. The pose at the end is the one the drink is carried
 * in, and the first `fade` seconds are blended in from it. `low`, `mouth` and `high` are heights of
 * the wrist above the hips (leg lengths): hanging about, reaching the mouth, and tipped right up.
 */
function sip(subject, trial, { from, to, fade, low, mouth, high }) {
  const asf = readAsf(path.join(dir, `${subject}.asf`));
  const fr = readAmc(path.join(dir, `${subject}_${trial}.amc`), asf);
  const leg = asf.bones.lfemur.len + asf.bones.ltibia.len;
  const align = alignment(asf);
  const step = SOURCE_FPS / FPS;
  const first = Math.round(from * SOURCE_FPS);
  const count = Math.round((to - from) * FPS) + 1;
  const last = fr[first + (count - 1) * step];
  // They stand on one spot, so one heading does for the lot: the turns of the body are part of it.
  const turn = aboutY(-yawOf(last.rot.root));
  const pose = (f) => Object.fromEntries(NAMES.map((n) => [n, f.rot[bone(n)].clone().premultiply(turn).multiply(align[n])]));
  const carried = pose(last);
  const poses = [], near = [], tilt = [];
  for (let i = 0; i < count; i++) {
    const f = fr[first + i * step];
    const p = pose(f);
    const k = THREE.MathUtils.smoothstep(i, 0, fade * FPS);
    for (const n of NAMES) p[n] = carried[n].clone().slerp(p[n], k);
    poses.push(p);
    const up = (f.end.rwrist.y - f.start.root.y) / leg;
    near.push(+(k * THREE.MathUtils.smoothstep(up, low, mouth)).toFixed(3));
    tilt.push(+THREE.MathUtils.smoothstep(up, mouth, high).toFixed(3));
  }
  const seconds = (count - 1) / FPS;
  console.log(`drink: ${seconds.toFixed(2)} s, ${count} frames, at the mouth for ${(near.filter((v) => v > 0.95).length / FPS).toFixed(2)} s`);
  return { seconds, poses, near, tilt };
}

const clips = {
  drink: sip('13', '09', { from: 1.0, to: 4.05, fade: 0.4, low: 0.4, mouth: 0.57, high: 0.8 }),
};

const lines = Object.entries(clips).map(([name, clip]) => {
  const q = new Int16Array(clip.poses.length * NAMES.length * 4);
  let k = 0;
  let prev = null;
  for (const p of clip.poses) {
    for (const n of NAMES) {
      const r = p[n].normalize();
      if (prev && prev[n].dot(r) < 0) r.set(-r.x, -r.y, -r.z, -r.w);
      for (const v of r.toArray()) q[k++] = Math.round(v * 32767);
    }
    prev = p;
  }
  const out = {
    frames: clip.poses.length,
    seconds: +clip.seconds.toFixed(4),
    near: clip.near,
    tilt: clip.tilt,
    rot: Buffer.from(q.buffer).toString('base64'), // int16 quaternions: frames × joints × xyzw
  };
  return `  ${JSON.stringify(name)}: ${JSON.stringify(out)}`;
});
// One line per clip, so a re-bake is a readable diff.
writeFileSync(OUT, `{\n"joints": ${JSON.stringify(NAMES)},\n"clips": {\n${lines.join(',\n')}\n}\n}\n`);
console.log(`wrote ${path.relative(process.cwd(), OUT)}`);
