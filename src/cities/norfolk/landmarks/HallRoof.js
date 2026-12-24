import * as THREE from 'three';
import { roofDeck } from '../materials.js';
import { Parts } from './parts.js';
import { ROOF } from './HallColonnade.js';

export const STAGE_TOP = 27.35;
const TERRACE = ROOF - 0.31;

// Keep a metre-wide roll on all three roofs. A single UV square on
// each box stretched the joints to three different scales. Run the
// sheets down the barrel slope, across the surrounding flat terrace.
function membrane(decks, g, x, y, z, cross, tone) {
  const { position, uv } = g.attributes;
  const light = [];
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i);
    uv.setXY(i, (cross ? v : u) / 32, (cross ? u : v) / 32);
    const k = tone(u, v);
    light.push(k, k, k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(light, 3));
  decks.add(g, x, y, z);
}

// A shallow barrel over the auditorium. In plan only the end facing
// Scope bows out. Keep the rear straight where the fly tower meets it.
// Use the same section for the stone courses, roof membrane and coping
// so their joints stay aligned right round the curved front.
function enclosure({ concrete, shade, trim }, decks, shadows, { x, z, w, d, top, bow = 0, rise = 0 }) {
  const a = w / 2, b = d / 2;
  const arch = v => 1 - (v / b) ** 2;
  // Sweep the plaza wall in plan independently of the much flatter
  // roof section. Keep the wall thickness constant through its returns.
  const radius = bow ? (b * b + bow * bow) / (2 * bow) : 0;
  const span = (u, v) => {
    if (!bow) return u;
    const sweep = Math.sqrt(radius * radius - v * v) - (radius - bow);
    return u - sweep * THREE.MathUtils.smoothstep(a - u, 0, w - 1.6);
  };
  function piece(batch, left, right, from, to, base, head, curveBase = false, curveHead = true) {
    const slices = bow ? Math.ceil((to - from) / 0.85) : 1;
    const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, slices);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = from + (to - from) * (p.getZ(i) + 0.5);
      const upper = p.getY(i) > 0;
      const crown = (upper ? curveHead : curveBase) ? rise * arch(v) : 0;
      p.setXYZ(i, span(p.getX(i) < 0 ? left : right, v), (upper ? head : base) + crown, v);
    }
    g.computeVertexNormals();
    // Cast panels above the arcade have a horizontal board grain.
    // Keep its pitch in metres, including on the two short returns.
    if (batch === concrete) {
      const { normal, uv } = g.attributes, colors = [];
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getZ(i), y = p.getY(i);
        const run = Math.abs(normal.getX(i)) > 0.5 ? v : u;
        uv.setXY(i, y / 4, run / 8);
        const light = (bow ? 0.81 : 0.73) * (y < TERRACE + 0.6 ? 0.66 : 1);
        colors.push(light, light, light);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    }
    batch.add(g, x, 0, z);
  }

  const foot = bow ? b : b + 1.82;
  function rim(batch, width, offset, base, head, curved, halfSpan = b) {
    const outer = offset + width / 2;
    for (const side of [-1, 1]) {
      const u = side * (a + offset), v = side * (halfSpan + offset);
      piece(batch, u - width / 2, u + width / 2, -halfSpan - outer, halfSpan + outer, base, head, curved, curved);
      piece(batch, -a - outer + width, a + outer - width, v - width / 2, v + width / 2, base, head, curved, curved);
    }
  }

  // The stage loft has a recessed upper storey above a projecting
  // belt. On the auditorium the precast skin runs up to the dark cap.
  const sill = TERRACE + 0.34, head = top - 0.26;
  const split = head - 2.28;
  piece(trim, -a, a, -b, b, TERRACE - 0.05, top - 0.38);
  rim(trim, bow ? 0.36 : 0.68, 0, TERRACE, sill, false, foot);
  function course(depth, base, cap, halfSpan = b) {
    const bays = Math.round(2 * halfSpan / 4.1), runs = Math.round(w / 4.1);
    const pitch = 2 * halfSpan / bays;
    const joint = 0.014;
    for (const side of [-1, 1]) {
      const u = side * a, v = side * halfSpan;
      for (let i = 0; i < bays; i++) {
        const start = -halfSpan + i * pitch;
        piece(concrete, u - depth, u + depth, start + joint, start + pitch - joint, base, cap);
      }
      for (let i = 0; i < runs; i++) {
        const start = -a + i * w / runs;
        piece(concrete, start + joint, start + w / runs - joint, v - depth, v + depth, base, cap);
      }
      // Fold the dark coping down at the ends of the curved screen.
      for (const end of [-a, a]) {
        const edge = bow && end < 0 ? trim : concrete;
        piece(edge, end - depth - 0.02, end + depth + 0.02,
          v - depth - 0.02, v + depth + 0.02, base, cap);
      }
    }
  }
  if (bow) {
    course(0.15, sill, head);
  } else {
    // Step the fly loft in at both ends. The two broad shoulders
    // terminate at the belt above the stage wall, below the vent deck.
    for (const side of [-1, 1]) {
      const v = side * (foot + b) / 2, half = (foot - b) / 2;
      piece(trim, -a, a, v - half, v + half, TERRACE, split - 0.16);
      piece(trim, -a - 0.35, a + 0.35, v - half - 0.34, v + half + 0.34, split - 0.045, split + 0.08);
    }
    course(0.31, sill, split - 0.16, foot);
    rim(shade, 0.45, 0.14, split - 0.16, split - 0.045, false, foot);
    course(0.1, split + 0.08, head);
  }
  // Fold both legs of the cap over the parapet. Keep the outside
  // leg proud of the panel faces even at the crown of the barrel.
  rim(trim, 0.56, -0.06, head, top, true);
  rim(trim, 0.13, 0.19, head - 0.07, top - 0.04, true);
  rim(shade, 0.25, -0.43, top - 0.37, top - 0.22, true);

  // Lay the rolls on the curved surface itself. A graduated edge band
  // follows the parapet, so the perimeter stays the same width even
  // where the western wall sweeps outward over the foyer.
  const surface = new THREE.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)).rotateX(-Math.PI / 2);
  const p = surface.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i);
    p.setXYZ(i, span(u, v), top - 0.31 + rise * arch(v), v);
  }
  surface.computeVertexNormals();
  membrane(decks, surface, x, 0, z, false, (u, v) => {
    const edge = Math.min(b - Math.abs(v), a - u, u - span(-a, v));
    const light = THREE.MathUtils.smoothstep(edge, 0, 2.8);
    // The broad field falls into parallel drainage strips at the
    // two low sides, just inside the perimeter walk.
    const gutter = Math.max(0, 1 - Math.abs(b - Math.abs(v) - 1.8) / 1.1);
    return (bow ? 0.96 : 1.19) * (0.48 + 0.52 * light) * (1 - 0.19 * gutter);
  });

  // Slab walks around the upper membrane and the foot of the drum.
  // Split the courses at their real joints rather than tiling a box
  // across the curve. Leave the channel between roofs unobstructed.
  function paving(inset, width, height, follow) {
    const dx = a - inset, dz = (follow ? b : foot) - inset;
    const n = Math.round(2 * dz / 1.52), m = Math.round(2 * (dx - width) / 1.52);
    for (const side of [-1, 1]) {
      const u = side * (dx - width / 2), v = side * (dz - width / 2);
      if (follow || side === (bow ? -1 : 1)) {
        for (let i = 0; i < n; i++) {
          const start = -dz + i * 2 * dz / n;
          piece(shade, u - width / 2, u + width / 2, start + 0.026, start + 2 * dz / n - 0.026,
            height - 0.095, height, follow, follow);
        }
      }
      for (let i = 0; i < m; i++) {
        const length = 2 * (dx - width) / m, start = width - dx + i * length;
        piece(shade, start + 0.026, start + length - 0.026, v - width / 2, v + width / 2,
          height - 0.095, height, follow, follow);
      }
    }
  }
  paving(0.66, 0.73, top - 0.236, true);
  paving(-1.22, 0.9, TERRACE + 0.072, false);

  // The access opening faces the lower terrace, just south of the
  // centre line of the bowed end. Its threshold sits on the slab walk.
  if (bow) {
    const left = 3.27, right = 4.58;
    piece(trim, -a - 0.19, -a, left, right, TERRACE + 0.06, TERRACE + 2.42, false, false);
    piece(shade, -a - 0.21, -a - 0.18, left, right, TERRACE + 2.42, TERRACE + 2.57, false, false);
  }

  // Follow the bowed wall with the contact shade on the lower deck.
  const contour = pad => {
    const points = [[a + pad, -foot - pad], [a + pad, foot + pad]];
    const n = bow ? 20 : 1;
    for (let i = 0; i <= n; i++) {
      const v = b * (1 - 2 * i / n);
      points.push([span(-a, v) - pad, v * (foot + pad) / b]);
    }
    return points;
  };
  shadows.patch(x, TERRACE, z, 0, [[contour(0.86), 0.52], [contour(1.37), 0.22], [contour(3.1), 0]]);
}

export function hallRoof(structure, { x, z, w, d }, shadows) {
  const { group, shade, trim, caps } = structure;
  const decks = new Parts();
  const terrace = new THREE.BoxGeometry(w - 0.84, 0.18, d - 0.84, 36, 1, 30);
  membrane(decks, terrace, x, TERRACE - 0.09, z, true, (u, v) =>
    0.83 + 0.54 * THREE.MathUtils.smoothstep(Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v)), 0.4, 3));

  // Estimate the setbacks from the aerial view against the surveyed
  // eaves. The crown rises clear of the fascia across the pool.
  const joint = x + w * 0.21;
  const width = w * 0.495;
  const crown = ROOF + 5.14, depth = d * 0.705, rise = 0.31;
  enclosure(structure, decks, shadows, {
    x: joint - width / 2, z, w: width, d: depth, top: crown, bow: 3.04, rise,
  });

  // The taller fly loft and barrel share a narrow saddle. Close the
  // roof between them below the parapet, leaving the end returns visible.
  const sw = w * 0.213, sd = d * 0.437, gap = 0.79;
  const sx = joint + gap + sw / 2, top = STAGE_TOP - 0.46;
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  trim.box(gap + 0.04, crown - TERRACE - 0.46, sd - 0.74, joint + gap / 2, TERRACE, z);
  shade.box(gap, 0.14, sd - 0.74, joint + gap / 2, crown - 0.46, z);

  // Three banks of low twin-leaf smoke vents. The long ridges run
  // parallel to the stage wall and meet at a narrow standing seam.
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.265, pz = z + j * sd * 0.279;
      trim.box(1.86, 0.28, 3.65, px, top - 0.33, pz);
      shade.box(1.65, 0.16, 3.46, px, top - 0.05, pz);
      trim.box(0.088, STAGE_TOP - top - 0.1, 3.56, px, top + 0.1, pz);
      for (const side of [-1, 1]) {
        caps.pier(px, pz, 0, [
          [top + 0.1, 0.9, 3.56, side * 0.47],
          [STAGE_TOP, 0.055, 3.56, side * 0.067],
        ]);
      }
      shadows.pad(px, top - 0.31, pz, 1.86, 3.65, 0, 0.91);
    }
  }
  // The ventilators sit near the edges of the flat roof. One smaller
  // bank sits on the barrel itself, with its sill let into the slope.
  function ventBank(px, pz, count, y = TERRACE) {
    const length = count * 2.64;
    shade.box(length, 0.42, 1.73, px, y - 0.1, pz);
    trim.box(length - 0.28, 0.09, 1.44, px, y + 0.31, pz);
    for (let j = 0; j < count * 4; j++) {
      const t = px + (j + 0.5) * 0.66 - length / 2;
      caps.box(0.17, 0.11, 1.43, t, y + 0.39, pz);
    }
    if (y === TERRACE) shadows.pad(px, y, pz, length, 1.73, 0, 1.17);
  }
  for (const side of [-1, 1]) {
    const pz = z + side * (d / 2 - 4.32);
    ventBank(x - 0.41 * w, pz, 1);
    ventBank(x + 0.36 * w, pz, side < 0 ? 1 : 2);
  }
  ventBank(sx, z + sd / 2 + 3.89, 2);
  const offset = depth / 2 - 3.4;
  ventBank(joint - 3.1, z - offset, 1, crown - 0.31 + rise * (1 - (2 * offset / depth) ** 2));
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
