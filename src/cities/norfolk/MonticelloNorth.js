import { FRONTAGE } from './materials.js';
import { medianIsland } from './Median.js';

// The two Olney legs converge on a single two-way road. Painting both
// centre lines to their common node puts an X across the southbound lane.
export const olneyFork = new Set([619538116, 1074513921]);

export function monticelloNorth({ grass, walks, yellow, white }, kerbs, road, mass) {
  // The island narrows as the lanes merge. Both carriageways terminate
  // at the same cross section of the 9.5 m avenue by the first driveway.
  const island = (z, scale) => {
    const t = (z + 353) / 20;
    const centre = -110.34 + 1.18 * (1 - t) ** 2;
    const half = (3.91 - 3.21 * t) * scale;
    return [[centre - half, z], [centre + half, z]];
  };
  const [west, east] = medianIsland(-353, -333, island, grass, kerbs, mass);
  const outside = [
    [[-121.31, -344], [-120.05, -337], [-117.52, -328.4], [-116.31, -323.2], [-115.45, -317.02]],
    [[-96.32, -351.27], [-98.02, -345.68], [-102.4, -332.6], [-104.8, -324.7], [-105.94, -317.86]],
  ];
  for (const [i, inner] of [west, east].entries()) {
    const outer = outside[i], s = i ? 1 : -1;
    const mouth = i ? [-100.01, -352.24] : [-116.21, -353.6];
    const bank = inner.map(([x, z]) => [x + s * 0.18, z]);
    // Continue across the median nose, then share a short overlap at
    // the centre of the road. No seam between the two asphalt polygons.
    const join = [[-110.34 - 0.29 * s, -332.8], [-110.77 - 0.29 * s, -317.42]];
    road.shape([...outer, ...join.reverse(), ...bank.reverse(), mouth]);
    kerbs.ribbon(outer, 0.56, false);
    yellow.ribbon(inner.slice(5, -3).map(([x, z]) => [x + s * 0.52, z]), 0.12, false);
    white.ribbon(outer.slice(1).map(([x, z]) => [x - s * 0.34, z]), 0.14, false);
    yellow.ribbon([[-110.34 + s * 0.18, -332.65], [-110.77 + s * 0.135, -317.59]], 0.115, false);
  }
  // Tie the two mouths into the existing paving north of the island.
  road.shape([[-116.6, -356.7], [-111.1, -357.46], [-107.8, -355.8], [-101.8, -352.5],
    [-105, -350.3], [-107.35, -353.02], [-109.16, -353.12], [-111.5, -352.94], [-116.8, -352.32]]);
  road.shape([[-104.05, -352.97], [-99.92, -355.22], [-96.32, -351.27], [-103.92, -348.75]]);

  // The concrete edge stays outside the asphalt and breaks at each
  // service drive, side street and crosswalk.
  function verge(points, side, width) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [a, b] = points[i];
      const len = Math.hypot(a - x, b - z);
      const at = (d, u) => [x + ((a - x) * u + side * (b - z) * d) / len,
        z + ((b - z) * u - side * (a - x) * d) / len];
      const strip = (l, r) => {
        const ring = [at(l, 0), at(r, 0), at(r, len), at(l, len)];
        return side > 0 ? ring : ring.reverse();
      };
      grass.shape(strip(0.18, width));
      kerbs.shape(strip(-0.26, 0.43));
      mass.loft(strip(0.02, 0.32), strip(0.045, 0.31), 0, 0.106, FRONTAGE.lintel, { cap: true });
    }
  }
  verge([[-141.49, -411.75], [-139.56, -407.6], [-130.1, -384.6], [-128.72, -379.5]], -1, 1.46);
  verge([[-126.66, -373.68], [-123.52, -358.7]], -1, 2.28);
  verge(outside[0].slice(1, -1), -1, 2.73);
  verge(outside[1].slice(2, -1), 1, 2.26);
  verge([[-115.05, -313.34], [-113.53, -296.22]], -1, 5.51);
  verge([[-113.19, -288.21], [-111.83, -273.62]], -1, 5.51);
  verge([[-105.66, -313.44], [-102.39, -279.3]], 1, 5.49);
  // Aprons from the service court to the dispatch office and workshop.
  walks.shape([[-146.27, -291.1], [-135.91, -292.27], [-134.09, -273.46],
    [-132.12, -273.57], [-134.1, -294.33], [-146.44, -292.89]]);
  walks.ribbon([[-158.06, -314.78], [-147.77, -273.84]], 2.1, false);
}
