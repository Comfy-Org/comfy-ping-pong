import { edgeFrame } from '../landmarks/Frontage.js';
import { rowFront } from '../landmarks/FreemasonRow.js';
import { driveSill } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// The parking cuts are overpainted with asphalt. Use the late paving
// layer for the dropped sills so the approach flags stay visible.
function landing(paving, from, to, width) {
  const { length, point } = edgeFrame(from, to);
  paving.trim.landing({ at: point, length, width });
  paving.plates.push([...point(length - 1.08), Math.atan2(to[0] - from[0], to[1] - from[1])]);
}

export function parkingCuts({ paving, tables, setts, clay, crossingBed, bars }, paired, aisle, bank) {
  // The two east drives have a short refuge between them. Keep the
  // centre course in brick with a granite sill facing each ladder.
  const { point, length } = edgeFrame(paired[1], paired[2]);
  for (const t of [0, length]) {
    crossingBed.ribbon([point(t, -1.56), point(t, 1.56)], 6, false);
    bars.stripes([point(t - 3), point(t + 3)], 2.86, 0.49, 0.58);
  }
  const end = length + 3;
  const across = t => [point(t, -1.43), point(t, 1.43)];
  tables.ribbon([point(3), point(length - 3)], 2.86, false);
  paving.sill(...across(3).reverse());
  paving.sill(...across(length - 3));
  landing(paving, point(-5.54), point(-3), 2.86);
  landing(paving, point(end + 2.5), point(end), 2.86);
  clay.shape([point(-6, -2.65), point(-3, -2.56), point(-3, 1.58), point(-6, 1.58)]);
  clay.shape([point(end, -2.17), point(end + 4, -2.11), point(end + 4, 1.62), point(end, 1.62)]);

  // Carry the street-side channel round the outer corners. Both
  // returns end outside the paint on the two narrow landings.
  const near = paving.returnGutter(point(-4.36, -2.59), point(-3, -2.55), point(-3, -1.43));
  const far = paving.returnGutter(point(end, -1.43), point(end, -2.14), point(11.14, -2.13));
  setts.shape([...near, point(-3, -3.36), point(-4.36, -3.36)]);
  setts.shape([...far, point(11.14, -3.1), point(end, -3.1)]);
  paving.gutter({ stations: [d => point(-14.29, -2.86 + d), d => point(-4.36, -2.59 + d)] });

  // The west zebra turns onto a shared aisle. Its last stripe lies
  // beyond the driveway centre. Seat the second plate past that bar.
  const approach = edgeFrame(aisle[0], aisle[1]);
  const { point: at } = edgeFrame(aisle[1], aisle[2]);
  paving.plates.push([...approach.point(approach.length - 4.04, 0.16),
    Math.atan2(aisle[1][0] - aisle[0][0], aisle[1][1] - aisle[0][1])]);
  landing(paving, at(7.62), at(4.96), 3.2);
  tables.shape([at(4.96, -1.6), at(7.62, -1.6), at(8.52, -0.8), at(8.52, 2.06), at(4.96, 2.01)]);
  paving.sill(at(8.52, -0.8), at(8.52, 2.06));

  paving.gutter(bank);
  // End the cobbled carriageway on a continuous line of channel
  // stones, flush where the adjoining aisle shares the footway.
  paving.gutter({ stations: [d => at(4.96, 2.01 - d), bank.stations.at(-1)] });
  paving.gutter({ stations: [d => at(-8.43, 1.85 - d), d => at(-3, 1.93 - d)] });
  tables.shape([at(38.42, -1.02), at(40.48, -1.02), at(45.82, -3.38),
    at(45.82, 0.94), bank.stations[0](0), at(38.42, 2.53)]);
  paving.sill(at(38.42, 2.53), at(38.42, -1.02));
}

// The far end of the mapped path continues beyond the retained
// block. Finish the near walk across the drive, within the last
// few metres of the stone street, without extending the road.
export function freemasonDrive({ paving, crossingBed, setts, tables }, mass, drive, path) {
  const { point } = edgeFrame(drive.pts[0], drive.pts[1]);
  const walk = edgeFrame(path[1], path[2]);
  const start = walk.point(-2.52), finish = walk.point(2.38);
  const { point: at, length } = edgeFrame(start, finish);
  paving.trim.landing({ at, length, width: 2.4 });
  const left = point(3.75, 2.59), right = [-530.93, 305.8];
  driveSill({ crossingBed }, mass, start, finish, left, right);
  setts.shape([point(-3.77, -4.11), right, left, point(-3.75, 2.23)]);
  paving.sill(point(-3.75, 2.23), left);
  tables.shape([at(length, -1.2), right, point(3.59, -9), point(7.16, -9), at(length, 1.2)]);
  crossingBed.shape([point(7.26, -1.9), point(7.26, 1.9), point(10.48, 1.9), point(10.48, -1.9)]);
}

// Follow the west edge of Duke from one flush ramp to the next.
// Both corner fans use the same tangents as the gutter on the straight.
function dukeKerb({ mass, borders, paving }, road, start, end, near, far) {
  const f = edgeFrame(road.pts[start], road.pts[end]);
  const at = (s, d = 0) => f.point(s, -road.width / 2 - d);
  const stop = f.length - far;
  const entry = paving.returnGutter(at(near, 1.83), at(near), at(near + 1.83));
  const exit = paving.returnGutter(at(stop - 1.43), at(stop), at(stop, 1.43));
  const lip = [...entry, ...exit];
  banks(mass, borders, lip, 0, [-1]);
  paving.gutter({ stations: [d => at(near + 1.83, d), d => at(stop - 1.43, d)] });
  return lip;
}

// Carry the brick field round the lawn to the recessed porch.
// Turn the clipped beds back before the open path to the gallery.
function gardenCorner(surfaces, road, ring) {
  const { clay, paving, gardens } = surfaces;
  const lip = dukeKerb(surfaces, road, 13, 11, 0.1, 2.37);
  const corner = [-414.71, 264.1];
  clay.shape([ring[13], ...lip, corner, [-416.15, 265.92], [-416.05, 251.1],
    ring[2], ring[1], ring[0]]);
  paving.sill(lip[0], [-410.74, 240.13]);
  paving.sill(corner, lip.at(-1));
  const gate = edgeFrame(ring[6], ring[7]);
  const x = gate.length / 2;
  const path = edgeFrame(gate.point(x, 0.22), [-425.68, 266.19]);
  clay.ribbon([path.point(0), path.point(path.length)], 1.94, false);
  paving.sill(path.point(path.length, -0.97), path.point(path.length, 0.97));
  for (const side of [-1, 1]) {
    const edge = d => path.point(d, side * 0.98);
    paving.sill(edge(0), edge(path.length));
    gardens.bed(path.point(1.3, side * 1.82), path.point(5.61, side * 1.82));
  }
  gardens.bed([-431.87, 264.41], [-427.44, 264.5]);
  gardens.bed([-424.04, 264.53], [-417.21, 264.61]);
  gardens.bed([-417.11, 263.18], [-416.91, 252.13]);
  gardens.bed([-419.44, 251.99], [-422.69, 251.84]);
}

// The two brick walks meet at a skew beside the last stoop. Carry
// the herringbone under the headers to the actual curb returns, then
// turn the granite garden edge behind the tree at the corner.
export function freemasonBend(surfaces, { stations }, houses, row, road, garden) {
  const { clay, gardens, paving } = surfaces;
  const { point, length } = edgeFrame(row[1], row[2]);
  const corner = [houses.point(houses.length, 2.52), [-449.23, 282.93],
    [-445.62, 282.93], point(0)];
  clay.shape([...stations.slice(0, -1).map(at => at(0)), houses.point(houses.length - 4.5, 4.71),
    ...corner, point(length, 0), point(length, 3.74)]);
  for (let i = 1; i < corner.length; i++) paving.sill(corner[i - 1], corner[i]);

  // Carry the brick walk behind the feet of the four stairs. Fit
  // each return to its own gate so the granite never crosses a tread.
  for (const { centre, door } of rowFront(length)) {
    const l = centre - 1.88, r = centre + 1.88;
    gardens.bed(point(l + 0.14, 1), point(r - 0.14, 1));
    paving.sill(point(l), point(l, 1.68));
    paving.sill(point(l - 0.32, 1.68), point(r + 0.32, 1.68));
    paving.sill(point(r, 1.68), point(r));
    paving.sill(point(door - 0.92, 3.38), point(door + 0.92, 3.38));
  }

  // Turn onto Duke between the zebra landing and the rear lane.
  // Keep the two curb drops clear of the mapped transverse walks.
  const lip = dukeKerb(surfaces, road, 9, 8, 2.05, 2.37);
  const rear = [-417, 300.84];
  clay.shape([point(length, 3.29), ...lip, rear, [-417, row[3][1]], row[3], point(length)]);
  paving.sill(lip[0], point(length, 3.29));
  paving.sill(rear, [-413.66, rear[1]]);
  paving.sill([-410.54, rear[1]], lip.at(-1));
  gardenCorner(surfaces, road, garden);
}

// The footway behind the Freemason row crosses the service lane on
// a skew. Continue the clay across it at grade, with the two aprons
// cut to the lane edges and the headers running along the wheel tracks.
function courtCrossing({ tables, paving, landings }, alley, walk) {
  const lane = edgeFrame(alley.pts.at(-2), alley.pts.at(-1));
  const half = alley.width / 2, span = 2.78;
  // Shift along the lane as the walk crosses it. Keep the cuts
  // parallel to the curbs rather than square to the skew footway.
  const [x, z] = walk[3], [u, v] = walk[4], [a, b] = lane.point(1);
  const skew = ((u - x) * (a - x) + (v - z) * (b - z)) / ((v - z) * (a - x) - (u - x) * (b - z));
  const point = (t, d) => lane.point(t * skew + d, -t);
  tables.shape([point(-half, -span / 2), point(-half, span / 2), point(half, span / 2), point(half, -span / 2)]);
  for (const side of [-1, 1]) {
    const length = 2.52;
    const at = (t, d = 0) => point(side * (half + length - t), -side * d);
    landings.push({ at, width: span, length });
    const [x, z] = at(length - 0.98, 0), [u, v] = at(length, 0);
    paving.plates.push([x, z, Math.atan2(u - x, v - z)]);
    paving.trim.curbBorder({ width: 0, stations: [-half, half].map(t =>
      d => point(t, side * (span / 2 - d))) });
  }
}

// Duke bends gently past the Mews. At the bend the mapped walk
// reaches the carriageway. Drop the granite to grade until the two
// lines diverge again, keeping the gutter continuous through the dip.
export function dukeCourts(surfaces, duke, alley, walk, { court, corner, block, end }) {
  const { mass, borders, clay, gardens, paving, trees } = surfaces;
  const [crossing, bend, middle, junction] = duke.pts.slice(5, 9);
  const north = edgeFrame(junction, middle), south = edgeFrame(bend, crossing);
  const edge = (axis, t) => axis.point(t, -duke.width / 2);
  const lip = t => edge(south, t);
  const at = (t, d) => north.point(t, -duke.width / 2 - d);
  const mouth = alley.width / 2;
  const arc = paving.returnGutter(at(mouth, 1.94), at(mouth, 0), at(mouth + 1.94, 0));
  const high = [arc.at(-1), edge(north, north.length), lip(0), lip(1.55)];
  const low = [high.at(-1), lip(38.6)];
  const tail = [low[1], lip(south.length - 2.54)];
  banks(mass, borders, [...arc.slice(0, -1), ...high], 0, [-1]);
  const straight = borders.at(-1).stations.slice(arc.length - 1);
  paving.gutter({ stations: straight }, { frameInlets: true });
  paving.sill(low[1], low[0]);
  banks(mass, borders, low, 0, [-1], false);
  paving.gutter(borders.at(-1), { frameInlets: true });
  banks(mass, borders, tail, 0, [-1]);
  paving.gutter(borders.at(-1), { frameInlets: true });

  // Join the existing lane walk and the brick path to the Mews.
  // Follow the building jogs, leaving the passages between them open.
  paving.sill([-413.36, 305.44], [-417, 305.44]);
  paving.sill(arc[0], [-410.38, 305.44]);
  clay.shape([[-417, 305.44], ...arc, ...high.slice(1), corner[0], court[2], court[1], [-417, 314.32]]);
  clay.shape([...low, tail[1], end[9], ...end.slice(4, 9).reverse(),
    ...block.slice(3, 9).reverse(), [-413.89, 352.6], [-411.7, 352.6], [-411.7, corner[1][1]], corner[1], corner[0]]);
  // Stone keys mark the level entries through to the three courts.
  // Return them against the projecting bay before College Place.
  for (const [a, b] of [[court[2], [-412.99, 340.51]], [block[8], [-414.37, 396.56]],
    [end[4], end[5]], [end[6], end[7]], [end[8], end[9]]]) paving.sill(a, b);
  courtCrossing(surfaces, alley, walk);

  // Two long tree pits between the lane and the narrow reach. The
  // second is slimmer where the footway angles towards the curb.
  for (const [i, t] of [9.6, 20.8].entries()) {
    const depth = i ? 1.84 : 2.12;
    gardens.treeStrip((s, d) => at(t - s, d), 0, () => depth);
    trees.push({ id: 206065430 + i, at: at(t, (0.34 + depth) / 2), clearance: 4.5, size: 0.9 });
  }
  const wall = edgeFrame(block[5], block[6]);
  const tree = wall.point(4.23, 2.18);
  gardens.well(tree);
  trees.push({ id: 206065432, at: tree, clearance: 4.2, size: 0.65 });
  gardens.bed([-412.04, 357.32], [-412.13, 362.12]);
  gardens.bed([-412.29, 374.19], [-412.51, 378.42]);
  gardens.bed([-412.7, 383.42], [-412.85, 388.37]);
}

// West of Yarmouth the mapped brick walk passes the workshop on
// one side and the recessed stoop on the other. Stay on the town side
// of the service drive where the street leaves the survey.
export function freemasonFronts(surfaces, street, drive, workshop) {
  const { mass, borders, paving, clay, grass, gardens } = surfaces;
  const at = street.point;
  const lane = edgeFrame(drive.pts[1], drive.pts[2]);
  const kerb = (t, d = 0) => lane.point(t, -drive.width / 2 - d);

  // Round the rear corner of the driveway apron. The channel turns
  // with the standing stones, beyond the full width of the crossing.
  const arc = paving.returnGutter(kerb(2.24, 1.65), kerb(2.24), kerb(3.89));
  banks(mass, borders, [...arc, kerb(lane.length)], 0, [-1]);
  paving.gutter({ stations: [d => kerb(3.89, d), d => kerb(lane.length, d)] });
  const verge = [kerb(3.44, 1.25), kerb(3.44, 5.23), kerb(7.12, 5.23),
    kerb(7.12, 0.72), kerb(4.12, 0.72)];
  grass.shape(verge);
  clay.shape([kerb(1.17, 0.38), ...arc, kerb(lane.length),
    at(8.84, 13.48), at(9.06, 7.1)], [verge]);
  paving.sill(verge[1], verge[0]);
  paving.sill(verge[2], kerb(3.12, 5.23));
  gardens.bed(kerb(3.98, 1.69), kerb(6.81, 1.69));

  // The paired doors occupy the second of the two shop bays.
  // Centre their stone landing on the glazing.
  const wall = edgeFrame(workshop.ring[7], workshop.ring[0]);
  const door = wall.length * 0.75;
  clay.shape([wall.point(0), wall.point(wall.length), at(8.7, 7.1), at(19.5, 7.32)]);
  const entry = edgeFrame(wall.point(door, 0.13), wall.point(door, 4.09));
  paving.trim.landing({ at: entry.point, length: entry.length, width: 2.68 });
  gardens.bed(wall.point(0.84, 1.47), wall.point(5.64, 1.47));
  paving.sill(wall.point(0.33), wall.point(0.33, 2.58));
  paving.sill(wall.point(0.01, 2.58), wall.point(6.31, 2.58));
  paving.sill(wall.point(5.99, 2.58), wall.point(5.99));

  // A curbside band of set brick continues to the tree well. Leave
  // the stoop path open and key the garden edge into its two jambs.
  clay.shape([at(-1.84, -4.13), at(19.75, -4.04), at(21.05, -6.01),
    at(20.87, -10.12), at(18.02, -10.91), at(16.52, -9.07), at(-1.49, -9.99)]);
  const garden = edgeFrame(at(5.07, -9.66), at(16.52, -9.07));
  const { point, length } = garden;
  paving.sill(point(0), point(length));
  paving.sill(at(-1.49, -9.99), at(3.06, -9.74));
  grass.shape([point(0, 0.32), point(length, 0.32), at(17.66, -11.48),
    at(16.14, -15.73), at(5.22, -15.14)]);
  gardens.bed(point(0.49, -1.21), point(6.77, -1.21));
  gardens.bed(point(7.18, -1.21), point(length - 0.43, -1.21));
}

// Beyond the Mews, the brick extends from the granite curb to the
// houses. Follow both curb mitres and the projecting bay where the
// walk narrows on the corner.
export function yarmouthBend({ clay, paving }, [row, corner], { point }, bay) {
  const [, bend, end] = corner.stations;
  clay.shape([end(0), bend(0), point(9, -3.75), point(8.4, -10.2),
    ...bay.slice(7, 13).reverse(), end(3.6)]);
  // Turn the stone edging back into the recessed side entrance.
  for (let i = 8; i < 12; i++) paving.sill(bay[i], bay[i + 1]);
  paving.sill(bay[12], point(8.4, -10.2));

  // One uninterrupted brick field behind the street tree. Carry the
  // inner soldier course round the bend and stop at the stoop paths.
  const [, turn, lip] = row.stations;
  clay.shape([lip(0), turn(0), point(18.6, 3.75), point(21.32, 7.32),
    point(21.32, 11.5), point(-6.68, 11.72), point(-6.68, 5.68), lip(2.9)]);
  const at = t => d => point(t, 3.75 + d);
  for (const stations of [[lip, turn, at(1.17)], [at(2.77), at(10.85)], [at(12.45), at(19.6)]]) {
    paving.trim.curbBorder({ width: 2.83, stations });
  }
}

// Fit the herringbone between the hedge beds and the back of the
// Mews curb. The walk widens as it turns towards the Yarmouth ramp.
function mewsGarden({ clay, paving, mass, borders }, [end, bend, lip], crossing) {
  const hedge = [[-507.12, 351.65], [-500.18, 351.55], [-492.35, 352.08], [-490.71, 352.34]];
  clay.shape([hedge[0], hedge[1], [-492.64, 351.77], [-492.45, 351.1],
    [-490.7, 351.41], [-488.9, 355.8], crossing(0), lip(0), bend(0), end(0)]);
  banks(mass, borders, hedge, 0, [-1], false);
  // Close the clipped bed ends at the wall pier and return the stone
  // course across the far end of the walk, short of the gutter.
  clay.shape([[-500.84, 349.92], [-499.54, 349.97], [-499.54, 351.76], [-500.84, 351.76]]);
  paving.sill([-500.02, 351.54], [-500.02, 349.94]);
  paving.sill(hedge[0], end(0.53));
  paving.gutter({ stations: [lip, crossing] });
}

// Keep the projecting bays on a flush apron. Turn both granite courses
// at the same mitres, including the joint across the end of the setts.
export function mewsBays(surfaces, mouth, width, bay, { stations }) {
  const { paving, setts, tables, mass, borders } = surfaces;
  const at = mouth.point, start = 9.05;
  const crossing = d => at(start, -width / 2 - d);
  mewsGarden(surfaces, stations, crossing);
  const front = edgeFrame(bay[3], bay[4]);
  const edge = [at(start, 1.72), at(11.8, 1.72), at(14.65, 1.15),
    front.point(front.length - 0.84, 1.54), front.point(0.24, 1.54)];
  const joint = stations[1];
  setts.ribbon([at(0), at(start)], width, false);
  setts.shape([crossing(0), joint(0), ...edge.slice().reverse()]);
  tables.shape([...edge, front.point(0.24), bay[4], bay[5], bay[6], at(start, 3.12)]);
  banks(mass, borders, [...edge, joint(-0.42)], 0, [1], false);
  paving.gutter(borders.at(-1), { fitEnds: true });

  // The entrance is centred on the first of three bays. Stop the
  // landing at the brick header so the full channel remains visible.
  const door = front.length / 6;
  paving.trim.landing({ length: 1.16, width: 1.96, at: (t, d) => front.point(door - d, 0.16 + t) });
}
