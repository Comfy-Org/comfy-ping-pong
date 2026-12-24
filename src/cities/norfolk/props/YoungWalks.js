import { edgeFrame } from '../landmarks/Frontage.js';
import { centerBays, schoolBays } from '../landmarks/YoungSchool.js';
import { panels, banks } from './WalkRuns.js';

// The school, its drop-off loop and the surrounding rows all have
// different bearings. Follow the surveyed paths to their shared ends.
export function youngWalks(plan, { downtown, borders, grass, brick, walks, trees, landings, crossingBed }, mass) {
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const path = id => paths.get(id);
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  const curb = (id, pts, side, raised = true) =>
    banks(mass, borders, pts, roads.get(id).width, [side], raised);
  const step = (f, x, d, width) => {
    const { point, length } = edgeFrame(f.point(x, 0.1), f.point(x, d));
    landings.push({ at: point, length, width });
  };

  // The brick walk around the gym meets the Olney and Whitaker
  // crossings. Split the curbs independently at the two diagonal drives.
  const service = roads.get(407836640).pts, drive = roads.get(20588064).pts;
  const loop = roads.get(20588152).pts;
  const yard = path(407836649), gym = path(407836641);
  grass.shape([[148, -383], [231, -398], [245, -386], [160, -354]]);
  grass.shape([[163, -376], [214, -386], [242, -370], [219, -340], [159, -332]]);
  brick.ribbon(yard.slice(-3), 4.6, false);
  brick.ribbon(path(407836651), 4.4, false);
  pave([[63, -377.53], ...path(1272231938)]);
  pave([[66, -366.47], [102.94, -373.28]], 1.86);
  pave([[113.04, -375.29], [135.29, -379.53]], 1.94);
  pave(path(1304456987));
  pave([[145.5, -384.15], yard.at(-1)]);
  pave(yard.slice(22));
  pave(path(407836650));
  pave(path(407836651));
  pave([gym[1], [216, -407.01], [223.4, -409.08], [224.11, -422.4]], 1.95);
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
  const entry = edgeFrame(school[30], school[31]);
  const hall = edgeFrame(center[16], center[17]);
  const side = edgeFrame(center[14], center[15]);
  step(entry, entry.length / 2, 5.63, 8.2);
  step(hall, hall.length / 5, 4.81, 6.2);
  step(side, 1.5 * side.length / centerBays(side.length), 4.26, 3.2);
  const exit = (i, d, width) => {
    const f = edgeFrame(school[i], school[(i + 1) % school.length]);
    const bays = schoolBays(f.length);
    step(f, bays.center(bays.n - 1), d, width);
  };
  exit(6, 2.7, 2.9);
  exit(34, 2, 3.7);
  exit(37, 3.56, 2.9);
  const wing = edgeFrame(school[34], school[35]);
  const drop = path(1304466642);
  pave(drop);
  pave([wing.point(wing.length, 1.86), wing.point(5.8, 1.86), [273, -307]], 2.24);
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
  pave([...bend, [266.36, -298.45]], 1.85);
  curb(20588152, [[107.94, -371.27], ...loop.slice(2, 13), [265.1, -291.35]], 1);
  curb(20588152, [[107.94, -371.27], ...loop.slice(2, 13), [265.1, -291.35]], -1, false);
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
  grove(407246844, 0.97, [[156, -367], [169, -380], [185, -381], [222, -345], [235, -349],
    [250, -352], [276, -356], [297, -358], [316, -364], [333, -376], [333, -351],
    [337, -334], [317, -328], [306.3, -321.6], [268.9, -305.5], [252, -302], [234, -298]]);
  grove(407836649, 0.86, [[148, -397], [166, -394.5], [195, -400], [217, -403.6], [224, -391],
    [254, -394], [271, -380], [285, -384], [308, -388], [325, -396]]);
  grove(20588152, 0.91, [[100.5, -367.6], [113.3, -307.9], [141, -345], [144, -329], [147.3, -306.6],
    [152, -288], [142, -278], [165, -275], [192, -279.7], [211.2, -272.8], [207.8, -251.3],
    [234, -257], [259, -270], [288, -292.5], [315, -300], [337.1, -305.5], [365, -314]]);
}
