import { IcosahedronGeometry } from 'three';
import { edgeFrame } from '../landmarks/Frontage.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { circle } from '../landmarks/MemorialDome.js';
import { STREET } from '../landmarks/Podium.js';
import { FRONTAGE } from '../materials.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { curbReturn, eastGutter, woodCrossings } from './EastCorners.js';
import { inletApron } from './BoulevardFrontage.js';
import { banks } from './WalkRuns.js';
import { seat } from './DukeWalk.js';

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
  return ring;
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

// The nursery stakes straddle the trunk along the street, leaving
// the narrow side of the well clear of both the curb and the flags.
export function sapling(avenues, mass, paving, shadows, at, id, t, d, size, radius) {
  const ring = treeWell(avenues, paving, shadows, id, at(t, d), size, radius);
  paving.loft(ring(radius - 0.06), ring(radius * 0.59), 0.022, 0.039, FRONTAGE.masonry[2], { cap: true });
  const timber = (l, r, width, base, top, tone) => mass.block([
    at(l, d - width), at(r, d - width), at(r, d + width), at(l, d + width),
  ], { base, top, tone, edges: false, soffit: true });
  const spread = radius * 0.69;
  for (const u of [t - spread, t + spread]) timber(u - 0.028, u + 0.028, 0.028, 0, 1.41, FRONTAGE.masonry[2]);
  timber(t - spread - 0.034, t + spread + 0.034, 0.034, 1.2, 1.25, FRONTAGE.tires);
}

// The opal street lights in the Reunion exterior photographs have a
// narrow neck and a flared iron shoe. Keep the footing inside the turf.
function woodLantern(mass, at) {
  const { tires, paint, precast } = FRONTAGE;
  const profile = [
    [0.24, 0], [0.23, 0.08, precast], [0.18, 0.09], [0.17, 0.24],
    [0.12, 0.31], [0.12, 0.46], [0.072, 0.55], [0.057, 3.67],
    [0.15, 3.81], [0.15, 3.88], [0.11, 3.91],
    [0.19, 4.05, paint[0]], [0.18, 4.21, paint[0]], [0.07, 4.32, paint[0]],
    [0.055, 4.36], [0.015, 4.43],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1], [radius, top, tone = tires] = profile[i];
    mass.loft(circle(at, r, 10), circle(at, radius, 10), y, top, tone, { cap: i === profile.length - 1 });
  }
}

// Wood Street at Reunion (Virginia Housing, Sykes study, p. 87).
// The curb diverges slightly from the flags. Fit the inlets against
// its road face and centre the small mulch rings in the grass strip.
export function reunionVerge(avenues, { mass, shadows, drains }, { front, bank, nearCut }) {
  const { at } = front;
  for (const [i, t] of [13.5, 29.8, 40.5].entries()) {
    sapling(avenues, mass, mass, shadows, at, 13248134960 + i, t, 1.8, 0.42, 0.49);
  }
  // The lawn widens toward the inner wing, clear of the service bend.
  for (const [i, site] of [[376.9, 35.8], [382.5, 42.6]].entries()) {
    treeWell(avenues, mass, shadows, 13248134940 + i, site, 0.67, 0.88);
  }
  for (const t of [6.5, 21.3, 44.8]) woodLantern(mass, at(t, 1.81));
  valveBox(mass, at, 34.4, 1.79);

  for (const t of [16.7, 24.82, 42.8]) woodLantern(mass, bank.point(t, -6.43));

  // The Wood curbs in KindredStreet are centred on their guides.
  // Measure the pans from the road face of each curb.
  for (const [a, b, side, lip = 0.16] of [
    [bank.point(0), nearCut(-2), 1, 0.15],
    [nearCut(2), bank.point(bank.length), 1, 0.15],
    [[322.74, 22.84], [358, 12.65], -1], [[358, 12.65], [364.5, 10.8], -1],
    [[333.9, 11.15], [362, 3.14], 1], [[362, 3.14], [378, -1.34], 1],
    // Follow the outside of Posey to each side of the service opening.
    [[383.3, 21.86], [394.02, 35.2], 1], [[394.02, 35.2], [396.95, 40.03], 1],
    [[401.3, 48.56], [407.68, 58.1], 1], [[407.68, 58.1], [410.48, 66.15], 1],
    [[410.48, 66.15], [415.11, 78.68], 1],
  ]) {
    const { point, length } = edgeFrame(a, b);
    const edge = [point(0, -side * lip), point(length, -side * lip)];
    const inlets = [];
    eastGutter(avenues, mass, shadows, inlets, ...edge, side, 0);
    gutterPans(mass, edge, side, 0, inlets);
    for (const [x, z, turn] of inlets) inletApron(mass, [x, z, side > 0 ? turn : turn + Math.PI]);
    drains.push(...inlets);
  }
}

// The service court photograph (Virginia Housing, Kindred study,
// p. 143) shows small staked trees in the lawn, low foundation
// planting and yellow guards at the gate. Set the posts inside the
// reveal to leave the side walk and the full driving lane open.
export function poseyVerge(avenues, { mass, shrubs, shadows }, point, front, garden) {
  const { bronze, masonry, theatreBlock, tires } = FRONTAGE;
  for (const t of [44.46, 49.99]) {
    const site = point(t, -0.55);
    const ring = r => circle(site, r, 10);
    mass.loft(ring(0.17), ring(0.15), 0, 0.075, tires, { cap: true });
    mass.loft(ring(0.097), ring(0.097), 0.075, 1.04, theatreBlock);
    mass.loft(ring(0.097), ring(0.064), 1.04, 1.08, theatreBlock, { cap: true });
    shadows.disc(site[0], STREET, site[1], 0.15, 0.42, 0.55);
  }

  // Let the beds stop short of each doorway as the grass narrows
  // between the porch bays and the transit walk.
  for (const [at, a, b] of [
    [garden, 3.68, 8.98], [point, 11.98, 22.88], [point, 27.41, 34.1], [point, 39.79, 43.12],
  ]) {
    const bed = [at(a, 0.34), at(b, 0.34), at(b, 1.18),
      at(b - 0.38, 1.56), at(a + 0.38, 1.56), at(a, 1.18)];
    mass.block(bed, { top: 0.024, tone: bronze, roof: masonry[2], edges: false });
    const count = Math.round((b - a - 0.32) / 0.82);
    for (let i = 0; i < count; i++) {
      const [x, z] = at(a + (i + 0.5) * (b - a) / count, 0.99 + 0.08 * Math.sin(2 * i));
      const h = 0.29 + 0.06 * Math.sin(i * 1.7);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.43, h, 0.41), x, STREET + h * 0.68, z, i);
      shadows.disc(x, STREET, z, 0.31, 0.46, 0.52);
    }
  }
  const sites = [
    [front.point, 10.12, 2.96], [front.point, 23.88, 5.64],
    [point, 41.35, 4.26], [point, 30.44, 4.14], [point, 17.8, 2.83],
  ];
  for (const [i, [at, t, d]] of sites.entries()) {
    sapling(avenues, mass, mass, shadows, at, 13248134980 + i, t, d, 0.43, 0.64);
  }
}

// At the red corner tower the walk turns inland before the crossing.
// The Church Street photographs show turf either side of a mulched
// strip, with low planting along its back edge and a staked sapling.
function cornerVerge(avenues, mass, paving, shrubs, shadows, at) {
  const { grass, walks } = avenues;
  grass.shape([at(-5.12, 0.29), at(25.6, 0.29), at(25.6, 1.84),
    at(0.04, 3.46), at(-2.97, 6.61), at(-3.63, 6.61)]);
  // Continue the pale concrete from the corner walk up to the glazing.
  // Let the lawn widen again behind the long straight run of flags.
  walks.shape([at(-4.86, 8.44), at(0.1, 4.12), at(7.96, 3.68),
    at(9.84, 6.33), at(9.84, 8.68), at(3.05, 8.68), at(-2.23, 10.55)]);
  grass.shape([at(7.94, 3.76), at(26.2, 2.61), at(26.2, 8.5),
    at(9.84, 8.65), at(9.84, 6.33)]);

  const bed = [at(-1.04, 0.54), at(6.93, 0.54), at(7.36, 0.87), at(7.36, 2.52),
    at(6.9, 2.79), at(-0.75, 3.26), at(-1.04, 2.91)];
  paving.block(bed, { top: 0.016, tone: FRONTAGE.bronze, roof: FRONTAGE.masonry[2], edges: false });
  for (let i = 0; i < 9; i++) {
    const t = -0.54 + i * 0.736;
    const [x, z] = at(t, 2.82 - t * 0.064 + 0.058 * Math.sin(i * 2.4));
    const h = 0.23 + 0.046 * Math.sin(i * 3.8);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.34, h, 0.32), x, STREET + h * 0.66, z, i);
    shadows.disc(x, STREET, z, 0.24, 0.53, 0.64);
  }
  sapling(avenues, mass, paving, shadows, at, 1324828291, 6.3, 1.62, 0.32, 0.58);
  sapling(avenues, mass, paving, shadows, at, 1324828292, 19.24, 1.16, 0.37, 0.51);
  valveBox(paving, at, 11.4, 0.94);
}

// The Lincoln corner has a shallow crescent of turf between its two
// ramps. The curb inlet has a concrete bridge with an iron lid above
// the slot. The gutter follows the same chords, even at the opening.
function lincolnLip({ grass, crossingBed }, paving) {
  const arc = [[507.81, -242.49], [509.08, -242.48], [510.26, -242.41],
    [511.62, -242.26], [512.81, -242.03], [513.76, -241.75], [514.52, -241.38]];
  grass.shape([...arc, [514.42, -240.98], [507.61, -240.98]]);
  crossingBed.shape([...arc, [515.39, -241.05], [516, -243.39], [507.43, -243.39]]);
  const banksAtLip = [];
  banks(paving, banksAtLip, arc, 0, [-1], false);
  const { stations } = banksAtLip[0];
  sidewalkCurb(paving, stations.slice(0, 3), 0.26, true, false);
  sidewalkCurb(paving, stations.slice(3), 0.26, false, true);
  for (let i = 1; i < stations.length; i++) forkPans(paving, stations[i - 1], stations[i], -1, []);
  const a = stations[2], b = stations[3];
  const cover = [a(0), b(0), b(1.04), a(1.04)];
  paving.block([a(0.07), b(0.07), b(1.04), a(1.04)], { top: 0.084, tone: FRONTAGE.tires, edges: false });
  paving.block(cover, { base: 0.084, top: 0.133, tone: FRONTAGE.cornice, edges: false, soffit: true });
  const { point, length } = edgeFrame(arc[2], arc[3]);
  const rim = r => Array.from({ length: 16 }, (_, i) => {
    const angle = i * Math.PI / 8;
    return point(length / 2 + r * Math.cos(angle), -0.54 - r * Math.sin(angle));
  });
  paving.loft(rim(0.32), rim(0.31), 0.133, 0.143, FRONTAGE.tires, { cap: true });
  paving.loft(rim(0.284), rim(0.28), 0.143, 0.152, FRONTAGE.bronze, { cap: true });
}

// The west walk drifts away from the curb towards Bute. Carry the grass
// under the scored flags and widen the planting cuts with the verge.
// Stations are measured from the start of the existing curb run.
export function churchFront(avenues, { mass, paving, shrubs, shadows, drains }, bank, width) {
  const { point } = edgeFrame(...bank);
  const at = (t, d) => point(t, -width / 2 - d);
  // Meet the Bute landing on its actual skew. Extend the straight
  // bank to the new dropped end without moving the four grates.
  const start = point(-5.18);
  banks(paving, avenues.borders, [start, ...bank], width, [-1], false);
  const curb = avenues.borders.at(-1);
  const bute = avenues.landings.find(l => l.crossing === 1272227377);
  const toe = d => bute.at(bute.length - d, bute.width / 2 + 0.08);
  curb.stations.push(toe);
  curb.width = 0.31;
  sidewalkCurb(paving, curb.stations, curb.width);
  forkPans(paving, curb.stations.at(-2), toe, -1, []);
  const first = drains.length;
  eastGutter(avenues, paving, shadows, drains, bank[0], bank[1], -1, width);
  const inlets = drains.slice(first);
  gutterPans(paving, [start, bank[0]], -1, width, []);
  gutterPans(paving, bank, -1, width, inlets);
  for (const [x, z, turn] of inlets) inletApron(paving, [x, z, turn + Math.PI]);
  lincolnLip(avenues, paving);
  cornerVerge(avenues, mass, paving, shrubs, shadows, at);
  avenues.grass.shape([at(23, 0.29), at(25, 1.76), at(25, 8.55),
    at(107, 8.29), at(107, 2.65), at(109, 0.29)]);
  for (const [i, station] of [45, 57, 71, 86, 100].entries()) {
    const radius = 0.32 + i * 0.065;
    sapling(avenues, mass, paving, shadows, at, 1324744815 + i, station, 0.85 + i * 0.12, 0.44, radius);
  }

  valveBox(paving, at, 51, 0.98);
  valveBox(paving, at, 91, 1.38);
}

// The Bute end of the flats has the same pale through walk, low
// foundation planting and young trees as the Church exterior photos.
// Leave the brick exposed at the driveway and under both ramp flares.
export function buteVerge(avenues, { mass, paving, shadows }, north, south, block) {
  const { grass } = avenues;
  const { point: at } = edgeFrame(north[7], north[8]);
  const wall = edgeFrame(block[0], block[1]);
  grass.shape([wall.point(0.42, 0.04), wall.point(wall.length, 0.04),
    at(-4.02, 3.91), at(-4.02, 1.76), at(-3.45, 1.19),
    at(24.62, 1.18), at(26.22, 1.28), at(26.56, 1.66)]);
  // Widen the turf along the skew approach, stopping short of the
  // diagonal warning panel and the dropped stones at the other end.
  grass.shape([at(-8.01, -3.78), at(19.37, -3.69), at(20.11, -3.37),
    at(20.76, -1.64), at(20.42, -1.18), at(0, -1.18),
    at(-6.2, -2.17), at(-7.55, -2.19), at(-8.01, -2.63)]);
  for (const [i, t] of [-4.32, 5.21, 14.77].entries()) {
    sapling(avenues, mass, paving, shadows, at, 13247448150 + i, t, i ? -2.47 : -2.85, [0.36, 0.44, 0.38][i], 0.64);
  }
  valveBox(paving, at, 18.32, -2.21);

  // The south walk runs the other way. Its trees sit opposite the
  // gaps in the nearer row, clear of the parish drive and crossing.
  const far = edgeFrame(south[8], south[9]);
  for (const [i, t] of [-4.12, 5.97, 16.55].entries()) {
    sapling(avenues, mass, paving, shadows, far.point, 13247448000 + i, t, -2.24, [0.4, 0.36, 0.44][i], 0.54);
  }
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
  grass.shape([lower.stations[1](0), lower.start, [522.1, 158.89], [502, 161.22]]);
  grass.shape([upper.stations[1](0), upper.start, [526.02, 177.88], [506.65, 180.68]]);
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

// On Wood, leave the lip flush where the retained footway runs
// against the asphalt. Stand the curb up only after the walk diverges.
// Both gutter pours follow the same mitre at the west end of the block.
function woodBanks(avenues, { mass, paving, shadows, drains }, { pts, width }, shops) {
  const { borders } = avenues;
  const ends = [];
  for (const side of [-1, 1]) {
    const bank = [];
    banks(mass, bank, [[430, -4.07], pts[7], [494, 1.23]], width, [side], false);
    const [start, bend, end] = bank[0].stations;
    const { point } = edgeFrame(bend(0), end(0));
    const rise = d => point(side < 0 ? 18.2 : 52.8, side * d);
    borders.push({ stations: [start, bend, rise], width: 0 });
    sidewalkCurb(mass, [rise, end], 0.31, true, false);
    borders.push({ stations: [rise, end], width: 0.31 });
    ends.push(end);

    const first = drains.length;
    eastGutter(avenues, paving, shadows, drains, bend(0), end(0), side, 0);
    const inlets = drains.slice(first);
    // Batch the short western pour with the adjoining street curbs.
    // Only the run east of the bend belongs to the crossing.
    forkPans(mass, start, bend, side, []);
    forkPans(paving, bend, end, side, inlets);
    for (const [x, z, turn] of inlets) inletApron(paving, [x, z, side > 0 ? turn : turn + Math.PI]);
  }

  // The wider shop apron has three pockets between the door walks.
  // Keep the tree stakes parallel with the long run of flags.
  const [start, end] = shops.slice(-2);
  const walk = edgeFrame(start, end), turn = Math.atan2(start[1] - end[1], end[0] - start[0]);
  const at = (t, d) => walk.point(t, -d);
  for (const [i, t] of [2.28, 13.62, 26.08].entries()) {
    sapling(avenues, mass, paving, shadows, at, 4006962460 + i, t, -2.32, 0.41, 0.63);

    // Follow the twelve sides of the mulch ring with jointed stone.
    const centre = at(t, -2.32);
    const inner = circle(centre, 0.64, 12), outer = circle(centre, 0.87, 12);
    for (let j = 0; j < inner.length; j++) {
      const next = (j + 1) % inner.length;
      const a = edgeFrame(outer[j], outer[next]), b = edgeFrame(inner[j], inner[next]);
      const stone = d => [a.point(d, -d), a.point(a.length - d, -d),
        b.point(b.length - d, d), b.point(d, d)];
      paving.loft(stone(0), stone(0.012), 0, 0.032, FRONTAGE.precast, { cap: true });
    }
  }
  // Seat the two wider pockets beside the trees. Keep the benches
  // back from the walking line and the lamps off the door aprons.
  for (const t of [15.97, 23.8]) {
    avenues.landings.push({ width: 2.62, length: 2.04, at: (s, d) => walk.point(t - d, 0.99 + s) });
    seat(mass, walk.point, t, 2.48);
    const [x, z] = walk.point(t, 2.48);
    shadows.pad(x, STREET, z, 1.88, 0.64, turn, 0.28, 0.55);
  }
  for (const t of [10.98, 21.99, 34.82]) woodLantern(mass, walk.point(t, 1.79));
  valveBox(paving, at, 9.86, -1.68);
  valveBox(paving, at, 29.15, -1.68);
  return ends;
}

// Project each end of the gutter from the actual road cut. A refuge
// has two cuts. The short north approach shares its tactile panel
// with the through walk, so it only needs a flush sill at the lip.
function woodChannels(avenues, { paving, shadows, drains }, chapelBanks) {
  const lips = {};
  for (const { id, run, first, last, width } of avenues.eastRamps) {
    if (!woodCrossings.has(id)) continue;
    const sill = (a, b) => {
      const { point } = edgeFrame(a, b);
      const edge = side => d => point(d, side * width / 2);
      forkPans(paving, edge(1), edge(-1), 1, []);
      if (id !== 1478676479) return;
      const side = last ? 1 : -1;
      const near = edge(side), far = edge(-side);
      if (last) gutterPans(paving, [near(0), far(0)], -1, 0, []);
      lips[last ? 'lot' : 'chapel'] = { near, far };
    };
    if (!first) sill(run[0], run[1]);
    if (!last) sill(run[1], run[0]);
  }

  // Carry the same mitres along both banks to the service cut. Seat
  // the gratings in the long middle pours, off the crossing.
  for (const side of [-1, 1]) {
    const north = side > 0;
    const { far } = north ? lips.lot : lips.chapel;
    const { stations } = chapelBanks[north ? 1 : 0];
    const run = [far, ...stations];
    avenues.crossingBed.shape([...run.map(at => at(0)), ...run.map(at => at(-0.86)).reverse()]);
    const a = stations[1](0), b = stations[2](0);
    const { point, length } = edgeFrame(a, b);
    const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
    const drain = [...point(length * 0.58, -side * 0.47), turn];
    inletSeat(drain, avenues.crossingBed, paving, shadows);
    inletApron(paving, [drain[0], drain[1], north ? turn : turn + Math.PI]);
    drains.push(drain);
    for (let i = 1; i < run.length; i++) {
      forkPans(paving, run[i - 1], run[i], side, run[i] === stations[2] ? [drain] : []);
    }
  }
  return lips;
}

// Four files of flags spread from the chapel walk to the brick
// course around the return. Use the ramp heels for the inside cut.
function chapelFan({ landings }, rim, church, wood) {
  const inside = edgeFrame(church.at(0, -church.width / 2), wood.at(0, wood.width / 2));
  const border = rim.map(at => at(0.53)), steps = border.length - 1;
  const width = inside.length, length = edgeFrame(inside.point(width / 2), border[steps / 2]).length;
  landings.push({ length, width, files: 4, at(t, d) {
    const f = 0.5 - d / width;
    const i = Math.min(steps - 1, Math.floor(steps * f));
    const a = border[i], b = border[i + 1];
    return inside.point(width * f).map((x, k) =>
      x + (a[k] + (b[k] - a[k]) * (steps * f - i) - x) * t / length);
  } });
}

// The verge follows the slant of the parking lot behind the north
// walk. Keep a gap between the young trees and the crossing sightline.
// The smaller pits on the brick side fit between the bend and the curb.
function woodPits(avenues, { mass, paving, shadows }) {
  avenues.grass.shape([[517.48, -13.45], [539.4, -5.4], [539.1, -0.69],
    [523, -2.54], [520.3, -2.62], [518.73, -4.98], [518.07, -7.53]]);
  const sites = [[492.25, -8.52], [496.27, 11.79], [519.49, -9.34],
    [522.37, -6.31], [529.04, -4.53], [535.89, -2.49]];
  for (const [i, site] of sites.entries()) {
    const along = i < 3 ? [0.14, 1] : [1, 0.12];
    const { point } = edgeFrame(site, [site[0] + along[0], site[1] + along[1]]);
    sapling(avenues, mass, paving, shadows, point, 14786764790 + i, 0, 0, i < 2 ? 0.42 : 0.54, 0.64);
  }
}

export function woodCorners(avenues, surfaces, west, east, street, shops, { chapelBanks, churchRamp, woodRamp }) {
  const { mass, paving, shadows, drains } = surfaces;
  const [south, north] = woodBanks(avenues, surfaces, street, shops);
  const { brick, borders, crossingBed } = avenues;
  brick.shape([[483.4, -3.95], [488.21, -9.67], [490.16, -18.3],
    [493.73, -17.76], [495.82, -2.93]]);
  brick.shape([[488.3, 5.07], [497.4, 5.84], [499.4, 19.56], [494.09, 20.22]]);
  brick.shape([[516.78, 6.98], [525.52, 7.74], [525.33, 18.2], [518.22, 18.93]]);
  woodPits(avenues, surfaces);
  const { chapel, lot } = woodChannels(avenues, surfaces, chapelBanks);
  const turn = (start, tip, end, side, options) => {
    curbReturn(avenues, mass, start(0), tip, end(0), options);
    const { stations } = borders.at(-1);
    stations[0] = start;
    stations[stations.length - 1] = end;
    for (let i = 1; i < stations.length; i++) {
      forkPans(paving, stations[i - 1], stations[i], side, []);
    }
    return stations;
  };
  const flats = [[497.97, 10.05], [498.65, 14.69]];
  banks(mass, borders, flats, 0, [-1]);
  const flatStart = borders.at(-1).stations[0];
  turn(north, [495.95, -2.86], west.stations.at(-1), 1);
  turn(east.stations.at(-1), [516.46, -0.46], lot.near, 1, { flush: true });
  turn(south, [497.37, 5.77], flatStart, -1);
  // Keep the stone toes short of both splayed approaches. The last
  // few centimetres on either side belong to the flush channel.
  const flank = (ramp, side, gap) => d => ramp.at(ramp.length - d, side * (ramp.width / 2 + gap));
  const start = flank(churchRamp, -1, 0.22), end = flank(woodRamp, 1, 0.22);
  forkPans(paving, flank(churchRamp, -1, 0), start, -1, []);
  const rim = turn(start, [516.73, 6.94], end, -1);
  forkPans(paving, end, chapel.near, -1, []);
  chapelFan(avenues, rim, churchRamp, woodRamp);
  // Stay at grade on the narrow side where the walk meets the sill.
  borders.push({ stations: [lot.far, chapelBanks[1].stations[0]], width: 0 });
  const channel = (a, b, side, start = a, end = b) => {
    const { length, point } = edgeFrame(a, b);
    const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
    const drain = [...point(length * 0.59, -side * 0.47), turn];
    inletSeat(drain, crossingBed, mass, shadows);
    drains.push(drain);
    inletApron(paving, [drain[0], drain[1], side > 0 ? turn : turn + Math.PI]);
    gutterPans(paving, [start, end], side, 0, [drain]);
    return point;
  };
  // End the three pans on the ramp lips, leaving the whole warning
  // panel and the flush stone band clear across each crossing.
  const lip = (id, point) => {
    const distance = ([x, z]) => Math.hypot(x - point[0], z - point[1]);
    return avenues.landings.filter(l => l.crossing === id)
      .flatMap(l => [l.at(l.length, -l.width / 2), l.at(l.length, l.width / 2)])
      .reduce((a, b) => distance(a) < distance(b) ? a : b);
  };
  const corner = channel(west.start, west.end, -1, lip(1478676478, west.start));
  channel(east.start, east.end, 1, lip(1478676478, east.start));
  channel(flats[0], flats[1], -1, flats[0], lip(1478676480, flats[1]));
  valveBox(mass, corner, 5.72, -2.16);
}

// Mariner and Fenchurch (Virginia Housing, Kindred study, pp. 22–24).
// Leave a brick margin around the shop walk. The outside strip follows
// the surveyed parking edge, with the path to the bays between trees.
export function marinerVerge(avenues, { mass, paving, shadows }, arc, lot) {
  const { grass } = avenues;
  grass.shape([[411.34, 333.31], ...arc.slice(1), [436.37, 335.62],
    [431.42, 334.28], [429.02, 334.18], [414.12, 332.45], [412.35, 332.53]]);
  grass.shape([[435.01, 312.9], [435.38, 312.32], [436.02, 312.15],
    [442.75, 312.5], [441.74, 319.01], [441.32, 319.77], [440.59, 319.9],
    [435.54, 319.31], [434.43, 318.86], [434.25, 318.16]]);
  grass.shape([[434.28, 322.76], [440.14, 323.42], [440.72, 323.81],
    [440.79, 324.52], [438.09, 334.34], [432.59, 332.97], [432.03, 332.25],
    [433.08, 323.65], [433.46, 322.98]]);
  grass.shape([[451.21, 311.81], [450.92, 314.02], lot[8], lot[9], lot[10],
    [441.38, 368], [459.2, 337.4], [464.9, 321.6], [467.64, 312.56]]);
  const plant = (a, b, id, sites) => {
    const { point } = edgeFrame(a, b);
    for (const [i, [t, d, size]] of sites.entries()) {
      sapling(avenues, mass, paving, shadows, point, id + i, t, d, size, 0.81);
    }
  };
  plant([414, 337], [434, 339.4], 4076022480, [[1.2, 0, 0.75], [8, -8, 0.94], [17.8, -1.5, 0.82]]);
  plant([439, 315], [436, 332], 4076022483, [[0.8, 0, 0.61], [13.35, 0, 0.67]]);
  plant(lot[8], lot[9], 4076022490, [[2.6, 3, 0.72], [15.6, 3.2, 0.88], [24.8, 3.4, 0.76]]);
  plant(lot[9], lot[10], 4076022493, [[9.8, 3.35, 0.89], [21.5, 3.49, 0.74]]);
}

// East Freemason bends away from the sidewalk. Follow the changing
// width of the lawn, keeping each tree back from the curb.
export function fenchurchVerge(avenues, { mass, paving, shadows }, stations, walk, fen) {
  const { grass } = avenues;
  grass.shape([...stations.slice(1).map(at => at(0.28)), ...walk.slice(1, 7).reverse()]);
  for (const [i, [leg, t]] of [[1, 6], [2, 12], [3, 13], [4, 8], [4, 21], [5, 13]].entries()) {
    const { point } = edgeFrame(walk[leg], walk[leg + 1]);
    sapling(avenues, mass, paving, shadows, point, 13248307010 + i, t, -3.42, 0.71, 0.78);
  }
  // The open bank follows Fenchurch up to the Mariner approach.
  grass.shape([walk[2], walk[1], [504.45, 182.53], [503.54, 184.13],
    [498.52, 240.9], [490.31, 285.61], [488.26, 287.54], [478.41, 286.6]]);
  const bank = edgeFrame(fen.pts[0], fen.pts[1]);
  for (const [i, t] of [5, 21, 38, 55, 74, 87].entries()) {
    treeWell(avenues, paving, shadows, 206023900 + i, bank.point(t + 4, fen.width / 2 + 4.6), 0.89, 0.92);
  }
}

// The Fenchurch footway opens into lawn at the street end. Set the
// bench back on its own flags, opposite the light. Repeat the iron
// lanterns between the staggered tree wells, away from the aisles.
export function fenchurchGarden({ landings }, { mass, shadows }, [entry, east, west]) {
  const { point } = entry;
  const t = 5.82;
  landings.push({ length: 2.04, width: 3.2, files: 3, at: (s, d) => point(t - d, 1.2 + s) });
  seat(mass, point, t, 2.55);
  const [x, z] = point(t, 2.55), [a, b] = point(t + 1, 2.55);
  shadows.pad(x, STREET, z, 1.88, 0.64, Math.atan2(z - b, a - x), 0.28, 0.55);
  woodLantern(mass, point(5.24, -2.28));
  woodLantern(mass, east.point(east.length / 2 - 2.24, 2.24));
  woodLantern(mass, west.point(west.length / 2 + 2.24, -2.24));
}

// Mariner Street, Virginia Housing Kindred study p. 22. The concrete
// flags sit between the open lawn and a narrow planting strip. Keep
// the trees and iron footings clear of the two crossing landings.
export function marinerBanks(avenues, { mass, paving, shadows }, north, south, lane, corner) {
  const { grass } = avenues;
  const bank = edgeFrame(north[0], north.at(-1));
  const at = bank.point;
  grass.shape([...corner, ...north, at(bank.length, 14), at(bank.length - 3, 17),
    [489, 282], [481.4, 284.8]]);
  for (const [i, t] of [6.8, 19.5, 33.2].entries()) {
    sapling(avenues, mass, paving, shadows, at, 206015600 + i, t, 1.22, 0.58, 0.64);
  }
  for (const [i, t] of [2, 13, 27, 39].entries()) {
    treeWell(avenues, paving, shadows, 206015610 + i, at(t, 10 + i % 2 * 2), 0.91, 0.95);
  }
  woodLantern(mass, at(11.4, 1.14));
  woodLantern(mass, at(38.5, 1.17));
  valveBox(paving, at, 25, 1.15);

  // Behind the dropped driveway the service lane curves away from
  // the walk. Set the two banks out from the surveyed lane centre.
  const axis = edgeFrame(lane.pts[2], lane.pts[1]);
  const edge = (side, t) => axis.point(t, side * lane.width / 2);
  const [west, east] = south;
  grass.shape([...west, edge(-1, 17), [493, 330], [480, 320]]);
  grass.shape([...east, [519, 331], edge(1, 17)]);
  for (const [i, [t, d]] of [[6, -7.1], [13, -6.9], [7, 7.4], [13, 6.82]].entries()) {
    treeWell(avenues, paving, shadows, 15818417280 + i, axis.point(t, d), 0.83, 0.86);
  }
  woodLantern(mass, axis.point(5.2, -3.75));
  valveBox(paving, axis.point, 5.4, 3.5);
}

// Keep the curb, brick course and gutter joints on a single set of
// mitres. Omit the gutter alongside a level refuge walk.
function drainedBank(avenues, { paving, shadows, drains }, rim, side, refuge) {
  banks(paving, avenues.borders, rim, 0, [side]);
  const { stations } = avenues.borders.at(-1);
  for (let i = 1; i < stations.length; i++) {
    if (rim[i - 1] === refuge) continue;
    const a = stations[i - 1], b = stations[i], first = drains.length;
    eastGutter(avenues, paving, shadows, drains, a(0), b(0), side, 0);
    const inlets = drains.slice(first);
    forkPans(paving, a, b, side, inlets);
    for (const [x, z, turn] of inlets) inletApron(paving, [x, z, side > 0 ? turn : turn + Math.PI]);
  }
}

// Turn the two Lincoln banks into Brambleton. The terrace side has
// room for a grass shoulder, the tight bend opposite stays paved.
export function lincolnBanks(avenues, parts, ramp, opposite, rowEnd, bendEnd) {
  const { grass, crossingBed, brick } = avenues;
  const terrace = [ramp.at(ramp.length, -ramp.width / 2 - 0.45), [450.98, -262.64],
    [450.29, -261.88], [448.12, -261.27], [428, -257.63], [426.3, -257.54], [424.6, -257.82], rowEnd];
  const bend = [opposite, [451.93, -236.8], [451.56, -238.24], [450.62, -239.58],
    [449.06, -240.36], [447.4, -240.52], [430.4, -237.85], bendEnd];
  grass.shape([...terrace, [421.8, -259.6], [445.1, -264.6]]);
  brick.shape([...bend, [427.68, -235.38], [448.6, -237.46], [450.25, -234.15]]);
  crossingBed.shape([...terrace, [422, -254.8], [452, -260.4], [452, -263.32]]);
  crossingBed.shape([...bend, [427.65, -239.1], [452.02, -242.42]]);
  drainedBank(avenues, parts, terrace, 1);
  drainedBank(avenues, parts, bend, -1);
  // A narrow turf strip separates the footway from the forecourt.
  // Follow the back of the flags and wrap the existing mature tree.
  const lawn = [[444.28, -235.55], [443.84, -233.18], [443.51, -232.72], [442.96, -232.47],
    [430.14, -230.94], [429.61, -231.09], [429.28, -231.46], [429.12, -233.88]];
  grass.shape([...lawn, [442.14, -235.53]]);
  banks(parts.paving, [], lawn, 0, [-1]);
  woodLantern(parts.mass, [446.1, -262.75]);
  woodLantern(parts.mass, [435, -233.7]);
}

// The two Church carriageways change bearing independently. Follow
// their inside offsets all the way around each Bute landing, including
// the short straight between the two flared tactile aprons.
export function churchIslands(avenues, parts, roads, bank, postal, westArc, eastArc) {
  const inside = (pts, id) => {
    const edges = [];
    banks(parts.paving, edges, pts, roads.get(id).width, [1], false);
    return edges[0].stations.map(at => at(0));
  };
  const turn = (id, side, left, right, before, after) => {
    const ramp = avenues.eastRamps.find(r => r.id === id && !r.first && !r.last);
    const { point, length } = edgeFrame(...ramp.run);
    const d = side * (ramp.width / 2 + 0.06);
    const a = point(0.94, d), b = point(length - 0.94, d);
    const rim = [...left, ...before, a, b, ...after, ...right];
    drainedBank(avenues, parts, rim, side, a);
  };
  const west = inside(bank, 20604983);
  turn(1272227377, 1, west, inside(postal, 20604942),
    [[494.48, -122.22], [494.54, -121.69]], [[501.83, -121.03], [502.48, -121.81]]);
  turn(1478676477, -1, inside(westArc, 20604983).reverse(), inside(eastArc, 20604942).reverse(),
    [[489.68, -97.15], [490, -97.86]], [[498.37, -97.87]]);
  return west[0];
}

// The works walk diverges from East Brambleton. Keep the tight Lincoln
// end paved and open a grass verge only where it clears the flags.
export function brambletonVerge(avenues, { mass, paving, shadows, drains, plates }, roads, walk, lincoln) {
  const { borders, grass, brick, landings, eastPaint, eastRamps } = avenues;
  const { pts, width } = roads.get(1055331187);
  const road = edgeFrame(pts[2], pts[1]);
  const kerb = t => road.point(t, width / 2);
  const [, church] = landings.filter(l => l.crossing === 1272227374);
  const lip = (ramp, side, gap = 0) => ramp.at(ramp.length, side * (ramp.width / 2 + gap));
  const bank = [lip(lincoln, 1, 0.4), lincoln.at(0, lincoln.width / 2 + 0.4),
    kerb(10), kerb(road.length - 2), lip(church, -1, 0.14)];
  drainedBank(avenues, { paving, shadows, drains }, bank, 1);

  // Interpolate between the brick margins, so the planting line follows
  // the widening strip instead of either of the two street bearings.
  const inner = t => walk.at(t, -walk.half);
  const outer = t => road.point(t + 8, width / 2 + 0.52);
  const centre = t => inner(t).map((v, i) => (v + outer(t)[i]) / 2);
  const planting = edgeFrame(centre(0), centre(46)).point;
  brick.shape([...bank.slice(0, 3), outer(8), inner(9), walk.at(0, 0)]);
  grass.shape([inner(8), outer(9), outer(46), inner(47)]);
  for (const [i, t] of [18, 30, 42].entries()) {
    sapling(avenues, mass, paving, shadows, planting, 130446665000 + i, t, 0, 0.64, 0.54);
  }
  woodLantern(mass, planting(12));
  woodLantern(mass, planting(36));
  valveBox(paving, planting, 24, 0);

  // The mapped approaches meet just short of Church. Extend the short
  // eastern ramp back onto the walk and round the bank between the sills.
  const { run: [a, b], width: span } = eastPaint.find(p => p.id === 1272227375);
  const { point } = edgeFrame(a, b);
  const east = { at: (t, d) => point(t - span, d), length: span, width: span };
  // Fan the heel of the diagonal approach onto the north side of the
  // square. Preserve the bearing of its last flag and tactile seat.
  const original = church.at, depth = 4, cut = church.length - depth;
  church.length = depth;
  church.at = (t, d) => {
    const heel = east.at(span / 2 + d, -span / 2);
    const blend = Math.max(0, 1 - 2 * t / (depth - 0.3));
    const start = original(cut, d);
    return original(t + cut, d).map((v, i) => v + (heel[i] - start[i]) * blend);
  };
  landings.push(east);
  plates.push([...point(-1), Math.atan2(b[0] - a[0], b[1] - a[1])]);
  curbReturn(avenues, mass, lip(church, 1), [517.4, -272.27], lip(east, -1), { flush: true });
  const arc = borders.at(-1).stations;
  // Turn the first and last pours onto the sill normals. A square
  // end cut at the curve leaves a triangular gap in the channel.
  const pans = [d => church.at(depth - d, church.width / 2), ...arc.slice(1, -1),
    d => east.at(span - d, -span / 2)];
  for (let i = 1; i < pans.length; i++) forkPans(paving, pans[i - 1], pans[i], 1, []);
  brick.shape([inner(47), outer(46), ...bank.slice(-2), ...arc.map(at => at(0)), a, walk.at(walk.length, 0)]);
  // Cover the tip of the old square walk where it projected past the
  // east sill. Keep a continuous asphalt margin outside the channel.
  avenues.crossingBed.shape([lip(east, -1), point(1.4, -span / 2), point(1.4, -3.5), arc[4](0)]);
  for (const ramp of [lincoln, church, east]) gutterPans(paving, [lip(ramp, -1), lip(ramp, 1)], 1, 0, []);

  const refuge = eastRamps.find(r => r.id === 1272227374 && !r.first && !r.last);
  brambletonRefuge(avenues, mass, paving, roads, refuge);
  return east;
}

// Between the through lanes and the slip lane the median dwindles to
// a point. Stop the raised nose where two curb stones still fit, with
// the scored pedestrian cut left level across the broad end.
function brambletonRefuge({ grass, borders, brick, crossingBed }, mass, paving, roads, { run, width }) {
  const { point, length } = edgeFrame(...run);
  const through = roads.get(20606327), slip = roads.get(1157018234);
  const north = edgeFrame(through.pts.at(-3), through.pts.at(-2));
  const south = edgeFrame(slip.pts[3], slip.pts[4]);
  const top = (t, outset = 0) => north.point(t, through.width / 2 - outset);
  const foot = (t, outset = 0) => south.point(t, outset - slip.width / 2);
  const half = width / 2;
  const west = [point(length - 0.85, half + 0.36), foot(20), foot(5.45),
    foot(5), [491.03, -254.05], [491.01, -253.56], top(10.24), top(10.69),
    top(north.length - 1.1), point(0.13, half + 0.36)];
  // The other wing follows the opposite Church lane. Round the two
  // noses clear of the turning traffic, outside the full crossing width.
  const lane = roads.get(1217201557);
  const edge = edgeFrame(...lane.pts);
  const end = t => edge.point(t, -lane.width / 2);
  const east = [point(0.76, -half - 0.36), top(32), top(34.6), [516.54, -253.76],
    end(8.66), end(5.34), [517.46, -258.49], [516.78, -258.7], [513.5, -258.17],
    point(length, -half - 0.36)];
  for (const rim of [west, east]) {
    grass.shape(rim);
    banks(mass, borders, rim, 0, [1]);
    const { stations } = borders.at(-1);
    crossingBed.shape([...rim, ...stations.map(at => at(-1.35)).reverse()]);
  }
  crossingBed.shape([top(-2, 0.8), foot(-3, 0.8), foot(5.45), ...west.slice(3, 8)]);
  brick.shape([west.at(-1), west[0], east.at(-1), east[0]]);
  for (const t of [0, length]) gutterPans(paving, [point(t, -half), point(t, half)], t ? 1 : -1, 0, []);
}
