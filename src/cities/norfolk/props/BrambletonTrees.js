import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { avenueBark, avenueLeaf } from '../materials.js';
import { WALK } from '../frame.js';

// Five ascending scaffold limbs. The side shoots carry the smaller
// clusters out into the gaps between the main ones. Model in metres
// so the same fork positions can drive the wood, foliage and shade.
function avenueTree() {
  const wood = [], leaves = [], shade = [];
  const up = new THREE.Vector3(0, 1, 0);
  function limb(sides, sections, angle = 0) {
    const g = new THREE.CylinderGeometry(1, 1, 1, sides, sections.length - 1, true);
    const { position: p, uv } = g.attributes;
    // Orient each section across its branch. Horizontal sections
    // pinch the low forks into ribbons when seen from the pavement.
    const axes = sections.map((_, j) => {
      const a = sections[Math.max(0, j - 1)], b = sections[Math.min(j + 1, sections.length - 1)];
      const tangent = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      return new THREE.Quaternion().setFromUnitVectors(up, tangent);
    });
    const offset = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const j = Math.round((p.getY(i) + 0.5) * (sections.length - 1));
      const [x, y, z, radius] = sections[j];
      const flute = Math.sin(uv.getX(i) * 10 * Math.PI + y * 0.9);
      const r = radius * (1 + 0.065 * flute);
      offset.set(p.getX(i), 0, p.getZ(i)).multiplyScalar(r).applyQuaternion(axes[j]);
      p.setXYZ(i, x + offset.x, y + offset.y, z + offset.z);
      uv.setY(i, y * 0.41);
    }
    g.computeVertexNormals();
    // Join the normals across the UV seam without joining the texture.
    const n = g.attributes.normal, seam = new THREE.Vector3();
    for (let i = 0; i < n.count; i += sides + 1) {
      offset.fromBufferAttribute(n, i).add(seam.fromBufferAttribute(n, i + sides)).normalize();
      for (const k of [i, i + sides]) n.setXYZ(k, offset.x, offset.y, offset.z);
    }
    wood.push(g.rotateY(angle));
  }

  function cluster(x, y, z, radius, height, angle, tip = false) {
    const g = tip ? new THREE.IcosahedronGeometry(1) : new THREE.SphereGeometry(1, 6, 4).toNonIndexed();
    const { position: p, normal, uv } = g.attributes, rgb = [];
    const tint = Math.sin(x * 4.1 + z * 3.7 + angle);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
      const k = 1 + 0.14 * Math.sin(9 * u + 7 * v - 4 * w + y) + 0.07 * Math.cos(7 * w - 5 * v + x);
      p.setXYZ(i, x + radius * u * k, y + height * v * k, z + radius * w * k * 0.93);
      // Keep the broad leaves at the ends of the thinner sprays in
      // scale with the inner crown. Vary the pattern between branches.
      if (tip) uv.setXY(i, uv.getX(i) * 0.55 + angle, uv.getY(i) * 0.55 + 0.21);
      normal.setXYZ(i, u, v * radius / height, w / 0.93);
      const light = 0.86 + 0.28 * v + 0.12 * (y - 5.3) + 0.42 * (k - 1) + (tip ? 0.24 : 0);
      rgb.push(light * (0.99 + 0.14 * tint), light, light * (0.91 - 0.16 * tint));
    }
    g.normalizeNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    leaves.push(g.rotateY(angle));
  }

  // The root flare fits inside the cast collar. The first lateral
  // shoots start well above the sidewalk, even on the shortest trees.
  limb(14, [[0, 0, 0, 0.184], [0, 0.13, 0, 0.174], [0.018, 0.42, 0.01, 0.15],
    [0.014, 1, 0, 0.149], [-0.03, 2.12, 0.02, 0.135], [0, 2.94, 0, 0.128], [0.04, 3.84, 0, 0.1],
    [-0.18, 4.68, 0.09, 0.073], [0.12, 6.46, 0, 0.032]]);
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4, y = 2.94 + 0.18 * j;
    const r = 2.14 + 0.27 * Math.cos(2 * a);
    const elbow = [0.97, y + 0.82, -0.13];
    const reach = r + 0.86, rise = y + 1.46 + 0.21 * Math.sin(a);
    limb(6, [[0, y, 0, 0.109], [0.27, y + 0.36, 0.048, 0.09],
      [...elbow, 0.074], [r, y + 1.81, 0, 0.024]], a);
    limb(5, [[...elbow, 0.054], [1.26, y + 1.24, 0.52, 0.039],
      [1.53, y + 2.13, 1.12, 0.017]], a);
    // A low fork carries two tapering sprays clear of the larger crown.
    const joint = [r - 0.17, y + 1.13, -0.54];
    limb(4, [[...elbow, 0.052], [...joint, 0.031], [reach, rise, -0.68, 0.011]], a);
    limb(3, [[...joint, 0.027], [r + 0.26, rise + 0.18, -1.35, 0.012]], a);
    cluster(r, y + 1.96, 0, 1.38, 1.18, a);
    cluster(1.45, y + 2.36, 1.04, 1.22, 1.28, a);
    cluster(reach - 0.23, rise + 0.14, -0.68, 0.85, 0.65, a, true);
    cluster(reach + 0.34, rise, -0.49, 0.52, 0.39, a, true);
    cluster(r + 0.26, rise + 0.18, -1.35, 0.74, 0.54, a, true);
    // The same rotation places the shade under the projecting forks.
    const c = Math.cos(a), s = Math.sin(a);
    shade.push([r * c, -r * s, reach * c - 0.68 * s, -reach * s - 0.68 * c]);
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
    const width = Math.min(size, margin / 4.6);
    // The existing four-size rhythm alternates taller, narrower
    // leaders with broader low crowns along each row.
    const depth = width * (0.8 + 0.19 * k);
    const height = 0.93 + 0.17 * k + 0.33 * (1 - size);
    m.makeRotationY(turn).scale(scale.set(width, height, depth)).setPosition(x, y, z);
    stems.setMatrixAt(i, m);
    crowns.setMatrixAt(i, m);
    crowns.setColorAt(i, new THREE.Color(0.83 + 0.34 * k, 1.06, 1.07 - 0.29 * k));

    // Broken diffuse shade follows the actual low boughs on both
    // sides of the kerb, even outside the moving sun shadow.
    shadows.disc(x, y, z, width * 0.74, width * 2.85, 0.32, 16);
    for (const [u, v, tx, tz] of shade) {
      const p = new THREE.Vector3(u, 0, v).applyMatrix4(m);
      shadows.disc(p.x, y, p.z, width * 0.54, width * 1.37, 0.18);
      p.set(tx, 0, tz).applyMatrix4(m);
      shadows.disc(p.x, y, p.z, width * 0.31, width * 0.86, 0.14, 8);
    }
  });
  return [stems, crowns];
}
