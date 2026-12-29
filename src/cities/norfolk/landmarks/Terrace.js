import * as THREE from 'three';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { plan } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { Flat } from '../geometry.js';
import { COPING_DEPTH, poolCoping } from './PlazaStone.js';
import { Parts } from './parts.js';
import { seatSlats } from './PlazaFittings.js';
import { tuft } from '../props/MonticelloPlanters.js';
import { terraceStone, poolFascia, poolRim, poolApron, PAVER, flagColors, planterFinish } from '../materials.js';

const SLAB = 1.55;
// The clay runs through the flag line. Meet the pool and garden joints
// on a single saw cut two courses clear of the pole centres.
export const FLAG_COUNT = 16, FLAG_SPACING = 2.65;
const FLAG_JOINT = 2 * PAVER;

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
function course(batch, x, z, w, d, cut, profile, courses) {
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
  batch.add(folded, x, 0, z);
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
export function inlet(x, z, turn, seams, shadows) {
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

// The two stair landings flank four clay panels above the exhibition
// doors. Cut the corners into the stone so the diagonal joints run
// from the clay to the same bearings as the parapet panels.
export function exhibitionApron({ brick, slabs, seams }, shadows, exhibition) {
  const { stairs, start, end, point, landing, bays, pitch } = exhibition;
  const at = (u, d) => point(u, -d);
  const border = 0.42, back = landing + border;
  const joint = (a, b, width = 0.018) => seams.ribbon([a, b], width, false);
  const rect = (l, r, a, b) => [at(l, a), at(r, a), at(r, b), at(l, b)];
  const left = stairs[0].t + stairs[0].width / 2, right = stairs[1].t - stairs[1].width / 2;
  const fields = [];
  for (let i = 0; i < bays; i++) {
    const a = start + i * pitch, b = a + pitch;
    const l = a + 0.105, r = b - 0.105, sill = 0.75, cut = 0.23;
    const field = [at(l + cut, sill), at(r - cut, sill), at(r, sill + cut),
      at(r, landing - cut), at(r - cut, landing), at(l + cut, landing),
      at(l, landing - cut), at(l, sill + cut)];
    fields.push(field);
    brick.shape(field);
    seams.ribbon([...field, field[0]], 0.024, false);
    for (const [u, v, sign] of [[a, l, 1], [b, r, -1]]) {
      joint(at(u, sill), at(v + sign * cut, sill));
      joint(at(u, landing), at(v + sign * cut, landing));
    }
    for (let j = 1; j < 4; j++) {
      const u = a + j * pitch / 4;
      joint(at(u, 0.22), at(u, sill), j === 2 ? 0.028 : 0.016);
    }
  }
  // Include the drain course in the outline so all four cutouts
  // sit strictly inside the stone when the apron is triangulated.
  slabs.shape(rect(left, right, 0, back), fields);
  const drain = (u, v) => at(u, landing + border / 2 + v);
  const [x, z] = point(start), [u, v] = point(end);
  const turn = Math.atan2(z - v, u - x);
  for (let i = 0; i <= bays; i++) {
    const t = start + i * pitch;
    joint(at(t, 0.22), drain(t, -0.14), 0.027);
    if (i < bays) drainBay(drain, t, pitch, 4, turn, seams, shadows, border / 2);
    else inlet(...drain(t, 0), turn, seams, shadows);
  }
  // Keep the slots inside the parapet run. Return the two outer
  // courses around the stairs, with mitres across the full corners.
  for (const { t, width } of stairs) {
    const sign = t < start ? -1 : 1;
    const inside = t - sign * width / 2, outside = t + sign * width / 2;
    const tip = outside + sign * border;
    slabs.shape([at(inside, landing), at(outside, landing), at(outside, 0),
      at(tip, 0), at(tip, back), at(inside, back)]);
    joint(at(outside, landing), at(tip, back), 0.026);
    // Match the two granite margins and the flag spacing of the
    // adjoining terrace flight in PlazaSteps.
    const margin = 0.24, clear = width - 2 * margin;
    const flags = Math.round(clear / 1.25);
    for (let i = 0; i <= flags; i++) {
      const u = inside + sign * (margin + i * clear / flags);
      joint(at(u, landing), at(u, back));
    }
    for (let i = 1; i < 3; i++) {
      const d = i * landing / 3;
      joint(at(outside, d), at(tip, d));
      joint(at(inside, d), at((sign < 0 ? start : end) - sign * 0.105, d));
    }
  }
}

// At the foot of the hall steps, leave a course of clay between the
// bottom riser and the slot. End the slot inside the two stair returns.
function hallDrain({ brick, slabs, seams }, shadows) {
  const x = 47.74, z = 62, pitch = SEAT_PITCH;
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

// The circular arena band meets the west facets of the first planter
// row. Cut both the pale stone and its joints at the same octagon.
// At each cut keep the outside piece and test the remainder on the
// next face. A short band segment can only meet one apron.
export function groveBand(flat, loop, wells) {
  const well = wells.find(([x, z]) => loop.some(([u, v]) =>
    Math.abs(u - x) <= apronRadius && Math.abs(v - z) <= apronRadius));
  if (!well) return flat.shape(loop);
  const [x, z] = well;
  const inset = apronRadius * Math.cos(Math.PI / 8);
  for (const slope of [0, 1, -1]) {
    const distance = ([u, v]) => x - u + slope * (v - z) - inset * Math.hypot(1, slope);
    const outside = [], inside = [];
    let a = loop.at(-1), da = distance(a);
    for (const b of loop) {
      const db = distance(b);
      if ((da > 0) !== (db > 0)) {
        const t = da / (da - db);
        const cut = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        outside.push(cut);
        inside.push(cut);
      }
      (db > 0 ? outside : inside).push(b);
      a = b;
      da = db;
    }
    if (outside.length >= 3) flat.shape(outside);
    if (inside.length < 3) break;
    loop = inside;
  }
}

// Two sawn stones per face. The eight mitres continue through the
// clay to the round planter foot. Keep the original octagon footprint.
export function grovePaving({ brick, slabs, seams }, shadows, x, z) {
  const point = (i, r) => {
    const a = (i + 0.5) * Math.PI / 4;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  };
  const ring = r => Array.from({ length: 8 }, (_, i) => point(i, r));
  const outer = ring(apronRadius), inner = ring(2.04);
  brick.shape(outer);
  slabs.shape(outer, [inner]);
  for (const ring of [inner, outer]) seams.ribbon([...ring, ring[0]], 0.018, false);
  for (let i = 0; i < 8; i++) {
    seams.ribbon([point(i, 1.54), outer[i]], 0.02, false);
    const face = r => point(i + 0.5, r * Math.cos(Math.PI / 8));
    seams.ribbon([face(2.04), face(apronRadius)], 0.014, false);
  }
  // A tight ambient edge under the shoe fades into the canopy shade.
  shadows.disc(x, 0, z, 1.54, 0.24, 0.64, 32, 0.006);
  shadows.disc(x, 0, z, 1.63, 1.76, 0.43, 20);
}

const groveAxis = (-44 - 35) / 2;

// Stitch the flat sides of neighbouring octagons together in clay.
// Stop at missing wells so the diagonal edge and open aisles survive.
export function groveCourses(paving, wells, arena, exhibition, shadows) {
  const { brick, seams } = paving;
  const inset = apronRadius * Math.cos(Math.PI / 8);
  const inlets = new Set();
  for (const [x, z] of wells) {
    const link = (dx, dz, end) => {
      const at = (t, d) => [x + dx * t - dz * d, z + dz * t + dx * d];
      brick.ribbon([at(inset, 0), at(end, 0)], 0.46, false);
      for (const d of [-0.23, 0.23]) seams.ribbon([at(inset, d), at(end, d)], 0.018, false);
    };
    // Terminate the clay at the inlet even where the opposite well
    // is missing. Only the upper row skips its forward connection.
    if (arena && Math.abs(z - groveAxis) === 4.5) {
      inlets.add(x);
      link(0, Math.sign(groveAxis - z), 4.5 - SURROUND);
    }
    if (wells.some(([u, v]) => u === x + 8 && v === z)) link(1, 0, 8 - inset);
    if (arena && z + 4.5 === groveAxis) continue;
    if (wells.some(([u, v]) => u === x && v === z + 9)) link(0, 1, 9 - inset);
  }
  if (arena) groveAisle(paving, arena, exhibition, shadows, [...inlets].sort((a, b) => a - b));
}

// Fit the channel between the arena arc and the oblique inner face
// of the retaining wall. Cut the two end flags to their own bearings.
function groveAisle(paving, { centre, reach }, exhibition, shadows, inlets) {
  const { brick, slabs, seams } = paving;
  const radius = reach + 2.42;
  const z = groveAxis;
  const arc = d => [centre.x + Math.sqrt(radius ** 2 - (z + d - centre.z) ** 2), z + d];
  const [x0, z0] = exhibition.point(0, -0.21), [x1, z1] = exhibition.point(1, -0.21);
  const wall = d => [x0 + (z + d - z0) * (x1 - x0) / (z1 - z0), z + d];
  const cut = x => d => [x, z + d];
  const run = (a, b, count) => {
    const band = half => [a(-half), b(-half), b(half), a(half)];
    brick.shape(band(0.38));
    slabs.shape(band(0.16));
    const start = a(0)[0], length = b(0)[0] - start;
    for (let i = 1; i < count; i++) {
      const at = cut(start + i * length / count);
      seams.ribbon([at(-0.16), at(0.16)], 0.016, false);
    }
    seams.ribbon([a(0), b(0)], 0.034, false);
    shadows.pad(start + length / 2, 0, z, length, 0.034, 0, 0.055, 0.35);
  };
  let previous = arc;
  for (const x of inlets) {
    run(previous, cut(x - SURROUND), previous === arc ? 1 : 6);
    inletSurround(x, z, paving, shadows);
    for (const side of [-1, 1]) {
      const edge = cut(x + side * SURROUND);
      seams.ribbon([edge(-0.26), edge(0.26)], 0.018, false);
      seams.ribbon([[x + side * 0.146, z], edge(0)], 0.034, false);
    }
    previous = cut(x + SURROUND);
  }
  run(previous, wall, 3);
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
    const joint = [[x + t, flagsZ - FLAG_JOINT], at(t, -0.19)];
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

// Keep the terrace divisions and the gutter inlets on the same grid.
const drainBays = half => Math.round(2 * half / (4 * SLAB));

// Flush slot drain in the stone edging. Each run owns its first corner,
// so neither the grilles nor their contact shadows double up at a turn.
function poolDrain(x, z, a, b, slabs, seams, shadows) {
  for (let side = 0; side < 4; side++) {
    const turn = -side * Math.PI / 2;
    const c = Math.cos(turn), s = Math.sin(turn);
    const half = side % 2 ? b : a, radius = side % 2 ? a : b;
    const at = (u, v) => [x + c * u + s * (v - radius), z - s * u + c * (v - radius)];
    slabs.ribbon([at(-half - 0.19, 0), at(half - 0.19, 0)], 0.38, false);
    // Four slabs between inlets. Divide the full side into equal bays
    // so the short and long runs both meet a full square at the corner.
    const bays = drainBays(half), bay = 2 * half / bays;
    for (let i = 0; i < bays; i++) {
      const u = i * bay - half;
      if (i) seams.ribbon([at(u, 0.19), at(u, 0.59)], 0.023, false);
      drainBay(at, u, bay, 4, turn, seams, shadows);
    }
  }
}

// Fan the landing joints from the three aisles to the podium lights.
// Cut each band across its own axis where the two bearings differ.
export const podiumLights = [[-64.7, 48.6], [-59.6, 71.8]];

function upperLanding(brick, slabs, seams) {
  const [bottom, top] = plan.paths.find(p => p.id === 400696224).pts;
  const stair = edgeFrame(top, bottom);
  const lamps = edgeFrame(...podiumLights);
  const span = lamps.length;
  const direction = (a, b) => new THREE.Vector2(...b).sub(new THREE.Vector2(...a)).normalize();
  const axis = direction(...podiumLights), corner = 0.54;
  const start = i => stair.point(-0.24, (i - 2) * 5);
  const end = i => lamps.point(i * span / 4);
  // Continue the plaza bond through the landing. Only the outside
  // cheeks are stone. The two handrail lines pick up darker clay
  // courses that finish flush against the skew transverse joint.
  for (const i of [1, 3]) {
    const run = edgeFrame(start(i), end(i));
    const fan = direction(start(i), end(i));
    const cut = offset => run.point(run.length - (PAVER + offset * fan.dot(axis)) / fan.cross(axis), offset);
    brick.shape([run.point(0, -PAVER), run.point(0, PAVER), cut(PAVER), cut(-PAVER)]);
    seams.ribbon([start(i), end(i)], 0.018, false);
  }
  brick.ribbon(podiumLights, 2 * PAVER, false);
  seams.ribbon([lamps.point(1), lamps.point(span - 1)], 0.022, false);
  for (const i of [0, 4]) {
    const run = edgeFrame(start(i), end(i));
    slabs.ribbon([start(i), end(i)], 0.84, false);
    // Stop each longitudinal joint at the actual octagon face.
    const fan = direction(start(i), end(i));
    const u = Math.abs(fan.dot(axis)), v = Math.abs(fan.cross(axis));
    const length = run.length - 1 / Math.max(u, v, (u + v) / (1 + corner));
    seams.ribbon([start(i), run.point(length)], 0.023, false);
    const count = Math.round(length / SLAB);
    for (let j = 1; j < count; j++) {
      const t = length * j / count;
      seams.ribbon([run.point(t, -0.42), run.point(t, 0.42)], 0.015, false);
    }
  }
  for (const x of [0, span]) {
    // Eight mitred stones around a continuous socket and sealant ring.
    const ring = r => [[-1, -corner], [-corner, -1], [corner, -1], [1, -corner],
      [1, corner], [corner, 1], [-corner, 1], [-1, corner]].map(([u, v]) => lamps.point(x + u * r, v * r));
    const edge = ring(1), socket = ring(0.52);
    slabs.shape(edge);
    seams.ribbon([...edge, edge[0]], 0.033, false);
    seams.ribbon([...socket, socket[0]], 0.021, false);
    for (let i = 0; i < 8; i++) seams.ribbon([edge[i], socket[i]], 0.014, false);
    seams.disc(...lamps.point(x), 0.444, 24);
  }
}

// Clip the corners like the seat aprons. The four mitres run from
// the iron frame to the centres of the clipped faces.
const SURROUND = 0.46;
function inletSurround(x, z, { brick, slabs, seams }, shadows) {
  const octagon = (r, cut) => corners(r * 2, r * 2, cut, 0).map(([u, v]) => [x + u, z + v]);
  brick.shape(octagon(SURROUND + 0.11, 0.265));
  slabs.shape(octagon(SURROUND, 0.20));
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    const at = r => [x + dx * r, z + dz * r];
    seams.ribbon([at(0.14), at(SURROUND - 0.10)], 0.016, false);
  }
  inlet(x, z, -Math.PI / 2, seams, shadows);
}

// Divide a stone border into whole flags between grilles. Square the
// cross cuts to the run, including the slight splay beside the pool.
function flagRun({ slabs, seams }, start, end, width) {
  const { point, length } = edgeFrame(start, end);
  const count = Math.round(length / SLAB);
  slabs.ribbon([start, end], width, false);
  for (let i = 0; i <= count; i++) {
    const t = length * i / count;
    seams.ribbon([point(t, -width / 2), point(t, width / 2)], 0.016, false);
  }
}

// Continue the paired seat dividers through the hall walk. Cut the
// stone to fit each bay, leaving a full surround at every cross joint.
function aisleCourse(x, rows, paving, shadows) {
  const run = (start, end) => {
    const strip = [[x, start], [x, end]];
    paving.brick.ribbon(strip, 0.44, false);
    flagRun(paving, strip[0], strip[1], 0.18);
    paving.seams.ribbon(strip, 0.024, false);
  };
  let start = 52.14;
  for (const z of rows) {
    run(start, z - SURROUND);
    start = z + SURROUND;
    inletSurround(x, z, paving, shadows);
  }
  run(start, 80.86);
}

// Fan the seven bays of the pool gutter out to alternate cuts in the
// curved arena band. Keep the open cross walk in clay. Only the two
// borders of the central approach carry sawn stone and a slot drain.
function poolForecourt(x, edge, half, arenaPoint, paving, shadows) {
  const { brick, seams } = paving;
  const bays = drainBays(half);
  let previous;
  for (let i = 0; i <= bays; i++) {
    const cut = 2 * i - bays, centre = Math.abs(cut) === 1;
    // The south axis is a quarter turn around the 144-stone ring.
    // Stop the clay at the aggregate and carry the stone across it.
    const start = arenaPoint(36 - cut, 2.42);
    const border = arenaPoint(36 - cut, 2.49);
    const end = [x + half * cut / bays, edge];
    const { point, length } = edgeFrame(start, end);
    const mid = point(length / 2);
    // Halfway across, carry the shallower arc through the side panels.
    // End each cross joint against the clipped stones of the two inlets.
    if (previous) {
      const cross = edgeFrame(previous.mid, mid);
      const strip = [cross.point(previous.clear), cross.point(cross.length - (centre ? SURROUND : 0))];
      brick.ribbon(strip, PAVER, false);
      seams.ribbon(strip, 0.024, false);
    }
    previous = { mid, clear: centre ? SURROUND : 0 };
    brick.ribbon([border, end], centre ? 0.74 : PAVER, false);
    if (!centre) {
      seams.ribbon([start, end], 0.027, false);
      continue;
    }

    // Stop the flags at the surrounds, but keep the slots open right
    // up to the iron frames, including the last one in the pool gutter.
    inletSurround(...mid, paving, shadows);
    flagRun(paving, start, point(length / 2 - SURROUND), 0.34);
    flagRun(paving, point(length / 2 + SURROUND), end, 0.34);
    seams.ribbon([start, point(length / 2 - 0.14)], 0.036, false);
    seams.ribbon([point(length / 2 + 0.14), point(length + 0.19 - 0.14)], 0.036, false);
  }
}

// The broad clay field is laid in panels. Set the movement joints
// out from the pool gutters and meet the seat bays at the hall. Keep
// the banding flush so the promenade has no raised edges to catch on.
function terraceFields(x, z, a, b, flagsZ, paving, shadows) {
  const { brick, seams } = paving;
  const line = (p, q) => {
    brick.ribbon([p, q], 0.22, false);
    seams.ribbon([p, q], 0.027, false);
  };
  const west = x - a - 0.19, east = x + a + 0.19;
  const north = z - b - 0.19, south = z + b + 0.19;
  const aisles = [32 - SEAT_PITCH / 2, 32 + SEAT_PITCH / 2];
  const rows = [];
  // Leave a full metre of clay clear of the southern light's stone
  // surround. Only carry rows between the sockets out to the fan.
  const [[x0, z0], [x1, z1]] = podiumLights;
  const returnX = x1 + 2;
  for (let i = 0; i <= 5; i++) {
    const t = north + (south - north) * i / 5;
    const start = t > z0 + 1 && t < z1 - 1 ? x0 + (x1 - x0) * (t - z0) / (z1 - z0) : returnX;
    line([start, t], [west, t]);
    if (i < 2) {
      line([east, t], [20, t]);
      continue;
    }
    rows.push(t);
    let from = east;
    for (const u of aisles) {
      line([from, t], [u - SURROUND, t]);
      from = u + SURROUND;
    }
    line([from, t], [47.33, t]);
  }
  for (const u of [returnX, (west + returnX) / 2, (east + 20) / 2, 20]) line([u, north], [u, south]);
  for (const u of aisles) aisleCourse(u, rows, paving, shadows);
  // Return the short panels to the movement joint on the pool side.
  const joint = flagsZ - FLAG_JOINT;
  seams.ribbon([[west, joint], [east, joint]], 0.017, false);
  for (let i = 0; i <= 7; i++) {
    const u = west + (east - west) * i / 7;
    line([u, south], [u, joint]);
  }
}

export function terracePaving(x, z, w, d, flagsZ, shadows, arenaPoint) {
  const brick = new Flat(), slabs = new Flat(), seams = new Flat();
  const paving = { brick, slabs, seams };
  const rect = extra => {
    const a = w / 2 + extra, b = d / 2 + extra;
    return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
  };
  const apron = POOL_APRON + 0.59;
  brick.shape(rect(apron), [rect(POOL_APRON - 0.03)]);
  terraceFields(x, z, w / 2 + apron, d / 2 + apron, flagsZ, paving, shadows);
  poolDrain(x, z, w / 2 + apron, d / 2 + apron, slabs, seams, shadows);
  if (arenaPoint) poolForecourt(x, z - d / 2 - apron - 0.19, w / 2 + apron, arenaPoint, paving, shadows);
  upperLanding(brick, slabs, seams);
  hallDrain(paving, shadows);
  return paving;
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
  bed(x, z, w, d, { dark, green, shrubs, shadows }, benchSides = []) {
    const vertical = d > w, length = Math.max(w, d), depth = Math.min(w, d);
    const at = (u, v) => vertical ? [x + v, z + u] : [x + u, z + v];
    const grove = benchSides.length > 0;
    const span = (length - 3.6) / 3;
    const joints = gardenJoints(grove ? SEAT_PITCH : span, depth, grove, vertical);
    const wrap = (batch, section) => {
      if (batch === dark) course(batch, x, z, w, d, 0.87, section);
      else gardenCourse(batch, x, z, w, d, 0.87, section, joints);
    };
    shadows.pad(x, 0, z, w - 0.35, d - 0.35, 0, 1.38, 0.63);
    // Return the pool's exposed aggregate around the seat walls,
    // with shadow gaps under the seat and behind the boards.
    wrap(dark, [[0.24, 0], [0.24, 0.12], [0.09, 0.12], [0.09, 0.38]]);
    wrap(this.fascia, [[0.09, 0.132], [0.067, 0.147], [0.067, 0.306], [0.09, 0.321]]);
    wrap(this.stone, [[0.1, 0.33], [0, 0.35], [0, 0.44], [0.02, 0.46], [0.82, 0.46]]);
    wrap(dark, [[0.77, 0.46], [0.77, 0.53], [0.71, 0.53], [0.71, 0.85]]);
    wrap(this.fascia, [[0.71, 0.546], [0.688, 0.56], [0.688, 0.746], [0.71, 0.76]]);
    wrap(this.stone, [[0.74, 0.78], [0.65, 0.8], [0.65, 0.89], [0.67, 0.91],
      [0.95, 0.91], [0.97, 0.89], [0.97, 0.77]]);
    // Clip the soil to the inner mitres, including the narrow flag beds.
    const soil = new THREE.Shape(corners(w, d, 0.87, 0.94).map(([u, v]) => new THREE.Vector2(u, -v)));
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
            const v = depth / 2 - 1.16 - 0.085 * Math.sin(seed);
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
    const n = Math.round((length - 2.5) / 1.15);
    for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
      const k = (1 + Math.sin(17 * i + row * 11 + x)) / 2;
      const u = ((i + 0.5) / n - 0.5) * (length - 2.45);
      const v = (row - (rows - 1) / 2) * (depth - (grove ? 3.98 : 3.45)) / 2;
      const [px, pz] = at(u, v);
      const h = 0.31 + k * 0.24 + (rows === 3 && row === 1 ? 0.2 : 0);
      const half = rows === 1 ? (depth - 2.48) / 2 : grove && row !== 1 ? 0.79 : 1.02;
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
