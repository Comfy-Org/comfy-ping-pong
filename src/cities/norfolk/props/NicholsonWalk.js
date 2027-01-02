import { edgeFrame } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { inletApron } from './BoulevardFrontage.js';
import { forkPans } from './ChurchVerges.js';
import { eastGutter } from './EastCorners.js';
import { turfWell } from './SalterCorners.js';
import { banks, panels } from './WalkRuns.js';

// Follow the face of the curb, grass on the right. Run each bank
// continuously through its bends so only the pedestrian cuts drop.
// The short pours share mitres with the stones on both sides of a turn.
export function bank(surfaces, mass, line, width = 0, raised = true) {
  const { borders, drains, shadows, walks } = surfaces;
  banks(mass, borders, line, width, [1], raised);
  const border = borders.at(-1);
  const { stations } = border;
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const first = drains.length;
    eastGutter(surfaces, mass, shadows, drains, a(0), b(0), 1, 0);
    const inlets = drains.slice(first);
    walks.shape([a(0), b(0), b(-0.42), a(-0.42)]);
    forkPans(mass, a, b, 1, inlets);
    for (const inlet of inlets) inletApron(mass, inlet);
  }
  return border;
}

// Addison meets Granby on a skew. Fit the two warning strips to
// the actual gutter lines, leaving the whole ladder between them.
export function addisonWalk(surfaces, mass, roads, path, { last, lane }) {
  const { landings, grass, brick, walks, trees, shadows, courtSeat } = surfaces;
  const { pts: [, a, b], width } = roads.get(20612268);
  const { point: p } = edgeFrame(a, b), half = width / 2;
  const [start, mid, stop] = path(1294871617);
  const plates = [];
  const ramp = (side, to, length) => {
    const angle = Math.atan2(to[1] - mid[1], to[0] - mid[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    // The outer corner of the last bar overhangs the road by 5 cm.
    const lip = half + 0.08;
    const centre = -side * lip / Math.tan(angle);
    const at = (t, d) => p(centre + side * d, side * (lip + length - t));
    landings.push({ at, length, width: 3.2 });
    const [u, v] = at(length, 0), [i, j] = at(0, 0);
    plates.push([...at(length - 0.83, 0), Math.atan2(u - i, v - j)]);
    return d => at(length, d);
  };
  const lot = ramp(1, start, 3.32), shop = ramp(-1, stop, 1.7);
  surfaces.crossingBed.shape([lot(-1.91), lot(1.91), shop(-1.91), shop(1.91)]);

  // The studio wall converges on the carriageway. Let the inner
  // joints follow it while keeping the granite channel at grade.
  const end = last.point(29.85, 10.02);
  bank(surfaces, mass, [end, p(0.4, -half)], 0, false);
  const studio = (t, d) => p(0.24 + t, -half - 0.22 - (0.78 - d) * (1 - 0.21 * t / 40.78));
  landings.push({ at: studio, length: 40.78, width: 1.56, files: 1 });
  const turn = [studio(40.78, 0), p(42.62, -4.59), p(42.62, -28.96)];
  walks.shape([studio(40.78, 0.78), end, last.point(29.88, 7.16), last.point(27.68, 8.47),
    p(43.5, -6.24), p(41.64, -6.24)]);
  panels(surfaces.downtown, turn, 1.54);

  // The studio ends at a diagonal cut. Keep this triangle flat,
  // leaving a narrow concrete margin along the exposed wall.
  const verge = [p(23.67, -5.81), p(40.65, -5.64), p(41.62, -6.61),
    p(41.62, -22.75), p(40.87, -22.98), p(23.55, -6.68)];
  grass.shape(verge);
  brick.ribbon([...verge, verge[0]], 0.21, false);

  // Drop the curb through the parking entrance. The two ranks
  // of paving carry on across it, with a flared concrete sill.
  const lead = p(3, 5.91), left = p(19.42, 5.91), right = p(26.06, 5.91);
  const sill = edgeFrame(left, right);
  landings.push({ at: sill.point, length: sill.length, width: 2.18 });
  panels(surfaces.downtown, [lead, left], 2.18);
  panels(surfaces.downtown, [right, p(42.12, 5.91)], 2.18);
  brick.shape([p(2.96, half), p(44.4, half), p(44.4, 7.22), p(2.96, 7.22)]);
  bank(surfaces, mass, [p(3.24, half), p(19.29, half)]);
  bank(surfaces, mass, [p(26.18, half), p(42.22, half)]);
  walks.shape([p(19.29, half), p(26.18, half), p(26.06, 4.82), p(19.42, 4.82)]);

  garageLink({ landings, walks }, lane, p);

  // Set the benches into the back of the lawn. Keep both ends
  // of the parking cut open to drivers and pedestrians.
  for (const [l, r] of [[4.94, 18.87], [26.61, 43.97]]) {
    const lawn = [p(l, 8.09), p(l + 0.91, 7.18), p(r - 0.91, 7.18), p(r, 8.09),
      p(r, 9.65), p(r - 0.91, 10.56), p(l + 1.5, 10.56)];
    grass.shape(lawn);
    brick.ribbon([...lawn, lawn[0]], 0.24, false);
    courtSeat(mass, p(l, 6.41), p(r, 6.41), (r - l) / 2);
  }
  for (const [i, t] of [8.22, 16.05, 29.62, 40.57].entries()) {
    const at = p(t, 8.95);
    turfWell(mass, shadows, at, 0.93);
    trees.push({ id: 206122680 + i, at, size: 0.79, clearance: 3.5, spreading: true });
  }
  return plates;
}

// Join the garage paving to the workshop across the lane. The
// two existing apron ends are staggered by just over half a metre.
function garageLink({ landings, walks }, lane, p) {
  const garage = lane.point(23.62, -4.61);
  const workshop = lane.point(24.17, 5);
  const { length } = edgeFrame(garage, workshop);
  const at = (t, d) => {
    const a = lane.point(23.62 + 0.98 - d, -4.61), b = lane.point(24.17 + 0.98 - d, 5);
    return a.map((x, i) => x + (b[i] - x) * t / length);
  };
  landings.push({ at, length, width: 1.96 });
  const cheek = (t, d) => {
    const u = p(42.12, 5.91 + d), v = at(0, d * 0.98 / 1.09);
    return u.map((x, i) => x + (v[i] - x) * t / 2.28);
  };
  landings.push({ at: cheek, length: 2.28, width: 2.18 });
  walks.shape([garage, lane.point(23.62, -2.5), lane.point(24.17, 2.51), workshop,
    at(length, -0.98), at(0, -0.98)]);
}

// The Wilson crossing is skew to Moseley. Pick up the two surveyed
// ramp ends independently and leave the loading court open opposite
// the displays. Only a flush channel fits past the narrow workshop.
export function moseleyLane(surfaces, mass, { first, last, corner: bend, half, curbEnd }) {
  const { landings, crossingBed, grass, brick, trees, shadows, courtSeat } = surfaces;
  const p = first.point, q = last.point;
  const plates = [];
  const [west, east] = landings.filter(l => l.crossing === 1304313776);
  const monticello = landings.filter(l => l.crossing === 1304313773);
  for (const { at, length, width } of [west, east, ...monticello]) {
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    plates.push([...at(length - 0.84, 0), Math.atan2(u - x, v - z)]);
    const edge = width / 2;
    crossingBed.shape([at(length, -edge), at(length, edge),
      at(length + 0.74, edge), at(length + 0.74, -edge)]);
  }
  bank(surfaces, mass, [west.at(west.length, 1.92), p(13.6, half)]);
  brick.shape([p(1.1, half), p(13.6, half), p(13.6, 7.38), p(1.1, 7.38)]);
  bank(surfaces, mass, [p(13.6, half), p(37.12, half)], 0, false);

  // Follow the inside of the elbow into Addison. The face and the
  // gutter share the same mitre at the bend and the same rounded lip.
  const arc = corner(surfaces, q(26.65, half), q(29.93, half), q(29.88, 7.16));
  bank(surfaces, mass, [p(37.12, half), bend(-half), ...arc, q(29.85, 10.02)]);
  const lawn = [p(38.1, 4.31), bend(-4.31), q(26.68, 4.31), q(27.68, 5.31),
    q(27.68, 8.47), q(3.84, 8.24), p(38.1, 6.49)];
  grass.shape(lawn);
  brick.ribbon([...lawn, lawn[0]], 0.21, false);

  // Drop the outer curb before the walk across the workshop
  // drive. Carry only flush concrete through the apron.
  const drop = q(35.65, -0.16);
  surfaces.walks.shape([curbEnd, q(36.87, 0.64), drop, q(35.65, 0.31)]);
  bank(surfaces, mass, [drop, q(30.3, -half), bend(half), east.at(east.length, -1.92)]);

  // The two seats look over the street. Leave the full width of
  // the through flags and the splayed approaches clear in front.
  for (const [at, t] of [[p, 16.5], [q, 15.2]]) {
    courtSeat(mass, at(t + 2, -7.05), at(t - 2, -7.05), 2);
  }
  const sites = [p(7.5, -11.42), p(20.4, -11.87), p(44.7, -17.62),
    q(9.41, -11.35), q(21.58, -13.21), q(10.35, 6.82), q(22.48, 6.82), q(33.32, -11.95)];
  for (const [i, at] of sites.entries()) {
    turfWell(mass, shadows, at, 0.92);
    trees.push({ id: 206026400 + i, at, size: 0.76, clearance: 3.63, spreading: true });
  }
  return plates;
}

// The two shared stair paths reach the service lane on a skew. Use
// the same stations for the curb cuts, flush concrete and opposite
// walks. These are narrow residential crossings with no zebra paint.
export function terraceLane(surfaces, mass, { pts, width }, rear, opposite) {
  const { walks, grass, landings, crossingBed } = surfaces;
  const { point } = edgeFrame(pts[9], pts[10]);
  const half = width / 2;
  // Carry the lawn around the hairpin and behind both rows on the
  // inside of the bend. The asphalt layer cuts the lane out of it.
  grass.shape([[-104, -528], [-49, -534], [-20, -536], [-9, -530],
    [11, -508], [19, -444], [-14, -426], [-137, -469], [-144, -490]]);
  // Join the two opposite porches along the verge. The western
  // crossing meets the turn, the eastern one tees into a straight.
  const { turn, row, bend } = opposite;
  walks.ribbon([bend[0], turn, row[1]], 1.45);
  const west = edgeFrame(turn, row[1]), east = edgeFrame(...row);
  const cuts = [
    { index: 1, t: 2.8, target: d => west.point(-d, -0.45) },
    { index: 5, t: 46.6, target: d => east.point(21.45 + d, 0.725) },
  ];
  const sides = line => {
    bank(surfaces, mass, line, width);
    bank(surfaces, mass, line.slice().reverse(), width);
  };
  // Pick up the existing marked crossing at Salter. Stop both banks
  // before its skew ramps and carry the end walk to the nearer heel.
  const plates = [];
  for (const { crossing, at, length } of landings) {
    if (crossing !== 1304464021) continue;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    plates.push([...at(length - 0.84, 0), Math.atan2(u - x, v - z)]);
    // Clip the two triangular wedges of concrete under the end bars.
    crossingBed.shape([at(length, -1.6), at(length, 1.6),
      at(length + 1.12, 1.6), at(length + 1.12, -1.6)]);
    if (z > v) walks.ribbon([bend[1], at(0, 1.21)], 1.45);
  }
  let run = [edgeFrame(pts[1], pts[2]).point(3.55), ...pts.slice(2, 10)];
  for (const { index, t, target } of cuts) {
    sides([...run, point(t - 1.36)]);
    run = [point(t + 1.36)];
    const [a, b] = rear.slice(index, index + 2);
    const middle = a.map((v, k) => (v + b[k]) / 2);
    const axis = edgeFrame(middle, point(t, -half));
    // Broaden the end of each concrete path up to the dropped stones.
    const toe = d => point(t - d, -half);
    const heel = d => point(t - d, half);
    // Flare the four apron corners to the curb ends. The flush
    // shoulders leave room for the diagonal approach on the west.
    for (const side of [-1, 1]) {
      const at = (u, d) => point(t + u, side * (half + d));
      walks.shape([at(-1.36, 0), at(1.36, 0), at(1.36, 0.31),
        at(0.65, 0.76), at(-0.65, 0.76), at(-1.36, 0.31)]);
    }
    const head = d => axis.point(0, d * 0.77 / 0.92);
    const far = d => target(d * 0.725 / 0.92);
    for (const [from, to, files] of [[head, toe, 1], [toe, heel, 2], [heel, far, 1]]) {
      const length = edgeFrame(from(0), to(0)).length;
      const at = (s, d) => {
        const p = from(d), q = to(d);
        return p.map((v, k) => v + (q[k] - v) * s / length);
      };
      walks.shape([from(0.92), to(0.92), to(-0.92), from(-0.92)]);
      landings.push({ at, length, width: 1.84, files });
    }
  }
  // Continue the two channels to the west ladder at Whitaker.
  const end = edgeFrame(pts.at(-3), pts.at(-2)).point(1.83);
  sides([...run, ...pts.slice(10, -2), end]);
  return plates;
}

// Both halves of the resurfaced road meet along this seam.
const nicholsonAxis = [[222.4, -544.45], [125.58, -545.39]];

// The curb and gutter follow the change in road width opposite
// Saint Paul. Keep the granite flush while the footway runs close
// to the bank, then raise it where the grass opens out to the east.
function nicholsonBank(surfaces, mass, roads, cornerEnd) {
  const bend = [235.3, -544.64];
  const east = edgeFrame([291, -547.39], bend);
  const half = roads.get(399820334).width / 2;
  const west = edgeFrame(...nicholsonAxis).point(0, roads.get(20613035).width / 2);
  const drop = east.point(44, half);
  bank(surfaces, mass, [east.point(0, half), drop]);
  const taper = [east.point(east.length, half), [227, -540.82], west];
  const border = bank(surfaces, mass, [drop, ...taper, cornerEnd], 0, false);
  // Cut the asphalt back to the road side of the gutter.
  const { stations } = border;
  const channel = stations.slice(1).map(at => at(-0.42));
  surfaces.crossingBed.shape([...channel, ...nicholsonAxis.slice().reverse(), bend]);

  // Share the gutter mitres and put the brick behind the low stones.
  const width = 0.31;
  border.width = width;
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const { length } = edgeFrame(a(0), b(0));
    const count = Math.round(length / 1.55), pitch = length / count;
    const point = (t, d) => {
      const [x, z] = a(d), [u, v] = b(d);
      return [x + t * (u - x) / length, z + t * (v - z) / length];
    };
    for (let j = 0; j < count; j++) {
      const l = j * pitch, r = l + pitch;
      const rim = d => [point(l + d, width - d), point(r - d, width - d), point(r - d, d), point(l + d, d)];
      mass.loft(rim(0.006), rim(0.016), 0, 0.018, FRONTAGE.lintel, { cap: true });
    }
  }
}

// The Whitaker ladder is skew to both curbs. Narrow the gutter at
// each ramp toe so the concrete stops short of the first paint bar.
function whitakerSill(mass, ramp, before, after) {
  const { at, width, length } = ramp;
  const toe = side => d => at(length - d * 0.55, side * width / 2);
  const edge = edgeFrame(before, after);
  const cuts = [d => edge.point(0, d), toe(-1), toe(1), d => edge.point(edge.length, d)];
  for (let i = 1; i < cuts.length; i++) forkPans(mass, cuts[i - 1], cuts[i], 1, []);
}

// Whitaker meets Nicholson on a skew, with different tangents on
// either side. Cut back the asphalt and cast the return on one arc.
function corner({ crossingBed }, a, tip, b) {
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * tip[k] + t * t * b[k]);
  });
  const start = edgeFrame(a, tip).point(0, -0.94);
  const end = edgeFrame(b, tip).point(0, 0.94);
  crossingBed.shape([...arc, end, tip.map((v, k) => v + start[k] - a[k] + end[k] - b[k]), start]);
  return arc;
}

// Young Terrace's garden walks meet the concrete directly across
// the grass. Follow the gaps between the rows and splay the last
// flag to the oblique street walk, keeping the through files intact.
function gardenLinks({ walks, landings }, points, a, b, squareEnd = false) {
  const street = edgeFrame(a, b);
  const dx = (b[0] - a[0]) / street.length, dz = (b[1] - a[1]) / street.length;
  const along = ([x, z]) => (x - a[0]) * dx + (z - a[1]) * dz;
  const depth = ([x, z]) => (x - a[0]) * dz - (z - a[1]) * dx;
  const ends = points.slice().sort((p, q) => along(p) - along(q));
  for (let i = 0; i < ends.length; i += 2) {
    const left = ends[Math.max(0, i - 1)], right = ends[i];
    const centre = left.map((v, k) => (v + right[k]) / 2);
    const t = along(centre);
    const { length, point } = edgeFrame(centre, street.point(t, 1.2));
    // On the boulevard the transverse flags extend across the
    // first link too. Elsewhere continue the outer walk straight.
    const next = i ? right : squareEnd && ends[1];
    const slope = next ? (depth(left) - depth(next)) / (along(next) - along(left)) : 0;
    const start = next ? 0.77 * Math.hypot(1, slope) : 0;
    const at = (u, d) => point(start + u + (1 - u / (length - start)) * slope * d, d);
    walks.ribbon([centre, point(length)], 1.54, false);
    landings.push({ at, length: length - start, width: 1.54, files: 1 });
  }
}

// The mapped east end of the diagonal zebra falls inside the lane.
// Extend the approach behind the lip on the same bearing. Cross the
// service drive on its own, with a paved turn between the two ladders.
function whitakerCrossings({ landings, crossingBed, bars, walks }, roads, path, turn) {
  const plates = [];
  const east = edgeFrame(turn, path(1304456997)[1]);
  landings.push({ crossing: 1304456997, width: 3.2,
    length: east.length - roads.get(20612226).width / 2, at: east.point });

  // Use the drive tangent where it leaves the main lane. The OSM
  // node sits on the flare, well inside the radius of the corner.
  const { pts, width } = roads.get(1276388032);
  const end = path(1304464018)[0];
  const axis = edgeFrame(turn, [end[0] + 1.54, end[1]]);
  const [x, z] = pts.at(-4), [u, v] = pts.at(-3);
  const distance = ([a, b]) => ((a - x) * (v - z) - (b - z) * (u - x)) / Math.hypot(u - x, v - z);
  const rate = distance(axis.point(1)) - distance(turn);
  const near = (-width / 2 - distance(turn)) / rate, far = near + width / rate;
  crossingBed.ribbon([axis.point(near), axis.point(far)], 3.2, false);
  bars.stripes([axis.point(near + 0.18), axis.point(far - 0.18)], 3.2, 0.54, 0.52);
  landings.push({ crossing: 1304464018, width: 3.2, length: near, at: axis.point },
    { crossing: 1304464018, width: 3.2, length: axis.length - far,
      at: (t, d) => axis.point(axis.length - t, -d) });
  walks.ribbon([turn, axis.point(axis.length)], 3.2, false);
  for (const ramp of landings) {
    const { crossing, at, length } = ramp;
    if (![1304464025, 1304456997, 1304456995, 1304464018].includes(crossing)) continue;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    ramp.files = 4;
    plates.push([...at(length - 0.96, 0), Math.atan2(u - x, v - z)]);
    if (crossing === 1304464025 || crossing === 1304464018) continue;
    const reach = crossing === 1304456997 ? 4.5 : 3;
    crossingBed.shape([at(length, -1.6), at(length, 1.6),
      at(length + reach, 1.6), at(length + reach, -1.6)]);
  }
  return plates;
}

// The side walks flare away from Saint Paul at different angles.
// Intersect both sides of each ramp with the brick edge, leaving
// the last course square to the roadway and the tactile strip.
const crossingStation = 9.45, rampHalf = 1.6, flare = 0.19;
function sideRamp({ landings, walks }, frame, offset, turn) {
  const toe = frame.point(crossingStation, offset);
  const axis = edgeFrame(toe, frame.point(crossingStation, 0));
  const cuts = [0, 1].map(i => {
    const { point } = edgeFrame(turn[i], turn[i + 1]);
    const [x, z] = point(0, -1.2), [a, b] = point(1, -1.2);
    const depth = ([u, v]) => (u - x) * (b - z) - (v - z) * (a - x);
    const slope = depth(axis.point(1)) - depth(toe);
    return d => depth(axis.point(0, d)) / slope;
  });
  const reach = d => Math.max(cuts[0](d), cuts[1](d));
  const length = reach(0);
  const at = (t, d) => axis.point(t - length - (reach(d) - length) * Math.max(0, 1 - t / (length - 0.3)), d);
  landings.push({ at, length, width: 2 * rampHalf });
  walks.shape([at(0, -rampHalf), at(0, rampHalf), at(length, rampHalf), at(length, -rampHalf)]);
  const warning = axis.point(-0.92);
  return [...warning, Math.atan2(toe[0] - warning[0], toe[1] - warning[1])];
}

// Both the garden path and the street slabs end on this bearing.
export const saintPaulReturn = [[221.06, -577.74], [223.26, -558.25]];

// Nicholson narrows at Saint Paul. The grass comes right up to the
// pale paths in the Young Terrace photographs, with the worn soil
// confined to the bases of the shade trees.
export function saintPaulWalk(surfaces, mass, road, path, gardens) {
  const { downtown, grass, borders, crossingBed } = surfaces;
  const west = [...path(1304464023).slice(2, 4), [215.28, -549.83],
    [219.74, -552.1], saintPaulReturn[1], saintPaulReturn[0]];
  const east = [...path(1304464026), [233.61, -569.92]];
  const first = downtown.length;
  panels(downtown, west, 2.4);
  panels(downtown, [...east.slice().reverse(), [276, -550.82]], 2.4);
  for (const run of downtown.slice(first)) if (run.length > 5) run.promenade = true;
  grass.shape([...west, [211, -578], [192, -568], [177, -568], [167, -579], [119, -564]]);
  grass.shape([...east, [243, -568.97], [254, -562.9], [270, -554.8], [276, -550.82]]);
  gardenLinks(surfaces, gardens.west.slice(0, 4), west[0], west[1]);
  gardenLinks(surfaces, gardens.west.slice(4), west[1], west[2]);
  gardenLinks(surfaces, [gardens.east], east[3], east[2]);
  const shade = [[135, -555.2], [158.7, -559.1], [171.2, -554.65],
    [193.3, -553.8], [211.4, -555.6], [246.2, -556.36]];
  for (const [i, at] of shade.entries()) {
    surfaces.trees.push({ id: 206027660 + i, at, size: 0.79, clearance: 3.45, spreading: true });
    turfWell(mass, surfaces.shadows, at, 0.93);
  }

  const frame = edgeFrame(road.pts[0], road.pts[1]), half = road.width / 2;
  const lip = (t, side) => frame.point(t, side * half);
  const start = crossingStation - rampHalf - flare, end = crossingStation + rampHalf + flare;
  const near = corner(surfaces, [220.16, -547.75], lip(3.94, 1), lip(start, 1));
  const far = corner(surfaces, lip(start, -1), lip(2.46, -1), [239.64, -547.38]);
  const front = [[125.58, -549.14], [168.5, -548.31], [207.6, -547.74], ...near];
  bank(surfaces, mass, front);
  bank(surfaces, mass, [...far, [276, -548.92]]);
  crossingBed.shape([...front, [225.52, -544.44], ...nicholsonAxis]);
  crossingBed.shape([...far, [276, -548.92], [276, -546.67], [231, -544.41]]);

  // Beyond the ramps the mapped west footway runs against the
  // carriageway. Keep that stone course flush through to the rim.
  banks(mass, borders, [lip(end, 1), lip(33.8, 1)], 0, [1], false);
  const [a, b] = borders.at(-1).stations;
  forkPans(mass, a, b, 1, []);
  bank(surfaces, mass, [lip(25.4, -1), lip(end, -1)]);
  for (const side of [-1, 1]) {
    const across = s => d => frame.point(side * s < 0 ? start : end, side * (half + d));
    forkPans(mass, across(-1), across(1), 1, []);
  }
  // Continue the walks across the mouth as an unmarked crossing.
  return [sideRamp(surfaces, frame, half, west.slice(2, 5)),
    sideRamp(surfaces, frame, -half, [east[2], east[1], east[0]])];
}

export function nicholsonBend(path) {
  return [[114.6, -551.22], ...path(1304464023).slice(1, 3)];
}

export function nicholsonWalk(surfaces, mass, roads, path, nicholson, branches, whitaker, eastWalk) {
  const { downtown, grass, walks } = surfaces;
  const flags = (pts) => {
    const start = downtown.length;
    panels(downtown, pts, 2.4);
    for (const run of downtown.slice(start)) if (run.length > 5) run.promenade = true;
  };
  const south = [[8.85, -536.25], path(1304464022)[1]];
  const court = path(1304464015);
  flags(nicholson);
  flags([...south, ...nicholsonBend(path)]);
  const turn = edgeFrame(path(1304456997)[2], path(1304456997)[1]).point(-3.22);
  const bend = [122.46, -533.12];
  flags([turn, bend, court[2], ...eastWalk]);
  // Join the open ends of the east court to both Whitaker landings.
  if (whitaker) {
    walks.ribbon([turn, whitaker[0]], 1.54, false);
    walks.ribbon([bend, whitaker[1]], 1.45, false);
  }
  grass.shape([[6, -535.1], [95, -547.55], [119, -550.38], [108, -575], [6, -547]]);
  gardenLinks(surfaces, branches.map(([p]) => p), ...south, true);

  // Stop short of the mouths at Salter and the community court.
  // Both curbs continue to the ramp reveals across the lane.
  bank(surfaces, mass, [[1.13, -537.44], [6.65, -534.55], [22.51, -535.58],
    [114.62, -549.25], [125.58, -549.14]]);
  const west = [[112.99, -533.3], [112.31, -537.58]];
  const east = [[119.85, -537.78], [120.5, -533.64]];
  const join = [125.5, -541.64];
  bank(surfaces, mass, [
    ...corner(surfaces, west[1], [111.76, -541.24], [107.92, -540.67]),
    [23.31, -528.13], [5.04, -526.92], [0.42, -529.35],
  ]);
  bank(surfaces, mass, [join, ...corner(surfaces, [123.22, -541.66], [119.26, -541.7], east[0])]);
  bank(surfaces, mass, [[122.19, -474.96], west[0]]);
  bank(surfaces, mass, [east[1], [129.89, -474.2]]);
  for (const ramp of surfaces.landings) {
    if (ramp.crossing !== 1304464025) continue;
    const fromWest = ramp.at(0, 0)[0] < ramp.at(ramp.length, 0)[0];
    whitakerSill(mass, ramp, ...(fromWest ? west : east));
  }
  nicholsonBank(surfaces, mass, roads, join);
  walks.shape([[111.02, -536.74], [107.4, -539.7], [102.34, -538.51], [110.89, -534.23]]);
  return whitakerCrossings(surfaces, roads, path, turn);
}

// The service drive crosses Whitaker between the community hall
// and the long courts. Its two painted ladders are offset. Take the
// corners from the actual ramp lips rather than the centreline node.
export function hallLane(surfaces, mass, roads, path, buildings, court) {
  const { landings, downtown, crossingBed } = surfaces;
  const ramp = (id, hallSide) => landings.find(l => l.crossing === id &&
    (l.at(0, 0)[1] > l.at(l.length, 0)[1]) === hallSide);
  const west = ramp(1304456995, true), east = ramp(1304464018, true);
  const lip = (l, side) => l.at(l.length, side * (l.width / 2 + 0.06));
  const [left, right] = landings.filter(l => l.crossing === 1304456997)
    .sort((a, b) => a.at(0, 0)[0] - b.at(0, 0)[0]);

  // Along the hall both footways run hard against the carriageway.
  // Keep the channel flush, including the four tight inside returns.
  const street = roads.get(1276388033);
  const axis = edgeFrame(...street.pts.slice(-2));
  const side = (t, sign) => axis.point(axis.length - t, sign * street.width / 2);
  const turn = (a, tip, b) => corner(surfaces, a, tip, b);
  bank(surfaces, mass, [side(axis.length, 1), ...turn(side(5.24, 1), side(1.64, 1), lip(west, -1))], 0, false);
  bank(surfaces, mass, [lip(east, 1), side(5.84, -1), side(axis.length, -1)], 0, false);
  bank(surfaces, mass, turn(lip(ramp(1304456995, false), 1), [123.53, -466.4], lip(left, -1)), 0, false);
  bank(surfaces, mass, turn(lip(right, 1), [131.11, -464.91], lip(ramp(1304464018, false), -1)), 0, false);
  crossingBed.ribbon(street.pts.slice(-2), street.width, false);
  panels(downtown, [...path(1272271745).slice(0, -1), east.at(0, 0)], 2.4);

  hallGardens(surfaces, mass, buildings, west);
  hallDrive(surfaces, mass, roads, court);
}

function hallGardens({ walks, grass, trees, shadows, courtFlags, courtSeat }, mass, buildings, west) {
  // Meet the existing end walks of the four brick rows at their
  // rounded tips. Carry the pale concrete through to the ramp heel.
  const garden = [[10, -442.83], [30.2, -445.08], [50, -449.1],
    [65.5, -450.12], [100.31, -455.73], [121.41, -459.13], west.at(0, 0)];
  grass.shape([[7, -433], [105, -434], [123.2, -454.7], [122, -472],
    [80, -474], [46, -470], [9, -453]]);
  walks.ribbon(garden, 1.54);
  const runs = garden.slice(1).map((b, j) => {
    const a = garden[j];
    courtFlags(mass, a, b, 1.54, 0.055, 0.055);
    return edgeFrame(a, b);
  });
  for (const id of [407247192, 407247132, 407247116, 407247174]) {
    const { ring } = buildings.find(b => b.id === id);
    for (const i of [1, 3]) {
      const wall = edgeFrame(ring[i], ring[(i + 1) % 4]);
      const end = wall.point(i === 1 ? wall.length : 0, 5.1);
      const run = runs.find(r => r.point(r.length)[0] >= end[0]);
      const [x, z] = run.point(0), [u, v] = run.point(1);
      const station = (end[0] - x) * (u - x) + (end[1] - z) * (v - z);
      // Ease the middle connection past the existing shade tree.
      const shift = id === 407247116 && i === 1 ? -0.58 : 0;
      const join = run.point(Math.max(0, Math.min(station + shift, run.length)));
      walks.ribbon([end, join], 1.42, false);
      courtFlags(mass, end, join, 1.42, 0, 0.78);
    }
  }
  // The seats face the path, set back into the wider lawn.
  courtSeat(mass, garden[2], garden[1], 12.4);
  courtSeat(mass, garden[4], garden[3], 9.4);
  const sites = [[79.9, -454.49], [96, -452.83], [112.7, -455.42],
    [140.34, -452.2], [155.4, -459.84], [203.4, -458.85]];
  for (const [i, at] of sites.entries()) {
    trees.push({ id: 12763880320 + i, at, size: 0.78, clearance: 3.45, spreading: true });
    turfWell(mass, shadows, at, 0.92);
  }
}

function hallDrive(surfaces, mass, roads, court) {
  const { grass, crossingBed, walks, landings } = surfaces;
  const lane = roads.get(1276388032), drive = roads.get(407836652);
  const [, , join, back, centre, bend, mid, start] = lane.pts;
  const main = edgeFrame(start, mid);
  const trace = [main.point(2.64), mid, bend, centre, back, join, [227.5, -464.01]];
  grass.shape([...trace, [226, -480], [134, -481], [133, -464]]);

  // The two garden paths meet on a diagonal opposite the aisle.
  // Taper the apron from that joint to a square, dropped curb.
  const west = edgeFrame(centre, bend), east = edgeFrame(centre, back);
  const width = 2.86, cut = width / 2 + 0.18, halfLane = lane.width / 2;
  bank(surfaces, mass, [...trace.slice(0, 3), west.point(cut)], lane.width);
  bank(surfaces, mass, [east.point(cut), ...trace.slice(4)], lane.width);
  const l = west.point(cut, -halfLane), r = east.point(cut, halfLane);
  const lip = edgeFrame(l, r), link = edgeFrame(...court);
  const heel = d => link.point(link.length / 2 + d, -0.77);
  const toe = d => lip.point(lip.length / 2 + d);
  const span = edgeFrame(heel(0), toe(0)).length;
  const at = (s, d) => {
    const end = toe(d);
    return heel(d).map((v, k) => v + (end[k] - v) * s / span);
  };
  walks.shape([l, r, heel(width / 2), heel(-width / 2)]);
  landings.push({ at, length: span, width });
  forkPans(mass, d => lip.point(0, d), d => lip.point(lip.length, d), 1, []);

  // Round both cheeks of the hall drive and turn the curb in a
  // semicircle at the closed end, concentric with the mapped aisle.
  const { point, length } = edgeFrame(...drive.pts);
  const half = drive.width / 2;
  const head = Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI / 12;
    return point(length + half * Math.sin(angle), half * Math.cos(angle));
  });
  const near = corner(surfaces, point(5.12, -half), point(2.24, -half), [176.18, -461.94]);
  const far = corner(surfaces, [188.45, -461.08], point(2.96, half), point(5.28, half));
  // The service aisle by the hall runs through to Smith. Return
  // the granite along the apron instead of closing the mouth.
  const aisle = roads.get(407836640);
  const throat = edgeFrame(join, aisle.pts.at(-2));
  const apron = t => throat.point(t, -aisle.width / 2);
  const inside = corner(surfaces, apron(4.12), apron(1.86), [219.82, -461.65]);
  bank(surfaces, mass, [apron(throat.length), ...inside, [190.72, -460.93], ...far, ...head, ...near,
    [166.99, -462.57], [150.41, -462.37], main.point(2.64, -lane.width / 2)]);
  crossingBed.ribbon([join, aisle.pts.at(-2)], aisle.width, false);
  crossingBed.ribbon(drive.pts, drive.width, false);
  crossingBed.disc(...drive.pts[1], half);
  grass.shape([[134.64, -462.4], [136.67, -440.8], [170, -447], [179, -456], [179, -464.7]]);
  grass.shape([[176, -463.8], [178, -444], [179.8, -422.5], [197.5, -425.6],
    [216.77, -455.1], [220.1, -463.6]]);
}

// At Smith the crossing ends less than a metre behind the south
// curb. Borrow the last flag of the approach for the missing ramp,
// keeping both warning strips square to their own half of the ladder.
export function smithLane(surfaces, mass, roads, path) {
  const { landings, downtown, walks, grass } = surfaces;
  const lane = roads.get(1276388032);
  const [start, middle] = path(1304464016);
  const axis = edgeFrame(start, middle);
  const reach = axis.length - lane.width / 2;
  const extra = 1.44, heel = axis.point(-extra);
  const field = landings.find(l => l.crossing === 1304464016);
  const court = { crossing: field.crossing, width: field.width, length: reach + extra,
    at: (t, d) => axis.point(t - extra, d) };
  landings.push(court);
  // Square the final pour to each ramp heel, even where the
  // adjoining walk and the crossing have different headings.
  const approach = (points, width, ramp) => {
    panels(downtown, points, width);
    const last = downtown.at(-1);
    const [x, z] = ramp.at(0, 0), [u, v] = ramp.at(1, 0);
    last.endCut = Math.tan(last.turn - Math.atan2(z - v, u - x));
  };
  approach([[342.61, -481.2], heel], 1.82, court);
  const plates = [];
  for (const ramp of [court, field]) {
    const { at, length, width } = ramp;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    plates.push([...at(length - 0.93, 0), Math.atan2(u - x, v - z)]);
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
  }

  // Carry the channels from the hall drive to the dropped stones.
  // The last course of each ramp stops just short of the paint.
  const west = [227.5, -464.01];
  const street = edgeFrame(west, lane.pts[1]);
  const cut = field.width / 2 + 0.19;
  bank(surfaces, mass, [street.point(0, lane.width / 2), court.at(court.length, -cut)]);
  const aisle = roads.get(407836640);
  const throat = edgeFrame(aisle.pts.at(-1), aisle.pts.at(-2));
  const outside = t => throat.point(t, aisle.width / 2);
  const bend = corner(surfaces, street.point(0.64, -lane.width / 2), outside(2.24), outside(3.96));
  bank(surfaces, mass, [field.at(field.length, cut), ...bend, outside(throat.length)]);
  grass.shape([...bend, outside(throat.length), [231.8, -423.34], [235, -424], [235, -461.92]]);

  // The footway pinches against Smith and the inside of the Olney
  // bend. Keep the channel flush along the entire narrow shoulder.
  const olney = roads.get(20613450);
  const turn = [];
  banks(mass, turn, olney.pts.slice(0, 6), olney.width, [-1], false);
  const verge = [field.at(field.length, -cut), [346.93, -466.55],
    ...turn[0].stations.slice(0, 4).map(at => at(0))];
  bank(surfaces, mass, verge.slice().reverse(), 0, false);
  const sidewalk = [...path(1304466643).slice(3), field.at(0, 0)];
  approach(sidewalk, 2, field);
  walks.shape([...verge, ...sidewalk]);
  smithGreen(surfaces, mass, path(407836649), verge, field);
  return plates;
}

// The concrete loop and the street walk come closest by the east
// bend. Join them at the crossing and continue the turf right up to
// the paths, with shade trees on the wider parts of the verge.
function smithGreen({ grass, walks, downtown, trees, shadows, courtSeat }, mass, loop, verge, field) {
  panels(downtown, loop.slice(6, 23), 2.4);
  grass.shape([[227.62, -461.91], [343.33, -468.14], ...verge,
    [361.96, -420.42], [355.6, -419.25], [346.4, -420.6], [341.4, -419.9],
    loop[5], loop[4], loop[3], [325, -409.6], [260.12, -407.66],
    [239.6, -410.4], [232.4, -419.65], [231.8, -423.34]]);
  const end = field.at(0, 1.17);
  const join = edgeFrame(loop[14], end);
  walks.ribbon([loop[14], end], 1.84, false);
  panels(downtown, [join.point(1.16), end], 1.84);

  const sites = [[234.1, -456.4], [249.8, -460.95], [263.4, -456.6],
    [278.4, -457.7], [292.2, -464.1], [303.8, -456.9], [318.6, -464.4],
    [330.7, -453.3], [333.4, -464.2], [343.4, -455.3]];
  for (const [i, at] of sites.entries()) {
    turfWell(mass, shadows, at, 0.94);
    trees.push({ id: 13044640160 + i, at, size: 0.88, clearance: 3.45, spreading: true });
  }
  const run = edgeFrame(loop[16], loop[17]);
  for (const t of [13.7, 44.5]) courtSeat(mass, run.point(0, 0.62), run.point(run.length, 0.62), t);
}
