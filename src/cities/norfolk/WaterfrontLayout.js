// The street and map share this survey. The walking floor only needs
// the shoreline and pier, so it can load independently.
import { edgeFrame } from './frame.js';
import { townPointPark } from './landmarks/TownPointPark.js';
import { outline, pier, shore } from './WaterfrontFloor.js';

export { outline, shore, waterfrontFloor, waterfrontZone } from './WaterfrontFloor.js';

function axis(start, end) {
  const { point } = edgeFrame(...outline([start, end]));
  const at = (along, across) => point(along, -across);
  const ring = points => points.map(([u, v]) => at(u, v));
  const rect = (a, b, l, r) => ring([[a, l], [b, l], [b, r], [a, r]]);
  return { ring, rect };
}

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

// The small performance court faces the water. Measure back from the
// quay so the two splayed banks leave the through walk and the ferry
// landing free. The visible stone and the walking limits share this cut.
function marketQuay() {
  const quay = edgeFrame(shore[70], shore[71]);
  const at = (x, d) => quay.point(15 + x, d);
  const rect = (l, r, front, back) => [at(l, front), at(r, front), at(r, back), at(l, back)];
  const seats = [-1, 1].map(side => {
    const line = d => [at(side * 2.6, 13.3 + d),
      at(side * (8.6 + (Math.SQRT2 - 1) * d), 13.3 + d),
      at(side * (15.2 + d / Math.SQRT2), 6.7 + d / Math.SQRT2)];
    const strip = (a, b) => {
      const ring = [...line(a), ...line(b).reverse()];
      return side > 0 ? ring.reverse() : ring;
    };
    return { line, strip };
  });
  const feet = [[-4, 10.2], [4, 10.2], [4, 4.8], [-4, 4.8]];
  const bases = feet.map(([x, d]) => rect(x - 0.24, x + 0.24, d + 0.24, d - 0.24));
  const tiers = 4, tread = 0.86;
  const footprints = [...seats.map(s => s.strip(0, tiers * tread)), ...bases];
  return { at, rect, seats, feet, bases, tiers, tread, footprints };
}

// OSM 407402683. Two clipped wings with a lower riverfront
// gallery between them. All colour is in the existing massing batch.
function marketPlan() {
  const { ring, rect } = axis([-415, 914], [-311, 966]);
  const plan = ring([[0, 2], [10, -7], [22, -7], [24, -5], [63, -5], [63, -7],
    [72, -16], [103, -16], [113, -7], [113, 43], [104, 52], [73, 52],
    [64, 43], [63, 40], [31, 40], [31, 42], [21, 52], [8, 52], [2, 49], [0, 40]]);
  return { plan, ring, rect, quay: marketQuay() };
}

// Keep a single set of outlines for the ground, walk, walls and chart.
export const ship = shipPlan(), museum = museumPlan(), market = marketPlan();
export const pavilions = [];
export const waterfront = {
  pier, stone: [], lawns: [], meadow: [], walks: [], drives: [], decks: [], terraces: [],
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
  decks.push({ pts: shore.slice(4, 25), width: 2.2 }); // ship basin
  decks.push({ pts: shore.slice(28, 35), width: 3.2 }); // breakwater
  decks.push({ pts: shore.slice(47), width: 2.6 }); // park wall and marina
  waterfront.forecourt = outline([[-826, 490], [-797, 504], [-801, 517], [-768, 532], [-705, 559],
    [-649, 583], [-606, 597], [-635, 680], [-664, 709], [-740, 682],
    [-726, 641], [-704, 625], [-748, 599], [-777, 587], [-836, 555]]);
  // The boarding pier stops just short of the hull. Keep water
  // visible through the centre and beneath the angled approach.
  decks.push(pier);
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
  buildings.push(waterfront.cafe, ...market.quay.footprints);
  deck([[-542, 946], [-559, 979], [-554, 994], [-432, 1057]], 4.7);
  deck([[-384, 1025], [-378, 1034], [-392, 1059], [-391, 1068], [-383, 1071]], 6.2);
  deck([[-383, 1068], [-359, 1064]], 4.6);
  deck([[-377, 1030], [-371, 1045]], 5.4);

}
survey(waterfront);
