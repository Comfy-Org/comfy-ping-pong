import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { PAVER, hedge, FRONTAGE, leafTints } from '../materials.js';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { strips } from '../plan.js';
import { Parts, casting } from './parts.js';
import { corners, course as terraceCourse, fluteCourse, gardenCourse } from './Terrace.js';

// Fold a single profile over the tread, bevel and recessed riser.
// At the hall the same section turns around both ends. The width
// shrinks with depth so the mitres meet even under the overhang.
export function stairSlab(back, end, level, y, rise, width, returns = false, jointPitch = 1.25) {
  const section = [
    [back, level, 0],
    [end - 0.014, level, 0.59], [end, level - 0.014, 0.63],
    [end, y - 0.052, 0.72], [end - 0.024, y - 0.062, 0.76],
    [end - 0.024, y - rise, 1],
  ];
  const positions = [], uv = [];
  const face = (a, b, c, d) => {
    // At the top step both returns end in a single point.
    const vertices = a === b ? [b, c, d] : [a, c, b, b, c, d];
    for (const [x, h, z, u, v] of vertices) {
      positions.push(x, h, z);
      uv.push(u, 1 - v);
    }
  };
  const tiles = Math.round(width / jointPitch);
  const courses = section.map(([z, h, v]) => {
    const half = width / 2 + (returns ? z - end : 0);
    // On a returning stair the front is a trapezoid. Measure from
    // the centreline so the cuts stay square all the way down the
    // flight, including the narrower back edge of each tread.
    if (returns) return [[-half, h, z, -half / jointPitch, v], [half, h, z, half / jointPitch, v]];
    return [[-half, h, z, 0, v], [half, h, z, tiles, v]];
  });
  for (let i = 1; i < courses.length; i++) {
    const [a, b] = courses[i - 1], [c, d] = courses[i];
    face(a, b, c, d);
    if (!returns) continue;
    const side = ([x, h, z, , v]) => [x, h, z, Math.sign(x) * z / jointPitch, v];
    const root = ([x, h, , , v]) => [x, h, 0, 0, v];
    const left = side(a), right = side(b);
    face(a[2] ? root(a) : left, left, root(c), side(c));
    face(right, b[2] ? root(b) : right, side(d), root(d));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Align the slab grid with the steps. The long joints continue across
// every change in level and the expansion bands take the rail sockets.
export function stoneLanding(f, flags, back, front, level, width = f.width, axis = 0) {
  const depth = front - back, pitch = f.grand ? 2.5 : 1.25;
  const g = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, Math.max(1, Math.round(width / pitch)) * 0.5 * uv.getX(i),
      Math.max(1, Math.round(depth / 1.25)) * 0.5 * uv.getY(i));
  }
  const [x, z] = f.at((front + back) / 2, axis);
  flags.add(g, x, level, z, f.turn);
}

// Continue the granite rail beds over the nosings, through the level
// terraces and down to the last riser. Cut the pale flags to whole
// courses in each aisle, with the same joints as the folded treads.
function railAxis(f) {
  return f.charlotte ? 5.18 : f.width / 4;
}

// Set out the sills on the same joints as the treads and rail beds.
function aisleCuts(f, half) {
  const rail = railAxis(f);
  if (f.charlotte) return [-half, -rail, rail, half];
  const bed = 0.18;
  return f.corner ? [-half, -bed, bed, half]
    : [-half, -rail - bed, -rail + bed, rail - bed, rail + bed, half];
}

// Where the plaza brick continues onto a landing, frame the field
// with limestone margins and a recessed joint against the clay.
export function tier(f, parts, back, front, level, width, axis) {
  const inset = 0.42, joint = 0.055;
  const outline = d => {
    const l = axis - width / 2 + d, r = axis + width / 2 - d;
    const top = back + d;
    return [f.at(top, l), f.at(top, r), f.at(front - d, r), f.at(front - d, l)];
  };
  const rim = outline(inset), field = outline(inset + joint);
  // Use the plaza's world grid across all three aisles. Cut out the
  // centre of the stone frame so there are no coplanar overlays.
  parts.brick.add(new Flat().shape(field).geometry(16 * PAVER), 0, level, 0);
  parts.trim.add(new Flat().shape(rim, [field]).geometry(), 0, level, 0);
  stoneLanding(f, parts.flags, back, back + inset, level, width, axis);
  stoneLanding(f, parts.flags, front - inset, front, level, width, axis);
  for (const side of [-1, 1]) {
    stoneLanding(f, parts.flags, back + inset, front - inset, level, inset, axis + side * (width - inset) / 2);
  }
}

// Carry the plaza grid out to the stair. Broad transverse headers
// mark the changes of grade, with no perimeter frames between aisles.
function clayLanding(f, parts, back, front, level, width, axis) {
  const header = front - 0.29, joint = header - 0.05;
  const heel = back < 0 ? back : back + 0.24;
  const left = axis - width / 2, right = axis + width / 2;
  const clay = [f.at(heel, left), f.at(heel, right), f.at(joint, right), f.at(joint, left)];
  parts.brick.add(new Flat().shape(clay).geometry(16 * PAVER), 0, level, 0);
  if (heel > back) stoneLanding(f, parts.flags, back, heel, level, width, axis);
  stoneLanding(f, parts.trim, joint, header, level, width, axis);
  stoneLanding(f, parts.flags, header, front, level, width, axis);
}

// One recessed joint and two bevels per slab. Use the same cuts on
// the stair head, each tread and the exposed face below the nose.
function slabCut(i, count, span) {
  return Math.round(i / 3) / count + [0, 0.017, -0.017][i % 3] / span;
}

// Set a full stone header across each Charlotte stair head with
// the movement joints returning along the dividers.
function stairCourt(f, { flags, trim }, back, front, level, width, axis) {
  const heel = back + 0.38, nose = front - 0.48;
  const files = Math.round(width / 1.25);
  const course = (a, b) => {
    const depth = b - a, rows = Math.max(1, Math.round(depth / 1.25));
    const g = new THREE.PlaneGeometry(width, depth, files * 3, rows * 3);
    const { position, uv } = g.attributes;
    for (let j = 0; j <= rows * 3; j++) for (let i = 0; i <= files * 3; i++) {
      const u = slabCut(i, files, width), v = slabCut(j, rows, depth);
      const k = j * (files * 3 + 1) + i;
      const joint = i % 3 === 0 || j % 3 === 0;
      position.setXYZ(k, (u - 0.5) * width, joint ? -0.005 : 0, (v - 0.5) * depth);
      uv.setXY(k, files * 0.5 * u, rows * 0.5 * (1 - v));
    }
    const surface = g.toNonIndexed();
    surface.computeVertexNormals();
    const [x, z] = f.at((a + b) / 2, axis);
    flags.add(surface, x, level, z, f.turn);
  };
  course(back, heel);
  stoneLanding(f, trim, heel, heel + 0.036, level, width, axis);
  course(heel + 0.036, nose - 0.036);
  stoneLanding(f, trim, nose - 0.036, nose, level, width, axis);
  course(nose, front);
}

// The Charlotte steps read as one bank of stone under the two open
// bronze rails. Carry each joint over the nose and into the riser.
// A shallow V between units catches the light even along the street.
function charlotteRun(f, parts, back, front, end, level, y, rise) {
  const edges = aisleCuts(f, f.width / 2);
  const profile = [
    [front, level, 0], [end - 0.012, level, 0.59],
    [end, level - 0.012, 0.63], [end, y - 0.036, 0.72],
    [end - 0.024, y - 0.052, 0.76], [end - 0.024, y - rise, 1],
  ];
  for (let i = 1; i < edges.length; i++) {
    const l = edges[i - 1], width = edges[i] - l;
    const files = Math.round(width / 1.25);
    const slab = new THREE.PlaneGeometry(width, 1, files * 3, profile.length - 1);
    const { position, uv } = slab.attributes;
    for (let j = 0; j < profile.length; j++) {
      const [t, h, v] = profile[j];
      for (let k = 0; k <= files * 3; k++) {
        const idx = j * (files * 3 + 1) + k;
        const u = slabCut(k, files, width);
        const joint = k % 3 === 0;
        position.setXYZ(idx, l + u * width, h - (joint && (j < 3 || j === profile.length - 1) ? 0.005 : 0),
          t - (joint && j >= 2 && j < profile.length - 1 ? 0.007 : 0));
        uv.setXY(idx, u * files, 1 - v);
      }
    }
    const stone = slab.toNonIndexed();
    stone.computeVertexNormals();
    parts.stair.add(stone, f.top[0], 0, f.top[1], f.turn);
    if (front > back) stairCourt(f, parts, back, front, level, width, l + width / 2);
  }
}

export function entranceStep(f, parts, back, front, end, level, y, rise, onTerrace) {
  if (f.charlotte) return charlotteRun(f, parts, back, front, end, level, y, rise);
  // At Bute the stone spans all three aisles. Align the centre joint
  // and both rows of bronze sockets through the flights and landings.
  if (f.grand) {
    const slab = stairSlab(front, end, level, y, rise, f.width, false, 2.5);
    parts.stair.add(slab, f.top[0], 0, f.top[1], f.turn);
    if (front > back) stoneLanding(f, parts.flags, back, front, level);
    return;
  }
  // Keep the pale flights and dark rail beds continuous across the
  // stair. Return the plaza clay between the beds on the long flats.
  // At the north and east stairs the granite follows the outer cheeks instead of
  // an interior rail. Keep the rest level and carry brick over the head.
  const half = f.width / 2;
  const outerBeds = onTerrace || f.north;
  const cuts = outerBeds ? [-half, -half + 0.24, half - 0.24, half]
    : aisleCuts(f, half);
  for (let i = 1; i < cuts.length; i++) {
    const width = cuts[i] - cuts[i - 1], axis = cuts[i] - width / 2;
    const granite = i % 2 === (outerBeds ? 1 : 0);
    const [x, z] = f.at(0, axis);
    const slab = stairSlab(front, end, level, y, rise, width);
    (granite ? parts.trim : parts.stair).add(slab, x, 0, z, f.turn);
    if (front <= back) continue;
    if (f.north && !granite) clayLanding(f, parts, back, front, level, width, axis);
    else if ((f.corner || (onTerrace && y === 0)) && !granite) tier(f, parts, back, front, level, width, axis);
    else stoneLanding(f, granite ? parts.trim : parts.flags, back, front, level, width, axis);
  }
}

const wingWidth = 2.54, wingInset = 0.42;

// Cut one last course against the actual walk. Its edge changes bearing
// partway across the stair, particularly at Bute. Work in stair coordinates
// so each side joint runs square from the riser to the clay border.
export function footCourse(f, walk, flags, street) {
  const bank = (f.grand ? walk.pts.slice(5, 10) : walk.pts.slice(14, 22)).map(([x, z]) => {
    const dx = x - f.top[0], dz = z - f.top[1];
    return [dx * f.v - dz * f.u, dx * f.u + dz * f.v];
  });
  const width = f.width + 0.88;
  // Return the paving under both planting wings, with the change
  // in depth at the outside face of each cheek. Keep the walk flush.
  const course = (span, axis, files, start) => {
    const field = new THREE.PlaneGeometry(span, 1, files).rotateX(-Math.PI / 2).translate(axis, 0, 0);
    const { position, uv } = field.attributes;
    for (let i = 0; i <= files; i++) {
      const x = position.getX(i);
      const j = bank.findIndex(([u]) => u > x);
      const [a, h] = bank[j - 1], [b, k] = bank[j];
      const slope = (k - h) / (b - a);
      const edge = h + (x - a) * slope - walk.width / 2 * Math.hypot(1, slope);
      position.setZ(i, start);
      position.setZ(i + files + 1, edge);
      uv.setXY(i, i / 2, 0.5);
      uv.setXY(i + files + 1, i / 2, 0);
    }
    flags.add(field, f.top[0], street + 0.004, f.top[1], f.turn);
  };
  if (f.grand) {
    course(f.width, 0, 8, f.end - 0.024);
    for (const side of [-1, 1]) {
      course(0.44, side * (f.width / 2 + 0.22), 1, f.end);
      course(wingWidth, side * (width + wingWidth) / 2, 2, f.end - wingInset);
    }
    return;
  }
  const cuts = aisleCuts(f, width / 2);
  for (let i = 1; i < cuts.length; i++) {
    const span = cuts[i] - cuts[i - 1];
    course(span, cuts[i] - span / 2, Math.max(1, Math.round(span / 1.25)), f.end - 0.024);
  }
}

function barrier(f, colliders, name, a, b, offset, half) {
  const ring = [f.at(a, offset - half), f.at(b, offset - half), f.at(b, offset + half), f.at(a, offset + half)];
  colliders.push(...strips(ring, { step: 0.22, name }));
}

// Two long bronze dividers frame the central ten-metre approach.
// Interpolate the rail through the nosings and support it on the
// actual stepped surface, including the final drop to street level.
function divider(f, offset, { rails, trim }, shadows, colliders) {
  const inset = f.charlotte ? 0.11 : 0.33;
  const channels = f.grand || f.charlotte;
  const profile = f.profile.map(([t, y]) => [Math.max(inset, Math.min(f.end - inset, t)), y]);
  if (f.grand) {
    // Finish with a level grip over the lowest socket. Start the rake
    // back on the landing to retain the pitch of the two upper runs.
    const [end, low] = profile.at(-1);
    profile.at(-2)[0] -= f.run + inset;
    profile.splice(-1, 0, [end - f.run, low]);
  }
  if (f.charlotte) {
    // Keep the top grip level over the landing. Start the rake half
    // a tread before the first drop and finish over the final socket.
    profile[1][0] -= f.run / 2;
    profile.splice(-1, 0, [f.end - f.run, profile.at(-1)[1]]);
  }
  barrier(f, colliders, 'rail', inset, f.end - inset, offset, f.charlotte ? 0.17 : 0.1);
  for (let i = 1; i < profile.length; i++) {
    const [a, y0] = profile[i - 1], [b, y1] = profile[i];
    const len = b - a, slope = (y1 - y0) / len;
    const [x, z] = f.at((a + b) / 2, offset);
    const h = (y0 + y1) / 2;
    const beam = (batch, width, bottom, top) => {
      const section = y => [h + y, width, len, 0, 0, slope];
      batch.add(casting([section(bottom), section(top)], 0.008), x, 0, z, f.turn);
    };
    const n = Math.ceil(len / (f.charlotte ? 1.5 : 1.84));
    if (channels) {
      // Deep paired bronze channels with a recessed centre. Carry both
      // lips through each pitch break and close the ends over the posts.
      beam(rails, 0.2, 0.72, 0.82);
      beam(trim, 0.18, 0.82, 0.86);
      for (const side of [-1, 1]) {
        const dx = side * 0.072;
        rails.add(casting([
          [0.81, 0.056, len, dx, 0, slope], [0.942, 0.056, len, dx, 0, slope],
          [0.958, 0.04, len, dx, 0, slope],
        ], 0.006), x, h, z, f.turn);
      }
      if (i === 1 || i === profile.length - 1) {
        const t = i === 1 ? a + 0.05 : b - 0.05;
        const [u, v] = f.at(t, offset);
        rails.add(casting([[0.85, 0.09, 0.1, 0, 0, slope], [0.946, 0.09, 0.1, 0, 0, slope]], 0.005),
          u, y0 + slope * (t - a), v, f.turn);
      }
    } else {
      beam(trim, 0.15, 0.77, 0.94);
      beam(rails, 0.175, 0.94, 1.005);
      beam(rails, 0.163, 0.79, 0.85);
    }
    // One terminal post carries both the last slope and the short grip.
    if (f.grand && i === profile.length - 2) continue;
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      // Set sockets back from the nosing so their whole base bears on stone.
      if (f.charlotte && j === n && (i === profile.length - 2 || (i === 1 && len < 0.6))) continue;
      const axis = a + j * len / n;
      const station = f.grand ? Math.max(inset + 0.11, Math.min(f.end - f.run - 0.11, axis)) : axis;
      const step = f.steps.find(s => station <= s.end);
      const t = Math.min(step.end - 0.105, Math.max(step.start + 0.105, station));
      const [px, pz] = f.at(t, offset);
      const head = channels ? 0.78 : 0.8;
      rails.box(0.079, y0 + slope * (t - a) + head - step.y, 0.087, px, step.y, pz, f.turn);
      trim.box(0.18, 0.04, 0.18, px, step.y, pz, f.turn);
      shadows.disc(px, step.y, pz, 0.09, 0.23, 0.54);
    }
  }
  for (const { start, end, y } of f.steps) {
    const a = Math.max(inset, start), b = Math.min(end, f.end - inset);
    if (b <= a) continue;
    const [x, z] = f.at((a + b) / 2, offset);
    shadows.pad(x, y, z, 0.12, b - a, f.turn, 0.25, 0.28);
  }
}

// The Monticello stair cuts between long fluted retaining walls. The
// coping falls in one shallow line across all three flights. Keep the
// ends of the inner wall in the original cheek strip beyond the bed.
function wing(f, side, { trim, walls, cap, garden, shrubs }, colliders, shadows, street) {
  const cheek = 0.44, width = wingWidth + cheek;
  const inside = f.width / 2, axis = side * (inside + width / 2);
  const first = 0.36, last = f.end - wingInset, length = last - first;
  barrier(f, colliders, 'planter', first, last, side * (inside + cheek + wingWidth / 2), wingWidth / 2);
  const slope = -0.58 / length, rim = t => 0.48 + slope * (t - first);
  const [x, z] = f.at(first + length / 2, axis);
  shadows.pad(x, street, z, width, length, f.turn, 0.54, 0.48);
  // A continuous dark backing closes the panel joints and forms
  // the setback under the precast cap and above the granite foot.
  trim.add(casting([
    [street, width - 0.12, length - 0.04, 0, 0],
    [rim(first + length / 2) - 0.17, width - 0.12, length - 0.04, 0, 0, slope],
  ], 0.018), x, 0, z, f.turn);
  // Shade the inner reveal where the tread ends meet the fluting.
  for (const { start, end, y } of f.steps) {
    const [u, v] = f.at((start + end) / 2, side * inside);
    shadows.pad(u, y, v, 0.09, end - start, f.turn, 0.29, 0.43);
  }
  const panel = (t, offset, w, d) => {
    const [u, v] = f.at(t, offset);
    const face = casting([
      [street + 0.1, w, d - 0.024, 0, 0],
      [rim(t) - 0.225, w, d - 0.024, 0, 0, slope],
    ], 0.012);
    // Turn the formwork around the exposed street end. Project each
    // face separately so the flutes stay plumb under the sloping cap.
    const { position, normal, uv } = face.attributes;
    for (let i = 0; i < uv.count; i++) {
      const across = Math.abs(normal.getZ(i)) > 0.7 ? position.getX(i) : position.getZ(i);
      uv.setXY(i, 0.5 + across / 3, (position.getY(i) - street) / 2.1);
    }
    walls.add(face, u, 0, v, f.turn);
  };
  const coping = (t, offset, w, d) => {
    const [u, v] = f.at(t, offset);
    cap.add(casting([
      [-0.19, w - 0.04, d - 0.02, 0, 0, slope], [-0.165, w, d - 0.012, 0, 0, slope],
      [-0.022, w, d - 0.012, 0, 0, slope], [0, w - 0.034, d - 0.04, 0, 0, slope],
    ], 0.012), u, rim(t), v, f.turn);
  };
  const bays = Math.ceil(length / 2.5), pitch = length / bays;
  for (let i = 0; i < bays; i++) {
    const t = first + (i + 0.5) * pitch;
    panel(t, axis, width, pitch);
    for (const sign of [-1, 1]) coping(t, axis + sign * (width - cheek) / 2, cheek, pitch);
  }
  for (const [a, b, end] of [[0, first, first + cheek / 2], [last, f.end, last - cheek / 2]]) {
    coping(end, axis, width - 2 * cheek, cheek);
    const t = (a + b) / 2, edge = side * (inside + cheek / 2);
    const [u, v] = f.at(t, edge);
    trim.box(cheek - 0.12, rim(t) - street - 0.16, b - a, u, street, v, f.turn);
    panel(t, edge, cheek, b - a);
    coping(t, edge, cheek, b - a);
  }

  // Recess a single sloping bed between the four runs of coping.
  const soil = t => rim(t) - 0.14;
  const fill = new THREE.PlaneGeometry(width - 2 * cheek, length - 2 * cheek).rotateX(-Math.PI / 2);
  const p = fill.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getZ(i) * slope);
  fill.computeVertexNormals();
  garden.add(tinted(fill, FRONTAGE.bronze), x, soil(first + length / 2), z, f.turn);
  for (let j = 0; j < 2 * bays; j++) {
    const t = first + cheek + (j + 0.5) * (length - 2 * cheek) / (2 * bays);
    const seed = t * 2.4 + axis, h = 0.32 + 0.09 * Math.cos(seed);
    const [u, v] = f.at(t, axis + 0.22 * Math.sin(seed));
    shrubs.add(new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(0.64, h, 0.62),
      u, soil(t) + h * 0.42, v, f.turn);
    for (const sign of [-1, 1]) {
      const at = t + sign * 0.21;
      const [a, b] = f.at(at, axis + sign * 0.49);
      tuft(garden, a, soil(at), b, 0.49 + 0.12 * Math.cos(seed + sign), seed, null);
    }
  }
}

// The south podium is a continuous fluted wall with a recessed foot.
// The upper trough changes depth in long runs and narrows at the stairs.
// Local -Z faces the street. Keep the rear face inside the rim strip.
export function charlotteWall(parts, point, first, length, turn, street, shadows) {
  const { walls, stone, cap, trim, rails, border } = parts;
  const box = (batch, t, w, out, d, bottom, top) => {
    const [x, z] = point(first + t, out);
    batch.box(w, top - bottom, d, x, bottom, z, turn);
  };
  const mid = length / 2;
  box(trim, mid, length, 0, 0.42, street, street + 0.11);
  box(stone, mid, length, 0, 0.46, street + 0.11, street + 0.31);
  box(trim, mid, length, -0.034, 0.28, street + 0.31, 0.46);
  box(cap, mid, length, -0.044, 0.38, 0.46, 0.56);
  for (const y of [0.76, 1]) box(rails, mid, length, -0.08, 0.068, y, y + 0.06);

  // Keep the guard posts on the module of the fluted wall below.
  const count = Math.max(9, Math.round(length / 2.65)), pitch = length / count;
  for (let j = 0; j <= count; j++) {
    const t = Math.max(0.1, Math.min(length - 0.1, j * pitch));
    box(trim, t, 0.14, -0.08, 0.14, 0.56, 0.6);
    box(rails, t, 0.065, -0.08, 0.065, 0.6, 1.05);
  }
  // The liner has 64 grooves across its clamped map. Keep their
  // pitch constant as the panels flare, including the short returns.
  const panel = (batch, t, section, cut) => {
    const face = casting(section, cut);
    const { position, uv } = face.attributes;
    for (let k = 0; k < uv.count; k++) {
      const u = batch === walls ? uv.getX(k) * 8 / (64 * 0.076) : position.getX(k) / 8;
      uv.setXY(k, 0.5 + u, (position.getY(k) - street) / 2.5);
    }
    const [x, z] = point(first + t);
    batch.add(face, x, 0, z, turn);
  };
  // The ends of each planter descend to the landings. Keep the
  // soffit, the cast ends and the coping on the same clipped plan.
  const bays = Math.max(1, Math.round((count - 8) / 3));
  const cuts = [0, 2, 4];
  for (let j = 1; j <= bays; j++) cuts.push(4 + Math.round(j * (count - 8) / bays));
  cuts.push(count - 2, count);
  for (let i = 0; i < cuts.length - 1; i++) {
    const left = cuts[i], right = cuts[i + 1], panels = right - left;
    const tier = Math.min(3, i, cuts.length - 2 - i);
    const rim = [0.14, 0.39, 0.61, 0.69][tier], reach = [0.65, 0.89, 1.09, 1.2][tier];
    const width = panels * pitch - 0.09, centre = (left + right) * pitch / 2;
    const [bx, bz] = point(first + centre, reach / 2);
    const cut = reach * 0.32;
    // Cast the shadow line behind the flutes. The outer face rakes
    // out from the bearing, then stands plumb beneath the capstone.
    const seat = street + 0.58, belt = seat + 0.23;
    const slab = (h, w, out, back = 0) => [h, w, out - back, 0, -(out + back) / 2];
    const step = cut + 0.04, field = width - step * 2;
    const unit = field / panels;
    panel(trim, centre, [slab(seat, width - 0.36, reach * 0.59),
      slab(belt, width - 0.16, reach - 0.16), slab(rim - 0.105, width - 0.14, reach - 0.075)], cut);
    panel(stone, centre, [
      slab(seat, width - 0.32, reach * 0.64), slab(belt - 0.055, width - 0.12, reach - 0.105),
      slab(belt, width - 0.12, reach - 0.105),
    ], cut);
    for (let j = 0; j < panels; j++) {
      const u = centre + (j + 0.5 - panels / 2) * unit;
      // Line both the recessed base and the upper walk. Keep the
      // dark granite visible only in the joints and drip channels.
      panel(walls, u, [
        slab(street + 0.325, unit - 0.04, 0.19, 0.06),
        slab(seat, unit - 0.04, 0.16, 0.06),
      ], 0.018);
      panel(walls, u, [
        slab(belt, unit - 0.085, reach - 0.116, reach - 0.31),
        slab(belt + 0.28, unit - 0.034, reach - 0.027, reach - 0.23),
        slab(rim - 0.196, unit - 0.034, reach - 0.027, reach - 0.23),
        slab(rim - 0.166, unit - 0.068, reach - 0.057, reach - 0.23),
      ], 0.018);
    }
    for (let j = left; j < right; j++) {
      panel(walls, (j + 0.5) * pitch, [
        slab(0, pitch - 0.032, -0.1, -0.204), slab(0.445, pitch - 0.032, -0.1, -0.217),
      ], 0.016);
    }
    // Full-height end returns carry the weight down to the plinth.
    // The centre piers splay under the overhang.
    for (const side of [-1, 1]) {
      const end = (h, w, out) => [h, w, out, side * (width - w) / 2, -out / 2];
      panel(stone, centre, [
        end(street + 0.18, step + 0.13, 0.32), end(seat, step + 0.13, reach * 0.68),
        end(belt + 0.28, step, reach - 0.055), end(rim - 0.164, step, reach - 0.055),
      ], cut);
    }
    for (let j = 1; j < panels; j++) {
      panel(stone, centre - field / 2 + j * unit, [
        slab(street + 0.19, 0.39, 0.27), slab(street + 0.33, 0.39, 0.27),
        slab(seat, 0.76, reach * 0.62),
      ], 0.045);
    }
    const stones = panels * 2;
    const joints = Array.from({ length: stones - 1 }, (_, j) => width * ((j + 1) / stones - 0.5));
    gardenCourse(cap, bx, bz, width, reach, cut, [
      [0.1, rim - 0.13], [0, rim - 0.105], [0, rim - 0.02], [0.02, rim],
      [0.16, rim], [0.18, rim - 0.02], [0.18, rim - 0.09],
    ], [joints, []], turn);
    const bed = new Flat().shape(corners(width, reach, cut, 0.17)).geometry();
    border.add(tinted(bed, FRONTAGE.bronze), bx, rim - 0.06, bz, turn);
    // Low spreading groups leave the upper edges of the flutes
    // visible. Stagger the lobes across the bed instead of lining
    // up a row of identical crowns on the lip.
    const plants = panels * 4, stride = (width - 0.54) / plants;
    for (let j = 0; j < plants; j++) {
      const t = centre + (j + 0.5 - plants / 2) * stride;
      const seed = 2.4 * t + first;
      const depth = reach * (0.51 + 0.083 * Math.sin(seed));
      const [px, pz] = point(first + t, depth);
      const h = 0.15 + tier * 0.042 + 0.082 * Math.cos(t * 1.37);
      if (tier && j % 4 === 1) tuft(border, px, rim - 0.056, pz, 0.32 + tier * 0.066, seed, null);
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed)
        .scale(stride * (1 + 0.14 * Math.sin(seed)), h, reach * 0.38);
      border.add(tinted(crown, leafTints[j % 3 ? 4 : 2]), px, rim + h * 0.4, pz, turn);
      const [a, b] = point(first + t + 0.19, depth + reach * 0.16);
      const spray = new THREE.IcosahedronGeometry(1, 0).rotateY(seed).scale(0.38, h * 0.77, reach * 0.25);
      border.add(tinted(spray, leafTints[(j + i) % 3]), a, rim + h * 0.8, b, turn);
    }
    shadows.pad(bx, street, bz, width, reach, turn, 1.2, 0.48);
  }
}

export function grandStair(f, parts, group, shadows, colliders, street) {
  // Both stair gardens and the terrace borders feed one planting draw.
  const garden = parts.border, shrubs = new Parts();
  for (const side of [-1, 1]) {
    divider(f, side * railAxis(f), parts, shadows, colliders);
    wing(f, side, { ...parts, garden, shrubs }, colliders, shadows, street);
  }
  group.add(shrubs.mesh(hedge(), 'Monticello stair gardens'));
}

export function entranceRails(f, parts, shadows, colliders) {
  if (f.corner) return divider(f, 0, parts, shadows, colliders);
  for (const side of [-1, 1]) divider(f, side * railAxis(f), parts, shadows, colliders);
}

// The cheeks of the grand stair meet two long, splayed garden fronts.
// Split each bearing into a pair of raking webs. Above the recess the
// planting pockets get deeper and taller as they approach the stair.
// Local -Z is out. Keep the stems inside the existing wall strip.
export function stairFront(parts, point, first, last, turn, street, shadows, south) {
  const { trim, walls, stone, cap, rails, border } = parts;
  const length = last - first, count = Math.max(2, Math.round(length / 4.9)), pitch = length / count;
  const [cx, cz] = point((first + last) / 2);
  trim.box(length, 0.24, 0.34, cx, street, cz, turn);
  trim.box(length, 0.42 - street, 0.23, cx, street, cz, turn);
  for (const [y, r] of [[0.8, 0.024], [1.048, 0.044]]) {
    rails.add(new THREE.CylinderGeometry(r, r, length, 10).rotateZ(Math.PI / 2), cx, y, cz, turn);
  }

  for (let i = 0; i < count; i++) {
    const t = first + (i + 0.5) * pitch;
    const [x, z] = point(t);
    const rise = (south ? i : count - 1 - i) / (count - 1);
    const rim = 0.19 + 0.59 * rise;
    const depth = (south ? 1.24 : 0.52) + (south ? 0.95 : 0.3) * rise;
    const width = pitch - 0.06;
    // Return the fluting round the folds at a constant scale. The
    // lower screen recedes behind the fork, leaving its edges in light.
    const fluted = (section, cut) => {
      const panel = casting(section, cut);
      const { uv } = panel.attributes;
      for (let j = 0; j < uv.count; j++) uv.setX(j, 0.5 + uv.getX(j) * 4 / pitch);
      walls.add(panel, x, 0, z, turn);
    };
    // Return the fluting to the terrace side. Split the eased cap
    // at each bearing, with the bronze sockets on whole stones.
    fluted([[0.018, width, 0.1, 0, 0.101], [0.32, width, 0.1, 0, 0.101],
      [0.38, width, 0.14, 0, 0.122]], 0.014);
    cap.add(casting([
      [0.41, pitch - 0.026, 0.34, 0, 0],
      [0.44, pitch - 0.018, 0.45, 0, 0],
      [0.535, pitch - 0.018, 0.45, 0, 0],
      [0.554, pitch - 0.046, 0.414, 0, 0],
    ], 0.024), x, 0, z, turn);
    const [sx0, sz0] = point(t, -0.16);
    shadows.pad(sx0, 0, sz0, width, 0.16, turn, 0.4, 0.44);
    // Step the bearing with the upper garden. The two halves of
    // the retaining panel fold back to the joint behind each fork.
    // Keep the outside edge of the foot on the survey line.
    const seat = -0.46 + rise * 0.29;
    const reach = 0.38 + (depth - 0.38) * 0.54;
    const spread = pitch * 0.34;
    // Hold the concrete foot on the wall strip. Above it, two tapered
    // arms turn out over the lawn to carry the edges of the trough.
    stone.add(casting([
      [street, 0.85, 0.44, 0, 0],
      [street + 0.26, 0.85, 0.44, 0, 0],
      [street + 0.43, 0.67, 0.42, 0, 0],
    ], 0.047), x, 0, z, turn);
    for (const side of [-1, 1]) {
      const cheek = side * pitch / 4;
      const panel = (y, gap, out) => [y, width / 2 - gap, out + 0.07, cheek, (0.07 - out) / 2];
      fluted([
        panel(street + 0.26, 0.06, 0.19),
        panel(street + 0.43, 0.06, 0.21),
        panel(seat - 0.39, 0.18, 0.17),
        panel(seat - 0.08, 0.28, reach * 0.68),
        panel(seat, 0.28, reach * 0.68),
      ], 0.06);
      const arm = (h, offset, w, out) => [h, w, out + 0.12, side * offset, (0.12 - out) / 2];
      stone.add(casting([
        arm(street + 0.32, 0.17, 0.32, 0.21),
        arm(street + 0.47, 0.28, 0.4, 0.23),
        arm(seat - 0.21, spread - 0.19, 0.56, reach - 0.09),
        arm(seat - 0.08, spread, 0.71, reach),
        arm(seat, spread, 0.71, reach),
      ], 0.048), x, 0, z, turn);
      const [u, v] = point(t + cheek);
      trim.box(0.17, 0.046, 0.17, u, 0.55, v, turn);
      rails.box(0.074, 0.46, 0.074, u, 0.59, v, turn);
    }
    // Fan the soffit out from the two bearings. Keep the ribbed face
    // upright above the fold and draw its ends back to the joint.
    const bed = (y, span, out, cut) => [y, span, out, 0, -out / 2, 0, cut];
    const fold = seat + (rim - 0.19 - seat) * 0.46;
    const cut = Math.min(0.48, depth * 0.38);
    stone.add(casting([
      bed(seat, width - 0.74, reach, 0.12),
      bed(seat + 0.1, width - 0.52, reach + 0.05, 0.16),
      bed(fold, width - 0.18, depth - 0.07, cut),
    ], 0.12), x, 0, z, turn);
    fluted([bed(fold, width - 0.18, depth - 0.07, cut),
      bed(fold + 0.055, width, depth, cut), bed(rim - 0.16, width, depth, cut)], cut);
    const ledge = (y, inset) => [y, width - inset * 2, depth - inset * 2, 0, -depth / 2];
    trim.add(casting([ledge(rim - 0.16, 0.04), ledge(rim - 0.11, 0.04)], cut), x, 0, z, turn);
    cap.add(casting([ledge(rim - 0.11, -0.02), ledge(rim - 0.025, -0.02),
      ledge(rim, 0)], cut), x, 0, z, turn);
    const soil = casting([ledge(rim, 0.13), ledge(rim + 0.01, 0.13)], cut - 0.07);
    border.add(tinted(soil, FRONTAGE.bronze), x, 0, z, turn);
    const n = Math.ceil(width / 0.66), stride = (width - 0.44) / n;
    for (let j = 0; j < n; j++) {
      const seed = i * 4.2 + j * 2.39;
      const [u, v] = point(t + (j + 0.5 - n / 2) * stride, depth * (0.57 + 0.09 * Math.cos(seed)));
      const h = 0.19 + 0.13 * rise + 0.06 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(stride * 0.87, h, depth * 0.42);
      border.add(tinted(crown, leafTints[(i + j) % 4]), u, rim + 0.56 * h, v, turn);
    }
    // On the wide lawn a second, lower terrace steps up towards
    // the grand stair. Keep the battered foot under the original
    // hedge and return both ends under the cantilever above.
    if (south) {
      const lip = street + 0.32 + 0.19 * rise;
      const front = depth * 0.86, back = 0.24;
      const centre = -(front + back) / 2;
      const course = (y, inset) => [y, width - 0.16 - 2 * inset,
        front - back - 2 * inset, 0, centre];
      trim.add(casting([course(street, 0.16), course(street + 0.09, 0.16)], 0.16), x, 0, z, turn);
      fluted([course(street + 0.09, 0.12), course(lip - 0.17, 0.04),
        course(lip - 0.11, 0.04)], 0.22);
      cap.add(casting([course(lip - 0.11, 0.02), course(lip - 0.08, 0),
        course(lip - 0.02, 0), course(lip, 0.025)], 0.24), x, 0, z, turn);
      const soil = casting([course(lip, 0.16), course(lip + 0.01, 0.16)], 0.14);
      border.add(tinted(soil, FRONTAGE.bronze), x, 0, z, turn);
      for (let j = 0; j < n; j++) {
        const [u, v] = point(t + (j + 0.5 - n / 2) * stride, -centre);
        const h = 0.21 + 0.06 * Math.cos(t + j * 1.3);
        const shrub = new THREE.IcosahedronGeometry(1, 1).rotateY(j)
          .scale(stride * 0.81, h, (front - back) * 0.42);
        border.add(tinted(shrub, leafTints[(i + j) % 3]), u, lip + h * 0.58, v, turn);
      }
    }
    const [sx, sz] = point(t, depth * 0.42);
    shadows.pad(sx, street, sz, width - 0.25, depth * 0.94, turn, 0.95, 0.53);
  }
}

// Along Monticello the garden is part of the podium. The lower wall
// stays on the surveyed rim. The upper trough folds out over the turf,
// stepping back at the access strips and the grand stair's two wings.
export function westGarden(parts, point, first, last, turn, street, shadows) {
  const { stone, trim, walls, cap, rails, border } = parts;
  const length = last - first;
  const count = Math.max(1, Math.round(length / 5.6)), pitch = length / count;
  const [cx, cz] = point((first + last) / 2);
  trim.box(length, 0.21, 0.46, cx, street, cz, turn);
  stone.box(length, 0.13, 0.4, cx, street + 0.21, cz, turn);
  trim.box(length, -street + 0.04, 0.26, cx, street + 0.34, cz, turn);
  // Carry one beam through the changes in height. The full-height
  // bearing closes the wedge between the two sloping end returns.
  const seat = -0.51;
  const [beamX, beamZ] = point((first + last) / 2, 0.26);
  stone.box(length, 0.14, 0.55, beamX, seat - 0.14, beamZ, turn);
  // Unwrap the broad pours in metres. The default casting coordinates
  // would clamp the aggregate to one row across the sloping underside.
  const pour = (section, cut, x, z) => {
    const block = casting(section, cut);
    const { position, uv, normal } = block.attributes;
    for (let k = 0; k < uv.count; k++) {
      const a = position.getX(k), b = position.getZ(k), h = position.getY(k);
      uv.setXY(k, 0.5 + (Math.abs(normal.getX(k)) > 0.7 ? b : a) / 8,
        (h - street - b) / 5);
    }
    stone.add(block, x, 0, z, turn);
  };
  // Map both faces of each folded panel across the full flute pattern.
  // The casting's default UVs are centred on zero for repeating grain.
  const panel = (x, z, width, section, cut) => {
    const shell = casting(section, cut);
    const { uv } = shell.attributes;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, 0.5 + uv.getX(j) * 4 / width, (shell.attributes.position.getY(j) - street) / 2.1);
    }
    walls.add(shell, x, 0, z, turn);
  };
  // The rail stays level across the stepped garden. Set it back from
  // the foliage, keeping even the widest shoulders on the wall strip.
  const [rx, rz] = point((first + last) / 2, -0.1);
  for (const y of [0.78, 1.013]) rails.box(length, 0.065, 0.085, rx, y, rz, turn);

  for (let i = 0; i <= count; i++) {
    const s = first + i * pitch;
    const end = !i || i === count;
    const [x, z] = point(s + (i === 0 ? 0.16 : i === count ? -0.16 : 0));
    // Half piers at each paved return, with the flare turned in.
    const pier = (h, width, reach) => {
      const w = end ? width / 2 : width;
      const shift = end ? (i ? -1 : 1) * (w / 2 - 0.16) : 0;
      return [h, w, reach + 0.1, shift, (0.1 - reach) / 2];
    };
    pour([
      pier(street + 0.16, 0.54, 0.32), pier(-1.06, 0.54, 0.38),
      pier(seat - 0.14, 1.42, 0.85), pier(seat, 1.52, 0.91),
      pier(-0.24, 0.68, 0.86), pier(0.32, 0.34, 0.44),
    ], 0.045, x, z);
    stone.add(casting([
      [0, 0.32, 0.32, 0, 0.07], [0.49, 0.32, 0.32, 0, 0.07],
      [0.96, 0.17, 0.19, 0, 0.1], [1.025, 0.17, 0.19, 0, 0.1],
    ], 0.03), x, 0, z, turn);
    if (i === count) break;
    const mid = s + pitch / 2;
    const [u, v] = point(mid);
    const [postX, postZ] = point(mid, -0.1);
    rails.box(0.075, 0.55, 0.075, postX, 0.49, postZ, turn);
    const step = Math.min(i, count - i - 1, 2);
    const w = pitch - 0.08, depth = 1.29 + step * 0.21, rim = 0.42 + step * 0.28;
    // The lower screen is vertical behind the overhang. Its upper
    // edge meets the beam even where the end pier is only half wide.
    panel(u, v, w, [[street + 0.34, w - 0.15, 0.18, 0, -0.12],
      [seat - 0.14, w - 0.15, 0.18, 0, -0.12]], 0.034);
    panel(u, v, w, [[0.065, w - 0.31, 0.08, 0, 0.136],
      [0.28, w - 0.31, 0.08, 0, 0.136], [0.35, w - 0.24, 0.13, 0, 0.16]], 0.02);
    cap.add(casting([[0.38, w, 0.34, 0, 0.01], [0.41, w, 0.43, 0, 0.02],
      [0.49, w, 0.43, 0, 0.02], [0.51, w - 0.04, 0.39, 0, 0.02]], 0.035), u, 0, v, turn);
    shadows.pad(postX, 0, postZ, pitch - 0.38, 0.18, turn, 0.52, 0.48);
    // Fold a smooth soffit out of the beam into a deep, upright
    // fluted fascia. Keep the outside of the cap over the same lawn.
    const fold = -0.16 + step * 0.095, cut = 0.42;
    const bed = (y, span, out, bevel) => [y, span, out, 0, -out / 2, 0, bevel];
    pour([
      bed(seat, w - 0.46, 0.79, 0.19),
      bed(seat + 0.085, w - 0.35, 0.88, 0.23),
      bed(fold, w - 0.13, depth - 0.065, cut - 0.04),
    ], 0.19, u, v);
    const [bx, bz] = point(mid, depth / 2);
    // Only the corrugated face needs panel joints. Carry the coping
    // and recessed drip around the same mitres in continuous strips.
    const wrap = (batch, section) => terraceCourse(batch, bx, bz, w, depth, cut, section, null, turn);
    wrap(trim, [[0.06, rim - 0.18], [0.105, rim - 0.18], [0.105, rim - 0.15]]);
    fluteCourse(gardenCourse(walls, bx, bz, w, depth, cut, [
      [0.069, fold], [0.028, fold + 0.05], [0.028, rim - 0.205], [0.06, rim - 0.18],
    ], [[-w / 4, 0, w / 4], []], turn));
    wrap(cap, [
      [0.105, rim - 0.15], [0, rim - 0.13], [-0.028, rim - 0.1],
      [-0.028, rim + 0.002], [0, rim + 0.025], [0.17, rim + 0.025],
      [0.19, rim + 0.005], [0.19, rim - 0.09],
    ]);
    const soil = new Flat().shape(corners(w, depth, cut, 0.18)).geometry();
    border.add(tinted(soil, FRONTAGE.bronze), bx, rim - 0.064, bz, turn);
    // Group the planting below the rail, leaving the end stones and
    // a strip of soil visible from the terrace.
    const n = Math.ceil(w / 0.98), stride = (w - 1.06) / n;
    for (let j = 0; j < n; j++) {
      const seed = mid + j * 2.39;
      const t = mid + (j + 0.5 - n / 2) * stride;
      const [px, pz] = point(t, depth * (0.48 + 0.065 * Math.cos(seed)));
      const h = 0.23 + 0.07 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(stride * 0.82, h, depth * 0.31);
      border.add(tinted(crown, leafTints[(j + i) % 4]), px, rim + h * 0.23, pz, turn);
      if ((i + j) % 2) continue;
      const [a, b] = point(t + 0.25, depth * 0.73);
      tuft(border, a, rim - 0.064, b, 0.24 + 0.07 * Math.cos(seed), seed, null);
    }
    const [sx, sz] = point(mid, depth * 0.38);
    shadows.pad(sx, street, sz, w - 0.32, depth * 0.85, turn, 0.93, 0.52);
  }
}
