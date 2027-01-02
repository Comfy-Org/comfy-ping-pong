import { CircleGeometry, IcosahedronGeometry, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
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

// Carry the entrance fan's limestone and brick into the two garden
// forks. Each sector runs from the round centre to a straight cut at
// the end of a walk or the shorter return between two walks.
function gardenLanding(pieces, { centre: [x, z], corners }) {
  inset(pieces, corners, 0.004, roofs[1]);
  // Fan from one rim vertex so each triangle shares its edge with
  // the preceding one at both detail levels, including the last cut.
  for (const [radius, y, tone] of [[0.414, 0.009, bronze], [0.355, 0.011, precast]]) {
    const disc = new CircleGeometry(radius, 36).rotateX(-Math.PI / 2);
    const fan = [];
    for (let i = 2; i < 36; i++) fan.push(1, i, i + 1);
    disc.setIndex(fan);
    pieces.add(tinted(disc, tone), x, y, z);
  }
  for (const [i, a] of corners.entries()) {
    const { length, point } = edgeFrame(a, corners[(i + 1) % corners.length]);
    // Clay headers follow the perimeter. Subdivide the wider stone
    // cuts so their inner edges follow the circular bronze ring.
    for (const [row, pitch] of [1.22, 0.78, 0.118].entries()) {
      const count = Math.max(1, Math.round(length / pitch));
      const steps = row === 2 ? 1 : Math.ceil(length / count / 0.17);
      const tones = row === 2 ? FRONTAGE.brick : [cornice, roofs[2], precast, cornice];
      for (let j = 0; j < count; j++) {
        const l = length * j / count + 0.006, r = length * (j + 1) / count - 0.006;
        const tile = new PlaneGeometry(1, 1, steps + 2, 3);
        const pos = tile.attributes.position;
        for (let k = 0; k <= steps + 2; k++) {
          const t = k === 0 ? l : k === steps + 2 ? r : l + 0.012 + (r - l - 0.024) * (k - 1) / steps;
          const [u, v] = point(t);
          const d = Math.hypot(u - x, v - z);
          const cuts = [0.414, 0.99, d * 0.875, d];
          const inner = cuts[row] + 0.005, outer = cuts[row + 1] - 0.005;
          for (const [h, radius] of [outer, outer - 0.01, inner + 0.01, inner].entries()) {
            const edge = k === 0 || k === steps + 2 || h === 0 || h === 3;
            pos.setXYZ(h * (steps + 3) + k, x + (u - x) * radius / d, edge ? 0.005 : 0.012, z + (v - z) * radius / d);
          }
        }
        const g = tile.toNonIndexed();
        g.computeVertexNormals();
        pieces.add(tinted(g, tones[(i + j + row) % tones.length]));
      }
    }
  }
}

// The middle porch is set back between the two projecting pavilions.
// Measure out from the glass here so the paired mats and four leaves
// stay on the same module as the sidelights in eastArcade.
function doorLanding(pieces, mass, arcade, north, south) {
  const mid = (north + south) / 2;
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
  // Carry the entrance joints through the two bare side aisles.
  // Leave the outer porch floors and the central mats on their own
  // module, with a narrow darker file under each column base.
  for (const side of [-1, 1]) {
    const end = side < 0 ? mid - north : south - mid;
    const edges = [2.94, 3.82, (3.82 + end - 1.02) / 2, end - 1.02, end];
    const flag = (a, b, ...args) => side < 0 ? paving(-b, -a, ...args) : paving(a, b, ...args);
    flag(edges[0], end, 0.48, 4.56, 0.048, roofs[1]);
    for (let j = 1; j < edges.length; j++) {
      for (let row = 0; row < 4; row++) {
        const d = row === 0 ? 0.48 : 0.62 + row * 0.98;
        flag(edges[j - 1] + 0.009, edges[j] - 0.009, d + 0.009, 0.62 + (row + 1) * 0.98 - 0.009,
          0.052, j === 1 || j === 4 ? roofs[2] : cornice);
      }
    }
  }
  // Carry the pale surround above the four leaves and both fixed
  // sidelights. Leave the full row of transom glass exposed between
  // the meeting rail and the projecting stone head.
  for (const x of [-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7]) {
    const outer = Math.abs(x) === 2.7, w = outer ? 0.165 : 0.065;
    band(x - w, x + w, 0.19, 3.63, outer ? 0.68 : 0.21, FRONTAGE.lintel, 0.064);
  }
  band(-2.56, 2.56, 2.64, 2.85, 0.59, FRONTAGE.lintel, 0.13);
  band(-2.56, 2.56, 3.59, 3.68, 0.69, cornice, 0.11);
  band(-2.87, 2.87, 3.68, 4.29, 0.684, precast, 0.11);
  mass.loft(rect(-2.87, 2.87, 0.685, 0.11), rect(-3.04, 3.04, 0.836, 0.11),
    4.29, 4.49, FRONTAGE.lintel, { cap: true });
  band(-3.07, 3.07, 4.49, 4.62, 0.88, FRONTAGE.lintel, 0.12);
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

// The side aisles stand on the same low slab as the door landing.
// Align the joints with the column bases and stop the outer file
// behind the planters. A shallow stone bevel meets the brick returns.
function porchPaving(pieces, mass, { rect }, l, r) {
  const mid = (l + r) / 2;
  // Stop the flags at the axes of the outside columns, leaving the
  // continuous stone margin to carry the bevel at the end of each aisle.
  const edges = [l + 0.58, l + 1.08, (l + mid + 0.58) / 2, mid - 0.5, mid + 0.5,
    (mid + r - 0.58) / 2, r - 1.08, r - 0.58];
  inset(pieces, rect(edges[0], edges.at(-1), -1.37, -5.09), 0.047, FRONTAGE.roofs[1]);
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1], b = edges[i];
    for (let j = 0; j < 3; j++) {
      const d = -1.37 - j * 1.24;
      inset(pieces, rect(a + 0.009, b - 0.009, d - 0.009, d - 1.231), 0.052, i % 2 ? cornice : roofs[2]);
    }
  }
  const side = l === 0 ? -1 : 1, end = side < 0 ? l : r;
  const strip = (a, b, width) => rect(end + Math.min(0, side * width) - 0.01,
    end + Math.max(0, side * width) + 0.01, a, b);
  for (let j = 0; j < 3; j++) {
    const d = -1.37 - j * 1.24;
    mass.loft(strip(d, d - 1.23, 0.24), strip(d - 0.009, d - 1.221, 0.024), 0, 0.052, cornice, { cap: true });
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
  const centre = 246.845;
  const rail = (l, r, a, b) => [[l, z + a], [r, z + a], [r, z + b], [l, z + b]];
  inset(pieces, rail(246.7, 246.99, -1.34, 1.34), 0.006, tires);
  for (const x of [246.71, 246.95]) inset(pieces, rail(x, x + 0.03, -1.34, 1.34), 0.013, silver);
  inset(pieces, rail(centre - 0.014, centre + 0.014, -1.33, 1.33), 0.009, slate);

  // Fold the bars into the channel. The rails close both ends, so
  // only the two shoulders and the tread need faces. Each half tray
  // fits one camera cut, ordered from its centre to both end plates.
  const rib = new PlaneGeometry(0.21, 1, 1, 3);
  const { position } = rib.attributes;
  for (const [i, d] of [-0.031, -0.021, 0.021, 0.031].entries()) {
    const y = i === 0 || i === 3 ? 0.006 : 0.014;
    position.setXYZ(2 * i, -0.105, y, d);
    position.setXYZ(2 * i + 1, 0.105, y, d);
  }
  const bar = tinted(rib.toNonIndexed(), roofs[1]);
  bar.computeVertexNormals();
  for (const side of [-1, 1]) {
    const mid = side * 0.67;
    for (let j = 0; j < 5; j++) {
      for (const sign of [-1, 1]) pieces.add(bar.clone(), centre, 0, z + mid + sign * (j + 0.5) * 0.126);
    }
    for (const end of [mid - 0.64, mid + 0.64]) {
      inset(pieces, rail(246.74, 246.95, end - 0.02, end + 0.02), 0.014, silver);
    }
  }
}

// Layer the court borders from the taller clipped hedge down to the
// flowers along the walk. Round the ends of the mulch back into the lawn.
function courtBorder(pieces, { shrubs, shadows, street }, a, b) {
  const { point, length } = edgeFrame(a, b);
  const turn = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const soil = tinted(new PlaneGeometry(1, 1, Math.ceil(length / 0.29) + 4, 8), FRONTAGE.hotelGlass[0]);
  const { position, color } = soil.attributes;
  for (let i = 0; i < position.count; i++) {
    const d = position.getY(i) * 2;
    const t = (position.getX(i) + 0.5) * (length + 1.32) - 0.66;
    const end = Math.max(0, -t, t - length) / 0.66;
    const width = (0.88 + 0.05 * Math.sin(1.7 * t + a[0])) * (1 - 0.78 * end ** 2);
    const [x, z] = point(t, d * width - 0.14);
    const grain = Math.cos(29 * x - 13 * z) * Math.sin(24 * z + 11 * x);
    const rise = (1 - d * d) * (1 - end ** 2);
    const light = 0.87 - 0.42 * rise + 0.16 * grain;
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
    position.setXYZ(i, x, 0.008 + rise * (0.087 + 0.012 * grain), z);
  }
  soil.computeVertexNormals();
  pieces.add(soil);

  // Broaden the shoulders of the shrubs and vary their height in groups.
  // Keep the same low-poly crowns and shared foliage batch as the median.
  const count = Math.ceil(length / 0.85);
  for (let i = 0; i <= count; i++) {
    const t = length * i / count, phase = t * 1.48 + a[1];
    const [x, z] = point(t, 0.065 * Math.sin(phase * 2.7));
    const h = 0.48 + 0.11 * Math.cos(phase) + 0.04 * Math.sin(3 * phase);
    const crown = new IcosahedronGeometry(1, 1);
    const p = crown.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j), v = p.getY(j), w = p.getZ(j);
      const swell = 1 + 0.21 * v * v + 0.068 * Math.sin(5 * u - 6 * w + phase);
      p.setXYZ(j, 0.74 * u * swell, h * (v + 0.69 + 0.09 * Math.sin(5 * w + phase)), 0.59 * w * swell);
    }
    crown.computeVertexNormals();
    shrubs.add(crown, x, street, z, turn);
    shadows.disc(x, street, z, 0.45, 0.98, 0.54);
  }

  const flowers = Math.ceil(length / 0.44);
  for (let i = 0; i < flowers; i++) {
    const t = (i + 0.5) * length / flowers, phase = t * 1.7 + a[0];
    const [x, z] = point(t, -0.72 + 0.09 * Math.cos(phase * 3));
    const size = 0.31 + 0.057 * Math.sin(phase) + 0.026 * Math.cos(4 * phase);
    const bloom = Math.cos(phase) > 0.55 ? null : flagColors[Math.sin(phase) > 0 ? 4 : 2];
    tuft(pieces, x, 0.034, z, size, phase, bloom);
  }
}

// The two flower pockets and the three hedge runs use the same
// crowned section. Keep eight intervals across every joining cut.
export const medianHedge = [[263.14, 334.65, 0.57], [269.12, 338.62, 1.03],
  [279.97, 348.03, 0.78], [294.1, 361.46, 0.5]];

function medianMulch(pieces, steps, section) {
  const soil = tinted(new PlaneGeometry(1, 1, steps, 8), FRONTAGE.hotelGlass[0]);
  const { position, color } = soil.attributes;
  const surface = (t, d) => {
    const [x, z, fade, toe = 1] = section(t, d);
    const grain = Math.sin(27 * x + 8 * z) * Math.cos(33 * z - 14 * x);
    const rise = (1 - d * d) * (0.021 * toe + fade * (0.067 + 0.017 * grain));
    return [x, 0.009 + rise, z, 0.53 + 0.24 * Math.abs(d) + 0.16 * grain];
  };
  for (let i = 0; i < position.count; i++) {
    const [x, h, z, light] = surface(position.getX(i) + 0.5, position.getY(i) * 2);
    position.setXYZ(i, x, h, z);
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
  soil.computeVertexNormals();
  pieces.add(soil);
  return surface;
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
    medianMulch(pieces, Math.ceil(length / 0.26), (t, d) => {
      const fade = Math.min(1, i === 1 ? t * length : 1, i === hedge.length - 1 ? (1 - t) * length : 1);
      return [...bed(t, d), fade];
    });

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

// A circular kerb tangent to both long sides. The same stations
// turn the granite, brick headers, gutter pan and painted line.
export function roundedEnd([x, z], radius, entry, exit) {
  const tangent = ([a, b], side) => Math.atan2(b - z, a - x) +
    side * Math.acos(radius / Math.hypot(a - x, b - z));
  const start = tangent(entry, 1), end = tangent(exit, -1);
  const sweep = (end - start + Math.PI * 2) % (Math.PI * 2);
  const steps = Math.ceil(sweep * 6);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = start + sweep * i / steps;
    return [x + radius * Math.cos(angle), z + radius * Math.sin(angle)];
  });
}

// The last two points are the ends of the straight crossing kerb.
const left = [315.41, 374.85], right = [313.17, 379.49];
export const marketFork = [...roundedEnd([308.99, 376.02], 0.69, right, left), left, right];

// Measure the usable width parallel to the crossing. The two kerbs
// converge at different angles, so offset each independently to leave
// turf between the mulch and the brick soldier course.
function refugeGarden(pieces, { street, shadows }) {
  const tipA = marketFork[0], tipB = marketFork.at(-3);
  const { length, point } = edgeFrame(left, right);
  const ux = (right[0] - left[0]) / length, uz = (right[1] - left[1]) / length;
  const bound = (tip, start, sign) => {
    const [x, z] = point(start);
    const dx = tip[0] - x, dz = tip[1] - z;
    const slope = (dx * ux + dz * uz) / (dz * ux - dx * uz);
    const inset = sign * 0.81 * Math.hypot(1, slope);
    return depth => start + depth * slope + inset;
  };
  const a = bound(tipB, 0, 1), b = bound(tipA, length, -1);
  const bed = (t, d) => {
    const depth = 0.85 + 3.36 * t;
    const half = (b(depth) - a(depth)) / 2;
    const round = 0.32 * Math.max(0, 1 - t * 7) ** 2 + 0.09 * Math.max(0, 9 * t - 8) ** 2;
    const [x, z] = point(a(depth) + half + d * (half - round), -depth);
    const rise = (1 - d * d) * Math.min(1, t * 7, (1 - t) * 6);
    return [x, 0.008 + 0.098 * rise, z];
  };
  const soil = tinted(new PlaneGeometry(1, 1, 22, 12), FRONTAGE.hotelGlass[0]);
  const { position, color } = soil.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = bed(position.getX(i) + 0.5, position.getY(i) * 2);
    const grain = Math.sin(31 * x + 12 * z) * Math.cos(27 * z - 13 * x);
    const light = 0.84 - y * 3 + 0.14 * grain;
    position.setXYZ(i, x, y * (1 + 0.09 * grain), z);
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
  soil.computeVertexNormals();
  pieces.add(soil);

  // Step the planting down towards the waiting area. Stagger the
  // outer flowers around the taller spine, stopping before the tip.
  for (const [row, count] of [6, 5, 5, 4, 4, 3, 2, 1].entries()) {
    for (let i = 0; i < count; i++) {
      const phase = row * 2.4 + i * 1.7;
      const d = ((i + 0.5) / count - 0.5) * 2;
      const [x, y, z] = bed(0.082 + row * 0.116 + 0.016 * Math.sin(phase), d);
      const size = 0.21 + 0.11 * (1 - Math.abs(d)) * Math.sin(row * Math.PI / 7) + 0.02 * Math.cos(phase);
      const flower = Math.abs(d) > 0.45 ? flagColors[4] : row % 3 ? flagColors[3] : null;
      tuft(pieces, x, y - 0.012, z, size, phase, flower);
      shadows.disc(x, street, z, size * 0.74, size * 1.16, 0.48);
    }
  }
}

// Centres of the two kerb arcs and the rounded planting pockets.
export const medianEnds = [[260.6, 333.12], [297.1, 364.4]];

// Round the outer end of each pocket into the nose. The opposite
// cut takes the exact cross section of the adjoining hedge, including
// the fall to the turf at either side of the mulch.
function medianPocket(pieces, clump, start, end, next) {
  const radius = end[2];
  const { point, length } = edgeFrame(start, end);
  const seam = edgeFrame(end, next);
  const bed = medianMulch(pieces, Math.ceil(length / 0.14), (t, d) => {
    const [a, b] = point(-radius * Math.sqrt(1 - d * d), radius * d);
    const [u, v] = seam.point(0, radius * d);
    const toe = 1 - Math.max(0, 1 - t * 4) ** 2;
    return [a + (u - a) * t, b + (v - b) * t, Math.min(toe, (1 - t) * length), toe];
  });

  // Short tufts follow the curved margin. Stagger the blooms on
  // either side of the spine and root them in the shaped surface.
  for (let j = 0; j <= 6; j++) {
    for (const side of [-1, 0, 1]) {
      const phase = j * 2.4 + length + side;
      const t = 0.09 + j * 0.14 + side * 0.027;
      const [u, h, v] = bed(t, side * (0.56 + 0.05 * Math.sin(phase)));
      const size = (side ? 0.24 : 0.31) + 0.028 * Math.sin(phase) - (j ? 0 : 0.054);
      clump([u, v], phase, size, side ? flagColors[j % 3 ? 3 : 4] : null, h - 0.012);
    }
  }
}

// Narrow planting pockets below the trees and at the two median
// noses. Use the same folded leaves as the other downtown beds.
export function marketDetails(mass, shade, shops, garden, frontage, hedge = [], hedgerows = [], forks = []) {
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
    doorLanding(pieces, mass, arcade, north, south);
    finishSite();
    for (const [a, b] of [[0, north], [south, arcade.length]]) {
      porchPaving(pieces, mass, arcade, a, b);
      porchBeds(pieces, arcade, a, b, garden);
      finishSite();
    }
  }
  for (const z of shops) {
    apronDrain(pieces, z);
    finishSite();
  }
  for (const fork of forks) {
    gardenLanding(pieces, fork);
    finishSite();
  }
  const clump = ([x, z], phase, size, bloom, y = 0.024) => {
    tuft(pieces, x, y, z, size, phase, bloom);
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
  const spine = hedge.length >= 2 ? hedge : medianHedge;
  for (const [i, nose] of medianEnds.entries()) {
    medianPocket(pieces, clump, nose, spine.at(i ? -1 : 0), spine.at(i ? -2 : 1));
    finishSite();
  }
  refugeGarden(pieces, garden);
  finishSite();
  medianBed(pieces, hedge, finishSite);
  for (const [a, b] of hedgerows) {
    courtBorder(pieces, garden, a, b);
    finishSite();
  }
  const mesh = pieces.mesh(planterFinish(), 'Market Street inlays and planting');
  mesh.position.y = street;
  return { mesh, rangeSizes };
}
