import * as THREE from 'three';
import { castStone, concreteDeep, granite, coping, galleryShrubs, ribbed } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';
import { buttress, padStone, rimPanel } from './ArenaStone.js';
import { arenaDome } from './ArenaDome.js';
import { buildGallery } from './ArenaGallery.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
// Keep the outer collector above the bearing and the upper lights.
// The mapped glass line is outside the clear span of the shell.
const SOFFIT = 12.6;
const RIM_Y = SOFFIT + 1.18;
const FOOT_R = 67;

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

// Bow the south beds to follow the glass. The ends draw in under the
// forks so the whole section fits inside the old rectangular seat wall.
function galleryBed({ trim, beds, edges, leaves }, x, z, turn, radius, length) {
  const half = length / 2;
  const bow = u => 0.16 - u * u / (2 * radius);
  const taper = u => 1 - 0.46 * Math.max(0, (Math.abs(u) - half + 1.72) / 1.72) ** 2;
  // Sweep the base, fluted wall and recessed planting independently.
  // Keep the coping open in the middle, with solid end stones.
  function slab(batch, start, end, inner, outer, y, h, segments) {
    const piece = new THREE.BoxGeometry(1, h, 1, segments);
    const p = piece.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = start + (end - start) * (p.getX(i) + 0.5);
      const v = inner + (outer - inner) * (p.getZ(i) + 0.5);
      p.setXYZ(i, u, p.getY(i), bow(u) + v * taper(u));
      if (batch === beds && Math.abs(piece.attributes.normal.getX(i)) > 0.5) {
        piece.attributes.uv.setX(i, piece.attributes.uv.getX(i) * 0.13);
      }
    }
    piece.computeVertexNormals();
    batch.add(piece, x, y + h / 2, z, turn);
  }
  slab(trim, -half + 0.1, half - 0.1, -1.35, 1.35, 0, 0.11, 32);
  slab(beds, -half, half, -1.42, 1.42, 0.11, 0.34, 32);
  slab(trim, -half, half, -1.38, 1.38, 0.45, 0.055, 32);
  slab(leaves, -half + 0.57, half - 0.57, -1.1, 1.1, 0.505, 0.032, 32);
  for (const side of [-1, 1]) {
    const end = side * (half - 0.26);
    slab(edges, end - 0.32, end + 0.32, -1.53, 1.53, 0.505, 0.13, 4);
    const pitch = (length - 1.16) / 8;
    for (let j = 0; j < 8; j++) {
      const u = -half + 0.58 + j * pitch;
      slab(edges, u + 0.009, u + pitch - 0.009, side * 1.27 - 0.26, side * 1.27 + 0.26, 0.505, 0.13, 4);
    }
    // Two offset rows of low clipped crowns leave the trunks exposed.
    for (let j = 0; j < 11; j++) {
      const u = j - 5 + side * 0.12;
      const v = bow(u) + side * 0.4 * taper(u);
      const h = 0.31 + 0.09 * Math.cos(j * 2.2 + side + turn);
      const shrub = new THREE.IcosahedronGeometry(1, 1).rotateY(j * 1.7)
        .scale(0.69, h, 0.62 * taper(u)).translate(u, 0.58, v);
      leaves.add(shrub, x, 0, z, turn);
    }
  }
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
  const seatR = R + 1.22;
  const lip = seatR + 1.68;
  const springR = lip - 1.58;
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

  // The concrete flares out beyond the fork heads. Keep the backing
  // inside the panel profile so it only shows in the radial joints.
  sweep(trim, [[R - 0.06, SOFFIT - 0.15], [R + 0.32, SOFFIT - 0.15], [R + 0.32, SOFFIT]]);
  // Close the radial seams behind the curved panels with the dark
  // continuous ring. Return the pale edge over the collector channel.
  sweep(trim, [[R + 0.15, SOFFIT + 0.04], [R + 1.82, SOFFIT + 0.04],
    [R + 1.88, SOFFIT + 0.21], [R + 1.94, SOFFIT + 0.38],
    [lip - 0.41, SOFFIT + 0.79], [lip - 0.17, RIM_Y - 0.16]]);
  // Only a narrow pale lip is visible against the dome. Drop the
  // inner half of the coping to a dark gutter below the spring line.
  sweep(edges, [[lip - 0.13, RIM_Y - 0.17], [lip, RIM_Y - 0.11],
    [lip, RIM_Y + 0.025], [lip - 0.07, RIM_Y + 0.06],
    [lip - 0.47, RIM_Y + 0.028], [lip - 0.54, RIM_Y - 0.08]]);
  sweep(trim, [[lip - 0.48, RIM_Y + 0.02], [lip - 0.54, RIM_Y - 0.08],
    [lip - 0.59, RIM_Y - 0.18], [springR + 0.74, RIM_Y - 0.19],
    [springR + 0.69, RIM_Y - 0.12]]);
  const width = 2 * R * Math.sin(step / 2);

  const support = buttress(FOOT_R, seatR, SOFFIT, step);
  // The pool axis runs through a bank of doors between two forks.
  // Keep the whole bay clear, including the walk along the glass.
  const poolBay = BUTTRESSES / 4;
  const gallery = buildGallery(group, cx, cz, R, SOFFIT, BUTTRESSES, { ...support.bearing, lip }, poolBay);
  const panel = rimPanel(R, lip, SOFFIT, RIM_Y, step / 2);
  const lamp = new THREE.BoxGeometry(0.39, 0.095, 0.49).rotateX(-0.58);
  for (let i = 0; i < BUTTRESSES; i++) {
    const a = i * step;
    const radial = Math.PI / 2 - a;
    // Planting recessed under the south gallery, clear of the doors.
    // Follow the chords between bearings to keep a walk along the glass.
    const garden = [3, 5, poolBay, 7, 9].indexOf(i);
    if (garden >= 0 && i !== poolBay) {
      const r = R + 5.6;
      const [gx, , gz] = around(r, a);
      const point = (u, v) => [gx + u * Math.cos(radial) + v * Math.sin(radial), gz - u * Math.sin(radial) + v * Math.cos(radial)];
      const length = width - 1.25;
      galleryBed({ trim, beds, edges, leaves }, gx, gz, radial, r, length);
      shadows.pad(gx, 0, gz, length, 3.2, radial);
      const ends = length / 2;
      colliders.push(...strips([point(-ends, -1.6), point(ends, -1.6), point(ends, 1.6), point(-ends, 1.6)], { name: 'planter', step: 0.64 }));
      // Preserve the tree seeds on both sides of the open bay.
      for (const [j, u] of [-3.9, 0, 3.9].entries()) {
        const at = point(u, 0);
        trees.push({ id: -3000 - 3 * garden - j, at, size: u ? 0.31 : 0.41, spreading: true });
      }
    }

    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    for (const piece of support.stone) solid.add(piece.clone(), fx, 0, fz, turn);
    for (const piece of support.joints) trim.add(piece.clone(), fx, 0, fz, turn);
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    padStone(gallery, bx, bz, turn, shadows);
    for (const side of [-1, 1]) {
      solid.add(panel.clone(), cx, 0, cz, turn + side * step / 4);
    }
    // One low fitting over each fork on the upturned lip.
    trim.box(0.095, 0.25, 0.13, ...around(lip - 0.29, axis, RIM_Y), turn);
    trim.add(lamp.clone(), ...around(lip - 0.2, axis, RIM_Y + 0.3), turn);
    const rx = 1.48 * Math.abs(Math.cos(turn)) + 2.62 * Math.abs(Math.sin(turn));
    const rz = 1.48 * Math.abs(Math.sin(turn)) + 2.62 * Math.abs(Math.cos(turn));
    colliders.push({ minX: bx - rx, maxX: bx + rx, minZ: bz - rz, maxZ: bz + rz, name: 'wall' });
  }

  const { mesh, top } = arenaDome(cx, cz, springR, RIM_Y, { sweep, trim, edges });
  group.add(beds.mesh(ribbed(), 'Gallery planting walls'), leaves.mesh(galleryShrubs(), 'Gallery gardens'),
    mesh, edges.mesh(coping(), 'Rim and gallery coping'),
    solid.mesh(castStone(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'),
    trim.mesh(granite(), 'Reveals and lantern'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top, colliders, trees, ...gallery };
}
