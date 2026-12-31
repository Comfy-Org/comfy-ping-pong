// One survey for the map, walking floor and district builders. Keep the
// rendering dependencies behind the Town Point district loader.
import { CORE, toGame } from './frame.js';
import { across } from './plan.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { townPointPark } from './landmarks/TownPointPark.js';

// Plan view, north up. Keep the survey in metres east and south of
// Scope and apply the scene rotation once, including each pier axis.
const project = ([east, south]) => toGame([east, -south]);
export const outline = points => points.map(project);

function axis(start, end) {
  const { point } = edgeFrame(project(start), project(end));
  const at = (along, across) => point(along, -across);
  const ring = points => points.map(([u, v]) => at(u, v));
  const rect = (a, b, l, r) => ring([[a, l], [b, l], [b, r], [a, r]]);
  return { ring, rect };
}

// The working quay doubles back under the museum, leaving water on
// both sides. Follow the Elizabeth River edge (OSM 48791898, 870842635)
// through the ship basin, cruise pier, festival lawn and marina.
const bank = [
  [-944, 314], [-930, 363], [-770, 397], [-771, 405], [-694, 423], [-686, 485],
  [-563, 509], [-560, 518], [-573, 516], [-575, 526], [-570, 528], [-589, 561],
  [-605, 596], [-647, 578], [-650, 583], [-707, 559], [-708, 552], [-729, 543],
  [-732, 547], [-768, 532], [-771, 526], [-797, 515], [-793, 504], [-826, 489],
  [-834, 505], [-830, 511], [-840, 522], [-864, 532], [-894, 462], [-899, 459],
  [-904, 462], [-905, 466], [-819, 669], [-810, 665], [-819, 643], [-795, 632],
  [-784, 609], [-775, 586], [-751, 596], [-749, 593], [-691, 617], [-675, 582],
  [-653, 591], [-662, 609], [-675, 627], [-694, 640], [-711, 646], [-732, 647],
  [-748, 683], [-772, 697], [-768, 704], [-773, 708], [-777, 701], [-799, 713],
  [-786, 733], [-779, 729], [-775, 735], [-782, 739], [-746, 791], [-703, 840],
  [-670, 868], [-635, 893], [-585, 919], [-557, 865], [-520, 885], [-546, 940],
  [-546, 944], [-470, 984], [-462, 980], [-439, 991], [-436, 1002], [-368, 1036],
  [-361, 1033], [-179, 1100], [-145, 1083], [-129, 1089], [-115, 1121], [-34, 1137],
];

// OSM 407401691. Sections along the keel, from the rounded stern
// to the long fine bow. The upper deck flares out above the boot top.
function shipPlan() {
  const { ring, rect } = axis([-863, 453.5], [-615, 560.5]);
  const sections = [[0, 3], [3, 7], [15, 10.8], [35, 14.7], [54, 16.2],
    [81, 16.45], [141, 16.45], [170, 14.9], [193, 11.5], [216, 7.8],
    [250, 4.2], [267, 2], [270, 0.55]];
  const hull = k => ring([...sections.map(([u, v]) => [u, -v * k]),
    ...sections.slice().reverse().map(([u, v]) => [u, v * k])]);
  return { hull, ring, rect };
}

// The museum's long metal gallery meets a rounded, much deeper
// hall. Its raised folded roof faces the ship across the quay.
function museumPlan() {
  const { ring, rect } = axis([-797, 531.7], [-654.4, 592.1]);
  // Inset the diagonal face just behind the two mapped entry paths.
  const plan = ring([[0, 0], [154.4, 0], [154.4, 7], [127.4, 61], [120, 61], [112, 58],
    [105, 53], [99, 46], [94, 38], [92, 28], [4, 27], [-4, 24], [-6, 14], [-4, 4]]);
  // The terminal curls out over the river on the other side of the slip.
  const terminal = axis([-844, 560], [-798, 660]);
  const wing = terminal.ring([[1, -11], [14, -18], [17, -15], [53, -49], [70, -32],
    [83, -32], [96, -31], [107, -27], [115, -21], [118, -13], [115, -3],
    [106, 5], [91, 9], [72, 10], [19, 9], [12, 2], [1, 2]]);
  return { plan, ring, rect, terminal, wing };
}

// OSM 407402683. Two clipped wings with a lower riverfront
// gallery between them. All colour is in the existing massing batch.
function marketPlan() {
  const { ring, rect } = axis([-415, 914], [-311, 966]);
  const plan = ring([[0, 2], [10, -7], [22, -7], [24, -5], [63, -5], [63, -7],
    [72, -16], [103, -16], [113, -7], [113, 43], [104, 52], [73, 52],
    [64, 43], [63, 40], [31, 40], [31, 42], [21, 52], [8, 52], [2, 49], [0, 40]]);
  return { plan, ring, rect };
}

// Keep a single set of outlines for the ground, walk, walls and chart.
export const shore = outline(bank);
export const ship = shipPlan(), museum = museumPlan(), market = marketPlan();
export const pavilions = [];
export const waterfront = {
  stone: [], lawns: [], meadow: [], walks: [], drives: [], decks: [], terraces: [],
  buildings: [ship.hull(1), museum.plan, museum.wing, market.plan],
};

function survey({ stone, lawns, meadow, walks, drives, decks, buildings }) {
  const shape = layer => points => layer.push(outline(points));
  const band = layer => (points, width) => {
    const run = { pts: outline(points), width };
    layer.push(run);
    return run;
  };
  const paving = shape(stone), walk = band(walks), drive = band(drives), deck = band(decks);
  const block = (points, top) => {
    const ring = outline(points);
    buildings.push(ring);
    pavilions.push({ ring, top });
  };
  deck(bank.slice(4, 25), 2.2); // ship basin
  deck(bank.slice(28, 35), 3.2); // breakwater
  deck(bank.slice(47), 2.6); // park wall and marina
  waterfront.forecourt = outline([[-826, 490], [-797, 504], [-801, 517], [-768, 532], [-705, 559],
    [-649, 583], [-606, 597], [-635, 680], [-664, 709], [-740, 682],
    [-726, 641], [-704, 625], [-748, 599], [-777, 587], [-836, 555]]);
  // The boarding pier stops just short of the hull. Keep water
  // visible through the centre and beneath the angled approach.
  waterfront.pier = deck([[-696, 565], [-690, 547], [-675, 551], [-682, 570]], 3.8);
  waterfront.boardingSpur = deck([[-690, 547], [-689, 541]], 3);
  deck([[-775, 588], [-736, 605], [-728, 631], [-741, 662]], 4);
  deck([[-776, 652], [-731, 671]], 4.4);
  waterfront.dropOff = drive([[-619, 673], [-661, 654], [-645, 632], [-626, 619], [-624, 611],
    [-630, 601], [-641, 600], [-649, 609], [-657, 626], [-686, 651],
    [-691, 661], [-687, 672], [-676, 675], [-668, 669], [-661, 654]], 6.6);
  drive([[-641, 600], [-648, 589], [-820, 518], [-831, 528], [-826, 549], [-738, 594]], 5.6);
  walk([[-775, 706], [-745, 686], [-731, 656], [-699, 647], [-686, 640],
    [-668, 625], [-656, 608], [-647, 586]], 5.5);
  walk([[-731, 671], [-744, 704]], 4);
  // Waterside Drive now follows the full mapped carriageways in plan.roads.
  walk([[-629, 677], [-648, 667], [-656, 666], [-664, 676], [-675, 683],
    [-687, 682], [-696, 674], [-699, 666], [-698, 653], [-693, 644]], 3.2);
  walk([[-629, 677], [-636, 706], [-637, 721], [-633, 753], [-620, 787],
    [-608, 806], [-594, 820], [-563, 839], [-524, 858], [-477, 874]], 3.4);
  waterfront.park = townPointPark({ lawn: shape(lawns), meadow: shape(meadow),
    terrace: shape(waterfront.terraces), paving, walk, drive, block });
  waterfront.esplanade = walk([[-776, 706], [-782, 715], [-782, 728], [-759, 767], [-741, 790], [-717, 818],
    [-693, 842], [-662, 867], [-638, 886], [-600, 908], [-581, 901], [-559, 858],
    [-513, 882], [-535, 926], [-529, 943], [-473, 972], [-462, 969], [-435, 982],
    [-424, 979], [-399, 991], [-393, 1005], [-368, 1016], [-281, 1050]], 8);

  // Market apron, marina breakwater and the two ferry landings.
  // Turn just outside the west hip before crossing the apron.
  // Both edges of the walk must clear the clipped storefronts.
  waterfront.marketWalk = walk([[-513, 882], [-478, 874], [-446, 893], [-424, 904],
    [-408.2, 907], [-400.5, 909.4], [-391.4, 913.5], [-376, 919],
    [-342.8, 927], [-299, 944], [-311, 993], [-327, 1032]], 5);
  waterfront.cafeWalk = walk([[-444, 895], [-455, 922], [-439.7, 951.7],
    [-439.4, 954.8], [-439.8, 959.3], [-440.7, 963.7], [-445.9, 977.2]], 5);
  waterfront.cafe = outline([[-483, 958], [-476, 941], [-444, 955], [-450, 968]]);
  buildings.push(waterfront.cafe);
  deck([[-542, 946], [-559, 979], [-554, 994], [-432, 1057]], 4.7);
  deck([[-384, 1025], [-378, 1034], [-392, 1059], [-391, 1068], [-383, 1071]], 6.2);
  deck([[-383, 1068], [-359, 1064]], 4.6);
  deck([[-377, 1030], [-371, 1045]], 5.4);

}
survey(waterfront);

// Explore and Nav share a union of rectangles. Keep only intervals
// inside the bank for the *whole* strip, including either side of any
// turn in the waterline. A row can contain both sides of a slip.
function dryRows(rects, ring, start, end, step = 1) {
  const turns = ring.flatMap(([, z]) => [z - 0.001, z + 0.001]);
  for (let minZ = start; minZ < end; minZ += step) {
    const maxZ = minZ + step;
    const lo = minZ - 0.35, hi = maxZ + 0.35;
    let runs = across(ring, lo);
    for (const z of [hi, ...turns.filter(t => t > lo && t < hi)]) {
      const spans = across(ring, z);
      runs = runs.flatMap(([a, b]) => spans.map(([c, d]) => [Math.max(a, c), Math.min(b, d)])
        .filter(([l, r]) => r - l > 0.7));
    }
    for (const [a, b] of runs) {
      const minX = a + 0.35, maxX = b - 0.35;
      const last = rects.at(-1);
      if (last.maxZ === minZ && last.minX === minX && last.maxX === maxX) last.maxZ = maxZ;
      else rects.push({ minX, maxX, minZ, maxZ });
    }
  }
}

export function waterfrontFloor() {
  const rects = [{ ...CORE }];
  // Join inside the old floor. Bypass the freight dock and breakwater,
  // keeping the museum quay, park wall and both banks of the marina.
  const join = CORE.maxZ - 2;
  dryRows(rects, [
    [-425, join], [-425, 697], ...shore.slice(5, 24),
    [-566, 809], [-550, 829], [-491, 836], ...shore.slice(37, 73),
    [140, 1089], [140, 952], [88, 901], [88, join],
  ], join + 1, 1098);

  // Follow the three legs of the boarding pier, leaving the open
  // centre water. Overlap the ends at the two elbows and quay.
  const { pts, width } = waterfront.pier;
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [a, b] = pts[i];
    const length = Math.hypot(a - x, b - z);
    const u = (a - x) / length, v = (b - z) / length;
    const corner = (t, d) => [x + u * t - v * d, z + v * t + u * d];
    const h = width / 2, overlap = 1.1;
    const ring = [corner(-overlap, h), corner(-overlap, -h), corner(length + overlap, -h), corner(length + overlap, h)];
    dryRows(rects, ring, Math.floor(Math.min(z, b)) - 2, Math.max(z, b) + 2, 0.5);
  }
  return rects;
}

export function waterfrontZone(x, z) {
  if (x < -332 && z >= 765 && z < 796) return { id: 'battleship-pier', name: 'Battleship Pier' };
  if (x < -325 && z >= 796 && z < 875) return { id: 'nauticus', name: 'Nauticus' };
  if (z > 986 && x >= -144) return { id: 'waterside', name: 'Waterside District' };
  if (z >= 875 && x < -144 && z > 995 + Math.min(0, x + 225))
    return { id: 'town-point-park', name: 'Town Point Park' };
}
