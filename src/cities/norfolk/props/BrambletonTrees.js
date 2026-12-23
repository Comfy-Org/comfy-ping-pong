import { treeRow } from './TreeRow.js';

// Five ascending scaffold limbs. The side shoots carry the smaller
// clusters out into the gaps between the main ones. Model in metres
// so the same fork positions can drive the wood, foliage and shade.
function avenueTree(limb, cluster, underBranch) {
  // The root flare fits inside the cast collar. The first lateral
  // shoots start well above the sidewalk, even on the shortest trees.
  limb(18, [[0, 0, 0, 0.184], [0, 0.13, 0, 0.174], [0.018, 0.42, 0.01, 0.15],
    [0.014, 1, 0, 0.149], [-0.03, 2.12, 0.02, 0.135], [-0.018, 2.65, 0.01, 0.128],
    [0, 2.94, 0, 0.162], [0.04, 3.41, 0, 0.134], [0.04, 3.84, 0, 0.1],
    [-0.18, 4.68, 0.09, 0.073], [0.12, 6.46, 0, 0.032]]);
  // Short exposed buttress roots taper into the mulch inside the
  // collar. Keep their toes within its bore on the broadest trunks.
  for (let i = 0; i < 5; i++) {
    limb(5, [[0.169, 0, 0, 0.03], [0.15, 0.145, 0.004, 0.04],
      [0.13, 0.32 + 0.08 * Math.cos(i), 0.016, 0.024]], i * Math.PI * 0.4);
  }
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
    cluster(...tip, 0.58, 0.43, a, true);
    cluster(2.4, y + 1.2, 0.51, 0.46, 0.36, a, true);
    cluster(r, y + 2.12, 0, 1.29, 1.1, a);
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
  return treeRow(sites, groundAt, shadows, 'Brambleton', avenueTree);
}
