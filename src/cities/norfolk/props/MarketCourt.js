import { IcosahedronGeometry, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { FRONTAGE, flagColors, planterFinish } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { Parts } from '../landmarks/parts.js';
import { tinted, tuft } from './MonticelloPlanters.js';
import { marketGardens } from './MarketGardens.js';

const { bronze, cornice, lintel, precast, roofs, slate, silver, stone, tires } = FRONTAGE;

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

// The two wall recesses flank the arched entrance. Keep the cut
// corners and the spreading stems behind the line of the door piers,
// clear of the diagonal paving and the approach from Cumberland.
function wallBed(mass, pieces, { shrubs, shadows, street }, a, b) {
  const { point, length } = edgeFrame(a, b);
  const outline = inset => {
    const d = 0.78 - inset, end = length - inset, cut = 0.32 - inset / 2;
    return [point(inset, d - cut), point(inset + cut, d), point(end - cut, d), point(end, d - cut),
      point(end, cut - d), point(end - cut, -d), point(inset + cut, -d), point(inset, cut - d)];
  };
  mass.block(outline(0.035), { top: 0.36, tone: bronze, roof: bronze, edges: false });
  mass.block(outline(0), { base: 0.064, top: 0.331, tone: cornice, edges: false });
  // Jointed coping follows the chamfers. Use the same mitres for
  // the flush clay strip along the sidewalk and around the returns.
  const outer = outline(-0.04), inner = outline(0.15), paving = outline(-0.24);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const span = edgeFrame(outer[i], outer[j]).length;
    const along = (line, t) => line[i].map((v, k) => v + (line[j][k] - v) * t);
    const course = (a, b, size, lay) => {
      const count = Math.max(1, Math.round(span / size));
      for (let k = 0; k < count; k++) {
        const slab = gap => {
          const l = k / count + gap / span, r = (k + 1) / count - gap / span;
          return [along(a, l), along(a, r), along(b, r), along(b, l)];
        };
        lay(slab, k);
      }
    };
    course(outer, inner, 1.18, slab => {
      mass.loft(slab(0.006), slab(0.006), 0.358, 0.444, precast, { soffit: true });
      mass.loft(slab(0.006), slab(0.016), 0.444, 0.46, lintel, { cap: true });
    });
    if (i === 5) continue; // rear edge against the wall
    inset(pieces, [paving[i], paving[j], outer[j], outer[i]], 0.004, roofs[1]);
    course(paving, outer, 0.112, (slab, k) => {
      inset(pieces, slab(0.005), 0.009, FRONTAGE.brick[k % 3]);
    });
  }
  const n = Math.ceil(length / 0.77);
  for (let i = 0; i < n; i++) {
    const t = 0.65 + (length - 1.3) * i / (n - 1);
    const [x, z] = point(t, -0.12);
    const h = 0.27 + 0.08 * Math.sin(z * 3);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.48, h, 0.56), x, street + 0.39 + h * 0.61, z, t);
    const [u, v] = point(t, 0.37);
    tuft(pieces, u, 0.38, v, 0.29, t);
  }
  // Multi-stem ornamentals above a continuous low hedge.
  for (let i = 0; i < 3; i++) {
    const t = length * (i + 0.5) / 3;
    const section = (u, d, r) => [point(u - r, d + r), point(u + r, d + r),
      point(u + r, d - r), point(u - r, d - r)];
    const [x, z] = point(t);
    for (let j = 0; j < 5; j++) {
      const angle = 2.4 * j + i + x;
      const u = 0.91 * Math.cos(angle), d = 0.39 * Math.sin(angle);
      const high = 3.24 + 0.41 * Math.sin(t * 4 + j) + 0.43 * Math.cos(angle * 3);
      const fork = section(t + u * 0.5, d * 0.45, 0.032);
      mass.loft(section(t + u * 0.16, d * 0.17, 0.046), fork, 0.37, 1.82, bronze);
      mass.loft(fork, section(t + u, d, 0.02), 1.82, high, bronze);
      const [cx, cz] = point(t + u, d);
      shrubs.add(new IcosahedronGeometry(1, 2).scale(0.83, 0.77, 0.95), cx, street + high, cz, angle);
      const [tx, tz] = point(t + 1.53 * u, d * 1.44);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.57, 0.51, 0.62), tx, street + high - 0.28, tz, angle);
    }
    shadows.disc(x, street, z, 1.08, 1.74, 0.48);
  }
}

// Narrow planting pockets below the trees and at the two median
// noses. Use the same folded leaves as the other downtown beds.
export function marketDetails(mass, shade, shops, garden) {
  const { street, shadows } = garden;
  const pieces = new Parts();
  shopFan(pieces);
  wallBed(mass, pieces, garden, [253.72, 376.35], [254.11, 392.14]);
  wallBed(mass, pieces, garden, [260.79, 404.98], [260.85, 418.63]);
  for (const z of shops) apronDrain(pieces, z);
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
  }
  for (const [a, b, radius] of [
    [[260.82, 333.44], [263.14, 334.65], 0.52],
    [[296.47, 363.72], [294.1, 361.46], 0.49],
    [[313.36, 376.71], [310.73, 376.12], 0.46],
  ]) {
    const { length, point } = edgeFrame(a, b);
    // Turn the brick edging with the bed, dividing the two tangents
    // independently from the fans. Stay behind the existing curb course.
    const axis = [];
    const count = Math.round(length / 0.226);
    for (const sign of [1, -1]) {
      const t = sign > 0 ? length : 0;
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI / 8;
        axis.push(r => point(t + sign * r * Math.sin(angle), sign * r * Math.cos(angle)));
      }
      for (let i = 1; i < count; i++) axis.push(r => point(t - sign * i * length / count, -sign * r));
    }
    inset(pieces, axis.map(at => at(radius)), 0.025, bronze);
    for (let i = 0; i < axis.length; i++) {
      const a = axis[i], b = axis[(i + 1) % axis.length];
      const across = (r, t) => {
        const [x, z] = a(r), [u, v] = b(r);
        return [x + (u - x) * t, z + (v - z) * t];
      };
      const outline = d => [across(radius - 0.087 + d, 0.024 + d), across(radius - d, 0.024 + d),
        across(radius - d, 0.976 - d), across(radius - 0.087 + d, 0.976 - d)];
      mass.loft(outline(0), outline(0.009), 0.024, 0.042, FRONTAGE.brick[i % 3], { cap: true });
    }
    for (let j = 0; j <= 6; j++) {
      const t = j * length / 6;
      clump(point(t), j + length, 0.31, null);
      for (const s of [-1, 1]) {
        clump(point(t, s * radius * 0.56), j * 1.8 + s, 0.24, flagColors[j % 3 ? 3 : 4]);
      }
    }
  }
  marketGardens(pieces, garden, inset);
  const mesh = pieces.mesh(planterFinish(), 'Market Street inlays and planting');
  mesh.position.y = street;
  return mesh;
}
