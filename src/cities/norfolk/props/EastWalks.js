import { banks, panels } from './WalkRuns.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { eastRow, rowDoors } from '../landmarks/YoungTerrace.js';

// These mapped crossings continue past the walk square, within the
// retained survey. Split the paint at the gutters and the refuges.
export const eastCrossings = new Set([
  1304480170, 1304480171, 1304480172, 1304480173, 1304466651, // Lincoln
  1272227377, 1272227378, 1478676477, 1394243324, 1394243326, // Bute and the two postal drives
  1478676478, 1478676479, 1478676480, 1394243327, // Wood
  1368404383, // Mariner
]);

export function eastWalks(plan, { downtown, borders, walks, grass, brick, trees, crossingBed, yellow }, mass) {
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const path = id => paths.get(id);
  const road = id => roads.get(id).pts;
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  const curb = (id, pts, sides, raised = true) => banks(mass, borders, pts, roads.get(id).width, sides, raised);
  const drive = (id, pts) => crossingBed.ribbon(pts, roads.get(id).width, false);
  const plant = (id, sites, size = 0.89) => sites.forEach((at, i) => {
    grass.disc(...at, 1.24);
    trees.push({ id: id + i, at, size, clearance: 2.84 });
  });

  // Lincoln. Run the two walks separately past the entrance to the
  // works. The opposite bank is continuous up to the Olney crossing.
  const lincoln = road(310313898), west = path(1304466652), east = path(1304480168);
  grass.shape([[385, -420], [421, -416], [450, -266], [405, -258], [381, -326]]);
  grass.shape([[446, -338], [510, -331], [511, -280], [461, -266]]);
  brick.shape([[436, -411], [473, -399], [489, -341], [447, -332]]);
  pave([...west, ...path(1304480169).slice(1, 4), [412.3, -419.85]]);
  pave([...path(1304466649).slice(0, 2), [447.74, -332.2], [442.28, -360.9]]);
  pave([[441.35, -366.2], [437.14, -390.2], ...east.slice(3, 6), [441.1, -413.6]]);
  pave([path(1304466650)[0], [516.7, -278.6]]);
  pave([[381, -420.05], [412.3, -419.85]]);
  curb(310313898, [[454.1, -269.1], lincoln[2], lincoln[3], [428.08, -409.4]], [1]);
  curb(310313898, [[454.1, -269.1], [437.05, -360.27]], [-1], false);
  curb(310313898, [[435.97, -366.05], lincoln[3], [428.27, -408.4]], [-1], false);
  drive(778818462, road(778818462).slice(0, 2));
  for (const id of [407247097, 407247163]) {
    const row = eastRow(plan.buildings.find(b => b.id === id));
    const offset = id === 407247163 ? 3.45 : 4.1;
    const verge = offset + 0.84;
    for (const i of [1, 3]) {
      const { point, length } = edgeFrame(row[i], row[(i + 1) % 4]);
      grass.shape([point(-2), point(length + 2), point(length + 1.6, verge), point(-1.6, verge)]);
      walks.ribbon([point(-1.5, offset), point(length + 1.5, offset)], 1.4);
      const pairs = rowDoors(length);
      for (const x of pairs) for (const s of [-1, 1]) {
        const t = x + s * length / pairs.length * 0.18;
        walks.ribbon([point(t), point(t, offset)], 1.35, false);
      }
    }
    for (const i of [0, 2]) {
      const { point, length } = edgeFrame(row[i], row[i + 1]);
      walks.ribbon([point(-offset, 1.5), point(length + offset, 1.5)], 1.4);
      walks.ribbon([point(length / 2, -1.13), point(length / 2, 1.5)], 1.72, false);
    }
  }
  walks.ribbon([[404.4, -439.4], [405, -431.32]], 1.64);
  walks.ribbon([[432.6, -268.3], [433, -262.6], [445.1, -264.8]], 1.64);
  plant(310313898, [[396.7, -399], [400, -380], [403, -346], [431.5, -330], [415, -302], [420, -281],
    [457, -320], [460, -300], [466, -282], [484, -288], [501, -291]]);

  // The divided carriageways on Church have different bends and
  // access cuts. Keep the raised runs short of each refuge landing.
  const out = road(20604983), inbound = road(20604942);
  const westBank = path(1324744815), eastBank = path(1324744818);
  grass.shape([[518, -233], [536, -234], [506, -118], [490, -117]]);
  grass.shape([[487, -106], [504, -106], [503, -74], [509, -23], [498, -23], [484, -80]]);
  grass.shape([[502, 7], [512, 7], [514, 19], [511, 34], [503, 19]]);
  grass.shape([[530, -184], [550, -174], [568, -224], [547, -231]]);
  grass.shape([[508, -108], [529, -104], [515, -62], [511, -60]]);
  brick.ribbon(westBank.slice(5), 5.5, false);
  brick.ribbon(path(1324828291), 5.3, false);
  pave([[432.25, -106.24], [436.57, -107.36]]);
  pave([[443.75, -109.24], ...westBank.slice(6)]);
  drive(1418193021, road(1418193021).slice(-3));
  pave(path(1324828291));
  pave([[512, -118.3], [525.55, -171.3]]);
  pave([...path(1324828281).slice(0, 5), [529.64, -184.23], [530.14, -181.87]]);
  // Cross the parking aisle to the covered entry, stopping the
  // concrete at the drive on each side of the mapped approach.
  const lobby = edgeFrame(...plan.buildings.find(b => b.id === 407246556).ring.slice(18, 20));
  const entry = lobby.point(34.6, 0.17);
  pave([[531.4, -180.3], [547.75, -175.45]]);
  pave([[554.1, -173.52], entry], 3.2);
  brick.ribbon([lobby.point(0, 3), lobby.point(lobby.length, 3)], 6, false);
  drive(407555118, road(407555118).slice(0, 4));
  curb(20604983, [[517.22, -231.5], [490.52, -124.25]], [-1, 1]);
  curb(20604942, [[507.2, -122.92], [520.35, -173.33]], [-1, 1], false);
  curb(20604942, [[524.81, -190.65], [536.35, -236]], [-1, 1]);
  curb(20604983, [...out.slice(8, 17), [497.64, -19.24]], [-1, 1]);
  curb(20604942, [[509.72, -20.49], ...inbound.slice(3, 6), [502.8, -96.3]], [-1, 1], false);
  plant(20604983, [[523, -220], [520, -206], [516, -191], [512, -176], [508, -160], [504, -145],
    [500, -131], [494, -85], [496, -63], [501, -42], [503.25, -27], [545, -202], [558, -217]]);

  // Bute shops and Wood Street. The granite sill on the narrow side
  // of Wood stays at grade where the panels touch the road.
  const bute = path(1324744800), wood = path(400696246);
  brick.ribbon(bute, 5.1, false);
  brick.ribbon(wood.slice(-6), 5.4, false);
  pave(bute.slice(0, 11));
  pave([[430.5, -91], [382.7, -78.3]], 2);
  pave([...path(1324744799).slice().reverse()]);
  pave([[387.3, -5.6], [396.4, -7.25], [406.7, -8.6], [418, -9.45], [428.3, -9.7], [438.15, -9.63], [483.5, -5.79]], 1.98);
  pave([[430, 1.44], [460.8, 4.16], [489.24, 7.09], [492.4, 9.77], [493.8, 12.8]], 2);
  pave([[501.33, 79.38], ...path(1324828936).slice(1)]);
  pave([[545.6, 1.6], eastBank[1], [539, 0.6], [523, -1.3], ...eastBank.slice(5, 10), [514.25, -27.3], [511.75, -44.5], [510.15, -57.7],
    [508.52, -71.3], [507.97, -86.3], [508.49, -99.6], [509.77, -108.8]], 2);
  curb(20599141, [[385, -86.12], [427, -97.55]], [-1], false);
  curb(20599141, [[445.5, -102.45], [472, -109.5]], [-1, 1]);
  curb(690831572, [[430, -4.07], road(690831572)[7], [494, 1.23]], [-1, 1], false);
  for (const d of [-0.1, 0.1]) yellow.ribbon([[429.7, -4.06 + d], [492, 1.05 + d]], 0.11, false);
  brick.shape([[433, 2], [497, 7], [506, 78], [483, 79], [491, 14], [433, 10]]);
  grass.shape([[435, 22], [468, 23], [471, 55], [439, 60]]);
  plant(690831572, [[442, 29], [460, 32], [461, 50], [480, -75], [485, -55], [478, -44],
    [417, -14], [400, -13], [517, -86], [514, -75]]);

  // Wood Street chapel and the walk along the transit drive.
  const chapel = path(1324740286);
  grass.shape([[520, 10], [539, 12], [536, 75], [529, 76]]);
  grass.shape([[544, 13], [594, 38], [575, 73], [542, 77]]);
  pave([chapel[0], [592.2, 37.35]]);
  pave(path(1324740288).slice(2, -1));
  const portal = edgeFrame(...plan.buildings.find(b => b.id === 407246782).ring.slice(5, 7));
  pave([portal.point(6.15, 4.45), portal.point(6.15, 0.05)], 2.9);
  curb(293377164, [[557.6, 13.55], [590.2, 29.91]], [-1], false);
  curb(690831575, [[511.94, 40.9], [516.66, 73.9]], [1]);
  plant(293377164, [[536, 27], [535, 47], [537, 65], [551, 58], [567, 64], [582, 42]]);

  // Fenchurch and Mariner border the open blocks. Carry the walk
  // round the bend without filling the crossing or the service mouth.
  const fen = road(20602390), turn = path(1324831933);
  grass.shape([[465, 189], [487, 185], [475, 305], [457, 303]]);
  grass.shape([[477, 306], [506, 310], [490, 374], [450, 366]]);
  brick.shape([[410, 307], [444, 310], [434, 343], [414, 347]]);
  pave([[425.58, 310.52], [425.98, 306.1]], 2.75);
  pave([[425.82, 308.52], [431.81, 309.11], [433.25, 310.89], [432.22, 320.72], [439.7, 321.6]], 2.2);
  pave([[468.6, 310.2], [464.9, 321.6], [459.2, 337.4], [437.1, 375.35]]);
  pave(path(1324740285));
  pave([[470.2, 290.7], [469.3, 301.8]]);
  pave(path(1324831936));
  pave([[487.6, 312.14], [483.4, 311.67], [482.15, 311.55], ...turn.slice(3)]);
  pave([[455.06, 370.7], path(1324826938)[1]]);
  curb(20602390, [[486.8, 192], [475.55, 301.3]], [-1, 1]);
  curb(20602390, [[473.48, 311.2], fen[2], fen[3], [451.54, 366.2]], [-1, 1], false);
  curb(20601560, [[486.16, 306.73], [503.19, 308.1]], [-1, 1], false);
  plant(20602390, [[468, 198], [466, 216], [465, 232], [464, 255], [461, 272], [462, 291],
    [483, 325], [477, 340], [469, 358], [491, 320]]);
}
