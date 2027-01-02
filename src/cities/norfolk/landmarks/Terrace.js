import * as THREE from 'three';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { plan, PLAZA, CHRYSLER_HALL } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { Flat } from '../geometry.js';
import { COPING_DEPTH, poolCoping, westRim } from './PlazaStone.js';
import { exhibition, cornerStair, garageStair } from './ExhibitionCanopy.js';
import { Parts, casting } from './parts.js';
import { plazaGrate, seatSlats } from './PlazaFittings.js';
import { tuft } from '../props/MonticelloPlanters.js';
import { PAVER, terraceStone, poolRim, poolApron, poolFascia, flagColors, planterFinish } from '../materials.js';

const SLAB = 1.55;
export const FLAG_COUNT = 16, FLAG_SPACING = 2.65;

export function corners(w, d, cut, inset) {
  const a = w / 2 - inset, b = d / 2 - inset;
  if (!cut) return [[-a, -b], [a, -b], [a, b], [-a, b]];
  const k = cut - inset * (2 - Math.SQRT2);
  return [[k - a, -b], [a - k, -b], [a, k - b], [a, b - k],
    [a - k, b], [k - a, b], [-a, b - k], [-a, k - b]];
}

// Fold the section around a rectangle, optionally clipping the corners.
// The profile is [inset from the outer edge, elevation]. Each run has
// whole slabs so the joints return cleanly across the mitres.
export function course(batch, x, z, w, d, cut, profile, courses, turn = 0) {
  const outside = corners(w, d, cut, 0), n = outside.length;
  const g = new THREE.PlaneGeometry(1, 1, n, profile.length - 1);
  const { position, uv } = g.attributes;
  for (const [row, [inset, y]] of profile.entries()) {
    const pts = corners(w, d, cut, inset);
    let u = 0;
    for (let i = 0; i <= n; i++) {
      const k = row * (n + 1) + i, j = i % n;
      position.setXYZ(k, pts[j][0], y, pts[j][1]);
      uv.setXY(k, u, row / (profile.length - 1));
      const a = outside[j], b = outside[(j + 1) % n];
      u += Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / SLAB));
    }
  }
  const folded = g.toNonIndexed();
  // Project the pool joints independently on each side of the mitre.
  // Keeping the same horizontal scale at every inset prevents a joint
  // from zigzagging across the triangles of a broad flat tread.
  if (courses) {
    const { position, uv } = folded.attributes;
    for (let i = 0; i < position.count; i++) {
      const end = Math.floor(i / 6) % 2;
      const { length, span } = courses[end];
      const along = end ? position.getZ(i) : position.getX(i);
      uv.setX(i, (along + length / 2) / span);
    }
  }
  folded.computeVertexNormals();
  batch.add(folded, x, 0, z, turn);
  return folded;
}

// Keep the plaza bond running up to the narrow bedding course. The
// bevel, clay and inner seal all sit within the walkable apron.
export const POOL_STEP = 0.035, POOL_APRON = 0.44;
export function poolTerrace(x, z, w, d, { stone, rim, apron }, dark, shadows) {
  const width = w + 2 * POOL_APRON, depth = d + 2 * POOL_APRON;
  const courses = poolCoping(rim, x, z, w - 0.3, d - 0.3, SLAB);
  shadows.pad(x, 0, z, width, depth, 0, 0.48);
  const clay = course(apron, x, z, width, depth, 0, [
    [0, 0], [0, 0.015], [0.022, POOL_STEP], [POOL_APRON, POOL_STEP],
  ]);
  // Parts has already placed the course. Project in the same world
  // coordinates as the flat clay on the other side of the bevel.
  const { position, uv } = clay.attributes, tile = PAVER * 16;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / tile, position.getZ(i) / tile);
  course(dark, x, z, width, depth, 0, [[POOL_APRON, POOL_STEP], [POOL_APRON + 0.019, POOL_STEP]]);
  course(stone, x, z, width, depth, 0, [
    [POOL_APRON + 0.019, POOL_STEP], [POOL_APRON + 0.25, POOL_STEP],
  ], courses);
  shadows.pad(x, POOL_STEP, z, w - 0.46, d - 0.46, 0, 0.45);
  // The recessed bed closes the joints all the way to the water.
  dark.box(w - 0.52, 0.26, d - 0.52, x, POOL_STEP, z);
  course(dark, x, z, w - 0.3, d - 0.3, 0, [
    [0.077, POOL_STEP], [0.077, 0.417], [COPING_DEPTH - 0.025, 0.417],
    [COPING_DEPTH - 0.025, 0.312],
  ]);
  return courses;
}

// Flush square iron frame with six openings between ribs.
function inlet(x, z, turn, seams, shadows) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const corner = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  const square = r => [corner(-r, -r), corner(r, -r), corner(r, r), corner(-r, r)];
  seams.shape(square(0.146), [square(0.126)]);
  for (let j = 0; j < 6; j++) {
    const v = (j - 2.5) * 0.037;
    seams.ribbon([corner(-0.106, v), corner(0.106, v)], 0.021, false);
  }
  shadows.pad(x, 0, z, 0.292, 0.292, turn, 0.075, 0.48);
}

// The paired seats share a clay apron. Turn the stone around the clipped
// ends and run a divider back to the planter in each gap between pairs.
export const SEAT_PITCH = 7;
export function seatApron(x, edge, side, { brick, slabs, seams }, shadows) {
  const at = (u, v) => [x + u, edge + side * v];
  const pitch = SEAT_PITCH, half = 1.5 * pitch;
  const outline = inset => {
    const end = half - inset, front = 1.54 - inset;
    const cut = 0.48 - inset * (2 - Math.SQRT2);
    return [at(-end, -BENCH_DEPTH), at(-end, front - cut), at(cut - end, front),
      at(end - cut, front), at(end, front - cut), at(end, -BENCH_DEPTH)];
  };
  brick.shape(outline(-0.22));
  const outer = outline(0), inner = outline(0.38);
  slabs.shape([...outer, ...inner.slice().reverse()]);
  for (let i = 1; i < outer.length - 1; i++) {
    seams.ribbon([outer[i], inner[i]], 0.02, false);
  }
  for (const u of [-pitch / 2, pitch / 2]) {
    slabs.ribbon([at(u, -BENCH_DEPTH), at(u, 1.16)], 0.18, false);
    seams.ribbon([at(u, -BENCH_DEPTH), at(u, 1.54)], 0.024, false);
  }
  for (const u of [-pitch, 0, pitch]) {
    for (const j of [-3, -1, 1, 3]) {
      const joint = u + j * pitch / 10;
      seams.ribbon([at(joint, 1.16), at(joint, 1.54)], 0.016, false);
    }
    inlet(x + u, edge + side * 1.35, 0, seams, shadows);
  }
}

// A slot runs from the centre of one grille to the next. Keep the
// overlap inside the frame and shade only the exposed length.
function drainBay(at, u, pitch, count, turn, seams, shadows, half = 0.19) {
  for (let j = 1; j < count; j++) {
    const joint = u + j * pitch / count;
    seams.ribbon([at(joint, -half), at(joint, half)], 0.016, false);
  }
  seams.ribbon([at(u + 0.14, 0), at(u + pitch - 0.14, 0)], 0.036, false);
  const [mx, mz] = at(u + pitch / 2, 0);
  shadows.pad(mx, 0, mz, pitch - 0.28, 0.036, turn, 0.055, 0.35);
  inlet(...at(u, 0), turn, seams, shadows);
}

const HALL_SLOT = 47.74;

// The plaza falls gently from the bottom riser to the drain. Sweep
// the same shallow grade around both returns. Each mitre follows the
// diagonal where the two distances from the stair nose are equal.
export function hallLanding(terrace) {
  const box = plan.buildings.find(b => b.id === CHRYSLER_HALL).box;
  const wall = box.minX, axis = (box.minZ + box.maxZ) / 2;
  const run = 7 * .54, half = 17 + run, toe = wall - run;
  const depth = toe - (HALL_SLOT + .19);
  const lift = .025;
  const path = out => [[wall, axis - half - out], [toe - out, axis - half - out],
    [toe - out, axis + half + out], [wall, axis + half + out]];
  const outer = path(depth), inner = path(-.024);
  for (let i = 0; i < 3; i++) {
    const middle = i === 1;
    const g = new THREE.PlaneGeometry(1, 1);
    const { position, uv } = g.attributes;
    // Extend the tread joints across the strip. At the corners a
    // short return stone carries the cut back towards the colonnade.
    for (let k = 0; k < 4; k++) {
      const [x, z] = (k < 2 ? inner : outer)[i + k % 2];
      position.setXYZ(k, x, k < 2 ? lift : 0, z);
      uv.setXY(k, (middle ? z - axis : wall - x) / (17 / 14), k < 2 ? 0 : 1);
    }
    g.computeVertexNormals();
    terrace.stone.add(g);
  }
  return (x, z) => {
    if (x > wall || x < toe - depth) return 0;
    const out = Math.max(toe - x, Math.abs(z - axis) - half);
    return out < 0 || out > depth ? 0 : lift * (depth - out) / (depth + .024);
  };
}

// Stop the drain inside the two returns at the foot of the hall.
function hallDrain({ brick, slabs, seams }, shadows) {
  const x = HALL_SLOT, z = 62, pitch = SEAT_PITCH;
  const at = (u, v = 0) => [x + v, z + u];
  const half = 2.5 * pitch;
  brick.ribbon([at(-half - 0.44), at(half + 0.44)], 0.82, false);
  slabs.ribbon([at(-half - 0.19), at(half + 0.19)], 0.38, false);
  for (let i = 0; i < 5; i++) {
    drainBay(at, i * pitch - half, pitch, 5, -Math.PI / 2, seams, shadows);
  }
  inlet(x, z + half, -Math.PI / 2, seams, shadows);
}

const apronRadius = 2.26;

// Two sawn stones per face. The eight mitres continue through the
// clay to the round planter foot. Keep the original octagon footprint.
function grovePaving({ brick, slabs, seams }, shadows, x, z, turn) {
  const point = (i, r) => {
    const a = turn + (i + 0.5) * Math.PI / 4;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  };
  const ring = r => Array.from({ length: 8 }, (_, i) => point(i, r));
  const outer = ring(apronRadius), inner = ring(2.04);
  brick.shape(outer);
  slabs.shape(outer, [inner]);
  for (let i = 0; i < 8; i++) {
    seams.ribbon([point(i, 1.54), outer[i]], 0.02, false);
    const face = r => point(i + 0.5, r * Math.cos(Math.PI / 8));
    seams.ribbon([face(2.04), face(apronRadius)], 0.014, false);
  }
  // A tight ambient edge under the shoe fades into the canopy shade.
  shadows.disc(x, 0, z, 1.54, 0.24, 0.64, 32, 0.006);
  shadows.disc(x, 0, z, 1.63, 1.76, 0.43, 20);
}

// The aerial shows two rows parallel to the exhibition wall, with short
// returns at the ends. Use the stair centres as the two missing bays.
// All distances in this frame are measured inwards from the parapet.
export function exhibitionGrove(paving, shadows, arena, planter) {
  const { point, stairs: [north, south], landing } = exhibition;
  const { brick, slabs, seams } = paving;
  const pitch = (south.t - north.t) / 4;
  const [x, z] = point(0), [u, v] = point(1);
  const turn = Math.atan2(v - z, u - x);
  const inset = apronRadius * Math.cos(Math.PI / 8);
  // A clay course joins adjacent octagons, stopping at each aisle.
  const row = (depth, first, last) => {
    for (let i = first; i <= last; i++) {
      const t = north.t + i * pitch;
      const [px, pz] = point(t, -depth);
      grovePaving(paving, shadows, px, pz, turn);
      planter(px, pz, depth === 7.5);
      if (i === first) continue;
      const tie = d => [point(t - pitch + inset, d - depth), point(t - inset, d - depth)];
      brick.ribbon(tie(0), 0.46, false);
      for (const d of [-0.23, 0.23]) seams.ribbon(tie(d), 0.018, false);
    }
  };
  for (const depth of [7.5, 22.6]) {
    row(depth, -5, -1);
    row(depth, 1, 3);
    row(depth, 5, 9);
  }
  row(31.3, -5, -3);
  row(31.3, 7, 9);

  if (!arena) return;
  // Follow the four pale expansion courses into the arena ring. The
  // end courses dogleg behind the last well to meet the ring radially.
  const { centre, reach } = arena;
  const radius = reach + 2.42;
  const centreT = exhibition.along([centre.x, centre.z]);
  const [cx, cz] = point(centreT);
  const depth = Math.hypot(cx - centre.x, cz - centre.z);
  const straight = t => {
    const end = depth - Math.sqrt(radius ** 2 - (t - centreT) ** 2);
    return [point(t, -landing - 0.42), point(t, -end)];
  };
  const dogleg = t => {
    const [a, b] = point(t, -36);
    const dx = a - centre.x, dz = b - centre.z;
    const k = radius / Math.hypot(dx, dz);
    return [point(t, -0.1), [a, b], [centre.x + dx * k, centre.z + dz * k]];
  };
  for (const line of [dogleg(cornerStair.t + 2.1), straight(north.t), straight(south.t), dogleg(garageStair.t - 1.25)]) {
    brick.ribbon(line, 0.86, false);
    slabs.ribbon(line, 0.44, false);
    for (let i = 1; i < line.length; i++) {
      const { length, point: at } = edgeFrame(line[i - 1], line[i]);
      const n = Math.round(length / 1.44);
      for (let j = 1; j < n; j++) {
        const d = length * j / n, half = j % 5 ? 0.22 : 0.43;
        seams.ribbon([at(d, -half), at(d, half)], j % 5 ? 0.016 : 0.032, false);
      }
    }
  }
}

// The two seat walls along Charlotte are staggered. Give each its own
// clipped apron and slot, leaving the passage between them in level clay.
// Pick up alternate joints in the flag course across the public walk.
export function flagWalk({ brick, slabs, seams }, shadows, x, edge, width, flagsX, flagsZ) {
  const half = width / 2, z = edge - 1.28;
  const at = (u, v) => [x + u, z + v];
  const apron = (end, front, cut) => [
    at(-end, 1.28), at(-end, front + cut), at(cut - end, front),
    at(end - cut, front), at(end, front + cut), at(end, 1.28),
  ];
  brick.shape(apron(half, -0.41, 0.64 + 0.22 * (2 - Math.SQRT2)));
  const outer = apron(half - 0.22, -0.19, 0.64);
  const inner = apron(half - 0.6, 0.19, 0.64 - 0.38 * (2 - Math.SQRT2));
  slabs.shape([...outer, ...inner.slice().reverse()]);
  for (let i = 1; i < outer.length - 1; i++) seams.ribbon([outer[i], inner[i]], 0.02, false);

  // Place the end grilles inside the mitres. Shorten only the last
  // slab run at each end so the grilles stay on the transverse joints.
  const end = half - 1.54, stations = [-end];
  for (let i = 1; i < FLAG_COUNT; i += 2) {
    const t = flagsX + (i - FLAG_COUNT / 2) * FLAG_SPACING - x;
    if (Math.abs(t) > end - SLAB) continue;
    stations.push(t);
    const joint = [[x + t, flagsZ + 0.59], at(t, -0.19)];
    brick.ribbon(joint, 0.22, false);
    seams.ribbon(joint, 0.024, false);
  }
  stations.push(end);
  for (let i = 1; i < stations.length; i++) {
    const u = stations[i - 1], span = stations[i] - u;
    drainBay(at, u, span, Math.round(span / 1.32), 0, seams, shadows);
  }
  inlet(...at(end, 0), 0, seams, shadows);
  shadows.pad(x, 0, edge + 0.08, width - 1.72, 0.2, 0, 0.22, 0.47);
}

const drainCount = half => Math.round(2 * half / (4 * SLAB));

// Only the top and the bevel of each stone show above the joint bed.
// Map the grain inside the texture's scored edge: these joints are cut
// in the geometry, including the re-entrant corners of the four keys.
function drainStone(outline) {
  const bed = outline(0), face = outline(0.007);
  const triangles = THREE.ShapeUtils.triangulateShape(face.map(p => new THREE.Vector2(...p)), []);
  const positions = [], uv = [];
  const vertex = ([u, v], y) => {
    positions.push(u, y, v);
    uv.push(0.06 + u / 1.65, 0.08 + v * 2);
  };
  for (const [a, b, c] of triangles) {
    for (const j of [a, c, b]) vertex(face[j], 0.009);
  }
  for (let i = 0; i < bed.length; i++) {
    const j = (i + 1) % bed.length;
    vertex(bed[i], 0); vertex(face[i], 0.009); vertex(face[j], 0.009);
    vertex(bed[i], 0); vertex(face[j], 0.009); vertex(bed[j], 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const KEY_RADIUS = 0.38;

// A clipped collar picks up the octagonal inlays on the hall walk.
// The four stone keys leave a continuous dark slot under the bronze
// frame. Seat the crossbars below the lip with a spine down the centre.
function poolInlet(x, z, turn, key, { stone, trim, seams, shadows }) {
  const rim = d => octagon(0, 0, KEY_RADIUS + d, 0.19 + d * (2 - Math.SQRT2));
  seams.shape(octagon(x, z, KEY_RADIUS, 0.19));
  shadows.patch(x, 0, z, turn, [[rim(-0.014), 0], [rim(0), 0.34], [rim(0.048), 0]], 0.002);
  for (let i = 0; i < 4; i++) {
    const angle = turn + i * Math.PI / 2;
    stone.add(key.clone(), x, 0, z, angle);
    // Each rail owns one corner of the rebate.
    trim.pier(x, z, angle, [[0, 0.276, 0.024, 0.012, 0.138],
      [0.008, 0.276, 0.024, 0.012, 0.138], [0.011, 0.27, 0.018, 0.012, 0.138]]);
  }
  trim.box(0.018, 0.008, 0.252, x, 0, z, turn);
  for (let j = -3; j <= 3; j++) {
    const d = j * 0.036;
    trim.box(0.252, 0.009, 0.015, x + Math.sin(turn) * d, 0, z + Math.cos(turn) * d, turn);
  }
  const square = r => [[-r, -r], [r, -r], [r, r], [-r, r]];
  shadows.patch(x, 0, z, turn, [[square(0.126), 0.77], [square(0.15), 0.58],
    [square(0.18), 0]], 0.003);
}

// Each side owns its first corner. Divide the distance between the
// collars into four equal pairs of flags, with a narrow open slot.
function poolDrain(x, z, a, b, parts) {
  const { stone, seams, shadows } = parts;
  const key = drainStone(inset => {
    const gap = 0.015 + inset, bore = 0.154 + inset;
    const r = KEY_RADIUS - inset, h = 0.19 - inset * (Math.SQRT2 - 1);
    return [[bore, bore], [bore, gap], [r, gap], [r, h], [h, r], [gap, r], [gap, bore]];
  });
  for (let side = 0; side < 4; side++) {
    const turn = -side * Math.PI / 2;
    const c = Math.cos(turn), s = Math.sin(turn);
    const half = side % 2 ? b : a, radius = side % 2 ? a : b;
    const at = (u, v) => [x + c * u + s * (v - radius), z - s * u + c * (v - radius)];
    const bays = drainCount(half), bay = 2 * half / bays;
    const length = bay - 2 * KEY_RADIUS, pitch = length / 4;
    const flag = drainStone(inset => {
      const l = 0.007 + inset, r = pitch - l, near = 0.015 + inset, far = 0.19 - inset;
      return [[l, near], [r, near], [r, far], [l, far]];
    });
    for (let i = 0; i < bays; i++) {
      const u = i * bay - half, start = u + KEY_RADIUS;
      poolInlet(...at(u, 0), turn, key, parts);
      if (i) seams.ribbon([at(u, KEY_RADIUS), at(u, 0.59)], 0.023, false);
      seams.ribbon([at(start, 0), at(start + length, 0)], 0.38, false);
      for (let j = 0; j < 4; j++) {
        const [ax, az] = at(start + j * pitch, 0);
        const [bx, bz] = at(start + (j + 1) * pitch, 0);
        stone.add(flag.clone(), ax, 0, az, turn);
        stone.add(flag.clone(), bx, 0, bz, turn + Math.PI);
        // Keep the short cross joints legible at a grazing angle.
        // Shade the cut faces, fading out on the shoulders of the bevel.
        if (j) {
          const joint = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]];
          shadows.patch(ax, 0, az, turn, [[joint(0.007, 0.18), 0.53],
            [joint(0.016, 0.186), 0.25], [joint(0.024, 0.19), 0]], 0.01);
        }
      }
      const [mx, mz] = at(u + bay / 2, 0);
      const strip = d => {
        const l = length / 2 - (0.223 - d) * 0.05;
        return [[-l, -d], [l, -d], [l, d], [-l, d]];
      };
      shadows.patch(mx, 0, mz, turn, [[strip(0.015), 0.67], [strip(0.045), 0],
        [strip(0.176), 0], [strip(0.19), 0.24], [strip(0.223), 0]], 0.002);
    }
  }
}

// Fan the stone bands from the three aisles to the podium lights.
// Each joint crosses the entire band on the same station, including
// where the lamp line and the stair head have different bearings.
export const podiumLights = [[-64.7, 48.6], [-59.6, 71.8]];

function upperLanding(brick, slabs, seams, shadows, trim) {
  const [bottom, top] = plan.paths.find(p => p.id === 400696224).pts;
  const stair = edgeFrame(top, bottom);
  const { point: lamp, length: span } = edgeFrame(...podiumLights);
  const [[x0, z0], [x1, z1]] = podiumLights;
  const turn = Math.atan2(z0 - z1, x1 - x0);
  const head = u => stair.point(-0.24, u);
  brick.shape([head(-10), head(10), lamp(span), lamp(0)]);

  // Each stair band ends on the flat of a socket. The two outer
  // bands continue the cheeks, the inner pair meet bronze grilles.
  const sockets = [];
  for (const i of [0, 1, 3, 4]) {
    const light = i === 0 || i === 4;
    const u = i * span / 4, radius = light ? 1 : 0.72;
    const half = light ? 0.42 : 0.27;
    const at = (t, d) => {
      const a = head((i - 2) * 5 + d), b = lamp(u + d, -radius);
      return a.map((v, k) => v + t * (b[k] - v));
    };
    slabs.shape([at(0, -half), at(0, half), at(1, half), at(1, -half)]);
    seams.ribbon([at(0, 0), at(1, 0)], 0.044, false);
    for (let j = 1; j < 3; j++) {
      seams.ribbon([at(j / 3, -half), at(j / 3, half)], 0.021, false);
    }

    const [x, z] = lamp(u), cut = light ? 0.46 : radius - 0.47;
    const edge = d => octagon(0, 0, radius + d, cut + d * (2 - Math.SQRT2));
    const ring = d => edge(d).map(([s, v]) => lamp(u + s, v));
    slabs.shape(ring(0));
    seams.shape(ring(0.012), [ring(-0.012)]);
    shadows.patch(x, 0, z, turn, [[edge(-0.012), 0], [edge(0), 0.32], [edge(0.064), 0]], 0.002);

    // Cut eight wedge stones around the bore or the lamp shoe.
    const bore = light ? 0.45 : 0.21;
    seams.disc(x, z, bore, 32);
    for (const [s, v] of edge(0)) {
      const k = bore / Math.hypot(s, v);
      seams.ribbon([lamp(u + s * k, v * k), lamp(u + s, v)], 0.016, false);
    }
    if (!light) {
      for (const side of [-1, 1]) {
        seams.ribbon([lamp(u + side * radius), lamp(u + side * bore)], 0.044, false);
      }
      plazaGrate(trim, shadows, x, z);
    }
    sockets.push({ u, radius });
  }

  // Centre a flush slot on the lamp line. Set out whole slabs
  // between the surrounds so no scores run through the fittings.
  for (let i = 1; i < sockets.length; i++) {
    const a = sockets[i - 1].u + sockets[i - 1].radius;
    const b = sockets[i].u - sockets[i].radius;
    const run = [lamp(a), lamp(b)], count = Math.round((b - a) / SLAB);
    slabs.ribbon(run, 0.94, false);
    seams.ribbon(run, 0.044, false);
    const [x, z] = lamp((a + b) / 2);
    shadows.pad(x, 0, z, b - a, 0.044, turn, 0.055, 0.35);
    for (let j = 1; j < count; j++) {
      const t = a + (b - a) * j / count;
      seams.ribbon([lamp(t, -0.47), lamp(t, 0.47)], 0.021, false);
    }
  }
}

function octagon(x, z, r, cut) {
  const h = r - cut;
  return [[x - h, z - r], [x + h, z - r], [x + r, z - h], [x + r, z + h],
    [x + h, z + r], [x - h, z + r], [x - r, z + h], [x - r, z - h]];
}

// Continue the paired seat dividers through the hall walk. Cut the
// stone to fit each bay, leaving a full surround at every cross joint.
const SURROUND = 0.46;
function aisleCourse(x, rows, { brick, slabs, seams }, shadows) {
  const run = (start, end) => {
    const strip = [[x, start], [x, end]];
    brick.ribbon(strip, 0.44, false);
    slabs.ribbon(strip, 0.18, false);
    seams.ribbon(strip, 0.024, false);
    const count = Math.round((end - start) / SLAB);
    for (let i = 0; i <= count; i++) {
      const z = start + (end - start) * i / count;
      seams.ribbon([[x - 0.09, z], [x + 0.09, z]], 0.016, false);
    }
  };
  let start = 52.14;
  for (const z of rows) {
    run(start, z - SURROUND);
    start = z + SURROUND;
    // Clip the corners like the seat aprons. The four mitres run
    // from the iron frame to the centres of the clipped faces.
    brick.shape(octagon(x, z, SURROUND + 0.11, 0.265));
    slabs.shape(octagon(x, z, SURROUND, 0.20));
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const at = r => [x + dx * r, z + dz * r];
      seams.ribbon([at(0.14), at(SURROUND - 0.10)], 0.016, false);
    }
    inlet(x, z, -Math.PI / 2, seams, shadows);
  }
  run(start, 80.86);
}

// Follow the middle movement joint from end to end of the stair court.
// Each clay cross course dies into a cut stone surround. The two granite
// fillets between grates end on the flats, clear of the mitred corners.
const courtEdge = -59, courtRadius = 0.56;
function stairCourt(west, rows, { brick, slabs, seams }, shadows, trim) {
  const outer = courtEdge, x = (outer + west) / 2, radius = courtRadius;
  const [[x0, z0], [x1, z1]] = podiumLights;
  // The penultimate row meets the chamfer of the globe standard.
  // Break the long clay joint there and resume at the opposite edge.
  const joint = (a, b) => {
    const run = [[outer, a], [outer, b]];
    brick.ribbon(run, PAVER, false);
    seams.ribbon(run, 0.027, false);
  };
  joint(rows[0], rows.at(-2));
  joint(z1 + 0.89, rows.at(-1));
  for (const [i, z] of rows.entries()) {
    const onLanding = z > z0 && z < z1 - 1;
    const start = onLanding ? x0 + (x1 - x0) * (z - z0) / (z1 - z0) + 0.48 : outer;
    for (const [l, r] of [[start, x - radius], [x + radius, west]]) {
      // A stone key marks alternate joints across the clay band.
      const span = r - l, bays = Math.round(span / (2 * SLAB));
      brick.ribbon([[l, z], [r, z]], 2 * PAVER, false);
      seams.ribbon([[l, z], [r, z]], 0.024, false);
      for (let j = 1; j < 2 * bays; j++) {
        const u = l + span * j / (2 * bays);
        if (j % 2 === 0) slabs.ribbon([[u, z - PAVER], [u, z + PAVER]], PAVER, false);
        seams.ribbon([[u, z - PAVER], [u, z + PAVER]], 0.016, false);
      }
    }
    const rim = octagon(x, z, radius, 0.28);
    brick.shape(octagon(x, z, radius + PAVER, 0.41));
    slabs.shape(rim);
    seams.disc(x, z, 0.21, 32);
    for (const [u, v] of rim) {
      const scale = 0.21 / Math.hypot(u - x, v - z);
      seams.ribbon([[x + (u - x) * scale, z + (v - z) * scale], [u, v]], 0.016, false);
    }
    plazaGrate(trim, shadows, x, z);
    // Fade the edge into the clay without darkening the stone or grate.
    const edge = d => octagon(0, 0, radius + d, 0.28 + d * (2 - Math.SQRT2));
    shadows.patch(x, 0, z, 0, [[edge(-0.012), 0], [edge(0), 0.34], [edge(0.053), 0]], 0.002);

    if (!i) continue;
    const a = rows[i - 1] + radius, b = z - radius;
    const run = [[x, a], [x, b]];
    brick.ribbon(run, 0.76, false);
    slabs.ribbon(run, 0.32, false);
    seams.ribbon(run, 0.036, false);
    const count = Math.round((b - a) / SLAB);
    for (let j = 0; j <= count; j++) {
      const v = a + (b - a) * j / count;
      seams.ribbon([[x - 0.16, v], [x + 0.16, v]], 0.016, false);
    }
    shadows.pad(x, 0, (a + b) / 2, 0.036, b - a, 0, 0.055, 0.35);
  }
}

// The broad clay field is laid in panels. Set the movement joints
// out from the pool gutters and meet the seat bays at the hall. Keep
// the banding flush so the promenade has no raised edges to catch on.
function terraceFields(x, z, a, b, flagsZ, paving, shadows, trim) {
  const { brick, seams } = paving;
  const line = (p, q) => {
    brick.ribbon([p, q], 0.22, false);
    seams.ribbon([p, q], 0.027, false);
  };
  // Measure from the grille centres so the transverse slots meet
  // the paving joints even at the four turns.
  const west = x - a, east = x + a, north = z - b, south = z + b;
  const aisles = [32 - SEAT_PITCH / 2, 32 + SEAT_PITCH / 2];
  const runs = drainCount(b);
  const rows = Array.from({ length: runs + 1 }, (_, i) => north + 2 * b * i / runs);
  stairCourt(west, rows, paving, shadows, trim);
  for (const [i, t] of rows.entries()) {
    if (i < 2) {
      line([east, t], [20, t]);
      continue;
    }
    let from = east;
    for (const u of aisles) {
      line([from, t], [u - SURROUND, t]);
      from = u + SURROUND;
    }
    line([from, t], [47.33, t]);
  }
  for (const u of [(east + 20) / 2, 20]) line([u, north], [u, south]);
  for (const u of aisles) aisleCourse(u, rows.slice(2), paving, shadows);
  // Return the short panels into the line of flag sockets.
  const count = drainCount(a);
  for (let i = 0; i <= count; i++) {
    const u = west + 2 * a * i / count;
    line([u, south], [u, flagsZ - 0.81]);
  }
}

// Carry the joints from alternate stones on the arena curve to the
// inlets on the straight pool gutter. Interpolate the two cross courses
// so that the clay panels gradually square up as they reach the pool.
function poolWalk({ brick, slabs, seams }, shadows, trim, point, x, north, half) {
  const count = drainCount(half);
  const rows = [[], []];
  const course = (a, b, stone, start = 0, end = 0) => {
    const { length, point: at } = edgeFrame(a, b);
    brick.ribbon([a, b], stone ? 0.64 : 0.22, false);
    if (stone) {
      slabs.ribbon([a, b], 0.32, false);
      const n = Math.round((length - start - end) / SLAB);
      for (let j = 1; j < n; j++) {
        const t = start + (length - start - end) * j / n;
        seams.ribbon([at(t, -0.16), at(t, 0.16)], 0.018, false);
      }
    }
    seams.ribbon([at(start), at(length - end)], stone ? 0.016 : 0.024, false);
  };
  // Continue the fan across the open terrace to the north grove.
  // The last three courses pick up the garage verge joints. Square
  // them up at the bench dividers and turn the last into the hall drain.
  const corner = point(23, 2.42);
  const garage = edgeFrame(PLAZA.ring[17], PLAZA.ring[18]);
  const endVerge = garage.point(garage.length - .13, -1.85);
  const verge = t => corner.map((v, k) => THREE.MathUtils.lerp(v, endVerge[k], t));
  const east = x + half;
  const extension = [
    [point(27, 2.42), [(east + 20) / 2, north]],
    [point(25, 2.42), [20, north]],
    [corner, [32 - SEAT_PITCH / 2, 41.86]],
    [verge(1 / 3), [32 + SEAT_PITCH / 2, 41.86]],
    [verge(2 / 3), [42.5, 42.34]],
    [verge((HALL_SLOT - corner[0]) / (endVerge[0] - corner[0])), [HALL_SLOT, 40.61]],
  ];
  // Close the wedge between the west tree bed and the pool. Turn
  // the stair court's drain line into the arena ring and carry the
  // two transverse brick courses through the turn without a step.
  const west = x - half, drain = (courtEdge + west) / 2;
  const fan = [
    [point(48, 2.42), [courtEdge, north]],
    [point(47, 2.42), [(courtEdge + drain) / 2, north]],
    [point(46, 2.42), [drain, north - courtRadius], true, true],
    [point(44, 2.42), [(drain + west) / 2, north]],
  ];
  for (let i = 0; i <= count; i++) {
    const offset = 2 * i - count;
    fan.push([point(36 - offset, 2.42), [x + half * offset / count, north],
      Math.abs(offset) === 1, i === 1 || i === count - 1]);
  }
  for (const [i, [a, b]] of extension.entries()) fan.push([a, b, i === 2 || i === 3]);
  for (const [a, b, middle, inlet] of fan) {
    const grate = middle || inlet;
    const gap = grate ? 0.21 : 0;
    let last = a;
    rows.forEach((row, j) => {
      const p = a.map((v, k) => v + (b[k] - v) * (j + 1) / 3);
      course(last, p, middle, j ? gap : 0, gap);
      const previous = row.at(-1);
      if (previous) course(previous.p, p, false, previous.gap, gap);
      if (grate) {
        slabs.disc(...p, 0.39, 32);
        seams.disc(...p, gap, 32);
        plazaGrate(trim, shadows, ...p);
      }
      row.push({ p, gap });
      last = p;
    });
    course(last, b, middle, gap);
  }
  const end = extension.at(-1)[1];
  course(end, [HALL_SLOT, 62 - 2.5 * SEAT_PITCH - .19], true);
  // Carry a clay header back to the north return of the hall steps.
  course(extension.at(-2)[1], end, false);
}

// Join the pool walk to the six pairs of arena doors. Carry the two
// stone margins across the brick inside the ring, narrowing to meet
// the joints either side of the centre pair of threshold bays.
export function arenaLanding({ radius, reach }, point, { brick, slabs, seams }) {
  const fan = radius + 8.6, ring = reach + 1.91;
  const length = ring - fan, rows = Math.round(length / SLAB);
  const hinge = 36, radians = Math.PI / 72;
  const inner = (Math.PI / 12 + 0.008 * (8.6 - 0.63)) / (6 * radians);
  for (const side of [-1, 1]) {
    const at = (i, u) => {
      const t = i / rows, r = fan + length * t;
      const ray = THREE.MathUtils.lerp(inner, 1, t);
      return point(hinge + side * (ray + u / (r * radians)), r - reach);
    };
    for (let i = 0; i < rows; i++) {
      const strip = half => [at(i, -half), at(i, half), at(i + 1, half), at(i + 1, -half)];
      brick.shape(strip(0.32));
      slabs.shape(strip(0.16));
      seams.ribbon([at(i, 0), at(i + 1, 0)], 0.018, false);
      seams.ribbon([at(i, -0.16), at(i, 0.16)], 0.02, false);
    }
  }
}

// The west parapet almost touches the arena band halfway along the
// walk. Fan the two broad ends separately, stopping before the pinch.
// Each cross course starts at a joint in the circular stone surround.
export function westTerrace(ring, point, { brick, slabs, seams }) {
  const { rim, xAt } = westRim(ring);
  const sill = z => [xAt(z) + 0.68, z];
  const course = (a, b, width) => {
    const frame = edgeFrame(a, b);
    brick.ribbon([a, b], width + 0.26, false);
    slabs.ribbon([a, b], width, false);
    seams.ribbon([a, b], 0.024, false);
    const n = Math.max(1, Math.round(frame.length / SLAB));
    for (let j = 1; j < n; j++) {
      const t = frame.length * j / n;
      seams.ribbon([frame.point(t, -width / 2), frame.point(t, width / 2)], 0.018, false);
    }
  };
  for (const [first, last] of [[48, 66], [78, 86]]) {
    let previous, middle;
    for (let i = first; i <= last; i += 2) {
      const toe = point(i, 2.49), wall = sill(toe[1]);
      // Follow every change of direction in the retaining wall, even
      // where a single field of brick straddles two different skews.
      if (previous) {
        const path = [previous, ...rim.filter(([, z]) => z < previous[1] && z > wall[1])
          .map(([, z]) => sill(z)), wall];
        for (let j = 1; j < path.length; j++) course(path[j - 1], path[j], 0.58);
      }
      previous = wall;
      if (i % 4 === 0 || i === first || i === last) course(wall, toe, 0.36);
      else {
        brick.ribbon([wall, toe], 0.24, false);
        seams.ribbon([wall, toe], 0.026, false);
      }
      if (toe[0] - wall[0] < 5) continue;
      const mid = [(toe[0] + wall[0]) / 2, wall[1]];
      if (middle) {
        brick.ribbon([middle, mid], 0.24, false);
        seams.ribbon([middle, mid], 0.026, false);
      }
      middle = mid;
    }
    // Pick up the transverse band across the north stair head.
    if (last === 86) course(previous, sill(-80.04), 0.58);
  }
}

export function terracePaving(x, z, w, d, flagsZ, shadows, point, trim, stone) {
  const brick = new Flat(), slabs = new Flat(), seams = new Flat();
  const rect = extra => {
    const a = w / 2 + extra, b = d / 2 + extra;
    return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
  };
  const apron = POOL_APRON + 0.59;
  brick.shape(rect(apron), [rect(POOL_APRON - 0.03)]);
  terraceFields(x, z, w / 2 + apron, d / 2 + apron, flagsZ, { brick, slabs, seams }, shadows, trim);
  poolDrain(x, z, w / 2 + apron, d / 2 + apron, { stone, trim, seams, shadows });
  const line = (flat, a, b, width) => flat.ribbon([a, b], width, false);
  if (point) poolWalk({ brick, slabs, seams }, shadows, trim, point, x, z - d / 2 - apron, w / 2 + apron);
  upperLanding(brick, slabs, seams, shadows, trim);
  hallDrain({ brick, slabs, seams }, shadows);
  const span = FLAG_COUNT * FLAG_SPACING;
  line(brick, [x - span / 2 - 0.22, flagsZ], [x + span / 2 + 0.22, flagsZ], 1.62);
  line(slabs, [x - span / 2, flagsZ], [x + span / 2, flagsZ], 1.18);
  for (let i = 0; i <= FLAG_COUNT; i++) {
    const u = x + (i - FLAG_COUNT / 2) * FLAG_SPACING;
    line(seams, [u, flagsZ - 0.59], [u, flagsZ + 0.59], 0.034);
    if (i < FLAG_COUNT) {
      // A square centre stone around each circular pole socket.
      const px = u + FLAG_SPACING / 2;
      for (const edge of [px - 0.59, px + 0.59]) {
        line(seams, [edge, flagsZ - 0.59], [edge, flagsZ + 0.59], 0.014);
      }
      seams.disc(px, flagsZ, 0.22, 24);
    }
  }
  return { brick, slabs, seams };
}

// Hold the joints square across both steps. The paired benches keep
// five stones per bay. On the slatted walls centre a whole stone
// under each armrest, leaving the anchors clear of the bevels.
function gardenJoints(span, depth, grove, vertical) {
  const divisions = grove ? 5 : 2 * Math.round(span / (2 * SLAB));
  const count = 3 * divisions;
  const along = Array.from({ length: grove ? count - 1 : count }, (_, i) =>
    (i + (grove ? 1 : 0.5) - count / 2) * span / divisions);
  const ends = grove ? [-0.64, 0.64] : depth > 5 ? [-0.62, 0.62] : [0];
  return vertical ? [ends, along] : [along, ends];
}

// Only the end stones change length as the profile turns the mitres.
export function gardenCourse(batch, x, z, w, d, cut, profile, [across, along], turn = 0) {
  const outline = inset => corners(w, d, cut, inset).flatMap(([u, v], i) => {
    if (i === 0 || i === 4) return [[u, v], ...across.map(t => [i === 0 ? t : -t, v])];
    if (i === 2 || i === 6) return [[u, v], ...along.map(t => [u, i === 2 ? t : -t])];
    return [[u, v]];
  });
  const g = new THREE.PlaneGeometry(1, 1, 4 * outline(0).length, profile.length - 1);
  const { position, uv } = g.attributes;
  let k = 0;
  for (const [row, [inset, y]] of profile.entries()) {
    const rim = outline(inset), bed = outline(inset + 0.009);
    const put = (px, pz, drop, t) => {
      position.setXYZ(k, px, y - drop, pz);
      uv.setXY(k++, t, row / (profile.length - 1));
    };
    for (let i = 0; i < rim.length; i++) {
      const [a, b] = rim[i], [u, v] = rim[(i + 1) % rim.length];
      const length = Math.hypot(u - a, v - b);
      const dx = (u - a) / length, dz = (v - b) / length;
      // Keep the mortar stripe between the two bevels, even on the
      // short stones at the clipped ends of the bed.
      put(...bed[i], 0.009, i);
      put(a + dx * 0.012, b + dz * 0.012, 0.008, i + 0.008);
      put(a + dx * 0.021, b + dz * 0.021, 0, i + 0.023);
      put(u - dx * 0.009, v - dz * 0.009, 0, i + 0.99);
    }
    put(...bed[0], 0.009, rim.length);
  }
  const folded = g.toNonIndexed();
  folded.computeVertexNormals();
  batch.add(folded, x, 0, z, turn);
  return folded;
}

const GROVE_SEAT = .68;

export function fluteCourse(face) {
  // The ribbed map clamps at both ends. Restart it on each panel
  // (four quads), matching the tree wells' roughly 76 mm flute pitch.
  const { position, uv } = face.attributes;
  for (let i = 0; i < uv.count; i += 24) {
    const j = i + 23;
    const length = Math.hypot(position.getX(j) - position.getX(i), position.getZ(j) - position.getZ(i));
    const flutes = Math.round(length / .076), start = uv.getX(i);
    for (let k = i; k <= j; k++) uv.setX(k, (uv.getX(k) - start) * flutes / 64);
  }
}

// The two groves beside the hall have a single high fluted face
// behind the free-standing benches. Only the Charlotte side steps
// down to a low shelf supporting the existing slatted seat.
function groveWall(x, z, width, depth, rearSeat, joints, { stone, fascia }, { dark, planters, shadows }) {
  const setback = rearSeat ? GROVE_SEAT : 0;
  const centre = z - setback / 2, d = depth - setback;
  const cut = .56;
  const wrap = (batch, section) => gardenCourse(batch, x, centre, width, d, cut, section, joints);
  const outline = inset => corners(width, d, cut, inset);
  shadows.patch(x, 0, centre, 0, [[outline(.16), .78], [outline(.04), .55],
    [outline(-.18), .27], [outline(-.67), 0]], .004);
  course(dark, x, centre, width, d, cut, [[.15, 0], [.15, .075], [.072, .106], [.072, .815]]);
  // Leave the dark backing exposed below the inclined toe and at the underside of the cap.
  const face = wrap(planters, [[.08, .105], [.043, .145], [.043, .748], [.075, .78]]);
  fluteCourse(face);
  wrap(stone, [[.095, .78], [.018, .797], [0, .824], [0, .89],
    [.023, .91], [.41, .91], [.432, .888], [.432, .754]]);
  if (rearSeat) {
    const seatZ = z + depth / 2 - setback / 2;
    const shelf = (batch, section) => {
      const g = casting(section.map(([h, inset]) => [h, 19.6 - 2 * inset,
        setback + .16 - 2 * inset, 0, -.08]), .105);
      const { position, uv } = g.attributes;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 7 + position.getX(i) / 1.4);
      batch.add(g, x, 0, seatZ);
    };
    shelf(dark, [[0, .11], [.10, .11], [.13, .06], [.38, .06]]);
    gardenCourse(fascia, x, seatZ - .08, 19.6, setback + .16, .15,
      [[.06, .13], [.044, .15], [.044, .31], [.06, .33]], [joints[0], []]);
    shelf(stone, [[.34, .065], [.36, 0], [.442, 0], [.46, .018]]);
    shadows.pad(x, 0, seatZ, 19.3, .59, 0, .48, .58);
  }
  return outline(.40).map(([u, v]) => [u, v - setback / 2]);
}

export class Terrace {
  stone = new Parts();
  rim = new Parts();
  apron = new Parts();
  fascia = new Parts();
  flowers = new Parts();
  seats = [];

  // Step the planting back to make a continuous seat wall. Even the
  // outside of the projecting cap stays inside the old planter box.
  bed(x, z, w, d, materials, benchSides = []) {
    const { dark, green, shrubs, shadows } = materials;
    const vertical = d > w, length = Math.max(w, d), depth = Math.min(w, d);
    const at = (u, v) => vertical ? [x + v, z + u] : [x + u, z + v];
    const grove = benchSides.length > 0;
    const span = (length - 3.6) / 3;
    const joints = gardenJoints(grove ? SEAT_PITCH : span, depth, grove, vertical);
    let inner;
    if (grove) {
      inner = groveWall(x, z, w, d, !benchSides.includes(1), joints, this, materials);
    } else {
      // Carry the fluted wall out to the ends of the planter. Recess
      // only the long faces behind the seat boards. The western bed
      // turns the same section through a right angle.
      const upperW = vertical ? w : w + 1.12, upperD = vertical ? d + 1.12 : d;
      const lip = vertical ? 0.94 : 1.03;
      shadows.pad(x, 0, z, w - 0.35, d - 0.35, 0, 1.38, 0.63);
      course(dark, x, z, w, d, 0.87, [[0.24, 0], [0.24, 0.12], [0.09, 0.12], [0.09, 0.38]]);
      gardenCourse(this.fascia, x, z, w, d, 0.87, [
        [0.09, 0.132], [0.067, 0.147], [0.067, 0.306], [0.09, 0.321],
      ], joints);
      gardenCourse(this.stone, x, z, w, d, 0.87, [
        [0.1, 0.33], [0, 0.35], [0, 0.44], [0.02, 0.46], [0.82, 0.46],
      ], joints);
      course(dark, x, z, upperW, upperD, 0.87, [
        [0.79, 0.455], [0.79, 0.52], [0.74, 0.52], [0.74, lip - 0.09],
      ]);
      const wall = gardenCourse(materials.planters, x, z, upperW, upperD, 0.87, [
        [0.755, 0.52], [0.695, 0.61], [0.695, lip - 0.165], [0.735, lip - 0.14],
      ], joints);
      fluteCourse(wall);
      gardenCourse(this.stone, x, z, upperW, upperD, 0.87, [
        [0.75, lip - 0.12], [0.65, lip - 0.1], [0.65, lip - 0.02],
        [0.67, lip], [0.95, lip], [0.97, lip - 0.02], [0.97, 0.77],
      ], joints);
      inner = corners(upperW, upperD, 0.87, 0.94);
      for (const end of [-1, 1]) {
        for (let j = -1; j <= 1; j++) {
          const [px, pz] = at(end * (length / 2 - 0.82 - 0.17 * Math.abs(j)), j * 0.35);
          tuft(this.flowers, px, 0.78, pz, j ? 0.48 : 0.65, px + pz, null);
        }
      }
    }
    const soil = new THREE.Shape(inner.map(([u, v]) => new THREE.Vector2(u, -v)));
    green.add(new THREE.ShapeGeometry(soil).rotateX(-Math.PI / 2), x, 0.78, z);

    // Three bays of timber slats between the stone ends. The low
    // planting follows the seating bays, behind the cap.
    for (const side of [-1, 1]) {
      if (benchSides.includes(side)) {
        // Clumps of strap leaves and flowers behind the breaks in the
        // bench backs. Leave both ends free for the fluted standards.
        for (let j = -2; j <= 2; j++) {
          for (let i = -2; i <= 2; i++) {
            const u = j * SEAT_PITCH / 2 + i * 0.385;
            const seed = u * 3.6 + z * 2.14 + side;
            const v = depth / 2 - .84 - 0.085 * Math.sin(seed);
            const size = 0.48 - 0.064 * Math.abs(i) + 0.032 * Math.cos(seed);
            const colour = Math.abs(i) === 2 ? null : flagColors[j % 2 ? 3 : 4];
            tuft(this.flowers, x + u, 0.78, z + side * v, size, seed, colour);
          }
        }
        continue;
      }
      const [sx, sz] = at(0, side * (depth / 2 - 0.346));
      this.seats.push({ x: sx, z: sz, turn: vertical ? Math.PI / 2 : 0, span });
      for (const gap of [-1.4, -0.5, 0, 0.5, 1.4]) {
        for (let i = -1; i <= 1; i++) {
          const [px, pz] = at(gap * span + i * 0.39, side * (depth / 2 - 1.01 - 0.04 * Math.abs(i)));
          const seed = px * 2.81 + pz * 3.52;
          tuft(this.flowers, px, 0.78, pz, 0.407 + 0.035 * Math.sin(seed), seed,
            i === side ? null : flagColors[i ? 3 : 4]);
        }
      }
    }

    // Overlapping lower and upper crowns soften the outline without
    // masking the stone rim or spreading into the walk.
    const rows = depth > 5 ? 3 : 1;
    const setback = grove && !benchSides.includes(1) ? GROVE_SEAT : 0;
    const n = Math.round((length - 2.5) / 1.15);
    for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
      const k = (1 + Math.sin(17 * i + row * 11 + x)) / 2;
      const u = ((i + 0.5) / n - 0.5) * (length - 2.45);
      const v = (row - (rows - 1) / 2) * (depth - setback - (grove ? 3.14 : 3.45)) / 2 - setback / 2;
      const [px, pz] = at(u, v);
      const h = 0.31 + k * 0.24 + (rows === 3 && row === 1 ? 0.2 : 0);
      const half = rows === 1 ? (depth - 2.48) / 2 : grove && row !== 1 ? .93 : 1.02;
      const end = grove && (i === 0 || i === n - 1);
      const crown = new THREE.IcosahedronGeometry(1, 2).scale(end ? 0.76 : 1.06, h, half);
      shrubs.add(crown, px, 0.86 + h * 0.33, pz, (vertical ? Math.PI / 2 : 0) + k * 0.31);
      // Offset the upper foliage to soften the outline along the seating.
      const side = i % 2 ? 1 : -1;
      const [sx, sz] = at(u + 0.34 * side, v - half * 0.36 * side);
      const lobe = new THREE.IcosahedronGeometry(1, 1).scale(0.56, h * 0.79, 0.53);
      shrubs.add(lobe, sx, 0.87 + h * 0.66, sz, k * Math.PI);
    }
  }

  build(group) {
    group.add(this.stone.mesh(terraceStone(), 'Terrace coping and treads'),
      this.rim.mesh(poolRim(), 'Reflecting pool coping'),
      this.apron.mesh(poolApron(), 'Pool terrace brickwork'),
      this.fascia.mesh(poolFascia(), 'Seat wall facing'),
      this.flowers.mesh(planterFinish(), 'Seat wall planting'), seatSlats(this.seats));
  }
}
