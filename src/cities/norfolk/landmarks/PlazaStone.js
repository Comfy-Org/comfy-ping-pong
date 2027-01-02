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

// The corrugated aggregate and precast coping wrap the secondary
// entrances too (Virginia DHR 122-5968, section 7). Scale the flutes
// by the length of each cast face rather than by the number of steps.
function flutedWing(walls, sections, x, z, turn, street) {
  const panel = casting(sections, 0.036);
  const { position, uv } = panel.attributes;
  for (let k = 0; k < uv.count; k++) {
    uv.setXY(k, 0.5 + uv.getX(k) * 4 / 2.56, (position.getY(k) - street) / 2.5);
  }
  walls.add(panel, x, 0, z, turn);
}

// On the narrow approaches the outer wall steps in above a granite
// foot, then flares out under the sill. Keep the entire section inside
// the two existing 44 cm strips, even at the shoulders of the piers.
export function cheekStones({ cap, trim, stone, walls }, f, offset, a, b, y, slope, street, n) {
  const span = b - a, pitch = span / n;
  const [x, z] = f.at(a + span / 2, offset);
  const centre = y + slope * span / 2;
  const foot = b === f.end;
  if (foot) {
    stone.add(casting([
      [street + 0.12, 0.414, span, 0, 0], [street + 0.22, 0.414, span, 0, 0],
      [centre + 0.24, 0.34, span - 0.08, 0, -0.04], [centre + 0.41, 0.438, span, 0, 0],
    ], 0.048), x, 0, z, f.turn);
  } else {
    // Recess the backing behind the open joints. The footing stays
    // horizontal under both runs, the upper beam follows the rail.
    const inside = -Math.sign(offset) * 0.048;
    trim.add(casting([
      [street + 0.13, 0.344, span, inside, 0], [centre + 0.32, 0.344, span, inside, 0, slope],
    ], 0.006), x, 0, z, f.turn);
    cast(stone, x, centre, z, f.turn, [
      [0.294, 0.336, span], [0.355, 0.428, span], [0.41, 0.428, span],
    ], slope);
  }
  cast(trim, x, centre, z, f.turn, [[0.41, 0.35, span], [0.49, 0.35, span]], slope);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * pitch, top = y + slope * t;
    const [u, v] = f.at(a + t, offset);
    const d = pitch - 0.018;
    if (!foot) {
      flutedWing(walls, [
        [street + 0.14, 0.396, d, 0, 0],
        [street + 0.21, 0.396, d, 0, 0],
        [top + 0.18, 0.288, d, 0, 0, slope],
        [top + 0.308, 0.362, d, 0, 0, slope],
      ], u, v, f.turn, street);
    }
    cast(cap, u, top, v, f.turn, [
      [0.45, 0.37, d], [0.477, 0.44, d], [0.555, 0.44, d], [0.574, 0.402, d - 0.024],
    ], slope);
  }
}

// The south parapet returns down each flight as a fluted concrete
// wing. Keep its broad head level over the landing, then rake the
// coping down to a short, flat stop. The ledge and the flared heels
// stay within the same 44 cm strip as the stair wall.
export function stairWing({ walls, stone, cap, trim, rails }, f, offset, street) {
  const { turn, end } = f;
  const head = f.steps[0].end - f.run / 2, toe = end - f.run;
  const low = f.steps.at(-1).y;
  const profile = [[0, 0], [head, 0], [toe, low], [end, low]];
  const at = t => f.at(t, offset);
  const [mx, mz] = at(toe / 2);
  trim.box(0.346, 0.134, toe, mx, street, mz, turn);

  for (let i = 1; i < profile.length; i++) {
    const [a, y] = profile[i - 1], [b, h] = profile[i];
    const slope = (h - y) / (b - a);
    const n = Math.ceil((b - a) / 1.42), pitch = (b - a) / n;
    const [x, z] = at((a + b) / 2), centre = (h + y) / 2;
    const foot = i === profile.length - 1;
    if (foot) {
      // A splayed end pier closes the full depth of the last cap.
      stone.add(casting([
        [street, 0.42, b - a, 0, 0], [street + 0.18, 0.42, b - a, 0, 0],
        [low + 0.39, 0.36, b - a - 0.046, 0, -0.023], [low + 0.68, 0.436, b - a, 0, 0],
      ], 0.032), x, 0, z, turn);
    } else {
      // A recessed spine shows through the vertical panel joints.
      trim.add(casting([
        [street + 0.13, 0.286, b - a, 0, 0],
        [centre + 0.68, 0.286, b - a, 0, 0, slope],
      ], 0.006), x, 0, z, turn);
    }
    cast(trim, x, centre, z, turn, [[0.68, 0.368, b - a], [0.736, 0.368, b - a]], slope);
    cast(rails, x, centre, z, turn, [
      [0.97, 0.096, b - a], [1.04, 0.096, b - a], [1.06, 0.072, b - a],
    ], slope);
    for (let j = 0; j < n; j++) {
      const mid = a + pitch * (j + 0.5), depth = pitch - 0.018;
      const top = y + (mid - a) * slope;
      const [u, v] = at(mid);
      if (!foot) {
        // Tuck the foot under the wider upper panels. Scale the
        // vertical ribs by physical length, even on the short returns.
        flutedWing(walls, [
          [street + 0.134, 0.32, depth, 0, 0],
          [street + 0.235, 0.32, depth, 0, 0],
          [top + 0.36, 0.344, depth, 0, 0, slope],
          [top + 0.49, 0.414, depth, 0, 0, slope],
          [top + 0.68, 0.414, depth, 0, 0, slope],
        ], u, v, turn, street);
      }
      cast(cap, u, top, v, turn, [
        [0.72, 0.37, depth], [0.746, 0.44, depth], [0.825, 0.44, depth], [0.84, 0.41, depth - 0.018],
      ], slope);
      const station = foot ? end - 0.094 : Math.max(0.094, a + j * pitch);
      const [px, pz] = at(station);
      cast(rails, px, y + slope * (station - a), pz, turn,
        [[0.824, 0.095, 0.1], [0.98, 0.072, 0.084]], slope);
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
export const COPING_DEPTH = 0.83;
export function poolCoping(batch, x, z, w, d, pitch) {
  const depth = COPING_DEPTH, courses = [];
  for (const end of [false, true]) {
    const length = end ? d - 2 * depth : w;
    const offset = ((end ? w : d) - depth) / 2;
    const count = Math.round(length / pitch), span = length / count;
    courses.push({ length, span });

    // The pool reads as a single deep ring on a narrow shadow joint.
    // Recess the foot below the drip and ease just the two top arrises.
    // Local +Z always faces the promenade, -Z the water.
    const unit = casting([
      [0.056, span - 0.036, depth - 0.115, 0, 0],
      [0.069, span - 0.026, depth - 0.115, 0, 0],
      [0.078, span - 0.014, depth - 0.018, 0, 0],
      [0.089, span - 0.012, depth, 0, 0],
      [0.355, span - 0.012, depth, 0, 0],
      [0.424, span - 0.012, depth, 0, 0],
      [0.434, span - 0.02, depth - 0.012, 0, 0],
      [0.438, span - 0.032, depth - 0.024, 0, 0],
    ], 0.007, [0.28, 0.39, 0.65, 0.92, 1, 1, 1, 1]);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * span - length / 2;
      const slab = unit.clone();
      const { position, normal, uv, color } = slab.attributes;
      for (let k = 0; k < position.count; k++) {
        const a = position.getX(k), b = position.getZ(k), h = position.getY(k);
        const top = normal.getY(k) > 0.7;
        // Keep the chip size in metres on both cut ends and long faces.
        uv.setXY(k, u + (Math.abs(normal.getX(k)) > 0.7 ? b : a), top ? b : h);
        const wet = normal.getZ(k) < -0.7 ? 1 - THREE.MathUtils.smoothstep(h, 0.355, 0.424) : 0;
        const value = color.getX(k) * (1 - wet * 0.54);
        color.setXYZ(k, value, value * (top ? 1 : 0.87), value * (top ? 1 : 0.65));
      }
      const turn = end ? Math.PI / 2 : 0;
      batch.add(slab.clone(), x + (end ? offset : u), 0, z + (end ? -u : offset), turn);
      batch.add(slab, x - (end ? offset : u), 0, z - (end ? -u : offset), turn + Math.PI);
    }
  }
  return courses;
}

// Two tapered coping stones per side of the octagonal apron. Saw the
// ends on radii and ease the top and bottom edges back from the joint.
function wellCap() {
  const profile = [[0.785, 1.51, 0.015], [0.808, 1.62, 0], [0.92, 1.62, 0], [0.943, 1.597, 0.012]];
  const g = new THREE.BoxGeometry(1, 1, 1, 3, profile.length - 1, 1);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const [y, outer, bevel] = profile[Math.round((p.getY(i) + 0.5) * (profile.length - 1))];
    const r = p.getZ(i) > 0 ? outer : 1.33 + bevel;
    const a = p.getX(i) * (Math.PI / 8 - (0.012 + bevel * 2) / r);
    p.setXYZ(i, r * Math.sin(a), y, r * Math.cos(a));
    // Keep the texture's straight slab joint off the curved surface.
    uv.setX(i, 0.04 + 0.92 * uv.getX(i));
  }
  const unit = g.toNonIndexed();
  unit.computeVertexNormals();
  return unit;
}

// Put the recess at the dark stroke of each flute. One turn spans
// two repeats of the ribbed concrete, eight flutes per coping stone.
function wellDrum() {
  const g = new THREE.LatheGeometry([new THREE.Vector2(1.48, 0.135), new THREE.Vector2(1.56, 0.742)], 128 * 3);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / 2);
    const t = Math.floor(j / 3) + [0.125, 0.32, 0.93][j % 3];
    const a = t * Math.PI / 64;
    const r = (i % 2 ? 1.56 : 1.48) - (j % 3 ? 0 : 0.014);
    p.setXYZ(i, r * Math.sin(a), p.getY(i), r * Math.cos(a));
    uv.setX(i, t / 64);
  }
  // Split the UV at each repeat so the clamped map never runs back
  // through all the flutes on the last facet.
  const drum = g.toNonIndexed();
  const tex = drum.attributes.uv;
  for (let i = 0; i < tex.count; i++) tex.setX(i, tex.getX(i) - Math.floor(i / (64 * 3 * 6)));
  drum.computeVertexNormals();
  return drum;
}

export function treeWell({ planters, dark, stone, green }, x, z) {
  const lathe = section => {
    const points = section.map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(points, 48).toNonIndexed();
    g.computeVertexNormals();
    dark.add(g, x, 0, z);
  };
  // A recessed toe at the paving and a dark bed behind the cap joints.
  lathe([[1.49, 0], [1.49, 0.04], [1.54, 0.053], [1.54, 0.099],
    [1.505, 0.126], [1.505, 0.14], [1.45, 0.14]]);
  lathe([[1.53, 0.73], [1.562, 0.742], [1.523, 0.756], [1.523, 0.785],
    [1.586, 0.814], [1.586, 0.917], [1.343, 0.917]]);
  planters.add(wellDrum(), x, 0, z);
  const unit = wellCap();
  for (let i = 0; i < 16; i++) stone.add(unit.clone(), x, 0, z, (i + 0.5) * Math.PI / 8);
  green.add(new THREE.CircleGeometry(1.36, 48).rotateX(-Math.PI / 2), x, 0.831, z);
}
