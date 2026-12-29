import * as THREE from 'three';
import { casting } from './parts.js';

// The upper terrace and the three landings below it share this edge.
// Intersect the west run of the podium with an east-west paving course.
export function westRim(ring) {
  const rim = ring.slice(1, 8);
  const xAt = z => {
    const i = rim.findIndex(p => p[1] <= z);
    const [x, a] = rim[i - 1], [u, b] = rim[i];
    return x + (u - x) * (z - a) / (b - a);
  };
  return { rim, xAt };
}

// Stack rectangular sections [height, width, depth] with sharp arrises.
// The sloping versions follow the stair cheeks, including their flat landings.
function cast(batch, x, y, z, turn, sections, slope = 0) {
  const rows = sections.length - 1;
  const block = new THREE.BoxGeometry(1, 1, 1, 1, rows, 1);
  const p = block.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [h, w, d] = sections[Math.round((p.getY(i) + 0.5) * rows)];
    const v = d * p.getZ(i);
    p.setXYZ(i, w * p.getX(i), h + v * slope, v);
  }
  const g = block.toNonIndexed();
  g.computeVertexNormals();
  batch.add(g, x, y, z, turn);
}

// Individual coping units, flush with the original head of the cheek.
// Joints end at the changes of pitch, directly under the bronze sockets.
export function cheekStones({ cap, trim, stone }, f, offset, a, b, y, slope, base, n) {
  const length = (b - a) / n;
  // On the sidewalk face, break the fluting at the landings and
  // every second cap joint. Shorten the ribs towards the lower end.
  for (let i = 0; i <= n; i++) {
    const last = i === n && b === f.end;
    if (!last && (i === n || i % 2)) continue;
    const t = Math.min(b - a - 0.16, Math.max(0.16, i * length));
    const [x, z] = f.at(a + t, offset);
    const h = y + slope * t + 0.32 - base;
    cast(stone, x, base, z, f.turn, [
      [0, 0.44, 0.26], [h * 0.62, 0.42, 0.18], [h, 0.44, 0.31],
    ]);
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * length;
    const [x, z] = f.at(a + t, offset);
    const d = length - 0.014;
    cast(cap, x, y + slope * t, z, f.turn, [
      [0.45, 0.37, d], [0.477, 0.44, d], [0.555, 0.44, d], [0.574, 0.402, d - 0.024],
    ], slope);
    if (i) {
      const u = i * length, [sx, sz] = f.at(a + u, offset);
      cast(trim, sx, y + slope * u, sz, f.turn, [[0.447, 0.38, 0.015], [0.551, 0.38, 0.015]], slope);
    }
  }
}

// The Monticello lawn walls fold back under the coping. Each precast
// unit has a broad inclined face, two splays and a recessed granite
// joint. Local -Z faces the street. Keep the toes inside the plinth.
function lawnBay({ stone, walls }, at, t, span, turn, base) {
  const pitch = (span - 0.54) / 3;
  for (let j = -1; j <= 1; j++) {
    const [x, z] = at(t + j * pitch);
    walls.pier(x, z, turn, [
      [base + 0.31, pitch - 0.032, 0.24, 0, -0.083],
      [base + 0.48, pitch - 0.032, 0.24, 0, -0.083],
      [0.12, pitch - 0.16, 0.24, 0, -0.015],
    ]);
    for (const side of [-1, 1]) {
      stone.pier(x, z, turn, [
        [base + 0.31, 0.095, 0.18, side * (pitch / 2 - 0.065), -0.14],
        [-0.4, 0.075, 0.16, side * (pitch / 2 - 0.09), -0.115],
        [0.12, 0.22, 0.21, side * (pitch / 2 - 0.145), -0.11],
      ]);
    }
  }
  const [x, z] = at(t);
  cast(stone, x, 0, z, turn, [
    [0.105, span - 0.024, 0.35], [0.195, span - 0.024, 0.46],
    [0.265, span - 0.024, 0.46],
  ]);
}

// A parapet is seen from two levels. At the street, fluted panels
// sit back between splayed piers. At the upper walk the same piers
// carry an open bronze rail over a continuous, chamfered stone sill.
export function parapet(parts, point, first, length, turn, base, lawn = false) {
  const { rails, walls, cap, trim, stone } = parts;
  const count = Math.max(1, Math.round(length / (lawn ? 3.85 : 4.6))), span = length / count;
  const at = (t) => point(first + t);
  const box = (batch, t, y, w, h, d) => {
    const [x, z] = at(t);
    batch.box(w, h, d, x, y, z, turn);
  };
  const mid = length / 2;
  box(trim, mid, base, length, 0.17, 0.45);
  box(stone, mid, base + 0.17, length, 0.14, 0.42);
  box(trim, mid, base + 0.31, length, 0.46 - (base + 0.31), 0.24);
  box(stone, mid, 0.27, length, 0.11, 0.47);
  if (length < 0.85) {
    box(walls, mid, base + 0.35, length, 0.21 - (base + 0.35), 0.36);
    box(cap, mid, 0.46, length, 0.11, 0.55);
    return;
  }

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) * span;
    // Leave a dark reveal above and below each panel.
    if (lawn) lawnBay(parts, at, t, span, turn, base);
    else box(walls, t, base + 0.355, span - 0.36, 0.21 - (base + 0.355), 0.328);
    const [x, z] = at(t);
    cast(cap, x, 0, z, turn, [
      [0.434, span - 0.022, 0.45], [0.472, span - 0.022, 0.57],
      [0.548, span - 0.022, 0.57], [0.57, span - 0.058, 0.526],
    ]);
    if (span > 2) {
      for (const side of [-1, 1]) {
        const seat = t + side * span / 6;
        box(trim, seat, 0.57, 0.145, 0.04, 0.145);
        box(rails, seat, 0.61, 0.057, 0.45, 0.057);
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const end = i === 0 || i === count;
    // Square returns close the corners between adjoining wall runs.
    const w = end ? 0.32 : 0.42;
    const waist = end || lawn ? w : w * 0.66;
    const t = Math.min(length - w / 2, Math.max(w / 2, i * span));
    const [x, z] = at(t);
    // Widen only across the face. The front edge stays inside the
    // existing retaining strip even at the flared head of the pier.
    cast(stone, x, 0, z, turn, [
      [base + 0.16, w, 0.47], [base + 0.42, w, 0.47],
      [base + 0.67, waist, 0.45], [-0.33, waist, 0.45],
      [0.266, end ? w : 1.08, 0.48], [0.34, end ? w : 1.08, 0.48],
    ]);
    if (end || i % 2 === 0) {
      cast(stone, x, 0, z, turn, [
        [0.56, w, 0.44], [0.66, w, 0.44], [0.955, w * 0.72, 0.29],
        [1.02, w * 0.72, 0.29],
      ]);
    } else {
      box(rails, t, 0.555, 0.079, 0.505, 0.079);
    }
  }
  box(rails, mid, 0.782, length, 0.046, 0.056);
  box(rails, mid, 1.013, length, 0.073, 0.095);
}

// The long sides run through the corners. Stop the two short returns
// just inside them, leaving the granite bed visible between stones.
export const COPING_DEPTH = 1.06;
export function poolCoping(batch, x, z, w, d, pitch) {
  const depth = COPING_DEPTH, courses = [];
  for (const end of [false, true]) {
    const length = end ? d - 2 * depth : w;
    const offset = ((end ? w : d) - depth) / 2;
    const count = Math.round(length / pitch), span = length / count;
    courses.push({ length, span });

    // A small undercut above the fascia and two eased edges round the
    // sawn top. Confine the aggregate to the middle of the texture since
    // the gaps between these blocks already form the mortar joints.
    const unit = casting([
      [0.283, span - 0.034, depth - 0.072, 0, 0],
      [0.305, span - 0.02, depth - 0.026, 0, 0],
      [0.315, span - 0.02, depth - 0.026, 0, 0],
      [0.323, span - 0.016, depth, 0, 0],
      [0.413, span - 0.016, depth, 0, 0],
      [0.43, span - 0.028, depth - 0.018, 0, 0],
      [0.438, span - 0.05, depth - 0.044, 0, 0],
    ], 0.012);
    const { position, normal, uv } = unit.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = Math.abs(normal.getX(i)) > 0.7 ? position.getZ(i) / depth : position.getX(i) / span;
      const v = Math.abs(normal.getY(i)) > 0.7 ? position.getZ(i) / depth : (position.getY(i) - 0.36) * 2;
      uv.setXY(i, 0.5 + 0.92 * u, 0.5 + 0.92 * v);
    }
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * span - length / 2;
      for (const v of [-offset, offset]) {
        batch.add(unit.clone(), x + (end ? v : u), 0, z + (end ? u : v), end ? Math.PI / 2 : 0);
      }
    }
  }
  return courses;
}

// Turn the profile of the tree wells around the trunk. The radial
// joints in the coping fall between groups of flutes on the bowl.
export function treeWell({ planters, dark, stone, green }, x, z) {
  const lathe = (batch, section, repeats = 1) => {
    const g = new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r, y)), 24);
    const { uv } = g.attributes;
    // The fluting texture clamps at its edges. Mirror the two halves
    // around the drum, keeping the coping on its own repeating grid.
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      uv.setX(i, batch === planters ? Math.abs(2 * u - 1) : u * repeats);
    }
    const folded = g.toNonIndexed();
    folded.computeVertexNormals();
    batch.add(folded, x, 0, z);
  };
  // A broad foot meets the brick. Recess only the joint under the cap
  // so the drums keep their weight when seen in a row across the walk.
  lathe(dark, [[1.54, 0], [1.54, 0.072], [1.47, 0.11]]);
  lathe(planters, [[1.47, 0.11], [1.49, 0.18], [1.56, 0.742]]);
  lathe(dark, [[1.56, 0.742], [1.51, 0.752], [1.51, 0.785]]);
  lathe(stone, [[1.51, 0.785], [1.62, 0.808], [1.62, 0.917],
    [1.594, 0.943], [1.355, 0.943], [1.33, 0.819]], 12);
  green.add(new THREE.CircleGeometry(1.36, 24).rotateX(-Math.PI / 2), x, 0.831, z);
}
