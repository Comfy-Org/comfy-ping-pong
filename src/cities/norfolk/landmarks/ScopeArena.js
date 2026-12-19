import * as THREE from 'three';
import { concrete, concreteDeep, domeSkin, granite, lettering, seam } from '../materials.js';
import { Parts } from './parts.js';
import { Facade } from './Facade.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
const RIM_Y = 13.4;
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
  const rimR = R + 5.3;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

  const step = Math.PI * 2 / BUTTRESSES;
  const solid = new Parts(), shade = new Parts(), trim = new Parts();
  const drum = new Facade(), signs = new Parts(), ribs = new Parts();
  const colliders = [];
  const ring = (parts, r, y, h, sides = 144) =>
    parts.add(new THREE.CylinderGeometry(r, r, h, sides), cx, y + h / 2, cz);

  // The gallery, set back under a deep, stepped rim. Straight runs of glass
  // meet on the radius of the mapped wall, midway between the fork heads.
  const wallH = RIM_Y - BEAM;
  ring(shade, rimR + 0.25, wallH, 0.4);
  ring(solid, rimR + 0.55, wallH + 0.4, BEAM - 0.55);
  ring(trim, rimR + 0.18, RIM_Y - 0.15, 0.28);
  ring(solid, rimR + 0.36, RIM_Y + 0.13, 0.18);
  const inset = R * Math.cos(step / 2);
  for (let i = 0; i < BUTTRESSES; i++) {
    const a = i * step;
    const [x, , z] = around(inset, a);
    const entry = i % 2 === 0;
    drum.run(x, 0, z, Math.PI / 2 - a, 2 * R * Math.sin(step / 2), wallH, 3, () => entry);
    // Deep radial beams and a second, smaller ring under the roof give
    // the shaded perimeter a readable rhythm from the entrance walk.
    const radial = Math.PI / 2 - a;
    for (const da of [-0.25, 0.25]) {
      const angle = a + da * step;
      shade.box(0.36, 0.62, rimR - inset, ...around((rimR + inset) / 2, angle, wallH - 0.62), Math.PI / 2 - angle);
    }
    solid.box(0.84, wallH - 2.1, 0.95, ...around(R - 0.16, a + step / 2, 0), radial - step / 2);
    solid.pier(cx, cz, radial - step / 2, [[wallH - 2.1, 0.84, 0.95, 0, R - 0.16], [wallH, 2.5, 4.2, 0, R + 1.65]]);
    if (entry) {
      // Wide stepped hoods above the three pairs of doors.
      shade.box(13.6, 0.28, 2.8, ...around(inset + 1.45, a, 3.56), radial);
      trim.box(13.8, 0.26, 3.05, ...around(inset + 1.48, a, 3.84), radial);
      drum.light.box(13.3, 0.08, 0.08, ...around(inset + 2.85, a, 3.49), radial);
    }
    // Reserve the name for the four main gates.
    if (i % 6 === 4) {
      const turn = Math.PI / 2 - a;
      trim.box(9, 2.05, 0.32, ...around(inset + 0.38, a, 4.2), turn);
      signs.add(new THREE.PlaneGeometry(7.9, 1.95), ...around(inset + 0.58, a, 5.22), turn);
    }

    // Each pair springs from one shoe. The rectangular sections lean inward
    // as they divide, then widen into the ring beam at adjacent bays.
    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    shade.box(3.9, 0.4, 3.5, fx, 0, fz, turn);
    trim.box(3.45, 0.24, 3.05, fx, 0.4, fz, turn);
    solid.pier(fx, fz, turn, [[0.64, 3.18, 2.8], [1.5, 2.85, 2.9, 0, -0.45]]);
    const spread = rimR * Math.sin(step / 2);
    const lean = rimR * Math.cos(step / 2) - FOOT_R;
    for (const side of [-1, 1]) {
      // Recess the web between pale projecting edges. Each flange
      // follows the lean of the arm all the way from shoe to shoulder.
      const arm = [
        [1.4, 1.43, 2.86, side * 0.715, -0.4],
        [3.1, 1.37, 3.05, side * 1.62, -1.38],
        [10.65, 1.15, 3.7, side * (spread - 2.13), lean + 2.15],
        [RIM_Y, 1.85, 4.15, side * (spread - 0.91), lean - 0.42],
      ];
      shade.pier(fx, fz, turn, arm);
      for (const edge of [-1, 1]) {
        solid.pier(fx, fz, turn, arm.map(([y, w, d, x, z]) =>
          [y, w + 0.35, 0.56, x, z + edge * (d / 2 - 0.23)]));
      }
    }
    // A sloping cap ties both shoulders to the shell.
    solid.pier(cx, cz, Math.PI / 2 - a, [
      [RIM_Y - 0.05, 4.36, 4.45, 0, rimR - 0.45],
      [RIM_Y + 0.62, 3.84, 3.95, 0, rimR - 0.98],
      [RIM_Y + 4.1, 1.1, 2.8, 0, rimR - 6.4],
    ]);
    colliders.push({ minX: fx - 1.95, maxX: fx + 1.95, minZ: fz - 1.95, maxZ: fz + 1.95, name: 'wall' });
  }

  ring(shade, R + 2.2, wallH - 0.36, 0.36);

  // Share the exact spherical profile between the shell and its radial seams.
  const rise = APEX_Y - RIM_Y;
  const rho = (rimR * rimR + rise * rise) / (2 * rise);
  const spread = Math.asin(rimR / rho);
  const profile = [];
  for (let i = 24; i >= 0; i--) {
    const a = spread * i / 24;
    const r = rho * Math.sin(a), y = APEX_Y - rho + rho * Math.cos(a);
    profile.push(new THREE.Vector2(Math.max(r, 0.001), y));
    if (i && i % 6 === 0 && i < 24) {
      ribs.add(new THREE.TorusGeometry(r, 0.058, 4, 144).rotateX(Math.PI / 2), cx, y, cz);
    }
  }
  const shell = new Parts().add(new THREE.LatheGeometry(profile, 144), cx, 0, cz);
  // The last few metres disappear beneath the lantern.
  const meridian = (size) => profile.slice(0, -1).map(({ x: r, y }) =>
    [y, 0.1 + size * r / rimR, size + 0.32, 0, r - 0.08]);
  const main = meridian(0.57), joint = meridian(0.14);
  for (let i = 0; i < BUTTRESSES; i++) {
    ribs.pier(cx, cz, i * step, main);
    ribs.pier(cx, cz, (i + 0.5) * step, joint);
  }
  ring(shade, 6.1, APEX_Y - 0.36, 0.53, 72);
  ring(trim, 5.65, APEX_Y + 0.17, 0.85, 72);
  ring(solid, 5.97, APEX_Y + 1.02, 0.26, 72);
  shell.add(new THREE.CylinderGeometry(3.6, 5.8, 0.52, 72), cx, APEX_Y + 1.54, cz);
  for (let i = 0; i < 48; i++) solid.box(0.11, 0.85, 0.16, ...around(5.65, i * step / 2, APEX_Y + 0.17), Math.PI / 2 - i * step / 2);

  const reflect = drum.build(group, false);
  group.add(shell.mesh(domeSkin(), 'Scope shell'), ribs.mesh(seam(), 'Shell seams'),
    solid.mesh(concrete(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'), signs.mesh(lettering('SCOPE'), 'Scope lettering'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top: APEX_Y, colliders, reflect };
}
