import * as THREE from 'three';
import { hedge, planterFinish, FRONTAGE, flagColors, leafTints, PAVER } from '../materials.js';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { Flat } from '../geometry.js';
import { strips } from '../plan.js';
import { Parts, casting } from './parts.js';

// Fold a single profile over the tread, bevel and recessed riser.
// At the hall the same section turns around both ends. The width
// shrinks with depth so the mitres meet even under the overhang.
export function stairSlab(back, end, level, y, rise, width, returns = false) {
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
  const tiles = Math.round(width / 1.25);
  const courses = section.map(([z, h, v]) => {
    const half = width / 2 + (returns ? z - end : 0);
    return [[-half, h, z, 0, v], [half, h, z, tiles, v]];
  });
  for (let i = 1; i < courses.length; i++) {
    const [a, b] = courses[i - 1], [c, d] = courses[i];
    face(a, b, c, d);
    if (!returns) continue;
    const side = ([x, h, z, , v]) => [x, h, z, z / 1.25, v];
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
export function stoneLanding(f, flags, back, front, level) {
  const depth = front - back;
  const g = new THREE.PlaneGeometry(f.width, depth).rotateX(-Math.PI / 2);
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, f.width / 2.5 * uv.getX(i), Math.round(depth / 1.25) * 0.5 * uv.getY(i));
  }
  const [x, z] = f.at((front + back) / 2);
  flags.add(g, x, level, z, f.turn);
}

// Three brick fields set flush into a stone frame. Carry the joints
// under the rails to the bottom, then fan out towards the Bute walk.
// Cut the paving out of the frame so the two surfaces meet edge to edge.
export function grandLanding(f, { flags, brick }, back, front, level, flare = 0) {
  const half = f.width / 2, rail = f.charlotte ? 5.18 : half / 2;
  const outline = (l, r, inset, spread) => [
    f.at(back + inset, l), f.at(back + inset, r),
    f.at(front - inset, r + spread), f.at(front - inset, l - spread),
  ];
  const edge = f.charlotte ? 1.5 * PAVER : 2 * PAVER;
  const fields = [
    outline(-half + edge, -rail - edge, edge, 0),
    outline(-rail + edge, rail - edge, edge, 0),
    outline(rail + edge, half - edge, edge, 0),
  ];
  const pavers = new Flat();
  for (const field of fields) pavers.shape(field);
  brick.add(pavers.geometry(16 * PAVER), 0, level, 0);
  const frame = new Flat().shape(outline(-half, half, 0, flare), fields).geometry();
  const { position, uv } = frame.attributes;
  for (let i = 0; i < position.count; i++) {
    const dx = position.getX(i) - f.top[0], dz = position.getZ(i) - f.top[1];
    uv.setXY(i, (dx * f.v - dz * f.u) / 2.5, (dx * f.u + dz * f.v - back) / 2.5);
  }
  flags.add(frame, 0, level, 0);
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
  const profile = f.profile.map(([t, y]) => [Math.max(inset, Math.min(f.end - inset, t)), y]);
  barrier(f, colliders, 'rail', inset, f.end - inset, offset, f.charlotte ? 0.17 : 0.1);
  for (let i = 1; i < profile.length; i++) {
    const [a, y0] = profile[i - 1], [b, y1] = profile[i];
    const len = b - a, slope = (y1 - y0) / len;
    const [x, z] = f.at((a + b) / 2, offset);
    const h = (y0 + y1) / 2;
    const beam = (batch, width, bottom, top) => {
      batch.add(casting([[h + bottom, width, len, 0, 0, slope], [h + top, width, len, 0, 0, slope]], 0.008),
        x, 0, z, f.turn);
    };
    if (f.charlotte) {
      // Sloping cast stringers carry the rail down the two side aisles.
      // Cut the wedges down into the steps to close each sawtooth.
      beam(stone, 0.29, -0.16, 0.16);
      beam(trim, 0.27, 0.16, 0.19);
      beam(cap, 0.34, 0.19, 0.26);
    }
    beam(trim, 0.15, 0.77, 0.94);
    beam(rails, 0.175, 0.94, 1.005);
    beam(rails, 0.163, 0.79, 0.85);
    const n = Math.ceil(len / 1.84);
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      // Set sockets back from the nosing so their whole base bears on stone.
      const station = a + j * len / n;
      const step = f.steps.find(s => station <= s.end);
      const t = f.charlotte ? station : Math.min(step.end - 0.105, Math.max(step.start + 0.105, station));
      const [px, pz] = f.at(t, offset);
      const y = f.charlotte ? y0 + slope * (t - a) + 0.26 : step.y;
      rails.box(0.079, y0 + slope * (t - a) + 0.8 - y, 0.087, px, y, pz, f.turn);
      if (f.charlotte) {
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
    shadows.pad(x, y, z, f.charlotte ? 0.3 : 0.12, b - a, f.turn, 0.25, f.charlotte ? 0.52 : 0.28);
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
      const [x, z] = f.at(t, offset + row * side * 0.53);
      const h = (row === 1 ? 0.57 : 0.345) + 0.065 * Math.cos(seed);
      const mound = new THREE.IcosahedronGeometry(1, 1).scale(0.68, h, pitch * 0.71);
      shrubs.add(mound, x, y + h * 0.43, z, f.turn + Math.cos(seed) * 0.18);
      shadows.pad(x, y - 0.013, z, 0.89, pitch * 0.8, f.turn, 0.47, 0.58);
      const [u, v] = f.at(t + pitch * 0.21, offset + row * side * 0.89);
      const lobe = new THREE.IcosahedronGeometry(1, 0).scale(0.44, h * 0.68, 0.48);
      garden.add(tinted(lobe, leafTints[j % 3]), u, y + h * 0.58, v, seed);
    }
  }
  for (const sign of [-1, 1]) {
    const run = Math.round((len - 1.15) / 0.49);
    for (let j = 0; j < run; j++) {
      const t = a + 0.58 + (j + 0.5) * (len - 1.16) / run;
      const [x, z] = f.at(t, offset + sign * 1.42);
      shadows.disc(x, y, z, 0.09, 0.243, 0.51, 8, 0.011);
      const flower = j % 3 === 1 ? null : flagColors[j < run / 2 ? 4 : 3];
      tuft(garden, x, y, z, flower ? 0.276 : 0.36, t * 3.78, flower);
    }
    for (let j = -3; j <= 3; j++) {
      const [x, z] = f.at(sign < 0 ? a + 0.59 : b - 0.59, offset + j * 0.41);
      shadows.disc(x, y, z, 0.09, 0.24, 0.51, 8, 0.011);
      tuft(garden, x, y, z, j % 2 ? 0.31 : 0.35, j * 4.7 + a, j % 2 ? flagColors[3] : flagColors[4]);
    }
  }
}

// Retain the lawns in three broad courses on either side of the
// stair. Each return drops at the nose of the next terrace.
function wing(f, side, parts, colliders, shadows, street) {
  const { trim, stone, cap, walls, garden } = parts;
  const width = 4.1, offset = side * (f.width / 2 + 0.44 + width / 2);
  const levels = f.steps.filter(s => s.landing);
  const last = f.end - 0.86;
  barrier(f, colliders, 'planter', 0.5, last, offset, width / 2);
  levels.forEach(({ start, y }, i) => {
    const a = i ? start : 0.5, b = levels[i + 1]?.start ?? last;
    const [x, z] = f.at((a + b) / 2, offset);
    const len = b - a, rim = y + 0.54;
    const box = (batch, w, d, bottom, top) => batch.box(w, top - bottom, d, x, bottom, z, f.turn);
    box(trim, width - 0.21, len - 0.14, street, street + 0.16);
    box(stone, width - 0.076, len - 0.06, street + 0.16, street + 0.234);
    // Batter the ribbed precast sides out towards the coping. Keep
    // the foot and the entire overhang within the planted strip.
    const fascia = casting([
      [street + 0.234, width - 0.52, len - 0.42, 0, 0, 0, 0.43],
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
    shadows.pad(x, street, z, width - 0.21, len - 0.14, f.turn, 0.16, 0.84);
    shadows.pad(x, street, z, width - 0.09, len, f.turn, 0.72, 0.37);
    planting(f, side, offset, a, b, rim, parts, shadows);
  });
}

// The street side of the Charlotte parapet steps down at each
// stair. The heels stay on the retaining strip. Only the upper
// troughs cantilever out over the brick verge, clear of the walk.
export function charlotteWall(parts, point, first, length, turn, street, shadows) {
  const { walls, cap, stone, trim, border } = parts;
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
    course(cap, head, head + 0.09, w, 0.92, 0.42);
    course(trim, head + 0.09, head + 0.105, w - 0.32, 0.56, 0.48);
    const n = Math.ceil(w / 0.86), spacing = (w - 0.83) / n;
    for (let k = 0; k < n; k++) {
      const seed = t + 4.2 * k;
      const [px, pz] = point(t + (k - (n - 1) / 2) * spacing, 0.54);
      const h = 0.26 + 0.06 * step + 0.078 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).scale(spacing * 0.8, h, 0.34);
      border.add(tinted(crown, leafTints[k % 2 ? 4 : 0]), px, head + 0.14 + h * 0.42, pz, turn);
      const [sx, sz] = point(t + (k - n / 2) * spacing, 0.71);
      const spray = new THREE.IcosahedronGeometry(1, 0).scale(0.39, h * 0.82, 0.29);
      border.add(tinted(spray, leafTints[(i + k) % 3]), sx, head + 0.18, sz, turn);
    }
    shadows.pad(x, street, z, w - 0.22, 0.63, turn, 1.45, 0.47);
  }
}

export function grandStair(f, parts, group, shadows, colliders, street) {
  grandLanding(f, parts, f.end - 0.024, f.end + 4.8, street + 0.006, 1.14);
  const garden = new Parts(), shrubs = new Parts();
  for (const side of [-1, 1]) {
    divider(f, side * f.width / 4, parts, shadows, colliders);
    wing(f, side, { ...parts, garden, shrubs }, colliders, shadows, street);
  }
  group.add(garden.mesh(planterFinish(), 'Monticello planting borders'), shrubs.mesh(hedge(), 'Stepped entrance hedges'));
}

// Continue the three aisles to the street. The stone shoulders flare
// across the flat walk and stop just inside the granite gutter.
export function charlotteStair(f, parts, shadows, colliders, street) {
  grandLanding(f, parts, f.end - 0.024, f.end + 4.14, street + 0.006, 1.36);
  for (const side of [-1, 1]) divider(f, side * 5.18, parts, shadows, colliders);
}
