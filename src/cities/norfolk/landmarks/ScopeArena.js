import * as THREE from 'three';
import { concrete, concreteDeep, domeSkin, granite, lettering, coping, arenaBanner, planting, ribbed } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';
import { Facade } from './Facade.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
const RIM_Y = 16.1;
const APEX_Y = 33.5;
const FOOT_R = 67;
const BEAM = 1.8;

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
  const rimR = R + 2.35;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

  const step = Math.PI * 2 / BUTTRESSES;
  const solid = new Parts(), shade = new Parts(), trim = new Parts();
  const drum = new Facade(), signs = new Parts(), edges = new Parts();
  const banners = new Parts(), beds = new Parts(), leaves = new Parts();
  const colliders = [], trees = [];
  shadows.disc(cx, 0, cz, R, 11, 0.73, 96);
  const ring = (parts, r, y, h, sides = 144) =>
    parts.add(new THREE.CylinderGeometry(r, r, h, sides), cx, y + h / 2, cz);

  // The gallery, set back under a deep, stepped rim. Straight runs of glass
  // meet on the radius of the mapped wall, midway between the fork heads.
  const wallH = RIM_Y - BEAM;
  ring(shade, R + 0.15, -0.14, 0.155);
  ring(shade, rimR + 0.25, wallH, 0.4);
  ring(trim, rimR + 0.28, wallH + 0.28, 0.11);
  ring(solid, rimR + 0.55, wallH + 0.4, BEAM - 0.55);
  ring(trim, rimR + 0.18, RIM_Y - 0.15, 0.28);
  ring(edges, rimR + 0.36, RIM_Y + 0.13, 0.18);
  // The exposed perimeter apron tapers into the shell.
  edges.add(new THREE.CylinderGeometry(rimR - 2.15, rimR + 0.16, 1.08, 192, 1, true), cx, RIM_Y + 0.79, cz);
  const inset = R * Math.cos(step / 2);
  for (let i = 0; i < BUTTRESSES; i++) {
    const a = i * step;
    const [x, , z] = around(inset, a);
    const entry = i % 6 === 4;
    const radial = Math.PI / 2 - a;
    const width = 2 * R * Math.sin(step / 2);
    drum.run(x, 0, z, radial, width, wallH, 3, () => entry);
    if (entry) {
      // A continuous canopy covers all three pairs of doors.
      trim.box(width + 0.24, 0.86, 2.15, ...around(inset + 1.04, a, 3.42), radial);
      edges.box(width + 0.46, 0.12, 2.35, ...around(inset + 1.07, a, 4.28), radial);
      for (const side of [-1, 1]) {
        const px = x + Math.cos(radial) * side * width / 3;
        const pz = z - Math.sin(radial) * side * width / 3;
        const out = (r, y) => [px + r * Math.sin(radial), y, pz + r * Math.cos(radial)];
        banners.add(new THREE.PlaneGeometry(2.38, 7.14), ...out(0.65, 8.93), radial);
        for (const y of [5.32, 12.5]) trim.box(2.57, 0.1, 0.68, ...out(0.34, y), radial);
      }
      signs.add(new THREE.PlaneGeometry(3.65, 0.85), ...around(inset + 2.13, a, 3.86), radial);
    }

    // Planting recessed under the south gallery, clear of the doors.
    // Follow the chords between bearings to keep a walk along the glass.
    if ([3, 5, 6, 7, 9].includes(i)) {
      const r = R + 5.6;
      const [gx, , gz] = around(r, a);
      const point = (u, v) => [gx + u * Math.cos(radial) + v * Math.sin(radial), gz - u * Math.sin(radial) + v * Math.cos(radial)];
      const length = width - 1.25;
      beds.box(length, 0.46, 3.2, gx, 0, gz, radial);
      edges.box(length + 0.2, 0.13, 3.4, gx, 0.46, gz, radial);
      leaves.box(length - 0.5, 0.27, 2.7, gx, 0.59, gz, radial);
      shadows.pad(gx, 0, gz, length, 3.2, radial);
      const ends = length / 2;
      colliders.push(...strips([point(-ends, -1.6), point(ends, -1.6), point(ends, 1.6), point(-ends, 1.6)], { name: 'planter', step: 0.64 }));
      for (const u of [-3.9, 0, 3.9]) {
        const at = point(u, 0);
        trees.push({ id: -3000 - trees.length, at, size: u ? 0.52 : 0.7 });
      }
    }

    // Each pair fans from a narrow bearing to two *separate* seats below
    // the ring. The taper reverses at the pin where the two legs meet.
    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    solid.pier(fx, fz, turn, [
      [0, 2.95, 5.25, 0, -0.94], [0.39, 2.71, 4.62, 0, -1.18],
      [2.81, 0.96, 2.58, 0, -2.48],
    ]);
    trim.box(0.92, 0.08, 2.52, ...around(FOOT_R - 2.48, axis, 2.81), turn);
    shadows.pad(fx, 0, fz, 2.86, 4.2, turn, 2.35, 0.69);
    for (const side of [-1, 1]) {
      const seat = axis + side * step / 4;
      const spread = (rimR - 0.72) * Math.sin(step / 4);
      const lean = (rimR - 0.72) * Math.cos(step / 4) - FOOT_R;
      solid.pier(fx, fz, turn, [
        [2.89, 0.48, 2.58, side * 0.24, -2.48],
        [wallH + 0.6, 3.46, 2.55, side * spread, lean],
      ]);
      // Small floodlights on the lip against the smooth dome.
      trim.box(0.6, 0.26, 0.44, ...around(rimR + 0.12, seat, RIM_Y + 0.31), Math.PI / 2 - seat);
    }
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    const rx = 1.48 * Math.abs(Math.cos(turn)) + 2.62 * Math.abs(Math.sin(turn));
    const rz = 1.48 * Math.abs(Math.sin(turn)) + 2.62 * Math.abs(Math.cos(turn));
    colliders.push({ minX: bx - rx, maxX: bx + rx, minZ: bz - rz, maxZ: bz + rz, name: 'wall' });
  }

  // The structural lattice is inside the dome. Outside, a continuous
  // weathered cap and shallow circular cover break the skyline.
  const rise = APEX_Y - RIM_Y;
  const rho = (rimR * rimR + rise * rise) / (2 * rise);
  const spread = Math.asin(rimR / rho);
  const profile = [];
  for (let i = 24; i >= 0; i--) {
    const a = spread * i / 24;
    const r = rho * Math.sin(a), y = APEX_Y - rho + rho * Math.cos(a);
    profile.push(new THREE.Vector2(Math.max(r, 0.001), y));
  }
  const shell = new Parts().add(new THREE.LatheGeometry(profile, 192), cx, 0, cz);
  ring(trim, 5.75, APEX_Y - 0.25, 0.37, 72);
  shell.add(new THREE.CylinderGeometry(4.8, 6.1, 0.54, 72), cx, APEX_Y + 0.39, cz);

  group.add(banners.mesh(arenaBanner(), 'Scope banners'), beds.mesh(ribbed(), 'Gallery planting walls'),
    leaves.mesh(planting(), 'Gallery gardens'));
  const reflect = drum.build(group, false);
  group.add(shell.mesh(domeSkin(), 'Scope shell'), edges.mesh(coping(), 'Rim coping'),
    solid.mesh(concrete(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'), signs.mesh(lettering('SCOPE'), 'Scope lettering'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top: APEX_Y, colliders, trees, reflect };
}
