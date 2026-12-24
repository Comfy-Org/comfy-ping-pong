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
function enclosure({ panels, shade, trim, caps }, decks, shadows, { x, z, w, d, top, bow = 0, rise = 0 }) {
  const a = w / 2, b = d / 2;
  const arch = v => 1 - (v / b) ** 2;
  const span = (u, v) => u - bow * arch(v) * (a - u) / w;
  function piece(batch, left, right, from, to, base, head, curveBase = false, curveHead = true) {
    const slices = bow ? Math.ceil((to - from) / 1.25) : 1;
    const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, slices);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = from + (to - from) * (p.getZ(i) + 0.5);
      const upper = p.getY(i) > 0;
      const crown = (upper ? curveHead : curveBase) ? rise * arch(v) : 0;
      p.setXYZ(i, span(p.getX(i) < 0 ? left : right, v), (upper ? head : base) + crown, v);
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

  // A light stone skin stops above the flashing and below a dark
  // folded cap. The backing shows through the panel joints.
  piece(trim, -a, a, -b, b, TERRACE - 0.05, top - 0.38);
  piece(trim, -a - 0.15, a + 0.15, -b - 0.15, b + 0.15, TERRACE, TERRACE + 0.23, false, false);
  // Recess the bottom course under the drum. The higher fly loft
  // has a second horizontal break just below the parapet.
  const sill = TERRACE + 0.34, head = top - 0.22;
  const split = head - 1.78;
  function cladding(horizontal, centre, start, end) {
    const course = (depth, y0, y1) => {
      const low = centre - depth, high = centre + depth;
      if (horizontal) piece(panels, start, end, low, high, y0, y1);
      else piece(panels, low, high, start, end, y0, y1);
    };
    if (bow) course(0.115, sill, head);
    else {
      course(0.14, sill, split - 0.04);
      course(0.09, split + 0.04, head);
    }
  }
  const bays = Math.round(d / 3.45), runs = Math.round(w / 3.45);
  for (const side of [-1, 1]) {
    const u = side * a, v = side * b;
    for (let i = 0; i < bays; i++) {
      const start = -b + i * d / bays;
      cladding(false, u, start + 0.023, start + d / bays - 0.023);
    }
    for (let i = 0; i < runs; i++) {
      const start = -a + i * w / runs;
      cladding(true, v, start + 0.023, start + w / runs - 0.023);
    }
    // Return the wall material around the external corners.
    for (const end of [-a, a]) {
      piece(panels, end - 0.155, end + 0.155, v - 0.155, v + 0.155, sill, head);
    }
  }
  // A continuous flashing turns up inside the parapet. Follow the
  // spring of the barrel with both edges of the narrow stone coping.
  rim(trim, 0.32, -0.04, TERRACE + 0.2, sill - 0.04, false);
  rim(shade, 0.35, 0, head - 0.27, head - 0.06, true);
  rim(trim, 0.42, 0, head, top - 0.09, true);
  rim(caps, 0.48, 0, top - 0.09, top, true);
  rim(shade, 0.34, -0.4, top - 0.37, top - 0.22, true);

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
    return (bow ? 1.13 : 1.22) * (0.56 + 0.44 * light) * (1 - 0.15 * (v / b) ** 2);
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
      points.push([span(-a, v) - pad, v * (1 + pad / b)]);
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
  const joint = x + w * 0.218;
  const width = w * 0.514;
  const crown = ROOF + 5.48, depth = d * 0.728, rise = 0.84;
  enclosure(structure, decks, shadows, {
    x: joint - width / 2, z, w: width, d: depth, top: crown, bow: 2.76, rise,
  });

  // The taller fly loft and barrel share a narrow saddle. Close the
  // roof between them below the parapet, leaving the end returns visible.
  const sw = w * 0.221, sd = d * 0.48, gap = 0.97;
  const sx = joint + gap + sw / 2, top = STAGE_TOP - 0.58;
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  trim.box(gap + 0.04, crown - TERRACE - 0.46, sd - 0.74, joint + gap / 2, TERRACE, z);
  shade.box(gap, 0.14, sd - 0.74, joint + gap / 2, crown - 0.46, z);

  // Three banks of low twin-leaf smoke vents. The long ridges run
  // parallel to the stage wall and meet at a narrow standing seam.
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.265, pz = z + j * sd * 0.279;
      trim.box(1.99, 0.28, 3.95, px, top - 0.33, pz);
      shade.box(1.76, 0.21, 3.72, px, top - 0.05, pz);
      trim.box(0.088, STAGE_TOP - top - 0.15, 3.78, px, top + 0.15, pz);
      for (const side of [-1, 1]) {
        caps.pier(px, pz, 0, [
          [top + 0.15, 0.94, 3.79, side * 0.51],
          [STAGE_TOP, 0.055, 3.79, side * 0.067],
        ]);
      }
      shadows.pad(px, top - 0.31, pz, 1.99, 3.95, 0, 0.91);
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
  ventBank(sx, z + sd / 2 + 2.28, 2);
  const offset = depth / 2 - 3.4;
  ventBank(joint - 3.1, z - offset, 1, crown - 0.31 + rise * (1 - (2 * offset / depth) ** 2));
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
