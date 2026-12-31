import { edgeFrame } from '../frame.js';
import { inletApron } from './BoulevardFrontage.js';
import { forkPans } from './ChurchVerges.js';
import { eastGutter } from './EastCorners.js';
import { banks, panels } from './WalkRuns.js';

// Follow the face of the curb, grass on the right. Run each bank
// continuously through its bends so only the pedestrian cuts drop.
// The short pours share mitres with the stones on both sides of a turn.
function bank(surfaces, mass, line) {
  const { borders, drains, shadows, walks } = surfaces;
  banks(mass, borders, line, 0, [1]);
  const { stations } = borders.at(-1);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const first = drains.length;
    eastGutter(surfaces, mass, shadows, drains, a(0), b(0), 1, 0);
    const inlets = drains.slice(first);
    walks.shape([a(0), b(0), b(-0.42), a(-0.42)]);
    forkPans(mass, a, b, 1, inlets);
    for (const inlet of inlets) inletApron(mass, inlet);
  }
}

// Whitaker meets Nicholson on a skew, with different tangents on
// either side. Cut back the asphalt and cast the return on one arc.
function corner({ crossingBed }, a, tip, b) {
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * tip[k] + t * t * b[k]);
  });
  const start = edgeFrame(a, tip).point(0, -0.94);
  const end = edgeFrame(b, tip).point(0, 0.94);
  crossingBed.shape([...arc, end, tip.map((v, k) => v + start[k] - a[k] + end[k] - b[k]), start]);
  return arc;
}

// Young Terrace's garden walks meet the concrete directly across
// the grass. Follow the gaps between the rows and splay the last
// flag to the oblique street walk, keeping the through files intact.
function gardenLinks({ walks, landings }, branches, a, b) {
  const street = edgeFrame(a, b);
  const dx = (b[0] - a[0]) / street.length, dz = (b[1] - a[1]) / street.length;
  const along = ([x, z]) => (x - a[0]) * dx + (z - a[1]) * dz;
  const depth = ([x, z]) => (x - a[0]) * dz - (z - a[1]) * dx;
  const ends = branches.map(([p]) => p).sort((p, q) => along(p) - along(q));
  for (let i = 0; i < ends.length; i += 2) {
    const left = ends[Math.max(0, i - 1)], right = ends[i];
    const centre = left.map((v, k) => (v + right[k]) / 2);
    const t = along(centre);
    const { length, point } = edgeFrame(centre, street.point(t, 1.2));
    // The first link continues the outer walk. Each subsequent
    // one tees into the inside edge of the transverse court path.
    const slope = i ? (depth(left) - depth(right)) / (along(right) - along(left)) : 0;
    const start = i ? 0.77 * Math.hypot(1, slope) : 0;
    const at = (u, d) => point(start + u + (1 - u / (length - start)) * slope * d, d);
    walks.ribbon([centre, point(length)], 1.54, false);
    landings.push({ at, length: length - start, width: 1.54, files: 1 });
  }
}

// The mapped east end of the diagonal zebra falls inside the lane.
// Extend the approach behind the lip on the same bearing. Cross the
// service drive on its own, with a paved turn between the two ladders.
function whitakerCrossings({ landings, crossingBed, bars, walks }, roads, path, turn) {
  const plates = [];
  const east = edgeFrame(turn, path(1304456997)[1]);
  landings.push({ crossing: 1304456997, width: 3.2,
    length: east.length - roads.get(20612226).width / 2, at: east.point });

  // Use the drive tangent where it leaves the main lane. The OSM
  // node sits on the flare, well inside the radius of the corner.
  const { pts, width } = roads.get(1276388032);
  const end = path(1304464018)[0];
  const axis = edgeFrame(turn, [end[0] + 1.54, end[1]]);
  const [x, z] = pts.at(-4), [u, v] = pts.at(-3);
  const distance = ([a, b]) => ((a - x) * (v - z) - (b - z) * (u - x)) / Math.hypot(u - x, v - z);
  const rate = distance(axis.point(1)) - distance(turn);
  const near = (-width / 2 - distance(turn)) / rate, far = near + width / rate;
  crossingBed.ribbon([axis.point(near), axis.point(far)], 3.2, false);
  bars.stripes([axis.point(near + 0.18), axis.point(far - 0.18)], 3.2, 0.54, 0.52);
  landings.push({ crossing: 1304464018, width: 3.2, length: near, at: axis.point },
    { crossing: 1304464018, width: 3.2, length: axis.length - far,
      at: (t, d) => axis.point(axis.length - t, -d) });
  walks.ribbon([turn, axis.point(axis.length)], 3.2, false);
  for (const ramp of landings) {
    const { crossing, at, length } = ramp;
    if (![1304464025, 1304456997, 1304456995, 1304464018].includes(crossing)) continue;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    ramp.files = 4;
    plates.push([...at(length - 0.96, 0), Math.atan2(u - x, v - z)]);
    if (crossing === 1304464025 || crossing === 1304464018) continue;
    const reach = crossing === 1304456997 ? 4.5 : 3;
    crossingBed.shape([at(length, -1.6), at(length, 1.6),
      at(length + reach, 1.6), at(length + reach, -1.6)]);
  }
  return plates;
}

export function nicholsonWalk(surfaces, mass, roads, path, nicholson, branches, whitaker) {
  const { downtown, grass, walks } = surfaces;
  const flags = (pts) => {
    const start = downtown.length;
    panels(downtown, pts, 2.4);
    for (const run of downtown.slice(start)) if (run.length > 5) run.promenade = true;
  };
  const south = [[8.85, -536.25], path(1304464022)[1]];
  const court = path(1304464015);
  flags(nicholson);
  flags([...south, [114.6, -551.22], ...path(1304464023).slice(1, 3)]);
  const turn = edgeFrame(path(1304456997)[2], path(1304456997)[1]).point(-3.22);
  const bend = [122.46, -533.12];
  flags([turn, bend, court[2], court[3], [133.14, -539.25]]);
  // Join the open ends of the east court to both Whitaker landings.
  if (whitaker) {
    walks.ribbon([turn, whitaker[0]], 1.54, false);
    walks.ribbon([bend, whitaker[1]], 1.45, false);
  }
  grass.shape([[6, -535.1], [95, -547.55], [119, -550.38], [108, -575], [6, -547]]);
  gardenLinks(surfaces, branches, ...south);

  // Stop short of the mouths at Salter and the community court.
  // Both curbs continue to the ramp reveals across the lane.
  bank(surfaces, mass, [[1.13, -537.44], [6.65, -534.55], [22.51, -535.58],
    [114.62, -549.25], [125.58, -549.14]]);
  bank(surfaces, mass, [
    ...corner(surfaces, [112.31, -537.58], [111.76, -541.24], [107.92, -540.67]),
    [23.31, -528.13], [5.04, -526.92], [0.42, -529.35],
  ]);
  bank(surfaces, mass, [[125.5, -541.64],
    ...corner(surfaces, [123.22, -541.66], [119.26, -541.7], [119.85, -537.78])]);
  bank(surfaces, mass, [[122.19, -474.96], [112.99, -533.3]]);
  bank(surfaces, mass, [[120.5, -533.64], [129.89, -474.2]]);
  walks.shape([[111.02, -536.74], [107.4, -539.7], [102.34, -538.51], [110.89, -534.23]]);
  return whitakerCrossings(surfaces, roads, path, turn);
}
