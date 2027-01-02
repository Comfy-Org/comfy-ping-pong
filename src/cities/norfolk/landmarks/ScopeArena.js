import * as THREE from 'three';
import { castStone, concreteDeep, coping, galleryShrubs, ribbed, flagColors, planterFinish } from '../materials.js';
import { strips } from '../plan.js';
import { tuft } from '../props/MonticelloPlanters.js';
import { Parts } from './parts.js';
import { arenaPour, buttress, padStone, rimPanel } from './ArenaStone.js';
import { arenaDome } from './ArenaDome.js';
import { buildGallery } from './ArenaGallery.js';

/** Norfolk Scope. The mapped circle is the drum inside the supports. */
const BUTTRESSES = 24;
// Keep the outer collector above the bearing and the upper lights.
// The mapped glass line is outside the clear span of the shell.
const SOFFIT = 12.6;
const RIM_Y = SOFFIT + 1.34;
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
function galleryBed({ trim, beds, edges, leaves, flowers }, point, turn, radius, length, { apron, joints }, shadows) {
  const [x, z] = point(0, 0);
  const half = length / 2;
  const bow = u => 0.16 - u * u / (2 * radius);
  const taper = u => 1 - 0.46 * Math.max(0, (Math.abs(u) - half + 1.72) / 1.72) ** 2;
  // Sweep the base, fluted wall and recessed planting independently.
  // Keep the coping open in the middle, with solid end stones.
  function slab(batch, start, end, inner, outer, y, h, segments) {
    // Chamfer both arrises around each seat stone, including its end
    // returns. Keep the facets sharp across the break in slope.
    const profile = batch === edges
      ? [[0, 0.016], [0.016, 0], [h - 0.026, 0], [h, 0.026]]
      : [[0, 0], [h, 0]];
    const rows = profile.length - 1;
    const piece = new THREE.BoxGeometry(1, 1, 1, segments, rows);
    const p = piece.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [rise, cut] = profile[Math.round((p.getY(i) + 0.5) * rows)];
      const u = start + cut + (end - start - 2 * cut) * (p.getX(i) + 0.5);
      const v = inner + cut + (outer - inner - 2 * cut) * (p.getZ(i) + 0.5);
      p.setXYZ(i, u, rise, bow(u) + v * taper(u));
      if (batch === beds) {
        const scale = Math.abs(piece.attributes.normal.getX(i)) > 0.5 ? 0.13 : (end - start) / length;
        piece.attributes.uv.setX(i, piece.attributes.uv.getX(i) * scale);
      }
    }
    const stone = batch === edges ? piece.toNonIndexed() : piece;
    stone.computeVertexNormals();
    batch.add(stone, x, y, z, turn);
  }
  slab(trim, -half + 0.1, half - 0.1, -1.35, 1.35, 0, 0.11, 32);
  // Recess a dark backing behind the vertical precast panel joints.
  slab(trim, -half + 0.04, half - 0.04, -1.39, 1.39, 0.11, 0.34, 32);
  const pitch = (length - 1.16) / 8;
  // Set a flush course of sawn flags around the seat. Narrow the returns
  // at the ends where the adjacent door fans spread across the walk.
  const edge = (u, side, offset) => bow(u) + side * (1.35 * taper(u) + offset);
  function outline(offset) {
    const run = side => Array.from({ length: 33 }, (_, i) => {
      // Splay the end cuts towards the wider gap on the glass side.
      const end = half + offset * (side < 0 ? 0.32 : -0.12);
      const u = end * (i / 16 - 1);
      return [u, edge(u, side, offset)];
    });
    const tip = half + offset * 0.16;
    return [...run(-1), [tip, bow(tip)], ...run(1).reverse(), [-tip, bow(tip)]];
  }
  const world = ([u, v]) => point(u, v);
  const border = outline(0.68).map(world);
  apron.shape(border);
  joints.shape(border, [outline(0.656).map(world)]);
  // Project the coping joints to the walk. Two slim drainage slots stop
  // short of each cross joint, leaving solid bridges at the stone ends.
  for (const side of [-1, 1]) {
    const at = (u, offset) => point(u, edge(u, side, offset));
    for (let j = 0; j <= 8; j++) {
      const u = (j - 4) * pitch;
      joints.ribbon([at(u, 0), at(u, 0.68)], 0.021, false);
      if (j === 8) continue;
      for (const d of [0.43, 0.5]) {
        const slot = [u + 0.07, u + pitch / 2, u + pitch - 0.07];
        joints.shape([...slot.map(t => at(t, d)), ...slot.reverse().map(t => at(t, d + 0.024))]);
      }
    }
  }
  // Follow the recessed foot and let the overhanging cap shade the
  // inner edge of the flags, including the tapered end stones.
  shadows.patch(x, 0, z, turn, [[outline(-0.06), 0], [outline(0), 0.8],
    [outline(0.14), 0.42], [outline(0.38), 0.14], [outline(0.84), 0]], 0.004);
  for (let j = 0; j < 4; j++) {
    const start = j === 0 ? -half : (2 * j - 4) * pitch + 0.012;
    const end = j === 3 ? half : (2 * j - 2) * pitch - 0.012;
    slab(beds, start, end, -1.42, 1.42, 0.11, 0.34, 12);
  }
  slab(trim, -half, half, -1.38, 1.38, 0.45, 0.055, 32);
  slab(leaves, -half + 0.57, half - 0.57, -1.1, 1.1, 0.505, 0.032, 32);
  for (const side of [-1, 1]) {
    const end = side * (half - 0.26);
    slab(edges, end - 0.32, end + 0.32, -1.53, 1.53, 0.505, 0.13, 4);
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
    // Small drifts of strap leaves spill over the inner lip on both
    // walks. Leave the clipped hedge visible between the tree wells.
    for (const centre of [-3.9, 0, 3.9]) {
      for (let i = -2; i <= 2; i++) {
        const seed = turn + centre * 3 + i * 2.4 + side;
        const u = centre + 0.46 * i + 0.05 * Math.sin(seed);
        const v = bow(u) + side * (0.84 + 0.07 * Math.cos(seed)) * taper(u);
        const size = 0.35 - Math.abs(i) * 0.034 + 0.032 * Math.cos(2 * seed);
        const bloom = Math.abs(i) === 1 ? flagColors[centre ? 4 : 3] : null;
        const [px, pz] = point(u, v);
        tuft(flowers, px, 0.536, pz, size, seed, bloom);
      }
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
  // Set out the ring from the surveyed clear span and beam width
  // (Segal & Adriaenssens, Table 2). Keep the mapped gallery independent
  // of the structural spring. The gutter projects beyond the beam.
  const intrados = 99.5 / 2;
  const beam = intrados + 4.5;
  const seatR = beam - 0.72;
  const lip = beam + 2.04;
  const around = (r, a, y = 0) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  const step = Math.PI * 2 / BUTTRESSES;
  const solid = new Parts(), shade = new Parts(), trim = new Parts();
  const edges = new Parts(), beds = new Parts(), leaves = new Parts(), flowers = new Parts();
  const colliders = [], trees = [];
  // The shade follows the cantilever. Keep the floor of the public
  // concourse inside the glazing clear of the exterior contact disc.
  const circleAt = r => Array.from({ length: 96 }, (_, i) => {
    const a = i * Math.PI / 48;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  shadows.patch(cx, 0, cz, 0, [[circleAt(R - 0.5), 0], [circleAt(R + 0.12), 0.76],
    [circleAt(lip), 0.52], [circleAt(lip + 4), 0.23], [circleAt(FOOT_R), 0]]);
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
  // Back the panel joints just inside the folded soffit and the
  // inclined fascia. Keep the lining below the open collector.
  sweep(trim, [[R + 0.19, SOFFIT + 0.09], [beam + 0.07, SOFFIT + 0.09],
    [beam + .07, SOFFIT + .44], [lip - .69, SOFFIT + .72], [lip - .53, SOFFIT + .81],
    [lip - .31, RIM_Y - .28], [lip - .18, RIM_Y - .14]], 240);
  const width = 2 * R * Math.sin(step / 2);

  const support = buttress(FOOT_R, seatR, SOFFIT, step);
  // The pool axis runs through a bank of doors between two forks.
  // Keep the whole bay clear, including the walk along the glass.
  const poolBay = BUTTRESSES / 4;
  const gallery = buildGallery(group, cx, cz, R, SOFFIT, BUTTRESSES, { ...support.bearing, lip },
    poolBay, FOOT_R + 1.91);
  const panel = rimPanel(intrados, beam, lip, SOFFIT, RIM_Y, support.bearing);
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
      galleryBed({ trim, beds, edges, leaves, flowers }, point, radial, r, length, gallery, shadows);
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
    for (const piece of support.stone) solid.add(arenaPour(piece, i), fx, 0, fz, turn);
    for (const piece of support.joints) trim.add(piece.clone(), fx, 0, fz, turn);
    const [bx, , bz] = around(FOOT_R - 0.95, axis);
    padStone(gallery, bx, bz, turn, shadows);
    for (const side of [-1, 1]) {
      solid.add(arenaPour(panel, i + side / 4), cx, 0, cz, turn + side * step / 4);
    }
    // One low fitting over each fork on the upturned lip.
    trim.box(0.095, 0.25, 0.13, ...around(lip - 0.29, axis, RIM_Y), turn);
    trim.add(lamp.clone(), ...around(lip - 0.2, axis, RIM_Y + 0.3), turn);
    const rx = 1.48 * Math.abs(Math.cos(turn)) + 2.62 * Math.abs(Math.sin(turn));
    const rz = 1.48 * Math.abs(Math.sin(turn)) + 2.62 * Math.abs(Math.cos(turn));
    colliders.push({ minX: bx - rx, maxX: bx + rx, minZ: bz - rz, maxZ: bz + rz, name: 'wall' });
  }

  const { mesh, top } = arenaDome(cx, cz, { intrados, soffit: SOFFIT, lip, rim: RIM_Y }, { sweep, trim, edges });
  const reflect = gallery.finish(trim);
  group.add(beds.mesh(ribbed(), 'Gallery planting walls'), leaves.mesh(galleryShrubs(), 'Gallery gardens'),
    flowers.mesh(planterFinish(), 'Gallery border planting'),
    mesh, edges.mesh(coping(), 'Rim and gallery coping'),
    solid.mesh(castStone(), 'Scope Arena structure'), shade.mesh(concreteDeep(), 'Bearing pads and soffit'));
  return { group, centre: { x: cx, z: cz }, radius: R, reach: FOOT_R, top, colliders, trees,
    reflect, apron: gallery.apron, joints: gallery.joints };
}
