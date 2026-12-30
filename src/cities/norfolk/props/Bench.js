import * as THREE from 'three';

// Side elevation in metres. Local +Z faces the walk.
export function section(outline, width, curveSegments = 4) {
  return new THREE.ExtrudeGeometry(outline, { depth: width, bevelEnabled: false, curveSegments })
    .translate(0, 0, -width / 2).rotateY(-Math.PI / 2);
}
