import * as THREE from 'three';
import { castStone, concreteDeep, granite, coping, galleryShrubs, ribbed } from '../materials.js';
import { strips } from '../plan.js';
import { Parts } from './parts.js';
import { buttress, padStone, rimPanel } from './ArenaStone.js';
import { arenaDome } from './ArenaDome.js';
import { buildGallery } from './ArenaGallery.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
// Adapt the section in Segal & Adriaenssens (2013), fig. 13, to
// the mapped gallery radius and the existing plaza datum.
const RIM_Y = 14.56;
const FOOT_R = 67;
const SOFFIT = 13.24;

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
  const seatR = R + 1.78;
  const springR = R + 2.22;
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

  // The folded concrete section ends just beyond the bearing.
  // Return the thin outer lip into the collector, keeping a dark
  // annulus between the shell and the upturned edge.
  sweep(trim, [[R - 0.06, SOFFIT - 0.15], [R + 0.32, SOFFIT - 0.15], [R + 0.32, SOFFIT]]);
  // Back the panel joints with a continuous shadow. Leave the
  // outer face clear of the metal coping down to the lower drip.
  sweep(trim, [[R + 0.15, SOFFIT + 0.04], [R + 1.46, SOFFIT + 0.04],
    [R + 2.49, SOFFIT + 0.28], [R + 3.18, RIM_Y]]);
  sweep(edges, [[R + 3.36, RIM_Y], [R + 3.57, RIM_Y + 0.025],
    [R + 3.57, RIM_Y + 0.105], [R + 3.26, RIM_Y + 0.105], [R + 3.21, RIM_Y]]);
  // Return the coping into a shallow trough. Both the concrete and
  // the folded metal finish under the rolled edge of the coating.
  sweep(trim, [[R + 3.3, RIM_Y + 0.04], [R + 3.14, RIM_Y - 0.18],
    [springR + 0.62, RIM_Y - 0.18], [springR + 0.41, RIM_Y - 0.13]]);
  const width = 2 * R * Math.sin(step / 2);

  const support = buttress(FOOT_R, seatR, SOFFIT, step);
  const gallery = buildGallery(group, cx, cz, R, SOFFIT, BUTTRESSES, support.bearing);
  const panel = rimPanel(R, SOFFIT, RIM_Y, step / 2);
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
      galleryBed({ trim, beds, edges, leaves }, gx, gz, radial, r, length);
      shadows.pad(gx, 0, gz, length, 3.2, radial);
      const ends = length / 2;
      colliders.push(...strips([point(-ends, -1.6), point(ends, -1.6), point(ends, 1.6), point(-ends, 1.6)], { name: 'planter', step: 0.64 }));
      for (const u of [-3.9, 0, 3.9]) {
        const at = point(u, 0);
        trees.push({ id: -3000 - trees.length, at, size: u ? 0.31 : 0.41, spreading: true });
      }
    }

    const axis = a + step / 2;
    const turn = Math.PI / 2 - axis;
    const [fx, , fz] = around(FOOT_R, axis);
    for (const piece of support.stone) solid.add(piece.clone(), fx, 0, fz, turn);
    for (const piece of support.joints) trim.add(piece.clone(), fx, 0, fz, turn);
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    padStone(gallery, bx, bz, turn);
    shadows.pad(bx, 0, bz, 2.65, 4.98, turn, 2.1, 0.59);
    shadows.pad(bx, 0, bz, 2.73, 5.06, turn, 0.48, 0.72);
    for (const side of [-1, 1]) {
      const seat = axis + side * step / 4;
      const yaw = Math.PI / 2 - seat;
      solid.add(panel.clone(), cx, 0, cz, yaw);
      // A tilted round floodlight above each bearing.
      trim.box(0.12, 0.28, 0.13, ...around(R + 3.33, seat, RIM_Y + 0.1), yaw);
      trim.add(lamp.clone(), ...around(R + 3.29, seat, RIM_Y + 0.45), yaw);
    }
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
