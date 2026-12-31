// The southern approaches and the public side of the Elizabeth River.
import { waterfront } from './WaterfrontLayout.js';
import { museumQuay } from './landmarks/MuseumQuay.js';
import { parkGardens } from './landmarks/TownPointDetails.js';
import { panels } from './props/WalkRuns.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';

export function promenade({ walks, downtown, crossingBed, bars, trees }, garden) {
  const pave = (pts, width = 3) => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  // Granby and Boush to Main. Break the paving at cross streets.
  // GranbyStreet lays the brick shop walk south of College Place.
  // NorthWalks carries the Granby flags to the Brooke ramp.
  pave([[-174.79, 594.98], [-174, 661]]);
  // GranbyStreet fits the walks from City Hall past Plume to Main.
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
  // Bow east around the projecting corner of the Trade Center
  // before following its receding glass line down to the river.
  pave([[-174.29, 869.59], [-171.36, 891.6], [-170.86, 896.23],
    [-170.94, 900.22], [-172.35, 915.98], [-171.12, 948.05], [-174, 960], [-174, 964]], 3);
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
