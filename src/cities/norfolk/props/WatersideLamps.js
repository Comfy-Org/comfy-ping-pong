import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sidewalkFittings } from './Casting.js';
import { lampIron, lampBrass, lampGlass } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { granbyLampRows, greenLampSites } from './LampSites.js';

// Turn the mouldings, acorn and cap around a common axis. Pairs of
// points at the same height form the narrow horizontal ledges.
export function lampProfile(profile, sides = 16) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
}

function lantern(poses) {
  const iron = [
    lampProfile([
      [0.205, 0], [0.205, 0.052], [0.155, 0.052], [0.14, 0.1],
      [0.14, 0.15], [0.117, 0.19], [0.105, 0.64], [0.133, 0.68],
      [0.133, 0.72], [0.084, 0.8], [0.072, 0.88], [0.055, 3.02],
      [0.094, 3.08], [0.094, 3.14], [0.128, 3.21], [0.187, 3.26],
      [0.187, 3.3], [0, 3.3],
    ]),
    lampProfile([
      [0, 3.81], [0.315, 3.81], [0.315, 3.85], [0.285, 3.865],
      [0.206, 3.95], [0.108, 3.998], [0.06, 4.01], [0.045, 4.06], [0, 4.06],
    ]),
    new THREE.SphereGeometry(0.058, 10, 6).translate(0, 4.095, 0),
  ];
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.CylinderGeometry(0.014, 0.014, 0.48, 5, 1, true);
    iron.push(rib.rotateX(-0.026).translate(0, 0.416, 0.11).rotateY(i * Math.PI / 6));
  }
  const glass = lampProfile([[0.15, 3.29], [0.224, 3.38], [0.274, 3.49], [0.29, 3.61], [0.272, 3.82]], 24);
  // Slim curved guards stand proud of the opal diffuser.
  const guard = new THREE.CatmullRomCurve3([
    [0.164, 3.29], [0.237, 3.38], [0.287, 3.49], [0.302, 3.61], [0.285, 3.82],
  ].map((p) => new THREE.Vector3(...p, 0)));
  // Sweep the guard once, then rotate copies of its finished buffers.
  const wire = new THREE.BufferGeometry().copy(new THREE.TubeGeometry(guard, 6, 0.014, 5));
  for (let i = 0; i < 6; i++) iron.push(wire.clone().rotateY(i * Math.PI / 3));

  const brass = [
    lampProfile([[0.073, 0.82], [0.094, 0.82], [0.094, 0.856], [0.072, 0.856]]),
    lampProfile([[0.09, 3.094], [0.102, 3.094], [0.102, 3.129], [0.09, 3.129]]),
    lampProfile([[0.29, 3.6], [0.309, 3.6], [0.309, 3.623], [0.288, 3.623]], 24),
  ];
  for (let i = 0; i < 4; i++) {
    brass.push(new THREE.CylinderGeometry(0.019, 0.019, 0.027, 6).translate(0, 0.065, 0.174).rotateY(i * Math.PI / 2));
  }
  return [
    // The iron only loses collapsed cap triangles. The anchor heads
    // also share adjacent corners, and the glass keeps its original index.
    [poses, mergeGeometries(iron), lampIron(), 'Fluted iron standards', 1],
    [poses, mergeGeometries(brass), lampBrass(), 'Lantern bands and anchors', 2],
    [poses, glass, lampGlass(), 'Opal lanterns', 0],
  ];
}

export function buildWatersideLamps(shadows) {
  const colliders = [];
  const points = [...granbyLampRows.west, ...granbyLampRows.east, ...greenLampSites()];
  const poses = points.map(([x, z]) => new THREE.Matrix4().makeTranslation(x, STREET, z));
  const group = sidewalkFittings('Waterside lamps', 0, lantern(poses));
  for (const [x, z] of points) {
    shadows.disc(x, STREET, z, 0.2, 0.49, 0.7, 16);
    colliders.push({ name: 'lamp', minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2 });
  }
  return { group, colliders };
}
