import * as THREE from 'three';
import { bark, leaf } from '../materials.js';

/**
 * The trees OpenStreetMap has a point for: a trunk and a rounded crown each, in the plain manner of
 * a model's trees, all of them two meshes (one of trunks, one of crowns). Day 0 has only the handful
 * the map knows of (on MacArthur Center Green, mostly); the plaza's own planting comes later.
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
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leaf(), trees.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  trees.forEach(({ id, at: [x, z] }, i) => {
    const k = (Math.imul(id ^ (id >>> 13), 2246822519) >>> 0) / 4294967296;
    const trunk = 2.4 + 1.2 * k;
    const crown = 2.3 + 1.1 * k;
    q.setFromAxisAngle(up, k * Math.PI * 2);
    trunks.setMatrixAt(i, m.compose(new THREE.Vector3(x, trunk / 2, z), q, new THREE.Vector3(1, trunk, 1)));
    crowns.setMatrixAt(i, m.compose(new THREE.Vector3(x, trunk + crown * 0.72, z), q, new THREE.Vector3(crown, crown * 0.86, crown)));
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
