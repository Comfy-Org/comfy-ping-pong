import { sidewalkCurb } from '../PlazaApproach.js';
import { FRONTAGE } from '../materials.js';
import { paintLadder } from './SaintPaulsCrossings.js';
import { STREET } from '../landmarks/Podium.js';
import { edgeFrame } from '../landmarks/Frontage.js';

// North to south, measured at the lowered kerbs rather than at the
// ends of the mapped paths. Intermediate pairs are refuge thresholds.
// The two halves at Granby west meet the same short diagonal footpath.
// The stop line sits on the incoming lane only, measured in metres
// from the north or south sill along that half of the crossing.
const boush = { from: 'north', surface: 'brick', stop: 9.2,
  points: [[-358.21, -24.13], [-353.38, -15.06], [-351.7, -11.32], [-347.67, -1.57]] };
const granbyWest = { from: 'south', surface: 'zebra', stop: 9.27,
  points: [[-215.72, -88.2], [-215.57, -77.5], [-216.56, -73.63], [-212.78, -62.68]] };
const crossings = [
  boush, granbyWest,
  // The northeast landing ends short of the angled sidewalk. Pick up
  // its two outside mitres and the joint between them, west to east.
  { from: 'north', surface: 'zebra', stop: 9.52, northFan: [[-201.771, -98.596], [-199.65, -97.935], [-197.557, -97.251]],
    points: [[-198.3, -94.31], [-192.65, -70.82]] },
  // Monticello
  { from: 'south', stop: 9.08, points: [[-117.15, -118.16], [-119.14, -92.23]] },
  { from: 'north', stop: 9.31, points: [[-89.24, -125.65], [-91.13, -99.54]] },
  // Saint Pauls. The two legs from the arena stairs change bearing
  // across a short diagonal refuge, just like the west Granby walk.
  { from: 'south', stop: 12.48, scope: true, points: [[72.23, -130.62], [83.05, -132.34],
    [86.35, -133.72], [99.79, -139.19]] },
  { from: 'north', stop: 10.3, points: [[94.09, -169.53], [99.4, -145.67]] },
];

export function crossesBrambleton(id) {
  return id === 392769138 || id === 1304315917 || id === 1304315918 ||
    id === 1304315922 || id === 392769149 ||
    id === 1304460573 || id === 1018874675 || id === 1018874676;
}

const half = 1.6;
const sillJoints = [-1.02, -0.3385, 0.3385, 1.02];

// Keep the contact shadow below the chamfer, even where the
// headers sit only a few millimetres above the paving.
function stone(mass, shadows, outline, height, tone = FRONTAGE.cornice) {
  const foot = outline(0);
  mass.loft(foot, outline(0.018), 0, height, tone, { cap: true });
  shadows.patch(0, STREET, 0, 0, [[foot, 0.66], [outline(-0.023), 0.23], [outline(-0.085), 0]], 0.001);
}

// Work back from the asphalt. Match the joints to the three castings,
// with a slot drain in each outer stone. Keep even the grating flush
// with the sill, leaving the centre uninterrupted for wheels.
function threshold(at, setback, plates, mass, shadows) {
  const [x, z] = at(setback, 0), [u, v] = at(setback, 1);
  plates.push([x, z, Math.atan2(z - v, u - x)]);
  const rect = (a, b, l, r) => [at(a, l), at(a, r), at(b, r), at(b, l)];
  const front = 0.026, back = setback - 0.51;
  const joints = [-1.56, ...sillJoints, 1.56];
  for (let i = 1; i < joints.length; i++) {
    const l = joints[i - 1] + 0.008, r = joints[i] - 0.008;
    const outline = d => rect(front + d, back - d, l + d, r - d);
    if (i > 1 && i < joints.length - 1) {
      stone(mass, shadows, outline, 0.009, FRONTAGE.precast);
      continue;
    }
    const slot = d => rect(front + 0.05 + d, back - 0.05 - d, l + 0.061 + d, r - 0.061 - d);
    mass.block(outline(0), { holes: [slot(0).reverse()], top: 0.009,
      tone: FRONTAGE.roofs[1], roof: FRONTAGE.cornice, edges: false });
    shadows.patch(0, STREET, 0, 0, [[outline(0), 0.55], [outline(-0.067), 0]], 0.001);
    mass.block(slot(0), { top: 0.003, tone: FRONTAGE.tires, roof: FRONTAGE.tires, edges: false });
    for (let k = -3; k <= 3; k++) {
      const c = (l + r) / 2 + k * 0.055;
      const rib = w => rect(front + 0.05, back - 0.05, c - w, c + w);
      mass.loft(rib(0.018), rib(0.013), 0.003, 0.009, FRONTAGE.windows[1], { cap: true });
    }
  }
}

// Use the perpendicular cuts at both warning strips to locate the
// ends of the kerbs, including where the Granby footpath changes course.
function refugeFrame([north, a, b, south]) {
  const { point, length } = edgeFrame(a, b);
  const bearing = ([x, z], [u, v]) => Math.atan2(v - z, u - x);
  const axis = bearing(a, b);
  const startCut = Math.tan(bearing(north, a) - axis);
  const endCut = Math.tan(bearing(b, south) - axis);
  const ends = side => [side * half * startCut + .21, length + side * half * endCut - .21];
  return { point, length, axis, startCut, endCut, ends };
}

// Set the flat ends of the planted divider behind the outer stones,
// clear of the 3.2 m passage. Leave space for the bevel at each corner.
export function westMedianEnd(east) {
  const { point, ends } = refugeFrame((east ? granbyWest : boush).points);
  const side = east ? -1 : 1, [first, last] = ends(side);
  const mid = (first + last) / 2, reach = (last - first) / 2 - .29;
  const cut = (width, setback) => [-1, 1].map(sign =>
    point(mid + sign * width * reach, side * (half + .57 + setback)));
  const corners = cut(1, .04);
  // The first two stones in the median curve span thirty degrees.
  // Flatten those against the refuge and ease back into the lane.
  const turn = 2 * (1 - Math.cos(Math.PI / 6));
  return (distance, scale, banks) => {
    if (distance <= turn + .001) return cut(2 * scale, .08 * scale);
    const u = (distance - turn) / (2 - turn);
    return banks.map(([x, z], i) => {
      const [a, b] = corners[i];
      return [a + (x - a) * u, b + (z - b) * u];
    });
  };
}

// Wrap the exposed end of the Granby refuge. The nose leans along
// Brambleton while the back cut stays square to the diagonal walk.
function granbyNose({ crossingBed }, mass, shadows) {
  const { point, ends } = refugeFrame(granbyWest.points);
  const [a, b] = ends(1), mid = (a + b) / 2, radius = (b - a) / 2 - .19;
  const cut = (angle, inset) => {
    const reach = (1.96 - inset) * Math.sin(angle);
    return point(mid - (radius - inset) * Math.cos(angle) - .4 * reach, half + .41 + reach);
  };
  // Clear the short centre stripes and the square road cap between
  // the two crossings. The painted stop bars sit outside these cuts.
  crossingBed.shape([point(a - 1.38, 1.69), [-195, -87], [-192, -79.1],
    [-208, -75.1], point(b + 1.4, 1.69)]);
  const [, r] = ends(-1);
  crossingBed.shape([point(r - .22, -2.12), point(r + .73, -1.44),
    [-217.8, -71.1], [-221.4, -70.3]]);
  // The two corners of the old road cap also show beside the first
  // southbound stripe. Trim them square to that leg, past both rails.
  const south = edgeFrame(granbyWest.points[2], granbyWest.points[3]);
  crossingBed.ribbon([south.point(0), south.point(1.68)], 2 * (half + .56), false);
  const n = 12;
  const stations = Array.from({ length: n + 1 }, (_, i) => d => cut(Math.PI * i / n, d));
  sidewalkCurb(mass, stations, .27, false, false);
  const face = inset => stations.map(at => at(inset));
  mass.loft(face(.26), face(.28), 0, .078, FRONTAGE.precast, { cap: true });
  shadows.patch(0, STREET, 0, 0, [[face(0), .55], [face(-.03), .21], [face(-.12), 0]], .001);

  // A recessed cast cover and lifting slots sit inside the coping,
  // clear of both tactile panels and the pedestrian cut.
  const lid = r => Array.from({ length: 16 }, (_, i) => {
    const u = i * Math.PI / 8;
    return point(mid - .31 + r * Math.cos(u), 2.8 - r * Math.sin(u));
  });
  mass.loft(lid(.354), lid(.332), .077, .087, FRONTAGE.cornice, { cap: true });
  mass.loft(lid(.292), lid(.292), .087, .09, FRONTAGE.tires, { cap: true });
  mass.loft(lid(.267), lid(.259), .09, .096, FRONTAGE.slate, { cap: true });
  for (const side of [-1, 1]) {
    const d = 2.8 + side * .167;
    const slot = [point(mid - .372, d + .016), point(mid - .248, d + .016),
      point(mid - .248, d - .016), point(mid - .372, d - .016)];
    mass.loft(slot, slot, .096, .098, FRONTAGE.tires, { cap: true });
  }
}

// At Granby and Scope the path turns twice in four metres. Cut each end of
// the waiting area perpendicular to the lane it faces.
function refuge(points, mass, shadows, { aprons, plates }) {
  const [north, a, b, south] = points;
  const { point, length, axis, startCut, endCut, ends } = refugeFrame(points);
  aprons.push({ at: point, length, half: half + 0.11, turn: -axis, startCut, endCut });
  // Centre each plate on the refuge axis while facing its own ladder.
  // The short setback leaves a clear strip between the opposing seats.
  for (const [approach, tip, cut] of [[north, a, startCut], [south, b, endCut]]) {
    const lane = edgeFrame(approach, tip);
    threshold((t, d) => lane.point(lane.length + t, d + t * cut), 0.81, plates, mass, shadows);
  }
  for (const s of [-1, 1]) {
    const [first, last] = ends(s);
    const n = Math.max(1, Math.round((last - first) / 1.15));
    const step = (last - first) / n;
    for (let i = 0; i < n; i++) {
      const start = first + i * step + 0.009, end = start + step - 0.018;
      stone(mass, shadows, d => {
        const inner = half + 0.11 + d, outer = half + 0.41 - d;
        const l = start + d, r = end - d;
        const cutA = i ? 0.03 : 0.17, cutB = i === n - 1 ? 0.17 : 0.03;
        const loop = [[l, inner], [l, outer - cutA], [l + cutA, outer], [r - cutB, outer],
          [r, outer - cutB], [r, inner]].map(([t, w]) => point(t, s * w));
        return s === 1 ? loop : loop.reverse();
      }, 0.067);
    }
  }
}

// Three sill stones lead from the warning panels to the first stripe.
// The side returns flare back into the corner paving. Keep these and
// the sill flush where two pedestrian routes meet.
function landing(point, { plates, aprons }, mass, shadows, fan) {
  const depth = 1.19;
  const [x, z] = point(0), [u, v] = point(1);
  const turn = Math.atan2(u - x, v - z);
  threshold(point, depth, plates, mass, shadows);
  aprons.push({ at: point, length: depth + 0.83, half, turn: turn - Math.PI / 2, fan,
    sill: { depth, joints: sillJoints } });
  for (const side of [-1, 1]) {
    stone(mass, shadows, d => {
      const edge = half + 0.01 + d;
      const fan = [[0.05 + d, edge], [0.21 + d, half + 0.17 - d],
        [1.79 - d, half + 0.63 - d], [2.02 - d, half + 0.63 - d], [2.02 - d, edge]]
        .map(([t, w]) => point(t, side * w));
      return side === 1 ? fan : fan.reverse();
    }, 0.008);
  }
}

// The north crossing of Monticello runs obliquely between the
// terminal and the turn towards Scope. Keep the paving on the two
// banks and carry the lane markings only as far as the ladder.
function arenaCorner({ bars, white, borders, landings, walks, crossingBed }, mass, shadows, plates) {
  const { point, length } = edgeFrame([-112.58, -123.01], [-94.96, -127.62]);
  // The acute corners of the skew sills project into the gap
  // before the first stripe. Leave a strip of asphalt at both ends.
  paintLadder(crossingBed, bars, point, 2 * half, 0.22, length - 0.22);
  white.ribbon([point(1.24, 3.29), point(11.31, 3.29)], 0.38, false);
  // Fan out from the through walks to the skew sills. Cut both
  // outer rows to the avenue line so no flag projects into the road.
  for (const [end, sign, span] of [[0, -1, 3.18], [length, 1, 3.46]]) {
    const [x, z] = point(end);
    const at = (t, d) => {
      const u = 1 - t / span;
      const offset = sign * d;
      return [x + u * sign * span - 0.02 * offset, z + offset * (1 - 0.27 * u) - sign * u * 1.08];
    };
    landings.push({ length: span, width: 3.2, at });
    walks.shape([at(0, half), at(span, half), at(span, -half), at(0, -half)]);
    // Reverse the ramp frame so the drains taper with the outer flags.
    threshold((t, d) => at(span - t, -d), 1.04, plates, mass, shadows);
  }
  // A small radius connects the two lowered ramps. The larger
  // straight run follows the flare along the hotel side of Monticello.
  const tip = Array.from({ length: 13 }, (_, i) => {
    const a = i / 12 * 1.81;
    return d => [-93.36 - (1.62 - d) * Math.cos(a), -125.96 + (1.62 - d) * Math.sin(a)];
  });
  tip.push(d => [-91.54 - 0.24 * d, -124.74 - 0.97 * d]);
  const curve = tip.map(at => at(0));
  crossingBed.shape([[-95.55, -125.96], ...curve, [-91.54, -122.6], [-95.55, -122.6]]);
  walks.shape([...curve, [-91.76, -126.02]]);
  const side = [-155.1, -150, -139, -129.46].map(z => d => [-94.98 - (z + 125.33) * 0.019 + d, z]);
  for (const stations of [side, tip]) {
    sidewalkCurb(mass, stations, 0.29);
    borders.push({ stations, width: 0.29 });
  }
  // Carry the scored Monticello slabs to the mitre behind the ramp.
  landings.push({ length: 4.55, width: 2.4, at(t, d) {
    const u = t / 4.55;
    return [-91.19 + 1.66 * u + d * (1 - 0.12 * u), -134.44 + t - d * 0.39 * u];
  } });
  // Fill the triangular setback between the walks with two courses
  // of flared flags. Keep their outside edges behind the tree wells.
  landings.push({ length: 8.85, width: 5.4, at(t, d) {
    const u = t / 8.85;
    const x = -89.83 + 1.54 * Math.max(0, (t - 5.6) / 3.25);
    const across = 0.5 + d / 5.4;
    return [x + (0.96 + 6.9 * u) * across, -140.04 + t + u * across * (1.39 - 1.91 * across)];
  } });
}

// The kerbs opposite the arena turn with Saint Pauls. Round off
// the old square throat at Brambleton and leave the skew crossing
// open all the way between the two carriageways.
function scopeMedian({ walks, crossingBed }, mass) {
  const { point, length } = edgeFrame([82.93, -139.4], [87.03, -124.17]);
  const halfWidth = 1.54;
  const bank = (side, t) => d => point(t, side * (halfWidth - d));
  const tip = Array.from({ length: 15 }, (_, i) => {
    const angle = Math.PI * i / 14;
    return d => point(-(halfWidth - d) * Math.sin(angle), (halfWidth - d) * Math.cos(angle));
  });
  // Trim both lane edges back to the tangent of the semicircle.
  const cover = tip.map(p => p(0));
  crossingBed.shape([point(0, 2.35), ...cover, point(0, -2.35), point(-5, -2.35), point(-5, 2.35)]);
  walks.shape([...cover, point(length, -halfWidth), point(length, halfWidth)]);
  sidewalkCurb(mass, [bank(1, 4.03), ...tip, bank(-1, 4.03)], 0.29);
  // Taper the raised stones down before the cut and again where
  // the paving meets the round head of the planted median.
  for (const side of [-1, 1]) {
    sidewalkCurb(mass, [bank(side, 9.1), bank(side, length)], 0.29);
  }
}

// The southern crossing runs obliquely across Monticello. The survey
// splits it on the centreline, but the asphalt and ladder are continuous
// between the courthouse and the arena's service entrance.
function arenaApproach({ bars, walks, crossingBed, borders, landings }, mass, shadows, plates) {
  const { length, point } = edgeFrame([-112.74, -92.04], [-95.18, -93.74]);
  paintLadder(crossingBed, bars, point, half * 2, 0, length);
  bars.ribbon([point(length - 1, -3.36), point(length - 7.2, -3.36)], 0.38, false);
  for (const [end, sign, depth] of [[0, -1, 4.22], [length, 1, 3.72]]) {
    const [x, z] = point(end);
    const at = (t, d) => [x + sign * t, z - sign * (0.097 * t + d)];
    walks.shape([at(0, -half), at(depth, -half), at(depth, half), at(0, half)]);
    landings.push({ at, length: depth, width: half * 2 });
    threshold(at, 1.04, plates, mass, shadows);
  }
  // Ease the short corner between the two ramps. Trim the underlying
  // walk back to the outer edge and drop both ends to pavement level.
  const bend = Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI / 24;
    return d => [-93.46 - (1.72 - d) * Math.cos(angle), -96.61 - (1.72 - d) * Math.sin(angle)];
  });
  bend.unshift(d => [-95.18 + d, -95.42]);
  const arc = bend.map(at => at(0));
  crossingBed.shape([...arc, [-93.46, -99.67], [-96.1, -99.67], [-96.1, -95.42]]);
  walks.shape([...arc, [-91.35, -97.65], [-91.46, -94.06]]);
  sidewalkCurb(mass, bend, 0.29);
  borders.push({ stations: bend, width: 0.29 });
}

// Boush has a clay field between painted lines. Both Granby
// crossings use separate broad bars without the long side rails.
// Space the west bars independently on either side of the refuge.
function westCrossing({ bars, brambleton, crossingBed }, point, length, surface) {
  const start = .28, end = length - .28;
  if (surface === 'brick') {
    brambleton.aprons.push({ at: point, length, half, brickCrossing: true });
    for (const side of [-1, 1]) {
      const d = side * (half - .1);
      bars.ribbon([point(0, d), point(length, d)], .2, false);
    }
    return;
  }
  crossingBed.ribbon([point(0), point(length)], 2 * half + .16, false);
  const width = .64, intervals = Math.round((end - start - width) / 1.48);
  for (let j = 0; j <= intervals; j++) {
    const a = start + j * (end - start - width) / intervals, b = a + width;
    const edge = half - .09, clip = .036;
    bars.shape([point(a, edge - clip), point(a + clip, edge), point(b - clip, edge), point(b, edge - clip),
      point(b, clip - edge), point(b - clip, -edge), point(a + clip, -edge), point(a, clip - edge)]);
  }
}

export function brambletonCrossings(avenues, road, mass, shadows) {
  const { brambleton, bars, walks } = avenues;
  // The Monticello loop turns well behind the two eastern sills.
  // Tie them back to the footway across the asphalt corner returns.
  walks.shape([[-92.86, -97.72], [-89.65, -97.47], [-90.27, -94.06], [-92.66, -94.06]]);
  walks.shape([[-90.7, -127.47], [-87.51, -127.25], [-87.71, -129.21], [-90.12, -129.21]]);
  const cornerPlates = [];
  arenaCorner(avenues, mass, shadows, cornerPlates);
  arenaApproach(avenues, mass, shadows, cornerPlates);
  scopeMedian(avenues, mass);
  granbyNose(avenues, mass, shadows);
  // End the two short yellow stubs at the Boush junction.
  const b = refugeFrame(boush.points);
  avenues.crossingBed.shape([b.point(-.72, -1.75), b.point(b.length + .72, -1.75),
    b.point(b.length + .72, -5.4), b.point(-.72, -5.4)]);
  brambleton.plates = [];
  brambleton.aprons = [];
  for (const { points, from, stop, scope, northFan, surface } of crossings) {
    // The mapped link between the arena ramps has a round path cap.
    // Trim it to the refuge with the last asphalt layer before paint.
    const bed = scope ? avenues.crossingBed : road;
    for (let i = 0; i < points.length; i += 2) {
      const { point, length } = edgeFrame(points[i], points[i + 1]);
      if (surface) westCrossing(avenues, point, length, surface);
      else paintLadder(bed, bars, point, 2 * half, 0, length);
    }
    const approach = from === 'north' ? edgeFrame(points[0], points[1]) : edgeFrame(points.at(-1), points.at(-2));
    bars.ribbon([approach.point(1.05, 3.36), approach.point(stop, 3.36)], 0.38, false);
    if (points.length === 4) refuge(points, mass, shadows, brambleton);
    for (const [a, b, fan] of [[points[0], points[1], northFan], [points.at(-1), points.at(-2)]]) {
      const f = edgeFrame(b, a);
      landing((t, side) => f.point(f.length + t, side), brambleton, mass, shadows, fan);
    }
  }
  // These two surrounds must be laid after the skew landing flags.
  return cornerPlates;
}
