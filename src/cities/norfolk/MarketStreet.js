import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from './materials.js';
import { sidewalkCurb } from './PlazaApproach.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { shopAprons } from './landmarks/MarketShops.js';
import { marketDetails } from './props/MarketCourt.js';
import { eastGutter } from './props/EastCorners.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';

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
export function courtRim(line, side, kerbs, mass, borders, closed = false) {
  const stations = line.map(([x, z], i) => {
    const a = line[i - 1] ?? (closed ? line.at(-1) : line[i]);
    const b = line[i + 1] ?? (closed ? line[0] : line[i]);
    const { point } = edgeFrame([x, z], [x + b[0] - a[0], z + b[1] - a[1]]);
    return d => point(0, -side * d);
  });
  if (closed) stations.push(stations[0]);
  kerbs.ribbon(stations.map(at => at(0.13)), 0.65, false);
  sidewalkCurb(mass, stations, 0.31, !closed, !closed);
  borders.push({ stations, width: 0.31 });
  return stations;
}

// A shallow V between the median curb and the yellow edge. Use the
// same normals for the two shoulders of the pan and the painted line,
// including the short wedges where the two planting beds turn back.
function medianPan(mass, stations, yellow) {
  yellow.ribbon(stations.map(at => at(-0.29)), 0.11, false);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const { length } = edgeFrame(a(0), b(0));
    const count = Math.max(1, Math.round(length / 1.55));
    const at = (u, d) => {
      const [x, z] = a(-d), [p, q] = b(-d);
      return [x + u * (p - x), z + u * (q - z)];
    };
    for (let j = 0; j < count; j++) {
      const gap = Math.min(0.009 / length, 0.032);
      const l = j / count + gap, r = (j + 1) / count - gap;
      const strip = (front, back) => [at(l, front), at(r, front), at(r, back), at(l, back)];
      mass.loft(strip(0.208, 0), strip(0.202, 0), 0, 0.008, FRONTAGE.roofs[1], { cap: true });
      mass.loft(strip(0.105, 0), strip(0.026, 0), 0.008, 0.024, FRONTAGE.roofs[3], { cap: true });
      mass.loft(strip(0.202, 0.125), strip(0.202, 0.19), 0.008, 0.015, FRONTAGE.roofs[0], { cap: true });
    }
  }
}

// Mitre the two files of flags at a change of direction. Interpolate
// the cut over the whole bay so the inside file never folds back.
function walk(landings, pts, width, start = 0, end = 0) {
  const runs = pts.slice(1).map((end, i) => edgeFrame(pts[i], end));
  const cuts = pts.map(([x, z], i) => {
    if (!i) return -start;
    if (i === runs.length) return end;
    const [a, b] = pts[i - 1], [c, d] = pts[i + 1];
    return Math.tan((Math.atan2(d - z, c - x) - Math.atan2(z - b, x - a)) / 2);
  });
  // A cut advances one run by exactly what it takes off the next.
  return runs.map(({ length, point }, i) => {
    const run = { length, width, at(t, d) {
      const u = t / length;
      return point(t + d * (u * cuts[i + 1] - (1 - u) * cuts[i]), d);
    } };
    landings.push(run);
    return run;
  });
}

// Fit the end of a branch to both sides of a kink in the through walk.
// A square cut either buries the border bricks or leaves a triangular gap.
function meet(branch, before, after, side) {
  const { at, length } = branch;
  const [x, z] = before.at(before.length, side * before.width / 2);
  const rays = [before.at(0, side * before.width / 2), after.at(after.length, side * after.width / 2)];
  const [a, b] = at(length, 0), [u, v] = at(length, 1);
  const normal = ([px, pz]) => (px - x) * (u - a) + (pz - z) * (v - b);
  const ends = rays.sort((l, r) => normal(l) - normal(r));
  branch.at = (s, d) => {
    const edge = ends[d > 0 ? 1 : 0], k = d / normal(edge);
    const [px, pz] = at(0, d), f = s / length;
    return [px + (x + (edge[0] - x) * k - px) * f, pz + (z + (edge[1] - z) * k - pz) * f];
  };
}

// Tangent returns around the lawns. The edging faces into the bed
// so its full width stays outside the path, including at tight turns.
function lawn(ring, mass, borders, turf) {
  const curve = ring.flatMap(([x, z], i) => {
    const cut = end => {
      const { length, point } = edgeFrame([x, z], end);
      return point(Math.min(length * 0.31, 1.76));
    };
    const a = cut(ring[(i + ring.length - 1) % ring.length]);
    const b = cut(ring[(i + 1) % ring.length]);
    return bend(a, [x, z], b).filter((_, j) => j % 2 === 0);
  });
  turf.shape(curve);
  const stations = curve.map(([x, z], i) => {
    const [a, b] = curve[(i + curve.length - 1) % curve.length], [u, v] = curve[(i + 1) % curve.length];
    const frame = edgeFrame([x, z], [x + u - a, z + v - b]);
    return d => frame.point(0, -d);
  });
  stations.push(stations[0]);
  sidewalkCurb(mass, stations, 0.16, false, false);
  borders.push({ stations: stations.map(at => d => at(-d)), width: 0 });
}

function planting({ shrubs, shadows, street }, a, b, width) {
  const { point, length } = edgeFrame(a, b);
  const n = Math.ceil(length / (width * 1.18));
  for (let i = 0; i <= n; i++) {
    const [x, z] = point(i * length / n, 0.11 * Math.sin(i * 2.7));
    const h = (0.52 + 0.12 * Math.cos(i * 1.64 + a[0])) * width;
    const plant = new IcosahedronGeometry(1, 1).scale(width, h, width * 0.84);
    shrubs.add(plant, x, street + h * 0.64, z, x + i);
    shadows.disc(x, street, z, width * 0.63, width * 1.36, 0.54);
  }
}

// The middle survey link runs between carriageway centres. Put the
// waiting area between the actual gutters and carry the paving back
// to the little triangle at the fork. No raised sill across the walk.
function marketCrossing(avenues, path, plates, mass, island) {
  const { bars, crossingBed, landings } = avenues;
  const [a, , , b] = path(1324826984);
  const { point, length } = edgeFrame(a, b);
  const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
  for (const [start, end] of [[0.72, 8.24], [13.34, length - 1.83]]) {
    paintLadder(crossingBed, bars, point, 3.2, start, end);
    plates.push([...point(start - 0.55), turn], [...point(end + 0.55), turn + Math.PI]);
  }
  landings.push({ width: 3.2, length: 5.1, at: (t, d) => point(8.24 + t, d) });
  // Fan the last flags to the angled kerb of the triangular bed.
  const edge = edgeFrame(island.at(-2), island.at(-1));
  landings.push({ width: 5.1, length: 1.26, files: 3, at(t, d) {
    const [x, z] = point(10.79 - d, 1.6);
    const [u, v] = edge.point((0.5 + d / 5.1) * edge.length);
    return [x + (u - x) * t / 1.26, z + (v - z) * t / 1.26];
  } });
  const refuge = (t, d) => point(10.79 + d, -1.6 - t);
  landings.push({ width: 4.6, length: 9.4, files: 3, at: refuge });
  // Lower the first coping stones beside the tactile plates. Return
  // the other ends toward the narrow strip between the carriageways.
  for (const sign of [-1, 1]) {
    const stations = [0, 9.4].map(t => d => refuge(t, sign * (2.55 - d)));
    sidewalkCurb(mass, stations, 0.25);
  }
}

// The two shallow diagonal approaches merge beyond the island. Keep
// the lane arrows on their own tangents, clear of the parking gates.
function arrow(white, from, to) {
  const { point } = edgeFrame(from, to);
  white.shape([[0, -0.13], [2.35, -0.13], [2.12, -0.59], [3.86, 0],
    [2.12, 0.59], [2.35, 0.13], [0, 0.13]].map(([t, d]) => point(t, d)));
}

export function marketStreet({ roads, paths }, avenues, kerbs, asphalt, mass, garden) {
  const { brick, walks, grass, borders, landings, trees, white, yellow } = avenues;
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
  // Set the grates off the long straight kerbs. These lines are
  // already on the gutter itself so no road half-width is needed.
  const drain = (a, b, side) => eastGutter(avenues, mass, garden.shadows, garden.drains, a, b, side, 0);
  drain(outer[13], outer[14], -1);
  drain(street.at(-2), street.at(-1), -1);
  const tail = [west(bank.length + 4.76), [275.43, 416.22], [269.84, 428.55]];
  rim(tail);
  brick.shape([[243.14, 333.15], ...street, ...tail, [260, 428.55],
    [257.9, 404], [251.84, 392.4], [247.32, 375.47], [243.33, 370.61]]);
  // Fan a stone apron across the shop doors, with four openings
  // onto the long promenade. Return the inner border along the
  // diagonal wall to the arched entrance.
  walk(landings, [[248.42, 339.11], [248.42, 365.92], [257.16, 375.08],
    [257.72, 387.55], [266.24, 393.26], [266.24, 394.8]], 2.84, 8.59 / 11.98);
  for (const z of shopAprons) walk(landings, [[243.5, z], [247, z]], 3.16);
  walk(landings, [[264.15, 402.12], [264.15, 428.63]], 2.82);
  // Let the red brick run around the semicircular stone apron and
  // up to the recessed entrance, between the two sidewalk returns.
  walk(landings, [[267.515, 402.12], [267.515, 410.21]], 3.91);
  walk(landings, [[271, 398.46], [271, 410.21]], 3.06);
  walk(landings, [[265.56, 411.74], [275.92, 411.74]], 3.06);

  // Keep the wide central allée and diagonal paths open. Root the
  // shade trees inside the grass, clear of the forecourt crossings.
  // Set the first lawn back from the diagonal so the curved edging
  // and its brick soldier course stay outside both files of flags.
  const gardens = [
    [[251.7, 345.1], [261.1, 351.34], [268.12, 357.79], [261.42, 365.1], [252.13, 365.63]],
    [[272.7, 361.1], [289.4, 377.07], [285.12, 385.56], [278.45, 382.03], [266.47, 368.33]],
    [[261.4, 375.17], [263.61, 371.85], [274.17, 384.15], [268.16, 391.54], [261.4, 386.45]],
    [[278.24, 386.67], [282.64, 389.53], [276.98, 402.38], [274.44, 402.65], [274.44, 398.43]],
    [[267.11, 415.42], [273.53, 415.42], [268.03, 427.48], [267.11, 427.48]],
  ];
  for (const bed of gardens) lawn(bed, mass, borders, garden.turf);
  const north = walk(landings, [[252.08, 367.69], [261.02, 367.69], [271.33, 356.7]], 2.24, -8.74 / 9.16);
  const south = walk(landings, [[269.18, 394.8], [277.61, 384.05], [284.38, 387.53]], 2.24, -8.43 / 10.75);
  // A continuous outer promenade between the lawns and carriageway.
  const promenade = walk(landings, [[249.14, 338.1], [261.12, 346.69], [272.16, 355.78],
    [289.26, 372.63], [290.72, 376.2], [289.08, 381.5], [285.49, 388.08],
    [278.23, 404.68], [276.88, 410.04]], 2.48);
  meet(north[1], promenade[1], promenade[2], -1);
  meet(south[1], promenade[5], promenade[6], -1);
  // Project the first cut along the actual edge of the north walk.
  const from = t => north[1].at(t, -north[1].width / 2);
  const branch = from(1.7), elbow = south[0].at(south[0].length, south[0].width / 2);
  const bearing = ([x, z]) => Math.atan2(z - branch[1], x - branch[0]);
  const [link] = walk(landings, [branch, elbow], 2.12, 1 / Math.tan(bearing(elbow) - bearing(from(2.7))));
  meet(link, south[0], south[1], 1);
  const shade = [[256, 353.8], [256, 361.4], [273.32, 368.22], [282.02, 376.82],
    [265.81, 380.41], [268.67, 386.2], [277.78, 394.18], [269.52, 419.08]];
  shade.forEach((at, i) => trees.push({ id: -69110 - i, at, size: 0.86 + 0.08 * (i % 3), clearance: 3.28 }));
  for (const [a, b] of [
    [[253.43, 348.3], [253.7, 363.93]], [[255, 364.1], [261.17, 364.1]],
    [[269.18, 368.95], [279.41, 380.58]], [[281, 381.29], [284.19, 382.96]],
    [[263.07, 376.19], [263.08, 385.67]], [[280.38, 389.8], [276.54, 398.53]],
    [[268.5, 417.31], [268.52, 422.61]],
  ]) planting(garden, a, b, 0.72);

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
  garden.turf.shape(island);
  const median = courtRim(island, 1, kerbs, mass, borders, true);
  medianPan(mass, median, yellow);
  planting(garden, [263.58, 334.93], [268.27, 337.91], 0.63);
  planting(garden, [270.01, 339.29], [279.24, 347.13], 0.69);
  planting(garden, [280.95, 348.72], [293.5, 360.92], 0.62);
  arrow(white, [263.48, 342.06], [270.1, 346.7]);
  arrow(white, [281.32, 356.69], [290.6, 365.7]);
  arrow(white, [291.14, 350.89], [278.17, 338.38]);
  arrow(white, [273.93, 334.42], [266.97, 329.63]);
  // Keep the central fork paved up to the existing pedestrian refuge.
  const refuge = [...bend([308.41, 376.32], [306.86, 375.49], [308.71, 375.45]),
    [315.41, 374.85], [313.17, 379.49]];
  asphalt.shape([junction, [301.31, 370.11], [307.77, 369.63], [315.06, 372.48],
    [319.7, 371.5], [314.2, 384.8], [307.1, 380.7]], [refuge]);
  grass.shape(refuge);
  courtRim(refuge, 1, kerbs, mass, borders, true);
  // Fit the opposing walk between Cumberland and the parking court.
  // The gap at its lower end accepts the full width of the crossing.
  const far = [[309.73, 387.17], ...bend([305.42, 384.18], [301.27, 381.29], [298.52, 385.64]),
    [293.8, 393.17], [287.53, 407.73]];
  brick.shape([...far, [285.71, 412.87], [302.04, 421.6], [316.9, 392.08]]);
  const path = id => paths.find(p => p.id === id).pts;
  const [east, centre, westEnd] = path(1493526851);
  const through = path(1334321218);
  // Keep the bends on the survey but span the two very close
  // stations at the elbow with one pair of flags.
  walk(landings, [through[0], through[2], ...through.slice(3)], 2.4);
  // Finish the short arms of the eastern fork. Butt the transverse
  // flags against the through walk and the existing park-side path.
  const [start, joint, end] = path(1324826951);
  const arm = edgeFrame(start, joint);
  walk(landings, [arm.point(1.2), joint, end], 2.4);
  const spur = edgeFrame(joint, path(1324826952)[0]);
  walk(landings, [spur.point(1.2), spur.point(spur.length + 1.2)], 2.4);
  walk(landings, [[309.14, 394.04], [297.68, 391.24], [290.12, 408.72]], 2.4);
  const bottom = [path(1324826949)[1], path(1324826950)[1], path(1324826948)[0], path(1324826947)[0]];
  walk(landings, [[291.72, 411.04], ...bottom, [305.29, 405.04]], 2.4);
  // The crossing is skew to the carriageway. Set both warning
  // panels behind the sill and flare the concrete to the ends of
  // the dropped curbs so no corner projects into a traffic lane.
  const plates = [east, westEnd].map(end => {
    const { point } = edgeFrame(end, centre);
    const depth = end === east ? 0.34 : 0.57;
    walks.shape([point(-1.12, -1.56), point(0.48, -1.56),
      point(0.48, 1.56), point(-1.12, 1.56)]);
    return [...point(-depth), Math.atan2(centre[0] - end[0], centre[1] - end[1])];
  });
  lawn([[300.88, 394.81], [307.18, 396.06], [303.75, 401.96], [297.8, 402.41]], mass, borders, garden.turf);
  planting(garden, [301.16, 396.67], [300, 400.61], 0.62);
  lawn([[294.07, 410.25], [298.38, 406.13], [303.38, 406.18],
    [304.58, 410.47], [303.38, 415.18], [299.28, 415.68], [295.36, 414.1]], mass, borders, garden.turf);
  planting(garden, [296.03, 411.23], [299.61, 407.65], 0.7);
  rim(far, -1);
  drain(far.at(-2), far.at(-1), 1);
  // Follow the opposite curb round to the mouth of the parking
  // aisle. The concrete walk across the drive remains flush.
  const lip = [[284.58, 414.23], ...bend([283.44, 416.8], [283.21, 417.46], [284.36, 418.4]),
    [290.34, 423.58]];
  brick.shape([[285.71, 412.87], ...lip, [304.09, 421.79], [302.04, 417.23]]);
  rim(lip, -1);
  asphalt.shape([junction, [311.54, 383.06], ...far, [282.15, 409.24]]);
  brick.shape([[313.15, 389.22], [326.34, 394.58], [321.18, 412.54],
    [304.09, 421.79], [290.8, 417.86]]);
  grass.shape([[319.46, 398.16], [326.16, 401.17], [322.41, 412.87], [315.47, 412.05]]);
  marketCrossing(avenues, path, plates, mass, refuge);
  return { plates, details: marketDetails(mass, shade, shopAprons, garden) };
}
