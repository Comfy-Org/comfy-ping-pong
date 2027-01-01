import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { banks } from './WalkRuns.js';

// For a ramp starting on a bend in the through walk, trim the back
// of each ramp to the two outside edges of the flags. Leave the last
// granite course and the tactile seat square to the crossing.
export function trimRamp(ramp, walk, i, join = Math.min) {
  const { at, length } = ramp;
  const edges = walk.slice(i, i + 2).map((end, j) => {
    const { point } = edgeFrame(walk[i - 1 + j], end);
    const [x, z] = point(0, -1.2), [u, v] = point(1, -1.2);
    const distance = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
    const slope = distance(at(1, 0)) - distance(at(0, 0));
    return d => -distance(at(0, d)) / slope;
  });
  ramp.at = (t, d) => {
    const heel = edges.length === 1 ? edges[0](d) : join(edges[0](d), edges[1](d));
    return at(t + heel * Math.max(0, 1 - t / (length - 0.3)), d);
  };
}

export const woodCrossings = new Set([1478676478, 1478676479, 1478676480]);

// Centre each set of bars between gutters. Adjacent asphalt cuts
// often meet at a centreline node. Restart the spacing only after
// an actual gap in the paint, such as a paved refuge.
export function eastLadders({ eastPaint, bars, crossingBed }) {
  const spans = [];
  for (const { id, run: [a, b], width } of eastPaint) {
    const prev = spans.at(-1);
    if (prev?.id === id && Math.hypot(a[0] - prev.b[0], a[1] - prev.b[1]) < 0.01) prev.b = b;
    else spans.push({ id, a, b, width });
  }
  // At the divided avenue the new channels span both sides of the
  // refuge, the lawn side of Lincoln and the first sill on Church.
  const starts = new Set([1272227377, 1272227375].map(id => spans.find(span => span.id === id)?.a));
  const firstApproach = spans.find(span => span.id === 1272227374)?.a;
  for (const { id, a, b, width } of spans) {
    const { point, length } = edgeFrame(a, b);
    // A clear strip of asphalt at the sill keeps the first white
    // stripe off the granite even on the very short service drives.
    // Mariner, Bute and the three Wood ladders span a 42 cm gutter at
    // both ends, including the two sides of each refuge.
    const inset = id === 1272227378 || id === 1368404383 || woodCrossings.has(id) ? 0.56 : 0.092;
    const start = starts.has(a) || (id === 1272227374 && a !== firstApproach) ? 0.56 : inset;
    const end = id === 1272227374 || id === 1304466651 ? 0.56 : inset;
    const ends = [point(start), point(length - end)];
    crossingBed.ribbon([a, b], width, false);
    bars.stripes(ends, width, 0.54, 0.61);
  }
}

// The edge stones flank the three castings in each warning panel.
// Match their joints to the plate divisions. Slotted inserts drain
// the ends without raising a lip across the path.
export function sillStones(mass, plates) {
  for (const [x, z, turn] of plates) {
    const s = Math.sin(turn), c = Math.cos(turn);
    const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    const stone = (l, r, a, b, y, h, tone) => {
      const ring = d => [at(l + d, a + d), at(r - d, a + d), at(r - d, b - d), at(l + d, b - d)];
      mass.loft(ring(0), ring(0.004), y, h, tone, { cap: true });
    };
    for (const side of [-1, 1]) {
      const t = 1.191 * side;
      stone(t - 0.144, t + 0.144, -0.302, 0.302, 0, 0.005, FRONTAGE.roofs[2]);
      stone(t - 0.101, t + 0.101, -0.248, 0.248, 0.005, 0.009, FRONTAGE.tires);
      for (let i = -3; i <= 3; i++) {
        const v = 0.067 * i;
        stone(t - 0.094, t + 0.094, v - 0.018, v + 0.018, 0.009, 0.014, FRONTAGE.windows[1]);
      }
      const edge = 0.394 * side;
      for (const u of [-0.677, 0, 0.677]) {
        stone(u - 0.328, u + 0.328, edge - 0.056, edge + 0.056, 0, 0.007, FRONTAGE.cornice);
      }
    }
  }
}

// The two Lincoln drives cross the sidewalk at different angles.
// Keep the scored strip continuous and clip the asphalt on both
// sides to the walk, including where the driveway leaves at a skew.
export function serviceApron({ landings, crossingBed }, { pts, width }, a, b, end = pts.at(-1)) {
  const { length, point } = edgeFrame(a, b);
  landings.push({ at: point, length, width: 2.4 });
  const { point: along, length: span } = edgeFrame(pts[0], end);
  const dx = (b[1] - a[1]) / length, dz = (a[0] - b[0]) / length;
  const cut = side => {
    const [x, z] = along(0, side), [u, v] = along(1, side);
    const shift = (x - a[0]) * dx + (z - a[1]) * dz;
    const slope = (u - x) * dx + (v - z) * dz;
    return d => along((d - shift) / slope, side);
  };
  const l = cut(width / 2), r = cut(-width / 2);
  for (const [t, edge] of [[0, -1.2], [span, 1.2]]) {
    crossingBed.shape([l(edge), along(t, width / 2), along(t, -width / 2), r(edge)]);
  }
  // The court banks start on the same skew cut as the asphalt.
  return side => cut(side)(1.2);
}

// A dropped concrete lip flares from the walk to the actual cut in
// the Lincoln curb. Trim the square road shoulders back to this line.
// Both sides share the ramp's joints, even on the oblique Tulip drive.
export function driveSill({ crossingBed }, mass, a, b, left, right) {
  const walk = edgeFrame(a, b), curb = edgeFrame(left, right);
  const outer = d => curb.point(d * curb.length, -0.72);
  crossingBed.shape([left, right, outer(1), outer(0)]);
  const count = Math.round((walk.length - 0.3) / 1.7);
  const at = (t, d) => {
    const inner = walk.point(t, -1.2);
    const front = curb.point(curb.length * t / walk.length);
    return front.map((v, k) => v + (inner[k] - v) * d);
  };
  for (let i = 0; i < count; i++) {
    const l = i * (walk.length - 0.3) / count;
    const r = i === count - 1 ? walk.length : (i + 1) * (walk.length - 0.3) / count;
    const ring = d => [at(l + d, 1 - d), at(r - d, 1 - d), at(r - d, d), at(l + d, d)];
    mass.loft(ring(0.006), ring(0.017), 0, 0.018, FRONTAGE.cornice, { cap: true });
  }
}

// Bend around a square road cut. The end tangents meet at the old
// corner. Trim the projecting wedge back to the outer stone face.
export function curbReturn({ crossingBed, borders, landings }, mass, a, tip, b, ramp) {
  const curve = t => a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * tip[k] + t * t * b[k]);
  const side = Math.sign((tip[1] - a[1]) * (b[0] - tip[0]) - (tip[0] - a[0]) * (b[1] - tip[1]));
  let arc;
  if (!ramp || ramp.flush) {
    arc = Array.from({ length: 9 }, (_, i) => curve(i / 8));
    banks(mass, borders, arc, 0, [side], !ramp?.flush);
  } else {
    // The outer two stones on each side taper down to a clear opening.
    // The granite sill and asphalt cut follow the same curved front.
    const { length, plates } = ramp;
    const width = 3.04, chord = edgeFrame(a, b);
    const stop = 0.5 - width / (2 * chord.length);
    const mid = curve(0.5);
    const offset = side * length / chord.length;
    const back = [mid[0] + (b[1] - a[1]) * offset, mid[1] - (b[0] - a[0]) * offset];
    const axis = edgeFrame(back, mid);
    const lip = d => curve(0.5 + side * d / chord.length);
    const at = (t, d) => {
      const inner = axis.point(0, d);
      return lip(d).map((v, k) => inner[k] + (v - inner[k]) * t / length);
    };
    landings.push({ at, width, length, files: 4 });
    plates.push([...axis.point(length - 1.12), Math.atan2(mid[0] - back[0], mid[1] - back[1])]);
    const sill = Array.from({ length: 5 }, (_, i) => lip(side * (i - 2) * width / 4));
    arc = [a, curve(stop / 2), ...sill, curve(1 - stop / 2), b];
    if (ramp.channel) ramp.channel(arc, side);
    else {
      banks(mass, borders, arc.slice(0, 3), 0, [side]);
      banks(mass, borders, arc.slice(-3), 0, [side]);
    }
  }
  // Continue the outer face into the carriageway far enough to
  // bury the previous rectangular gutter, including its pale lip.
  const start = edgeFrame(a, tip).point(0, -side * 0.76);
  const end = edgeFrame(b, tip).point(0, side * 0.76);
  const apex = tip.map((v, k) => v + start[k] - a[k] + end[k] - b[k]);
  crossingBed.shape([...arc, end, apex, start]);
}

// The curb stones are set out along the actual street tangents.
// Seat grates on the lane side and cast a narrow shadow at the foot
// of each uninterrupted length, leaving the ramps at either end open.
export function eastGutter({ crossingBed }, mass, shadows, drains, a, b, side, width) {
  const { point, length } = edgeFrame(a, b);
  if (length < 12) return;
  const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
  const half = width / 2;
  const [x, z] = point(length / 2, side * half);
  shadows.pad(x, STREET, z, length - 1, 0.085, turn, 0.18, 0.47);
  if (length < 16) return;
  const count = Math.max(1, Math.round(length / 30));
  for (let i = 0; i < count; i++) {
    const t = length * (i + 0.5) / count;
    const grate = [...point(t, side * (half - 0.47)), turn];
    inletSeat(grate, crossingBed, mass, shadows);
    drains.push(grate);
  }
}

// The grass tips on Church have squared ends in the road survey.
// Round the two corners about the same local axis, keeping a straight
// section between them on the wider Bute island. The whole assembly
// sits beyond the tactile strip, leaving a clear path across the median.
function islandEnd({ crossingBed, grass, borders }, mass, shrubs, shadows, start, tip, half, nose = half) {
  const { point, length } = edgeFrame(start, tip);
  const r = Math.min(nose, 1.92), centre = length - r;
  const turn = side => Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return point(centre + r * Math.sin(a), side * (nose - r + r * Math.cos(a)));
  });
  const left = turn(1), right = turn(-1).reverse();
  const rim = [point(0, half), ...left, ...right.slice(nose === r ? 1 : 0), point(0, -half)];
  grass.shape(rim);
  banks(mass, borders, rim, 0, [-1]);
  // Cover the old square corner and the thin strip of flat kerb.
  crossingBed.shape([...rim, point(0, -half - 0.98), point(length + 3.35, -half - 0.98),
    point(length + 3.35, half + 0.98), point(0, half + 0.98)]);

  // Low, staggered planting in an oval mulch bed. Keep the brick
  // edging and the last metre before the ramp free of foliage.
  const mid = length * 0.51, reach = mid - 1.04, across = (half + nose) / 2 - 0.79;
  islandBed(mass, shrubs, shadows, point, mid, reach, across);
}

function islandBed(mass, shrubs, shadows, point, mid, reach, across) {
  const ring = Array.from({ length: 32 }, (_, j) => {
    const a = j * Math.PI / 16;
    return point(mid + reach * Math.cos(a), -across * Math.sin(a));
  });
  mass.block(ring, { top: 0.035, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  const rows = Math.floor(across / 0.89);
  for (let j = -rows; j <= rows; j++) {
    const d = j * 0.78;
    const extent = (reach - 0.28) * Math.sqrt(1 - (d / across) ** 2);
    const count = Math.ceil(2 * extent / 0.83);
    for (let i = 0; i < count; i++) {
      const t = mid + extent * ((i + 0.5) * 2 / count - 1);
      const [x, z] = point(t, d + 0.09 * Math.cos(t * 3.5));
      const h = 0.28 + 0.08 * Math.sin(x + z * 3);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.59, h, 0.52), x, STREET + h * 0.62, z, t);
      shadows.disc(x, STREET, z, 0.32, 0.49, 0.56, 12, 0.038);
    }
  }
}

export function eastCorners(avenues, mass, shrubs, shadows) {
  // Set the beds back from the two Bute crossings, along the axes
  // of the broad lawns between the first pair of street trees.
  islandBed(mass, shrubs, shadows, edgeFrame([497.95, -121.45], [500, -131]).point, 3.8, 2.35, 2.25);
  islandBed(mass, shrubs, shadows, edgeFrame([494.24, -97.87], [494, -85]).point, 4.6, 2.9, 2.5);
  islandEnd(avenues, mass, shrubs, shadows, [494.76, -102.41], [496.06, -108.66], 3.97);
  islandEnd(avenues, mass, shrubs, shadows, [504.39, -14.53], [505.98, -2.71], 1.54);
  islandEnd(avenues, mass, shrubs, shadows, [508.05, 12.85], [507.26, 7.06], 1.87);
  // The far end of the Wood refuge tapers as the two lanes merge.
  islandEnd(avenues, mass, shrubs, shadows, [508.63, 17.17], [509.53, 24.03], 1.84, 1.21);
}

// Church at Lincoln, from the corner exterior photographs. The tapered
// silver mast stands in the grass behind the refuge. Two open trusses
// carry shallow lanterns out towards the opposite carriageways.
function medianLight(mass, shadows, x, z) {
  const { silver, slate, lintel, precast, paint } = FRONTAGE;
  const { point } = edgeFrame([x, z], [x + 4, z + 1]);
  const shaft = r => Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5;
    return [x + r * Math.cos(angle), z + r * Math.sin(angle)];
  });
  const pole = (a, b, low, high, tone) => mass.loft(shaft(a), shaft(b), low, high, tone, { cap: true });
  pole(0.41, 0.39, 0, 0.12, precast);
  pole(0.27, 0.17, 0.12, 0.46, slate);
  pole(0.16, 0.084, 0.46, 9.86, silver);
  for (const y of [0.46, 9.15, 9.68]) pole(0.174, 0.174, y, y + 0.078, paint[1]);
  shadows.disc(x, STREET, z, 0.27, 0.65, 0.6);
  for (const side of [-1, 1]) {
    const section = (t, w, d) => [point(t * side - w, d), point(t * side + w, d),
      point(t * side + w, -d), point(t * side - w, -d)];
    const brace = (l, r, low, high, half) => {
      const web = t => section(t, half, 0.036);
      mass.loft(web(l), web(r), low, high, paint[1], { cap: true, soffit: true });
    };
    brace(0.06, 3.66, 9.72, 10.35, 0.19);
    brace(0.06, 3.12, 9.18, 10.25, 0.085);
    brace(0.98, 0.98, 9.52, 9.89, 0.025);
    mass.loft(section(4.05, 0.43, 0.16), section(4.05, 0.51, 0.22),
      10.19, 10.31, slate, { soffit: true });
    mass.loft(section(4.05, 0.51, 0.22), section(4, 0.38, 0.16), 10.31, 10.42, silver, { cap: true });
    mass.loft(section(4.19, 0.22, 0.11), section(4.19, 0.26, 0.14),
      10.15, 10.19, lintel, { soffit: true });
  }
}

// Unlettered call boxes and deep hoods face each other across Church.
// Keep the plinths behind the warning strips, clear of the through walk.
function crossingPost(mass, x, z, side) {
  const { tires, slate, silver, shop } = FRONTAGE;
  const box = (t, w, d) => [[x + side * t - w, z - d], [x + side * t + w, z - d],
    [x + side * t + w, z + d], [x + side * t - w, z + d]];
  const block = (t, w, d, base, top, tone) =>
    mass.block(box(t, w, d), { base, top, tone, edges: false, soffit: true });
  block(0, 0.26, 0.26, 0, 0.14, FRONTAGE.precast);
  mass.loft(box(0, 0.19, 0.19), box(0, 0.084, 0.084), 0.14, 0.54, slate, { cap: true });
  block(0, 0.063, 0.063, 0.54, 3.26, tires);
  block(0, 0.087, 0.087, 3.22, 3.29, slate);
  block(0.088, 0.055, 0.084, 0.96, 1.22, silver);
  block(0.146, 0.018, 0.046, 1.02, 1.11, shop);
  block(0.15, 0.12, 0.263, 2.48, 3.04, slate);
  block(0.276, 0.013, 0.234, 2.51, 3.01, tires);
  block(0.32, 0.17, 0.265, 3.01, 3.05, tires);
}

export function lincolnRefuge({ grass, borders, crossingBed }, mass, paving, shadows, west, east) {
  // The two mapped lanes arrive at different angles. Fill the bare
  // wedge behind the waiting area and turn each bank up to its sill.
  const left = [west, [522.36, -234.68], [522.94, -236.86], [523.46, -237.59]];
  const right = [east, [532.36, -237.61]];
  grass.shape([...left, ...right.slice().reverse(), [529, -228], [521, -228]]);
  for (const [points, side] of [[left, -1], [right, 1]]) {
    banks(paving, borders, points, 0, [side]);
  }
  // Round the strip on the Lincoln side of the paved refuge. The
  // asphalt cut masks the original square ends beyond the radius.
  const nose = [[523.72, -241.36], [524.27, -241.79], [525.14, -242.16], [526.04, -242.24],
    [530.48, -242.31], [531.36, -242.22], [532.02, -241.87], [532.46, -241.36]];
  grass.shape([...nose, [532.46, -241], [523.72, -241]]);
  // No second brick edging here. The refuge already has a course
  // along its full width and only a sliver of lawn beyond it.
  banks(paving, [], nose, 0, [-1]);
  crossingBed.shape([...nose, [534.14, -241], [534.14, -243.3], [522.94, -243.3], [522.94, -241]]);
  medianLight(mass, shadows, 527.18, -234.63);
  crossingPost(mass, 524.36, -236.82, -1);
  crossingPost(mass, 511.52, -237.06, 1);
}
