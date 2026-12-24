import { banks, panels } from './WalkRuns.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { rowPlan, southRows } from '../landmarks/SouthEdge.js';

// Keep the courts green up to the brickwork. At the far edge of the
// extract stop the lawn and the footpath together, inside the map.
function courts(buildings, grass, walks) {
  const ends = new Map();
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
      const start = Math.max(a, -3), end = Math.min(z, length + 3);
      const front = i === 1 ? start : end;
      if (front < 0 || front > length) entry.push(point(front, 4.3));
      if (end - start < 4) continue;
      walks.ribbon([point(start, 4.3), point(end, 4.3)], 1.45, false);
      const n = Math.round(length / 13.7);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) * length / n;
        if (t > start + 1 && t < end - 1) walks.ribbon([point(t, 0.03), point(t, 4.3)], 1.4, false);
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
  link([407246884, 407246864, 407247416, 407246889], [122, -572]);
  link([407246949, 407247041, 407247131, 407247194], [223.26, -558.25]);
  link([407247165, 407247078, 407247126, 407247181, 407247113, 407247082, 407247157]);
  link([407247154, 407247163], [413.42, -434.64]);
  grass.shape([[-137, -469], [-76, -511], [-17, -451], [-48, -397], [-89, -426]]);
  grass.shape([[1, -453], [-1, -522], [105, -536], [121, -469]]);
  grass.shape([[131, -469], [121, -537], [287, -539], [340, -480], [338, -473]]);
  grass.shape([[2, -572], [103, -598], [115, -553], [12, -537]]);
}

export function southWalks(plan, { downtown, borders, walks, brick, grass, crossingBed }, mass) {
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const path = id => paths.get(id);
  const road = id => roads.get(id).pts;
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  // Keep a flat stone course where the mapped walk meets the gutter.
  // Only raise banks that clear the full walk and all crossing ramps.
  const curb = (id, pts, side, raised = true) =>
    banks(mass, borders, pts, roads.get(id).width, [side], raised);
  const apron = (id, pts, depth) => brick.ribbon(pts, roads.get(id).width + 2 * depth, false);
  const drive = (id, pts) => crossingBed.ribbon(pts, roads.get(id).width, false);
  courts(plan.buildings, grass, walks);

  // West Virginia Beach Boulevard. The opposite banks break at
  // different parking entries. Leave the intersection ladders flush.
  const west = road(20607676);
  apron(20607676, west.slice(1, 10), 5.7);
  pave([[-341.12, -475.58], [-414.88, -403.73]]);
  pave([[-419.22, -399.58], [-455.96, -363.62], [-467.49, -351.59]]);
  pave([[-471.26, -347.94], [-480.69, -339.03], [-488.67, -331.79],
    ...path(330108666).slice(0, 3).reverse()]);
  pave([[-329.26, -461.91], [-361.41, -430.54]]);
  pave([[-365.86, -426.28], [-377.14, -415.23]]);
  pave([[-382.53, -411.06], [-441.12, -353.94]], 1.62);
  pave([[-445.75, -347.56], [-456.65, -336.85]]);
  pave([[-464.71, -329.42], [-481.25, -314.29]]);
  pave([[-486.8, -309.84], path(1272226390)[8]]);
  curb(20607676, [[-337, -466.94], west[2], west[3], [-407.3, -398.52]], -1, false);
  curb(20607676, [[-412.62, -393.32], west[5], [-460.54, -345.75]], -1, false);
  curb(20607676, [[-465.51, -340.84], west[7], west[8], [-503.6, -311.18]], -1, false);
  curb(20607676, [[-337, -466.94], [-368, -436.7]], 1, false);
  curb(20607676, [[-372.22, -432.6], [-383.97, -421.2]], 1, false);
  curb(20607676, [[-388.28, -417.02], west[4], [-446.83, -359.91]], 1, false);
  curb(20607676, [[-492.03, -318.03], [-503.6, -311.18]], 1);
  drive(20607676, west.slice(1, 10));
  drive(20589853, road(20589853).slice(-3));
  drive(753861668, road(753861668).slice(0, 3));
  drive(649171767, road(649171767).slice(0, 3));
  drive(927060639, road(927060639).slice(-3));
  drive(753861669, road(753861669).slice(-3));
  drive(649171763, road(649171763).slice(-3));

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
  curb(20609649, [[-460.2, -145.96], [-473.82, -138.84]], -1);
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
  pave([[-298.73, -491.22], [-290.08, -497.02], [-280.7, -499.8], [-263.4, -502.4], [-249.1, -505.84], [-231.7, -510.62], split[8], [-207.22, -492.28]]);
  pave([[-282.6, -538.15], [-292.67, -529.65]]);
  pave([[-297.45, -525.42], loop[2]]);
  curb(20599914, [[-318.73, -484.7], [-309.68, -493.23]], -1, false);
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
  pave([[-222.89, -543.29], [-179.2, -554.75], path(1303756586)[1]]);
  pave([...path(1303748461), ...path(1303756590).slice(0, 2).reverse()]);
  pave([...path(1303756588).slice(0, 2), [26, -606.66], [50, -612.91]], 1.92);
  pave([[-3.43, -571.29], [24, -579.02], path(1304456993)[1], ...path(1304464028).slice(1, 3)]);
  curb(1057880852, [road(1057880852)[0], [-219.2, -533.35]], -1, false);
  curb(36816453, [[-27.16, -584.54], [-173, -545.66]], -1);
  curb(20599949, [[-171.44, -533.23], [-111, -548.88]], -1);
  curb(20599949, [[-111, -548.88], [-25.11, -571.1]], -1, false);
  curb(20599949, [[-4, -576.84], [73, -598.22]], -1, false);
  curb(20599949, [[73, -598.22], [89, -602.66]], -1);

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
}
