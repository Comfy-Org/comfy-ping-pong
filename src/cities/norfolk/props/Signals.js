// Major junctions around Scope. Mast positions estimated from the curb
// returns in the map. Azimuth faces oncoming traffic, measured from +Z.
// [x, z, degrees, lane count, through movement, optional pedestrian target, signal circuit]
export const brambletonMasts = [
  // Brambleton at Monticello and at St. Paul's
  [-122, -118.5, 106, 3, true], [-86, -94, -76, 3, true],
  [-93, -132, 0, 2, false], [-115, -87, 180, 2, false],
  [54, -162, 104, 3, true, null, 'brambleton'], [105, -145, -76, 3, true, null, 'brambleton'],
  [92, -177, 21, 2, false, null, 'saintPauls'], [69, -125, 195, 3, false, null, 'saintPauls'],
];
export const masts = [
  ...brambletonMasts,
  // South end of the plaza and the crossings on Charlotte
  [-91, 51, 9, 2, true], [-110, 66, 191, 2, true],
  [-82, 94, 17, 2, true], [-100, 121, 182, 1, true],
  [-110, 101, 90, 1, false], [-68, 123, -90, 2, false],
  [-178, 103, 90, 1, false], [-164, 115, -90, 1, false],
  [-164, 101, 0, 1, true], [-176, 117, 180, 1, true],
  // At Wood and Charlotte the last entry aims the pedestrian head at
  // the far landing. Only the walks parallel to through traffic are lit white.
  [172, 82, 121, 2, false, [205.6, 68.1, false]], [216, 82, -58, 2, false, [205.6, 68.1, true]],
  [203, 68, 36, 3, true, [174, 86.2, false]], [182, 112, 210, 2, true, [174.2, 91.5, true]],
];

export const nearSignal = (x, z) => masts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.5);
