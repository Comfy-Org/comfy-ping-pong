import * as THREE from 'three';
import { castStone, concreteDeep, domeSkin, granite, coping, planting, ribbed } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';
import { buildGallery } from './ArenaGallery.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
// Adapt the section in Segal & Adriaenssens (2013), fig. 13, to
// the mapped gallery radius and the existing plaza datum.
const RIM_Y = 14.16;
const APEX_Y = 31.6;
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

/** A concrete casting with clipped corners. A section is its height,
 * width, depth, local centre, optional cross slope and corner cut.
 * Build each face separately so the broad
 * planes stay flat, with a narrow bevel that catches light along the edge. */
function casting(sections, bevel) {
  const faces = [], uv = [];
  const loops = sections.map(([y, w, d, x, z, slope = 0, cut = bevel]) => {
    const a = w / 2, b = d / 2, k = Math.min(a * 0.48, b * 0.48, cut);
    return [[k - a, -b], [a - k, -b], [a, k - b], [a, b - k],
      [a - k, b], [k - a, b], [-a, b - k], [-a, k - b]]
      .map(([u, v]) => [x + u, y + v * slope, z + v]);
  });
  for (let row = 1; row < loops.length; row++) {
    const lo = loops[row - 1], hi = loops[row];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const a = lo[i], b = lo[j], c = hi[j], d = hi[i];
      faces.push(...a, ...d, ...c, ...a, ...c, ...b);
      const u = Math.hypot(a[0] - b[0], a[2] - b[2]) / 4;
      const v = Math.hypot(d[0] - c[0], d[2] - c[2]) / 4;
      uv.push(0, a[1] / 8, 0, d[1] / 8, v, c[1] / 8, 0, a[1] / 8, v, c[1] / 8, u, b[1] / 8);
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
  // The glass follows the mapped drum. The bearing line is just
  // outside it and the folded lip projects beyond the head of each V.
  const shellR = R + 1.02;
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
    if (parts === solid) {
      // Keep the form boards at the same scale as the inclined castings.
      const { uv } = g.attributes;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * 86, profile[i % profile.length][1] / 8);
      }
    }
    parts.add(g, cx, 0, cz);
  };
  ring(shade, R + 0.15, -0.14, 0.155);
  ring(shade, R + 0.17, SOFFIT, 0.39, 192);

  // Section through the edge beam. A recessed bearing, outward sloping
  // concrete face, bevel and gutter give four distinct bands in low sun.
  sweep(trim, [[R - 0.06, SOFFIT - 0.15], [R + 0.32, SOFFIT - 0.15], [R + 0.32, SOFFIT]]);
  sweep(shade, [[R + 0.12, SOFFIT], [R + 1.51, SOFFIT], [R + 1.68, SOFFIT + 0.16]]);
  sweep(solid, [[R + 1.68, SOFFIT + 0.16], [R + 1.68, SOFFIT + 0.47]]);
  sweep(trim, [[R + 1.68, SOFFIT + 0.47], [R + 1.82, SOFFIT + 0.47], [R + 1.82, SOFFIT + 0.54]]);
  sweep(solid, [[R + 1.82, SOFFIT + 0.54], [R + 2.98, RIM_Y + 0.53]]);
  sweep(edges, [[R + 2.98, RIM_Y + 0.53], [R + 3.04, RIM_Y + 0.64],
    [R + 2.88, RIM_Y + 0.78], [R + 2.72, RIM_Y + 0.76]]);
  sweep(shade, [[R + 2.72, RIM_Y + 0.76], [R + 2.2, RIM_Y + 0.08], [shellR - 0.1, RIM_Y]]);
  const gallery = buildGallery(group, cx, cz, R, SOFFIT, BUTTRESSES);
  const width = 2 * R * Math.sin(step / 2);

  // A low flared toe and a diagonal construction joint at the fork.
  // These coordinates are relative to the original pad, +Z outward.
  // The inclined section cuts across both legs, normal to their thrust.
  const heel = [2.7, 1.31, 1.4, 0, -2.42, 0.91];
  const neck = [2.74, 1.29, 1.4, 0, -2.44, 0.91];
  const foot = casting([
    [0, 2.95, 5.2, 0, -0.95, 0, 0.66],
    [0.37, 2.92, 5.14, 0, -0.95, 0, 0.64],
    heel,
  ], 0.11);
  const joint = casting([heel, neck], 0.11);
  const seatR = R + 0.96;
  const offset = seatR * Math.sin(step / 4);
  const lean = seatR * Math.cos(step / 4) - FOOT_R;
  // The upper end is a wide, thin blade. The waist is much deeper
  // radially, so the two castings turn from fins to wedges as you pass.
  const forks = [-1, 1].map(side => casting([
    [neck[0], neck[1] / 2, neck[2], side * neck[1] / 4, neck[4], neck[5]],
    [SOFFIT - 0.27, 3.34, 1.36, side * offset, lean + 0.25],
    [SOFFIT + 0.08, 3.44, 1.29, side * offset, lean],
  ], 0.075));
  // A narrow radial joint midway between successive lights on the
  // inclined fascia. Both ends follow the actual section of the lip.
  const lip = new THREE.BoxGeometry(0.034, Math.hypot(1.16, 1.2), 0.018).rotateX(Math.atan2(1.16, 1.2));
  const lamp = new THREE.CylinderGeometry(0.21, 0.16, 0.27, 10).rotateX(-0.94);
  for (let i = 0; i < BUTTRESSES; i++) {
    const a = i * step;
    const radial = Math.PI / 2 - a;
    for (const seam of [a, a + step / 2]) {
      trim.add(lip.clone(), ...around(R + 2.4, seam, SOFFIT + 1.14), Math.PI / 2 - seam);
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

    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    solid.add(foot.clone(), fx, 0, fz, turn);
    trim.add(joint.clone(), fx, 0, fz, turn);
    for (const leg of forks) solid.add(leg.clone(), fx, 0, fz, turn);
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    shadows.pad(bx, 0, bz, 2.52, 4.8, turn, 2.1, 0.59);
    shadows.pad(bx, 0, bz, 2.53, 4.87, turn, 0.48, 0.72);
    for (const side of [-1, 1]) {
      const seat = axis + side * step / 4;
      const yaw = Math.PI / 2 - seat;
      // Each blade lands on its own short seat, visible below the
      // continuous beam when looking up from the concourse.
      shade.box(3.61, 0.19, 1.48, ...around(seatR, seat, SOFFIT - 0.16), yaw);
      // A tilted round floodlight above each bearing.
      trim.box(0.12, 0.28, 0.13, ...around(R + 2.74, seat, RIM_Y + 0.69), yaw);
      trim.add(lamp.clone(), ...around(R + 2.72, seat, RIM_Y + 1.02), yaw);
    }
    const rx = 1.48 * Math.abs(Math.cos(turn)) + 2.62 * Math.abs(Math.sin(turn));
    const rz = 1.48 * Math.abs(Math.sin(turn)) + 2.62 * Math.abs(Math.cos(turn));
    colliders.push({ minX: bx - rx, maxX: bx + rx, minZ: bz - rz, maxZ: bz + rz, name: 'wall' });
  }

  // The structural lattice is inside the dome. Outside, a continuous
  // weathered cap and shallow circular cover break the skyline.
  const rise = APEX_Y - RIM_Y;
  const rho = (shellR * shellR + rise * rise) / (2 * rise);
  const spread = Math.asin(shellR / rho);
  const shell = new Parts();
  const profile = [];
  const crown = Math.asin(5.4 / rho);
  for (let i = 0; i <= 32; i++) {
    const a = spread + (crown - spread) * i / 32;
    profile.push([rho * Math.sin(a), APEX_Y - rho + rho * Math.cos(a)]);
  }
  sweep(shell, profile);

  // The cap projects over a dark ventilation slot. Set its flashing
  // on the spherical surface, and carry the same skin over the cover.
  const curb = profile.at(-1)[1];
  sweep(shade, [[6.24, curb - 0.09], [6.24, curb - 0.03], [5.49, curb + 0.16], [5.49, curb + 0.21]], 96);
  ring(trim, 5.5, curb, 0.78, 96);
  ring(shade, 6.14, curb + 0.78, 0.11, 96);
  const top = curb + 1.39;
  sweep(shell, [[6.14, curb + 0.89], [5.46, curb + 1.12], [3.36, top - 0.08], [0, top]], 96);

  group.add(beds.mesh(ribbed(), 'Gallery planting walls'), leaves.mesh(planting(), 'Gallery gardens'),
    shell.mesh(domeSkin(), 'Scope shell'), edges.mesh(coping(), 'Rim coping'),
    solid.mesh(castStone(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top, colliders, trees, ...gallery };
}
