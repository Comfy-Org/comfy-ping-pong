import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { PAVER, hedge, planterFinish, FRONTAGE, flagColors, leafTints } from '../materials.js';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { strips } from '../plan.js';
import { Parts, casting } from './parts.js';
import { gardenRim, gardenSill } from './WestTerrace.js';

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

export function entranceStep(f, parts, back, front, end, level, y, rise, onTerrace) {
  // At Monticello keep the whole flight in pale stone, with just
  // two broad granite bands running continuously under the rails.
  const rail = railAxis(f), bed = f.grand ? 0.31 : f.charlotte ? 0.24 : 0.18;
  // Along Saint Pauls the granite follows the outer cheeks instead of
  // an interior rail. Keep the rest level and carry brick over the head.
  const half = f.width / 2;
  const cuts = onTerrace ? [-half, -half + 0.24, half - 0.24, half]
    : f.corner ? [-half, -bed, bed, half]
    : [-half, -rail - bed, -rail + bed, rail - bed, rail + bed, half];
  for (let i = 1; i < cuts.length; i++) {
    const width = cuts[i] - cuts[i - 1], axis = cuts[i] - width / 2;
    const granite = i % 2 === (onTerrace ? 1 : 0);
    const [x, z] = f.at(0, axis);
    const slab = stairSlab(front, end, level, y, rise, width);
    (granite ? parts.trim : parts.stair).add(slab, x, 0, z, f.turn);
    if (front <= back) continue;
    // Only the broad central aisle carries clay. Keep the outer flags
    // whole between the cheeks and the dark stone under each divider.
    const southAisle = f.charlotte && i === 3 && y === 0;
    if (southAisle || ((f.corner || (onTerrace && y === 0)) && !granite)) tier(f, parts, back, front, level, width, axis);
    else stoneLanding(f, granite ? parts.trim : parts.flags, back, front, level, width, axis);
  }
}

// Cut one last course against the actual walk. Its edge changes bearing
// partway across the stair, particularly at Bute. Work in stair coordinates
// so each side joint runs square from the riser to the clay border.
export function footCourse(f, walk, flags, street) {
  const bank = (f.grand ? walk.pts.slice(5, 10) : walk.pts.slice(14, 22)).map(([x, z]) => {
    const dx = x - f.top[0], dz = z - f.top[1];
    return [dx * f.v - dz * f.u, dx * f.u + dz * f.v];
  });
  const width = f.width + 0.88, n = Math.round(width / 1.25);
  const field = new THREE.PlaneGeometry(width, 1, n).rotateX(-Math.PI / 2);
  const { position, uv } = field.attributes;
  for (let i = 0; i <= n; i++) {
    const x = position.getX(i);
    const j = bank.findIndex(([u]) => u > x);
    const [a, h] = bank[j - 1], [b, k] = bank[j];
    const slope = (k - h) / (b - a);
    const edge = h + (x - a) * slope - walk.width / 2 * Math.hypot(1, slope);
    position.setZ(i, f.end - 0.024);
    position.setZ(i + n + 1, edge);
    uv.setXY(i, i / 2, 0.5);
    uv.setXY(i + n + 1, i / 2, 0);
  }
  flags.add(field, f.top[0], street + 0.004, f.top[1], f.turn);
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

// Cut individual capstones over a dark joint bed. Full-width end
// pieces close the sides and the dressed edges slope into the soil.
function coping(batch, f, t, offset, w, d, rim) {
  const course = (across, along, span, depth) => {
    const [x, z] = f.at(t + along, offset + across);
    const block = (y, inset) => [rim + y, span - inset, depth - inset, 0, 0];
    batch.add(casting([block(-0.13, 0.05), block(-0.106, 0), block(-0.019, 0), block(0, 0.039)], 0.018),
      x, 0, z, f.turn);
  };
  const lip = 0.29, n = Math.round((d - 2 * lip) / 1.23), pitch = (d - 2 * lip) / n;
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) course(i * w / 3, side * (d - lip) / 2, w / 3 - 0.015, lip - 0.014);
    for (let i = 0; i < n; i++) {
      course(side * (w - lip) / 2, (i + 0.5 - n / 2) * pitch, lip - 0.014, pitch - 0.015);
    }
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

// Retain the lawns in three broad courses on either side of the
// stair. Each return drops at the nose of the next terrace.
function wing(f, side, parts, colliders, shadows, street) {
  const { trim, stone, cap, walls, garden } = parts;
  const span = 4.1, width = 3.16;
  const centre = side * (f.width / 2 + 0.44 + span / 2);
  const offset = centre - side * 0.25;
  const levels = f.steps.filter(s => s.landing);
  const last = f.end - 0.86;
  barrier(f, colliders, 'planter', 0.5, last, centre, span / 2);
  levels.forEach(({ start, y }, i) => {
    const a = i ? start : 0.5, b = levels[i + 1]?.start ?? last;
    const [x, z] = f.at((a + b) / 2, offset);
    const len = b - a, rim = y + 0.54;
    const box = (batch, w, d, bottom, top) => batch.box(w, top - bottom, d, x, bottom, z, f.turn);
    // A broad stepped stone base returns round the street end of
    // each narrower trough. Set the trough back to expose the sill.
    const [px, pz] = f.at((a + b) / 2, centre);
    const sill = rim - 0.64;
    const base = (batch, sections) => batch.add(casting(sections, 0.17), px, 0, pz, f.turn);
    base(trim, [[street, span - 0.27, len - 0.25, 0, 0],
      [street + 0.11, span - 0.27, len - 0.25, 0, 0]]);
    base(stone, [[street + 0.11, span - 0.23, len - 0.21, 0, 0],
      [sill - 0.14, span - 0.11, len - 0.1, 0, 0]]);
    base(cap, [[sill - 0.14, span - 0.08, len - 0.08, 0, 0],
      [sill - 0.11, span, len - 0.02, 0, 0],
      [sill - 0.025, span, len - 0.02, 0, 0],
      [sill, span - 0.05, len - 0.07, 0, 0]]);
    // The garden side is one continuous retaining wall. Its sloped
    // coping descends from the previous terrace to this planter rim.
    // Carry the web down to the footing inside the existing lawn edge.
    const rake = ((levels[i - 1]?.y ?? y) - y) / len;
    const crown = rim + 0.08 + rake * len / 2;
    const edge = side * (span / 2 - 0.36);
    const course = (h, w) => [crown + h, w, len, edge, 0, -rake];
    const wall = (batch, sections) => batch.add(casting(sections, 0.035), px, 0, pz, f.turn);
    wall(stone, [[street, 0.52, len, edge, 0], course(-0.24, 0.61)]);
    wall(trim, [course(-0.24, 0.55), course(-0.17, 0.55)]);
    wall(cap, [course(-0.17, 0.68), course(-0.04, 0.68), course(0, 0.6)]);
    // Splay each fluted face from a recessed granite foot.
    box(trim, width - 0.49, len - 0.55, sill, sill + 0.065);
    const fascia = casting([
      [sill + 0.065, width - 0.46, len - 0.53, 0, 0, 0, 0.43],
      [rim - 0.32, width - 0.13, len - 0.09, 0, 0, 0, 0.19],
      [rim - 0.22, width - 0.13, len - 0.09, 0, 0, 0, 0.09],
    ]);
    // casting centres its board grain at u=0. Centre each face on
    // the fluted sheet instead so neither half clamps to the edge.
    const uv = fascia.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + uv.getX(i) * 0.56);
    walls.add(fascia, x, 0, z, f.turn);
    box(trim, width - 0.16, len - 0.11, rim - 0.22, rim - 0.16);
    box(stone, width - 0.06, len - 0.052, rim - 0.16, rim - 0.13);
    box(trim, width - 0.09, len - 0.09, rim - 0.13, rim - 0.066);
    coping(cap, f, (a + b) / 2, offset, width, len, rim);
    const soil = new THREE.BoxGeometry(width - 0.56, 0.029, len - 0.56);
    garden.add(tinted(soil, FRONTAGE.bronze), x, rim - 0.0765, z, f.turn);
    shadows.pad(px, street, pz, span - 0.27, len - 0.25, f.turn, 0.16, 0.84);
    shadows.pad(px, street, pz, span - 0.09, len, f.turn, 0.72, 0.37);
    planting(f, side, offset, a, b, rim, parts, shadows);
  });
}

// Cut the coping into short stones. Only the two end pieces turn
// down the clipped corners of the ribbed trough. The open joints
// reveal a continuous dark bed under the bevels.
function troughCoping({ trim, cap }, x, z, turn, w, head) {
  trim.add(casting([[0, w - 0.04, 0.86, 0, -0.42], [0.065, w - 0.04, 0.86, 0, -0.42]], 0.3),
    x, head, z, turn);
  const count = Math.max(1, Math.round(w / 1.35)), pitch = w / count;
  for (let j = 0; j < count; j++) {
    const l = j * pitch - w / 2 + 0.021, r = l + pitch - 0.042;
    // Match the clipped ends of the casting below the overhang.
    const a = j === 0 ? 0.21 : 0.008, b = j === count - 1 ? 0.21 : 0.008;
    const outline = new THREE.Shape();
    outline.moveTo(l + a, -0.026);
    outline.lineTo(r - b, -0.026);
    outline.lineTo(r, -0.026 + b);
    outline.lineTo(r, 0.866 - b);
    outline.lineTo(r - b, 0.866);
    outline.lineTo(l + a, 0.866);
    outline.lineTo(l, 0.866 - a);
    outline.lineTo(l, -0.026 + a);
    const slab = new THREE.ExtrudeGeometry(outline, {
      depth: 0.062, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 1,
    });
    cap.add(slab.rotateX(-Math.PI / 2), x, head + 0.014, z, turn);
  }
}

// The street side of the Charlotte parapet steps down at each
// stair. The heels stay on the retaining strip. Only the upper
// troughs cantilever out over the brick verge, clear of the walk.
export function charlotteWall(parts, point, first, length, turn, street, shadows) {
  const { walls, stone, trim, border } = parts;
  const count = Math.max(3, Math.round(length / 6.5)), pitch = length / count;
  for (let i = 0; i < count; i++) {
    const t = first + (i + 0.5) * pitch;
    const [x, z] = point(t);
    const step = Math.min(i, count - 1 - i, 2);
    const head = -0.32 + step * 0.27, w = pitch - 0.045;
    // Local -Z faces Charlotte. Deep diagonal cuts at the ends
    // reveal the recessed piers between adjacent panels.
    const shell = casting([
      [street + 0.18, w - 0.38, 0.26, 0, -0.12, 0, 0.08],
      [street + 0.39, w - 0.38, 0.32, 0, -0.15, 0, 0.08],
      [head - 0.25, w, 0.81, 0, -0.39, 0, 0.33],
      [head - 0.14, w, 0.81, 0, -0.39, 0, 0.33],
    ]);
    const uv = shell.attributes.uv;
    const pos = shell.attributes.position;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, 0.5 + pos.getX(j) / w, (pos.getY(j) - street) / (head - street));
    }
    walls.add(shell, x, 0, z, turn);
    const course = (batch, bottom, top, width, depth, offset) => {
      batch.add(casting([[bottom, width, depth, 0, -offset],
        [top, width, depth, 0, -offset]], 0.31), x, 0, z, turn);
    };
    course(trim, head - 0.14, head - 0.09, w - 0.04, 0.77, 0.38);
    course(stone, head - 0.09, head, w, 0.88, 0.41);
    troughCoping(parts, x, z, turn, w, head);
    course(trim, head + 0.09, head + 0.105, w - 0.32, 0.56, 0.48);
    const n = Math.ceil(w / 0.86), spacing = (w - 0.83) / n;
    for (let k = 0; k < n; k++) {
      const seed = t + 4.2 * k;
      const [px, pz] = point(t + (k - (n - 1) / 2) * spacing, 0.452);
      const h = 0.26 + 0.06 * step + 0.078 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).scale(spacing * 0.76, h, 0.276);
      border.add(tinted(crown, leafTints[k % 2 ? 4 : 0]), px, head + 0.14 + h * 0.42, pz, turn);
      // Keep foliage behind the lip, including at both sloping returns.
      if (k === 0) continue;
      const [sx, sz] = point(t + (k - n / 2) * spacing, 0.643);
      tuft(border, sx, head + 0.102, sz, 0.218 + 0.018 * Math.cos(seed), seed, k % 3 ? null : flagColors[4]);
    }
    shadows.pad(x, street, z, w - 0.22, 0.63, turn, 1.45, 0.47);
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
  // The rear sill and rail stay continuous at the same height as
  // the adjoining parapets, including across the recessed joints.
  const stones = pitch > 4.6 ? 5 : 3;
  for (const y of [0.78, 1.013]) rails.box(length, 0.065, 0.085, cx, y, cz, turn);

  for (let i = 0; i <= count; i++) {
    const s = first + i * pitch;
    const end = !i || i === count;
    const [x, z] = point(s + (i === 0 ? 0.16 : i === count ? -0.16 : 0));
    const top = end ? 0.32 : 0.86;
    stone.add(casting([
      [street + 0.16, 0.32, 0.49, 0, -0.02],
      [-0.86, 0.32, 0.51, 0, -0.03],
      [-0.33, top, 0.89, 0, -0.23],
      [-0.22, top, 0.89, 0, -0.23],
    ], 0.04), x, 0, z, turn);
    stone.box(0.22, 0.51, 0.24, x, 0.51, z, turn);
    if (i === count) break;
    const mid = s + pitch / 2;
    const [u, v] = point(mid);
    gardenSill(parts, point, s, pitch, turn, stones);
    rails.box(0.075, 0.452, 0.075, u, 0.568, v, turn);
    const step = Math.min(i, count - i - 1, 2);
    const w = pitch - 0.068, depth = 1.29 + step * 0.21, rim = 0.34 + step * 0.105;
    const toe = -0.74;
    walls.box(w - 0.32, toe - street - 0.29, 0.35, u, street + 0.32, v, turn);
    // Local -Z is the street side. The splays on both ends expose
    // the bearing between bays even from an oblique street view.
    const shell = casting([
      [toe, w - 0.76, 0.44, 0, -0.15, 0, 0.12],
      [toe + 0.12, w - 0.67, 0.55, 0, -0.21, 0, 0.19],
      [rim - 0.31, w, depth, 0, -depth / 2, 0, 0.44],
      [rim - 0.16, w, depth, 0, -depth / 2, 0, 0.44],
    ]);
    const { uv } = shell.attributes;
    for (let j = 0; j < uv.count; j++) uv.setX(j, 0.5 + uv.getX(j) * 4 / w);
    walls.add(shell, u, 0, v, turn);
    const ledge = (h, lip) => [rim + h, w + 2 * lip, depth + 2 * lip, 0, -depth / 2];
    trim.add(casting([ledge(-0.16, -0.04), ledge(-0.11, -0.04)], 0.42), u, 0, v, turn);
    gardenRim(cap, u, v, turn, pitch, depth, rim, stones);
    // Recess the soil below the dressed edge. Low spreading crowns
    // overlap above it, with lighter sprays breaking up the front row.
    const soil = casting([ledge(-0.11, -0.122), ledge(-0.074, -0.122)], 0.368);
    border.add(tinted(soil, FRONTAGE.bronze), u, 0, v, turn);
    const n = Math.ceil(w / 0.83), stride = (w - 0.97) / n;
    for (let j = 0; j < n; j++) {
      const seed = mid + j * 2.39;
      const t = mid + (j + 0.5 - n / 2) * stride;
      const [px, pz] = point(t, depth * 0.505 + 0.045 * Math.cos(seed));
      const h = 0.25 + 0.06 * step + 0.07 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(stride * 0.84, h, depth * 0.26);
      border.add(tinted(crown, leafTints[(j + i) % 4]), px, rim + h * 0.55, pz, turn);
      for (const side of [-1, 1]) {
        const [tx, tz] = point(t + side * stride * 0.21, side < 0 ? 0.392 : depth - 0.26);
        const size = 0.273 + 0.038 * Math.sin(seed + side);
        tuft(border, tx, rim - 0.074, tz, size, seed + side, (i + j + side) % 3 ? null : flagColors[4]);
      }
    }
    const [sx, sz] = point(mid, depth * 0.38);
    shadows.pad(sx, street, sz, w - 0.32, depth * 0.85, turn, 0.93, 0.52);
  }
}
