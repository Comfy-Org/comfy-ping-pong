import { curb, sidewalkCurb, terraceCurb } from './PlazaApproach.js';
import { edgeFrame } from './frame.js';

export const poseyLane = 624554686;

// Wood Street bends away from the residential frontage at Posey.
// Keep the two mapped crossings flush through the curb returns.
export function kindredStreet({ walks, grass, brick, white, yellow }, kerbs, road, mass) {
  const rim = pts => curb(pts, kerbs, mass);
  const drive = [[331.6, 8.36], [331.89, 9.48], [332.48, 10.07], [333.35, 10.47],
    [334.51, 10.48]];
  const south = [[322.74, 22.84], [358, 12.65], [364.5, 10.8],
    [365.85, 10.68], [366.94, 10.86], [367.8, 11.21]];
  road.shape([[328, 14.42], ...drive, [335, 13.8]]);
  rim([[333.9, 11.15], [362, 3.14], [370.83, 0.62], [378, -1.34]]);
  rim(south.slice(0, 4));
  rim([[305.4, 19.25], [318.13, 15.7], [322.13, 14.58]]);
  road.shape([[323, 17], [321.15, 14.37], [322.34, 13.81], [323.27, 12.98], [323.67, 12],
    [323.49, 10.68], [326.9, 9.78], [328, 16]]);
  rim([[309.2, 26.73], [314.36, 25.24]]);
  rim([[382.42, -2.42], [387.47, -3.6], [396.39, -5.3], [406.7, -6.64], [418, -7.65], [429.4, -7.79]]);
  rim([[384.86, 4.65], [389.23, 3.77], [397.86, 2.44], [406.38, 1.23], [415, 0.42], [420.2, -0.05], [429.4, 0.13]]);

  // The inside of the bend pinches in at the footpath, then opens
  // onto the rear court. Carry the outside gutter into the loading bay.
  const inside = [[370.87, 13.85], [372.6, 19.02], [374.48, 22.84], [377.44, 26.77],
    [388.31, 39.44], [393.55, 47.56], [398.45, 55.39], [401.17, 61.68], [402, 63.92],
    [402.11, 64.84], [401.88, 65.76], [401.28, 66.46]];
  const outside = [[377.94, 11.84], [379.64, 16.1], [381, 18.66], [383.3, 21.86],
    [394.02, 35.2], [396.95, 40.03], [397.63, 40.74], [398.64, 41.12], [399.63, 41.07]];
  const rear = [[402.44, 71.24], [403.37, 71.31], [404.22, 71.89], [404.95, 72.91], [408.68, 81.14]];
  const transit = [[402.68, 45.9], [401.68, 46.62], [401.22, 47.54], [401.3, 48.56],
    [407.68, 58.1], [410.48, 66.15], [415.11, 78.68]];
  road.shape([[366, 7], ...south.slice(2), ...inside, ...rear,
    ...transit.slice().reverse(), ...outside.slice().reverse(),
    [377, 8.76], [377.06, 7.95], [377.47, 7.24], [378.28, 6.66], [380, 6.41], [378, 2]]);
  for (const edge of [inside.slice(0, -1), outside.slice(0, -1), rear, transit.slice(1)]) rim(edge);
  road.shape([[397, 42], [399.63, 41.07], [407, 39.04], [413.27, 37.89],
    [414.56, 44.72], [403.5, 45.82], [402.68, 45.9], [399, 47.3]]);
  // Carry the service apron beneath the recessed grille. The
  // concrete walk ends on the near side of the two brick jambs.
  road.shape([[410.6, 38.42], [416.13, 37.32], [417.42, 43.62], [411.94, 45.01]]);
  road.shape([[400, 67], [402.11, 64.84], [406, 67], [404.95, 72.91], [401, 71.92]]);
  // Follow the centre of Wood, breaking the double yellow on both
  // sides of the intersection. Stop bars sit behind the zebra stripes.
  for (const d of [-0.1, 0.1]) {
    yellow.ribbon([[272, 33.63 + d], [303.5, 23.9 + d], [317.4, 19.92 + d],
      [328.5, 16.5 + d], [365, 6.16 + d]], 0.115, false);
    yellow.ribbon([[386.35, 0.5 + d], [397.1, -1.7 + d], [406, -3.1 + d],
      [414.7, -3.8 + d], [423.4, -4.2 + d], [429.7, -4.06 + d]], 0.115, false);
  }
  white.ribbon([[384.52, -2.93], [385.39, 0.31]], 0.42, false);
  white.ribbon([[375, 14.29], [378.07, 13.22]], 0.42, false);

  // Replace the uninterrupted grey apron between the wings with the
  // two triangular lawns, paths to the entrances and a paved service court.
  grass.shape([[320, 23], [365, 11], [383, 40], [392.82, 62.59], [394, 72],
    [347, 86.4], [340.2, 81], [333, 53], [323, 45]]);
  grass.shape([[379.6, 6.88], [391, 6.2], [412.83, 20.5], [416.4, 39.8],
    [399.72, 43.84], [382.13, 22.97]]);
  grass.shape([[403, 46.4], [415.52, 42.49], [425.5, 87.5], [418.47, 88]]);
  grass.shape([[385, -4.6], [404, -8], [429.6, -8.4], [429.6, -19], [396, -17]]);
  // Meet the Wood sidewalk inside its near edge and carry the paving
  // back under the recessed doors. Keep the grass along the brick piers.
  walks.ribbon([[343.55, 20.3], [344.58, 23.33]], 4.6, false);
  walks.ribbon([[374, 83.18], [372.3, 78.31], [369.7, 70.56]], 3.7, false);
  walks.ribbon([[393.6, 32.25], [395.21, 32.68], [409.38, 25.29]], 2.91);
  walks.ribbon([[409.15, 27.41], [411.72, 39.34]], 2.48);
  walks.ribbon([[407.4, 53.54], [416.4, 51.37]], 3.3, false);
  brick.shape([[313, 21], [320, 22], [325, 41], [337, 49], [343, 81],
    [350, 87], [348, 93], [338, 88], [327, 54], [320, 48]]);
  brick.shape([[344, 86], [401, 68], [403, 77], [349, 94]]);
  rim([[322.68, 29.58], [326.36, 41.31], [327.54, 43.89], [329.42, 45.87],
    [334.94, 49.69], [336.57, 52.1], [343.36, 78.15], [344.5, 80.58], [346.27, 82.22],
    [349.3, 83.1], [352, 82.65]]);

  // The rear approach crosses the service drive. Drop the two end
  // stones outside the full width of the walk, keeping the gutter flush.
  const { point, length } = edgeFrame([352, 82.65], [397.8, 68.37]);
  const landing = 20.63;
  for (const [a, b] of [[0, landing - 2], [landing + 2, length]]) {
    const edge = [point(a), point(b)];
    kerbs.ribbon(edge, 0.68, false);
    sidewalkCurb(mass, terraceCurb(edge), 0.3, a > 0, true);
  }
}
