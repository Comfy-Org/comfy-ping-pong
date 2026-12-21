import * as THREE from 'three';
import { roofDeck } from '../materials.js';
import { Parts } from './parts.js';
import { ROOF } from './HallColonnade.js';

export const STAGE_TOP = 26;
const TERRACE = ROOF - 0.31;

// A shallow barrel over the auditorium. In plan only the end facing
// Scope bows out. Keep the rear straight where the fly tower meets it.
// Use the same section for the stone courses, roof membrane and coping
// so their joints stay aligned right round the curved front.
function enclosure({ panels, shade, trim }, decks, shadows, { x, z, w, d, top, bow = 0, rise = 0 }) {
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
  piece(shade, -a, a, -b, b, TERRACE - 0.05, top - 0.38);
  piece(trim, -a - 0.15, a + 0.15, -b - 0.15, b + 0.15, TERRACE, TERRACE + 0.23, false, false);
  const sill = TERRACE + 0.21, head = top - 0.17;
  const bays = Math.round(d / 3.1), runs = Math.round(w / 3.1);
  for (const side of [-1, 1]) {
    const u = side * a, v = side * b;
    for (let i = 0; i < bays; i++) {
      const start = -b + i * d / bays;
      piece(panels, u - 0.1, u + 0.1, start + 0.024, start + d / bays - 0.024, sill, head);
    }
    for (let i = 0; i < runs; i++) {
      const start = -a + i * w / runs;
      piece(panels, start + 0.024, start + w / runs - 0.024, v - 0.1, v + 0.1, sill, head);
    }
    // Upright returns and a raised perimeter lip around a sunken roof.
    for (const end of [-a, a]) {
      piece(trim, end - 0.17, end + 0.17, v - 0.17, v + 0.17, sill, top - 0.09);
    }
  }
  rim(shade, 0.66, 0.46, TERRACE - 0.04, TERRACE + 0.075, false);
  rim(shade, 0.24, -0.12, top - 0.38, head, true);
  rim(trim, 0.5, 0, head, top, true);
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
  shadows.patch(x, TERRACE, z, 0, [[contour(0), 0.56], [contour(0.7), 0.18], [contour(2.3), 0]]);
}

export function hallRoof(structure, { x, z, w, d }, shadows) {
  const { group, shade, trim, caps } = structure;
  const decks = new Parts();
  decks.box(w - 0.84, 0.18, d - 0.84, x, TERRACE - 0.18, z);
  const joint = x + w * 0.195;
  enclosure(structure, decks, shadows, {
    x: joint - w * 0.25, z, w: w * 0.5, d: d * 0.68, top: ROOF + 4.26, bow: 2.45, rise: 0.72,
  });

  // Leave a narrow service channel between the wide barrel and the
  // taller, flat loft. Three rows of low pitched hatches face the street.
  const sw = w * 0.21, sd = d * 0.46, sx = joint + 1.65 + sw / 2;
  const top = STAGE_TOP - 0.47;
  enclosure(structure, decks, shadows, { x: sx, z, w: sw, d: sd, top });
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const px = sx + i * sw * 0.28, pz = z + j * sd * 0.27;
      trim.box(2.25, 0.25, 3.87, px, top - 0.32, pz);
      shade.box(1.92, 0.38, 3.54, px, top - 0.07, pz);
      caps.pier(px, pz, 0, [[top + 0.27, 2.1, 3.72], [STAGE_TOP, 1.53, 3.2]]);
      shadows.pad(px, top - 0.31, pz, 2.25, 3.87, 0, 0.92);
    }
  }
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
}
