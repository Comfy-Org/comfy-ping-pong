import * as THREE from 'three';
import { bark, leaf } from '../materials.js';

/**
 * The mapped trees and the rows laid out around the pool use the same
 * two instanced meshes. Smaller lobes break up the outline of each crown.
 *
 * `trees`: [{ id, at: [x, z] }] (plan.js). Each is a little taller or shorter and turned by its id,
 * the same every time. Returns the group to add, and `colliders` (the trunks).
 */
export function buildTrees(trees) {
  const group = new THREE.Group();
  group.name = 'trees';
  const colliders = [];
  if (!trees.length) return { group, colliders };
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 1, 8), bark(), trees.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leaf(), 5 * trees.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  trees.forEach(({ id, at: [x, z], size = 1 }, i) => {
    const k = (Math.imul(id ^ (id >>> 13), 2246822519) >>> 0) / 4294967296;
    const trunk = (2.8 + 1.2 * k) * size;
    const crown = (2.6 + 1.2 * k) * size;
    q.setFromAxisAngle(up, k * Math.PI * 2);
    trunks.setMatrixAt(i, m.compose(new THREE.Vector3(x, trunk / 2, z), q, new THREE.Vector3(1, trunk, 1)));
    for (let j = 0; j < 5; j++) {
      const angle = k * 6 + j * Math.PI / 2;
      const r = j ? crown * 0.54 : 0;
      const spread = j ? crown * (0.56 + 0.08 * Math.sin(angle)) : crown * 0.83;
      const pos = new THREE.Vector3(x + r * Math.cos(angle), trunk + crown * (j ? 0.39 + 0.14 * Math.cos(angle) : 0.87), z + r * Math.sin(angle));
      crowns.setMatrixAt(5 * i + j, m.compose(pos, q, new THREE.Vector3(spread, spread * 0.94, spread)));
      crowns.setColorAt(5 * i + j, new THREE.Color(0.93 + k * 0.32, 0.83 + k * 0.33, 0.72 + k * 0.18).multiplyScalar(j ? 0.83 : 1.18));
    }
    colliders.push({ minX: x - 0.22, maxX: x + 0.22, minZ: z - 0.22, maxZ: z + 0.22, name: 'tree' });
  });
  for (const mesh of [trunks, crowns]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // (they're scattered across the whole scene: there's no one ball round them all worth testing)
    group.add(mesh);
  }
  trunks.name = 'tree trunks';
  crowns.name = 'tree crowns';
  return { group, colliders };
}
