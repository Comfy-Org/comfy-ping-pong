import { edgeFrame } from '../frame.js';
import { FRONTAGE as t } from '../materials.js';
import { forkPans } from './ChurchVerges.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { banks } from './WalkRuns.js';

// The crossing runs diagonally through the change from the parking
// aisle to the narrower exit. Intersect each file of paving with the
// drive edge so the last stones and the paint share the same skew.
function gateCrossing({ bars, crossingBed, landings }, drive, path, pave) {
  const [east, middle, west] = path(1216905205);
  const corner = path(1216905207)[1];
  const joint = edgeFrame(east, corner).point(2.32);
  pave([joint, corner]);
  const lane = edgeFrame(middle, drive.pts[1]);
  const [u, v] = lane.point(0, 1);
  const distance = ([x, z]) => (x - middle[0]) * (u - middle[0]) + (z - middle[1]) * (v - middle[1]);
  const ramp = (start, side) => {
    const { point } = edgeFrame(start, middle);
    const rate = distance(point(1)) - distance(start);
    const reach = d => (side * drive.width / 2 - distance(point(0, d))) / rate;
    const length = reach(0);
    const at = (s, d) => point(s * reach(d) / length, d);
    landings.push({ at, length, width: 3.2, crossing: 1216905205 });
    return d => at(length, d * side);
  };
  const a = ramp(west, -1), b = ramp(joint, 1);
  // Positive offsets face the avenue on both lips. Paint one ladder
  // across the centreline node with a clear margin at each gutter.
  const stripe = (fraction, d) => {
    const left = a(d), right = b(d);
    return left.map((v, i) => v + (right[i] - v) * fraction);
  };
  crossingBed.shape([a(-1.6), b(-1.6), b(1.6), a(1.6)]);
  for (let j = 0; j < 4; j++) {
    const l = (j + 0.25) / 4, r = (j + 0.75) / 4;
    bars.shape([stripe(l, -1.52), stripe(r, -1.52), stripe(r, 1.52), stripe(l, 1.52)]);
  }
  return [a, b];
}

// A low brick boundary behind the concrete walk. Keep the two gate
// openings at the churchyard paths. The staggered cap joints and
// projecting piers are all in the same masonry batch as the curb.
function yardWall(mass, from, to, sharedPier = false) {
  const { point, length } = edgeFrame(from, to);
  const block = (l, r, depth, base, top, tone) => mass.block([
    point(l, depth), point(r, depth), point(r, -depth), point(l, -depth),
  ], { base, top, tone, roof: tone, edges: false });
  const count = Math.ceil(length / 5.6);
  block(0, length, 0.21, 0, 0.17, t.masonry[2]);
  block(0, length, 0.165, 0.17, 0.74, t.masonry[0]);
  block(0, length, 0.192, 0.69, 0.75, t.masonry[2]);
  for (let i = 0; i <= count; i++) {
    if (sharedPier && i === count) break;
    const x = i * length / count;
    const h = i === 0 || i === count ? 1.13 : 0.93;
    block(x - 0.235, x + 0.235, 0.235, 0, h, t.masonry[0]);
    block(x - 0.273, x + 0.273, 0.273, h - 0.14, h - 0.055, t.masonry[2]);
    block(x - 0.302, x + 0.302, 0.302, h - 0.055, h + 0.037, t.stone);
    if (i === count) break;
    const n = Math.round((length / count - 0.47) / 0.57);
    const pitch = (length / count - 0.47) / n;
    for (let j = 0; j < n; j++) {
      const a = x + 0.235 + j * pitch;
      block(a + 0.008, a + pitch - 0.008, 0.208, 0.75, 0.82, t.masonry[j % 3 ? 0 : 1]);
    }
  }
}

export function churchyardWalk(avenues, mass, clay, path, pave, drive, yardBank) {
  const { borders, grass, crossingBed, landings } = avenues;
  const [west, east] = gateCrossing(avenues, drive, path, pave);
  const street = landings.filter(l => l.crossing === 1216905202);
  const foot = street.find(l => l.at(0, 0)[0] < drive.pts[1][0]);
  const far = street.find(l => l !== foot);
  const curb = (points, side, raised = true) => {
    banks(mass, borders, points, 0, [side], raised);
    const { stations } = borders.at(-1);
    for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], side, []);
  };

  // A single granite channel follows the parking return to the first
  // ramp. The triangular lawn sits between the two diverging walks.
  const end = [294.2, 521.31], lip = west(-1.6);
  const turn = [end, [295.18, 521.26], [296.02, 521.04], lip];
  crossingBed.shape([...turn, east(-1.6), [304.04, 514.41], [294.2, 516.57]]);
  clay.shape([...turn, west(1.6), [297.62, 524.48], [293.12, 526.4], [292.32, 522.55]]);
  curb(turn, -1, false);
  const w = foot.at(foot.length, 1.6), e = far.at(far.length, -1.6);
  // Run the flat channels all the way to the ramp tips. The raised
  // stones need more room to clear the oblique path at each end.
  for (const [a, b, side] of [[west(1.6), w, -1], [east(1.6), e, 1]]) {
    const { point, length } = edgeFrame(a, b);
    const at = t => d => point(t, side * d);
    const cuts = [at(0), at(0.58), at(length - 0.4), at(length)];
    sidewalkCurb(mass, cuts.slice(1, 3), 0.31);
    borders.push({ stations: cuts, width: 0.31 });
    for (let i = 1; i < cuts.length; i++) forkPans(mass, cuts[i - 1], cuts[i], side, []);
  }
  const driveEnd = yardBank.stations[0](0);
  const flare = [driveEnd, [305.99, 515.17], [305.83, 515.67], east(-1.6)];
  curb(flare, 1, false);
  crossingBed.shape([...flare, [304.04, 514.41]]);
  curb([far.at(far.length, 1.6), [307.06, 537.58]], 1, false);
  const island = [[290.22, 528.74], [297.46, 524.63], [299.95, 524.47],
    [300.36, 529.24], [293.18, 529.34]];
  grass.shape(island);
  banks(mass, borders, [...island, island[0]], 0, [1], false);

  // Take the City Hall channel to the last complete stones inside
  // the survey circle. The slip road and the exit meet obliquely.
  curb([[276.8, 530.22], [281.63, 532.04], [298.69, 541.03]], 1);
  curb([foot.at(foot.length, -1.6), [302.49, 539.99]], -1, false);

  // Brick under both landings and across the clipped corner of the
  // mapped lot. The long east walk has a planted verge on each side.
  const corner = path(1216905207)[1];
  const lawn = [[318.62, 516.13], [310.41, 520.04], [309.58, 520.67],
    [309.05, 521.62], [308.96, 522.66], [309.34, 527.82],
    [309.69, 528.62], [310.34, 529.14], [317.6, 530.48]];
  clay.shape([...flare.slice().reverse(), [311.24, 512.12], corner,
    [314.61, 513.59], lawn[0], ...lawn.slice(1, -1), [314.42, 529.92],
    [314.41, 533.72], [307.04, 536.48], east(1.6)]);
  grass.shape([...lawn, [325.42, 525.84], [334.14, 520.94], [334.38, 516.42], [321.6, 514.87]]);
  banks(mass, borders, lawn, 0, [-1], false);
  grass.shape([...yardBank.stations.map(s => s(0)), [307.3, 444.2], [313.78, 507.67],
    [312.02, 513.19], [306.24, 515.71]]);

  // The historic survey describes a brick enclosure. Follow the
  // sidewalk and turn to the avenue, leaving the gate on the path
  // from the parking crossing to the west end of the church.
  const entry = path(1324826961).at(-1);
  const link = edgeFrame(corner, entry);
  clay.ribbon([corner, entry], 2.18, false);
  banks(mass, borders, [link.point(2.49), link.point(link.length - 1.08)], 1.74, [-1, 1], false);
  // The mapped concrete bed has a round cap at the old path end.
  // Turn the brick across the full cap inside the bend.
  clay.disc(...entry, 1.21, 18);
  yardWall(mass, [312.13, 457.51], [313.15, 473.64]);
  yardWall(mass, [313.44, 478.04], [315.09, 509.09]);
  const turnPier = [321.62, 516.53];
  yardWall(mass, [316.57, 513.63], turnPier, true);
  yardWall(mass, turnPier, [333.82, 518.35]);
}
