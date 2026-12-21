import { treeRow } from './TreeRow.js';

// Five ascending scaffold limbs. The side shoots carry the smaller
// clusters out into the gaps between the main ones. Model in metres
// so the same fork positions can drive the wood, foliage and shade.
function avenueTree(limb, cluster, underBranch) {
  // The root flare fits inside the cast collar. The first lateral
  // shoots start well above the sidewalk, even on the shortest trees.
  limb(14, [[0, 0, 0, 0.184], [0, 0.13, 0, 0.174], [0.018, 0.42, 0.01, 0.15],
    [0.014, 1, 0, 0.149], [-0.03, 2.12, 0.02, 0.135], [0, 2.94, 0, 0.128], [0.04, 3.84, 0, 0.1],
    [-0.18, 4.68, 0.09, 0.073], [0.12, 6.46, 0, 0.032]]);
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4, y = 2.94 + 0.18 * j;
    const r = 2.14 + 0.27 * Math.cos(2 * a);
    const elbow = [0.97, y + 0.82, -0.13];
    const reach = r + 0.86, rise = y + 1.46 + 0.21 * Math.sin(a);
    limb(6, [[0, y, 0, 0.109], [0.27, y + 0.36, 0.048, 0.09],
      [...elbow, 0.074], [r, y + 1.81, 0, 0.024]], a);
    limb(5, [[...elbow, 0.054], [1.26, y + 1.24, 0.52, 0.039],
      [1.53, y + 2.13, 1.12, 0.017]], a);
    // A low fork carries two tapering sprays clear of the larger crown.
    const joint = [r - 0.17, y + 1.13, -0.54];
    limb(4, [[...elbow, 0.052], [...joint, 0.031], [reach, rise, -0.68, 0.011]], a);
    limb(3, [[...joint, 0.027], [r + 0.26, rise + 0.18, -1.35, 0.012]], a);
    cluster(r, y + 1.96, 0, 1.38, 1.18, a);
    cluster(1.45, y + 2.36, 1.04, 1.22, 1.28, a);
    cluster(reach - 0.23, rise + 0.14, -0.68, 0.85, 0.65, a, true);
    cluster(reach + 0.34, rise, -0.49, 0.52, 0.39, a, true);
    cluster(r + 0.26, rise + 0.18, -1.35, 0.74, 0.54, a, true);
    underBranch(a, r, 0, reach, -0.68);
  }
  for (let i = 0; i < 3; i++) cluster(0.83, 6.15 + 0.24 * i, 0, 1.71, 1.6, i * 2.09);
}

export function brambletonTrees(sites, groundAt, shadows) {
  return treeRow(sites, groundAt, shadows, 'Brambleton', avenueTree);
}
