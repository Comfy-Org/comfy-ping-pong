import { curb as graniteCurb } from './PlazaApproach.js';
import { Flat } from './geometry.js';
import { GreenPaving, HALF_WALK, HALF_FIELD } from './props/GreenPaving.js';
import { FRONTAGE } from './materials.js';

export const GREEN = 407973532;
export const CIRCLE = 407973521;
const CX = -33.1, CZ = 326.17;
const spokes = new Set([407973523, 407973525, 407973528, 407973530, 1055784497]);

// The mapped loop surrounds the flower bed. Set its colours into the paving
// so a walker cutting straight across the circle still has a level surface.
function roundel({ brick, walks }, paving) {
  const point = (r, a) => [CX + r * Math.cos(a), CZ + r * Math.sin(a)];
  const ring = r => Array.from({ length: 80 }, (_, i) => point(r, i * Math.PI / 40));
  brick.shape(ring(3.4));
  walks.shape(ring(6.25), [ring(2.87).reverse()]);
  paving.roundel(point);
}

export function greenPaths(paths, avenues) {
  const { walks } = avenues, paving = new GreenPaving();
  for (const { id, pts } of paths) {
    if (!spokes.has(id)) continue;
    const approach = id === 407973523 || id === 407973528 ? pts.slice().reverse() : pts.slice();
    if (id === 1055784497) approach.push([-55, 349.9]);
    if (id === 407973525) approach.push([4.8, 280.4]);
    walks.ribbon(approach, 2 * HALF_WALK, false);
    paving.ribbon(approach, 2 * HALF_FIELD, false);
    // The two eastern approaches almost touch. Tighten the facing
    // curves to leave a strip of turf between their stone borders.
    const tight = id === 407973525 ? -1 : id === 407973530 ? 1 : 0;
    const start = paving.flare(approach, CX, CZ, tight);
    paving.walk(approach, start);
  }
  // Finish the ring over the overlapping ends of all five flares.
  roundel(avenues, paving);
  return paving;
}

// The west event apron narrows around the street trees. Leave the
// pavement continuous where the diagonal path meets the open floor.
export function greenTerrace({ brick, walks }, paving) {
  const flags = new Flat();
  const stage = [[-71.7, 334.2], [-56.1, 334.2], [-51.5, 338.8], [-51.5, 358.7],
    [-57.1, 364.3], [-70.9, 364.3], [-70.9, 361.5], [-68.34, 361.5],
    [-68.34, 358.12], [-70.87, 358.12], [-71.28, 346.52], [-68.4, 346.52],
    [-68.4, 343.12], [-71.48, 343.12]];
  brick.shape(stage);
  walks.ribbon(stage, 0.4, false);
  const field = [[-67.61, 335.15], [-56.5, 335.15], [-52.45, 339.2],
    [-52.45, 358.3], [-57.5, 363.35], [-67.61, 363.35]];
  walks.ribbon([...field, field[0]], 0.43, false);
  flags.shape(paving.frame(field));
  // Stone thresholds on both sides of the tree wells.
  for (const [a, b] of [[335.15, 342.56], [347.12, 357.54], [362, 363.35]]) {
    flags.shape([[-70.87, a], [-68, a], [-68, b], [-70.87, b]]);
  }
  // Splayed landings at the mall and garage. The granite continues
  // across the full width of the approach, including the path junction.
  for (const apron of [
    [[-38.6, 371.25], [-38.6, 368.4], [-31.2, 361], [-24.4, 361], [-17.4, 368], [-17.4, 371.17]],
    [[8.23, 339.52], [4.04, 339.52], [-0.18, 335.3], [-0.18, 329.11], [3.73, 325.2], [8.15, 325.2]],
  ]) {
    walks.ribbon(apron, 0.66, false);
    flags.shape(paving.frame(apron));
  }
  return flags;
}

// The alley between the two theatres opens across the concrete walk.
// Flare only the kerbside ends, leaving the full mapped walk flush.
function theatreDrive(avenues, kerbs, roadway, mass) {
  const { brick, walks } = avenues;
  // Remove the automatically planted verge tree from the loading lane.
  avenues.trees = avenues.trees.filter(({ at: [x, z] }) => !(x > -100 && x < -95 && z > 343 && z < 352));
  const north = [[-92.04, 342.94], [-92.09, 343.23], [-92.2, 343.45], [-92.39, 343.61], [-92.63, 343.7]];
  const south = [[-91.42, 352.83], [-91.51, 352.51], [-91.68, 352.27], [-91.92, 352.11], [-92.16, 352.03]];
  for (const line of [north, south]) graniteCurb(line, kerbs, mass);
  brick.shape([[-127, 342.36], [-95.9, 342.48], [-95.9, 352.12], [-127, 352.31]]);
  roadway.shape([[-126.9, 344.06], [-96.38, 344.2], ...north.slice().reverse(),
    [-90.56, 342.94], [-90.56, 352.83], ...south, [-96.38, 350.48], [-126.9, 350.76]]);
  walks.shape([[-96.38, 342.49], [-92.84, 344.09], [-93.16, 348.47], [-92.39, 351.94], [-96.38, 352]]);
  // Paved strips to the service doors and the entrance under the marquee.
  walks.ribbon([[-126.88, 343.17], [-96.38, 343.31]], 1.33, false);
  walks.ribbon([[-126.88, 351.47], [-96.38, 351.23]], 1.24, false);
  walks.shape([[-96.4, 357.62], [-93.5, 359.34], [-93.46, 371.31], [-96.22, 372.94],
    [-99, 370.35], [-99, 360.18]]);
}

// Rounded returns at Freemason, with brick bordering the mapped sidewalks.
// Keep the crosswalks, service entrances and tracks at grade.
export function greenStreets(avenues, kerbs, roadway, mass) {
  const { brick, walks, white, yellow } = avenues;
  garageApproach(avenues, kerbs, roadway, mass);
  brick.shape([[-94, 278], [-69.6, 278], [-69.9, 336], [-69.2, 371], [-66, 371],
    [-66, 415], [-72.5, 423.2], [-74.7, 428], [-75, 405], [-95.9, 405], [-96.5, 281]]);
  brick.shape([[-73, 277], [13, 278], [13, 318], [9, 318], [8.3, 288], [-3, 289.4],
    [-2, 284.2], [-67, 284], [-71, 289]]);
  walks.shape([[-3.03, 289.28], [-0.5, 285.34], [11.49, 284.06], [11.51, 289.26], [-3.03, 290.48]]);
  // The outer edges of the two five-metre carriageways taper back
  // towards the tracks as they pass the theatre.
  const { lintel, cornice } = FRONTAGE;
  function curb(line, side) {
    const offset = (d) => line.map(([x, z]) => [x + side * d, z]);
    const strip = (a, b) => [...offset(a), ...offset(b).reverse()];
    kerbs.shape(strip(-0.12, 0.48));
    mass.block(side > 0 ? strip(0.32, 0) : strip(0, 0.32), { top: 0.105, tone: cornice, roof: lintel, edges: false });
    roadway.shape(strip(-0.72, 0));
  }
  curb([[-73.7, 284.3], [-75.38, 329.38], [-75.13, 369.4], [-74.91, 404.3]], 1);
  const north = [[-92.16, 284.6], [-92.32, 315.9], [-92.01, 333.44], [-91.88, 342.94]];
  const south = [[-91.26, 352.83], [-91.16, 353.4], [-91.02, 355], [-90.98, 357.8], [-90.84, 403.4]];
  for (const line of [north, south, [[-90.83, 412.4], [-90.68, 427.6]]]) {
    curb(line, -1);
    white.ribbon(line.map(([x, z]) => [x + 0.32, z]), 0.14, false);
  }
  theatreDrive(avenues, kerbs, roadway, mass);
  walks.shape([[-95, 280.65], [-92.49, 284.6], [-92.64, 315.9], [-94.5, 315.9]]);

  // The arcade walk follows the facade, then splays toward the diagonal
  // service bay. Round both lips of the drive away from the track bed.
  walks.shape([[-67.91, 371.6], [-66, 371.6], [-66, 414.98], [-67.24, 415.12],
    [-70.87, 409.81], [-69.38, 408.12], [-67.73, 408.12]]);
  const entry = [[-74.75, 404.3], [-74.73, 408.16], [-74.62, 409.13], [-74.32, 410.03],
    [-73.86, 410.85], [-73.25, 411.63], [-68.9, 416.86]];
  const exit = [[-74.34, 428], [-74.52, 420.4], [-74.43, 419.85], [-74.17, 419.52],
    [-73.78, 419.41], [-73.41, 419.54], [-73.06, 419.9], [-71.91, 421.4]];
  for (const lip of [entry, exit]) graniteCurb(lip, kerbs, mass);
  roadway.shape([[-76, 404.3], ...entry, [-69.81, 420.2], ...exit.slice().reverse(), [-76, 428]]);

  const bend = (x, z, r, side) => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 24;
    return [x - side * r * Math.cos(a), z - r * Math.sin(a)];
  });
  for (const [x, z, r, side] of [[-68.35, 281.9, 5.35, 1], [-98, 280.9, 4, -1]]) {
    const corner = [x - side * (r + 0.4), z - r - 0.4];
    kerbs.shape([corner, ...bend(x, z, r - 0.36, side)]);
    roadway.shape([corner, ...bend(x, z, r, side)]);
  }
  // Continuous granite edge on the long north boundary of the lawn.
  const centre = [[-65.2, 272.7], [-10.05, 272.59], [-5.98, 272.75], [-2.82, 273.06],
    [0.4, 273.7], [4.6, 274.4], [8.1, 274.8]];
  const edge = (line, d) => line.map(([x, z]) => [x, z + d]);
  for (const line of [centre, [[33.2, 275.02], [74.7, 275.38]]]) {
    mass.block([...edge(line, 3.75), ...edge(line, 4.04).reverse()],
      { top: 0.105, tone: cornice, roof: lintel, edges: false });
    white.ribbon(edge(line, 3.43), 0.14, false);
  }
  white.ribbon([[-65.2, 269.27], [-10, 269.16], [-3, 269.63]], 0.14, false);
  white.ribbon([[4.55, 270.96], [8.1, 271.37], [12.5, 271.57], [27.7, 271.57]], 0.14, false);
  white.ribbon([[35, 271.6], [74.7, 271.95]], 0.14, false);
  for (const line of [centre, [[23, 275], [74.7, 275.38]]]) {
    for (const d of [-0.135, 0.135]) yellow.ribbon(edge(line, d), 0.115, false);
  }
}

// The garage access meets Freemason just east of the Green. The single
// mapped drive opens into two lanes under the arch. Keep the sidewalk
// across the mouth and both ends of the divider flush.
function garageApproach({ brick, grass, walks, white, yellow }, kerbs, roadway, mass) {
  const drive = [[17.42, 275], [17.6, 280.4], [17.68, 308], [17.5, 319.52]];
  kerbs.ribbon(drive, 9.42, false);
  roadway.ribbon(drive, 8.7, false);
  for (const side of [-1, 1]) {
    for (const [layer, r] of [[kerbs, 4.4], [roadway, 4.86]]) {
      const arc = Array.from({ length: 13 }, (_, i) => {
        const t = Math.PI * i / 24;
        return [17.6 + side * (9.21 - r * Math.cos(t)), 283.61 - r * Math.sin(t)];
      });
      layer.shape([[17.6 + side * 4.1, 278.45], ...arc]);
    }
    const x = 17.65 + side * 4.54;
    mass.block([[x - 0.16, 284.4], [x + 0.16, 284.4], [x + 0.16, 315.7], [x - 0.16, 315.7]],
      { top: 0.105, tone: FRONTAGE.cornice, roof: FRONTAGE.lintel, edges: false });
    white.ribbon([[17.6 + side * 4, 283.4], [17.6 + side * 4, 316.7]], 0.14, false);
    yellow.ribbon([[17.6 + side * 0.14, 284.1], [17.6 + side * 0.14, 311.7]], 0.13, false);
  }
  white.ribbon([[13.7, 282.95], [17.4, 282.95]], 0.43, false);
  // Brick at the garage entry and a lawn between the approach and
  // the stepped Bank Street frontage. Paths remain on the top layer.
  brick.shape([[7.5, 278.6], [78.7, 279], [78.9, 305.6], [88.2, 315], [86, 319.6], [8, 319.6]]);
  grass.shape([[22.46, 286], [26.15, 282.31], [44.55, 282.31], [46.1, 283.86],
    [46.1, 300.68], [41.4, 305.38], [23.84, 305.38], [22.46, 304]]);
  grass.shape([[50.2, 305.7], [58.3, 300.3], [74.4, 300.3], [74.4, 304], [69.4, 309], [50.2, 309]]);
  walks.ribbon([[11.7, 317.3], [11.7, 319.6]], 2.4, false);
  walks.ribbon([[46.9, 280.8], [47.28, 303.2], [48.45, 311.2], [73.4, 311.2], [78.6, 305.7]], 2.3, false);
  walks.ribbon([[22.45, 317.6], [46.68, 317.6], [48.45, 311.2]], 2.3, false);
}
