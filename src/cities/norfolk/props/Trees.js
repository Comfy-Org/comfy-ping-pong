import { boulevardLayers } from './BoulevardTrees.js';
import { plazaGrove } from './PlazaGrove.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { monticelloPlanters } from './MonticelloPlanters.js';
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
function buildTrees(sites, groundAt, shadows) {
  const group = new THREE.Group();
  group.name = 'trees';
  const colliders = [];
  // Keep the trunk colliders in site order even for rows drawn separately
  // by streetChunks.js. The rows add their contact shade after the pots.
  const avenue = [], centre = [], boulevard = [], grove = [], trees = [];
  const plaza = new THREE.Group();
  if (!sites.length) return { group, plaza, colliders, avenue, centre, boulevard };
  for (const site of sites) {
    const { at: [x, z], guardRadius: r = 0.22 } = site;
    colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, name: 'tree' });
    if (site.boulevard) boulevard.push(site);
    else if (site.brambleton) {
      // The guarded central row has lower spreading branches. Keep
      // the outer trees first for the shared contact-shadow pass.
      if (site.guardRadius && Math.abs(x) < 300) centre.push(site);
      else avenue.push(site);
    } else if (site.grove) grove.push(site);
    else trees.push(site);
  }
  const garden = grove.length ? plazaGrove(grove, groundAt, shadows) : [];
  const trunks = new THREE.InstancedMesh(wood(), bark(), trees.length);
  const crowns = new THREE.InstancedMesh(foliage(1), leaf(), trees.length);
  const lobes = new THREE.InstancedMesh(foliage(0), leaf(), 4 * trees.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  trees.forEach(({ id, at: [x, z], size = 1, spreading = false, clearance = 0 }, i) => {
    const k = (Math.imul(id ^ (id >>> 13), 2246822519) >>> 0) / 4294967296;
    const base = groundAt(x, z);
    const trunk = Math.max(clearance, (2.8 + 1.2 * k) * size);
    const crown = (2.6 + 1.2 * k) * size * (spreading ? 1.14 : 1);
    shadows.disc(x, base, z, 0.32 * size, 3.4 * size, 0.54);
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
      mesh.setColorAt(index, new THREE.Color(0.65 + k * 0.52, 0.84 + k * 0.32, 1.06 - k * 0.36).multiplyScalar(j ? 0.86 : 1.16));
    }
  });
  const pots = trees.filter(t => t.planter);
  const beds = trees.filter(t => t.stationBed);
  const planters = pots.length || beds.length ? monticelloPlanters(pots, beds, groundAt, shadows) : null;
  for (const mesh of [trunks, crowns, lobes, ...garden]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // (they're scattered across the whole scene: there's no one ball round them all worth testing)
  }
  group.add(trunks, crowns, lobes);
  if (garden.length) plaza.add(...garden);
  trunks.name = 'tree trunks';
  crowns.name = 'tree crowns';
  lobes.name = 'tree crown lobes';
  return { group, colliders, avenue, centre, boulevard, plaza, planters };
}

// Build in contact-shadow order, then attach the beds, scattered trees
// and grove in paint order. Only the trunk colliders span all three.
export function treeLayers(sites, groundAt, shadows) {
  const { group, colliders, planters, plaza, avenue, centre, boulevard } = buildTrees(sites, groundAt, shadows);
  return [
    ['monticello-planters', planters],
    ['trees-downtown', { group, colliders }],
    ['trees-plaza', plaza],
    ['trees-brambleton', avenue],
    ['trees-brambleton-centre', centre],
    ...boulevardLayers(boulevard),
  ];
}
