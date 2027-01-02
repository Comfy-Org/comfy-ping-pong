import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { levelsThrough } from '../../shared/DistanceLOD.js';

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
    // Repeated studs already carry the tints of both the cap and the skirt.
    if (color === undefined) return g;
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
// The last field selects the final useful index from DistanceLOD:
// 0 original, 1 collapsed faces removed, 2 adjacent reuse, 3 wide reuse.
export function sidewalkFittings(label, height, batches, group = new THREE.Group()) {
  group.name = label;
  group.position.y = height;
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (const [sites, geometry, material, name, tier = 3] of batches) {
    // Every tier draws the same solid surfaces. Start at the last distinct
    // index to skip collapsed ends and share matching corners even up close.
    const surface = tier ? levelsThrough(geometry, tier)[tier] : geometry;
    const mesh = new THREE.InstancedMesh(surface, material, sites.length);
    sites.forEach((site, i) => {
      // Lamp rows and the park supply poses with street elevation baked in.
      if (site.isMatrix4) return mesh.setMatrixAt(i, site);
      const [x, z, turn, width = 1] = site;
      matrix.makeRotationY(turn).scale(scale.set(width, 1, 1)).setPosition(x, 0, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
