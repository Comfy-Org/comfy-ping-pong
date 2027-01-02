import { sidewalkCurb } from '../PlazaApproach.js';
import { sideDoorStation } from '../landmarks/ChurchPanels.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { shopCount } from '../landmarks/MarinerShops.js';
import { postalBays } from '../landmarks/PostalHall.js';
import { inletApron } from './BoulevardFrontage.js';
import {
  fenchurchGarden, forkPans, gutterPans, marinerVerge, poseyVerge, sapling,
} from './ChurchVerges.js';
import { driveSill, eastGutter } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// Keep the first joint square to the door and the last on the edge
// of the walk, even when the wall and sidewalk diverge.
function doorApron(landings) {
  return (start, width, a, b, inset, files = 2, aim = start(0)) => {
    const walk = edgeFrame(a, b);
    const [x, z] = start(0);
    const centre = ((aim[0] - a[0]) * (b[0] - a[0]) + (aim[1] - a[1]) * (b[1] - a[1])) / walk.length;
    const [u, v] = walk.point(centre, inset);
    const length = Math.hypot(u - x, v - z);
    landings.push({ width, length, files, at(t, d) {
      const [ax, az] = start(d), [bx, bz] = walk.point(centre + d, inset);
      return [ax + (bx - ax) * t / length, az + (bz - az) * t / length];
    } });
  };
}

// At the Wood bend, extend the two arms across the turning squares.
// Neither the survey nodes nor the paint ends move. The short walk
// across Wood itself fits against the side of the eastern square.
export function reunionWalk(avenues, surfaces, { path, pave, ring, shops, flats, drive }) {
  const { downtown, landings, eastRamps, walks } = avenues;
  const [west, east] = landings.filter(l => l.crossing === 1324813495);
  for (const ramp of [west, east]) {
    const { at, width } = ramp;
    const back = ramp === west ? width / 2 : width;
    ramp.at = (t, d) => at(t - back, d);
    ramp.length += back;
  }
  const { run: [lip, heel], width } = eastRamps.find(r => r.id === 1324744796 && r.last);
  const across = edgeFrame(heel, lip);
  const half = width / 2;
  const seam = d => east.at(half + d, -half);
  // Close the grass sliver between the ramp and the curved curb.
  walks.shape([[379.26, 6.94], [380.52, 6.59], seam(0), east.at(width + 0.72, -half)]);
  const span = edgeFrame(seam(0), lip).length;
  landings.push({ width, length: span, at(t, d) {
    const a = seam(d), b = across.point(across.length, d);
    return a.map((v, i) => v + (b[i] - v) * t / span);
  } });

  // Mitre the brick headers to their own landing edges. The eastern
  // branch leaves the square off-centre to miss the projecting pier.
  const branch = (a, b, rest, width = 2.4) => {
    const first = downtown.length;
    pave([a, ...rest], width);
    const run = downtown[first];
    run.startCut = Math.tan(run.turn + Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2);
  };
  const [, start] = path(1324813496);
  const end = west.at(0, 0);
  pave([start, end]);
  const front = downtown.at(-1);
  const [x, z] = west.at(1, 0);
  front.endCut = Math.tan(front.turn + Math.atan2(z - end[1], x - end[0]));
  branch(west.at(half, -half), west.at(0, -half), path(1324813494).slice(1));
  branch(east.at(width, half), east.at(0, half), path(1324813497).slice(2));
  // Leave a narrow expansion joint at the map edge. The automatic
  // mitre would also reshape the continuation beyond the border.
  const stop = [flats[0] - 0.016, flats[1]];
  branch(east.at(0, -0.54), east.at(0, half), [...path(1324744797).slice(1, -1), stop], 2);
  const last = downtown.at(-1);
  last.endCut = Math.tan(last.turn);
  pave(path(1324813498));
  pave(path(1324828937));
  // Fill the return behind the curved service curb. Leave the full
  // asphalt opening between this edge and the opposite gutter.
  walks.shape([[402.44, 71.24], [403.37, 71.31], [404.22, 71.89],
    [404.95, 72.91], [405.71, 74.59], [402, 75.1], [401.02, 72.39]]);
  pave([...path(1324740282)].reverse());
  pave([path(400696246)[40], shops], 1.98);

  // The rear door lines up with the dropped service curb. Continue
  // across the brick court to the transit walk instead of ending in it.
  const rear = path(1324740280);
  pave(rear);
  const landing = doorApron(landings);
  const wood = edgeFrame(ring[0], ring[1]), back = edgeFrame(ring[4], ring[5]);
  landing(d => wood.point(20.24 - d, -0.89), 4.6, end, start, 1.2, 4);

  // The service curb in KindredStreet leaves a four metre opening.
  // Give each bank its own granite joint so the skew door approach
  // and the transit flags meet squarely across the drive.
  const bank = edgeFrame([352, 82.65], [397.8, 68.37]);
  const lane = edgeFrame(drive.pts[2], drive.pts[1]);
  const far = (t, d = 0) => lane.point(t, -drive.width / 2 - d);
  const nearCut = d => bank.point(20.63 + d);
  const farCut = d => far(20.78 + d);
  landing(d => back.point(21.86 - d, -0.89), 3.8, bank.point(0), bank.point(bank.length), 0, 3, nearCut(0));
  landing(nearCut, 3.8, far(0), far(lane.length), 0, 3, farCut(0));
  landing(farCut, 3.8, rear[4], rear[3], 1.2, 3, [374, 83.18]);

  // Turn the opposite curb into the two planting strips. Leave the
  // brick between each rounded nose and the through walk exposed.
  const curb = courtCurb(avenues, surfaces);
  for (const [l, r] of [[0.9, 18.28], [23.28, 46.24]]) {
    const line = [far(l, 3.48), far(l, 1.2), far(l + 0.09, 0.74), far(l + 0.35, 0.35),
      far(l + 0.74, 0.09), far(l + 1.2), far(r - 1.2), far(r - 0.74, 0.09),
      far(r - 0.35, 0.35), far(r - 0.09, 0.74), far(r, 1.2), far(r, 3.48)];
    const stations = curb(line, -1);
    avenues.grass.shape(stations.map(at => at(0.31)));
  }
  // Keep the brick shoulder continuous up to the surveyed sidewalk.
  avenues.brick.shape([...rear.slice(1).reverse(), far(47, 2), far(0, 2)]);
  return { front, bank, nearCut, transit: edgeFrame(rear[4], rear[3]) };
}

// Wood and Posey. Strike each pour between two joints so the flags
// can turn from the recessed doors to the skew edge of the through
// walk. The two paths at the corner share the same landing.
export function poseyWalk(avenues, surfaces, path, ring) {
  const { landings, walks } = avenues;
  const { point } = edgeFrame(ring[1], ring[3]);
  const corner = edgeFrame(ring[3], ring[4]);
  const front = edgeFrame(...path(1324813497).slice(-2));
  const [a, bend, b, c] = path(1324813498);
  const south = edgeFrame(c, path(1324828937)[1]);
  const pour = (left, right, endLeft, endRight, files) => {
    const start = edgeFrame(left, right), end = edgeFrame(endLeft, endRight);
    const width = start.length;
    const length = edgeFrame(start.point(width / 2), end.point(end.length / 2)).length;
    const at = (t, d) => {
      const u = 0.5 + d / width;
      const p = start.point(u * width), q = end.point(u * end.length);
      return p.map((v, i) => v + (q[i] - v) * t / length);
    };
    landings.push({ width, length, at, files });
    walks.shape([left, right, endRight, endLeft]);
  };

  const turn = [408.02, 29.28], lawn = [404.48, 25.98];
  pour(corner.point(corner.length, 0.06), ring[3], lawn, turn, 3);
  pour(lawn, turn, front.point(front.length - 7.35, 1.2), front.point(front.length - 3.4, 1.2), 2);
  pour(point(39.09, 0.06), point(34.86, 0.06), edgeFrame(c, b).point(1.68, -1.2), south.point(2.53, 1.2), 3);

  // Keep the brick-edged walk continuous across the driveway. Both
  // ends of the gate apron fall on their own side of the OSM bend.
  const before = edgeFrame(bend, a), after = edgeFrame(bend, b);
  const northCut = 3.19, southCut = 3.54;
  const northLip = before.point(northCut, -1.2), southLip = after.point(southCut, 1.2);
  driveSill(avenues, surfaces.mass, before.point(northCut), after.point(southCut), [398.64, 41.12], [401.68, 46.62]);
  const gate = point(50.7, 0.12), far = point(43.75, 0.12);
  pour(gate, far, northLip, southLip, 3);
  const north = edgeFrame(gate, northLip), southEdge = edgeFrame(far, southLip);
  pour(gate, north.point(2.66), ring[3], turn, 2);
  // Drop the stone at the approach to the walk and leave the entire
  // side path flush where it meets the service drive.
  for (const [edge, side, start] of [[north, -1, 2.79], [southEdge, 1, 0]]) {
    const station = t => d => edge.point(t, side * d);
    sidewalkCurb(surfaces.mass, [station(start), station(edge.length - 0.42)], 0.28, start > 0);
  }
  poseyVerge(avenues, surfaces, point, front, edgeFrame(ring[4], ring[5]).point);
}

// Turn the brick apron around both ends of the Wood shops. Each
// threshold stays square to its own wall while the last course of
// flags follows the inside edge of the through walk.
export function woodShopWalk({ brick, landings }, ring, wood, side, flats, door) {
  const landing = doorApron(landings);
  for (const i of [6, 8, 10]) {
    const wall = edgeFrame(ring[i], ring[i + 1]);
    const count = shopCount(wall.length), pitch = wall.length / count;
    for (let j = 0; j < count; j += 2) {
      const x = (j + 0.5) * pitch;
      landing(d => wall.point(x - d, 0.08), pitch * 0.5 + 0.56, wood.at(-2), wood.at(-1), 0.99);
    }
  }
  // The Church walk turns twice opposite the east door. Taper the
  // flags onto the short straight between the mitres, leaving the
  // brick borders clear of the two adjoining corner cuts.
  const east = edgeFrame(ring[5], ring[6]), bend = edgeFrame(side[4], side[5]);
  const entry = d => east.point(east.length / 4 - d, 0.09);
  const heel = d => bend.point(bend.length / 2 + d * (bend.length - 0.44) / 2.9, 1.2);
  const length = edgeFrame(entry(0), heel(0)).length;
  landings.push({ width: 2.9, length, at(t, d) {
    const a = entry(d), b = heel(d);
    return a.map((v, i) => v + (b[i] - v) * t / length);
  } });

  // Ease the west strip away from the threshold to clear the corner
  // plinth before cutting the last course to the skew Wood flags.
  const west = edgeFrame(ring[11], ring[0]);
  landing(d => west.point(west.length / 4 + 1.4, 1.49 - d), 2.8,
    wood.at(-3), wood.at(-2), 0.99, 2, west.point(-4, 1.79));
  // Opposite the shops the door sits between the piers at 14 and 20 m.
  // Reverse the sidewalk axis to face back across Wood Street.
  landing(d => door.point(17 - d, 0.06), 4.32, flats[1], flats[0], 1, 4);
  brick.shape([...ring.slice(5), ring[0], west.point(west.length, 3.28),
    [433, -10.1], wood.at(-2), wood.at(-1), ...side.slice(1, 7), east.point(0, 5.7)]);
}

// The chapel and its shorter wing face the same angled Wood walk.
// Join the entrance aprons at its inside edge, leaving the continuous
// run of sidewalk flags intact through both junctions.
export function chapelWalk(avenues, mass, ring, footway, roadWidth, pave, shadows, drains) {
  const { landings, brick, borders, downtown } = avenues;
  const walk = edgeFrame(...footway);
  const [ax, az] = walk.point(0, -1.2), [bx, bz] = walk.point(walk.length, -1.2);
  const dx = bx - ax, dz = bz - az;
  const entrance = (i, fraction, width, pad) => {
    const wall = edgeFrame(ring[i], ring[i + 1]), x = wall.length * fraction;
    const at = (t, d) => wall.point(x - d, t);
    // Intersect each edge of the branch with the back of the walk.
    // The same slope cuts the concrete flags and their brick border.
    const [u, v] = at(0, 0), [p, q] = at(1, 0);
    const span = (p - u) * dz - (q - v) * dx;
    const depth = ((ax - u) * dz - (az - v) * dx) / span;
    const skew = -((q - v) * dz + (p - u) * dx) / span;
    const end = d => at(depth + d * skew, d);
    const half = width / 2 + 0.18;
    brick.shape([at(0, -pad / 2), at(0, pad / 2), at(1.93, pad / 2),
      at(2.44, half), end(half), end(-half),
      at(2.44, -half), at(1.93, -pad / 2)]);
    landings.push({ at, width: pad, length: 1.93 });
    pave([at(1.93, 0), end(0)], width);
    downtown.at(-1).endCut = skew;
  };
  entrance(5, 0.5, 2.9, 3.96);
  entrance(3, 0.25, 1.98, 2.78);

  // Only a narrow strip separates the measured path and carriageway.
  // Drop both ends of the slim curb and break the pan at the grate.
  const bank = [[557.6, 13.55], [590.2, 29.91]];
  banks(mass, borders, bank, roadWidth, [-1], false);
  const curb = borders.at(-1);
  curb.width = 0.15;
  sidewalkCurb(mass, curb.stations, curb.width);
  const start = drains.length;
  eastGutter(avenues, mass, shadows, drains, ...bank, -1, roadWidth);
  gutterPans(mass, bank, -1, roadWidth, drains.slice(start));
}

// The drive beside the postal walk changes bearing twice before it
// meets the crossing. Follow its edge, then round the last stone into
// the dropped sill. Keep the opposite lawn behind the brick shoulder.
function postalRamp({ brick, grass }, point, drive, curb) {
  const [, start, bend, last, end] = drive.pts;
  const approach = edgeFrame(start, bend), lane = edgeFrame(bend, last);
  const mouth = edgeFrame(last, end), half = drive.width / 2;
  const bank = [approach.point(approach.length - 4.68, half), lane.point(0, half),
    mouth.point(0, half), mouth.point(mouth.length - 3.86, half),
    point(32.57, 19.55), point(32.73, 19.29), point(32.98, 19.12), point(33.24, 19.06)];
  const lawn = [point(35.79, 34.97), point(36.19, 19.87), point(36.26, 19.55),
    point(36.44, 19.29), point(36.7, 19.11), point(37.02, 19.04), point(66, 18.8)];
  grass.shape([[530, -184], ...lawn, [568, -224], [547, -231]]);
  brick.shape([...bank, point(36.1, 19.06), ...lawn.slice(0, -1).reverse()]);
  const driveEdge = curb(bank, 1);
  // Leave the long pedestrian side of the lawn free of gutter pans.
  const lawnEdge = curb(lawn, 1, 5);
  return [driveEdge.at(-1), lawnEdge[4]];
}

function courtCurb(avenues, { mass, paving, shadows, drains }) {
  const { borders } = avenues;
  // Use the same mitres for the curb stones and channel. Break up
  // the long pours behind the stalls at the inlet frames.
  return (points, side, start = 1) => {
    banks(mass, borders, points, 0, [side]);
    const { stations } = borders.at(-1);
    for (let i = start; i < stations.length; i++) {
      const first = drains.length;
      eastGutter(avenues, paving, shadows, drains, points[i - 1], points[i], side, 0);
      const inlets = drains.slice(first);
      forkPans(paving, stations[i - 1], stations[i], side, inlets);
      for (const [x, z, angle] of inlets) inletApron(paving, [x, z, side > 0 ? angle : angle + Math.PI]);
    }
    return stations;
  };
}

// At the end of the stalls the lot steps back around the brick
// wing. Follow that turn with the same curb, gutter and brick apron.
// Stop the last full flags before the survey edge.
function postalTurn({ brick, grass }, { point, length }, pave) {
  const { centre, pitch, right, projection } = postalBays(length);
  const at = (t, d) => point(length + t, d);
  const turn = [at(3.24, -9.2), at(3.24, 4.74), at(3.14, 5.22),
    at(2.86, 5.63), at(2.45, 5.91), at(1.97, 6), at(-0.5, 6)];
  brick.shape([at(0, -9.2), ...turn, at(-0.5, 0)]);
  // Keep a narrow lawn between the long windowless face and the
  // scored walk. Its first slab meets the outside of the landing.
  grass.shape([point(right + 0.39, projection), point(right + 0.39, 3.2),
    at(-0.53, 3.2), at(0, 2.67), at(0, projection)]);
  pave([point(centre + pitch, 4.23), at(1.62, 4.23), at(1.62, -9.2)], 2.04);
  return turn;
}

// The wall steps back at the service door. Fan the last two flags
// around the brick corner, then narrow the granite end to the actual
// landing between the jamb line and the first apron joint.
function postalCorner(avenues, { mass, paving, shadows }, wall, service) {
  const { point } = wall;
  const width = 2.1;
  const joints = [
    d => point(0, 1.72 - d),
    d => point(-1.9, 1.72 - d),
    d => {
      const r = (2.02 - d) * Math.SQRT1_2;
      return point(-1.9 - r, -0.3 + r);
    },
    d => point(-3.92 + d, -0.3),
    d => service.point(service.length, 0.925 - d * 1.81 / width),
  ];
  const step = 1.7;
  avenues.landings.push({ width, length: 4 * step + 0.3, at(t, d) {
    const u = t < 3 * step ? t / step : 3 + (t - 3 * step) / (step + 0.3);
    const i = Math.min(3, Math.floor(u)), a = joints[i](d), b = joints[i + 1](d);
    return a.map((x, k) => x + (b[k] - x) * (u - i));
  } });

  // Leave the end of the loading apron flush. The planting pocket
  // sits between the turning walk and the last parking bay.
  const bend = [[-9.68, -1.87], [-9.68, 1.39], [-9.55, 2.06], [-9.17, 2.63],
    [-8.6, 3.01], [-7.93, 3.14]].map(([x, d]) => point(x, d));
  avenues.grass.shape([point(-9.31, -1.61), point(-5.49, -1.61), point(-5.49, -0.38),
    point(-5.19, 0.92), point(-4.42, 2.03), point(-3.58, 2.72), point(-7.84, 2.72),
    point(-8.41, 2.61), point(-8.9, 2.28), point(-9.2, 1.84), point(-9.31, 1.31)]);
  sapling(avenues, mass, paving, shadows, point, 4072465560, -7.3, 0.68, 0.56, 0.83);
  return bend;
}

// Continue the two existing walks across the postal parking aisle.
// Measure from the lobby wall so both dropped ends face the same
// opening, clear of the parking stops and the tree island.
export function postalWalk(mass, avenues, lobby, wall, pave, { paving, shadows, drains, service, drive }) {
  const { bars, crossingBed } = avenues;
  const { point, length } = lobby;
  const aisle = [point(34.82, 12.68), point(34.68, 19.32)];
  // Turn the two landings across the approach under the hood. Run
  // from the shared pier out to the jambs so the clearance around
  // each end stays inside the brick apron, clear of the parking aisle.
  const { pitch, centre } = postalBays(length);
  for (const side of [-1, 1]) {
    const run = edgeFrame(point(centre, 2.59), point(centre + side * pitch, 2.59));
    avenues.landings.push({ at: run.point, length: run.length, width: 4.52, files: 3 });
  }
  // Stop the asphalt at the far gutter, short of the brick shoulder.
  // Leave a strip of exposed asphalt between each sill and the paint.
  const crossing = edgeFrame(...aisle);
  crossingBed.ribbon([aisle[0], crossing.point(crossing.length - 0.32)], 2.7, false);
  bars.stripes([crossing.point(0.4), crossing.point(crossing.length - 0.4)], 2.7, 0.54, 0.61);
  const [a, b] = aisle;
  const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);

  const curb = courtCurb(avenues, { mass, paving, shadows, drains });
  // The return runs beyond the crossing stone bounds. Batch its
  // gutter with the street, joining the crossing on a straight joint.
  const turnCurb = courtCurb(avenues, { mass, paving: mass, shadows, drains });
  const bankEnd = postalTurn(avenues, lobby, pave);
  turnCurb(bankEnd, 1);
  // Follow the existing drain alignment behind the stalls. Ease the
  // change of offset into the lobby apron on two opposing curves.
  const bend = postalCorner(avenues, { mass, paving, shadows }, wall, service);
  const bank = [...bend, wall.point(0.48, 3.14), wall.point(wall.length - 0.48, 3.14),
    wall.point(wall.length + 0.01, 3.24), wall.point(wall.length + 0.43, 3.51),
    point(1.04, 5.63), point(1.46, 5.9), point(1.95, 6)];
  // Cut the square parking polygon back to the gutter. Include the
  // small triangle of brick beyond the bend at the first window.
  crossingBed.shape([...bank, point(1.95, 6.08), wall.point(-9.8, 4.32),
    wall.point(-10.35, 4.06), wall.point(-10.56, 3.49), wall.point(-10.56, -1.87)]);
  // Roll the curb around both ends of the brick apron. Keep a
  // straight, flush route from the two sets of doors to the crossing.
  const near = [-1, 1].map(side => {
    const at = (x, d) => point(34.8 + x * side, d);
    const approach = side < 0 ? bank : [bankEnd.at(-1)];
    return curb([...approach, at(2.94, 6),
      at(2.52, 6.11), at(2.18, 6.43), at(2.05, 6.85), at(2.05, 11.83),
      at(1.78, 12.48), at(1.43, 12.68)], side).at(-1);
  });
  const far = postalRamp(avenues, point, drive, curb);
  // Bridge each dropped opening on the two actual end mitres.
  forkPans(paving, near[0], near[1], -1, []);
  forkPans(paving, far[0], far[1], 1, []);

  // Follow the shift in the curb at the first window. Carry the
  // scored flags outside the hedge boxes to the near door landing.
  pave([wall.point(0, 1.72), wall.point(wall.length, 1.72),
    point(2.86, 3.76), point(centre - pitch, 3.76)], 2.1);
  return [[...point(34.8, 11.78), turn], [...point(34.65, 20.19), turn]];
}

// Turn Lincoln's curb past the terrace and drop it beside the skew
// Church crossing. The gutter pans share the return's radial joints.
function terraceWalk(mass, avenues, lincoln, corner, apron, ramp) {
  const { lincolnTurn, opposite, curbStart, shadows, drains } = lincoln;
  const bank = [curbStart, [459.62, -236.85], [460.12, -238.42], [460.93, -239.72],
    [462.3, -240.8], [464.1, -241.48], [466.1, -241.78], [corner[0], -242.12],
    [477, -242.2], [503.98, -242.55]];
  // Cut the continuous flat path back to the gutter at the street mouth.
  avenues.crossingBed.shape([opposite, ...bank, [503.98, -243.18], [opposite[0], -242.42]]);
  banks(mass, avenues.borders, bank, 0, [-1]);
  const { stations } = avenues.borders.at(-1);
  for (let i = 1; i < bank.length; i++) {
    const first = drains.length;
    eastGutter(avenues, mass, shadows, drains, bank[i - 1], bank[i], -1, 0);
    const inlets = drains.slice(first);
    forkPans(mass, stations[i - 1], stations[i], -1, inlets);
    for (const [x, z, turn] of inlets) inletApron(mass, [x, z, turn + Math.PI]);
  }

  // The mapped walk clips the projecting end wall. Narrow to
  // single flags there, then widen to two files along the fence and
  // fit the inside edge to both ends of the forecourt paving.
  const { at, length, half } = lincolnTurn;
  const rim = edgeFrame(stations.at(-2)(0.31), stations.at(-1)(0.31));
  const sections = [
    [at(length, -half), at(length, half)],
    [[corner[0], corner[1] - 0.1], stations.at(-3)(0.31)],
    [[477, -239.54], stations.at(-2)(0.31)],
    [apron, rim.point(apron[0] - bank.at(-2)[0])],
    [ramp, stations.at(-1)(0.31)],
  ];
  for (let i = 1; i < sections.length; i++) {
    const start = edgeFrame(...sections[i - 1]), end = edgeFrame(...sections[i]);
    const width = (start.length + end.length) / 2;
    const span = edgeFrame(sections[i - 1][0], sections[i][0]).length;
    avenues.landings.push({ length: span, width, files: i <= 2 ? 1 : 2, at(t, d) {
      const f = 0.5 + d / width;
      const [x, z] = start.point(f * start.length), [u, v] = end.point(f * end.length);
      return [x + (u - x) * t / span, z + (v - z) * t / span];
    } });
  }
}

// The entry faces the short side of the corner tower. Carry a full
// width of flags from its centre doors to the angled public walk.
export function apartmentWalk(mass, avenues, ring, pave, walk, lincoln) {
  const { brick, grass, borders, landings } = avenues;
  // The Bute-end doors meet the inside of the Church walk through a
  // gap in the low hedge. Keep the flags flush beneath the canopy.
  const church = edgeFrame(ring[10], ring[0]);
  const door = sideDoorStation(church.length);
  pave([church.point(door, 0.03), church.point(door, 3.66)], 3.36);
  const { point, length } = edgeFrame(ring[9], ring[10]);
  const x = length / 2;
  brick.shape([point(0), point(length), point(14.7, 1.2), point(14.7, 6.3),
    point(10.1, 10.9), point(0, 9.8)]);
  // The forecourt opens out past the curved seats. Start at the
  // back of the curb and brick edging, then skew the last course to
  // the near edge of the sidewalk, short of the crossing ramp.
  const foot = 7.26 + 0.31 + 0.22;
  pave([point(x, 0.08), point(x, foot)], 3.44);
  const street = edgeFrame(...walk.slice(-2));
  const width = 10.36, span = street.length - 2.52;
  const lip = d => street.point(street.length / 2 - d * span / width, -1.2);
  terraceWalk(mass, avenues, lincoln, ring[7], lip(width / 2), lip(-width / 2));
  const reach = edgeFrame(point(x, foot), lip(0)).length;
  landings.push({ length: reach, width, files: 5, at(t, d) {
    const [a, b] = point(x - d, foot), [c, e] = lip(d);
    return [a + (c - a) * t / reach, b + (e - b) * t / reach];
  } });
  for (const s of [-1, 1]) {
    const at = (t, d) => point(x + s * t, d);
    const bed = [at(5.27, 2.84), at(2.57, 2.84), at(2.17, 3.24),
      at(2.17, 6.62), at(2.81, 7.26), at(5.27, 7.26)];
    grass.shape(bed);
    // Meet the lowered end cuts at the middle of the outside edge.
    const joint = at(5.27, 5.05);
    banks(mass, borders, [joint, ...bed, joint], 0, [s]);
  }
}

// A single walk turns the two public faces of the corner building.
// Both door branches end at the centre of the glazed pair. The longer
// leg ties into the service court behind the shops, clear of the drive.
export function marinerWalk(avenues, surfaces, ring, drive, lot, pave, plates) {
  const { brick, bars, landings, crossingBed } = avenues;
  const { paving } = surfaces;
  const curb = courtCurb(avenues, surfaces);
  const front = edgeFrame(ring[0], ring[1]), side = edgeFrame(ring[1], ring[2]);
  const bend = [front.point(front.length, 2.28), side.point(0, 2.28)];
  const eastRamp = [440.52, 321.69];
  pave([[425.58, 310.52], [425.98, 306.1]], 2.75);
  pave([[425.82, 308.52], [431.81, 309.11], [433.25, 310.89], [432.22, 320.72], eastRamp], 2.2);
  pave([[432.22, 320.72], [431.26, 330.58], [429.28, 332.42], bend[0],
    [411.74, 329.87], bend[1], [413.66, 310.79], [415.71, 307.34], [425.82, 308.52]], 2.04);
  for (const [wall, x] of [[front, front.length - 3.13], [side, 3.13]]) {
    pave([wall.point(x, 0.1), wall.point(x, 1.47)], 2.65);
  }
  // Carry the scored walk through the driveway. Flare the leading
  // flags out to the two dropped ends of the Mariner street curb.
  const left = [444.46, 309.48], right = [451.08, 309.86];
  pave([[431.81, 309.11], left]);
  pave([right, [468.32, 310.32]]);
  const apron = edgeFrame(right, left);
  landings.push({ at: apron.point, length: apron.length, width: 2.4, files: 2 });
  driveSill(avenues, paving, right, left, [452.41, 307.21], [443.2, 306.5]);

  // Both crossings start on the shop side. Keep the bars short of
  // the existing hatched access aisle and the bay markings opposite.
  const cross = (start, lip, end) => {
    const ramp = edgeFrame(start, lip), lane = edgeFrame(lip, end);
    landings.push({ at: ramp.point, length: ramp.length, width: 2.8, files: 2 });
    plates.push([...ramp.point(ramp.length - 0.86), Math.atan2(lip[0] - start[0], lip[1] - start[1])]);
    crossingBed.ribbon([lip, lane.point(lane.length - 0.48)], 2.6, false);
    bars.stripes([lane.point(0.38), lane.point(lane.length - 0.38)], 2.48, 0.48, 0.54);
  };
  const { pts, width } = drive;
  const west = edgeFrame(pts[2], pts[3]);
  const cut = (d, offset = 0) => west.point(10.78 + offset, width / 2 + d);
  cross(cut(1.05), cut(0), cut(-width));
  // Skew the far end away from the light standard in the planted bay.
  const gap = [448.86, 321.76];
  cross(eastRamp, [442.46, 321.92], gap);
  pave([gap, [454.75, 322.95], [464.41, 322.95]], 1.8);

  // Offset the mapped loop first, then soften the short chords at
  // its nose. The brick, lawn and gutter share this same curved cut.
  const offsets = [];
  banks(paving, offsets, pts.slice(1, 13), width, [1], false);
  const inner = offsets[0].stations.map(at => at(0));
  const arc = [inner[2]];
  for (let i = 3; i < 10; i++) {
    const a = edgeFrame(inner[i], inner[i - 1]), b = edgeFrame(inner[i], inner[i + 1]);
    const trim = Math.min(2.3, a.length * 0.42, b.length * 0.42);
    const l = a.point(trim), r = b.point(trim);
    arc.push(l, l.map((v, k) => (v + 2 * inner[i][k] + r[k]) / 4), r);
  }
  arc.push(inner[10]);
  const upper = [[409.27, 308.14], inner[1], cut(0, -1.6)];
  const lower = [cut(0, 1.6), ...arc, [442.12, 323.5]];
  const east = [[442.86, 320.38], [444.43, 310.95]];
  curb(upper, 1);
  curb(lower, 1);
  curb(east, 1);
  brick.shape([...upper, ...lower, ...east, [444, 309], [410, 306.74]]);
  marinerVerge(avenues, surfaces, arc, lot);
}

// The Fenchurch footway cuts across three parking aisles. Leave the
// full width of each drive flush and run two files of scored concrete
// through it. Turn the curb back on the planted strips at each mouth.
export function fenchurchAisles(avenues, surfaces, walk, roads, pave, freemason, fenWalk) {
  const { grass, landings } = avenues;
  const { mass, paving, shadows } = surfaces;
  const curb = courtCurb(avenues, surfaces);
  // At Freemason the three service lanes stop in the grass behind
  // the sidewalk. Wrap each gutter around its mapped end cap.
  const lawn = [...freemason.slice(2, 7), [416.91, 211.79], [418.15, 212.31]];
  for (const id of [1285433580, 1285433581, 1285433577]) {
    const { pts, width } = roads.get(id);
    const { point } = edgeFrame(pts.at(-1), pts.at(-2));
    const radius = width / 2;
    const nose = Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI / 8;
      return point(-radius * Math.sin(a), -radius * Math.cos(a));
    });
    const left = point(2.8, -radius), right = point(2.8, radius);
    curb([left, ...nose, right], 1);
    lawn.push(left, right);
  }
  grass.shape([...lawn, [457, 303], [475, 305], [487, 188]]);

  // Walk west from the inside mitre of the Fenchurch bend. The
  // centre score of the first pair of flags lands on the mitre itself.
  const frames = walk.slice(1).map((b, i) => edgeFrame(walk[i], b));
  const bank = [];
  banks(mass, bank, fenWalk, 2.4, [-1], false);
  const [north, joint, south] = bank[0].stations.map(at => at(0));
  const arms = [edgeFrame(joint, north), edgeFrame(joint, south)];
  landings.push({ width: 2.4, length: 2, at(t, d) {
    const a = arms[d < 0 ? 0 : 1].point(Math.abs(d));
    const b = frames[0].point(3.2, d);
    return a.map((v, k) => v + (b[k] - v) * t / 2);
  } });

  // The outside aisle doubles back on itself. Use the two tangents
  // of each crossing for the ends of the flags, including the short
  // west spur. Both files meet the next straight run without a wedge.
  const outer = roads.get(1285433578), middle = roads.get(1285433579);
  const lanes = [
    { north: outer.pts[7], south: outer.pts[5], half: outer.width / 2 + 0.42 },
    { north: middle.pts[0], south: middle.pts[2], half: middle.width / 2 + 0.42 },
    { north: outer.pts[0], south: outer.pts[2], half: outer.width / 2 + 0.42 },
  ];
  let start = frames[0].point(3.2);
  for (const [i, { half }] of lanes.entries()) {
    const { point, length } = frames[i], next = frames[i + 1];
    pave([start, point(length - half)]);
    landings.push({ width: 2.4, length: 2 * half, at(t, d) {
      const a = point(length - half, d), b = next.point(half, d);
      return a.map((v, k) => v + (b[k] - v) * t / (2 * half));
    } });
    start = next.point(half);
  }
  pave([start, walk.at(-1)]);

  // Intersect the gutter edge with the cross sections of the walk.
  // Each drive changes bearing at the path, so use its own tangent
  // on each side. The offset includes the full width of the pan.
  // Positive hand faces the west bank, positive side faces south.
  const returnAt = (i, side, hand) => {
    const lane = lanes[i], [x, z] = walk[i + 1];
    const [u, v] = side < 0 ? lane.north : lane.south;
    const { point, length } = frames[hand > 0 ? i + 1 : i];
    const [a, b] = point(0), [c, e] = point(1);
    const angle = Math.atan2(v - z, u - x) - Math.atan2(e - b, c - a);
    const across = Math.abs(Math.sin(angle)), along = Math.cos(angle);
    const start = hand > 0 ? 0 : length;
    const lip = start + hand * lane.half / across;
    return (d, inset = 0) => point(lip + d * along / across + hand * inset, side * d);
  };

  // Continue along the lawn to the east, stopping short of the
  // transverse lane at the north end and the tree at the south end.
  for (const side of [-1, 1]) {
    const at = returnAt(0, side, -1), end = side < 0 ? 8.45 : 12.8;
    curb([at(1.22), at(end)], side);
    grass.shape([at(1.22), at(end), frames[0].point(4, side * end), frames[0].point(4, side * 1.2)]);
  }
  // Round the four islands into the parking rows. Only the dropped
  // ends reach the path. The tree wells keep their original stations.
  const nose = at => {
    const edge = [at(1.22)];
    for (let j = 0; j <= 4; j++) {
      const angle = j * Math.PI / 8;
      edge.push(at(2.68 + 0.88 * Math.sin(angle), 0.88 * (1 - Math.cos(angle))));
    }
    return edge;
  };
  for (const i of [1, 2]) {
    const { point, length } = frames[i];
    for (const side of [-1, 1]) {
      const edge = [...nose(returnAt(i - 1, side, 1)), ...nose(returnAt(i, side, -1)).reverse()];
      curb(edge, -side);
      grass.shape(edge);
      const id = 13248289380 + 2 * i + (side > 0 ? 1 : 0);
      sapling(avenues, mass, paving, shadows, (t, d) => point(t, side * d),
        id, length / 2 + side * 1.82, 2.27, 0.59, 0.67);
    }
  }
  fenchurchGarden(avenues, surfaces, frames);
  return frames;
}
