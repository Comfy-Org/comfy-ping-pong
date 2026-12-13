import { readFileSync } from 'node:fs';
import * as THREE from 'three';

/** Read a BVH file → { joints: [{ name, parent, offset }], dt, frames, rot[f][j], pos[f][j] } in world space, metres. */
export function readBvh(file) {
  const [head, motion] = readFileSync(file, 'latin1').split('MOTION');
  const joints = [];
  const stack = [];
  let end = false;
  for (const line of head.split('\n')) {
    const t = line.trim().split(/\s+/);
    if (t[0] === 'ROOT' || t[0] === 'JOINT') {
      joints.push({ name: t[1], parent: stack.at(-1) ?? -1, offset: null, channels: [] });
      stack.push(joints.length - 1);
    } else if (t[0] === 'End') end = true;
    else if (t[0] === 'OFFSET') {
      const v = new THREE.Vector3(+t[1], +t[2], +t[3]).multiplyScalar(0.01);
      if (end) joints[stack.at(-1)].end = v;
      else joints[stack.at(-1)].offset = v;
    } else if (t[0] === 'CHANNELS') joints[stack.at(-1)].channels = t.slice(2);
    else if (t[0] === '}') end ? (end = false) : stack.pop();
  }
  const lines = motion.trim().split('\n');
  const dt = +lines[1].split(':')[1];
  const rot = [];
  const pos = [];
  const e = new THREE.Euler();
  for (const line of lines.slice(2)) {
    const v = line.trim().split(/\s+/).map(Number);
    const R = [];
    const P = [];
    let c = 0;
    for (const j of joints) {
      const p = j.offset.clone();
      const a = {};
      let order = '';
      for (const ch of j.channels) {
        const x = v[c++];
        if (ch.endsWith('position')) p[ch[0].toLowerCase()] = x * 0.01;
        else (a[ch[0]] = THREE.MathUtils.degToRad(x)), (order += ch[0]);
      }
      const q = new THREE.Quaternion().setFromEuler(e.set(a.X, a.Y, a.Z, order));
      if (j.parent >= 0) {
        p.applyQuaternion(R[j.parent]).add(P[j.parent]);
        q.premultiply(R[j.parent]);
      }
      R.push(q);
      P.push(p);
    }
    rot.push(R);
    pos.push(P);
  }
  return { joints, dt, frames: rot.length, rot, pos, index: Object.fromEntries(joints.map((j, i) => [j.name, i])) };
}
