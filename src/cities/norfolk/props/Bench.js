import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { benchTimber, lampBrass, lampIron } from '../materials.js';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';

// Side elevation in metres. Local +Z faces the walk.
export function section(outline, width, curveSegments = 4) {
  const profile = new THREE.ExtrudeGeometry(outline, { depth: width, bevelEnabled: false, curveSegments })
    .translate(0, 0, -width / 2).rotateY(-Math.PI / 2);
  // The cap and sides use one finish. Keep their normal and UV seams.
  profile.clearGroups();
  return indexStaticTriangles(profile, { wide: true });
}

// The pins and rails repeat their cap centres. Pack the complete bench
// casting once for the camera and shadow instances at every distance.
export function benchHardware(parts) {
  return indexStaticTriangles(mergeGeometries(parts).toNonIndexed(), { wide: true });
}

// The plaza seats and street benches share the same three finishes.
const finishes = { wood: benchTimber, iron: lampIron, brass: lampBrass };
export function benchPart(group, geometry, finish, count, name) {
  const mesh = new THREE.InstancedMesh(geometry, finishes[finish](), count);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
