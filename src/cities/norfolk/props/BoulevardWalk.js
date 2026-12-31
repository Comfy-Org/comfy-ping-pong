import { STREET } from '../landmarks/Podium.js';

// The rack casting, pad and collider share the same mounting centres.
export const rackFoot = 0.39;

// Number the panels from one in the direction of the carriageway.
// The bank normals point into the sidewalk on either carriageway.
export function marginSites({ bank, bins = [], racks = [] }) {
  // Mount each fitting and its paving surround on the same chord,
  // even where the bank curves between adjacent panels.
  const middle = (i, offset) => {
    const [x, z] = bank[i - 1](offset), [u, v] = bank[i](offset);
    return [(x + u) / 2, (z + v) / 2, Math.atan2(z - v, u - x)];
  };
  return { middle, baskets: bins.map(i => middle(i, 0.87)), stands: racks.map(i => middle(i, 0.88)) };
}

// One-based curb joints shared by the gutter grates and the open
// throats behind them. Space the pairs evenly along each bank.
export function inletPanels(bank) {
  const panels = bank.length - 1, count = Math.round(panels / 12);
  return Array.from({ length: count }, (_, i) => Math.ceil((i + 0.5) * panels / count));
}

export function boulevardWalk({ runs, margins }, shadows) {
  const baskets = [], racks = [], drains = [], colliders = [];
  for (const margin of margins) {
    const { bank, inlets = inletPanels(bank) } = margin;
    const { middle, baskets: bins, stands } = marginSites(margin);
    for (const i of inlets) drains.push(middle(i, -0.415));
    for (const [x, z, angle] of bins) {
      baskets.push([x, z, angle]);
      shadows.disc(x, STREET, z, 0.271, 0.112, 0.83, 24, 0.002);
      shadows.disc(x, STREET, z, 0.286, 0.41, 0.4, 24, 0.001);
      colliders.push({ name: 'basket', minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
    }
    for (const [x, z, angle] of stands) {
      racks.push([x, z, angle]);
      const dx = rackFoot * Math.cos(angle), dz = -rackFoot * Math.sin(angle);
      // Keep the broad falloff just above the paving, below the
      // mounting plates. Pool the tighter shade at each ferrule.
      shadows.pad(x, STREET, z, 2 * rackFoot, 0.081, angle, 0.31, 0.26);
      for (const sign of [-1, 1]) {
        const a = x + sign * dx, b = z + sign * dz;
        shadows.disc(a, STREET, b, 0.114, 0.073, 0.84, 16, 0.002);
        shadows.disc(a, STREET, b, 0.12, 0.19, 0.37, 16, 0.001);
      }
      const w = Math.abs(dx) + 0.116, d = Math.abs(dz) + 0.116;
      colliders.push({ name: 'bike rack', minX: x - w, maxX: x + w, minZ: z - d, maxZ: z + d });
    }
  }
  return { runs, baskets, racks, drains, colliders };
}
