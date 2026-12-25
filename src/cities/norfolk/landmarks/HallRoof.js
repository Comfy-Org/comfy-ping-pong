import * as THREE from 'three';
import { roofDeck } from '../materials.js';
import { ROOF } from './HallColonnade.js';

export const STAGE_TOP = 28.65;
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

function barrelSection(half, rise) {
  if (!rise) return () => 0;
  const radius = (half ** 2 + rise ** 2) / (2 * rise);
  return v => Math.sqrt(radius ** 2 - v ** 2) - radius + rise;
}

// A shallow barrel over the auditorium. In plan only the end facing
// Scope bows out. Keep the rear straight where the fly tower meets it.
// Use the same section for the stone courses, roof membrane and coping
// so their joints stay aligned right round the curved front.
function enclosure({ concrete, shade, trim }, decks, shadows, { x, z, w, d, top, bow = 0, rise = 0 }) {
  const a = w / 2, b = d / 2;
  // A circular segment across the clear span. The vertical tangents
  // of the front wall follow their own, much tighter radius in plan.
  const crownAt = barrelSection(b, rise);
  // Sweep the plaza wall in plan independently of the much flatter
  // roof section. Keep the wall thickness constant through its returns.
  const radius = bow ? (b * b + bow * bow) / (2 * bow) : 0;
  const span = (u, v) => {
    if (!bow) return u;
    const sweep = Math.sqrt(radius * radius - v * v) - (radius - bow);
    return u - sweep * THREE.MathUtils.smoothstep(a - u, 0, w - 1.6);
  };
  function piece(batch, left, right, from, to, base, head, curveBase = false, curveHead = true) {
    // Fold the long edges of the precast units into the recessed
    // joint. The two narrow bevels catch the light from the plaza.
    const across = batch === concrete && right - left > 1;
    const along = batch === concrete && to - from > 1;
    const slices = along ? 6 : Math.max(1, Math.ceil((to - from) / (bow ? 0.85 : 4)));
    const rows = batch === concrete ? Math.max(1, Math.ceil((head - base) / 1.1)) : 1;
    const g = new THREE.BoxGeometry(1, 1, 1, across ? 6 : 1, rows, slices);
    const cuts = [0, 0.024, 0.135, 0.5, 0.865, 0.976, 1];
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const tx = p.getX(i) + 0.5, tz = p.getZ(i) + 0.5;
      const bevel = across ? Math.abs(tx - 0.5) === 0.5 : along && Math.abs(tz - 0.5) === 0.5;
      const cut = bevel ? 0.068 : 0;
      const u = THREE.MathUtils.lerp(left + (along ? cut : 0), right - (along ? cut : 0),
        across ? cuts[Math.round(6 * tx)] : tx);
      const v = THREE.MathUtils.lerp(from + (across ? cut : 0), to - (across ? cut : 0),
        along ? cuts[Math.round(6 * tz)] : tz);
      const lo = base + (curveBase ? crownAt(v) : 0);
      const hi = head + (curveHead ? crownAt(v) : 0);
      const y = THREE.MathUtils.lerp(lo, hi, p.getY(i) + 0.5);
      p.setXYZ(i, span(u, v), y, v);
    }
    g.computeVertexNormals();
    // Cast panels above the arcade have a horizontal board grain.
    // Keep its pitch in metres, including on the two short returns.
    if (batch === concrete) {
      const { normal, uv } = g.attributes, colors = [];
      const tone = 0.94 + 0.06 * Math.cos(3.4 * left + 7.1 * from);
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getZ(i), y = p.getY(i);
        const run = Math.abs(normal.getX(i)) > 0.5 ? v : u;
        const margin = along ? Math.min(v - from, to - v) : Math.min(u - left, right - u);
        const joint = across || along ? THREE.MathUtils.smoothstep(margin, 0, 0.16) : 1;
        uv.setXY(i, y / 4, run / 8 + tone);
        const foot = THREE.MathUtils.smoothstep(y, TERRACE, TERRACE + 1.32);
        const lip = THREE.MathUtils.smoothstep(top + crownAt(v) - y, 0.2, 0.92);
        const light = tone * (0.58 + 0.42 * joint) * (0.56 + 0.44 * foot) * (0.74 + 0.26 * lip);
        colors.push(light, light, light);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    }
    batch.add(g, x, 0, z);
  }

  // The fly loft rises as one straight-sided box behind the drum.
  // Return each parapet over its own face, including the curved end.
  function rim(batch, width, offset, base, head, curved) {
    const outer = offset + width / 2;
    for (const side of [-1, 1]) {
      const u = side * (a + offset), v = side * (b + offset);
      piece(batch, u - width / 2, u + width / 2, -b - outer, b + outer, base, head, curved, curved);
      piece(batch, -a - outer + width, a + outer - width, v - width / 2, v + width / 2, base, head, curved, curved);
    }
  }

  // Leave the dark backing visible only in the recessed joints. The
  // concrete runs the full height of the stage ends.
  const sill = TERRACE + 0.34, head = top - 0.26;
  piece(trim, -a, a, -b, b, TERRACE - 0.05, top - 0.38);
  rim(trim, 0.37, 0, TERRACE, sill, false);
  const bays = Math.round(d / 3.64), runs = Math.round(w / 3.64);
  const depth = 0.15, joint = 0.018;
  for (const side of [-1, 1]) {
    const u = side * a, v = side * b;
    for (let i = 0; i < bays; i++) {
      const start = -b + i * d / bays;
      piece(concrete, u - depth, u + depth, start + joint, start + d / bays - joint, sill, head);
    }
    for (let i = 0; i < runs; i++) {
      const start = -a + i * w / runs;
      piece(concrete, start + joint, start + w / runs - joint, v - depth, v + depth, sill, head);
    }
    for (const end of [-a, a]) {
      piece(bow && end < 0 ? trim : concrete, end - depth - 0.02, end + depth + 0.02,
        v - depth - 0.02, v + depth + 0.02, sill, head);
    }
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
    p.setXYZ(i, span(u, v), top - 0.31 + crownAt(v), v);
  }
  surface.computeVertexNormals();
  membrane(decks, surface, x, 0, z, true, (u, v) => {
    const edge = Math.min(b - Math.abs(v), a - u, u - span(-a, v));
    const light = THREE.MathUtils.smoothstep(edge, 0, 2.8);
    // The broad field falls into parallel drainage strips at the
    // two low sides, just inside the perimeter walk.
    const gutter = Math.max(0, 1 - Math.abs(b - Math.abs(v) - 1.8) / 1.1);
    // Broad differences in the finish of the two falls, with a
    // lighter crown and darker runs where they meet the collectors.
    const field = bow ? 0.87 + 0.39 * Math.cos(v * Math.PI / d) ** 4 : 1.23;
    const roll = 0.045 * Math.sin(v * 1.4 + u * 0.12) + 0.03 * Math.cos(u * 0.76 - v * 2.5);
    return (field + roll) * (0.52 + 0.48 * light) * (1 - 0.23 * gutter);
  });

  // Slab walks around the upper membrane and the foot of the drum.
  // Split the courses at their real joints rather than tiling a box
  // across the curve. Leave the channel between roofs unobstructed.
  function paving(inset, width, height, follow) {
    const dx = a - inset, dz = b - inset;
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
    const points = [[a + pad, -b - pad], [a + pad, b + pad]];
    const n = bow ? 20 : 1;
    for (let i = 0; i <= n; i++) {
      const v = b * (1 - 2 * i / n);
      points.push([span(-a, v) - pad, v * (b + pad) / b]);
    }
    return points;
  };
  shadows.patch(x, TERRACE, z, 0, [[contour(0.86), 0.52], [contour(1.37), 0.22], [contour(3.1), 0]]);
}

export function hallRoof(structure, { x, z, w, d }, shadows) {
  const { group, shade, trim, caps, decks } = structure;
  const terrace = new THREE.BoxGeometry(w - 0.84, 0.18, d - 0.84, 36, 1, 30);
  membrane(decks, terrace, x, TERRACE - 0.09, z, true, (u, v) =>
    0.83 + 0.54 * THREE.MathUtils.smoothstep(Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v)), 0.4, 3));

  // Proportions from the plaza aerial, using the rectangular cornice
  // as datum. The bowed wall is well behind the pool-side arcade.
  const joint = x + w * 0.241;
  const width = w * 0.483;
  const crown = ROOF + 4.86, depth = d * 0.686, rise = 0.58;
  enclosure(structure, decks, shadows, {
    x: joint - width / 2, z, w: width, d: depth, top: crown, bow: 3.48, rise,
  });

  // The stage roof ends just inside the back colonnade. Turn the
  // membrane up against the loft instead of leaving a deep slot
  // between the two roofs. Follow the full curve of the barrel here.
  const sw = w * 0.205, sd = d * 0.473, gap = 0.93;
  const sx = joint + gap + sw / 2, top = STAGE_TOP - 0.32;
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  const saddle = new THREE.BoxGeometry(gap, 1, sd - 0.48, 1, 1, 32);
  const p = saddle.attributes.position;
  const crownAt = barrelSection(depth / 2, rise);
  for (let i = 0; i < p.count; i++) {
    p.setY(i, p.getY(i) > 0 ? crown + crownAt(p.getZ(i)) - 0.14 : TERRACE);
  }
  saddle.computeVertexNormals();
  trim.add(saddle, joint + gap / 2, 0, z);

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
    const pz = z + side * (d / 2 - 3.32);
    ventBank(x - 0.43 * w, pz, 1);
    ventBank(x + 0.36 * w, pz, side < 0 ? 1 : 2);
  }
  ventBank(sx, z + sd / 2 + 3.89, 2);
  const offset = depth / 2 - 3.4;
  ventBank(joint - 3.1, z - offset, 1, crown + crownAt(offset) - 0.31);
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
