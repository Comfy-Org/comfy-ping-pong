import * as THREE from 'three';
import { Parts } from '../landmarks/parts.js';
import { granite, stopLens, goLens } from '../materials.js';

// Major junctions around Scope. Mast positions estimated from the curb
// returns in the map. Azimuth faces oncoming traffic, measured from +Z.
// [x, z, degrees, lane count, through movement]
const masts = [
  // Brambleton at Monticello and at St. Paul's
  [-122, -118.5, 106, 3, true], [-86, -94, -76, 3, true],
  [-93, -132, 0, 2, false], [-115, -87, 180, 2, false],
  [54, -162, 104, 3, true], [105, -145, -76, 3, true],
  [92, -177, 21, 2, false], [69, -125, 195, 3, false],
  // South end of the plaza and the crossings on Charlotte
  [-91, 51, 9, 2, true], [-110, 66, 191, 2, true],
  [-82, 94, 17, 2, true], [-100, 121, 182, 1, true],
  [-110, 101, 90, 1, false], [-68, 123, -90, 2, false],
  [-178, 103, 90, 1, false], [-164, 115, -90, 1, false],
  [-164, 101, 0, 1, true], [-176, 117, 180, 1, true],
  [172, 82, 121, 2, false], [216, 82, -58, 2, false],
  [203, 68, 36, 3, true], [182, 112, 210, 2, true],
];

export const nearSignal = (x, z) => masts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.5);

export function buildSignals() {
  const group = new THREE.Group(), colliders = [];
  const steel = new Parts(), stop = new Parts(), go = new Parts();
  for (const [x, z, degrees, lanes, through] of masts) {
    const yaw = degrees * Math.PI / 180;
    const at = (t, y, offset = 0) => [
      x - t * Math.cos(yaw) + offset * Math.sin(yaw), y, z + t * Math.sin(yaw) + offset * Math.cos(yaw),
    ];
    const span = lanes * 3.45 + 1.25;
    steel.add(new THREE.CylinderGeometry(0.11, 0.19, 7.4, 8), x, 3.7, z);
    steel.add(new THREE.CylinderGeometry(0.23, 0.35, 0.68, 8), x, 0.34, z);
    steel.add(new THREE.CylinderGeometry(0.07, 0.14, span, 8).rotateZ(Math.PI / 2), ...at(span / 2, 6.75), yaw);
    colliders.push({ name: 'post', minX: x - 0.28, maxX: x + 0.28, minZ: z - 0.28, maxZ: z + 0.28 });
    for (let i = 0; i < lanes; i++) {
      const t = 3.45 * (i + 1);
      steel.box(0.57, 1.42, 0.32, ...at(t, 5.39), yaw);
      for (const slot of [-1, 0, 1]) {
        const y = 6.08 + slot * 0.43;
        steel.box(0.42, 0.07, 0.32, ...at(t, y + 0.18, 0.28), yaw);
        const lens = slot === (through ? -1 : 1) ? (through ? go : stop) : steel;
        lens.add(new THREE.CircleGeometry(0.152, 10), ...at(t, y, 0.17), yaw);
      }
    }
  }
  group.add(steel.mesh(granite(), 'Traffic signal spans'), stop.mesh(stopLens(), 'Stop signals'), go.mesh(goLens(), 'Through signals'));
  return { group, colliders };
}
