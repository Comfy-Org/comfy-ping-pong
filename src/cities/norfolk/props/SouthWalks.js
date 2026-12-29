import { FRONTAGE } from '../materials.js';
import { boulevardRamps, salterWalk, westBoulevard } from './VirginiaBeachWalk.js';
import { rowDoors } from '../landmarks/YoungTerrace.js';
import { boulevardFrontage } from './BoulevardFrontage.js';
import { southCourts } from './SouthCourts.js';
import { sillStones } from './EastCorners.js';
import { southCorners } from './SouthCorners.js';
import { banks, panels } from './WalkRuns.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { rowPlan, southRows } from '../landmarks/SouthEdge.js';
import { boulevardRows } from '../landmarks/SouthRows.js';

// Keep the courts green up to the brickwork. At the far edge of the
// extract stop the lawn and the footpath together, inside the map.
function courts(buildings, grass, walks, downtown) {
  const ends = new Map();
  const salterEnds = {};
  for (const b of buildings) {
    if (!southRows.has(b.id)) continue;
    const ring = rowPlan(b.ring);
    const entry = [];
    for (const i of [1, 3]) {
      const { point, length } = edgeFrame(ring[i], ring[(i + 1) % 4]);
      let a = -4.5, z = length + 4.5;
      const inside = t => [0, 8].every(d => Math.hypot(...point(t, d)) < 619);
      while (a < z && !inside(a)) a += 0.5;
      while (z > a && !inside(z)) z -= 0.5;
      if (z - a < 2) continue;
      grass.shape([point(a), point(z), point(z, 8), point(a, 8)]);
      // At the survey rim the narrower walk can reach one more door
      // than the full lawn. Check its outer edge independently.
      let start = -3, end = length + 3;
      while (start < end && Math.hypot(...point(start, 5.1)) > 619) start += 0.5;
      while (end > start && Math.hypot(...point(end, 5.1)) > 619) end -= 0.5;
      const front = i === 1 ? start : end;
      if (front < 0 || front > length) entry.push(point(front, 4.3));
      if (end - start < 4) continue;
      const run = [point(start, 4.3), point(end, 4.3)];
      walks.ribbon(run, 1.45, false);
      // The two garden walks end opposite each other west of Salter.
      if (i === 3 && b.id === 407246944) salterEnds.west = { end: run[0], corner: point(0), lawn: point(a, 8) };
      if (i === 3 && b.id === 407247434) salterEnds.east = { end: run[1], corner: point(length), lawn: point(z, 8) };
      // On the boulevard side, bridge the last strip of lawn from
      // each court to the scored flags. Tuck the end under the brick
      // edging, short of the gutter. The first lawn narrows at Salter.
      if (boulevardRows.includes(b.id)) {
        const sign = i === 1 ? 1 : -1;
        const toe = i === 1 ? end : start;
        const reach = b.id === boulevardRows[0] && i === 1 ? 1.87 : 2.52;
        panels(downtown, [point(toe, 4.3), point(toe + sign * reach, 4.3)], 1.45);
      }
      for (const t of rowDoors(length)) {
        if (t <= start + 1 || t >= end - 1) continue;
        walks.ribbon([point(t, 0.03), point(t, 4.3)], 1.4, false);
        walks.shape([point(t - 1.52), point(t + 1.52), point(t + 1.52, 1.54), point(t - 1.52, 1.54)]);
      }
    }
    if (entry.length === 2) ends.set(b.id, entry);
  }

  // Connect each pair of side walks on the open side of the courts.
  // At the central access lane, turn out to the crossing on Whitaker.
  function link(ids, landing) {
    const pts = ids.flatMap(id => ends.get(id) ?? []);
    if (landing) pts.push(landing);
    if (pts.length > 1) walks.ribbon(pts, 1.54);
  }
  link([407246928, 407247150, 407247006, 407247145]);
  link([407246969, 407247095, 407247134, 407247012], [121.43, -470.92]);
  link(boulevardRows, [122, -572]);
  link([407246949, 407247041, 407247131, 407247194], [223.26, -558.25]);
  link([407247165, 407247078, 407247126, 407247181, 407247113, 407247082, 407247157]);
  link([407247154], [413.42, -434.64]);
  grass.shape([[-137, -469], [-76, -511], [-17, -451], [-48, -397], [-89, -426]]);
  grass.shape([[-9, -434], [9, -376], [123, -394], [118, -457], [69, -452], [14, -441]]);
  grass.shape([[1, -453], [-1, -522], [105, -536], [121, -469]]);
  grass.shape([[131, -469], [121, -537], [287, -539], [340, -480], [338, -473]]);
  grass.shape([[2, -572], [103, -598], [115, -553], [12, -537]]);
  return salterEnds;
}

// The two carriageways meet at a sharp angle. A full asphalt ribbon
// on the diagonal would paint over the tip of the pedestrian island.
function llewellyn(mass, cross, fork, island, { borders, crossingBed, landings }) {
  const { point: at } = edgeFrame(cross[1], cross[2]);
  const [a, b] = island.pts, half = island.width / 2;
  const { point, length } = edgeFrame(a, b);
  const nose = [at(5.88, -1.85), at(6.41, -2.45), at(7.6, -2.45), at(8.12, -1.85)];
  const turn = edgeFrame(fork.pts[1], fork.pts[2]), kerb = fork.width / 2;
  crossingBed.ribbon(fork.pts.slice(0, 2), fork.width, false);
  crossingBed.disc(...fork.pts[1], kerb);
  crossingBed.shape([turn.point(0, -kerb), turn.point(turn.length, -kerb),
    turn.point(turn.length, kerb), nose[0], at(5.88, 1.62), turn.point(0, kerb)]);
  crossingBed.shape([point(0, -half), point(length, -half), point(length, half),
    at(8.12, 1.66), ...nose.slice().reverse(), point(0, half)]);
  crossingBed.ribbon([b, [-537, -302.34]], island.width, false);
  // Close the wedge between the dropped kerbs with a chamfered cap.
  const cap = [at(5.88, -1.6), ...nose, at(8.12, -1.6)];
  mass.block(cap.reverse(), { top: 0.055, tone: FRONTAGE.cornice, roof: FRONTAGE.precast, edges: false });
  banks(mass, borders, nose, 0, [1]);
  banks(mass, borders, [at(6.26, 1.67), at(8.02, 1.67)], 0, [1]);

  // Leave the full painted width open. Face the warning strips away
  // from the centre joint and keep the stone surrounds off the bars.
  const plates = [];
  const centre = at(7);
  for (const end of [at(5.83), at(8.15)]) {
    const ramp = edgeFrame(centre, end);
    landings.push({ at: ramp.point, length: ramp.length, width: 3.2 });
    plates.push([...ramp.point(0.56), Math.atan2(end[0] - centre[0], end[1] - centre[1])]);
  }
  return plates;
}

export function southWalks(plan, { downtown, borders, landings, trees, walks, brick, grass, crossingBed }, mass, shrubs, shadows, clay, drains) {
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const path = id => paths.get(id);
  const road = id => roads.get(id).pts;
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  const landing = (start, lip, width = 3.2) => {
    const { point, length } = edgeFrame(start, lip);
    landings.push({ at: point, length, width });
  };
  // Keep a flat stone course where the mapped walk meets the gutter.
  // Only raise banks that clear the full walk and all crossing ramps.
  const curb = (id, pts, side, raised = true) =>
    banks(mass, borders, pts, roads.get(id).width, [side], raised);
  const apron = (id, pts, depth) => brick.ribbon(pts, roads.get(id).width + 2 * depth, false);
  const drive = (id, pts) => crossingBed.ribbon(pts, roads.get(id).width, false);
  const salterEnds = courts(plan.buildings, grass, walks, downtown);

  const west = road(20607676);
  westBoulevard(roads, path, { downtown, brick, grass, borders, landings, crossingBed, drains, shadows, shrubs }, mass);
  drive(20607676, west.slice(1, 10));
  boulevardFrontage(roads.get(20607676), roads.get(649171767), plan.buildings.find(b => b.id === 407402956),
    { mass, shrubs, trees, shadows, borders, clay, grass, crossingBed, drains });

  // Llewellyn fork. The mapped walk grazes the wider carriageway.
  // Pull the panels behind the gutter and turn back at the zebra.
  const fork = road(1107313689), island = roads.get(690905428);
  brick.shape([[-552, -279], fork[0], fork[1], [-516, -286], [-552, -272]]);
  grass.shape([[-544, -286], [-543, -297], island.pts[1], [-522, -301], fork[1]]);
  grass.shape([[-554, -274], [-531, -283], [-519, -288], [-512, -276], [-554, -255]]);
  pave([[-552, -274.9], [-541.2, -278.6], [-529, -284.15], [-519.1, -288.6]]);
  landing([-519.1, -288.6], [-520.2, -289.85]);
  curb(1107313689, [fork[0], [-522, -295.47]], -1, false);
  curb(1107313689, [fork[0], [-527, -293.17]], 1);
  curb(690905428, [[-531, -305.2], [-545, -298.53]], 1);
  curb(690905428, [[-531, -305.2], [-537, -302.34]], -1, false);
  // Restore the asphalt under the split crossing at the fork.
  const forkPlates = llewellyn(mass, path(1304305175), roads.get(1107313689), island,
    { borders, crossingBed, landings });

  // Short Llewellyn return above the crossing and the two existing
  // apartment frontages at Grace. Follow the paths around the courts.
  pave([[-519.1, -331.87], ...path(1304306977).slice(2)]);
  curb(1079398005, [[-524.9, -320.8], [-526.18, -323.55]], 1);
  grass.shape([[-522, -331], [-518, -326], [-510.7, -324], [-511, -333], [-518, -338]]);
  const flats = path(400665801), duke = path(400661300);
  apron(20609649, road(20609649).slice(2, 8), 5.46);
  pave([...path(400665800).slice(0, 3).reverse(), flats[1], [-535.62, -115.04], [-554.46, -153.53], [-571.98, -189.8]]);
  pave([...duke.slice(3, 5), [-495.02, -121.12]]);
  pave([[-488.62, -124.42], [-477.86, -130.37]]);
  pave([[-471.87, -133.65], [-456.74, -141.52]]);
  curb(20609649, [[-514.24, -117.24], [-529.9, -108.99]], 1);
  // The near bank at the grille is split around its apron in SouthCourts.
  curb(20609649, [[-497.53, -126.02], [-529.9, -108.99]], -1);
  curb(120335190, [[-546.05, -115.39], ...road(120335190).slice(2, 5)], -1, false);
  drive(120335190, road(120335190).slice(1, 5));
  for (const id of [400661306, 400661307]) drive(id, road(id).slice(0, 3));

  // The boulevard splits into two carriageways. Resolve the service
  // crossings separately so the paving stops on either side of each.
  const split = path(1303746786), loop = path(1303746792);
  apron(20599914, [road(20599914)[1], ...road(1217201562)], 4.6);
  apron(47972534, road(47972534), 5.3);
  apron(690905438, [[-290, -504.7], ...road(1064295009).slice(1), ...road(690905438).slice(1)], 4.3);
  pave([[-309.05, -482.13], [-303.36, -487.42]], 1.78);
  const shopWalk = [[-263.4, -502.4], [-249.1, -505.84]];
  pave([[-298.73, -491.22], [-290.08, -497.02], [-280.7, -499.8], ...shopWalk,
    [-231.7, -510.62], split[8], [-207.22, -492.28]]);
  pave([[-282.6, -538.15], [-292.67, -529.65]]);
  pave([[-297.45, -525.42], loop[2]]);
  // Follow the loop behind the slip lane. Keep the tip of the
  // triangular verge open for the two diagonal crossing approaches.
  const corner = path(1303746795), turn = path(1303746797);
  brick.ribbon([[-282.6, -538.15], loop[1], loop[2]], 6.2, false);
  grass.shape([[-286, -519], [-266, -538], [-255, -539], [-250, -532], [-270, -526]]);
  brick.ribbon(corner, 6.4, false);
  brick.ribbon(turn.slice(0, 4), 6.4, false);
  const rampWalk = [[-255.95, -546.64], [-258.44, -546], [-259, -543.55],
    [-263.1, -537.8], [-275.3, -526.12], [-274.6, -523.72]];
  brick.ribbon(rampWalk, 4.8, false);
  pave([corner[0], ...rampWalk, [-267, -526.1], corner[0]]);
  pave([turn[3], turn[2], [-228.4, -551.14], [-225.6, -547.16], [-222.89, -543.29]]);
  banks(mass, borders, [[-318.73, -484.7], [-309.68, -493.23]], roads.get(20599914).width, [-1, 1], false);
  curb(47972534, [[-246.2, -525.47], road(47972534)[3], [-280.94, -516.11]], -1);
  curb(1064295009, [[-285.52, -505.25], road(1064295009)[1], [-267.3, -508.64]], -1, false);
  curb(1217201562, [[-304.06, -498.14], [-297.12, -503.28]], -1, false);
  curb(47972534, [[-245.1, -525.74], road(47972534)[3], [-280.94, -516.11]], 1);
  curb(1064295009, [[-288.9, -504.85], [-285.52, -505.25]], -1);
  curb(690905438, [[-262, -510.03], [-237.82, -516.32]], -1);
  drive(1456900071, road(1456900071).slice(0, 3));
  drive(398987465, [[-303, -537.23], ...road(398987465).slice(1)]);

  // Salter and the long Virginia Beach frontages. Keep the far ends
  // inside the retained map even where the highway continues beyond it.
  const east = road(20599949), divided = road(36816453);
  apron(1057880852, road(1057880852), 5.4);
  apron(36816453, divided.slice(1), 5.5);
  apron(20599949, [east[0], east[1]], 5.4);
  apron(20599949, [east[2], [88, -602.39]], 5.4);
  brick.shape([[85, -611], [101, -611], [112, -599.4], [90, -593]]);
  apron(47972535, [[59, -607.68], road(47972535).at(-1)], 5.4);
  const refuge = path(1303748459);
  grass.shape([refuge[1], refuge[0], [-190.79, -511.31]]);
  landing([-199.32, -519.51], [-192.48, -521.2], 2.4);
  curb(690929312, [[-202, -525.48], [-192, -528.02]], -1, false);
  pave([[-222.89, -543.29], [-179.2, -554.75], path(1303756586)[1]]);
  pave(path(1303748461));
  curb(1057880852, [road(1057880852)[0], [-219.2, -533.35]], -1, false);
  curb(20599949, [[-171.44, -533.23], [-111, -548.88]], -1);
  curb(20599949, [[73, -598.22], east[3]], -1);
  curb(47972535, [[63, -608.75], [-7, -590.01]], -1);

  // Both edges of the median drop before the Salter crossing.
  // Resume the stone on the far side, short of the next turn lane.
  banks(mass, borders, [[-27.16, -584.54], [-173, -545.66]], roads.get(36816453).width);
  curb(20599949, [[-171.44, -533.23], [-25.11, -571.1]], 1);
  curb(20599949, [[-6, -576.28], [101, -606]], 1);
  curb(47972535, [[84, -614.38], [-9, -589.48]], 1);
  const salter = path(1304464019);
  pave([salter[0], [-18.36, -562.32], [-16.8, -557.77], salter[3]]);
  pave(path(1303756591).slice(0, 3));
  pave(path(1304464032));
  brick.ribbon([salter[0], salter[3]], 5.6, false);
  brick.ribbon(path(1304464032), 5.3, false);
  const approach = [...road(20611325).slice(2, 4), [-12.05, -564.4]];
  curb(20611325, approach, 1, false);
  curb(36816452, [[-16.92, -598.74], road(36816452)[2]], 1);
  drive(20611325, approach);

  // The central spine serves both ranks of brick rows and the
  // community hall. Match the lowered ends to the Whitaker crossings.
  const court = path(1304464015);
  pave([...path(1304464020).slice(0, 2), [10.38, -524.32], [98.99, -537.52], [104, -537.69], ...path(1304464024).slice(2), ...path(1304456996).slice(0, 2).reverse()]);
  pave([[8.85, -536.25], path(1304464022)[1], ...path(1304464023).slice(1, 4), [215.28, -549.83], [219.74, -552.1], [223.26, -558.25], [221.06, -577.74]]);
  pave([[131.93, -472.48], [122.24, -533.12], court[2], court[3], [133.14, -539.25], court[5], [227, -539.05], court[6], [286, -542.43]]);
  curb(670454622, [[108.1, -544.49], road(670454622)[1], road(670454622)[2]], 1, false);
  curb(20613035, [[157.42, -545.08], [125.54, -545.39]], -1);
  curb(20613035, [[222.74, -544.45], [157.42, -545.08]], -1, false);
  for (const side of [-1, 1]) {
    curb(20612226, [[125.93, -475.28], [117.47, -528.85]], side, false);
    curb(1276388033, [road(1276388033)[2], [129.46, -452.45]], side, false);
  }
  drive(670454622, road(670454622).slice(0, 3));
  drive(20612226, road(20612226).slice(1, 3));
  pave(path(1304456994));
  pave(path(407836641));
  grass.shape([[143, -394], [146, -435], [169, -458], [217, -460], [227, -405]]);
  brick.shape([[140, -393], [146, -389], [220, -401], [224, -416], [156, -407]]);
  southCorners(plan, { trees, grass, brick, roads, path, pave, curb, drive });
  southCourts(plan, { mass, shrubs, shadows, pave, brick, grass, borders, landings, shopWalk });
  const refugePlates = salterWalk(roads, path, {
    downtown, grass, brick, borders, landings, clay, crossingBed, drains, shadows, salterEnds, walks,
  }, mass);
  const plates = [...forkPlates, ...refugePlates, ...boulevardRamps({ landings })];
  sillStones(mass, plates);
  return plates;
}
