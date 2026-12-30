// Reserve the two shelter footprints and their crossings before loading
// the platform geometry. The waiting hall and open berths supply their
// own colliders instead of blocking the entire mapped footprint.
export const transitIslandId = 624555760, streetShelterId = 624555761;
export const isTransitCenter = id => id === transitIslandId || id === streetShelterId;

// First and last metres of asphalt on each mapped crossing. Paint a
// single ladder across both halves, even where the path kinks mid-lane.
export const platformCrossings = new Map([
  [1324740274, [2.9, 9.3]], [1324740277, [0.8, 7.7]], [1324740279, [0.6, 10.14]],
  [1324830711, [0.95, 7.18]], [1324830712, [1.75, 8.68]], [1324830713, [0.48, 7.59]],
  [1324830714, [1, 7.14]], [1324830715, [0.7, 9.38]],
]);
