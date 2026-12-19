import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bark, leaf } from '../materials.js';

// A forked trunk and an uneven, shaded crown. The instances share both
// geometries, including the branches and the darker colour under the leaves.
function wood() {
  const parts = [new THREE.CylinderGeometry(0.13, 0.22, 1, 8, 1, true)];
  for (let i = 0; i < 3; i++) {
    parts.push(new THREE.CylinderGeometry(0.04, 0.115, 0.54, 5, 1, true)
      .rotateZ(-0.67).translate(0.15, 0.38, 0).rotateY(2 * Math.PI * i / 3));
  }
  return mergeGeometries(parts);
}

function foliage(detail) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.14 * Math.sin(13 * x + 19 * y - 7 * z);
    p.setXYZ(i, x * k, y * k, z * k);
    const light = 0.87 + 0.34 * y + 0.65 * (k - 1);
    colors.push(light * (1 + y * 0.13), light, light * (1 - y * 0.13));
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

/**
 * The mapped trees and the rows laid out around the pool use the same
 * instanced meshes. Smaller lobes use a quarter of the triangles of the main crown.
 *
 * `trees`: [{ id, at: [x, z] }] (plan.js). Each is a little taller or shorter and turned by its id,
 * the same every time. Returns the group to add, and `colliders` (the trunks).
 */
export function buildTrees(trees, groundAt = () => 0) {
  const group = new THREE.Group();
  group.name = 'trees';
  const colliders = [];
  if (!trees.length) return { group, colliders };
  const trunks = new THREE.InstancedMesh(wood(), bark(), trees.length);
  const crowns = new THREE.InstancedMesh(foliage(1), leaf(), trees.length);
  const lobes = new THREE.InstancedMesh(foliage(0), leaf(), 4 * trees.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  trees.forEach(({ id, at: [x, z], size = 1, spreading = false }, i) => {
    const k = (Math.imul(id ^ (id >>> 13), 2246822519) >>> 0) / 4294967296;
    const base = groundAt(x, z);
    const trunk = (2.8 + 1.2 * k) * size;
    const crown = (2.6 + 1.2 * k) * size * (spreading ? 1.14 : 1);
    q.setFromAxisAngle(up, k * Math.PI * 2);
    trunks.setMatrixAt(i, m.compose(new THREE.Vector3(x, base + trunk / 2, z), q, new THREE.Vector3(size, trunk, size)));
    for (let j = 0; j < 5; j++) {
      const angle = k * 6 + j * Math.PI / 2;
      q.setFromAxisAngle(up, angle);
      const r = j ? crown * 0.6 : 0;
      const spread = j ? crown * (0.63 + 0.08 * Math.sin(angle)) : crown * 0.83;
      const pos = new THREE.Vector3(x + r * Math.cos(angle), base + trunk + (spreading ? 0.6 : 1) * crown * (j ? 0.52 + 0.17 * Math.cos(angle) : 0.9), z + r * Math.sin(angle));
      const mesh = j ? lobes : crowns;
      const index = j ? 4 * i + j - 1 : i;
      mesh.setMatrixAt(index, m.compose(pos, q, new THREE.Vector3(spread * 1.08, spread * (spreading ? 0.56 : 0.84), spread)));
      mesh.setColorAt(index, new THREE.Color(0.73 + k * 0.52, 0.8 + k * 0.35, 0.83 - k * 0.23).multiplyScalar(j ? 0.83 : 1.18));
    }
    colliders.push({ minX: x - 0.22, maxX: x + 0.22, minZ: z - 0.22, maxZ: z + 0.22, name: 'tree' });
  });
  for (const mesh of [trunks, crowns, lobes]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // (they're scattered across the whole scene: there's no one ball round them all worth testing)
    group.add(mesh);
  }
  trunks.name = 'tree trunks';
  crowns.name = 'tree crowns';
  lobes.name = 'tree crown lobes';
  return { group, colliders };
}
