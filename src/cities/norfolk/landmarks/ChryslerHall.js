import * as THREE from 'three';
import { concrete, concreteDeep, glazing } from '../materials.js';
import { Massing } from '../geometry.js';
import { Parts } from './parts.js';

/**
 * Chrysler Hall (1972), the concert hall across Scope Plaza from the arena and built with it: a
 * square pavilion with a deep flat roof held all the way round on tall, slender concrete piers that
 * flare where they meet it, glass set back behind them, and the stage house rising out of the roof.
 *
 * Day 0 is its massing on OpenStreetMap's footprint:
 *
 *   the roof      the footprint itself, as a deep slab at the top of the piers
 *   the piers     a row round the footprint's edge, each with a flared head under the slab
 *   the hall      the footprint set back behind the piers, as dark glass
 *   the stage     a plain block through the roof, at the side away from the plaza
 *
 * The lobby's stairs and chandeliers, the doors and the lettering come later. No photograph is used.
 */
const PIER_H = 19.5;
const SLAB = 2.4; // the roof's depth
const SET_BACK = 4.2; // from the piers to the glass
const BAY = 4.6; // between piers, about
const STAGE_TOP = 31;

/**
 * `footprint`: the hall's outline from the map ([x, z] points); it's all but a rectangle square to
 * the scene, and is taken as one. Returns the group to add.
 */
export function buildChryslerHall(footprint) {
  const xs = footprint.map((p) => p[0]);
  const zs = footprint.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const group = new THREE.Group();
  group.name = 'Chrysler Hall';
  const add = (mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];

  // The hall behind the piers, and the roof over all of it.
  const glass = new Massing().block(rect(x0 + SET_BACK, x1 - SET_BACK, z0 + SET_BACK, z1 - SET_BACK), { top: PIER_H, tone: '#ffffff', roof: '#ffffff', edges: false });
  const hall = add(new THREE.Mesh(glass.geometry(), glazing()));
  hall.geometry.deleteAttribute('color');
  const roof = new Parts();
  roof.box(x1 - x0, SLAB, z1 - z0, (x0 + x1) / 2, PIER_H, (z0 + z1) / 2);
  // The stage house: over the half of the hall that's away from the plaza (the plaza is to the west and north).
  const stage = { x0: x0 + (x1 - x0) * 0.46, x1: x1 - SET_BACK - 3, z0: z0 + (z1 - z0) * 0.2, z1: z1 - (z1 - z0) * 0.2 };
  roof.box(stage.x1 - stage.x0, STAGE_TOP - PIER_H - SLAB, stage.z1 - stage.z0, (stage.x0 + stage.x1) / 2, PIER_H + SLAB, (stage.z0 + stage.z1) / 2);
  // The piers, evenly round the edge, one at each corner.
  const piers = new Parts();
  const row = (ax, az, bx, bz) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / BAY));
    for (let i = 0; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const z = az + ((bz - az) * i) / n;
      piers.box(0.62, PIER_H - 3.4, 0.62, x, 0, z);
      // The flared head: a square that widens to the bay as it meets the roof.
      piers.add(new THREE.CylinderGeometry(BAY * 0.69, 0.44, 3.4, 4, 1), x, PIER_H - 1.7, z, Math.PI / 4);
    }
  };
  const inset = 0.5;
  const [a, b, c, d] = [x0 + inset, x1 - inset, z0 + inset, z1 - inset];
  row(a, c, b, c);
  row(b, c, b, d);
  row(b, d, a, d);
  row(a, d, a, c);
  add(roof.mesh(concrete(), 'Chrysler Hall roof'));
  add(piers.mesh(concrete(), 'Chrysler Hall piers'));
  // The paving under the roof's overhang, a step up from the plaza: in the roof's shade.
  const podium = new Parts().box(x1 - x0, 0.3, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2);
  add(podium.mesh(concreteDeep(), 'Chrysler Hall podium'));

  return { group, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: STAGE_TOP };
}
