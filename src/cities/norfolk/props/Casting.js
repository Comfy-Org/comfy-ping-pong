import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the contrasting faces into each casting before instancing it.
export function casting(pieces) {
  return mergeGeometries(pieces.map(([geometry, color]) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const tint = new THREE.Color(color);
    const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b);
    g.setAttribute('color', rgb);
    return g;
  }));
}
