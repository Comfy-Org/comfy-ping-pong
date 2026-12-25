import { toGame } from '../frame.js';
import { Flat } from '../geometry.js';
import * as surface from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { townPointPark } from './TownPointPark.js';

const t = surface.FRONTAGE;
// Plan view, north up. Keep the survey in metres east and south of
// Scope and apply the scene rotation once, including each pier axis.
const project = ([east, south]) => toGame([east, -south]);
const outline = points => points.map(project);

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

function battleship(mass, { hull, ring, rect }) {
  mass.loft(hull(0.81), hull(0.86), 0, 1.35, t.slate);
  mass.loft(hull(0.86), hull(1), 1.35, 8.4, t.paint[1]);
  mass.block(hull(1), { base: 8.4, top: 8.84, tone: t.silver, roof: t.precast, edges: false });
  const deck = (a, b, width, base, top, tone, cap = t.roofs[1]) =>
    mass.block(rect(a, b, -width, width), { base, top, tone, roof: cap, edges: false });
  const forward = ring([[62, -10.7], [184, -10.7], [195, -7.9],
    [195, 7.9], [184, 10.7], [62, 10.7]]);
  mass.block(forward, { base: 8.84, top: 11.6, tone: t.paint[1], roof: t.precast, edges: false });
  deck(79, 175, 9.6, 11.6, 15.3, t.silver);
  deck(93, 165, 7.4, 15.3, 18.8, t.paint[1]);
  // Bridge, range tower and the two raked funnels are the high
  // points of the silhouette. Keep the deck and hull completely bare.
  for (const u of [103, 137]) {
    mass.loft(rect(u - 6, u + 6, -4.6, 4.6), rect(u - 7, u + 3, -3.9, 3.9), 18.8, 30, t.paint[1]);
    deck(u - 7, u + 3, 3.9, 30, 31.6, t.slate);
  }
  deck(148, 166, 6.5, 18.8, 24, t.silver);
  deck(146, 164, 7.3, 24, 26.5, t.windows[2]);
  mass.loft(rect(148, 161, -5.5, 5.5), rect(151, 158, -3, 3), 26.5, 36.5, t.paint[1]);
  deck(149, 160, 5, 36.5, 39, t.silver);
  deck(152, 157, 2.6, 39, 43, t.slate);
  deck(153, 156, 8.5, 42, 43, t.windows[2]);
  deck(154, 155, 0.5, 43, 52, t.recess);
  mass.loft(rect(116, 126, -3.6, 3.6), rect(120, 122, -1.3, 1.3), 18.8, 34, t.windows[1]);
  deck(119, 123, 5.5, 34, 35.4, t.slate);
  deck(120, 122, 1, 35.4, 40, t.slate);
  for (const [u, y, direction] of [[60, 8.84, -1], [186, 11.6, 1], [210, 8.84, 1]]) {
    const base = rect(u - 7.8, u + 7.8, -6.6, 6.6);
    mass.loft(base, rect(u - 6.5, u + 6.5, -5.5, 5.5), y, y + 5.4, t.paint[1], { cap: true });
    for (const v of [-2.4, 0, 2.4]) {
      const end = u + direction * 22;
      const beam = rect(Math.min(u, end), Math.max(u, end), v - 0.43, v + 0.43);
      mass.loft(beam, beam, y + 2.7, y + 3.56, t.windows[1], { cap: true, soffit: true });
    }
  }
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

function maritimeMuseum(mass, { plan, ring, rect, terminal, wing }) {
  const block = (p, base, top, tone, roof) => mass.block(p, { base, top, tone, roof, edges: false });
  block(plan, 0, 4.8, t.windows[2]);
  block(plan, 4.8, 16.8, t.paint[1], t.silver);
  block(rect(4, 101, 1.5, 26), 16.8, 18.1, t.windows[0]);
  mass.loft(rect(4, 101, 1.5, 26), rect(9, 96, 11, 17), 18.1, 22.6, t.silver, { cap: true });
  const hall = ring([[96, 2], [153, 2], [153, 7], [127, 59], [117, 58], [106, 51], [97, 37]]);
  block(hall, 16.8, 21, t.silver, t.paint[1]);
  mass.loft(rect(102, 128, 4, 41), rect(109, 125, 12, 31), 21, 29.8, t.paint[1], { cap: true });
  block(rect(109, 125, 12, 31), 29.8, 32, t.windows[1], t.silver);

  block(wing, 0, 5.4, t.precast);
  block(wing, 5.4, 11.2, t.windows[0]);
  block(wing, 11.2, 12.5, t.lintel, t.silver);
  mass.loft(terminal.rect(24, 95, -20, 7), terminal.rect(32, 91, -10, -3),
    12.5, 17.5, t.lintel, { cap: true });
}

// OSM 407402683. Two clipped gable ends with a lower riverfront
// gallery between them. All colour is in the existing massing batch.
function marketPlan() {
  const { ring, rect } = axis([-415, 914], [-311, 966]);
  const plan = ring([[0, 2], [10, -7], [22, -7], [24, -5], [63, -5], [63, -7],
    [72, -16], [103, -16], [113, -7], [113, 43], [104, 52], [73, 52],
    [64, 43], [63, 40], [31, 40], [31, 42], [21, 52], [8, 52], [2, 49], [0, 40]]);
  return { plan, rect };
}

function marketHalls(mass, { plan, rect }) {
  mass.block(plan, { top: 6.4, tone: t.masonry[0], edges: false });
  mass.block(plan, { base: 6.4, top: 10.8, tone: t.windows[2], roof: t.roofs[2], edges: false });
  for (const [a, b, front, back, rise] of [[2, 30, 3, 41, 18], [32, 62, -4, 39, 15], [65, 112, -7, 43, 20]]) {
    const middle = (a + b) / 2;
    mass.block(rect(a, b, front, back), { base: 10.8, top: 12, tone: t.precast, edges: false });
    mass.loft(rect(a, b, front, back), rect(middle - 2, middle + 2, front + 1, back - 1),
      12, rise, t.windows[0], { cap: true });
  }
}

// Keep a single set of outlines for the ground, walk, walls and chart.
export const shore = outline(bank);
const ship = shipPlan(), museum = museumPlan(), market = marketPlan();
const pavilions = [];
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
  paving([[-826, 490], [-797, 504], [-801, 517], [-768, 532], [-705, 559],
    [-649, 583], [-606, 597], [-635, 680], [-664, 709], [-740, 682],
    [-726, 641], [-704, 625], [-748, 599], [-777, 587], [-836, 555]]);
  // The boarding pier stops just short of the hull. Keep water
  // visible through the centre and beneath the angled approach.
  waterfront.pier = deck([[-696, 565], [-690, 547], [-675, 551], [-682, 570]], 3.8);
  deck([[-690, 547], [-689, 541]], 3);
  deck([[-775, 588], [-736, 605], [-728, 631], [-741, 662]], 4);
  deck([[-776, 652], [-731, 671]], 4.4);
  drive([[-619, 673], [-661, 654], [-645, 632], [-626, 619], [-624, 611],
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
  waterfront.parkPaths = townPointPark({ lawn: shape(lawns), meadow: shape(meadow),
    terrace: shape(waterfront.terraces), paving, walk, drive, block });
  waterfront.esplanade = walk([[-776, 706], [-782, 715], [-782, 728], [-759, 767], [-741, 790], [-717, 818],
    [-693, 842], [-662, 867], [-638, 886], [-600, 908], [-581, 901], [-559, 858],
    [-513, 882], [-535, 926], [-529, 943], [-473, 972], [-462, 969], [-435, 982],
    [-424, 979], [-399, 991], [-393, 1005], [-368, 1016], [-281, 1050]], 8);

  // Market apron, marina breakwater and the two ferry landings.
  walk([[-513, 882], [-478, 874], [-446, 893], [-424, 904], [-376, 919],
    [-343, 930], [-299, 944], [-311, 993], [-327, 1032]], 5);
  walk([[-444, 895], [-455, 922], [-437, 960], [-444, 978]], 5);
  block([[-483, 958], [-476, 941], [-444, 955], [-450, 968]], 6.8);
  deck([[-542, 946], [-559, 979], [-554, 994], [-432, 1057]], 4.7);
  deck([[-384, 1025], [-378, 1034], [-392, 1059], [-391, 1068], [-383, 1071]], 6.2);
  deck([[-383, 1068], [-359, 1064]], 4.6);
  deck([[-377, 1030], [-371, 1045]], 5.4);

}
survey(waterfront);

export function watersideWaterfront(mass, lay) {
  const river = new Flat().shape([...outline([[-2450, -1250], [-1340, -450], [-944, 300]]),
    ...shore, ...outline([[630, 1210], [1210, 2150], [-2450, 2150]])]);
  const fill = rings => rings.reduce((layer, ring) => layer.shape(ring), new Flat());
  const bands = runs => runs.reduce((layer, { pts, width }) => layer.ribbon(pts, width), new Flat());
  const { stone, lawns, meadow, drives, walks, decks } = waterfront;
  lay(river, surface.water(), 'Elizabeth River');
  lay(fill(stone), surface.kerb(), 'Museum forecourt');
  lay(fill(lawns), surface.riverTurf(), 'Town Point Park', 22);
  lay(fill(meadow), surface.greenTurf(), 'Festival lawn', 32);
  lay(fill(waterfront.terraces), surface.greenFlags(), 'Town Point pavilion aprons', 4.8);
  lay(bands(drives), surface.asphalt(), 'Waterfront drives');
  lay(bands(walks), surface.granbyPavers(), 'River walk', 1.92);
  lay(bands(waterfront.parkPaths), surface.sidewalk(), 'Town Point garden walks', 1.8);
  lay(bands(decks), surface.sidewalk(), 'Quays and piers', 3.6);
  for (const { ring, top } of pavilions) mass.block(ring, { top, tone: t.masonry[4], roof: t.patina, edges: false });
  battleship(mass, ship);
  maritimeMuseum(mass, museum);
  marketHalls(mass, market);
}
