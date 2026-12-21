import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { avenueBark, avenueLeaf } from '../materials.js';
import { WALK } from '../frame.js';

// Each row shares one branching model. Its branch tips also locate
// the patches of shade under the canopy.
export function treeRow(sites, groundAt, shadows, name, draw) {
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

  function underBranch(angle, x, z, tipX, tipZ) {
    const c = Math.cos(angle), s = Math.sin(angle);
    shade.push([x * c + z * s, -x * s + z * c, tipX * c + tipZ * s, -tipX * s + tipZ * c]);
  }
  draw(limb, cluster, underBranch);
  const trunk = mergeGeometries(wood), crown = mergeGeometries(leaves);
  crown.computeBoundingBox();
  const lowLeaf = crown.boundingBox.min.y;
  const stems = new THREE.InstancedMesh(trunk, avenueBark(), sites.length);
  const crowns = new THREE.InstancedMesh(crown, avenueLeaf(), sites.length);
  stems.name = name + ' branching trunks';
  crowns.name = name + ' leaf clusters';
  const m = new THREE.Matrix4(), scale = new THREE.Vector3();
  sites.forEach(({ at: [x, z], size, id, clearance = 0 }, i) => {
    const y = groundAt(x, z);
    const k = (Math.imul(id, 2654435761) >>> 0) / 4294967296;
    const turn = k * 2 * Math.PI;
    // Tuck the last crown and its shade inside the east map edge.
    const margin = Math.min(x - WALK.minX, WALK.maxX - x, z - WALK.minZ, WALK.maxZ - z);
    const width = Math.min(size, margin / 4.6);
    // The existing four-size rhythm alternates taller, narrower
    // leaders with broader low crowns along each row.
    const depth = width * (0.8 + 0.19 * k);
    const height = Math.max(clearance / lowLeaf, 0.93 + 0.17 * k + 0.33 * (1 - size));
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
