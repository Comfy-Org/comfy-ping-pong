import { edgeFrame } from '../landmarks/Frontage.js';
import { churchyardWalk } from './ChurchyardWalk.js';
import { courtTurn, northCorners, shopWalk } from './NorthCorners.js';
import { carriagewayEdges } from '../Median.js';
import { collegeAprons, shopApron } from './NorthLandings.js';
import {
  avenueWell, collegeFront, collegePassage, courtFrontage, cumberlandGarden, deckLanding, hotelLanding,
  shopPassage, shopPaving, tazewellGarden, theatreWalk, vergeFlags, visitorLanding,
} from './NorthPaving.js';
import { arcadeBand, avenueBank, avenueGutter, cumberlandBank, cumberlandWell, northGutter, towerApron } from './NorthVerges.js';
import { banks, panels } from './WalkRuns.js';

// Each service crossing needs its own driveway for the gutter cuts.
export const northDrives = new Map([
  [1216906647, 834863888], [1493526850, 20593408], // deck entrances
  [1216905202, 1057592543], // churchyard exit
]);
export const northCrossings = [
  1492978530, 1492978532, 1492978533, // College Place at Boush
  392769211, 1492978538, 1492978540, 1492978541, 1492978543, // west end of the shop row
  1492977167, 1492977168, 1492977166, 613609609, 1492977165, // arts block and theatre
  1216905205, 1216905209, ...northDrives.keys(), // skew crossing fitted in ChurchyardWalk
  611704395, // Bank Street into the memorial forecourt
];

// Taper the paired flags and both brick courses to the hotel pier.
// Share the narrow mitre and pick up the full-width walks on their cuts.
function hotelBend(entry, [first, last], exit) {
  const cut = (a, b) => Math.tan((a.turn - b.turn) / 2);
  const start = d => entry.at(entry.length + d * cut(entry, first), d);
  const end = d => exit.at(d * cut(exit, last), d);
  const at = first.at;
  const corner = offset => {
    const d = offset * 0.87 / first.half;
    return at(first.length + d * cut(first, last), d);
  };
  for (const [run, a, b] of [[first, start, corner], [last, corner, end]]) {
    run.startCut = run.endCut = 0;
    run.promenade = true;
    run.at = (t, d) => {
      const p = a(d), q = b(d);
      return p.map((v, i) => v + (q[i] - v) * t / run.length);
    };
  }
}

// The lane behind the Tazewell walk has two staggered openings
// into the court. Trace the actual building returns so the herringbone
// ends at the walls and the existing street apron stays uninterrupted.
function shopCourt(plan, mass, clay, grass, trim, gutter) {
  const ring = id => plan.buildings.find(b => b.id === id).ring;
  const west = ring(408624583), east = ring(408624582), back = ring(408624579);
  const side = ring(408624581), wing = ring(408624584);
  const front = edgeFrame(west[1], east[3]);
  const terrace = ring(408624578);
  const right = [front.point(front.length, 0.67), east[2], east[1], side[0]];
  const left = [wing[3], wing[2], wing[1], west[3], west[2], front.point(0, 0.67)];
  // Wrap the recessed bay opposite the lawn. Cut the west end
  // back on a diagonal to keep the whole return inside the survey.
  const end = edgeFrame(terrace[2], terrace[1]).point(2.2);
  const lawn = [[-267, 551.8], [-260.2, 551.8], [-259.1, 550.7]];
  const court = [...right, back[2], back[1], back[0], terrace[3], terrace[2], end,
    ...lawn, [-259.1, 524.56]];
  grass.shape([[-287.8, 543], [-276.4, 552.6], ...lawn, [-259, 543]]);
  clay.shape([...court, ...left]);
  // Flush stone channels flank the passage. Keep the two
  // catch basins on the wall side, leaving the full centre clear.
  const runs = [];
  banks(mass, runs, court, 0, [-1], false);
  banks(mass, runs, left, 0, [-1], false);
  for (const [i, { stations }] of runs.entries()) {
    trim.curbBorder({ stations, width: 0 });
    const ends = i ? stations.slice(-2) : stations.slice(0, 2);
    gutter({ stations: ends.map(at => d => at(0.22 - d)) }, { frameInlets: true });
  }
  // Centre each stone pad on the corresponding pair of service doors.
  const pad = (a, b, loading = false) => {
    const { length, point } = edgeFrame(a, b);
    const x = length * (loading ? 0.5 : 0.25);
    const width = loading ? Math.min(2.74, length - 0.32) : 2;
    trim.landing({ at: (t, d) => point(x - d, t), length: loading ? 1.54 : 1.03, width });
  };
  pad(east[1], east[2], true);
  pad(side[0], side[1]);
  pad(back[1], back[2]);
  pad(west[2], west[3]);
  pad(wing[0], wing[1], true);
}

// The downtown slab batch keeps the concrete flush. Only the short
// runs of kerbstones rise above grade, dropping at every open end.
export function northWalks(plan, avenues, mass, { clay, trim, drains, gutter }) {
  const { downtown, borders, brick, grass, crossingBed, trees, landings, yellow, white } = avenues;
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
    return downtown.slice(start);
  };
  const shop = (points, width) => shopWalk(clay, borders, mass, points, width);
  const curb = (r, points, side) => banks(mass, borders, points, r.width, side ? [side] : undefined);
  const drained = (r, points, side) => {
    curb(r, points, side);
    const bank = borders.at(-1);
    northGutter(mass, drains, bank.stations, side);
    return bank;
  };
  const apron = (r, points, depth) => brick.ribbon(points, r.width + 2 * depth, false);
  // Keep the original asphalt visible across the through walks.
  const drive = (r, points = r.pts) => crossingBed.ribbon(points, r.width, false);

  // College Place. Carry the Granby flags to the splayed entrance,
  // then change to clay where the shallow west thresholds pinch the walk.
  const college = road(20612320), service = road(408624590);
  const dogleg = [[-265.3, 428.49], ...college.pts.slice(2, 5).reverse(), [-204, 426.32]];
  // Close the missing stretch from the Boush crossing to the dogleg.
  // The wide mouth narrows asymmetrically. Use the same edges for
  // the asphalt, stone and clay to suppress both round road ends.
  const collegeNorth = [[-290.6, 424.27], [-285.3, 424.86], [-280.2, 424.82],
    [-275, 424.88], [-270.3, 425.6], [-265.3, 425.94]];
  const collegeSouth = [[-290.6, 431.79], [-285.3, 431.93], [-280.2, 431.8],
    [-274.9, 431.38], [-270.3, 431.1], [-265.3, 430.99]];
  crossingBed.shape([...collegeNorth, ...collegeSouth.slice().reverse()]);
  // Leave the crossing flush and meet the start of the Granby taper
  // once the verge is deep enough for the standing stones.
  banks(mass, borders, collegeNorth.slice(0, 2), 0, [1], false);
  banks(mass, borders, collegeNorth.slice(1, 4), 0, [1]);
  const walk = path(1492978535);
  pave(walk.slice(0, 2));
  clay.shape([...collegeNorth, [-265.3, 421.75], [-290.6, 422]]);
  // A continuous apron turns under the clipped corner and runs
  // back to the door reveals. Both ladder landings stay at grade.
  clay.shape([...collegeSouth, [-265.3, 435.08], [-285.48, 435.48], [-288.28, 438.14],
    [-288.28, 509.15], [-285.06, 512.1], [-290.76, 513.02], [-292.42, 434.63],
    [-294.04, 433.42], [-292.28, 431.79]]);
  banks(mass, borders, [[-290.6, 432.37], [-285.3, 432.48], [-280.2, 432.35],
    [-274.9, 431.93], [-270.3, 431.65], [-265.3, 431.55]], 0, [-1], false);
  shop([[-290.14, 438.1], [-290.15, 508.16]], 1.88);
  apron(college, dogleg, 7.6);
  apron(service, service.pts, 1.32);
  const collegeShops = [[-265.3, 432.55], [-234.23, 432.12], [-230.75, 431.57]];
  shop(collegeShops, 1.94);
  drive(college, dogleg);
  drive(service);
  const collegeEdge = collegeAprons({ mass, borders, trim, gutter, pave, crossingBed }, collegeSouth, walk, service);
  collegePassage(plan, mass, clay, trim, collegeEdge, collegeShops);
  const heights = plan.buildings.find(b => b.id === 408624593).ring;
  collegeFront(mass, clay, borders, edgeFrame(heights[9], heights[10]), collegeSouth, edgeFrame(walk[1], walk[2]));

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
  const start = edgeFrame(w[2], [-289.07, 519.39]).point(2.45), stop = [-183, 519.94];
  apron(west, [start, w[2], w[3], stop], 5.8);
  const arcade = drained(west, [start, w[2], w[3], stop], 1);
  const shopBank = drained(west, [start, w[2], [-218.1, 519.85]], -1);
  const laneBank = drained(west, [[-211.9, 519.87], stop], -1);
  // The crossing landings own the full turning squares at Boush.
  // Begin both files of concrete at the far edge of those squares.
  const arcadePath = path(1492978539);
  const afterTurn = (a, b) => edgeFrame(a, b).point(1.6);
  const [storeWalk, marketWalk] = pave([afterTurn(...arcadePath), arcadePath[1],
    [-218, 514.62], [-212, 515.25], [-183, 515.29]]);
  arcadeBand(clay, trim, [storeWalk, marketWalk], arcade);
  deckLanding(mass, trim, plan.buildings.find(b => b.id === 408624594).ring, marketWalk);
  const shopStart = [-259.2, 523.67];
  const [garden] = pave([afterTurn(path(408624567).at(-1), shopStart), shopStart]);
  const shade = [[-282, 529], [-269, 529]];
  tazewellGarden(mass, clay, trim, garden, shade, [storeWalk, marketWalk], arcade);
  const laneWest = [-217.46, 523.79], laneEast = [-212.62, 523.39];
  shopPaving(mass, clay, trim, shopBank, shopStart, laneWest);
  const keys = shopApron(clay, mass, laneWest, laneEast, shopBank, laneBank);
  shopPassage(plan, mass, { clay, trim, borders, crossingBed }, keys);
  shopCourt(plan, mass, clay, grass, trim, gutter);
  shop([laneEast, [-183, 523.48]], 1.14);
  grass.shape([[-287.8, 526], [-259, 526], [-259, 543], [-287.8, 543]]);

  const east = road(20601621), e = east.pts;
  const row = [[-151.5, 525.64], e[2], [-93.2, 522.97]];
  apron(east, row, 4.86);
  const front = plan.buildings.find(b => b.id === 408721995).ring;
  const theatre = theatreWalk({ mass, borders, clay, crossingBed, gutter, pave, bars: avenues.bars },
    east, edgeFrame(front[3], front[4]));
  // Keep the opposite bank flush where the path hugs the road.
  const pinch = [-137.5, 525];
  banks(mass, borders, [[-157.1, 525.89], pinch], east.width, [-1], false);
  const flush = borders.at(-1);
  curb(east, [pinch, ...row.slice(1)], -1);
  const artsBank = borders.at(-1);
  for (const bank of [flush, artsBank]) gutter(bank, { frameInlets: true });
  // The straight OSM link clips the gutter at the west end.
  const shopLine = [[-151.5, 530.28], [-124, 529.46], path(1217203291)[1]];
  shop(shopLine);
  clay.shape([flush.stations[0](0), ...artsBank.stations.map(at => at(0)),
    ...shopLine.slice().reverse(), [-157, 529.91]]);

  // Cumberland. Pick up the brick and concrete at the last garden
  // return, then turn both walks along the deck and parking court.
  const bend = road(403879018), b = bend.pts;
  const turn = [[273.92, 428.55], ...b.slice(7)];
  apron(bend, turn, 5.6);
  const deckEnd = [258.46, 509.6], courtEnd = [270.57, 508.8];
  pave([[264.15, 428.63], [264.19, 435.1], [261.1, 443.17], [259.64, 449.12],
    [258.7, 456.14], [258.29, 461.1], deckEnd]);
  const deckWalk = downtown.at(-1);
  pave([deckEnd, path(1216905209).at(-1)]);
  const entrance = edgeFrame([281.86, 425.58], [276, 438.56]);
  const [courtApproach] = pave([entrance.point(7.1), [276, 438.56], [273.9, 443.97], [272.42, 448.32],
    [271.35, 452.67], [270.48, 461.37], courtEnd]);
  const courtWalk = downtown.at(-1);
  pave([courtEnd, [270.93, 513.6], path(1216905206)[1]]);
  const aisle = road(410896380), mouth = road(410896383);
  const driveAxis = edgeFrame(mouth.pts[1], mouth.pts[0]);
  cumberlandGarden(mass, { grass, clay, landings, borders }, aisle, driveAxis, courtApproach);
  const fork = road(1180780303), link = road(1180780302);
  const neck = { borders, crossingBed, drains, bend };
  cumberlandBank(neck, mass, -1, [273.27, 429.96], fork, [[264.44, 515.7], fork.pts[1]]);
  const lead = edgeFrame(b[6], b[7]).point(6.98);
  const driveStart = cumberlandBank(neck, mass, 1, lead, link, [[265.63, 515.7], link.pts[4], [268.66, 522.72]]);
  const courtEntry = {
    approach: courtApproach, driveAxis, walk: edgeFrame(...path(1324826950)),
    start: driveStart, half: mouth.width / 2, white, yellow,
  };
  brick.shape([[255.11, 509], [276.61, 509], [287, 519.3], [303.34, 518.05],
    [305.67, 549.02], [288.4, 541.3], [257.4, 537]]);
  const spur = path(1216905206);
  pave([spur[1], spur[0]]);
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
  const bankLip = [[36.45, 606.62], wide.pts[2]];
  // Step through the two changes of width without dropping the
  // granite mid-block. The last stone meets the Bank drive return.
  const avenue = (side, start, end) => avenueBank(avenues, mass, gutter, side, [
    [narrow, [start, [100.46, 583.03]]],
    [slip, [slip.pts[0], slip.pts[1], [77.22, 590.94]]],
    [wide, [wide.pts[0], wide.pts[1], wide.pts[2], end]],
  ]);
  const garageCurb = avenue(-1, [132.49, 572.18], bankLip[0]);
  const westLip = [[148.91, 566.56], [137.53, 570.46]];
  curb(narrow, westLip, -1);
  const talbotBank = borders.at(-1);
  gutter(talbotBank, { frameInlets: true });
  const courtRamp = landings.find(l => l.crossing === 1493526846);
  const verge = [[125.2, 564.6], [126.11, 568.92], [98.16, 578.99]];
  courtFrontage(mass, clay, talbotBank.stations, garageCurb, courtRamp, verge);
  const eastLip = [[156.65, 563.98], d[10]];
  curb(deck, [[279.92, 547.46], ...d.slice(1, 11), eastLip[0]], -1);
  // The garage verge narrows as the avenue bends away from Talbot.
  // Cut the passages on whole paving bays between the existing trunks.
  const deckRim = borders.at(-1).stations.slice(-5);
  gutter({ stations: deckRim }, { frameInlets: true });
  const [talbotWalk, shopRow] = pave([...path(1216906648), path(1216906649)[1], ...path(1216906650).slice(1)]);
  vergeFlags(trim, talbotWalk, deckRim, [1, 6]);
  vergeFlags(trim, shopRow, deckRim, [5]);
  const deckTrees = [[162, 554], [175, 550], [188, 548]];
  for (const [i, tree] of deckTrees.entries()) avenueWell(mass, tree, i ? shopRow : talbotWalk);
  // The roof follows the City Hall diagonal. Continue the same brick
  // bond to the display cases and square off the walk under both lifts.
  const south = plan.buildings.find(b => b.id === 407402143).ring;
  // The deck wall and the Cumberland flags converge near the fork.
  // Fit the brick to the actual wall, with a header at its foot.
  const wall = edgeFrame(south[10], south[11]);
  const edge = t => deckWalk.at(t, -deckWalk.half);
  clay.shape([south[10], edge(-4), edge(deckWalk.length), south[12], south[11]]);
  trim.curbBorder({ width: 0, stations: [0, wall.length].map(t => d => wall.point(t, d)) });
  const shopsFront = edgeFrame(south[26], south[27]);
  const at = shopsFront.point;
  clay.shape([at(0), at(shopsFront.length - 4.5), at(shopsFront.length - 2.1, 6.3), at(0, 6.3)]);
  for (const i of [24, 18]) {
    const wall = edgeFrame(south[i], south[i + 1]);
    const x = wall.length / 2;
    pave([wall.point(x), wall.point(x, i === 24 ? 4.15 : 3.8)], 4.26);
  }
  // Round the drives into the surveyed street edges. Both the
  // asphalt cut and the stone follow the same skewed quarter ellipse.
  const flare = (point, side, sill, start, bend, end) => {
    const edge = side * 1.9;
    const q = point(bend, edge);
    const arc = Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI / 16;
      const p = point(start + (bend - start) * Math.sin(a), edge);
      return p.map((v, j) => v + (end[j] - q[j]) * (1 - Math.cos(a)));
    });
    banks(mass, borders, [point(sill, edge), ...arc], 0, [side]);
    gutter(borders.at(-1));
    crossingBed.shape([point(start), ...arc, point(bend + 0.6)]);
  };
  const garageWalk = bankApproach({ road, path, pave, shopsFront, bankLip, wide, returnRoad },
    { downtown, landings, borders, brick, crossingBed }, mass);
  vergeFlags(trim, garageWalk, garageCurb);

  // The Talbot driveway joins City Hall at a skew. Ease both banks
  // into the avenue, holding the narrower throat across the ladder.
  const talbot = road(834863888);
  const talbotAt = edgeFrame(talbot.pts[0], talbot.pts[2]).point;
  // Hold the garage flare behind both ramp lips. A straight cut from
  // the door to the centreline would paint over the two warning tiles.
  const [left, right] = landings.filter(r => r.crossing === 1216906647);
  crossingBed.shape([[143.42, 552.32], [150.91, 548.47],
    right.at(right.length, -right.width / 2), right.at(right.length, 0),
    left.at(left.length, 0), left.at(left.length, left.width / 2)]);
  for (const [side, lip, width] of [[-1, westLip, narrow.width], [1, eastLip, deck.width]]) {
    flare(talbotAt, side, 3.87, 7.18, 10.65, edgeFrame(...lip).point(0, side * width / 2));
  }
  drive(talbot);
  crossingBed.shape([[257.42, 525.9], [260.13, 529.42], [260.07, 533.99], [252.7, 535.08]]);
  banks(mass, borders, [[257.24, 537.2], [259.27, 536.84], [260.88, 535.54], [261.51, 534.11]], 0, [-1]);
  grass.shape([[42, 592.81], [54.67, 588.63], ...verge, [74.52, 585.92], [58.17, 589.6], [42.6, 595.14]]);
  grass.shape([[157, 553.1], [171.37, 548.99], [207.57, 544.36], [230, 542.36],
    [230, 543.12], [205.92, 546.02], [177.2, 552.9], [158.77, 558.77]]);

  // MemorialCourt fits the brick walk and granite curb to the steps.
  const memorial = road(47972859), m = memorial.pts, courtSt = road(1070288656);
  const hotel = road(1063536192), h = hotel.pts;
  brick.ribbon([...m.slice(1), ...courtSt.pts.slice(1), ...h.slice(1)], 21, false);
  // City Hall changes road records here, but the visitor centre curb
  // continues uninterrupted between the crossing and the driveway.
  const visitorBank = drained(courtSt, [[108.58, 596.42], m[6], courtSt.pts[1], [133.25, 587.78]], -1);
  const courtBank = drained(courtSt, [[144.27, 583.93], courtSt.pts[4], [173.24, 572.79]], -1);
  const crossingEnd = [109.49, 602.09], museumEnd = path(611704393)[0];
  const visitor = plan.buildings.find(b => b.id === 407402097);
  const axis = edgeFrame(crossingEnd, museumEnd);
  const [brickStart, brickEnd] = visitorLanding(mass, clay, trim, visitor.ring, visitorBank, axis);
  pave([crossingEnd, brickStart]);
  const courtRoad = road(20606622);
  curb(courtRoad, [[141.99, 593.76], [145.9, 604.78]], 1);
  const courtSurfaces = { landings, borders, crossingBed, brick, gutter, drains, path, pave };
  courtTurn(courtSurfaces, mass, brickEnd, visitorBank, courtBank, borders.at(-1));
  drive(road(1216908588));

  // The grass strip sits between the two carriageways. Stop the
  // raised edges before the staggered crossing refuge at Court.
  const median = [[39.9, 615.74], [64, 606.35], [78, 600.41], [95, 594.1], [105, 589.57], [128, 581.61]];
  const half = 1.89;
  grass.ribbon(median, 2 * half, false);
  // Turn the flush brick edging around the end of the lawn. Use
  // the two corners of the final strip as the ends of the ellipse.
  const lawn = edgeFrame(...median.slice(-2));
  const cap = Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 12;
    return lawn.point(lawn.length + 2.45 * Math.sin(a), half * Math.cos(a));
  });
  grass.shape(cap);
  banks(mass, borders, [lawn.point(0, half), ...cap, lawn.point(0, -half)], 0, [1], false);
  curb(memorial, [[38.96, 622.97], ...m.slice(1)], 1);
  avenueGutter(mass, avenues.walks, gutter, borders.at(-1).stations, 1);
  curb(courtSt, [m[6], [133.83, 587.58]], 1);
  gutter(borders.at(-1), { frameInlets: true });
  avenue(1, [133.22, 571.92], [36.28, 606.69]);
  curb(returnRoad, [[24.42, 611.55], [19.08, 613.74]], 1);
  curb(returnRoad, [[13.66, 615.83], [5.6, 618.72]], 1);
  // Trim the diagonal ramp ends at the edges of the carriageways.
  drive(returnRoad, returnRoad.pts.slice(0, 3));
  drive(courtSt, courtSt.pts.slice(1, 5));
  drive(narrow, narrow.pts.slice(0, 3));
  drive(courtRoad, courtRoad.pts.slice(-3));
  const plant = (at, size, i) => {
    grass.disc(...at, 1.27);
    trees.push({ id: 407402659 + i, at, size, spreading: true, clearance: 3.2 });
  };
  for (const [i, at] of [[43, 614.51], [56, 609.44], [69, 604.42], [82, 599.8],
    [96, 593.67], [110, 587.85], [124, 583.02]].entries()) {
    cumberlandWell(mass, at);
    plant(at, 0.87, i + 2);
  }
  const garageTrees = [[49, 592.38], [62.68, 587.1], [80.5, 582.16], [95, 577.46], [109, 572.57], [121, 568.55]];
  for (const at of garageTrees) avenueWell(mass, at, garageWalk);
  for (const [i, at] of [...garageTrees, [114, 604.49], [24.65, 620.81]].entries()) plant(at, 0.81, i + 9);

  // Upper bank of the divided road, interrupted by the tower drives.
  const towers = path(611925122);
  const towerBank = drained(hotel, [[180.88, 569.94], ...h.slice(1, 5), [215.91, 563.77]], -1);
  curb(hotel, [[222.01, 563.33], ...h.slice(6)], -1);
  const hotelBank = borders.at(-1);
  // Stop at the last full span inside the retained survey.
  northGutter(mass, drains, hotelBank.stations.slice(0, 3), -1);
  const westIn = [177.66, 578.41], westOut = [182.58, 577];
  const eastIn = [218.46, 571.59], eastOut = [222.75, 571.36];
  const [westApproach] = pave([towers[9], westIn]);
  const [towerWalk, entryWalk] = pave([westOut, towers[6], [198.34, 573.5]]);
  hotelLanding(mass, trim, trees, plan.buildings.find(b => b.id === 407402202), entryWalk);
  const bendWalks = pave([[198.34, 573.5], [205, 571.9], [208.9, 572.02]]);
  const [hotelWalk] = pave([[208.9, 572.02], eastIn]);
  hotelBend(entryWalk, bendWalks, hotelWalk);
  const [eastWalk] = pave([eastOut, towers[3], towers[2], [291.16, 576.05]]);
  const eastDrive = road(611925121);
  drive(eastDrive);
  const towerDrive = road(611925123);
  drive(towerDrive, [[180.83, 579.71], ...towerDrive.pts.slice(1)]);

  const aprons = { trim, crossingBed, borders, brick, gutter };
  towerApron(aprons, mass, towerDrive, towerWalk, westApproach, courtBank, towerBank);
  towerApron(aprons, mass, eastDrive, eastWalk, hotelWalk, towerBank, hotelBank);

  // Join the staggered Tazewell corners. Stop each raised run short
  // of the diagonal ramps and keep the brick flush across the joins.
  const spine = road(1217201552);
  const block = edgeFrame(spine.pts[7], spine.pts[6]);
  const startShop = block.point(4.29), endShop = block.point(block.length - 3.04);
  const shops = [[-167.11, 581], ...spine.pts.slice(4, 7), startShop];
  apron(spine, shops, 5.5);
  apron(west, [stop, ...w.slice(4)], 4.5);
  apron(east, [e[0], e[1], row[0]], 4.5);
  // Both curb lines are fitted to their respective bays in GranbyStreet.
  // Continue the lane pair beyond the core marking pass, ending
  // short of both the College turn and the skew Tazewell crossing.
  for (const side of [-1, 1]) {
    const line = offset => [block.point(5.2, offset * side), block.point(block.length - 3.85, offset * side)];
    yellow.ribbon(line(0.135), 0.115, false);
    white.ribbon(line(spine.width / 2 - (side < 0 ? 0.55 : 0.32)), 0.14, false);
  }
  // GranbyStreet fits the next run to the two offset Brooke ramps.
  curb(west, [stop, [-178.4, 520]]);
  pave([[-183, 515.29], path(1492977167).at(-1)]);
  // Turn the flags clear of the projecting shop corner, overlapping
  // the last brick header and both existing landing fans.
  shop([[-183, 523.48], path(1492977169)[0]], 1.14);
  pave([[-174.57, 523.52], [-174.49, 529.23]]);
  pave([[-172.9, 496.57], [-172.84, 511.9], path(1492977167).at(-1)]);
  // Only trim pavement inside the staggered junction. The straight
  // shop block already has a full road bed and painted lane lines.
  drive(spine, [...spine.pts.slice(4, 7), endShop]);
  drive(west, [stop, ...w.slice(4)]);

  // Carry the grass to the back of the boulevard walk. The diagonal
  // fork and both crossing landings sit on the same brick corner.
  const yardFork = path(1324826981);
  grass.shape([[305, 445], [306, 416], [315, 405], [349.8, 411.2],
    yardFork[0], ...yardFork.slice(2), path(1216905201)[0],
    [334, 518], [309, 518]]);
  const marketLip = [[328.2, 398.3], [340.9, 401.15], [348.7, 402.25],
    [366.8, 404.08], [373.45, 404.8]];
  const marketCorner = [[378.22, 405.3], [379.31, 405.98], [379.9, 407.1], [380.2, 410.1]];
  const boulevardLip = [[380.53, 415.18], [380.88, 421.6], [381.38, 431.9],
    [381.38, 443.74], [380.78, 453.85], [379.84, 465.26]];
  // Carry the gutter and clay verge to the bend in the garden walk.
  // The two ways share a station where the mapped lane count changes.
  const approach = carriagewayEdges(road(1493537471));
  const churchBend = carriagewayEdges(road(690929536));
  const outer = [...approach.right, ...churchBend.right.slice(1)];
  const inner = [...approach.left, ...churchBend.left.slice(1)];
  const lip = outer.slice(1).map(at => at(0)).filter(([, z]) => z < 539);
  for (const run of [marketLip, marketCorner, [...boulevardLip, ...lip]]) banks(mass, borders, run, 0, [-1]);
  brick.shape([boulevardLip.at(-1), ...lip, ...yardFork.slice(3).reverse()]);
  const northboundBank = carriagewayEdges(road(1557835889)).left;
  grass.shape([...inner.map(at => at(0.28)), ...northboundBank.map(at => at(0.28))]);
  white.ribbon(outer.map(at => at(-0.32)), 0.14, false);
  yellow.ribbon(inner.map(at => at(-0.32)), 0.14, false);
  // Keep three lanes straight through both flares. Start each extra
  // divider only once there is room for the added lane beside it.
  for (let i = 0; i + 1 < outer.length; i += 5) {
    const z = outer[i](0)[1];
    for (const offset of [-5.1, -1.7, 1.7, 5.1]) {
      if ((offset > 5 && z < 488) || (offset < -5 && z < 546)) continue;
      const dash = outer.slice(i, i + 3).map((at, j) => {
        const [a, b] = at(0), [x, y] = inner[i + j](0);
        return at(-Math.hypot(x - a, y - b) / 2 - offset);
      });
      white.ribbon(dash, 0.16, false);
    }
  }
  brick.shape([[315, 397.4], [320.6, 395.9], ...marketLip, ...marketCorner, ...boulevardLip,
    [375.9, 464.6], [376.7, 428], [363.5, 419.1], [349.2, 412.4], [318.8, 405.95]]);
  for (const id of [1324826983, 1324826982, 1324826980, 1490883836, 1490883837]) pave(path(id));
  pave(yardFork.slice(0, 3));
  pave([...yardFork.slice(2), path(1216905201)[0]], 2.8);
  pave(path(1324826954));
  pave(path(1324826953));
  shop([path(1324826953)[1], [312, 423.2], [309.8, 434.8], path(1324826954)[1]], 2.12);
  const yard = road(1493526849);
  const yardBank = drained(yard, [[303.04, 514.9], ...yard.pts.slice(1)], -1);
  pave(path(1216905208));
  pave([path(1216905201)[1], [312.3, 533.37]]);
  for (let id = 1324826955; id < 1324826959; id++) pave(path(id), 2.4);
  for (let id = 1324826959; id <= 1324826979; id++) shop(path(id), 1.92);
  // Pick up the ends of the surveyed garden walks. Keep the brick
  // thresholds level all the way to the public sidewalk.
  shop([[334.5, 455.14], path(1324826973)[0]], 2.9);
  shop([path(1324826973).at(-1), [357.2, 453.6], [367, 451.5], [376.4, 451.5]], 2.4);
  shop([path(1324826979).at(-1), [343, 441.2], [343.7, 437.9], [346, 435.5],
    [350, 433.2], [352.6, 430.4], [356, 424.8], [363.4, 418.95]], 2.4);
  shop([[345.47, 430.7], [345.94, 435.5]], 1.92);
  const church = plan.buildings.find(b => b.id === 407401875).ring;
  const vestibule = edgeFrame(church[9], church[10]);
  const transept = edgeFrame(church[15], church[16]);
  shop([path(1324826962).at(-1), vestibule.point(8.31, 1.5), vestibule.point(8.31)], 2.02);
  shop([path(1324826977).at(-1), transept.point(transept.length / 2)], 2.24);
  const gate = road(1057592543);
  drive(gate, [[304.56, 534.76], ...gate.pts.slice(1)]);
  drive(road(20593408));
  churchyardWalk(avenues, mass, clay, path, pave, gate, yardBank);

  // Set trees back from the footways, in the grass by the courts,
  // the garage verge, the Cumberland bend and the churchyard.
  const cumberland = [[273, 461], [273, 475], [273, 489], [274, 504]];
  for (const at of cumberland) cumberlandWell(mass, at);
  const grove = [
    ...shade, ...deckTrees,
    ...cumberland,
    [316, 466], [315, 490], [316, 498], [326, 512], [326, 470],
    [345, 462], [358, 468], [346, 504],
    [320, 415], [331, 424], [338, 416], [360, 431], [367, 439], [361, 460],
  ];
  grove.forEach((at, i) => plant(at, i < 9 ? 0.81 : 1.03, i + 17));
  // Shade the wide part of the corner lawn, outside both ramp fans
  // and the open strip between the brick walk and the cemetery wall.
  for (const [i, at] of [[314, 524.5], [323, 521.4]].entries()) {
    cumberlandWell(mass, at);
    plant(at, 0.91, i + 17 + grove.length);
  }
  for (const [i, at] of [[282.18, 435.32], [275.77, 450.98]].entries()) {
    cumberlandWell(mass, at);
    plant(at, 0.79, i + 19 + grove.length);
  }
  trees.push(...theatre.trees);
  const artsLips = [theatre.start, flush.stations[0](0)];
  return northCorners({
    path, pave, northCrossings, landings, borders, brick, grass, crossingBed, courtWalk, courtEntry, clay, gutter, artsLips,
  }, mass);
}

function bankApproach({ road, path, pave, shopsFront, bankLip, wide, returnRoad },
  { downtown, landings, borders, brick, crossingBed }, mass) {
  // At Bank the drive leaves the arch at a skew. Cut the ends of
  // both through walks to the taper so the four paving files share
  // their outer joints with the last slabs on either side.
  const at = shopsFront.point;
  const garageDrive = road(834863889);
  const exit = edgeFrame(garageDrive.pts[2], garageDrive.pts[0]).point;
  const sill = 4.6, throat = 2.32, half = 3.8;
  const fan = (t, offset) => {
    const p = at(shopsFront.length - offset), q = exit(sill, offset * throat / half);
    return p.map((v, i) => v + (q[i] - v) * t / sill);
  };
  landings.push({ at: fan, length: sill, width: half * 2, files: 4 });
  const join = (side, a, b) => {
    const walk = edgeFrame(a, b);
    const [x, z] = fan(0, side * half), [u, v] = fan(sill, side * half);
    const [dx, dz] = [u - x, v - z];
    const project = ([p, q]) => (p - x) * dz - (q - z) * dx;
    const scale = project(a) - project(walk.point(1));
    const station = project(a) / scale;
    return { end: walk.point(station), cut: project(walk.point(station, 1)) / scale };
  };
  const bankWalk = path(1493526845), garage = path(392769170);
  const west = join(-1, bankWalk[2], bankWalk[3]);
  const east = join(1, garage[0], garage[1]);
  pave([...bankWalk.slice(0, 3), west.end]);
  downtown.at(-1).endCut = west.cut;
  const first = downtown.length;
  pave([east.end, garage[1], [116, 565.57], [131.6, 561.83],
    [139.37, 558.67], path(1216906646)[1]]);
  downtown[first].startCut = east.cut;
  // The last flag meets the Talbot sill at an angle. Cut the whole
  // end course on the ramp line instead of leaving a wedge of asphalt.
  const last = downtown.at(-1);
  const [heel, centre] = path(1216906647);
  last.endCut = Math.tan(last.turn - Math.atan2(heel[1] - centre[1], centre[0] - heel[0]));

  // The avenue loses a lane here. Sweep each curb tangent to its
  // own gutter and fill the entire space between them with asphalt.
  const turn = edgeFrame(returnRoad.pts[0], returnRoad.pts[1]);
  const lip = edgeFrame(...bankLip);
  const bend = (side, start, control, end) => {
    const a = exit(sill, side * throat), b = exit(start, side * throat);
    const line = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, s = 1 - t;
      return a.map((p, k) => s ** 3 * p + 3 * t * s * s * b[k]
        + 3 * t * t * s * control[k] + t ** 3 * end[k]);
    });
    banks(mass, borders, line, 0, [side]);
    return line;
  };
  const outer = bend(-1, 10.3, turn.point(6.5, -returnRoad.width / 2), turn.point(12.1, -returnRoad.width / 2));
  const inner = bend(1, 7.3, lip.point(-2.18, wide.width / 2), lip.point(0, wide.width / 2));
  brick.shape([outer.at(-1), [16, 601], exit(6), exit(13)]);
  crossingBed.shape([...outer, turn.point(12.1), garageDrive.pts[0], bankLip[0], ...inner.reverse()]);
  return downtown[first + 1]; // Straight run beside the garage tree wells.
}
