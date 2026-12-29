import { PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { triangleRanges } from '../../shared/StaticRange.js';
import { FRONTAGE, flagColors, planterFinish } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { Parts } from '../landmarks/parts.js';
import { tinted, tuft } from './MonticelloPlanters.js';

const { bronze, cornice, precast, roofs, slate, silver, stone, tires } = FRONTAGE;

// Keep the thin flush inlays in the same coloured batch as the
// planting. The wall batch's polygon offset hides them at low angles.
function inset(pieces, ring, top, tone) {
  const face = new Shape(ring.map(([x, z]) => new Vector2(x, -z)));
  pieces.add(tinted(new ShapeGeometry(face).rotateX(-Math.PI / 2), tone), 0, top, 0);
}

// Pick up the bow of the overhead canopy in the paving. Each radial
// course has its own joint spacing, with clay headers at the perimeter.
function shopFan(pieces) {
  const at = (r, a) => [261.92 + r * Math.cos(a), 398.46 + r * Math.sin(a)];
  const half = Math.PI / 2;
  const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, j) => at(r, a + (b - a) * j / n));
  inset(pieces, arc(3.59, -half, half, 96), 0.004, roofs[1]);
  // Ease both circular edges and both radial cuts of each stone. The
  // narrower clay joints keep a full soldier at each end of the arc.
  const course = (inner, outer, count, tones) => {
    const pitch = Math.PI / count, steps = Math.ceil(48 / count);
    const gap = 0.012 / (inner + outer);
    for (let i = 0; i < count; i++) {
      const a = i * pitch - half + gap, b = (i + 1) * pitch - half - gap;
      const slab = new PlaneGeometry(1, 1, steps + 2, 3);
      const pos = slab.attributes.position;
      let k = 0;
      for (const r of [outer, outer - 0.009, inner + 0.009, inner]) {
        const bevel = Math.min(0.009 / r, pitch * 0.17);
        for (let j = -1; j <= steps + 1; j++) {
          const angle = j < 0 ? a : j > steps ? b : a + bevel + (b - a - 2 * bevel) * j / steps;
          const [x, z] = at(r, angle);
          const edge = r === inner || r === outer || j < 0 || j > steps;
          pos.setXYZ(k++, x, edge ? 0.005 : 0.012, z);
        }
      }
      const g = slab.toNonIndexed();
      g.computeVertexNormals();
      pieces.add(tinted(g, tones[i % tones.length]));
    }
  };
  const limestone = [cornice, roofs[2], cornice, precast];
  course(0.018, 0.77, 4, limestone);
  course(0.78, 1.5, 8, limestone);
  course(1.51, 1.57, 8, [bronze]);
  course(1.58, 2.33, 12, limestone);
  course(2.34, 2.96, 16, limestone);
  course(2.97, 3.34, 24, [precast, cornice, cornice]);
  course(3.35, 3.585, 96, FRONTAGE.brick);

  // Twin ribbed scraper mats on the recessed sill, split at the
  // centre mullion. Leave the original door swing and jambs clear.
  for (const z of [396.64, 400.28]) {
    const mat = (l, r, w) => [[l, z - w], [r, z - w], [r, z + w], [l, z + w]];
    inset(pieces, mat(259.65, 261.68, 1.74), 0.061, bronze);
    inset(pieces, mat(259.72, 261.61, 1.67), 0.063, tires);
    for (let j = 0; j < 17; j++) {
      const x = 259.79 + 0.11 * j;
      inset(pieces, mat(x, x + 0.033, 1.66), 0.068, slate);
    }
  }
}

// Framed trench grates at the four shop aprons. Split the ironwork
// into lift-out baskets and leave the border flags visible at the ends.
function apronDrain(pieces, z) {
  const rail = (l, r, a, b) => [[l, z + a], [r, z + a], [r, z + b], [l, z + b]];
  inset(pieces, rail(246.7, 246.99, -1.34, 1.34), 0.006, slate);
  for (const x of [246.71, 246.95]) inset(pieces, rail(x, x + 0.03, -1.34, 1.34), 0.011, silver);
  for (let i = -1; i <= 1; i++) {
    const u = i * 0.88;
    inset(pieces, rail(246.74, 246.95, u - 0.405, u + 0.405), 0.008, tires);
    for (let j = -4; j <= 4; j++) {
      const t = u + 0.088 * j;
      inset(pieces, rail(246.74, 246.95, t - 0.021, t + 0.021), 0.011, cornice);
    }
  }
}

// Narrow planting pockets below the trees and at the two median
// noses. Use the same folded leaves as the other downtown beds.
export function marketDetails(mass, shade, shops, { street, shadows }) {
  const pieces = new Parts();
  // Parts merges these geometries in order. Keep one camera and shadow
  // range per site without splitting the material into separate draws.
  const { sizes: rangeSizes, finish: finishSite } = triangleRanges(pieces.list);
  shopFan(pieces);
  finishSite();
  for (const z of shops) {
    apronDrain(pieces, z);
    finishSite();
  }
  const clump = ([x, z], phase, size, bloom) => {
    tuft(pieces, x, 0.024, z, size, phase, bloom);
    shadows.disc(x, street, z, size * 0.74, size * 1.16, 0.48);
  };
  for (const [i, [x, z]] of shade.entries()) {
    const at = (r, a) => [x + r * Math.cos(a), z + r * Math.sin(a)];
    const circle = r => Array.from({ length: 24 }, (_, j) => at(r, j * Math.PI / 12));
    inset(pieces, circle(0.89), 0.019, bronze);
    for (let j = 0; j < 24; j++) {
      const a = j * Math.PI / 12 + 0.01, b = (j + 1) * Math.PI / 12 - 0.01;
      mass.block([at(0.74, a), at(0.89, a), at(0.89, b), at(0.74, b)],
        { top: 0.052, tone: stone, roof: stone, edges: false });
      if (j % 3 === 0) clump(at(0.53, a), i + j, 0.225, j % 6 ? flagColors[4] : null);
    }
    finishSite();
  }
  for (const [a, b, radius] of [
    [[260.48, 333.21], [263.14, 334.65], 0.57],
    [[296.84, 364.04], [294.1, 361.46], 0.5],
    [[313.36, 376.71], [310.73, 376.12], 0.46],
  ]) {
    const { length, point } = edgeFrame(a, b);
    const end = (t, sign) => Array.from({ length: 9 }, (_, i) => {
      const angle = i * Math.PI / 8;
      return point(t + sign * radius * Math.sin(angle), sign * radius * Math.cos(angle));
    });
    inset(pieces, [...end(length, 1), ...end(0, -1)], 0.025, bronze);
    for (let j = 0; j <= 6; j++) {
      const t = j * length / 6;
      clump(point(t), j + length, 0.31, null);
      for (const s of [-1, 1]) {
        clump(point(t, s * radius * 0.56), j * 1.8 + s, 0.24, flagColors[j % 3 ? 3 : 4]);
      }
    }
    finishSite();
  }
  const mesh = pieces.mesh(planterFinish(), 'Market Street inlays and planting');
  mesh.position.y = street;
  return { mesh, rangeSizes };
}
