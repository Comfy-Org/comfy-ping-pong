import * as THREE from 'three';
import { edgeFrame } from './landmarks/Frontage.js';
import { banks, panels } from './props/WalkRuns.js';

// Round the four corners where the narrow residential lane meets
// Bute and the rear court. Each outgoing tangent has its own width.
// The asphalt fan ends at the same curve as the dropped stones.
function junction(road, kerbs, mass, borders, center, arms, raised = []) {
  const rays = arms.map(([end, half]) => ({ at: edgeFrame(center, end).point, half }));
  rays.forEach(({ at, half }, i) => {
    const next = rays[(i + 1) % rays.length];
    const a = at(next.half + 2.3, -half);
    const b = next.at(half + 2.3, next.half);
    const [x, z] = at(next.half, -half);
    const [u, v] = next.at(half, next.half);
    const arc = Array.from({ length: 7 }, (_, j) => {
      const t = j / 6, s = 1 - t;
      return [s * s * a[0] + s * t * (x + u) + t * t * b[0],
        s * s * a[1] + s * t * (z + v) + t * t * b[1]];
    });
    road.shape([center, ...arc]);
    kerbs.ribbon(arc, 0.62, false);
    // At pedestrian cuts the flat gutter continues under the paving.
    if (raised.includes(i)) banks(mass, borders, arc, 0, [1]);
  });
}

export function poseyCourts(plan, { downtown, borders, walks }, kerbs, road, mass, turf, shrubs, shadows, street) {
  const path = id => plan.paths.find(p => p.id === id).pts;
  const route = id => plan.roads.find(r => r.id === id).pts;
  const bute = route(20599141), lane = route(776894240), court = route(776894241);
  const wood = route(20608391);
  const verge = (pts, width, sides) => banks(mass, borders, pts, width, sides);

  junction(road, kerbs, mass, borders, lane[0], [
    [bute[11], 3.75], [lane[1], 2.3], [bute[9], 3.75], [route(20601335)[1], 3.75],
  ], [2]);
  junction(road, kerbs, mass, borders, lane[3], [
    [court[9], 3], [lane[4], 2.3], [court[7], 3], [lane[2], 2.3],
  ]);
  // Keep gaps for the church drive, car court, and the crosswalk
  // linking the two rows. Join the existing Bute and Wood curbs.
  const along = (a, b, t) => edgeFrame(a, b).point(t);
  verge([bute[7], bute[8], bute[9], along(lane[0], bute[9], 4.6)], 7.5, [-1]);
  verge([along(bute[7], bute[8], 3.7), bute[9], along(lane[0], bute[9], 6.05)], 7.5, [1]);
  verge([along(lane[0], bute[11], 4.6), bute[11]], 7.5, [-1]);
  verge([along(lane[0], bute[11], 6.05), bute[11]], 7.5, [1]);
  verge([along(lane[0], lane[1], 8), along(lane[2], lane[1], 4.5)], 4.6, [1]);
  verge([along(lane[2], lane[3], 4.5), along(lane[3], lane[2], 5.3)], 4.6, [1]);
  verge([along(lane[3], lane[2], 5.3), lane[2], along(lane[0], lane[1], 8)], 4.6, [1]);
  verge([along(lane[4], lane[5], 2.1), along(lane[5], lane[4], 2.2)], 4.6);
  verge([court[5], court[6], along(lane[3], court[7], 7.9)], 6);
  verge([along(lane[3], court[9], 6.7), court[10]], 6);
  // Wood pinches between the two sidewalks. Set the lips inboard
  // of the nominal road width to keep the full concrete panel clear.
  verge([wood[4], wood[3], along(wood[3], wood[2], 1.8)], 8.22, [1]);
  verge([wood[4], along(wood[3], wood[4], 3)], 7.86, [-1]);

  // Grass runs beneath the paths, never across the paving. The lane
  // and both long sidewalks cut the lawns into narrow front gardens.
  turf.shape([[239, -45], [303, -62], [317, -19], [248, 2]]);
  turf.shape([[253, 0], [319, -19], [330, 15], [265, 34]]);
  turf.shape([[316, -20], [360, -32], [378, -26], [381, 1], [328, 17]]);
  turf.shape([[257, -52], [306, -65], [303, -74], [255, -60]]);

  const main = path(400696246);
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  // Turn the scoring around the corner as a single mitred walk.
  const side = path(1324742410);
  pave([...side.slice(1, 3).reverse(), ...main.slice(1, 9)]);
  pave(path(400696244));
  pave(path(1324744801).slice(1));
  // Carry the boulevard paving around Wood and up to the angled
  // entrance. The public walk stops short of both crossing aprons.
  const corner = main[22];
  pave([along(corner, main[21], 11), corner]);
  pave([along(main[23], main[24], 1.87), ...main.slice(24, 31)]);
  const entry = path(1324742416), ramp = path(1324742417);
  pave([along(corner, entry[1], 1.2), entry[1], entry[2]], 3.52);
  pave([along(ramp[0], ramp[1], 1.76), ramp[1], ramp[2], along(ramp[3], ramp[2], 1.35)]);
  pave(main.slice(30, 38));
  pave(main.slice(38, 41));
  pave(path(1324742402).slice(4));
  pave(path(1324742403));
  const back = path(1324742408);
  pave([...back.slice(2, -1), along(side[2], back.at(-2), 1.2)]);
  const [a, b] = path(1324742409);
  pave([along(a, b, 1.2), along(b, a, 1.2)]);
  // Keep the aprons across the court flat, with a contrasting
  // soldier course separating each drive from the public walk.
  for (const id of [1324742410, 1324813501]) {
    const ends = path(id).slice(-3);
    pave([along(ends[1], ends[0], 3), along(ends[1], ends[2], 3)]);
  }
  pave(path(1324742404).slice(1, 6));
  pave(path(1324744807).slice(0, 4));

  // Stop each garden path at the edge of the through walk. The
  // original short links remain level all the way to the doors.
  function gardenPath(a, b) {
    const { point, length } = edgeFrame(a, b);
    const end = point(length + 1.1);
    walks.ribbon([a, end], 2.35, false);
    pave([point(1.2), end], 2.35);
  }
  for (const id of [1324742405, 1324742406, 1324742422, 1324742423, 1324742424,
    1324742425, 1324742426, 1324742427, 1324742428, 1324742429, 1324742430]) {
    const pts = path(id);
    gardenPath(pts[0], pts.at(-1));
  }
  // Carry both short rear links through the open grass to the
  // recessed row. Leave the jog in the eastern access walk intact.
  const east = plan.buildings.find(b => b.id === 893883333).ring;
  const wall = edgeFrame(east[0], east[1]);
  for (const [id, x] of [[1324744808, 6.9], [1324744809, 34]]) {
    const pts = path(id);
    const end = wall.point(x);
    walks.ribbon([pts.at(-1), end], 2.4, false);
    pave([...pts, end]);
  }
  // The four eastern doors back onto the continuous Wood walk.
  for (const i of [4, 8, 14, 18]) {
    const { point, length } = edgeFrame(east[i], east[i + 1]);
    gardenPath(point(length / 2, 4.25), point(length / 2, 0.5));
  }

  // Cut the front garden under the recessed apartment bays. The two
  // entrance walks are laid over the grass, as on the rear court.
  const row = plan.buildings.find(b => b.id === 893883327).ring;
  const front = edgeFrame(row[19], row[0]);
  turf.shape([front.point(0, -0.84), front.point(front.length, -0.84),
    front.point(front.length, 2.82), front.point(0, 2.82)]);

  // Low planting against the window walls, broken at the door paths.
  // Vary the crowns within each bed without changing the public route.
  for (const [a, b] of [
    [front.point(0.65, 0.5), front.point(4.38, 0.5)],
    [front.point(8.5, 0.5), front.point(25.8, 0.5)],
    [front.point(30, 0.5), front.point(33.7, 0.5)],
    [[193.2, 45.2], [199.35, 54.0]], [[207.35, 56.8], [217.3, 49.76]],
    [[274, 20.8], [280.2, 19.1]], [[284.9, 17.6], [287.6, 16.9]],
    [[292.1, 15.6], [298, 14]], [[303, 12.5], [305.3, 11.9]], [[310, 10.4], [315.2, 9]],
    [[249, -40.2], [257.7, -42.7]], [[263, -43.1], [269, -44.8]],
    [[289, -50.95], [297.9, -53.35]], [[302, -49.6], [303.7, -43.1]],
    [[333.9, 4.14], [336.2, 3.47]], [[349, 1.04], [353.46, -0.18]], [[358.8, -1.74], [364.4, -3.42]],
    [wall.point(1, 0.2), wall.point(4.6, 0.2)],
    [wall.point(9.4, 0.2), wall.point(17.2, 0.2)],
    [wall.point(21, 0.2), wall.point(31.4, 0.2)],
    [wall.point(36.5, 0.2), wall.point(40.6, 0.2)],
    [[271.2, 10.7], [277, 9.1]], [[285.6, 8.35], [297.8, 4.87]],
    [[258.2, -18.5], [261.1, -19.4]], [[266, -22.5], [277.6, -25.8]],
  ]) {
    const { length, point } = edgeFrame(a, b);
    const n = Math.ceil(length / 0.74);
    for (let j = 0; j < n; j++) {
      const [x, z] = point((j + 0.5) * length / n, Math.sin(j * 4.1) * 0.08);
      const h = 0.28 + 0.09 * Math.sin(x + z);
      const crown = new THREE.IcosahedronGeometry(1, 1).scale(0.45, h, 0.42);
      shrubs.add(crown, x, street + 0.53 * h, z, x);
      shadows.disc(x, street, z, 0.31, 0.54, 0.54);
    }
  }
}
