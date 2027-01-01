import { arcadeEnds } from './landmarks/MonticelloArcade.js';
import { arcadeMouth, garageDrive, shopEntries } from './landmarks/MainArcade.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';
import { plumeAprons, plumeDrives } from './landmarks/MainDecks.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { fountainFrame, fountainId } from './landmarks/FountainPark.js';
import { FRONTAGE } from './materials.js';
import { atlanticEntry, hallEntry, plumeDoor, towerEntry } from './landmarks/MainStreetTower.js';
import { banks, panels } from './props/WalkRuns.js';

const plume = 81975320, atlantic = 807445342, bankSouth = 20587030;
const bankWest = 4.55;

// Widen the walk through the pinch beside the two outer glass bays.
// Ease the gutter back to its original line before the Plume shops.
// Measure the lane paint, curb stones and flags from the same stations.
function bankGutter(axis, offset = 0) {
  return [[0, bankWest], [2, 4.45], [5.7, 4.11], [8, 4.08],
    [25, 4.29], [28, 4.35], [36, bankWest], [axis.length, bankWest]]
    .map(([t, d]) => axis.point(t, d + offset));
}

// Keep the library forecourt and both junctions. The east gutter
// of Atlantic eases in to clear the projecting bays of the tower.
const south = [[-103.34, 741.84], [-96.22, 741.31], [-83.23, 740.4],
  [-78.77, 740.04], [-65.27, 739.17], [-62.33, 738.87], [-59.44, 738.39],
  [-48.17, 735.86], [-45.18, 735.28], [-42.14, 734.92], [-38.93, 734.65],
  [-12.48, 732.78], [-9.1, 732.54]];
const west = [[-4.52, 734.36], [-3.18, 738.5], [4.27, 761.34], [12.91, 788.01],
  [17.49, 802.06], [23.84, 822.63], [26.76, 831.31], [27.5, 833.96]];

// Let the lane narrow gently at the end of the Plume crossing,
// keeping the curb clear of the walk past the recessed storefronts.
const east = [[2.62, 732.4], [3.96, 738.02], [6.98, 748], [9.73, 757.1],
  [11.93, 764], [14.24, 770.9], [18.38, 784.7],
  [24.29, 803.6], [29.18, 815.4], [31.56, 821.14], [36.17, 835.2]];

export function libraryRoad(r, kerbs, roadway) {
  if (plumeDrives.includes(r.id)) return true;
  if (r.id === bankSouth) {
    // Hold the opposite edge of Bank fixed. Recover the narrow
    // walk past the glass bays and flare back into both crossings.
    const [, a, b, c, d] = r.pts;
    const axis = edgeFrame(b, c);
    const south = edgeFrame(a, b), north = edgeFrame(d, c);
    for (const [layer, lip] of [[kerbs, 0.28], [roadway, 0]]) {
      const half = r.width / 2 + lip;
      layer.ribbon(r.pts.slice(0, 2), half * 2);
      layer.ribbon(r.pts.slice(4), half * 2);
      layer.shape([south.point(0, half), ...bankGutter(axis, lip), north.point(0, -half),
        north.point(0, half), axis.point(axis.length, -half), axis.point(0, -half), south.point(0, -half)]);
    }
    return true;
  }
  if (r.id !== plume && r.id !== atlantic) return false;
  const pts = r.pts;
  const run = r.id === plume ? pts.slice(4, 9) : pts.slice(0, 4);
  const gutter = r.id === plume ? south : west.slice().reverse();
  // Plume keeps its original north edge. On Atlantic both gutters
  // follow the offset walls, meeting on the surveyed centreline.
  for (const [layer, lip] of [[kerbs, 0.28], [roadway, 0]]) {
    if (r.id === plume) {
      layer.ribbon(pts.slice(0, 5), r.width + 2 * lip, false);
      layer.ribbon(pts.slice(8), r.width + 2 * lip, false);
      for (let i = 1; i < run.length; i++) {
        const { point, length } = edgeFrame(run[i - 1], run[i]);
        layer.shape([point(-0.17, r.width / 2 + lip), point(length + 0.17, r.width / 2 + lip),
          point(length + 0.17, -0.13), point(-0.17, -0.13)]);
      }
    } else {
      layer.ribbon(pts.slice(3), r.width + 2 * lip);
      layer.shape([...run, ...east]);
      if (lip) layer.ribbon(east, 2 * lip, false);
    }
    layer.shape([...run, ...gutter.slice().reverse()]);
    if (lip) layer.ribbon(gutter, 2 * lip, false);
  }
  return true;
}

function arcadeFlags(landings, a, b, length, width, files) {
  landings.push({ width, length, files, at(t, d) {
    const [x, z] = a(d), [u, v] = b(d);
    return [x + (u - x) * t / length, z + (v - z) * t / length];
  } });
}

// The two entrances open onto brick. Only the short ramp fans out
// to the granite lip, on the crossing axis rather than the door axis.
function arcadeCrossing({ brick, landings, crossingBed, bars }, door, lip, opposite, walk) {
  const { half, recess } = arcadeMouth;
  const mouth = (d, depth) => door.point(door.length / 2 - d, depth);
  brick.shape([mouth(-half, -recess), mouth(half, -recess), mouth(half, 0.56), mouth(-half, 0.56)]);
  const width = lip.length;
  const kerb = d => lip.point(width / 2 + d);
  const axis = edgeFrame(kerb(0), opposite);
  const reach = walk ? 2.42 : 1.86;
  arcadeFlags(landings, d => lip.point(width / 2 + d * 0.56, reach), kerb, reach, width, 3);
  paintLadder(crossingBed, bars, axis.point, 3.6, 0, axis.length);
  if (walk) arcadeFlags(landings, d => axis.point(axis.length + walk, -d), d => axis.point(axis.length, -d), walk, width, 3);
}

// Fan the two Monticello thresholds to the offset ramp openings.
// Keep each sill parallel to its gutter, including the one opposite
// Selden Arcade, and the inner flags square to the recessed doors.
function monticelloWalk({ landings, crossingBed, bars }, ring, plumeLip) {
  const cityLip = [-85.01, 662.43];
  const crossing = edgeFrame(cityLip, [-88.25, 642.97]);
  paintLadder(crossingBed, bars, crossing.point, 3.6, 0, crossing.length);
  landings.push({ width: 3.9, length: 2.4, at: (t, d) => crossing.point(crossing.length + 2.4 - t, -d) });

  const ends = arcadeEnds(ring);
  const gutters = [edgeFrame(cityLip, [-91.3, 663.41]), edgeFrame(plumeLip, [-75, 731.56])];
  for (const [i, { half, mouth, door, recess }] of ends.entries()) {
    const width = 2 * half, lip = gutters[i];
    arcadeFlags(landings, door, mouth, recess, width, 4);
    const length = edgeFrame(mouth(0), lip.point(0)).length;
    arcadeFlags(landings, mouth, d => lip.point(d * 4.4 / width), length, width, 4);
  }
}

// The drive splays across a continuous walk. Lay each half up to
// the sidewalk edge, so the two files of through paving stay intact.
// Turn the raised curb back on each side of the flush crossing.
function garageApron(ring, path, { walks, landings }, curb, asphalt) {
  const wall = edgeFrame(ring[52], ring[54]);
  const { left, right } = garageDrive;
  const walk = edgeFrame(path[0], path[1]);
  const road = edgeFrame(west[3], west[4]);
  const width = right - left;
  const sill = d => wall.point((left + right) / 2 - d);
  // Align the sidewalk cut with the curb opening. Take up the
  // change in bearing on the long run between the walk and door.
  const [x, z] = road.point(road.length / 2);
  const [u, v] = walk.point(1);
  const station = (x - path[0][0]) * (u - path[0][0]) + (z - path[0][1]) * (v - path[0][1]);
  const inner = d => walk.point(station - d, -1.34);
  const outer = d => walk.point(station - d, 1.34);
  const lip = d => road.point(road.length * (0.5 - d / width));
  for (const [a, b] of [[sill, inner], [outer, lip]]) {
    const length = edgeFrame(a(0), b(0)).length;
    walks.shape([a(width / 2), b(width / 2), b(-width / 2), a(-width / 2)]);
    arcadeFlags(landings, a, b, length, width, 9);
  }
  // Tangent quarter returns at the mouth of the apron. Cut the
  // asphalt to the same curve as the gutter and the brick margin.
  for (const sign of [-1, 1]) {
    const start = sign < 0 ? 0 : road.length;
    const radius = 0.94;
    const turn = Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI / 16;
      return road.point(start + sign * radius * (1 - Math.cos(a)), -radius * (1 - Math.sin(a)));
    });
    const edge = sign > 0 ? turn : turn.reverse();
    curb(sign < 0 ? [...west.slice(1, 3), ...edge] : [...edge, west[5]], -1);
    asphalt.shape([...edge, road.point(start, 0)]);
  }
}

// Keep the entrances square to Main. The walk drifts away from
// the wall, so each threshold has its own slightly skewed end cut.
function mainShops(ring, line, { landings, walks, trees }) {
  const wall = edgeFrame(ring[66], ring[70]);
  const [x, z] = wall.point(0), [u, v] = wall.point(1);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  for (const centre of shopEntries(ring, wall)) {
    const j = line.findIndex(p => along(p) > centre);
    const run = edgeFrame(line[j - 1], line[j]);
    const cut = d => run.point((centre - d - along(line[j - 1])) * run.length /
      (along(line[j]) - along(line[j - 1])), -1.31);
    const door = d => wall.point(centre - d, -1.29);
    arcadeFlags(landings, door, cut, edgeFrame(door(0), cut(0)).length, 2.52, 2);
    walks.shape([door(1.26), cut(1.26), cut(-1.26), door(-1.26)]);
  }
  for (const station of [6.2, 18.1, 44.6]) {
    trees.push({ id: -1000 - trees.length, at: wall.point(station, 5.81), clearance: 3.42, size: 0.72 });
  }
}

export function libraryWalk(plan, avenues, mass, kerbs, asphalt) {
  const { walks, downtown, borders, brick, landings, promenade } = avenues;
  const path = id => plan.paths.find(p => p.id === id).pts;
  const ring = plan.buildings.find(b => b.id === 407402672).ring;
  const pave = (pts, width) => {
    walks.ribbon(pts, width, false);
    const first = downtown.length;
    panels(downtown, pts, width);
    for (let i = first; i < downtown.length; i++) downtown[i].promenade = true;
  };
  const curb = (line, side) => {
    banks(mass, borders, line, 0, [side]);
    kerbs.ribbon(line, 0.58, false);
  };
  // Plume. Leave both the arcade crossing and the Atlantic corner
  // level. A brick fan reaches the inset wall behind the glass forum.
  brick.shape([...south, [-4.35, 733.76], ring[13], ...ring.slice(8, 13).reverse(),
    ...ring.slice(0, 8).reverse(), [-62.86, 743.23], [-97.81, 744.83], [-103.34, 744.9]]);
  const lastDrive = plumeAprons(plan, { promenade, borders }, mass, kerbs, asphalt);
  curb([lastDrive, ...south.slice(1, 3)], -1);
  curb(south.slice(3), -1);
  const front = path(611709207);
  // Stop the jointed slabs at the jambs. The mapped through walk
  // continues across the brick courts at both ends of the arcade.
  const arcade = plan.buildings.find(b => b.id === 407402910).ring;
  const [onMain, onPlume] = [0, 10].map(i => edgeFrame(arcade[i], arcade[i + 1]));
  const cheek = (f, side, depth) => f.point(f.length / 2 + side * arcadeMouth.half, depth);
  pave([front[6], onPlume.point(0, 1.59), cheek(onPlume, -1, 1.78)], 2.53);
  pave([cheek(onPlume, 1, 1.82), ...front.slice(8, 10), ...front.slice(11)], 2.53);
  // Let the court widen in two stages. Its first break clears the
  // projecting pavilion, the second is parallel to the glass screen.
  // The east side follows the old stone wall back to the entrance.
  const [gate] = path(611709208);
  const forum = edgeFrame(ring[4], ring[7]);
  const walk = edgeFrame(gate, front.at(-1));
  const start = d => walk.point(1.75 + d, -1.28);
  const bend = d => [-40.55 + d * 1.38, 747.72 - d * 0.14];
  const sill = d => forum.point(forum.length / 2 + d * (forum.length - 0.64) / 8, 0.11);
  arcadeFlags(landings, start, bend, edgeFrame(start(0), bend(0)).length, 8, 7);
  arcadeFlags(landings, bend, sill, edgeFrame(bend(0), sill(0)).length, 8, 7);

  // Return the pavers into the recess under all three lintels. Keep
  // the longitudinal sidewalk continuous across both door aprons.
  const door = edgeFrame(ring[0], ring[1]);
  const approach = edgeFrame(front[8], gate);
  arcadeFlags(landings, d => approach.point(approach.length - 8.52 + d, -1.28),
    d => door.point(door.length / 2 + d * 1.42, -0.87), 6.1, 8, 6);
  const portico = edgeFrame(ring[10], ring[11]);
  arcadeFlags(landings, d => walk.point(23.23 + d, -1.28),
    d => portico.point(portico.length / 2 + d, 0.12), 4.03, 4.62, 4);

  // Atlantic. The garage entrance interrupts the raised edge, but
  // its paved apron carries the through walk over the driveway.
  brick.shape([...west.slice(0, 6), [15.2, 829.92], [0.46, 785.84], ring[14], ring[13]]);
  pave(path(611709212), 2.68);
  const garage = plan.buildings.find(b => b.id === 408470346).ring;
  garageApron(garage, path(611709212), avenues, curb, asphalt);

  // Return the curb around Main between the two crosswalks,
  // leaving a flush landing at either end of the curve.
  const turn = [west[5], [25.14, 826.76], [25.26, 828.04], [25.03, 829.58],
    [24.46, 830.96], [23.29, 832.28], [22.1, 833.19], [20.89, 833.69], [13.95, 837.56]];
  asphalt.shape([...turn, [19.17, 841.2], [32.13, 836.15], [28.21, 824.35]]);
  walks.shape([...turn, [14, 830], [13, 828], [19, 819]]);
  curb(turn.slice(2, 7), -1);
  // The link to the hotel is overhead. Ease the continuous granite
  // bank under the span as the carriageway widens towards Atlantic.
  const before = [[-97, 857.95], [-82.1, 858.09], [-79.54, 858.23], [-78.06, 858.48], [-76.8, 858.55]];
  const main = [[-72.08, 858.54], [-70.91, 858.45], [-69.3, 858.23], [-67.42, 858.16], [-63.1, 858.14],
    [-59.4, 857.99], [-45.9, 856.3], [-42.6, 855.76], [-34.12, 853.96],
    [-29.94, 852.85], [-22.28, 850.41], [-18.09, 848.76], [-12.55, 846.32],
    [-8.91, 844.9], turn.at(-1)];
  brick.shape([...before, ...main, [23.84, 822.63], [13, 821], [-52.12, 849.44], [-97, 851.45]]);
  curb(before, 1);
  curb(main, 1);
  asphalt.shape([...before, ...main, [19.17, 841.2], [-8.15, 850.24], [-30.99, 857.54],
    [-44.24, 860.32], [-60.89, 862.45], [-72.08, 862.42], [-97, 862.18]]);
  // Ease the walk out at the west end of the garage where the
  // facade steps across the straight survey chord.
  const shopWalk = [[15.42, 830.84], [-23.6, 845.63], [-43.23, 853.08], [-52.46, 855.18],
    [-60.48, 855.1], cheek(onMain, -1, 2.26)];
  pave(shopWalk, 2.62);
  pave([cheek(onMain, 1, 2.26), [-97, 854.6]], 2.62);
  mainShops(garage, shopWalk, avenues);

  // Close the brick court against the party wall behind the return.
  brick.shape([arcade[1], arcade[2], [-107.42, 846.55], [-107.42, 852.1], [-97, 852.1]]);
  arcadeCrossing(avenues, onMain, edgeFrame(before.at(-1), main[0]), [-75.07, 866.7], 3.92);
  const plumeLip = [-81.1, 732.03];
  arcadeCrossing(avenues, onPlume, edgeFrame(south[3], south[2]), plumeLip, 0);
  monticelloWalk(avenues, plan.buildings.find(b => b.id === 407403026).ring, plumeLip);
}

function storefrontWalk({ walks, landings }, ring, start, corner) {
  // Meet the angled public walk at its inner edge. The paving
  // narrows again where the two glazed returns turn in to the doors.
  const [left, innerLeft, innerRight, right] = atlanticEntry(ring);
  const side = edgeFrame(start, corner);
  const mouthLine = edgeFrame(left, right), sill = edgeFrame(innerLeft, innerRight);
  const [x, z] = mouthLine.point(mouthLine.length / 2);
  const [dx, dz] = side.point(1);
  const station = (x - start[0]) * (dx - start[0]) + (z - start[1]) * (dz - start[1]);
  const walkEdge = d => side.point(station - d, 1.2);
  const outer = d => mouthLine.point(mouthLine.length / 2 + d);
  const inner = d => sill.point(sill.length * (0.5 + d / mouthLine.length));
  walks.shape([walkEdge(-2), left, innerLeft, innerRight, right, walkEdge(2)]);
  arcadeFlags(landings, walkEdge, d => outer(d * mouthLine.length / 4),
    edgeFrame(walkEdge(0), outer(0)).length, 4, 4);
  arcadeFlags(landings, outer, inner, edgeFrame(outer(0), inner(0)).length, mouthLine.length, 4);
}

// A single dropped corner serves both legs of the crossing. Ease the
// Atlantic gutter round to Plume and fan the flags towards the cut entrance.
function hallLanding(mass, kerbs, asphalt, walks, p, half, ring) {
  const [a, b, c, d] = hallEntry(ring);
  const mouth = edgeFrame(a, d), sill = edgeFrame(b, c);
  const start = east[1], tangent = p(-3.55, -half), end = p(2.16, -half);
  const arc = Array.from({ length: 9 }, (_, j) => {
    const u = j / 8, v = 1 - u;
    return start.map((x, i) => v ** 3 * x + 3 * u * v * tangent[i] + u ** 3 * end[i]);
  });
  asphalt.shape([tangent, ...arc]);
  kerbs.ribbon(arc, 0.58, false);

  // Keep the crossing noses flush. Cut the paving on radii so a full
  // course meets the angled jambs without leaving slivers at the sill.
  const middle = arc.map((_, i) => mouth.point(mouth.length / 2 + (i - 4) * 0.78, 2.38));
  const line = f => Array.from({ length: 9 }, (_, j) => f.point(f.length * j / 8));
  walks.shape([...arc, middle[8], d, c, b, a, middle[0]]);
  const flags = (from, to, stride, tone) => {
    for (let j = 0; j < 8; j += stride) {
      const tile = [from[j], from[j + stride], to[j + stride], to[j]];
      const inset = tile.map(([x, z], k) => {
        const [u, v] = tile[(k + 2) % 4];
        return [x + (u - x) * 0.009, z + (v - z) * 0.009];
      });
      mass.loft(tile, inset, 0.002, 0.017, tone, { cap: true });
    }
  };
  const lip = arc.map((pt, j) => pt.map((x, k) => x + (middle[j][k] - x) * 0.15));
  flags(arc, lip, 1, FRONTAGE.cornice);
  const joint = lip.map((pt, j) => pt.map((x, k) => (x + middle[j][k]) / 2));
  flags(lip, joint, 1, FRONTAGE.precast);
  flags(joint, middle, 1, FRONTAGE.precast);
  flags(middle, line(mouth), 2, FRONTAGE.precast);
  flags(line(mouth), line(sill), 2, FRONTAGE.cornice);
}

// Measure the Plume return in the street frame. The surveyed crossing
// is oblique, so its stripes and landing ends are cut on the gutter
// line. The Bank ladder starts immediately beyond the curved stones.
function plumeCornerWalk({ roads, paths, buildings }, avenues, mass, kerbs, asphalt, gutter) {
  const bankLip = gutter.at(-1);
  const { brick, walks, borders, landings, bars, crossingBed } = avenues;
  const road = roads.find(r => r.id === plume);
  const { point: p } = edgeFrame(road.pts.at(-3), road.pts.at(-1));
  const half = road.width / 2;
  const { pts, width } = paths.find(path => path.id === 611704391);
  const [x, z] = p(0), [u, v] = p(1);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const out = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
  const skew = (along(pts[2]) - along(pts[0])) / (out(pts[2]) - out(pts[0]));
  const radius = width * Math.hypot(1, skew) / 2;
  const crossing = (d, offset) => p(along(pts[1]) + d * skew + offset, d);
  const strip = (layer, a, b) => layer.shape([crossing(a, -radius), crossing(a, radius),
    crossing(b, radius), crossing(b, -radius)]);
  strip(crossingBed, -half, half);
  const pitch = road.width / 8;
  for (let j = 0; j < 8; j++) {
    const d = (j + 0.5) * pitch - half;
    strip(bars, d - 0.27, d + 0.27);
  }

  const turn = Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI / 24;
    return p(42.16 + 5.36 * Math.sin(angle), -half - 5.22 * (1 - Math.cos(angle)));
  });
  const left = crossing(-half, -radius), right = crossing(-half, radius);
  const bankEnd = p(47.55, -10.65), bankStart = p(47.7, -14.14);
  const curb = line => {
    kerbs.ribbon(line, 0.62, false);
    banks(mass, borders, line, 0, [-1]);
  };
  hallLanding(mass, kerbs, asphalt, walks, p, half, buildings.find(b => b.id === 833942973).ring);
  curb([p(2.16, -half), p(21.57, -half)]);
  curb([p(25.41, -half), left]);
  curb([right, ...turn, bankEnd]);
  curb([bankStart, bankLip]);
  // Fill the taper where the two one-way lanes meet. Leave a gap
  // through the raised granite for each crossing and the narrow alley.
  asphalt.shape([p(35.8, -half), ...turn, bankEnd, bankStart, bankLip,
    p(52.82, -15.39), p(52.92, -1.4), p(35.8, 0)]);
  brick.shape([p(-3.55, -half), ...turn, bankEnd, bankStart, ...gutter.slice().reverse(),
    [78, 813], [35, 832], ...east.slice(1, -1).reverse()]);

  const apron = (from, to, span, files) => {
    arcadeFlags(landings, from, to, edgeFrame(from(0), to(0)).length, span, files);
    walks.shape([from(-span / 2), from(span / 2), to(span / 2), to(-span / 2)]);
  };
  // The through walk remains continuous between the two ramps.
  const centre = -6.67, inside = centre - 1.2, outside = centre + 1.2;
  // Each side of the mapped loop is split at the road centreline. Paint
  // a single ladder between the gutters and fan the ramps to the sidewalk
  // nodes. The stone landing above takes both ends at the hall.
  const loop = paths.find(path => path.id === 611709211);
  const [library, , hall, , green, , station] = loop.pts;
  const ladder = (a, b, start, end, toHall = false) => {
    const { point, length } = edgeFrame(a, b);
    paintLadder(crossingBed, bars, point, loop.width, start, end);
    apron(d => point(0, d), d => point(start, d), loop.width, 3);
    if (!toHall) apron(d => point(end, d), d => point(length, d), loop.width, 3);
  };
  ladder(station, green, 2.4, 9.41);
  ladder(station, library, 4.36, 11.59);
  ladder(library, hall, 1.83, 9.34, true);
  paintLadder(crossingBed, bars, (t, d) => p(d, t), loop.width, -half, half);
  apron(d => p(d, half), d => p(along(green) + d, out(green)), loop.width, 3);

  apron(d => p(along(pts[0]) - d, outside), d => crossing(-half, -d), 2 * radius, 3);
  apron(d => p(along(pts.at(-1)) + d, out(pts.at(-1))), d => crossing(half, d), 2 * radius, 3);
  apron(d => p(46.04, -12.85 + d), d => p(47.55, -12.39 + d), 3.2, 3);
  apron(d => p(23.49 - d, outside), d => p(23.49 - d, -half), 3.84, 3);

  const [a, b, c, e] = plumeDoor(buildings.find(b => b.id === 407401973).ring);
  const span = edgeFrame(a, e).length;
  const section = (l, r) => d => l.map((v, i) => v + (r[i] - v) * (0.5 + d / span));
  const front = section(a, e);
  apron(d => p(along(front(0)) + d, inside), front, span, 2);
  apron(front, section(b, c), span, 2);
  return [p(44.94, -9.26), p(44.58, -7.64), p(43.14, centre), p(3.9, centre)];
}

// The walk around the tower and the lower Plume Street row.
export function financialWalk(plan, avenues, mass, kerbs, asphalt) {
  const { paths, roads, buildings } = plan;
  const { walks, downtown, borders, yellow, white } = avenues;
  const path = id => paths.find(p => p.id === id).pts;
  const flags = (line, width = 2.4) => {
    walks.ribbon(line, width, false);
    panels(downtown, line, width);
  };
  const bank = roads.find(r => r.id === bankSouth);
  const axis = edgeFrame(bank.pts[2], bank.pts[3]);
  const gutter = bankGutter(axis);
  const plumeWalk = plumeCornerWalk(plan, avenues, mass, kerbs, asphalt, gutter);

  // The straight survey chord clips the tower's west wall. Follow
  // the two outer facets and join the same landings at both ends.
  const loop = path(611704389);
  const bend = axis.point(-1.34, bankWest + 1.53);
  const corner = [14.65, 763.96];
  const sidewalk = bankGutter(axis, 1.62).slice(1, -1);
  flags([bend, ...sidewalk, loop[2], ...plumeWalk, loop[6],
    corner, [20.32, 784.7], [26.21, 803.6], ...loop.slice(7),
    ...path(611704383).slice(1), bend]);
  storefrontWalk(avenues, buildings.find(b => b.id === 833942974).ring, loop[6], corner);
  // Carry the entrance paving from the inner edge of the through walk
  // to the line of the piers, then turn in to meet the door leaves.
  const { ring } = buildings.find(b => b.id === 407401928);
  const [a, b, c, d] = towerEntry(ring);
  const front = edgeFrame(a, d), doors = edgeFrame(b, c);
  const [, start, end] = path(611704383);
  const walk = edgeFrame(start, end);
  const centre = front.point(front.length / 2);
  const [u, v] = walk.point(1);
  const t = (centre[0] - start[0]) * (u - start[0]) + (centre[1] - start[1]) * (v - start[1]);
  const width = 8.4;
  const fan = offset => walk.point(t - offset, 1.2);
  const mouth = offset => front.point(front.length * (0.5 + offset / width));
  const entry = offset => doors.point(doors.length * (0.5 + offset / width));
  walks.shape([fan(width / 2), fan(-width / 2), a, b, c, d]);
  arcadeFlags(avenues.landings, fan, mouth, edgeFrame(fan(0), centre).length, width, 7);
  arcadeFlags(avenues.landings, mouth, entry, edgeFrame(centre, entry(0)).length, width, 7);

  // Turn the paving square to the clipped corner before it reaches
  // the piers. The far end is cut on the inner edge of the walk.
  const wall = edgeFrame(ring[18], ring[19]);
  const side = edgeFrame(sidewalk.at(-1), loop[2]);
  const bay = 3.84;
  const sill = d => wall.point(wall.length / 2 + d);
  const edge = d => side.point(5.12 - d, 1.2);
  walks.shape([sill(-bay), sill(bay), edge(bay), edge(-bay)]);
  arcadeFlags(avenues.landings, sill, edge, edgeFrame(sill(0), edge(0)).length, 2 * bay, 6);

  const span = d => [axis.point(0, d), axis.point(axis.length, d)];
  banks(mass, borders, gutter, 0, [1]);
  fountainWalk(buildings, bank, axis, avenues, mass, kerbs, asphalt, flags);
  for (const d of [-0.14, 0.14]) yellow.ribbon(span(d), 0.115, false);
  white.ribbon(bankGutter(axis, -0.39), 0.13, false);
  white.ribbon(span(0.39 - bank.width / 2), 0.13, false);

  // Keep the returns flush between the crossing landings.
  // Cut the corner out of the brick before drawing the granite arc.
  function turn(arc, centre) {
    kerbs.ribbon(arc, 0.69, false);
    asphalt.shape([...arc, centre]);
  }
  const main = edgeFrame([45.48, 831.14], [72.56, 821.89]);
  const lip = t => main.point(t, 5.425);
  // In the Main Street frame the two side streets are almost
  // perpendicular. Ease each return from one tangent to the next
  // between the dropped sills. Use the same curve for road and stone.
  const cornerArc = (x, radius, side) => Array.from({ length: 9 }, (_, i) => {
    const angle = i * Math.PI / 16;
    return main.point(x + side * radius * (1 - Math.cos(angle)),
      5.425 + radius * (1 - Math.sin(angle)));
  });
  const atlanticLip = [main.point(-10, 9.98), ...cornerArc(-10, 3.8, 1), lip(-3.85)];
  const bankLip = [lip(main.length + 4.78), ...cornerArc(main.length + 8.16, 2.95, -1).reverse()];
  const bankRun = [main.point(main.length + 8.33, 12.1), gutter[0]];
  turn([east.at(-2), ...atlanticLip, lip(0)], [32.13, 836.15]);
  turn([lip(main.length), ...bankLip, ...bankRun], bank.pts[0]);
  banks(mass, borders, east.slice(1, -1), 0, [1]);
  for (const line of [atlanticLip, bankLip, bankRun]) banks(mass, borders, line, 0, [1]);
  banks(mass, borders, [main.point(0), main.point(main.length)], 10.85);
  for (const d of [-0.14, 0.14]) yellow.ribbon([main.point(0, d), main.point(main.length, d)], 0.115, false);
}

function fountainWalk(buildings, bank, axis, { borders, landings, brick, walks, bars }, mass, kerbs, asphalt, flags) {
  // Break the east curb across the two recessed Fountain Park drives.
  const gutter = t => axis.point(axis.length - t, -bank.width / 2);
  banks(mass, borders, [gutter(10), gutter(axis.length)], 0, [1]);
  const at = fountainFrame(buildings.find(b => b.id === fountainId));
  const corner = [gutter(0), at(-1.28, -5.19), at(-2.8, -4.92),
    at(-3.9, -4.39), at(-4.53, -3.42), at(-4.88, -1.54)];

  // Keep both crossings level. Follow the south gutter round Plume
  // until it meets the next street segment.
  const plumeEdge = [at(-4.56, 2.42), at(-3.19, 16.1), at(-3.06, 17.55)];
  kerbs.ribbon([...corner, plumeEdge[0]], 0.58, false);
  asphalt.shape([...corner, plumeEdge[0], at(-7.14, 2.42), bank.pts[5], bank.pts[4]]);
  banks(mass, borders, plumeEdge, 0, [-1]);
  brick.shape([...corner, ...plumeEdge, at(0, 17.55), at(0, 0.18),
    at(44.51, 0.18), gutter(42.16)]);
  // The apron fans out from the building line to the angled gutter.
  // Measure its joints in metres and keep the through flags flush.
  const [x, z] = gutter(0), [u, v] = gutter(axis.length);
  const depth = a => {
    const [p, q] = at(a, 0), [r, s] = at(a, -1);
    return ((x - p) * (v - z) - (z - q) * (u - x)) / ((r - p) * (v - z) - (s - q) * (u - x));
  };
  for (const [start, end] of [[0.9, 6.1], [6.1, 11.5]]) {
    const width = depth((start + end) / 2);
    const apron = (t, d) => at(start + t, (d / width - 0.5) * depth(start + t));
    landings.push({ length: end - start, width, files: 3, at: apron });
    walks.shape([at(start, 0), at(start, -depth(start)), at(end, -depth(end)), at(end, 0)]);
  }
  flags([at(-2.83, -3.74), at(-2.64, 2.44), at(-1.97, 17.46)], 2.33);
  flags([at(-1.66, -2.71), at(0.9, -2.71)], 3.28);
  flags([at(11.5, -3.34), at(44.51, -5.87)], 3.42);
  flags([at(14.3, -1.85), at(14.3, 1.41)], 3.7);

  // One ladder per carriageway, stopping at the granite and leaving
  // a clear refuge in the tapered median between the two Plume lanes.
  bars.stripes([at(-0.93, -15.98), at(-1.31, -5.26)], 3.2);
  bars.stripes([at(-5.37, -1.06), at(-9.84, 0.11)], 3.2);
  bars.stripes([at(-13.21, 0.9), at(-18.28, 2.17)], 3.2);
  const island = [at(-12.89, -2.48), at(-12.4, -3.37), at(-11.63, -3.54),
    at(-11.13, -3.16), at(-10.03, 0.3), at(-8.3, 16.11),
    at(-8.16, 17.6), at(-12.98, 17.6)];
  brick.shape(island);
  flags([at(-9.92, -0.14), at(-13.3, 0.69)], 3.21);
  banks(mass, borders, [at(-9.76, 2.2), at(-8.3, 16.11), at(-8.16, 17.6)], 0, [1]);
  banks(mass, borders, [at(-13.24, 2.71), island.at(-1)], 0, [-1]);
}
