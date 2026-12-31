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

// The paired service lanes meet beside the east apron. Follow their
// common throat into the paved court, leaving the diagonal sidewalk
// and the quay side of the lot open at grade.
export function marketApproach(roads, { downtown, borders, white, bars, walks }, mass, kerbs, roadway, turf) {
  // Open the through-road kerb between the Granby landing and
  // the refuge. The market court below it supplies the turning lane.
  roadway.ribbon([[-77.9, 981.36], [-63.38, 980.05]], 0.62, false);

  const mouth = roads.find(r => r.id === 273673629).pts.at(-1);
  const turn = [mouth, [100.9, 986.7], [102.2, 989.8], [102.7, 993], [102.7, 1005]];
  turf.shape([[108, 979], [137, 978], [137, 1072], [102, 1072]]);
  // Carry the returns from Waterside Drive around all four corners.
  // Split both long runs at the same transverse joint on the walk.
  const left = 97.3, right = 131, north = 1027.4, south = 1031.6;
  const west = [[left, north], [left, 995], [98, 992]];
  const upper = [[107, 990], ...bend(126, 995, 5, -1), [right, north]];
  const lower = [[right, south], ...bend(126, 1064, 5, 0),
    ...bend(102.3, 1064, 5, 1), [left, south]];
  const perimeter = [...west, [100.2, 990], ...upper, ...lower];
  for (const edge of [west, upper, lower]) {
    kerbs.ribbon(edge, 0.58, false);
    banks(mass, borders, edge, 0, [1]);
  }
  const islands = [divider(997, 1025.6), divider(1033.4, 1062)];
  for (const ring of islands) {
    const loop = [...ring, ring[0]];
    banks(mass, borders, loop, 0, [-1]);
    kerbs.ribbon(loop, 0.72, false);
  }
  roadway.ribbon(turn, 5.1);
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
  bars.stripes([[left, 1029.5], [right, 1029.5]], 3.1, 0.55, 0.52);
  const link = (pts, width) => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  link([[57.7, 970.4], [58, 981.6], [58.3, 985.55]], 2.4);
  link([[78.5, 1029.5], [97.3, 1029.5]], 3.1);
  link([[131, 1029.5], [134.8, 1029.5], [134.8, 1075.5]], 3.1);
}
