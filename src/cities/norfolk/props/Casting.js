import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the contrasting faces into each casting before instancing it.
// For mixed castings give flat faces sequential indices. This preserves
// their individual normals without expanding the other indexed parts.
export function casting(pieces, { keepIndex = false } = {}) {
  const indexed = keepIndex && pieces.some(([g]) => g.index);
  let sequential;
  return mergeGeometries(pieces.map(([geometry, color]) => {
    const g = geometry.index && !indexed ? geometry.toNonIndexed() : geometry;
    if (indexed && !g.index) {
      const count = g.attributes.position.count;
      // Repeated ribs and braces can use the same local indices until merged.
      sequential ??= new Map();
      if (!sequential.has(count)) {
        const array = count <= 65535 ? new Uint16Array(count) : new Uint32Array(count);
        for (let i = 0; i < count; i++) array[i] = i;
        sequential.set(count, new THREE.BufferAttribute(array, 1));
      }
      g.setIndex(sequential.get(count));
    }
    const tint = new THREE.Color(color);
    const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b);
    g.setAttribute('color', rgb);
    return g;
  }));
}

// Sidewalk fittings always retain shared corners, even in mixed batches.
const indexedOptions = { keepIndex: true };
export const indexedCasting = pieces => casting(pieces, indexedOptions);

// Each sidewalk chunk keeps its own instance lists, with the same site
// coordinates and optional width scale used to lay out the pavement.
export function sidewalkFittings(label, height, batches) {
  const group = new THREE.Group();
  group.name = label;
  group.position.y = height;
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (const [sites, geometry, material, name, lodLimit] of batches) {
    const mesh = new THREE.InstancedMesh(geometry, material, sites.length);
    sites.forEach(([x, z, turn, width = 1], i) => {
      matrix.makeRotationY(turn).scale(scale.set(width, 1, 1)).setPosition(x, 0, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.name = name;
    if (lodLimit !== undefined) mesh.userData.lodLimit = lodLimit;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
