import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lampIron, lampBrass, lampGlass } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Waterside Drive is beyond the map. Carry the waterfront lanterns up the
// southbound walks, on the brick verges and just inside the Green's lawn.
// The railings share the lamp stations on Granby's two brick verges.
const axis = z => -168.4 + (z - 281) * 0.0045;
export const granbyLampRows = {
  west: [286, 299, 311, 322, 336, 350, 364, 378, 390, 404].map(z => [axis(z) - 4.8, z]),
  east: [286, 301, 316, 331, 346, 361, 376, 391].map(z => [axis(z) + 5.2, z]),
};

export function greenLampSites() {
  const out = [];
  // Pair lanterns across the two northern entrances and the south walk.
  // Leave the centre circle open between the existing trees.
  const pair = (x, z, dx, dz) => out.push([x + dx, z + dz], [x - dx, z - dz]);
  pair(-63.15, 287.55, 1.6, -1.34);
  pair(-7.8, 294.2, 1.47, 1.46);
  out.push([-56.2, 299.1], [-43.2, 308.5], [-17.2, 307.6], [-23, 316.4]);
  pair(-29.2, 338.5, 2.06, -0.09);
  pair(-28.75, 349, 2.06, -0.09);
  pair(-28.3, 359.5, 2.06, -0.09);
  return out;
}

// Turn the mouldings, acorn and cap around a common axis. Pairs of
// points at the same height form the narrow horizontal ledges.
function turned(profile, sides = 16) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
}

function lantern() {
  const iron = [
    turned([
      [0.205, 0], [0.205, 0.052], [0.155, 0.052], [0.14, 0.1],
      [0.14, 0.15], [0.117, 0.19], [0.105, 0.64], [0.133, 0.68],
      [0.133, 0.72], [0.084, 0.8], [0.072, 0.88], [0.055, 3.02],
      [0.094, 3.08], [0.094, 3.14], [0.128, 3.21], [0.187, 3.26],
      [0.187, 3.3], [0, 3.3],
    ]),
    turned([
      [0, 3.81], [0.315, 3.81], [0.315, 3.85], [0.285, 3.865],
      [0.206, 3.95], [0.108, 3.998], [0.06, 4.01], [0.045, 4.06], [0, 4.06],
    ]),
    new THREE.SphereGeometry(0.058, 10, 6).translate(0, 4.095, 0),
  ];
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.CylinderGeometry(0.014, 0.014, 0.48, 5, 1, true);
    iron.push(rib.rotateX(-0.026).translate(0, 0.416, 0.11).rotateY(i * Math.PI / 6));
  }
  const glass = turned([[0.15, 3.29], [0.224, 3.38], [0.274, 3.49], [0.29, 3.61], [0.272, 3.82]], 24);
  // Slim curved guards stand proud of the opal diffuser.
  const guard = new THREE.CatmullRomCurve3([
    [0.164, 3.29], [0.237, 3.38], [0.287, 3.49], [0.302, 3.61], [0.285, 3.82],
  ].map((p) => new THREE.Vector3(...p, 0)));
  for (let i = 0; i < 6; i++) iron.push(new THREE.TubeGeometry(guard, 6, 0.014, 5).rotateY(i * Math.PI / 3));

  const brass = [
    turned([[0.073, 0.82], [0.094, 0.82], [0.094, 0.856], [0.072, 0.856]]),
    turned([[0.09, 3.094], [0.102, 3.094], [0.102, 3.129], [0.09, 3.129]]),
    turned([[0.29, 3.6], [0.309, 3.6], [0.309, 3.623], [0.288, 3.623]], 24),
  ];
  for (let i = 0; i < 4; i++) {
    brass.push(new THREE.CylinderGeometry(0.019, 0.019, 0.027, 6).translate(0, 0.065, 0.174).rotateY(i * Math.PI / 2));
  }
  return [
    [mergeGeometries(iron), lampIron(), 'Fluted iron standards'],
    [mergeGeometries(brass), lampBrass(), 'Lantern bands and anchors'],
    [glass, lampGlass(), 'Opal lanterns'],
  ];
}

export function buildWatersideLamps(shadows) {
  const group = new THREE.Group(), colliders = [];
  group.name = 'Waterside lamps';
  const points = [...granbyLampRows.west, ...granbyLampRows.east, ...greenLampSites()];
  const matrix = new THREE.Matrix4();
  for (const [geometry, material, name] of lantern()) {
    const mesh = new THREE.InstancedMesh(geometry, material, points.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    points.forEach(([x, z], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, STREET, z)));
    group.add(mesh);
  }
  for (const [x, z] of points) {
    shadows.disc(x, STREET, z, 0.2, 0.49, 0.7, 16);
    colliders.push({ name: 'lamp', minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2 });
  }
  return { group, colliders };
}
