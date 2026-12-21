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
    light.push(tone, tone, tone);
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
    if (batch === decks) return membrane(decks, g, x, 0, z, false, bow ? 0.94 : 1.08);
    if (batch === concrete) {
      // Continue the fascia's horizontal board grain across the curved
      // screen, with a cooler recessed foot and subtle pour variation.
      const across = right - left > to - from;
      const tint = 0.97 + 0.035 * Math.sin(left * 7 + from * 3);
      const light = [];
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), run = across ? p.getX(i) : p.getZ(i);
        g.attributes.uv.setXY(i, y / 3.2, run / 8);
        const k = tint * Math.min(1, 0.69 + (y - TERRACE) * 0.12);
        light.push(k, k, k);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(light, 3));
    }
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
  const sill = TERRACE + 0.48, head = top - 0.24;
  const split = head - 1.78;
  function cladding(horizontal, centre, start, end) {
    const course = (depth, y0, y1) => {
      const low = centre - depth, high = centre + depth;
      if (horizontal) piece(concrete, start, end, low, high, y0, y1);
      else piece(concrete, low, high, start, end, y0, y1);
    };
    if (bow) course(0.115, sill, head);
    else {
      course(0.14, sill, split - 0.04);
      course(0.09, split + 0.04, head);
    }
  }
  const bays = Math.round(d / 3.85), runs = Math.round(w / 3.85);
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
    // Upright returns and a raised perimeter lip around a sunken roof.
    for (const end of [-a, a]) {
      piece(trim, end - 0.17, end + 0.17, v - 0.17, v + 0.17, sill, top - 0.09);
    }
  }
  // Pale paver apron on the low deck and folded metal flashings on
  // both sides of the coping. The outer edge follows the west arc.
  rim(shade, 0.89, 0.64, TERRACE - 0.04, TERRACE + 0.085, false);
  rim(trim, 0.32, -0.04, TERRACE + 0.2, sill - 0.065, false);
  rim(concrete, 0.37, 0, head - 0.27, head - 0.06, true);
  rim(shade, 0.24, -0.12, top - 0.38, head, true);
  rim(trim, 0.56, 0, head, top, true);
  rim(shade, 0.44, -0.44, top - 0.33, top - 0.22, true);
  piece(decks, -a + 0.01, a - 0.01, -b + 0.01, b - 0.01, top - 0.42, top - 0.31, true);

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
  membrane(decks, new THREE.BoxGeometry(w - 0.84, 0.18, d - 0.84), x, TERRACE - 0.09, z, true, 1.24);

  // Estimate the setbacks from the aerial view against the surveyed
  // eaves. The crown rises clear of the fascia across the pool.
  const joint = x + w * 0.22;
  const width = w * 0.51;
  enclosure(structure, decks, shadows, {
    x: joint - width / 2, z, w: width, d: d * 0.694, top: ROOF + 5.32, bow: 3.12, rise: 0.92,
  });

  // Leave a narrow service channel between the wide barrel and the
  // taller, flat loft. Three rows of low pitched hatches face the street.
  const sw = w * 0.184, sd = d * 0.46, sx = joint + 2.48 + sw / 2;
  const top = STAGE_TOP - 0.58;
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.28, pz = z + j * sd * 0.27;
      trim.box(2.25, 0.29, 3.87, px, top - 0.32, pz);
      shade.box(1.92, 0.24, 3.54, px, top - 0.03, pz);
      caps.pier(px, pz, 0, [[top + 0.19, 2.1, 3.72], [STAGE_TOP, 0.18, 3.27]]);
      shadows.pad(px, top - 0.31, pz, 2.25, 3.87, 0, 0.92);
    }
  }
  // Recess the paired ventilation banks into raised curbs on the
  // side decks, leaving the centre of the plaza-facing apron open.
  for (const side of [-1, 1]) {
    const pz = z + side * (d / 2 - 4.32);
    for (const [u, count] of [[-0.41, 1], [0.36, 2]]) {
      const px = x + u * w;
      const length = count * 2.64;
      shade.box(length, 0.32, 1.73, px, TERRACE, pz);
      trim.box(length - 0.28, 0.09, 1.44, px, TERRACE + 0.31, pz);
      for (let j = 0; j < count * 4; j++) {
        const t = px + (j + 0.5) * 0.66 - length / 2;
        caps.box(0.17, 0.11, 1.43, t, TERRACE + 0.39, pz);
      }
      shadows.pad(px, TERRACE, pz, length, 1.73, 0, 1.17);
    }
  }
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
