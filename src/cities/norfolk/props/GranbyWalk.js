import * as THREE from 'three';
import { casting } from './Casting.js';
import { FRONTAGE, lampIron, lampBrass, leafTints } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Local X follows the kerb. Use the same stone rebate for a square
// grille or the longer open planting pockets in the wider brick verges.
const half = 0.68, long = 1.04;
const strip = (w, d, x, y, z) =>
  new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z);
const ring = (a, b, y) =>
  new THREE.RingGeometry(a, b, 48).rotateX(-Math.PI / 2).translate(0, y, 0);

function frame(length) {
  const parts = [[strip(2 * length, 2 * half, 0, 0.002, 0), FRONTAGE.tires]];
  for (const side of [-1, 1]) {
    for (const [inset, width, y, tone] of [
      [0.012, 0.063, 0.006, FRONTAGE.cornice], [0.086, 0.034, 0.008, FRONTAGE.windows[2]],
    ]) {
      const station = inset + width / 2;
      parts.push([strip(2 * (length - inset), width, 0, y, side * (half - station)), tone]);
      parts.push([strip(width, 2 * (half - inset - width), side * (length - station), y, 0), tone]);
    }
  }
  return parts;
}

export function treeGrate() {
  const parts = frame(half);
  // Stop the parallel slots at the circular root opening. Leave a
  // split down both axes so the four sections read independently.
  const iron = FRONTAGE.windows[0];
  for (let i = -12; i < 12; i++) {
    const z = (i + 0.5) * 0.046;
    const start = Math.sqrt(Math.max(0.01 ** 2, 0.341 ** 2 - z * z));
    const end = 0.55;
    for (const side of [-1, 1]) {
      const x = side * (start + end) / 2;
      parts.push([strip(end - start, 0.031, x, 0.006, z), iron]);
      parts.push([strip(end - start, 0.006, x, 0.007, z - 0.012), FRONTAGE.roofs[0]]);
    }
  }
  parts.push([ring(0, 0.305, 0.004), FRONTAGE.bronze],
    [ring(0.297, 0.383, 0.008), FRONTAGE.slate],
    [ring(0.302, 0.317, 0.01), FRONTAGE.roofs[1]],
    [ring(0.366, 0.377, 0.01), FRONTAGE.windows[1]]);
  return casting(parts);
}

export function planterBed() {
  const parts = frame(long);
  parts.push([strip(1.82, 1.1, 0, 0.004, 0), FRONTAGE.bronze]);
  // Low spreading ground cover at the two ends, clear of the root flare.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = side * (0.49 + 0.114 * (i % 3));
      const z = (i - 6) * 0.066;
      const h = 0.09 + 0.024 * ((i * 3) % 5);
      const plant = new THREE.SphereGeometry(1, 7, 3, 0, 2 * Math.PI, 0, Math.PI / 2)
        .scale(0.17, h, 0.13).rotateY(i * 0.4).translate(x, 0.004, z);
      parts.push([plant, leafTints[i % leafTints.length]]);
    }
  }
  return casting(parts);
}

export function bollard() {
  const profile = [
    [0.16, 0], [0.16, 0.045], [0.138, 0.065], [0.127, 0.17], [0.135, 0.185],
    [0.135, 0.207], [0.102, 0.238], [0.085, 0.68], [0.115, 0.707], [0.115, 0.73],
    [0.084, 0.748], [0.084, 0.79], [0.121, 0.808], [0.121, 0.836], [0.107, 0.85],
    [0.096, 0.882], [0.066, 0.911], [0.031, 0.925], [0, 0.928],
  ];
  return casting([
    [new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), lampIron().color],
    [new THREE.CylinderGeometry(0.087, 0.087, 0.018, 16, 1, true).translate(0, 0.769, 0), lampBrass().color],
  ]);
}

export function granbyWalk(roads, { trees, landings, downtown }, shadows) {
  const wells = [], beds = [], posts = [], colliders = [], plates = [], runs = [];
  for (const { at: [x, z], granby } of trees) {
    if (!granby) continue;
    const open = x < -178 || (x > -168 && z > 322 && z < 400);
    (open ? beds : wells).push([x, z, granby.turn]);
    const edge = pad => {
      const w = (open ? long : half) + pad, d = half + pad;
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
