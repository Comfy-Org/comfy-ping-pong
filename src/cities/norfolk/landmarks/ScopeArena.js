import * as THREE from 'three';
import { concrete, concreteDeep, domeSkin, glazing } from '../materials.js';
import { Parts } from './parts.js';

/**
 * Norfolk Scope's arena (1971, Pier Luigi Nervi with Williams and Tazewell): a shallow concrete dome,
 * 134 m across, carried at its rim on twenty-four flying buttresses that lean in from the plaza, with
 * a glass wall set back under it. From any side it's a low white shell on a zigzag of struts.
 *
 * Day 0 is its massing, drawn from the map and the published dimensions, and nothing else:
 *
 *   the drum      OpenStreetMap's round footprint (about 105 m across), as the glass wall
 *   the dome      a cap of a sphere from the rim to 33.5 m, with a ring beam round its edge
 *   the struts    twenty-four points on the rim, each held by two struts that spread to feet on the
 *                 plaza: a zigzag all the way round, out to the dome's full 134 m
 *
 * Its ribs, its doors, its lantern and the plaza's steps come later. No photograph is used.
 */
const BUTTRESSES = 24;
const RIM_Y = 12; // where the dome springs from
const APEX_Y = 33.5;
const RIM_OUT = 4.5; // the dome's edge, beyond the glass wall
const FOOT_R = 67; // where the struts meet the plaza: the dome's published diameter, halved
const BEAM = 1.8; // the ring beam's depth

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
  const rimR = R + RIM_OUT;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

  // The glass wall, up to the underside of the ring beam.
  const wallH = RIM_Y - BEAM;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.3, R - 0.3, wallH, 120, 1, true), glazing());
  wall.position.set(cx, wallH / 2, cz);
  wall.castShadow = wall.receiveShadow = true;
  group.add(wall);

  // The dome: a cap of a sphere through the rim and the apex.
  const rise = APEX_Y - RIM_Y;
  const rho = (rimR * rimR + rise * rise) / (2 * rise);
  const spread = Math.asin(rimR / rho);
  const profile = [];
  // (From the rim up to the crown: a lathe faces out from a line drawn upward.)
  for (let i = 28; i >= 0; i--) {
    const a = (spread * i) / 28;
    profile.push(new THREE.Vector2(Math.max(1e-3, rho * Math.sin(a)), APEX_Y - rho + rho * Math.cos(a)));
  }
  const dome = new THREE.Mesh(new THREE.LatheGeometry(profile, 120), domeSkin());
  dome.position.set(cx, 0, cz);
  dome.castShadow = dome.receiveShadow = true;
  group.add(dome);

  // The ring beam round the dome's edge, a lantern's ring at its crown, and the base the glass stands on.
  const solid = new Parts();
  solid.add(new THREE.CylinderGeometry(rimR + 0.5, rimR + 0.5, BEAM, 120, 1, true), cx, RIM_Y - BEAM / 2, cz);
  solid.add(new THREE.CylinderGeometry(4.2, 4.6, 1.1, 48), cx, APEX_Y + 0.2, cz);
  solid.add(new THREE.CylinderGeometry(R + 0.15, R + 0.15, 0.9, 120, 1, true), cx, 0.45, cz);
  // The struts: each point on the rim is held from the two feet either side of it.
  const step = (Math.PI * 2) / BUTTRESSES;
  const colliders = [];
  for (let i = 0; i < BUTTRESSES; i++) {
    const node = around(rimR + 0.2, i * step, RIM_Y - BEAM * 0.55);
    for (const half of [-0.5, 0.5]) solid.strut(around(FOOT_R, (i + half) * step, 0.5), node, 1.1, 1.7);
    const [fx, , fz] = around(FOOT_R, (i + 0.5) * step);
    solid.box(3.2, 0.7, 3.2, fx, 0, fz, -(i + 0.5) * step);
    colliders.push({ minX: fx - 1.3, maxX: fx + 1.3, minZ: fz - 1.3, maxZ: fz + 1.3, name: 'wall' });
  }
  group.add(solid.mesh(concrete(), 'Scope Arena structure'));

  // Under the rim, between the glass and the beam: in shade, and seen from the plaza looking up.
  const soffit = new THREE.Mesh(new THREE.RingGeometry(R - 0.3, rimR + 0.5, 120), concreteDeep());
  soffit.rotation.x = Math.PI / 2;
  soffit.position.set(cx, RIM_Y - BEAM, cz);
  soffit.receiveShadow = true;
  group.add(soffit);

  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top: APEX_Y, colliders };
}
