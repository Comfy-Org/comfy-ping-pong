import { IcosahedronGeometry } from 'three';
import { STREET } from '../landmarks/Podium.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { shopEntry } from '../landmarks/SouthFronts.js';
import { turfWell } from './SalterCorners.js';
import { bank, nicholsonBend } from './NicholsonWalk.js';
import { banks, panels } from './WalkRuns.js';

// The footways cross short service lanes as well as public streets.
// Use each lane's actual width to split the paint and ramp landings.
export const southDrives = new Map([
  [1304306980, 649171766], [1304464021, 20594983], [1304456995, 20594983],
  [1304464016, 1276388032],
]);
export const southCrossings = [
  906700920, 1304299661, 1304299662, // Grace and Duke
  1304313776, 1304313773, 1294871617, // Wilson at Moseley and Monticello, Addison at Granby
  1304458827, // Monticello at the garden courts
  1304305178, // through carriageway at Llewellyn
  1272226387, 1294871611, 1294871612, 1294871613, // staggered shop corners
  1303746793, 1303746794, 1303746796, 1303748458, 1303748460, // divided boulevard
  1303756587, 1303756589, 1303756592, // Salter
  1304456997, 1304464025, ...southDrives.keys(), // residential courts
];

export function shopApron(plan, brick, id) {
  const entry = shopEntry(plan.buildings.find(b => b.id === id));
  const { point, start, end } = entry;
  const l = start + 0.24, r = end - 0.24;
  brick.shape([point(l), point(r), point(r, 1.9), point(l, 1.9)]);
  return entry;
}

// Run the flags from the boulevard door around the display windows.
// Square off the two corners on the long wall, then turn the joints
// to match the shop walk and the skew edge of the loading apron.
function workshopWalk(building, approach, lane, mass, surfaces) {
  const { brick, landings, grass, borders, trees, shrubs, shadows, courtSeat } = surfaces;
  const door = shopEntry(building);
  const { point: p, length: w } = edgeFrame(building.ring[6], building.ring[7]);
  const half = 1.09, corner = w + 1.52;
  function flags(start, end, width = 2 * half, files = 2) {
    const { length } = edgeFrame(start(0), end(0));
    landings.push({ length, width, files, at(t, d) {
      const a = start(d), b = end(d);
      return a.map((v, i) => v + (b[i] - v) * t / length);
    } });
  }

  // SouthCourts leaves a three-file pad at the doors and a strip
  // of brick along the glazing. Leave the planters on its outer edge.
  flags(d => door.point(door.x + 1.93, 1.43 + d), d => p(-1.43 - d, 0.36));
  flags(d => p(-1.43 - half, 1.45 + d), d => p(corner + half, 1.45 + d));
  flags(d => p(corner + d, 0.36), d => p(corner + d, -6 - half));
  const join = d => approach.point(2.34 - d, -half);
  flags(d => p(corner + half, -6 + d), join);

  // Narrow to one file where the lawn pinches against the end wall.
  // The last pour meets the inner edge of workshopDrive on Addison.
  const throat = d => p(w + 1.09 + d, -9.45);
  flags(d => p(corner + d, -6 - half), throat, 1.58, 1);
  flags(throat, d => lane.point(20.42 + d, 5), 1.58, 1);
  brick.shape([p(w, 3.1), building.ring[0], lane.point(19.43, 5), lane.point(21.51, 5),
    p(w + 2.09, -9.45), p(corner + 1.36, -7.36), join(-1.36), join(1.36),
    p(corner + 1.36, -4.64), p(corner + 1.36, 2.26), p(corner + 0.52, 3.1)]);

  // Wrap three clipped lawns in stone. Set the seat in a break
  // between the two display beds, facing the full width of the walk.
  const bed = points => {
    const rim = points.map(([x, d]) => p(x, d));
    grass.shape(rim);
    banks(mass, borders, [...rim, rim[0]], 0, [1]);
  };
  const mid = w / 2;
  for (const [l, r] of [[0.32, mid - 1.68], [mid + 1.68, w - 0.32]]) {
    bed([[(l + r) / 2, 3.1], [r - 0.76, 3.1], [r, 3.86], [r, 6.48],
      [r - 0.76, 7.24], [l + 0.76, 7.24], [l, 6.48], [l, 3.86], [l + 0.76, 3.1]]);
  }
  brick.shape([p(mid - 2.44, 3.1), p(mid + 2.44, 3.1), p(mid + 1.68, 3.86),
    p(mid + 1.68, 5.58), p(mid - 1.68, 5.58), p(mid - 1.68, 3.86)]);
  courtSeat(mass, p(0, 2.97), p(w, 2.97), mid);
  bed([[26.54, -4.64], [28.73, -4.64], [29.52, -3.85], [29.52, 2.11],
    [28.53, 3.1], [24.32, 3.1], [23.5, 2.28], [23.5, -3.82], [24.32, -4.64]]);
  // Keep the planting below the display sills and break it at the seat.
  for (const [start, depth, count] of [[5.56, 4.46, 3], [mid + 2.82, 4.46, 3], [25.01, -3.18, 5]]) {
    for (let i = 0; i < count; i++) {
      const [x, z] = p(start + i * 0.74, depth + 0.08 * Math.sin(i * 2));
      const h = 0.31 + 0.05 * Math.cos(i * 2.3);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.46, h, 0.43), x, STREET + h * 0.7, z, i);
      shadows.disc(x, STREET, z, 0.38, 0.68, 0.63);
    }
  }
  const sites = [[3.87, 5.19], [w - 3.87, 5.19], [26.5, -0.36]];
  for (const [i, [x, d]] of sites.entries()) {
    const at = p(x, d);
    turfWell(mass, shadows, at, 0.86);
    trees.push({ id: 4074017670 + i, at, size: 0.81, clearance: 4.62, spreading: true });
  }
}

// Cut each file of slabs against the same line, even where the
// crossing and the approach are on slightly different bearings.
function meet(run, a, b, start = false) {
  const { at } = run;
  const offset = ([x, z]) => (x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0]);
  const rate = offset(at(1, 0)) - offset(at(0, 0));
  const t = -offset(at(0, 0)) / rate, cut = -offset(at(t, 1)) / rate;
  if (start) {
    run.at = (s, d) => at(s + t, d);
    run.length -= t;
    run.startCut = cut;
  } else {
    run.length = t;
    run.endCut = cut;
  }
}

// The surveyed path joins the centrelines of two through walks.
// Cut its panels back to the lawn side of each double file.
export function boulevardCutThrough(downtown, path) {
  const through = path(1304464032);
  panels(downtown, through, 2.4);
  const run = downtown.at(-1);
  const [a, b, c] = path(1304464028);
  const [d, e, f] = nicholsonBend(path);
  meet(run, edgeFrame(b, a).point(1.2, 1.2), edgeFrame(b, c).point(1.2, -1.2), true);
  meet(run, edgeFrame(e, d).point(1.2, -1.2), edgeFrame(e, f).point(1.2, 1.2));
}

// The Wilson footway turns away from the curb at Monticello. Keep
// the mapped bend and carry a flush concrete pour across the service lane.
function wilsonWalk(plan, surfaces, mass, moseley) {
  const { path, pave, downtown, landings, brick, walks, grass, shadows, trees, courtSeat } = surfaces;
  const [end, bend, drive, start] = path(1304313774);
  const { point: p } = edgeFrame(start, bend);
  const startsAt = (run, [x, z]) => {
    const [u, v] = run.at(0, 0);
    return Math.hypot(u - x, v - z) < 0.01;
  };
  const west = landings.find(l => l.crossing === 1304313776 && startsAt(l, start));
  const east = landings.find(l => l.crossing === 1304313773);

  // Make room for the turns at the backs of both ramps without
  // moving either lip or its warning strip into the carriageway.
  for (const [ramp, extra] of [[west, 1.38], [east, 1.2]]) {
    const { at } = ramp;
    ramp.at = (t, d) => at(t - extra, d);
    ramp.length += extra;
  }
  const side = (run, ramp, start) =>
    meet(run, ramp.at(0, -ramp.width / 2), ramp.at(ramp.length, -ramp.width / 2), start);
  side(moseley, west, true);
  const lo = edgeFrame(start, drive).length - 3.6, hi = lo + 7.2;
  const first = downtown.length;
  pave([start, p(lo)]);
  meet(downtown.at(-1), west.at(0, -1), west.at(0, 1), true);
  landings.push({ at: (t, d) => p(lo + t, d), length: hi - lo, width: 2.4 });
  pave([p(hi), bend, end]);
  side(downtown.at(-1), east, false);
  for (const run of downtown.slice(first)) run.promenade = true;
  const door = shopApron(plan, brick, 407402639);
  pave([door.point(door.x, 0.08), door.point(door.x, 4.44)], 2.18);
  meet(downtown.at(-1), p(0, 1.2), p(20, 1.2));

  // The opposite bank starts at the end of the zebra markings.
  // Replace the first two flags on Monticello with a full-width landing.
  const [lip, centre] = path(1304313773);
  const onward = downtown.find(run => startsAt(run, lip));
  const { at } = onward, length = 2.66;
  onward.at = (t, d) => at(t + length, d);
  onward.length -= length;
  landings.push({ crossing: east.crossing, at: (t, d) => at(length - t, -d), length, width: east.width });
  surfaces.crossingBed.ribbon([lip, centre, east.at(east.length, 0)], 3.84, false);

  // Flare the gutter round the driveway. Resume the upstands on
  // the yard side only beyond the full width of the pedestrian route.
  const left = [west.at(west.length, 1.92), p(0, -2.34), p(24.77, -2.1), p(30.3, -2.41),
    p(31.15, -2.25), p(31.77, -1.89), p(32.14, -1.41)];
  const right = [p(38.77, -1.43), p(39.08, -2.1), p(39.71, -2.66), p(40.49, -2.93),
    p(54.31, -3.59), east.at(east.length, -1.94)];
  brick.shape([...left, p(lo), start]);
  brick.shape([...right, east.at(0, -1.6), bend, p(hi)]);
  // Fan the apron from the walk to the skew road edge, with a
  // darker final course following the gutter across the opening.
  const apron = (t, d) => {
    const u = 0.5 + d / (hi - lo), v = t / 1.56;
    return p(lo + (hi - lo) * u + (u - 0.5) * v, -1.2 - v * (1.52 + u * 0.36));
  };
  landings.push({ at: apron, length: 1.56, width: hi - lo, files: 4 });
  walks.shape([p(lo, -1.2), p(hi, -1.2), right[3], left[3]]);
  bank(surfaces, mass, left);
  bank(surfaces, mass, right);
  bank(surfaces, mass, [p(32.3, 1.22), p(32.52, 2.94), p(33.13, 6.78)]);
  bank(surfaces, mass, [p(39.19, 6.56), p(38.58, 2.8), p(38.47, 1.22)]);

  // The tree verge widens towards the crossing. Set the two new
  // shade trees and the seat behind the walk, clear of the shop doors.
  grass.shape([p(43, -2.54), p(54, -3.06), p(59.95, -4.76), p(59.98, 1.86),
    p(47, -1.44), p(43, -1.44)]);
  const beds = [
    [p(22.4, 2.21), p(23.2, 1.41), p(31.1, 1.41), p(31.87, 2.18),
      p(32.2, 4.28), p(31.58, 4.9), p(23.2, 4.9), p(22.4, 4.1)],
    [p(39.3, 2.2), p(40.1, 1.41), p(44, 1.41), p(44.8, 2.21), p(44.8, 3.1),
      p(47.65, 3.1), p(48.45, 1.85), p(53.32, 3.12), p(54, 4), p(54, 6.42),
      p(53.22, 7.2), p(40.88, 7.2), p(40, 6.32)],
  ];
  for (const bed of beds) {
    grass.shape(bed);
    brick.ribbon([...bed, bed[0]], 0.21, false);
  }
  brick.shape([p(44, 1.2), p(48.45, 1.56), p(47.65, 3.1), p(44.8, 3.1), p(44.8, 2.21)]);
  courtSeat(mass, p(44.2, 0.88), p(48.2, 0.88), 2);
  for (const [i, at] of [p(26, 3.2), p(42.5, 4.5)].entries()) {
    turfWell(mass, shadows, at, 0.86);
    trees.push({ id: 206031840 + i, at, size: 0.78, clearance: 3.5, spreading: true });
  }
}

// Both shop walks ended in the open court. Run a continuous walk
// from the Wilson crossing round the bend in Moseley to the small
// shop, keeping the strip beside the loading doors open for service.
export function moseleyWalk(plan, surfaces, mass) {
  const { roads, brick, grass, pave, landings } = surfaces;
  const { pts: [, a, b, c], width } = roads.get(20602640);
  const first = edgeFrame(a, b), last = edgeFrame(b, c);
  const workshop = shopApron(plan, brick, 407403049), shop = shopApron(plan, brick, 407403058);
  const door = (f, d) => f.point(f.x, d);

  // The last flag at Wilson starts on the inside edge of the
  // crossing walk. Both street runs share the offset corner mitre.
  const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  const corner = d => first.point(first.length - d * Math.tan(turn / 2), -d);
  const street = [first.point(2.35, -6.43), corner(6.43), last.point(28.26, -6.43), door(shop, 0.08)];
  grass.shape([first.point(2.08, -3.79), corner(3.79), last.point(27.95, -3.79),
    last.point(27.95, -5.54), corner(5.54), first.point(2.08, -5.54)]);
  brick.ribbon(street, 2.54, false);
  const start = surfaces.downtown.length;
  pave(street, 2.18);
  wilsonWalk(plan, surfaces, mass, surfaces.downtown[start]);

  // Square off the end of the diagonal approach against the walk,
  // with the brick margins stopping at the same joint.
  const branch = [door(workshop, 0.08), door(workshop, 18.6),
    first.point(33.16, -9.86), first.point(33.16, -7.52)];
  brick.ribbon(branch, 2.54, false);
  pave(branch, 2.18);

  // Meet the straight side of the workshop walk before its dogleg.
  // The last joint follows the same skew as the workshop wall.
  const p = first.point, q = last.point;
  const display = (t, d) => p(2 + t - d * 0.215 * t / 32, -16.61 + d);
  landings.push({ at: display, length: 32, width: 2.18 });
  brick.shape([p(1.92, -15.4), p(1.92, -18.1), p(26.25, -18.12), p(28.45, -17.88),
    display(32, -1.27), display(32, 1.27)]);
  const garden = [p(3.02, -7.59), p(30.93, -7.59), p(31.88, -8.54), p(31.88, -10.17),
    p(32.79, -11.91), p(33.3, -14.48), p(32.55, -15.4),
    p(3.02, -15.4), p(2.13, -14.5), p(2.13, -8.48)];
  grass.shape(garden);
  brick.ribbon([...garden, garden[0]], 0.21, false);

  // The apron of the small shop runs at a different angle from
  // Addison. Cut the planting back to its actual brick margin.
  const green = [q(6.16, -7.61), q(25.99, -7.61), q(26.75, -8.44),
    shop.point(shop.x - 1.31, 3.05), shop.point(shop.start + 0.29, 1.94),
    q(6.94, -17.36), q(6.16, -16.58)];
  grass.shape(green);
  brick.ribbon([...green, green[0]], 0.21, false);

  // Fit the last pour to the apron in workshopDrive on Addison.
  // Its curb and the shop walk meet the connecting path on two
  // different skews. Interpolate each joint between those faces.
  const lane = edgeFrame(...roads.get(1456900071).pts.slice(-2));
  const heel = d => shop.point(shop.x + 1.09, 12.62 + d * 1.21);
  const toe = d => lane.point(24.17, 4.04 - 0.88 * d);
  const span = edgeFrame(heel(0), toe(0)).length;
  const at = (t, d) => {
    const a = heel(d), b = toe(d);
    return a.map((v, i) => v + (b[i] - v) * t / span);
  };
  landings.push({ at, length: span, width: 2.18 });
  const curbEnd = lane.point(24.17, 2.51);
  brick.shape([q(27.95, -3.79), q(30.3, -3.75), q(36.87, 0.64), curbEnd,
    toe(-1.09), heel(-1.09), q(27.95, -6.43)]);
  // Follow the new cross walk at the foot of the lawn. The final
  // chamfer stops short of the brick margin on the shop approach.
  const tip = [heel(-1.18), toe(-1.18), q(40.16, -4.64), q(38.11, -16.53),
    q(36.9, -18.62), q(28.81, -17.09), q(28.22, -16.22)];
  grass.shape(tip);
  brick.ribbon([...tip, tip[0]], 0.21, false);

  // Carry the tree lawn up the window side of the workshop. The
  // brick edging turns in before the doors and the service lane.
  const { point, x } = workshop;
  const lawn = [point(x + 1.26, 1.9), point(10.31, 1.9), point(10.31, -5.6),
    point(11.16, -6.45), point(21.75, -6.45), point(22.6, -5.6),
    q(5.12, -8.54), q(4.19, -7.61), corner(7.61), p(35.42, -7.61),
    p(34.43, -8.6), p(34.43, -9.63), point(x + 1.26, 17.66)];
  grass.shape(lawn);
  brick.ribbon(lawn, 0.21, false);
  grass.shape([point(0.24, 1.9), point(x - 1.26, 1.9), display(31.82, -1.22),
    p(29.31, -17.83), p(28.44, -18.7)]);
  const approach = edgeFrame(street[3], street[2]);
  workshopWalk(plan.buildings.find(b => b.id === 407401767), approach, lane, mass, surfaces);
  return { first, last, corner, half: width / 2, curbEnd, lane };
}

export function southCorners(plan, { trees, grass, brick, roads, path, pave, curb, drive }) {
  // The three-step workshop, rounded shop and low halls all face
  // different bearings. Start each apron at its actual doorway.
  const entries = [
    [407401734, 5.9], [407402631, 1.76],
    [407247287, 5.6], [407246516, 3.6],
  ];
  for (const [id, depth] of entries) {
    const { point, x } = shopApron(plan, brick, id);
    pave([point(x, 0.08), point(x, depth)], 2.18);
  }

  // Join the boulevard panels at the two shop returns and carry
  // the walk out to the corner at the chapel.
  pave([[-317.6, -474.09], [-309.05, -482.13]], 1.78);
  pave([path(1294871613)[0], [-341.12, -475.58]]);
  pave([[-6.5, -599.3], [-7.51, -605.97], [-2.91, -611.32]], 2.1);
  curb(36816452, [[-17.02, -600.13], [-19.27, -613.58]], -1);
  drive(649171766, roads.get(649171766).pts);

  const access = roads.get(20594983).pts;
  drive(20594983, access.slice(0, 3));
  drive(20594983, access.slice(-3));
  drive(1276388032, roads.get(1276388032).pts);

  // Continue the Duke walk across Grace and join both banks to the
  // existing apartment frontage. Keep the fork's median tips flush.
  pave([path(1304299662).at(-1), path(400665801)[1]], 2);
  pave([[-571.98, -189.8], [-575.37, -196.68], ...path(400665801).slice(6, 8)], 1.84);
  pave([path(400665800)[2], [-468.98, -202.12], [-473, -206.35], [-478.36, -207.23], [-528, -212]], 1.86);
  pave([path(1304305174)[0], [-505.13, -271.82]], 1.94);
  pave([path(1272226393)[0], [-484.72, -264.17]]);
  pave([[-482.09, -258.78], path(1272226393)[2]]);
  drive(649171763, roads.get(649171763).pts.slice(0, 3));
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
