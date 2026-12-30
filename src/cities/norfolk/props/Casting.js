import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the contrasting faces into each casting before instancing it.
// Fresh indexed parts can retain their shared corners. Mixed layouts
// still need a common, unindexed stream for mergeGeometries.
export function casting(pieces, { keepIndex = false } = {}) {
  const indexed = keepIndex && pieces.every(([g]) => g.index);
  return mergeGeometries(pieces.map(([geometry, color]) => {
    const g = geometry.index && !indexed ? geometry.toNonIndexed() : geometry;
    const tint = new THREE.Color(color);
    const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b);
    g.setAttribute('color', rgb);
    return g;
  }));
}
