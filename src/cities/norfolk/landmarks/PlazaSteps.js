import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { PAVER, hedge, planterFinish, FRONTAGE, flagColors, leafTints } from '../materials.js';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { strips } from '../plan.js';
import { Parts, casting } from './parts.js';
import { corners, gardenCourse } from './Terrace.js';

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
  const depth = front - back;
  const g = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, Math.max(1, Math.round(width / 1.25)) * 0.5 * uv.getX(i),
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
  const rail = railAxis(f), bed = f.grand ? 0.2 : f.charlotte ? 0.24 : 0.18;
  return f.corner ? [-half, -bed, bed, half]
    : [-half, -rail - bed, -rail + bed, rail - bed, rail + bed, half];
}

// Where the plaza brick continues onto a landing, frame the field
// with limestone margins and a recessed joint against the clay.
export function tier(f, parts, back, front, level, width, axis) {
  // The south stairs open straight onto the plaza. Leave the upper end
  // of that frame open so the bond runs right up to the last two courses.
  const open = f.charlotte;
  const inset = open ? 2 * PAVER : 0.42, joint = open ? 0.026 : 0.055;
  const outline = d => {
    const l = axis - width / 2 + d, r = axis + width / 2 - d;
    const top = open ? back : back + d;
    return [f.at(top, l), f.at(top, r), f.at(front - d, r), f.at(front - d, l)];
  };
  const field = outline(inset + joint);
  // Use the plaza's world grid across all three aisles. Cut out the
  // centre of the stone frame so there are no coplanar overlays.
  parts.brick.add(new Flat().shape(field).geometry(16 * PAVER), 0, level, 0);
  const rim = outline(inset);
  // Trace the open joint in one loop. A hole touching the outer edge
  // would leave a degenerate triangle along the shared paving line.
  const seal = open ? new Flat().shape([rim[0], field[0], field[3], field[2], field[1], ...rim.slice(1)])
    : new Flat().shape(rim, [field]);
  parts.trim.add(seal.geometry(), 0, level, 0);
  if (!open) stoneLanding(f, parts.flags, back, back + inset, level, width, axis);
  stoneLanding(f, parts.flags, front - inset, front, level, width, axis);
  for (const side of [-1, 1]) {
    stoneLanding(f, parts.flags, open ? back : back + inset, front - inset, level, inset, axis + side * (width - inset) / 2);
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

// The broad flats at Bute are cut from the same stone courses as
// the treads. Return the brick through each aisle inside a splayed
// granite border. Keep the head open onto the continuous plaza grid.
function stairCourt(f, parts, back, front, level, width, axis) {
  const outline = inset => {
    const left = axis - width / 2 + inset, right = axis + width / 2 - inset;
    const a = back + inset, b = front - inset, cut = 0.46;
    return [[left + cut, a], [right - cut, a], [right, a + cut], [right, b - cut],
      [right - cut, b], [left + cut, b], [left, b - cut], [left, a + cut]]
      .map(([x, t]) => f.at(t, x));
  };
  const border = outline(0.46), field = outline(0.55);
  const l = axis - width / 2, r = axis + width / 2;
  const outer = [f.at(back, l), f.at(back, r), f.at(front, r), f.at(front, l)];
  const flags = new Flat().shape(outer, [border]).geometry();
  const { position, uv } = flags.attributes;
  const files = Math.round(width / 1.25);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - f.top[0], z = position.getZ(i) - f.top[1];
    const across = x * f.v - z * f.u - axis + width / 2;
    uv.setXY(i, across * files / (2 * width), (x * f.u + z * f.v - back) / 2.5);
  }
  parts.flags.add(flags, 0, level, 0);
  parts.trim.add(new Flat().shape(border, [field]).geometry(), 0, level, 0);
  parts.brick.add(new Flat().shape(field).geometry(16 * PAVER), 0, level, 0);
}

export function entranceStep(f, parts, back, front, end, level, y, rise, onTerrace) {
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
    if (f.grand && !granite && back > 0) stairCourt(f, parts, back, front, level, width, axis);
    else if ((f.grand || f.north) && !granite) clayLanding(f, parts, back, front, level, width, axis);
    else if ((f.charlotte || f.corner || (onTerrace && y === 0)) && !granite) tier(f, parts, back, front, level, width, axis);
    else stoneLanding(f, granite ? parts.trim : parts.flags, back, front, level, width, axis);
  }
}

const wingWidth = 4.1, wingInset = 0.86;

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
  const cuts = f.charlotte ? aisleCuts(f, width / 2) : [-width / 2, width / 2];
  for (let i = 1; i < cuts.length; i++) {
    const span = cuts[i] - cuts[i - 1];
    course(span, cuts[i] - span / 2, Math.max(1, Math.round(span / 1.25)), f.end - 0.024);
  }
  if (f.grand) {
    for (const side of [-1, 1]) course(wingWidth, side * (width + wingWidth) / 2, 3, f.end - wingInset);
  }
}

function barrier(f, colliders, name, a, b, offset, half) {
  const ring = [f.at(a, offset - half), f.at(b, offset - half), f.at(b, offset + half), f.at(a, offset + half)];
  colliders.push(...strips(ring, { step: 0.22, name }));
}

// Two long bronze dividers frame the central ten-metre approach.
// Interpolate the rail through the nosings and support it on the
// actual stepped surface, including the final drop to street level.
function divider(f, offset, { rails, trim, stone, cap }, shadows, colliders) {
  const inset = f.charlotte ? 0.11 : 0.33;
  const stringer = f.charlotte || f.grand;
  const profile = f.profile.map(([t, y]) => [Math.max(inset, Math.min(f.end - inset, t)), y]);
  barrier(f, colliders, 'rail', inset, f.end - inset, offset, f.charlotte ? 0.17 : 0.1);
  for (let i = 1; i < profile.length; i++) {
    const [a, y0] = profile[i - 1], [b, y1] = profile[i];
    const len = b - a, slope = (y1 - y0) / len;
    const [x, z] = f.at((a + b) / 2, offset);
    const h = (y0 + y1) / 2;
    const beam = (batch, width, bottom, top, cut = 0) => {
      const section = y => [h + y, width, len - Math.abs(cut), 0, cut / 2, slope];
      batch.add(casting([section(bottom), section(top)], 0.008), x, 0, z, f.turn);
    };
    const n = Math.ceil(len / 1.84);
    if (stringer) {
      // Both stairs have a stepped joint bed. The west flight uses
      // narrower stone so its eased shoulder stays inside the divider.
      const width = f.grand ? 0.2 : 0.34;
      if (f.grand) {
        beam(trim, 0.17, -0.16, 0.19);
        beam(trim, 0.154, 0.19, 0.244);
      } else {
        beam(stone, 0.29, -0.16, 0.16);
        beam(trim, 0.27, 0.16, 0.19);
      }
      // Centre a capstone under each socket. Close the two half stones
      // at the break in pitch, leaving the bed visible at the bay joints.
      const bay = len / n;
      for (let j = 0; j <= n; j++) {
        const start = j === 0 ? 0 : (j - 0.5) * bay + 0.006;
        const end = j === n ? len : (j + 0.5) * bay - 0.006;
        const station = (start + end) / 2, d = end - start;
        const [cx, cz] = f.at(a + station, offset);
        cap.add(casting([
          [0.19, width - 0.044, d, 0, 0, slope], [0.207, width, d, 0, 0, slope],
          [0.246, width, d, 0, 0, slope], [0.26, width - 0.028, d - 0.014, 0, 0, slope],
        ], 0.008), cx, y0 + slope * station, cz, f.turn);
      }
    }
    // Terminate all three profiles inside the bronze end fitting.
    const capped = f.grand && (i === 1 || i === profile.length - 1);
    const cut = capped ? (i === 1 ? 0.036 : -0.036) : 0;
    beam(trim, 0.15, 0.77, 0.94, cut);
    beam(rails, 0.175, 0.94, 1.005, cut);
    beam(rails, 0.163, 0.79, 0.85, cut);
    if (capped) {
      const t = i === 1 ? a + 0.027 : b - 0.027;
      const [px, pz] = f.at(t, offset);
      rails.add(casting([
        [0.772, 0.16, 0.054, 0, 0, slope], [0.79, 0.174, 0.054, 0, 0, slope],
        [0.993, 0.178, 0.054, 0, 0, slope], [1.008, 0.166, 0.048, 0, 0, slope],
      ], 0.006), px, y0 + slope * (t - a), pz, f.turn);
    }
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      // Set sockets back from the nosing so their whole base bears on stone.
      const axis = a + j * len / n;
      const station = f.grand ? Math.max(inset + 0.11, Math.min(f.end - inset - 0.11, axis)) : axis;
      const step = f.steps.find(s => station <= s.end);
      const t = stringer ? station : Math.min(step.end - 0.105, Math.max(step.start + 0.105, station));
      const [px, pz] = f.at(t, offset);
      const y = stringer ? y0 + slope * (t - a) + 0.26 : step.y;
      rails.box(0.079, y0 + slope * (t - a) + 0.8 - y, 0.087, px, y, pz, f.turn);
      if (f.grand) {
        // Sink the shoe through the pitch break and leave a level
        // bearing for the flared bronze collar above each joint.
        trim.add(casting([
          [y - 0.037, 0.16, 0.188, 0, 0], [y + 0.042, 0.16, 0.188, 0, 0],
          [y + 0.057, 0.134, 0.162, 0, 0],
        ], 0.012), px, 0, pz, f.turn);
        rails.add(casting([
          [y + 0.054, 0.126, 0.126, 0, 0], [y + 0.068, 0.126, 0.126, 0, 0],
          [y + 0.088, 0.09, 0.098, 0, 0],
        ], 0.008), px, 0, pz, f.turn);
      } else if (stringer) {
        trim.add(casting([[y - 0.014, 0.18, 0.18, 0, 0, slope], [y + 0.054, 0.18, 0.18, 0, 0, slope]], 0.01),
          px, 0, pz, f.turn);
      } else {
        trim.box(0.18, 0.04, 0.18, px, y, pz, f.turn);
        shadows.disc(px, y, pz, 0.09, 0.23, 0.54);
      }
    }
  }
  for (const { start, end, y } of f.steps) {
    const a = Math.max(inset, start), b = Math.min(end, f.end - inset);
    if (b <= a) continue;
    const [x, z] = f.at((a + b) / 2, offset);
    shadows.pad(x, y, z, stringer ? 0.3 : 0.12, b - a, f.turn, 0.25, stringer ? 0.52 : 0.28);
  }
}

// Two staggered evergreen rows, with low flowering clumps between
// the shrubs and the coping. Keep the stair side below the handrail.
function planting(f, side, offset, a, b, rim, { garden, shrubs }, shadows) {
  const y = rim - 0.062, len = b - a;
  const n = Math.ceil((len - 1.24) / 1.18), pitch = (len - 1.24) / n;
  for (let j = 0; j < n; j++) {
    for (const row of [-1, 1]) {
      const seed = a + j * 13.7 + row * 5 + side;
      const t = a + 0.62 + (j + 0.5) * pitch + 0.084 * row;
      const [x, z] = f.at(t, offset + row * side * 0.36);
      const h = (row === 1 ? 0.57 : 0.345) + 0.065 * Math.cos(seed);
      const mound = new THREE.IcosahedronGeometry(1, 1).scale(0.51, h, pitch * 0.71);
      shrubs.add(mound, x, y + h * 0.43, z, f.turn + Math.cos(seed) * 0.18);
      shadows.pad(x, y - 0.013, z, 0.89, pitch * 0.8, f.turn, 0.47, 0.58);
      const [u, v] = f.at(t + pitch * 0.21, offset + row * side * 0.62);
      const lobe = new THREE.IcosahedronGeometry(1, 0).scale(0.44, h * 0.68, 0.48);
      garden.add(tinted(lobe, leafTints[j % 3]), u, y + h * 0.58, v, seed);
    }
  }
  for (const sign of [-1, 1]) {
    const run = Math.round((len - 1.15) / 0.49);
    for (let j = 0; j < run; j++) {
      const t = a + 0.58 + (j + 0.5) * (len - 1.16) / run;
      const [x, z] = f.at(t, offset + sign * 0.99);
      shadows.disc(x, y, z, 0.09, 0.243, 0.51, 8, 0.011);
      const flower = j % 3 === 1 ? null : flagColors[j < run / 2 ? 4 : 3];
      tuft(garden, x, y, z, flower ? 0.276 : 0.36, t * 3.78, flower);
    }
    for (let j = -3; j <= 3; j++) {
      const [x, z] = f.at(sign < 0 ? a + 0.59 : b - 0.59, offset + j * 0.3);
      shadows.disc(x, y, z, 0.09, 0.24, 0.51, 8, 0.011);
      tuft(garden, x, y, z, j % 2 ? 0.31 : 0.35, j * 4.7 + a, j % 2 ? flagColors[3] : flagColors[4]);
    }
  }
}

// Carry the podium's split concrete bearings down both sides of the
// stair. The cap follows the rail profile, with a level course at each
// landing and a single raking span above each group of risers.
function gardenWall(f, edge, start, last, { trim, walls, stone, cap }, street, shadows) {
  const [mx, mz] = f.at((start + last) / 2, edge);
  shadows.pad(mx, street, mz, 0.68, last - start, f.turn, 0.53, 0.5);
  trim.box(0.52, 0.14, last - start, mx, street, mz, f.turn);
  for (let i = 1; i < f.profile.length; i++) {
    const [t, y] = f.profile[i - 1], [end, high] = f.profile[i];
    const a = Math.max(start, t), b = Math.min(last, end);
    if (b <= a) continue;
    const slope = (high - y) / (end - t);
    const n = Math.max(1, Math.round((b - a) / 2.32));
    const length = (b - a) / n;
    for (let j = 0; j < n; j++) {
      const mid = a + (j + 0.5) * length;
      const [x, z] = f.at(mid, edge);
      const h = y + 0.54 + (mid - t) * slope;
      const course = (batch, rows) => batch.add(casting(rows, 0.018), x, 0, z, f.turn);
      // Recess the fluted panels behind the two arms. A narrow return
      // closes the end against the foot paving without crossing it.
      course(trim, [[street + 0.12, 0.22, length, 0, 0],
        [h - 0.1, 0.24, length, 0, 0, slope]]);
      const panel = casting([
        [street + 0.14, 0.3, length - 0.08, 0, 0],
        [h - 0.36, 0.37, length - 0.08, 0, 0, slope],
        [h - 0.21, 0.61, length - 0.04, 0, 0, slope],
      ], 0.02);
      const { position, uv } = panel.attributes;
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(k, position.getZ(k) / 4, (position.getY(k) - street) / 2);
      }
      walls.add(panel, x, 0, z, f.turn);
      const fork = street + (h - street) * 0.26;
      course(stone, [[street, 0.58, 0.48, 0, 0], [fork, 0.52, 0.38, 0, 0]]);
      for (const side of [-1, 1]) {
        const at = side * length * 0.32;
        course(stone, [[fork, 0.52, 0.19, 0, side * 0.095],
          [h - 0.21 + slope * at, 0.68, length * 0.29, 0, at, slope]]);
      }
      if (mid + length / 2 >= last - 0.001) {
        const toe = length / 2 - 0.1;
        course(stone, [[street, 0.66, 0.2, 0, toe],
          [h - 0.21 + slope * toe, 0.68, 0.2, 0, toe, slope]]);
      }
      course(stone, [[h - 0.21, 0.68, length, 0, 0, slope],
        [h - 0.15, 0.7, length, 0, 0, slope]]);
      course(cap, [[h - 0.105, 0.65, length - 0.014, 0, 0, slope],
        [h - 0.078, 0.72, length - 0.014, 0, 0, slope],
        [h - 0.024, 0.72, length - 0.014, 0, 0, slope],
        [h, 0.67, length - 0.014, 0, 0, slope]]);
    }
  }
}

// Retain the lawns in three broad courses on either side of the
// stair. Each return drops at the nose of the next terrace.
function wing(f, side, parts, colliders, shadows, street) {
  const { trim, stone, cap, walls, garden } = parts;
  const span = wingWidth, wall = 0.72, seat = span - wall;
  const centre = side * (f.width / 2 + 0.44 + span / 2);
  const offset = centre - side * wall / 2;
  const levels = f.steps.filter(s => s.landing);
  const first = 0.5, last = f.end - wingInset;
  barrier(f, colliders, 'planter', first, last, centre, span / 2);
  gardenWall(f, centre + side * seat / 2, first, last, parts, street, shadows);
  levels.forEach(({ start, y }, i) => {
    const a = i ? start : first, b = levels[i + 1]?.start ?? last;
    const [x, z] = f.at((a + b) / 2, offset);
    // Fan each bed out from a battered stone footing. Keep the
    // street face low and pull its base back under the overhang.
    const len = b - a, rim = y + 0.38, sill = rim - 0.53;
    const width = seat - 0.04, cut = 0.62;
    // Set the plinth back below a broad folded soffit. Clip all four
    // corners through the full depth of the trough and its stone rim.
    const block = (batch, rows) => batch.add(casting(rows, cut), x, 0, z, f.turn);
    block(trim, [[street, width - 1.08, len - 1.04, 0, 0],
      [street + 0.12, width - 1.08, len - 1.04, 0, 0]]);
    block(stone, [[street + 0.12, width - 1.04, len - 1, 0, 0],
      [sill - 0.13, width - 0.92, len - 0.88, 0, 0],
      [sill, width - 0.62, len - 0.62, 0, 0]]);
    block(trim, [[sill, width - 0.62, len - 0.62, 0, 0],
      [sill + 0.075, width - 0.44, len - 0.44, 0, 0]]);
    const fascia = casting([
      [sill + 0.075, width - 0.44, len - 0.44, 0, 0],
      [rim - 0.32, width - 0.08, len - 0.08, 0, 0],
      [rim - 0.17, width - 0.08, len - 0.08, 0, 0],
    ], cut);
    walls.add(fascia, x, 0, z, f.turn);
    block(trim, [[rim - 0.17, width - 0.18, len - 0.18, 0, 0],
      [rim - 0.085, width - 0.18, len - 0.18, 0, 0]]);
    const span = len - 2 * cut, count = Math.round(span / 1.24);
    const joints = Array.from({ length: count - 1 }, (_, j) => span * ((j + 1) / count - 0.5));
    gardenCourse(cap, x, z, width, len, cut, [
      [0.09, rim - 0.14], [0, rim - 0.11], [0, rim - 0.02], [0.02, rim],
      [0.27, rim], [0.29, rim - 0.02], [0.29, rim - 0.09],
    ], [[0], joints], f.turn);
    const soil = new Flat().shape(corners(width, len, cut, 0.28)).geometry();
    garden.add(tinted(soil, FRONTAGE.bronze), x, rim - 0.062, z, f.turn);
    shadows.pad(x, street, z, width - 1.04, len - 1, f.turn, 0.24, 0.84);
    shadows.pad(x, street, z, seat - 0.09, len, f.turn, 0.72, 0.37);
    planting(f, side, offset, a, b, rim, parts, shadows);
  });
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
  box(trim, mid, length, 0, 0.42, street, street + 0.19);
  box(stone, mid, length, 0, 0.46, street + 0.19, street + 0.31);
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
  // Use the developed width of each face, including the clipped
  // ends, so the flutes continue around the returns at full pitch.
  const fluted = (face, t) => {
    const { position, uv } = face.attributes;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, 0.5 + uv.getX(k) * 2, (position.getY(k) - street) / 2);
    }
    const [x, z] = point(first + t);
    walls.add(face, x, 0, z, turn);
  };
  // Return the troughs into the wall every few panels. Keep two low
  // bays at the stair cheeks and divide the longer centre on post lines.
  const bays = Math.max(1, Math.round((count - 8) / 3));
  const cuts = [0, 2, 4];
  for (let j = 1; j <= bays; j++) cuts.push(4 + Math.round(j * (count - 8) / bays));
  cuts.push(count - 2, count);
  for (let i = 0; i < cuts.length - 1; i++) {
    const left = cuts[i], right = cuts[i + 1];
    const tier = Math.min(3, i, cuts.length - 2 - i);
    const rim = [-0.14, 0.14, 0.37, 0.53][tier], reach = [0.65, 0.88, 1.06, 1.2][tier];
    const seat = rim - 0.18, throat = seat - 0.59;
    const width = (right - left) * pitch - 0.065, centre = (left + right) * pitch / 2;
    const [bx, bz] = point(first + centre, reach / 2);
    for (let j = left; j < right; j++) {
      // Battered panels fold back to a granite joint on each post
      // line. Keep the toe within the continuous stone footing.
      const w = pitch - 0.042, t = (j + 0.5) * pitch;
      fluted(casting([
        [street + 0.31, w, 0.32, 0, -0.06],
        [street + 0.38, w, 0.32, 0, -0.06],
        [throat - 0.18, w - 0.19, 0.21, 0, -0.035],
        [throat - 0.05, w - 0.19, 0.21, 0, -0.035],
      ], 0.056), t);
    }
    // A narrow bearing carries the soffit. Splay the ends in plan
    // and rake the front out to the full line of the upper garden.
    const cut = reach * 0.38;
    box(trim, centre, width - 0.9, 0.09, 0.24, throat - 0.09, throat + 0.04);
    box(stone, centre, width - 0.8, 0.12, 0.36, throat, throat + 0.1);
    const fold = seat - 0.25;
    const slab = (y, w, depth) => [y, w, depth, 0, -depth / 2];
    const [x, z] = point(first + centre);
    stone.add(casting([
      slab(throat + 0.1, width - 0.88, 0.29),
      slab(fold, width - 0.19, reach - 0.08),
    ], cut), x, 0, z, turn);
    fluted(casting([
      slab(fold, width - 0.19, reach - 0.08),
      slab(fold + 0.065, width, reach),
      slab(seat, width, reach),
    ], cut), centre);
    // The spring points stay on the original plinth. Fan each pair
    // of blades towards the clipped ends and the centre of the span.
    for (const sign of [-1, 1]) {
      const [x, z] = point(first + centre + sign * width * 0.28);
      const fork = street + (fold - street) * 0.32;
      const fin = (y, span, depth, offset = 0) => [y, span, depth, offset, -depth / 2];
      stone.add(casting([
        fin(street + 0.19, 0.54, 0.24),
        fin(street + 0.31, 0.54, 0.24),
        fin(fork, 0.39, 0.29),
      ], 0.035), x, 0, z, turn);
      for (const side of [-1, 1]) {
        const spread = side * width * 0.136;
        stone.add(casting([
          fin(fork, 0.195, 0.29, side * 0.0975),
          fin(fold - 0.1, 0.47, reach - 0.12, spread * 0.87),
          fin(fold + 0.04, 0.58, reach - 0.06, spread),
        ], 0.033), x, 0, z, turn);
      }
    }
    trim.add(casting([seat, seat + 0.08].map(y =>
      [y, width - 0.18, reach - 0.18, 0, 0]), cut - 0.05), bx, 0, bz, turn);
    const stones = (right - left) * 2;
    const joints = Array.from({ length: stones - 1 }, (_, j) => width * ((j + 1) / stones - 0.5));
    gardenCourse(cap, bx, bz, width, reach, cut, [
      [0.1, rim - 0.13], [0, rim - 0.105], [0, rim - 0.02], [0.02, rim],
      [0.16, rim], [0.18, rim - 0.02], [0.18, rim - 0.09],
    ], [joints, []], turn);
    const bed = new Flat().shape(corners(width, reach, cut, 0.17)).geometry();
    border.add(tinted(bed, FRONTAGE.bronze), bx, rim - 0.06, bz, turn);
    // Carry a continuous clipped hedge across the long street face.
    // Let the outer growth spill over the rim, thinning at each stair.
    const plants = (right - left) * 4;
    const stride = (width - 0.56) / plants;
    for (let j = 0; j < plants; j++) {
      const u = left * pitch + 0.28 + stride * (j + 0.5);
      const [x, z] = point(first + u, reach * 0.55);
      const h = 0.26 + tier * 0.086 + 0.065 * Math.sin(u * 1.3);
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(u).scale(stride * 0.85, h, reach * 0.43);
      border.add(tinted(crown, leafTints[(i + j) % 3]), x, rim + h * 0.48, z, turn);
      const [a, b] = point(first + u + stride * 0.32, reach * 0.86);
      const fringe = new THREE.IcosahedronGeometry(1, 0).rotateY(j).scale(stride * 0.57, h * 0.58, 0.22);
      border.add(tinted(fringe, leafTints[j % 3 ? 4 : 0]), a, rim + h * 0.21, b, turn);
    }
    shadows.pad(bx, street, bz, width, reach, turn, 1.2, 0.48);
  }
}

export function grandStair(f, parts, group, shadows, colliders, street) {
  const garden = new Parts(), shrubs = new Parts();
  for (const side of [-1, 1]) {
    divider(f, side * railAxis(f), parts, shadows, colliders);
    wing(f, side, { ...parts, garden, shrubs }, colliders, shadows, street);
  }
  group.add(garden.mesh(planterFinish(), 'Monticello planting borders'), shrubs.mesh(hedge(), 'Stepped entrance hedges'));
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
  cap.box(length, 0.12, 0.37, cx, 0.42, cz, turn);
  for (const y of [0.77, 1.01]) rails.box(length, 0.063, 0.074, cx, y, cz, turn);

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
      rails.box(0.08, 0.5, 0.08, u, 0.54, v, turn);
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
  // Map both faces of each folded panel across the full flute pattern.
  // The casting's default UVs are centred on zero for repeating grain.
  const panel = (x, z, width, section, cut) => {
    const shell = casting(section, cut);
    const { uv } = shell.attributes;
    for (let j = 0; j < uv.count; j++) uv.setX(j, 0.5 + uv.getX(j) * 4 / width);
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
    const top = end ? 0.32 : 0.85;
    stone.add(casting([
      [street + 0.16, 0.32, 0.49, 0, -0.02],
      [-1.04, 0.32, 0.56, 0, -0.06],
      [-0.63, top, 0.91, 0, -0.235],
      [-0.51, top, 0.91, 0, -0.235],
    ], 0.04), x, 0, z, turn);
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
    const w = pitch - 0.068, depth = 1.29 + step * 0.21, rim = 0.42 + step * 0.28;
    // Recess the lower panels behind the flared brackets. Turn the
    // same ribbed surface up the plaza side beneath a bevelled sill.
    const toe = -0.82;
    panel(u, v, w, [[street + 0.37, w - 0.32, 0.17, 0, -0.12],
      [toe, w - 0.52, 0.21, 0, -0.14]], 0.04);
    panel(u, v, w, [[0.065, w - 0.31, 0.08, 0, 0.136],
      [0.28, w - 0.31, 0.08, 0, 0.136], [0.35, w - 0.24, 0.13, 0, 0.16]], 0.02);
    cap.add(casting([[0.38, w, 0.34, 0, 0.01], [0.41, w, 0.43, 0, 0.02],
      [0.49, w, 0.43, 0, 0.02], [0.51, w - 0.04, 0.39, 0, 0.02]], 0.035), u, 0, v, turn);
    shadows.pad(postX, 0, postZ, pitch - 0.38, 0.18, turn, 0.52, 0.48);
    // Local -Z is the street side. The splays on both ends expose
    // the bearing between bays even from an oblique street view.
    panel(u, v, w, [
      [toe, w - 0.86, 0.44, 0, -0.23, 0, 0.12],
      [toe + 0.12, w - 0.76, 0.55, 0, -0.28, 0, 0.19],
      [rim - 0.31, w, depth, 0, -depth / 2, 0, 0.44],
      [rim - 0.16, w, depth, 0, -depth / 2, 0, 0.44],
    ]);
    // Fork each bracket across the joint to carry the two adjacent
    // troughs. The ribs die into the flat lip below the granite drip.
    for (const side of [-1, 1]) {
      const root = side * (pitch / 2 - 0.23);
      const shoulder = side * (w / 2 - 0.88);
      stone.add(casting([
        [-0.61, 0.24, 0.34, root, -0.51],
        [-0.5, 0.24, 0.34, root, -0.59],
        [rim - 0.31, 0.38, 0.32, shoulder, -depth + 0.1],
        [rim - 0.16, 0.38, 0.32, shoulder, -depth + 0.1],
      ], 0.035), u, 0, v, turn);
    }
    const ledge = (h, lip) => [rim + h, w + 2 * lip, depth + 2 * lip, 0, -depth / 2];
    trim.add(casting([ledge(-0.16, -0.04), ledge(-0.11, -0.04)], 0.42), u, 0, v, turn);
    cap.add(casting([ledge(-0.11, 0), ledge(-0.08, 0.03), ledge(0, 0.03), ledge(0.025, 0)], 0.44), u, 0, v, turn);
    const soil = casting([ledge(0.025, -0.16), ledge(0.036, -0.16)], 0.33);
    border.add(tinted(soil, FRONTAGE.bronze), u, 0, v, turn);
    const n = Math.ceil(w / 0.85), stride = (w - 0.84) / n;
    for (let j = 0; j < n; j++) {
      const seed = mid + j * 2.39;
      const t = mid + (j + 0.5 - n / 2) * stride;
      const [px, pz] = point(t, depth * 0.58 + Math.cos(seed) * 0.09);
      const h = 0.26 + 0.06 * step + 0.07 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(stride * 0.89, h, depth * 0.33);
      border.add(tinted(crown, leafTints[(j + i) % 4]), px, rim + h * 0.55, pz, turn);
    }
    const [sx, sz] = point(mid, depth * 0.38);
    shadows.pad(sx, street, sz, w - 0.32, depth * 0.85, turn, 0.93, 0.52);
  }
}
