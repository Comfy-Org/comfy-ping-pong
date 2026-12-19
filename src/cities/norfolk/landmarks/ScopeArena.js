import * as THREE from 'three';
import { castStone, concreteDeep, domeSkin, granite, coping, planting, ribbed } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';
import { buildGallery } from './ArenaGallery.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
const RIM_Y = 16.3;
const APEX_Y = 32.4;
const FOOT_R = 67;
const SOFFIT = 14.96;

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

/** A concrete casting with clipped corners. A section is its height,
 * width, depth and local centre. Build each face separately so the broad
 * planes stay flat, with a narrow bevel that catches light along the edge. */
function casting(sections, bevel) {
  const faces = [], uv = [];
  const loops = sections.map(([y, w, d, x, z]) => {
    const a = w / 2, b = d / 2, k = Math.min(a * 0.36, bevel);
    return [[k - a, -b], [a - k, -b], [a, k - b], [a, b - k],
      [a - k, b], [k - a, b], [-a, b - k], [-a, k - b]]
      .map(([u, v]) => [x + u, y, z + v]);
  });
  for (let row = 1; row < loops.length; row++) {
    const lo = loops[row - 1], hi = loops[row];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const a = lo[i], b = lo[j], c = hi[j], d = hi[i];
      faces.push(...a, ...d, ...c, ...a, ...c, ...b);
      const u = Math.hypot(a[0] - b[0], a[2] - b[2]) / 4;
      const v = Math.hypot(d[0] - c[0], d[2] - c[2]) / 4;
      const y = a[1] / 8, top = d[1] / 8;
      uv.push(0, y, 0, top, v, top, 0, y, v, top, u, y);
    }
  }
  for (const [loop, upper] of [[loops[0], false], [loops.at(-1), true]]) {
    for (let i = 1; i < 7; i++) {
      for (const j of upper ? [0, i + 1, i] : [0, i, i + 1]) {
        faces.push(...loop[j]);
        uv.push(loop[j][0] / 4, loop[j][2] / 4);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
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
  const rimR = R + 2.82;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

  const step = Math.PI * 2 / BUTTRESSES;
  const solid = new Parts(), shade = new Parts(), trim = new Parts();
  const edges = new Parts(), beds = new Parts(), leaves = new Parts();
  const colliders = [], trees = [];
  shadows.disc(cx, 0, cz, R, 11, 0.73, 96);
  const ring = (parts, r, y, h, sides = 144) =>
    parts.add(new THREE.CylinderGeometry(r, r, h, sides), cx, y + h / 2, cz);

  // Deep shadow below the compression ring, a cantilevered outer lip
  // and a light apron at the foot of the shell. Revolve the cross section
  // so the underside reads as one continuous curve between the supports.
  const sweep = (parts, points) => parts.add(
    new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(rimR + r, y)), 192), cx, 0, cz);
  ring(shade, R + 0.15, -0.14, 0.155);
  ring(shade, rimR - 1.4, SOFFIT, 0.44, 192);
  sweep(solid, [[-1.78, SOFFIT], [-0.9, SOFFIT], [-0.64, 15.13], [-0.58, 15.62]]);
  sweep(trim, [[-0.58, 15.62], [-0.53, 15.62], [-0.53, 15.78]]);
  sweep(edges, [[-0.55, 15.78], [0.85, 15.96], [1.02, 16.13], [1.02, 16.27],
    [0.82, RIM_Y], [0.28, RIM_Y], [-1.92, RIM_Y + 1.08]]);
  sweep(trim, [[0.92, 16.02], [1.08, 16.09], [1.08, 16.14], [1.01, 16.14]]);
  const gallery = buildGallery(group, cx, cz, R, SOFFIT, BUTTRESSES);
  const width = 2 * R * Math.sin(step / 2);

  // Both legs start on one narrow pad. They spread as they lean inward,
  // finishing on separate seats under the projecting roof edge.
  const foot = casting([
    [0, 2.95, 5.25, 0, -0.94], [0.25, 2.87, 4.97, 0, -1.04],
    [2.96, 1.07, 2.6, 0, -2.52], [3.14, 1.01, 2.48, 0, -2.64],
  ], 0.105);
  const seatR = rimR - 1.82;
  const offset = seatR * Math.sin(step / 4);
  const lean = seatR * Math.cos(step / 4) - FOOT_R;
  const forks = [-1, 1].map((side) => casting([
    [3.22, 0.49, 2.44, side * 0.25, -2.64],
    [SOFFIT, 3.56, 2.17, side * offset, lean],
    [SOFFIT + 0.18, 3.59, 2.14, side * offset, lean - 0.12],
  ], 0.087));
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

    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    solid.add(foot.clone(), fx, 0, fz, turn);
    trim.box(0.98, 0.08, 2.42, ...around(FOOT_R - 2.64, axis, 3.14), turn);
    for (const leg of forks) solid.add(leg.clone(), fx, 0, fz, turn);
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    shadows.pad(bx, 0, bz, 2.94, 5.22, turn, 2.1, 0.7);
    for (const side of [-1, 1]) {
      const seat = axis + side * step / 4;
      const yaw = Math.PI / 2 - seat;
      trim.box(0.47, 0.18, 0.39, ...around(rimR + 0.52, seat, RIM_Y), yaw);
      trim.add(new THREE.BoxGeometry(0.58, 0.26, 0.36).rotateX(-0.39),
        ...around(rimR + 0.52, seat, RIM_Y + 0.27), yaw);
    }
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
  ring(trim, 5.2, APEX_Y - 0.21, 0.44, 96);
  ring(edges, 5.73, APEX_Y + 0.23, 0.14, 96);
  shell.add(new THREE.CylinderGeometry(4.48, 5.7, 0.34, 96), cx, APEX_Y + 0.54, cz);

  group.add(beds.mesh(ribbed(), 'Gallery planting walls'), leaves.mesh(planting(), 'Gallery gardens'),
    shell.mesh(domeSkin(), 'Scope shell'), edges.mesh(coping(), 'Rim coping'),
    solid.mesh(castStone(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top: APEX_Y + 0.71, colliders, trees, ...gallery };
}
