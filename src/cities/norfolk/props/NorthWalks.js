import { edgeFrame } from '../landmarks/Frontage.js';
import { northCorners, shopWalk } from './NorthCorners.js';
import { banks, panels } from './WalkRuns.js';

// Each service crossing needs its own driveway for the gutter cuts.
export const northDrives = new Map([
  [1216906647, 834863888], [1493526850, 20593408], // deck entrances
  [1216905202, 1057592543], [1216905205, 1057592543], // churchyard
]);
export const northCrossings = [
  1492978530, 1492978532, 1492978533, // College Place at Boush
  392769211, 1492978538, 1492978540, 1492978541, 1492978543, // west end of the shop row
  1492977167, 1492977168, 1492977166, 613609609, 1492977165, // arts block and theatre
  1216905209, ...northDrives.keys(),
];

// The downtown slab batch keeps the concrete flush. Only the short
// runs of kerbstones rise above grade, dropping at every open end.
export function northWalks(plan, { downtown, borders, brick, grass, crossingBed, trees, landings }, mass, clay) {
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const path = id => paths.get(id);
  const road = id => plan.roads.find(r => r.id === id);
  // Pair the flags on the long street walks. Keep the short returns,
  // narrow garden paths and the old pours beyond the survey unchanged.
  const pave = (points, width = 2.4) => {
    const start = downtown.length;
    panels(downtown, points, width);
    for (let i = start; i < downtown.length; i++) {
      const run = downtown[i];
      if (width < 2.2 || run.length < 6) continue;
      if ([0, run.length].every(t => Math.hypot(...run.at(t, 0)) + run.half < 620)) run.promenade = true;
    }
  };
  const shop = (points, width) => shopWalk(clay, borders, mass, points, width);
  const curb = (r, points, side) => banks(mass, borders, points, r.width, side ? [side] : undefined);
  const apron = (r, points, depth) => brick.ribbon(points, r.width + 2 * depth, false);
  // Keep the original asphalt visible across the through walks.
  const drive = (r, points = r.pts) => crossingBed.ribbon(points, r.width, false);

  // West Tazewell. Carry the return from Duke to the paired crossings,
  // leaving the drive through the middle of the block at street level.
  const court = road(605622385), c = court.pts;
  apron(court, [[-395.5, 519.7], ...c.slice(1, 7)], 5);
  curb(court, [[-395.5, 519.7], ...c.slice(1, 6), [-320.5, 517.88]], -1);
  curb(court, [[-395.5, 519.7], c[1], c[2], [-372, 518.45]], 1);
  curb(court, [[-365.5, 518.32], c[4], c[5], [-320.5, 517.88]], 1);
  const lane = path(1324819960);
  pave([lane[3], [-371.23, 512.44]]);
  pave([[-366.32, 512.43], lane[1], lane[0]]);
  pave(path(1324819959).slice(3));
  const courtDrive = road(1492978542);
  drive(courtDrive, courtDrive.pts.slice(0, 3));

  // Close the gaps in the mapped walks between the garage and shops.
  // The last row has a particularly shallow sill.
  const west = road(605622386), w = west.pts;
  const start = [-289.07, 519.39], stop = [-183, 519.94];
  apron(west, [start, w[2], w[3], stop], 5.8);
  curb(west, [start, w[2], w[3], stop], 1);
  curb(west, [start, w[2], [-218.1, 519.85]], -1);
  curb(west, [[-211.9, 519.87], stop], -1);
  pave([...path(1492978539), [-218, 514.62], [-212, 515.25], [-183, 515.29]]);
  pave([path(408624567).at(-1), [-259.2, 523.67]]);
  shop([[-259.2, 523.67], [-217.46, 523.79]], 1.82);
  shop([[-212.62, 523.39], [-183, 523.48]], 1.14);
  grass.shape([[-287.8, 526], [-259, 526], [-259, 543], [-287.8, 543]]);

  const east = road(20601621), e = east.pts;
  const row = [[-151.5, 525.64], e[2], [-93.2, 522.97]];
  apron(east, row, 4.86);
  curb(east, row, 1);
  curb(east, [[-137.5, 525], ...row.slice(1)], -1);
  const arts = path(1492977164);
  pave([[-151.5, 520.62], ...arts.slice(1)]);
  // The straight OSM link clips the gutter at the west end.
  shop([[-151.5, 530.28], [-124, 529.46], path(1217203291)[1]]);
  crossingBed.ribbon(row, east.width, false);

  // Cumberland. Pick up the brick and concrete at the last garden
  // return, then turn both walks along the deck and parking court.
  const bend = road(403879018), b = bend.pts;
  const turn = [[273.92, 428.55], ...b.slice(7)];
  apron(bend, turn, 5.6);
  curb(bend, [[273.27, 429.96], ...b.slice(7)], -1);
  curb(bend, [[276.83, 422.15], ...b.slice(7)], 1);
  pave([[264.15, 428.63], [264.19, 435.1], [261.1, 443.17], [259.64, 449.12],
    [258.7, 456.14], [258.29, 461.1], [258.46, 509.6], path(1216905209).at(-1)]);
  pave([[281.86, 425.58], [276, 438.56], [273.9, 443.97], [272.42, 448.32],
    [271.35, 452.67], [270.48, 461.37], [270.57, 508.8], [270.93, 513.6], path(1216905206)[1]]);
  grass.shape([[284.7, 428.1], [289.2, 431], [281.04, 442.65], [277.76, 456.67],
    [280.91, 512.1], [273.1, 512.1], [273.08, 461.57], [275.8, 446.12]]);
  const fork = road(1180780303), link = road(1180780302);
  curb(fork, [[264.44, 515.7], fork.pts[1]], -1);
  curb(link, [[265.63, 515.7], link.pts[4], [268.66, 522.72]], 1);
  brick.shape([[255.11, 509], [276.61, 509], [287, 519.3], [303.34, 518.05],
    [305.67, 549.02], [288.4, 541.3], [257.4, 537]]);
  const spur = path(1216905206);
  pave([spur[0], spur[1], [272.97, 524.62]]);
  pave(path(1216905203));
  pave(path(1216905204));

  // City Hall Avenue, outer banks only. Follow the successive lane
  // widths on the garage side and leave gaps for the two crossings.
  const returnRoad = road(1057592544);
  // Only the building side has a mapped walk beyond the Bank crossing.
  brick.shape([...returnRoad.pts.slice(0, 10), [-64.3, 630.86], [-49.38, 619.77],
    [-17.32, 608.33], [17.11, 596.34], [27.45, 592.82]]);
  curb(returnRoad, [[13.74, 615.8], ...returnRoad.pts.slice(2, 10)], -1);
  pave(path(1324826528));
  const wide = road(1063612564), slip = road(1063612563), narrow = road(1554541775);
  const deck = road(1063612562), d = deck.pts;
  const frontage = [[293, 548.25], ...d.slice(1), narrow.pts[1], ...slip.pts, ...wide.pts.slice(1)];
  brick.ribbon(frontage, 28, false);
  curb(wide, [wide.pts[0], wide.pts[1], wide.pts[2], [35.2, 607.14]], -1);
  curb(slip, [slip.pts[0], slip.pts[1], [77.22, 590.94]], -1);
  curb(narrow, [[148.91, 566.56], [137.53, 570.46]], -1);
  curb(narrow, [[132.49, 572.18], [100.46, 583.03]], -1);
  curb(deck, [[279.92, 547.46], ...d.slice(1, 11), [156.65, 563.98]], -1);
  pave([...path(1493526845).slice(0, 3), [25.71, 595.94]]);
  const garage = path(392769170);
  pave([[30.06, 594.51], garage[1], [116, 565.57], [131.6, 561.83],
    [139.37, 558.67], path(1216906646)[1]]);
  pave([...path(1216906648), path(1216906649)[1], ...path(1216906650).slice(1)]);
  drive(road(834863889));
  grass.shape([[42, 592.81], [54.67, 588.63], [125.2, 564.6], [126.11, 568.92],
    [98.16, 578.99], [74.52, 585.92], [58.17, 589.6], [42.6, 595.14]]);
  grass.shape([[157, 553.1], [171.37, 548.99], [207.57, 544.36], [230, 542.36],
    [230, 543.12], [205.92, 546.02], [177.2, 552.9], [158.77, 558.77]]);

  // The memorial steps and the avenue share a narrow margin. Ease
  // the path away from the asphalt before the projecting stone base.
  const memorial = road(47972859), m = memorial.pts, courtSt = road(1070288656);
  const hotel = road(1063536192), h = hotel.pts;
  brick.ribbon([...m.slice(1), ...courtSt.pts.slice(1), ...h.slice(1)], 21, false);
  curb(memorial, [[38.42, 623.17], m[1]], -1);
  // The walk pinches against the granite base. Set the stone flush
  // here to keep the full width and pick up the raised edge beyond.
  const pinch = [80.73, 606.86];
  banks(mass, borders, [m[1], m[2], pinch], memorial.width, [-1], false);
  curb(memorial, [pinch, m[3], m[4], [102.76, 598.47]], -1);
  curb(memorial, [[108.58, 596.42], m[6]], -1);
  curb(courtSt, [m[6], courtSt.pts[1], [133.25, 587.78]], -1);
  curb(courtSt, [[144.27, 583.93], courtSt.pts[4], [173.24, 572.79]], -1);
  const museum = path(611704393);
  pave([museum[3], [55.83, 622.62], [76.06, 614.19], [105.04, 603.65]]);
  pave([[109.49, 602.09], museum[0]]);
  drive(road(1216908588));

  // Bank Street to the memorial. Continue the existing brick walk up
  // to the steps and align the central flags with the portico doors.
  const hall = plan.buildings.find(b => b.id === 407402659).ring;
  const { point, length } = edgeFrame(hall[3], hall[4]);
  const middle = length / 2;
  const apronEnd = point(middle, 13.8);
  const [bank, ramp] = path(611704396);
  brick.shape([[22.96, 636.21], [15.85, 618.89], [30.7, 609.01], m[0], m[1],
    [66.7, 618.54],
    [78.49, 616.07], hall[4], hall[3], [74.33, 639.45], [61.04, 637.31], [45.6, 630.83]]);
  grass.shape([[20.64, 619.48], [25.84, 617.3], [29.18, 625.81],
    [32.01, 629.47], [24.98, 631.16]]);
  pave([ramp, bank, [35.66, 631.55], museum[3]]);
  pave([museum[3], [56.16, 626.64], point(middle, 15.8), point(middle, 13.72)], 3.2);
  const axis = edgeFrame(apronEnd, point(middle, 0.04));
  landings.push({ at: axis.point, length: axis.length, width: 5.2 });
  pave([point(21.34, 11.64), point(middle + 2.55, 11.64)], 2.55);
  for (const x of [3.32, length - 3.32]) {
    grass.shape([point(x - 2.65, 2.3), point(x + 2.65, 2.3), point(x + 2.65, 8.1),
      point(x + 1.48, 9.27), point(x - 1.48, 9.27), point(x - 2.65, 8.1)]);
  }

  // The grass strip sits between the two carriageways. Stop the
  // raised edges before the staggered crossing refuge at Court.
  const median = [[39.9, 615.74], [64, 606.35], [78, 600.41], [95, 594.1], [105, 589.57], [128, 581.61]];
  grass.ribbon(median, 3.78, false);
  curb(memorial, [[38.96, 622.97], ...m.slice(1)], 1);
  curb(courtSt, [m[6], [132.89, 587.91]], 1);
  curb(wide, [wide.pts[0], wide.pts[1], wide.pts[2], [36.28, 606.69]], 1);
  curb(slip, [slip.pts[0], slip.pts[1], [77.22, 590.94]], 1);
  curb(narrow, [[132.38, 572.21], [100.46, 583.03]], 1);
  curb(returnRoad, [[24.42, 611.55], [19.08, 613.74]], 1);
  curb(returnRoad, [[13.66, 615.83], [5.6, 618.72]], 1);
  pave(path(611704397), 2.2);
  const courtRoad = road(20606622);
  curb(courtRoad, [[141.99, 593.76], [145.9, 604.78]], 1);
  // Trim the diagonal ramp ends at the edges of the carriageways.
  drive(returnRoad, returnRoad.pts.slice(0, 3));
  drive(courtSt, courtSt.pts.slice(1, 5));
  drive(narrow, narrow.pts.slice(0, 3));
  drive(courtRoad, courtRoad.pts.slice(-3));
  const plant = (at, size, i) => {
    grass.disc(...at, 1.27);
    trees.push({ id: 407402659 + i, at, size, spreading: true, clearance: 3.2 });
  };
  plant(point(3.32, 6.25), 1.03, 0);
  plant(point(length - 3.32, 6.25), 0.92, 1);
  for (const [i, at] of [[43, 614.51], [56, 609.44], [69, 604.42], [82, 599.8],
    [96, 593.67], [110, 587.85], [124, 583.02]].entries()) plant(at, 0.87, i + 2);
  for (const [i, at] of [[49, 592.38], [62.68, 587.1], [80.5, 582.16], [95, 577.46],
    [109, 572.57], [121, 568.55], [114, 604.49], [25.58, 624.56]].entries()) plant(at, 0.81, i + 9);

  // Upper bank of the divided road, interrupted by the tower drives.
  const towers = path(611925122);
  curb(hotel, [[180.88, 569.94], ...h.slice(1, 5), [215.91, 563.77]], -1);
  curb(hotel, [[222.01, 563.33], ...h.slice(6)], -1);
  pave([towers[9], [177.66, 578.41]]);
  pave([[182.58, 577], towers[6], [198.34, 573.5]]);
  pave([[198.34, 573.5], [205, 572.15], [208.9, 572.02]], 1.74);
  pave([[208.9, 572.02], [218.46, 571.59]]);
  pave([[222.75, 571.36], towers[3], towers[2], [291.16, 576.05]]);
  drive(road(611925121));
  const towerDrive = road(611925123);
  drive(towerDrive, [[180.83, 579.71], ...towerDrive.pts.slice(1)]);

  // Join the staggered Tazewell corners. Stop each raised run short
  // of the diagonal ramps and keep the brick flush across the joins.
  const spine = road(1217201552);
  const shops = [[-167.11, 581], ...spine.pts.slice(4, 7), [-167.73, 452]];
  apron(spine, shops, 5.5);
  apron(west, [stop, ...w.slice(4)], 4.5);
  apron(east, [e[0], e[1], row[0]], 4.5);
  curb(spine, [[-167.14, 513], shops.at(-1)]);
  curb(spine, [shops[0], [-167.12, 531.8]]);
  curb(west, [stop, [-178.4, 520]]);
  curb(east, [[-157.1, 525.89], row[0]], 1);
  curb(east, [[-157.1, 525.89], [-137.5, 525]], -1);
  pave([[-183, 515.29], path(1492977167).at(-1)]);
  // Turn the flags clear of the projecting shop corner, overlapping
  // the last brick header and both existing landing fans.
  shop([[-183, 523.48], path(1492977169)[0]], 1.14);
  pave([[-174.57, 523.52], [-174.49, 529.23]]);
  pave([arts[0], [-151.5, 520.62]]);
  shop([[-159.64, 529.68], [-151.5, 530.28]]);
  pave(path(613609610).slice(0, 3));
  pave([[-173.06, 452], [-172.84, 511.9], path(1492977167).at(-1)]);
  pave([[-174.49, 529.23], [-173.39, 532], [-173.38, 581]]);
  pave([path(1217203290)[0], [-159.71, 581]]);
  drive(spine, shops);
  drive(west, [stop, ...w.slice(4)]);
  drive(east, [e[0], e[1], row[0]]);

  // Follow the churchyard paths through the lawn, from the two
  // Cumberland crossings to the west door and the transept.
  grass.shape([[305, 445], [355, 442], [369, 466], [367, 496],
    [353, 508], [334, 518], [309, 518]]);
  const yard = road(1493526849);
  curb(yard, [[303.04, 514.9], ...yard.pts.slice(1)], -1);
  pave([[306.96, 517.35], path(1216905207)[1]]);
  pave(path(1216905208));
  pave([path(1216905201)[1], [312.3, 533.37]]);
  for (let id = 1324826955; id <= 1324826979; id++) pave(path(id), id < 1324826959 ? 2.4 : 1.92);
  const church = plan.buildings.find(b => b.id === 407401875).ring;
  const entry = edgeFrame(church[6], church[7]);
  pave([entry.point(entry.length / 2, 2.12), entry.point(entry.length / 2)], 2.34);
  const gate = road(1057592543);
  drive(gate, [[304.56, 534.76], ...gate.pts.slice(1)]);
  drive(road(834863888));
  drive(road(20593408));

  // Set trees back from the footways, in the grass by the courts,
  // the garage verge, the Cumberland bend and the churchyard.
  const grove = [
    [-282, 529], [-269, 529], [162, 554], [175, 550], [188, 548],
    [273, 461], [273, 475], [273, 489], [274, 504],
    [316, 466], [315, 490], [316, 498], [326, 512], [326, 470],
    [345, 462], [358, 468], [346, 504],
  ];
  grove.forEach((at, i) => plant(at, i < 9 ? 0.81 : 1.03, i + 17));
  return northCorners({ path, pave, northCrossings, landings, borders, brick, grass }, mass);
}
