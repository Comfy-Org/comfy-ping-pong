import * as THREE from 'three';
import { plan, strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { casting } from './parts.js';
import { parapet } from './PlazaStone.js';

// The flight and the street apron share the surveyed centre line.
export const northStair = { id: 400696225, width: 4.8, clearance: 1.57, landing: 1.45 };
export function northAxis(plaza) {
  const path = plan.paths.find(p => p.id === northStair.id);
  return edgeFrame(plaza.ring[7], path.pts[0]);
}

// The long Brambleton elevation is part of the plaza structure. Set
// the planting back into the two broad ends, keeping the narrow walk
// around the two closest buttresses at its full width. The gaps are
// open rail sections looking out over the two service aprons.
const troughs = [
  // Start, end, depth behind the rim, coping height, small tree stations.
  [0, 12.2, 2.84, 1.08, [5.1]],
  [12.2, 25.6, 1.95, 0.68, [18.9]],
  [29.8, 42.2, 0.23, 0.89, []],
  [48.2, 60.6, 0.23, 0.89, []],
  [64.8, 77.4, 1.84, 0.69, [72.1]],
  [77.4, 89.7, 2.88, 1.02, [83.4]],
  [95.4, 111.2, 2.88, 1.02, [99.3, 108.4]],
  [111.2, 126.8, 3.64, 0.76, [120.4]],
];

// Concrete ribs carry an overhanging beam and a recessed, fluted
// planter face. Split both coping runs at the same joints as the ribs.
export function northWall(parts, point, length, turn, street, shadows, colliders, plaza) {
  const { stone, cap, walls, trim } = parts;
  const box = (batch, a, b, d, depth, y, h) => {
    const [x, z] = point((a + b) / 2, d);
    batch.box(b - a, h, depth, x, y, z, turn);
  };
  let start = 0;
  for (const [a, b, depth, h] of troughs) {
    if (a > start) parapet(parts, point, start, a - start, turn, street);
    start = b;
    const w = b - a, mid = (a + b) / 2, n = Math.round(w / 4);
    const [x, z] = point(mid, (0.44 - depth) / 2);
    const thick = depth + 0.44;
    if (depth > 1) {
      colliders.push(...strips([point(a, 0), point(b, 0), point(b, -depth), point(a, -depth)],
        { step: 0.45, name: 'planter' }));
      shadows.pad(x, 0, z, w, thick, turn, 1.22, 0.52);
    }
    // Step the retaining face under the deck, leaving the granite toe
    // on the surveyed rim. Negative local Z faces the service apron.
    box(trim, a, b, -0.27, 1.02, street, 0.19);
    box(trim, a, b, -0.67, 0.28, street + 0.19, -street - 0.39);
    box(trim, a, b, -0.34, 0.96, -0.24, 0.23);
    const [bx, bz] = point(mid);
    stone.add(casting([[-0.31, w - 0.05, 0.86, 0, 0.29],
      [-0.12, w, 1.19, 0, 0.14], [-0.055, w, 1.19, 0, 0.14]], 0.055), bx, 0, bz, turn);
    trim.add(casting([[-0.025, w - 0.04, thick - 0.52, 0, 0.12],
      [h - 0.1, w - 0.04, thick - 0.2, 0, 0]], 0.09), x, 0, z, turn);

    // Close both ends against the rail bays. The intermediate blades
    // fan out at the soffit, carrying the joints of the planting beds.
    const pitch = w / n;
    for (let i = 0; i <= n; i++) {
      const t = a + pitch * i;
      const jamb = i === 0 || i === n;
      const [px, pz] = point(i === 0 ? a + 0.24 : i === n ? b - 0.24 : t);
      stone.add(casting([
        [street + 0.19, 0.46, 0.96, 0, 0.24],
        [-0.91, jamb ? 0.46 : 0.32, 0.89, 0, 0.23],
        [-0.52, jamb ? 0.46 : 0.74, 1.02, 0, 0.16],
        [-0.15, jamb ? 0.46 : 1.54, 1.12, 0, 0.13],
      ], 0.065), px, 0, pz, turn);
      if (i === n) break;
      const end = t + pitch;
      const [cx, cz] = point(t + pitch / 2);
      // Fold the fluted aggregate back into the reveal above the
      // plinth. One board pattern spans each full structural bay.
      walls.pier(cx, cz, turn, [
        [street + 0.24, pitch - 0.08, 0.66, 0, 0.26],
        [street + 0.41, pitch - 0.08, 0.66, 0, 0.26],
        [-0.94, pitch - 0.08, 0.26, 0, 0.46],
        [-0.37, pitch - 0.08, 0.26, 0, 0.46],
      ]);
      walls.pier(cx, cz, turn, [
        [0.025, pitch - 0.13, 0.22, 0, -0.11],
        [h - 0.34, pitch - 0.03, 0.42, 0, -0.21],
        [h - 0.15, pitch - 0.03, 0.42, 0, -0.21],
      ]);
      box(walls, t + 0.014, end - 0.014, 0.12 - depth, 0.21, 0.005, h - 0.155);
      for (const d of [0.32, 0.12 - depth]) {
        const [sx, sz] = point(t + pitch / 2, d);
        const span = end - t - 0.019;
        cap.add(casting([[h - 0.155, span, 0.27, 0, 0], [h - 0.12, span, 0.33, 0, 0],
          [h - 0.024, span, 0.33, 0, 0], [h, span - 0.04, 0.29, 0, 0]], 0.018), sx, 0, sz, turn);
      }
    }
    if (depth > 1) {
      for (const t of [a, b - 0.27]) {
        box(walls, t, t + 0.27, (0.44 - depth) / 2, thick - 0.44, 0, h - 0.13);
        box(cap, t, t + 0.27, (0.44 - depth) / 2, thick - 0.57, h - 0.13, 0.13);
      }
    }
  }
  parapet(parts, point, start, length - start, turn, street);
  returns(plaza, (x, z, yaw, w, d, h, outline) => {
    const y = street + h;
    shadows.pad(x, street, z, w, d, yaw, 1.08, 0.52);
    colliders.push(...strips(outline, { step: 0.32, name: 'planter' }));
    const course = (batch, low, high, inset, lip) => {
      const section = (level, cut) => [level, w - 2 * cut, d - 2 * cut, 0, 0];
      batch.add(casting([section(low, inset), section(high, lip)], 0.43), x, 0, z, yaw);
    };
    course(trim, street, street + 0.16, 0.16, 0.16);
    course(walls, street + 0.16, y - 0.25, 0.15, 0.06);
    course(stone, y - 0.25, y - 0.16, 0.06, 0);
    course(cap, y - 0.16, y, 0, 0.03);
  });
}

// Tier the two recesses between the end walls and the service lanes.
// All dimensions are measured from the short returns, so the planting
// follows each stair's skew while leaving its approach entirely open.
function returns(plaza, draw) {
  for (const [i, a, b, near, far, h] of [
    [8, 1.9, 8.22, 4.84, 7.47, 1.51], [8, 0.58, 7.98, 7.49, 9.79, 0.72],
    [12, 0.41, 6.86, 0.39, 3.75, 1.56], [12, 0.44, 8.85, 3.77, 7.21, 0.82],
  ]) {
    const from = plaza.ring[i], to = plaza.ring[i + 1];
    const { point } = edgeFrame(from, to);
    const turn = Math.atan2(from[1] - to[1], to[0] - from[0]);
    const outline = [point(a, near), point(a, far), point(b, far), point(b, near)];
    draw(...point((a + b) / 2, (near + far) / 2), turn, b - a, far - near, h, outline);
  }
}

// Align the paving with the skewed wall, then return the stone bands
// to the two stair heads and the radial paving at the arena doors.
export function northGarden(plaza, { slabs, seams }, green, shrubs, tree, street) {
  const [a, b] = plaza.ring.slice(10, 12);
  const { point } = edgeFrame(a, b);
  const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (const [l, r, depth, h, trees] of troughs) {
    const [x, z] = point((l + r) / 2, (0.44 - depth) / 2);
    green.box(r - l - 0.32, 0.09, depth + 0.02, x, h - 0.14, z, turn);
    for (const t of trees) tree(...point(t, -depth / 2), 0.78, 3.4);
    const rows = depth < 1 ? 1 : 2;
    for (let j = 0; j < rows; j++) {
      const count = Math.ceil((r - l) / (j ? 1.4 : 0.84));
      for (let i = 0; i < count; i++) {
        const t = l + 0.38 + (r - l - 0.76) * (i + 0.5) / count;
        const [px, pz] = point(t, j ? -depth * 0.56 : 0.14);
        const height = (j ? 0.54 : 0.31) + 0.13 * Math.cos(t * 1.7) + 0.09 * Math.sin(t * 0.54);
        const spread = j ? depth * 0.34 : 0.41;
        const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(t)
          .scale(j ? 1.02 : 0.62, height, spread);
        shrubs.add(crown, px, h + height * 0.37, pz, turn);
      }
    }
    const run = [point(l, -depth - 0.28), point(r, -depth - 0.28)];
    slabs.ribbon(run, 0.47, false);
    seams.ribbon(run, 0.03, false);
  }
  returns(plaza, (x, z, yaw, w, d, h) => {
    const y = street + h;
    green.add(casting([[y, w - 0.46, d - 0.46, 0, 0], [y + 0.04, w - 0.52, d - 0.52, 0, 0]], 0.33), x, 0, z, yaw);
    const count = Math.ceil(w / 1.3);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) * (w - 0.7) / count - (w - 0.7) / 2;
      const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(i * 2.1)
        .scale(0.89, 0.58 + 0.13 * Math.sin(t), d * 0.42);
      shrubs.add(crown, x + t * Math.cos(yaw), y + 0.19, z - t * Math.sin(yaw), yaw);
    }
  });

  // Open the stair head into the diagonal walk. The northern band
  // turns around the corner while the southern band follows the walk.
  const axis = northAxis(plaza);
  const head = side => axis.point(-northStair.landing, side * (northStair.width / 2 - 0.12));
  for (const path of [
    [head(-1), [-74.3, -84.38], [-73.52, -85.17], [-73.77, -92.05], point(1.38, -3.12)],
    [head(1), [-77.9, -80.04], [-70.6, -86.8], point(27.6, -3.44), point(27.6, -0.19)],
    [point(92.55, -0.18), point(92.55, -19.9), [4.15, -103.34]],
  ]) {
    slabs.ribbon(path, 0.45, false);
    seams.ribbon(path, 0.027, false);
  }
}
