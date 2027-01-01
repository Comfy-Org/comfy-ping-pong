import { IcosahedronGeometry } from 'three';
import { STREET } from './landmarks/Podium.js';
import { starkeSteps } from './landmarks/Starke.js';
import { banks, panels } from './props/WalkRuns.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { curb, sidewalkCurb } from './PlazaApproach.js';
import { FRONTAGE } from './materials.js';
import { medianIsland } from './Median.js';

// The two Olney legs converge on a single two-way road. Painting both
// centre lines to their common node puts an X across the southbound lane.
export const olneyFork = new Set([619538116, 1074513921]);

// The two-way avenue gains a centre pocket and two outside lanes
// before Brambleton. Use the same section for paint, asphalt and curbs.
export const starkeRoad = 1215394621;
const flareStart = -183.4, flareEnd = -162.316;
export function approachWidth(z) {
  const t = Math.min(1, Math.max(0, (z - flareStart) / (flareEnd - flareStart)));
  const ease = t * t * (3 - 2 * t);
  return { halfWidth: 4.75 + 4.025 * ease, turn: 1.755 * ease };
}

// The hotel loop pulls away from the avenue between two rows of
// parking. Follow the footway on one side and the ends of the stalls
// on the other. Keep the two links across the verge flush with the walk.
export function hotelVerge({ paths, roads }, { brick, grass, borders, walks, landings }, kerbs, road, mass) {
  const { pts, width } = paths.find(p => p.id === 1304315914);
  const walk = z => {
    const i = z < pts[2][1] ? 2 : 1;
    const [x, a] = pts[i], [u, b] = pts[i + 1];
    return x + (u - x) * (z - a) / (b - a) + width / 2;
  };
  const loop = roads.find(r => r.id === 407837853);
  const [a, b] = loop.pts.slice(10, 12);
  const gutter = z => a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) - loop.width / 2;
  const verge = edge => {
    const stations = edge.map(([x, z]) => d => [x - d, z]);
    kerbs.ribbon(stations.map(at => at(0.14)), 0.36, false);
    sidewalkCurb(mass, stations, 0.28);
    borders.push({ stations, width: 0.28 });
    // Leave a clay margin around the lawn, wider at the clipped ends.
    const bank = (street, j) => {
      const [x, z] = edge[j];
      const end = j === 0 ? 1 : j === edge.length - 1 ? -1 : 0;
      const u = street ? walk(z) + 0.38 : x - 0.62;
      return end ? [u + (street ? 0.46 : -0.46), z + end * 0.46] : [u, z];
    };
    grass.shape([...edge.map((_, j) => bank(false, j)), ...edge.map((_, j) => bank(true, j)).reverse()]);
  };
  const link = (z, x, skew) => {
    const width = 3.6, length = x - walk(z - skew);
    const at = (t, d) => {
      const u = t / length, start = z - skew - d;
      return [walk(start) * (1 - u) + x * u, start + skew * u];
    };
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    landings.push({ length, width, at });
  };
  // Offset the northern landing south of the last stall. The second
  // opening faces Starke. Ease the aisle back to the next row of cars.
  const north = -89.62, south = -87.24;
  const bend = [[gutter(-211), -211], [-82.44, -209.8], [-82.98, -208.78],
    [-85.94, -206.6], [-86.8, -205.72], [-87.18, -204.75], [south, -203.9]];
  const stalls = [[north, -263.4], [north, -262.2], [north, -247.4], [north, -245.5]];
  const aisle = [-241, -239.4, -217.9, -216.3].map(z => [gutter(z), z]);
  const garden = [[gutter(-212.46), -212.46], ...bend, [south, -181], [south, -155], [south, -153.4]];
  const lip = [...stalls, [gutter(-244), -244], ...aisle, ...garden];
  brick.shape([...lip, ...lip.map(([, z]) => [walk(z) - 0.12, z]).reverse()]);
  road.shape([[gutter(-244), -244], ...bend, b, a]);
  for (const edge of [stalls, aisle, garden]) verge(edge);
  link(-242.94, gutter(-242.94), 2.16);
  link(-214.38, gutter(-214.38), 0);
}

// The hotel drive meets Monticello on a bend. Fillet both corners
// from the avenue gutter to the driveway edge, leaving the footway
// at the surveyed middle node level across the full opening.
export const hotelMouth = { north: -279.3, south: -267 };
function hotelDrive(roads, { brick, borders }, kerbs, road, mass, south) {
  const { pts: [start, walk], width } = roads.find(r => r.id === 407837859);
  const { point, length } = edgeFrame(start, walk);
  const north = d => [-102.39 + d, hotelMouth.north - 0.096 * d];
  for (const dir of [-1, 1]) {
    const bank = dir < 0 ? north : south;
    const side = (t, d) => point(t, -dir * (width / 2 + d));
    const corner = (u, d) => {
      const [x, z] = bank(d), [a, b] = side(0, d), [c, e] = side(1, d);
      const t = (x - a + 0.09 * (b - z)) / (c - a - 0.09 * (e - b));
      const bend = side(t, d), end = side(7.54, d);
      return [x, z].map((v, i) => v * (1 - u) ** 2 + 2 * u * (1 - u) * bend[i] + u * u * end[i]);
    };
    const stations = Array.from({ length: 11 }, (_, j) => d => corner(j / 10, d));
    stations.push(d => side(length - 1.66, d));
    const lip = stations.map(at => at(0));
    kerbs.ribbon(stations.map(at => at(0.15)), 0.48, false);
    sidewalkCurb(mass, stations, 0.3, false, true);
    borders.push({ stations, width: 0.3 });
    road.shape([point(3), ...lip, point(length - 1.66)]);
    brick.shape([...lip, side(length, 0), side(length, 3.48), bank(2.5)]);
  }
}

// A skew pour between two surveyed edges. Keep the score lines
// continuous across each apron, including the taper at the door.
function apron({ walks, landings }, start, end, width, files = 2) {
  const { length } = edgeFrame(start(0), end(0));
  const at = (t, d) => {
    const [x, z] = start(d), [u, v] = end(d);
    return [x + (u - x) * t / length, z + (v - z) * t / length];
  };
  const h = width / 2;
  walks.shape([start(h), end(h), end(-h), start(-h)]);
  landings.push({ at, width, length, files });
}

function starkeApproach({ roads, buildings, paths }, avenues, kerbs, road, mass, shrubs, shadows) {
  const { grass, walks, brick, borders } = avenues;
  const { pts } = roads.find(r => r.id === starkeRoad);
  const z = pts[2][1]; // Starke Street
  const bank = (station, side, offset = 0) => {
    const i = pts.findIndex((p, index) => index > 0 && p[1] >= station);
    const [a, b] = pts[i - 1], [c, d] = pts[i];
    const m = (c - a) / (d - b);
    const dist = side * (approachWidth(station).halfWidth + offset) / Math.hypot(1, m);
    return [a + m * (station - b) + dist, station - dist * m];
  };
  const run = (a, b) => {
    // One strip per straight reach. Sample more closely on the flare.
    const stations = pts.map(p => p[1]);
    for (let t = flareStart; t < flareEnd; t += 1.25) stations.push(t);
    return [a, ...stations.filter(t => t > a && t < b).sort((l, r) => l - r), b];
  };
  const stations = run(pts[0][1], pts.at(-1)[1]);
  for (const [layer, lip] of [[kerbs, 0.33], [road, 0]]) {
    layer.shape([...stations.map(t => bank(t, -1, lip)), ...stations.map(t => bank(t, 1, lip)).reverse()]);
  }
  // The two banks share the road sections all the way down the
  // flare. Carry a clay soldier course behind each stone, turning it
  // into Starke on the west. The hotel side has no junction here.
  const edge = (sections, start = true, end = true) => {
    sidewalkCurb(mass, sections, 0.3, start, end);
    borders.push({ stations: sections, width: 0.3 });
  };
  // The two mapped ladders each have a node on the road axis.
  // Paint once between opposing kerbs so the spacing survives it.
  const across = paths.find(p => p.id === 1304315915);
  const along = paths.find(p => p.id === 1304315911);
  const westCut = pts[1][1] + 0.17, eastCut = pts[1][1] - 0.17;
  const west = d => bank(westCut - d, -1);
  const east = d => bank(eastCut + d, 1);
  const north = d => [-115.8 + d, z + 0.06 - 3.75];
  const south = d => [-115.88 - d, z + 0.06 + 3.75];
  for (const [path, a, b, trim] of [[across, east, west, 1.2], [along, south, north, 0]]) {
    const ends = [a(0), b(0)];
    avenues.bars.stripes(ends, path.width, 0.56, 0.62);
    for (const [i, sill] of [a, b].entries()) {
      const { point } = edgeFrame(path.pts[i * 2], ends[i]);
      apron(avenues, d => point(trim, d), sill, path.width);
    }
  }
  const radius = 4.18, tangent = 3.75 + radius;
  const stretch = (side, a, b, start, end) =>
    edge(run(a, b).map(t => d => bank(t, side, d)), start, end);
  stretch(-1, -265.7, westCut - 2);
  stretch(-1, westCut + 2, z - tangent, true, false);
  stretch(-1, z + tangent, -162.7, false, true);
  hotelDrive(roads, avenues, kerbs, road, mass, d => bank(hotelMouth.south, 1, d));
  stretch(1, hotelMouth.south, eastCut - 2, false);
  stretch(1, eastCut + 2, -170);

  for (const dir of [-1, 1]) {
    // Fillet between the two curb tangents. Blend the normal of
    // the sloping avenue into the straight Starke gutter.
    const t = z + dir * tangent;
    const lip = x => d => [x, z + 0.06 + dir * (3.75 + d)];
    const [x0] = bank(t, -1);
    // Use a common control point on the extended avenue gutter
    // and Starke tangent. The same turn cuts the clay and asphalt.
    const arc = Array.from({ length: 13 }, (_, j) => d => {
      const u = j / 12, v = 1 - u;
      const [x, y] = bank(t, -1, d), [a, b] = lip(x0 - radius)(d);
      const [p, q] = bank(t - dir, -1, d);
      const bend = x + (b - y) * (p - x) / (q - y);
      return [v * v * x + 2 * u * v * bend + u * u * a, v * v * y + (1 - v * v) * b];
    });
    const corner = [x0 + 0.5, z + dir * 3.35];
    kerbs.shape([corner, ...arc.map(at => at(0.39))]);
    road.shape([corner, ...arc.map(at => at(0))]);
    const stones = [...arc, lip(-113.83)];
    edge(stones, false);
    brick.shape([...stones.map(at => at(0.28)), [-114.82, t + dir * 1.24], bank(t + dir * 1.24, -1, 0.28)]);
    // Continue west around the bend, stopping on the near side of
    // the service lane. The north curb carries on past the office.
    // The south walk cuts across the last diagonal stretch. Keep
    // that length flush from the road bend to the service crossing.
    const returnEdge = [lip(-117.85), lip(-133.8)];
    if (dir < 0) {
      returnEdge.push(d => [-144.42, -213.05 - (3.8 + d)], d => [-159.8, -209.01 - (3.88 + d)]);
    }
    edge(returnEdge);
  }

  // Round the lawns back from the four crossing heads. The narrow
  // ends open onto brick shoulders, leaving the whole ramp level.
  for (const [side, a, b, start, end] of [
    [-1, -265.7, -247.9, -117.42, -115.88], [-1, -243.44, -222, -115.55, -114.44],
    [-1, -206.6, -162.7, -114.54, -113.39], [1, -267, -248.62, -95.5, -95.06],
    [1, -244.17, -170, -95.04, -93.45],
  ]) {
    const verge = run(a, b).map(t => bank(t, side, 0.17));
    const bend = (x, t, sign) => {
      const [u, v] = bank(t, side, 0.17);
      const r = Math.min(1.56, Math.abs(x - u) * 0.43);
      return Array.from({ length: 9 }, (_, i) => {
        const angle = i * Math.PI / 16;
        return [x - side * r * (1 - Math.sin(angle)), v + sign * r * (1 - Math.cos(angle))];
      });
    };
    brick.shape([...verge, [end, b + 0.96], [start, a - 0.96]]);
    grass.shape([...verge, ...bend(end, b, -1), ...bend(start, a, 1).reverse()]);
  }
  // Pave the full forecourt, including the two wide Starke corners.
  brick.shape([[-122, -262.36], [-116.8, -262.18], [-113.6, -218], [-133.8, -218],
    [-145, -216.79], [-154.96, -214.32], [-155.67, -221.3], [-118.6, -224]]);
  brick.shape([[-139.6, -210.13], [-112, -210.7], [-114.09, -199.51], [-139.6, -199.51]]);
  // Tie the stair toes to the inside edge of each through walk.
  const { ring } = buildings.find(b => b.id === 407402655);
  const front = edgeFrame(ring[2], ring[3]), side = edgeFrame(ring[5], ring[6]);
  const [, b, c] = paths.find(p => p.id === 1304315910).pts;
  const walk = edgeFrame(c, b);
  apron(avenues, d => front.point(front.length / 2 - d),
    d => walk.point(1.87 - d, -1.2), front.length - 0.7, 4);
  const cross = edgeFrame([-143.6, -218.91], [-133.8, -220.3]);
  const toe = side.length / 2 + starkeSteps.offset;
  apron(avenues, d => side.point(toe - d),
    d => cross.point(cross.length - 1.54 + d, 1.2), starkeSteps.width);

  // Low planting in the two wall recesses. Stop at the brick cheeks
  // and before the public walk bends back towards the west corner.
  for (const [start, end] of [[1.2, side.length / 2 - 3.7], [side.length / 2 + 3.7, side.length - 1.2]]) {
    grass.shape([side.point(start, -0.22), side.point(end, -0.22),
      side.point(end, 0.39), side.point(start, 0.39)]);
    const n = Math.round((end - start) / 0.89);
    for (let i = 0; i < n; i++) {
      const [x, z] = side.point(start + (i + 0.5) * (end - start) / n, 0.09);
      const h = 0.49 + 0.11 * Math.sin(2 * i);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.56, h, 0.39), x, STREET + h * 0.73, z, 0.08);
      shadows.disc(x, STREET, z, 0.32, 0.46, 0.54);
    }
  }
}

// Continue the lane around the back of the brick wing. Round each
// change of heading between the mapped straights. The extra width
// over the bend covers the square joints of the service road below.
function courtBend(points, half, at, mass, borders, kerbs, road) {
  const centre = [edgeFrame(points[1], points[2]).point(1.96)];
  for (let i = 2; i <= 4; i++) {
    const from = edgeFrame(points[i], points[i - 1]);
    const to = edgeFrame(points[i], points[i + 1]);
    const a = from.point(0.45 * from.length), b = points[i], c = to.point(0.45 * to.length);
    for (let j = 0; j <= 5; j++) {
      const u = j / 5, v = 1 - u;
      centre.push(b.map((x, axis) => a[axis] * v * v + 2 * u * v * x + c[axis] * u * u));
    }
  }
  const entry = points[5];
  const bank = side => {
    const run = centre.map(([x, z], i) => {
      const [a, b] = centre[i - 1] ?? points[1], [c, e] = centre[i + 1] ?? entry;
      const scale = side / Math.hypot(c - a, e - b);
      const extra = 0.45 * Math.sin(Math.PI * i / centre.length);
      return d => [x + (e - b) * scale * (half + extra + d), z - (c - a) * scale * (half + extra + d)];
    });
    run.push(d => at(0, side * (half + d)));
    sidewalkCurb(mass, run, 0.26, true, false);
    borders.push({ stations: run, width: 0.26 });
    return run;
  };
  const inside = bank(1), outside = bank(-1);
  const turn = [...inside, ...outside.slice().reverse()];
  kerbs.shape(turn.map(p => p(0.26)));
  road.shape(turn.map(p => p(0)));
  // Flare the drive to the skewed edge of Starke. The through
  // sidewalk covers the throat, so keep both returns at grade.
  const mouth = (p, end) => {
    const [x, z] = p(0);
    return Array.from({ length: 9 }, (_, i) => {
      const u = i / 8;
      return [x + (end[0] - x) * u * u, z + (end[1] - z) * u * (2 - u)];
    });
  };
  const east = mouth(inside[0], [-144.21, -209.6]);
  const west = mouth(outside[0], [-152.72, -207.47]);
  road.shape([...east, ...west.reverse()]);
  return inside.map(p => p(0));
}

// Widen the last straight of the service lane into a turning court.
// The pavement, stone kerb and brick border share the same tangents.
function serviceCourt(roads, avenues, kerbs, road, mass) {
  const { brick, grass, walks, borders, downtown } = avenues;
  const lane = roads.find(r => r.id === 946203301);
  const { point, length } = edgeFrame(...lane.pts.slice(-2));
  const at = (t, d) => point(length + t, d);
  const half = lane.width / 2, radius = 1.89, wide = 4.57;
  const bend = courtBend(lane.pts, half, point, mass, borders, kerbs, road);
  const bank = side => {
    const straight = t => d => at(t, side * (wide + d));
    const flare = Array.from({ length: 11 }, (_, i) => {
      const u = i / 10;
      const width = half + (wide - half) * u * u * (3 - 2 * u);
      return d => at(-11 + 6 * u, side * (width + d));
    });
    const arc = Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI * i / 18;
      return d => at((radius + d) * Math.sin(a), side * (wide - radius + (radius + d) * Math.cos(a)));
    });
    const approach = [d => at(-length, side * (half + d)), ...flare];
    const edge = (run, start, end) => {
      sidewalkCurb(mass, run, 0.26, start, end);
      borders.push({ stations: run, width: 0.26 });
    };
    if (side > 0) {
      const throat = t => d => at(t, half + d);
      edge([approach[0], throat(-16.04)], false, true);
      edge([throat(-13.36), ...flare, ...arc], true, false);
    } else {
      edge([...approach, straight(-4.6)], false, true);
      edge([straight(-2.2), ...arc], true, false);
    }
    return { approach, arc, kerb: [...approach, ...arc] };
  };
  const north = bank(1), south = bank(-1);
  const outline = [...north.kerb, ...south.kerb.slice().reverse()];
  kerbs.shape(outline.map(section => section(0.26)));
  road.shape(outline.map(section => section(0)));
  // Return the two radii into a flush landing at the through walk.
  const lip = wide - radius;
  walks.shape([at(radius, lip), at(2.9, lip), at(2.9, -lip), at(radius, -lip)]);
  for (const [sign, { arc }] of [[1, north], [-1, south]]) {
    brick.shape([...arc.map(p => p(0)), at(3.6, sign * lip), at(3.6, sign * 6.4), at(0, sign * 6.4)]);
  }
  // The cross walk runs past the entrance. Stop each short set of
  // flags at its edge, with no overlapping joints through the middle.
  const cross = [[-143.62, -197.64], [-115.66, -197.32]];
  const walk = edgeFrame(...cross);
  walks.ribbon(cross, 1.78, false);
  panels(downtown, cross, 1.78);
  apron(avenues, d => at(-14.7 - d, half), d => walk.point(9.77 - d, -0.89), 2.68);
  apron(avenues, d => walk.point(9.77 - d, 0.89), d => [-133.75 - d, -199.78], 2.68);
  apron(avenues, d => at(-3.4 + d, -wide), d => [-122.53 + d, -180.17], 2.4);
  brick.shape([[-143.62, -209.17], [-143.62, -199.92], [-116.13, -199.61], at(0, wide),
    ...north.approach.slice(1).reverse().map(p => p(0)), ...bend.reverse()]);
  brick.shape([[-129.3, -182.4], at(-10.2, -3), at(0, -wide), [-115.11, -185.62],
    [-115.05, -165.1], [-129.3, -165.1]]);
  // Follow the splayed southern kerb with a rounded verge. Leave
  // the full door apron and the return along the shop in brick.
  const garden = [...south.approach.slice(0, -1).map(p => p(0.55)), at(-5.7, -5.66),
    at(-6.02, -6.6), at(-6.86, -7.12), [-128.18, -182.68], [-129.48, -182.14],
    [-130, -180.87], [-130, -174.1], [-130.42, -173.14], [-131.44, -172.7],
    [-145.12, -172.7], [-146.16, -173.14], [-146.6, -174.18], [-146.6, -186.12],
    [-146.17, -187.11], [-145.13, -187.55]];
  grass.shape(garden);
  banks(mass, borders, [...garden, garden[0]], 0, [-1]);
}

// Measure the angle parking from the diagonal footway. Each pair of
// stripes fixes the heading of the car and its matching collision box.
function parkingRow({ bays }, paint, line, count, occupied) {
  for (let i = 0; i <= count; i++) {
    paint.ribbon(line(i), 0.105, false);
    if (!occupied.includes(i)) continue;
    const [[x, z], [u, v]] = line(i + 0.5);
    bays.push({ x: (x + u) / 2, z: (z + v) / 2, yaw: Math.atan2(u - x, v - z), seed: 137 + 3 * i });
  }
}

// The fork's centreline nodes fall partway up the two refuge islands.
// Measure each ladder between its actual gutter cuts. The last value
// is the depth available behind that sill before the next paved walk.
export const olneyCrossings = new Map([
  [1304312519, [[-122.95, -355.04, 3.71], [-116.77, -355.76, 2.42]]],
  [1304312518, [[-109.61, -358.04, 2.61], [-105.53, -360.15, 0]]],
  [1304312516, [[-102.19, -358.32, 0], [-98.58, -340.14, 3.97]]],
  [1304312522, [[-99.57, -360.56, 0], [-93.37, -358.04, 3.58]]],
  [1304312514, [[-128.04, -344.89, 3.25], [-126.35, -336.23, 4.13]]],
  [1304458824, [[-93.91, -389.21, 0], [-86.24, -383.21, 3.23]]],
  [1304458825, [[-94.33, -392.67, 0], [-85.43, -396.43, 2.86]]],
]);

function refugeWalks(paths, { bars, crossingBed, landings, brambleton, walks }) {
  for (const [id, ends] of olneyCrossings) {
    const { width } = paths.find(p => p.id === id);
    crossingBed.ribbon(ends, width, false);
    bars.stripes(ends, width, 0.54, 0.62);
    for (const [i, end] of ends.entries()) {
      const other = ends[1 - i], length = end[2];
      const { point } = edgeFrame(end, other);
      const at = (t, d) => point(t - length, d);
      // At the tips three crossing heads share a single fan. Seat
      // each plate directly in that fan instead of stacking landings.
      if (length) landings.push({ at, length, width });
      const yaw = Math.atan2(other[0] - end[0], other[1] - end[1]);
      brambleton.plates.push([...point(-0.86), yaw]);
    }
  }
  // Flush paving either side of the short path across the Y.
  walks.shape([[-106.58, -361.36], [-103.19, -363.25], [-99.02, -361.84],
    [-100.28, -358.39], [-103.93, -357.83], [-105.25, -358.71]]);
}

// At the angle parking, the sidewalk widens to meet the granite lip.
// Score the second file on the same axis as the through walk and taper
// the last flags where the parking lane returns to the slip road.
function olneyApron(mass, { downtown }, a, b, point) {
  const half = 1.52, length = 48.6;
  const edge = t => t < 40.7 ? -4.24 : t < 44.2 ? -4.24 + (t - 40.7) * 0.37 / 3.5
    : -3.87 + (t - 44.2) * 1.22 / 4.4;
  downtown.push({
    length, half, promenade: true, turn: Math.atan2(a[1] - b[1], b[0] - a[0]),
    at: (t, d) => point(t, -1.2 + (edge(t) + 1.2) * (half - d) / (2 * half)),
  });
  // Two flush inlet grates sit in the gutter between the stall marks.
  for (const t of [6.66, 31.7]) {
    const ring = (l, r, d, w) => [point(t + l, d), point(t + r, d),
      point(t + r, d - w), point(t + l, d - w)];
    mass.block(ring(-0.54, 0.54, -4.575, 0.39),
      { top: 0.011, tone: FRONTAGE.slate, roof: FRONTAGE.tires, edges: false });
    for (let j = 0; j < 12; j++) {
      const u = j * 0.088 - 0.506;
      mass.block(ring(u, u + 0.047, -4.6, 0.336), { base: 0.011, top: 0.017, tone: FRONTAGE.roofs[1], edges: false });
    }
  }
}

// Monticello splits around a long, wedge-shaped refuge. The two
// sloping walks meet near Wilson. Leave the points at Olney flat
// for the three crossings of the southbound lanes and the slip road.
function olneyTriangle({ paths, areas }, avenues, kerbs, road, mass) {
  const { grass, walks, yellow, stalls } = avenues;
  const [a, b] = paths.find(p => p.id === 1272229019).pts;
  const { point } = edgeFrame(a, b);
  const lip = (t, d) => offset => point(t, d + offset);
  const north = [point(-8, -14.53), [-135.34, -416.49], [-133.53, -417.51],
    [-128.17, -418.53], [-125.71, -418.63], [-123.18, -418.01], [-121.42, -416.95], [-99.2, -398.25],
    [-95.77, -395.07], [-94.31, -393.29]];
  const east = [[-93.74, -386.87], [-94.06, -375.39], [-94.73, -372.87],
    [-99.71, -361.96]];
  // The outer verge wraps around the north end of the island.
  // Stop the raised concrete before the walk across the northbound leg.
  grass.shape([...north, ...east, point(51.2, 1.85), point(1, 0), point(0, -4.46)]);
  // Keep the stone and clay on the island side of each tangent.
  // The first and last units drop to grade beside the crossings.
  const returnCurb = edge => {
    kerbs.ribbon(edge, 0.44, false);
    banks(mass, avenues.borders, edge, 0, [-1]);
  };
  returnCurb(north);
  returnCurb(east);
  walks.shape([[-99, -393], [-94.78, -393.89], [-93.24, -390.48],
    [-93.42, -384.2], [-97.11, -388.24]]);
  // Broaden the southbound pavement beside the showroom and ease
  // the parking lane back into the fork before the pedestrian refuge.
  const shoulder = [
    north[0], point(-6.94, -10.2), point(-5.1, -6.92),
    point(-3.2, -5.17), point(-1.2, -4.56), point(40.7, -4.56),
    point(44.2, -4.19), point(48.6, -2.97), point(53, -0.59),
  ];
  road.shape([...shoulder, point(57.8, -0.95), point(54, -4.25),
    point(36.5, -14.16), point(22, -14.11), point(-3.6, -16.14)]);
  const bank = [lip(-1.2, -4.56), lip(40.7, -4.56), lip(44.2, -4.19), lip(48.6, -2.97)];
  sidewalkCurb(mass, bank, 0.32, false, true);
  curb(shoulder.slice(0, 5), kerbs, mass);
  kerbs.ribbon(shoulder.slice(4), 0.74, false);
  walks.shape([...shoulder.slice(4), point(53.1, 0.2), point(0, 0.2)]);
  parkingRow(avenues, yellow, i => {
    const t = -0.96 + 3.13 * i;
    return [point(t, -9.53), point(t + 2.93, -4.83)];
  }, 12, [1, 2, 5, 8, 10]);

  // Turn back onto the two sides of the paved refuge in the Y.
  // The mapped link between the crossing heads cuts right through it.
  const nose = [[-116.99, -357.62], [-117.62, -362.39], [-117.52, -364.15], [-116.92, -364.71],
    [-115.88, -364.41], [-111.1, -360.04]];
  walks.shape([...nose, [-108.7, -357.85], [-110.5, -355.12],
    [-114.93, -354.22], [-116.49, -355.34]]);
  returnCurb(nose);
  returnCurb([[-110.54, -355.31], [-111.03, -354.91], [-114.19, -354.32]]);
  refugeWalks(paths, avenues);
  olneyApron(mass, avenues, a, b, point);

  // Two rows facing the mapped aisle between the brick workshop
  // and the sidewalk. The apron along the glass stays continuous.
  const lot = areas.find(p => p.id === 1195338296).ring;
  const outer = edgeFrame(lot[1], lot[2]).point;
  const inner = edgeFrame(lot[0], lot[3]).point;
  for (const [at, side] of [[outer, -1], [inner, 1]]) {
    const line = i => [at(2.62 + i * 2.78, side * 6.02), at(2.62 + i * 2.78, side * 0.87)];
    parkingRow(avenues, stalls, line, 8, side < 0 ? [1, 2, 4, 7] : [0, 3, 4, 6]);
    sidewalkCurb(mass, [1.78, 25.6].map(t => d => at(t, side * (0.42 - d))), 0.29);
  }
  walks.shape([[-157.5, -373.2], [-134.81, -382.23], [-131.58, -380.23],
    [-134.49, -378.78], [-156.76, -371.42]]);
  // Keep the driveway level between the two returned curbs at Olney.
  for (const edge of [
    [inner(25.6, 0.3), inner(29.38, 0.3), [-141.56, -346.38]],
    [outer(25.6, -0.3), outer(28.46, -0.3), [-135.86, -349.18]],
  ]) curb(edge, kerbs, mass);
}

// The three drives meet the west gutter at different angles. Keep
// the footway continuous through their mouths, returning the granite
// around the grass only, well short of the scored concrete.
function stationCourt({ buildings, roads, paths }, { walks, grass, brick, downtown, borders }, kerbs, road, mass) {
  const walk = paths.find(p => p.id === 1304312513).pts;
  const mouths = [1215394619, 776895754, 776895753].map(id => {
    const { pts, width } = roads.find(r => r.id === id);
    const run = id === 776895753 ? [pts[1], pts[0]] : pts.slice(-2);
    return { ...edgeFrame(...run), half: width / 2 };
  });
  for (const i of [0, 1]) {
    const a = mouths[i], b = mouths[i + 1];
    const start = a.point(a.length - 4.75, -a.half);
    const end = b.point(b.length - 4.75, b.half);
    const gutter = edgeFrame(start, end);
    const radius = 1.86;
    const turn = (drive, sign, corner, t) => Array.from({ length: 9 }, (_, j) => {
      const u = j / 8, v = 1 - u;
      const lip = drive.point(drive.length - 4.75 - radius, sign * drive.half);
      const side = gutter.point(t);
      return corner.map((x, k) => v * v * lip[k] + 2 * u * v * x + u * u * side[k]);
    });
    const edge = [a.point(1.94, -a.half), ...turn(a, -1, start, radius),
      ...turn(b, 1, end, gutter.length - radius).reverse(), b.point(1.94, b.half)];
    grass.shape(edge);
    banks(mass, borders, edge, 0, [-1]);
    kerbs.ribbon(edge, 0.56, false);
    road.shape([...edge, b.point(1.94), b.point(b.length), a.point(a.length), a.point(1.94)]);
  }

  // Lay each apron perpendicular to the building. The two broad
  // pours meet the garage thresholds. A separate path through the
  // brick apron ties the recessed door into the avenue sidewalk.
  const { ring } = buildings.find(b => b.id === 407402594);
  const { point: p, length } = edgeFrame(ring[3], ring[0]);
  const pour = (a, b, width) => {
    walks.ribbon([a, b], width, false);
    panels(downtown, [a, b], width);
  };
  const foot = edgeFrame(walk[5], walk[6]);
  const door = p(11.72, -1.41);
  const [x, z] = walk[5], [u, v] = foot.point(1);
  const along = (door[0] - x) * (u - x) + (door[1] - z) * (v - z);
  const crossing = foot.point(along, -1.2);

  // Turn back around the inside of the service lane. The smaller
  // returns face the flat pedestrian crossing opposite the door.
  for (const [a, b] of [[2.51, along - 1.44], [along + 1.44, foot.length - 2.72]]) {
    const bend = (t, sign) => Array.from({ length: 9 }, (_, i) => {
      const angle = Math.PI * i / 16;
      return foot.point(t + sign * (1 - Math.cos(angle)), -3.35 - Math.sin(angle));
    });
    const edge = [foot.point(a, -1.92), ...bend(a, 1), ...bend(b, -1).reverse(), foot.point(b, -1.92)];
    grass.shape(edge);
    banks(mass, borders, edge, 0, [1]);
    kerbs.ribbon(edge, 0.53, false);
  }
  const side = length + 2.06;
  brick.shape([p(10.51, -1.42), p(10.51, 6.24), p(side + 1.26, 6.24),
    p(side + 1.26, -9.28), p(length, -9.28), p(length, -1.42)]);
  for (const t of [2.7, 8.1]) pour(p(t, -1.15), p(t, 6.24), 5.4);
  pour(door, crossing, 2.16);
  pour(p(12.8, 1.32), p(side, 1.32), 1.96);
  pour(p(side, 0.34), p(side, -8.93), 1.96);
  // The side path meets the workshop alley. Keep a brick margin
  // behind the shop and carry the scored flags around the short end.
  brick.shape([p(-1.82, -11.19), p(side + 1.26, -11.19),
    p(side + 1.26, -8.64), p(-1.82, -8.64)]);
  pour(p(side, -9.94), p(-0.94, -9.94), 2.04);
  walks.shape([p(12.72, 0.44), p(length + 0.44, 0.44), p(length + 0.44, -1.47),
    p(length - 1.34, -1.47), p(length - 1.34, -0.32), p(12.72, -0.32)]);

  // Finish the other side of the court against the Starke wall.
  // Sweep the drive into the rear alley, leaving the south walk
  // uninterrupted from Monticello to the workshop end.
  const apron = [p(side + 1.26, -11.19), p(side + 1.26, 7.22),
    [-126.4, -270.58], [-125.8, -266.94], [-146.8, -265.04],
    [-149.21, -265.42], [-151.44, -267.22], [-152.3, -269.86],
    [-152.12, -272.78], [-149.4, -273.37], [-145.96, -276.1]];
  road.shape(apron);
  const lip = apron.slice(3, 9);
  kerbs.ribbon(lip, 0.56, false);
  banks(mass, borders, lip, 0, [1]);
  grass.shape([...lip, [-153.83, -271.98], [-154.1, -262.87], [-125.8, -265.23]]);
  const south = [[-154.8, -261.24], [-121.38, -264.25], [-118.65, -264.25]];
  brick.ribbon(south, 3.03, false);
  pour(south[0], south[1], 2.08);
  pour(south[1], south[2], 2.08);
}

export function monticelloNorth(plan, avenues, kerbs, road, mass, shrubs, shadows) {
  const { roads } = plan;
  olneyTriangle(plan, avenues, kerbs, road, mass);
  starkeApproach(plan, avenues, kerbs, road, mass, shrubs, shadows);
  serviceCourt(roads, avenues, kerbs, road, mass);
  const { grass, walks, yellow, white } = avenues;
  // The island narrows as the lanes merge. Both carriageways terminate
  // at the same cross section of the 9.5 m avenue by the first driveway.
  const island = (z, scale) => {
    const t = (z + 353) / 20;
    const centre = -110.34 + 1.18 * (1 - t) ** 2;
    const half = (3.91 - 3.21 * t) * scale;
    return [[centre - half, z], [centre + half, z]];
  };
  const [west, east] = medianIsland(-353, -333, island, grass, kerbs, mass);
  const outside = [
    [[-121.31, -344], [-120.05, -337], [-117.52, -328.4], [-116.31, -323.2], [-115.45, -317.02]],
    [[-96.32, -351.27], [-98.02, -345.68], [-102.4, -332.6], [-104.8, -324.7], [-105.94, -317.86]],
  ];
  for (const [i, inner] of [west, east].entries()) {
    const outer = outside[i], s = i ? 1 : -1;
    const mouth = i ? [-100.01, -352.24] : [-116.21, -353.6];
    const bank = inner.map(([x, z]) => [x + s * 0.18, z]);
    // Continue across the median nose, then share a short overlap at
    // the centre of the road. No seam between the two asphalt polygons.
    const join = [[-110.34 - 0.29 * s, -332.8], [-110.77 - 0.29 * s, -317.42]];
    road.shape([...outer, ...join.reverse(), ...bank.reverse(), mouth]);
    kerbs.ribbon(outer, 0.56, false);
    yellow.ribbon(inner.slice(5, -3).map(([x, z]) => [x + s * 0.52, z]), 0.12, false);
    white.ribbon(outer.slice(1).map(([x, z]) => [x - s * 0.34, z]), 0.14, false);
    yellow.ribbon([[-110.34 + s * 0.18, -332.65], [-110.77 + s * 0.135, -317.59]], 0.115, false);
  }
  // Tie the two mouths into the existing paving north of the island.
  road.shape([[-116.6, -356.7], [-111.1, -357.46], [-107.8, -355.8], [-101.8, -352.5],
    [-105, -350.3], [-107.35, -353.02], [-109.16, -353.12], [-111.5, -352.94], [-116.8, -352.32]]);
  road.shape([[-104.05, -352.97], [-99.92, -355.22], [-96.32, -351.27], [-103.92, -348.75]]);

  // The concrete edge stays outside the asphalt and breaks at each
  // service drive, side street and crosswalk.
  function verge(points, side, width) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [a, b] = points[i];
      const len = Math.hypot(a - x, b - z);
      const at = (d, u) => [x + ((a - x) * u + side * (b - z) * d) / len,
        z + ((b - z) * u - side * (a - x) * d) / len];
      const strip = (l, r) => {
        const ring = [at(l, 0), at(r, 0), at(r, len), at(l, len)];
        return side > 0 ? ring : ring.reverse();
      };
      grass.shape(strip(0.18, width));
      kerbs.shape(strip(-0.26, 0.43));
      mass.loft(strip(0.02, 0.32), strip(0.045, 0.31), 0, 0.106, FRONTAGE.lintel, { cap: true });
    }
  }
  verge([[-141.49, -411.75], [-139.56, -407.6], [-130.1, -384.6], [-128.72, -379.5]], -1, 1.46);
  verge([[-126.66, -373.68], [-123.52, -358.7]], -1, 2.28);
  verge(outside[0].slice(1, -1), -1, 2.73);
  verge(outside[1].slice(2, -1), 1, 2.26);
  stationCourt(plan, avenues, kerbs, road, mass);
  verge([[-105.66, -313.44], [-102.39, -279.3]], 1, 5.49);
  // Aprons from the service court to the dispatch office and workshop.
  walks.shape([[-146.27, -291.1], [-135.91, -292.27], [-134.09, -273.46],
    [-132.12, -273.57], [-134.1, -294.33], [-146.44, -292.89]]);
  walks.ribbon([[-158.06, -314.78], [-147.77, -273.84]], 2.1, false);
}
