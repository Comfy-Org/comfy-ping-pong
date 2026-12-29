import { edgeFrame } from '../landmarks/Frontage.js';
import { shopEntry } from '../landmarks/SouthFronts.js';

// The footways cross short service lanes as well as public streets.
// Use each lane's actual width to split the paint and ramp landings.
export const southDrives = new Map([
  [1304306980, 649171766], [1304464021, 20594983], [1304456995, 20594983],
  [1304464016, 1276388032], [1304464018, 1276388032],
]);
export const southCrossings = [
  906700920, 1304299661, 1304299662, // Grace and Duke
  1304305175, 1304305177, 1304305178, 1304305179, // Llewellyn fork
  1272226387, 1294871611, 1294871612, 1294871613, // staggered shop corners
  1303746793, 1303746794, 1303746796, 1303748458, 1303748460, // divided boulevard
  1303756587, 1303756589, 1303756592, // Salter
  1304456997, 1304464025, ...southDrives.keys(), // residential courts
];

function shopApron(plan, brick, id) {
  const entry = shopEntry(plan.buildings.find(b => b.id === id));
  const { point, start, end } = entry;
  const l = start + 0.24, r = end - 0.24;
  brick.shape([point(l), point(r), point(r, 1.9), point(l, 1.9)]);
  return entry;
}

// Both shop walks ended in the open court. Run a continuous walk
// from the Wilson crossing round the bend in Moseley to the small
// shop, keeping the strip beside the loading doors open for service.
function moseleyWalk(plan, roads, brick, grass, pave) {
  const [, a, b, c] = roads.get(20602640).pts;
  const first = edgeFrame(a, b), last = edgeFrame(b, c);
  const workshop = shopApron(plan, brick, 407403049), shop = shopApron(plan, brick, 407403058);
  const door = (f, d) => f.point(f.x, d);

  // The last flag at Wilson starts on the inside edge of the
  // crossing walk. Both street runs share the offset corner mitre.
  const corner = d => first.point(first.length + d * 0.11, -d);
  const street = [first.point(1.95, -6.43), corner(6.43), last.point(28.26, -6.43), door(shop, 0.08)];
  grass.shape([first.point(2.08, -3.79), corner(3.79), last.point(27.95, -3.79),
    last.point(27.95, -5.54), corner(5.54), first.point(2.08, -5.54)]);
  brick.ribbon(street, 2.54, false);
  pave(street, 2.18);

  // Square off the end of the diagonal approach against the walk,
  // with the brick margins stopping at the same joint.
  const branch = [door(workshop, 0.08), door(workshop, 18.6),
    first.point(33.16, -9.86), first.point(33.16, -7.52)];
  brick.ribbon(branch, 2.54, false);
  pave(branch, 2.18);

  // Carry the tree lawn up the window side of the workshop. The
  // brick edging turns in before the doors and the service lane.
  const { point, x } = workshop;
  const lawn = [point(x + 1.26, 1.9), point(10.31, 1.9), point(10.31, -5.6),
    point(11.16, -6.45), point(21.75, -6.45), point(22.6, -5.6),
    point(22.6, 16.81), point(21.75, 17.66), point(x + 1.26, 17.66)];
  grass.shape(lawn);
  brick.ribbon(lawn, 0.21, false);
  grass.shape([point(0.24, 1.9), point(x - 1.26, 1.9), point(x - 1.26, 17.66),
    point(1.09, 17.66), point(0.24, 16.81)]);
}

export function southCorners(plan, { trees, grass, brick, roads, path, pave, curb, drive }) {
  // The three-step workshop, rounded shop and low halls all face
  // different bearings. Start each apron at its actual doorway.
  const entries = [
    [407401734, 5.9], [407402631, 1.76], [407402634, 9.8], [407402789, 4.7],
    [407402639, 4.44], [407247287, 5.6], [407246516, 3.6],
  ];
  for (const [id, depth] of entries) {
    const { point, x } = shopApron(plan, brick, id);
    pave([point(x, 0.08), point(x, depth)], 2.18);
  }

  moseleyWalk(plan, roads, brick, grass, pave);

  // Join the boulevard panels at the two shop returns and carry
  // the walk out to the corner at the chapel.
  pave([[-317.6, -474.09], [-309.05, -482.13]], 1.78);
  pave([path(1294871613)[0], [-341.12, -475.58]]);
  pave([[-6.5, -599.3], [-7.51, -605.97], [-2.91, -611.32]], 2.1);
  curb(36816452, [[-17.02, -600.13], [-19.27, -613.58]], -1);
  drive(649171766, roads.get(649171766).pts);

  // Nicholson, Smith and the east side of the Whitaker courts.
  // Leave the ends open at the through paths and diagonal crossings.
  curb(20613035, [[222.4, -544.45], [121.7, -545.43]], 1, false);
  curb(399820334, [[288, -547.24], [235.3, -544.64]], 1);
  curb(399820334, [[281, -546.9], [235.3, -544.64]], -1, false);
  curb(20602766, [[229.32, -551.52], [227.12, -571.5]], 1);
  pave(path(1304464026));
  pave([path(1304464027)[0], [233.61, -569.92]]);
  pave([path(1272271746)[2], [276, -550.82]]);
  pave([path(1304464017)[0], [347.66, -452.13]], 1.82);
  pave([[342.61, -481.2], path(1304464016)[0]], 1.82);
  curb(399820335, [[352.4, -455.16], [350.86, -465.06]], -1, false);
  curb(20605788, [[349.04, -476.21], [342.94, -511.12]], -1);
  curb(20605788, [[349.04, -476.21], [343.41, -508.38]], 1);
  curb(1276388032, [[340.89, -470.21], [227.5, -464.01]], 1);
  curb(1276388032, [[340.89, -470.21], [227.5, -464.01]], -1);
  const access = roads.get(20594983).pts;
  drive(20594983, access.slice(0, 3));
  drive(20594983, access.slice(-3));
  drive(1276388032, roads.get(1276388032).pts);

  // Continue the Duke walk across Grace and join both banks to the
  // existing apartment frontage. Keep the fork's median tips flush.
  pave([path(1304299662).at(-1), path(400665801)[1]], 2);
  pave([[-571.98, -189.8], [-575.37, -196.68], ...path(400665801).slice(6, 8)], 1.84);
  pave([path(400665800)[2], [-468.98, -202.12], [-473, -206.35], [-478.36, -207.23], [-528, -212]], 1.86);
  pave([path(1304305174)[0], [-505.13, -271.82], path(1304305174)[2]], 1.94);
  pave([path(1272226393)[0], [-484.72, -264.17]]);
  pave([[-482.09, -258.78], path(1272226393)[2]]);
  drive(649171763, roads.get(649171763).pts.slice(0, 3));
  pave([path(1304305176)[0], [-536, -309.19]], 1.82);
  curb(120335190, [[-559.7, -143.09], [-570.4, -165], [-580, -186.33]], 1);
  curb(20609649, [[-551.8, -97.18], [-581.27, -81.79]], 1, false);
  drive(20609649, roads.get(20609649).pts.slice(6, 10));
  drive(20607676, roads.get(20607676).pts.slice(-2));

  // Stagger the trees between the court walks and keep the narrower
  // shop approaches open. All new trunks stand beyond the walk square.
  const courts = [
    [-135, -510], [-131, -466], [-119, -486], [-109, -456], [-95, -468],
    [-83, -444], [-71, -458], [-47, -502], [-45, -480], [-39, -460],
    [0, -467], [14, -453], [28, -443], [26, -507], [32, -475], [50, -447],
    [54, -505], [58, -489], [66, -447], [84, -521], [86, -489], [92, -435],
    [25, -575], [29, -559], [53, -583], [57, -567], [81, -591], [85, -575],
    [152, -519], [156, -487], [180, -505], [182, -489], [206, -511], [208, -479],
    [230, -523], [234, -483], [258, -505], [280, -519], [284, -503], [310, -491],
  ];
  const verges = [
    [-535, -278], [-519, -280], [-497, -296], [-519, -322], [-535, -122],
    [-350, -437], [-334, -433], [-302, -445], [-290, -493], [-274, -497],
    [-242, -505], [-226, -505], [-224, -489], [-212, -451], [-196, -431],
    [-100, -543], [-64, -567], [-48, -557], [-34, -575], [-26, -561],
  ];
  [...courts, ...verges].forEach((at, i) => {
    grass.disc(...at, 1.21);
    trees.push({ id: 407247434 + i, at, size: i < courts.length ? 0.92 : 0.8, clearance: 3.45, spreading: true });
  });
}
