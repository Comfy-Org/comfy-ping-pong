import { edgeFrame } from '../frame.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { inletApron } from './BoulevardFrontage.js';
import { buteVerge, forkPans } from './ChurchVerges.js';
import { driveSill, eastGutter, serviceApron } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// Both crossings start on bends in the through walk. Trim the back
// of each ramp to the two outside edges of the flags. Leave the last
// granite course and the tactile seat square to the crossing.
function trimRamp(ramp, walk, i) {
  const { at, length } = ramp;
  const edges = [i - 1, i].map(j => {
    const { point } = edgeFrame(walk[j], walk[j + 1]);
    const [x, z] = point(0, -1.2), [u, v] = point(1, -1.2);
    const distance = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
    const slope = distance(at(1, 0)) - distance(at(0, 0));
    return d => -distance(at(0, d)) / slope;
  });
  ramp.at = (t, d) => {
    const heel = Math.min(edges[0](d), edges[1](d));
    return at(t + heel * Math.max(0, 1 - t / (length - 0.3)), d);
  };
}

// Fan the scored flags from the inside bend to the back of the
// return stones. Each radial joint ends at an actual curb joint.
function cornerFan(landings, north, upper, flats, stations) {
  const bend = [];
  banks(null, bend, north.slice(8, 11), 0, [-1], false);
  const mid = bend[0].stations[1](1.2);
  const left = upper.at(0, upper.width / 2), right = flats.at(0, -flats.width / 2);
  const inner = [left, mid, right];
  const rim = stations.map(station => station(0.53));
  for (let i = 0; i < 2; i++) {
    const start = edgeFrame(inner[i], inner[i + 1]);
    const end = edgeFrame(rim[2 * i], rim[2 * i + 2]);
    const width = (start.length + end.length) / 2;
    const length = edgeFrame(start.point(start.length / 2), rim[2 * i + 1]).length;
    landings.push({ length, width, at(t, d) {
      const f = 0.5 + d / width;
      const a = start.point(f * start.length);
      const k = d < 0 ? 0 : 1;
      const b = rim[2 * i + k], c = rim[2 * i + k + 1];
      return a.map((x, j) => x + (b[j] + (2 * f - k) * (c[j] - b[j]) - x) * t / length);
    } });
  }
}

// Between Posey and Church the three driveways are staggered. The
// parish lane is much narrower than the two courts opposite. Use
// each drive's own bearing for the back cut of its concrete apron.
export function buteWalk(avenues, { mass, paving, shadows, drains }, { buildings, roads, path, pave }) {
  const { borders, brick, grass, landings, crossingBed, walks } = avenues;
  const bute = roads.get(20599141);
  const [origin, bend] = bute.pts.slice(11, 13);
  const { point, length } = edgeFrame(origin, bend);
  const half = bute.width / 2;
  const north = path(1324744815), south = path(1324744800);
  const flatsBlock = buildings.find(b => b.id === 1390753087);
  buteVerge(avenues, { mass, paving, shadows }, north, south, flatsBlock.ring);
  const station = ([x, z]) => {
    const [a, b] = origin, [c, d] = bend;
    return ((x - a) * (c - a) + (z - b) * (d - b)) / length;
  };

  // The dropped stones and inlets share the joints between gutter
  // pours. Keep the last pan flush with each landing at Church.
  const bank = (line, side, skipStart = false, skipEnd = false) => {
    const runs = [];
    banks(mass, runs, line, 0, [side], false);
    const { stations } = runs[0];
    const raised = stations.slice(skipStart ? 1 : 0, skipEnd ? -1 : undefined);
    sidewalkCurb(mass, raised, 0.31);
    borders.push({ stations: raised, width: 0.31 });
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i], inlets = [];
      eastGutter(avenues, paving, shadows, inlets, a(0), b(0), side, 0);
      forkPans(paving, a, b, side, inlets);
      for (const [x, z, turn] of inlets) inletApron(paving, [x, z, side > 0 ? turn : turn + Math.PI]);
      drains.push(...inlets);
    }
    return raised;
  };
  const apron = (id, centre, side, reverse) => {
    const { pts, width } = roads.get(id);
    const start = pts.at(reverse ? -1 : 0);
    const lane = edgeFrame(start, centre);
    const x = station(centre);
    const depth = side * edgeFrame(point(x), centre).length;
    // Always face along the walk with the road on the right.
    const reach = width / 2 + 0.56;
    const a = point(x - side * reach, depth);
    const b = point(x + side * reach, depth);
    const toe = serviceApron(avenues, { pts: [start, centre], width }, a, b, lane.point(12));
    const lip = s => d => point(x + side * s * (reach + 0.64), side * (half + d));
    const left = lip(-1), right = lip(1);
    driveSill(avenues, paving, a, b, left(0), right(0));
    forkPans(paving, left, right, 1, []);
    for (const s of [-1, 1]) {
      const offset = s * width / 2;
      // Set back the raised return from the skew of the walk.
      const foot = toe(offset);
      // The two sides of the parish lane stop at the side aisle
      // and at the nave. The other drives flare into open courts.
      const extent = side > 0 ? 12 : (s > 0 ? 18.9 : 22.7);
      const end = lane.point(extent, offset);
      bank([foot, edgeFrame(foot, end).point(0.39), end], s, true);
    }
    return side > 0 ? { west: a, east: b, before: left(0), after: right(0) }
      : { east: a, before: right(0), after: left(0) };
  };
  const court = apron(407836622, north[3], 1, false);
  const tulip = apron(1418193021, north[5], 1, true);
  const parish = apron(1018874682, south[11], -1, true);
  // Stop the asphalt at the back cut, leaving the full width of
  // the scored walk uninterrupted through the Tulip entrance.
  const drive = roads.get(1418193021);
  crossingBed.ribbon([drive.pts.at(-3), edgeFrame(drive.pts.at(-1), north[5]).point(12)], drive.width, false);

  const [lower, upper] = landings.filter(l => l.crossing === 1272227378);
  const lip = (ramp, side, gap = 0) => ramp.at(ramp.length, side * (ramp.width / 2 + gap));
  bank([point(0, half), court.before], 1);
  bank([court.after, tulip.before], 1);
  bank([tulip.after, point(110.3, 3.59), lip(upper, -1, 0.57), lip(upper, -1)], 1, false, true);
  bank([point(0, -half), parish.before], -1);
  bank([parish.after, point(106.2, -3.9), lip(lower, 1, 0.57), lip(lower, 1)], -1, false, true);

  const flats = landings.find(l => l.crossing === 1272227377);
  // Carry the pan across the dropped stone, square to the ramp.
  for (const [ramp, side] of [[lower, -1], [upper, 1], [flats, 1]]) {
    const across = s => d => ramp.at(ramp.length - d, side * s * ramp.width / 2);
    forkPans(paving, across(-1), across(1), side, []);
    if (ramp === flats) continue;
    walks.shape([lip(ramp, -side), lip(ramp, -side, 0.59),
      ramp.at(ramp.length - 1.18, -side * 2.58), ramp.at(ramp.length - 1.18, -side * 1.57)]);
  }

  // Follow the two unequal corner radii between the four existing
  // ramp lips. Cut the old square asphalt shoulders to the gutter
  // and keep the last pour at each end clear of the tactile plates.
  const turn = (line, side, back, road) => {
    walks.shape([...line, back]);
    crossingBed.shape([...line, ...road]);
    return bank(line, side, true, true);
  };
  const shops = landings.find(l => l.crossing === 1478676477);
  trimRamp(upper, north, 8);
  trimRamp(flats, north, 10);
  const along = edgeFrame(north[7], north[8]).point;
  const rim = turn([lip(upper, 1), along(25.76, -4.68), along(27.81, -4.52),
    along(29.72, -4.13), along(31.32, -3.39), along(32.36, -2.43), lip(flats, -1)], 1,
    north[9], [[486.27, -118.43], [485.3, -114.38], [478.48, -113.68]]);
  cornerFan(landings, north, upper, flats, rim);
  turn([lip(lower, -1), [478.36, -107.26], [480.21, -107.52], [481.23, -107.32],
    [481.81, -106.37], [481.63, -103.11], lip(shops, 1)], -1,
    [476.79, -101.32], [[483.08, -101.71], [483.46, -109.07], [477.61, -108.33]]);

  // Bring the brick margins to the asphalt cuts. The north walk
  // widens into the two short courts, then bends past the flats.
  brick.shape([point(0, half), point(87, half), point(87, 10.52), point(0, 10.52)]);
  grass.shape([point(0, 8.36), point(58.4, 8.28), point(58.4, 15.14), point(0, 15.14)]);
  grass.shape([point(0, 4.32), point(56.39, 4.32), point(57.6, 5.81), point(0, 5.93)]);

  // The two halls opposite the church have recessed entrances.
  // Take each spur to the back of the flags under its canopy.
  const walk = edgeFrame(north[2], court.west);
  for (const [id, i] of [[407246550, 1], [407246564, 0]]) {
    const ring = buildings.find(b => b.id === id).ring;
    const face = edgeFrame(ring[i], ring[i + 1]);
    const count = Math.round(face.length / 6.28);
    const door = face.point((Math.floor(count / 2) + 0.5) * face.length / count, 0.16);
    pave([door, walk.point(station(door) - station(north[2]), 1.2)], 2.88);
  }
  pave([north[2], court.west]);
  pave([court.east, tulip.west]);
  pave([tulip.east, ...north.slice(6, -1)]);

  // The parish driveway has pale flared cheeks between the brick
  // forecourt and the turf on the shop side. Leave the two side
  // aisles open beyond the short returns at the back of the walk.
  brick.shape([point(0, -half), point(65, -half), point(65, -9.84), point(0, -10.21)]);
  brick.shape([point(59, -9.62), point(64.76, -9.62), point(64.76, -14.38), point(59, -14.38)]);
  grass.shape([point(69.2, -8.71), point(104.47, -9.52), point(96.38, -23.42), point(69.2, -18.35)]);
  grass.shape([point(70.82, -4.4), point(104.6, -4.56), point(106.18, -6.42), point(70, -6.1)]);
  pave([...south.slice(0, 11), parish.east]);
  // The DHR photographs show brick all the way from the church
  // steps to the street. End the scored flags at the first tower.
  const tower = point(37.86, -7.1);
  pave([path(1324744801)[1], south.at(-1), tower]);
  return [tower, south.at(-1)];
}
