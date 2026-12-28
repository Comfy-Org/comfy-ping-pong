import { edgeFrame } from '../landmarks/Frontage.js';
import { driveSill } from './EastCorners.js';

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
  paving.gutter({ stations: [d => point(-3.89 - d, -3.82), d => point(-3.75 - d, 2.23)] });
  tables.shape([at(length, -1.2), right, point(3.59, -9), point(7.16, -9), at(length, 1.2)]);
  crossingBed.shape([point(7.26, -1.9), point(7.26, 1.9), point(10.48, 1.9), point(10.48, -1.9)]);
}

// The Mews narrows at each projecting bay. Follow the recessed
// fronts with a flush brick threshold and a stepped granite edge.
export function mewsBays({ paving, setts, tables }, mouth, width, bay) {
  const at = mouth.point;
  const start = 9.05, end = 19.84;
  const edge = [at(start, 1.72), at(11.8, 1.72), at(14.65, 1.15), at(15.21, 2.96), at(end, 2.05)];
  setts.ribbon([at(0), at(start)], width, false);
  setts.shape([at(start, -width / 2), at(end, -width / 2), ...edge.slice().reverse()]);
  tables.shape([...edge, at(end, 3.54), bay[4], bay[5], bay[6]]);
  for (let i = 1; i < edge.length; i++) paving.sill(edge[i], edge[i - 1]);
  paving.sill(at(end, -width / 2), edge.at(-1));
}
