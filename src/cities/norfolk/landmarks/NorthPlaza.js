import * as THREE from 'three';
import { strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { casting } from './parts.js';
import { flagColors } from '../materials.js';
import { tuft } from '../props/MonticelloPlanters.js';
import { corners, gardenCourse } from './Terrace.js';
import { parapet } from './PlazaStone.js';

// The long Brambleton elevation is part of the plaza structure. Set
// the planting back into the two broad ends, keeping the narrow walk
// around the two closest buttresses at its full width. The gaps are
// open rail sections looking out over the two service aprons.
const troughs = [
  // Start, end, depth behind the rim, coping height, small tree stations.
  [0, 12.2, 2.84, 0.86, [5.1]],
  [12.2, 25.6, 1.95, 0.68, [18.9]],
  [29.8, 42.2, 0.23, 0.89, []],
  [48.2, 60.6, 0.23, 0.89, []],
  [64.8, 77.4, 1.84, 0.69, [72.1]],
  [77.4, 89.7, 2.88, 0.85, [83.4]],
  [95.4, 111.2, 2.88, 0.85, [99.3, 108.4]],
  [111.2, 126.8, 3.64, 0.7, [120.4]],
];

// Concrete ribs carry an overhanging beam and a recessed, fluted
// planter face. Split both coping runs at the same joints as the ribs.
export function northWall(parts, point, length, turn, street, shadows, colliders, plaza) {
  const { stone, walls, trim } = parts;
  const box = (batch, a, b, d, depth, y, h) => {
    const [x, z] = point((a + b) / 2, d);
    batch.box(b - a, h, depth, x, y, z, turn);
  };
  let start = 0;
  for (const [a, b, depth] of troughs) {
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
    box(trim, a, b, 0, 0.48, street, 0.22);
    box(trim, a, b, 0, 0.29, street + 0.22, -street - 0.45);
    box(trim, a, b, 0, 0.77, -0.18, 0.149);
    for (let i = 0; i <= n; i++) {
      const t = a + w * i / n;
      const [px, pz] = point(Math.max(a + 0.22, Math.min(b - 0.22, t)));
      // The granite shoe follows the splay at the foot of each rib.
      trim.add(casting([[street, 0.44, 0.58, 0, 0], [street + 0.15, 0.44, 0.58, 0, 0],
        [street + 0.19, 0.42, 0.53, 0, 0]], 0.042), px, 0, pz, turn);
      stone.add(casting([[street + 0.19, 0.42, 0.53, 0, 0], [-0.74, 0.36, 0.52, 0, 0],
        [-0.12, i > 0 && i < n ? 1.06 : 0.43, 0.88, 0, 0]], 0.045), px, 0, pz, turn);
      if (i === n) break;
      const end = a + w * (i + 1) / n;
      const span = end - t - 0.018, [bx, bz] = point((t + end) / 2);
      stone.add(casting([[-0.36, span - 0.045, 0.44, 0, 0], [-0.123, span, 0.94, 0, 0],
        [-0.045, span, 0.94, 0, 0], [-0.025, span - 0.026, 0.9, 0, 0]], 0.02), bx, 0, bz, turn);
      box(walls, t + 0.07, end - 0.07, 0, 0.36, street + 0.27, -street - 0.67);
    }
  }
  parapet(parts, point, start, length - start, turn, street);
  returns(plaza, (x, z, yaw, w, d, h, outline) => {
    shadows.pad(x, street, z, w, d, yaw, 1.08, 0.52);
    colliders.push(...strips(outline, { step: 0.32, name: 'planter' }));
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

// Split the ribbed facing at the pier axes. Each face, including the
// splays, takes a whole number of ribs from the clamped 64-flute map.
function facing(batch, x, z, turn, w, d, cut, bays, foot, head, rake) {
  const row = inset => corners(w, d, cut, inset).flatMap(([u, v], i) => {
    if (i !== 0 && i !== 4) return [[u, v]];
    return Array.from({ length: bays }, (_, k) => k
      ? [(i === 0 ? 1 : -1) * w * (k / bays - 0.5), v] : [u, v]);
  });
  const levels = [[foot, rake + 0.028], [foot + 0.044, rake], [head - 0.035, 0.047], [head, 0.074]];
  const rings = levels.map(([, inset]) => row(inset));
  const n = rings[0].length;
  for (let i = 0; i < n; i++) {
    const panel = new THREE.PlaneGeometry(1, 1, 1, levels.length - 1);
    const { position, uv } = panel.attributes;
    const next = (i + 1) % n;
    const ribs = Math.min(64, Math.round(edgeFrame(rings[2][i], rings[2][next]).length / 0.069));
    for (const [k, ring] of rings.entries()) {
      const { point, length } = edgeFrame(ring[i], ring[next]);
      const y = levels[k][0];
      for (const j of [0, 1]) {
        const [u, v] = point(j ? length - 0.008 : 0.008);
        position.setXYZ(2 * k + j, u, y, v);
        uv.setXY(2 * k + j, j * ribs / 64, (y - foot) / (head - foot));
      }
    }
    const folded = panel.toNonIndexed();
    folded.computeVertexNormals();
    batch.add(folded, x, 0, z, turn);
  }
}

// Carry the terrace's jointed aggregate around the planted ends.
// The granite core is visible at the toe, between facing panels and
// just beneath the lip. Only the street beds flare out from the foot.
function trough(parts, x, z, turn, w, d, base, h) {
  const { terrace, planters, dark, green } = parts;
  const low = base < 0, narrow = d < 1;
  const cut = low ? 0.43 : 0.21, rim = narrow ? 0.16 : 0.26;
  const foot = base + (low ? 0.15 : 0.071), head = base + h;
  const bays = Math.round(w / (low ? 3.4 : 4)), rake = low ? 0.155 : 0.07;
  const section = (y, inset) => [y, w - 2 * inset, d - 2 * inset, 0, 0, 0, cut - inset * (2 - Math.SQRT2)];
  dark.add(casting([section(base - 0.03, rake + 0.04), section(foot, rake + 0.04),
    section(head - 0.17, 0.087), section(head - 0.118, 0.087)], cut), x, 0, z, turn);
  facing(planters, x, z, turn, w, d, cut, bays, foot, head - 0.17, rake);
  const pitch = w / (3 * bays);
  const across = Array.from({ length: 3 * bays - 1 }, (_, k) => (k + 1) * pitch - w / 2);
  const along = narrow ? [] : d < 3 ? [0] : [-d / 6, d / 6];
  gardenCourse(terrace.stone, x, z, w, d, cut, [
    [0.095, head - 0.143], [0, head - 0.114], [0, head - 0.024], [0.024, head],
    [rim - 0.018, head], [rim, head - 0.018], [rim, head - 0.12],
  ], [across, along], turn);
  const soil = head - 0.084;
  green.add(casting([section(head - 0.122, rim - 0.01), section(soil, rim - 0.01)], cut), x, 0, z, turn);
  // On the upper terrace the flower border faces in. Down at the
  // street it faces out, toward the foot of the stairs.
  const c = Math.cos(turn), s = Math.sin(turn);
  const point = (t, v) => {
    const u = t - w / 2, offset = low ? d / 2 - v : v - d / 2;
    return [x + u * c + offset * s, z - u * s + offset * c];
  };
  hedge(parts, point, turn, w, d, head);
  return pitch;
}

// Leave a low border on the walk side of each hedge, alternating
// the clumps around the taller crowns. The stair beds face the street.
function hedge({ shrubs, terrace }, point, turn, w, d, head) {
  const narrow = d < 1, count = Math.ceil(w / 1.03);
  const pitch = (w - (narrow ? 0.54 : 0.92)) / count;
  for (let i = 0; i < count; i++) {
    const t = w / 2 + (i + 0.5 - count / 2) * pitch;
    const [x, z] = point(t, 0);
    const seed = x * 2.7 + z * 1.4;
    const height = (narrow ? 0.22 : 0.46) + 0.09 * Math.cos(seed) + 0.052 * Math.sin(t);
    const spread = narrow ? 0.19 : d * 0.31;
    const [px, pz] = point(t, narrow ? d / 2 : 0.39 + spread);
    const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(0.74 * pitch, height, spread);
    shrubs.add(crown, px, head - 0.05 + height * 0.44, pz, turn);
    if (narrow) continue;
    const [sx, sz] = point(t, d - 0.96);
    const lobe = new THREE.IcosahedronGeometry(1, 1).scale(0.49, height * 0.67, 0.49);
    shrubs.add(lobe, sx, head + height * 0.16, sz, seed);
    if (i === 0) continue;
    const [tx, tz] = point(t - pitch / 2, d - 0.57);
    tuft(terrace.flowers, tx, head - 0.082, tz, 0.285 + 0.03 * Math.sin(seed), seed,
      i % 3 === 1 ? flagColors[i % 2 ? 3 : 4] : null);
  }
}

// Wrap a flush granite joint around each change of depth. Where two
// beds touch, only the deeper one needs a return. Match transverse
// cuts in the pale apron to every coping joint along the long face.
function apron({ slabs, seams }, point, index, pitch) {
  const [l, r, depth] = troughs[index];
  const half = 0.26, front = depth + half;
  const ends = [l, r].map((t, i) => {
    const side = i ? 1 : -1, next = troughs[index + side];
    const meets = next?.[1 - i] === t;
    // The west end dies into the skew parapet. Only the other
    // free ends have space to turn all the way back to the rail.
    if (t === 0) return [0, 0];
    const stop = meets ? next[2] + half : 0.21;
    if (front < stop) return [t - side * half, -side];
    const axis = t + side * half;
    const edge = offset => [point(axis + side * offset, -front - offset),
      point(axis + side * offset, -stop + (meets ? offset : 0))];
    for (const [batch, width] of [[slabs, half], [seams, 0.014]]) {
      batch.shape([...edge(-width), ...edge(width).reverse()]);
    }
    return [axis, side];
  });
  const end = (i, offset) => point(ends[i][0] + ends[i][1] * offset, -front - offset);
  for (const [batch, width] of [[slabs, half], [seams, 0.014]]) {
    batch.shape([end(0, -width), end(1, -width), end(1, width), end(0, width)]);
  }
  for (const i of [0, 1]) {
    if (ends[i][1]) seams.ribbon([end(i, -half), end(i, half)], 0.016, false);
  }
  for (let t = l + pitch; t < r - 0.01; t += pitch) {
    seams.ribbon([point(t, -depth), point(t, -depth - 2 * half)], 0.017, false);
  }
}

export function northGarden(plaza, paving, parts, tree, street) {
  const { slabs, seams } = paving;
  const [a, b] = plaza.ring.slice(10, 12);
  const { point } = edgeFrame(a, b);
  const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (const [index, [l, r, depth, h, trees]] of troughs.entries()) {
    const [x, z] = point((l + r) / 2, (0.44 - depth) / 2);
    const pitch = trough(parts, x, z, turn, r - l, depth + 0.44, 0, h);
    for (const t of trees) tree(...point(t, -depth / 2), 0.78, 3.4);
    apron(paving, point, index, pitch);
  }
  returns(plaza, (x, z, yaw, w, d, h) => {
    trough(parts, x, z, yaw, w, d, street, h);
  });

  for (const path of [
    [[-83.7, -80.04], [-77.9, -80.04], [-70.6, -86.8], point(27.6, -3.44), point(27.6, -0.19)],
    [point(92.55, -0.18), point(92.55, -19.9), [4.15, -103.34]],
    [[61.28, -115.81], [51.1, -111.9], [51.1, -95.5], [37.36, -81.49]],
  ]) {
    slabs.ribbon(path, 0.45, false);
    seams.ribbon(path, 0.027, false);
  }
}
