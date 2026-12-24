import { sidewalkCurb } from '../PlazaApproach.js';

// Follow the retained sidewalk centrelines. These use the same slab
// batch and mitred end cuts as the adjoining downtown walks.
function panels(runs, points, width) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [a, b] = points[i];
    const length = Math.hypot(a - x, b - z);
    if (length < 1.2) continue;
    const u = (a - x) / length, v = (b - z) / length;
    const at = (t, d) => [x + t * u + d * v, z + t * v - d * u];
    runs.push({ at, length, half: width / 2, turn: Math.atan2(-v, u) });
  }
}

// A pair of banks along each uninterrupted run. Intersect the two
// offsets at a bend so the concrete and the lip share their end cuts.
function banks(mass, borders, points, width, sides = [-1, 1]) {
  const angles = points.slice(1).map(([x, z], i) => Math.atan2(z - points[i][1], x - points[i][0]));
  for (const side of sides) {
    const stations = points.map(([x, z], i) => {
      const a = angles[i - 1] ?? angles[0], b = angles[i] ?? a;
      const scale = side / (1 + Math.cos(a - b));
      const nx = (Math.sin(a) + Math.sin(b)) * scale, nz = -(Math.cos(a) + Math.cos(b)) * scale;
      return d => [x + (width / 2 + d) * nx, z + (width / 2 + d) * nz];
    });
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  }
}

export function westWalks(plan, { downtown, borders, walks, brick, grass, crossingBed }, mass) {
  const paths = new Map(plan.paths.map(p => [p.id, p]));
  const road = id => plan.roads.find(r => r.id === id);
  for (const id of [
    400602397, 400602398, 400602402, 400602385, 400602386, // York and Belmont
    1304304269, 1492961057, // short Yarmouth return at York
    400602391, 400685130, // park arc and Bute
    400685115, 400685124, // Yarmouth to the two drives
  ]) {
    const { pts, width } = paths.get(id);
    panels(downtown, pts, width);
  }

  // The last leg on the west bank of Yarmouth shares a parking
  // aisle. Keep that stretch and the three drive crossings flush.
  const park = paths.get(400602388), court = paths.get(400685126);
  const bute = paths.get(400685127);
  panels(downtown, bute.pts.slice(0, 7), bute.width);
  panels(downtown, [...park.pts.slice(0, 3), [-466, 182.75]], park.width);
  panels(downtown, [[-522.2, 255.4], ...court.pts.slice(1)], court.width);
  panels(downtown, paths.get(400685114).pts.slice(0, 2), 2.4);

  const freemason = road(20604726), yarmouth = road(20604901), mews = road(20598499);
  const f = freemason.pts, y = yarmouth.pts, m = mews.pts;
  // The ends stop short of the service roads, leaving the curb ramps
  // and the mouths of the drives at grade. Clay fills the verge between
  // the curb and the mapped walks, even where the two lines diverge.
  brick.ribbon([[-415, 272.78], ...f.slice(2, 7), [-548, 318.4]], freemason.width + 6.4, false);
  brick.ribbon([[-494.8, 417.9], ...y.slice(2, 11), [-539.8, 234.2]], yarmouth.width + 6.4, false);
  brick.ribbon(m.slice(4), mews.width + 6.4, false);
  function run(street, points, sides) {
    banks(mass, borders, points, street.width, sides);
  }
  const yorkEnd = road(20587631);
  run(yorkEnd, [yorkEnd.pts[3], yorkEnd.pts[4]]);
  run(freemason, [[-415, 272.78], f[2], f[3], [-452.5, 273.8]]);
  run(freemason, [[-460.5, 276.74], [-501.6, 296.58]]);
  run(freemason, [[-512.9, 301.83], [-529.4, 309.22]]);
  run(freemason, [[-536.4, 312.55], [-548, 318.4]]);
  run(yarmouth, [[-494.8, 417.9], y[2], [-481.41, 365.5]]);
  run(yarmouth, [[-482.2, 354.33], y[5], [-491.9, 331.4]]);
  run(yarmouth, [[-495.13, 324.67], [-504.5, 304.9]]);
  run(yarmouth, [[-510, 293.67], [-521.2, 271.41]], [-1]);
  run(yarmouth, [[-532.6, 248.65], [-539.8, 234.2]]);
  run(mews, [m[4], m[5], m[6], m[7], [-487.8, 360.09]], [1]);

  // West Freemason meets the existing concrete on both sides at Duke.
  // Keep the corner turn clear of the alley through the middle of the block.
  const north = paths.get(400685125).pts, south = paths.get(1317014266).pts;
  panels(downtown, [north[0], north[1]], 2.4);
  panels(downtown, [south[0], south[1], [-415, 279.06]], 2.4);
  panels(downtown, [south[5], south[6], [-485.4, 327.5]], 2.4);
  panels(downtown, [[-488.5, 321.65], south[0]], 2.4);
  const west = paths.get(1317014265).pts, east = paths.get(1317014268).pts;
  panels(downtown, [[-544, 325.26], west[0]], 2.4);
  // Widen the bend round the mapped road, where the straight links
  // would otherwise carry one edge of the slabs over the curb.
  panels(downtown, [west[0], [-498.45, 329.8], [-492.75, 342.45], [-489, 353.9]], 2.4);
  panels(downtown, [[-489, 366.5], west[3]], 2.4);
  panels(downtown, [[-476.1, 364.9], [-476.15, 369.8], east[2], [-415, 420.53]], 2.4);

  // The Mews has a mapped road but no longitudinal footway. Turn the
  // north walk back along the bend. The south parcel comes right up to
  // the street, so leave a narrower apron there instead of paving through it.
  const turn = [[-489, 353.9], [-502.2, 352.9], [-506, 353.04]];
  walks.ribbon(turn, 2.4);
  panels(downtown, turn, 2.4);
  // OSM footways run across the mouths. Restore the asphalt between
  // their landing panels rather than carrying concrete across the lanes.
  crossingBed.ribbon(y.slice(1, 8), yarmouth.width, false);
  crossingBed.ribbon([m[7], m[8], m[9]], mews.width, false);
  const alley = road(927005854);
  crossingBed.ribbon(alley.pts.slice(0, 3), alley.width, false);
  const lane = road(20597647);
  crossingBed.ribbon(lane.pts, lane.width, false);

  // Grass between the houses and their rear lanes. The park itself is
  // already painted from its mapped outline; fill the verge outside its arc.
  grass.shape([[-491, 122], [-458, 96], [-428, 163], [-443, 171], [-453, 125], [-470, 116]]);
  grass.shape([[-529, 234], [-490, 214], [-480, 238], [-522, 258]]);
  grass.shape([[-515, 269], [-474, 249], [-465, 267], [-504, 287]]);
  grass.shape([[-451, 246], [-416, 242], [-416, 265], [-452, 265]]);
  grass.shape([[-495, 304], [-454, 282], [-416, 282], [-416, 300], [-447, 301], [-485, 321]]);
  grass.shape([[-487, 332], [-449, 314], [-420, 311], [-420, 352], [-473, 353]]);
  grass.shape([[-470, 365], [-444, 367], [-457, 418], [-484, 416]]);
  grass.shape([[-513, 312], [-543, 328], [-528, 354], [-493, 350]]);
}
