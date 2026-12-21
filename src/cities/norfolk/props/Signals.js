import * as THREE from 'three';
import { Parts } from '../landmarks/parts.js';
import { STREET } from '../landmarks/Podium.js';
import { casting } from './Casting.js';
import { granite, stopLens, goLens, walkLens, walkMetal, FRONTAGE } from '../materials.js';

// Major junctions around Scope. Mast positions estimated from the curb
// returns in the map. Azimuth faces oncoming traffic, measured from +Z.
// [x, z, degrees, lane count, through movement, optional pedestrian target]
const brambletonMasts = [
  // Brambleton at Monticello and at St. Paul's
  [-122, -118.5, 106, 3, true], [-86, -94, -76, 3, true],
  [-93, -132, 0, 2, false], [-115, -87, 180, 2, false],
  [54, -162, 104, 3, true], [105, -145, -76, 3, true],
  [92, -177, 21, 2, false], [69, -125, 195, 3, false],
];
const masts = [
  ...brambletonMasts,
  // South end of the plaza and the crossings on Charlotte
  [-91, 51, 9, 2, true], [-110, 66, 191, 2, true],
  [-82, 94, 17, 2, true], [-100, 121, 182, 1, true],
  [-110, 101, 90, 1, false], [-68, 123, -90, 2, false],
  [-178, 103, 90, 1, false], [-164, 115, -90, 1, false],
  [-164, 101, 0, 1, true], [-176, 117, 180, 1, true],
  // At Wood and Charlotte the last entry aims the pedestrian head at
  // the far landing. Only the walks parallel to through traffic are lit white.
  [172, 82, 121, 2, false, [205.6, 68.1, false]], [216, 82, -58, 2, false, [205.6, 68.1, true]],
  [203, 68, 36, 3, true, [174, 86.2, false]], [182, 112, 210, 2, true, [174.2, 91.5, true]],
];

export const nearSignal = (x, z) => masts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.5);

// One casting per mast, facing local +Z. Only the button projects below
// head height and it stays inside the existing 28 cm post footprint.
function pedestrianHead() {
  const { slate, silver, tires, shop } = FRONTAGE;
  const pieces = [];
  function box(w, h, d, x, y, z, tint) {
    pieces.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), tint]);
  }
  for (const y of [2.48, 2.94]) {
    pieces.push([new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12).translate(0, y, 0), silver]);
    box(0.09, 0.07, 0.28, 0, y, 0.22, slate);
  }
  box(0.56, 0.59, 0.19, 0, 2.71, 0.405, slate);
  box(0.525, 0.555, 0.024, 0, 2.71, 0.51, silver);
  box(0.49, 0.52, 0.022, 0, 2.71, 0.53, tires);
  box(0.54, 0.025, 0.19, 0, 2.98, 0.595, slate);
  for (const s of [-1, 1]) box(0.022, 0.53, 0.13, s * 0.253, 2.705, 0.575, slate);
  box(0.172, 0.255, 0.09, 0, 1.04, 0.185, shop);
  for (const [r, z, tint] of [[0.071, 0.235, tires], [0.052, 0.255, silver]]) {
    pieces.push([new THREE.CylinderGeometry(r, r, 0.024, 16).rotateX(Math.PI / 2).translate(0, 1.04, z), tint]);
  }
  return casting(pieces);
}

// Pictograms in centimetres, centred in the opening under the visor.
function symbol(walk) {
  const outline = walk ? [
    [-14, 0], [-6, 9], [1, 10], [8, 4], [15, 3], [15, -1], [6, 0], [2, 3],
    [1, -3], [7, -9], [11, -19], [5, -19], [1, -11], [-4, -7], [-12, -19],
    [-18, -19], [-9, -3], [-7, 3], [-12, -3],
  ] : [
    [-9, -18], [-9, -13], [-14, -6], [-14, 12], [-10, 12], [-10, 2],
    [-9, 2], [-9, 17], [-5, 17], [-5, 2], [-4, 2], [-4, 19], [0, 19],
    [0, 2], [1, 2], [1, 16], [5, 16], [5, -1], [11, 5], [14, 2], [6, -11], [4, -13], [4, -18],
  ];
  return new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x / 100, y / 100))));
}

export function buildSignals(shadows) {
  const group = new THREE.Group(), colliders = [];
  const steel = new Parts(), stop = new Parts(), go = new Parts();
  const walk = new Parts();
  const heads = new THREE.InstancedMesh(pedestrianHead(), walkMetal(), masts.filter(m => m[5]).length);
  heads.name = 'Saint Pauls pedestrian signals';
  heads.castShadow = heads.receiveShadow = true;
  // Seat the flared feet against the jointed pavement at the eight corners.
  for (const [x, z] of brambletonMasts) shadows.disc(x, STREET, z, 0.34, 0.38, 0.71, 16);
  let index = 0;
  for (const [x, z, degrees, lanes, through, target] of masts) {
    if (target) {
      const [tx, tz, lit] = target;
      const angle = Math.atan2(tx - x, tz - z);
      heads.setMatrixAt(index++, new THREE.Matrix4().makeRotationY(angle).setPosition(x, 0, z));
      const px = x + 0.548 * Math.sin(angle), pz = z + 0.548 * Math.cos(angle);
      (lit ? walk : stop).add(symbol(lit), px, 2.71, pz, angle);
      if (lit) walk.add(new THREE.CircleGeometry(0.044, 12), px, 2.866, pz, angle);
      shadows.disc(x, STREET, z, 0.35, 0.38, 0.71, 16);
    }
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
  group.add(heads, walk.mesh(walkLens(), 'Pedestrian walk signals'));
  group.add(steel.mesh(granite(), 'Traffic signal spans'), stop.mesh(stopLens(), 'Stop signals'), go.mesh(goLens(), 'Through signals'));
  return { group, colliders };
}
