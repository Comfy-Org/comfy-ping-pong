import { edgeFrame } from '../landmarks/Frontage.js';
import { FRONTAGE } from '../materials.js';
import { gutterPans } from './ChurchVerges.js';
import { banks } from './WalkRuns.js';

// On Tazewell the lane narrows between two offset shop corners.
// Keep the walking surface continuous across the entrance, tapering
// the herringbone into the narrow gap behind the walk.
export function shopApron(clay, mass, a, b, west, east) {
  const { length, point } = edgeFrame(a, b);
  const edge = fraction => point(length * fraction, 0.91 - 0.34 * fraction);
  // The service road is wider than the gap between the two buildings.
  // Carry the brick to the recessed wall to cover the asphalt at the corner.
  const left = [-215.63, 527.1], right = [-213.97, 527.1];
  clay.shape([edge(0), edge(1), point(length, -0.57), [-213.94, 524.06],
    right, left, [-215.63, 525.2],
    [-226.79, 525.17], [-226.79, 524.5], point(0, -0.91)]);

  // End the brick at the change in lane width. The two flush keys
  // run between the brick piers, clear of the wider asphalt beyond.
  const throat = edgeFrame(left, right);
  for (let i = 0; i < 2; i++) {
    const l = throat.length * i / 2, r = l + throat.length / 2;
    const key = d => [throat.point(l + d, 0.34 - d), throat.point(r - d, 0.34 - d),
      throat.point(r - d, d), throat.point(l + d, d)];
    mass.loft(key(0), key(0.01), 0, 0.014, FRONTAGE.roofs[i], { cap: true });
  }

  // Flare the dropped sill out to the ends of the two curb runs.
  // The wider edge follows the street, the back follows the shop walk.
  const start = west.stations.at(-1)(0), end = east.stations[0](0);
  const curb = edgeFrame(start, end);
  gutterPans(mass, [start, end], -1, 0, []);
  const seat = (t, u) => {
    const front = curb.point(curb.length * t);
    const back = edge(t);
    return front.map((v, k) => v + (back[k] - v) * u);
  };
  for (let i = 0; i < 4; i++) {
    const stone = gap => {
      const l = i / 4 + gap, r = (i + 1) / 4 - gap;
      return [seat(l, 0), seat(r, 0), seat(r, 1), seat(l, 1)];
    };
    mass.loft(stone(0.001), stone(0.003), 0, 0.017, FRONTAGE.cornice, { cap: true });
  }
  return [left, right];
}

// The Cumberland fork has a single crossing. Carry the asphalt through
// the split and seat the far sill on the skew edge of the turning lane.
export function cumberlandFork({ crossingBed, landings, borders }, mass, crossing) {
  const [end, lane] = crossing;
  const axis = edgeFrame(end, lane);
  const length = 3.02, width = 3.2;
  const at = (t, d) => axis.point(t - length - 0.69 + d * 0.41, d);
  const ramp = { at, length, width };
  landings.push(ramp);
  const left = at(length, -width / 2), right = at(length, width / 2);
  const near = [[270.9, 521.61], [271.38, 522.49], [271.73, 522.94], [272.03, 523.17], left];
  const far = [right, [274.29, 527.01], [274.66, 527.41], [275.61, 528.86], [276.8, 530.22]];
  crossingBed.shape([[261.82, 523.31], [269.48, 521.61], ...near, ...far,
    [272.15, 529.04], [266.36, 528.63], [261.77, 526.89]]);

  // Leave the first and last stripes clear. Return both curb ends
  // into the brick behind the landing instead of across the walk.
  banks(mass, borders, near, 0, [1]);
  banks(mass, borders, far, 0, [1]);
  return ramp;
}

// Fit the two short ramps to opposite sides of a single flagged
// turning space. Neither apron can extend past the centre line of
// the refuge without cutting off the brick edge of the other one.
export function courtRefuge(landings, [a, b, c, d]) {
  const { length, point } = edgeFrame(b, c);
  const half = 1.29;
  landings.push({ at: (t, u) => point(t - 1.6, u), length: length + 3.2, width: half * 2 });
  return [a, d].map((end, i) => {
    const start = i ? point(length, half) : point(0, -half);
    const run = edgeFrame(start, end);
    const ramp = { at: run.point, length: run.length, width: 3.2, files: 4 };
    landings.push(ramp);
    return ramp;
  });
}

// Follow the eastbound gutter around the tip at Talbot and back to
// the opposite ramp. Only the outside rim rises above the brick strip.
export function courtIsland({ crossingBed, borders, grass, gutter }, mass, [garage, visitor]) {
  // The two ramps are slightly skew. Start the curb a full joint
  // outside the sill on each, keeping both painted approaches clear.
  const lip = ({ at, length, width }, side) => at(length, side * (width / 2 + 0.24));
  const tip = [[150.34, 570.06], [151.17, 569.96], [151.92, 570.22],
    [153.36, 571.46], [155.32, 572.82], [156.72, 573.61],
    [157.11, 574.05], [157.13, 574.63], [156.87, 575.12], [156.18, 575.61]];
  const rim = [lip(garage, -1), ...tip, lip(visitor, 1)];
  banks(mass, borders, rim, 0, [-1]);
  gutter(borders.at(-1), { frameInlets: true });
  crossingBed.shape([...tip, [162.2, 574.82], [161.8, 570.35], [151.81, 566.7], [148.83, 567.59]]);

  const turf = [[141.54, 578.81], [140.91, 578.76], [140.47, 578.19],
    [139.66, 575.61], [139.75, 574.98], [140.27, 574.55],
    [149.84, 571.28], [150.61, 571.28], [151.28, 571.6], [153.7, 573.4],
    [153.96, 573.9], [153.82, 574.36], [153.35, 574.68]];
  grass.shape(turf);
  banks(mass, borders, [...turf, turf[0]], 0, [1], false);
}

// The two lanes on College Place are offset. Fit the last flags to
// the mouth of each drive, keeping the full footway level across it.
export function collegeAprons({ mass, borders, trim, gutter, pave, crossingBed }, south, walk, service) {
  // Across the street GranbyStreet already builds the tapered lane
  // and both returns. Stop the flags on the two tangents, then carry
  // the jointed surface across the asphalt in the late paving layer.
  const [, west, fork, east, last, next] = walk;
  const l = edgeFrame(fork, west).point(3.93);
  const r = edgeFrame(fork, east).point(3.96);
  pave([west, l]);
  pave([r, east, last]);
  const across = edgeFrame(l, r);
  trim.landing({ at: across.point, width: 2.4, length: across.length });

  // Fill the sliver between the straight east return and the two
  // bends of the footway. Tuck the cut stones under the curb.
  const edgeStart = edgeFrame(fork, east).point(6.37);
  const edgeEnd = edgeFrame(last, next).point(4.94);
  gutter({ stations: [edgeStart, east, last, edgeEnd].map(([x, z]) => d => [x, z + 1.2 - d]) });

  // Follow the dogleg right through the sill. Lower the last curb
  // stones on either side and start the lane curbs behind the flags.
  const left = [-231.52, 430.09], right = [-223.48, 428.77];
  const curb = points => {
    banks(mass, borders, points, 0, [-1]);
    gutter(borders.at(-1), { frameInlets: true });
  };
  curb([...south, [-234.23, 430.52], left]);
  curb([right, [-204, 428.82]]);
  const shopBank = borders.at(-1);
  const [, start, end] = service.pts;
  const lane = edgeFrame(start, end), half = service.width / 2;
  const a = lane.point(0.83, -half), b = lane.point(0.4, half);
  curb([a, lane.point(30.14, -half)]);
  curb([lane.point(30.14, half), b]);

  // The herringbone narrows under the shop jamb. Splay the outside
  // courses from the two back corners to the wider cut at the road.
  const span = edgeFrame(a, b).length;
  const edge = (p, q, d) => p.map((v, i) => v + (q[i] - v) * d);
  const at = (t, d) => edge(edge(a, left, d), edge(b, right, d), t / span);
  trim.landing({ length: span, width: 2.4, at: (t, d) => at(t, (d + 1.2) / 2.4) });
  const lip = edgeFrame(left, right);
  crossingBed.shape([a, left, right, b]);
  gutter({ stations: [d => lip.point(0, -d), d => lip.point(lip.length, -d)] });
  const [shopWalk] = pave([[-224.5, 430.98], [-204, 431.02]]);
  shopVerge(trim, shopBank, shopWalk);
  return shopWalk;
}

function shopVerge(trim, bank, { at, half }) {
  // The curb and the through walk have different bearings. Fit a file
  // of jointed stones between the brick borders, ending at the drive.
  const [a, b] = bank.stations.map(station => station(bank.width + 0.22));
  const edge = edgeFrame(a, b);
  const start = at(0, half), next = at(1, half);
  const project = ([x, z]) => at((x - start[0]) * (next[0] - start[0]) + (z - start[1]) * (next[1] - start[1]), half);
  const width = edgeFrame(a, project(a)).length;
  const flag = (s, d, u, v, tone, y) => {
    const p = edge.point(s), q = project(p);
    return [q[0] + d / width * (p[0] - q[0]), y, q[1] + d / width * (p[1] - q[1]), u, v, tone];
  };
  const count = Math.round(edge.length / 1.55);
  for (let i = 0; i < count; i++) {
    trim.flag(flag, i * edge.length / count, (i + 1) * edge.length / count, width, 1, i % 2 ? 0.88 : 0.94);
  }
}
