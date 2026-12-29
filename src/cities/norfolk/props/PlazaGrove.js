import { treeRow } from './TreeRow.js';

// One outward-growing stem of a three-stem clump. Set the flare below
// the soil in the raised bed and fork just above the line of the hedge.
function fan(limb, cluster, underBranch, shoot) {
  const fork = [0.26, 2.64, 0.04];
  limb(12, [[0, 0.55, 0, 0.21], [0.02, 1.03, 0, 0.175],
    [0.095, 1.49, -0.04, 0.146], [0.115, 1.96, -0.052, 0.138],
    [0.23, 2.41, 0.022, 0.143], [...fork, 0.151], [0.32, 2.92, 0.02, 0.117],
    [0.24, 3.42, -0.07, 0.092], [0.54, 4.16, 0.12, 0.063], [0.61, 5.48, 0.06, 0.026]]);
  // The high leader leans back over the centre of the clump.
  limb(7, [[0.24, 3.42, -0.07, 0.078], [-0.15, 4.2, 0.04, 0.056],
    [-0.59, 4.64, 0.24, 0.039], [-0.84, 5.86, 0.35, 0.019]]);
  cluster(-0.55, 5.86, 0.35, 1.49, 1.11, 0);
  cluster(0.83, 5.54, 0.11, 1.83, 1.43, 0);

  // Spread the lower branches across the seat wall. Keep gaps between
  // the smaller sprays so the individual twigs show from below.
  for (const side of [-1, 0, 1]) {
    const h = 4.52 + side * 0.23, r = side ? 1.78 : 3.37;
    const base = side < 0 ? [0.23, 2.41, 0.022] : side ? [0.32, 2.92, 0.02] : fork;
    const elbow = [0.93, h - 1.04, side * 0.85];
    const shoulder = [r * 0.87, h - 0.27, side * 1.63];
    const tip = [r, h + 0.24, side * 2.15];
    limb(7, [[...base, 0.096], [0.48, 2.95 + side * 0.19, side * 0.37, 0.084],
      [...elbow, 0.067], [...shoulder, 0.045], [...tip, 0.021]]);
    if (side) {
      // A short inside fork carries the fringe visible over the benches.
      const spur = [0.44, h - 0.48, side * 1.56];
      limb(5, [[...elbow, 0.048], [0.73, h - 0.72, side * 1.32, 0.034], [...spur, 0.014]]);
      cluster(...spur, 0.49, 0.32, 0, true);
      shoot(limb, 0, spur, [-0.13, h - 0.59, side * 1.79]);
      shoot(limb, 0, spur, [0.68, h - 0.68, side * 2.07]);
    }
    const low = [r + 0.42, h - 0.46, side * 1.84 + 0.39];
    limb(5, [[...shoulder, 0.036], [r, h - 0.23, side * 1.83 + 0.13, 0.023], [...low, 0.012]]);
    shoot(limb, 0, low, [low[0] + 0.54, low[1] - 0.15, low[2] + 0.25]);
    shoot(limb, 0, low, [low[0] + 0.43, low[1] - 0.22, low[2] - 0.44]);
    cluster(...low, 0.52, 0.38, 0, true);
    cluster(...tip, 1.35, 0.94, 0);
    cluster(r * 0.75, h + 0.81, side * 1.51, 1.51, 1.15, 0);
    underBranch(0, shoulder[0], shoulder[2], low[0], low[2]);
  }
}

export function plazaGrove(sites, groundAt, shadows) {
  const stems = [];
  for (const { at: [x, z], id, size, clearance, lamp } of sites) {
    // At the pool ends open the fan away from the globe standards.
    const axis = lamp ? Math.atan2(lamp[1] - z, x - lamp[0]) : id;
    const cx = lamp ? x + 0.32 * Math.cos(axis) : x;
    const cz = lamp ? z - 0.32 * Math.sin(axis) : z;
    for (let j = -1; j <= 1; j++) {
      const branchTurn = axis + j * (lamp ? 1.28 : 2 * Math.PI / 3);
      stems.push({ id: id * 3 + j, size, clearance, branchTurn,
        at: [cx + 0.88 * Math.cos(branchTurn), cz - 0.88 * Math.sin(branchTurn)] });
    }
  }
  return treeRow(stems, groundAt, shadows, 'Scope Plaza grove', fan);
}
