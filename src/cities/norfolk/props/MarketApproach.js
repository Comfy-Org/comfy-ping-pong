import { FRONTAGE } from '../materials.js';
import { banks, panels } from './WalkRuns.js';

// Quarter circles shared by the asphalt cut, granite and planting.
// A tangent straight joins each pair, with no overlap at the seams.
function bend(x, z, radius, first) {
  return Array.from({ length: 9 }, (_, i) => {
    const a = (first + i / 8) * Math.PI / 2;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

// Flare both ends of the divider to protect the end spaces. Pull the
// shorter noses back from the stripes so even the kerb bevel stays
// outside the full width of the east gallery crossing.
function divider(start, end) {
  const centre = 113.16, half = 1.04, radius = 1.52;
  const tip = (z, sign) => Array.from({ length: 15 }, (_, j) => {
    const a = Math.PI * j / 14;
    return [centre + sign * radius * Math.cos(a), z + sign * radius * Math.sin(a)];
  });
  const neck = (z, side, direction) => [0.5, 1.1, 1.7, 2.2].map(d => {
    const t = d / 2.2;
    return [centre + side * (radius - (radius - half) * t * t * (3 - 2 * t)), z + direction * d];
  });
  return [...tip(start, -1), ...neck(start, 1, 1), ...neck(end, 1, -1).reverse(),
    ...tip(end, 1), ...neck(end, -1, -1), ...neck(start, -1, 1).reverse()];
}

// Follow the same mitres as the kerb around the service entrance.
// Let the concrete dish disappear into the asphalt at the two
// lowered ends of the pedestrian crossing.
function courtGutter(mass, stations, crossing) {
  const pan = stations.map(at => {
    const taper = Math.max(0.09, Math.min(1, Math.abs(at(0)[1] - crossing) / 2.4));
    return d => at(-d * taper);
  });
  for (let j = 1; j < pan.length; j++) {
    const a = pan[j - 1], b = pan[j];
    const strip = (l, r) => [a(l), b(l), b(r), a(r)];
    const bed = strip(0, 0.28);
    mass.loft(bed, bed, 0, 0.009, FRONTAGE.roofs[1], { cap: true });
    mass.loft(strip(0, 0.17), strip(0, 0.035), 0.009, 0.037, FRONTAGE.cornice, { cap: true });
  }
}

// The paired service lanes meet beside the east apron. Follow their
// common throat into the paved court, leaving the diagonal sidewalk
// and the quay side of the lot open at grade.
export function marketApproach(roads, { downtown, borders, white, yellow, bars, walks }, mass, kerbs, roadway, turf) {
  // Open the through-road kerb between the Granby landing and
  // the refuge. The market court below it supplies the turning lane.
  roadway.ribbon([[-77.9, 981.36], [-63.38, 980.05]], 0.62, false);

  const mouth = roads.find(r => r.id === 273673629).pts.at(-1);
  // The paired approach from Waterside Drive already fills the
  // throat as far as the dogleg. Ease the west wall onto the long
  // tangent, keeping the last surveyed lane width through the turn.
  const flare = Array.from({ length: 9 }, (_, j) => {
    const t = 1 - j / 8;
    return [98 - 0.7 * t * t * (3 - 2 * t), 992 + 7 * t];
  });
  // Pull the ends of the outside parking row in to the aisle.
  // Two reverse curves keep the landing tangent to the zebra and
  // leave the last marked space whole on both sides of the walk.
  const left = 97.3, right = 131, landing = 126.1, north = 1027.4, south = 1031.6;
  const west = [[left, north], [left, north - 2.4], ...flare];
  const shoulder = north - 1.5;
  const reflect = points => points.map(([x, z]) => [x, north + south - z]).reverse();
  const outer = bend(right - 0.95, shoulder - 0.95, 0.95, 0);
  const inner = [outer.at(-1), ...bend(landing + 1, shoulder + 1, 1, 2).reverse(), [landing, north]];
  const nose = [...outer, ...inner.slice(1)];
  const entry = [[107, 990], ...bend(126, 995, 5, -1)];
  // The waterside return opens into the wider gallery walk on the
  // west. Keep the asphalt, gutter and outer verge concentric through
  // both turns, with a straight section behind the end parking row.
  const quayEdge = offset => [
    ...bend(right - 6, 1063, 6 + offset, 0),
    ...bend(left + 7.2, 1061.8, 7.2 + offset, 1),
  ];
  const quay = quayEdge(0);
  const upper = [...entry, ...nose];
  const lower = [...reflect(nose), ...quay, [left, south + 2.4], [left, south]];

  // Return the planting around the quay in a continuous strip.
  // Cut both lawns at the landing instead of painting across the walk.
  const lawn = [[108.64, 989.69], [107.6, 989.38], [106.46, 988.65], [105.56, 987.42],
    [104.51, 984.16], [104.41, 982.75], [104.8, 981.35], [105.72, 980.13],
    [114.6, 974.17], [116.42, 973.39], [118.08, 973.15],
    ...bend(128.66, 976.42, 4.04, -1), [132.7, shoulder]];
  const verge = [[132.7, south + 1.5], ...quayEdge(1.7)];
  turf.shape([...lawn, ...outer.slice().reverse(), ...entry.slice().reverse()]);
  turf.shape([...verge, ...quay.slice().reverse(), ...reflect(outer).reverse()]);
  for (const line of [lawn, verge]) banks(mass, borders, line, 0, [-1]);
  walks.shape([...inner, ...reflect(inner), verge[0], lawn.at(-1)]);
  const perimeter = [...west, [100.2, 990], ...upper, ...lower];
  for (const edge of [west, upper, lower]) {
    kerbs.ribbon(edge, 0.58, false);
    banks(mass, borders, edge, 0, [1]);
    courtGutter(mass, borders.at(-1).stations, edge === lower ? south : north);
  }
  const islands = [divider(997, 1025.6), divider(1033.4, 1062)];
  for (const ring of islands) {
    turf.shape(ring);
    const loop = [...ring, ring[0]];
    banks(mass, borders, loop, 0, [-1]);
    kerbs.ribbon(loop, 0.72, false);
  }
  // A single paint line separates the two turning movements.
  // Start below the fork and arc into the west aisle, ending
  // before the first bank of stalls.
  const split = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12, u = 1 - t;
    return [mouth[0] * u ** 3 + 3 * t * u * (100.86 * u + 101.92 * t) + 101.92 * t ** 3,
      mouth[1] + t * (997.2 - mouth[1])];
  });
  yellow.ribbon(split, 0.122, false);
  roadway.shape(perimeter, islands);
  // The old eastern aisle was narrower than the stalls flanking it.
  // Leave a clear turning lane and a full cross aisle at either end.
  for (const start of [999.2, 1034.6]) {
    for (const [l, r] of [[106.74, 111.74], [114.58, 119.58], [125.66, 130.66]]) {
      for (let i = 0; i <= 10; i++) {
        const z = start + i * 2.52;
        white.ribbon([[l, z], [r, z]], 0.105, false);
      }
    }
  }
  bars.stripes([[left, 1029.5], [landing, 1029.5]], 3.1, 0.55, 0.52);
  const link = (pts, width) => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  link([[57.7, 970.4], [58, 981.6], [58.3, 985.55]], 2.4);
  // Turn the two service crossing tails into the market walk
  // and the riverside aisle. No curb or bay paint spans either join.
  link([[76, 979.12], [74.24, 980.22], [73.54, 981.57], [73.48, 986.82]], 3.2);
  link([[133.5, 968.99], [134.8, 970.1], [134.8, 1029.5]], 2.6);
  link([[78.5, 1029.5], [97.3, 1029.5]], 3.1);
  link([[landing, 1029.5], [134.8, 1029.5], [134.8, 1075.5]], 3.1);
  // Wrap the end of the service court with one flush stone apron.
  // Clip the west end into the market path and the east into the last
  // approach slab. The through promenade keeps its full width.
  const inside = quayEdge(2.04), outside = quayEdge(4.56);
  walks.shape([...inside, ...outside.slice().reverse()]);
  walks.shape([inside.at(-1), outside.at(-1), [92.8, 1058.4], [94.72, 1059.46]]);
  walks.shape([inside[0], outside[0], [134.8, 1060.2], [133.16, 1061.18]]);
  // Carry the straight joints across the tangent, then fan the
  // others out from the two centres of curvature.
  for (let i = 1; i < inside.length; i++) {
    const a = inside[i - 1], b = inside[i], c = outside[i - 1], d = outside[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cuts = Math.max(1, Math.round(length / 1.9));
    const across = (p, q, t) => p.map((x, j) => x + (q[j] - x) * t);
    for (let j = 0; j < cuts; j++) {
      const t = j / cuts, end = t + 0.019 / length;
      const seam = [across(a, b, t), across(a, b, end), across(c, d, end), across(c, d, t)];
      mass.loft(seam, seam, 0, 0.008, FRONTAGE.roofs[1], { cap: true });
    }
  }
}
