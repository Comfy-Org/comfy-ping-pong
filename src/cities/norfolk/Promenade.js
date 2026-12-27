// The southern approaches and the public side of the Elizabeth River.
import { CORE } from './frame.js';
import { across } from './plan.js';
import { shore, waterfront } from './landmarks/WatersideWaterfront.js';
import { museumQuay } from './landmarks/MuseumQuay.js';
import { parkGardens } from './landmarks/TownPointDetails.js';
import { panels } from './props/WalkRuns.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';

// Explore and Nav share a union of rectangles. Keep only intervals
// inside the bank for the *whole* strip, including either side of any
// turn in the waterline. A row can contain both sides of a slip.
function dryRows(rects, ring, start, end, step = 1) {
  const turns = ring.flatMap(([, z]) => [z - 0.001, z + 0.001]);
  for (let minZ = start; minZ < end; minZ += step) {
    const maxZ = minZ + step;
    const lo = minZ - 0.35, hi = maxZ + 0.35;
    let runs = across(ring, lo);
    for (const z of [hi, ...turns.filter(t => t > lo && t < hi)]) {
      const spans = across(ring, z);
      runs = runs.flatMap(([a, b]) => spans.map(([c, d]) => [Math.max(a, c), Math.min(b, d)])
        .filter(([l, r]) => r - l > 0.7));
    }
    for (const [a, b] of runs) {
      const minX = a + 0.35, maxX = b - 0.35;
      const last = rects.at(-1);
      if (last.maxZ === minZ && last.minX === minX && last.maxX === maxX) last.maxZ = maxZ;
      else rects.push({ minX, maxX, minZ, maxZ });
    }
  }
}

export function waterfrontFloor() {
  const rects = [{ ...CORE }];
  // Join inside the old floor. Bypass the freight dock and breakwater,
  // keeping the museum quay, park wall and both banks of the marina.
  const join = CORE.maxZ - 2;
  dryRows(rects, [
    [-425, join], [-425, 697], ...shore.slice(5, 24),
    [-566, 809], [-550, 829], [-491, 836], ...shore.slice(37, 73),
    [140, 1089], [140, 952], [88, 901], [88, join],
  ], join + 1, 1098);

  // Follow the three legs of the boarding pier, leaving the open
  // centre water. Overlap the ends at the two elbows and quay.
  const { pts, width } = waterfront.pier;
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [a, b] = pts[i];
    const length = Math.hypot(a - x, b - z);
    const u = (a - x) / length, v = (b - z) / length;
    const corner = (t, d) => [x + u * t - v * d, z + v * t + u * d];
    const h = width / 2, overlap = 1.1;
    const ring = [corner(-overlap, h), corner(-overlap, -h), corner(length + overlap, -h), corner(length + overlap, h)];
    dryRows(rects, ring, Math.floor(Math.min(z, b)) - 2, Math.max(z, b) + 2, 0.5);
  }
  return rects;
}

export function waterfrontZone(x, z) {
  if (x < -332 && z >= 765 && z < 796) return { id: 'battleship-pier', name: 'Battleship Pier' };
  if (x < -325 && z >= 796 && z < 875) return { id: 'nauticus', name: 'Nauticus' };
  if (z > 986 && x >= -144) return { id: 'waterside', name: 'Waterside District' };
  if (z >= 875 && x < -144 && z > 995 + Math.min(0, x + 225))
    return { id: 'town-point-park', name: 'Town Point Park' };
}

export function promenade({ walks, downtown, crossingBed, bars, trees }, garden) {
  const pave = (pts, width = 3) => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  // Granby and Boush to Main. Break the paving at cross streets.
  pave([[-174, 427], [-173, 512]]);
  // NorthWalks carries the Granby flags to the Brooke ramp.
  pave([[-174.79, 594.98], [-174, 661]]);
  pave([[-174, 676], [-175, 738.1]]);
  // The narrower Granby run south of Plume follows the garage in GranbyStreet.
  pave([[-317, 427], [-317, 478], [-317, 513]]);
  // The Boush court walk and its Brooke crossing are fitted in BoushStreet.
  pave([[-310.19, 617.2], [-311, 681]]);
  pave([[-312, 700], [-317, 752], [-319, 852]]);
  // The garage and bank frontage continues this walk in GranbyStreet.
  pave([[-296, 852], [-248, 852]]);
  pave([[-317, 789], [-348, 790], [-375, 790], [-428, 790]], 4);
  pave([[-320, 852], [-321, 866]], 3.6);

  // Two divided-road crossings with flush refuges linking Main to
  // the inlet and the market apron.
  const crossing = (x, a, b, c, d, end) => {
    const at = (z, side) => [x + side, z];
    pave([at(b, 0), at(c, 0)], 4);
    pave([at(d, 0), end], 4);
    paintLadder(crossingBed, bars, at, 4, a, b);
    paintLadder(crossingBed, bars, at, 4, c, d);
  };
  pave([[-174, 869], [-171, 892], [-171, 948], [-174, 964]], 3);
  pave([[-174, 960], [-105, 955], [-80, 954]], 3.6);
  crossing(-174, 964, 972, 979, 987, [-174, 1008]);
  crossing(-80, 959, 967, 974, 982, [-81, 990]);
  pave([[-80, 953], [-80, 959]], 4);

  museumQuay(waterfront, { crossingBed, bars, trees }, garden, pave);

  // Keep the original herringbone as a generous border on both
  // sides of the scored walking strip around the full river bend.
  const { pts, width } = waterfront.esplanade;
  panels(downtown, pts, width - 3.2);
  // Wrap the stone field round the market and down the narrow passage
  // beside the cafe. Keep the clay margins within the surveyed walks.
  for (const run of [waterfront.marketWalk, waterfront.cafeWalk]) {
    panels(downtown, run.pts, run.width - 1.8);
  }

  // Frame the festival lawn, then pick up the curve of the river
  // and the smaller marina garden. Leave the lawn centre for events
  // and at least three metres between trunks and the edge of a walk.
  const shade = [
    [-430, 950], [-430, 967], [-409, 981], [-399, 991], [-385, 997], [-369, 998],
    [-350, 993], [-339, 978], [-334, 957], [-336, 946], [-409, 955], [-399, 958],
    [-361, 935], [-379, 936], [-395, 933], [-346, 926], [-331, 910], [-323, 918],
    [-314, 938], [-309, 950], [-299, 960], [-308, 980], [-316, 992], [-319, 1003],
    [-321, 1019], [-309, 1032], [-300, 1041], [-280, 1039], [-267, 1048], [-253, 1051],
    [-241, 1052], [-214, 1051], [-207, 1032], [-206, 1011], [-218, 1005], [-234, 999],
    [-250, 993], [-264, 994], [-286, 1000], [-277, 1006], [-264, 1040],
    [-130, 1020], [-118, 1021], [-102, 1022], [-92, 1022], [-125, 1035], [-102, 1036],
    [-126, 1051], [-120, 1063], [-102, 1056], [-90, 1058],
  ];
  parkGardens(waterfront, shade, garden);
  shade.forEach((at, i) => trees.push({
    id: -51000 - i, at, size: (at[0] < -150 ? 1.32 : 1) + 0.09 * (i % 4), spreading: true,
  }));
}
