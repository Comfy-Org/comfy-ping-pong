// Street clearance and walking heights are available before the station loads.
import { squareRise } from './MacArthurSquareLayout.js';

// One local frame for the white colonnade, standing-seam roof and
// boarding strips. Keep the aisle open all the way to the crossing.
export const at = (x, z) => [-84.8 + (z - 187) * 0.98 / 78 + x, z];

// Keep the toe of the ramp back from the Freemason crosswalk.
export const first = 202, last = 264.9, run = 4.7, rise = 0.3, half = 2.04;

export function platformRise(x, z) {
  if (z > 640) return squareRise(x, z);
  if (z <= first || z >= last || Math.abs(x - at(0, z)[0]) > half) return 0;
  return rise * Math.min(1, (z - first) / run, (last - z) / run);
}

export const assemblyDrive = 408722016;

// The straight mapped centreline puts the edge of a full-width
// carriageway inside the south stair of 435. Shift both banks together
// around the projection, then splay the mouth into southbound Monticello.
export const warehouseDrive = 408722013;
// Shared tangent on the far side of Webster's 7.5 m turning head.
export const websterReturn = ([x, z]) => [x, z + 3.96];
