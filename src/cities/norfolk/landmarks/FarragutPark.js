import { FRONTAGE as t, flagColors, leafTints } from '../materials.js';
import { circle } from './MemorialDome.js';
import { face } from './StreetFront.js';

// Keep the fixtures within the square of the existing pier cap.
// The park side and the walk side both see the lantern and brickwork.
function gatePier(mass, { band, rect, panel }, x) {
  const square = r => rect(x - r, x + r, r, -r);
  const pier = (base, top, r, tone) => band(x - r, x + r, base, top, r, tone, -r);
  pier(0, 1.31, 0.16, t.masonry[2]);
  for (let i = 1; i < 15; i++) {
    const y = i * 0.084;
    panel(x - 0.16, x + 0.16, y, y + 0.009, t.stone, 0.165);
    panel(x + 0.16, x - 0.16, y, y + 0.009, t.stone, 0.165);
  }
  pier(0, 0.13, 0.18, t.cornice);
  pier(1.24, 1.31, 0.177, t.stationBrick);
  pier(1.31, 1.39, 0.21, t.precast);
  mass.loft(square(0.21), square(0.14), 1.39, 1.45, t.lintel, { cap: true });
  pier(1.45, 1.53, 0.107, t.tires);
  pier(1.53, 1.81, 0.083, t.shop);
  for (const u of [x - 0.085, x + 0.085]) {
    for (const d of [-0.085, 0.085]) band(u - 0.012, u + 0.012, 1.53, 1.81, d + 0.012, t.tires, d - 0.012);
  }
  pier(1.81, 1.84, 0.136, t.tires);
  mass.loft(square(0.136), square(0.032), 1.84, 1.95, t.slate, { cap: true });
  pier(1.95, 2, 0.027, t.tires);
}

// Bow the tops of the two iron returns down towards the lawn.
// Keep the hinge straps and post caps within the width of the piers.
function gateReturn(mass, f) {
  const { band, rect, length } = f;
  const end = length - 0.06, iron = t.paint[6];
  const post = r => rect(length - r, length + r, r, -r);
  band(end, length + 0.06, 0, 1.17, 0.06, iron, -0.06);
  for (const y of [0.06, 1.11]) band(length - 0.084, length + 0.084, y, y + 0.066, 0.084, t.slate, -0.084);
  mass.loft(post(0.09), post(0.034), 1.176, 1.252, iron, { cap: true });
  for (const y of [0.16, 0.94]) {
    band(0.16, end, y, y + 0.06, 0.036, iron, -0.036);
    band(0.16, 0.3, y - 0.045, y + 0.105, 0.058, t.bronze, -0.058);
  }
  // Cut the same parabola at both edges of the rail so the iron
  // stays a constant thickness as it levels out at the end post.
  const run = end - 0.16;
  const cut = h => end - run * Math.sqrt(Math.max(0, Math.min(1, h / 0.23)));
  const section = h => rect(cut(h), cut(h - 0.06), 0.027, -0.027);
  const heights = [0.001, 0.015, 0.03, 0.06, 0.064, 0.075, 0.09, 0.12, 0.16, 0.2, 0.23, 0.26, 0.289];
  for (let i = 1; i < heights.length; i++) {
    const a = heights[i - 1], b = heights[i];
    mass.loft(section(a), section(b), 1.1 + a, 1.1 + b, iron, { soffit: i === 1, cap: i === heights.length - 1 });
  }
  for (let i = 1; i < 10; i++) {
    const x = end - run * i / 10;
    band(x - 0.021, x + 0.021, 0.12, 1.13 + 0.23 * (i / 10) ** 2, 0.021, iron, -0.021);
  }
}

// Roll the metal lip back over a dished lining. Reverse the inner
// faces so the inside of each basin is visible from the walk.
function basin(mass, centre, r, y) {
  const rim = radius => circle(centre, radius, 20);
  mass.loft(rim(r * 0.59), rim(r), y - 0.129, y, t.patina, { soffit: true });
  mass.block(rim(r + 0.008), { holes: [rim(r - 0.027).reverse()],
    base: y, top: y + 0.023, tone: t.silver, roof: t.lintel, edges: false });
  mass.loft(rim(0.049).reverse(), rim(r - 0.027).reverse(), y - 0.069, y, t.silver);
  mass.loft(rim(0.049), rim(0.049), y - 0.08, y - 0.069, t.slate, { cap: true });
}

// Two heights on one post, with the dog's dish facing the lawn.
// The pad sits in the pocket between the gate return and the fence.
function fountain(mass, { point, band, rect }, { clay, paving }) {
  const x = 7.86, d = -1.15;
  clay.shape(rect(6.02, 9.52, -0.13, -2.96));
  paving.trim.landing({ at: (t, s) => point(6.24 + t, -1.52 + s), length: 3.12, width: 2.56 });
  const post = r => circle(point(x, d), r, 16);
  mass.loft(post(0.258), post(0.258), 0, 0.064, t.slate, { cap: true });
  mass.loft(post(0.217), post(0.145), 0.064, 0.19, t.patina, { cap: true });
  mass.loft(post(0.134), post(0.134), 0.19, 0.87, t.patina, { cap: true });
  for (const y of [0.2, 0.76]) mass.loft(post(0.149), post(0.149), y, y + 0.036, t.slate, { cap: true });
  band(x - 0.074, x + 0.074, 0.112, 0.188, d - 0.12, t.patina, d - 0.63);
  basin(mass, point(x, d - 0.56), 0.245, 0.291);
  basin(mass, point(x, d), 0.269, 0.954);
  // A short feed over the low bowl, below the two push plates.
  band(x - 0.036, x + 0.036, 0.37, 0.429, d - 0.12, t.patina, d - 0.414);
  band(x - 0.026, x + 0.026, 0.335, 0.371, d - 0.35, t.silver, d - 0.401);
  // Bubbler and shield on the upper lip.
  band(x - 0.045, x + 0.045, 0.95, 1.047, d + 0.26, t.slate, d + 0.154);
  band(x - 0.028, x + 0.028, 1.012, 1.039, d + 0.168, t.silver, d + 0.085);
  for (const y of [0.48, 0.635]) {
    band(x - 0.064, x + 0.064, y, y + 0.108, d - 0.112, t.slate, d - 0.154);
    band(x - 0.046, x + 0.046, y + 0.019, y + 0.089, d - 0.154, t.silver, d - 0.168);
  }
}

// Narrow leaves rise in sprays just inside the edging. Vary the lean
// and height within each clump so the dark mulch shows between them.
function groundCover(mass, [x, z], seed) {
  const height = 0.21 + 0.043 * Math.sin(seed * 5);
  for (let i = 0; i < 6; i++) {
    const angle = seed + 2.4 * i, u = Math.cos(angle), v = Math.sin(angle);
    const cut = (r, w) => [-w, w].map(s => [x + u * r - v * s, z + v * r + u * s]);
    const h = height + 0.037 * Math.sin(i + seed);
    const fold = cut(0.093, 0.049);
    mass.loft(cut(0.024, 0.024), fold, 0.024, h, leafTints[4]);
    const reach = 0.175 + 0.049 * Math.sin(seed + i * 3);
    mass.loft(fold, cut(reach, 0.003), h, h + 0.048 + 0.042 * (i % 3), leafTints[i % 4]);
  }
  if (seed % 3 === 0) return;
  const tip = height + 0.132;
  const stem = circle([x, z], 0.012, 3);
  mass.loft(stem, stem, 0.025, tip, leafTints[1]);
  const petals = circle([x, z], 0.061, 5);
  mass.loft(circle([x, z], 0.018, 5), petals, tip, tip + 0.055,
    seed % 2 ? flagColors[2] : flagColors[4], { cap: true });
}

// Follow the existing mulch perimeter, including where it meets the
// brick terrace. Two tapered headers share each straight chord.
function treeWell(mass, at, seed) {
  const rim = circle(at, 1.24, 16);
  mass.block(rim, { top: 0.025, tone: t.bronze, roof: t.bronze, edges: false });
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    const point = (u, r) => at.map((v, k) => v + r * (a[k] + (b[k] - a[k]) * u - v));
    for (const j of [0, 1]) {
      const brick = cut => {
        const l = j / 2 + cut, r = (j + 1) / 2 - cut;
        return [point(l, 0.82 + cut), point(l, 1 - cut), point(r, 1 - cut), point(r, 0.82 + cut)];
      };
      const tone = (i + seed + j) % 3 ? t.masonry[2] : t.masonry[0];
      mass.loft(brick(0), brick(0.012), 0.025, 0.068, tone, { cap: true });
    }
    if ((i + seed) % 4) {
      const root = point(0.5 + 0.21 * Math.sin(i * 3 + seed), 0.6 + 0.043 * Math.cos(i * 4));
      groundCover(mass, root, i + seed);
    }
  });
}

// Two benches share a brick terrace with a clipped hedge between
// their backs. Stop the stone edging before the adjacent tree wells.
function terrace(mass, { point, rect }, a, b, { clay, gardens, paving }) {
  const l = a - 1.89, r = b + 1.89;
  clay.shape([point(l, -0.28), point(r, -0.28), point(r, -2.28),
    point(r - 0.68, -2.96), point(l + 0.68, -2.96), point(l, -2.28)]);
  gardens.bed(point(a + 1.69, -1.06), point(b - 1.69, -1.06));
  // A bevelled coping course along the lawn face, between the two
  // clipped corners of the garden bed.
  const start = a + 2, run = b - 2 - start;
  const n = Math.round(run / 0.24);
  for (let i = 0; i < n; i++) {
    const u = start + run * i / n, v = start + run * (i + 1) / n;
    mass.loft(rect(u, v, -1.56, -1.726), rect(u + 0.008, v - 0.008, -1.568, -1.718),
      0.166, 0.213, i % 3 ? t.masonry[0] : t.masonry[2], { cap: true });
  }
  paving.sill(point(l + 1.35, -2.96), point(r - 1.35, -2.96));
}

// The small lawn and dog run at York and Duke. The park outline and
// the curved sidewalk are mapped separately. Fit the garden furniture
// to an inset of the lawn, leaving the entire public walk outside it.
export function farragutPark(plan, mass, trees, surfaces) {
  const { clay, paving } = surfaces;
  const { ring } = plan.areas.find(a => a.id === 1055968671);
  const inset = ring.map(([x, z]) => [-469 + (x + 469) * 0.92, 132 + (z - 132) * 0.92]);
  const side = i => face(mass, inset[i], inset[(i + 1) % inset.length]);
  const iron = t.paint[6];
  function fence(f, l, r) {
    const { band, panel } = f;
    const n = Math.ceil((r - l) / 2.65);
    for (let i = 0; i < n; i++) {
      const a = l + i * (r - l) / n, b = l + (i + 1) * (r - l) / n;
      band(a - 0.055, a + 0.055, 0, 1.19, 0.055, iron, -0.055);
      band(a - 0.08, a + 0.08, 1.19, 1.24, 0.08, t.slate, -0.08);
      for (const y of [0.16, 1.02]) band(a, b, y, y + 0.057, 0.036, iron, -0.036);
      // Both sides of the park are visible from the street.
      const bars = Math.ceil((b - a) / 0.17);
      for (let j = 1; j < bars; j++) {
        const x = a + j * (b - a) / bars;
        panel(x - 0.019, x + 0.019, 0.11, 1.13, iron, 0.012);
        panel(x + 0.019, x - 0.019, 0.11, 1.13, iron, 0.012);
      }
    }
  }

  // Brick thresholds at the corner crossing and the Bute end. A
  // return either side of each gate leaves the approach open.
  inset.forEach((_, i) => {
    const f = side(i), w = f.length;
    if (i !== 2 && i !== 7) return fence(f, 0, w);
    const mid = w / 2;
    const at = (x, d) => f.point(mid + x, d);
    clay.shape([at(-1.175, 2.25), at(1.175, 2.25), at(1.175, -1.91), at(1.93, -2.66),
      at(1.93, -3.28), at(-1.93, -3.28), at(-1.93, -2.66), at(-1.175, -1.91)]);
    paving.sill(at(-0.84, -0.16), at(0.84, -0.16));
    paving.sill(at(-1.93, -3.28), at(1.93, -3.28));
    fence(f, 0, mid - 1.05);
    fence(f, mid + 1.05, w);
    for (const s of [-1, 1]) {
      const x = mid + s * 1.05;
      const p = d => f.point(x, d);
      gateReturn(mass, face(mass, p(0), p(-1.8)));
      gatePier(mass, f, x);
    }
  });

  // Stay behind the curve of the public sidewalk and outside the
  // flared brick landing at each entrance.
  for (const i of [1, 3, 7]) {
    const { point, length } = side(i);
    const end = i === 7 ? length / 2 - 1.64 : length - 0.24;
    surfaces.gardens.bed(point(0.24, -0.96), point(end, -0.96));
  }
  fountain(mass, side(7), surfaces);
  terrace(mass, side(8), 9, 20, surfaces);
  terrace(mass, side(9), 12, 22, surfaces);

  // Face the slatted benches into the lawn. Keep the middle free
  // for play and place the trunks clear of the seating aprons.
  for (const [i, d] of [[8, 9], [8, 20], [9, 12], [9, 22]]) {
    const { band, rect } = side(i);
    // Join the cast frames with a stretcher under the seat. Taper
    // the two corner brackets into the rail under the front slat.
    band(d - 0.86, d + 0.86, 0.183, 0.231, -1.36, iron, -1.419);
    band(d - 0.86, d + 0.86, 0.357, 0.421, -1.341, iron, -1.409);
    for (const x of [d - 0.86, d + 0.86]) {
      const bracket = run => rect(Math.min(x, x + run), Math.max(x, x + run), -1.361, -1.401);
      const inward = Math.sign(d - x);
      mass.loft(bracket(inward * 0.049), bracket(inward * 0.216), 0.228, 0.361, iron);
      // Both feet bear on one stone sleeper across the herringbone.
      mass.loft(rect(x - 0.144, x + 0.144, -0.883, -1.577),
        rect(x - 0.123, x + 0.123, -0.904, -1.556), 0, 0.031, t.cornice, { cap: true });
      // Splayed cast feet, a rounded arm and a raked back upright.
      const strap = z => rect(x - 0.039, x + 0.039, z + 0.035, z - 0.035);
      for (const s of [-1, 1]) {
        const z = -1.23 + s * 0.201;
        band(x - 0.086, x + 0.086, 0, 0.043, z + 0.068, iron, z - 0.068);
        mass.loft(strap(z), strap(-1.23 + s * 0.133), 0.043, 0.39, iron);
      }
      band(x - 0.051, x + 0.051, 0.38, 0.425, -0.94, iron, -1.46);
      mass.loft(strap(-1.07), strap(-0.932), 0.41, 0.94, iron, { cap: true });
      mass.loft(strap(-1.38), strap(-1.446), 0.48, 0.634, iron);
      mass.loft(strap(-1.446), strap(-1.395), 0.634, 0.706, iron, { soffit: true });
      band(x - 0.039, x + 0.039, 0.681, 0.729, -0.98, iron, -1.414);
    }
    for (let j = 0; j < 5; j++) {
      const z = -0.98 - 0.11 * j;
      band(d - 1.05, d + 1.05, 0.42, 0.48, z, t.bronze, z - 0.092);
    }
    for (const y of [0.56, 0.69, 0.82]) {
      const slat = h => {
        const z = -1.095 + (h - 0.41) * 0.26;
        return rect(d - 1.05, d + 1.05, z, z - 0.057);
      };
      mass.loft(slat(y), slat(y + 0.106), y, y + 0.106, t.masonry[2], { cap: true, soffit: true });
    }
  }
  const grove = [[-481.3, 124], [-463, 122.8], [-455.5, 129.7], [-468.4, 142.6], [-475.7, 138.9]];
  grove.forEach((at, i) => {
    trees.push({ at, id: -1055968671 - i, size: 1.04 + (i % 3) * 0.1, spreading: true });
    treeWell(mass, at, i);
  });
}
