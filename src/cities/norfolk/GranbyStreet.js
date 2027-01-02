import { artsEntry } from './landmarks/GranbyEast.js';
import { artsAprons } from './landmarks/GranbyArts.js';
import { showroomPlan } from './landmarks/GranbyNorth.js';
import { workshopAprons } from './landmarks/GranbyWorkshops.js';
import * as THREE from 'three';
import { walkerDoor, roperDoor } from './landmarks/College.js';
import { lampDoor, studioEntry, theatreEntry, westEntries } from './landmarks/GranbySouth.js';
import { savoyEntrance } from './landmarks/GranbySavoy.js';
import { loftBays, rowEntry } from './landmarks/GranbyRow.js';
import { loftEntry } from './landmarks/GranbyLofts.js';
import { metroShops } from './landmarks/GranbyFreemason.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { curb, sidewalkCurb } from './PlazaApproach.js';
import { websterReturn } from './MonticelloLayout.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';
import { banks, panels } from './props/WalkRuns.js';
import { Flat } from './geometry.js';
import { FRONTAGE } from './materials.js';
import { olneyGarage } from './landmarks/GranbyApproach.js';
import { shulmanShops } from './landmarks/GranbyCivic.js';
import { collegeShop, collegeDoors, adamsShop, paintedShop, displayInset, shopCuts, awningShop, loraineBays } from './landmarks/GranbyCollege.js';
import { merchantShops } from './landmarks/GranbyTazewell.js';
import { brookeCornerDoors, brookeEntry } from './landmarks/GranbyBrooke.js';
import { garageBays, hotelDoorAxis, plumePlan } from './landmarks/GranbyMain.js';
import { studioEntries, studioRecess } from './landmarks/GranbyStudios.js';

// Align each pair of ramps to its own crossing, including the two
// offset legs of College Place and the diagonal across Granby.
function granbyCrossing({ crossingBed, bars, landings }, a, b, near, far) {
  const { point, length } = edgeFrame(a, b);
  paintLadder(crossingBed, bars, point, 3.2, 0, length);
  landings.push({ width: 3.2, length: near, granby: true, at: (t, d) => point(t - near, d) });
  landings.push({ width: 3.2, length: far, granby: true, at: (t, d) => point(length + far - t, -d) });
}

function granbyTable(avenues, tables, a, b, slope, near, far) {
  const { point, length } = edgeFrame(a, b);
  const at = (t, d) => point(t + slope * d, d);
  tables.shape([at(0, -1.6), at(length, -1.6), at(length, 1.6), at(0, 1.6)]);
  for (const d of [-1.51, 1.51]) avenues.bars.ribbon([at(0, d), at(length, d)], 0.18, false);
  const ramp = { width: 3.2, files: 3, granby: true };
  avenues.landings.push({ ...ramp, length: near, at: (t, d) => at(t - near, d) },
    { ...ramp, length: far, at: (t, d) => at(length + far - t, -d) });
}

function campusCrossings(avenues, tables) {
  const crossing = (...args) => granbyCrossing(avenues, ...args);
  crossing([-171.54, 410.29], [-163.98, 407.98], 3.31, 4.62);
  granbyTable(avenues, tables, [-177.13, 423.89], [-176.93, 428.91], 0.037, 1.74, 2.21);
  granbyTable(avenues, tables, [-171.64, 438.14], [-164.14, 438.27], -0.012, 3.24, 4.03);
  crossing([-157.18, 443.93], [-156.61, 448.91], 3.14, 2.89);
}

// College Place changes sides on Granby. Turn the three gutters
// independently and keep the mapped crossings between their tangents.
function collegeShops(avenues, kerbs, asphalt, mass, ring) {
  const { promenade, borders, downtown } = avenues;
  promenade.shape([[-204, 428.91], [-171.53, 428.91], [-171.47, 452],
    [-177.1, 452], [-177.1, 433.3], [-204, 433.1]]);
  promenade.shape([[-164.34, 429.87], [-156.9, 429.87], [-156.9, 437.8],
    [-127, 434.1], [-127, 440.2], [-164.34, 444.9]]);
  promenade.shape([[-164.15, 449.89], [-127, 445.45], [-127, 451.61],
    [-157.6, 455.1], [-157.6, 452], [-164.15, 452]]);
  // Splay each bank into the side street. The last station lines up
  // with the straight stones beyond the return.
  function bend(x, z, sx, sz, slope, run, tail, radius = 2.08) {
    const at = (u, v) => [x + sx * u, z + sz * v + u * slope];
    const stations = Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 18;
      return d => at(radius - (radius - d) * Math.cos(a), radius - (radius - d) * Math.sin(a));
    });
    const corner = at(-0.24, -0.24);
    // The mapped west footway runs through the corner. Trim the
    // existing concrete to the curve in the final crossing layer.
    const edge = stations.map(p => p(0));
    if (sx < 0) avenues.crossingBed.shape([at(-0.4, -2.4), at(-0.4, radius),
      ...edge, at(tail, 0), at(tail, -2.4)]);
    else asphalt.shape([corner, ...edge]);
    kerbs.shape([corner, ...stations.map(p => p(0.42))]);
    if (run > radius) stations.unshift(d => at(d, run));
    if (tail > radius) stations.push(d => at(tail, d));
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  }
  // Open the Granby turn to the edge of the College Place landing.
  bend(-171.72, 428.91, -1, 1, -0.003, 7.38, 3.54, 3.22);
  bend(-164.1, 444.75, 1, -1, -0.118, 4.63, 5.22);
  bend(-164.05, 449.79, 1, 1, -0.118, 2.21, 5.61);
  // Ease the gutter out along the long brick wall, keeping the
  // entire crossing flush before the first raised stone.
  const gutter = [[-179.03, 428.89], [-181, 428.88]];
  for (let j = 1; j <= 8; j++) {
    const t = j / 8;
    gutter.push([-181 - t * 5, 428.88 + 0.31 * t * t * (3 - 2 * t)]);
  }
  gutter.push([-199, 429.11]);
  for (let j = 1; j <= 8; j++) {
    const t = j / 8;
    gutter.push([-199 - t * 4.95, 429.11 - 0.29 * t * t * (3 - 2 * t)]);
  }
  avenues.crossingBed.shape([[-179.03, 428.44], ...gutter, [-203.95, 428.44]]);
  kerbs.ribbon(gutter, 0.62, false);
  banks(mass, borders, gutter, 0, [1]);
  banks(mass, borders, [[-171.62, 440.1], [-171.55, 452]], 0, [-1]);
  banks(mass, borders, [[-164.21, 429.84], [-164.16, 436.46]], 0, [1]);
  for (const side of [-1, 1]) {
    banks(mass, borders, [[-154.9, 446.2 + side * 2.52], [-127, 442.76 + side * 2.52]], 0, [-side]);
  }
  const flags = (points, cuts) => {
    const runs = [];
    panels(runs, points, 2.4);
    for (const run of runs) downtown.push({ ...run, ...cuts, promenade: true });
  };
  // The flags fan around the chamfer. Both tangent joints are
  // square to the curve, so skip the usual straight-run mitres.
  const radius = 3.54, length = Math.PI * radius / 2;
  const x = -176.9, z = 431.1 + radius;
  flags([[-204, 431.02], [x, z - radius]], { endCut: 0 });
  downtown.push({ half: 1.2, length, turn: -Math.PI / 4, startCut: 0, endCut: 0, promenade: true, at(t, d) {
    const a = t / radius;
    return [x + (radius + d) * Math.sin(a), z - (radius + d) * Math.cos(a)];
  } });
  flags([[x + radius, z], [x + radius, 436.42]], { startCut: 0 });
  const side = edgeFrame(ring[1], ring[2]), cut = edgeFrame(ring[2], ring[3]);
  for (const { wall, x, half, depth, reach } of collegeDoors(side, cut)) {
    const width = half * 2;
    const at = (t, d) => wall.point(x - d * (1 + Math.max(0, t - depth) * 0.31), t - depth);
    avenues.landings.push({ width, length: depth + reach, files: 2, at });
  }
  flags([[-159.89, 429.87], [-160.04, 440.69], [-157.53, 440.73], [-127, 436.59]]);
  flags([[-156.21, 451.77], [-127, 448.3]]);
}

// The two campus courts meet at the diagonal crossing. Carry the brick
// past the tree wells, with stone bands turning towards each entrance.
function campusWalk(avenues, kerbs, asphalt, mass, paths, garden) {
  const { brick, walks, promenade } = avenues;
  brick.shape([[-224, 388], [-173, 387.8], [-171.6, 424], [-225, 424.1]]);
  brick.shape([[-164.2, 390.7], [-148, 390.7], [-148, 395.4], [-125.3, 394.4], [-117, 396],
    [-111, 399.6], [-105.8, 405], [-95, 405], [-95, 410.8], [-164.2, 410.9]]);
  // Tie the two courts together across Granby and turn the promenade
  // around the Martin corner, stopping inside the south map edge.
  brick.shape([[-164.4, 410.8], [-156.9, 410.6], [-157, 429.87], [-164.4, 429.87]]);
  const returnArc = r => Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 32;
    return [-175.72 + r * Math.cos(a), 419.94 + r * Math.sin(a)];
  });
  const nose = [-171.31, 424.39];
  asphalt.shape([nose, ...returnArc(4)]);
  kerbs.ribbon(returnArc(3.86), 0.66, false);
  // Stop the lip before both pedestrian crossings at College Place.
  campusCrossings(avenues, garden.tables);
  const corner = returnArc(4).slice(0, 14).map(([x, z]) =>
    d => [x - (x + 175.72) * d / 4, z - (z - 419.94) * d / 4]);
  const college = [d => [-179.36, 423.89 - d], d => [-205, 423.82 - d]];
  for (const run of [corner, college]) {
    sidewalkCurb(mass, run, 0.32, run === college, run === corner);
    avenues.borders.push({ stations: run, width: 0.32 });
  }
  walks.shape([[-171.7, 408.27], [-171.72, 412.52], [-175.3, 413.6], [-175.33, 409.62]]);
  // Granby meets the court obliquely. Fan the flush landing into the
  // north-south walk and ease the far gutter back to the mapped lane.
  const shoulder = [...curve([-163.5, 409.85], [-163.55, 414.4], [-163.87, 416.41]),
    ...curve([-163.87, 416.41], [-164.22, 418.42], [-164.24, 426.45]).slice(1), [-164.21, 429.84]];
  asphalt.shape([[-165, 409.43], [-163.5, 409.43], ...shoulder, [-165, 429.84]]);
  kerbs.shape([...shoulder, ...shoulder.map(([x, z]) => [x + 0.42, z]).reverse()]);
  const stations = shoulder.map(([x, z], i) => d => [x + d, i ? z : z - 0.31 * d]);
  sidewalkCurb(mass, stations, 0.32, true, false);
  avenues.borders.push({ stations, width: 0.32 });
  walks.shape([[-164.22, 406.12], [-164.52, 406.47], [-163.57, 409.53], [-163.5, 409.85],
    [-160.72, 408.99], [-159.52, 408.21], [-159.52, 405.02], [-160.72, 405.04]]);
  // Carry the stone courses from the lamp walk up to the brick piers.
  for (const z of [383.61, 387.36, 391.12]) walks.ribbon([[-160.54, z], [-156.53, z]], 0.34, false);
  // Follow the curved glass with two concentric arcs, flush with the court.
  const arc = r => Array.from({ length: 25 }, (_, i) => {
    const a = i * 0.91 / 24;
    return [-125.7 + r * Math.sin(a), 420.6 - r * Math.cos(a)];
  });
  // Continue the same bond under the glass and past the last spoke
  // into the court. The stone courses turn to follow the east wing.
  promenade.shape([[-125.7, 394.5], [-117, 396], [-110, 399.5], [-105.6, 404.96],
    [-95.9, 404.96], [-95.9, 381.4], [-91, 381.4], [-91, 429.84], [-124, 429.84],
    [-124, 410.86], [-125.7, 410.86]]);
  for (const r of [15.37, 16.07, 22.28, 23.04]) {
    const curve = arc(r);
    walks.ribbon([[-158.9, 420.6 - r], ...curve, [-93.4, curve.at(-1)[1]]], 0.32, false);
  }
  // Fan out the entrance paving below the gallery. Each spoke meets
  // the inside of the two stone bands, leaving the centre walk flush.
  for (let i = 0; i <= 6; i++) {
    walks.ribbon([arc(15.37)[i * 4], arc(23.04)[i * 4]], 0.32, false);
  }
  for (const x of [-154.8, -149.3, -143.7, -130.1]) walks.ribbon([[x, 397.55], [x, 405.23]], 0.32, false);
  walks.shape([[-143, 395.25], [-131.4, 395.18], [-134.36, 402.21], [-139.17, 403.31]]);
  // Flush planting beds flank the portal, outside the diagonal walk.
  for (const bed of [
    [[-155.4, 398.1], [-149.88, 398.1], [-149.88, 400.68], [-155.4, 401.83]],
    [[-129.54, 395.58], [-125.7, 395.58], [-122.12, 395.94], [-122.4, 397.24], [-125.7, 396.99], [-129.54, 396.99]],
  ]) {
    avenues.grass.shape(bed);
    walks.ribbon([...bed, bed[0]], 0.27, false);
  }
  walks.ribbon([[-137.3, 401.4], [-136.8, 410.99]], 2.52, false);
  // A flush stone fan widens from the paired door recess to the
  // through walk. The clay border returns along the two jambs.
  const entry = [[-159.76, 420.58], [-157.29, 421.4], [-155.92, 421.4],
    [-155.92, 427.14], [-157.29, 427.14], [-159.76, 427.94]];
  walks.shape(entry);
  for (const z of [421.22, 427.32]) {
    const lip = z < 424 ? 420.34 : 428.18;
    walks.ribbon([[-159.76, lip], [-157.29, z]], 0.13, false);
  }
  // Run the herringbone under the inset displays on the court,
  // with pale seams from the curved walk to each stone pier.
  promenade.shape([[-157.3, 405.08], [-123.84, 405.08], [-123.84, 411.8], [-157.3, 411.8]]);
  const seams = [407.62, 407.62, 406.44, 404.42, 402.87, 402.16, 402.74];
  seams.forEach((start, i) => {
    const x = -157.19 + i * 5.545;
    walks.ribbon([[x, start], [x, 411.17 + 0.065 * i]], 0.24, false);
  });
  andrewsCourt(avenues, kerbs, asphalt, mass, paths, garden);
}

// The through path meets Monticello on the north side of the garden.
// Keep the whole oval flush, with a brick margin between the two bands.
function studentCourt({ grass, walks }) {
  for (const r of [5.46, 6.15]) {
    const end = (x, start) => Array.from({ length: 21 }, (_, i) => {
      const a = start + i * Math.PI / 20;
      return [x + r * Math.sin(a), 420.43 - r * Math.cos(a)];
    });
    const ring = [...end(-104.1, 0), ...end(-112.96, Math.PI)];
    if (r === 5.46) grass.shape(ring);
    walks.ribbon([...ring, ring[0]], 0.32, false);
  }
  for (const x of [-104.1, -99.52, -94.94]) walks.ribbon([[x, 405.17], [x, 411.17]], 0.32, false);
  walks.shape([[-95.96, 392.14], [-93.42, 391.36], [-93.42, 398.81], [-95.96, 398.04]]);
}

// The channel narrows at the ends, clear of the painted lane edge.
function stoneGutter(walks, edge, side) {
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1], [u, v] = edge[i];
    const n = Math.max(1, Math.round((v - z) / 1.47));
    const at = (t, d) => {
      const y = z + (v - z) * t;
      const taper = Math.min(1, (y - edge[0][1]) / 5, (edge.at(-1)[1] - y) / 6);
      return [x + (u - x) * t + side * d * taper, y];
    };
    for (let j = 0; j < n; j++) {
      const a = j / n + 0.012 / (v - z), b = (j + 1) / n - 0.012 / (v - z);
      walks.shape([at(a, 0), at(b, 0), at(b, 0.28), at(a, 0.28)]);
    }
  }
}

// Widen the west shoulder gently between the shopfronts and the diagonal
// crossing. Keep the bevel on the street side of the promenade railings.
function andrewsCourt({ brick, walks, promenade, borders, downtown }, kerbs, asphalt, mass, paths, garden) {
  const taper = (start, side, shift = 0.46) => Array.from({ length: 9 }, (_, i) => {
    const z = start + i;
    const x = -171.97 + (z - 316.14) * 0.00461;
    return [x - shift / 2 * (1 - side * Math.cos(Math.PI * i / 8)), z];
  });
  // Ease out from the lane along the studio frontage, then carry
  // the loft's wider gutter into the existing court taper.
  const shops = [[-171.95, 320.6], ...taper(322, 1, 0.24), ...taper(345, -1, 0.24), ...taper(355, 1)];
  stoneGutter(walks, shops, 1);
  const edge = [...shops, ...taper(398, -1), [-171.56, 407.67], [-171.58, 408.55]];
  const offset = d => edge.map(([x, z]) => [x + d, z]);
  asphalt.shape([...edge, ...offset(0.78).reverse()]);
  kerbs.ribbon(offset(-0.16), 0.68, false);
  const stations = edge.map(([x, z]) => d => [x - d, z]);
  // Keep the last high stone clear of the diagonal ramp. Drop the
  // granite over one short section instead of the whole last bay.
  sidewalkCurb(mass, stations, 0.32);
  borders.push({ stations, width: 0.32 });
  // The OSM sidewalk threads between the corner glass and the rail.
  // Turn the brick apron around both tree wells at the crossing.
  brick.shape([[-178.24, 362], [-171.73, 362], [-171.51, 408.14], [-180, 408.14]]);
  walks.shape([[-178.09, 363.46], [-175.79, 363.46], [-175.71, 379.91],
    [-176.22, 381.45], [-177.62, 381.45]]);
  walks.shape([[-176.25, 383.75], [-175.42, 382.38], [-174.34, 383.23],
    [-174.34, 389.72], [-176.29, 388.13]]);

  // A splayed landing at the foot of the entrance steps. Carry the
  // two wide stone paths through the lawn to College Place at grade.
  promenade.shape([[-223.8, 388], [-177.7, 388], [-177.7, 413.7],
    [-208.6, 423.6], [-223.8, 423.6]]);
  walks.shape([[-186.57, 393.61], [-176.78, 393.73], [-176.79, 397.86],
    [-178.12, 400.31], [-186.58, 400.31]]);
  const path = id => paths.find(p => p.id === id).pts;
  const loop = path(625191257), cross = path(625191258), diagonal = path(625191255);
  // Score the inside court as a single run around the lawn. Omit
  // the short collinear node at the fork to avoid a sliver of slab.
  const runs = [];
  const trim = (a, b, d) => edgeFrame(a, b).point(d);
  panels(runs, [loop[0], ...loop.slice(2, 7), trim(loop[7], loop[6], 1.28)], 2.4);
  panels(runs, [trim(cross[0], cross[1], 1.25), trim(cross[1], cross[0], 1.2)], 2.4);
  panels(runs, [trim(diagonal[0], diagonal[1], 3.96), diagonal[1], trim(diagonal[2], diagonal[1], 1.28)], 2.4);
  // Branches from the landing meet the two promenades at grade.
  const link = [[-183.4, 399.86], [-183.4, 404.71], [-186.33, 405.6]];
  walks.ribbon(link, 2.8);
  panels(runs, link, 2.8);
  walks.ribbon([[-180.29, 399.2], [-175, 399.2]], 2.22, false);
  panels(runs, [[-178.12, 399.2], [-176.26, 399.2]], 2.22);
  for (const run of runs) downtown.push({ ...run, promenade: true });
  // Brick in the sheltered gallery, with stone bands following the
  // three lab bays. The centre bay opens onto the path across the court.
  brick.shape([[-223.8, 387.62], [-187.43, 387.63], [-187.62, 395], [-223.8, 394.5]]);
  for (const x of [-216.75, -207.2, -197.4, -187.81]) {
    walks.ribbon([[x, 387.86], [x, 394.32]], 0.42, false);
  }
  walks.ribbon([[-202.35, 387.84], [-202.35, 394.13]], 3.14, false);
  walks.shape([[-222.12, 389.6], [-218.79, 389.6], [-218.79, 391.75],
    [-217.83, 393.68], [-222.6, 393.68], [-222.12, 391.75]]);
  const court = [[-217.42, 395.97], [-191.12, 396.35],
    ...curve([-191.12, 396.35], [-189.44, 396.37], [-189.41, 398.14]).slice(1),
    [-189.32, 402.21], ...curve([-189.32, 402.21], [-189.32, 403.91], [-190.97, 404.36]).slice(1),
    [-213.74, 410.73], ...curve([-213.74, 410.73], [-216.31, 411.4], [-217, 408.98]).slice(1),
    [-219.49, 400.31], ...curve([-219.49, 400.31], [-220.68, 395.92], [-217.42, 395.97]).slice(1, -1)];
  const south = [[-181.32, 415.05], [-178.27, 414.1], [-177.53, 414.63],
    [-177.67, 419.47], [-178.75, 420.53], [-198.4, 420.64]];
  const { turf, shrubs, shadows, street } = garden;
  for (const lawn of [court, south]) {
    turf.shape(lawn);
    walks.ribbon([...lawn, lawn[0]], 0.31, false);
  }

  // Stagger the low planting across the centre of the lawn. A second
  // pair of narrow beds flanks the middle path under the gallery.
  const clump = (x, z, radius, h, turn) => {
    shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(radius, h, radius * 0.84),
      x, street + h * 0.52, z, turn);
    shadows.disc(x, street, z, radius * 0.68, radius * 0.97, 0.56);
  };
  for (const [x, z, span] of [[-210.1, 404.37, 2.4], [-205.8, 402.82, 3.4], [-201.22, 402.12, 2.1]]) {
    for (let j = 0; j < 16; j++) {
      const angle = j * 2.4, r = Math.sqrt(j / 16);
      const u = span * r * Math.cos(angle), v = 1.63 * r * Math.sin(angle);
      clump(x + u, z + v - u * 0.21, 0.74 + 0.18 * Math.sin(j * 4.2), 0.71 - 0.46 * r, angle);
    }
  }
  for (const x of [-212.1, -192.51]) {
    for (let i = -4; i <= 4; i++) clump(x + i * 0.85, 389.08, 0.59, 0.37 + 0.08 * Math.cos(i * 5), i);
  }
}

export const collegeLaneId = 625191259;
export const madisonId = 408624602;

const curve = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
  const t = i / 8;
  return a.map((v, k) => (1 - t) ** 2 * v + 2 * (1 - t) * t * b[k] + t * t * c[k]);
});

// Madison Mews pinches twice against the garage. Round the dogleg
// below the stair tower and open the east kerb at the loading court.
// Meet the College Place return at its first tangent on the south.
export function madisonMews({ pts }, { brick, walks }, kerbs, asphalt, mass) {
  const [x, z] = pts[0], [mx, mz] = pts.at(-1);
  // Pin the west gutter to the most projecting brick pier. Carry the
  // walk past the stair door and round the corner into the long bay.
  const turn = [...curve([-232.46, 306.86], [-232.46, 310.12], [-234.74, 313.82]),
    ...curve([-234.74, 313.82], [-236.95, 317.38], [-236.95, 321.4]).slice(1)];
  const west = [[x - 3.75, z], [-233.71, 279.6], [-232.74, 283.2], ...turn,
    [-236.14, 364.8], ...curve([-236.14, 365.2], [-236.12, 368], [-237.65, 371.75]),
    [mx - 3.75, mz]];
  const east = [[x + 3.75, z], [-226.22, 281.15], [-226.02, 302.9],
    ...curve([-226.02, 306.33], [-226.02, 309.9], [-228.95, 313.2]),
    ...curve([-228.95, 313.2], [-232.04, 317.81], [-227.14, 317.93]).slice(1)];
  const shop = [...curve([-227.72, 323.94], [-231.54, 323.93], [-231.54, 327.6]),
    ...curve([-231.41, 345.67], [-231.41, 348.57], [-228.51, 348.57])];
  const south = [...curve([-228.37, 362.35], [-231.2, 362.35], [-231.2, 365.12]),
    [mx + 3.75, mz - 5], [mx + 3.75, mz]];
  const bank = [...east, ...shop, [-228.51, 352], [-228.37, 360], ...south];
  asphalt.shape([...west, ...bank.reverse()]);
  // Drop the returns before Freemason's through walk, the open
  // loading court and the crossing at College Place.
  kerbs.ribbon(west.slice(0, 3), 0.6, false);
  curb(west.slice(2, -2), kerbs, mass);
  kerbs.ribbon(west.slice(-3), 0.6, false);
  kerbs.ribbon(east.slice(0, 2), 0.62, false);
  curb(east.slice(1, 3), kerbs, mass);
  kerbs.ribbon(east.slice(2), 0.62, false);
  // Flare the garage throat across the brick strip. The concrete
  // sidewalk on Freemason continues intact across the drive.
  const left = [...curve([-260.2, 276.74], [-258.29, 276.75], [-258.29, 279.6]), [-258.29, 281.7]];
  const right = [[-248.83, 281.52],
    ...curve([-248.83, 279.58], [-248.83, 276.84], [-246.87, 276.84])];
  asphalt.shape([...left, ...right]);
  kerbs.ribbon(left, 0.44, false);
  kerbs.ribbon(right, 0.44, false);
  brick.shape([[-235.46, 280], ...west.slice(2, -1), [-239, 371.75],
    [-238.93, 307.65], [-234.36, 307.65], [-234.58, 295.55], [-237.12, 295.55],
    [-237.24, 287.65], [-235.45, 287.65]]);
  walks.ribbon([[-233.97, 280.12], [-233.62, 286.2],
    ...turn.map(([u, v]) => [u - 0.97, v]), [-236.98, 364.84], [-238.56, 372.16]], 1.22, false);
  brick.shape([[-226.48, 280.05], [-217.76, 280.05], [-217.58, 293.05],
    [-212.22, 293.05], [-211.96, 311.41], [-227.22, 311.41]]);
  walks.ribbon([[-224.67, 279.24], [-224.52, 305.8], [-225.88, 310.74]], 2.02, false);
  walks.ribbon([[-225.5, 294.45], [-209.1, 294.36]], 1.92, false);
  walks.ribbon([[-213.81, 294.36], [-213.51, 311.61]], 2.07, false);
  curb(shop, kerbs, mass);
  loadingCourt(walks, kerbs, asphalt, mass);
  curb(south.slice(0, -1), kerbs, mass);
  brick.shape([[-232, 325], [-229, 325], [-229, 347.7], [-217.8, 347.7],
    [-217.8, 363.5], [-223.4, 363.5], [-223.8, 386.5], [-232, 378]]);
  walks.ribbon([[-225.32, 363.23], [-225.31, 381.2]], 2.16, false);
}

// The six-metre service road overlaps the projecting wing at 112.
// Ease down to one lane beside the green and flare out on College Place.
// Keep the sidewalk crossing the mouth at the same level as the court.
export function collegeLane(roads, { brick, walks }, kerbs, asphalt, mass) {
  const { pts } = roads.find(r => r.id === collegeLaneId);
  const [x, z] = pts[0], [mx, mz] = pts.at(-1);
  const west = [
    ...curve([mx - 0.7, mz + 2], [-230, 384], [-230, 390]),
    ...curve([-230, 397], [-230, 399.4], [-228.74, 401.46]),
    ...curve([-228.74, 401.46], [-227.78, 402.96], [-227.78, 404.34]).slice(1),
    ...curve([-227.78, 414.12], [-227.78, 415.6], [-229, 417.4]),
    ...curve([-229, 417.4], [-230, 419], [-230, 421]).slice(1),
  ];
  const east = [...curve([mx + 3.75, mz - 5], [mx + 3.75, mz - 0.5], [-227.7, 380.95]),
    ...curve([-227.7, 380.95], [-224, 383.4], [-224, 389]).slice(1), [-224, 421]];
  const exit = curve(west.at(-1), [-230.16, 424.96], [x - 5.6, z - 1.58]);
  const entry = curve(east.at(-1), [-224, 424.08], [x + 6.5, z - 2.93]);
  asphalt.shape([[mx, mz], ...west, ...exit.slice(1), [x, z], ...entry.slice(1).reverse(), ...east.slice().reverse()]);
  kerbs.ribbon(west, 0.42, false);
  kerbs.ribbon(east, 0.48, false);
  // Tuck the loading-lane gutter against the long return wall. Let
  // the south end die into the flat pavement before the campus path.
  curb(west.slice(2, -1), kerbs, mass);
  curb(east.slice(0, 11), kerbs, mass);
  const channel = [[-224.16, 389.93],
    ...curve([-224.16, 401.38], [-224.16, 402.45], [-223.81, 403.4]),
    ...curve([-223.81, 403.4], [-223.47, 404.35], [-223.47, 405.32]).slice(1),
    ...curve([-223.47, 413.18], [-223.47, 414.37], [-223.81, 415.48]),
    ...curve([-223.81, 415.48], [-224.16, 416.59], [-224.16, 418.49]).slice(1)];
  asphalt.shape([[-225.3, 389.93], ...channel, [-225.3, 418.49]]);
  curb(channel, kerbs, mass);
  brick.shape([[-275.4, 383], [-235.36, 383], [-230, 386.4], [-223.8, 386.4],
    [-223.8, 389.4], [-275.4, 389.4]]);
  brick.shape([[-275, 421.3], [-244.35, 421.3], [-244.35, 418.5], [-230.65, 418.5],
    [-229.78, 416], [-223.5, 416], [-221.34, 423.9], [-234, 425.6], [-275, 426.24]]);
  brick.shape([[-230.77, 388], [-223.8, 388], [-223.8, 418.5], [-230.66, 418.5]]);
  walks.ribbon([[-236.62, 419.56], [-236.62, 422.37]], 2.33, false);
  // Start the bevel beyond the through-walk. Taper the wider Boush
  // carriageway into the narrower section instead of a square shoulder.
  const taper = curve([-275, 424.88], [-268, 425.99], [-260, 425.95]);
  asphalt.shape([...taper, [-260, 428.48], [-275, 428.48]]);
  curb([...taper, [-234.23, 425.52], ...exit.slice(4).reverse()], kerbs, mass);
  curb([entry.at(-1), [-205, 424.04]], kerbs, mass);
}

export const hotelLaneId = 408624599;

// The lane behind The James bends twice between Granby and Madison
// Mews. Round the sharp inside turn and ease back onto the mapped
// aisle before the striped stalls. Keep the through walk flush.
function hotelLane({ roads, paths, buildings }, { brick, walks, promenade, borders, downtown, landings }, kerbs, asphalt, mass) {
  const lane = roads.find(r => r.id === hotelLaneId);
  const [[x, z], , [u, v], [p, q], [end, last]] = lane.pts;
  const half = lane.width / 2;
  for (const dir of [-1, 1]) {
    const corner = [x - 3.5, z + dir * (half - 0.27)];
    const arc = Array.from({ length: 11 }, (_, j) => {
      const a = Math.PI * j / 20;
      return d => [x - 5.12 + (1.37 - d) * Math.cos(a), z + dir * (half + 1.37 - (1.37 - d) * Math.sin(a))];
    });
    kerbs.shape([corner, ...arc.map(at => at(0.35))]);
    asphalt.shape([corner, ...arc.map(at => at(0))]);
    if (dir === -1) {
      // Follow the west edge of Granby from the Freemason crossing
      // into this radius. End the stone before the flush delivery apron.
      const stations = [d => [-172.18 - d, 284], ...arc];
      const lip = stations.map(at => at(0));
      kerbs.ribbon(lip, 0.68, false);
      asphalt.shape([[x, 284], ...lip, [x, z - half]]);
      sidewalkCurb(mass, stations, 0.31);
      borders.push({ stations, width: 0.31 });
      stoneGutter(walks, lip.slice(0, 2), 1);
    }
  }
  // Join the folded hotel entrances to the two independent sidewalk
  // grids. Keep the diagonal corner crossing free of raised edges.
  const { ring } = buildings.find(b => b.id === 407402022);
  const walk = paths.find(p => p.id === 625191251);
  const cross = roads.find(r => r.id === 1492978528);
  const [west, east] = cross.pts.slice(2, 4).reverse().map(([a, b]) => [a, b + cross.width / 2 + 1.61]);
  const fronts = [edgeFrame(ring[0], ring[1]), edgeFrame(ring[1], ring[2])];
  for (const [i, front] of fronts.entries()) {
    const sill = d => front.point(front.length / 2 - d, -0.39);
    const width = (front.length - 3.6) / 5 - 0.8;
    if (i === 0) shopLanding(landings, sill, width, 4, west, east, 1.04);
    else shopLanding(landings, sill, width, 4, walk.pts.at(-1), walk.pts.at(-2), walk.width / 2);
  }
  const bend = [lane.pts[0], lane.pts[1], [u, v], [u - 2, v + 0.47]];
  for (let j = 0; j <= 12; j++) {
    const t = j / 12;
    bend.push([p + 4 - 8 * t, q - 1.2 * (1 - t) ** 2]);
  }
  bend.push([end, last]);
  // Offset both banks along the same sampled normals so the gutter
  // follows the changing direction without a seam at every station.
  const bank = d => bend.map(([x, z], i) => {
    const [a, b] = bend[Math.max(0, i - 1)], [c, e] = bend[Math.min(i + 1, bend.length - 1)];
    const scale = d / Math.hypot(c - a, e - b);
    return [x + scale * (e - b), z - scale * (c - a)];
  });
  for (const [layer, width] of [[kerbs, half + 0.29], [asphalt, half]]) {
    layer.shape([...bank(width), ...bank(-width).reverse()]);
  }
  brick.shape([[-180, 311], [-172, 311], [-172, 330], [-180, 330]]);
  walks.ribbon([[-175.2, 311], [u, v], [-174.91, 328.22]], 2.4, false);
  // At 325 the service lane widens into two loading aprons. Bring
  // the raised edge to the roadway, keeping the walk along the
  // studio windows continuous and both delivery thresholds flush.
  const drives = [-227.2, -209.35].map(x => [
    [x - 3.14, 323.94], [x - 2.28, 325.34], [x + 2.28, 325.36], [x + 3.14, 323.98],
  ]);
  const gutter = [[-205.98, 324.18], [-196.3, 324.22],
    ...curve([-190.8, 324.28], [-188.73, 324.28], [-186.36, 323.51]),
    [-179.45, 321.36], ...curve([-178.23, 320.91], [-176.62, 320.34], [-176.31, 320.47])];
  walks.shape([...drives[0], ...drives[1], gutter[0], [-205.98, 327.16], [-230.34, 327.16]]);
  brick.shape([[-230.35, 327.12], [-205.98, 327.12], [-205.98, 329.1], [-230.35, 329.1]]);
  // Wrap the clay shoulder behind the projecting wing. Stop the
  // granite where the parking apron opens out, leaving the drive flush.
  const shoulder = bank(-half).slice(3, 10);
  brick.shape([[-177.4, 310.81], ...shoulder, [-188, 310.78]]);
  banks(mass, borders, shoulder, 0, [-1]);
  const westWalk = edgeFrame(walk.pts.at(-1), walk.pts.at(-2));
  const rearWalk = [[-211.9, 312.56], [-185.6, 312.06], [-180, 312.2],
    westWalk.point(westWalk.length - 4.3, -walk.width / 2)];
  walks.ribbon(rearWalk, 1.37, false);
  panels(downtown, rearWalk, 1.37);
  curb([[-224.06, 324.1], [-212.79, 324.15]], kerbs, mass);

  // Carry the promenade around the brick studio wing. Keep the walk
  // straight against the facade and take up the changing width of the
  // lane in the herringbone verge. The side doors open onto stone.
  promenade.shape([...gutter, [-176.1, 329.1], [-205.98, 329.1]]);
  const start = gutter[0][0];
  const length = -176.14 - start;
  const at = (t, d) => {
    // Fan the last two bays to the clay edge of the through walk.
    const flare = Math.max(0, (t - length + 4) / 4);
    const z = 326.18 - d * (1 + 0.74 * flare);
    return [start + t + (z - 326.18) * 0.017 * flare, z];
  };
  downtown.push({ at, length, half: 1.23, turn: 0, promenade: true });
  for (let j = 1; j < 5; j++) {
    const x = -177.11 - j * 53.22 / 9;
    walks.ribbon([[x, 327.38], [x, 329.03]], 0.38, false);
  }
  // The bent granite returns stop short of both the loading drive
  // and the lamp walk. Set the brick border from the same normals.
  const stations = gutter.map(([x, z], i) => {
    const [a, b] = gutter[Math.max(0, i - 1)], [c, e] = gutter[Math.min(i + 1, gutter.length - 1)];
    const len = Math.hypot(c - a, e - b);
    return d => [x + (b - e) * d / len, z + (c - a) * d / len];
  });
  kerbs.ribbon(gutter, 0.62, false);
  sidewalkCurb(mass, stations, 0.31);
  borders.push({ stations, width: 0.31 });
  // At the mouth of the lane, lay the flush vehicle crossing in
  // two pours with a granite lip between the rounded curbs.
  const apron = x - 3.75 - (u + 1.2);
  landings.push({ width: lane.width, length: apron, at(t, d) {
    const fraction = t / apron;
    const z = v - 0.24 - d * (1 + 0.29 * fraction * fraction);
    const walk = u + 1.2 + (z - v) * (z < v ? 0.011 : 0.017);
    return [walk + (x - 3.75 - walk) * fraction, z];
  } });
  for (const flare of drives) {
    const [[left], [a], [b], [right]] = flare;
    asphalt.shape([[left, 323.55], ...flare, [right, 323.55]]);
    kerbs.ribbon(flare, 0.47, false);
    walks.shape([flare[1], flare[2], [b, 329], [a, 329]]);
  }
  walks.shape([[-194.8, 327], [-188.05, 327], [-189.25, 329], [-193.91, 329]]);
  // The display bays turn into a shallow forecourt at the north
  // corner. Follow the line of the lanterns back to the little shops.
  brick.shape([[-181.3, 326.9], [-172.05, 320.6], [-171.78, 363.3], [-180.1, 363.3]]);
  walks.shape([[-180, 327.3], [-178, 327.3], [-176.07, 328.14], [-176.07, 330.41],
    [-177.39, 329.58], [-180, 329.44]]);
}

// The sidewalk and the three shop fronts have different bearings.
// Fan each flush apron from the edge of the through walk to the
// display line, then fold the inner course back to the paired doors.
function studioWalk({ paths, buildings }, { walks, landings }) {
  const { pts, width } = paths.find(p => p.id === 625191251);
  const [[x, z], [u, v]] = pts.slice(1, 3);
  const margin = h => x + (u - x) * (h - z) / (v - z) - width / 2;
  const front = (id, i) => {
    const { ring } = buildings.find(b => b.id === id);
    return edgeFrame(ring[i], ring[i + 1]);
  };
  const apron = (walk, [a, b, c, d]) => {
    const outer = edgeFrame(a, d), door = edgeFrame(b, c);
    for (const [from, to] of [[walk, outer], [outer, door]]) {
      const mid = f => f.point(f.length / 2);
      const length = edgeFrame(mid(from), mid(to)).length;
      const at = (t, offset) => {
        const fraction = 0.5 + offset / from.length;
        const [x, z] = from.point(from.length * fraction);
        const [u, v] = to.point(to.length * fraction);
        return [x + (u - x) * t / length, z + (v - z) * t / length];
      };
      landings.push({ at, length, width: from.length, files: 4 });
      const half = from.length / 2;
      walks.shape([at(0, -half), at(0, half), at(length, half), at(length, -half)]);
    }
  };

  const { entry, double } = westEntries(front(408624597, 6));
  const fan = h => [margin(h), h];
  for (const cut of [studioEntry(front(408624598, 3)), entry, double]) {
    apron(edgeFrame(fan(cut[0][1] - 0.65), fan(cut[3][1] + 0.65)), cut);
  }

  // On the east side the wall and the sidewalk converge. Project each
  // threshold onto the building side of the walk, clear of the through flags.
  const { pts: [north, south], width: span } = paths.find(p => p.id === 1272229005);
  const wall = front(407403019, 1);
  const path = edgeFrame(south, north);
  const [dx, dz] = north.map((n, i) => (n - south[i]) / path.length);
  const station = ([x, z]) => (x - south[0]) * dx + (z - south[1]) * dz;
  const verge = t => path.point(t, -span / 2);
  for (const entry of studioEntries) {
    const cut = studioRecess(wall.point, entry);
    apron(edgeFrame(verge(station(cut[0]) - 0.28), verge(station(cut[3]) + 0.28)), cut);
  }
}

// Madison Mews widens beside the loading doors. Return its brick
// verge around the projecting stair, outside the through lane.
function loadingCourt(walks, kerbs, asphalt, mass) {
  const apron = [[-229, 348.57], ...curve([-227.42, 348.57], [-224.36, 348.57], [-224.36, 351.6]),
    ...curve([-224.36, 355.7], [-224.36, 357.72], [-222.08, 358.2]),
    ...curve([-221.04, 358.42], [-220.21, 358.59], [-220.21, 359.5]),
    ...curve([-220.21, 360.9], [-220.21, 362.35], [-222.14, 362.35]), [-228.48, 362.35]];
  asphalt.shape([[-230, 349], ...apron, [-230, 362]]);
  curb(apron.slice(0, 13), kerbs, mass);
  kerbs.ribbon(apron.slice(12), 0.49, false);
  walks.shape([[-224.24, 351.4], [-222.17, 351.4], [-222.18, 357.09], [-224.14, 356.44]]);
  walks.shape([[-220.46, 358.45], [-218, 357.18], [-218, 363.15], [-220.51, 361.92]]);
}

// Both Granby ways run north in the data. Work southward along
// each segment so the signed offsets have the same meaning throughout.
function curbRuns(granby, runs, side, edge) {
  for (const [from, to] of runs) {
    for (let i = 1; i < granby.pts.length; i++) {
      const [x, z] = granby.pts[i], [u, v] = granby.pts[i - 1];
      const start = Math.max(z, from), end = Math.min(v, to);
      if (start >= end) continue;
      const at = t => [x + (u - x) * (t - z) / (v - z), t];
      edge(at(start), at(end), side, granby.width / 2, start === from, end === to);
    }
  }
}

// At the end of the service lane, carry the paving joints out from
// the workshop piers. The back wall and gutter aren't quite parallel.
function showroomYard(roads, { walks, borders, landings }, kerbs, asphalt, mass, ring) {
  const lane = roads.find(r => r.id === 753861669);
  const [end, turn, next] = lane.pts;
  const { point, length } = edgeFrame(turn, end), half = lane.width / 2;
  const alley = roads.find(r => r.id === 927060638);
  const bend = alley.pts.at(-2), across = edgeFrame(turn, bend).point;
  const { rear, side, bays, flank } = showroomPlan(ring);
  const project = (at, [x, z]) => {
    const [u, v] = at(0), [a, b] = at(1);
    return (x - u) * (a - u) + (z - v) * (b - v);
  };
  const gutter = s => d => point(project(point, rear.point(s)), half + d);
  const outer = edgeFrame(bend, alley.pts.at(-3)).point;
  const verge = s => {
    const p = side.point(s);
    const at = project(outer, p) > 0 ? outer : across;
    return d => at(project(at, p), -alley.width / 2 - d);
  };
  const edge = stations => {
    sidewalkCurb(mass, stations, 0.3);
    borders.push({ stations, width: 0.3 });
  };
  const pave = (wall, curb, { start, end, door }) => {
    const width = end - start, mid = (start + end) / 2;
    const inset = door ? 0 : 0.52;
    const length = edgeFrame(wall.point(mid), curb(mid)(inset)).length;
    walks.shape([wall.point(start), wall.point(end), curb(end)(0), curb(start)(0)]);
    landings.push({ width, length, files: 3, at(t, d) {
      const s = mid - d, far = curb(s)(inset);
      return wall.point(s).map((v, k) => v + (far[k] - v) * t / length);
    } });
  };
  for (const bay of bays) {
    pave(rear, gutter, bay);
    if (!bay.door) edge([gutter(bay.start), gutter(bay.end)]);
  }
  for (const bay of flank) pave(side, verge, bay);

  // Wrap the corner onto the alley. The offset points towards the
  // building on both legs, so its sign switches at the turn.
  const opposite = curve(point(-5.5, half), point(-half, half), across(5.5, alley.width / 2));
  asphalt.shape([turn, ...opposite]);
  kerbs.ribbon(opposite, 0.55, false);
  const arc = d => curve(point(5.5, half + d), point(half + d, half + d), across(5.5, -alley.width / 2 - d));
  const rim = arc(0), back = arc(1);
  const stations = rim.map((p, i) => d => p.map((v, k) => v + (back[i][k] - v) * d));
  asphalt.shape([turn, ...rim]);
  walks.shape([ring[1], gutter(rear.length)(0), ...rim, verge(0)(0)]);
  edge([gutter(rear.length), ...stations, verge(0), ...flank.map(bay => verge(bay.end))]);

  const stop = project(point, ring[0]);
  const cap = Array.from({ length: 13 }, (_, i) => d => {
    const a = Math.PI * i / 12;
    return point(stop + (half + d) * Math.sin(a), (half + d) * Math.cos(a));
  });
  asphalt.shape([point(length, half), ...cap.map(at => at(0)), point(length, -half)]);
  edge([...cap, d => point(5.5, -half - d), d => edgeFrame(turn, next).point(14, half + d)]);
}

export const granbyDrive = 1500301929;

// Work east from Granby along the driveway. Positive offsets point
// north, into the forecourt. Round the bend onto Olney about a common
// centre so the inside and outside radii preserve the lane width.
function olneyCourt({ pts, width }, { walks, brick, grass, white }, kerbs, asphalt, mass) {
  const { point: p, length } = edgeFrame(pts[0], pts[2]);
  const h = width / 2, radius = 5.8, pivot = length - radius;
  const bend = r => Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI / 24;
    return p(pivot + r * Math.sin(angle), -radius + r * Math.cos(angle));
  });
  const sides = [-1, 1].map(side => {
    const t = length + side * h;
    const mouth = curve(p(3.72, side * 4.5), p(3.72, side * h), p(6.32, side * h));
    const turn = bend(radius + side * h);
    const lip = curve(p(t, -13.24), p(t, -16.13), p(t + side * 3.1, -16.13 + side * 0.14));
    const line = [...mouth, ...turn, ...lip];
    kerbs.ribbon(side < 0 ? line : mouth, 0.56, false);
    // Both 2.4 m walks cross the drive at grade. Break the inner
    // curb again where the display walk crosses the access lane.
    curb(lip, kerbs, mass);
    if (side < 0) {
      curb([p(9.4, -h), p(19.2, -h)], kerbs, mass);
      curb([p(22.5, -h), ...turn, p(t, -8.65)], kerbs, mass);
    }
    return [p(3.32, side * 4.5), ...line, p(t + side * 3.1, -17)];
  });
  asphalt.shape([...sides[0], ...sides[1].reverse()]);

  // Carry the brick corner around the two drives. Shape the grass
  // behind the curb to the diagonal walk, keeping the tree at Granby.
  brick.shape([p(3.4, -15), p(4, 20), p(10, 22), p(11, 0), p(41, 0),
    p(55, -5), p(61, -8), p(79, -4), p(79, -8), p(49, -16), p(36, -17), p(9, -17)]);
  const island = [p(10, -3), p(19.2, -3), p(19.2, -8.64), p(13.7, -8.64),
    ...curve(p(11.4, -8.5), p(9.4, -7.6), p(10, -3.5))];
  grass.shape(island);
  grass.shape([p(22.5, -3), ...bend(radius - h - 0.66),
    p(27.74, -8.84), p(22.5, -8.84)]);
  grass.shape([p(8.4, 3), p(11.2, 3), p(11.2, 22), p(9.1, 22)]);
  walks.ribbon([p(20.85, -10.68), p(20.85, 15.51)], 2.26, false);

  // The showroom opens to a paved court beside the Wilson lawn.
  // Reserve a central pedestrian spine and leave a wide turning head
  // at the loading doors. The outer walk connects back to East Olney.
  const border = [p(9, h), ...curve(p(10.4, h), p(11.8, h), p(11.8, 4.2)),
    ...curve(p(11.8, 18.4), p(11.8, 21), p(14.4, 21)), p(36.48, 21)];
  const east = [...curve(p(length + h, -6.6), p(33, -5.3), p(35.1, -5.3)),
    p(52.6, -5.3), p(52.6, 5.75), p(36.48, 5.75)];
  asphalt.shape([...border, ...east.slice().reverse(), p(length + h, -7), p(19, 0), p(9, 0)]);
  curb(border, kerbs, mass);
  curb(east.slice(0, -2), kerbs, mass);
  walks.shape([p(36.48, 5.75), p(55.6, 5.75), p(56.35, 8.79), p(39.92, 8.79),
    p(40.36, 28.32), p(36.48, 29.2)]);
  walks.ribbon([p(53.98, 6.9), p(53.98, -6.02), p(56.2, -10.56)], 2.32, false);
  grass.shape([p(10, 20.98), p(36.5, 20.98), p(36.5, 30), p(10, 29.7)]);
  walks.ribbon([p(19.72, 14.38), p(31.9, 14.38), p(36.52, 18.2), p(38.7, 18.2)], 2.26, false);
  for (const [start, count] of [[13.3, 2], [22.45, 3]]) {
    for (let i = 0; i <= count; i++) {
      const t = start + i * 2.72;
      white.ribbon([p(t, 15.79), p(t, 20.74)], 0.105, false);
    }
  }
  // Return the Olney curb along the edge of the carriageway. Stop
  // before the marked crossings and the next change in alignment.
  curb([p(9.2, -16.45), p(25.2, -16.26)], kerbs, mass);
  curb([p(36.12, -15.98), p(39.54, -15.74), p(49.36, -14.57), p(62, -11.78),
    p(109, 0.79), p(123, 2.96)], kerbs, mass);
  brick.shape([p(60, -12.1), p(109, 0.62), p(125, 2.94), p(125, 7.8), p(60, -7.32)]);

  // The two service drives opposite the court cross the same
  // through walk. Flare both mouths up to its edge, never across it.
  brick.shape([p(8, -24), p(40, -23.9), p(51, -22.3), p(109, -7.65),
    p(109, -13.22), p(43, -30), p(8, -29.1)]);
  for (const [t, d] of [[37.31, -24.32], [47.5, -23.43]]) {
    for (const s of [-1, 1]) {
      const grade = t < 40 ? 0.024 : s < 0 ? 0.112 : 0.174;
      const lip = curve(p(t + s * 3.96, d + s * 3.96 * grade), p(t + s * 2.3, d + s * 2.3 * grade),
        p(t + s * 2.3, d - 1.84));
      asphalt.shape([p(t, d + 0.6), ...lip, p(t, d - 2.1)]);
      kerbs.ribbon(lip, 0.57, false);
    }
  }
  curb([p(9.3, -24.97), p(33.34, -24.41)], kerbs, mass);
  curb([p(51.56, -22.82), p(64.2, -20.03), p(88, -13.66)], kerbs, mass);
}

// West Olney bends just after the crossing. Follow the long tangent
// back to Magazine Lane. The two walks taper against different walls.
function westOlney({ pts, width }, { landings, borders, brick, walks }, kerbs, mass, row) {
  const { point: at } = edgeFrame(pts[1], pts[2]);
  const half = width / 2;
  // Set out the dropped entrance from the second showroom bay. Project
  // its jambs onto the road tangent so the apron follows the skew wall.
  const jambs = olneyGarage(edgeFrame(row[2], row[3]));
  const [x, z] = at(0), [u, v] = at(1);
  const [left, right] = jambs.map(([a, b]) => (a - x) * (u - x) + (b - z) * (v - z));
  const radius = 0.53;
  const apron = (layer, a, b, left, right) =>
    layer.shape([at(a, left), at(b, left), at(b, right), at(a, right)]);
  apron(brick, -1, 32, -10.1, -half);
  apron(brick, 1, 43, half, 9.45);
  for (const side of [-1, 1]) {
    // Leave a flush driveway at the sectional door and the service
    // yard. Start the stone beyond the splayed crossing landings.
    const runs = side < 0 ? [[2.2, left - radius], [right + radius, 31.34]] : [[3.5, 39.8]];
    for (const [a, b] of runs) {
      const stations = [a, b].map(t => d => at(t, side * (half + d)));
      kerbs.ribbon(stations.map(p => p(0)), 0.74, false);
      sidewalkCurb(mass, stations, 0.31, side > 0 || a < left, side > 0 || b > right);
      borders.push({ stations, width: 0.31 });
    }
    const end = side < 0 ? 41.85 : 42.6;
    const start = side < 0 ? -1.84 : 1.65;
    const length = end - start;
    // Continue the through walk across the drive with full joints on
    // the jamb lines. Keep the scored flags level across the opening.
    const cuts = side < 0 ? [start, left, right, end] : [start, end];
    for (let i = 1; i < cuts.length; i++) {
      const from = cuts[i - 1];
      landings.push({ width: 3.24, length: cuts[i] - from, at(t, d) {
        const fraction = (from + t - start) / length;
        const back = side < 0 ? 9.12 + 0.58 * fraction : 8.64 - 0.5 * fraction;
        const inner = half + 0.53;
        return at(from + t, side * (inner + back) / 2 + d * (back - inner) / 3.24);
      } });
    }
  }
  // Bend each curb into the mouth and lower its last stone. The
  // concrete apron shares the outer arc all the way to the gutter.
  const returns = [-1, 1].map(dir => {
    const t = dir < 0 ? left - radius : right + radius;
    const stations = Array.from({ length: 6 }, (_, i) => {
      const angle = i * Math.PI / 10;
      return d => at(t - dir * (radius - d) * Math.sin(angle), -half - radius + (radius - d) * Math.cos(angle));
    });
    sidewalkCurb(mass, stations, 0.31, false, true);
    const rim = stations.map(p => p(0));
    kerbs.ribbon(rim, 0.62, false);
    return rim;
  });
  walks.shape([...returns[0], ...jambs, ...returns[1].reverse()]);
}

// The four mapped crossings break at the centre of the road. Square
// each ladder to its own carriageway and extend the flush landings to
// the through walks. Keep the longer east return open beside The Plot.
function olneyCrossings(paths, roads, { walks, bars, crossingBed }) {
  const granby = roads.find(r => r.id === 47973198);
  const west = roads.find(r => r.id === 20598812);
  const east = roads.find(r => r.id === 20613452);
  function crossing(id, road, left, right) {
    const { pts, width } = paths.find(p => p.id === id);
    const node = road.pts.findIndex(([x, z]) => Math.hypot(x - pts[1][0], z - pts[1][1]) < 0.1);
    const along = edgeFrame(pts[1], road.pts[node + 1]).point;
    const at = (t, d) => along(-d, t);
    const half = road.width / 2;
    // The north zebra is set back from the junction. End the lane
    // markings there instead of leaving short tails inside the box.
    if (id === 1272229008) {
      crossingBed.shape([at(-half, width / 2), at(half, width / 2),
        at(half, 5.6), at(-half, 5.6)]);
    }
    paintLadder(crossingBed, bars, at, width, -half, half);
    for (const end of [-left, right]) {
      walks.ribbon([at(Math.sign(end) * half, 0), at(end, 0)], width, false);
    }
  }
  crossing(1272229009, west, 7.2, 7.4);
  crossing(1272229011, east, 6.2, 11.8);
  // Orient both Granby tangents northward, so positive offsets
  // always run towards the historic row on the west bank.
  crossing(1272229008, granby, 6.9, 5.9);
  crossing(1272229010, granby, 5.5, 7.8);
}

// Granby turns at the east leg of Wilson. Keep the tree on the wide
// corner, then ease out to a loading bay in the gap before the doors.
function autoRow(granby, walk, i, corner, { borders, landings, white }, kerbs, asphalt, mass) {
  const { point, length } = edgeFrame(granby.pts[i], granby.pts[i + 1]);
  const half = granby.width / 2;
  const taper = (t, sign) => Array.from({ length: 9 }, (_, j) => {
    const u = j / 8;
    return point(t + sign * 4.2 * u, half + 1.46 * u * u * (3 - 2 * u));
  });
  // Mitre the two offsets at Wilson. Run the granite continuously
  // from the crossing flare, through the bend and along the bay.
  const approach = edgeFrame(granby.pts[i - 1], granby.pts[i]);
  const [x, z] = granby.pts[i];
  const [a, b] = approach.point(approach.length, 1);
  const [c, e] = point(0, 1);
  const scale = half / (1 + (a - x) * (c - x) + (b - z) * (e - z));
  const join = [x + (a + c - 2 * x) * scale, z + (b + e - 2 * z) * scale];
  const bank = [join, ...taper(1.2, 1), ...taper(21.6, -1).reverse(), point(length, half)];
  asphalt.shape([point(0, half - 0.6), ...bank, point(length, half - 0.6)]);
  const lip = [...corner, ...bank];
  kerbs.ribbon(lip, 0.72, false);
  banks(mass, borders, lip, 0, [1]);
  for (const t of [5.4, 11.4, 17.4]) white.ribbon([point(t, 3.84), point(t, 5.02)], 0.1, false);

  // Fit the aprons to the shop wall. The walk converges on the wall
  // so each file of flags has a slightly different length.
  const path = edgeFrame(walk[1], walk[2]);
  for (const [t, width] of [[10.4, 2.86], [17.82, 5.46]]) {
    landings.push({ width, length: 0.94, files: width > 3 ? 4 : 2, at(s, d) {
      const [x, z] = path.point(t - 2.69 - d, 1.2);
      const [u, v] = point(t - d, 9.22);
      return [x + (u - x) * s / 0.94, z + (v - z) * s / 0.94];
    } });
  }
}

// Parallel parking on the west side of Auto Row. Fit the short bay
// between the two Olney trees and the longer one south of Starke.
// Keep the lane edge straight and run the gutter around each shoulder.
function artsBank(granby, { borders, walks, white }, kerbs, asphalt, mass) {
  const bank = [];
  curbRuns(granby, [[-269, -104]], -1, (a, b, side, half, start) => {
    const { point, length } = edgeFrame(a, b);
    const at = (s, d = 0) => point(s, side * (half + d));
    const olney = b[1] === granby.pts[12][1];
    const starke = a[1] === granby.pts[10][1];
    // The way runs north. Prepend each south-facing span so the
    // shared joints and the gutter follow one continuous southbound run.
    bank.unshift(at(length));
    // One loading space follows the straight length between the two
    // bends beside the paired showroom doors. Keep both tapers off
    // the wider landing at the south end of the block.
    const shops = a[1] === granby.pts[8][1];
    if (!olney && !starke && !shops) return;
    // At Starke fit three full berths between the two changes of
    // bearing. Leave a straight joint before the stone run at each end.
    const [count, pitch, depth, run] = olney ? [1, 6, 1.52, 2.48]
      : starke ? [3, 6.18, 1.79, 3.84] : [1, 6.42, 1.62, 3.84];
    const first = shops ? (length - pitch) / 2 : olney ? 10.95 : 5.32;
    const last = first + count * pitch;
    const bend = parkingShoulder(at, 0, depth, run);
    const shoulder = (s, dir) => olney ? Array.from({ length: 9 }, (_, j) => {
      const t = j / 8;
      return at(s + dir * run * (1 - t), depth * t * t * (3 - 2 * t));
    }) : bend(s + dir * run, -dir);
    const rim = [...shoulder(first, -1), ...shoulder(last, 1).reverse()];
    asphalt.shape([at(first - run, -0.4), ...rim, at(last + run, -0.4)]);
    bank.unshift(...rim);
    if (start) bank.unshift(at(0));
    for (let j = 0; j <= count; j++) {
      const s = first + j * pitch;
      white.ribbon([at(s, -0.31), at(s, depth - 0.31)], 0.095, false);
    }
  });
  kerbs.ribbon(bank, 0.82, false);
  banks(mass, borders, bank, 0, [-1]);
  stoneGutter(walks, bank, 1);
}

// At the side streets Granby meets each road on a skew. Offset the two
// actual centre lines to find each corner, then run a tangent arc
// between the gutters. Keep the entire pedestrian landing at grade.
function artsWalks(roads, paths, avenues, kerbs, asphalt, edge, mass) {
  const { brick, walks, borders, downtown } = avenues;
  const granby = roads.find(r => r.id === 47973198);
  const starkeEnds = {}, laneEnds = {}, northDrive = {}, southDrive = {};
  const wilsonCorner = [], studioCorners = [];
  const loadingLane = 1490455833;
  const returns = new Map([[20608291, starkeEnds], [loadingLane, laneEnds],
    [1557785496, northDrive], [1140671177, southDrive]]);
  const direction = ([x, z], [u, v]) => {
    const length = Math.hypot(u - x, v - z);
    return [(u - x) / length, (v - z) / length];
  };
  const outlets = [20598812, 20613452, 20608291, loadingLane, 1557785496, 1140671177, 757256181, 757256180,
    wilsonId, eastWilsonId, 20612268, 927060638];
  for (const id of outlets) {
    const drive = roads.find(r => r.id === id);
    const pts = id === 757256180 ? drive.pts.slice().reverse() : drive.pts;
    const [origin, away] = pts;
    const [x, z] = origin;
    const i = granby.pts.findIndex(([a, b]) => Math.hypot(a - x, b - z) < 0.1);
    const [u, v] = direction(origin, away);
    const service = drive.kind === 'service';
    const radius = service ? 1.55 : id === 20608291 ? 3.38 : 4.25;
    for (const dir of [-1, 1]) {
      const [a, b] = direction(origin, granby.pts[i + dir]);
      const sine = Math.abs(u * b - v * a);
      // Match each of the staggered Wilson crossings to its own gutters.
      const half = id === eastWilsonId ? (dir > 0 ? wilsonNorth : -wilsonSouth)
        : id === wilsonId && dir < 0 ? 2.05 : drive.width / 2;
      const along = half / sine, out = granby.width / (2 * sine);
      const at = (t, d) => [x + a * (along + t) + u * (out + d), z + b * (along + t) + v * (out + d)];
      const reach = service ? 5.12 : 9.4;
      // The north corner of Addison is clipped by the walk boundary.
      const apron = id === 20612268 && dir > 0 ? 3.1 : 6.5;
      brick.shape([at(0, 0), at(0, reach), at(apron, reach), at(apron, 0)]);
      for (const [layer, inset] of [[kerbs, 0.42], [asphalt, 0]]) {
        const arc = Array.from({ length: 11 }, (_, j) => {
          const angle = j * Math.PI / 20, r = radius - inset;
          return at(radius - r * Math.cos(angle), radius - r * Math.sin(angle));
        });
        layer.shape([at(-0.25, -0.25), ...arc]);
        if (id === wilsonId && dir > 0 && !inset) wilsonCorner.push(...arc.slice(4));
        if (!inset && ((id === eastWilsonId && dir > 0) || (id === 20612268 && dir < 0))) {
          studioCorners.push(arc.slice(6));
        }
      }
      kerbs.ribbon([at(0, radius), at(0, reach)], 0.82, false);
      const ends = returns.get(id);
      if (ends) {
        // The loading entry has less room before the through walk.
        // Drop both returns before reaching the scored concrete.
        const first = service ? 3 : 4;
        const stations = Array.from({ length: 10 - first }, (_, j) => {
          const angle = (j + first) * Math.PI / 20;
          return lip => at(radius - (radius - lip) * Math.cos(angle), radius - (radius - lip) * Math.sin(angle));
        });
        const end = at(radius, 0);
        stations.push(lip => [end[0] - dir * b * lip, end[1] + dir * a * lip]);
        ends[dir > 0 ? 'north' : 'south'] = end[1] - dir * a * granby.width / 2;
        sidewalkCurb(mass, stations, 0.31, true, false);
        borders.push({ stations, width: 0.31 });
      }
    }
  }

  // Carry the east curb right up to both corner returns. The stone
  // gutter follows the straight tangent and dies out before each ramp.
  const [wilson, addison] = studioCorners;
  const rim = [...wilson, ...addison.slice().reverse()];
  kerbs.ribbon(rim, 0.72, false);
  banks(mass, borders, rim, 0, [-1]);
  stoneGutter(walks, [addison.at(-1), wilson.at(-1)], -1);
  const { pts: [north, south] } = paths.find(p => p.id === 1272229005);
  brick.shape([south, wilson.at(-1), addison.at(-1), north]);

  // The two legs of Wilson are staggered by a storefront. Wrap the
  // paving around the recessed corner at 801 and onto the east walk.
  const west = roads.find(r => r.id === wilsonId).pts;
  const fork = roads.find(r => r.id === eastWilsonId).pts[0];
  const turn = granby.pts.findIndex(([x, z]) => Math.hypot(x - fork[0], z - fork[1]) < 0.1);
  const walk = paths.find(r => r.id === 1272229002).pts;
  autoRow(granby, walk, turn, wilsonCorner, avenues, kerbs, asphalt, mass);
  const p = edgeFrame(west[1], west[3]).point;
  brick.shape([p(-3.7, -9.3), p(32, -9.3), p(32, -3.4), p(-3.7, -3.4)]);
  const side = [walk[0], p(13, -5.62), p(31, -5.94)];
  walks.ribbon(side, 2.4, false);
  panels(downtown, side, 2.4);
  const lip = [d => p(2.2, -3.75 - d), d => p(30.84, -3.75 - d)];
  sidewalkCurb(mass, lip, 0.31);
  borders.push({ stations: lip, width: 0.31 });

  // Continue down the shallow bend from the Olney crossing. The
  // uninterrupted arts frontage is on the west. Leave five loading
  // aprons and the Starke crossing open along the east walk.
  artsBank(granby, avenues, kerbs, asphalt, mass);
  const joins = new Set([...returns.values()].flatMap(({ north, south }) => [north, south]));
  for (const side of [-1, 1]) {
    const runs = side < 0
      ? [[-416, granby.pts[turn + 1][1]], [-323, -297]]
      : [[-345, -309], [-269, laneEnds.north], [laneEnds.south, starkeEnds.north],
        [starkeEnds.south, northDrive.north], [northDrive.south, southDrive.north],
        [southDrive.south, -141], [-130, -125], [-115, -104]];
    curbRuns(granby, runs, side, (a, b, bank, half, start, end) => {
      edge(a, b, bank, half, start && !joins.has(a[1]), end && !joins.has(b[1]));
    });
  }
}

// Between Granby and Moseley the two mapped walks are only 8.2 m
// apart. Shift both gutters north as the lane approaches the bend.
// The crosswalk and the two driveways stay flush with the sidewalk.
export const eastWilsonId = 20606552;
const wilsonNorth = 2.68, wilsonSouth = -2.48;

function eastWilson({ pts }, { brick, walks, stalls, grass }, kerbs, asphalt, mass) {
  const { point: p } = edgeFrame(pts[0], pts[2]);
  const north = t => wilsonNorth + Math.max(0, t - 7.4) * 0.027;
  const south = t => wilsonSouth + Math.max(0, t - 7.4) * 0.027;
  const end = edgeFrame(pts[2], pts[3]).point;
  const left = [p(0, north(0)), p(7.4, north(7.4)), p(58, north(58)),
    ...curve(p(61, north(61)), p(67.8, 4.54), p(68.31, 9.34))];
  const right = [p(0, south(0)), p(7.4, south(7.4)), p(59, south(59)), end(12.9, -3.75)];
  asphalt.shape([...left, p(72, 9.34), p(72.1, 1.3), ...right.slice().reverse()]);
  kerbs.ribbon(left, 0.54, false);
  kerbs.ribbon(right, 0.54, false);
  brick.shape([p(8, 2.69), p(61, 4.02), p(68.81, 6.14), p(68.81, 13),
    p(59, 8.33), p(22.5, 7.68), p(8, 5)]);
  brick.shape([p(6, -2.3), p(62, -0.75), p(83, -2.18), p(83, -7.19), p(6, -7.66)]);
  for (const [start, stop, bank] of [[11, 24, north], [33, 57, north],
    [12, 41, south], [53, 58, south]]) {
    curb([p(start, bank(start)), p(stop, bank(stop))], kerbs, mass);
  }

  // Flare the loading entrance behind the corner shop and the
  // opposing parking entrance. Only the returns beyond the sidewalk
  // have raised kerbs.
  for (const [x, side, bank] of [[28.5, 1, north], [47, -1, south]]) {
    const edges = [-1, 1].map(dir => {
      const at = (u, v) => p(x + dir * u, bank(x + dir * u) + v * side);
      const lip = [...curve(at(4.42, 0), at(2.9, 0), at(2.9, 2.05)), at(2.9, 6.52)];
      kerbs.ribbon(lip, 0.52, false);
      if (side < 0 || dir > 0) curb([at(2.9, 4.65), at(2.9, 6.52)], kerbs, mass);
      return [at(4.42, -0.16), ...lip];
    });
    asphalt.shape([...edges[0], ...edges[1].reverse()]);
  }

  // The paved court wraps the jog in the workshop walls. Keep a
  // concrete strip from the Granby return to the doors on the back.
  const turn = curve(p(31.43, 9.37), p(31.43, 12.8), p(35.4, 12.8));
  const apron = [p(23.62, 8.6), p(31.43, 8.6), ...turn,
    p(64.7, 12.8), p(64.7, 24.62), p(44.78, 24.62), p(44.78, 20.2), p(25.88, 19.78),
    p(25.88, 14.12), p(23.62, 14.12)];
  asphalt.shape(apron);
  const verge = [...turn, p(61.5, 12.8)];
  grass.shape([...verge, p(61.5, 8), p(31.43, 7.36)]);
  curb(verge, kerbs, mass);
  walks.shape([p(22.26, 7.1), p(23.71, 7.1), p(23.71, 14.09), p(25.92, 14.09),
    p(25.92, 19.78), p(44.78, 20.2), p(44.78, 24.62), p(64.7, 24.62),
    p(64.7, 26.89), p(43.1, 26.4), p(43.1, 21.85), p(24.4, 21.32), p(24.4, 15.4), p(22.26, 15.4)]);

  // Keep the tree at the bend on a continuous green verge between
  // the Granby walk and the sloping west boundary of the car park.
  const green = [p(6.4, -7.53), p(37.92, -7.53), p(33.26, -31.5), p(0.62, -29.9)];
  grass.shape(green);
  walks.ribbon([...green, green[0]], 0.36, false);

  // Stripe the mapped parking court south of Wilson. Leave the
  // centre open for turning and the corner clear for the walk.
  for (let i = 0; i <= 14; i++) {
    const x = 40 + i * 2.8;
    const rear = -27.9 - (x - 40) * 0.087;
    stalls.ribbon([p(x, rear), p(x, rear + 5.1)], 0.105, false);
    if (i >= 4) stalls.ribbon([p(x, -7.46), p(x, -12.54)], 0.105, false);
  }
  curb([p(51.18, -7.29), p(81.72, -7.29)], kerbs, mass);
  brick.shape([p(50.8, -3.71), p(82.51, -3.09), p(82.51, -7.29), p(50.8, -7.29)]);
}

export const wilsonId = 20606555;

// Measure west along Wilson from the Granby walk. The south walk is
// only 3.4 m off the centre line. Give the carriageway more space on
// the theatre side until it opens out again at the west bend.
export function wilsonStreet({ pts }, { brick, white, walks, grass }, kerbs, asphalt, mass) {
  const { point: p } = edgeFrame(pts[1], pts[3]);
  const north = [p(-7.7, -3.75), p(86, -3.75), p(132, -4.72),
    ...curve(p(136, -4.61), p(147.2, -3.5), p(147.2, 8)), p(147.56, 43),
    ...curve(p(147.56, 44), p(147.56, 46.6), p(151, 46.55))];
  const south = [p(-7.7, 3.75), p(2, 2.05), p(96.5, 1.87), p(107, 2.9),
    ...curve(p(132, 2.25), p(140.3, 2.1), p(140.3, 8)), p(140.3, 43),
    ...curve(p(140.3, 44), p(140.3, 46.6), p(137, 46.48))];
  asphalt.shape([...north, ...south.slice().reverse()]);
  kerbs.ribbon(north, 0.64, false);
  kerbs.ribbon(south, 0.64, false);
  // Leave the alley mouths, parking drives and the Olney crossing flush.
  curb([p(31, -3.75), p(81, -3.75)], kerbs, mass);
  for (const [a, b] of [[6, 41], [53, 58], [67, 96]]) {
    const at = t => p(t, 2.05 - 0.18 * (t - 2) / 94.5);
    curb([at(a), at(b)], kerbs, mass);
  }
  curb([p(147.27, 14), p(147.49, 36)], kerbs, mass);
  curb([p(140.3, 11), p(140.3, 36)], kerbs, mass);
  brick.shape([p(31, -7), p(82, -7), p(82, -3.4), p(31, -3.4)]);
  brick.shape([p(65, 1.6), p(96, 1.6), p(96, 6), p(65, 6)]);
  // The two service lanes approach opposite sides. Round the corners
  // below the through walks and carry the paving to the glass lobby.
  for (const [x, y, side, half] of [[47, 2, 1, 3.75], [62.5, 1.94, 1, 2.3],
    [85.7, -3.75, -1, 2.3], [62, 46.1, -1, 2.3]]) {
    for (const dir of [-1, 1]) {
      const at = (u, v) => p(x + (half + u) * dir, y + v * side);
      const arc = curve(at(2.2, 0), at(0, 0), at(0, 2.2));
      asphalt.shape([at(-0.6, -0.5), ...arc]);
      kerbs.ribbon(arc, 0.6, false);
    }
  }
  brick.shape([p(64, 5), p(72, 5), p(72, 38), p(96, 38), p(96, 46.5), p(64, 46.5)]);
  walks.shape([p(64.7, 30.8), p(71, 30.8), p(71, 41.5), p(64.7, 41.5)]);
  asphalt.shape([p(63, 7.4), p(69.3, 7.4), p(69.1, 29.5), p(63, 29.5)]);
  for (let i = 0; i <= 8; i++) {
    const z = 7.8 + i * 2.65;
    white.ribbon([p(64.52, z), p(69.01, z)], 0.095, false);
  }
  curb([p(69.3, 7.4), p(69.1, 29.5)], kerbs, mass);
  curb([p(66, 46.08), p(99, 45.98), p(134, 46.42)], kerbs, mass);
  // Keep the open lot west of the studios clear. Extend the missing
  // sidewalk along the lawn to meet the Olney crossing at the bend.
  walks.ribbon([p(96.4, 3.4), p(108, 4.6), ...curve(p(132, 3.94), p(138.6, 3.9), p(138.6, 9)),
    p(138.6, 40.7)], 2.4);
  grass.shape([p(97.2, 4.85), p(108, 5.8), ...curve(p(132, 5.14), p(137.4, 5.1), p(137.4, 9)),
    p(137.4, 39.26), p(97.2, 39.55)]);
  grass.shape([p(97.2, 42.26), p(138, 41.82), p(138, 45.92), p(97.2, 45.66)]);
  // Tie the outside of the bend into the two existing sidewalk legs.
  brick.shape([p(88, -6.9), p(141, -7.4), p(150.2, 1.7), p(151.2, 46.7),
    p(146, 46.7), p(146, 0), p(88, -2.2)]);
}

// Fit the parking shoulder between the four tree grilles opposite
// the theatre. The granite stays on the original tangent at each
// tree, then sweeps back to leave a continuous pedestrian strip.
function loftBank(granby, { trees, white, walks, borders }, kerbs, asphalt, mass, start, end) {
  const wells = trees.filter(t => t.granby && t.at[0] > -166 && t.at[0] < -159 &&
    t.at[1] > start[1] && t.at[1] < end[1]).map(t => t.at[1]).sort((a, b) => a - b);
  const lip = [start];
  const at = (z, shift) => {
    const i = granby.pts.findIndex(p => p[1] <= z);
    const [x, a] = granby.pts[i], [u, b] = granby.pts[i - 1];
    return [x + (u - x) * (z - a) / (b - a) + granby.width / 2 + shift, z];
  };
  for (let i = 1; i < wells.length; i++) {
    const a = wells[i - 1] + 1.48, b = wells[i] - 1.48;
    if (b - a < 10.5) continue;
    const taper = (z, dir) => Array.from({ length: 8 }, (_, j) => {
      const t = j / 7;
      return at(z + dir * 2.86 * t, 1.69 * t * t * (3 - 2 * t));
    });
    lip.push(...taper(a, 1), ...taper(b, -1).reverse());
    const first = a + 2.86, last = b - 2.86;
    white.ribbon([at(first, -0.36), at(last, -0.36)], 0.095, false);
    for (const z of [first, last]) white.ribbon([at(z, -0.36), at(z, 1.28)], 0.095, false);
  }
  lip.push(end);
  const stations = lip.map(([x, z], i) => {
    const [u, a] = lip[Math.max(0, i - 1)], [v, b] = lip[Math.min(lip.length - 1, i + 1)];
    const length = Math.hypot(v - u, b - a);
    return d => [x + d * (b - a) / length, z - d * (v - u) / length];
  });
  asphalt.shape([at(start[1], -0.42), ...lip, at(end[1], -0.42)]);
  kerbs.ribbon(lip, 0.56, false);
  sidewalkCurb(mass, stations, 0.31, false, false);
  borders.push({ stations, width: 0.31 });
  stoneGutter(walks, lip, -1);
}

// The two Granby parking aisles flank the lofts. Carry the sidewalk
// across each drive on a flush, flared apron. Keep the kerb returns
// behind the walk and the parallel bays clear of the lane itself.
function loftCourts({ roads, buildings }, { brick, walks, stalls, borders, landings }, kerbs, asphalt, mass) {
  // Keep the clear route on the line of the scored walk. Set the
  // approaches out from the actual recessed doors, including the
  // shared brick strip behind the narrowest end of the pavement.
  const walkX = z => -161.13 + (z - 134.1) * 0.008;
  for (const [id, edge, count] of [[407402857, 1, 4], [407403143, 0, 2]]) {
    const { ring } = buildings.find(b => b.id === id);
    const { point, length } = edgeFrame(ring[edge], ring[edge + 1]);
    brick.shape([point(0, 1.38), point(length, 1.38), point(length, -1.56), point(0, -1.56)]);
    for (let j = 0; j < count; j++) {
      if (id === 407403143) {
        const [a, b, c, d] = loftEntry({ point, length }, j);
        const start = p => [walkX(p[1]) + 1.2, p[1]];
        walks.shape([start(a), a, b, c, d, start(d)]);
        const span = b[0] - start(a)[0];
        landings.push({ length: span, width: 2.92, at(t, offset) {
          const u = t / span, v = 0.5 + offset / 2.92;
          const z = (1 - u) * (a[1] + v * (d[1] - a[1])) + u * (b[1] + v * (c[1] - b[1]));
          return [(walkX(z) + 1.2) * (1 - u) + u * (b[0] + v * (c[0] - b[0])), z];
        } });
        continue;
      }
      const centre = length * (j + 0.5) / count;
      const [x, z] = point(centre, -1.05);
      const span = x - walkX(z) - 1.2;
      landings.push({ width: 2.64, length: span, at(t, d) {
        const u = t / span;
        const [a, b] = point(centre + d * (1.26 - 0.26 * u), -1.05);
        return [(walkX(b) + 1.2) * (1 - u) + a * u, b];
      } });
    }
  }
  for (const id of [408722006, 408722016]) {
    const { pts } = roads.find(r => r.id === id);
    const north = id === 408722006;
    const [[x, z], [u, v]] = north ? pts : pts.slice(-2).reverse();
    const at = (t, d) => [t, z + (t - x) * (v - z) / (u - x) + d];
    // A single continuous concrete crossing, flared at the kerbs.
    // Its end joints coincide with the adjacent Granby slab runs.
    const from = north ? 130.6 : 198.6, to = north ? 137.5 : 205.4;
    const apron = (t, d) => [walkX(t) + d, t];
    const lip = side => {
      const end = side < 0 ? x + 5.47 : -158.42;
      return [at(end, -3.06), apron(from + 0.95, 1.2 * side),
        apron(to - 0.95, 1.2 * side), at(end, 3.06)];
    };
    walks.shape([...lip(-1), ...lip(1).reverse()]);
    landings.push({ length: to - from, width: 2.4, at: (t, d) => apron(from + t, d) });
    for (const sign of [-1, 1]) {
      const depth = north ? (sign < 0 ? 5.92 : 5.65) : 6.02;
      const end = north ? -131.1 : -130.1;
      const edge = t => at(t, sign * depth);
      const start = at(-158.42, sign * 3.06);
      const bend = curve(start, at(-158.42, sign * depth), edge(-155.8));
      const stations = [...bend, edge(end)].map(([px, pz], i) => {
        const a = Math.min(i / (bend.length - 1), 1) * Math.PI / 2;
        return d => [px - d * Math.cos(a), pz + sign * d * Math.sin(a)];
      });
      kerbs.ribbon(stations.map(p => p(0)), 0.61, false);
      sidewalkCurb(mass, stations, 0.28);
      borders.push({ stations, width: 0.28 });
      const finish = at(end, sign * (depth + 1.77));
      brick.shape([...bend, edge(end), finish, at(-159.12, sign * (depth + 1.77)), at(-159.12, sign * 3.06)]);
      // A straight gutter line separates the standing row from the
      // through lane. Stop it at the open east ends of the courts.
      const first = -155.34, last = end - 0.32, pitch = (last - first) / 4;
      stalls.ribbon([at(first, sign * 3.21), at(last, sign * 3.21)], 0.11, false);
      for (let k = 0; k <= 4; k++) {
        const t = first + k * pitch;
        stalls.ribbon([at(t, sign * 3.21), at(t, sign * (depth - 0.38))], 0.11, false);
      }
    }
  }

  // Webster ends opposite the gap between 426 and 436. Fan the
  // carriageway into a short turning head, separated from Granby
  // by a brick forecourt with two broad paths to the service doors.
  const [x, z] = roads.find(r => r.id === 455838338).pts.at(-1);
  const far = curve([x - 3.74, 165.22], [x - 3.74, z - 3.06], [-132.06, z - 3.06]);
  const end = websterReturn([x, z]);
  const near = curve([x - 6, z + 3.06], [x - 3, end[1]], end);
  // Hold a constant radius through the nose, inside the two
  // parallel walks. Ease each shoulder into Webster's straight reach.
  const nose = Array.from({ length: 21 }, (_, i) => {
    const a = i * Math.PI / 20;
    return [-150 - 4.46 * Math.sin(a), z - 4.46 * Math.cos(a)];
  });
  const turn = [
    ...curve([-143.1, z - 3.06], [-145.4, z - 3.06], [-146.6, z - 3.76]),
    ...curve([-146.6, z - 3.76], [-147.8, z - 4.46], nose[0]).slice(1),
    ...nose.slice(1),
    ...curve(nose.at(-1), [-147.8, z + 4.46], [-146.6, z + 3.76]).slice(1),
    ...curve([-146.6, z + 3.76], [-145.4, z + 3.06], [-143.1, z + 3.06]).slice(1),
  ];
  brick.shape([[-161.66, 166.2], [-126.3, 166.2], [-126.1, 181.72], [-161.66, 181.72]]);
  asphalt.shape([...far, ...turn, ...near]);
  curb([[-127.42, 142.76], ...far, turn[0]], kerbs, mass);
  curb([turn.at(-1), ...near], kerbs, mass);
  // Turn a raised granite edge around the bulb. Leave a flush
  // opening at the end of the court and both shortcuts clear.
  kerbs.ribbon(turn, 0.54, false);
  const mid = turn.indexOf(nose[10]);
  for (const arc of [turn.slice(0, mid - 2), turn.slice(mid + 3)]) {
    banks(mass, borders, arc, 0, [-1]);
  }
  for (const d of [167.58, 180.11]) {
    walks.ribbon([[-160.84, d], [-129.23, d]], 1.82, false);
    landings.push({ length: -129.23 - walkX(d) - 1.2, width: 1.82,
      at: (t, offset) => [walkX(d - offset) + 1.2 + t, d - offset] });
  }
  walks.ribbon([[-157.22, 166.3], [-157.22, 181.58]], 0.42, false);
}

// The east gutter eases out along the theatre block and returns to
// Granby's usual width below the marquee. Fit the widened shoulder
// inside the line of existing lanterns. Keep the corner landing flush.
function theatreWalk({ brick, walks, borders, landings }, kerbs, asphalt, mass, buildings, paths) {
  const north = [-164.48, 284];
  // Bring the curb back towards the lane at the marquee. A pair of
  // tangent curves leaves the lanterns on the brick verge throughout.
  const bow = (z, sign) => Array.from({ length: 11 }, (_, i) => {
    const t = z + 0.8 * i;
    return [-163.85 + (t - 294.4) * 0.0046 - 0.27 * (1 - sign * Math.cos(Math.PI * i / 10)), t];
  });
  const edge = [north, ...curve([-164.46, 288], [-164.46, 289.5], [-164.17, 291.2]),
    ...curve([-163.96, 292.5], [-163.86, 293.18], [-163.85, 294.4]),
    ...bow(310, 1), ...bow(334, -1)];
  // Carry a single bowed verge around the two shop entrances. Move
  // the gutter out before the lamp, leaving the full width of brick
  // around the tree well, then ease back towards the theatre shoulder.
  const [startX, startZ] = edge.at(-1);
  const laneX = -164.15, drift = 0.00461;
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    edge.push([startX + drift * i - 0.36 * (1 - Math.cos(Math.PI * t)), startZ + i]);
  }
  const south = edge.at(-1);
  // Keep a broad brick landing opposite the entrance. Taper the
  // shoulder into the road between the two lamp wells, then ease it
  // back to the College approach without pinching the through walk.
  const { ring } = buildings.find(b => b.id === 408721997);
  const fold = theatreEntry(edgeFrame(ring[2], ring[3]));
  const centre = (fold[1][1] + fold[2][1]) / 2;
  const shoulder = Array.from({ length: 37 }, (_, i) => {
    const z = south[1] + i;
    const taper = Math.min(1, Math.max(0, (Math.abs(z - centre) - 3.5) / 14));
    const offset = -0.22 * (1 + Math.cos(Math.PI * taper)) / 2;
    const returnX = (south[0] - laneX) * (1 + Math.cos(Math.PI * Math.min(1, i / 10))) / 2;
    return [laneX + returnX + i * drift + offset, z];
  });
  // Use the same tangent at the return for the road bed, gutter and
  // granite. Carry all three to the diagonal College landing.
  const lip = [...curve(shoulder.at(-1), [-163.95, 394.4], [-164.22, 404.34]).slice(1), [-164.22, 406.12]];
  const bank = [...edge, ...shoulder.slice(1), ...lip];
  asphalt.shape([[-166, 284], ...bank, [-166, 406.12]]);
  brick.shape([...edge, ...shoulder.slice(1), [-164.3, 390], [-157, 390], [-157, 281], [-164.92, 281]]);
  const stations = bank.map(([x, z], i) => d => [x + d, i === bank.length - 1 ? z - 0.31 * d : z]);
  const line = d => stations.map(at => at(d));
  kerbs.shape([...line(0), ...line(0.45).reverse()]);
  sidewalkCurb(mass, stations, 0.32);
  borders.push({ stations, width: 0.32 });
  stoneGutter(walks, [...edge, ...shoulder.slice(1)], -1);
  // Stop each pier band under the through-walk, without leaving
  // loose ends in the brick between the railings and the tree wells.
  for (const z of [342.45, 350.44, 358, 379.86]) {
    walks.ribbon([[-157.47, z], [-159.56, z]], 0.34, false);
  }
  // Cut the fans from the surveyed walk to the new recessed doors.
  // The path changes bearing under the marquee. Interpolate the correct
  // segment at each joint rather than running slabs over the through walk.
  const { pts, width } = paths.find(p => p.id === 625191260);
  const margin = z => {
    const i = z < pts[2][1] ? 3 : 2;
    const [x, a] = pts[i], [u, b] = pts[i - 1];
    return x + (u - x) * (z - a) / (b - a) + width / 2;
  };
  // The outer apron reaches the jambs from the mapped walk. The
  // inner fan follows the folded glass at the same walking height.
  const apron = (a, b, c, d) => {
    const distance = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
    const length = (distance(a, c) + distance(b, d)) / 2;
    const width = distance(a, b);
    const mix = (p, q, t) => p.map((v, i) => v + t * (q[i] - v));
    const at = (t, x) => mix(mix(a, b, 0.5 + x / width), mix(c, d, 0.5 + x / width), t / length);
    walks.shape([a, b, d, c]);
    landings.push({ length, width, at, files: 4 });
  };
  const mouth = ([, z]) => {
    const edgeZ = centre + (z - centre) * 1.29;
    return [margin(edgeZ), edgeZ];
  };
  apron(mouth(fold[0]), mouth(fold[3]), fold[0], fold[3]);
  apron(fold[0], fold[3], fold[1], fold[2]);
  // Splay each landing from the inside edge of the through walk.
  // The northern door sits close to its neighbour's end pier.
  for (const id of [408722001, 408722000]) {
    const { ring } = buildings.find(b => b.id === id);
    const northShop = id === 408722001;
    const wall = northShop ? edgeFrame(ring.at(-1), ring[0]) : edgeFrame(ring[0], ring[1]);
    const [a, b, c, d] = lampDoor(wall, northShop);
    const spread = northShop ? 0.23 : 0.44;
    const from = a[1] + spread, to = d[1] - spread;
    apron([margin(from), from], [margin(to), to], a, d);
    apron(a, d, b, c);
  }
  for (const { id, end, inset, half } of [walkerDoor, roperDoor]) {
    const { ring } = buildings.find(b => b.id === id);
    const wall = edgeFrame(ring[0], ring[end]);
    const mid = wall.length / 2, pitch = wall.length / 5;
    const [x, z] = wall.point(mid, -inset);
    const length = x - margin(z);
    const at = (t, d) => {
      const p = t / length;
      const [u, v] = wall.point(mid + d * (1 + p * (2 * half / pitch - 1)), -inset);
      return [margin(v) * (1 - p) + u * p, v];
    };
    // Turn the paving under the angled sidelights as well as the doors.
    brick.shape([wall.point(mid - pitch / 2), wall.point(mid + pitch / 2),
      wall.point(mid + pitch / 2, -inset), wall.point(mid - pitch / 2, -inset)]);
    walks.shape([at(0, -pitch / 2), at(length, -pitch / 2), at(length, pitch / 2), at(0, pitch / 2)]);
    landings.push({ length, width: pitch, files: 4, at });
    for (let j = 1; j <= 5; j++) {
      const [u, v] = wall.point(j * pitch);
      walks.ribbon([[u, v], [margin(v), v]], 0.28, false);
    }
  }
}

// Distances north along Granby and east into the two yards. Use the
// actual lot lines so the walks terminate at the recessed entrances.
function eastCourts({ buildings, roads, paths }, { brick, walks, grass, borders, landings }, kerbs, asphalt, mass) {
  const lot = id => {
    const { ring } = buildings.find(b => b.id === id);
    const { point, length } = edgeFrame(ring[2], ring[3]);
    return { at: (x, d) => point(x, -d), length };
  };
  const { at: studio, length: frontage } = lot(407402524);
  const { at: motor } = lot(407402586);
  const apron = (at, a, b, d, end) => [at(a, d), at(b, d), at(b, end), at(a, end)];
  // Leave both through walks level across the drives. The pale paving
  // widens at the entrances and ends behind the line of tree wells.
  for (const [at, from, to, depth] of [[studio, -7.2, 28.6, -5.38], [motor, -3.2, 23.1, -4.04]]) {
    brick.shape(apron(at, from, to, depth, 0.14));
    walks.shape(apron(at, 0, 15.2, -1.97, 1.24));
    walks.shape(apron(at, 5.16, 10.05, depth, 0));
  }

  // Align the entrance flags with the skew through walk. The floor
  // behind the display line narrows with the two angled panes.
  const { pts: path, width: walkWidth } = paths.find(p => p.id === 1304315907);
  const { width: opening, depth, splay, inset } = artsEntry;
  const mid = frontage / 2;
  const span = opening + 2 * splay;
  shopLanding(landings, d => studio(mid - d, inset), span, 4, path[3], path[4], walkWidth / 2);
  const half = opening / 2, run = depth - inset;
  const throat = (t, d) => studio(mid + d * (span - 2 * splay * t / run) / opening, inset + t);
  walks.shape([throat(0, -half), throat(0, half), throat(run, half), throat(run, -half)]);
  landings.push({ length: run, width: opening, files: 4, at: throat });

  // Continue the two files of concrete through the drive. Follow the
  // mapped skew of the walk and flare the inset to meet the deeper doors.
  landings.push({ length: 28.6, width: 2.4, at: (t, d) => motor(t - 4.85, -1.53 - 0.009 * t - d) });
  landings.push({ length: 1.92, width: 4.24, at: (t, d) => {
    const half = 2.65 - 0.53 * t / 1.92;
    return motor(7.57 + d * half / 2.12, -0.44 + t);
  } });

  // Ease the loading lane into the first parking aisle. Keep the
  // returns behind the through walk and drop them at the open ends.
  const bend = curve(motor(17.99, 6.31), motor(18.31, 12.78), motor(24.14, 12.74));
  const lip = [motor(17.59, -0.31), ...bend, motor(25.3, 12.76)];
  asphalt.shape([...lip, motor(25.3, 8.3), motor(21.98, 7.84), motor(21.98, -0.31)]);
  // Stop the header before the first perpendicular stall.
  brick.shape([...lip, motor(25.3, 13.32), motor(15.1, 13.32), motor(15.15, -0.31)]);
  const stations = lip.map(([x, z], i) => {
    const [a, b] = lip[Math.max(0, i - 1)], [u, v] = lip[Math.min(lip.length - 1, i + 1)];
    const length = Math.hypot(u - a, v - b);
    return d => [x + (b - v) * d / length, z + (u - a) * d / length];
  });
  kerbs.ribbon(lip, 0.54, false);
  sidewalkCurb(mass, stations, 0.28);
  borders.push({ stations, width: 0.28 });
  landings.push({ length: 7.63, width: 1.66, files: 1,
    at: (t, d) => motor(16.13 + 0.048 * t + d, -0.3 + t) });

  // Break up the uninterrupted strip between the studio and Starke.
  // Each raised return stops before the north-south sidewalk.
  const verge = [
    ...curve(studio(17.1, 0.14), studio(21.91, 0.14), studio(21.91, 4.95)),
    ...curve(studio(22.21, 25.4), studio(22.21, 29.95), studio(17.1, 29.95))];
  grass.shape(verge);
  curb(verge, kerbs, mass);
  walks.ribbon([studio(16.15, -1.88), studio(16.15, 31.4), studio(5.25, 31.4)], 1.73);
  const corner = [
    ...curve(studio(30.55, 0.1), studio(27.12, 0.1), studio(27.12, 3.14)),
    ...curve(studio(27.46, 37.68), studio(27.46, 41), studio(30.82, 41))];
  grass.shape(corner);
  curb(corner, kerbs, mass);
  // The two lots sit at different angles to Starke. Use the actual
  // road edge for both gutters and taper the brick behind the walks.
  const { pts, width } = roads.find(r => r.id === 20608291);
  const { point } = edgeFrame(pts[1], pts[2]);
  function bank(side, end) {
    const start = 1.94;
    const stations = [start, end].map(t => d => point(t, side * (width / 2 + d)));
    kerbs.ribbon(stations.map(p => p(0.15)), 0.64, false);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
    return stations.map(p => p(0));
  }
  const starke = bank(-1, 43.45);
  brick.shape([...starke, studio(32.35, 41.45), studio(31.1, 1.32)]);

  // The showroom's side lane curves into a loading court facing
  // Starke. Carry the brick paving right around the turning head.
  const outside = [motor(-0.23, 30.98), motor(-0.51, 14.2),
    ...curve(motor(-0.57, 10.9), motor(-0.57, 5.89), motor(-6.65, 5.89)),
    ...curve(motor(-17.3, 5.89), motor(-23.94, 5.89), motor(-23.94, 13.33)),
    motor(-23.94, 34.5)];
  asphalt.shape([...outside, motor(-20.38, 34.5), motor(-20.38, 10.8),
    motor(-3.07, 8.28), motor(-2.65, 30.98)]);
  kerbs.ribbon(outside, 0.63, false);
  brick.shape([motor(0.14, -0.32), motor(0.14, 12), ...outside.slice(1, -1),
    motor(-23.94, -0.34)]);
  const inside = [
    ...curve(motor(-5.46, 22), motor(-5.46, 10.98), motor(-10.7, 10.98)),
    ...curve(motor(-13.08, 10.98), motor(-18.62, 10.98), motor(-18.62, 19.22)),
    motor(-18.62, 33), motor(-5.46, 30.3)];
  grass.shape(inside);
  curb([...inside, inside[0]], kerbs, mass);
  walks.ribbon([motor(-2.74, -1.86), motor(-2.74, 3.21), motor(-20.94, 3.21)], 2.12);

  // Meet the north walk on Starke. The two street corners are flush
  // where the crosswalk ends, then rise alongside the loading lane.
  const north = bank(1, 34.66);
  brick.shape([...north, motor(-23.94, 33.82), motor(-23.94, -2.63), motor(-32.2, -2.63)]);
  const bed = [
    ...curve(motor(-29.45, 5.7), motor(-29.45, 1.37), motor(-27.08, 1.37)),
    ...curve(motor(-26.79, 1.37), motor(-24.56, 1.37), motor(-24.56, 5.7)),
    motor(-24.56, 32), motor(-30.64, 32)];
  grass.shape(bed);
  curb([motor(-24.56, 5.7), motor(-24.56, 32)], kerbs, mass);
  walks.ribbon([motor(-20.94, 3.21), motor(-22.96, -1.45)], 2.12);

  // The Plot at Olney. A level checkerboard and brick apron fit
  // between the two trees, ahead of the existing parking aisle.
  brick.shape(apron(motor, 22.9, 48.45, -2.2, 7.44));
  const lawn = [
    ...curve(motor(23.61, 3.04), motor(23.61, 0.13), motor(26.7, 0.13)),
    ...curve(motor(30.15, 0.13), motor(32.5, 0.13), motor(32.5, 2.97)),
    ...curve(motor(32.5, 4.92), motor(32.5, 7.37), motor(29.52, 7.37)),
    ...curve(motor(26.36, 7.37), motor(23.61, 7.37), motor(23.61, 4.69))];
  grass.shape(lawn);
  grass.shape(apron(motor, 42.18, 47.75, 0.12, 7.35));
  walks.shape(apron(motor, 33.04, 41.54, -1.41, 0.55));
  for (let row = 0; row < 8; row++) {
    for (let j = row % 2; j < 8; j += 2) {
      const x = 34.09 + j * 0.8, d = 0.55 + row * 0.8;
      walks.shape(apron(motor, x, x + 0.8, d, d + 0.8));
    }
  }
  // Round the entry to the parking row without crossing the walk.
  const turn = curve(motor(22.27, 3.78), motor(22.27, 7.39), motor(26.45, 7.48));
  asphalt.shape([motor(20.58, 10.21), motor(20.36, 3.78), ...turn, motor(26.45, 10.21)]);
  curb([...turn, motor(46.38, 7.69)], kerbs, mass);
}

// Behind the corner store the south aisle joins the station drive.
// Fit the parking row to the shallow mapped lot and keep the loading
// apron opposite it open, including the step in the brick return.
function storeCourt({ pts, width }, { brick, walks, grass, stalls, borders }, kerbs, asphalt, mass) {
  const [[x, z], [u, v], [end, last]] = pts;
  const at = (t, d) => [t, d + (t <= u ? z + (v - z) * (t - x) / (u - x)
    : v + (last - v) * (t - u) / (end - u))];
  const half = width / 2;
  // Roll the north gutter away from the crossing and around the bay
  // ends. The aisle fans out to meet the turning apron at its far end.
  const nose = curve(at(-159.8, -half), at(-157.68, -half), at(-157.68, -5.13));
  const bank = [...nose, ...curve(at(-157.68, -6.34), at(-157.68, -7.72), at(-156.21, -7.72)),
    at(-131.84, -7.72), ...curve(at(-130.79, -7.72), at(-129.5, -7.72), at(-128.51, -8.76))];
  const tail = curve(at(-134.6, -half), at(-130.08, -half), [-124.9, 222.28]);
  asphalt.shape([...tail, [-120.2, 222.91], [-124.16, 225.06], at(-134.6, 0)]);
  kerbs.ribbon(tail, 0.45, false);
  // Lap the station apron along its diagonal, up to the last stall.
  brick.shape([at(-162.31, -half), ...bank, [-120.84, 210.41], [-117.84, 208.14],
    [-117.84, 206.48], [-121.73, 206.48], [-121.73, 208.06], [-161, 208.06]]);
  kerbs.ribbon(bank.slice(0, 4), 0.47, false);
  curb(bank.slice(3, -4), kerbs, mass);
  kerbs.ribbon(bank.slice(-5), 0.47, false);
  for (let i = 0; i <= 9; i++) {
    const a = -156.18 + i * 2.8;
    stalls.ribbon([at(a, -3.17), at(a, -7.46)], 0.1, false);
  }

  // Keep a paved shortcut between the two parking aisles. The two
  // planting beds share a straight edge with the walk behind the bays.
  for (const [l, r] of [[-157.55, -145.65], [-142.48, -130.14]]) {
    const bed = [...curve([l, 212.45], [l, 210.82], [l + 1.62, 210.82]),
      ...curve([r - 1.62, 210.82], [r, 210.82], [r, 212.45]),
      ...curve(at(r, -12.15), at(r, -10.86), at(r - 1.32, -10.86)),
      ...curve(at(l + 1.32, -10.86), at(l, -10.86), at(l, -12.15))];
    grass.shape(bed);
    kerbs.ribbon([...bed, bed[0]], 0.28, false);
  }
  walks.ribbon([at(-160.52, -9.37), at(-130.11, -9.37)], 1.96, false);
  walks.ribbon([[-144.08, 208.08], at(-144.08, -9.33)], 2.04, false);

  const lip = [at(-159.66, half), at(-150.12, half), at(-143.12, half), at(u, half), at(end, half)];
  const stations = lip.map(([a, b]) => d => [a, b + d]);
  kerbs.ribbon(lip, 0.55, false);
  for (const run of [stations.slice(0, 2), stations.slice(2)]) {
    sidewalkCurb(mass, run, 0.31);
    borders.push({ stations: run, width: 0.31 });
  }
  brick.shape([at(-164.61, half), ...lip, [-130.5, 233.61], [-138.13, 233.61],
    [-138.13, 235.31], [-160.12, 235.31], [-160, 239], [-164.51, 239]]);
  walks.shape([at(-149.79, half), at(-143.29, half), [-144.23, 235.19], [-148.85, 235.19]]);
  walks.ribbon([[-162.27, 237.48], [-162.22, 233.59], [-158.2, 232.46], [-138, 232.32]], 1.49);
  // Shift the through walk toward Granby to align with the narrower
  // arcade walk. Both lips stay flush across the flared driveway.
  walks.shape([at(-162.12, -3.88), at(-159.14, -3.88), at(-159.67, -2.41),
    at(-160.73, 2.41), at(-160.68, 3.88), [-161.08, 237.49], [-163.46, 237.49],
    at(-163.68, 3.88), at(-163.13, 2.41), at(-162.07, -2.41)]);
  // Extend the entrance paving under the two deep canopies.
  walks.shape([[-162.27, 247.91], [-160.73, 248.52], [-158.16, 248.52],
    [-158.16, 253.25], [-160.73, 253.25], [-162.27, 253.86]]);
  walks.shape([[-153.61, 268.35], [-153.21, 266.66], [-153.21, 264.48],
    [-148.24, 264.48], [-148.24, 266.66], [-147.84, 268.35]]);
}

// The lane between the two brick corners crosses the west walk on
// a skew. Join both gutters to the road, keeping the entire ladder
// flush. Begin the raised edge behind the shop jamb on either side.
function diningLane({ pts, width }, crossing, { walks, brick, borders, landings }, kerbs, asphalt, mass) {
  const [rear, mid, street] = pts;
  const centre = x => {
    const [a, b] = x < mid[0] ? [rear, mid] : [mid, street];
    return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]);
  };
  const half = width / 2;
  for (const dir of [-1, 1]) {
    const at = (x, d) => [x, centre(x) + dir * (half + d)];
    const start = dir < 0 ? 144.75 : 154.3;
    // Stop the curved stone just before the full width of the crossing.
    // The two lane edges meet Granby at slightly different angles.
    const [x, z] = dir < 0 ? crossing.pts[0] : crossing.pts.at(-1);
    // The crossing drifts sideways between the middle of the lane
    // and the gutter. Keep both stones outside its full swept width.
    const lip = Math.max(x, mid[0]) + crossing.width / 2 + 0.06;
    const arc = curve([-172.76, start], at(-172.76, 0), at(lip, 0));
    const turn = arc.map(([x, z], i) => d => {
      const a = Math.PI * i / (2 * (arc.length - 1));
      return [x - d * Math.cos(a), z + dir * d * Math.sin(a)];
    });
    asphalt.shape([[-172.22, centre(-172.22)], ...arc, [lip, centre(lip)]]);
    kerbs.shape([...turn.map(f => f(0.43)), ...turn.map(f => f(-0.2)).reverse()]);
    sidewalkCurb(mass, turn, 0.31, false, true);
    borders.push({ stations: turn, width: 0.31 });
    // Cover the full mapped crossing bed so the corners of the pale
    // concrete don't protrude into the brick outside the scored flags.
    const length = Math.abs(z - at(mid[0], 0)[1]);
    landings.push({ width: crossing.width, length, granby: true, at(t, d) {
      const u = t / length;
      const a = x + (mid[0] - x) * u - dir * d;
      return [a, z + (at(a, 0)[1] - z) * u];
    } });

    // The two brick margins taper independently against the long
    // walls. Keep the lowered ends ahead of the rear delivery bays.
    const back = dir < 0 ? -203.86 : -203.95;
    const heel = Math.min(x, mid[0]) - crossing.width / 2 - 0.06;
    const run = [heel, -179.42, -193.6, back].map(x => d => at(x, d));
    const line = run.map(f => f(0));
    brick.shape([...line, [back, dir < 0 ? 145.38 : 154.67], [heel, dir < 0 ? 145.32 : 154.74]]);
    kerbs.ribbon(run.map(f => f(0.1)), 0.52, false);
    sidewalkCurb(mass, run, 0.22);
    borders.push({ stations: run, width: 0.22 });
    walks.shape([at(back, 0), at(back - 3.4, 0), [back - 3.4, dir < 0 ? 145.68 : 154.04],
      [back, dir < 0 ? 145.69 : 154.08]]);
  }
}

// Granby runs north in the data. Join the kerb in walking order so
// it never doubles back at a bend or crosses the brick tree verge.
function theatreBlock(granby, { walks, brick, borders, landings, trees }, kerbs, asphalt, mass, buildings, path) {
  // Shift the tree and its grille together, up the brick verge to
  // the first pier. Leave the entire projecting marquee clear.
  const tree = trees.find(({ granby, at: [x, z] }) => granby && x > -175 && x < -174 && z > 196 && z < 199);
  if (tree) tree.at = [-174.37, 192.15];

  const start = 154.3, end = 236;
  // Drop the kerb just south of the marquee. Follow the surveyed
  // centreline except across the straight mouth of the pull-in.
  const mouth = [200, 203.2];
  const bank = [];
  const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * THREE.MathUtils.clamp(t, 0, 1));
  const breaks = [156, 158, 160, 162, 180, 182, 184, 185, 187, 189, 191, 193, 197.1, 197.9, 198.7, 199.4,
    ...mouth, 207, 208, 209, 210, 211, 214, 215, 216, 217, 218,
    222, 223, 224, 225, 226, 228, 230, 232, 234];
  curbRuns(granby, [[start, end]], -1, (a, b, side, half) => {
    const add = z => {
      const flare = 0.76 * ease(Math.min(z - 185, end - z) / 8);
      const bay = 0.72 * ease(Math.min((z - 197.1) / 2.9, (211 - z) / 4));
      const x = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
      // A shallow parking recess between the two loft tree grilles.
      const parking = 0.54 * ease(Math.min(z - 214, 226 - z) / 4);
      // Widen the shoulder behind the lane return without crossing the
      // bollard line. Fade back to the original tangent at the tree.
      const shops = 0.23 * ease(Math.min(z - start, 185 - z) / 5.7);
      bank.push([x + side * (half + shops + flare + bay + parking), z]);
    };
    if (a[1] <= mouth[0] || a[1] >= mouth[1]) add(a[1]);
    for (const z of breaks) if (z > a[1] && z < b[1]) add(z);
    if (b[1] === end) add(end);
  });
  bank.sort((a, b) => a[1] - b[1]);
  // Keep the kerb and its brick course normal to the bend. A
  // continuous strip of gutter remains visible beside the asphalt.
  const stations = bank.map(([x, z], i) => {
    const [a, b] = bank[Math.max(0, i - 1)], [u, v] = bank[Math.min(bank.length - 1, i + 1)];
    const scale = 1 / Math.hypot(u - a, v - b);
    return d => [x - (v - b) * scale * d, z + (u - a) * scale * d];
  });
  const lip = stations.map(at => at(-0.22));
  stoneGutter(walks, bank.filter(([, z]) => z <= 185), 1);
  kerbs.shape([...lip, ...stations.map(at => at(0.46)).reverse()]);
  asphalt.shape([[-171, start], ...lip, [-171, end]]);
  const [left, right] = mouth.map(z => bank.findIndex(p => p[1] === z));
  for (const run of [stations.slice(0, left + 1), stations.slice(right)]) {
    sidewalkCurb(mass, run, 0.31, run[0] !== stations[0]);
    borders.push({ stations: run, width: 0.31 });
  }

  // Carry the brick under the recessed doors, including the full
  // depth of the theatre lobby. Clip the returns to the west side of
  // the through walk so its two courses continue past every entrance.
  brick.shape([[-181.7, start], [-172.5, start], [-172.1, 231.4], [-181.7, 231.4]]);
  const walk = z => -177.32 - (z - 155.97) * 0.27 / 108.57;
  for (const id of [407402127, 407402124, 407402121, 407402119]) {
    const { sill, half } = rowEntry(buildings.find(b => b.id === id));
    shopLanding(landings, sill, 2 * half + 0.48, 2, ...path.pts, path.width / 2);
  }
  // Taper the flagstones from the through walk to the gutter.
  const width = mouth[1] - mouth[0];
  const drop = (t, d) => {
    const f = t / 1.2, u = 0.5 - d / width;
    const z = mouth[0] + width * u;
    const x = bank[left][0] + u * (bank[right][0] - bank[left][0]);
    return [(walk(z) + 2.4) * (1 - f) + x * f, z];
  };
  landings.push({ at: drop, width, length: 1.2, files: 3 });
  walks.shape([drop(0, width / 2), drop(1.2, width / 2), drop(1.2, -width / 2), drop(0, -width / 2)]);
  // The apron flares from the paired doors to the stone piers and
  // continues out to the sidewalk. Match its files to the four leaves.
  const lobby = (t, d) => {
    const span = 4.49 + 1.23 * Math.min(1, t / 2.75);
    const z = 199.38 - span * d / 5;
    return [-181.64 + (walk(z) + 181.64) * t / 4.2, z];
  };
  landings.push({ at: lobby, width: 5, length: 4.2, files: 4 });
  for (const z of [196.15, 202.6]) walks.ribbon([[-178.5, z], [-173.98, z]], 0.33, false);
  // Splay each apron from the actual door leaves to the west seam
  // of the through walk. The lot line and sidewalk diverge here.
  const { ring } = buildings.find(b => b.id === 408624607);
  for (const { sill } of loftBays(edgeFrame(ring[5], ring[6]))) {
    const door = edgeFrame(...sill);
    const [x, z] = door.point(door.length / 2);
    const length = walk(z) - x;
    landings.push({ length, width: door.length, files: 2, at(t, d) {
      const [a, b] = door.point(door.length / 2 - d);
      const p = t / length, h = b - 0.54 * d * p;
      return [a + (walk(h) - a) * p, h];
    } });
  }

  // The rear lane fans out from Greens Court into the service yard.
  // Split the raised edge at the mapped diagonal walk to the lofts.
  const turn = [...curve([-233.01, 201.3], [-232.9, 202.77], [-230.76, 202.77]),
    ...curve([-228.86, 202.77], [-227.34, 202.77], [-227.34, 204.18]),
    ...curve([-227.34, 207.96], [-227.34, 209.02], [-226.07, 209.02]),
    ...curve([-225.89, 209.02], [-224.97, 209.02], [-224.97, 210.17]), [-224.97, 212.7]];
  const edge = [[-224.97, 216.8], ...curve([-224.97, 229.33], [-224.97, 233.04], [-221.3, 233.04]),
    [-219.74, 233.04]];
  asphalt.shape([[-234, 201.3], ...turn, ...edge, [-219.74, 234], [-237.94, 234], [-237.94, 226.8], [-234, 226.8]]);
  // Keep both the stage loading door and the path crossing flush.
  kerbs.ribbon(turn, 0.53, false);
  curb(turn.slice(13, 22), kerbs, mass);
  curb(edge, kerbs, mass);
  walks.shape([...edge, [-219.74, 231.5], [-222.6, 231.5], [-222.6, 216.8]]);
  walks.shape([[-225.18, 212.32], [-221.57, 211.54], [-221.57, 217.2], [-225.18, 217.2]]);
  brick.shape([[-233.05, 200.12], [-225.56, 200.12], [-225.56, 207.71],
    [-222.44, 207.71], [-222.44, 214.62], [-233.05, 214.62]]);
}

// Keep the two tree pits and the line of posts on the brick verge.
// Ease the gutter out between the trees and bring it back to the
// crossing tangent before the ramp. The asphalt meets the inner lip.
function metroWalk({ borders, landings }, kerbs, asphalt, mass, granby, walk, ring) {
  curbRuns(granby, [[236, 262]], -1, (a, b, side, half) => {
    const shoulder = z => {
      const t = THREE.MathUtils.clamp(Math.min(z - 242, 257 - z) / 4, 0, 1);
      return 0.16 * (1 - Math.cos(t * Math.PI));
    };
    const cuts = [242, 243, 244, 245, 246, 253, 254, 255, 256, 257];
    const bank = [a[1], ...cuts.filter(z => z > a[1] && z < b[1]), b[1]].map(z => {
      const x = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
      return d => [x + side * (half + shoulder(z) + d), z];
    });
    const edge = d => bank.map(at => at(d));
    kerbs.shape([...edge(-0.28), ...edge(0.42).reverse()]);
    asphalt.shape([a, ...edge(-0.28), b]);
    sidewalkCurb(mass, bank, 0.31, a[1] === 236, b[1] === 262);
    borders.push({ stations: bank, width: 0.31 });
  });

  const front = edgeFrame(ring[12], ring[13]);
  const [[x, z], [u, v]] = walk.pts;
  const seam = h => x + (u - x) * (h - z) / (v - z) - walk.width / 2;
  for (const { door, line } of metroShops(front)) {
    // Flare each threshold from the double doors to the scored walk.
    if (!door) continue;
    const sill = edgeFrame(line[2], line[3]);
    const centre = sill.point(sill.length / 2);
    const length = seam(centre[1]) - centre[0];
    landings.push({ length, width: sill.length, files: 2, at(t, d) {
      const [a, b] = sill.point(sill.length / 2 - d);
      const p = t / length, h = b - 0.42 * p * d;
      return [a + p * (seam(h) - a), h];
    } });
  }
}

// On the Metro corner the two crossing heads leave a short radius
// between them. Centre the turn on their inner edges so the stone
// drops to grade before either tactile pad. Carry the clay around both
// shop fronts, with the scored through walk on top.
function metroCorner({ borders, promenade, downtown }, kerbs, asphalt, mass, paths, westEnd, eastEnd) {
  const [gx, gz] = paths.find(p => p.id === 400685163).pts.at(-1);
  const freemason = paths.find(p => p.id === 400685164).pts;
  const [fx] = freemason[0];
  const lip = ([x, z]) => d => [x, z - 3.5 - d];
  const straight = [lip(westEnd), lip(eastEnd)];
  borders.push({ stations: straight, width: 0.31 });

  const x = fx + 1.66, z = gz + 1.78;
  const rx = -172.05 - x, rz = lip(eastEnd)(0)[1] - z;
  const arc = Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 18;
    return d => [x + (rx - d) * Math.cos(a), z + (rz - d) * Math.sin(a)];
  });
  const bank = [d => [-172.05 - d, 262], ...arc, straight[1]];
  const outer = bank.map(at => at(0));
  asphalt.shape([[-171.5, 262], ...outer, [eastEnd[0], 271], [-171.5, 271]]);
  kerbs.shape([...outer, ...bank.map(at => at(0.31)).reverse()]);
  sidewalkCurb(mass, arc, 0.31);
  borders.push({ stations: bank, width: 0.31 });
  // Continue the clay beneath the splayed display returns.
  promenade.shape([[-180.24, 231.25], [-172, 231.25], [-172, 271],
    [-219.26, 270.39], [-219.26, 264.96], [-179.84, 264.74]]);
  // Broad stone apron across the corner pier between the two ramps.
  panels(downtown, [[gx, gz], ...freemason], 2.4);
}

export const granbyMainId = 20608169;

// Plume to Main. The western walk pinches between the garage and
// the gutter. Follow that wall, then fan back out to the bank steps.
// Stop both raised banks before the mapped crossing on each end.
function mainWalk(roads, { promenade, walks, downtown, borders, landings, crossingBed, bars, yellow, white }, kerbs, asphalt, mass, buildings) {
  const hotel = buildings.find(b => b.id === 408470351).ring;
  const garage = buildings.find(b => b.id === 333925718).ring;
  const granby = roads.find(r => r.id === granbyMainId);
  const [south, north] = granby.pts.slice(1, 3);
  const at = z => [north[0] + (south[0] - north[0]) * (z - north[1]) / (south[1] - north[1]), z];
  // Keep the original ribbon through both junctions. Between them
  // the garage projects toward the street, then the hotel does the
  // same on the opposite side. Taper the two kerbs independently.
  for (const pts of [granby.pts.slice(0, 2), granby.pts.slice(2)]) {
    kerbs.ribbon(pts, granby.width + 0.56);
    asphalt.ribbon(pts, granby.width);
  }
  const half = granby.width / 2;
  // Reserve the width of the flags and the brick gutter against the
  // surveyed shop wall. Ease back to full road width past the stair.
  const section = ([x, z], right) => [z, at(z)[0] - x - 2.29, right];
  const taper = (a, b, start, end, right = half) => Array.from({ length: 5 }, (_, i) => {
    const t = (i + 1) / 6;
    return [a + t * (b - a), start + t * t * (3 - 2 * t) * (end - start), right];
  });
  const first = section(garage[9], half), middle = section(garage[10], half), last = section(garage[11], 3.58);
  // Extra cuts for the return from the shop gutter. Interpolate both
  // margins on the straight run past the long garage wall.
  const returns = Array.from({ length: 7 }, (_, i) => {
    const z = 798 + 14 * i / 6, t = (z - middle[0]) / (last[0] - middle[0]);
    return middle.map((value, j) => THREE.MathUtils.lerp(value, last[j], t));
  });
  const sections = [
    [north[1], half, half], [752.6, half, half], [762, half, half],
    ...taper(762, first[0], half, first[1]), first, middle, ...returns, last,
    ...taper(last[0], 839, last[1], half, 3.56),
    [839, half, 3.55], [844, half, 3.64], [849.7, half, half], [south[1], half, half],
  ];
  // Let the shop gutter bow out opposite the projecting garage.
  // The scored pedestrian strip remains straight past all four doors.
  for (const cut of sections) {
    const z = cut[0];
    cut[2] += 0.43 * THREE.MathUtils.smoothstep(z, 762, first[0]) * (1 - THREE.MathUtils.smoothstep(z, 798, 812));
  }
  const bank = side => sections.map(([z, left, right]) => {
    const x = at(z)[0] + side * (side < 0 ? left : right);
    return d => [x + side * d, z];
  });
  const left = bank(-1), right = bank(1);
  for (const edge of [left, right]) {
    const stations = edge.slice(1, -1);
    sidewalkCurb(mass, stations, 0.28);
    borders.push({ stations, width: 0.28 });
  }
  // Stop before the ramps. Follow the actual carriageway midpoint
  // through the pinch, with a separate white line at the shop gutter.
  const channel = right.slice(2, -3).map(p => p(0));
  stoneGutter(walks, channel, -1);
  white.ribbon(channel.map(([x, z]) => [x - 0.42, z]), 0.11, false);
  for (const shift of [-0.135, 0.135]) {
    yellow.ribbon(sections.slice(1, -2).map(([z, west, east]) =>
      [at(z)[0] + (east - west) / 2 + shift, z]), 0.115, false);
  }
  const outline = [...left, ...right.reverse()];
  kerbs.shape(outline.map(p => p(0.28)));
  asphalt.shape(outline.map(p => p(0)));
  promenade.ribbon([at(749), at(855)], 19, false);
  promenade.shape([[-246, 849], [-208, 846], [-97, 839], [-97, 858], [-246, 855]]);
  const pave = (pts, width) => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  const frontage = garage.slice(9, 12).map(([x, z]) => [x + 0.96, z]);
  const stair = [-175.06, 836.5];
  pave([[-175, 751], [-175, 768], ...frontage, stair, [-175.21, 852]], 1.64);

  const landing = (start, end, width = 6.6, files = 4) => {
    const length = edgeFrame(start(0), end(0)).length;
    const at = (t, d) => {
      const a = start(d), b = end(d);
      return a.map((v, k) => v + (b[k] - v) * t / length);
    };
    walks.shape([start(-width / 2), start(width / 2), end(width / 2), end(-width / 2)]);
    landings.push({ at, length, width, files });
  };
  // Fit the granite to both jambs of each splayed entrance. The
  // last apron flares across the wider setback at the glazed stair.
  for (const { i, x, entry, reveal } of garageBays(garage)) {
    if (!entry) continue;
    const lip = i === 12 ? edgeFrame(frontage[2], stair) : edgeFrame(frontage[i - 9], frontage[i - 8]);
    const sill = edgeFrame(reveal[2], reveal[3]);
    const mouth = edgeFrame(reveal[1], reveal[4]);
    const jamb = d => mouth.point(mouth.length / 2 - d);
    landing(d => sill.point(sill.length * (0.5 - d / mouth.length)), jamb, mouth.length, 3);
    landing(jamb, d => lip.point(x - d, -0.82), mouth.length, 3);
  }
  const eastWalk = [[-163.12, 749], [-163.71, 810], [-164.72, 829],
    [-165.29, 840.4], [-165.04, 851.6]];
  pave(eastWalk, 1.78);
  const shops = buildings.find(b => b.id === 407402952);
  const flags = edgeFrame(eastWalk[0], eastWalk[1]);
  for (const { entry, mouth } of plumePlan(shops.ring).stores) {
    const sill = edgeFrame(entry[1], entry[2]), lip = edgeFrame(entry[0], entry[3]);
    const jamb = d => lip.point(mouth - d);
    const station = (jamb(0)[1] - eastWalk[0][1]) * flags.length / (eastWalk[1][1] - eastWalk[0][1]);
    landing(d => sill.point(sill.length * (0.5 - d / lip.length)), jamb, lip.length, 3);
    landing(jamb, d => flags.point(station + d, 0.89), lip.length, 3);
  }
  // Follow the two glass faces under the canopy. A straight strip
  // of brick from Main leaves an unpaved wedge beside the corner.
  const entry = edgeFrame(hotel[1], hotel[2]);
  promenade.shape([hotel[3], hotel[2], hotel[1], hotel[0], [-130, 848], [-164, 847]]);
  const streetWalk = [[-160.05, 854.06], [-138, 854.45], [-97, 855.12]];
  const canopy = [[-165.2, 845.8], [-160.4, 845.95], [-134, 846.7]];
  pave(streetWalk, 2.4);
  pave(canopy, 2.8);
  // Cut both ends of the entrance flags against the through walks.
  // The upper run starts at the actual sill of the paired doors.
  const axis = entry.point(hotelDoorAxis);
  const across = (a, b, offset) => {
    const walk = edgeFrame(a, b);
    const t = (axis[0] - a[0]) * walk.length / (b[0] - a[0]);
    return d => walk.point(t + d, offset);
  };
  landing(d => entry.point(hotelDoorAxis - d), across(canopy[1], canopy[2], 1.4));
  landing(across(canopy[1], canopy[2], -1.4), across(streetWalk[0], streetWalk[1], 1.2));
  // Meet the Boush flags with one course. Narrow the field past the
  // garage return, then follow the bank wall up to the Granby ramp.
  promenade.shape([[-249, 844.41], [-245.8, 844.41], [-209.6, 849.8],
    [-209.6, 853.96], [-249, 853.6]]);
  const route = [[-248, 852], [-234, 852.04], [-218.74, 852.05], [-208.6, 852.54], [-177.1, 852.95]];
  const start = downtown.length;
  pave(route, 2.24);
  for (const run of downtown.slice(start)) run.promenade = true;

  // The crossing is skew to Main. Run the ladder between the two
  // dropped kerbs and fit the south landing to the opposite sidewalk.
  const cross = (z, d) => [-236.5 - (z - 858) * 0.4 + d, z];
  paintLadder(crossingBed, bars, cross, 3.2, 853.78, 862.36);
  landings.push({ at: (t, d) => cross(862.36 + t, d), width: 3.2, length: 5.62 });

  // Carry the opposite walk through the mouth of each drive at grade.
  // Break the raised edges at the crossing landings, including the
  // diagonal connection beyond the bank.
  promenade.shape([[-245, 861], [-97, 865], [-97, 870], [-245, 871]]);
  pave([[-245, 869.01], [-234.43, 869.11], [-179.8, 870.78],
    [-164.1, 867.92], [-157.51, 867.51], [-138.4, 867.93], [-98.17, 869.1]], 2.4);
  const west = [[-231, 857.92], [-218.74, 857.91], [-183, 859.11]];
  const east = [[-156.4, 860.28], [-142.21, 861.07], [-137.96, 861.14],
    [-119.1, 861.45], [-103, 862.01]];
  const gutter = [[-249, 853.6], [-244, 853.66], [-237.25, 853.68]];
  kerbs.ribbon(gutter, 0.68, false);
  const stations = gutter.map(([x, z]) => d => [x, z + 0.15 - d]);
  sidewalkCurb(mass, stations, 0.3, false, true);
  borders.push({ stations, width: 0.3 });
  banks(mass, borders, [[-232.52, 857.93], ...west, [-177.5, 859.29]], 8.5, [1]);
  banks(mass, borders, [[-157.95, 860.19], ...east], 8.5, [1]);
  banks(mass, borders, west, 8.5, [-1]);
  banks(mass, borders, east.slice(0, 2), 8.5, [-1]);
  banks(mass, borders, [[-134.4, 861.2], ...east.slice(3)], 8.5, [-1]);

  // Follow Main's grade in plan. The bank corner is entirely within
  // the crossing. On the hotel side a short raised return fits between
  // the two ramps, with a brick header concentric to the asphalt.
  for (const side of [-1, 1]) {
    const radius = side < 0 ? 1.55 : 2.45;
    const x = south[0] + side * granby.width / 2;
    const z = side < 0 ? 855.11 : 855.48;
    const slope = side < 0 ? 0.026 : 0.055;
    const arc = Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI / 16;
      return d => {
        const dx = side * (radius - (radius - d) * Math.cos(a));
        return [x + dx, z + dx * slope - radius + (radius - d) * Math.sin(a)];
      };
    });
    const corner = d => [[south[0], z - radius], ...arc.map(p => p(d)),
      [x + side * radius, 858], [south[0], 858]];
    kerbs.shape(corner(0.32));
    asphalt.shape(corner(0));
    if (side > 0) {
      const stations = [...arc.slice(2), d => [-161.46, 855.76 - d]];
      sidewalkCurb(mass, stations, 0.31);
      borders.push({ stations, width: 0.31 });
    }
  }
}

// Continue the brick aprons around the Granby blocks to City Hall.
// The mapped walks cut independent scored runs through the herringbone.
// Project each side of a shop entrance separately onto the scored
// walk. The outer row of flags follows the footway even at a skew.
function shopLanding(landings, sill, width, files, a, b, halfWalk) {
  const walk = edgeFrame(a, b);
  const [px, pz] = walk.point(0, -halfWalk);
  const nx = walk.nx, nz = (a[0] - b[0]) / walk.length;
  const distance = (x, z) => (px - x) * nx + (pz - z) * nz;
  const length = distance(...sill(0));
  landings.push({ width, length, files, at(t, d) {
    const [x, z] = sill(d);
    const shift = distance(x, z) * t / length;
    return [x + nx * shift, z + nz * shift];
  } });
}

// Two tangent arcs from the travel lane to a parallel parking bay.
// Use the same stations for the asphalt, gutter and curb stones.
function parkingShoulder(point, lane, depth, run) {
  const radius = (run * run + depth * depth) / (4 * depth);
  const angle = 2 * Math.atan2(depth, run);
  return (t, sign) => Array.from({ length: 13 }, (_, i) => {
    const a = angle * Math.min(i, 12 - i) / 6;
    const u = radius * Math.sin(a), v = radius * (1 - Math.cos(a));
    return point(t + sign * (i <= 6 ? u : run - u), lane + (i <= 6 ? v : depth - v));
  });
}

function savoyWalk({ borders, walks, white, trees, downtown, landings }, mass, kerbs, asphalt, buildings, shadows, street) {
  const start = [-167.85, 677.6], end = [-168.65, 728.5];
  const { point, length } = edgeFrame(start, end);
  white.ribbon([point(0, -3.42), point(length, -3.42)], 0.12, false);
  banks(mass, borders, [start, end], 7.5, [-1]);

  // Fit the flags between the two shop lines and the tree grates.
  // The last run narrows against the projecting Plume corner.
  const line = [[-174.6, 676.84], [-174.8, 680.2], [-174.94, 689.3],
    [-174.3, 702], [-174.36, 728.68], [-174.94, 738.1]];
  const flags = [];
  walks.ribbon(line, 2.24, false);
  panels(flags, line, 2.24);
  for (const run of flags) downtown.push({ ...run, promenade: true });
  for (const [id, i] of [[613609605, 1], [613609606, 2]]) {
    const { width, sill } = savoyEntrance(buildings.find(b => b.id === id));
    shopLanding(landings, sill, width, 4, line[i], line[i + 1], 1.12);
    const [x, z] = sill(0), [u, v] = sill(-1);
    shadows.pad(x, street, z, width, 0.48, Math.atan2(z - v, u - x), 0.72, 0.46);
  }
  const turn = Math.atan2(start[1] - end[1], end[0] - start[0]);
  for (const t of [2.82, 8.86]) {
    trees.push({ id: -1000 - trees.length, at: point(t, -4.84), granby: { turn }, clearance: 3.68, size: 0.81 });
  }

  // The east walk diverges from the carriageway towards Plume. Keep
  // the lane straight, widening the parking pocket with the frontage.
  // Both returns settle back on the lane before the crossing ramps.
  const lane = 3.75, first = 11.5, pitch = 6.4, last = first + 4 * pitch;
  const depth = t => 2.12 + 0.42 * (t - first) / (last - first);
  const enter = first - 5.16, leave = last + 6.42;
  const north = parkingShoulder(point, lane, depth(first), first - enter);
  const south = parkingShoulder(point, lane, depth(last), leave - last);
  const edge = [point(0, lane), ...north(enter, 1), ...south(leave, -1).reverse(), point(length, lane)];
  asphalt.shape([point(0, 3), ...edge, point(length, 3)]);
  kerbs.ribbon(edge, 0.62, false);
  banks(mass, borders, edge, 0, [1]);
  stoneGutter(walks, edge, -1);
  for (const [a, b] of [[0, enter], [leave, length]]) {
    white.ribbon([point(a, 3.42), point(b, 3.42)], 0.12, false);
  }
  for (let j = 0; j <= 4; j++) {
    const t = first + pitch * j;
    white.ribbon([point(t, lane), point(t, lane + depth(t) - 0.39)], 0.105, false);
    white.ribbon([point(t - (j ? 0.74 : 0), lane), point(t + (j < 4 ? 0.74 : 0), lane)], 0.105, false);
  }
}

function cityHallWalk(paths, avenues, mass, kerbs, asphalt, buildings, shadows, street) {
  const tower = buildings.find(b => b.id === 407401854).ring;
  const { promenade, walks, downtown, borders, landings, crossingBed } = avenues;
  promenade.shape([[-244, 684], [-169, 671], [-73, 656], [-34, 651],
    [-31, 669], [-65, 675], [-62, 721], [-39, 719], [-37, 732], [-245, 749]]);
  for (const id of [392769159, 611709203, 613609596, 613609597]) {
    const { pts, width } = paths.find(p => p.id === id);
    if (id !== 613609597) {
      walks.ribbon(pts, width, false);
      panels(downtown, pts, width);
      continue;
    }
    // Keep the outer edge over the mapped bend. Ease only the inside
    // of the turn so the paving widens on the way to the Plume ramp.
    const [ramp, knee, next] = pts.slice(-4);
    const start = edgeFrame(knee, ramp).point(3.72);
    const end = edgeFrame(knee, next).point(3.72);
    const curve = Array.from({ length: 5 }, (_, j) => {
      const t = j / 4, v = 1 - t;
      return knee.map((x, k) => v * v * start[k] + 2 * t * v * x + t * t * end[k]);
    });
    walks.ribbon([...pts.slice(0, -3), ...curve, ...pts.slice(-2)], width, false);
    panels(downtown, [...pts.slice(0, -3), start], width);
    const flare = knee.map((x, k) => x - curve[2][k]);
    const bend = [];
    panels(bend, curve, width);
    bend.forEach((run, j) => {
      const { at, half, length } = run;
      run.at = (t, d) => {
        const u = (j + Math.max(0, Math.min(1, t / length))) / bend.length;
        const spread = 4 * u * (1 - u) * Math.max(0, -d / half);
        return at(t, d).map((x, k) => x + flare[k] * spread);
      };
    });
    downtown.push(...bend);
    panels(downtown, [end, ...pts.slice(-2)], width);
  }

  // Carry the entrance landing out to the through walk. Its inner
  // edge is square to the steps, its outer edge follows the survey
  // line, which diverges slightly from the base of the tower.
  const { point, length } = edgeFrame(tower[2], tower[3]);
  const [a, b] = paths.find(p => p.id === 613609597).pts.slice(-3);
  const width = length / 3;
  const [x, z] = point(length / 2);
  shopLanding(landings, d => point(length / 2 - d), width, 9, a, b, 1.2);
  shadows.pad(x, street, z, width + 1.04, 0.34, Math.atan2(tower[2][1] - tower[3][1],
    tower[3][0] - tower[2][0]), 0.86, 0.5);

  // The Granby and City Hall gutters meet at an offset junction.
  // Fit the south returns to the two ramp openings and keep the
  // paint in the road, clear of the scored sidewalk on the corner.
  granbyReturn(mass, borders, kerbs, crossingBed, -171.57, 671.94, -1, 1, 0.155, 2.06);
  granbyReturn(mass, borders, kerbs, crossingBed, -164.06, 672.8, 1, 1, -0.01, 1.78);
  granbyCrossing(avenues, [-171.57, 675.34], [-164.06, 674.29], 3.68, 2.08);
  // The northern crossing node is in the turn lane. Carry the
  // ladder across both carriageways to the joint at the curb, then
  // turn the stone into the existing median approach on City Hall.
  granbyReturn(mass, borders, kerbs, crossingBed, -164.09, 660.44, 1, -1, -0.63, 2.24, true);
  granbyCrossing(avenues, [-159.42, 657.45], [-160.45, 672.8], 3.45, 1.89);
  const turn = [[-157.24, 656.13], [-155.91, 655.39], [-153, 654.86]];
  banks(mass, borders, turn, 0, [1]);
  kerbs.ribbon(turn, 0.58, false);
  savoyWalk(avenues, mass, kerbs, asphalt, buildings, shadows, street);

  // Drop both banks before the mid-block crossing and leave the
  // diagonal approaches to the Plume ladders flush.
  banks(mass, borders, [[-168.75, 734.4], [-168.83, 738.2]], 7.5);
  banks(mass, borders, [[-244, 679.67], [-215.5, 675], [-178.2, 669.14]], 7.5, [-1]);
  banks(mass, borders, [[-156.8, 667.35], [-153, 667.3], [-108, 660.5], [-88.12, 657.41]], 10.85, [-1]);
  banks(mass, borders, [[-83.57, 656.69], [-71.2, 654.8]], 10.85, [-1]);
  banks(mass, borders, [[-235.2, 748.69], [-178, 745.17]], 7.5, [1]);
  banks(mass, borders, [[-160.5, 743.66], [-146.5, 741.6], [-121.9, 739.3], [-83.06, 736.46]], 8.5, [1]);
  banks(mass, borders, [[-78.51, 736.1], [-46.5, 733.57]], 8.5, [1]);
}

// The two courts open onto the same skew walk but have different
// depths. Carry the flags from their rear walls to the inside edge
// of the through walk, leaving the brick margins on both sides.
function plumeFrontage({ borders, walks, landings }, kerbs, mass, road, path, wing, shadows, street) {
  for (const [i, j] of [[7, 0], [11, 1]]) {
    const rear = edgeFrame(wing[i], wing[i + 1]);
    const walk = edgeFrame(path.pts[j], path.pts[j + 1]);
    const [x, z] = rear.point(rear.length / 2);
    const [a, b] = walk.point(0, -path.width / 2);
    const [u, v] = walk.point(1, -path.width / 2);
    const t = (x - a) * (u - a) + (z - b) * (v - b);
    const mouth = d => walk.point(t - d, -path.width / 2);
    const width = rear.length - 2.26;
    const [mx, mz] = mouth(0), length = Math.hypot(mx - x, mz - z);
    const at = (s, d) => {
      const [l, m] = rear.point(rear.length / 2 - d);
      const [r, n] = mouth(d);
      return [l + (r - l) * s / length, m + (n - m) * s / length];
    };
    walks.shape([at(0, width / 2), at(length, width / 2), at(length, -width / 2), at(0, -width / 2)]);
    landings.push({ at, width, length, files: 4 });
    shadows.pad(x, street, z, rear.length, 0.52, Math.atan2(wing[i][1] - wing[i + 1][1],
      wing[i + 1][0] - wing[i][0]), 1.24, 0.51);
  }

  // Work west from the crossing. Splay the gutter into the flush
  // end stones before either ramp, with its low point in the road.
  const { point, length } = edgeFrame(road.pts[1], road.pts[2]);
  const edge = (t, d = 0) => point(t, -road.width / 2 - d);
  const from = 2.14, to = length - 2.48;
  kerbs.ribbon([edge(from), edge(to)], 0.74, false);
  banks(mass, borders, [edge(from), edge(to)], 0, [-1]);
  const count = Math.round((to - from) / 2.34), pitch = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const a = from + i * pitch + 0.009, b = a + pitch - 0.018;
    const section = (l, r) => [edge(a, -r), edge(b, -r), edge(b, -l), edge(a, -l)];
    mass.loft(section(0, 0.48), section(0, 0.45), 0, 0.014, FRONTAGE.roofs[1], { cap: true });
    if (!i || i === count - 1) continue;
    mass.loft(section(0, 0.21), section(0, 0.04), 0.014, 0.048, FRONTAGE.roofs[2], { cap: true });
    mass.loft(section(0.26, 0.45), section(0.4, 0.45), 0.014, 0.027, FRONTAGE.roofs[2], { cap: true });
  }
}

// The side streets meet Granby at different angles. Keep the stone
// flush through the paired ramps, then lift the two straight banks
// past the ends of the ladders. Fit the concrete walks into the narrow
// space between the south gutter and the two historic shop corners.
function plumeCorners(avenues, kerbs, mass, road, path, wing, shadows, street, tables) {
  const { promenade, walks, downtown, borders, crossingBed } = avenues;
  promenade.shape([[-236, 749], [-168, 745], [-103, 738], [-103, 748],
    [-149, 751], [-149, 755], [-178, 756], [-206, 755], [-236, 758]]);
  const pave = (line, width) => {
    walks.ribbon(line, width, false);
    panels(downtown, line, width);
  };
  pave([[-235.9, 756.2], [-207.4, 752.77], [-191.1, 751.52], [-175, 750.77]], 2.05);
  pave([[-163.05, 749.64], [-156.4, 748.99], [-149.8, 747.86],
    [-146, 747.32], [-122, 745.12], [-102.75, 743.63]], 2.18);
  pave([[-162.1, 730.84], [-162.64, 737.7]], 2.4);
  plumeFrontage(avenues, kerbs, mass, road, path, wing, shadows, street);

  // Start beyond the lowered Plume ramp. Ease the edge out to the
  // shop gutter, then meet the first garage stone at its actual joint.
  const gutter = [[-160.61, 747.97], [-158.7, 747.77], [-156.4, 747.49],
    [-153.7, 747.04], [-149.8, 746.37], [-146.5, 745.85]];
  const stations = gutter.map(([x, z]) => d => [x, z + d]);
  kerbs.ribbon(gutter, 0.74, false);
  crossingBed.shape([...gutter, [-146.5, 745], [-160.61, 747.12]]);
  sidewalkCurb(mass, stations, 0.31);
  borders.push({ stations, width: 0.31 });

  const turn = (...args) => granbyReturn(mass, borders, kerbs, crossingBed, ...args);
  turn(-172.57, 741.08, -1, -1, 0.062, 2.33);
  turn(-165.08, 740.03, 1, -1, 0.147, 2.11);
  turn(-172.66, 748.74, -1, 1, 0.06, 1.88);
  turn(-165.16, 748.64, 1, 1, -0.147, 2.26);
  granbyCrossing(avenues, [-172.49, 732.08], [-164.98, 731.17], 2.53, 2.91);
  granbyCrossing(avenues, [-175.32, 741.26], [-175.32, 748.77], 3.22, 2.62);

  // Brick crossings on the two Albemarle approaches. Cut both ends
  // and the ramp flags to the same skew while keeping the warning
  // plates centred on the mapped pedestrian axes.
  granbyTable(avenues, tables, [-162.64, 739.68], [-162.64, 748.27], -0.147, 3.21, 2.13);
  granbyTable(avenues, tables, [-172.69, 751.12], [-165.19, 751.12], 0.013, 2.47, 2.01);
}

// Fit the radius to the skew of the side street. Only raise the
// lip where the curve lies entirely between pedestrian landings.
function granbyReturn(mass, borders, kerbs, surface, x, z, sx, sz, slope, radius, raised = false) {
  const at = (u, v) => [x + sx * u, z + sz * v + slope * u];
  const arc = Array.from({ length: 9 }, (_, j) => {
    const angle = j * Math.PI / 16;
    return d => at(radius - (radius - d) * Math.cos(angle), radius - (radius - d) * Math.sin(angle));
  });
  const patch = d => [at(-0.45, -0.45), at(-0.45, radius), ...arc.map(p => p(d)), at(radius, -0.45)];
  kerbs.shape(patch(0.36));
  surface.shape(patch(0));
  if (raised) sidewalkCurb(mass, arc, 0.31);
  borders.push({ stations: arc, width: raised ? 0.31 : 0 });
}

// Carry the granite into each doorway, flaring it between the display
// windows. Interrupt the brick border wherever a landing crosses it.
function collegeEntries(buildings, { landings, borders }, mass) {
  let previous = [-175.01, 440.15];
  for (const shop of [adamsShop, paintedShop]) {
    const { ring } = buildings.find(b => b.id === shop.id);
    const f = edgeFrame(ring[shop.front], ring[(shop.front + 1) % ring.length]);
    const seam = t => f.point(t, 0.43);
    const { depth } = shop;
    for (const { x, half, splay } of shopCuts(f, shop)) {
      const width = 2 * (half + splay);
      const length = depth + 0.65;
      banks(mass, borders, [previous, seam(x - width / 2)], 0, [1], false);
      landings.push({ length, width, files: 3, at(t, d) {
        const flare = Math.min(1, t / (depth - displayInset));
        return f.point(x - d * (half + splay * flare) * 2 / width, t - depth);
      } });
      previous = seam(x + width / 2);
    }
    banks(mass, borders, [previous, seam(f.length)], 0, [1], false);
    previous = seam(f.length);
  }
  // Beyond the last display the brick border turns up each cheek.
  // Stop the door aprons where the scored through walk takes over.
  const shop = buildings.find(b => b.id === awningShop.id).ring;
  const wall = edgeFrame(shop[awningShop.front], shop[awningShop.front + 1]);
  const hotel = buildings.find(b => b.id === 408624585).ring;
  const front = edgeFrame(hotel[5], hotel[6]);
  const entry = (f, door, { depth, half, splay, inset = 0 }, reach) => {
    const width = 2 * (half + splay);
    banks(mass, borders, [previous, f.point(door - width / 2, 0.43)], 0, [1], false);
    landings.push({ width, length: depth + reach, files: 3, at(t, d) {
      const spread = half + splay * Math.min(1, t / (depth - inset));
      return f.point(door - 2 * d * spread / width, t - depth);
    } });
    previous = f.point(door + width / 2, 0.43);
  };
  entry(wall, wall.length / 2, awningShop, 1.28);
  for (const bay of loraineBays(front.length)) entry(front, bay.door, bay, 0.91);
  banks(mass, borders, [previous, front.point(front.length, 0.43)], 0, [1], false);
}

// Match the end of the parking pocket to the first recessed shop.
// Roll into the full-width walk before the threshold, then lower the
// last stone just before the skew crossing at the hotel.
function shopBank({ point }, edge, { promenade, white, borders, walks }, kerbs, asphalt, mass, end, crossing) {
  const at = (t, d = 0) => point(t, -edge - d);
  const start = 10.3, pitch = (end - start) / 5;
  const [middle, heel] = crossing.pts.slice(-2);
  const [x, z] = at(0), [u, v] = at(1);
  const slope = (heel[1] - middle[1]) / (heel[0] - middle[0]);
  const stop = (middle[1] - z + slope * (x - middle[0]) -
    (crossing.width / 2 + 0.12) * Math.hypot(1, slope)) / (v - z - slope * (u - x));
  const enter = parkingShoulder(at, 0, 1.01, 4);
  const leave = parkingShoulder(at, 0, 1.29, 3.55);
  const lip = [[-171.55, 452], ...enter(start - 4, 1), at(start + pitch, 1.29),
    ...leave(end + 3.55, -1).reverse(), at(stop)];
  asphalt.shape([at(4.29, -0.36), ...lip, at(stop, -0.36)]);
  kerbs.ribbon(lip, 0.62, false);
  banks(mass, borders, lip, 0, [-1]);
  stoneGutter(walks, lip, 1);
  for (let j = 0; j <= 5; j++) {
    const t = start + j * pitch;
    white.ribbon([at(t, -0.55), at(t, (j ? 1.29 : 1.01) - 0.36)], 0.095, false);
  }
  promenade.shape([...lip, [-176, lip.at(-1)[1]], [-176, 452]]);
}

// Granby between Market and Tazewell. Keep the through lane straight
// and open two pockets on the east, with a full apron in front of the
// school. All distances run south from the mapped Market junction.
function schoolWalk({ roads, buildings, paths }, avenues, kerbs, asphalt, mass) {
  const { promenade, borders, landings, white } = avenues;
  const road = roads.find(r => r.id === 1217201552);
  const block = edgeFrame(road.pts[7], road.pts[6]);
  const { length, point } = block;
  const edge = road.width / 2;
  collegeEntries(buildings, avenues, mass);
  const corner = buildings.find(b => b.id === 408721992).ring;
  const front = edgeFrame(corner[2], corner[3]);
  const doors = shulmanShops(front.length, true).filter(shop => shop.door);
  const shops = buildings.find(b => b.id === 408721994).ring;
  const display = edgeFrame(shops[0], shops[1]);
  // Leave the full verge beside each entrance. Project both doorway
  // centres onto the road before cutting the intervening parking bay.
  const [x0, z0] = point(0), [x1, z1] = point(1);
  const along = ([x, z]) => (x - x0) * (x1 - x0) + (z - z0) * (z1 - z0);
  const doorAxis = ({ a, b }) => along(front.point((a + b) / 2));
  const startBay = doorAxis(doors[1]) + 2.5, endBay = doorAxis(doors[0]) - 2.5;
  // Align the break between the northern spaces with the recessed
  // door. Carry the straight lip back to the Market corner tangent.
  const entry = along(display.point(display.length / 2));
  const tangent = [-164.05, 452];
  const stations = [tangent];
  // The walk converges on the southern shoulder. Keep a strip of
  // brick between its scored slabs and the back of the granite.
  for (const [start, end, depth] of [[entry - 10.1, entry + 10.1, 1.78], [startBay, endBay, 1.45]]) {
    for (const side of [1, -1]) {
      for (let i = 0; i <= 8; i++) {
        const u = i / 8, t = side > 0 ? u : 1 - u;
        const s = (side > 0 ? start : end - 4) + u * 4;
        stations.push(point(s, edge + depth * t * t * (3 - 2 * t)));
      }
    }
    for (const t of [start + 4, (start + end) / 2, end - 4]) {
      white.ribbon([point(t, edge + 0.1), point(t, edge + depth - 0.18)], 0.09, false);
    }
  }
  // Drop the lip at the near edge of the skew zebra, then resume at
  // grade on its far side up to the tangent of the Tazewell return.
  const crossing = paths.find(p => p.id === 1492977167);
  const narrow = buildings.find(b => b.id === awningShop.id).ring;
  const jamb = edgeFrame(narrow[awningShop.front], narrow[awningShop.front + 1]);
  const throat = along(jamb.point(jamb.length / 2 - awningShop.half - awningShop.splay));
  shopBank(block, edge, avenues, kerbs, asphalt, mass, throat - 3.88, crossing);
  const [near, middle] = crossing.pts;
  const fraction = (near[0] - point(length, edge)[0]) / (near[0] - middle[0]);
  const centre = length + near[1] + fraction * (middle[1] - near[1]) - point(length, edge)[1];
  const stop = centre - crossing.width / 2 - 0.08;
  stations.push(point(stop, edge));
  asphalt.shape([point(along(tangent), edge - 0.4), ...stations, point(stop, edge - 0.4)]);
  kerbs.ribbon(stations, 0.65, false);
  banks(mass, borders, stations, 0, [1]);
  const lip = [point(centre + crossing.width / 2 + 0.08, edge), [-163.41, 521.9 - 1.37]];
  kerbs.ribbon(lip, 0.65, false);
  banks(mass, borders, lip, 0, [1], false);
  // The brick bed extends under the scored through walk. Split the
  // entrance fans at that walk, following its slight skew to Granby.
  const walk = paths.find(p => p.id === 613609610).pts;
  const [x, z] = walk[2], [u, v] = walk[1];
  const axis = h => x + (u - x) * (h - z) / (v - z);
  promenade.shape([tangent, [shops[1][0] + 0.5, tangent[1]],
    [corner[2][0] + 1.3, lip[1][1]], lip[1]]);
  for (const { a, b, depth } of doors) {
    const width = b - a, mid = (a + b) / 2;
    const [sx, sz] = front.point(mid, -depth);
    const reach = sx - axis(sz) - 1.2;
    landings.push({ length: reach, width, files: 3, at(t, d) {
      const [px, pz] = front.point(mid + d, -depth);
      const start = axis(pz) + 1.2;
      return [start + (px - start) * t / reach, pz];
    } });
  }
  const school = buildings.find(b => b.id === 408721990).ring;
  for (const [wall, bays] of [[edgeFrame(school[7], school[0]), 3], [display, 5]]) {
    const half = wall.length / 2, width = wall.length / bays;
    const [door, centre] = wall.point(half, -1.54);
    const reach = door - axis(centre) - 1.2;
    landings.push({ length: reach, width, files: 3, at(t, d) {
      const f = t / reach, h = centre - d;
      const [a, b] = wall.point(half + d * (width - 1.44) / width, -1.54);
      return [axis(h) + 1.2 + (a - axis(h) - 1.2) * f, h + (b - h) * f];
    } });
    // Only the main entrance opens onto the full-width curb.
    // The other fan stops at the through walk beside the lay-by.
    if (wall === display) continue;
    landings.push({ length: 1.78, width: 8.28, files: 4, at(t, d) {
      const h = centre - d, start = point(h - road.pts[7][1], edge + 0.53)[0];
      return [start + (axis(h) - 1.2 - start) * t / 1.78, h];
    } });
  }
}

// The shop walk is narrow, but the opposite side opens into a brick
// forecourt. Keep the cross aisles on the same grid as the colonnade.
function civicWalk({ promenade, walks, downtown, borders, yellow, white, crossingBed, landings, trees },
  kerbs, asphalt, mass, { turf, shrubs, shadows, street }, buildings, granby) {
  const { ring } = buildings.find(b => b.id === 407402951);
  const { point, length } = edgeFrame(ring[6], ring[7]);
  const bay = length / 9;
  // The south arcade opens one of the three end bays onto the garden.
  const end = edgeFrame(ring[3], ring[4]);
  const inner = end.point(2 * end.length / 3)[0];
  promenade.shape([[-163.7, 528.3], [-100, 525.9], [-100, 533], [-146.9, 533],
    [-146.9, 604.5], [inner, 604.5], [inner, 636.2], [-156, 636.2], [-156, 594], [-163.7, 594]]);
  shadows.pad((ring[4][0] + inner) / 2, street, ring[4][1] - 8.5, end.length / 3, 17, 0, 1.3, 0.44);
  promenade.shape([[-214.1, 584], [-178.4, 582], [-178.4, 533], [-171, 531],
    [-171, 588.54], [-214.1, 589.22]]);
  const slabs = [];
  panels(slabs, [[-212.9, 586.06], [-196.1, 585.41], [-177.03, 585.87]], 2.47);
  for (const run of slabs) downtown.push({ ...run, promenade: true });
  for (let j = 0; j <= 9; j++) {
    const garden = j === 1 || j === 2 || j === 7 || j === 8;
    walks.ribbon([point(j * bay, -2.24), point(j * bay, garden ? 2.68 : 8.75)],
      j === 4 || j === 5 ? 0.52 : 0.28, false);
    if (garden) walks.ribbon([point(j * bay, 8.08), point(j * bay, 8.75)], 0.28, false);
  }
  // Two flanking gardens, with a full bay left open in front of
  // the entrance canopy. Keep the long through path clear of both.
  for (const [start, end] of [[0.2, 2.78], [6.22, 8.8]]) {
    const a = bay * start, b = bay * end;
    const lawn = [point(a, 2.68), point(a, 7.3), point(a + 0.78, 8.08),
      point(b - 0.78, 8.08), point(b, 7.3), point(b, 2.68)];
    turf.shape(lawn);
    walks.ribbon([...lawn, lawn[0]], 0.34, false);
    for (let j = 0; j < 15; j++) {
      const [x, z] = point(a + 1.2 + j * (b - a - 2.4) / 14, 3.9 + 0.18 * Math.cos(j * 2));
      const h = 0.48 + 0.1 * Math.cos(j);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(0.84, h, 1.02), x, street + h * 0.54, z, j);
      shadows.disc(x, street, z, 0.55, 0.92, 0.58);
    }
  }
  // Splay the court at both ends to open onto the diagonal approaches.
  const court = [[-154.37, 611.5], [-151.5, 608.63], [-141.2, 608.63], [-140, 609.83],
    [-140, 631.7], [-141.2, 632.9], [-151.5, 632.9], [-154.37, 630.03]];
  turf.shape(court);
  walks.ribbon([...court, court[0]], 0.34, false);
  for (let j = 0; j < 13; j++) {
    const z = 610.86 + 1.65 * j, h = 0.54 + 0.08 * Math.sin(j);
    shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(0.92, h, 1.11), -141.4, street + h * 0.54, z, j);
    shadows.disc(-141.4, street, z, 0.64, 1.08, 0.56);
  }
  const [x, z] = point(length / 2, 1.45);
  shadows.pad(x, street, z, 3.35, 8.1, 0, 1.76, 0.52);

  // Fit the lane and the parking shoulder to the mapped axis between
  // Tazewell and Brooke. Leave the full crossing heads at both ends.
  const north = granby.pts.findIndex(p => p[1] <= 531.81);
  const [x0, z0] = granby.pts[north], [x1, z1] = granby.pts[north - 1];
  const at = (z, offset = 0) => [x0 + (z - z0) * (x1 - x0) / (z1 - z0) + offset, z];
  const lane = granby.width / 2, depth = 2.14, run = 4.8;
  const first = 543, pitch = 6.4, last = first + 5 * pitch;
  const shoulder = parkingShoulder((z, d) => at(z, -d), lane, depth, run);
  const edge = [at(531.81, -lane), ...shoulder(first - run, 1),
    ...shoulder(last + run, -1).reverse(), at(585.93, -lane)];
  asphalt.shape([at(531.81, -2), ...edge, at(585.93, -2)]);
  kerbs.ribbon(edge, 0.52, false);
  banks(mass, borders, edge, 0, [-1]);
  stoneGutter(walks, edge, 1);
  banks(mass, borders, [at(531.81), at(592.67)], granby.width, [1]);
  for (const offset of [-0.135, 0.135]) yellow.ribbon([at(532.4, offset), at(585.56, offset)], 0.115, false);
  white.ribbon([at(532.4, 3.43), at(592.55, 3.43)], 0.14, false);
  for (const [a, b] of [[532.4, first - run], [last + run, 585.56]]) {
    white.ribbon([at(a, -3.43), at(b, -3.43)], 0.14, false);
  }
  for (let j = 0; j <= 5; j++) {
    const z = first + pitch * j;
    white.ribbon([at(z, -lane), at(z, -lane - depth + 0.34)], 0.095, false);
    white.ribbon([at(Math.max(first, z - 0.72), -lane), at(Math.min(last, z + 0.72), -lane)], 0.095, false);
  }

  // Keep the trees in the wide brick ends, outside the through flags.
  // Project each recessed threshold onto the nearest stretch of walk.
  const walk = [[-174.49, 529.23], [-173.92, 533], [-173.92, 536],
    [-175.04, 541], [-175.04, 575], [-174.36, 581.5], [-175.22, 586.39]];
  const shopWalk = [];
  panels(shopWalk, walk, 2.4);
  for (const path of shopWalk) downtown.push({ ...path, promenade: true });
  for (const z of [536.9, 581.4]) {
    trees.push({ id: -1000 - trees.length, at: at(z, -lane - 1.12),
      granby: { turn: -Math.PI / 2 }, clearance: 3.68, size: 0.81 });
  }
  const [a, b] = buildings.find(building => building.id === 408624576).ring;
  const row = edgeFrame(a, b);
  for (const { x, half, depth: inset } of merchantShops(row.length)) {
    const sill = d => row.point(x - d, -inset);
    const i = sill(0)[1] < walk[3][1] ? 2 : 3;
    shopLanding(landings, sill, 2 * half, 3, walk[i], walk[i + 1], 1.2);
  }

  banks(mass, borders, [[-212.9, 591.38], [-196.11, 590.61], [-177.18, 590.87]], 5, [1]);

  granbyReturn(mass, borders, kerbs, crossingBed, -170.91, 519.15, -1, -1, -0.324, 1.72);
  granbyReturn(mass, borders, kerbs, crossingBed, -170.91, 524.38, -1, 1, -0.324, 1.97);
  granbyReturn(mass, borders, kerbs, crossingBed, -163.41, 521.9, 1, -1, 0.436, 1.37);
  granbyReturn(mass, borders, kerbs, crossingBed, -163.41, 527.37, 1, 1, 0.436, 1.45);
  granbyReturn(mass, borders, kerbs, asphalt, -170.93, 588.43, -1, -1, -0.01, 2.5, true);
}

// Turn the shop aprons into Brooke and City Hall. Keep the scored
// through path inside the brick and the two diagonal landings flush.
function brookeWalk(paths, avenues, kerbs, asphalt, mass, buildings) {
  const { promenade, downtown, borders } = avenues;
  promenade.shape([[-214.4, 592.8], [-171, 593.2], [-171.6, 664.1], [-214, 671.6]]);
  promenade.shape([[-163.5, 593], [-155.8, 593], [-155.8, 661.9], [-164.2, 663]]);
  for (const id of [1217203292, 1217203294, 408624564]) {
    const { pts, width } = paths.find(p => p.id === id);
    panels(downtown, pts, width);
  }
  const walk = [[-174.25, 596.37], [-174.25, 614], [-174.74, 620], [-174.74, 661.61]];
  const halfWalk = 1.2;
  panels(downtown, walk, 2 * halfWalk);
  // The shop turns onto Brooke. Project the recessed thresholds to
  // their own sidewalk, with the wide end of the fan at the display.
  const corner = buildings.find(b => b.id === 408624568).ring;
  const [near, far] = paths.find(p => p.id === 1217203292).pts;
  for (const { edge, x, half, depth, opening, inset } of brookeCornerDoors) {
    const { point } = edgeFrame(corner[edge], corner[edge + 1]);
    const [a, b] = edge === 2 ? [far, near] : walk;
    const width = 2 * opening;
    shopLanding(avenues.landings, d => point(x - d, -depth), width, 2, a, b, halfWalk);
    const { at, length } = avenues.landings.at(-1);
    avenues.walks.shape([point(x - half, -inset), at(0, opening), at(0, -opening),
      point(x + half, -inset), at(length, -opening), at(length, opening)]);
  }
  // Follow the splayed glass from the recessed doors out to the
  // shop line. Finish each apron at the through walk, not the gutter.
  for (const [id, steel] of [[408624569, true], [408624571, false]]) {
    const [a, b] = buildings.find(b => b.id === id).ring;
    const { length, point } = edgeFrame(a, b);
    const { centre, half, splay, depth } = brookeEntry(length, steel);
    const width = 2 * (half - splay);
    shopLanding(avenues.landings, d => point(centre - d, -depth), width, 3, walk[2], walk[3], halfWalk);
    const { at, length: run } = avenues.landings.at(-1);
    avenues.walks.shape([point(centre - half, 0), at(0, width / 2), at(0, -width / 2),
      point(centre + half, 0), at(run, -width / 2), at(run, width / 2)]);
  }
  const tower = buildings.find(b => b.id === 408624572).ring;
  // Carry the three tower bays out to the west edge of the through
  // walk. The wall and the walk diverge slightly toward City Hall.
  const front = edgeFrame(tower[2], tower[3]);
  const pitch = (front.length - 1.2) / 3;
  for (let j = 0; j < 3; j++) {
    const u = 0.6 + (j + 0.5) * pitch;
    const length = -175.94 - front.point(u)[0];
    const at = (t, d) => {
      const [x, z] = front.point(u - d);
      return [x + (-175.94 - x) * t / length, z];
    };
    const half = pitch / 2 - 0.42;
    avenues.walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    avenues.landings.push({ at, width: 2 * half, length, files: 4 });
  }

  // The curbside bay ends before the tower entrance. Hold the kerb
  // clear of the scored flags even where the carriageway drifts west.
  const north = [-167.26, 596.83], south = [-167.71, 651.33];
  const lane = edgeFrame(north, south);
  const west = (s, extra = 0) => lane.point(s, -3.75 - extra);
  // The parking edge follows the footway, not the skew of the
  // carriageway. Keep a continuous brick margin behind the granite.
  const lip = walk[2][0] + halfWalk + 0.31 + 0.19;
  const start = 23.4, stall = 6.4, end = start + 3 * stall;
  // Pair circular sweeps at each end of the parking lane. Correct
  // the last tangent for the skew between the road and the paving.
  const shoulder = (s, run) => {
    const depth = west(s)[0] - lip;
    const at = (u, d) => {
      const [x, z] = west(u);
      return [THREE.MathUtils.lerp(x, lip, d / depth), z];
    };
    return parkingShoulder(at, 0, depth, Math.abs(run))(s, Math.sign(run));
  };
  const edge = [west(0), ...shoulder(16.8, start - 16.8),
    ...shoulder(48.8, end - 48.8).reverse(), west(lane.length)];
  asphalt.shape([west(0, -0.42), ...edge, west(lane.length, -0.42)]);
  kerbs.ribbon(edge, 0.53, false);
  banks(mass, borders, edge, 0, [-1]);
  stoneGutter(avenues.walks, edge, 1);
  // Ease the gutter out of the traffic lane between the two ramps.
  // Both ends meet the existing crosswalks at their original widths.
  const taper = (s, direction) => Array.from({ length: 7 }, (_, i) =>
    lane.point(s + direction * i, 3.75 + 0.36 * THREE.MathUtils.smoothstep(i, 0, 6)));
  const east = [...taper(0, 1), ...taper(lane.length, -1).reverse()];
  asphalt.shape([lane.point(0, 3.3), ...east, lane.point(lane.length, 3.3)]);
  kerbs.ribbon(east, 0.52, false);
  banks(mass, borders, east, 0, [1]);
  stoneGutter(avenues.walks, east, -1);
  for (const side of [-1, 1]) {
    const stripe = d => [lane.point(1, side * d), lane.point(lane.length - 1, side * d)];
    avenues.yellow.ribbon(stripe(0.135), 0.115, false);
    avenues.white.ribbon(stripe(3.43), 0.14, false);
  }
  for (let j = 0; j <= 3; j++) {
    const s = start + j * stall;
    const mark = west(s, 0.06);
    avenues.white.ribbon([mark, [lip + 0.22, mark[1]]], 0.095, false);
  }
  banks(mass, borders, [[-167.77, 656.02], [-167.86, 660.55]], 7.5, [-1]);
  banks(mass, borders, [[-167.77, 656.02], [-167.84, 658.2]], 7.5, [1]);
  // Follow the bend in Brooke. The stone eases around the service
  // entrance, leaving the full width of the scored walk alongside it.
  const side = [[-176.83, 593.37], [-180.2, 593.32]];
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    side.push([-180.2 - 5.4 * t, 593.32 - .49 * THREE.MathUtils.smoothstep(t, 0, 1)]);
  }
  side.push([-196.11, 592.7], [-202.2, 592.99]);
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    side.push([-202.2 - 5.4 * t, 592.99 + .25 * t + .16 * THREE.MathUtils.smoothstep(t, 0, 1)]);
  }
  side.push([-212.9, 593.44]);
  avenues.crossingBed.shape([[-176.83, 592.51], ...side, [-212.9, 592.51]]);
  kerbs.ribbon(side, .56, false);
  banks(mass, borders, side, 0, [1]);
  banks(mass, borders, [[-213.13, 674.67], [-179.2, 669.33], [-176.94, 668.95]], 7.5, [1]);

  // Cut the final paving layer back to the curved lip. Both tactile
  // pads meet here, so the entire return stays at crossing height.
  granbyReturn(mass, borders, kerbs, avenues.crossingBed, -170.98, 593.43, -1, 1, -0.01, 1.24);
  granbyReturn(mass, borders, kerbs, asphalt, -171.65, 664.28, -1, -1, 0.16, 1.47, true);

  granbyCrossing(avenues, [-175.12, 588.38], [-174.79, 593.4], 3.9, 1.77);
  granbyCrossing(avenues, [-170.99, 595.08], [-163.49, 594.93], 3.26, 3.88);
  granbyCrossing(avenues, [-171.49, 654.1], [-163.97, 653.21], 3.27, 4.94);
  granbyCrossing(avenues, [-174.76, 664.78], [-175.02, 672.43], 1.99, 3.46);
}

export function granbyStreet({ roads, buildings, paths }, avenues, kerbs, asphalt, mass, garden) {
  // The Waterside lamp rows flank the walks from Freemason to College.
  // Run the bond under the scored flags and stop at the entrance courts.
  // The road and grass cut the clay back to the actual verges.
  const promenade = new Flat();
  promenade.shape([[-180, 280.5], [-171.55, 280.5], [-171.2, 424], [-175.7, 424],
    [-178.1, 421.3], [-178.1, 390.5], [-180, 387.8]]);
  promenade.shape([[-165, 281], [-157, 281], [-157, 397.4], [-125.7, 397.56],
    [-125.7, 405.23], [-157, 405.3], [-157, 429.87], [-164.4, 429.87]]);
  avenues.promenade = promenade;
  mainWalk(roads, avenues, kerbs, asphalt, mass, buildings);
  cityHallWalk(paths, avenues, mass, kerbs, asphalt, buildings, garden.shadows, garden.street);
  plumeCorners(avenues, kerbs, mass, roads.find(r => r.id === 20608235), paths.find(p => p.id === 613609596),
    buildings.find(b => b.id === 613609601).ring, garden.shadows, garden.street, garden.tables);
  const granby = roads.find(r => r.id === 1217201552);
  civicWalk(avenues, kerbs, asphalt, mass, garden, buildings, granby);
  brookeWalk(paths, avenues, kerbs, asphalt, mass, buildings);
  eastCourts({ buildings, roads, paths }, avenues, kerbs, asphalt, mass);
  olneyCourt(roads.find(r => r.id === granbyDrive), avenues, kerbs, asphalt, mass);
  campusWalk(avenues, kerbs, asphalt, mass, paths, garden);
  collegeShops(avenues, kerbs, asphalt, mass, buildings.find(b => b.id === collegeShop.id).ring);
  schoolWalk({ roads, buildings, paths }, avenues, kerbs, asphalt, mass);
  studentCourt(avenues);
  theatreWalk(avenues, kerbs, asphalt, mass, buildings, paths);
  loftCourts({ roads, buildings }, avenues, kerbs, asphalt, mass);
  madisonMews(roads.find(r => r.id === madisonId), avenues, kerbs, asphalt, mass);
  collegeLane(roads, avenues, kerbs, asphalt, mass);
  hotelLane({ roads, paths, buildings }, avenues, kerbs, asphalt, mass);
  studioWalk({ paths, buildings }, avenues);
  charlotteCorners(avenues, kerbs, asphalt, mass);
  charlotteFronts({ paths, buildings, roads }, avenues, kerbs, asphalt, mass);
  westCharlotte(roads, paths, avenues, kerbs, asphalt, mass, garden.turf);
  buteCorner(roads, avenues, kerbs, asphalt, mass);
  // Granite edges run parallel to the mapped lanes. Stop short of the
  // marked crossings, the loading drives and the lane beside the James.
  function edge(a, b, side, half = 3.75, lowerStart, lowerEnd) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const offset = ([x, z], d) => [x + dz * d / len, z - dx * d / len];
    const strip = (l, r) => [offset(a, r), offset(b, r), offset(b, l), offset(a, l)];
    const d = half * side;
    kerbs.shape(strip(d - 0.41, d + 0.41));
    const station = p => width => offset(p, d + side * width);
    const stations = [station(a), station(b)];
    sidewalkCurb(mass, stations, 0.31, lowerStart, lowerEnd);
    const arts = a[1] >= -269 && b[1] <= -104;
    if (arts || (side < 0 && a[1] >= 236)) avenues.borders.push({ stations, width: 0.31 });
  }
  eastWilson(roads.find(r => r.id === eastWilsonId), avenues, kerbs, asphalt, mass);
  wilsonStreet(roads.find(r => r.id === wilsonId), avenues, kerbs, asphalt, mass);
  showroomYard(roads, avenues, kerbs, asphalt, mass, buildings.find(b => b.id === 407402862).ring);
  artsWalks(roads, paths, avenues, kerbs, asphalt, edge, mass);
  artsAprons({ roads, paths, buildings }, avenues, mass);
  workshopAprons({ roads, paths, buildings }, avenues, mass);
  westOlney(roads.find(r => r.id === 20598812), avenues, kerbs, mass, buildings.find(b => b.id === 407402879).ring);
  olneyCrossings(paths, roads, avenues);
  // Four service drives interrupt the theatre block. Follow the mapped
  // centre line at each mouth, easing the asphalt into the side lanes.
  diningLane(roads.find(r => r.id === 408624613), paths.find(p => p.id === 1215394586), avenues, kerbs, asphalt, mass);
  const drives = [408722006, 408722016, 408722019];
  const radius = 1.72;
  const loftEnds = [];
  for (const id of drives) {
    const drive = roads.find(r => r.id === id);
    const { pts, width } = drive;
    if (id === 408722019) storeCourt(drive, avenues, kerbs, asphalt, mass);
    const startsHere = granby.pts.some(([x, z]) => x === pts[0][0] && z === pts[0][1]);
    const [[x, z], [u, v]] = startsHere ? pts : pts.slice(-2).reverse();
    const side = Math.sign(u - x);
    const angle = Math.atan2(v - z, Math.abs(u - x));
    const at = (d, along) => [x + side * (d * Math.cos(angle) - along * Math.sin(angle)),
      z + d * Math.sin(angle) + along * Math.cos(angle)];
    for (const dir of [-1, 1]) {
      const corner = at(3.52, dir * (width / 2 - 0.24));
      const stations = Array.from({ length: 10 }, (_, i) => {
        const a = i * Math.PI / 18;
        return d => at(3.75 + radius - (radius - d) * Math.cos(a),
          dir * (width / 2 + radius - (radius - d) * Math.sin(a)));
      });
      asphalt.shape([corner, ...stations.map(p => p(0))]);
      if ((id === 408722006 && dir === 1) || (id === 408722016 && dir === -1)) {
        loftEnds.push(stations[0](0));
      }
      kerbs.shape([corner, ...stations.map(p => p(0.43))]);
      if (id !== 408722019) {
        // Continue the raised street edge around the mouth, then
        // drop it before the concrete apron and tree-well strip.
        sidewalkCurb(mass, stations, 0.29, false);
        avenues.borders.push({ stations, width: 0.29 });
      }
      kerbs.ribbon([at(5.41, dir * width / 2), at(9, dir * width / 2)], 0.72, false);
    }
  }
  loftBank(granby, avenues, kerbs, asphalt, mass, ...loftEnds);
  const theatrePath = paths.find(p => p.id === 400685163);
  theatreBlock(granby, avenues, kerbs, asphalt, mass, buildings, theatrePath);
  metroWalk(avenues, kerbs, asphalt, mass, granby, theatrePath,
    buildings.find(b => b.id === 408624606).ring);
  for (const side of [-1, 1]) {
    const runs = side < 0
      ? [[71.9, 93.1], [98.84, 102.18], [412.6, 419.94]]
      : [[71.9, 93.1], [98.84, 102.18], [206.7, 222.3], [231.7, 262]];
    curbRuns(granby, runs, side, edge);
  }
  // Metro and the James have separate returns fitted to the crossings.
  for (const dir of [-1, 1]) {
    const x = -168.4 + 3.75, z = 273.9 + dir * 3.5, radius = 4.76;
    const corner = [x - 0.4, z - dir * 0.4];
    const arc = r => Array.from({ length: 13 }, (_, i) => {
      const a = i * Math.PI / 24;
      return [x + radius - r * Math.cos(a), z + dir * (radius - r * Math.sin(a))];
    });
    kerbs.shape([corner, ...arc(radius - 0.46)]);
    asphalt.shape([corner, ...arc(radius)]);
  }
  for (const id of [1492978528, 1585467993]) {
    const { pts, width } = roads.find(r => r.id === id);
    const [a, b] = id === 1492978528 ? [pts[3], pts[2]] : [pts[4], pts[3]];
    edge(a, b, 1, width / 2);
    if (id === 1492978528) {
      metroCorner(avenues, kerbs, asphalt, mass, paths, a, b);
      // Hold a full panel between the curb border and the limestone
      // base. Straighten the mapped walk where it clips the road, then
      // turn the last two panels to meet the scored walk on Granby.
      const lip = [a, b].map(([x, z]) => [x, z + width / 2]);
      kerbs.ribbon(lip, 0.68, false);
      const straight = lip.map(([x, z]) => d => [x, z + d]);
      avenues.borders.push({ stations: straight, width: 0.3 });
      const granbyEnd = paths.find(p => p.id === 625191251).pts.at(-1);
      const [cx] = paths.find(p => p.id === 1492978521).pts.at(-1);
      panels(avenues.downtown, [granbyEnd, [cx, lip[1][1] + 1.61],
        [b[0], lip[1][1] + 1.61], [a[0], lip[0][1] + 1.61]], 2.08);
      avenues.landings.push({ width: 3.2, length: 1.61, granby: true,
        at: (t, d) => [cx - d, lip[1][1] + 1.61 - t] });
      // The asphalt, gutter and soldier course follow the same
      // tangent through the two flush crossing mouths.
      const x = cx + 1.6, radius = -172.19 - x, z = lip[1][1] + radius;
      const turn = Array.from({ length: 13 }, (_, i) => {
        const t = i * Math.PI / 24;
        return d => [x + (radius - d) * Math.sin(t), z - (radius - d) * Math.cos(t)];
      });
      const bank = [straight[1], ...turn, d => [-172.18 - d, 284]];
      kerbs.ribbon(bank.map(p => p(0)), 0.72, false);
      asphalt.shape([[b[0], z - radius - 0.58], ...bank.map(p => p(0)), [-171.4, 284], [-171.4, z - radius - 0.58]]);
      avenues.borders.push({ stations: bank, width: 0.3 });
    } else {
      // Continue the granite past the bend at Walker to the rounded
      // Monticello return. Drop both ends short of the crossing mouths.
      const lip = [a, b, pts[2]].map(([x, z]) => [x, z + width / 2]);
      kerbs.ribbon(lip, 0.72, false);
      const stations = lip.map(([x, z]) => d => [x, z + d]);
      sidewalkCurb(mass, stations, 0.3);
      avenues.borders.push({ stations, width: 0.3 });
    }
  }
  const { brick, walks } = avenues;
  brick.shape([[-220, 264], [-95, 265.9], [-95, 281.2], [-220, 281.1]]);
  walks.ribbon([[-145.2, 266.2], [-145.2, 270.2]], 4.2, false);
}

// Carry the two Boush returns along the bend to the Granby crossing.
// The shop walk narrows at the chamfer, opposite the triangular lawn.
function westCharlotte(roads, paths, { brick, downtown, walks, borders }, kerbs, asphalt, mass, turf) {
  const { pts, width } = roads.find(r => r.id === 159589316);
  const line = pts.filter(([x]) => x >= -206 && x < -180);
  line.push([-179.51, 108.08]);
  const [north, south] = [-1, 1].map(side => {
    const stations = [d => [-226, side > 0 ? 109.65 + d : 104.51 - d],
      ...line.map(([x, z]) => d => [x, z + side * (width / 2 + d)])];
    sidewalkCurb(mass, stations, 0.29, false, true);
    borders.push({ stations, width: 0.29 });
    kerbs.ribbon(stations.map(at => at(0.14)), 0.68, false);
    return stations.map(at => at(0));
  });
  asphalt.shape([...north, ...south.slice().reverse()]);
  brick.shape([...south, [-179.51, 113.35], [-226, 113.25]]);
  panels(downtown, [[-226, 111.51], [-205.83, 111.55], [-196.25, 111.62],
    [-186.9, 111.81], [-181.63, 111.99], [-179.51, 112.02]], 2.06);

  const loop = paths.find(p => p.id === 400685139);
  const [, bend, west, tip, turn] = loop.pts;
  // Follow the return through the Charlotte green as one walk. Both
  // brick borders then share the mitres at the two short end flags.
  panels(downtown, [[-177.68, 70.95], bend, west, tip, turn, [-179.05, 96.75]], loop.width);
  panels(downtown, [[-176.73, 97.98], [-177.1, 103.68]], 2.1);
  const lawn = [[-238.88, 94.17], [-216.32, 83.96], [-178.13, 72.75],
    [-178.26, 94.5], [-179.1, 95.24], [-238.65, 95.32]];
  turf.shape(lawn);
  walks.ribbon([...lawn, lawn[0]], 0.28, false);
  // Follow the gutter back from the ramp, keeping the through-walk
  // between the clipped end of the verge and the signal clear.
  turf.shape([[-242.1, 98.74], [-179.98, 98.74],
    ...curve([-179.98, 98.74], [-179.04, 98.74], [-179.1, 99.76]).slice(1),
    ...curve([-179.36, 103.65], [-179.46, 104.85], [-180.8, 104.79]),
    ...north.slice(0, -1).reverse().map(([x, z]) => [x, z - 0.72]),
    [-237.6, 103.71], [-242.1, 102.56]]);
}

// The restaurant block opens out just past the crossing. Ease the
// channel back to the mapped width before the tree and the driveways.
function charlotteFronts({ paths, buildings, roads }, { landings, borders, walks }, kerbs, asphalt, mass) {
  const road = roads.find(r => r.id === 1217201552);
  for (const side of [-1, 1]) {
    const end = side < 0 ? 144.75 : 129.35;
    const bank = [];
    curbRuns(road, [[115.46, end]], side, (a, b, sign, half) => {
      const add = z => {
        const x = a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
        const flare = THREE.MathUtils.smoothstep(z, 115.46, 120) *
          (1 - THREE.MathUtils.smoothstep(z, end - 6, end));
        bank.push([x + sign * (half + 0.32 * flare), z]);
      };
      add(a[1]);
      for (let j = 1; j < 5; j++) {
        const z = a[1] + (b[1] - a[1]) * j / 5;
        if (z < 121 || z > end - 7) add(z);
      }
      if (b[1] === end) add(end);
    });
    bank.sort((a, b) => a[1] - b[1]);
    const stations = bank.map(([x, z]) => d => [x + side * d, z]);
    const lip = stations.map(at => at(-0.23));
    kerbs.shape([...lip, ...stations.map(at => at(0.42)).reverse()]);
    asphalt.shape([[-169, 115.46], ...lip, [-169, end]]);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  }

  // Align the two west sills with the near edge of the continuous
  // scored walk. Their lot lines turn independently at the party wall.
  const walk = paths.find(p => p.id === 400685162);
  for (const [id, centre, width] of [[408624610, 4.88, 2.28], [408624609, 1.24, 1.8]]) {
    const { ring } = buildings.find(b => b.id === id);
    const { point } = edgeFrame(ring[3], ring[4]);
    shopLanding(landings, d => point(centre - d), width, 2, walk.pts[4], walk.pts[5], walk.width / 2);
  }

  // Link the flush east ramp to the loft walk. Fan a second group
  // of flags from the landing to the angled doors under the gable.
  const { ring } = buildings.find(b => b.id === 407402790);
  const door = edgeFrame(ring[4], ring[5]);
  const join = (start, stop, length) => {
    const at = (t, d) => {
      const a = start(d), b = stop(d);
      return a.map((p, i) => p + (b[i] - p) * t / length);
    };
    walks.shape([start(-1.2), start(1.2), stop(1.2), stop(-1.2)]);
    landings.push({ width: 2.4, length, at });
  };
  // Angle the first joint away from the south jamb, leaving a
  // narrow brick seam between the door fan and the through flags.
  join(d => [-161.3 + d, 115.35 + 0.065 * (d + 1.2)],
    d => [-161.13 + (117 - 134.1) * 0.008 + d, 117], 1.65);
  join(d => [-160.58, 114.23 - d * 0.89], d => door.point(door.length / 2 + d * 0.83), 2.12);
}

// Tie the two narrower Charlotte lanes into Granby. The gutters follow
// the turn at grade through all four crossings, including the rail end.
function charlotteCorners({ brick, walks, promenade, borders, landings }, kerbs, asphalt, mass) {
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const x = -169.79 + side * 3.75 + dir * 0.08;
      const z = 108.54 + dir * 2.5 + (side < 0 ? -0.18 : 0.05);
      const corner = [x - side * 0.47, z - dir * 0.47];
      // The tighter southern corners turn between the two ramp
      // mouths. Keep the edging flush through both crossing fans.
      const radius = dir < 0 ? 3.36 : 112.1 - z;
      const stations = Array.from({ length: 13 }, (_, i) => {
        const t = i * Math.PI / 24;
        return d => [x + side * (radius - (radius - d) * Math.cos(t)),
          z + dir * (radius - (radius - d) * Math.sin(t))];
      });
      if (dir > 0) {
        stations.push(d => [side < 0 ? -176 : -164, z + d]);
        borders.push({ stations, width: 0.31 });
      }
      asphalt.shape([corner, ...stations.map(at => at(0))]);
      kerbs.shape([corner, ...stations.map(at => at(0.47))]);
    }
  }
  // The Charlotte sidewalks turn into wide brick aprons in front
  // of the chamfered entrances. Maintain the concrete through-walk.
  brick.shape([[-178.9, 98.8], [-172, 98.8], [-172, 106.2], [-178.9, 105.9]]);
  brick.shape([[-167, 96.5], [-139, 96.5], [-139, 114.2], [-167, 115.4]]);
  brick.shape([[-201, 110], [-172.8, 110], [-172.8, 115.4], [-201, 113.9]]);
  walks.ribbon([[-178.4, 112.12], [-176.42, 113.84]], 2.18, false);

  // The two rails run against the north walk. On the shop side the
  // curb follows the lane taper between the two dropped crossings.
  const south = [[-160.32, 111.08], [-151.1, 110.8], [-130.4, 110.71]];
  const north = [[-160.36, 100.94], [-138.52, 100.94], [-120.44, 101.01]];
  brick.shape([[-140, 98.32], [-119.66, 98.38], [-119.66, 101.02], [-140, 101.02]]);
  for (const [line, sign] of [[south, 1], [north, -1]]) {
    const stations = line.map(([x, z]) => d => [x, z + sign * d]);
    kerbs.ribbon(stations.map(at => at(0.16)), 0.58, false);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  }
  // A herringbone field inside a running-bond frame, following the
  // chamfer and widening into the entrance alongside the signal.
  brick.shape([[-162.9, 110.8], [-127.48, 110.35], [-127.48, 126.65],
    [-129.46, 126.65], [-129.46, 114.51], [-162.9, 114.48]]);
  promenade.shape([[-162.46, 113.19], [-160.15, 111.63], [-151.1, 111.35],
    [-130.38, 111.26], [-130.38, 113.69], [-157.91, 113.62],
    [-159.73, 115.69], [-159.73, 116.26], [-162.46, 116.26]]);

  // Flare the asphalt around both Webster corners and resume the
  // raised stone only beyond the ramp on the narrow building side.
  for (const side of [-1, 1]) {
    const lip = -123.89 + side * 3.75, r = side < 0 ? 1.98 : 2.34;
    const corner = [lip - side * 0.23, 110.44];
    const turn = d => Array.from({ length: 11 }, (_, j) => {
      const a = Math.PI * j / 20;
      return [lip + side * (r - (r - d) * Math.sin(a)), 110.68 + r - (r - d) * Math.cos(a)];
    });
    asphalt.shape([corner, ...turn(0)]);
    kerbs.shape([corner, ...turn(0.35)]);
  }
  // Bring the Webster walk back to the curb of the loading court.
  // Keep the wall-side strip scored right up to the flush landing.
  const returnEdge = [113.62, 119.4].map(z => d => [-127.64 + (z - 113.62) * 0.006 - d, z]);
  const bend = Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI / 24;
    return d => [-131.1 + (3.53 - d) * Math.cos(angle), 125.28 + (2.3757 - d) * Math.sin(angle)];
  });
  const edge = bend.map(at => at(0));
  asphalt.shape([...edge, [-131.1, 130.68], [-125.6, 130.68], [-125.6, 125.28]]);
  brick.shape([...edge, [-131.1, 125.28]]);
  const stations = [...returnEdge, ...bend];
  sidewalkCurb(mass, stations, 0.28);
  kerbs.ribbon(stations.map(at => at(0.14)), 0.56, false);
  borders.push({ stations, width: 0.28 });
  landings.push({ length: 11.9, width: 0.84, files: 1,
    at: (t, d) => [-128.56 + t * 0.004 + d, 113.38 + t] });
}

// Use the mapped lane as the datum for both curb returns. Its west
// gutter continues along the skew wall to the flush Granby crossing.
function buteCorner(roads, { brick, walks, borders }, kerbs, asphalt, mass) {
  const lane = roads.find(r => r.id === 408722022);
  const bute = roads.find(r => r.id === 20599145);
  const { point } = edgeFrame(lane.pts.at(-1), lane.pts.at(-2));
  const half = lane.width / 2, lip = bute.width / 2;
  for (const side of [-1, 1]) {
    const radius = side < 0 ? 3.12 : 2.58;
    const bank = Array.from({ length: 13 }, (_, i) => d => {
      const a = i * Math.PI / 24;
      return point(lip + radius - (radius - d) * Math.cos(a),
        side * (half + radius - (radius - d) * Math.sin(a)));
    });
    const base = point(lip - 0.45, side * (half - 0.45));
    asphalt.shape([base, ...bank.map(f => f(0))]);
    kerbs.shape([base, ...bank.map(f => f(0.54))]);
    if (side < 0) {
      bank.unshift(d => [-160.14, 62.33 + d], d => [-152.37, 60.15 + d]);
      bank.push(d => point(9.48, -half - d));
    } else {
      // Continue the same gutter down to the Charlotte walk. Fill
      // the taper behind the stone, stopping at the diagonal slabs.
      const next = edgeFrame(lane.pts.at(-2), lane.pts.at(-3));
      bank.push(d => point(19.8, half + d), d => next.point(0, half + d),
        d => next.point(next.length, half + d));
      brick.shape([...bank.map(f => f(0.3)), [-106.4, 98.8], [-115.46, 58.87], [-118.12, 55.31]]);
      borders.push({ stations: bank, width: 0.3 });
    }
    sidewalkCurb(mass, bank, 0.3);
    kerbs.ribbon(bank.map(f => f(0.13)), 0.75, false);
    brick.shape([...bank.map(f => f(0.3)), ...bank.map(f => f(1.14)).reverse()]);
  }
  brick.shape([[-167.1, 64.3], point(3.92, -6.12), point(9.4, -3.32),
    [-126.8, 60.38], [-160, 70.82], [-167.1, 71.92]]);
  walks.ribbon([[-162.9, 67.6], [-158.9, 65.1], point(6.87, -6.12), point(7.54, -4.37)], 2.43, false);
  const turn = [[-166.6, 62.4], [-166.48, 67.51], [-166.19, 66.24], [-165.47, 65.12],
    [-164.46, 64.38], [-161.82, 63.15], [-160.14, 62.49]];
  kerbs.ribbon(turn.slice(1), 0.8, false);
  asphalt.shape(turn);
}
