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
function enclosure({ panels, shade, trim }, decks, shadows, { x, z, w, d, top, bow = 0, rise = 0 }) {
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
    const slices = bow ? Math.max(1, Math.ceil((to - from) / 0.75)) : 1;
    const g = new THREE.BoxGeometry(right - left, 1, to - from, 1, 1, slices);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (left + right) / 2 + p.getX(i), v = (from + to) / 2 + p.getZ(i);
      const y = p.getY(i) > 0 ? head + (curveHead ? crownAt(v) : 0) : base + (curveBase ? crownAt(v) : 0);
      p.setXYZ(i, span(u, v), y, v);
    }
    g.computeVertexNormals();
    batch.add(g, x, 0, z);
  }

  function rim(batch, width, offset, base, head, curved) {
    const outer = offset + width / 2;
    for (const side of [-1, 1]) {
      const u = side * (a + offset), v = side * (b + offset);
      piece(batch, u - width / 2, u + width / 2, -b - outer, b + outer, base, head, curved, curved);
      piece(batch, -a - outer + width, a + outer - width, v - width / 2, v + width / 2, base, head, curved, curved);
    }
  }

  // Continuous stone around the auditorium, with the same bowed
  // leading edge as the membrane. At the stage the wall rises from
  // a battered base and divides into broad leaves with deep reveals.
  // Mitre the four faces at each change in the wall section.
  const head = top - 0.15;
  // Height, outward projection, exposure. Use level courses at the
  // foot and carry only the two highest rows over the crown.
  const section = [
    [head, 0.16, 0.75], [head - 0.36, 0.16, 1],
    [TERRACE + 1.52, 0.16, 1],
    [TERRACE + 0.66, bow ? 0.16 : 0.53, 0.91],
    [TERRACE + 0.38, bow ? 0.13 : 0.53, 0.63],
    [TERRACE + 0.31, 0.04, 0.42],
  ];
  function screen(side, end) {
    const half = end ? b : a;
    const stations = [[-half, 0, 1]];
    if (bow) {
      const count = end ? 56 : 12;
      for (let i = 1; i < count; i++) stations.push([half * (2 * i / count - 1), 0, 1]);
    } else {
      for (const centre of end ? [-b / 3, b / 3] : [0]) {
        stations.push([centre - 0.32, 0, 1], [centre - 0.095, 0, 0.82],
          [centre - 0.054, 0.18, 0.34], [centre + 0.054, 0.18, 0.34],
          [centre + 0.095, 0, 0.82], [centre + 0.32, 0, 1]);
      }
    }
    stations.push([half, 0, 1]);
    const g = new THREE.PlaneGeometry(1, 1, stations.length - 1, section.length - 1);
    const colors = [], { position: p, uv } = g.attributes;
    for (const [row, [level, out, light]] of section.entries()) {
      for (const [t, recess, tone] of stations) {
        const offset = Math.abs(t) === half ? t + Math.sign(t) * out : t;
        const u = side * (end ? a + out - recess : offset);
        const v = side * (end ? -offset : b + out - recess);
        const y = level + (row < 2 ? crownAt(v) : 0);
        // Bed the long cuts horizontally, measuring along the face
        // even where the reveal normals turn through a right angle.
        const index = colors.length / 3;
        p.setXYZ(index, span(u, v), y, v);
        uv.setXY(index, (y + 0.065 * Math.sin(t * 0.36)) / 5.6, (t + side * recess) / 3.9);
        const wash = 0.89 + 0.035 * Math.cos(t * 0.58) + 0.023 * Math.sin(t * 1.3);
        const foot = THREE.MathUtils.smoothstep(y, TERRACE, TERRACE + 1.85);
        const k = light * tone * wash * (0.64 + 0.36 * foot);
        colors.push(k, k, k);
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    panels.add(g, x, 0, z);
  }
  for (const side of [-1, 1]) {
    screen(side, true);
    screen(side, false);
  }
  rim(trim, 0.41, -0.14, TERRACE, TERRACE + 0.32, false);
  rim(shade, 0.52, -0.07, head, top - 0.048, true);
  rim(trim, 0.59, -0.065, top - 0.048, top, true);
  rim(shade, 0.25, -0.43, top - 0.37, top - 0.12, true);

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
    const field = bow ? 0.84 + 0.27 * Math.cos(v * Math.PI / d) ** 4 : 1.42;
    const roll = 0.094 * Math.sin(v * 1.4 + u * 0.12) + 0.056 * Math.cos(u * 0.76 - v * 2.5)
      + 0.092 * Math.cos(v * 0.56 + u * 0.04) * Math.sin(u * 0.26);
    return (field + roll) * (0.52 + 0.48 * light) * (1 - 0.23 * gutter);
  });

  // Slab walks around the upper membrane and the foot of the drum.
  // Split the courses at their real joints rather than tiling a box
  // across the curve. Stop the lower walk at the stage returns.
  function paving(inset, width, height, follow) {
    const dx = a - inset, dz = b - inset;
    const n = Math.round(2 * dz / 1.52), m = Math.round(2 * (dx - width) / 1.52);
    for (const side of [-1, 1]) {
      const u = side * (dx - width / 2), v = side * (dz - width / 2);
      if (follow || side === (bow ? -1 : 1)) {
        for (let i = 0; i < n; i++) {
          const start = -dz + i * 2 * dz / n;
          piece(shade, u - width / 2, u + width / 2, start + 0.026, start + 2 * dz / n - 0.026,
            height - 0.16, height, follow, follow);
        }
      }
      for (let i = 0; i < m; i++) {
        const length = 2 * (dx - width) / m, start = width - dx + i * length;
        piece(shade, start + 0.026, start + length - 0.026, v - width / 2, v + width / 2,
          height - 0.16, height, follow, follow);
      }
    }
  }
  paving(0.66, 0.73, top - 0.236, true);
  paving(bow ? -1.22 : -1.58, 0.9, TERRACE + 0.072, false);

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
  // The pale lower deck falls to the collectors
  // behind the outer cornice. Turn the sheet runs across the barrel.
  shade.box(w - 0.84, 0.13, d - 0.84, x, TERRACE - 0.22, z);
  const terrace = new THREE.PlaneGeometry(w - 0.84, d - 0.84, 72, 60).rotateX(-Math.PI / 2);
  const distance = (u, v) => Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v));
  const vertices = terrace.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const edge = distance(vertices.getX(i), vertices.getZ(i));
    vertices.setY(i, -0.085 * (1 - THREE.MathUtils.smoothstep(edge, 1, 2.45)));
  }
  terrace.computeVertexNormals();
  membrane(decks, terrace, x, TERRACE, z, false, (u, v) => {
    const light = THREE.MathUtils.smoothstep(distance(u, v), 0.4, 2.7);
    return (1.83 + 0.13 * Math.sin(u * 1.33) + 0.07 * Math.cos(v * 0.92)) * (0.48 + 0.52 * light);
  });

  // Proportions from the plaza aerial, using the rectangular cornice
  // as datum. The bowed wall is well behind the pool-side arcade.
  const joint = x + w * 0.237;
  const width = w * 0.532;
  const crown = ROOF + 5.42, depth = d * 0.676, rise = 0.68;
  enclosure(structure, decks, shadows, {
    x: joint - width / 2, z, w: width, d: depth, top: crown, bow: 3.54, rise,
  });

  // Set the fly loft directly against the barrel. Its west screen
  // meets the curved flashing below the rim, with no open slot or
  // raised bridge between the volumes. Leave a walk behind the loft.
  const sw = w * 0.218, sd = d * 0.461;
  const sx = joint + 0.28 + sw / 2, top = STAGE_TOP - 0.09;
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  const crownAt = barrelSection(depth / 2, rise);

  // Three banks of low twin-leaf smoke vents. The long ridges run
  // parallel to the stage wall and meet at a narrow standing seam.
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.265, pz = z + j * sd * 0.279;
      const sill = top - 0.31;
      trim.box(1.63, 0.1, 3.31, px, sill, pz);
      shade.box(1.52, 0.12, 3.2, px, sill + 0.1, pz);
      for (const side of [-1, 1]) {
        caps.pier(px, pz, 0, [
          [sill + 0.22, 0.83, 3.25, side * 0.425],
          [STAGE_TOP, 0.055, 3.25, side * 0.0375],
        ]);
      }
      shadows.pad(px, sill, pz, 1.63, 3.31, 0, 0.76);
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
