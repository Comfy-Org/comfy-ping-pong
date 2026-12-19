import * as THREE from 'three';
import { concrete, concreteDeep, domeSkin, granite, lettering, coping } from '../materials.js';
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
export function buildScopeArena(footprint) {
  const { x: cx, z: cz, r: R } = circle(footprint);
  const group = new THREE.Group();
  group.name = 'Scope Arena';
  const rimR = R + 2.35;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

  const step = Math.PI * 2 / BUTTRESSES;
  const solid = new Parts(), shade = new Parts(), trim = new Parts();
  const drum = new Facade(), signs = new Parts(), edges = new Parts();
  const colliders = [];
  const ring = (parts, r, y, h, sides = 144) =>
    parts.add(new THREE.CylinderGeometry(r, r, h, sides), cx, y + h / 2, cz);

  // The gallery, set back under a deep, stepped rim. Straight runs of glass
  // meet on the radius of the mapped wall, midway between the fork heads.
  const wallH = RIM_Y - BEAM;
  ring(shade, R + 0.15, -0.14, 0.155);
  ring(shade, rimR + 0.25, wallH, 0.4);
  ring(solid, rimR + 0.55, wallH + 0.4, BEAM - 0.55);
  ring(trim, rimR + 0.18, RIM_Y - 0.15, 0.28);
  ring(edges, rimR + 0.36, RIM_Y + 0.13, 0.18);
  const inset = R * Math.cos(step / 2);
  for (let i = 0; i < BUTTRESSES; i++) {
    const a = i * step;
    const [x, , z] = around(inset, a);
    const entry = i % 6 === 4;
    const radial = Math.PI / 2 - a;
    const width = 2 * R * Math.sin(step / 2);
    drum.run(x, 0, z, radial, width, wallH, 3, () => entry);
    if (entry) {
      trim.box(width, 0.86, 0.45, ...around(inset + 0.38, a, 3.42), radial);
      signs.add(new THREE.PlaneGeometry(3.65, 0.85), ...around(inset + 0.63, a, 3.86), radial);
    }

    // Each pair fans from a narrow bearing to two *separate* seats below
    // the ring. The taper reverses at the pin where the two legs meet.
    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    solid.pier(fx, fz, turn, [[0, 3.7, 4.9, 0, -0.9], [2.38, 1.23, 2.65, 0, -1.84]]);
    trim.box(1.15, 0.13, 2.5, ...around(FOOT_R - 1.84, axis, 2.38), turn);
    for (const side of [-1, 1]) {
      const seat = axis + side * step / 4;
      const spread = (rimR - 0.72) * Math.sin(step / 4);
      const lean = (rimR - 0.72) * Math.cos(step / 4) - FOOT_R;
      solid.pier(fx, fz, turn, [
        [2.51, 0.59, 2.55, side * 0.3, -1.84],
        [wallH + 0.6, 3.24, 2.75, side * spread, lean],
      ]);
      // Small floodlights on the lip against the smooth dome.
      trim.box(0.6, 0.26, 0.44, ...around(rimR + 0.12, seat, RIM_Y + 0.31), Math.PI / 2 - seat);
    }
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    colliders.push({ minX: bx - 2.35, maxX: bx + 2.35, minZ: bz - 2.35, maxZ: bz + 2.35, name: 'wall' });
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

  const reflect = drum.build(group, false);
  group.add(shell.mesh(domeSkin(), 'Scope shell'), edges.mesh(coping(), 'Rim coping'),
    solid.mesh(concrete(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'), signs.mesh(lettering('SCOPE'), 'Scope lettering'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top: APEX_Y, colliders, reflect };
}
