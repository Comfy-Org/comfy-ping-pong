import { edgeFrame } from '../landmarks/Frontage.js';
import { banks } from './WalkRuns.js';

// The two halves of the garage crossing meet at a shallow angle.
// The west leg stops at the edge of the road in the retained walk.
// Extend it to the clipped house corner and pair the two flush sills.
export function garageWalk({ mass, borders, landings, bars, crossingBed, clay, paving }, { id, pts, width }, returns) {
  const [, west, middle, east] = pts;
  const left = edgeFrame(middle, west), right = edgeFrame(middle, east);
  const ramp = (axis, reach, curb) => {
    const at = (t, d) => axis.point(reach - t, -d);
    const length = reach - curb;
    landings.push({ at, length, width, crossing: id });
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    paving.plates.push([...at(length - 1.08, 0), Math.atan2(u - x, v - z)]);
    const half = width / 2;
    crossingBed.shape([axis.point(0, half), at(length, -half), at(length, half), axis.point(0, -half)]);
    return { at, length };
  };
  const westRamp = ramp(left, 6.13, 3.12);
  const eastRamp = ramp(right, 6.02, 3.14);
  // Measure the stripes once, lip to lip. Restarting at the bend in
  // the mapped path puts two bars side by side in the centre.
  const lip = ({ at, length }) => at(length, 0);
  const span = edgeFrame(lip(westRamp), lip(eastRamp));
  bars.stripes([span.point(0.13), span.point(span.length - 0.13)], width - 0.16, 0.55, 0.61);
  clay.shape([left.point(3.04, -1.64), left.point(6.23, -1.64), left.point(9.66, -1.13),
    left.point(11.14, 2.28), left.point(3.04, 1.89)]);
  clay.shape([right.point(3.06, 1.7), right.point(3.06, -2.6),
    right.point(8.64, -2.2), right.point(9.34, 1.24)]);
  // Carry the opposite walk through the kink in the curb line.
  clay.shape([[-459.13, 280.28], [-455.28, 278.38], [-451.57, 277.43],
    [-449.41, 277.18], [-451.8, 280.53], [-459.15, 282.16]]);
  // The two landing edges arrive at different angles. Turn the curb
  // with the channel, then fit the last flat stone to the ramp lip.
  returns.forEach((arc, i) => {
    const side = i ? 1 : -1;
    const { at, length } = i ? westRamp : eastRamp;
    const foot = at(length, -side * width / 2);
    const end = arc.at(-1);
    banks(mass, borders, arc, 0, [side]);
    clay.shape([...arc, foot, at(0, -side * width / 2)]);
    if (i) paving.sill(end, foot);
    else paving.sill(foot, end);
  });
}

// Beyond the skew garage crossing the lane turns behind the houses.
// The two banks resume at different distances from the painted bars.
export function garageLane({ mass, borders, gardens, grass, clay, paving, crossingBed }, drive, rear, house, shop) {
  const [, crossing, bend] = drive.pts;
  const { point, length } = edgeFrame(crossing, bend);
  const back = edgeFrame(bend, rear.pts.at(-2)).point;
  const half = drive.width / 2;

  // Fit the narrow brick strip to the stepped wall. Drop the curb
  // before the projecting corner where the walk runs out of space.
  const inner = paving.returnGutter(point(length - 4.8, half), back(half - 0.06, half), back(4.8, half));
  const south = 6.96, north = 3.56;
  const end = back(south, half);
  banks(mass, borders, [point(2.35, half), ...inner], 0, [1]);
  paving.gutter({ stations: borders.at(-1).stations.slice(0, 2) }, { frameInlets: true });
  paving.gutter({ stations: [4.8, south].map(t => d => back(t, half + d)) });
  crossingBed.shape([...inner, end, back(south), bend, point(length - 4.8)]);
  clay.shape([point(2.02, half), ...inner, end, ...house.slice(8, 12)]);
  for (let i = 8; i < 11; i++) paving.sill(house[i], house[i + 1]);

  // Follow the full asphalt radius on the open side. Wrap the walk
  // behind the turn to the recessed frontage on the other bank.
  const outer = Array.from({ length: 9 }, (_, i) => {
    const angle = i * Math.PI / 16;
    return point(length + half * Math.sin(angle), -half * Math.cos(angle));
  });
  banks(mass, borders, [point(1.71, -half), ...outer, back(north, -half)], 0, [-1]);
  paving.gutter(borders.at(-1), { frameInlets: true });
  crossingBed.shape([bend, ...outer, back(north, -half), back(north)]);

  // A clipped lawn leaves the tree at the street end and a clear
  // herringbone path between the planting and the channel stones.
  const edge = [point(2.02, -7.05), point(3.39, -5.68), point(24.6, -5.68), point(25.4, -6.48)];
  clay.shape([point(0.96, -half), ...outer, back(north, -half), point(36.59, 3.5),
    point(36.59, 1.71), shop[1], shop[0], point(25.4, -10.34),
    ...edge.slice().reverse(), point(1.25, -10.17), point(-3.51, -10.17)]);
  paving.sill(shop[0], shop[1]);
  paving.sill(shop[1], point(36.59, 1.71));
  grass.shape([...edge, point(25.4, -18.13), point(10.76, -20.8), point(-2.95, -13.92),
    point(-2.91, -9.68), point(1.25, -9.68)]);
  banks(mass, borders, edge, 0, [-1], false);
  for (const [a, b] of [[3.82, 9.36], [11.76, 17.31], [19.71, 24.36]]) {
    gardens.bed(point(a, -6.87), point(b, -6.87));
  }
  // Distances back from the bend where the two aisle runs resume.
  return { south, north };
}

// The mapped footway runs straight through the long parking aisle.
// Pick it out in brick between flush headers, leaving the full drive
// open. Follow the workshop wall back to the change in paving.
export function workshopWalk({ setts, tables, paving }, { pts, width }, workshop, bank) {
  const { point: at } = edgeFrame(pts[3], pts[4]);
  const [x, z] = pts[3], [u, v] = at(1);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const half = width / 2, start = -1.82, end = along(workshop[6]);
  // The stone margins vary with the skew of the shared bank. Clip
  // the first one back at the corner of the planted forecourt.
  const [near, far] = bank.stations;
  setts.shape([workshop[7], at(start, half), at(start, -half), near(0), far(0), workshop[6]]);
  tables.shape([at(start, half), at(end, half), at(end, -half), at(start, -half)]);
  for (const side of [-1, 1]) {
    const stations = [start, end].map(t => d => at(t, side * (half - d)));
    paving.trim.curbBorder({ stations, width: 0 });
  }
  paving.sill(at(start, -half), at(start, half));
  paving.sill(at(end, half), at(end, -half));
  paving.sill(workshop[6], workshop[7]);
}

// Yarmouth's shared aisle leaves a gap between the two shop walls
// and the parking court. Fit a stone apron in that gap, keeping the
// end of the zebra and the route beside the short shop front flush.
export function yarmouthCourt({ mass, borders, clay, grass, gardens, paving, setts, trees },
  drive, lot, shop, works, rear) {
  const [, bend, end] = drive.pts;
  const { point } = edgeFrame(bend, end);
  const half = drive.width / 2;
  // Measure the back edge on the surveyed lot, which is slightly
  // skew to the aisle. The two gutters end on the same stone sill.
  const back = edgeFrame(lot[2], lot[3]);
  const station = ([x, z], [u, v], [a, b]) =>
    ((x - u) * (a - u) + (z - v) * (b - v)) / Math.hypot(a - u, b - v);
  const along = p => station(p, bend, end);
  const start = along(lot[2]), scale = back.length / (along(lot[3]) - start);
  const atLot = t => back.point((t - start) * scale);
  const radius = 1.44, left = radius, right = 6.9, shoulder = half + radius;
  const near = paving.returnGutter(point(0, -half), point(left, -half), point(left, -shoulder));
  const far = paving.returnGutter(point(right, -shoulder), point(right, -half), point(right + radius, -half));
  setts.shape([...near, atLot(left), atLot(right), ...far]);
  paving.sill(lot[2], lot[3]);

  // Follow the rounded asphalt end back to the landing. Return the
  // soldier course along the cut, outside the two rows of channel stones.
  const arc = Array.from({ length: 7 }, (_, i) => {
    const angle = (6 - i) * Math.PI / 18;
    return point(-half * Math.sin(angle), -half * Math.cos(angle));
  });
  const edge = (line, side, raised) => {
    banks(mass, borders, line, 0, [side], raised);
    return borders.at(-1).stations;
  };
  const short = edge([...arc.slice(0, -1), ...near, atLot(left)], -1, false);
  paving.gutter({ stations: short.slice(0, arc.length) });
  paving.gutter({ stations: short.slice(-2) });
  clay.shape([shop[1], ...arc.slice(0, -1), ...near, atLot(left), lot[2], shop[3], shop[2]]);
  paving.sill(shop[1], shop[2]);

  // Drop the curb at both ends of the longer bank. A herringbone
  // strip connects the workshop windows to the parking spaces.
  const long = edge([atLot(right), ...far, point(along(works[6]) - 0.12, -half)], -1, true);
  paving.gutter({ stations: long.slice(0, 2) });
  paving.gutter({ stations: long.slice(-2) });
  const garden = [point(7.69, -9.98), point(7.69, -6.88), point(8.45, -6.12),
    point(12.12, -6.12), point(12.88, -6.88), point(12.88, -9.98)];
  // Turn the brick between the two rear walls. Finish across the
  // passage on a square cut from the end of the shorter wall.
  const project = (p, a, b) => edgeFrame(a, b).point(station(p, a, b));
  const turn = project(rear[5], lot[3], lot[4]);
  const finish = project(rear[6], works[3], works[2]);
  clay.shape([atLot(right), ...far, works[6], works[5], works[4], works[3],
    finish, rear[6], rear[5], turn, lot[3]], [garden]);
  paving.sill(works[5], works[6]);
  paving.sill(lot[3], turn);
  paving.sill(turn, rear[5]);
  paving.sill(rear[5], rear[6]);
  paving.sill(rear[6], finish);
  edge([works[3], finish], -1, false);
  grass.shape(garden);
  edge([...garden, garden[0]], 1, false);
  gardens.bed(point(8.63, -7.04), point(11.94, -7.04));
  gardens.bed(point(8.63, -9.16), point(11.94, -9.16));
  trees.push({ id: 4006851230, at: point(10.28, -8.1), clearance: 4.3, spreading: true, size: 0.94 });
}

// Carry the brick returns and the granite channel beyond each table
// to the first pair of standing curb stones. Keep the cut level.
function laneEdges({ paving, clay }, { pts, width }, start, { end, curbs }) {
  const { point } = edgeFrame(pts[0], pts[1]);
  for (const side of [-1, 1]) {
    const at = (t, d) => point(t, side * (width / 2 + d));
    const last = curbs ? curbs[side < 0 ? 0 : 1].stations[0] : d => at(end, d);
    clay.shape([at(start - 2.16, 0), last(0), last(1.32),
      at(start + 0.5, 2.36), at(start - 2.16, 2.36)]);
    const stations = [d => at(start, d), last];
    paving.gutter({ stations });
    paving.trim.curbBorder({ width: 0, stations });
  }
}

// At each of the narrow side streets the two existing curb runs end
// at different distances from the centre line. Sweep the channels
// into the lane and finish the stone before the first crossing bar.
export function laneMouths(surfaces, { drive, alley, alleyTable, alleyCurbs, approaches, lane, y, m, exit }) {
  const { paving, setts, tables, clay, mass, borders } = surfaces;
  const throat = ({ pts, width }, end, left, right) => {
    const { point } = edgeFrame(pts[0], pts[1]);
    const fan = ([start, t], side) => {
      const d = side * width / 2;
      return paving.returnGutter(start, point(t, d), point(end, d));
    };
    const a = fan(left, -1), b = fan(right, 1);
    paving.sill(a.at(-1), b.at(-1));
    setts.shape([point(1.6), ...a, ...b.slice().reverse()]);
    return [a, b];
  };

  // West Freemason bends at the entrance. Allow for the skew of
  // the garage crossing, which is closer on the row house side.
  const garageReturns = throat(drive, 5.56, [[-453.43, 270.17], 3.12], [[-462.13, 273.36], 3.81]);

  // Centre the brick table on the Yarmouth footway. Sweep the two
  // channel returns from the actual ends of the cobbled street,
  // dropping the kerb just before the flare of each warning pad.
  const { axis, start, end } = alleyTable;
  const turns = throat(alley, start, [approaches.south, 3.68], [approaches.north, 3.86]);
  turns.forEach((arc, i) => {
    const side = i ? 1 : -1;
    banks(mass, borders, arc.slice(0, -1), 0, [side]);
    clay.shape([...arc, axis.point(start, side * 4.56), axis.point(4.62, side * 4.56)]);
  });
  laneEdges(surfaces, alley, end, { curbs: alleyCurbs });
  // The opposite bank is a continuous flush strip beside the stoop.
  paving.gutter({ stations: approaches.opposite });

  // The Mews and the narrower service lane face each other across
  // Yarmouth. Wrap the clay walks around the two offset crossings.
  const upper = edgeFrame(y[3], y[4]);
  const mews = edgeFrame(m[9], m[8]);
  const near = upper.point(5.68, -3.75);
  const [south, north] = throat(lane, 4.78, [exit, 3.68], [near, 3.14]);
  // The diagonal footway clips the south return. Keep its entire
  // curve flush and drop the north curb before the ramp flare.
  banks(mass, borders, south, 0, [-1], false);
  banks(mass, borders, north.slice(0, -3), 0, [1]);
  laneEdges(surfaces, lane, 7.02, { end: 9.65 });
  const west = paving.returnGutter(mews.point(6.7, -3.75), [-485.62, 356.5], upper.point(5.68, 3.75));
  setts.shape([...west, y[3]]);
  tables.shape([...west, [-486.15, 355.76], [-487.52, 355.92]]);
  clay.shape([[-477.74, 363.16], [-471.48, 363.38], [-471.74, 366.32],
    [-474.86, 369.09], [-477.47, 368.83]]);
  clay.shape([[-478.54, 354.1], [-473.44, 354.09], [-470.62, 355.75],
    [-470.61, 358.71], [-477.54, 358.41]]);
  return garageReturns;
}

// Behind West Freemason the service lane bends away from the five
// houses. Carry the Yarmouth clay and granite through the bend, using
// the actual curb mitres so the two gutters stay inside the asphalt.
export function freemasonLane({ paving, gardens, clay, grass }, [court, houses], wall) {
  const walk = 3.12, back = 5.72, centre = (walk + back) / 2;
  for (const curb of [court, houses]) {
    const { stations } = curb;
    const width = curb === court ? walk : 2.28;
    paving.gutter(curb);
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      clay.shape([a(0), b(0), b(width), a(width)]);
      if (curb === court) grass.shape([a(walk), b(walk), b(back), a(back)]);
    }
    const rim = stations.map(at => d => at(width - d));
    paving.trim.curbBorder({ width: 0, stations: rim });

    // Flare into the Yarmouth table before the first standing stone.
    // At the far end a short granite landing meets the plain sidewalk.
    const start = stations[0], end = stations.at(-1);
    const first = edgeFrame(start(0), stations[1](0));
    const side = curb === court ? -1 : 1;
    clay.shape([first.point(-2.76, side * 0.06), start(0), start(width),
      first.point(-1.64, side * width), first.point(-2.76, side * 2.36)]);
    paving.sill(start(width), start(0.53));
    const landing = edgeFrame(stations.at(-2)((width + curb.width) / 2), end((width + curb.width) / 2));
    paving.trim.landing({ at: (t, d) => landing.point(landing.length + t, d),
      width: width - curb.width, length: 1.62 });
  }

  // Return up to the windows behind the planting strip. Follow the
  // clipped corner of the block rather than extending the first wall
  // through the bend. Leave a paved link back to the crossing.
  const { stations } = court;
  const first = edgeFrame(stations[0](0), stations[1](0));
  const end = stations.at(-1);
  const corner = edgeFrame(wall[0], wall[1]);
  const cut = (end(0)[0] - wall[0][0]) / (wall[1][0] - wall[0][0]);
  clay.shape([...stations.map(at => at(back)), corner.point(cut * corner.length),
    wall[0], wall[12], wall[11], first.point(-3.45, -7.03),
    first.point(-2.75, -1.89), first.point(-1.64, -walk), stations[0](walk)]);
  paving.trim.curbBorder({ width: back, stations });

  // Space the beds between level cross paths. Interpolate between
  // mitres so both halves of a path share the same cut at a turn.
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const length = edgeFrame(a(0), b(0)).length;
    const count = Math.ceil(length / 9), pitch = length / count;
    const at = (t, d) => {
      const [x, z] = a(d), [u, v] = b(d);
      return [x + (u - x) * t / length, z + (v - z) * t / length];
    };
    for (let j = 0; j < count; j++) {
      const l = j * pitch, r = (j + 1) * pitch;
      gardens.bed(at(l + 1.12, centre), at(r - 1.12, centre));
      for (const [s, t] of [[l, l + 0.91], [r - 0.91, r]]) {
        clay.shape([at(s, walk), at(t, walk), at(t, back), at(s, back)]);
        paving.sill(at(s, walk), at(t, walk));
      }
    }
  }
}

// The short lane facing the Mews has a round asphalt end. Follow its
// actual radius with both curb runs and leave a level opening at the tip.
export function mewsLane(surfaces, lane, walkStart, walkEnd, walls) {
  const { mass, borders, paving, gardens, clay, crossingBed } = surfaces;
  const [, bend, end] = lane.pts;
  const { point, length } = edgeFrame(bend, end);
  // Resume at the last flat channel stone beyond the crossing.
  const half = lane.width / 2, start = 4.38;
  const arc = (i, d = 0) => {
    const angle = i * Math.PI / 12;
    return point(length + (half + d) * Math.sin(angle), (half + d) * Math.cos(angle));
  };
  crossingBed.disc(...end, half, 24);
  for (const side of [-1, 1]) {
    const curve = Array.from({ length: 5 }, (_, i) => arc(side > 0 ? i : 12 - i));
    banks(mass, borders, [point(start, side * half), ...curve], 0, [side]);
    paving.gutter(borders.at(-1), { frameInlets: true });
  }
  const stations = [4, 5, 6, 7, 8].map(i => d => arc(i, d));
  paving.gutter({ stations });
  paving.trim.curbBorder({ stations, width: 0.32 });
  for (let i = 4; i < 8; i++) paving.sill(arc(i), arc(i + 1));

  // Fill the taper up to the herringbone walk. On the house side
  // the brick narrows against the two projecting corners.
  const walk = edgeFrame(walkStart, walkEnd);
  const verge = t => walk.point(t, -1);
  const rim = Array.from({ length: 13 }, (_, i) => d => arc(i, 1.72 + d));
  rim.push(d => point(17.6, -3.76 - d), d => point(start, -3.76 - d));
  clay.shape([point(start, half), verge(start - 1.3), verge(length + 1.36),
    point(length + 2.12, 4.82), ...rim.slice(2).map(at => at(0.22)), point(3.1, -4.36)]);
  // Break the outer header opposite the dropped stones at the tip.
  for (const stations of [rim.slice(0, 6), rim.slice(7)]) {
    paving.trim.curbBorder({ width: 0, stations });
  }
  mewsPassage(surfaces, walk, walls, rim);

  // The verge widens away from Yarmouth. Step the beds back and
  // pair the soldier courses across the gaps between them.
  const centre = t => point(t, 3.62 + (t - 8.6) * 0.036);
  for (const [a, b] of [[8.6, 13.3], [16.1, 20.8], [23.6, 28.3]]) {
    gardens.bed(centre(a), centre(b));
    for (const t of [a - 0.5, b + 0.5]) {
      paving.trim.curbBorder({ width: 0, stations: [
        d => point(t + d, half + 0.53), d => verge(t + d - 0.74),
      ] });
    }
  }
}

// The workshop door is in the second of two bays. Follow that wall
// down the narrow passage, meeting the skew through walk at its edge.
function mewsPassage({ clay, grass, paving, gardens }, walk, { workshop, block, houses }, rim) {
  const { point, length } = edgeFrame(workshop[5], workshop[6]);
  const door = length * 0.75, landing = 4.32, width = 2.26;
  const [x, z] = walk.point(0, -1), [u, v] = walk.point(walk.length, -1);
  const offset = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
  const rate = offset(point(1)) - offset(point(0));
  const head = d => point(-offset(point(0, d)) / rate, d);
  const atWalk = ([a, b]) => ((a - x) * (u - x) + (b - z) * (v - z)) / walk.length;

  // The opposite wall jogs out halfway along. Carry brick into the
  // offset but keep the soldier course straight past the doorway.
  const corner = walk.point(atWalk(block[2]), -1);
  clay.shape([head(0), corner, block[2], block[1], block[0], block[11], workshop[6], workshop[5]]);
  clay.shape([corner, block[2], block[3], walk.point(atWalk(block[3]), -1)]);
  const header = (a, b) => paving.trim.curbBorder({ width: 0, stations: [a, b] });
  header(d => head(width - d), d => point(length, width - d));
  paving.sill(head(width), head(0));
  paving.sill(point(length), point(length, width));
  paving.trim.landing({ at: (t, d) => point(door + d, width - 0.22 - t),
    length: width - 0.35, width: landing, files: 3 });

  // Two radial joints on the outer brick course set the width of
  // the flush link. Square its last joint to the workshop walk.
  const lip = i => rim[i](0.22);
  const [a, b] = lip(6), [c, e] = workshop[5], [p, q] = workshop[6];
  const centre = ((a - c) * (p - c) + (b - e) * (q - e)) / length;
  const half = 1.11, near = centre - half, far = centre + half;
  clay.shape([lip(5), lip(6), lip(7), point(far), point(near)]);
  header(d => head(d), d => point(near, d));
  header(d => point(far, d), d => point(door - landing / 2, d));
  for (const sign of [-1, 1]) {
    const [x, z] = lip(6 + sign), span = Math.hypot(a - x, b - z);
    header(d => [x + (a - x) * d / span, z + (b - z) * d / span],
      d => point(centre + sign * (half - d)));
  }
  paving.sill(point(near), point(far));

  // Finish the narrow apron against the first projecting house.
  // The stone turns with the wall, clear of the garden at the stoop.
  const tip = houses.at(-1);
  clay.shape([rim.at(-1)(0), rim.at(-2)(0), houses[0], tip, [-471.48, 366.32]]);
  paving.sill(tip, houses[0]);

  // Close the two lawn wedges behind the circular brick margin.
  // Keep the straight grass edge parallel with the long walk.
  grass.shape([walk.point(0), walk.point(walk.length), walk.point(walk.length, 4), walk.point(0, 4)]);
  grass.shape([walk.point(atWalk(lip(0))), head(0), point(near), lip(5), lip(4), lip(3), lip(2), lip(1), lip(0)]);
  grass.shape([lip(7), point(far), ...workshop.slice(0, 6).reverse(), ...houses.slice(0, 7).reverse(),
    houses.at(-1), rim.at(-1)(0), rim.at(-2)(0), lip(12), lip(11), lip(10), lip(9), lip(8)]);
  gardens.bed(point(near - 1.12, -4.6), point(near - 1.12, -0.97));
  gardens.bed(point(far + 1.12, -3.96), point(far + 1.12, -0.97));
}

// York to Bute, between the deck and the shops. The passage opens
// onto the turning head, where the two legs of the drive converge.
export function deckPassage({ mass, borders, paving, clay, gardens, crossingBed, landings }, drive, deck, shop) {
  const { point, length } = edgeFrame(deck[1], deck[2]);
  const [mouth, end, bend, head] = drive.pts;
  const diagonal = edgeFrame(head, bend), straight = edgeFrame(bend, end);
  const radius = drive.width / 2 + 0.36;

  // Join the offset tangents around the actual centreline nodes.
  // Use the same vertices for the pavement, curb and gutter stones.
  function arc([x, z], a, b, count) {
    return Array.from({ length: count + 1 }, (_, i) => {
      const dx = a[0] + (b[0] - a[0]) * i / count - x;
      const dz = a[1] + (b[1] - a[1]) * i / count - z;
      const scale = radius / Math.hypot(dx, dz);
      return [x + dx * scale, z + dz * scale];
    });
  }
  const outer = [
    ...arc(head, point(26.42, 0.74), diagonal.point(0, radius), 7),
    ...arc(bend, diagonal.point(diagonal.length, radius), straight.point(0, radius), 4),
    ...arc(end, straight.point(straight.length, radius), edgeFrame(end, mouth).point(0, radius), 3),
  ];
  banks(mass, borders, outer, 0, [1]);
  paving.gutter(borders.at(-1), { frameInlets: true });
  const inner = [point(length + 0.64, 0.55), point(48.38, 0.55), point(49.14, 0.72), point(49.88, 1.1)];
  banks(mass, borders, inner, 0, [-1]);
  paving.gutter(borders.at(-1));

  // The Bute walk cuts across the flared mouth. Finish the two
  // returns with flush stone where there is no room for a raised lip.
  const ramps = landings.filter(l => l.crossing === 1215394598);
  const lip = side => {
    const { at, length, width } = ramps.find(l => side * (l.at(0, 0)[0] - l.at(l.length, 0)[0]) < 0);
    return offset => at(length, side * (width / 2 + offset));
  };
  const wing = lip(1), island = lip(-1);
  paving.sill(wing(0.32), inner.at(-1));
  paving.sill(outer.at(-1), island(0.32));
  crossingBed.shape([...outer, island(0), wing(0), ...inner.slice().reverse(), point(32, 0.24)]);
  // Step back from the wheel stops on the aisle side. Carry the
  // flush granite edging up to each side of the path through the beds.
  const gate = length * 0.9, half = length / 10 - 0.38;
  const aisle = [point(47.65, 14.46), point(gate + 2.18, 14.46), point(gate + 1.42, 14.95),
    point(gate - 1.42, 14.95), point(26.2, 15.02)];
  paving.sill(aisle[0], aisle[1]);
  paving.sill(aisle[1], aisle[2]);
  paving.sill(aisle[3], aisle[4]);
  clay.shape([point(-12.48, -0.12), point(26.5, -0.12), ...outer, island(0),
    point(50.12, 14.87), ...aisle, point(26.2, 10.68), shop[2], shop[3], shop[0], point(-12.48, 3.18)]);
  clay.shape([point(length, 0), ...inner, wing(0), point(50.24, 0)]);

  // Keep the full width of the narrow run flush. Cross keys line up
  // with the deck piers and the two brick courses follow the walls.
  banks(mass, borders, [point(-12.34, 0.28), point(26.3, 0.28)], 0, [1], false);
  banks(mass, borders, [shop[0], shop[3], shop[2]], 0, [-1], false);
  for (const t of [-10.5, 0, length / 5, 2 * length / 5, 20]) {
    paving.sill(point(t, 2.82), point(t, 0.5));
  }
  gardens.bed(point(21.05, 4.08), point(21.05, 9.48));

  // Centre the apron and the break in the opposite planting on the
  // last of the five deck bays. Keep both connections at grade.
  const apron = (t, d) => point(gate - d, t);
  clay.shape([outer[0], point(26, 0), apron(0, half), apron(1.52, half)]);
  clay.shape([apron(1.52, -half), apron(0, -half), point(length + 0.64, 0), inner[0]]);
  paving.sill(outer[0], apron(1.52, half));
  paving.sill(apron(1.52, -half), inner[0]);
  paving.trim.landing({ at: apron, length: 1.76, width: 2 * half, files: 5 });
  gardens.bed(point(28.4, 13.25), point(gate - 1.8, 13.25));
  gardens.bed(point(gate + 1.8, 13.25), point(46.85, 13.25));
  paving.trim.landing({ at: (t, d) => apron(11.95 + t, d), length: 3, width: 2.84 });

  for (const { crossing, at, length } of landings) {
    if (crossing !== 1215394597 && crossing !== 1215394598) continue;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    paving.plates.push([...at(length - 0.84, 0), Math.atan2(u - x, v - z)]);
  }
}
