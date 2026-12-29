import { treeRow } from './TreeRow.js';

// Short, arching branches below the main crown on the guarded row.
// Split each one at the bend so daylight still comes through the fork.
function lowerFans(limb, cluster, shade, shoot) {
  for (let i = 0; i < 3; i++) {
    const angle = 1.06 + i * 2.4;
    const y = 2.68 + i * 0.19;
    const side = i === 1 ? -1 : 1;
    const reach = 1.54 + 0.22 * Math.cos(angle);
    const knee = [0.65, y + 0.64, 0.11 * side];
    const arm = [reach, y + 0.55, 0.39 * side];
    const spur = [reach - 0.37, y + 0.48, -0.36 * side];
    // The swelling at the trunk turns into a slender, almost
    // horizontal branch. Both tips carry a short fall of leaves.
    limb(7, [[0, y, 0, 0.089], [0.15, y + 0.13, 0, 0.081],
      [0.26, y + 0.31, 0.04, 0.055], [...knee, 0.036],
      [1.02, y + 0.68, 0.19 * side, 0.023], [...arm, 0.012]], angle);
    limb(4, [[...knee, 0.026], [0.79, y + 0.57, -0.19 * side, 0.019],
      [...spur, 0.01]], angle);
    cluster(...arm, 0.34, 0.21, angle, true);
    cluster(...spur, 0.28, 0.16, angle, true);
    shoot(limb, angle, arm, [reach + 0.47, y + 0.29, 0.65 * side]);
    shoot(limb, angle, arm, [reach + 0.34, y + 0.46, 0.04 * side]);
    shoot(limb, angle, spur, [reach - 0.06, y + 0.32, -0.72 * side]);
    shoot(limb, angle, spur, [reach - 0.51, y + 0.37, -0.85 * side]);
    // A short spur turns back under the fork. Alternate the leaf
    // fans across the gap without lowering the crown over the walk.
    const bud = [0.81, y + 0.39, 0.44 * side];
    const tip = [1.08, y + 0.27, 0.71 * side];
    limb(5, [[0.26, y + 0.31, 0.04, 0.033], [0.52, y + 0.48, 0.21 * side, 0.023],
      [...bud, 0.016], [...tip, 0.009]], angle);
    shoot(limb, angle, bud, [0.62, y + 0.33, 0.76 * side]);
    shoot(limb, angle, tip, [1.38, y + 0.21, 0.89 * side]);
    shoot(limb, angle, tip, [1.04, y + 0.37, 1.09 * side]);
    shade(angle, spur[0], spur[2], arm[0], arm[2]);
    shade(angle, bud[0], bud[2], tip[0], tip[2]);

    // Carry a raised bark ridge around the underside of each crotch.
    // Both ends disappear into the wood rather than ending in a cut.
    for (const s of [-1, 1]) {
      limb(5, [[0.04, y - 0.29, 0, 0.018], [0.136, y - 0.05, s * 0.048, 0.027],
        [0.186, y + 0.08, s * 0.054, 0.024], [0.249, y + 0.2, 0.014 + s * 0.04, 0.018],
        [0.26, y + 0.31, 0.04, 0.01]], angle);
    }
    // Leave the middle fork light. The other two sweep out past
    // the leaf clusters, one dropping and one turning back up.
    if (i !== 1) {
      const bend = [reach + 0.22, y + 0.46, 0.26];
      const end = [reach + 0.68, y + (i ? 0.58 : 0.21), 0.36];
      limb(5, [[...arm, 0.017], [...bend, 0.014], [...end, 0.008]], angle);
      shoot(limb, angle, bend, [reach + 0.54, y + 0.24, 0.05]);
      shoot(limb, angle, end, [end[0] + 0.37, end[1] + 0.02, 0.49]);
      shoot(limb, angle, end, [end[0] + 0.14, end[1] - 0.08, 0.68]);
      shade(angle, bend[0], bend[2], end[0], end[2]);

      // A pendant fork turns back under the outer spray. Alternate
      // its reach so the tips break the outline at different heights.
      const joint = [reach + 0.45, y + 0.31, 0.11];
      const tip = [reach + (i ? 0.49 : 0.73), y + (i ? 0.1 : 0.23), -0.17];
      limb(4, [[...bend, 0.015], [...joint, 0.012], [...tip, 0.007]], angle);
      shoot(limb, angle, joint, [reach + 0.87, y + 0.25, 0.04]);
      shoot(limb, angle, tip, [tip[0] + 0.31, tip[1] + 0.07, -0.48]);
      shoot(limb, angle, tip, [tip[0] - 0.25, tip[1] - 0.01, -0.55]);
    }
  }
}

// Five ascending scaffold limbs. The side shoots carry the smaller
// clusters out into the gaps between the main ones. Model in metres
// so the same fork positions can drive the wood, foliage and shade.
function avenueTree(limb, cluster, underBranch, shoot, central = false) {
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
  if (!central) {
    // Buttresses twist back into the stem. Even at the largest
    // planting scale the toes stay inside the open iron collar.
    for (let i = 0; i < 5; i++) {
      const angle = (i + 0.5) * Math.PI * 0.4;
      const h = 0.83 + 0.27 * Math.sin(2 * angle);
      limb(7, [[0.156, -0.04, 0, 0.034], [0.15, 0.066, 0, 0.045],
        [0.128, 0.2, -0.036, 0.048], [0.126, h * 0.6, -0.072, 0.032],
        [0.104, h, -0.041, 0.019]], angle);
    }
  }
  // Old branch collars on opposite sides of the clear stem. The
  // instance rotation staggers their profiles down the avenue.
  limb(9, [[-0.056, 1.44, 0, 0.074], [-0.124, 1.67, 0.028, 0.068],
    [-0.13, 1.76, 0.024, 0.061], [-0.08, 1.86, 0.02, 0.038]]);
  limb(9, [[0.016, 1.96, 0, 0.065], [0.097, 2.17, -0.043, 0.072],
    [0.125, 2.25, -0.049, 0.055], [0.091, 2.36, -0.024, 0.031]]);
  if (central) {
    // Two raised seams grow around the old cuts, tapering back into
    // the stem. Even the widest part sits inside the iron guard radius.
    for (const side of [-1, 1]) {
      const y = side < 0 ? 1.71 : 2.19;
      const seam = (r, h, d, w) => [side * r, y + h, d - side * 0.033, w];
      for (const s of [-1, 1]) {
        limb(5, [seam(0.075, -0.39, 0, 0.027), seam(0.141, -0.16, s * 0.035, 0.033),
          seam(0.151, 0, s * 0.068, 0.024), seam(0.15, 0.1, s * 0.048, 0.02),
          seam(0.122, 0.15, 0, 0.023), seam(0.062, 0.34, 0, 0.013)]);
      }
    }
  }
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4, y = 2.94 + 0.22 * j;
    const r = 2.14 + 0.27 * Math.cos(2 * a);
    const elbow = [0.91 + 0.14 * Math.sin(a), y + 0.76, -0.13];
    const reach = r + 0.86, rise = y + 1.46 + 0.21 * Math.sin(a);
    limb(7, [[0, y, 0, 0.127], [0.19, y + 0.21, 0.026, 0.111], [0.34, y + 0.39, 0.048, 0.086],
      [...elbow, 0.074], [r, y + 1.81, 0, 0.024]], a);
    // Sparse inner forks break up the bare underside seen from the
    // walk. Start each inside the scaffold and stay above its base.
    if (j % 2 === 0) {
      const side = j === 2 ? -1 : 1;
      const spur = [1.05, y + 0.32, side * 0.78];
      limb(5, [[0.34, y + 0.39, 0.048, 0.044], [0.65, y + 0.49, side * 0.32, 0.026],
        [...spur, 0.013]], a);
      shoot(limb, a, spur, [1.45, y + 0.19, side * 1.07]);
      shoot(limb, a, spur, [0.86, y + 0.22, side * 1.22]);
    }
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
    if (central) {
      // Sweep under alternate sides of the scaffold. The leafy ends
      // hang below the solid canopy but leave daylight at the trunk.
      const side = j % 2 ? 1 : -1;
      const bend = [1.27, y + 0.6, side * 0.49];
      const low = [1.93, y + 0.41 + 0.17 * Math.cos(a), side * 0.86];
      const high = [2.28, y + 0.63, side * 0.36];
      limb(5, [[...elbow, 0.043], [...bend, 0.028], [1.65, y + 0.48, side * 0.64, 0.021],
        [...low, 0.012]], a);
      limb(4, [[...bend, 0.024], [1.86, y + 0.77, side * 0.23, 0.015], [...high, 0.009]], a);
      cluster(...low, 0.38, 0.23, a, true);
      cluster(...high, 0.42, 0.28, a, true);
      shoot(limb, a, low, [2.42, low[1] - 0.25, side * 1.13]);
      shoot(limb, a, low, [1.69, low[1] - 0.29, side * 1.39]);
      shoot(limb, a, high, [2.84, high[1] - 0.29, side * 0.13]);
      underBranch(a, low[0], low[2], high[0], high[2]);
    } else {
      // Fork back beneath the broad end clusters. Alternate the
      // hanging tips so the lower edge opens up between trees.
      const side = j % 2 ? -1 : 1;
      const crook = [1.31, y + 0.45, side * 0.33];
      const low = [1.98, y + 0.26 + 0.13 * Math.sin(a), side * 0.72];
      const high = [2.56, y + 0.72, side * 0.31];
      limb(5, [[...elbow, 0.052], [...crook, 0.034], [...low, 0.02], [...high, 0.009]], a);
      const spur = [1.65, y + 0.52, side * 1.14];
      limb(4, [[...crook, 0.025], [...spur, 0.012]], a);
      cluster(...low, 0.46, 0.29, a, true);
      cluster(...high, 0.51, 0.34, a, true);
      cluster(...spur, 0.35, 0.23, a, true);
      shoot(limb, a, spur, [1.41, y + 0.12, side * 1.56]);
      shoot(limb, a, low, [2.35, low[1] - 0.39, side * 1.12]);
      shoot(limb, a, high, [3.07, y + 0.44, side * 0.19]);
      underBranch(a, low[0], low[2], high[0], high[2]);
    }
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
  if (central) lowerFans(limb, cluster, underBranch, shoot);
}

export function brambletonTrees(sites, groundAt, shadows) {
  // The more open verge trees share a lower, spreading silhouette.
  const centre = [], ends = [];
  for (const site of sites) {
    if (site.guardRadius && Math.abs(site.at[0]) < 300) centre.push(site);
    else ends.push(site);
  }
  const meshes = ends.length ? treeRow(ends, groundAt, shadows, 'Brambleton', avenueTree) : [];
  if (centre.length) meshes.push(...treeRow(centre, groundAt, shadows, 'Central Brambleton',
    (limb, cluster, shade, shoot) => avenueTree(limb, cluster, shade, shoot, true)));
  return meshes;
}
