import { IcosahedronGeometry } from 'three';
import { edgeFrame } from '../landmarks/Frontage.js';
import { centerEntry, centerGrid, northHallGrid, schoolBays, schoolEntry, wingOpening } from '../landmarks/YoungSchool.js';
import { avenueRows, bendRows, courtRows, rowDoors, rowLayout } from '../landmarks/YoungTerrace.js';
import { FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { olneyCrossing, paintLadder } from './SaintPaulsCrossings.js';
import { panels, banks } from './WalkRuns.js';
import { face } from '../landmarks/StreetFront.js';
import { sidewalkCurb } from '../PlazaApproach.js';

// The school, its drop-off loop and the surrounding rows all have
// different bearings. Follow the surveyed paths to their shared ends.
export function youngWalks(plan, avenues, mass, turf, shrubs, shadows) {
  const { downtown, borders, grass, brick, walks, trees, landings, crossingBed } = avenues;
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const path = id => paths.get(id);
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  const curb = (id, pts, side, raised = true) =>
    banks(mass, borders, pts, roads.get(id).width, [side], raised);

  olneyCourts(plan.buildings, roads, path, avenues, mass, turf, pave);

  // The brick walk around the gym meets the Olney and Whitaker
  // crossings. Split the curbs independently at the two diagonal drives.
  const service = roads.get(407836640).pts, drive = roads.get(20588064).pts;
  const loop = roads.get(20588152).pts;
  const yard = path(407836649), gym = path(407836641), diagonal = path(407836651);
  grass.shape([[148, -383], [231, -398], [245, -386], [160, -354]]);
  grass.shape([[163, -376], [214, -386], [242, -370], [219, -340], [159, -332]]);
  brick.ribbon(yard.slice(-3), 4.6, false);
  brick.ribbon(diagonal, 4.4, false);
  pave([[63, -377.53], ...path(1272231938)]);
  pave([[66, -366.47], [102.94, -373.28]], 1.86);
  pave([[113.04, -375.29], [135.29, -379.53]], 1.94);
  pave(path(1304456987));
  pave([[145.5, -384.15], yard.at(-1)]);
  pave(yard.slice(22));
  pave(path(407836650));
  const gymTurn = [216, -407.01];
  pave([gym[1], gymTurn, [223.4, -409.08], [224.11, -422.4]], 1.95);
  const olney = [[64, -371.18], [74, -372.8], [102.44, -378.31]];
  banks(mass, borders, olney, roads.get(20613447).width, [-1, 1], false);
  curb(20613447, [[111.15, -380.06], [130.45, -384.11]], -1, false);
  curb(20613447, [[103.5, -378.51], [129.53, -383.92]], 1);
  curb(407836640, [[149, -388.56], service[3], service[4]], -1);
  curb(407836640, [service[2], ...service.slice(3, 9)], 1, false);
  curb(20588064, [[146.12, -371.22], drive[4], drive[5]], 1);
  curb(20588064, [[146.12, -371.22], drive[4], drive[5]], -1, false);
  // Keep the skew ends of the old flat walk off the service lanes.
  for (const id of [407836640, 20588064]) {
    const { pts, width } = roads.get(id);
    crossingBed.ribbon(pts.slice(0, 4), width, false);
  }

  // Turn the paving towards each door. The centre of the double
  // doors is measured in the wall frame, including the side entrances.
  const school = plan.buildings.find(b => b.id === 407246844).ring;
  const center = plan.buildings.find(b => b.id === 407246854).ring;
  // Keep the low planting on the building side of the north walk,
  // leaving a break at each projecting pier.
  const hall = edgeFrame(school[8], school[9]);
  const { axes, jamb } = northHallGrid(hall.length);
  for (let i = 1; i < axes.length; i++) {
    campusBed(mass, shrubs, shadows, hall, axes[i - 1] + jamb, axes[i] - jamb, i);
  }
  schoolCourt(school, path(1304466642), roads.get(407836648), avenues, mass, shrubs, shadows);
  centerApron(center, 16, gym[0], gym[1], 2.4, avenues, mass, shrubs, shadows);
  centerApron(center, 14, gym[1], gymTurn, 1.95, avenues, mass, shrubs, shadows);
  // Fit each landing to its own through walk. The return by the
  // parking court continues under the windows to the paved verge.
  const exit = (i, depth) => {
    const f = edgeFrame(school[i], school[(i + 1) % school.length]);
    const bays = schoolBays(f.length), x = bays.center(bays.n - 1);
    const at = (t, d) => f.point(x - d, 0.12 + t);
    landings.push({ at, length: depth - 0.12, width: wingOpening, files: 4 });
    return (d, t) => f.point(x - d, t);
  };
  const half = wingOpening / 2;
  const west = exit(37, 2.39);
  pave([west(half, 1.36), west(9.6, 1.36)], 2.06);
  const offset = 1.86, width = 2.24;
  const front = exit(34, offset - width / 2);

  // Splay the first flags from the square landing to a cut normal
  // to the diagonal sidewalk, keeping its original line beyond it.
  const north = exit(6, 5.08);
  const approach = edgeFrame(diagonal[0], diagonal[1]);
  const cut = 4.6, length = edgeFrame(north(half, 3.73), approach.point(cut)).length;
  landings.push({ length, width: 2.4, at(t, d) {
    const a = north(half, 3.73 - d * 1.35 / 1.2), b = approach.point(cut, d);
    return a.map((u, j) => u + (b[j] - u) * t / length);
  } });
  pave([approach.point(cut), ...diagonal.slice(1)]);
  const wing = edgeFrame(school[34], school[35]);
  const drop = path(1304466642);
  pave(drop);
  pave([wing.point(wing.length, offset), wing.point(5.8, offset), [273, -307]], width);
  pave([drop.at(-1), ...yard.slice(1, 7)]);
  pave(path(1304466643).slice(0, 4), 2);
  // The open courtyard between the classroom wings meets the walk
  // around the field, clear of the main entrance and the parking lot.
  grass.shape([[213, -353], [261, -367], [333, -398], [347, -322], [301, -317], [219, -331]]);
  walks.ribbon([[220, -350], [258, -360], [283, -366], [341.86, -369]], 2.2, false);
  walks.ribbon([[260, -360.5], [265.84, -342.43], [298.1, -350], [304.7, -316.41]], 2.15, false);

  // Residential side of the loop. Leave the court mouths open, and
  // use the same flush edge as the old walks at the tight east turn.
  grass.shape([[119, -309], [150, -318], [169, -279], [182, -265], [138, -261]]);
  grass.shape([[203, -288], [273, -308], [283, -294], [207, -273]]);
  const bend = [[111.9, -374.17], [117.74, -343.28], [125.61, -298.11], [128.3, -285.82],
    [130.18, -281.91], [133.48, -277.52], [136.97, -274.35], [140.85, -271.95],
    [146.42, -269.82], [152.8, -268.93], [159.43, -268.93], [166.3, -269.86]];
  pave([...bend, drop[0]], 1.85);
  const east = path(1304466643).slice(0, 4), northWalk = path(1304456985);
  // Follow the loop walks and the surveyed parking apron. Keep the
  // shaded strip behind the west row continuous to the turn at Olney.
  turf.shape([...bend.slice(0, 8), [154, -280], [150.52, -316.82], [148.25, -329.08],
    [141.5, -366.01], northWalk[1], northWalk[0]]);
  turf.shape([...east, ...yard.slice(1, 6).reverse(), [363, -325.7]]);
  schoolRowWalks(plan.buildings, avenues, mass, shrubs, shadows, bend, east, yard, northWalk);
  innerCourts(plan.buildings, avenues, mass, turf, shrubs, shadows);
  // Pick up the short stub opposite the classroom exit. Run it
  // across the lawn, trimming both sides to the loop's brick edge.
  const depth = walkDepth(front, bend.at(-1), drop[0], 1.85);
  const start = offset + width / 2, run = depth(0) - start;
  landings.push({ length: run, width: 3.36, files: 3, at(t, d) {
    const side = d * (1 + 0.69 * Math.max(0, 1 - t / 2.5));
    return front(side, start + t * (depth(side) - start) / run);
  } });
  curb(20588152, [[107.94, -371.27], ...loop.slice(2, 13), [265.1, -291.35]], 1);
  loopCourts(plan.buildings, roads.get(20588152), avenues, mass, turf, shrubs, shadows);
  avenueCourts(plan.buildings, roads.get(20588152), avenues, mass, shrubs, shadows, path);
  curb(20588152, [[276.9, -294.5], [307.5, -302.63]], 1);
  curb(20588152, [[319.8, -305.95], [325.1, -307.37]], 1);
  curb(20588152, [[330.62, -308.87], [349.96, -314.08]], 1);
  curb(20588152, [[356.79, -315.92], ...loop.slice(17, 20), [375.15, -327.15]], 1, false);
  banks(mass, borders, [[377.22, -335.5], ...loop.slice(22, 26)], roads.get(20588152).width, [-1, 1], false);
  pave([[373.85, -418.2], [374.15, -402.23], [382.11, -340.32], [382.2, -331.1]], 1.84);

  // Shade the classroom court and the residential greens. No trees
  // in the door branches, drop-off, ladder approaches or parking bays.
  const grove = (seed, size, sites) => sites.forEach((at, i) => {
    trees.push({ at, id: seed + i, size, spreading: true, clearance: 3.1 });
    grass.disc(...at, 1.52);
  });
  // Set the trees between the garden walk and the playing field path.
  // The two cross paths through the gables stay completely open.
  grove(-78740, 1.06, [[339.64, -402], [342.29, -386], [346.81, -358], [349.82, -339]]);
  grove(407246844, 0.97, [[156, -367], [169, -380], [185, -381], [222, -345], [235, -349],
    [250, -352], [276, -356], [297, -358], [316, -364], [333, -376], [333, -351],
    [337, -334], [317, -328], [306.3, -321.6], [268.9, -305.5], [252, -302], [234, -298]]);
  grove(407836649, 0.86, [[148, -397], [166, -394.5], [195, -400], [217, -403.6], [224, -391],
    [254, -394], [271, -380], [285, -384], [308, -388], [325, -396]]);
  grove(20588152, 0.91, [[100.5, -367.6], [113.3, -307.9], [141, -345], [144, -329], [147.3, -306.6],
    [152, -288], [142, -278], [165, -275], [192, -279.7], [211.2, -272.8], [207.8, -251.3],
    [234, -257], [259, -270], [288, -292.5], [315, -300], [337.1, -305.5], [365, -314]]);
}

// At either end of the campus the outer doors open directly onto
// the through sidewalk. Share one path between facing porches
// and continue the inner walk past both rows without a second verge.
function schoolRowWalks(buildings, { walks, downtown, landings }, mass, shrubs, shadows, bend, east, yard, olney) {
  const width = 1.36;
  const link = pts => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  // Intersect a line normal to the wall with the actual run of the
  // walk. Use its centre for the flat paving, its edge for the joints.
  const station = (f, x, path) => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const d = walkDepth(f.point, a, b, 0)(x);
      if (!(d > 0 && d < 12)) continue;
      const [u, v] = f.point(x, d);
      if ((u - a[0]) * (u - b[0]) + (v - a[1]) * (v - b[1]) <= 0) return d;
    }
  };
  // The two greens run in opposite directions. Cut the last flag
  // to the nearer edge of the through walk, even on the Olney skew.
  function porchWalk({ point, length }, cut) {
    const left = walkDepth(point, ...cut, width), right = walkDepth(point, ...cut, -width);
    const depth = t => Math.min(left(t), right(t));
    const mid = length / 2, start = 0.16, run = depth(mid) - start;
    // Fan the brick margins from the path to the full porch opening.
    const half = 0.96, flare = 1.5;
    const at = (t, d) => {
      const k = t / run, u = mid - d * (flare + (1 - flare) * k);
      return point(u, start + k * (depth(u) - start));
    };
    landings.push({ length: run, width: 2 * half, files: 2, at });
    walks.shape([point(mid - half * flare, -1.13), point(mid + half * flare, -1.13),
      at(0, -half), at(run, -half), at(run, half), at(0, half)]);
  }
  function court(north, south, outside, sidewalk, span, ends) {
    const inside = 4 - outside;
    const setback = 4.45;
    for (const cut of ends) link(cut);
    for (const [j, id] of [north, south].entries()) {
      const { ring } = buildings.find(b => b.id === id);
      const walls = ring.map((a, i) => edgeFrame(a, ring[(i + 1) % 4]));
      const f = walls[inside];
      const a = f.point(0, setback), b = f.point(f.length, setback);
      link([ends[j][1], ...(inside === 3 ? [a, b] : [b, a]), ends[j + 1][1]]);
      for (let i = 0; i < 4; i++) {
        const side = walls[i], { point, length: w } = side;
        const [x, z] = ring[i], [u, v] = ring[(i + 1) % 4];
        const yaw = Math.atan2(z - v, u - x);
        if (i % 2 === 0) {
          porchWalk(side, ends[j + (i === 0 ? 1 : 0)]);
          sillBeds(mass, shrubs, shadows, ring[i], ring[i + 1], id + i);
          const [px, pz] = point(w / 2, -0.37);
          shadows.pad(px, STREET, pz, 2.86, 1.52, yaw, 0.81, 0.46);
          continue;
        }
        const [cx, cz] = point(w / 2);
        shadows.pad(cx, STREET, cz, w, 0.16, yaw, 2.5);
        const back = i === outside ? span : width;
        const branch = x => {
          const reach = i === inside ? setback : station(side, x, sidewalk);
          walks.ribbon([point(x), point(x, reach)], 1.34, false);
          panels(downtown, [point(x, 0.21), point(x, reach - back / 2)], 1.34);
          const [u, v] = point(x, 0.16);
          shadows.pad(u, STREET, v, 1.62, 0.68, yaw, 0.81, 0.46);
        };
        const pairs = rowDoors(w), offset = w / pairs.length * 0.18;
        for (const x of pairs) {
          branch(x - offset);
          branch(x + offset);
        }
      }
    }
  }

  // Each cut runs from the loop sidewalk to the garden side. The
  // middle one takes both porches on the diagonal between the rows.
  court(407247111, 407246951, 1, bend, 1.85, [
    [[112.45, -371.26], [131.92, -374.08]],
    [[123.58, -309.1], [143.01, -311.91]],
    [[131.58, -280.06], [148.64, -282.9]],
  ]);
  link([[122.89, -372.77], edgeFrame(...olney).point(10)]);
  court(407246953, 407246926, 3, east, 2.4, [
    [[361.96, -420.42], [340.38, -418.24]],
    [[368.1, -376.07], [347.8, -373.26]],
    [[372.14, -330.14], [354.45, -327.61]],
  ]);
  link([[340.38, -418.24], yard[4]]);
  link([[347.8, -373.26], [341.07, -373.26]]);
  link([[354.45, -327.61], [348.4, -327.61]]);
}

// The east green has two pairs of rows at nearly right angles.
// Brambleton lays the flat walks around all four and already scores
// the row beside the school. Finish the other three to the same cuts.
function innerCourts(buildings, { downtown, walks, landings, trees }, mass, turf, shrubs, shadows) {
  const width = 1.35, verge = 4.6, edge = verge + width / 2;
  const rows = new Map();
  for (const id of courtRows) {
    const { ring } = buildings.find(b => b.id === id);
    const sides = ring.map((a, i) => edgeFrame(a, ring[(i + 1) % ring.length]));
    rows.set(id, sides);
    for (const [i, { point, length: w }] of sides.entries()) {
      const [x, z] = point(w / 2), [u, v] = point(0);
      const turn = Math.atan2(v - z, x - u);
      shadows.pad(x, STREET, z, w, 0.16, turn, 1.48, 0.43);
      if (id === 407247124) continue;
      if (w < 20) {
        // The last Lincoln porch has a much shorter return inside
        // the map edge. Keep the flag ends on the existing ribbon.
        const tight = id === 407247063 && i === 3;
        const reach = tight ? 0.92 : 2.18, flare = tight ? 1.08 : 2.42;
        panels(downtown, [point(-verge), point(-flare, reach), point(w + flare, reach), point(w + verge)], width);
        panels(downtown, [point(w / 2, -1.13), point(w / 2, reach - width / 2)], 1.95);
        const [a, b] = point(w / 2, -0.37);
        shadows.pad(a, STREET, b, 2.86, 1.52, turn, 0.86, 0.53);
      } else {
        panels(downtown, [point(0, verge), point(w, verge)], width);
        const pairs = rowDoors(w), offset = w / pairs.length * 0.18;
        for (const mid of pairs) for (const t of [mid - offset, mid + offset]) {
          const [a, b] = point(t, 0.16);
          shadows.pad(a, STREET, b, 1.62, 0.68, turn, 0.78, 0.42);
        }
      }
    }
  }

  // Match the two ends of each branch to the edges of the facing
  // walks. The skew increases towards Lincoln, so the two sides of
  // the last flag need slightly different lengths.
  function branch(f, t, start, opposite, destinationWidth, span = width) {
    const reach = walkDepth(f.point, ...opposite, destinationWidth);
    const length = reach(t) - start;
    landings.push({ length, width: span, files: 1, at(s, d) {
      const x = t - d;
      return f.point(x, start + s / length * (reach(x) - start));
    } });
    walks.ribbon([f.point(t, start - 0.2), f.point(t, reach(t) + 0.2)], span, false);
  }
  const west = rows.get(407247124), east = rows.get(407246967);
  const north = rows.get(407246942), south = rows.get(407247063);
  for (const [a, b, stations] of [[west[3], east[1], [22.8]], [north[0], south[2], [7.6, 26.4]]]) {
    const far = [b.point(0, verge), b.point(b.length, verge)];
    turf.shape([a.point(0, verge), a.point(a.length, verge), ...far]);
    for (const t of stations) branch(a, t, edge, far, width);
  }
  // Continue the end porches to the inside edges of the Olney
  // sidewalk and the two segments of the school-loop footway.
  for (const row of [west, east]) {
    const f = row[2];
    branch(f, f.length / 2, 2.18 + width / 2, [[412.3, -419.85], [381, -420.05]], 2.4, 1.95);
  }
  branch(north[1], north[1].length / 2, 2.18 + width / 2, [[374.15, -402.23], [382.11, -340.32]], 1.84, 1.95);
  branch(west[0], west[0].length / 2, 2.18 + width / 2,
    [north[2].point(0, verge), north[2].point(north[2].length, verge)], width, 1.95);

  // The loop walk ends short of the last porch. Turn each edge
  // through the intersection of its two tangents, widening the
  // flags from the sidewalk to the existing gable landing.
  const approach = [[382.11, -340.32], [382.2, -331.1]];
  const path = edgeFrame(...approach), end = south[1];
  const turn = (s, d) => {
    const x = end.length / 2 + d * 1.95 / 1.84;
    const a = path.point(path.length, d), b = end.point(x, 2.18 + width / 2);
    const corner = end.point(x, walkDepth(end.point, ...approach, d * 2)(x));
    const t = s / 6;
    return a.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * corner[i] + t * t * b[i]);
  };
  const arc = Array.from({ length: 13 }, (_, i) => d => turn(i / 2, d));
  walks.shape([...arc.map(at => at(-0.92)), ...arc.map(at => at(0.92)).reverse()]);
  landings.push({ length: 6, width: 1.84, files: 1, at: turn });
  sidewalkCurb(mass, arc.map(at => d => at(-0.94 - d)), 0.15);

  // Small clusters at the downpipes leave all the stoops open.
  for (const f of [west[3], east[1], north[0], south[2]]) {
    for (const t of [f.length / 3, 2 * f.length / 3]) {
      for (const side of [-1, 1]) {
        const [x, z] = f.point(t + side * 0.79, 0.77);
        const h = 0.35 + 0.092 * Math.sin(t + x);
        shrubs.add(new IcosahedronGeometry(1, 1).scale(0.61, h, 0.51), x, STREET + h * 0.62, z, t);
        shadows.disc(x, STREET, z, 0.39, 0.75, 0.52);
      }
    }
  }

  // Broad crowns shade the grass between the paths. Leave both
  // approaches to each seat clear of trunks and door branches.
  const sites = [[395.92, -405.84], [393.92, -343.32], [412.48, -346.91]];
  sites.forEach(([x, z], i) => {
    trees.push({ id: -78760 - i, at: [x, z], size: 1.13, spreading: true, clearance: 4.16 });
    const roots = r => Array.from({ length: 12 }, (_, k) => {
      const a = k * Math.PI / 6, reach = r * (k % 2 ? 0.74 : 1);
      return [x + reach * Math.cos(a), z + reach * Math.sin(a)];
    });
    mass.loft(roots(0.57), roots(0.136), 0, 0.29, FRONTAGE.bronze);
    shadows.disc(x, STREET, z, 0.33, 1.05, 0.53);
  });
  courtSeat(mass, shadows, west[3], 17.6);
  courtSeat(mass, shadows, north[0], 16.4);
}

// A slatted seat on its own concrete pad. The low curb returns
// down both sides and drops to grade before the through walk.
function courtSeat(mass, shadows, wall, t) {
  const { bronze, slate, cornice, tires } = FRONTAGE;
  const at = (x, d) => wall.point(t - x, 6.53 - d);
  const { band, rect } = face(mass, at(-1, 0), at(1, 0));
  const [x, z] = at(0, 0), [u, v] = at(1, 0);
  for (const a of [-0.34, 1]) band(a + 0.007, a + 1.333, 0, 0.021, 1.255, cornice, -0.51);
  sidewalkCurb(mass, [
    d => at(-1.34 - d, 1.1), d => at(-1.34 - d, -0.51 - d),
    d => at(1.34 + d, -0.51 - d), d => at(1.34 + d, 1.1),
  ], 0.14);
  shadows.pad(x, STREET + 0.021, z, 1.94, 0.56, Math.atan2(z - v, u - x), 0.52, 0.56);
  for (const a of [0.32, 1.68]) {
    const [p, q] = at(a - 1, 0);
    shadows.disc(p, STREET + 0.021, q, 0.12, 0.34, 0.6);
    band(a - 0.094, a + 0.094, 0.021, 0.067, 0.26, tires, -0.24);
    for (const side of [-1, 1]) {
      const leg = d => rect(a - 0.038, a + 0.038, side * d + 0.035, side * d - 0.035);
      mass.loft(leg(0.18), leg(0.11), 0.067, 0.36, slate);
    }
    band(a - 0.043, a + 0.043, 0.36, 0.414, 0.272, slate, -0.262);
    mass.loft(rect(a - 0.034, a + 0.034, -0.2, -0.26), rect(a - 0.034, a + 0.034, -0.31, -0.37),
      0.414, 0.91, slate, { cap: true });
  }
  for (let i = 0; i < 5; i++) {
    const d = 0.29 - i * 0.1;
    band(0.045, 1.955, 0.414, 0.469, d, bronze, d - 0.088);
    const y = 0.492 + i * 0.088, back = -0.206 - i * 0.02;
    band(0.045, 1.955, y, y + 0.075, back + 0.035, bronze, back - 0.026);
  }
}

const bendEnd = 0.7, curbGap = 1.02;

// At the school bend, the three court paths meet the outside curb
// on different bearings. Cut each landing square to the road at one
// end and to the existing court walk at the other. Keep the through
// walk clear of both the flared paving and the sloping curb ends.
function loopCourts(buildings, { pts, width }, { borders, walks, landings, trees }, mass, turf, shrubs, shadows) {
  const row = id => buildings.find(b => b.id === id).ring;
  const half = width / 2;
  const bank = (points, raised) => banks(mass, borders, points, width, [-1], raised);
  const start = edgeFrame(pts[2], pts[3]).point(30);
  bank([[107.94, -371.27], pts[2], start], false);
  let previous = start, next = 3;
  // The first two paths line up with porch centres. The third
  // leaves the long side walk, clear of the turn around the gable.
  for (const [id, i, fraction] of [[407247036, 3, 0.34], [407247099, 6, 0.64], [407247034, 8, 0.61]]) {
    const ring = row(id);
    const gable = edgeFrame(ring[3], ring[0]), side = edgeFrame(ring[2], ring[3]);
    const street = edgeFrame(pts[i], pts[i + 1]), t = street.length * fraction;
    bank([previous, ...pts.slice(next, i + 1), street.point(t - curbGap)], true);
    previous = street.point(t + curbGap);
    next = i + 1;
    const back = id === 407247034
      ? d => side.point(side.length - 4.2 - d, 4.6 + 0.675)
      : d => gable.point(gable.length / 2 - d, 2.18 + 0.675);
    courtLanding(walks, landings, back, street, t, half);
  }
  const finish = edgeFrame(pts[12], pts[13]).point(bendEnd);
  bank([previous, ...pts.slice(next, 13), finish], true);

  // Follow the loop right round the north corner. The road and
  // paving are laid over the grass, including at the three cuts.
  turf.shape([start, ...pts.slice(3, 13), finish, [158, -197], [102, -193],
    [55, -267], [47, -294], [101, -310]]);

  // The paths diverge at each green. Cut the brick margins against
  // both walks, splaying only the last pour on either side. Recess
  // the seat behind the long walk, off the line of the branch.
  for (const [south, north, t, seat] of [[407247021, 407247034, 19, 24], [407247034, 407247099, 12, 20],
    [407247099, 407247036, 11, 24]]) {
    const a = row(south), b = row(north);
    const along = edgeFrame(a[2], a[3]);
    const from = along.point(t, 4.6);
    const across = edgeFrame(b[0], b[1]);
    const [x, z] = across.point(0, 4.6), [u, v] = across.point(1, 4.6);
    const station = (from[0] - x) * (u - x) + (from[1] - z) * (v - z);
    const edge = 4.6 + 0.675;
    const length = edgeFrame(along.point(t, edge), across.point(station, edge)).length;
    const at = (s, d) => {
      const offset = d * (1 + 0.42 * Math.max(0, 1 - Math.min(s, length - s) / 1.25));
      const start = along.point(t - offset, edge), end = across.point(station + offset, edge);
      return start.map((p, j) => p + (end[j] - p) * s / length);
    };
    const margin = d => [0, 1.25, length - 1.25, length].map(s => at(s, d));
    walks.shape([...margin(0.675), ...margin(-0.675).reverse()]);
    landings.push({ at, length, width: 1.35, files: 1 });
    courtSeat(mass, shadows, along, seat);
  }

  for (const id of bendRows) {
    const [a, , , b] = row(id);
    sillBeds(mass, shrubs, shadows, b, a, id);
  }
  // The courtyard photograph shows broad, high crowns over the paths.
  // Stagger the trunks in the grass between the door branches.
  const grove = [[118, -221], [143, -224.5], [109, -246.7], [95, -272], [101, -211], [80, -232]];
  grove.forEach((at, i) => trees.push({
    at, id: -77810 - i, size: i % 2 ? 1.13 : 1.24, spreading: true, clearance: 4.1,
  }));
}

// A shallow bed under each double sash stops inside the porch
// cheeks. Keep the brick-bordered walk and both mitres clear.
function sillBeds(mass, shrubs, shadows, start, end, seed) {
  const { point, length } = edgeFrame(start, end);
  const mid = length / 2, yaw = Math.atan2(start[1] - end[1], end[0] - start[0]);
  const [x, z] = point(mid);
  shadows.pad(x, STREET, z, length, 0.14, yaw, 1.03, 0.46);
  for (const sign of [-1, 1]) {
    const centre = mid + sign * (mid + 1.46) / 2;
    const rim = d => {
      const half = 1.38 - d;
      return [[-half, 1 - d], [0.22 - half, 1.22 - d], [half - 0.22, 1.22 - d],
        [half, 1 - d], [half, 0.15 + d], [-half, 0.15 + d]].map(([u, v]) => point(centre + u, v));
    };
    mass.loft(rim(0), rim(0.036), 0, 0.06, FRONTAGE.bronze, { cap: true });
    shadows.patch(0, STREET, 0, 0, [[rim(0.08), 0.47], [rim(0), 0.29], [rim(-0.14), 0]], 0.063);
    for (let i = -1; i <= 1; i++) {
      const [u, v] = point(centre + i * 0.82, 0.69 + 0.08 * Math.cos(i + seed));
      const h = 0.29 + 0.08 * Math.cos(i * 2 + seed);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.52, h, 0.43), u, STREET + h * 0.69, v, yaw);
      shadows.disc(u, STREET + 0.06, v, 0.32, 0.41, 0.55);
    }
  }
}

// Flare the last pour by a fifth inside the break in the curb.
function courtLanding(walks, landings, back, street, t, half, width = 1.5) {
  const lip = d => street.point(t - d * 1.2, -half);
  const length = edgeFrame(back(0), lip(0)).length;
  const side = width / 2;
  walks.shape([back(-side), back(side), lip(side), lip(-side)]);
  landings.push({ length, width, files: width > 2 ? 2 : 1, at(u, d) {
    const a = back(d), b = lip(d);
    return a.map((x, j) => x + (b[j] - x) * u / length);
  } });
}

// Pick up the walk around the back of each row. The long paths are
// already scored up to the bends. Keep the door branches plain like
// the courtyard photograph, with a separate pour at each threshold.
function avenueCourts(buildings, { pts, width }, { downtown, borders, landings, walks, crossingBed }, mass, shrubs, shadows, path) {
  const ends = [];
  for (const id of avenueRows) {
    const { walls } = rowLayout(buildings.find(b => b.id === id));
    const [, b, c, d] = walls;
    const end = edgeFrame(c, d), x = end.length / 2;
    const { point, length: w } = end;
    ends.push(end);
    sillBeds(mass, shrubs, shadows, c, d, id);
    panels(downtown, [point(-4.6), point(-2.42, 2.18), point(w + 2.42, 2.18), point(w + 4.6)], 1.35);
    panels(downtown, [point(x, 0.2), point(x, 2.18 - 0.675)], 1.95);
    const [u, v] = point(x, -0.36);
    shadows.pad(u, STREET, v, 2.86, 1.52, Math.atan2(c[1] - d[1], d[0] - c[0]), 0.86, 0.53);

    // The easternmost row already has poured stoops on both sides.
    if (id === 407247076) continue;
    for (const [start, end] of [[b, c], [d, walls[0]]]) {
      const f = edgeFrame(start, end), pairs = rowDoors(f.length);
      const yaw = Math.atan2(start[1] - end[1], end[0] - start[0]);
      const spacing = f.length / pairs.length * 0.18;
      for (const centre of pairs) {
        for (const door of [centre - spacing, centre + spacing]) {
          const [x, z] = f.point(door, 0.16);
          shadows.pad(x, STREET, z, 1.62, 0.68, yaw, 0.78, 0.42);
          const pad = cut => [f.point(door - 1.12 + cut, 1.52 - cut), f.point(door + 1.12 - cut, 1.52 - cut),
            f.point(door + 1.12 - cut, 0.02), f.point(door - 1.12 + cut, 0.02)];
          mass.loft(pad(0), pad(0.018), 0, 0.014, FRONTAGE.precast, { cap: true });
          // Keep the short door branch in plain concrete. Cut two
          // equal pours between the stoop and the brick-edged walk.
          const joint = (t, half) => [f.point(door - half, t + 0.009), f.point(door + half, t + 0.009),
            f.point(door + half, t - 0.009), f.point(door - half, t - 0.009)];
          for (const t of [1.52, (1.52 + 4.6 - 0.675) / 2]) {
            const line = joint(t, 0.675);
            mass.loft(line, line, 0, 0.016, FRONTAGE.roofs[1], { cap: true });
          }
        }
      }
    }
  }

  // Project the porch centre onto the road. Measure both curb
  // cuts along the bank so the landing meets the road squarely.
  const landing = (end, street, first = false) => {
    const back = d => end.point(end.length / 2 - d, 2.18 + 0.675);
    const [a, b] = back(0), [x, z] = street.point(0), [u, v] = street.point(1);
    const t = first ? bendEnd + curbGap : (a - x) * (u - x) + (b - z) * (v - z);
    courtLanding(walks, landings, back, street, t, width / 2);
    return [street.point(t - curbGap), street.point(t + curbGap)];
  };
  const bank = points => banks(mass, borders, points, width, [-1]);
  let start;
  for (const [j, end] of ends.slice(0, 6).entries()) {
    const i = j < 5 ? 12 : 13;
    const [left, right] = landing(end, edgeFrame(pts[i], pts[i + 1]), j === 0);
    if (start) bank(j === 5 ? [start, pts[13], left] : [start, left]);
    start = right;
  }

  // Continue along the residential side, keeping a full break at
  // each mapped through path. The last row beyond the turn faces
  // another court, so its apron stays on the existing footway.
  const straight = edgeFrame(pts[15], pts[16]);
  const middle = edgeFrame(pts[16], pts[17]);
  const bend = edgeFrame(pts[17], pts[18]);
  const [a, b] = landing(ends[6], straight);
  const [c, d] = landing(ends[7], middle);
  const [e, f] = landing(ends[8], bend);
  const gap = 1.82;
  const [px, pz] = path(1304466646)[0];
  const [x, z] = middle.point(0), [u, v] = middle.point(1);
  const cut = (px - x) * (u - x) + (pz - z) * (v - z);
  bank([start, pts[14], a]);
  bank([b, straight.point(straight.length - gap)]);
  bank([middle.point(gap), c]);
  bank([d, middle.point(cut - gap)]);
  bank([middle.point(cut + gap), pts[17], e]);
  bank([f, pts[18], pts[19]]);

  // The mapped through walks end in the lane. Trim their round caps
  // with asphalt and turn the final flags square to the curb.
  for (const [id, t] of [[1304466647, 0], [1304466646, cut]]) {
    crossingBed.ribbon([middle.point(t - gap), middle.point(t + gap)], width, false);
    const run = edgeFrame(...path(id));
    courtLanding(walks, landings, d => run.point(7.6, -d), middle, t, width / 2, 2.4);
  }
}

// Intersect perpendiculars from a wall with the near edge of an
// oblique sidewalk. Use the same cut for each joint and its bevel.
function walkDepth(point, start, end, width) {
  const path = edgeFrame(start, end);
  const a = path.point(0, width / 2), b = path.point(path.length, width / 2);
  return t => {
    const [u, v] = point(t, 0);
    const [p, q] = point(t, 1);
    return ((a[0] - u) * (b[1] - a[1]) - (a[1] - v) * (b[0] - a[0])) /
      ((p - u) * (b[1] - a[1]) - (q - v) * (b[0] - a[0]));
  };
}

// Meet the inside edge of each walk, which runs at a slight angle
// to the hall. Splay the joints from the sill to that shared cut.
function centerApron(ring, i, start, end, width, { landings, walks }, mass, shrubs, shadows) {
  const f = edgeFrame(ring[i], ring[i + 1]);
  const entry = centerEntry(i, f.length);
  const { x, span, main } = entry;
  const depth = walkDepth(f.point, start, end, width);
  const length = depth(x) - 0.12;
  const at = (t, d) => {
    const k = t / length, u = x - d * (1 + 0.14 * k);
    return f.point(u, 0.12 + k * (depth(u) - 0.12));
  };
  landings.push({ at, width: span, length, files: main ? 4 : 2 });
  walks.shape([at(0, span / 2), at(length, span / 2), at(length, -span / 2), at(0, -span / 2)]);

  // End each bed at its own stone sill. The clipped corners leave
  // room for a flush pair of flags beneath each brick pier.
  const { band } = face(mass, ring[i], ring[i + 1]);
  let previous;
  for (const { l, r, door, j } of centerGrid(f.length, entry)) {
    if (door) {
      previous = undefined;
      continue;
    }
    if (previous !== undefined) {
      for (const d of [0.19, 0.71]) {
        band(previous + 0.012, l - 0.012, 0, 0.021, d + 0.51, FRONTAGE.precast, d);
      }
    }
    previous = r;
    campusBed(mass, shrubs, shadows, f, l, r, j + i);
  }
}

function campusBed(mass, shrubs, shadows, f, l, r, seed) {
  const [x, z] = f.point(0), [u, v] = f.point(f.length);
  const yaw = Math.atan2(z - v, u - x);
  const bed = d => [[l + d, 1.01 - d], [l + 0.21 + d, 1.22 - d],
    [r - 0.21 - d, 1.22 - d], [r - d, 1.01 - d], [r - d, 0.1 + d], [l + d, 0.1 + d]]
    .map(([u, v]) => f.point(u, v));
  mass.loft(bed(0), bed(0.027), 0, 0.084, FRONTAGE.cornice, { cap: true });
  mass.block(bed(0.108), { base: 0.084, top: 0.088, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  shadows.patch(0, STREET, 0, 0, [[bed(0.02), 0.54], [bed(-0.08), 0.25], [bed(-0.24), 0]]);
  const n = Math.round((r - l) / 0.78);
  for (let k = 0; k < n; k++) {
    const phase = k * 1.73 + seed;
    const [u, v] = f.point(l + (k + 0.5) * (r - l) / n, 0.67 + 0.092 * Math.sin(phase));
    const h = 0.255 + 0.074 * Math.cos(phase);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.51, h, 0.39), u, STREET + 0.088 + h * 0.66, v, yaw);
    shadows.disc(u, STREET + 0.088, v, 0.34, 0.29, 0.54);
  }
}

// The inner bank of the drop-off follows the rounded school drive.
// Sample the same six chords at each bend, omitting the flared mouths.
function schoolBank({ pts, width }) {
  const arc = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      arc.push(pts[i].map((c, k) => c + 0.36 * ((1 - t) ** 2 * (pts[i - 1][k] - c) +
        t ** 2 * (pts[i + 1][k] - c))));
    }
  }
  arc.push(pts.at(-1));
  return arc.slice(1, -1).map(([x, z], i) => {
    const [a, b] = arc[i], [u, v] = arc[i + 2];
    const k = (width / 2 + 0.42) / Math.hypot(u - a, v - b);
    return [x + k * (v - b), z - k * (u - a)];
  });
}

function schoolCourt(school, drop, drive, { landings, walks }, mass, shrubs, shadows) {
  const { point, length } = edgeFrame(school[30], school[31]);
  const { center, width } = schoolEntry;
  const [x, z] = point(0), [u, v] = point(1);
  // Express the sidewalk and curb as depths from the same brick wall.
  const project = ([a, b]) => [(a - x) * (u - x) + (b - z) * (v - z),
    (a - x) * (v - z) - (b - z) * (u - x)];
  const walk = drop.map(project).reverse();
  const bank = schoolBank(drive).map(project).reverse();
  const depth = (line, t, inset = 0) => {
    const i = line.findIndex(([a]) => a >= t);
    const [a, b] = line[i - 1], [c, d] = line[i];
    const slope = (d - b) / (c - a);
    return b + slope * (t - a) + inset * Math.hypot(1, slope);
  };

  // Butt the wide entrance flags to the inner brick course. A narrower
  // path follows the planting strip back to the classroom return.
  const run = depth(walk, center, -1.2) - 0.12;
  landings.push({ length: run, width, files: 5, at(t, side) {
    const a = center - side;
    return point(a, 0.12 + (depth(walk, a, -1.2) - 0.12) * t / run);
  } });
  const start = center + width / 2;
  const sideWall = edgeFrame(school[32], school[33]);
  const [gate, sill] = project(sideWall.point(schoolEntry.sideDoor, 0.1));
  const halfPath = 1.09, end = gate - halfPath;
  landings.push({ length: end - start, width: 1.94, at: (t, side) => point(start + t, 2.67 + side) });
  const branch = depth(walk, gate, -1.2) - sill;
  landings.push({ length: branch, width: 2 * halfPath, at(t, side) {
    const a = gate + side, b = depth(walk, a, -1.2);
    const [, toe] = project(sideWall.point(schoolEntry.sideDoor + side, 0.1));
    return point(a, b + (toe - b) * t / branch);
  } });
  const bed = [point(start, 1.54), point(length, 1.54), point(length, 0), point(start, 0)];
  mass.block(bed, { top: 0.026, tone: FRONTAGE.bronze, edges: false });
  for (let i = 0; i < 19; i++) {
    const t = start + 0.4 + i * (length - start - 0.8) / 18;
    const [a, b] = point(t, 0.77 + 0.12 * Math.sin(i * 2.7));
    const h = 0.21 + 0.054 * Math.sin(i * 1.76);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.49, h, 0.47), a, STREET + h * 0.58, b, i);
    shadows.disc(a, STREET, b, 0.37, 0.49, 0.55);
  }

  // The painted curb drops to grade in front of the doors. Fit the
  // approach across the verge without painting over the through walk.
  const half = 1.47;
  const lip = t => depth(bank, t);
  const back = t => depth(walk, t, 1.2);
  const reach = lip(center) - back(center);
  const ramp = (t, side) => {
    const a = center - side;
    return point(a, back(a) + t / reach * (lip(a) - back(a)));
  };
  walks.shape([ramp(0, half), ramp(reach, half), ramp(reach, -half), ramp(0, -half)]);
  landings.push({ length: reach, width: 2 * half, at: ramp });
  const cuts = [...bank.map(([t]) => t), center - half, center + half].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const l = cuts[i - 1], r = cuts[i];
    if (r - l < 0.05 || Math.abs((l + r) / 2 - center) < half) continue;
    const dropLeft = i === 1 || l === center + half;
    const dropRight = i === cuts.length - 1 || r === center - half;
    const n = Math.ceil((r - l) / 1.78);
    for (let j = 0; j < n; j++) {
      const section = (rise, inset) => {
        const a = l + (r - l) / n * (j + (dropLeft && !j ? rise * 0.44 : 0)) + 0.006;
        const b = l + (r - l) / n * (j + 1 - (dropRight && j === n - 1 ? rise * 0.44 : 0)) - 0.006;
        return [point(a, lip(a) - inset), point(b, lip(b) - inset),
          point(b, lip(b) - 0.31 + inset), point(a, lip(a) - 0.31 + inset)];
      };
      mass.loft(section(0, 0), section(0.76, 0), 0, 0.079, FRONTAGE.cornice);
      mass.loft(section(0.76, 0), section(1, 0.022), 0.079, 0.11, FRONTAGE.theatreBlock, { cap: true });
    }
  }
}

function olneyCourts(buildings, roads, path, avenues, mass, turf, pave) {
  const { walks, bars, borders, landings, crossingBed } = avenues;
  // On the west side the survey splits a diagonal crossing at the
  // centreline. Keep the paint continuous and both sills parallel to Olney.
  const [start, centre, finish] = path(1304456980);
  const westRoad = roads.get(675149190);
  const westBank = edgeFrame(centre, westRoad.pts.at(-2));
  const skew = (t, d) => westBank.point(0.71 * t + d, -t);
  const lip = westRoad.width / 2;
  paintLadder(crossingBed, bars, skew, 3.8, -lip, lip);
  for (const side of [-1, 1]) {
    const outer = side < 0 ? start : finish;
    const sill = skew(side * lip, 0);
    const { length } = edgeFrame(outer, sill);
    const at = (t, d) => {
      const [x, z] = skew(side * lip, -side * d);
      return [x + (outer[0] - sill[0]) * (1 - t / length), z + (outer[1] - sill[1]) * (1 - t / length)];
    };
    walks.shape([at(0, -1.9), at(length, -1.9), at(length, 1.9), at(0, 1.9)]);
    landings.push({ at, length, width: 3.8 });
  }
  for (const id of [1272229020, 1272229021, 1304456981, 1304456982]) pave(path(id));

  // The eastern mouth of Olney meets the boulevard obliquely. Turn
  // across the gutters at right angles between the two existing trees.
  const road = roads.get(20613447);
  const { bank, half, landing } = olneyCrossing(road);
  const across = (t, d) => bank.point(1.6 + d, half - t);
  paintLadder(crossingBed, bars, across, 3.2, 0, road.width);
  for (const side of [-1, 1]) {
    const length = side === 1 ? 4.45 : 2.35;
    const at = (t, d) => bank.point(1.6 + side * d, side * (half + length - t));
    landings.push({ at, length, width: 3.2 });
    walks.ribbon([at(0, 0), at(length, 0)], 3.2, false);
  }
  banks(mass, borders, [bank.point(3.5), ...road.pts.slice(3, 5), [64, -371.18]], road.width);
  pave([...path(1272231937).slice(0, 2), [63, -377.53]]);
  const avenue = path(1018874678);
  const corner = [landing, avenue[0]];
  const south = [avenue[0], [-5.8, -347.5], [-3.3, -351.6], [1.3, -354.7],
    [10.1, -356.5], [41.9, -362.34], [66, -366.47]];
  for (const pts of [corner, south]) {
    walks.ribbon(pts, 2.4);
    pave(pts);
  }
  walks.ribbon([south.at(-1), path(1304456983).at(-1)], 1.86);

  // Join the staggered gable walks across the lawn. The two links to
  // Saint Pauls pass between trees and meet the inside of the brick band.
  turf.shape([...south, [103.5, -373.9], [116, -301], [109, -296],
    [45, -288], ...avenue.slice(1, 4).reverse()]);
  turf.shape([corner[0], bank.point(3.5, -half), ...road.pts.slice(3, 7), [103.5, -373.9], ...south.slice().reverse()]);
  turf.shape([...path(1272229022), [-25.4, -364.9], [-24.9, -360.6], bank.point(0), ...road.pts.slice(3, 6),
    [102.44, -378.31], [97, -424], [-40, -424]]);
  const link = (a, b) => {
    walks.ribbon([a, b], 1.35);
    pave([a, b], 1.35);
  };
  const row = id => buildings.find(b => b.id === id).ring;
  const west = row(407247073), middle = row(407247039), east = row(407247014);
  const end = (ring, i) => edgeFrame(ring[i], ring[i + 1]);
  const toOlney = (ring, i, target) => {
    const f = end(ring, i);
    link(f.point(f.length / 2, 2.18), target);
  };
  toOlney(row(407246908), 0, [-15.3, -366.5]);
  toOlney(west, 2, [36.5, -361.35]);
  toOlney(middle, 2, [62.7, -365.9]);
  toOlney(east, 2, [93.2, -371.9]);
  // Carry the existing narrow side paths of the opposite rows to
  // the north walk rather than leaving their ends in the grass.
  const [, a, b] = path(1272231937);
  const north = edgeFrame(a, b);
  for (const id of [407247216, 407247192, 407247132, 407247116]) {
    const f = end(row(id), 0);
    for (const t of [-5.1, f.length + 5.1]) {
      const [x, z] = f.point(t);
      const station = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / north.length;
      link([x, z], north.point(station));
    }
  }
  let previous = [28.37, -296.53];
  for (const ring of [west, middle, east]) {
    const f = end(ring, 0);
    link(previous, f.point(f.length + 2.42, 2.18));
    previous = f.point(-2.42, 2.18);
  }
  link(end(west, 1).point(28, 4.6), [6.3, -326.5]);
}
