import { IcosahedronGeometry } from 'three';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { FRONTAGE } from '../materials.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { curbReturn, eastGutter } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// The young trees along the flats have much smaller mulch rings than
// the established trees between the postal walk and the parking aisle.
function treeWell({ trees }, mass, shadows, id, at, size, radius) {
  const [x, z] = at;
  const ring = r => Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  mass.loft(ring(radius), ring(radius - 0.06), 0, 0.022, FRONTAGE.bronze, { cap: true });
  shadows.disc(x, STREET, z, radius - 0.06, 0.16, 0.36, 12, 0.025);
  trees.push({ id, at, size, clearance: 2.75 });
}

// Small unmarked iron lids in square concrete collars between tree pits.
function valveBox(mass, at, t, d) {
  const square = r => [at(t - r, d - r), at(t + r, d - r), at(t + r, d + r), at(t - r, d + r)];
  const seat = r => Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    return at(t + r * Math.cos(a), d + r * Math.sin(a));
  });
  mass.loft(square(0.32), square(0.305), 0, 0.021, FRONTAGE.lintel, { cap: true });
  mass.loft(seat(0.244), seat(0.232), 0.021, 0.03, FRONTAGE.tires, { cap: true });
  mass.loft(seat(0.205), seat(0.2), 0.03, 0.036, FRONTAGE.windows[0], { cap: true });
}

// At the red corner tower the walk turns inland before the crossing.
// The Church Street photographs show turf either side of a mulched
// strip, with low planting along its back edge and a staked sapling.
function cornerVerge(avenues, mass, shrubs, shadows, at) {
  const { grass, walks } = avenues;
  grass.shape([at(-5.12, 0.29), at(25.6, 0.29), at(25.6, 1.84),
    at(0.04, 3.46), at(-2.97, 6.61), at(-3.63, 6.61)]);
  // Continue the pale concrete from the corner walk up to the glazing.
  // Let the lawn widen again behind the long straight run of flags.
  walks.shape([at(-4.86, 8.44), at(0.1, 4.12), at(7.96, 3.68),
    at(9.84, 6.33), at(9.84, 8.68), at(3.05, 8.68), at(-2.23, 10.55)]);
  grass.shape([at(7.94, 3.76), at(26.2, 2.61), at(26.2, 8.5),
    at(9.84, 8.65), at(9.84, 6.33)]);

  const bed = [at(-1.04, 0.39), at(7.36, 0.39), at(7.36, 2.78), at(-1.04, 3.32)];
  mass.block(bed, { top: 0.012, tone: FRONTAGE.bronze, roof: FRONTAGE.masonry[2], edges: false });
  for (let i = 0; i < 9; i++) {
    const t = -0.54 + i * 0.736;
    const [x, z] = at(t, 2.82 - t * 0.064 + 0.058 * Math.sin(i * 2.4));
    const h = 0.23 + 0.046 * Math.sin(i * 3.8);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.34, h, 0.32), x, STREET + h * 0.66, z, i);
    shadows.disc(x, STREET, z, 0.24, 0.53, 0.64);
  }
  treeWell(avenues, mass, shadows, 1324828291, at(6.3, 1.62), 0.32, 0.58);
  // Twin stakes and a narrow tie stay inside the first mulch ring.
  for (const t of [5.9, 6.7]) {
    const stake = [at(t - 0.03, 1.59), at(t + 0.03, 1.59), at(t + 0.03, 1.65), at(t - 0.03, 1.65)];
    mass.block(stake, { top: 1.41, tone: FRONTAGE.masonry[2], edges: false });
  }
  mass.block([at(5.87, 1.64), at(6.73, 1.64), at(6.73, 1.67), at(5.87, 1.67)],
    { base: 1.2, top: 1.25, tone: FRONTAGE.tires, edges: false, soffit: true });
  treeWell(avenues, mass, shadows, 1324828292, at(19.24, 1.16), 0.37, 0.51);
  valveBox(mass, at, 11.4, 0.94);
}

// The west walk drifts away from the curb towards Bute. Carry the grass
// under the scored flags and widen the planting cuts with the verge.
// Stations are measured from the start of the existing curb run.
export function churchFront(avenues, mass, shrubs, shadows, bank, width, drains) {
  const { point } = edgeFrame(...bank);
  const at = (t, d) => point(t, -width / 2 - d);
  // Take only the outer bank back to the ramp. Keep the existing drain
  // stations and end the new gutter pans at the first full curb joint.
  const start = point(-5.18);
  banks(mass, avenues.borders, [start, ...bank], width, [-1]);
  const first = drains.length;
  eastGutter(avenues, mass, shadows, drains, bank[0], bank[1], -1, width);
  gutterPans(mass, [start, bank[0]], -1, width, []);
  gutterPans(mass, bank, -1, width, drains.slice(first), 0, 3);
  cornerVerge(avenues, mass, shrubs, shadows, at);
  avenues.grass.shape([at(23, 0.29), at(25, 1.76), at(25, 8.55),
    at(107, 8.29), at(107, 2.65), at(109, 0.29)]);
  for (const [i, station] of [45, 57, 71, 86, 100].entries()) {
    const radius = 0.32 + i * 0.065;
    treeWell(avenues, mass, shadows, 1324744815 + i, at(station, 0.85 + i * 0.12), 0.44, radius);
  }

  valveBox(mass, at, 51, 0.98);
  valveBox(mass, at, 91, 1.38);
}

// The Church walk fans away from the Wood corner. Fit the last
// course of flags to the inside of that walk without paving over it.
export function woodFront(avenues, mass, shadows, { point, length }, walk, curbWalk) {
  const apron = (t, d) => point(29 - d, t);
  const [a, b] = apron(0, 0), [c, e] = apron(1, 0);
  const cut = (bank, offset) => {
    const [x, z] = bank.point(0, offset), [u, v] = bank.point(bank.length, offset);
    const dx = u - x, dz = v - z;
    const span = (c - a) * dz - (e - b) * dx;
    const reach = ((x - a) * dz - (z - b) * dx) / span;
    const skew = -((e - b) * dz + (c - a) * dx) / span;
    return { reach, skew };
  };
  const bank = edgeFrame(walk[1], walk[2]);
  const { reach, skew } = cut(bank, 1.2);
  const at = (t, d) => apron(t + t / reach * d * skew, d);
  avenues.landings.push({ at, width: 3.84, length: reach, files: 3 });

  // Continue the entrance axis across the verge. Cut each end of
  // the scored link against its own walk, leaving both runs intact.
  const near = cut(bank, -1.2), far = cut(edgeFrame(curbWalk[2], curbWalk[3]), 1.2);
  const link = (t, d) => apron(near.reach + t, d);
  avenues.downtown.push({ at: link, length: far.reach - near.reach, half: 1.2,
    turn: Math.atan2(b - e, c - a), startCut: near.skew, endCut: far.skew, promenade: true });
  const margin = (edge, d) => apron(edge.reach + edge.skew * d, d);
  const { grass, brick } = avenues;
  brick.shape([...curbWalk, walk[2], walk[1]]);
  grass.shape([walk[2], margin(near, 1.46), margin(far, 1.46), curbWalk[3], curbWalk[4], walk[3]]);
  grass.shape([margin(near, -1.46), walk[1], curbWalk[0], curbWalk[1], curbWalk[2], margin(far, -1.46)]);

  // Short thresholds under the two balcony stacks sit flush in the lawn.
  for (const centre of [7.45, 34.15]) {
    avenues.landings.push({ at: (t, d) => point(centre - d, t), width: 3.48, length: 1.94 });
  }

  // Keep a brick margin around the lawn and a paved fan at the doors.
  avenues.grass.shape([point(2, 0.45), point(25.75, 0.45), point(25.75, 2.2),
    point(26.68, 3.13), point(26.68, 8.56), point(19, 6.11), point(3, 1.66)]);
  avenues.grass.shape([point(32.25, 0.45), point(length - 1, 0.45), point(length - 1, 15),
    point(39, 12.36), point(31.32, 9.94), point(31.32, 3.13), point(32.25, 2.2)]);
  for (const [i, [t, d]] of [[18, 4.24], [35, 6.78], [43, 9.25]].entries()) {
    treeWell(avenues, mass, shadows, 13907530810 + i, point(t, d), 0.58, 0.72);
  }
}

// Joint the light concrete gutter pan on alternate curb joints.
// Clip individual pours against the inlet seats, including the mitres.
export function gutterPans(mass, bank, side, width, inlets, start = 0, trim = 0) {
  pourPans(mass, bank, side, width, inlets, start, trim);
}

// At the fork the two banks turn independently. Follow the actual
// curb mitres on the end pours, keeping the inlet cuts square.
export function forkPans(mass, a, b, side, inlets) {
  pourPans(mass, [a(0), b(0)], side, 0, inlets, 0, 0, [a, b]);
}

function pourPans(mass, bank, side, width, inlets, start, trim, mitres) {
  const { length, point } = edgeFrame(...bank);
  const pitch = length / Math.max(1, Math.round(length / 1.55));
  const [[x, z], [u, v]] = bank;
  const at = (t, d, inset) => {
    if (mitres && (t === 0 || t === length)) {
      const [px, pz] = mitres[t === 0 ? 0 : 1](d);
      return [px + inset * (u - x) / length, pz + inset * (v - z) / length];
    }
    return point(t + inset, side * (width / 2 + d));
  };
  const cuts = inlets.map(([a, b]) => ((a - x) * (u - x) + (b - z) * (v - z)) / length);
  const pour = (l, r) => {
    if (r - l < 0.08) return;
    const rim = d => {
      const ring = [at(l, -0.42 + d, d), at(r, -0.42 + d, -d), at(r, -d, -d), at(l, -d, d)];
      return side < 0 ? ring : ring.reverse();
    };
    mass.loft(rim(0.008), rim(0.016), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  };
  for (let t = start * pitch; t < length - trim * pitch; t += 2 * pitch) {
    const end = Math.min(length, t + 2 * pitch);
    const cut = cuts.find(k => k + 0.72 > t && k - 0.72 < end);
    if (cut === undefined) pour(t, end);
    else {
      pour(t, cut - 0.72);
      pour(cut + 0.72, end);
    }
  }
}

// Church between the drive and East Freemason. The west walk is
// farther from the road, with space for tree pits inside the verge.
// Across the street the trees sit behind the flags, short of the pond.
export function churchLink(avenues, mass, shadows, { id, pts, width }, westEnd, [lower, upper], plates) {
  const { grass, walks } = avenues;
  const { point, length } = edgeFrame(...pts);
  const lip = width / 2 + 0.31;
  grass.shape([point(10, -lip), point(74, -lip), point(74, -10.8),
    point(69, -13.6), point(15, -13.6), point(10, -11)]);
  grass.shape([point(10, lip), point(length + 8, lip), point(length + 8, 10.1),
    point(length + 3, 13.6), point(16, 13.6), point(10, 10.4)]);
  for (const [i, t] of [17, 32, 48, 64].entries()) {
    treeWell(avenues, mass, shadows, id * 10 + i, point(t, -5.17), 0.64, 0.72);
    treeWell(avenues, mass, shadows, id * 10 + i + 4, point(t + 6, 9.62), 0.81, 0.86);
  }
  valveBox(mass, point, 24, -5.18);
  valveBox(mass, point, 57, 4.78);

  // Only the west bank turns into Freemason. Use the same tangents
  // for the concrete and the dropped curbs. End the second return
  // before the diagonal footway and leave the junction unmarked.
  const near = [lower.start, [532.4, 161.94], westEnd];
  const far = [upper.start, [534.06, 169.28], [534.97, 173.32]];
  curbReturn(avenues, mass, ...near, { length: 3.96, plates });
  curbReturn(avenues, mass, ...far, { length: 5.55, plates });
  walks.shape([...near, point(74, -lip), point(74, -8.52), [521.53, 159.9], [522, 163.4]]);
  walks.shape([...far, [535.37, 176.8], [532.4, 179.8], [525.62, 178.04], [525, 170.55]]);

  // Widen the turf as the two sidewalks diverge from the carriageway.
  grass.shape([lower.end, lower.start, [522.1, 158.89], [502, 161.22]]);
  grass.shape([upper.end, upper.start, [526.02, 177.88], [506.65, 180.68]]);
}

// On the opposite bank the drive diverges from the sidewalk. Turn its
// curb in towards the walk at each end, stopping short of the two ramps.
export function postalVerge(avenues, mass, shadows, drive) {
  const { point, length } = edgeFrame(...drive.pts);
  const at = (t, d) => point(t, drive.width / 2 + d);
  const end = length - 2.52;
  const near = [at(1.14, 2.2), at(1.45, 1.14), at(1.7, 0.67), at(2.09, 0.31),
    at(2.56, 0.08), at(3.1, 0)];
  const far = [at(end - 2, 0), at(end - 1.23, 0.15), at(end - 0.59, 0.59),
    at(end - 0.15, 1.23), at(end, 2), at(end, 5.6)];
  const lip = [...near, ...far];
  banks(mass, avenues.borders, lip, 0, [1]);
  avenues.grass.shape([...lip, at(end - 0.27, 6.16), at(end - 4, 6.18), at(2.65, 2.71)]);
  // Trim the square corners of the lot back to the two curb arcs.
  avenues.crossingBed.shape([...near, at(3.1, -0.1), at(0, -0.1), at(0, 2.2)]);
  avenues.crossingBed.shape([...far, at(length, 5.6), at(length, -0.1), at(end - 2, -0.1)]);
  for (const [i, t] of [13, 29, 47].entries()) {
    treeWell(avenues, mass, shadows, drive.id + i, at(t, 1.39 + t * 0.03), 0.83, 0.93);
  }
}

// The walk steps back at Wood, leaving wide brick cheeks beside the
// two ramps. The short pans flow to a grate just before each crossing.
export function woodCorners(avenues, mass, shadows, drains, west, east) {
  const { brick, borders, crossingBed } = avenues;
  brick.shape([[483.4, -3.95], [488.21, -9.67], [490.16, -18.3],
    [493.73, -17.76], [495.82, -2.93]]);
  brick.shape([[488.3, 5.07], [497.4, 5.84], [499.4, 19.56], [494.09, 20.22]]);
  brick.shape([[516.78, 6.98], [525.52, 7.74], [525.33, 18.2], [518.22, 18.93]]);
  const turn = (a, tip, b) => curbReturn(avenues, mass, a, tip, b);
  const flats = [[497.97, 10.05], [498.65, 14.69]];
  turn([494.36, -3.004], [495.95, -2.86], west.end);
  turn(east.end, [516.46, -0.46], [521.15, -0.065]);
  turn([493.64, 5.46], [497.37, 5.77], flats[0]);
  turn([517.46, 11.88], [516.73, 6.94], [521.39, 7.34]);
  banks(mass, borders, flats, 0, [-1]);
  // Stay at grade on the narrow side where the walk meets the sill.
  banks(mass, borders, [[524.49, 0.17], [525.46, 0.22]], 0, [1], false);
  const channel = (a, b, side) => {
    const { length, point } = edgeFrame(a, b);
    const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
    const drain = [...point(length * 0.59, -side * 0.47), turn];
    inletSeat(drain, crossingBed, mass, shadows);
    drains.push(drain);
    gutterPans(mass, [a, b], side, 0, [drain]);
    return point;
  };
  const corner = channel(west.start, west.end, -1);
  channel(east.start, east.end, 1);
  channel(flats[0], flats[1], -1);
  valveBox(mass, corner, 5.72, -2.16);
}
