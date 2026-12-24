import { sidewalkCurb } from './PlazaApproach.js';
import { edgeFrame } from './landmarks/Frontage.js';

// The two one-way links reach different nodes on the same garage
// opening. Shape the throat with the island instead of round end caps.
export const marketDrives = new Set([1079702664, 1071193923, 20612263, 1493537483]);

function bend(a, b, c) {
  return Array.from({ length: 11 }, (_, i) => {
    const t = i / 10, s = 1 - t;
    return a.map((v, j) => v * s * s + 2 * s * t * b[j] + t * t * c[j]);
  });
}

// Work clockwise round the paved court, with the brick on the right.
export function courtRim(line, side, kerbs, mass, borders) {
  const stations = line.map(([x, z], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(i + 1, line.length - 1)];
    const { point } = edgeFrame([x, z], [x + b[0] - a[0], z + b[1] - a[1]]);
    return d => point(0, -side * d);
  });
  kerbs.ribbon(stations.map(at => at(0.13)), 0.65, false);
  sidewalkCurb(mass, stations, 0.31);
  borders.push({ stations, width: 0.31 });
}

export function marketStreet(roads, { brick, walks, grass, borders, landings }, kerbs, asphalt, mass) {
  const road = id => roads.find(r => r.id === id);
  const rim = (line, side = 1) => courtRim(line, side, kerbs, mass, borders);
  // Fan out from the two recessed lanes. Keep the crossover and the
  // lane behind the garage connected to the north side of the fan.
  const junction = road(20612263).pts.at(-1);
  const outer = [
    ...bend([243.29, 333.18], [251.5, 337.5], [254.86, 340.64]),
    [261.36, 345.05], [267.84, 349.66], [273.91, 354.72],
    ...bend([290.92, 371.26], [295.48, 375.74], [291.19, 382.79]),
  ];
  const inner = [...bend([243.22, 321.07], [257.88, 319.72], [269.02, 326.45]),
    [276.54, 331.65], [284.4, 339.08], [295.51, 349.91], [301.05, 354.76]];
  kerbs.ribbon(inner, 0.68, false);
  // The service lanes at the north side of the ramp and the two
  // parking gates interrupt the otherwise continuous high curb.
  rim(inner.slice(6, 11), -1);
  rim([...inner.slice(12, 14), [294.66, 349.16]], -1);

  brick.shape([[243.21, 318.1], [253.76, 318.41], [267.69, 324.01], [271.54, 328.77],
    [269.21, 327.14], ...inner.slice(0, 11).reverse()]);
  // A continuous brick field wraps the stepped wall. The two walks
  // leave the store on axis, then turn towards the mapped crossing.
  const cumberland = road(403879018);
  const bank = edgeFrame(cumberland.pts[4], cumberland.pts[5]);
  const west = t => bank.point(t, -cumberland.width / 2);
  const street = [...outer, [287, 389.87], west(6), west(bank.length - 2.6)];
  rim(street);
  const tail = [west(bank.length + 2.72), [275.43, 416.22], [269.84, 428.55]];
  rim(tail);
  brick.shape([[243.14, 333.15], ...street, ...tail, [260, 428.55],
    [257.9, 404], [251.84, 392.4], [247.32, 375.47], [243.33, 370.61]]);
  const passage = [[248.18, 339.1], [248.59, 366.12], [257.16, 375.08],
    [257.72, 387.55], [266.24, 393.49], [266.24, 403.93], [264.15, 408.12], [264.15, 428.63]];
  walks.ribbon(passage, 2.81, false);
  // Broad, level returns at the gallery doors and both ends of the
  // garden paths. Stop behind the granite instead of crossing the gutter.
  walks.shape([[243.44, 337.66], [245.78, 337.66], [249.56, 340.02],
    [249.57, 344.83], [243.42, 344.83]]);
  for (const z of [349.3, 357.56, 365.92]) walks.ribbon([[243.71, z], [248.55, z]], 2.9, false);
  walks.shape([[261.78, 393.94], [267.75, 393.94], [272.61, 398.43],
    [272.61, 412.97], [262.75, 412.97], [262.75, 403.45], [261.78, 403.45]]);
  const run = (a, b, width) => {
    const { point: at, length } = edgeFrame(a, b);
    landings.push({ at, length, width });
  };
  run([261.92, 398.46], [269.47, 398.46], 7.32);
  run([271.01, 398.46], [271.01, 410.21], 3.06);
  run([265.7, 411.74], [277.88, 411.57], 3.06);

  // Low planted returns occupy the wide parts of the forecourt.
  // All planting is flush, including the narrow verge at Cumberland.
  const gardens = [
    [[251.7, 345.1], [261.1, 351.34], [268.57, 358.2], [262, 365.63], [252.13, 365.63]],
    [[272.7, 361.1], [289.4, 377.07], [285.12, 385.56], [278.45, 382.03], [266.47, 368.33]],
    [[261.4, 375.17], [263.61, 371.85], [276.25, 385.97], [274.2, 390.93], [267.38, 390.93], [261.4, 386.45]],
    [[279.97, 386.08], [285.31, 389.21], [west(13)[0] - 1.59, west(13)[1]], [274.44, 402.65], [274.44, 398.43]],
    [[267.11, 415.42], [273.53, 415.42], [268.03, 427.48], [267.11, 427.48]],
  ];
  for (const bed of gardens) grass.shape(bed);
  for (const [a, b] of [[[248, 367.52], [260.92, 367.52]], [[262.04, 369.1], [270.71, 359.27]],
    [[268.31, 393.4], [276.64, 385.27]], [[275.87, 385.98], [271.77, 397.24]]]) walks.ribbon([a, b], 2.21);

  // Finish the median before the Rotunda turn. Round both noses
  // in the same plane as the two carriageways.
  const island = [
    ...bend([260.75, 334.75], [256.84, 331.27], [261.83, 332.39]),
    [268.77, 335.99], [275.9, 342.04], [286.42, 352.14],
    ...bend([296.4, 361.81], [301.18, 368.39], [294.88, 364.18]),
    [278.99, 349.03], [271.58, 342.92],
  ];
  // Cut right through the asphalt batch for the centre planting.
  // The paired one-way links merge at Cumberland, leaving no strip
  // of unpaved ground between the nose and the turning lanes.
  asphalt.shape([...outer, junction, [309.1, 370.51], [310.61, 366.38],
    ...inner.slice().reverse()], [island]);
  grass.shape(island);
  rim([...island, island[0]]);
  // Keep the central fork paved up to the existing pedestrian refuge.
  const refuge = [...bend([308.41, 376.32], [306.86, 375.49], [308.71, 375.45]),
    [315.41, 374.85], [313.17, 379.49]];
  asphalt.shape([junction, [301.31, 370.11], [307.77, 369.63], [315.06, 372.48],
    [319.7, 371.5], [314.2, 384.8], [307.1, 380.7]], [refuge]);
  grass.shape(refuge);
  rim([...refuge, refuge[0]]);
  // Fit the opposing walk between Cumberland and the parking court.
  // The gap at its lower end accepts the full width of the crossing.
  const far = [[309.73, 387.17], ...bend([305.42, 384.18], [301.27, 381.29], [298.52, 385.64]),
    [293.8, 393.17], [287.53, 407.73]];
  brick.shape([...far, [285.71, 412.87], [302.04, 421.6], [316.9, 392.08]]);
  walks.ribbon([[313.28, 389.1], [306.71, 394.48], [302.23, 403.51]], 2.4, false);
  walks.ribbon([[306.71, 394.48], [297.68, 391.24], [289.22, 409.18]], 2.4, false);
  grass.shape([[300.88, 394.81], [304.71, 396.06], [301.45, 401.96], [297.8, 402.41]]);
  rim(far, -1);
  asphalt.shape([junction, [311.54, 383.06], ...far, [282.15, 409.24]]);
  brick.shape([[313.15, 389.22], [326.34, 394.58], [321.18, 412.54],
    [304.09, 421.79], [290.8, 417.86]]);
  grass.shape([[319.46, 398.16], [326.16, 401.17], [322.41, 412.87], [315.47, 412.05]]);
}
