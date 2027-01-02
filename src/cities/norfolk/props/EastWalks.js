import { buteWalk } from './ButeWalk.js';
import {
  curbReturn, driveSill, eastCorners, eastGutter, eastLadders, lincolnRefuge, serviceApron, sillStones, trimRamp, woodCrossings,
} from './EastCorners.js';
import { apartmentWalk, chapelWalk, fenchurchAisles, marinerWalk, postalWalk, poseyWalk, reunionWalk, woodShopWalk } from './EastEntries.js';
import {
  brambletonVerge, churchFront, churchIslands, churchLink, fenchurchVerge, forkPans, gutterPans,
  lincolnBanks, marinerBanks, postalVerge, reunionVerge, woodCorners, woodFront,
} from './ChurchVerges.js';
import { inletApron } from './BoulevardFrontage.js';
import { olneyCorners, olneyGutter, tulipDrive } from './LincolnCorners.js';
import { eastPlanting } from './EastPlanting.js';
import { banks, panels } from './WalkRuns.js';
import { FRONTAGE } from '../materials.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { buteApproaches } from '../landmarks/ButeCourts.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { kindredFootprint } from '../landmarks/Kindred.js';
import { eastRow, rowDoors, rowLayout } from '../landmarks/YoungTerrace.js';

// These mapped crossings continue past the walk square, within the
// retained survey. Split the paint at the gutters and the refuges.
export const eastCrossings = new Set([
  1304480170, 1304480171, 1304480172, 1304480173, 1304466651, // Lincoln
  1272227373, 1272227374, 1272227375, 1272227376, // Church at the divided avenue
  1272227377, 1272227378, 1478676477, 1394243324, 1394243326, // Bute and the two postal drives
  ...woodCrossings, 1394243327, // Wood
  1324744796, 1324813495, // Wood at the residential bend
  1368404383, // Mariner
]);

// Use the same gutter cuts as the zebra paint. The two halves of a
// refuge share a centre joint, with a dropped sill facing each roadway.
function crossingDetails({ eastRamps, landings, borders, crossingBed }, mass, plates) {
  // Offset stone seats within the apron at the four skew corners.
  // Each pair is measured towards the left, facing the road.
  const offsets = new Map([
    [1272227374, [0, -0.17]], [1272227377, [0.17, 0]],
    [1304480172, [0, 0.21]], [1394243327, [-0.15, 0]],
  ]);
  for (const { id, run, width, first, last } of eastRamps) {
    if (first && last) continue;
    const { point, length } = edgeFrame(...run);
    const refuge = !first && !last;
    if (refuge && length > 6) {
      // At Bute the planted side is part of the continuous island curb.
      const sides = id === 1272227377 ? [-1] : id === 1478676477 ? [1] : [-1, 1];
      banks(mass, borders, [point(0.94), point(length - 0.94)], width + 0.12, sides);
      // Bute cuts obliquely across the end of the northern island.
      // Take the old triangular grass remnant back to the new lip.
      if (id === 1272227377) {
        const d = -width / 2;
        crossingBed.shape([point(-1, d), point(0.94, d), point(0.94, d - 0.36),
          point(length - 0.94, d - 0.36), point(length - 0.94, d), point(length + 1, d),
          point(length + 1, d - 2.2), point(-1, d - 2.2)]);
      }
    }
    // The Mariner crossing ends just inside the far gutter. Continue
    // the ramp into the turn and face its granite sill toward the bars.
    if (id === 1368404383 && last) {
      const end = point(2.4);
      landings.push({ at: (t, d) => point(2.4 - t, -d), length: 2.4, width });
      plates.push([...point(1.35), Math.atan2(run[0][0] - end[0], run[0][1] - end[1])]);
      continue;
    }
    if (id === 1394243324 && last) {
      // One diagonal plate serves the two sills at this tight corner.
      plates.push([511.29, -118.86, -Math.PI / 4]);
      continue;
    }
    const depth = refuge ? length / 2 : length;
    // Short approaches at Bute and Wood meet the through walk
    // before there is room for a full flag. Set the plate into the
    // shared walk, clear of the postal drive on the north corner.
    if (depth < 1.35) {
      if (id === 1478676477 || id === 1478676479 || id === 1324744796) {
        const [a, b] = last ? [run[1], run[0]] : run;
        plates.push([...edgeFrame(b, a).point(0.84), Math.atan2(b[0] - a[0], b[1] - a[1])]);
      }
      continue;
    }
    const approach = (a, b, offset) => {
      const { point: at } = edgeFrame(a, b);
      if (refuge) landings.push({ at: (t, d) => at(t + depth, d), length: depth, width });
      const setback = Math.min(1.35, depth - 0.7);
      plates.push([...at(length - setback, offset), Math.atan2(b[0] - a[0], b[1] - a[1])]);
    };
    const [start, end] = offsets.get(id) ?? [0, 0];
    if (!last) approach(run[0], run[1], start);
    if (!first) approach(run[1], run[0], end);
  }
  sillStones(mass, plates);
  return plates;
}

export function eastWalks(plan, avenues, mass, shrubs, shadows, drains, paving = mass) {
  const { downtown, borders, grass, brick, trees, crossingBed, yellow } = avenues;
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const path = id => paths.get(id);
  const road = id => roads.get(id).pts;
  const pave = (pts, width = 2.4) => {
    const first = downtown.length;
    panels(downtown, pts, width);
    // Key the long streetside pours. The short residential branches
    // and service returns keep a single file of smaller flags.
    for (let i = first; i < downtown.length; i++) {
      const run = downtown[i];
      if (width >= 2 && run.length > 6) run.promenade = true;
    }
  };
  const lincoln = road(310313898);
  // Drain both sides of Lincoln and the outside lanes of Church.
  // Use the same bank direction and tangents as the curb stones.
  const churchApproach = new Set([673898456, 1050222349, 1223132194, 20609629]);
  const twoWay = new Set([310313898, 1055331188, 1478676475, 1478676476]);
  const curb = (id, pts, sides, raised = true) => {
    const width = roads.get(id).width, before = borders.length;
    const church = churchApproach.has(id);
    // Both the Church fork and the Lincoln bend need the curb's mitres
    // at each change of direction, including the split at the Tulip drive.
    const tulip = id === 1055331188;
    const mitred = id === 1478676475 || id === 1478676476 || tulip;
    // The shallow lip and inlet surrounds disappear under the asphalt
    // at walking height with the building batch's depth offset.
    const gutter = tulip ? paving : mass;
    banks(mass, borders, pts, width, sides, raised);
    for (const [index, side] of sides.entries()) {
      const outer = side === -1 && (id === 20604983 || id === 20604942);
      if (!church && !twoWay.has(id) && !outer) continue;
      for (let i = 1; i < pts.length; i++) {
        const first = drains.length;
        eastGutter(avenues, gutter, shadows, drains, pts[i - 1], pts[i], side, width);
        // Stop the pans before Olney. On the two approaches to the
        // works lawn, turn the apron lip towards the standing bank.
        if (church || mitred || (id === 310313898 && pts[0][1] > lincoln[4][1])) {
          const inlets = drains.slice(first);
          const { stations } = borders[before + index];
          if (mitred || id === 20609629) forkPans(gutter, stations[i - 1], stations[i], side, inlets);
          else gutterPans(gutter, [pts[i - 1], pts[i]], side, width, inlets);
          if (church || mitred || (i === 1 && pts[0][1] > lincoln[2][1])) {
            for (const [x, z, turn] of inlets) inletApron(gutter, [x, z, side > 0 ? turn : turn + Math.PI]);
          }
        }
      }
    }
    // Keep both ends of each bank for abutting landings and drive cuts.
    return borders.slice(before).map(({ stations }) => ({
      start: stations[0](0), end: stations.at(-1)(0), stations,
    }));
  };
  const drive = (id, pts) => crossingBed.ribbon(pts, roads.get(id).width, false);
  const plant = (id, sites, size = 0.89) => sites.forEach((at, i) => {
    grass.disc(...at, 1.24);
    trees.push({ id: id + i, at, size, clearance: 2.84 });
  });

  // Lincoln. Run the two walks separately past the entrance to the
  // works. The opposite bank is continuous up to the Olney crossing.
  const west = path(1304466652), east = path(1304480168);
  grass.shape([[385, -420], [411, -418.68], [417.52, -416.7], [421, -416],
    [450, -266], [405, -258], [381, -326]]);
  brick.shape([[436, -411], [473, -399], [489, -341], [447, -332]]);
  // Plain single concrete flags along the terraces. Keep the narrow
  // bank beside the works flush where it pinches against the walk.
  const worksStart = [441.35, -366.2], worksEnd = [442.28, -360.9];
  const rowStart = downtown.length;
  panels(downtown, [...west, ...path(1304480169).slice(1, 4), [412.3, -419.85]], 2.4);
  const lincolnWalk = [path(1304466649)[1], [447.74, -332.2]];
  pave([path(1304466649)[0], ...lincolnWalk]);
  panels(downtown, [lincolnWalk[1], worksEnd], 2.4);
  const northRun = downtown.at(-1), afterDrive = downtown.length;
  panels(downtown, [worksStart, [437.14, -390.2], ...east.slice(3, 6), [441.1, -413.6]], 2.4);
  pave([path(1304466650)[0], [516.7, -278.6]]);
  const avenueWalk = downtown.at(-1);
  pave([[381, -420.05], [412.3, -419.85]]);
  const [rowBank] = curb(310313898, [[454.1, -269.1], lincoln[2], lincoln[3], [427.45, -413.21]], [1]);
  const [worksAfter] = curb(310313898, [[454.1, -269.1], [437.05, -360.27]], [-1], false);
  const [worksBefore] = curb(310313898, [[435.97, -366.05], lincoln[3], [428.02, -409.74]], [-1]);

  // Close the short gutter gaps at Lincoln. Leave the landing and
  // its tactile strip level across the entire width of the crossing.
  const [rowRamp, worksRamp] = avenues.landings.filter(l => l.crossing === 1304466651);
  const rowLip = rowRamp.at(rowRamp.length, rowRamp.width / 2);
  const worksLip = worksRamp.at(worksRamp.length, -worksRamp.width / 2);
  gutterPans(mass, [rowBank.start, rowLip], -1, 0, []);
  gutterPans(mass, [worksAfter.start, worksLip], 1, 0, []);
  brick.shape([worksLip, worksAfter.start, [456.97, -274.2], lincolnWalk[0], path(1304466649)[0]]);
  brick.shape([rowLip, rowBank.start, west[1], west[0]]);

  // Both approaches share the square at the back of the crossing.
  // Extend the landing inland, leaving its sill and tactile strip fixed.
  const shift = rowRamp.width / 2, origin = rowRamp.at;
  rowRamp.at = (t, d) => origin(t - shift, d);
  rowRamp.length += shift;
  meetWalk(downtown[rowStart], rowRamp.at(0, shift), rowLip, true);
  const avenue = path(1018874678);
  pave([...avenue.slice(-3, -1), rowRamp.at(0, 0)]);
  const rowLink = downtown.at(-1);
  meetWalk(rowLink, rowRamp.at(0, shift), rowRamp.at(0, -shift));
  const prior = edgeFrame(...avenue.slice(-4, -2));
  meetWalk(downtown.at(-2), prior.point(prior.length, 1), prior.point(prior.length, -1), true);

  // Take the Young Terrace gable walk across the lawn to Lincoln.
  // The plain bed meets the slight skew of the sidewalk beyond the sill.
  const court = plan.buildings.find(b => b.id === 407246942).ring;
  const gable = edgeFrame(court[3], court[0]), mid = gable.length / 2;
  const start = gable.point(mid, 2.18 + 0.675);
  const apron = edgeFrame(start, gable.point(mid, 6.46));
  avenues.walks.ribbon([start, gable.point(mid, 6.5)], 1.95, false);
  avenues.landings.push({ at: apron.point, length: apron.length, width: 1.95 });

  const courts = [];
  let olneyGable;
  for (const id of [407247097, 407247163]) {
    const row = eastRow(plan.buildings.find(b => b.id === id));
    const { walls, lincoln: layout, direction, setback } = rowLayout({ id, ring: row });
    const toLincoln = id === 407247097, offset = toLincoln ? 4.1 : 3.45;
    const verge = offset + 0.84, sides = [];
    for (const i of [1, 3]) {
      const { point, length } = edgeFrame(row[i], row[(i + 1) % 4]);
      grass.shape([point(-2), point(length + 2), point(length + 1.6, verge), point(-1.6, verge)]);
      pave([point(-1.5, offset), point(length + 1.5, offset)], 1.4);
      sides[i] = downtown.at(-1);
      const court = edgeFrame(walls[i], walls[(i + 1) % 4]);
      const pairs = rowDoors(court.length, layout.pairs);
      courts.push({ court, pairs, green: toLincoln && i === 1 ? sides[i] : null });
      // Start at the clipped nose of each Lincoln porch. Its brick
      // margins are the same width as the borders on the path.
      for (const x of pairs) for (const s of [-1, 1]) {
        const t = x + s * court.length / pairs.length * 0.18;
        pave([court.point(t, 1.45), court.point(t, offset - 0.7)], 1.35);
      }
    }
    for (const i of [0, 2]) {
      const { point, length } = edgeFrame(row[i], row[i + 1]);
      // Six corners turn on a shared mitre. On the Lincoln side
      // the gable paths continue through to the public sidewalk.
      const ends = [];
      for (const side of [(i + 3) % 4, i + 1]) {
        const run = sides[side], start = side === i + 1;
        if (toLincoln && side === 3) {
          meetWalk(run, point(0, 0.8), point(length, 0.8), start);
          ends.push(point(start ? length + offset : -offset, 1.5));
        } else {
          meetWalk(run, point(0, 1.5), point(length, 1.5), start);
          // AvenueSlabs bisects the bend when the centrelines meet.
          delete run[start ? 'startCut' : 'endCut'];
          ends.push(run.at(start ? 0 : run.length, 0));
        }
      }
      pave(ends, 1.4);
      if (toLincoln) {
        const walk = downtown[rowStart + (i === 0 ? 1 : 2)];
        meetWalk(downtown.at(-1), walk.at(0, walk.half), walk.at(walk.length, walk.half), i === 0);
      } else if (i === 0) olneyGable = downtown.at(-1);
      if (toLincoln && i === 0) {
        // Tie the gable path into the avenue at both edges of the lawn.
        pave([[432.6, -268.3], [433, -262.6]], 1.64);
        const branch = downtown.at(-1);
        meetWalk(branch, point(0, 2.2), point(length, 2.2), true);
        meetWalk(branch, rowLink.at(0, rowLink.half), rowLink.at(rowLink.length, rowLink.half));
      }
      const end = edgeFrame(walls[i], walls[i + 1]);
      pave([end.point(end.length / 2, -0.43), point(length / 2, 0.8)], 1.56);
      meetWalk(downtown.at(-1), point(0, 0.8), point(length, 0.8));
      // Branch around the wall to the foot of the stair. Keep the
      // existing crosswalk along the gable clear of the first riser.
      const foot = direction > 0 ? 0 : length;
      pave([point(foot - direction * 0.71, -setback), point(foot - direction * 0.71, 0.8)], 1.54);
    }
  }
  pave([[404.4, -439.4], [405, -431.32]], 1.64);
  const olneyLink = downtown.at(-1);
  meetWalk(olneyLink, olneyGable.at(0, olneyGable.half), olneyGable.at(olneyGable.length, olneyGable.half), true);
  plant(310313898, [[396.7, -399], [400, -380], [403, -346], [431.5, -330], [415, -302], [420, -281],
    [457, -320], [460, -300], [466, -282], [484, -288], [501, -291]]);

  // Wrap all four corners at Olney. The east walk skirts the works
  // yard, with a flush apron across the narrow service entrance.
  const olney = road(20613450);
  const southWalk = path(1272271751), olneyStart = downtown.length;
  pave([[381, -431.07], southWalk[0], [412.45, -432.51], [415.04, -434.04], southWalk[2], [414.8, -453]]);
  const olneyWalk = downtown[olneyStart];
  meetWalk(olneyLink, olneyWalk.at(0, olneyWalk.half), olneyWalk.at(olneyWalk.length, olneyWalk.half));
  pave([...path(1304480174).slice(0, 2), [428.26, -445.74]]);
  pave([...path(1304480175).slice(0, 2), [454.02, -419.89]]);
  pave([[441.1, -413.6], [471.5, -400.54]]);
  curb(20613450, [[380.95, -425.53], olney[7], [412, -424.96], [413.92, -424.92]], [-1]);
  olneyGutter(avenues, mass, shadows, drains, borders.at(-1).stations);
  curb(20613450, [[380.95, -425.53], olney[7], [412, -424.96], [412.35, -424.94]], [1]);
  curb(20613450, [[435.32, -420.98], ...olney.slice(12, 15), [466, -408.78]], [-1]);
  curb(20613450, [[431.59, -422.02], ...olney.slice(12, 14), [457.28, -412.28]], [1]);
  curb(310313898, [[424.36, -430.81], [421.19, -447.55]], [-1]);
  curb(310313898, [[423.58, -434.52], [421.19, -447.55]], [1]);
  brick.ribbon([[410.5, -431.34], [417.1, -440.44], [415, -452]], 4.8, false);
  brick.ribbon([[430.99, -430.18], [428, -445.8]], 4.2, false);
  // The two sides of the service court end on different loading bays.
  const works = plan.buildings.find(b => b.id === 407246897).ring;
  worksCourt(avenues, { mass, paving, shadows, drains }, works, roads.get(778818462),
    northRun, downtown[afterDrive], worksBefore.stations[0], worksAfter.stations.at(-1));
  pave([[452.71, -409.12], [451.87, -407.30]], 2.8);

  // The retained line on the Tulip bend drifts into Lincoln. Follow
  // the gutter around the bend and cut the old flat path off at it.
  const bend = road(1055331188);
  const returnWalk = [[438.67, -177.5], [442.62, -185.76], [445.96, -194.46],
    [449.66, -208.36], [450.49, -219.13], [450.25, -234.15], [448.6, -237.46], [442, -237.2], path(400696231)[3]];
  brick.ribbon(returnWalk, 3.8, false);
  pave(returnWalk);
  const previous = edgeFrame(...path(400696231).slice(2, 4));
  meetWalk(downtown.at(-1), previous.point(previous.length, 1), previous.point(previous.length, -1));
  const tulipStart = [461, -208.5], tulipEnd = [459.32, -201.55];
  pave([[449.03, -172.3], [452.84, -181.65], [456.53, -191.04], tulipEnd]);
  pave([tulipStart, [461.72, -218.87], [461.51, -236.3], [464.2, -239.05], [469, -240.32]]);
  const lincolnTurn = downtown.at(-1);
  const [opposite] = curb(1055331188, [[445.14, -178.07], ...bend.slice(1, 5), [455.77, -235.25]], [1]);
  const [tulipAfter] = curb(1055331188, [bend[0], bend[1], bend[2], [453.63, -201.8]], [-1]);
  const [tulipBefore] = curb(1055331188, [[455.36, -210.25], bend[4], [455.77, -235.25]], [-1]);
  drive(1055331188, bend.slice(0, 6));
  lincolnBanks(avenues, { mass, paving, shadows, drains }, rowRamp, opposite.end,
    prior.point(prior.length, -1.68), previous.point(previous.length, 1.68));
  drive(20600934, road(20600934).slice(-2));
  tulipDrive(avenues, paving, shrubs, shadows, roads.get(1418193021), tulipStart, tulipEnd);
  driveSill(avenues, paving, tulipStart, tulipEnd, tulipBefore.start, tulipAfter.end);
  // Across the dropped sill the gutter follows the chord of the bend.
  // Traverse it in walk order, opposite the direction of the road.
  forkPans(paving, tulipBefore.stations[0], tulipAfter.stations.at(-1), 1, []);

  // The divided carriageways on Church have different bends and
  // access cuts. Keep the raised runs short of each refuge landing.
  const out = road(20604983), inbound = road(20604942);
  const westBank = path(1324744815), eastBank = path(1324744818);
  grass.shape([[518, -233], [536, -234], [506, -118], [490, -117]]);
  grass.shape([[487, -106], [504, -106], [503, -74], [509, -23], [498, -23], [484, -80]]);
  grass.shape([[502, 7], [512, 7], [514, 19], [511, 34], [503, 19]]);
  grass.shape([[508, -108], [529, -104], [515, -62], [511, -60]]);
  brick.ribbon(westBank.slice(5), 5.5, false);
  // Plain concrete through the planted stretches on both banks.
  panels(downtown, westBank.slice(-2), 2.4);
  panels(downtown, path(1324828291), 2.4);
  // Cut the diagonal approach on the side of the crossing. Its mapped
  // endpoint is the centre of the ramp, already paved by the landing.
  const diagonal = downtown.at(-1);
  const rampWest = avenues.landings.find(l => l.crossing === 1272227373);
  const rim = [rampWest.at(0, -rampWest.width / 2), rampWest.at(rampWest.length, -rampWest.width / 2)];
  diagonal.endCut = skew(diagonal, rim);
  diagonal.length -= rampWest.width / 2 * Math.hypot(1, diagonal.endCut);
  panels(downtown, [[512, -118.3], [525.55, -171.3]], 2.4);
  pave([...path(1324828281).slice(0, 5), [529.64, -184.23], [530.14, -181.87]]);
  // Cross the parking aisle to the covered entry, stopping the
  // concrete at the drive on each side of the mapped approach.
  const postal = plan.buildings.find(b => b.id === 407246556).ring;
  const lobby = edgeFrame(postal[18], postal[19]);
  const postalWall = edgeFrame(postal[16], postal[17]), service = edgeFrame(postal[13], postal[14]);
  const entry = lobby.point(34.6, 0.17);
  pave([[531.4, -180.3], [547.75, -175.45]]);
  pave([[554.1, -173.52], entry], 3.2);
  brick.ribbon([lobby.point(0, 3), lobby.point(lobby.length, 3)], 6, false);
  const plates = postalWalk(mass, avenues, lobby, postalWall, pave,
    { paving, shadows, drains, service, drive: roads.get(367316757) });
  apartmentWalk(mass, avenues, plan.buildings.find(b => b.id === 1390753087).ring, pave, path(400696231),
    { lincolnTurn, opposite: opposite.end, curbStart: tulipBefore.end, shadows, drains });
  drive(407555118, road(407555118).slice(0, 4));
  const bank = [[517.22, -231.5], [490.52, -124.25]];
  churchFront(avenues, { mass, paving, shrubs, shadows, drains }, bank, roads.get(20604983).width);
  postalVerge(avenues, mass, shadows, roads.get(407555119));
  const postalBank = [[507.2, -122.92], [520.35, -173.33]];
  curb(20604942, postalBank, [-1], false);
  const [oppositeBank] = curb(20604942, [[524.81, -190.65], [536.35, -236]], [-1, 1]);
  const westArc = [...out.slice(8, 17), [497.84, -17.85]];
  const eastArc = [[509.96, -18.84], ...inbound.slice(3, 6), [502.8, -96.3]];
  curb(20604983, westArc, [-1]);
  curb(20604942, eastArc, [-1], false);
  const medianStart = churchIslands(avenues, { paving, shadows, drains }, roads, bank, postalBank, westArc, eastArc);
  lincolnRefuge(avenues, mass, paving, shadows, medianStart, oppositeBank.end);
  plant(20604983, [[523, -220], [520, -206], [516, -191], [512, -176], [508, -160], [504, -145],
    [500, -131], [494, -85], [496, -63], [501, -42], [503.25, -27], [545, -202], [558, -217]]);

  // Church changes width beyond the junction. Keep the two banks
  // independent, including the little grass strip between the lanes.
  const wide = road(673898456), narrow = road(1050222349);
  const worksBank = [[516.23, -332.5], [514.55, -283.62]];
  brick.ribbon([[515.23, -283.6], [516.48, -335]], 4.8, false);
  pave([[516.48, -335], ...worksBank, [515.13, -278.63]]);
  const worksTurn = downtown.at(-1);
  const frontage = worksWalk(avenues, pave, works, lincolnWalk, worksBank);
  pave([...path(1304480179).slice(1, 3), [549.37, -284.35]]);
  pave([[547.13, -239.4], [560.39, -239.27], [571, -237.54]]);
  const [nearBank] = curb(673898456, [[526.18, -331], [524.51, -281.8]], [-1]);
  // Follow both Church carriageways up to the survey rim. The outer
  // curb ends sooner than the median bank on the narrow carriageway.
  const [left] = curb(673898456, [[525.58, -313.6], [524.51, -281.8]], [1]);
  const [right] = curb(1050222349, [[543.01, -279.68], [543.52, -301.9]], [1]);
  const [farBank] = curb(1050222349, [[543.23, -289.2], [543.01, -279.68]], [1]);
  grass.shape([left.start, right.end, right.start, [539.18, -271.36], [531.36, -272.19], left.end]);

  // Finish each channel on the skew of its own ladder. No raised
  // stone crosses either approach or the path through the refuge.
  const paint = avenues.eastPaint.filter(p => p.id === 1272227375);
  for (const [i, bank] of [nearBank.end, left.end, right.start, farBank.end].entries()) {
    const { run, width } = paint[i];
    const span = edgeFrame(...run);
    const lip = span.point(i % 2 ? span.length : 0, width / 2);
    gutterPans(mass, [bank, lip], i % 2 ? 1 : -1, 0, []);
  }
  brick.shape([[514, -284.12], [517.48, -284.16], nearBank.end, [517.23, -278.53], [513.58, -278.62]]);
  brick.shape([farBank.end, [546.79, -275.6], [551.16, -276.9], [549.87, -283.17], [546.84, -283.12]]);

  const cornerPad = brambletonVerge(avenues, { mass, paving, shadows, drains, plates }, roads, avenueWalk, worksRamp);
  // Cut the last flags on the two bearings of the shared corner slab.
  for (const [walk, a, b] of [
    [avenueWalk, cornerPad.at(0, 0), cornerPad.at(0, 1)],
    [worksTurn, cornerPad.at(0, cornerPad.width / 2), cornerPad.at(1, cornerPad.width / 2)],
  ]) {
    walk.endCut = skew(walk, [a, b]);
    const [x, z] = walk.at(0, 0), [u, v] = walk.at(1, 0);
    const cross = (i, j) => (i - x) * (b[1] - a[1]) - (j - z) * (b[0] - a[0]);
    walk.length = cross(...a) / cross(u, v);
  }

  // Trim just the near gutter where the old footway overlapped it.
  const gutter = edgeFrame(wide[1], wide[2]);
  crossingBed.shape([gutter.point(2, -7.1), gutter.point(gutter.length, -7.1),
    gutter.point(gutter.length, -3), gutter.point(2, -3)]);
  drive(1050222349, [narrow[0], narrow[1], [543.23, -289.2]]);
  grass.shape([[502.5, -17], [507, -18], [509, -2], [504, -2]]);
  grass.shape([[490, -111], [501, -112], [500, -97], [488, -96]]);
  const [woodWest] = curb(20604983, [[498.37, -14.41], [499.8, -5.54]], [-1]);
  const [woodEast] = curb(20604942, [[510.27, -15.33], [511.53, -5.54]], [1]);
  curb(20604942, [[503.34, -103.8], [503.93, -107.82]], [-1]);
  curb(20604942, [[521.33, -177.14], [523.57, -185.9]], [1]);
  for (const id of [367316757, 367316759]) drive(id, road(id));
  drive(407555097, road(407555097).slice(-3));

  // Bute churchyard and Wood Street. The granite sill on the narrow side
  // of Wood stays at grade where the panels touch the road.
  const bute = path(1324744800), wood = path(400696246);
  brick.ribbon(bute, 5.1, false);
  brick.ribbon(wood.slice(-6), 5.4, false);
  const shopWalk = buteWalk(avenues, { mass, paving, shadows, drains }, { buildings: plan.buildings, roads, path, pave });
  const parish = plan.buildings.find(b => b.id === 407247329).ring;
  buteApproaches(brick, pave, parish, shopWalk);
  const nave = edgeFrame(parish[18], parish[19]);
  grass.shape([parish[18], parish[17], nave.point(0, 4.63), nave.point(17.86, 4.63), nave.point(19.12)]);
  const sideWalk = path(1324744799);
  const woodWalk = [[387.3, -5.6], [396.4, -7.25], [406.7, -8.6], [418, -9.45], [428.3, -9.7], [438.15, -9.63], [483.5, -5.79]];
  const flatsWalk = [[430, 1.44], [460.8, 4.16], [481.4, 6.12]];
  const reunion = kindredFootprint(plan.buildings.find(b => b.id === 1390753082));
  const courtSurfaces = { mass, paving: mass, shadows, drains };
  const reunionPaths = reunionWalk(avenues, courtSurfaces, {
    path, pave, ring: reunion, shops: woodWalk[0], flats: flatsWalk[0], drive: roads.get(1283197111),
  });
  // This side of Wood belongs to the street mesh. The crossing-stone
  // batch starts farther east at the shops and is culled separately.
  reunionVerge(avenues, courtSurfaces, reunionPaths);
  const churchWalk = path(1324828936);
  const curbWalk = [[501.33, 79.38], [508.23, 78.04], [511.04, 75.27], [505.13, 39.34], [495.83, 21.04], [494.25, 17.06]];
  // Both Wood walks turn into the wider Church flags. Use the
  // surveyed curve once the walk clears the projecting corner.
  const turnWalk = (walk, width, continuation) => {
    pave(walk, width);
    const prev = downtown.at(-1), first = downtown.length;
    pave([walk.at(-1), ...continuation]);
    const run = downtown[first], { at, length, half } = run;
    // Scale the along-cut as well as the width at the first mitre.
    const ratio = prev.half / half;
    run.startCut = ratio * Math.tan((run.turn - prev.turn) / 2);
    run.at = (t, d) => {
      const mix = Math.max(0, Math.min(1, (t - 0.6) / (length - 1.2)));
      return at(t, d * (ratio + mix * (1 - ratio)));
    };
  };
  const shopEnd = edgeFrame(woodWalk.at(-1), woodWalk.at(-2)).point(2.32);
  turnWalk([...woodWalk.slice(0, -1), shopEnd], 1.98, sideWalk);
  const curve = path(1324744798);
  const flatsEnd = edgeFrame(curve[3], curve[2]).point(4.7);
  turnWalk(flatsWalk, 2, [flatsEnd, ...curve.slice(3, -1), ...churchWalk.slice(1).reverse(), curbWalk[0]]);
  const block = plan.buildings.find(b => b.id === 1390753080);
  const corner = kindredFootprint(block);
  poseyWalk(avenues, { mass, shrubs, shadows }, path, corner);
  const door = edgeFrame(corner.at(-1), block.ring[11]);
  woodShopWalk(avenues, plan.buildings.find(b => b.id === 893883330).ring, woodWalk, sideWalk, flatsWalk, door);
  const wing = plan.buildings.find(b => b.id === 1390753081).ring;
  const churchWall = edgeFrame(wing[0], wing[1]);
  woodFront(avenues, mass, shadows, churchWall, churchWalk, curbWalk);
  pave([[545.6, 1.6], eastBank[1], [539, 0.6], [523, -1.3], ...eastBank.slice(5, 10), [514.25, -27.3], [511.75, -44.5], [510.15, -57.7],
    [508.52, -71.3], [507.97, -86.3], [508.49, -99.6], [509.77, -108.8]], 2);
  for (const d of [-0.1, 0.1]) yellow.ribbon([[429.7, -4.06 + d], [492, 1.05 + d]], 0.11, false);
  brick.shape([[433, 2], [497, 7], [506, 78], [483, 79], [491, 14], [433, 10]]);
  const garden = originWalk(avenues, mass, paving, block.ring, roads.get(1458772989), pave);
  plant(690831572, [[442, 29], [460, 32], [461, 50], [480, -75], [485, -55], [478, -44],
    [417, -14], [400, -13], [517, -86], [514, -75]]);

  // Wood Street chapel and the walk along the transit drive.
  const chapel = path(1324740286);
  grass.shape([[525, 11], [539, 12], [536, 75], [529, 76]]);
  grass.shape([[544, 13], [594, 38], [575, 73], [542, 77]]);
  const footway = [chapel[0], [592.2, 37.35]];
  pave(footway);
  const chapelSide = path(1324740288);
  pave(chapelSide.slice(2, -1));
  const chapelRing = plan.buildings.find(b => b.id === 407246782).ring;
  chapelWalk(avenues, mass, chapelRing, footway, roads.get(293377164).width, pave, shadows, drains);
  plant(293377164, [[536, 27], [535, 47], [537, 65], [551, 58], [567, 64], [582, 42]]);

  // Bring the chapel walk round Wood to Church, leaving the service
  // cut and the two staggered landings at the transit drive open.
  pave([chapel[0], [545.3, 13.64]], 2.14);
  pave([[541.08, 12.72], ...chapelSide.slice(1, 3)]);
  // Cut the ramp heels out of the through flags. The inside bend by
  // the flats needs the farther intersection with the two walk edges.
  const ramps = id => avenues.landings.filter(l => l.crossing === id);
  const [flatsRamp, chapelRamp] = ramps(1478676480);
  trimRamp(ramps(1478676478)[0], sideWalk, 4);
  trimRamp(flatsRamp, [curbWalk.at(-2), ...churchWalk], 1, Math.max);
  trimRamp(chapelRamp, chapelSide, 3);
  const [woodRamp] = ramps(1478676479);
  trimRamp(woodRamp, chapelSide.slice(1, 3), 1);
  drive(1478676481, road(1478676481).slice(-2));
  const chapelBanks = curb(293377164, [[525.13, 3.96], [528.56, 4.25], [536.32, 5.48], [540.23, 6.53]], [-1, 1]);
  const fork = road(1478676475), other = road(1478676476), church = road(690831575);
  // Keep the last straight stone at full height where it meets a
  // curved shoulder. Only the free end of each approach drops.
  const approach = (id, pts, sides, fromDrive) => {
    const first = borders.length;
    const runs = curb(id, pts, sides, false);
    for (const bank of borders.slice(first)) {
      bank.width = 0.31;
      sidewalkCurb(mass, bank.stations, bank.width, !fromDrive, fromDrive);
    }
    return runs;
  };
  const [flatsBank] = approach(1478676475, [[502.89, 17.56], fork[2], fork[3], church[1], [516.70, 73.9]], [-1], false);
  const [chapelBank] = approach(1478676476, [[514.23, 15.7], other[1], church[0], church[1], [516.70, 73.9]], [1], false);
  pave(curbWalk);
  grass.shape([...flatsBank.stations.map(at => at(0)), ...curbWalk.slice(2, 5)]);
  grass.shape([[511, 37], [518, 17.7], [524, 16.9], [530, 76], [516, 77]]);
  drive(1223132197, [[496, 85.1], ...road(1223132197).slice(-5)]);

  // Continue the two verges to the Freemason turn. Return the west
  // side into each side street, leaving the T junction unobstructed.
  const link = roads.get(1223132194);
  pave([[499.2, 90.16], [509.81, 88.42], [512.27, 90.26], [527.54, 156.56], [525.61, 160.47], [502, 163.95]]);
  pave([[541.49, 84.69], [528.35, 86.02], [526.35, 88.8], [545.69, 173.81]]);
  const freemasonWalk = path(1324830701);
  pave([...freemasonWalk.slice(1, 7).reverse(), [529.65, 176.14], [532.32, 178.22]]);
  drive(1223132183, [[540.64, 181.68], ...road(1223132183).slice(-2)]);
  const [linkWest] = approach(link.id, [[519.56, 88.84], [535.05, 156.74]], [-1], true);
  const [linkEast] = approach(link.id, [[519.56, 88.84], link.pts[1], [538.87, 173.64]], [1], true);
  const driveWest = approach(1223132197, [[499.15, 84.53], [510.11, 82.62]], [-1, 1], false);
  const driveEast = approach(1223132197, [[525.55, 80.51], [540.92, 78.99]], [-1, 1], true);
  for (const pair of [driveWest, driveEast]) {
    for (const [i, { start, end }] of pair.entries()) {
      const { point, length } = edgeFrame(start, end);
      const side = i ? 1 : -1;
      const turn = Math.atan2(start[1] - end[1], end[0] - start[0]);
      const drain = [...point(length / 2, -side * 0.47), turn];
      inletSeat(drain, crossingBed, paving, shadows);
      drains.push(drain);
      inletApron(paving, [drain[0], drain[1], side > 0 ? turn : turn + Math.PI]);
      gutterPans(paving, [start, end], side, 0, [drain]);
    }
  }
  // One diagonal ramp on each return at Transit Center Drive.
  // Carry the pan across the sill, but drop the curb on either side.
  // Share the straight banks' end cuts, including the brick border.
  const ramp = (a, tip, b, length) => {
    const channel = (arc, side) => {
      const runs = [];
      banks(mass, runs, arc, 0, [side], false);
      const { stations } = runs[0];
      stations[0] = a;
      stations[stations.length - 1] = b;
      for (let i = 1; i < stations.length; i++) {
        forkPans(paving, stations[i - 1], stations[i], side, []);
      }
      for (const start of [true, false]) {
        const flank = start ? stations.slice(0, 3) : stations.slice(-3);
        sidewalkCurb(mass, flank, 0.31, !start, start);
        borders.push({ stations: flank, width: 0.31 });
      }
    };
    curbReturn(avenues, mass, a(0), tip, b(0), { length, plates, channel });
    return avenues.landings.at(-1);
  };
  const rampTip = [513.69, 78.19];
  brick.shape([driveWest[1].start, driveWest[1].end, rampTip, flatsBank.end,
    curbWalk[2], curbWalk[1], [498.13, 77.2]]);
  ramp(driveWest[1].stations.at(-1), rampTip, flatsBank.stations.at(-1), 2.42);
  const landing = ramp(chapelBank.stations.at(-1), [521.04, 77.18], driveEast[1].stations[0], 3.78);
  ramp(driveWest[0].stations.at(-1), [515, 85.57], linkWest.stations[0], 3.18);
  ramp(linkEast.stations[0], [522.44, 84.58], driveEast[0].stations[0], 3.42);

  // Fit the chapel-side flags to the ramp flank instead of carrying
  // their transverse brick course across the four files of concrete.
  const flank = [0, landing.length].map(t => landing.at(t, landing.width / 2));
  const walk = [[540.4, 73.57], [526.62, 75.15]];
  pave([[525.06, 37.09], [530.38, 73.511]]);
  downtown.at(-1).endCut = skew(downtown.at(-1), walk);
  pave([...walk, edgeFrame(...flank).point(1.44)]);
  downtown.at(-1).endCut = skew(downtown.at(-1), flank);
  avenues.walks.shape([flank[1], driveEast[1].start, [527.3, 76.49], walk[1], flank[0]]);

  // Bring the two grass verges up to the brick aprons on the far bank.
  const verge = edgeFrame(...link.pts).point, lip = link.width / 2 + 0.31;
  grass.shape([linkWest.start, verge(10, -lip), verge(10, -11), [508.5, 88.69],
    [509.81, 88.42], [512.27, 90.26]]);
  grass.shape([linkEast.start, verge(10, lip), verge(10, 10.4), [529.6, 85.94],
    [528.35, 86.02], [526.35, 88.8]]);
  brick.shape([driveWest[0].start, driveWest[0].end, [515, 85.57], linkWest.start,
    [512.27, 90.26], [509.81, 88.42], [499.2, 90.16]]);
  brick.shape([linkEast.start, [522.44, 84.58], driveEast[0].start, driveEast[0].end,
    [541.49, 84.69], [528.35, 86.02], [526.35, 88.8]]);
  // Keep the north bank open at the drive. On the other side
  // the channel follows the full arc of the mapped street.
  const street = road(20609629);
  const head = [[529.01, 166.2], [502.2, 169.95]];
  const [lower] = curb(20609629, [...head, ...street.slice(1, 4), [440.13, 182.86]], [-1]);
  const [upper] = curb(20609629, [...head, ...street.slice(1, 6)], [1]);
  churchLink(avenues, mass, shadows, link, linkWest.end, [lower, upper], plates);
  fenchurchVerge(avenues, { mass, paving, shadows }, upper.stations, freemasonWalk, roads.get(20602390));

  // Fenchurch and Mariner border the open blocks. Carry the walk
  // round the bend without filling the crossing or the service mouth.
  const turn = path(1324831933);

  grass.shape([[477, 306], [506, 310], [490, 374], [450, 366]]);
  marinerWalk(avenues, { mass, paving, shadows, drains }, plan.buildings.find(b => b.id === 407401930).ring,
    roads.get(407602248), plan.areas.find(a => a.id === 407602249).ring, pave, plates);
  curb(20593724, [[416.37, 302.44], [419.51, 302.4], [424.14, 302.76]], [-1]);
  curb(20593724, [[427.73, 303.03], [432.74, 303.41], [443.37, 304.21]], [-1]);
  brick.shape([[431.7, 305.74], [444.86, 306.96], [444.12, 312.35], [431.6, 311.92]]);
  brick.shape([[451.52, 307.22], [470.82, 308.16], [469.12, 312.87], [450.83, 311.81]]);
  pave([[468.32, 310.32], [464.9, 321.6], [459.2, 337.4], [437.1, 375.35]]);
  // Fit the T joint to the near edge of the Freemason flags.
  const north = edgeFrame(freemasonWalk[2], freemasonWalk[3]);
  const fenWalk = path(1324740285), aisles = path(1324828938);
  const firstFlag = downtown.length;
  pave([north.point(6.87, 1.2), ...fenWalk, [469.42, 299.37]]);
  downtown[firstFlag].startCut = skew(downtown[firstFlag], freemasonWalk.slice(2, 4));
  const aisleWalk = fenchurchAisles(avenues, { mass, paving, shadows, drains },
    aisles, roads, pave, freemasonWalk, fenWalk);
  // Turn into the end of the parking aisle clear of the tree on the bend.
  const aisle = road(1285433578)[5];
  pave([[469.42, 299.37], [467.58, 300.58], [455.28, 300.12], [453.68, 298.49],
    [aisle[0], aisle[1] + 2.3]]);
  // Continue the last Mariner tangent along the open parcel, ending
  // opposite the last full flag before the survey boundary.
  const marinerWalkway = path(1324831936);
  const last = edgeFrame(...marinerWalkway.slice(-2));
  pave([...marinerWalkway, last.point(last.length + 28.8)]);
  trimRamp(avenues.landings.find(l => l.crossing === 1368404383), marinerWalkway, 2);
  // Pick up the next mapped sidewalk across the service drive.
  // Run the scored apron through the mouth, with both curbs dropped.
  const lane = roads.get(1581841728);
  const mouth = edgeFrame(lane.pts[3], lane.pts[2]);
  const continuation = edgeFrame(...path(1324831934).slice(0, 2));
  const near = [502.38, 313.51], far = continuation.point(3.62, -0.59);
  // End both walks on the sides of the far landing. Its width and
  // heel come from the same crossing cut as the granite warning sill.
  const farRamp = avenues.eastRamps.find(r => r.id === 1368404383 && r.last);
  const marinerRamp = edgeFrame(...farRamp.run);
  const half = farRamp.width / 2;
  pave([near, [487.6, 312.14], marinerRamp.point(1.2, half)]);
  downtown.at(-1).endCut = skew(downtown.at(-1), farRamp.run);
  // Fan three joints round the inside of the bend. The outer flags
  // follow the curb while the inner ones cover the mapped path turn.
  const bendWalk = edgeFrame(turn[3], turn[4]);
  const joints = [
    d => marinerRamp.point(1.2 + d, -half),
    d => [479.67 + d * 0.41, 311.35 + d * 0.99],
    d => [479.34 + d * 0.95, 312.8 + d * 0.73],
    d => bendWalk.point(2.35, d),
  ];
  avenues.landings.push({ width: 2.4, length: 4.8, at(t, d) {
    const u = t < 3 ? t / 1.5 : 2 + (t - 3) / 1.8;
    const i = Math.min(2, Math.floor(u));
    const a = joints[i](d), b = joints[i + 1](d);
    return a.map((v, k) => v + (b[k] - v) * (u - i));
  } });
  pave([bendWalk.point(2.35), ...turn.slice(4)]);
  serviceApron(avenues, { pts: [mouth.point(10), mouth.point(0)], width: lane.width }, near, far);
  pave([far, continuation.point(23.3, -0.59)]);
  pave([[455.06, 370.7], path(1324826938)[1]]);
  marinerCorners(avenues, { mass, paving, shadows, drains }, roads, [near, far]);
  plant(20602390, [[468, 198], [466, 216], [465, 232], [464, 255], [461, 272], [462, 291],
    [483, 325], [477, 340], [469, 358], [491, 320]]);

  olneyCorners(avenues, mass, plates);
  woodCorners(avenues, { mass, paving, shadows, drains }, woodWest, woodEast, roads.get(690831572), woodWalk,
    { chapelBanks, churchRamp: chapelRamp, woodRamp });
  eastLadders(avenues);
  eastCorners(avenues, mass, shrubs, shadows);
  eastPlanting(plan, mass, shrubs, shadows, lobby, chapelRing, gable, churchWall, frontage,
    { reunion, reunionPaths, garden, postalWall, trees, aisleWalk, courts, landings: avenues.landings });
  return crossingDetails(avenues, mass, plates);
}

// Intersect the centreline and both flag edges with the same straight
// joint. A skew approach can move the joint away from the mapped node.
function meetWalk(run, a, b, start = false) {
  const { at } = run;
  const offset = ([x, z]) => (x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0]);
  const rate = offset(at(1, 0)) - offset(at(0, 0));
  const t = -offset(at(0, 0)) / rate;
  const cut = -offset(at(t, 1)) / rate;
  if (start) {
    run.at = (s, d) => at(s + t, d);
    run.length -= t;
    run.startCut = cut;
  } else {
    run.length = t;
    run.endCut = cut;
  }
}

// The service aisle enters through the west arcade. Use the same
// clipped corner and straight pier line as the surrounding wings.
// The garden paths are inferred between the arcade and existing trees.
function originWalk({ borders, brick, grass, downtown, landings, crossingBed }, mass, paving, ring, drive, pave) {
  const court = [...ring.slice(14, 17), [430, 25.8], ring[18], ...ring.slice(20)];
  const offsets = [];
  // Include the adjacent face at either end so the closing joint is
  // mitred too. Leave a narrow brick margin at the foot of the walls.
  banks(mass, offsets, [court.at(-1), ...court, court[0]], 0, [1], false);
  const inset = d => offsets[0].stations.slice(1, -1).map(at => at(d));
  const width = 2.04, margin = 0.53;
  const loop = inset(margin + width / 2), lawn = inset(margin + width);
  brick.shape(court);
  grass.shape(lawn);
  pave([...loop, loop[0]], width);

  // Extend the arcade floor between the two brick piers to the walk.
  // Cover the round asphalt cap under the beam with full-width flags.
  const west = edgeFrame(court[4], court[5]);
  const left = 1.85 + 0.62, right = 10.8 - 0.62;
  landings.push({ width: right - left, length: 3.8 + margin, files: 5,
    at: (t, d) => west.point((left + right) / 2 - d, t - 3.8) });

  // Cut the garden walk on the two different bearings of the loop.
  pave([[453, 25], [456, 61]], width);
  const link = downtown.at(-1);
  meetWalk(link, lawn[1], lawn[2], true);
  meetWalk(link, lawn[6], lawn[7]);

  // Keep the concrete continuous through the arcade and across the
  // end of the drive. Drop the two banks at the actual flag edges,
  // including the skew across the gutters and the brick headers.
  const { pts } = drive;
  const cut = (a, b, i, start) => {
    const { point, length } = edgeFrame(a, b);
    const run = { at: point, length };
    meetWalk(run, lawn[i], lawn[i + 1], start);
    return d => run.at(start ? run.startCut * d : run.length + run.endCut * d, d);
  };
  const mouth = cut(pts[0], pts[1], 4, true);
  const end = cut(pts.at(-2), pts.at(-1), 6, false);
  const edges = [];
  const sides = [1, -1];
  banks(mass, edges, pts, drive.width, sides, false);
  for (const [i, side] of sides.entries()) {
    const { stations } = edges[i];
    stations[0] = d => mouth(side * (drive.width / 2 + d));
    stations[stations.length - 1] = d => end(side * (drive.width / 2 + d));
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
    for (let j = 1; j < stations.length; j++) forkPans(paving, stations[j - 1], stations[j], side, []);
  }
  const [outer, inner] = edges.map(edge => edge.stations.map(at => at(0)));
  crossingBed.shape([...outer, ...inner.reverse()]);
  return { link, west };
}

// Cut the end flag of a branch parallel to the walk it meets.
function skew(run, [a, b]) {
  return Math.tan(run.turn - Math.atan2(a[1] - b[1], b[0] - a[0]) + Math.PI / 2);
}

// Carry the loading pads to the shutters. Keep a single pour per bay
// in the distant sidewalk layer and score it into paired flags up close.
function worksApron({ walks, landings }, paving, wall, count, depth) {
  const pitch = wall.length / (count + 1); // Last bay is the pedestrian entrance.
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch, width = pitch - 0.16;
    const at = (s, d) => wall.point(x - d, s);
    const half = width / 2;
    walks.shape([at(0, half), at(depth, half), at(depth, -half), at(0, -half)]);
    landings.push({ at, length: depth, width });
    // A narrow iron channel just inside the outer row of granite.
    const grate = (a, b, base, top, tone) => {
      const l = half - 0.32;
      paving.block([at(b, l), at(b, -l), at(a, -l), at(a, l)], { base, top, tone, edges: false });
    };
    grate(depth - 0.55, depth - 0.34, 0, 0.012, FRONTAGE.tires);
    for (const d of [0.39, 0.46, 0.53]) grate(depth - d, depth - d + 0.028, 0.012, 0.016, FRONTAGE.slate);
  }
}

// Keep Lincoln's through walk level across the drive. Both end flags
// finish square to the apron, even though the two walks change bearing.
function worksCourt(avenues, { mass, paving, shadows, drains }, works, drive, north, south, left, right) {
  const { downtown, borders } = avenues;
  const start = south.at(0, 0), end = north.at(north.length, 0);
  const apron = edgeFrame(start, end);
  const edge = [apron.point(0, -1.2), apron.point(0, 1.2)];
  north.endCut = skew(north, edge);
  south.startCut = skew(south, edge);
  const lane = edgeFrame(drive.pts[0], drive.pts.at(-1));
  const throat = d => lane.point(lane.length - 4.8, -d);
  const mouth = serviceApron(avenues, drive, start, end, throat(0));
  driveSill(avenues, paving, start, end, left(0), right(0));
  forkPans(paving, left, right, 1, []);

  const front = edgeFrame(works[10], works[11]), back = edgeFrame(works[12], works[13]);
  const half = drive.width / 2;
  // Trim each branch to the back of the through walk. Leave space
  // for a curb and a brick course between the flags and the lane.
  const branch = (side, walk, ends) => {
    const t = side < 0 ? walk.length - 1.2 : 1.2;
    const join = walk.at(t, -walk.half);
    const bend = lane.point(lane.length - 4.2, side * (half + 1.48));
    const first = downtown.length;
    panels(downtown, [join, bend, ...ends], 1.8);
    downtown[first].startCut = skew(downtown[first], [walk.at(0, 0), walk.at(walk.length, 0)]);
  };
  branch(-1, north, [[467.74, -359.45],
    front.point(front.length * 0.75, 3.2), front.point(front.length * 0.75, 0.14)]);
  branch(1, south, [back.point(back.length * 0.875, 3.2),
    back.point(back.length * 0.875, 0.14)]);

  // Fan the end of the drive into the three-bay pad. Both cuts fall
  // inside the fork in the walks, well short of the two door landings.
  const depth = 6.48, pitch = back.length / 4;
  worksApron(avenues, paving, front, 1, 5.72);
  worksApron(avenues, paving, back, 3, depth);
  const leftCut = pitch * 1.36, rightCut = 3 * pitch - 0.08;
  const head = d => back.point(leftCut + (rightCut - leftCut) * (0.5 - d / drive.width), depth);
  const length = edgeFrame(throat(0), head(0)).length;
  const at = (t, d) => {
    const a = throat(d), b = head(d);
    return a.map((v, i) => v + (b[i] - v) * t / length);
  };
  avenues.walks.shape([throat(half), head(half), head(-half), throat(-half)]);
  avenues.landings.push({ at, length, width: drive.width, files: 4 });

  // Drop the stones at the apron and again before the loading court.
  // The inlet frames share their end joints with the gutter pours.
  for (const side of [-1, 1]) {
    const toe = d => mouth(side * (half + d));
    const tail = d => throat(-side * (half + d));
    const stations = [toe, tail];
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
    const first = drains.length;
    eastGutter(avenues, paving, shadows, drains, toe(0), tail(0), side, 0);
    const inlets = drains.slice(first);
    forkPans(paving, toe, tail, side, inlets);
    for (const [x, z, turn] of inlets) inletApron(paving, [x, z, side > 0 ? turn : turn + Math.PI]);
  }
}

// Join the two sidewalks behind the works lawn. The long window wall
// turns at the middle pier, so the paving follows both wall bearings.
// Cut the end flags against the inner edges of the existing walks.
function worksWalk({ downtown, brick, grass }, pave, works, lincoln, church) {
  const left = edgeFrame(...lincoln), right = edgeFrame(...church);
  const wall = edgeFrame(works[10], works[9]);
  const wing = edgeFrame(works[9], works[8]);
  const start = left.point(left.length - 3.8, -1.2), end = right.point(3.8, -1.2);
  const corner = wall.point(0, -6.42);
  const pier = wall.point(wall.length, -6.42);
  const first = downtown.length;
  pave([start, corner, pier, end], 2.16);
  downtown[first].startCut = skew(downtown[first], lincoln);
  downtown.at(-1).endCut = skew(downtown.at(-1), church);

  // Keep the paving under the scored walk, with turf up to the
  // brick margins and the original service court open at the west.
  brick.shape([lincoln[1], start, corner, pier, end, [518.62, -329.14],
    [519.18, -337.24], wing.point(27), works[9], works[10], [463.4, -346.4], [446, -340]]);
  grass.shape([start, corner, pier, end, [512.46, -283.42], [512.12, -279.07],
    [462.82, -268.26], [459.53, -273.24]]);
  return [wall, wing];
}

// Follow the Fenchurch stones around the corners without dropping
// them at each tangent. The two ramps turn slightly relative to one
// another, so take the ends of each sill from its own crossing cut.
function marinerCorners(avenues, surfaces, roads, drive) {
  const { paving, shadows, drains } = surfaces;
  const fen = roads.get(20602390);
  const { eastRamps, borders, crossingBed } = avenues;
  const [near, far] = eastRamps.filter(r => r.id === 1368404383);
  const sill = ({ run, width, first }, side) => {
    const { point, length } = edgeFrame(...run);
    return point(first ? length : 0, side * width / 2);
  };
  // Offset both banks before extending the ends round the junction.
  const edges = (pts, width) => {
    const runs = [];
    banks(paving, runs, pts, width, [-1, 1], false);
    return runs.map(({ stations }) => stations.map(at => at(0)));
  };
  const [inner, outer] = edges([[486.8, 192], [475.55, 301.3]], fen.width);
  const [tight, lawn] = edges([[473.48, 311.2], fen.pts[2], fen.pts[3], [451.54, 366.2]], fen.width);
  const mariner = roads.get(20601560);
  const [green, shops] = edges([[486.16, 306.73], [503.19, 308.1]], mariner.width);
  const [verge, opposite] = edges([[509.42, 308.58], [528.94, 310.18]], mariner.width);
  const [court] = edges([[452.59, 304.92], [454.99, 305.11], [467.83, 305.59]], roads.get(20593724).width);

  const channel = (points, side, raised = true, runs = borders) => {
    banks(paving, runs, points, 0, [side], raised);
    const { stations } = runs.at(-1);
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i], inlets = [];
      // Trim the square road ends and the old rounded path cap
      // inside the bend to the face of the jointed gutter.
      crossingBed.shape([a(0), b(0), b(-1.8), a(-1.8)]);
      eastGutter(avenues, paving, shadows, inlets, a(0), b(0), side, 0);
      forkPans(paving, a, b, side, inlets);
      for (const [x, z, turn] of inlets) inletApron(paving, [x, z, side > 0 ? turn : turn + Math.PI]);
      drains.push(...inlets);
    }
  };
  // Close the stopped end beneath Freemason in one continuous run.
  // Set the nose back from the walk and cover the old asphalt cap
  // with the concrete shoulder between the curb and the flags.
  const axis = edgeFrame(fen.pts[0], fen.pts[1]);
  const arc = r => Array.from({ length: 13 }, (_, i) => {
    const angle = i * Math.PI / 12;
    return axis.point(0.86 - r * Math.sin(angle), -r * Math.cos(angle));
  });
  const nose = arc(fen.width / 2);
  avenues.walks.shape([...nose, ...arc(fen.width / 2 + 1.04).reverse()]);
  channel([[462.42, 303.03], [469.27, 303.27], [470.58, 302.92], [471.35, 302.19],
    ...inner.reverse(), ...nose, ...outer, [479.63, 302.04], [480.22, 302.38], sill(near, -1)], 1);
  channel([...lawn.reverse(), [477.53, 311.03], [478.15, 310.29], [479.04, 309.95], sill(far, -1)], -1);

  channel([...court, [469.45, 308.29], [469.98, 309.14], tight[0]], -1);

  // The pavement pinches against the inside of the bend and the
  // service drive. Keep these sections flush with the brick edging.
  channel(tight, -1, false);
  // Join the pans across each ramp without raising the lip through
  // the crossing. Keep both existing grates beside the ladder.
  for (const [ramp, side] of [[near, 1], [far, -1]]) {
    gutterPans(paving, [sill(ramp, -1), sill(ramp, 1)], side, 0, []);
  }
  const street = edgeFrame(mariner.pts[1], mariner.pts[2]);
  const north = [sill(near, 1), shops[1], opposite[1]];
  const south = [sill(far, 1), green[1]];
  // The skew cut is slightly inside the OSM carriageway. Keep
  // the original drain seats, but start the standing curb behind
  // the channel and beyond the full width of the crossing.
  channel(north, 1, false, []);
  const middle = edgeFrame(mariner.pts[2], mariner.pts[3]);
  const bank = mariner.width / 2 + 0.025;
  banks(paving, borders, [street.point(3.08, bank), street.point(street.length, bank),
    middle.point(24.02, bank)], 0, [1]);
  channel(south, -1, false);
  channel(verge, -1, false);
  driveSill(avenues, paving, drive[1], drive[0], verge[0], green[1]);
  gutterPans(paving, [green[1], verge[0]], -1, 0, []);

  // Start the raised banks beyond the scored apron, on the next
  // OSM segment where the drive changes bearing.
  const lane = roads.get(1581841728);
  const driveAxis = edgeFrame(lane.pts[2], lane.pts[1]);
  const apron = edgeFrame(...drive);
  const [x, z] = apron.point(0, -1.2), [u, v] = apron.point(1, -1.2);
  const beyond = ([a, b]) => (b - z) * (u - x) - (a - x) * (v - z);
  for (const side of [-1, 1]) {
    const edge = t => driveAxis.point(t, side * (lane.width / 2 + 0.025));
    const start = (0.44 - beyond(edge(0))) / (beyond(edge(1)) - beyond(edge(0)));
    channel([edge(start), edge(17)], side);
  }
  marinerBanks(avenues, surfaces, north, [south, verge], lane,
    [outer.at(-1), [479.63, 302.04], [480.22, 302.38], sill(near, -1)]);
}
