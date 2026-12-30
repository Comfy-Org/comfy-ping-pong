import { STREET } from '../landmarks/Podium.js';

// Local X follows the kerb. Use the same stone rebate for a square
// grille or the longer open planting pockets in the wider brick verges.
export const grateHalf = 0.68, bedHalf = 1.04;

export function granbyWalk(roads, { trees, landings, downtown }, shadows) {
  const wells = [], beds = [], posts = [], colliders = [], plates = [], runs = [];
  for (const { at: [x, z], granby } of trees) {
    if (!granby) continue;
    const open = x < -178 || (x > -168 && z > 322 && z < 400);
    (open ? beds : wells).push([x, z, granby.turn]);
    const edge = pad => {
      const w = (open ? bedHalf : grateHalf) + pad, d = grateHalf + pad;
      return [[-w, -d], [w, -d], [w, d], [-w, d]];
    };
    shadows.patch(x, STREET, z, granby.turn, [[edge(0), 0.57], [edge(0.025), 0.18], [edge(0.09), 0]], 0.001);
    shadows.disc(x, STREET, z, 0.18, 0.12, 0.74, 20, 0.006);
  }

  // Keep the posts in the brick furnishing strip. Break the rhythm
  // at the theatre, delivery drives, planted bays and crossing fans.
  const road = roads.find(r => r.id === 1217201552);
  function row(side, stations) {
    for (const z of stations) {
      const i = road.pts.findIndex(p => p[1] <= z);
      const [a, b] = road.pts[i - 1], [c, d] = road.pts[i];
      const x = a + (c - a) * (z - b) / (d - b) + side * (road.width / 2 + 0.82);
      posts.push([x, z, 0]);
      shadows.disc(x, STREET, z, 0.15, 0.08, 0.82, 20, 0.002);
      shadows.disc(x, STREET, z, 0.16, 0.34, 0.38, 20, 0.001);
      colliders.push({ name: 'post', minX: x - 0.16, maxX: x + 0.16, minZ: z - 0.16, maxZ: z + 0.16 });
    }
  }
  row(1, [74, 80, 86, 92]);
  row(-1, [160, 166, 172, 178, 184]);
  for (const side of [-1, 1]) row(side, [238, 245, 249, 253, 261]);

  for (const { at, length, granby } of landings) {
    if (!granby) continue;
    const [a, b] = at(0, 0);
    const [u, v] = at(length, 0);
    // Both ramps start on the same acute corner at Bute. Fan their
    // surrounds apart inside the 3.2 m flags, clear of the brick seam.
    const acute = Math.hypot(a + 164.93, b - 53.38) < 0.1;
    const offset = acute ? Math.sign(u - a) * 0.22 : 0;
    const [x, z] = at(length - (acute ? 0.60 : 0.79), offset);
    plates.push([x, z, Math.atan2(u - a, v - b)]);
  }
  // The walks change direction at Freemason. Always put service
  // lids on the traffic side of the concrete scoring.
  for (const run of downtown) {
    const [x, z] = run.at(0, 0);
    if (z < 67 || x < -181 || x > -154) continue;
    runs.push({ ...run, side: Math.sign((-168 - x) * Math.sin(-run.turn)) });
  }
  const fittings = [...wells, ...beds, ...posts, ...plates];
  const occupied = (x, z) => fittings.some(([a, b]) => Math.hypot(x - a, z - b) < 1.8);
  return { wells, beds, posts, colliders, plates, runs, occupied };
}
