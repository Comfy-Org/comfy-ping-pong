import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { avenueBark, avenueLeaf } from '../materials.js';
import { WALK } from '../frame.js';

// Five ascending scaffold limbs. The side shoots carry the smaller
// clusters out into the gaps between the main ones. Model in metres
// so the same fork positions can drive the wood, foliage and shade.
function avenueTree() {
  const wood = [], leaves = [], shade = [];
  function limb(sides, sections, angle = 0) {
    const g = new THREE.CylinderGeometry(1, 1, 1, sides, sections.length - 1, true);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z, radius] = sections[Math.round((p.getY(i) + 0.5) * (sections.length - 1))];
      const flute = Math.sin(uv.getX(i) * 10 * Math.PI + y * 0.9);
      const r = radius * (1 + 0.065 * flute);
      p.setXYZ(i, x + r * p.getX(i), y, z + r * p.getZ(i));
      uv.setY(i, y * 0.41);
    }
    g.computeVertexNormals();
    wood.push(g.rotateY(angle));
  }

  function cluster(x, y, z, radius, height, angle, tip = false) {
    const g = tip ? new THREE.IcosahedronGeometry(1) : new THREE.SphereGeometry(1, 7, 4).toNonIndexed();
    const p = g.attributes.position, rgb = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
      const k = 1 + 0.12 * Math.sin(9 * u + 7 * v - 4 * w + y);
      p.setXYZ(i, x + radius * u * k, y + height * v * k, z + radius * w * k * 0.93);
      const light = 0.78 + 0.34 * v + 0.13 * (y - 5.3) + 0.4 * (k - 1);
      rgb.push(light * 0.96, light, light * 0.9);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    leaves.push(g.rotateY(angle));
  }

  // The root flare fits inside the cast collar. The first lateral
  // shoots start well above the sidewalk, even on the shortest trees.
  limb(12, [[0, 0, 0, 0.187], [0, 0.19, 0, 0.168], [0.014, 1, 0, 0.149],
    [-0.03, 2.12, 0.02, 0.135], [0, 2.94, 0, 0.128], [0.04, 3.84, 0, 0.1],
    [-0.18, 4.68, 0.09, 0.073], [0.12, 6.46, 0, 0.032]]);
  for (let j = 0; j < 5; j++) {
    const a = j * 2 * Math.PI / 5, y = 2.94 + 0.19 * (j * 3 % 5);
    const r = 2.03 + 0.22 * Math.cos(2 * a);
    limb(6, [[0, y, 0, 0.102], [0.29, y + 0.38, 0.05, 0.085],
      [0.96, y + 0.84, -0.13, 0.062], [r, y + 1.81, 0, 0.022]], a);
    limb(4, [[0.76, y + 0.69, -0.08, 0.055], [1.15, y + 1.28, 0.59, 0.037],
      [1.42, y + 2.13, 1.06, 0.017]], a);
    cluster(r, y + 1.94, 0, 1.38, 1.2, a);
    cluster(1.45, y + 2.36, 1.04, 1.16, 1.35, a);
    cluster(r + 0.65, y + 1.54, -0.6, 0.71, 0.67, a, true);
    shade.push([Math.cos(a) * r, -Math.sin(a) * r]);
  }
  for (let i = 0; i < 3; i++) cluster(0.83, 6.15 + 0.24 * i, 0, 1.71, 1.6, i * 2.09);
  return { trunk: mergeGeometries(wood), crown: mergeGeometries(leaves), shade };
}

export function brambletonTrees(sites, groundAt, shadows) {
  const { trunk, crown, shade } = avenueTree();
  const stems = new THREE.InstancedMesh(trunk, avenueBark(), sites.length);
  const crowns = new THREE.InstancedMesh(crown, avenueLeaf(), sites.length);
  stems.name = 'Brambleton branching trunks';
  crowns.name = 'Brambleton leaf clusters';
  const m = new THREE.Matrix4(), scale = new THREE.Vector3();
  sites.forEach(({ at: [x, z], size, id }, i) => {
    const y = groundAt(x, z);
    const k = (Math.imul(id, 2654435761) >>> 0) / 4294967296;
    const turn = k * 2 * Math.PI;
    // Tuck the last crown and its shade inside the east map edge.
    const margin = Math.min(x - WALK.minX, WALK.maxX - x, z - WALK.minZ, WALK.maxZ - z);
    const width = Math.min(size, margin / 4.4);
    const depth = width * (0.84 + 0.14 * k);
    m.makeRotationY(turn).scale(scale.set(width, 0.92 + 0.19 * k, depth)).setPosition(x, y, z);
    stems.setMatrixAt(i, m);
    crowns.setMatrixAt(i, m);
    crowns.setColorAt(i, new THREE.Color(0.83 + 0.34 * k, 1.06, 1.07 - 0.29 * k));

    // Broken diffuse shade follows the actual low boughs on both
    // sides of the kerb, even outside the moving sun shadow.
    shadows.disc(x, y, z, width * 0.74, width * 2.85, 0.32, 16);
    for (const [u, v] of shade) {
      const p = new THREE.Vector3(u, 0, v).applyMatrix4(m);
      shadows.disc(p.x, y, p.z, width * 0.52, width * 1.45, 0.17);
    }
  });
  return [stems, crowns];
}
