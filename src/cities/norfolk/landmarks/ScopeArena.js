import * as THREE from 'three';
import { castStone, concreteDeep, granite, coping, planting, ribbed } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';
import { buttress, padStone, rimPanel } from './ArenaStone.js';
import { arenaDome } from './ArenaDome.js';
import { buildGallery } from './ArenaGallery.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
// Adapt the section in Segal & Adriaenssens (2013), fig. 13, to
// the mapped gallery radius and the existing plaza datum.
const RIM_Y = 14.16;
const FOOT_R = 67;
const SOFFIT = 12.95;

/** The middle of a ring of points, and how far out they are. */
function circle(ring) {
  let x = 0;
  let z = 0;
  for (const p of ring) (x += p[0]), (z += p[1]);
  x /= ring.length;
  z /= ring.length;
  let r = 0;
  for (const p of ring) r += Math.hypot(p[0] - x, p[1] - z);
  return { x, z, r: r / ring.length };
}

/**
 * `footprint`: the arena's outline from the map ([x, z] points). Returns the group to add, with
 * `centre` ({ x, z }), `radius` (of the glass wall) and `colliders` (the feet of its struts: the
 * drum itself is the footprint, which Ground.js boxes like any other).
 */
export function buildScopeArena(footprint, shadows) {
  const { x: cx, z: cz, r: R } = circle(footprint);
  const group = new THREE.Group();
  group.name = 'Scope Arena';
  // The glass follows the mapped drum. The bearing line is just
  // outside it and the folded lip projects beyond the head of each V.
  const shellR = R + 2.15;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  const step = Math.PI * 2 / BUTTRESSES;
  const solid = new Parts(), shade = new Parts(), trim = new Parts();
  const edges = new Parts(), beds = new Parts(), leaves = new Parts();
  const colliders = [], trees = [];
  shadows.disc(cx, 0, cz, R, 11, 0.73, 96);
  const ring = (parts, r, y, h, sides = 144) =>
    parts.add(new THREE.CylinderGeometry(r, r, h, sides), cx, y + h / 2, cz);
  const sweep = (parts, profile, sides = 192) => {
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
    parts.add(g, cx, 0, cz);
  };
  ring(shade, R + 0.15, -0.14, 0.155);
  ring(shade, R + 0.17, SOFFIT, 0.39, 192);

  // The thick part of the ring beam sits behind the glass line.
  // Leave a narrow shadow under its cantilevered, upturned edge.
  sweep(trim, [[R - 0.06, SOFFIT - 0.15], [R + 0.32, SOFFIT - 0.15], [R + 0.32, SOFFIT]]);
  // Behind the joints in the folded beam, return the crown of the
  // upstand down into the gutter below the edge of the roof coating.
  sweep(trim, [[R + 0.15, SOFFIT + 0.05], [R + 1.88, SOFFIT + 0.05],
    [R + 1.88, SOFFIT + 0.32], [R + 2.52, SOFFIT + 0.5], [R + 3.37, SOFFIT + 1.37]]);
  // Fold the light outer arris back over the dark collector. The
  // two slopes terminate in the same trough below the visible lip.
  sweep(edges, [[R + 3.45, RIM_Y + 0.15], [R + 3.64, RIM_Y + 0.17],
    [R + 3.64, RIM_Y + 0.29], [R + 3.25, RIM_Y + 0.29], [R + 3.18, RIM_Y + 0.09]]);
  sweep(trim, [[R + 3.26, RIM_Y + 0.13], [R + 3.03, RIM_Y - 0.08],
    [shellR + 0.19, RIM_Y - 0.08], [shellR + 0.13, RIM_Y - 0.15]]);
  const width = 2 * R * Math.sin(step / 2);

  const seatR = R + 1.12;
  const support = buttress(FOOT_R, seatR, SOFFIT, step);
  const gallery = buildGallery(group, cx, cz, R, SOFFIT, BUTTRESSES, support.bearing);
  const panel = rimPanel(R, SOFFIT, step / 2);
  const lamp = new THREE.CylinderGeometry(0.21, 0.16, 0.27, 10).rotateX(-0.94);
  for (let i = 0; i < BUTTRESSES; i++) {
    const a = i * step;
    const radial = Math.PI / 2 - a;
    // Planting recessed under the south gallery, clear of the doors.
    // Follow the chords between bearings to keep a walk along the glass.
    if ([3, 5, 6, 7, 9].includes(i)) {
      const r = R + 5.6;
      const [gx, , gz] = around(r, a);
      const point = (u, v) => [gx + u * Math.cos(radial) + v * Math.sin(radial), gz - u * Math.sin(radial) + v * Math.cos(radial)];
      const length = width - 1.25;
      // The gallery seat walls carry the same stepped shadow line as
      // the eaves. Individual capstones stay inside the original lip.
      trim.box(length - 0.14, 0.08, 3.03, gx, 0, gz, radial);
      beds.box(length, 0.31, 3.2, gx, 0.08, gz, radial);
      trim.box(length - 0.05, 0.16, 3.12, gx, 0.39, gz, radial);
      const pitch = (length + 0.2) / 8;
      for (let j = 0; j < 8; j++) {
        const [px, pz] = point((j - 3.5) * pitch, 0);
        edges.pier(px, pz, radial, [
          [0.43, pitch - 0.1, 3.28], [0.48, pitch - 0.025, 3.4],
          [0.56, pitch - 0.025, 3.4], [0.59, pitch - 0.066, 3.36],
        ]);
      }
      leaves.box(length - 0.5, 0.27, 2.7, gx, 0.59, gz, radial);
      shadows.pad(gx, 0, gz, length, 3.2, radial);
      const ends = length / 2;
      colliders.push(...strips([point(-ends, -1.6), point(ends, -1.6), point(ends, 1.6), point(-ends, 1.6)], { name: 'planter', step: 0.64 }));
      for (const u of [-3.9, 0, 3.9]) {
        const at = point(u, 0);
        trees.push({ id: -3000 - trees.length, at, size: u ? 0.52 : 0.7 });
      }
    }

    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    for (const piece of support.stone) solid.add(piece.clone(), fx, 0, fz, turn);
    for (const piece of support.joints) trim.add(piece.clone(), fx, 0, fz, turn);
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    padStone(gallery, bx, bz, turn);
    shadows.pad(bx, 0, bz, 2.21, 4.8, turn, 2.1, 0.59);
    shadows.pad(bx, 0, bz, 2.24, 4.87, turn, 0.48, 0.72);
    for (const side of [-1, 1]) {
      const seat = axis + side * step / 4;
      const yaw = Math.PI / 2 - seat;
      solid.add(panel.clone(), cx, 0, cz, yaw);
      // A tilted round floodlight above each bearing.
      trim.box(0.12, 0.28, 0.13, ...around(R + 3.38, seat, RIM_Y + 0.26), yaw);
      trim.add(lamp.clone(), ...around(R + 3.36, seat, RIM_Y + 0.58), yaw);
    }
    const rx = 1.48 * Math.abs(Math.cos(turn)) + 2.62 * Math.abs(Math.sin(turn));
    const rz = 1.48 * Math.abs(Math.sin(turn)) + 2.62 * Math.abs(Math.cos(turn));
    colliders.push({ minX: bx - rx, maxX: bx + rx, minZ: bz - rz, maxZ: bz + rz, name: 'wall' });
  }

  const { mesh, top } = arenaDome(cx, cz, shellR, RIM_Y, { sweep, trim, edges });
  group.add(beds.mesh(ribbed(), 'Gallery planting walls'), leaves.mesh(planting(), 'Gallery gardens'),
    mesh, edges.mesh(coping(), 'Rim and gallery coping'),
    solid.mesh(castStone(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top, colliders, trees, ...gallery };
}
