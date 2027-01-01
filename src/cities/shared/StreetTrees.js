import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
    const k = 1 + 0.1 * Math.sin(13 * x + 19 * y - 7 * z);
    p.setXYZ(i, x * k, y * k, z * k);
    const light = 0.85 + 0.52 * y + 0.65 * (k - 1);
    colors.push(light * (1 + y * 0.13), light, light * (1 - y * 0.13));
  }
  // Smooth light over the leaf clusters while keeping the outline irregular.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from(p.array), 3));
  g.normalizeNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

export function streetTrees(trees, { bark, leaf, groundAt = () => 0, shadows }) {
  const trunks = new THREE.InstancedMesh(wood(), bark(), trees.length);
  const crowns = new THREE.InstancedMesh(foliage(1), leaf(), trees.length);
  const lobeCount = trees.reduce((n, t) => n + (t.openCrown ? 8 : 4), 0);
  const lobes = new THREE.InstancedMesh(foliage(0), leaf(), lobeCount);
  let nextLobe = 0;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  trees.forEach(({ id, at: [x, z], size = 1, spreading = false, clearance = 0, openCrown = false, crownShape }, i) => {
    const k = (Math.imul(id ^ (id >>> 13), 2246822519) >>> 0) / 4294967296;
    const base = groundAt(x, z);
    const trunk = Math.max(clearance, (2.8 + 1.2 * k) * size);
    const crown = (2.6 + 1.2 * k) * size * (spreading ? 1.14 : 1);
    shadows?.disc(x, base, z, 0.32 * size, 3.4 * size, 0.54);
    q.setFromAxisAngle(up, k * Math.PI * 2);
    trunks.setMatrixAt(i, m.compose(new THREE.Vector3(x, base + trunk / 2, z), q, new THREE.Vector3(size, trunk, size)));
    if (openCrown) {
      // Irregular tiers of smaller clusters admit sky between street trees.
      // Keep the central cluster down on the forks, with the lighter tips
      // staggered above it. All three batches still use instance culling.
      for (let j = 0; j <= 8; j++) {
        const angle = k * 6 + j * 2.4;
        const upper = j % 2 === 1;
        const radius = j ? (upper ? .49 : .72) + .09 * Math.sin(angle * 4) : 0;
        const spread = crown * (j ? .46 + .08 * Math.cos(angle * 3) : .71);
        const rise = j ? (upper ? .88 : .51) + .15 * Math.sin(angle * 3) : .52;
        const pos = new THREE.Vector3(x + crown * radius * Math.cos(angle),
          base + trunk + crown * rise, z + crown * radius * Math.sin(angle));
        const mesh = j ? lobes : crowns, index = j ? nextLobe++ : i;
        const scale = new THREE.Vector3(spread * 1.08, spread * (spreading ? .78 : 1), spread);
        // Shape an avenue canopy along the street without stretching
        // the trunk or adding any instances. Yaw is measured from +Z.
        if (crownShape) {
          const { yaw, width, length } = crownShape;
          const u = (pos.x - x) * width, v = (pos.z - z) * length;
          pos.x = x + u * Math.cos(yaw) + v * Math.sin(yaw);
          pos.z = z - u * Math.sin(yaw) + v * Math.cos(yaw);
          scale.x *= width;
          scale.z *= length;
          q.setFromAxisAngle(up, yaw + .18 * Math.sin(angle));
        } else q.setFromAxisAngle(up, angle);
        mesh.setMatrixAt(index, m.compose(pos, q, scale));
        mesh.setColorAt(index, new THREE.Color(.78 + k * .5, .96 + k * .26, 1.02 - k * .33)
          .multiplyScalar((upper ? 1.38 : 1.04) + .19 * Math.sin(angle)));
      }
      return;
    }
    for (let j = 0; j < 5; j++) {
      const angle = k * 6 + j * Math.PI / 2;
      q.setFromAxisAngle(up, angle);
      const r = j ? crown * 0.6 : 0;
      const spread = j ? crown * (0.63 + 0.08 * Math.sin(angle)) : crown * 0.83;
      const pos = new THREE.Vector3(x + r * Math.cos(angle), base + trunk + (spreading ? 0.6 : 1) * crown * (j ? 0.52 + 0.17 * Math.cos(angle) : 0.9), z + r * Math.sin(angle));
      const mesh = j ? lobes : crowns;
      const index = j ? nextLobe++ : i;
      mesh.setMatrixAt(index, m.compose(pos, q, new THREE.Vector3(spread * 1.08, spread * (spreading ? 0.56 : 0.84), spread)));
      mesh.setColorAt(index, new THREE.Color(0.65 + k * 0.52, 0.84 + k * 0.32, 1.06 - k * 0.36).multiplyScalar(j ? 0.86 : 1.16));
    }
  });
  trunks.name = 'tree trunks';
  crowns.name = 'tree crowns';
  lobes.name = 'tree crown lobes';
  for (const mesh of [trunks, crowns, lobes]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // CityChunks culls the individual instances.
  }
  return [trunks, crowns, lobes];
}
