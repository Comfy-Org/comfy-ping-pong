import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { monticelloWells } from './MonticelloPlanters.js';
import { brambletonTrees } from './BrambletonTrees.js';
import { boulevardWells, boulevardWood } from './BoulevardTrees.js';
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

/**
 * The mapped trees and the rows laid out around the pool use the same
 * instanced meshes. Smaller lobes use a quarter of the triangles of the main crown.
 *
 * `trees`: [{ id, at: [x, z] }] (plan.js). Each is a little taller or shorter and turned by its id,
 * the same every time. Returns the group to add, and `colliders` (the trunks).
 */
export function buildTrees(sites, groundAt, shadows) {
  const group = new THREE.Group();
  group.name = 'trees';
  const colliders = [];
  if (!sites.length) return { group, colliders };
  const avenue = [], trees = [];
  for (const site of sites) {
    const { at: [x, z], guardRadius: r = 0.22 } = site;
    colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, name: 'tree' });
    (site.brambleton ? avenue : trees).push(site);
  }
  const count = trees.filter(t => t.boulevard).length;
  const wells = [];
  const trunks = new THREE.InstancedMesh(wood(), bark(), trees.length - count);
  const forks = count ? new THREE.InstancedMesh(boulevardWood(), bark(), count) : null;
  const crowns = new THREE.InstancedMesh(foliage(1), leaf(), trees.length + 4 * count);
  const lobes = new THREE.InstancedMesh(foliage(0), leaf(), 4 * trees.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  trees.forEach(({ id, at: [x, z], size = 1, spreading = false, clearance = 0, boulevard }, i) => {
    const k = (Math.imul(id ^ (id >>> 13), 2246822519) >>> 0) / 4294967296;
    const base = groundAt(x, z);
    const trunk = Math.max(clearance, (2.8 + 1.2 * k) * size);
    const crown = (2.6 + 1.2 * k) * size * (spreading ? 1.14 : 1);
    const forkIndex = wells.length;
    if (boulevard) {
      // Broken shade beneath the outer branch tips, even outside
      // the moving sun shadow. The well has its own contact patch.
      shadows.disc(x, base, z, 0.53, 3.9 * size, 0.28, 16);
      for (let j = 0; j < 4; j++) {
        const a = k * 6 + j * Math.PI / 2;
        shadows.disc(x + 1.7 * size * Math.cos(a), base, z + 1.7 * size * Math.sin(a), 0.43, 1.94 * size, 0.13);
      }
      wells.push({ x, y: base, z, ...boulevard });
      q.setFromAxisAngle(up, -k * 6);
      forks.setMatrixAt(forkIndex, m.compose(new THREE.Vector3(x, base, z), q, new THREE.Vector3(size, trunk, size)));
      // Fill the gaps between the main lobes over the secondary forks.
      // The four low-poly slots for this tree now carry the smaller tips.
      for (let j = 0; j < 4; j++) {
        const a = k * 6 + (j + 0.5) * Math.PI / 2;
        const r = crown * (0.77 + 0.07 * Math.sin(3 * a));
        const h = trunk + crown * (0.53 + 0.14 * Math.cos(a));
        const centre = new THREE.Vector3(x + r * Math.cos(a), base + h, z + r * Math.sin(a));
        const slot = 4 * i + j;
        q.setFromAxisAngle(up, a);
        lobes.setMatrixAt(slot, m.compose(centre, q, new THREE.Vector3(0.45, 0.38, 0.43).multiplyScalar(crown)));
        lobes.setColorAt(slot, new THREE.Color(0.87 + 0.24 * k, 1.04, 0.93 - 0.17 * k));
      }
    } else {
      shadows.disc(x, base, z, 0.32 * size, 3.4 * size, 0.54);
      q.setFromAxisAngle(up, k * Math.PI * 2);
      trunks.setMatrixAt(i - forkIndex, m.compose(new THREE.Vector3(x, base + trunk / 2, z), q, new THREE.Vector3(size, trunk, size)));
    }
    // The lower boughs are visible up close from the sidewalk. Give
    // them the rounder crown mesh, keeping the small tips low-poly.
    const outer = boulevard ? crowns : lobes;
    const offset = boulevard ? trees.length + 4 * forkIndex : 4 * i;
    for (let j = 0; j < 5; j++) {
      const angle = k * 6 + j * Math.PI / 2;
      q.setFromAxisAngle(up, angle);
      const r = j ? crown * 0.6 : 0;
      const spread = j ? crown * (0.63 + 0.08 * Math.sin(angle)) : crown * 0.83;
      const pos = new THREE.Vector3(x + r * Math.cos(angle), base + trunk + (spreading ? 0.6 : 1) * crown * (j ? 0.52 + 0.17 * Math.cos(angle) : 0.9), z + r * Math.sin(angle));
      const mesh = j ? outer : crowns;
      const index = j ? offset + j - 1 : i;
      mesh.setMatrixAt(index, m.compose(pos, q, new THREE.Vector3(spread * 1.08, spread * (spreading ? 0.56 : 0.84), spread)));
      mesh.setColorAt(index, new THREE.Color(0.65 + k * 0.52, 0.84 + k * 0.32, 1.06 - k * 0.36).multiplyScalar(j ? 0.86 : 1.16));
    }
  });
  const meshes = [trunks, crowns, lobes];
  const pots = trees.filter(t => t.planter);
  if (pots.length) group.add(monticelloWells(pots, groundAt, shadows));
  if (avenue.length) meshes.push(...brambletonTrees(avenue, groundAt, shadows));
  if (forks) {
    forks.name = 'Saint Pauls forked trunks';
    meshes.push(forks, ...boulevardWells(wells, shadows));
  }
  for (const mesh of meshes) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // (they're scattered across the whole scene: there's no one ball round them all worth testing)
    group.add(mesh);
  }
  trunks.name = 'tree trunks';
  crowns.name = 'tree crowns';
  lobes.name = 'tree crown lobes';
  return { group, colliders };
}
