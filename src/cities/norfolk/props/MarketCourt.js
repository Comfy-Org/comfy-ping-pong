import { IcosahedronGeometry, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { triangleRanges } from '../../shared/StaticRange.js';
import { FRONTAGE, flagColors, planterFinish } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { face } from '../landmarks/StreetFront.js';
import { Parts } from '../landmarks/parts.js';
import { tinted, tuft } from './MonticelloPlanters.js';

const { bronze, cornice, precast, roofs, slate, silver, stone, tires } = FRONTAGE;

// Keep the thin flush inlays in the same coloured batch as the
// planting. The wall batch's polygon offset hides them at low angles.
function inset(pieces, ring, top, tone) {
  const face = new Shape(ring.map(([x, z]) => new Vector2(x, -z)));
  pieces.add(tinted(new ShapeGeometry(face).rotateX(-Math.PI / 2), tone), 0, top, 0);
}

// The fan marks the junction of the diagonal walk and promenade.
// Each radial course has its own joint spacing, with clay headers at the perimeter.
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
}

// The middle porch is set back between the two projecting pavilions.
// Measure out from the glass here so the paired mats and four leaves
// stay on the same module as the sidelights in eastArcade.
function doorLanding(pieces, mass, arcade, mid) {
  const glass = -6.6 - 0.48; // back wall and display recess
  const { band, rect } = face(mass, arcade.point(mid, glass), arcade.point(mid + 1, glass));
  const leaf = 0.9, joints = [-2.94, -1.69, 0, 1.69, 2.94];
  const paving = (l, r, back, front, y, tone) => inset(pieces, rect(l, r, front, back), y, tone);
  // Scored limestone runs from the sill to the four files of flags
  // outside. Stop the outer two courses at the column plinths.
  paving(-2.94, 2.94, 0.62, 4.55, 0.048, roofs[1]);
  for (let row = 0; row < 4; row++) {
    const d = 0.62 + row * 0.98;
    for (let col = 0; col < joints.length - 1; col++) {
      const tone = col === 0 || col === 3 ? roofs[2] : cornice;
      paving(joints[col] + 0.009, joints[col + 1] - 0.009, d + 0.009, d + 0.971, 0.052, tone);
    }
  }
  // A pale stone door head with a deep shadow line underneath it.
  band(-2.56, 2.56, 2.85, 3.98, 0.6, precast, 0.15);
  band(-2.56, 2.56, 2.85, 2.94, 0.64, cornice, 0.51);
  band(-2.56, 2.56, 3.96, 4.08, 0.66, FRONTAGE.lintel, 0.14);
  band(-2.56, 2.56, 4.08, 4.3, 0.36, cornice, 0.15);
  for (const s of [-1, 1]) {
    const centre = s * leaf;
    const mat = (w, back, front, y, tone) => paving(centre - w, centre + w, back, front, y, tone);
    mat(0.87, 0.26, 2.57, 0.055, bronze);
    mat(0.824, 0.31, 2.52, 0.057, tires);
    for (let j = 0; j < 22; j++) {
      const d = 0.34 + j * 0.1;
      mat(0.81, d, d + 0.046, 0.06, slate);
    }
    for (const side of [-1, 1]) {
      const x = centre + side * 0.14;
      const a = centre + side * leaf / 2;
      band(a - 0.39, a + 0.39, 0.19, 0.35, 0.12, bronze, 0.07);
      for (const h of [0.86, 1.38]) band(x - 0.027, x + 0.027, h, h + 0.05, 0.23, bronze, 0.06);
      band(x - 0.023, x + 0.023, 0.84, 1.46, 0.26, silver, 0.216);
    }
  }
}

// Low beds fit between the square bases of the display bays. Keep
// the coping and leaves behind the front edge of the arcade slab.
function porchBeds(pieces, { band, rect, point }, left, right, { shrubs, street }) {
  const mid = (left + right) / 2;
  for (const [l, r] of [[left + 1.08, mid - 0.5], [mid + 0.5, right - 1.08]]) {
    const step = (r - l) / 4;
    band(l, r, 0.045, 0.2, -0.14, stone, -1.36);
    inset(pieces, rect(l + 0.08, r - 0.08, -0.22, -1.28), 0.205, bronze);
    for (const d of [-0.12, -1.22]) {
      for (let i = 0; i < 4; i++) {
        band(l + i * step, l + (i + 1) * step - 0.012, 0.2, 0.255, d, cornice, d - 0.16);
      }
    }
    for (const a of [l, r - 0.16]) band(a, a + 0.16, 0.2, 0.255, -0.29, cornice, -1.21);
    // Clip the evergreen row below the window sills, behind the flowers.
    for (let i = 0; i < 5; i++) {
      const t = l + 0.51 + (r - l - 1.02) * i / 4;
      const [x, z] = point(t, -0.94);
      const bush = new IcosahedronGeometry(1, 1).scale(0.44, 0.21 + 0.035 * Math.cos(t * 4), 0.33);
      shrubs.add(bush, x, street + 0.34, z, t);
    }
    for (let i = 0; i < 8; i++) {
      const t = l + 0.45 + (r - l - 0.9) * i / 7;
      const [x, z] = point(t, i % 2 ? -0.63 : -0.53);
      tuft(pieces, x, 0.21, z, 0.32 + 0.045 * Math.sin(t * 7), t, i % 3 ? null : flagColors[4]);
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

// Crown the mulch under the hedge. Share a cross section at each bend
// so the three lengths can be culled separately without opening a seam.
function medianBed(pieces, hedge, finishSite) {
  const stations = hedge.map(([x, z, width], i) => {
    const [a, b] = hedge[i - 1] ?? hedge[i], [c, e] = hedge[i + 1] ?? hedge[i];
    const { point } = edgeFrame([x, z], [x + c - a, z + e - b]);
    return d => point(0, width * d);
  });
  for (let i = 1; i < hedge.length; i++) {
    const { length, point } = edgeFrame(hedge[i - 1], hedge[i]);
    const bed = (t, d) => {
      const [a, b] = stations[i - 1](d), [c, e] = stations[i](d);
      return [a + (c - a) * t, b + (e - b) * t];
    };
    const steps = Math.ceil(length / 0.26);
    const soil = tinted(new PlaneGeometry(1, 1, steps, 8), FRONTAGE.hotelGlass[0]);
    const { position, color } = soil.attributes;
    for (let k = 0; k < position.count; k++) {
      const t = position.getX(k) + 0.5, d = position.getY(k) * 2;
      const [x, z] = bed(t, d);
      const grain = Math.sin(27 * x + 8 * z) * Math.cos(33 * z - 14 * x);
      const shoulder = 1 - d * d;
      const fade = Math.min(1, i === 1 ? t * length : 1, i === hedge.length - 1 ? (1 - t) * length : 1);
      const light = 0.53 + 0.24 * Math.abs(d) + 0.16 * grain;
      color.setXYZ(k, color.getX(k) * light, color.getY(k) * light, color.getZ(k) * light);
      position.setXYZ(k, x, 0.009 + shoulder * (0.021 + fade * (0.067 + 0.017 * grain)), z);
    }
    soil.computeVertexNormals();
    pieces.add(soil);

    // Stagger the outer grasses. Carry the colours of the two rounded
    // pockets through the breaks in the hedge without covering the brick.
    if (i > 1) {
      for (let j = -1; j <= 1; j++) {
        for (const side of [-1, 1]) {
          const [x, z] = point(j * 0.36 + side * 0.074, side * 0.21);
          tuft(pieces, x, 0.078, z, 0.275, i * 4 + j + side * 0.6, flagColors[j ? 4 : 3]);
        }
      }
    }
    const count = Math.round(length / 1.55);
    for (let j = 1; j < count; j++) {
      const side = j % 2 ? 1 : -1;
      const [x, z] = bed(j / count, side * 0.8);
      tuft(pieces, x, 0.028, z, 0.255, i + j * 2.4, j % 3 ? null : flagColors[4]);
      const [u, v] = bed(j / count + 0.33 / length, side * 0.85);
      tuft(pieces, u, 0.018, v, 0.18, j * 1.7);
    }
    finishSite();
  }
}

// Narrow planting pockets below the trees and at the two median
// noses. Use the same folded leaves as the other downtown beds.
export function marketDetails(mass, shade, shops, garden, frontage, hedge = []) {
  const { street, shadows } = garden;
  const pieces = new Parts();
  // Parts merges these geometries in order. Keep one camera and shadow
  // range per site without splitting the material into separate draws.
  const { sizes: rangeSizes, finish: finishSite } = triangleRanges(pieces.list);
  shopFan(pieces);
  finishSite();
  if (frontage) {
    const { ring } = frontage;
    const arcade = face(mass, ring[10], ring[15]);
    const north = 10.7, south = arcade.length - 10.6;
    doorLanding(pieces, mass, arcade, (north + south) / 2);
    finishSite();
    for (const [a, b] of [[0, north], [south, arcade.length]]) {
      porchBeds(pieces, arcade, a, b, garden);
      finishSite();
    }
  }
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
  medianBed(pieces, hedge, finishSite);
  const mesh = pieces.mesh(planterFinish(), 'Market Street inlays and planting');
  mesh.position.y = street;
  return { mesh, rangeSizes };
}
