import { nearestOnPath } from '../../shared/StreetFrame.js';
import { houseGrid, terraceWalls } from '../landmarks/WestHouses.js';
import { farragutPark } from '../landmarks/FarragutPark.js';
import { Flat } from '../geometry.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { forkPans } from './ChurchVerges.js';
import { freemasonGardens } from './FreemasonGardens.js';
import { freemasonPaving } from './FreemasonPaving.js';
import { sillStones } from './EastCorners.js';
import {
  deckPassage, freemasonLane, garageLane, garageWalk, laneMouths, mewsLane, workshopWalk, yarmouthCourt,
} from './WestLanes.js';
import { dukeCourts, freemasonBend, freemasonDrive, freemasonFronts, mewsBays, parkingCuts, yarmouthBend } from './WestThresholds.js';
import { gardenWall, mewsWall } from './MewsWall.js';
import { buteDrive, yarmouthAisle } from './YarmouthAisle.js';
import { buteCorners, droppedCurbs } from './YarmouthCorners.js';
import { belmontReturn, yorkWalk } from './YorkWalk.js';
import {
  dukeBute, dukeDrives, dukeWalk, dukeYork, farragutWalk, hallApproach, hallLantern, seat, warning, yorkApproach,
} from './DukeWalk.js';
import { banks, panels } from './WalkRuns.js';

const lanePadLength = 1.84;

// Cut the ladders at the actual service lane, including drives
// outside the walk square, before fitting the stone landing panels.
export const westDrives = new Map([
  [1215394594, 400685122], [1215394595, 400685131], [1215394596, 400685128],
  [1215394597, 400602399], [1215394598, 553772607], [1215394600, 400602389],
  [1492961058, 400602389],
  [1215394613, 400685132],
]);
// The garage walk paints one ladder across both legs of the skew path.
export const westCrossings = [
  ...westDrives.keys(), 1215394611, 400602387, 400602392, 400602403, 1324742539, 1492961056,
  // Split all four Duke / York crossings at the carriageway edges.
  400602400, 400602401, 400602406, 1492961069,
  // Stop the Bute and Duke ladders at their respective ramp lips.
  1324742538, 1492961068,
  // DukeWalk paints a single ladder across the skew house drive.
  1215394615,
  // Cut both closed crossing loops at the Duke sidewalk.
  392769220, 392769140,
];

export function westWalks(plan, { downtown, borders, brick, walks, grass, crossingBed, bars, trees, landings }, mass, shrubs, shadows) {
  const paving = freemasonPaving();
  const gardens = freemasonGardens(mass, shrubs, shadows);
  const clay = new Flat(), setts = new Flat(), tables = new Flat();
  // A continuous herringbone field with a darker soldier course down
  // either side. Turn the courses together around each bend.
  const brickWalk = (points, width = 2.4) => {
    clay.ribbon(points, width, false);
    banks(mass, borders, points, width - 0.44, [-1, 1], false);
  };
  const paths = new Map(plan.paths.map(p => [p.id, p]));
  const road = id => plan.roads.find(r => r.id === id);
  let belmontWalk;
  for (const id of [
    400602397, 400602398, 400602402, 400602386, // York and Belmont
    1304304269, 1492961057, // short Yarmouth return at York
    400602391, // park arc
  ]) {
    const { pts, width } = paths.get(id);
    panels(downtown, pts, width);
    if (id === 1304304269) belmontWalk = downtown.at(-1);
    if (id === 400602386 || id === 1304304269) downtown.at(-1).promenade = true;
  }

  // The two Belmont entries face Duke and the short Yarmouth return.
  // Carry the flags up to the existing walks, leaving both ends flush.
  const belmont = plan.buildings.find(b => b.id === 408753402).ring;
  for (const i of [5, 7]) {
    const { point, length } = edgeFrame(belmont[i], belmont[(i + 1) % belmont.length]);
    const x = length / 2;
    if (i === 5) {
      // The Duke walk skews away from the steps. Project its inner
      // edge onto the entrance axis and taper the two lawns with it.
      const walk = paths.get(1493522569);
      const [a, b] = walk.pts.slice(-2);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const gap = ([u, v]) => ((u - a[0]) * dz - (v - a[1]) * dx) / Math.hypot(dx, dz) - walk.width / 2;
      const rate = gap(point(0)) - gap(point(0, 1));
      const reach = t => gap(point(t)) / rate;
      const span = reach(x) - 0.18;
      landings.push({ length: span, width: 2.45, at: (t, d) =>
        point(x - d, 0.18 + (reach(x - d) - 0.18) * t / span) });
      for (const [l, r] of [[0.55, x - 1.24], [x + 1.24, length - 0.55]]) {
        grass.shape([point(l, 0.18), point(r, 0.18), point(r, reach(r) - 0.34),
          point(l, reach(l) - 0.34)]);
      }
    } else {
      const entry = edgeFrame(point(x, 0.18), point(x, 5.22));
      landings.push({ at: entry.point, length: entry.length, width: 2.45 });
    }
    for (const s of [-1, 1]) gardens.bed(point(x + s * 1.91, 1.03), point(x + s * 8.52, 1.03));
  }

  const hall = plan.buildings.find(b => b.id === 407401693).ring;
  const promenade = paths.get(400602386);
  const garage = plan.buildings.find(b => b.id === 407401924).ring;
  hallWalk(promenade, hall, garage, clay, paving, gardens);

  // The last leg on the west bank of Yarmouth shares a parking
  // aisle. Keep that stretch and the three drive crossings flush.
  const park = paths.get(400602388), court = paths.get(400685126);
  const bute = paths.get(400685127);
  brickWalk(bute.pts.slice(0, 7));
  const shopWalk = paths.get(400685130);
  // The east lip of the western drive falls at the very start of
  // the bay-house walk. Reserve the first pour before laying headers.
  const courtRamp = landings.find(r => r.crossing === 1215394595);
  const bayWalk = edgeFrame(...shopWalk.pts);
  const pour = 1.56, flare = 0.22;
  const bayRamp = {
    length: pour, width: shopWalk.width + 2 * flare, crossing: courtRamp.crossing,
    at: (t, d) => bayWalk.point(pour - t, flare - d),
  };
  landings.push(bayRamp);
  brickWalk([bayWalk.point(bayRamp.length), shopWalk.pts[1]]);
  brickWalk([[-570.5, 234.95], ...paths.get(400602385).pts.slice(1)], 2.2);
  brickWalk([...paths.get(400685115).pts.slice(0, 2), [-565.7, 246.96]]);
  brickWalk(paths.get(400685124).pts);
  // The Bute walk diverges from the shop wall by up to a quarter
  // metre. Carry brick beneath the inside edge of the paving panels.
  const shopRing = plan.buildings.find(building => building.id === 407402823).ring;
  const [eastShop, westShop] = shopRing;
  const shops = edgeFrame(eastShop, westShop);
  clay.shape([eastShop, westShop, shops.point(shops.length, 0.31), shops.point(0, 0.31)]);
  brickWalk([[-522.2, 255.4], ...court.pts.slice(1)]);
  const yard = paths.get(400685114).pts;
  brickWalk([yard[0], yard[1], [-515.12, 293.87], [-517.15, 289.72], [-532.65, 258.94]], 2.14);

  const freemason = road(20604726), yarmouth = road(20604901), mews = road(20598499);
  const f = freemason.pts, y = yarmouth.pts, m = mews.pts;
  // The ends stop short of the service roads, leaving the curb ramps
  // and the mouths of the drives at grade. Clay fills the verge between
  // the curb and the mapped walks, even where the two lines diverge.
  brick.ribbon([[-415, 272.78], ...f.slice(2, 7), [-548, 318.4]], freemason.width + 6.4, false);
  brick.ribbon([[-494.8, 417.9], ...y.slice(2, 11), [-539.8, 234.2]], yarmouth.width + 6.4, false);
  brick.ribbon(m.slice(4), mews.width + 6.4, false);
  function run(street, points, sides, options) {
    const first = borders.length;
    banks(mass, borders, points, street.width, sides);
    const curbs = borders.slice(first);
    if (street === freemason || street === yarmouth || street === mews) {
      for (const border of curbs) paving.gutter(border, options);
    }
    return curbs;
  }
  belmontReturn({ mass, borders, paving, downtown, clay, crossingBed, landings }, road(20587631),
    belmont, paths.get(400602404));
  // The garage cuts only the opposite bank. Keep the row-house
  // side at full height through both turns, down to the Yarmouth ramp.
  const straight = [[-415, 272.78], f[2], f[3]];
  const terrace = [[-460.5, 276.74], [-499.5, 295.56]];
  run(freemason, [...straight, [-452.5, 273.8]], [-1]);
  // Ease the inside of the bend clear of the diagonal walk.
  const [rowBank] = run(freemason, [...straight, [-452.5, 273.67], f[4], ...terrace], [1], { frameInlets: true });
  const rowCurbs = [...run(freemason, terrace, [-1]), rowBank];
  // Only the workshop side drops at the drive. Continue the stoop
  // curb and its channel to the end of the brick apron opposite.
  const westBlock = edgeFrame(f[6], f[5]);
  const approach = [[-515, 302.77], [-529.4, 309.22]];
  const driveCurbs = [
    ...run(freemason, approach, [-1]),
    ...run(freemason, [...approach, westBlock.point(-1.84, -0.08)], [1]),
  ];
  run(freemason, [[-536.4, 312.55], [-548, 318.4]]);
  const bay = plan.buildings.find(b => b.id === 407402941).ring;
  const housesCorner = plan.buildings.find(b => b.id === 407401933);
  const limit = [-494.8, 417.9];
  const exitCurbs = run(yarmouth, [limit, y[2], [-481.41, 365.5]], [-1, 1], { frameInlets: true });
  const exitBank = edgeFrame(y[2], limit);
  yarmouthBend({ clay, paving }, exitCurbs[1], exitBank, bay);
  yarmouthStoops({ mass, shadows, clay, grass, paving }, exitCurbs[0], exitBank, housesCorner);
  const bend = [[-482.94, 352.4], y[5], [-491.9, 331.4]];
  const [eastBend] = run(yarmouth, bend, [-1]);
  banks(mass, borders, bend, yarmouth.width, [1], false);
  // The inside channel starts on the skewed sill. A square cut on
  // the long bend projects back through the flared warning pad.
  const westBend = borders.at(-1), upper = edgeFrame(y[3], y[4]);
  const bendLip = 7.86;
  westBend.stations[0] = d => upper.point(bendLip, yarmouth.width / 2 + d);
  paving.gutter(westBend);
  clay.ribbon(bend, yarmouth.width + 5.46, false);
  const bendCurbs = run(yarmouth, [[-495.13, 324.67], [-503.45, 307.14]]);
  const [aisleCurb] = run(yarmouth, [[-511.16, 291.36], [-521.2, 271.41]], [-1]);
  const [courtCurb] = run(yarmouth, [[-532.6, 248.65], [-539.18, 235.44]], [-1]);
  const [mewsCurb] = run(mews, [[-506.97, 358.92], m[7], [-490.72, 359.82]], [1],
    { frameInlets: true, fitEnds: true });
  // The west gutter doubles as the edge of a parallel parking aisle.
  banks(mass, borders, [[-511.16, 291.36], [-524.3, 265.25]], yarmouth.width, [1], false);
  const sharedBank = borders.at(-1);
  const [shopCurb] = run(yarmouth, [[-534.51, 244.79], [-538.58, 236.65]], [1]);

  // The historic fronts have broad brick walks. Match the mapped
  // alignment at Duke, but bend with the road outside the row houses.
  const north = paths.get(400685125).pts, south = paths.get(1317014266).pts;
  brickWalk([north[0], north[1], north[2]]);
  const terraceWalk = [south[0], [-451.87, 279.62]];
  brickWalk([...terraceWalk, south[2]]);
  // Stop both brick headers at the stone heels of the alley crossing.
  const alley = road(927005854), alleyAxis = edgeFrame(alley.pts[0], alley.pts[1]);
  const heel = alley.width / 2 + lanePadLength;
  const alleyTable = {
    axis: alleyAxis, half: alley.width / 2, start: alleyAxis.length - 1.27, end: alleyAxis.length + 1.27,
  };
  brickWalk([south[5], south[6]]);
  brickWalk([alleyAxis.point(alleyAxis.length - 0.02, heel), south[0]]);
  // Fill the tapered strips left between the straight mapped walks
  // and the kerbs. Keep the front garden edge on the stoop side.
  const row = edgeFrame(f[5], f[4]);
  clay.shape([row.point(4, -4), row.point(56, -4), row.point(56, -6.45), row.point(4, -6.88)]);
  clay.shape([row.point(4, 4), row.point(45, 4), row.point(45, 7.8), row.point(4, 8.1)]);
  clay.shape([[-500.2, 301.2], [-497.2, 300.22], [-485, 322.07], [-489.1, 323.04]]);
  clay.shape([[-489.94, 352.26], [-478.3, 352], [-474.95, 354.1], [-475.68, 358.57],
    [-489.35, 356.99]]);
  const west = paths.get(1317014265).pts;
  brickWalk([[-527.1, 316.51], west[0], [-497.43, 329.38], [-492.35, 342.45], [-489, 353.9]]);
  brickWalk([south[2], [-412.22, 300.76]], 2);
  const laneWalk = [-411.8, 353.46];
  brickWalk([[-411.78, 305.46], [-409.01, 352.94], laneWalk, south[5]], 2);
  brickWalk([[-408.95, 353.55], [-410.25, 398], [-412.42, 420.65]], 2.1);

  // Turn the Yarmouth walk onto the brick approaches to the Mews.
  clay.shape([[-491, 352.98], [-489.44, 350.47], [-486.2, 353.12],
    [-485.84, 356.43], [-489.65, 356.04], [-491.43, 354.04]]);
  clay.shape([[-477.84, 353.97], [-475.16, 353.52], [-472.51, 355.95],
    [-472.65, 358.59], [-477.66, 358.47]]);
  brickWalk([[-486.14, 364.83], [-489.69, 364.46]], 1.36);
  clay.shape([[-477.46, 363.08], [-472, 363.37], [-474.95, 367.24], [-477.57, 367.12]]);
  banks(mass, borders, [[-486.14, 364.6], [-489.69, 364.23]], 0, [1], false);
  const lane = road(20597647);
  const footprint = id => plan.buildings.find(b => b.id === id).ring;
  mewsLane({ mass, borders, paving, gardens, clay, grass, crossingBed }, lane, south[5], laneWalk, {
    workshop: footprint(407403262), block: footprint(407401977), houses: housesCorner.ring,
  });
  const alleyCurbs = run(alley, [[-483.52, 323], ...alley.pts.slice(2, 7), [-417, 303.14]]);
  const courtWall = footprint(407401911);
  freemasonLane({ paving, gardens, clay, grass }, alleyCurbs, courtWall);

  // OSM footways run across the mouths. Restore the asphalt between
  // their landing panels rather than carrying concrete across the lanes.
  crossingBed.ribbon(y.slice(1, 8), yarmouth.width, false);
  crossingBed.ribbon([m[7], m[8], m[9]], mews.width, false);
  crossingBed.ribbon(alley.pts, alley.width, false);
  crossingBed.ribbon(lane.pts, lane.width, false);

  // Grass between the houses and their rear lanes. The park itself is
  // already painted from its mapped outline; fill the verge outside its arc.
  grass.shape([[-491, 122], [-458, 96], [-428, 163], [-443, 171], [-453, 125], [-470, 116]]);
  grass.shape([[-529, 234], [-490, 214], [-480, 238], [-522, 258]]);
  grass.shape([[-515, 269], [-474, 249], [-465, 267], [-504, 287]]);
  grass.shape([[-451, 246], [-416, 242], [-416, 265], [-452, 265]]);
  grass.shape([[-495, 304], [-454, 282], [-416, 282], [-416, 300], [-447, 301], [-485, 321]]);
  grass.shape([[-487, 332], [-449, 314], [-420, 311], [-420, 352], [-473, 353]]);
  grass.shape([[-470, 365], [-444, 367], [-457, 418], [-484, 416]]);
  grass.shape([[-513, 312], [-543, 328], [-528, 354], [-493, 350]]);

  buteStoops({ clay, grass, gardens, paving }, bute, footprint);
  buteGardens({ clay, grass, gardens, paving }, bayWalk, court, courtRamp, footprint);

  // Follow the Duke bend with brick and bring a granite sill up
  // to each face of the shop inside the turn.
  const storefront = footprint(407401908);
  clay.shape([footprint(407401913)[1], ...storefront.slice(1, 4),
    ...bute.pts.slice(1, 7).reverse(), edgeFrame(...bute.pts).point(53.4)]);
  paving.sill(storefront[1], storefront[2]);
  paving.sill(storefront[2], storefront[3]);

  // The two stone stairs now meet the walk directly. Bring the clay
  // up to the iron fence, with a full-width granite foot at each stair.
  const museum = footprint(407401906), corner = footprint(407401909);
  const gate = edgeFrame(museum[6], museum[7]), bayStep = edgeFrame(corner[11], corner[12]);
  const l = gate.length - 13.08, r = gate.length + 4.45;
  clay.shape([gate.point(l), gate.point(r), gate.point(r, 3.91), gate.point(l, 4.38)]);
  paving.sill(gate.point(0, 0.63), gate.point(gate.length, 0.63));
  clay.shape([bayStep.point(0, -0.87), bayStep.point(bayStep.length, -0.87),
    bayStep.point(8.02, -0.19), bayStep.point(8.02, 1.58), bayStep.point(0, 1.58)]);
  paving.sill(bayStep.point(0, -0.23), bayStep.point(bayStep.length, -0.23));
  // Short paths through the other front gardens, perpendicular to
  // each door bay. Fit the long terrace separately below.
  const stoops = [
    [407403066, 0, 8.76, 1.68], [407401918, 2, 1.75, 1.94],
    [407401941, 8, 1.52, 6.88],
  ];
  for (const [id, edge, station, depth] of stoops) {
    const { ring } = plan.buildings.find(b => b.id === id);
    const { point } = edgeFrame(ring[edge], ring[(edge + 1) % ring.length]);
    brickWalk([point(station, 0.13), point(station, depth)], 1.62);
    if (id === 407401941) {
      banks(mass, borders, [point(station - 0.8, depth - 0.22), point(station + 0.8, depth - 0.22)], 0, [1], false);
    }
  }

  // Continue the brick field to the five garden beds. Leave the grass
  // behind them intact and bring each side path to its own front step.
  const houses = plan.buildings.find(b => b.id === 407403176).ring;
  const front = edgeFrame(houses[3], houses[0]);
  clay.shape([front.point(-0.38, 2.52), front.point(front.length, 2.52),
    front.point(front.length, 4.71), front.point(-0.38, 5.13)]);
  const duke = road(20606543);
  freemasonBend({ clay, gardens, paving, mass, borders }, rowBank, front,
    footprint(407403217), duke, footprint(407402054));
  dukeCourts({ mass, borders, clay, gardens, paving, tables, trees, landings }, duke, alley, south, {
    court: courtWall, corner: footprint(407401989), block: footprint(407401977), end: footprint(407401901),
  });
  const dukeEnd = borders.at(-1).stations.at(-1);
  const collegeRamp = collegeLandings({ mass, borders, landings, clay, paving }, paths.get(392769220), dukeEnd);
  collegeWalk({ mass, borders, clay, gardens, trees, paving }, collegeRamp,
    paths.get(1317014268), road(1114824587), footprint(407401901));
  freemasonLandings({ mass, borders, landings, clay, paving }, paths.get(392769140), duke);
  terracePaths({ clay, gardens, paving, trees }, terraceWalk, front, edgeFrame(...terrace), freemason.width / 2);

  mewsWall(mass, shadows, clay, south[5], laneWalk, courtWall);
  // Close the exposed corners of the brick walk either side of the
  // tree on the bend. Stop at the house wall and the garden hedge.
  clay.shape([[-498.44, 339.22], [-495.98, 337.15], [-490.11, 351.7],
    [-492.12, 351.81], [-494.17, 344.42], [-496.24, 344.51]]);

  // Plant only the broad verges and court lawns beyond the walk
  // square. Keep the narrow faces and the sight lines at ramps open.
  const pavedSites = [
    [-433.59, 263.99], [-449.09, 261.26], [-473.51, 276.58], [-483.22, 281.76], [-493.12, 286.54],
    [-446.51, 281.62], [-511.39, 311.89], [-495.53, 343.46],
  ];
  pavedSites.forEach(at => gardens.well(at));

  // Align the long root opening with the clipped hedge. Its end
  // courses stop before the first stoop and the turn onto the lane.
  const cornerTree = [-473.08, 369.57];
  const hedge = edgeFrame(housesCorner.ring[19], housesCorner.ring[18]);
  const verge = (t, d) => {
    const [x, z] = hedge.point(t, d - 1.04);
    return [x + cornerTree[0] - housesCorner.ring[19][0], z + cornerTree[1] - housesCorner.ring[19][1]];
  };
  gardens.treeStrip(verge, 0, () => 1.74);

  const driveTrees = [[-464.24, 178.48], [-475.33, 183.96]];
  // Turn the brick around the two tree wells behind the drive ramps.
  // Keep both rounded ends inside the gap between the parking aisles.
  const axis = edgeFrame(...driveTrees);
  for (const center of [0, axis.length]) {
    const point = (t, d) => axis.point(center + t, d);
    gardens.well(point(0));
    const rim = Array.from({ length: 13 }, (_, i) => {
      const angle = Math.PI * i / 12;
      return point(1.14 * Math.cos(angle), -1.14 * Math.sin(angle));
    });
    const apron = [point(1.14, 2.08), ...rim, point(-1.14, 2.08)];
    clay.shape(apron);
    banks(mass, borders, apron, 0, [-1], false);
  }
  const linkTree = [-537.93, 215.77];
  gardens.well(linkTree);
  const parkTrees = [[-463.05, 101.07], [-474, 106.01], [-483.65, 111.31]];
  parkTrees.forEach(at => gardens.well(at));
  const yorkTrees = [
    [-503.65, 120.75], [-513.29, 126.05], [-523.34, 130.54],
    [-544.37, 140.87], [-554.25, 145.7], [-564.13, 150.53],
  ];
  yorkTrees.forEach(at => gardens.well(at));
  const bayTree = [-497.42, 218.61];
  const sites = [
    ...pavedSites, cornerTree,
    bayTree, ...driveTrees, linkTree,
    ...parkTrees, ...yorkTrees,
  ];
  sites.forEach((at, i) => {
    grass.disc(...at, 1.04);
    trees.push({ id: 206047260 + i, at, clearance: 4.65, spreading: true, size: 0.91 + (i % 3) * 0.06 });
  });

  // Finish the grass strips between the walks and the front gardens.
  grass.ribbon([[-448.24, 262.41], [-433.44, 262.48]], 5.9, false);
  grass.ribbon([[-489.6, 347.94], [-504.94, 346.96]], 9, false);
  grass.ribbon([[-501.82, 119.89], [-565.15, 151.27]], 5.8, false);
  grass.shape([[-461.1, 98.52], [-491.55, 113.91], [-487.54, 121.28], [-459.22, 109.14]]);
  grass.ribbon([[-502.4, 217.73], [-522.17, 227.47]], 3.6, false);

  // Stone carriageways and flush brick crossings at the four arms
  // of Yarmouth and Freemason. The contrasting headers face traffic.
  setts.ribbon([[-412.72, 272.81], ...f.slice(2, 6), [-532.77, 310.73]], freemason.width, false);
  setts.ribbon([[-481.99, 355.51], ...y.slice(5, 11), [-540.24, 233.31]], yarmouth.width, false);
  // The cobbles end where Yarmouth turns away from the Mews.
  const mouth = edgeFrame(m[9], m[8]);
  const exit = edgeFrame(y[3], y[2]);
  // Close the gap to the first pair of standing stones at the change
  // to asphalt. A second course spans the ends of both channels.
  setts.ribbon([y[4], y[3], exit.point(4.8)], yarmouth.width, false);
  setts.shape([mouth.point(6.85, -3.75), [-485.85, 354.93], y[3]]);
  paving.sill(exit.point(4.48, -3.75), exit.point(4.48, 3.75));
  paving.sill(exit.point(4.8, -3.75), exit.point(4.8, 3.75));

  // The recessed door and projecting bay on the far side share
  // a short brick apron, with stone against the foot of the wall.
  const turn = paving.returnGutter(mouth.point(6.7, 1.72), [-485.02, 362.08], exitCurbs[1].stations.at(-1)(0));
  tables.shape([bay[6], mouth.point(9.05, 1.72), ...turn, [-485.49, 366.02], bay[8], bay[7]]);
  setts.shape([...turn, y[3]]);
  paving.sill(bay[6], bay[7]);
  paving.sill(bay[7], bay[8]);
  const surfaces = { paving, setts, tables, clay, crossingBed, bars };
  mewsBays({ ...surfaces, mass, borders }, mouth, mews.width, bay, mewsCurb);
  const service = road(20587798);
  freemasonDrive(surfaces, mass, service, paths.get(1215394610).pts);
  const workshop = plan.buildings.find(b => b.id === 407401931);
  freemasonFronts({ ...surfaces, mass, borders, grass, gardens }, westBlock, service, workshop);
  const drive = road(400685133);
  const approaches = {
    south: eastBend.stations.at(-1)(0), north: bendCurbs[0].stations[0](0),
    opposite: [westBend.stations.at(-1), bendCurbs[1].stations[0]],
  };
  const garageReturns = laneMouths({ ...surfaces, mass, borders },
    { drive, alley, alleyTable, alleyCurbs, approaches, lane, y, m, exit: exitCurbs[0].stations.at(-1)(0) });
  workshopWalk(surfaces, paths.get(400685114), workshop.ring, sharedBank);
  const tableWidth = 2.54, distance = 6.34;
  for (const along of [f[4], f[6]]) {
    for (const across of [y[6], y[8]]) {
      freemasonReturn({ mass, borders, paving, clay }, f[5], along, across, distance - tableWidth / 2, freemason.width / 2);
    }
  }
  yarmouthFronts({ mass, shadows, clay, gardens, paving }, houses, footprint(407401918), footprint(407401937), row.point);
  const cross = (a, b, distance, span, width, sides = [-1, 1], setback) => {
    const { point } = edgeFrame(a, b);
    // The warning beds extend into the sidewalk. Stop the white
    // bars and brick field at the actual edge of the carriageway.
    const half = span / 2;
    const across = t => [point(t, -half), point(t, half)];
    tables.ribbon(across(distance), width, false);
    paving.crossing(point, distance, width === tableWidth ? span + 0.62 : span, width, sides, setback);
    for (const side of [-1, 1]) bars.ribbon(across(distance + side * (width / 2 - 0.08)), 0.16, false);
    return { point, distance, width };
  };
  const arms = [
    [f[4], rowCurbs.map(c => c.stations.at(-1))], [f[6], driveCurbs.map(c => c.stations[0])],
    [y[6], bendCurbs.map(c => c.stations.at(-1))], [y[8], [aisleCurb.stations[0], sharedBank.stations[0]]],
  ];
  for (const [end, curbs] of arms) {
    droppedCurbs(surfaces, cross(f[5], end, distance, freemason.width, tableWidth), curbs);
  }
  const atBute = cross(y[11], y[10], 6.16, 8.12, 2.12);
  droppedCurbs(surfaces, atBute, [courtCurb.stations.at(-1), shopCurb.stations.at(-1)]);
  buteCorners(surfaces, y, landings);

  laneCrossings({ ...surfaces, mass }, mouth, upper, lane, eastBend, bendLip, alleyTable);
  mewsVerge({ clay, paving, gardens, trees }, eastBend, courtWall, south);
  alleyVerge({ mass, paving, clay, trees, gardens }, eastBend, bendCurbs[0], footprint(407401937));

  crossingBed.ribbon(drive.pts, drive.width, false);
  garageWalk({ mass, borders, landings, bars, crossingBed, clay, paving }, paths.get(1215394611), garageReturns);
  const rear = road(1180051128);
  const join = garageLane({ mass, borders, gardens, grass, clay, paving, crossingBed }, drive, rear,
    footprint(407401909), footprint(407401921));
  const parking = plan.areas.find(a => a.id === 400685129).ring;
  const aisle = { mass, borders, paving, gardens, clay, grass, tables, crossingBed };
  yarmouthAisle(aisle, rear, join, parking, footprint);
  buteDrive(aisle, road(400685128), parking, footprint, bayTree);
  parkingCuts(surfaces, paths.get(1215394612).pts, paths.get(1215394594).pts, sharedBank);
  yarmouthCourt({ mass, borders, clay, grass, gardens, paving, setts, trees }, road(400685122),
    plan.areas.find(a => a.id === 400685123).ring, plan.buildings.find(b => b.id === 407402066).ring,
    workshop.ring, plan.buildings.find(b => b.id === 407401947).ring);

  const york = road(116528464), parkDrive = road(400602389);
  yorkWalk({ mass, borders, paving, grass, clay, tables, crossingBed, landings, gardens },
    york, parkDrive, road(400602399), paths, footprint(407401923), footprint(407403056));
  const shop = footprint(407401934);
  const belmontCorner = { mass, landings, paving, gardens, crossingBed };
  belmontLandings({ ...belmontCorner, walks, bars }, road(1493522560), paths.get(1304304266), shop, belmontWalk);
  belmontRefuge({ ...belmontCorner, grass, borders }, paths.get(1304304267));
  belmontShop({ mass, landings, trees, gardens }, shop, paths.get(1304304269), road(20587631));
  yorkApproach({ mass, borders, paving, clay, gardens, trees, landings, walks }, paths, hall, shop);
  const yorkEnd = dukeYork({ mass, borders, downtown, landings, clay, grass, gardens, trees, paving, bars, crossingBed },
    paths, york, road(408753401));
  dukeWalk({ mass, borders, downtown, landings, clay, trees, paving, bars, crossingBed },
    paths, road(120335190), road(400661281), plan.buildings.find(b => b.id === 1390753088).ring);

  // Granite blocks end independently at each alley and crossing.
  const street = road(159589315), b = street.pts;
  run(street, [[-550.31, 231.99], [-566.7, 240.09]], [1]);
  const parkStart = buteIsland({ mass, borders, clay, paving, crossingBed, downtown, landings },
    street, parkDrive, park, paths);
  // The last section faces the link. Fit the channel to the actual
  // mitre and stop at the dropped curb beside the Yarmouth crossing.
  const { linkBank, rowStart } = buteAprons({ mass, borders, clay, paving, crossingBed, landings, gardens, trees },
    street, bayRamp, { bute, shopWalk, court });
  const dukeBend = dukeBute({ mass, borders, downtown, landings, clay, grass, trees, paving, crossingBed },
    paths, road(1492961061), { yorkEnd, parkStart, rowStart });
  dukeDrives({ mass, borders, landings, clay, paving, gardens, trees, crossingBed, bars },
    duke, dukeBend, paths, road(400685132), road(400685134), footprint(407402065), footprint(407402093));
  deckPassage({ mass, borders, paving, clay, gardens, crossingBed, landings },
    road(400602395), garage, footprint(407401923));
  farragutWalk({ mass, borders, clay, gardens, trees, paving, landings }, shopRing,
    plan.areas.find(a => a.id === 400602390).ring, parkDrive, paths);
  sillStones(mass, paving.plates);
  const ramp = landings.find(l => l.crossing === 1324742539 && l.at(0, 0)[1] < y[11][1]);
  hallApproach({ mass, borders, clay, paving, gardens, trees }, street, linkBank, ramp, hall, promenade);
  for (const id of new Set(westDrives.values())) {
    const r = road(id);
    // York's walk ends at the apartment wall.
    const cut = id === 400602399 ? r.pts.slice(1) : r.pts.slice(0, 3);
    crossingBed.ribbon(cut, r.width, false);
  }
  // Stop the old road mask before the skew park crossing. The new
  // intersection follows both ramp lips instead of a parallel strip.
  const seam = edgeFrame(parkStart, rowStart);
  crossingBed.ribbon([seam.point(seam.length / 2, 0.61), ...b.slice(0, 7), [-562, 237.76]], street.width, false);
  crossingBed.ribbon(york.pts.slice(1), york.width, false);
  farragutPark(plan, mass, trees, { clay, gardens, paving });
  hallSeating(promenade, mass, paving, gardens, trees);
  const { trim, drains, plates } = paving;
  return { clay, setts, tables, trim, drains, plates, gutter: paving.gutter };
}

// The Yarmouth tables run between the actual ends of the curved
// channels. The bay projects into the west arm, so its two banks are
// at different offsets. Keep the paint off the granite at either end.
function laneCrossings({ mass, paving, tables, bars }, mouth, bend, lane, east, bendLip, alley) {
  const table = ({ point }, start, end, left, right, shiftLeft, shiftRight) => {
    const middle = (start + end) / 2, width = end - start;
    const low = left + 0.32, high = right - 0.32;
    tables.shape([point(start, left), point(end, left), point(end, right), point(start, right)]);
    paving.trim.brickCrossing({
      at: (t, d) => point(middle - d, low + t), length: high - low, half: width / 2 + 0.03,
    });
    for (const t of [start + 0.08, end - 0.08]) bars.ribbon([point(t, low), point(t, high)], 0.16, false);
    for (const [side, edge, shift] of [[-1, left, shiftLeft], [1, right, shiftRight]]) {
      paving.sill(point(middle + side * width / 2, edge), point(middle - side * width / 2, edge));
      // Flare the brick approaches into stone pads. Offset the two
      // adjacent warning beds away from the inside of the tight turn.
      const length = lanePadLength, pad = 2.92;
      const at = (t, d) => {
        const flare = Math.min(1, (length - t) / 0.3);
        const across = d * (width + (pad - width) * flare) / pad;
        return point(middle + shift * flare + side * across, edge + side * (length - t));
      };
      paving.trim.landing({ at, length, width: pad });
      const [x, z] = point(0), [u, v] = point(1);
      paving.plates.push([...at(length - 1.02, 0), Math.atan2(side * (z - v), side * (u - x))]);
    }
  };
  table(mouth, 6.7, 9.05, -3.75, 1.72, 0.58, -0.14);
  table(bend, 5.68, bendLip, -3.75, 3.75, 0, 0.56);
  const along = edgeFrame(lane.pts[0], lane.pts[1]);
  table(along, 4.78, 7.02, -lane.width / 2, lane.width / 2, 0, 0);
  table(alley.axis, alley.start, alley.end, -alley.half, alley.half, 0.08, -0.02);

  // Meet the first standing stone on the longer, outside return.
  const stations = [d => bend.point(bendLip, -3.75 - d), east.stations[0]];
  paving.gutter({ stations });
  paving.trim.curbBorder({ stations, width: east.width });

  const bank = edgeFrame(east.stations[0](0), east.stations[1](0));
  for (const [axis, t, d] of [[bank, 1.8, -0.88], [mouth, 11.4, -4.51], [along, 9.15, -3.17]]) {
    paving.trim.landing({ at: (u, v) => axis.point(t + u - 0.34, d + v), length: 0.68, width: 0.68, files: 1 });
    hallLantern(mass, axis.point(t, d));
  }
}

// Follow the two different Yarmouth bearings. Each lantern sits on
// the curb side of the brick header, clear of the turn into the lane.
function alleyVerge({ mass, paving, clay, trees, gardens }, bend, straight, bay) {
  const approach = edgeFrame(bend.stations.at(-1)(0), bend.stations.at(-2)(0));
  const row = edgeFrame(straight.stations[1](0), straight.stations[0](0));
  for (const [bank, center, light, id] of [
    [approach, 6.32, 1.94, 206049011], [row, row.length - 7.48, row.length - 2.13, 206049012],
  ]) {
    gardens.treeStrip(bank.point, center, () => 1.82);
    trees.push({ at: bank.point(center, 1.08), id, size: 0.8, clearance: 4.28 });
    const at = (t, d) => bank.point(light + t - 0.34, 0.94 + d);
    paving.trim.landing({ at, length: 0.68, width: 0.68, files: 1 });
    hallLantern(mass, at(0.34, 0));
  }

  // The gabled house steps back at its side door. Take the stone
  // landing from the bottom tread to the brick walk, then return
  // the border along the two wall lines instead of across the gate.
  const { point } = edgeFrame(bay[10], bay[11]);
  const at = (t, d) => point(13.57 - d, t - 0.78);
  paving.trim.landing({ at, length: 1.34, width: 1.9 });
  clay.shape([point(0, -1.3), point(12, -1.3), point(12, -0.91), point(21.34, -0.91),
    point(21.34, 0.95), point(0, 0.95)]);
  for (const [l, r, depth] of [[0, 12, -1.3], [12, 12.62, -0.91], [14.52, 21.34, -0.91]]) {
    paving.sill(point(l, depth), point(r, depth));
  }
}

// The long court wall steps towards the east walk between two hedges.
// Return the brick to the wall and turn the headers with the recess.
// Place the tree on the wider portion of the strip beyond the inlet.
function mewsVerge({ clay, paving, gardens, trees }, { stations }, wall, south) {
  const walk = edgeFrame(south[5], south[6]);
  const front = edgeFrame(wall[8], wall[9]);
  const edge = t => walk.point(t, -1.2);
  const [x, z] = walk.point(0), [u, v] = walk.point(1);
  const project = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const near = project(wall[8]), far = project(wall[9]);
  clay.shape([edge(near), wall[8], wall[9], edge(far)]);
  paving.sill(wall[8], wall[9]);
  for (const [t, end] of [[near, 0], [far, front.length]]) {
    const sign = end ? -1 : 1;
    paving.trim.curbBorder({ width: 0, stations: [
      d => edge(t + sign * d), d => front.point(end + sign * d, 0.32),
    ] });
  }

  const bank = edgeFrame(stations[0](0), stations[1](0));
  const at = (t, d) => bank.point(t, -d);
  gardens.treeStrip(at, 7.6, () => 1.34);
  trees.push({ id: 206049010, at: at(7.6, 0.84), size: 0.78, clearance: 3.85 });
}

// At Freemason both streets turn at the crossing. Intersect the actual
// curb tangents on each quadrant so the two channels start exactly at
// the paint. Drop the short run of granite at both ramp mouths.
function freemasonReturn({ mass, borders, paving, clay }, origin, along, across, lip, half) {
  const front = edgeFrame(origin, along), side = edgeFrame(origin, across);
  const [x, z] = front.point(1), [u, v] = side.point(1);
  const dx = x - origin[0], dz = z - origin[1];
  const du = u - origin[0], dv = v - origin[1];
  const sin = dz * du - dx * dv, cos = dx * du + dz * dv;
  const bank = Math.sign(sin);
  const cut = half * (1 + cos) / Math.abs(sin);
  const a = front.point(lip, bank * half), b = side.point(lip, -bank * half);
  const turn = paving.returnGutter(a, front.point(cut, bank * half), b);
  banks(mass, borders, turn, 0, [-bank]);
  clay.shape([...turn, front.point(lip, lip * sin / (1 + cos))]);
}

// Close the three bare returns at Yarmouth. Measure from the long
// Freemason tangent for the street fittings, then from each actual
// wall for the garden edge. Keep the staggered porch walks open.
function yarmouthFronts({ mass, shadows, clay, gardens, paving }, row, house, bay, point) {
  // The side garden at the end of the terrace turns in behind the
  // first front hedge. Carry the soldier course down to the alley.
  const flank = edgeFrame(row[3], row[2]);
  const end = (t, d) => flank.point(t, -d);
  const verge = [end(-2.92, -1.43), end(-2.92, 1.57), end(-2.19, 2.3), end(12.89, 2.3)];
  clay.shape([...verge, end(12.89, 4.58), end(-4.23, 4.51), end(-4.23, -1.43)]);
  for (let i = 1; i < verge.length; i++) paving.sill(verge[i], verge[i - 1]);
  gardens.bed(end(-1.86, 1.04), end(4.86, 1.04));
  gardens.bed(end(5.32, 1.04), end(12.03, 1.04));

  // Return the ironwork around the clipped corner. The two piers
  // either side of the front path are set back from the door swing.
  const wall = edgeFrame(house[5], house[4]).point;
  const side = edgeFrame(house[5], house[6]).point;
  const fence = [side(10.32, 0.82), side(5.64, 0.82), side(-0.43, 0.82),
    wall(0.24, -1.19), wall(5.06, -1.19)];
  gardenWall(mass, shadows, fence);
  gardenWall(mass, shadows, [wall(7.9, -1.19), wall(12.34, -1.19)]);
  clay.shape([...fence, wall(12.64, -1.19), wall(12.64, -2.49),
    wall(-2.24, -2.49), side(10.32, 2.32)]);
  const door = edgeFrame(house[2], house[3]);
  const pad = edgeFrame(door.point(door.length / 2, 0.08), door.point(door.length / 2, 1.59));
  paving.trim.landing({ at: pad.point, length: pad.length, width: 1.62 });

  // Follow the projecting bay back to the existing circular tree pit.
  // The walk pinches down to a single brick header beside the glass.
  const shoulder = [point(-11.96, -9.88), point(-11.71, -15.28), ...bay.slice(6, 11)];
  clay.shape([...shoulder, point(-5.95, -9.46), point(-7.84, -8.21)]);
  paving.sill(shoulder[0], shoulder[1]);
  for (let i = 3; i < shoulder.length; i++) paving.sill(shoulder[i - 1], shoulder[i]);
  gardens.bed(point(-13.04, -10.36), point(-13.04, -14.7));

  // Black lanterns sit behind the granite, outside the through walks
  // and clear of the two warning panels sharing each corner.
  for (const [x, z] of [[9.72, 5.19], [-10.26, 4.94], [8.24, -9.24], [-4.58, -11.63]]) {
    const foot = edgeFrame(point(x - 0.34, z), point(x + 0.34, z));
    paving.trim.landing({ at: foot.point, length: foot.length, width: 0.69, files: 1 });
    hallLantern(mass, point(x, z));
  }
}

// Cut the two sets of flags along the angle bisector, keeping the
// last granite course and warning plates square to the painted bars.
function pairedRamps(paving, incoming, outgoing) {
  const [x, z] = incoming.at(0, 0);
  const [a, b] = incoming.at(1, 0), [c, d] = outgoing.at(1, 0);
  const angle = Math.atan2(b - z, a - x) - Math.atan2(d - z, c - x);
  const skew = 1 / Math.tan(angle / 2);
  // The short southern ramp runs out of stone before the full
  // inside corner. Clip the joint at the same point on both ramps.
  const reach = Math.min(incoming.length, outgoing.length) - 0.46;
  for (const [ramp, slope] of [[incoming, skew], [outgoing, -skew]]) {
    warning(paving, ramp);
    const { at, length } = ramp;
    ramp.at = (t, offset = 0) => {
      const weight = Math.max(0, 1 - t / (length - 0.3));
      const cut = Math.min(slope * offset, reach);
      return at(t + weight * cut, offset + weight * (cut / slope - offset));
    };
  }
  return angle;
}

// The two carriageways meet the short median path at different angles.
// Split the flags at its midpoint, with a square warning panel facing
// each ladder. The short nose stops inside the survey circle.
function belmontRefuge({ mass, grass, borders, paving, landings, gardens, crossingBed }, link) {
  const { length, point } = edgeFrame(...link.pts);
  for (const side of [-1, 1]) {
    const ramp = { length: length / 2, width: 3.2,
      at: (t, d) => point(length / 2 + side * t, side * d) };
    landings.push(ramp);
    warning(paving, ramp);
    // The paths have round end caps. Square the asphalt off at each
    // granite sill, completely under the first stripe of each ladder.
    const toe = (t, d) => ramp.at(ramp.length + t, d);
    crossingBed.shape([toe(0, -1.78), toe(1.52, -1.78), toe(1.52, 1.78), toe(0, 1.78)]);
  }

  // Follow the bend on the long side. Keep the channel outside the
  // granite, with a full inlet on each of the long straight runs.
  function island(points) {
    const rim = points.map(([x, d]) => point(x, d));
    grass.shape(rim);
    banks(mass, borders, [...rim, rim[0]], 0, [1], false);
    const curb = borders.at(-1);
    curb.width = 0.31;
    sidewalkCurb(mass, curb.stations, curb.width, false, false);
    paving.gutter(curb, { frameInlets: true, fitEnds: true });
  }
  island([[3.32, -2.32], [1.97, -2.32], [1.35, -3.09], [5.21, -20.36],
    [6.12, -21.07], [9.16, -21.07], [9.84, -20.23], [6.04, -3.05], [5.17, -2.32]]);
  island([[2.61, 2.36], [3.89, 2.36], [4.3, 2.92], [3.97, 4.03],
    [3.26, 4.57], [-0.32, 4.57], [-0.72, 4.03], [-0.34, 2.87], [0.34, 2.36]]);
  gardens.bed(point(4.14, -5.74), point(5.22, -10.61));
  gardens.bed(point(5.79, -13.02), point(7.06, -18.68));
}

// The shop threshold is parallel to the displays. Taper the outer
// file to the promenade and keep a clear opening opposite the doors.
function belmontShop({ mass, landings, trees, gardens }, shop, walk, street) {
  const { point, length } = edgeFrame(shop[2], shop[3]);
  const mid = length / 2, [a, b] = walk.pts;
  const inner = edgeFrame(a, b).point(0, walk.width / 2);
  const [x, z] = point(0), [u, v] = point(1);
  const depth = t => {
    const [i, j] = point(t);
    return ((inner[0] - i) * (b[1] - a[1]) - (inner[1] - j) * (b[0] - a[0])) /
      ((u - x) * (b[0] - a[0]) + (v - z) * (b[1] - a[1]));
  };
  const span = depth(mid) - 0.13;
  landings.push({ length: span, width: 3.54, files: 3,
    at: (t, d) => point(mid - d, 0.13 + (depth(mid - d) - 0.13) * t / span) });

  // The brick strip narrows towards the corner. Set the root wells
  // back from the two dropped curbs and clear of the existing inlet.
  const bank = edgeFrame(street.pts[3], street.pts[4]);
  const at = (t, d) => bank.point(t, street.width / 2 + d);
  for (const [id, center] of [[13043042690, 1.93], [13043042691, 12.83]]) {
    gardens.treeStrip(at, center, () => 1.58);
    trees.push({ id, at: at(center, 0.97), size: 0.77, clearance: 4.67, spreading: true });
  }
  for (const t of [6.87, 15.54]) hallLantern(mass, at(t, 0.96));
}

// Meet the Yarmouth ramp on a mitre. Cut the end of the shop walk
// against its outside edge, so the three panels have no overlap.
function belmontLandings({ mass, landings, walks, bars, paving, gardens, crossingBed }, avenue, crossing, shop, walk) {
  const [heel, centre, island] = crossing.pts;
  const approach = edgeFrame(heel, centre);
  const { point } = edgeFrame(avenue.pts[2], avenue.pts[1]);
  const half = avenue.width / 2;
  const [u, v] = point(1);
  const depth = (heel[0] - centre[0]) * (v - centre[1]) - (heel[1] - centre[1]) * (u - centre[0]);
  // Bring the sill out to the edge of the channel so the two
  // warning surrounds fit on their own sides of the diagonal joint.
  const length = approach.length * (1 - half / depth) + 0.46;
  const lip = d => approach.point(length, d);
  const ramp = { width: crossing.width, at: approach.point, length };
  const side = landings.find(l => l.crossing === 1492961056 && edgeFrame(l.at(0, 0), heel).length < 0.01);
  const [a, b] = side.at(0, 1);
  const offset = ([x, z]) => (x - heel[0]) * (a - heel[0]) + (z - heel[1]) * (b - heel[1]);
  const rate = offset(walk.at(walk.length, 0)) - offset(walk.at(walk.length - 1, 0));
  walk.endCut = -offset(walk.at(walk.length, 1)) / rate;
  walk.length -= side.width / 2 / rate;
  landings.push(ramp);
  const angle = pairedRamps(paving, ramp, side);
  const reach = (side.length - length * Math.cos(angle)) / Math.sin(angle);
  const arc = paving.returnGutter(lip(-crossing.width / 2 - 0.24), lip(reach),
    side.at(side.length, side.width / 2 + 0.24));
  banks(mass, [], arc, 0, [-1]);
  crossingBed.shape([...arc, approach.point(length + 0.81, reach - 0.89),
    approach.point(length + 0.81, -crossing.width / 2)]);

  const start = lip(crossing.width / 2 + 0.52);
  const line = [start, point(5.6, half), point(12.4, half)];
  walks.shape([...line, point(13.1, 10.83), shop[2], walk.at(walk.length, walk.half), heel, ...arc.slice().reverse()]);
  bars.stripes([approach.point(length + 0.16), centre.map((v, i) => v + 0.93 * (island[i] - v))], crossing.width);

  // Cut the short walk between the hedge and the channel.
  // The first joint follows the ramp, the last follows the avenue.
  const inner = d => approach.point(0.38 - d, crossing.width / 2);
  const outer = d => point(12.32, half + 1.65 + d);
  const run = edgeFrame(inner(0), outer(0));
  landings.push({ length: run.length, width: 2, at(t, d) {
    const a = inner(d), b = outer(d);
    return a.map((x, i) => x + (b[i] - x) * t / run.length);
  } });

  // Keep the short bank and gutter on the same mitre near the rim.
  const curbs = [];
  banks(mass, curbs, line, 0, [1]);
  const { stations } = curbs[0];
  for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], 1, []);
  gardens.bed(point(7.3, 9.36), point(11.63, 9.36));
  for (const ramp of landings) {
    if (ramp === side || (ramp.crossing !== 1492961056 && ramp.crossing !== 400602403)) continue;
    warning(paving, ramp);
    const { at, length, width } = ramp;
    if (ramp.crossing === 400602403) paving.sill(at(length, -width / 2), at(length, width / 2));
  }
}

// The north crossing has an extra OSM node in the east sidewalk.
// The two pieces are too short to produce a single landing in the
// road splitter. Bridge the node with one run from the corner to Duke.
function freemasonLandings({ mass, borders, landings, clay, paving }, { id, pts, width }, duke) {
  const ramps = landings.filter(r => r.crossing === id);
  const approach = edgeFrame(pts[7], pts[5]);
  const east = { at: approach.point, length: approach.length - duke.width / 2, width, crossing: id };
  landings.push(east);
  ramps.splice(5, 0, east);
  // Close the brick approach between the garden and the skewed lip.
  const north = ramps[3];
  clay.shape([[-416.15, 265.92], [-414.71, 264.1], [-410.62, 264.1],
    north.at(north.length, -width / 2), north.at(north.length, width / 2), [-415, 269.03]]);
  for (let i = 0; i < ramps.length; i += 2) {
    const incoming = ramps.at(i - 1), outgoing = ramps[i];
    // Intersect the sill lines before sweeping the two stone courses
    // around the corner. The western zebra leans towards the houses.
    const angle = pairedRamps(paving, incoming, outgoing);
    const reach = (outgoing.length - incoming.length * Math.cos(angle)) / Math.sin(angle);
    const tip = incoming.at(incoming.length, reach);
    const front = incoming.at(incoming.length, width / 2);
    const back = outgoing.at(outgoing.length, -width / 2);
    const arc = paving.returnGutter(front, tip, back);
    banks(mass, borders, arc, 0, [-1], false);
    clay.shape([incoming.at(0, 0), ...arc]);
  }
}

function collegeLandings({ mass, borders, landings, clay, paving }, { id, width }, dukeEnd) {
  const ramps = landings.filter(r => r.crossing === id);
  for (let i = 0; i < ramps.length; i += 2) {
    pairedRamps(paving, ramps.at(i - 1), ramps[i]);
  }
  // Turn the Duke brickwork between the two lips at the Mews walk.
  const [, south, east] = ramps;
  const lip = east.at(east.length, -width / 2);
  const toe = south.at(south.length, width / 2);
  const turn = paving.returnGutter(lip, [-409.98, 425.16], toe);
  banks(mass, borders, turn, 0, [-1], false);
  // Continue the channel from the last Duke stone at walking grade.
  const apron = { width: 0, stations: [dukeEnd, d => east.at(east.length - d, width / 2)] };
  paving.gutter(apron);
  paving.trim.curbBorder(apron);
  clay.shape([[-413.69, 417.06], dukeEnd(0), apron.stations[1](0),
    ...turn, south.at(south.length, -width / 2), south.at(0, -width / 2)]);
  return south;
}

// College Place diverges from the storefronts west of Duke. Keep the
// brick walk on the mapped line and give the extra width to the verge.
// End the last course just beyond the block, inside the survey circle.
function collegeWalk({ mass, borders, clay, gardens, trees, paving }, ramp, walk, street, front) {
  const axis = [walk.pts[3], walk.pts[2]], half = walk.width / 2;
  const { point: p } = edgeFrame(...axis);
  const road = edgeFrame(street.pts[5], street.pts[6]);
  const curb = t => road.point(t, -street.width / 2);
  const depth = walkReach([curb(0), curb(1)])(p, 0);
  const [x, z] = axis[0], [u, v] = p(1);
  const station = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const end = station(front[14]) + 0.54;
  const heel = ramp.at(0, -ramp.width / 2), lip = ramp.at(ramp.length, -ramp.width / 2);
  const start = walkReach([heel, lip])((d, t) => p(t, d), 0);
  const join = p(4, depth(4)), tail = p(end, depth(end));
  clay.shape([...front.slice(9, 15), p(end, -2.2), tail, join, lip, heel]);

  // Follow the skewed landing edge all the way across both headers.
  // Break the straight courses at the two returns of the projecting bay.
  let from = start;
  for (const t of [station(front[11]) - 0.16, station(front[12]) - 0.16, end - 0.32]) {
    for (const side of [-1, 1]) {
      const offset = d => side * (half - 0.22 + d);
      paving.trim.curbBorder({ width: 0, stations: [
        d => p(from(offset(d)), offset(d)), d => p(t, offset(d)),
      ] });
    }
    paving.sill(p(t, half), p(t, -half));
    from = () => t + 0.32;
  }
  for (const i of [9, 11, 13]) paving.sill(front[i], front[i + 1]);

  // The ramp lip is slightly back from the road tangent. Ease the
  // first stones into line before the first grate and tree opening.
  banks(mass, borders, [lip, join, tail], 0, [-1]);
  paving.gutter(borders.at(-1), { frameInlets: true, fitEnds: true });
  const verge = (t, d) => p(t, depth(t) - d);
  for (const [i, t] of [8.1, 19.2, 31.8].entries()) {
    gardens.treeStrip(verge, t, s => depth(s) - half - 0.24);
    trees.push({ id: 13170142680 + i, at: verge(t, 1.48), size: 0.84, clearance: 4.4, spreading: true });
  }
  for (const t of [4, 26.9]) {
    const at = (s, d) => p(t + s - 0.34, depth(t) - 0.98 + d);
    paving.trim.landing({ at, length: 0.68, width: 0.68, files: 1 });
    hallLantern(mass, at(0.34, 0));
  }

  // The bench looks in towards the walk. Keep its pad, back and
  // the two low planting beds on the street side of the brick header.
  gardens.bed(verge(10.58, 1.36), verge(15.4, 1.36));
  gardens.bed(verge(27.85, 1.36), verge(30, 1.36));
  paving.trim.landing({ at: (t, d) => p(22.58 + t, 3.15 + d), length: 3.26, width: 2.16 });
  seat(mass, p, 24.06, 3.42);
}

// The short zebra at the park drive stops inside the asphalt on both
// sides. Take the two ramp lips from the drive width, then cut the
// intervening flags back to the landing at the next driveway.
function buteIsland({ mass, borders, clay, paving, crossingBed, downtown, landings }, street, drive, park, paths) {
  const crossing = paths.get(1215394600);
  const [bend, east, west] = street.pts;
  const { point } = edgeFrame(east, west);
  const { point: lane, length: depth } = edgeFrame(east, crossing.pts[1]);
  const half = street.width / 2;
  const ramp = side => {
    const length = 1.62;
    const at = (t, d) => lane(depth + side * d, side * (drive.width / 2 + length - t));
    const landing = { at, length, width: crossing.width };
    paving.trim.landing(landing);
    return landing;
  };
  const approach = ramp(-1), island = ramp(1);
  warning(paving, approach);
  warning(paving, island);
  const other = landings.find(l => l.crossing === 1215394598 && l.at(0, 0)[0] > l.at(l.length, 0)[0]);
  panels(downtown, [...park.pts.slice(0, -1), approach.at(0, 0)], park.width);
  panels(downtown, [other.at(0, 0), island.at(0, 0)], paths.get(1215394599).width);

  // Round the three exposed corners. Trim the square asphalt and
  // brick fields to the same curve as the two stone gutter courses.
  function turn(start, landing, side) {
    const lip = landing.at(landing.length, side * (landing.width / 2 + 0.06));
    const [x, z] = point(0, -half), [u, v] = point(1, -half);
    const tip = point((lip[0] - x) * (u - x) + (lip[1] - z) * (v - z), -half);
    const arc = paving.returnGutter(start, tip, lip);
    crossingBed.shape([...arc, lip.map((v, i) => v + (tip[i] - start[i]) * 0.7),
      start.map((v, i) => v + (tip[i] - v) * 1.7)]);
    return arc;
  }
  const approachBank = [];
  banks(mass, approachBank, [[-430.53, 172.89], bend, [-462.46, 188.53]], street.width, [-1], false);
  const [{ stations }] = approachBank;
  const parkTurn = turn(stations.at(-1)(0), approach, 1);
  banks(mass, borders, [...stations.slice(0, -1).map(s => s(0)), ...parkTurn], 0, [-1]);
  const straight = borders.at(-1).stations.slice(0, stations.length);
  paving.gutter({ stations: straight }, { frameInlets: true });
  for (let i = 1; i < straight.length; i++) {
    const a = straight[i - 1], b = straight[i];
    clay.shape([a(0), b(0), b(2.6), a(2.6)]);
  }
  clay.shape([...parkTurn, approach.at(0, 0), straight.at(-1)(2.6)]);

  const a = turn(point(4.38, -half), island, -1).reverse();
  const b = turn(point(7.68, -half), other, 1);
  banks(mass, borders, [...a, ...b], 0, [-1]);
  paving.gutter({ stations: borders.at(-1).stations.slice(a.length - 1, a.length + 1) });
  clay.shape([...a, ...b, other.at(0, 0), island.at(0, 0)]);
  return straight[0](0);
}

// Between the Bute drives the two brick walks diverge from the street.
// Tuck the verge under their headers, sharing the curb's mitred cuts.
function buteAprons(surfaces, street, bayRamp, walks) {
  const { mass, borders, clay, paving, crossingBed, landings } = surfaces;
  const runs = [], b = street.pts;
  banks(mass, runs, [[-481.24, 197.81], b[3], b[4], [-543.46, 228.53]], street.width, [-1], false);
  banks(mass, runs, [[-502.17, 208.12], [-519.07, 216.5]], street.width, [1], false);
  banks(mass, runs, [[-431, 173.12], b[0], [-494.12, 204.15]], street.width, [1], false);
  banks(mass, runs, [[-527.44, 220.64], [-536.5, 225.1]], street.width, [1], false);
  const [link, shops, row, court] = runs;
  buteVerge(surfaces, walks, row, shops, court);
  for (const ramp of landings) {
    if (ramp.crossing === 1215394595 || ramp.crossing === 1215394596) warning(paving, ramp);
  }
  for (const stations of [link.stations.slice(0, -1), shops.stations, row.stations, court.stations]) {
    // The Yarmouth corner already carries its channel to the court drive.
    if (stations !== court.stations) paving.gutter({ stations }, { frameInlets: true });
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      clay.shape([a(0), b(0), b(2.6), a(2.6)]);
    }
  }

  // Turn the channel into each drive. Project the crossing lip onto
  // the curb tangent so the granite and asphalt share the same curve.
  function corner(curb, lip, back) {
    const [x, z] = curb(0), [u, v] = curb(1);
    const depth = (lip[0] - x) * (u - x) + (lip[1] - z) * (v - z);
    const tip = [lip[0] - depth * (u - x), lip[1] - depth * (v - z)];
    const arc = paving.returnGutter(curb(0), tip, lip);
    // Overlap both asphalt beds beneath the channel at the skew cut.
    const overlap = tip.map((c, i) => c + (c - curb(0)[i]) / 2);
    crossingBed.shape([...arc, overlap, curb(-0.6)]);
    clay.shape([...arc, back, curb(2.6)]);
    return arc.slice(1);
  }

  // Build the curb and its header in one run, dropping only at the
  // crossing lips. The house row ends on the east side of its drive.
  function fromRamp({ stations }, crossing, side, east = false) {
    const { at, length, width } = landings.find(l =>
      l.crossing === crossing && (l.at(0, 0)[0] > l.at(l.length, 0)[0]) === east);
    const offset = side * width / 2;
    const arc = corner(east ? stations.at(-1) : stations[0], at(length, offset), at(0, offset));
    const line = stations.map(s => s(0));
    return east ? [...line, ...arc] : [...arc.reverse(), ...line];
  }
  banks(mass, borders, fromRamp(row, 1215394596, -1, true), 0, [1]);
  banks(mass, borders, fromRamp(court, 1215394595, 1), 0, [1]);

  // Offset the short landing towards the street to clear the bay
  // house door flags. Turn the granite directly onto its street edge.
  const lip = bayRamp.at(bayRamp.length, -bayRamp.width / 2);
  const turn = corner(shops.stations.at(-1), lip, bayRamp.at(0, -bayRamp.width / 2));
  banks(mass, borders, [...fromRamp(shops, 1215394596, 1), ...turn], 0, [1]);
  // The last stones share their end cut with the skew ramp at the hall.
  banks(mass, borders, fromRamp(link, 1215394598, -1), 0, [-1], false);
  return { linkBank: borders.at(-1), rowStart: row.stations[0](0) };
}

// Between Duke and Yarmouth the brick footway holds its bearing
// while the street narrows. Measure each opening from the granite
// face to the street-side header, leaving all three walks intact.
function buteVerge({ mass, gardens, paving, trees }, { bute, shopWalk, court }, row, shops, corner) {
  const sections = [
    [row.stations, bute.pts, [11.1], [5.9]],
    [row.stations.slice(1), bute.pts, [17.1, 33.55, 47.1], [9.5, 24.9, 40.2]],
    [shops.stations, shopWalk.pts, [12.7], [6.8]],
    [corner.stations, court.pts.slice(1), [5.9], []],
  ];
  let id = 4006851270;
  for (const [[a, b], walk, pits, lamps] of sections) {
    const { point } = edgeFrame(a(0), b(0));
    const edge = walkReach(walk)(point, 1.2);
    for (const t of pits) {
      gardens.treeStrip(point, t, s => edge(s) - 0.09);
      const at = point(t, (edge(t) + 0.25) / 2);
      trees.push({ id: id++, at, clearance: 4.5, spreading: true, size: 0.81 });
    }
    for (const t of lamps) {
      const at = (s, d) => point(t + s - 0.31, 0.87 + d);
      paving.trim.landing({ at, length: 0.62, width: 0.62, files: 1 });
      hallLantern(mass, at(0.31, 0));
    }
  }
}

// Wrap the narrow lawn behind the projecting bay. Keep the deep
// bed on the return, clear of the low window and the entrance.
function buteGardens({ clay, grass, gardens, paving }, front, court, ramp, footprint) {
  const bay = footprint(407403087);
  grass.shape([...bay.slice(14, 21), front.point(front.length, -3.2),
    front.point(front.length, -1.2), front.point(0, -1.2)]);
  gardens.bed(front.point(8.99, -2.33), front.point(11.14, -2.33));

  // The last stoop opens onto the side of the ramp. Cut its two
  // short brick courses to the skew of the wider driveway apron.
  const house = footprint(407401926);
  const wall = edgeFrame(house[10], house[11]);
  const heel = ramp.at(0, -ramp.width / 2), toe = ramp.at(ramp.length, -ramp.width / 2);
  const depth = walkReach([heel, toe])(wall.point, 0);
  grass.shape([house[9], house[10], house[11], toe, heel, court.pts[2], court.pts[1]]);
  stoopPath(clay, paving, wall.point, depth, 8.51, 1.42, 0.99);
  gardens.bed(wall.point(0.58, 1.12), wall.point(6.92, 1.12));
}

// Depth along a wall or curb normal to the edge of a skew brick walk.
function walkReach([a, b]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const offset = ([x, z]) => ((x - a[0]) * dz - (z - a[1]) * dx) / length;
  return (point, edge) => {
    const rate = offset(point(0, 1)) - offset(point(0, 0));
    return t => (edge - offset(point(t, 0))) / rate;
  };
}

// The shortest stoop leaves less than one stone before the walk.
// Tuck the sill beneath the step and omit the two side courses there.
function stoopPath(clay, paving, point, inner, gate, step, flare) {
  const limit = Math.min(inner(gate - flare), inner(gate + flare));
  const foot = x => point(gate + x, Math.min(step, limit - 0.32));
  paving.sill(foot(-0.91), foot(0.91));
  if (limit <= step + 0.32) return;
  const mouth = x => point(gate + x, inner(gate + x));
  clay.shape([foot(-0.91), foot(0.91), mouth(flare), mouth(-flare)]);
  for (const side of [-1, 1]) {
    paving.trim.curbBorder({ width: 0, stations: [
      d => point(gate + side * (0.91 - d), step + 0.32),
      d => mouth(side * (flare - d)),
    ] });
  }
}

// Past the Mews the walk widens as the three recessed fronts step
// back. End the paving at the last gate inside the survey circle.
function yarmouthStoops({ mass, shadows, clay, grass, paving }, { stations }, { point }, { id, ring, top }) {
  const [, turn, lip] = stations;
  const start = turn(3.05), end = point(21.4, 7.2);
  const margin = edgeFrame(start, end), reach = walkReach([start, end]);
  clay.shape([lip(0), turn(0), point(18.6, 3.75), end, start, lip(3.05)]);
  grass.shape([lip(3.05), start, end, point(21.4, 11.52), ...ring.slice(15, 20)]);

  // Cut the soldier course at the actual mouths of the splayed
  // paths. The first joint shares the mitre of the turning curb.
  let previous = [d => lip(3.05 - d), d => turn(3.05 - d)];
  for (const i of terraceWalls.get(id).slice().reverse()) {
    const wall = edgeFrame(ring[i], ring[i + 1]);
    const { pitch, doorBay } = houseGrid(wall.length, top, true, id);
    const gate = (doorBay + 0.5) * pitch, inner = reach(wall.point, 0);
    const flare = 0.98;
    stoopPath(clay, paving, wall.point, inner, gate, 1.43, flare);
    const joint = t => {
      const along = edgeFrame(start, wall.point(t, inner(t))).length;
      return d => margin.point(along, -d);
    };
    paving.trim.curbBorder({ width: 0, stations: [...previous, joint(gate + flare)] });
    previous = [joint(gate - flare)];
  }

  // Set the low ironwork between the hedge beds and the public
  // walk. The lanterns stand in the gaps beside the end piers.
  gardenWall(mass, shadows, [point(3.58, 7.52), point(6.57, 7.52), point(9.75, 7.52)]);
  gardenWall(mass, shadows, [point(13.34, 7.41), point(15.74, 7.41), point(18.08, 7.41)]);
  for (const t of [0.23, 18.87]) {
    const at = (s, d) => point(t + s - 0.32, 7.56 + d);
    paving.trim.landing({ at, length: 0.64, width: 0.64, files: 1 });
    hallLantern(mass, at(0.32, 0));
  }
}

// The fronts step back by different amounts along Bute. Splay the
// brick paths from the bottom risers to the house-side soldier course.
function buteStoops({ clay, grass, gardens, paving }, walk, footprint) {
  const reach = walkReach(walk.pts);
  for (const [id, edge, gate] of [
    [407401913, 0, 1.31], [407401914, 3, 6.86], [407401917, 4, 1.29],
    [407401919, 2, 1.35], [407401920, 2, 6.1], [407401921, 2, 7.64],
  ]) {
    const ring = footprint(id);
    const { point, length } = edgeFrame(ring[edge], ring[edge + 1]);
    const depth = reach(point, -walk.width / 2);
    // Wrap the grass around the three faces of the projecting bay.
    const front = id === 407401919 ? ring.slice(edge, 8) : ring.slice(edge, edge + 2);
    const back = edgeFrame(front[0], front.at(-1));
    const end = reach(back.point, -walk.width / 2);
    grass.shape([...front, back.point(back.length, end(back.length)), point(0, depth(0))]);
    stoopPath(clay, paving, point, depth, gate, id === 407401921 ? 0.13 : 1.42, 1.02);
    // Leave the projecting bay and the shallowest landings open.
    if (depth(gate) > 2.1 && length > 6) {
      const [l, r] = gate < length / 2 ? [gate + 1.32, length - 0.36] : [0.36, gate - 1.32];
      gardens.bed(point(l, 1.18), point(r, 1.18));
    }
  }
}

// The street, brick walk and terrace converge towards Duke. Intersect
// both sets of returns with the outside of the walk's soldier courses.
function terracePaths({ clay, gardens, paving, trees }, walk, front, curb, roadEdge) {
  const reach = walkReach(walk);

  // A pair of flush stone keys at the foot of each stair. Splay the
  // brick margins out to the through walk without crossing its border.
  const { point } = front, inner = reach(point, -1.2);
  for (let i = 0; i < 5; i++) {
    const gate = (i + 5 / 6) * front.length / 5;
    gardens.frontGarden(point, gate);
    stoopPath(clay, paving, point, inner, gate, 1.41, 1.07);
  }

  const verge = (t, d) => curb.point(t, roadEdge + d);
  const outer = reach(verge, 1.2);
  for (const [i, t] of [19.6, 28.6, 37.5].entries()) {
    const at = verge(t, 0.78);
    gardens.treeStrip(verge, t, outer);
    trees.push({ id: 4074031760 + i, at, clearance: 4.3, spreading: true, size: 1.09 });
  }
}

// The mapped path runs from Bute to York. Measure back from York to
// pick up the two offset doors, keeping the original walking line and
// the short branches between the porch columns and stair piers flush.
function hallWalk({ pts, width }, hall, garage, clay, paving, gardens) {
  const { point, length } = edgeFrame(pts[1], pts[0]);
  clay.shape([point(1.12, -4.45), hall[38], hall[39], ...hall.slice(0, 16),
    point(length, -17.37), point(length, 6.46), point(51.1, 6.46),
    point(51.1, 4.54), point(1.12, 4.65)]);

  // Measure each branch from the actual opening. The second of the
  // five garage bays faces the opposite way from the hall porch.
  const stair = edgeFrame(garage[4], garage[0]);
  const porch = edgeFrame(hall[2], hall[3]);
  const mid = porch.length / 2;
  const entry = (wall, x, depth, span, side) => {
    const start = wall.point(x, depth);
    const foot = nearestOnPath(pts, ...start);
    const station = edgeFrame(pts[1], [foot.x, foot.z]).length;
    const reach = foot.distance - width / 2;
    paving.trim.landing({ width: span, length: reach, at(t, d) {
      const a = wall.point(x - d, depth), b = point(station + side * d, side * width / 2);
      return a.map((v, i) => v + (b[i] - v) * t / reach);
    } });
  };
  entry(stair, stair.length * 0.3, 0.15, 3.48, 1);
  // Leave the brick apron between the red columns and the stone sill.
  paving.sill(porch.point(mid - 1.27, 0.33), porch.point(mid + 1.27, 0.33));
  entry(porch, mid, 1.32, 2.74, -1);
  for (const side of [-1, 1]) {
    const x = mid + side * 2.08;
    gardens.bed(porch.point(x, 1.68), porch.point(x, 3.32));
    gardens.bed(porch.point(mid + side * 2.83, 2.34), porch.point(mid + side * 5.94, 2.34));
  }
  for (const [start, end, d] of [[5, 12, 3.57], [16, 23, -4.03], [22, 30, 3.46],
    [38.7, 43.6, -3.88], [45.1, 49.9, 3.49], [48, 56, -9.55], [53, 60, 5.22]]) {
    gardens.bed(point(start, d), point(end, d));
  }
}

// The hall steps back between the porch and Bute. Take the short
// flag walk through the gap in the hedges, then frame a brick court
// in the same flush granite as the nearby stair and storefronts.
function hallSeating({ pts, width, id }, mass, paving, gardens, trees) {
  const { point } = edgeFrame(pts[1], pts[0]);
  const court = (x, depth) => point(50.72 - x, -depth);
  const half = 1.52, front = 3.62, back = 8.37, edge = 3.16;
  paving.trim.landing({
    width: half * 2, length: front - width / 2, at: (t, d) => court(-d, width / 2 + t),
  });
  // Each transverse course laps the ends of the two side courses.
  // Leave the entire entrance and the space between the seats clear.
  const outer = edge + 0.32;
  paving.sill(court(-outer, back), court(outer, back));
  paving.sill(court(-edge, front), court(-edge, back));
  paving.sill(court(edge, back), court(edge, front));
  paving.sill(court(-half, front), court(-outer, front));
  paving.sill(court(outer, front), court(half, front));
  for (const side of [-1, 1]) seat(mass, court, side * 1.73, back - 0.61);

  // Reserve the broad crown for the open side of the court. Use
  // smaller trees in the narrow gaps beside the deck and hall.
  const shade = [
    [court(3.94, 2.42), 0.6], [court(-4.41, 5.92), 0.85, true],
    [point(15.62, 2.37), 0.5], [point(33.24, 2.37), 0.55],
  ];
  shade.forEach(([at, size, spreading = false], i) => {
    gardens.well(at);
    trees.push({ id: id * 10 + i, at, clearance: 4.35, spreading, size });
  });
  seat(mass, point, 18.18, 3.36);
  for (const [s, d] of [[11.64, 3.57], [22.57, -4.03], [29.62, 3.46], [43.19, -3.88], [53.43, -2.3]]) {
    hallLantern(mass, point(s, d));
  }
}
