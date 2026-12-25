import * as THREE from 'three';
import { avenueLeafTips, leafTints } from '../materials.js';
import { treeRow } from './TreeRow.js';

// Individual blades under the crown, visible from the walk. Each
// shoot starts on the same branch as the larger textured leaf mass.
function foliageTips() {
  const positions = [], colors = [], indices = [];
  const tones = leafTints.map(tint => new THREE.Color(tint));
  const up = new THREE.Vector3(0, 1, 0);
  let shootIndex = 0;
  function shoot(limb, angle, from, to) {
    limb(3, [[...from, 0.014], [...to, 0.004]], angle);
    const base = new THREE.Vector3(...from).applyAxisAngle(up, angle);
    const axis = new THREE.Vector3(...to).applyAxisAngle(up, angle).sub(base);
    const phase = shootIndex++;
    const heading = Math.atan2(axis.z, axis.x);
    // Alternate leaves along the twig. A raised midrib catches the
    // light on one face, with a smaller, paler leaf at the very tip.
    for (let i = 0; i < 9; i++) {
      const t = 0.24 + 0.095 * i;
      const origin = base.clone().addScaledVector(axis, t);
      const a = heading + (i === 8 ? 0 : (i % 2 ? 1 : -1) * (1.54 - 0.76 * t));
      const length = 0.19 - 0.04 * t + 0.034 * Math.cos(3 * a + i);
      const along = new THREE.Vector3(Math.cos(a), 0.35 * Math.sin(a + i) - 0.38, Math.sin(a));
      const across = new THREE.Vector3(-Math.sin(a), 0.42 * Math.cos(2 * a), Math.cos(a));
      const tint = tones[(i + phase) % tones.length];
      const j = positions.length / 3;
      function vertex(u, v, h, light) {
        const p = origin.clone().addScaledVector(along, length * u).addScaledVector(across, length * v);
        positions.push(p.x, p.y + h * length, p.z);
        if (i === 8) light *= 1.24;
        colors.push(tint.r * light, tint.g * light, tint.b * light);
      }
      vertex(0, 0, 0, 0.61);
      vertex(0.42, -0.26, 0, 0.9);
      vertex(0.48, 0, 0.11, 1.07);
      vertex(0.42, 0.26, 0, 0.97);
      vertex(1, 0, -0.13, 1.24);
      indices.push(j, j + 2, j + 1, j, j + 3, j + 2, j + 1, j + 2, j + 4, j + 2, j + 3, j + 4);
    }
  }
  function mesh(crowns) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const tips = new THREE.InstancedMesh(g, avenueLeafTips(), crowns.count);
    tips.name = 'Brambleton leafy shoots';
    tips.instanceMatrix = crowns.instanceMatrix;
    tips.instanceColor = crowns.instanceColor;
    return tips;
  }
  return { shoot, mesh };
}

// Five ascending scaffold limbs. The side shoots carry the smaller
// clusters out into the gaps between the main ones. Model in metres
// so the same fork positions can drive the wood, foliage and shade.
function avenueTree(limb, cluster, underBranch, shoot) {
  // The root flare fits inside the cast collar. The first lateral
  // shoots start well above the sidewalk, even on the shortest trees.
  limb(18, [[0, 0, 0, 0.178], [0, 0.13, 0, 0.155], [0.018, 0.42, 0.01, 0.145],
    [0.014, 1, 0, 0.149], [-0.034, 1.56, 0.018, 0.143], [-0.046, 1.81, 0.015, 0.137],
    [-0.028, 2.12, -0.016, 0.13], [0.058, 2.51, -0.042, 0.14], [0.05, 2.74, -0.02, 0.152],
    [0, 2.94, 0, 0.162], [0.04, 3.41, 0, 0.134], [0.04, 3.84, 0, 0.1],
    [-0.18, 4.68, 0.09, 0.073], [0.12, 6.46, 0, 0.032]]);
  // Run alternating tall and short root ridges into the stem. Bury
  // both ends so there are no open tube ends visible at the grate.
  for (let i = 0; i < 5; i++) {
    const h = 0.54 + 0.23 * Math.cos(i * 2.4);
    limb(6, [[0.156, -0.018, 0, 0.036], [0.145, 0.106, 0.005, 0.043],
      [0.127, h * 0.61, 0.024, 0.036], [0.09, h, 0.037, 0.024]], i * Math.PI * 0.4);
  }
  // Old branch collars on opposite sides of the clear stem. The
  // instance rotation staggers their profiles down the avenue.
  limb(9, [[-0.056, 1.44, 0, 0.074], [-0.124, 1.67, 0.028, 0.068],
    [-0.13, 1.76, 0.024, 0.061], [-0.08, 1.86, 0.02, 0.038]]);
  limb(9, [[0.016, 1.96, 0, 0.065], [0.097, 2.17, -0.043, 0.072],
    [0.125, 2.25, -0.049, 0.055], [0.091, 2.36, -0.024, 0.031]]);
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4, y = 2.94 + 0.22 * j;
    const r = 2.14 + 0.27 * Math.cos(2 * a);
    const elbow = [0.91 + 0.14 * Math.sin(a), y + 0.76, -0.13];
    const reach = r + 0.86, rise = y + 1.46 + 0.21 * Math.sin(a);
    limb(7, [[0, y, 0, 0.127], [0.19, y + 0.21, 0.026, 0.111], [0.34, y + 0.39, 0.048, 0.086],
      [...elbow, 0.074], [r, y + 1.81, 0, 0.024]], a);
    limb(5, [[...elbow, 0.054], [1.26, y + 1.24, 0.52, 0.039],
      [1.53, y + 2.13, 1.12, 0.017]], a);
    // A low fork carries two tapering sprays clear of the larger crown.
    const joint = [r - 0.17, y + 1.13, -0.54];
    // Stagger the outer sprays. Some turn up towards the light,
    // others hang back over the kerb, below the main leaf masses.
    const bend = 0.38 * Math.sin(a + 1.8);
    const twig = [reach, rise, -0.68];
    const end = [reach + 0.46, rise + bend, -0.42];
    const pendant = [reach + 0.13, rise - 0.44 + bend * 0.5, -1.04];
    limb(4, [[...elbow, 0.052], [...joint, 0.031], [...twig, 0.019], [...end, 0.008]], a);
    limb(3, [[...twig, 0.016], [...pendant, 0.007]], a);
    limb(3, [[...joint, 0.027], [r + 0.26, rise + 0.18, -1.35, 0.012]], a);
    // A second, shallower fork breaks the smooth underside of the
    // crown. Stagger the fans so light gets through to the walk.
    const fan = [1.68, y + 1.04, 0.67], tip = [2.18, y + 1.25 + 0.21 * Math.cos(a), 1.29];
    limb(4, [[...elbow, 0.046], [...fan, 0.031], [...tip, 0.014]], a);
    limb(3, [[...fan, 0.026], [2.4, y + 1.2, 0.51, 0.009]], a);
    // Fork below the dense fans. Keep the extremities inside the
    // existing crown envelope even where the row meets the map edge.
    shoot(limb, a, tip, [2.5, tip[1] - 0.45, 1.67]);
    shoot(limb, a, pendant, [reach - 0.27, pendant[1] - 0.36, -1.44]);
    shoot(limb, a, end, [reach + 0.58, end[1] - 0.4, -0.12]);
    cluster(...tip, 0.58, 0.43, a, true);
    cluster(2.4, y + 1.2, 0.51, 0.46, 0.36, a, true);
    // Let a few lower laterals sweep out into the light between
    // scaffolds. The fork and its two sprays stay above the walk.
    if (j % 2 === 0) {
      const fork = [1.46, y + 0.72, 1.23];
      const outer = [1.72, y + 0.92 + 0.21 * Math.cos(a), 2.1];
      const inner = [1.09, y + 0.53, 1.76];
      limb(5, [[...elbow, 0.042], [1.28, y + 0.88, 0.68, 0.032],
        [...fork, 0.023], [1.69, y + 0.61, 1.73, 0.016], [...outer, 0.008]], a);
      limb(4, [[...fork, 0.018], [...inner, 0.008]], a);
      shoot(limb, a, outer, [1.86, outer[1] - 0.39, 2.51]);
      shoot(limb, a, inner, [0.87, inner[1] - 0.27, 2.14]);
      cluster(...outer, 0.52, 0.33, a, true);
      cluster(...inner, 0.37, 0.28, a, true);
      cluster(1.58, y + 0.66, 1.65, 0.32, 0.29, a, true);
      underBranch(a, fork[0], fork[2], outer[0], outer[2]);
    }
    cluster(r, y + 2.12, 0, 1.16, 1.04, a);
    cluster(1.45, y + 2.36, 1.04, 1.22, 1.28, a);
    cluster(reach - 0.23, rise + 0.14, -0.68, 0.85, 0.65, a, true);
    cluster(...end, 0.49, 0.34, a, true);
    cluster(...pendant, 0.39, 0.29, a, true);
    cluster(r + 0.26, rise + 0.18, -1.35, 0.74, 0.54, a, true);
    underBranch(a, r, 0, pendant[0], pendant[2]);
    if (j % 2 === 0) underBranch(a, fan[0], fan[2], tip[0], tip[2]);
  }
  // Three separate leaders instead of a continuous round cap.
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.09, h = 6.11 + i * 0.32;
    limb(5, [[0, 5.68, 0, 0.052], [0.73, h - 0.24, 0.06, 0.04],
      [1.76, h + 0.76, -0.12, 0.016]], angle);
    cluster(0.96, h, 0, 1.58, 1.42, angle);
    cluster(1.76, h + 0.76, -0.12, 0.81, 0.69, angle, true);
  }
}

export function brambletonTrees(sites, groundAt, shadows) {
  const tips = foliageTips();
  const [trunks, crowns] = treeRow(sites, groundAt, shadows, 'Brambleton',
    (limb, cluster, shade) => avenueTree(limb, cluster, shade, tips.shoot));
  return [trunks, crowns, tips.mesh(crowns)];
}
