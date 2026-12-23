import * as THREE from 'three';
import { FRONTAGE, lampBrass, walkMetal } from '../materials.js';
import { casting } from './Casting.js';
import { treeRow } from './TreeRow.js';

// A fluted leader opens into a vase above the walk. Stagger the
// laterals up the stem so the sky shows through between the forks.
function boulevardTree(limb, cluster, underBranch) {
  limb(14, [[0, 0, 0, 0.183], [0, 0.11, 0, 0.175], [-0.009, 0.32, 0.014, 0.148], [0.014, 0.56, 0, 0.142],
    [-0.012, 1.26, 0.021, 0.139], [0.026, 2.16, 0, 0.128], [0, 2.92, 0, 0.124], [0, 3.18, 0, 0.146],
    [0, 4.12, 0, 0.112], [-0.21, 5.24, 0.15, 0.068], [0.32, 6.86, 0.04, 0.028]]);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, y = 3.18 + i * 0.21;
    const elbow = [0.71 + 0.16 * Math.sin(a), y + 0.81, -0.14];
    const r = 2.13 + 0.29 * Math.sin(3 * a);
    const reach = r + 0.91 + 0.17 * Math.sin(a), h = y + 1.59 - 0.22 * Math.cos(a);
    const joint = [r - 0.38, h - 0.27, 0.32];
    limb(6, [[0, y, 0, 0.118], [0.18, y + 0.21, 0.04, 0.097],
      [0.37, y + 0.53, -0.05, 0.082], [...elbow, 0.075],
      [...joint, 0.055], [r, h + 0.54, 0.18, 0.021]], a);
    // A lateral bends out under the crown, splitting into a low spray
    // and an ascending tip. Let the light through between the two.
    const fork = [r + 0.22, h + 0.04, 0.37];
    const tip = [reach + 0.26, h - 0.15, 0.97];
    limb(4, [[...joint, 0.048], [...fork, 0.035], [reach, h, 0.61, 0.019], [...tip, 0.009]], a);
    limb(3, [[...fork, 0.029], [reach, h + 0.29, 0, 0.019], [reach + 0.38, h + 0.52, -0.16, 0.011]], a);
    limb(4, [[...elbow, 0.058], [1.18, y + 1.47, -0.91, 0.034], [1.84, y + 1.94, -1.53, 0.013]], a);
    limb(4, [[1.18, y + 1.47, -0.91, 0.028], [1.42, y + 2.26, -0.76, 0.012]], a);
    cluster(r, h + 0.83, 0.18, 1.27, 1.28, a);
    cluster(1.42, y + 2.39, -0.76, 1.19, 1.16, a);
    cluster(1.84, y + 2.02, -1.53, 0.89, 0.73, a, true);
    cluster(reach - 0.14, h + 0.2, 0.53, 0.79, 0.62, a, true);
    cluster(...tip, 0.5, 0.36, a, true);
    cluster(reach + 0.38, h + 0.54, -0.16, 0.62, 0.53, a, true);
    underBranch(a, r, 0.18, tip[0], tip[2]);
  }
  for (let i = 0; i < 3; i++) cluster(0.72, 6.54 + i * 0.21, 0, 1.57, 1.49, 2.09 * i);
}

const { slate, tires, bronze, windows, cornice, precast } = FRONTAGE;

// The outer stone course sits flush against the paving. Stop the
// raised ironwork at the edge of the trunk collider.
function treeWell(radius) {
  const brass = lampBrass().color, parts = [];
  const large = radius > 0.6, guarded = radius > 0.34;
  const joints = large ? 16 : 8;
  const n = large ? 32 : 24;
  const ring = (a, b, y, tint, start = 0, arc = Math.PI * 2, sides = n) => parts.push([
    new THREE.RingGeometry(a, b, sides, 1, start, arc).rotateX(-Math.PI / 2).translate(0, y, 0), tint,
  ]);
  const profile = (points, tint) => parts.push([
    new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 16), tint,
  ]);
  const rim = radius - (large ? 0.15 : guarded ? 0.088 : 0.068);
  parts.push([new THREE.CircleGeometry(radius - 0.005, n).rotateX(-Math.PI / 2).translate(0, 0.007, 0), tires]);
  // Four pale keys line up with the street and the principal ribs.
  // Drop the outer bevel to the paving, leaving the dark bed exposed
  // only in the narrow joints between the stones.
  const step = Math.PI * 2 / joints, gap = 0.012 / radius;
  const arc = step - gap;
  for (let i = 0; i < joints; i++) {
    const start = i * step - arc / 2;
    const tone = i % (joints / 4) === 0 ? FRONTAGE.lintel : i % 2 ? cornice : precast;
    ring(rim, radius - 0.016, 0.019, tone, start, arc, 3);
    const bevel = new THREE.CylinderGeometry(radius - 0.016, radius, 0.019, 3, 1, true, start, arc);
    parts.push([bevel.rotateY(Math.PI / 2).translate(0, 0.0095, 0), tone]);
  }
  ring(rim - 0.048, rim, 0.022, slate);
  ring(rim - 0.029, rim - 0.017, 0.024, brass);
  if (guarded) {
    // Two ranks of tapered spokes, divided by a pair of concentric
    // ribs. Split each outer slot again where the grating widens.
    const spokes = (inner, outer, count) => {
      const pitch = Math.PI * 2 / count;
      for (let i = 0; i < count; i++) {
        const main = i % (count / 8) === 0;
        const span = pitch * (main ? 0.73 : 0.49);
        // A single trapezoid covers each spoke.
        const spoke = new THREE.PlaneGeometry(1, outer - inner).rotateX(-Math.PI / 2)
          .translate(0, 0.018, (inner + outer) / 2);
        const p = spoke.attributes.position;
        for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) * p.getZ(j) * span);
        parts.push([spoke.rotateY(i * pitch), main ? windows[1] : windows[2]]);
      }
    };
    spokes(0.3, large ? 0.563 : rim - 0.04, 32);
    if (large) {
      spokes(0.555, rim - 0.04, 64);
      ring(0.533, 0.578, 0.021, windows[0]);
      ring(0.548, 0.561, 0.023, brass);
    }
    // Eight splayed standards with narrow shoulders, a rolled hand
    // rail and two lighter bands. The widest lip fits the trunk box.
    profile([[0.326, 0.012], [0.326, 0.055], [0.298, 0.105], [0.239, 0.105], [0.239, 0.01]], slate);
    profile([[0.327, 0.036], [0.327, 0.052]], brass);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const g = new THREE.BoxGeometry(1, 1, 0.038, 1, 3, 1);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = Math.round(3 * (p.getY(j) + 0.5));
        const width = [0.084, 0.036, 0.036, 0.09][k];
        p.setX(j, p.getX(j) * width);
        p.setY(j, [0.092, 0.29, 0.79, 0.98][k]);
        p.setZ(j, p.getZ(j) + [0.272, 0.246, 0.246, 0.284][k]);
      }
      g.computeVertexNormals();
      parts.push([g.rotateY(a), slate]);
      // Fold a pair of stays into a pointed arch between successive
      // uprights. The upper joint is pinned through the shoulder band.
      const bay = a + Math.PI / 8;
      for (const side of [-1, 1]) {
        const stay = new THREE.CylinderGeometry(0.017, 0.02, 1, 3, 2, true);
        const pos = stay.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          const k = Math.round(2 * (pos.getY(j) + 0.5));
          pos.setXYZ(j, pos.getX(j) + side * [0.068, 0.063, 0.008][k],
            [0.30, 0.58, 0.77][k], pos.getZ(j) + 0.246);
        }
        stay.computeVertexNormals();
        parts.push([stay.rotateY(bay), windows[2]]);
      }
      parts.push([new THREE.OctahedronGeometry(0.031).scale(1, 1.42, 0.6)
        .translate(0, 0.783, 0.279).rotateY(bay), brass]);
      parts.push([new THREE.ConeGeometry(0.035, 0.029, 6, 1, true).translate(0, 1.048, 0.281).rotateY(a), brass]);
      parts.push([new THREE.CircleGeometry(0.014, 6).translate(0, 0.785, 0.282).rotateY(a), brass]);
    }
    for (const y of [0.26, 0.76]) {
      profile([[0.28, y], [0.28, y + 0.048], [0.23, y + 0.048], [0.23, y]], slate);
    }
    profile([[0.29, 0.945], [0.319, 0.979], [0.319, 1.026],
      [0.298, 1.048], [0.251, 1.048], [0.239, 1.022], [0.239, 0.945]], slate);
    profile([[0.32, 0.993], [0.32, 1.013]], brass);
  } else {
    // Keep the low bronze lip inside the trunk box near crossings.
    profile([[0.219, 0.012], [0.21, 0.027], [0.17, 0.027], [0.164, 0.01]], bronze);
    for (const a of [0, Math.PI]) ring(0.193, 0.203, 0.029, brass, a + 0.04, Math.PI - 0.08, 12);
    for (let i = 0; i < 16; i++) ring(0.209, 0.236, 0.021, windows[0], i * Math.PI / 8, 0.26, 3);
  }
  return casting(parts);
}

// Eight small peaks in the contact shadow line up with the feet of
// the guard. Draw them as one soft patch per tree.
function contour(r, flare) {
  return Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8, d = i % 2 ? r : r + flare;
    return [d * Math.cos(a), d * Math.sin(a)];
  });
}
const guardShade = [[contour(0.308, 0), 0.72], [contour(0.34, 0.059), 0.39], [contour(0.46, 0.058), 0]];

export function boulevardTrees(sites, groundAt, shadows) {
  const meshes = treeRow(sites, groundAt, shadows, 'Saint Pauls', boulevardTree);
  const batches = new Map();
  for (const { at: [x, z], boulevard: { turn, radius } } of sites) {
    const y = groundAt(x, z);
    if (!batches.has(radius)) batches.set(radius, []);
    batches.get(radius).push(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    // Keep the grate visible through the canopy shadow. A narrow
    // contact line follows the rim and fades onto the paving.
    shadows.disc(x, y, z, radius - 0.018, 0.13, 0.49, 32, 0.012);
    if (radius > 0.34) shadows.patch(x, y, z, turn, guardShade);
    else shadows.disc(x, y, z, 0.186, 0.127, 0.58, 16, 0.032);
  }
  for (const [radius, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(treeWell(radius), walkMetal(), matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.name = 'Saint Pauls tree wells';
    meshes.push(mesh);
  }
  return meshes;
}
