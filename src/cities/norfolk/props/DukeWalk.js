import { edgeFrame } from '../frame.js';
import { FRONTAGE as t, leafTints } from '../materials.js';
import { forkPans } from './ChurchVerges.js';
import { inletApron } from './BoulevardFrontage.js';
import { avenueWell } from './NorthPaving.js';
import { banks, panels } from './WalkRuns.js';

// A short slatted seat on iron frames. The arms, back and feet are
// all on the tree side of the brick header, facing the carriageway.
function seat(mass, point, x, depth) {
  const strip = (l, r, a, b) => [point(x + l, depth + b), point(x + r, depth + b),
    point(x + r, depth + a), point(x + l, depth + a)];
  const bar = (l, r, a, b, base, top, tone) => {
    mass.block(strip(l, r, a, b), { base, top, tone, roof: tone, edges: false, soffit: true });
  };
  for (const u of [-0.78, 0.78]) {
    bar(u - 0.08, u + 0.08, -0.29, 0.3, 0, 0.065, t.tires);
    for (const d of [-0.19, 0.19]) bar(u - 0.046, u + 0.046, d - 0.04, d + 0.04, 0.065, 0.41, t.slate);
    bar(u - 0.05, u + 0.05, -0.28, 0.28, 0.36, 0.41, t.tires);
    bar(u - 0.027, u + 0.027, -0.21, -0.16, 0.41, 0.66, t.slate);
    bar(u - 0.038, u + 0.038, -0.24, 0.29, 0.66, 0.7, t.slate);
    const upright = d => strip(u - 0.034, u + 0.034, d, d + 0.052);
    mass.loft(upright(0.21), upright(0.32), 0.41, 0.95, t.tires, { cap: true });
  }
  for (let i = 0; i < 5; i++) {
    const d = -0.27 + i * 0.097;
    bar(-0.93, 0.93, d, d + 0.082, 0.41, 0.456, t.brick[i % 2]);
    const y = 0.49 + i * 0.095;
    const slat = h => strip(-0.93, 0.93, 0.17 + h * 0.2, 0.212 + h * 0.2);
    mass.loft(slat(y - 0.41), slat(y - 0.33), y, y + 0.08, t.brick[i % 2], { cap: true, soffit: true });
  }
}

// These blocks lie beyond the historic gutter batch. Pour into the
// street mesh with the same joints as the opposite apartment curb.
function channel(mass, drains, stations, side) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const [x, z] = a(0), [u, v] = b(0);
    const { point, length } = edgeFrame(a(0), b(0));
    const cuts = [];
    if (length > 15) {
      const turn = Math.atan2(z - v, u - x);
      const at = point(length / 2, -side * 0.47);
      drains.push([...at, turn]);
      inletApron(mass, [...at, side > 0 ? turn : turn + Math.PI]);
      cuts.push(at);
    }
    forkPans(mass, a, b, side, cuts);
  }
}

// Sweep the asphalt and concrete together without adding a raised
// lip across either footway. The ramp edges define the two tangents.
function fan({ mass, borders, crossingBed }, a, tip, b) {
  const arc = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5, u = 1 - t;
    return a.map((v, j) => u * u * v + 2 * t * u * tip[j] + t * t * b[j]);
  });
  const side = Math.sign((tip[1] - a[1]) * (b[0] - tip[0]) - (tip[0] - a[0]) * (b[1] - tip[1]));
  banks(mass, borders, arc, 0, [side], false);
  const { stations } = borders.at(-1);
  crossingBed.shape([...arc, ...stations.map(at => at(-0.49)).reverse()]);
  for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], side, []);
  return arc;
}

// Two perpendicular ramps share each western corner of Grace. Use
// their actual lips so the tactile surrounds stay behind the paint.
function warning(paving, { at, length }) {
  const [x, z] = at(0, 0), [u, v] = at(length, 0);
  paving.plates.push([...at(length - 0.72, 0), Math.atan2(u - x, v - z)]);
}

function graceCorner(surfaces, paths, point) {
  const { mass, borders, downtown, landings, clay, paving } = surfaces;
  const grace = landings.filter(l => l.crossing === 906700920);
  const near = landings.filter(l => l.crossing === 1304299662);
  const far = landings.filter(l => l.crossing === 1304299661);
  for (const ramp of [...near, ...far, ...grace]) warning(paving, ramp);
  const lip = (ramp, side) => ramp.at(ramp.length, side * ramp.width / 2);
  // Connect the flag runs along both sides of Grace. Keep the last
  // block on the studio side behind the pre-existing flat border.
  const south = paths.get(400661265).pts;
  const north = paths.get(400661282).pts;
  panels(downtown, [grace[1].at(0, 0), south[2], south[1], south[0]], 2.4);
  panels(downtown, [grace[0].at(0, 0), ...north.slice(3)], 2.4);
  panels(downtown, [grace[1].at(0, 0), ...south.slice(4, 6), point(-73, 8.8)], 2.4);
  // The white brick wing leaves a much narrower strip at the turn.
  panels(downtown, [far[1].at(0, 0), point(-49.36, -7.78)], 1.36);
  const southLip = lip(grace[1], 1), northLip = lip(grace[0], -1);
  const southEnd = point(-42.71, 38.64), northEnd = point(-35.53, 46.31);
  clay.shape([southLip, southEnd, point(-46.47, 38.64), point(-46.37, 13.42),
    point(-49.1, 10.29), point(-73, 10.29), point(-73, 7.09), lip(far[0], -1)]);
  clay.shape([northLip, northEnd, point(-32.06, 46.31), point(-30.01, 13.78),
    point(-28.55, 10.62), lip(near[0], 1)]);
  banks(mass, borders, [grace[0].at(grace[0].length, -1.85), northEnd], 0, [-1]);
  channel(mass, paving.drains, borders.at(-1).stations, -1);
  channel(mass, paving.drains, [d => grace[1].at(grace[1].length - d, 1.6),
    d => point(-42.71 - d, 38.64)], 1);
  // Tuck the small corner fans into the space between the two sills.
  for (const [ramp, across, side] of [[grace[0], near[0], -1], [grace[1], far[0], 1]]) {
    const a = lip(ramp, -side), b = lip(across, side);
    const bend = ramp.at(ramp.length, -side * (across.length + 0.04));
    const arc = fan(surfaces, a, bend, b);
    clay.shape([...arc, ramp.at(0, 0)]);
  }
  return near;
}

// The parking aisle meets Duke at a slight skew. Cut its two landings
// normal to the drive and carry a single ladder between the gutters.
function parkingMouth(surfaces, drive, point, half) {
  const { mass, landings, paving, bars, crossingBed, clay } = surfaces;
  const { pts, width } = drive;
  const axis = edgeFrame(pts.at(-1), pts.at(-2));
  const r = width / 2, centre = half + 2.04;
  const across = u => axis.point(centre, u);
  crossingBed.ribbon([axis.point(half - 0.5), axis.point(centre + 2.4)], width, false);
  bars.stripes([across(-r + 0.4), across(r - 0.4)], 2.68, 0.48, 0.54);
  const ends = [];
  for (const side of [1, -1]) {
    const start = across(side * (r + 2.86)), end = across(side * r);
    const { point: at, length } = edgeFrame(start, end);
    const ramp = { at, length, width: 2.68 };
    ends.push(start);
    landings.push(ramp);
    warning(paving, ramp);
    const lip = d => axis.point(d, side * r);
    const tip = point(-side * 5.06, half);
    const arc = fan(surfaces, tip, lip(half), lip(centre - 1.34));
    clay.shape([...arc, at(0, -side * 1.34), point(-side * 6.02, half)]);
    channel(mass, paving.drains, [centre - 1.34, centre + 1.34, centre + 3.05].map(d =>
      inset => axis.point(d, side * (r + inset))), side);
  }
  return ends;
}

// Follow the same three tangents as the apartment curb. Finish the
// tapered brick margins under the raised doorstep and the scored flags.
// The last turn has no room for a standing curb beside the corner.
function apartmentWalk({ mass, borders, paving, crossingBed, clay }, street, front, ramp, corner) {
  const half = street.width / 2;
  const first = edgeFrame([-546.05, -115.39], street.pts[2]);
  const toe = d => first.point(0, -half - d);
  const start = d => ramp.at(ramp.length - d, -ramp.width / 2);
  channel(mass, paving.drains, [start, toe], -1);

  const wall = edgeFrame(front[3], front[4]);
  const approaches = [];
  banks(mass, approaches, [first.point(0), ...street.pts.slice(2, 6)], street.width, [-1], false);
  const curb = approaches[0].stations;
  const last = edgeFrame(street.pts[5], street.pts[6]);
  const finish = d => last.point(6.95, -half - d);
  const tail = [...curb.slice(-2), finish];
  // Cut the old diagonal pavement back to the gutter. Stop before
  // the corner so the asphalt stays within the retained map.
  const seam = edgeFrame(street.pts[4], street.pts[3]);
  crossingBed.shape([seam.point(0.42, half), ...tail.map(at => at(0)),
    ...tail.map(at => at(-2.34)).reverse(), seam.point(0.42, half - 2.34)]);
  borders.push({ stations: tail, width: 0 });
  channel(mass, paving.drains, tail, -1);
  const pad = edgeFrame(corner, street.pts[6]);
  clay.shape([start(0), ...curb.map(at => at(0)), finish(0), pad.point(3.55, 1.6),
    pad.point(3.55), pad.point(-1.6), wall.point(wall.length, -1.15),
    front[4], front[3], first.point(-2.98, -10.83)]);
}

// Both legs of the mapped zebra share one corner on the sidewalk.
// The last granite strip on each landing faces its own carriageway.
function olneyLanding({ landings, paving }, [, duke, corner, olney]) {
  for (const [road, length] of [[duke, 3.55], [olney, 4.36]]) {
    const { point } = edgeFrame(corner, road);
    const ramp = { at: point, length, width: 3.2 };
    landings.push(ramp);
    warning(paving, ramp);
  }
}

export function dukeWalk(surfaces, paths, street, drive, front) {
  const { mass, borders, downtown, paving, clay, trees } = surfaces;
  // Use the drive node as zero. Positive depths face the parking court.
  const { point } = edgeFrame(street.pts[2], street.pts[3]);
  const half = street.width / 2;
  const [near, east] = graceCorner(surfaces, paths, point);
  const [left, right] = parkingMouth(surfaces, drive, point, half);

  const walk = half + 1.86;
  panels(downtown, [near.at(0, 0), point(-24.6, walk), left], 2.4);
  panels(downtown, [right, point(31, walk), point(54.3, walk - 0.73)], 2.4);
  const through = downtown.at(-2);
  const spur = paths.get(400661261).pts;
  panels(downtown, [spur[4], spur[5], point(30.41, walk + 1.18)], 2.05);
  // Cut the diagonal link parallel to the back of the through walk.
  const link = downtown.at(-1);
  link.endCut = 1 / Math.tan(through.turn - link.turn);
  clay.shape([point(23.2, 12.17), point(30.62, 10.13), point(33.18, 12.25),
    point(32.15, 17.36), point(29.86, 17.89), point(23.64, 14.15)]);

  // SouthCorners already supplies the raised curb north of the drive.
  // Match its two tangents and leave the walking line flat at Grace.
  const south = [near.at(near.length, 1.6), point(-5.06, half)];
  banks(mass, borders, south, 0, [1], false);
  channel(mass, paving.drains, borders.at(-1).stations, 1);
  const north = [[-559.7, -143.09], [-570.4, -165], [-580, -186.33]];
  const banksAtLot = [];
  banks(mass, banksAtLot, north, street.width, [1], false);
  const curb = banksAtLot[0].stations;
  channel(mass, paving.drains, [d => point(5.06, half + d), ...curb], 1);
  clay.shape([...south, point(-3.1, half + 0.59), point(-3.02, 12.52),
    point(-26.82, 12.52), point(-31.19, 10.45), near.at(0, 0)]);
  clay.shape([point(3.22, half + 0.6), point(5.06, half), ...curb.map(at => at(0)),
    point(54.3, 11.47), point(31, 12.23), point(3.22, 12.23)]);
  // Both parking verges are west of the downtown lawn batch. Use the
  // street mesh for the shallow sod edges and leave the aisle clear.
  const sod = { top: 0.023, tone: t.bronze, roof: leafTints[3], edges: false };
  mass.block([point(-30.01, 13.78), point(-29.09, 11.83), point(-26.82, 12.52), point(-5, 12.52),
    point(-13.24, 16.86), point(-28.57, 40.08), point(-31.67, 40.08)], sod);
  mass.block([point(33.18, 12.25), point(54.3, 11.47), point(54.3, 12.23),
    point(34.6, 17.2)], sod);

  const olney = paths.get(400661296).pts;
  apartmentWalk(surfaces, street, front, east, olney[2]);
  olneyLanding(surfaces, olney);

  // Keep the west bank seating and tree pits behind the clear walk,
  // with gaps at both parking approaches and the accessible aisle.
  const sites = [[-22, 11.36], [-10.5, 11.36], [10, 11.24], [20, 11.24], [37, 11.03], [46, 10.75]];
  sites.forEach(([x, depth], i) => {
    const at = point(x, depth);
    avenueWell(mass, at, { at: point });
    trees.push({ id: 1203351900 + i, at, clearance: 4.25, size: 0.73 + 0.045 * (i % 3) });
  });
  seat(mass, point, -18.8, 11.32);
  seat(mass, point, 16.8, 11.21);
}
