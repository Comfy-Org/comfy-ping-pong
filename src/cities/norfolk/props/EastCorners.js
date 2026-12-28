import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { banks } from './WalkRuns.js';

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
  for (const { a, b, width } of spans) {
    const { point, length } = edgeFrame(a, b);
    // A clear strip of asphalt at the sill keeps the first white
    // stripe off the granite even on the very short service drives.
    const ends = [point(0.092), point(length - 0.092)];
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
  if (!ramp) {
    arc = Array.from({ length: 9 }, (_, i) => curve(i / 8));
    banks(mass, borders, arc, 0, [side]);
  } else {
    // The outer two stones on each side taper down to a clear opening.
    // The granite sill and asphalt cut follow the same curved front.
    const { length, plates } = ramp;
    const width = 3.04, chord = edgeFrame(a, b);
    const stop = 0.5 - width / (2 * chord.length);
    banks(mass, borders, [a, curve(stop / 2), curve(stop)], 0, [side]);
    banks(mass, borders, [curve(1 - stop), curve(1 - stop / 2), b], 0, [side]);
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
function islandEnd({ crossingBed, grass, borders }, mass, shrubs, shadows, start, tip, half) {
  const { point, length } = edgeFrame(start, tip);
  const r = Math.min(half, 1.92), centre = length - r;
  const turn = side => Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return point(centre + r * Math.sin(a), side * (half - r + r * Math.cos(a)));
  });
  const left = turn(1), right = turn(-1).reverse();
  const rim = [point(0, half), ...left, ...right.slice(half === r ? 1 : 0), point(0, -half)];
  grass.shape(rim);
  banks(mass, borders, rim, 0, [-1]);
  // Cover the old square corner and the thin strip of flat kerb.
  crossingBed.shape([...rim, point(0, -half - 0.98), point(length + 3.35, -half - 0.98),
    point(length + 3.35, half + 0.98), point(0, half + 0.98)]);

  // Low, staggered planting in an oval mulch bed. Keep the brick
  // edging and the last metre before the ramp free of foliage.
  const mid = length * 0.51, reach = mid - 1.04, across = half - 0.79;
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
  islandEnd(avenues, mass, shrubs, shadows, [494.76, -102.41], [496.06, -108.66], 3.97);
  islandEnd(avenues, mass, shrubs, shadows, [504.39, -14.53], [505.98, -2.71], 1.54);
  islandEnd(avenues, mass, shrubs, shadows, [508.05, 12.85], [507.26, 7.06], 1.87);
  const turn = (a, tip, b) => curbReturn(avenues, mass, a, tip, b);
  // Church at Wood. Roll each of the four corners back into its own
  // street. The narrow medians end before the two crossing aprons.
  turn([494, -3.03], [495.95, -2.86], [495.61, -5.58]);
  turn([516.13, -3.95], [516.83, -0.55], [519.74, -0.31]);
  turn([494.72, 5.87], [497.25, 6.06], [497.73, 9.56]);
  turn([516.98, 10.44], [516.56, 6.97], [520.5, 7.29]);
  // The skewed Bute approach. Leave the narrow postal drives flush.
  turn([479.05, -115.54], [484.4, -116.53], [484.96, -118.74]);
  // Olney. Trim the projecting flat kerb beside the opposite ramp
  // back to the scored edge, keeping the paired landings flush.
  turn([416.84, -428.49], [420.94, -428.17], [420.55, -430.19]);
  avenues.crossingBed.shape([[430.03, -419.33], [431.02, -418.44],
    [431.73, -413.91], [430.06, -414.33]]);
}
