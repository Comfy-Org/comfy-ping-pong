import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const RAD = Math.PI / 180;
const V = (a) => new THREE.Vector3(...a);

/** Read an ASF skeleton (CMU's motion capture library). Lengths in metres; rest pose: arms out, facing +Z. */
export function readAsf(file) {
  const t = readFileSync(file, 'latin1');
  const unit = 0.0254 / +t.match(/length\s+([\d.]+)/)[1];
  const bones = { root: { dir: V([0, 0, 0]), len: 0 } };
  for (const [, s] of t.split(':bonedata')[1].split(':hierarchy')[0].matchAll(/begin([\s\S]*?)end/g)) {
    const get = (k) => s.match(new RegExp(`\\n\\s*${k}\\s+([^\\n]+)`))?.[1].trim().split(/\s+/) ?? [];
    const [x, y, z] = get('axis').map((a) => a * RAD);
    bones[get('name')[0]] = {
      dir: V(get('direction').map(Number)),
      len: get('length')[0] * unit,
      axis: new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'ZYX')),
      dof: get('dof'),
    };
  }
  const order = ['root'];
  for (const line of t.split(':hierarchy')[1].split('\n')) {
    const [parent, ...kids] = line.trim().split(/\s+/);
    if (parent === 'begin') continue;
    for (const k of kids) (bones[k].parent = parent), order.push(k);
  }
  return { bones, order, unit };
}

/** Read an AMC motion for that skeleton → per frame { rot, start, end } by bone, in world space (120 fps). */
export function readAmc(file, asf) {
  const frames = [];
  for (const line of readFileSync(file, 'latin1').split('\n')) {
    const w = line.trim().split(/\s+/);
    if (w.length === 1 && /^\d+$/.test(w[0])) frames.push({});
    else if (frames.length && w.length > 1) frames.at(-1)[w[0]] = w.slice(1).map(Number);
  }
  return frames.map((fr) => {
    const rot = {}, start = {}, end = {};
    for (const name of asf.order) {
      const b = asf.bones[name];
      const v = fr[name] ?? [];
      if (name === 'root') {
        rot.root = new THREE.Quaternion().setFromEuler(new THREE.Euler(v[3] * RAD, v[4] * RAD, v[5] * RAD, 'ZYX'));
        start.root = end.root = V(v.slice(0, 3)).multiplyScalar(asf.unit);
        continue;
      }
      const a = { rx: 0, ry: 0, rz: 0 };
      b.dof.forEach((d, i) => (a[d] = (v[i] ?? 0) * RAD));
      const m = new THREE.Quaternion().setFromEuler(new THREE.Euler(a.rx, a.ry, a.rz, 'ZYX'));
      rot[name] = rot[b.parent].clone().multiply(b.axis).multiply(m).multiply(b.axis.clone().invert());
      start[name] = end[b.parent];
      end[name] = b.dir.clone().multiplyScalar(b.len).applyQuaternion(rot[name]).add(start[name]);
    }
    return { rot, start, end };
  });
}
