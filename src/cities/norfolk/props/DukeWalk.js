import { edgeFrame } from '../frame.js';
import { circle } from '../landmarks/MemorialDome.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { FRONTAGE as t, leafTints } from '../materials.js';
import { forkPans } from './ChurchVerges.js';
import { inletApron } from './BoulevardFrontage.js';
import { avenueWell } from './NorthPaving.js';
import { banks, panels } from './WalkRuns.js';

// A short slatted seat on iron frames. The arms, back and feet are
// all on the tree side of the brick header, facing the carriageway.
export function seat(mass, point, x, depth) {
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
function returnArc(a, tip, b, segments = 5) {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments, u = 1 - t;
    return a.map((v, j) => u * u * v + 2 * t * u * tip[j] + t * t * b[j]);
  });
}

function fan({ mass, borders, crossingBed }, a, tip, b) {
  const arc = returnArc(a, tip, b);
  const side = Math.sign((tip[1] - a[1]) * (b[0] - tip[0]) - (tip[0] - a[0]) * (b[1] - tip[1]));
  banks(mass, borders, arc, 0, [side], false);
  const { stations } = borders.at(-1);
  crossingBed.shape([...arc, ...stations.map(at => at(-0.49)).reverse()]);
  for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], side, []);
  return arc;
}

// Two perpendicular ramps share each western corner of Grace. Use
// their actual lips so the tactile surrounds stay behind the paint.
export function warning(paving, { at, length }) {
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

// Duke narrows at York. The crossings on the two sides of the park
// are offset, and the east leg of York jogs south at the junction.
// Work along the straight York block with zero at the Duke road node.
export function dukeYork(surfaces, paths, york, drive) {
  const { mass, borders, downtown, landings, clay, paving, crossingBed } = surfaces;
  const [centre, bend, west] = york.pts;
  const block = edgeFrame(bend, west);
  const [x, z] = centre;
  const axis = edgeFrame(centre, [x + bend[0] - west[0], z + bend[1] - west[1]]);
  const p = (u, v) => axis.point(u, -v);
  // Leave one flat stone beyond each ramp before the standing curb.
  const lip = (r, side, extra = 0) => r.at(r.length, side * (r.width / 2 + extra));
  const belmont = landings.find(r => r.crossing === 400602406);
  const flats = landings.find(r => r.crossing === 400602400);
  const [north, south] = landings.filter(r => r.crossing === 1492961069);
  const yorkRamp = landings.find(r => r.crossing === 400602401);

  // The split crossings have a short link beyond the centre line
  // at one end. Cut one sill there, square to the painted bars.
  const finish = (id, end, start, stop) => {
    const { pts, width } = paths.get(id);
    const { point } = edgeFrame(pts.at(end), pts[1]);
    const ramp = { at: (t, d) => point(t + start, d), length: stop - start, width };
    landings.push(ramp);
    return ramp;
  };
  const park = finish(400602400, 0, -2.74, 0.74);
  const corner = finish(400602406, -1, 0, 3.26);
  for (const r of [belmont, corner, north, south, flats, park]) warning(paving, r);

  // End the street surface exactly at the eight granite lips. The
  // park-side York sill is laid by parkApproach in the York gutter.
  const lawn = block.point(0.34 - yorkRamp.width / 2, york.width / 2);
  const ne = fan(surfaces, lip(corner, 1), p(5.64, -1.15), lip(north, -1));
  const se = fan(surfaces, lip(south, 1), p(3.29, 6.41), lip(flats, -1));
  const sw = fan(surfaces, lip(park, 1), p(-4.06, -0.49), lawn);
  crossingBed.shape([
    lip(yorkRamp, 1), lip(belmont, -1), lip(belmont, 1), lip(corner, -1),
    ...ne, lip(north, 1), lip(south, -1), ...se, lip(flats, 1), lip(park, -1),
    ...sw,
  ]);
  clay.shape([...ne, p(10.5, -1.14), p(10.81, -8.2), p(5.82, -8.2)]);
  clay.shape([...se, p(3.2, 12.31), p(10.21, 12.31), p(10.21, 6.49)]);
  clay.shape([...sw, block.point(0.34 - 1.6, york.width / 2 + 2.44),
    p(-8.75, 3.4), p(-8.75, 12.22), p(-4.33, 12.22)]);

  // Continue the York paving on both sides past the bend in the road.
  // The park run stays flush beside the mapped diagonal onto the lawn.
  const eastEnd = [p(26.45, -0.77), p(26.45, 6.78)];
  for (const [ramp, end, side] of [[north, eastEnd[0], 1], [south, eastEnd[1], -1]]) {
    const start = lip(ramp, side, 0.24);
    // The narrow north walk shares the curb strip with its through flags.
    banks(mass, borders, [start, end], 0, [side], side < 0);
    channel(mass, paving.drains, borders.at(-1).stations, side);
    clay.shape([start, end, p(26.45, side > 0 ? -3.83 : 11.23), ramp.at(0, side * 1.6)]);
  }
  crossingBed.shape([lip(north, 1), ...eastEnd, lip(south, -1)]);
  panels(downtown, [north.at(0, 0), p(26.45, -2.53)], 2.4);
  panels(downtown, [...paths.get(400685103).pts.slice(-2).reverse(), p(26.45, 9.32)], 2.4);
  panels(downtown, paths.get(1492961070).pts, 2.4);
  const turn = paths.get(400602393).pts;
  panels(downtown, turn.slice(1, 6), 2.4);
  const end = dukePark(surfaces, p, lip(park, -1, 0.24), paths.get(400602391).pts[11]);
  dukeAprons(surfaces, p, lip(flats, 1, 0.24), drive);
  return end;
}

// Run the park bank down to the second drive opposite. Keep the
// planting behind the two files of flags, with a seat in the gap.
function dukePark({ mass, borders, paving, clay, grass, downtown, trees }, p, lip, gate) {
  const bank = [lip, p(-4.41, 19), p(-4.56, 38.25)];
  banks(mass, borders, bank, 0, [-1]);
  channel(mass, paving.drains, borders.at(-1).stations, -1);
  const end = p(-6.82, 38.25);
  panels(downtown, [p(-6.6, 12.07), end], 2.4);
  clay.shape([...bank, p(-8.53, 38.25), p(-8.53, 12.07)]);
  grass.shape([p(-14.4, 2.64), p(-8.04, 2.64), p(-8.04, 38.25), p(-14.4, 38.25)]);
  // Turn the last full bay in towards the iron fence and meet the
  // park path at its last bend, stopping at both inside headers.
  const link = edgeFrame(gate, p(-6.8, 34.55));
  const tie = [link.point(1.09), link.point(link.length - 1.16)];
  clay.ribbon(tie, 2.48, false);
  panels(downtown, tie, 2.16);
  const along = (u, d) => p(-d, -u);
  for (const [i, s] of [6.8, 18.5, 30.2].entries()) {
    const at = along(-s, 9.88);
    avenueWell(mass, at, { at: along });
    trees.push({ id: 4006023930 + i, at, clearance: 4.6, size: 0.84 + 0.06 * i });
  }
  seat(mass, along, -12.63, 9.73);
  return { curb: bank.at(-1), walk: end };
}

// Both driveways share the same footway. Project each crossing onto
// its own skew aisle so the curb, paving and paint end on one line.
function dukeAprons(surfaces, p, lip, { pts, width }) {
  const { mass, borders, paving, clay, grass, gardens, crossingBed, bars, landings } = surfaces;
  const half = width / 2;
  const ends = [], ramps = [];
  for (const [a, b] of [[pts[5], pts[4]], [pts[0], pts[1]]]) {
    const { point, length } = edgeFrame(a, b);
    const centre = length, apron = 2.17;
    const across = d => point(centre, d);
    for (const side of [1, -1]) {
      const { point: along, length: span } = edgeFrame(across(side * (half + apron)), across(side * half));
      const ramp = { at: along, length: span, width: 2.74 };
      landings.push(ramp);
      warning(paving, ramp);
      ramps.push(ramp);
      const start = point(3.75, side * (half + 1.07));
      const finish = point(centre - ramp.width / 2, side * half);
      const arc = fan(surfaces, start, point(3.75, side * half), point(5.12, side * half));
      const line = [arc.at(-1), finish];
      banks(mass, borders, line, 0, [side], false);
      channel(mass, paving.drains, borders.at(-1).stations, side);
      clay.shape([...arc, finish, ramp.at(0, side * 1.37), point(3.75, side * (half + apron))]);
      ends.push(start);
    }
    crossingBed.ribbon([point(2.7), point(centre + 2.4)], width, false);
    bars.stripes([across(half - 0.32), across(-half + 0.32)], 2.74, 0.49, 0.55);
  }
  for (const line of [[lip, ends[0]], [ends[1], ends[2]]]) {
    banks(mass, borders, line, 0, [1]);
    channel(mass, paving.drains, borders.at(-1).stations, 1);
  }
  // Splay the end joints onto the two skew landings. Otherwise the
  // square ends of the concrete panels leave triangular holes in the walk.
  const [first, middle, last] = ramps;
  const bridge = (a, b) => {
    const length = edgeFrame(a(0), b(0)).length;
    const at = (t, d) => {
      const end = b(d);
      return a(d).map((v, i) => v + (end[i] - v) * t / length);
    };
    landings.push({ at, length, width: 2.4 });
  };
  bridge(d => p(8.42 + d, 12.05), d => first.at(0, d));
  bridge(d => middle.at(0, -d), d => last.at(0, d));
  clay.shape([lip, ends[0], first.at(first.length, 1.37), p(10.2, 10.21)]);
  // Return the brick all the way to the inside of the loop. The
  // carriageway runs obliquely past the two different ramp angles.
  const inside = edgeFrame(pts[3], pts[2]);
  const start = inside.point(3.11, half), end = inside.point(inside.length - 3.29, half);
  clay.shape([ends[1], ends[2], last.at(last.length, 1.37), end, start,
    middle.at(middle.length, -1.37)]);
  banks(mass, borders, [start, end], 0, [-1], false);
  channel(mass, paving.drains, borders.at(-1).stations, -1);

  // Keep the planting on the building side of the through flags.
  // Follow the flare of the outer driveway back to the short hedge.
  const turn = [first.at(first.length, first.width / 2 + 0.24), p(13.62, 18.21), p(14.9, 18.72),
    p(15.83, 19.71), p(16.2, 21.14)];
  banks(mass, borders, turn, 0, [1]);
  channel(mass, paving.drains, borders.at(-1).stations, 1);
  grass.shape([...turn, p(20.12, 21.14), p(20.12, 10.63), p(9.74, 10.63)]);
  gardens.bed(p(11.56, 13.16), p(18.46, 13.16));
}

// Duke at Bute. The park crossing leans west while the long ramp
// opposite points down Duke. Use the cut ends of all three zebras
// rather than centring a square intersection on the two road axes.
export function dukeBute(surfaces, paths, street, { yorkEnd, parkStart, rowStart }) {
  const { mass, borders, downtown, landings, clay, grass, trees, paving, crossingBed } = surfaces;
  const [centre, cross] = street.pts;
  const axis = edgeFrame(cross, centre);
  const p = (u, v) => axis.point(axis.length + u, -v);
  const [park, row] = landings.filter(r => r.crossing === 400602387);
  const [west, east] = landings.filter(r => r.crossing === 1324742538);
  const [south, north] = landings.filter(r => r.crossing === 1492961068);
  const lip = (r, s) => r.at(r.length, s * r.width / 2);
  for (const ramp of [park, row, west, east, south, north]) warning(paving, ramp);

  // A flush granite key lets the curb drop clear of each skew ramp.
  // Carry the same joints through both courses around the return.
  const key = (r, side) => {
    const a = lip(r, side), b = r.at(r.length, side * (r.width / 2 + 0.48));
    if (side > 0) paving.sill(a, b);
    else paving.sill(b, a);
    return b;
  };
  const bank = (line, side) => {
    banks(mass, borders, line, 0, [side]);
    channel(mass, paving.drains, borders.at(-1).stations, side);
  };
  bank([parkStart, key(park, -1)], 1);
  bank([rowStart, key(row, 1)], -1);
  clay.shape([parkStart, lip(park, -1), park.at(0, -1.6), p(-21.34, -8.12)]);
  clay.shape([rowStart, lip(row, 1), row.at(0, 1.6), p(-21.94, 7.31)]);

  // Continue the York curb to the park turn. The tree pits occupy
  // the grass strip between the new flags and the older diagonal path.
  const duke = [yorkEnd.curb, p(-3.63, -24.04), p(-3.37, -8.42)];
  const nw = returnArc(duke.at(-1), p(-3.29, -3.76), p(-8.21, -3.76), 9);
  bank([...duke.slice(0, -1), ...nw, key(park, 1)], -1);
  panels(downtown, [yorkEnd.walk, p(-6.08, -24.04), p(-6.58, -8.16)], 2.4);
  panels(downtown, [paths.get(400602388).pts[0], p(-5.38, -7.06)], 2.2);
  clay.shape([...duke.slice(0, -1), ...nw, lip(park, 1), park.at(0, 1.6),
    p(-14.2, -8.22), p(-7.96, -8.22), p(-8.53, -43.24)]);
  grass.shape([p(-16.67, -43.24), p(-8.53, -43.24), p(-7.96, -8.22), p(-16.67, -8.22)]);
  const along = (u, d) => p(-d, -u);
  for (const [i, s] of [39.1, 27.6, 16.1].entries()) {
    const at = p(-9.84, -s);
    avenueWell(mass, at, { at: along });
    trees.push({ id: 4006023880 + i, at, clearance: 4.6, size: 0.88 + i * 0.04 });
  }

  // Turn the herringbone field around the house row. Carry its
  // outside course past the long west landing to the bend in Duke.
  const sw = returnArc(p(-8.64, 3.78), p(-3.93, 3.61), key(west, 1), 9);
  bank([key(row, -1), ...sw], -1);
  const bend = [key(west, -1), p(-4.38, 15.18), p(-6.12, 22.66)];
  bank(bend, -1);
  const houses = paths.get(400685127).pts;
  clay.shape([lip(row, -1), ...sw, ...bend, houses[11], ...houses.slice(1, 11).reverse()]);
  clay.ribbon(houses.slice(6, 12), 2.4, false);
  banks(mass, borders, houses.slice(6, 12), 1.96, [-1, 1], false);

  const se = returnArc(key(east, -1), p(4.03, 3.51), key(south, 1), 9);
  bank(se, -1);
  const arcade = paths.get(400685135).pts;
  clay.shape([...se, south.at(0, 1.6), ...arcade.slice(5, 9).reverse()]);
  panels(downtown, arcade.slice(5, 10), 2.4);

  // Close each street up to the ramp lips. Leave the existing
  // apartment corner and the two driveway flares on the east intact.
  crossingBed.shape([...duke.slice(0, -1), ...nw, lip(park, 1), lip(park, -1),
    parkStart, rowStart, lip(row, 1), lip(row, -1), ...sw, lip(west, 1), lip(west, -1),
    ...bend, p(-2.43, 23.39),
    lip(east, 1), lip(east, -1), ...se, lip(south, 1), lip(south, -1), lip(north, 1), lip(north, -1),
    p(6.39, -3.62), p(3.76, -6.47), p(3.5, -39.01), p(0, -43.23)]);
  return bend.at(-1);
}

// Between Bute and Freemason the short walk has two drive cuts.
// The middle shop sits almost on the path centreline. Keep the whole
// edge flush there, with the drain and channel on the road side.
export function dukeDrives(surfaces, duke, bend, paths, aisle, drive, shop, corner) {
  const { mass, borders, landings, clay, paving, gardens, trees, crossingBed, bars } = surfaces;
  const [north, south] = landings.filter(r => r.crossing === 1215394613);
  for (const ramp of [north, south]) warning(paving, ramp);
  const walk = paths.get(400685127).pts;
  const [low, high, turn] = duke.pts.slice(14, 17);
  const first = edgeFrame(turn, high), second = edgeFrame(high, low);
  const kerb = (axis, u) => axis.point(u, -duke.width / 2);
  const run = [bend, kerb(first, 0), kerb(first, first.length - 7.28)];
  banks(mass, borders, run, 0, [-1]);
  paving.gutter(borders.at(-1), { frameInlets: true });
  const toe = north.at(north.length, 1.6);
  paving.gutter({ stations: [borders.at(-1).stations.at(-1), d => north.at(north.length, 1.6 - d)] });
  clay.shape([...run, toe, north.at(north.length, -1.6),
    corner[1], corner[0], corner.at(-1), walk[11]]);
  banks(mass, borders, walk.slice(11), 1.96, [-1, 1], false);

  // The southern drive is wider than its mapped crossing. Project
  // the two short landings back from the edges of the asphalt. The
  // upstream sill narrows to the shop jamb before the wider exit.
  const [entry, centre, exit] = paths.get(1215394615).pts;
  const axis = edgeFrame(centre, drive.pts[2]), half = drive.width / 2;
  const [x, z] = axis.point(1);
  const offset = p => (p[0] - centre[0]) * (x - centre[0]) + (p[1] - centre[1]) * (z - centre[1]);
  const start = offset(entry) - 0.16, end = offset(exit) - 0.16;
  const stripe = (t, d = 0) => axis.point(start + (end - start) * t / drive.width + d, t - half);
  crossingBed.ribbon(drive.pts.slice(0, 3), drive.width, false);
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) * drive.width / 5;
    const span = 1.04 + 0.36 * t / drive.width;
    bars.ribbon([stripe(t, -span), stripe(t, span)], 0.54, false);
  }
  for (const side of [-1, 1]) {
    const length = 1.94, width = side < 0 ? 2.04 : 2.86;
    const lip = side < 0 ? start : end;
    const point = (t, d = 0) => axis.point(lip + side * d, side * (half + length - t));
    const ramp = { at: point, length, width };
    landings.push(ramp);
    if (side > 0) warning(paving, ramp);
    else paving.sill(point(1.32, width / 2), point(1.32, -width / 2));
  }
  const middle = [south.at(south.length, -1.6), kerb(second, 2.6), kerb(second, second.length - half)];
  banks(mass, borders, middle, 0, [-1], false);
  paving.gutter(borders.at(-1), { frameInlets: true });
  clay.shape([south.at(south.length, 1.6), ...middle, stripe(0, 1.02), shop[1], shop[0]]);

  // The other drive turns sharply behind the shops. A small brick
  // forecourt fits in the wedge between the aisle and the back wall.
  const yard = edgeFrame(shop[7], shop[0]);
  const at = yard.point;
  const bank = edgeFrame(aisle.pts[1], aisle.pts[0]);
  const depth = aisle.width / 2 + 0.39;
  const lip = [bank.point(14.5, depth), bank.point(0, depth), south.at(south.length - 0.42, 1.92)];
  clay.shape([...lip, south.at(south.length, 1.6), shop[0], shop[7], shop[6], [-425, 221.12]]);
  banks(mass, borders, lip, 0, [-1]);
  paving.gutter(borders.at(-1), { frameInlets: true });
  paving.sill(shop[7], shop[0]);
  gardens.bed(at(1.15, 1.07), at(4.44, 1.07));
  const tree = at(6.16, 2.4);
  gardens.well(tree);
  trees.push({ id: 4006851320, at: tree, clearance: 4.2, size: 0.74 });
  seat(mass, edgeFrame(shop[0], shop[7]).point, yard.length - 9.1, -1.05);
  hallLantern(mass, at(11.37, 1.16));
}

// A black post with a flared foot and a shallow cap over the opal
// lantern. The base sits in the mulch at the end of the hedge.
export function hallLantern(mass, at) {
  const sections = [[0, 0.19], [0.22, 0.19], [0.29, 0.14], [0.55, 0.12], [0.62, 0.08],
    [3.49, 0.055], [3.55, 0.12], [3.63, 0.15], [4.02, 0.23, t.lintel],
    [4.09, 0.29], [4.24, 0.07], [4.31, 0.04]];
  for (let i = 1; i < sections.length; i++) {
    const [base, r] = sections[i - 1], [top, radius, tone = t.tires] = sections[i];
    mass.loft(circle(at, r, 10), circle(at, radius, 10), base, top, tone, { cap: i === sections.length - 1 });
  }
}

// West of the York bend the two short paths turn in towards the
// crossing. The black X panels stop before those turns and leave
// the whole width of the mapped walk open at the east end.
function stationRail(mass, a, b) {
  const { point, length } = edgeFrame(a, b);
  const count = Math.ceil(length / 1.84);
  const brace = (x, u, offset) => {
    const section = s => [point(s - 0.028, offset + 0.017), point(s + 0.028, offset + 0.017),
      point(s + 0.028, offset - 0.017), point(s - 0.028, offset - 0.017)];
    mass.loft(section(x), section(u), 0.18, 1, t.tires, { cap: true });
  };
  const band = (l, r, bottom, top, d) => mass.block([point(l, d), point(r, d), point(r, -d), point(l, -d)],
    { base: bottom, top, tone: t.tires, edges: false, soffit: true });
  band(0, length, 0.13, 0.19, 0.04);
  band(0, length, 0.98, 1.06, 0.05);
  for (let i = 0; i <= count; i++) {
    const x = i * length / count;
    band(x - 0.092, x + 0.092, 0, 0.07, 0.092);
    band(x - 0.045, x + 0.045, 0.07, 1.09, 0.045);
    if (!i) continue;
    const l = x - length / count;
    brace(l, x, -0.017);
    brace(x, l, 0.017);
  }
}

// Use the two interior crossing nodes as the inferred rail centres.
// Use the walk atlas for the flush deck and grooves. A thin raised
// mesh disappears into the herringbone at grazing angles here.
function yorkCrossing(trim, point, tracks, start, end) {
  const strip = (l, r, a, b, tone, warm = false) => {
    const vertex = (x, d, u, v) => {
      const [px, pz] = point(x, d);
      // Sample inside one clay soldier or the trowelled concrete.
      return [px, 0, pz, warm ? 0.012 + u * 0.026 : 0.1 + u * 0.8,
        warm ? 0.032 + v * 0.06 : 0.25 + v * 0.5, tone];
    };
    trim.quad(vertex(l, b, 0, 1), vertex(r, b, 1, 1), vertex(r, a, 1, 0), vertex(l, a, 0, 0));
  };
  const middle = (tracks[0] + tracks[1]) / 2;
  const bays = Math.round((end - start) / 2.4);
  for (const [i, axis] of tracks.entries()) {
    const low = i ? middle : axis - 1.65, high = i ? axis + 1.65 : middle;
    const cuts = [low, axis - 0.72, axis + 0.72, high];
    strip(start, end, low, high, 0.085);
    for (let j = 0; j < bays; j++) {
      const l = start + j * (end - start) / bays, r = start + (j + 1) * (end - start) / bays;
      for (let k = 0; k < 3; k++) {
        strip(l + 0.012, r - 0.012, cuts[k] + (k ? 0.09 : 0.012), cuts[k + 1] - (k < 2 ? 0.09 : 0.012),
          1.42 + 0.1 * ((j + k) % 2), true);
      }
    }
    for (const rail of cuts.slice(1, 3)) {
      const centre = rail + Math.sign(rail - axis) * 0.032;
      strip(start, end, centre - 0.039, centre + 0.039, 0.87);
    }
  }
}

// At the hall the sidewalk and station entrance diverge slightly.
// Follow each of the retained paths to its own end and limit the
// long hall walk to the last full bay inside the survey circle.
export function yorkApproach({ mass, borders, paving, clay, gardens, trees, landings, walks }, paths, hall, shop) {
  const { pts, width } = paths.get(1304304270);
  const axis = edgeFrame(pts[0], pts[3]);
  const point = (t, d) => axis.point(d, -t);
  const tracks = pts.slice(1, 3).map(p => edgeFrame(pts[0], p).length);
  const back = axis.length;
  const north = paths.get(472377130), south = paths.get(392769144);
  // The scored concrete extends farther out than the brick apron.
  const edge = 15;
  walks.shape([shop[3], shop[0], point(13.62, -4.52), point(edge, 0), point(edge, back), point(0, back)]);
  clay.shape([point(-1.3, -1.3), point(1.65, -2.05), shop[3], point(8.7, -8.9),
    point(12.95, 0), point(edge, back), point(edge, 16.8), hall[34], hall[35], hall[36],
    hall[37], hall[38], point(-6.7, back + 1.45), point(-1.3, back + 1.45)]);
  const { trim } = paving;
  const hallWalk = paths.get(1492961059);
  const front = edgeFrame(hallWalk.pts.at(-1), hallWalk.pts.at(-2));
  landings.push({ at: front.point, length: edge, width: hallWalk.width });
  const span = width / 2;
  yorkCrossing(trim, point, tracks, -4.4, 10.2);
  for (const [i, walk] of [north, south].entries()) {
    const sign = i ? -1 : 1;
    const at = (s, d) => point(s, (i ? back : 0) + sign * d);
    const run = edgeFrame(walk.pts[0], walk.pts[1]);
    const end = run.length, half = walk.width / 2;
    // Stop the long flags at the edges of the two transverse walks.
    landings.push({ at: (t, d) => run.point(t + span, d), length: end - half - span, width: walk.width });
    const ramp = { width, length: 2.95, at: (s, d) => at(-sign * d, s - 1.2) };
    trim.landing(ramp);
    warning(paving, ramp);
    stationRail(mass, at(span + 0.54, 1.58), at(end - 1.96, 1.58));
    // The last mapped path node turns towards the boarding edge.
    landings.push({ at: (s, d) => at(end - sign * d, s - half), length: 1.75 + half, width: walk.width });
    const sill = [at(span, 1.75), at(end - half, 1.75)];
    if (i === 0) sill.reverse();
    paving.sill(...sill);
  }

  // Close the edge of the brick field with a transverse granite
  // course. Carry the scoring to the gate between the two beds.
  paving.sill(point(-4.4, back - 1.75), point(-4.4, 1.75));
  const gate = edgeFrame(point(7.26, -6.92), point(7.26, -1.14));
  landings.push({ at: gate.point, length: gate.length, width: 1.52, files: 1 });

  // Keep both seats in shade and leave the diagonal from the
  // zebra to the hall open between the beds and the tree wells.
  for (const [id, at, size] of [[1304304270, point(-11.74, 5.45), 0.92], [north.id, point(10.4, -4.08), 0.74]]) {
    gardens.well(at);
    trees.push({ at, id, spreading: true, clearance: 4.4, size });
  }
  gardens.bed(point(-5.59, 2.58), point(-5.59, 6.97));
  gardens.bed(point(-14.48, 8.04), point(-11.27, 8.04));
  const facing = (s, d) => point(-s, -d);
  seat(mass, facing, 8.84, -7.93);
  hallLantern(mass, point(-6.42, 7.97));
  gardens.bed(point(2.46, -6.92), point(6.13, -6.92));
  gardens.bed(point(8.4, -6.92), point(11.52, -6.92));
  seat(mass, facing, -5.11, 2.36);
  hallLantern(mass, point(8.68, -2.46));
  const verge = [point(1.65, -2.05), shop[3], point(8.7, -8.9)];
  banks(mass, borders, verge, 0, [1], false);
}

// At the west end of Bute the hall promenade stops one bay short of
// the brick sidewalk. Join it to the Yarmouth ramp without straightening
// the zebra or moving the warning plate on either side of the street.
export function hallApproach({ mass, borders, clay, paving, gardens, trees }, street, link, ramp, hall, walk) {
  const { at, width, length } = ramp;
  const left = d => at(length - d, -width / 2);
  const right = d => at(length - d, width / 2);
  const [a, end] = link.stations.slice(-2);
  banks(mass, borders, [[-551, 232.14], [-567, 240.24]], street.width, [-1], false);
  const west = borders.at(-1), [start, last] = west.stations;
  // Build each bank in one run, dropping the granite only at the
  // ramp lip. The two ends of the channel follow the same skew.
  link.stations.push(right);
  west.stations.unshift(left);
  for (const curb of [link, west]) {
    curb.width = 0.31;
    sidewalkCurb(mass, curb.stations, curb.width);
  }
  paving.gutter({ stations: [a, end, right] });
  paving.gutter(west, { frameInlets: true });
  clay.shape([a(0), end(0), right(0), right(2.38), a(2.38)]);
  clay.shape([left(0), start(0), last(0), last(2.64), left(2.38)]);

  // Square the first pair of flags to the promenade. Fan the last
  // joint across the ramp and carry the ramp back to the inside file.
  const { point } = edgeFrame(...walk.pts);
  const half = walk.width / 2;
  const span = edgeFrame(point(0, half), at(0, width / 2)).length;
  paving.trim.landing({ width: walk.width, length: span, at(t, d) {
    const from = point(-d, half), to = at(d, width / 2);
    return from.map((v, i) => v + (to[i] - v) * t / span);
  } });
  paving.trim.landing({ width, length: half, at: (t, d) => at(t - half, d) });
  // Close the square outside the elbow. The promenade itself ends
  // on the sidewalk centre line, leaving half a flag beside its end.
  paving.trim.landing({ width: half, length: half, files: 1, at: (t, d) => point(-half / 2 - d, t) });

  // Continue the herringbone to the foot of the stepped hall wall.
  // Face the two seats out across the walks, behind the clear strip.
  const wall = edgeFrame(hall[15], hall[16]);
  clay.shape([wall.point(0), wall.point(17.2), last(2.3), start(2.3), point(4.9, 15.45)]);
  for (const [l, r] of [[0.75, 5.86], [9.96, 16.56]]) gardens.bed(wall.point(l, 1.03), wall.point(r, 1.03));
  seat(mass, (x, d) => wall.point(7.91 - x, 1.08 - d), 0, 0);
  for (const x of [6.14, 9.68]) paving.sill(wall.point(x, 0.25), wall.point(x, 3.58));

  // One shade tree between the crossing and the glass bays. Keep
  // the ends of the hedge open at the diagonal route to the doors.
  const atTree = point(4.23, 5.24);
  gardens.treeStrip((x, d) => point(4.23 + x, 4.09 + d), 0, () => 1.96);
  trees.push({ id: walk.id, at: atTree, clearance: 4.65, spreading: true, size: 0.85 });
  gardens.bed(point(2.64, 14.22), point(2.64, 16.36));
  hallLantern(mass, point(2.64, 14.42));
  gardens.bed(point(6.12, 16.32), point(8.68, 16.32));
  gardens.bed(point(8.62, 2.3), point(13.06, 2.3));
  seat(mass, point, 6.63, 2.31);
}

// Between the Bute storefronts and York, the marked parking bays
// leave a narrow walk against the windows. Beyond the last stall it
// opens out into a brick promenade along the park fence.
export function farragutWalk({ mass, borders, clay, gardens, trees, paving, landings }, shop, lot, drive, paths) {
  const { point, length } = edgeFrame(shop[1], shop[2]);
  const rear = edgeFrame(shop[2], shop[3]);
  const header = line => banks(mass, borders, line, 0, [1], false);
  const last = edgeFrame(lot[1], lot[0]).point(20.84);

  // The first stall is set well back from Bute. Return the curb
  // behind the crossing, wrapping the existing tree in the same brick.
  const [, , mouth, a, b, c] = drive.pts;
  const inset = drive.width / 2 + 0.19;
  const entry = edgeFrame(mouth, a);
  const corner = paving.returnGutter(entry.point(entry.length - 1.12, -inset),
    entry.point(entry.length, -inset), point(5.87, 6.14));
  const apron = [entry.point(0, -inset), ...corner, lot[1]];
  banks(mass, borders, apron, 0, [-1]);
  const curb = borders.at(-1).stations;
  paving.gutter({ stations: curb.slice(0, 2) });
  paving.gutter({ stations: curb.slice(-2) });
  clay.shape([point(-0.29, 0), point(-0.29, 7.3), ...apron, last, shop[2]]);
  header([point(0, 0.1), point(length + 0.1, 0.1), rear.point(rear.length, 0.1)]);
  header([last, lot[1], point(0, 1.82)]);
  // Cross keys follow the brick piers between the six window bays.
  for (let j = 1; j < 6; j++) {
    const x = j * length / 6;
    paving.sill(point(x, 0.32), point(x, 1.56));
  }

  // Continue under the awnings and fan out to the diagonal walk
  // on Duke. Keep the lawn against the ironwork and leave the
  // whole width of the eastern gate and its drinking fountain clear.
  const { pts: arc, width } = paths.get(400602391);
  const duke = edgeFrame(arc[12], arc[11]);
  const tie = duke.point(28.72, width / 2), far = duke.point(32.24, width / 2);
  clay.shape([shop[2], shop[3], rear.point(rear.length, 0.08), tie, far,
    rear.point(rear.length, 3.55), rear.point(0, 3.55)]);
  header([far, rear.point(rear.length, 3.55), rear.point(0, 3.55)]);
  for (let i = 1; i <= 6; i++) {
    const x = i * rear.length / 6;
    paving.sill(rear.point(x, 0.34), rear.point(x, 3.26));
  }
  for (const x of [4.46, 13.5, 22.6]) {
    gardens.bed(rear.point(x - 1.91, 3.79), rear.point(x + 1.91, 3.79));
  }
  for (const x of [8.98, 18.07]) seat(mass, rear.point, x, 3.39);

  // Sweep the stone channel around the end stall. Follow the two
  // drive tangents to York, stopping before the crossing flares.
  const lane = edgeFrame(a, b), turn = edgeFrame(b, c);
  const nose = paving.returnGutter(point(length - 0.85, 5.18),
    lane.point(21.08, -inset), lane.point(22.54, -inset));
  const end = turn.point(turn.length + 1.76, -inset);
  const bank = [last, ...nose, lane.point(lane.length - 0.3, -inset), end];
  banks(mass, borders, bank, 0, [-1]);
  const { stations } = borders.at(-1);
  paving.gutter({ stations: stations.slice(-3) }, { frameInlets: true });
  paving.gutter({ stations: stations.slice(0, 2) });

  const york = edgeFrame(arc[0], arc[1]);
  const lawn = [point(length + 3.55, -0.52), point(61.44, -0.24), york.point(4.1, -width / 2)];
  header(lawn);
  clay.shape([shop[2], ...bank, york.point(0, -width / 2), ...lawn.slice().reverse(), rear.point(0, 3.55)]);
  for (const [i, x] of [35.74, 47.02].entries()) {
    const at = point(x, 4.19);
    gardens.well(at);
    trees.push({ at, id: 4006023900 + i, clearance: 4.45, spreading: true, size: 0.77 });
  }
  gardens.bed(point(38.57, 4.26), point(44.28, 4.26));
  hallLantern(mass, point(53.81, 3.58));

  // The short park leg ends on the lip. Return the landing into
  // the walk so its tactile plate sits entirely behind the paint.
  const crossing = paths.get(1492961058);
  const axis = edgeFrame(crossing.pts[2], crossing.pts[1]);
  const at = (s, d) => axis.point(axis.length - drive.width / 2 + s - 1.62, d);
  const landing = { at, length: 1.62, width: crossing.width };
  paving.trim.landing(landing);
  warning(paving, landing);
  warning(paving, landings.find(l => l.crossing === crossing.id));
}
