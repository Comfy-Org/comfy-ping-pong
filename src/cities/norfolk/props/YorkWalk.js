import { edgeFrame } from '../landmarks/Frontage.js';
import { banks } from './WalkRuns.js';

// West York at Belmont. The drives both come in from the tree side.
// The opposite bank runs unbroken up to the Yarmouth zebra.
export function yorkWalk({ mass, borders, paving, grass, clay, tables, crossingBed, landings }, york, park, garage, walk) {
  const [, , a, b, c, end] = york.pts;
  const { point, length: block } = edgeFrame(a, b);
  const half = york.width / 2;
  function bank(line, side) {
    banks(mass, borders, line, york.width, [side]);
    const curb = borders.at(-1);
    paving.gutter(curb, { frameInlets: true });
    return curb.stations;
  }
  const start = [-474.5, 100.28];
  const wall = bank([start, a, b, c, end], -1);
  const parkBank = bank([start, [-495.99, 110.96]], 1);
  const middle = bank([[-503.39, 114.64], [-528.57, 127.17]], 1);
  const west = bank([[-536.01, 130.84], c, end], 1);

  // Carry herringbone between the standing granite and the mapped
  // flags. The clay runs under the flags where the walk changes angle.
  for (let i = 1; i < wall.length; i++) {
    const l = wall[i - 1], r = wall[i];
    clay.shape([l(0), r(0), r(5.44), l(5.44)]);
  }

  // Cut the granite dividers between the two different alignments.
  // Project the walk edge onto the curb at each joint.
  const along = ([x, z]) => ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / block;
  function cut(l, r, t) {
    const fraction = (t - along(l)) / (along(r) - along(l));
    return l.map((v, k) => v + fraction * (r[k] - v));
  }
  const flags = walk.pts.slice(1).map((p, i) => edgeFrame(walk.pts[i], p));
  for (let i = -3; i <= 5; i++) {
    const t = 14 + i * 10.6;
    const run = flags[t < along(walk.pts[1]) ? 0 : 1];
    const side = walk.width / 2;
    const j = t < 0 ? 0 : t < block ? 1 : 2;
    paving.sill(cut(run.point(0, side), run.point(run.length, side), t),
      cut(wall[j](0.53), wall[j + 1](0.53), t));
  }

  // Sweep the paired stone courses around each drive and stop the
  // standing curb before the crossing. The park drive meets York on
  // a skew, so take each tangent from the drive's own centre line.
  function mouth(drive, left, right) {
    const { point: lane } = edgeFrame(drive.pts.at(-1), drive.pts.at(-3));
    for (const [sign, station] of [[-1, left], [1, right]]) {
      const at = (t, d = 0) => lane(t, -sign * (drive.width / 2 + d));
      const arc = paving.returnGutter(station(0), at(half), at(4.02));
      banks(mass, borders, [...arc, at(9.62)], 0, [-sign]);
      paving.gutter({ stations: borders.at(-1).stations.slice(-2) });
      crossingBed.shape([...arc, lane(4.02), lane(1.9)]);
      clay.shape([...arc, at(10.98), at(11.24, 1.76), at(4.46, 1.76), station(0.52)]);
    }
  }
  mouth(park, parkBank.at(-1), middle[0]);
  mouth(garage, middle.at(-1), west[0]);

  // Close the narrow margin at the park without covering its path.
  clay.shape([parkBank[0](0), parkBank[1](0), point(-3.45, 11.9), point(-8.42, 11.9),
    point(-8.42, 4.65), parkBank[0](2.15)]);
  clay.shape([point(-7.72, 10.56), point(-2.23, 10.56), point(-2.09, 14.61), point(-7.72, 14.61)]);

  // The broad verge is interrupted by two short paths to the curb.
  // Splay the Belmont path away from the tree beside the front door.
  for (const [l, r, gate, toe, foot] of [
    [4.05, 32.18, 15.54, 15.54, 3.03],
    [40.47, 78.9, 50.76, 48.92, 2.94],
  ]) {
    grass.shape([point(l, 2.24), point(r, 2.24), point(r, 10.96), point(l, 10.96)]);
    clay.shape([point(l, 8.32), point(r, 8.32), point(r, 14.6), point(l, 14.6)]);
    const length = 10.98 - foot;
    const at = (t, d) => point(gate + (toe - gate) * t / length + d, 10.98 - t);
    paving.trim.landing({ at, length, width: 2.48 });
    const joint = gate + (toe - gate) * (10.98 - 8.32) / length;
    for (const [from, to] of [[l, joint - 1.24], [joint + 1.24, r]]) {
      paving.trim.curbBorder({ width: 0, stations: [from, to].map(t => d => point(t, 8.32 + d)) });
    }
  }

  // Turn into the Yarmouth crossing on the outer radius. Take the
  // ends from the ramp itself so the concrete and zebra stay clear.
  const [inner, outer] = landings.filter(l => l.crossing === 400602403);
  const lip = outer.at(outer.length, -outer.width / 2);
  const turn = [west.at(-1)(0), point(82.48, 1.82), point(84.98, 1.24),
    point(86.72, 0.54), point(87.84, -0.14), lip];
  banks(mass, borders, turn, 0, [1]);
  paving.gutter(borders.at(-1));

  // Continue the hall walk to the ramp across the wider brick apron.
  const landing = outer.at(0, -outer.width / 2);
  const far = point(94.73, 0.58);
  clay.shape([point(78.9, 2.11), ...turn, landing, far, point(94.73, 12.58), point(78.9, 12.58)]);
  paving.trim.landing({ width: 2.4, length: 11.2, at(t, d) {
    const start = point(91.52 + d, 11.25);
    const finish = cut(landing, far, 91.52 + d);
    return start.map((v, i) => v + (finish[i] - v) * t / 11.2);
  } });
  paving.sill(point(78.9, 8.32), point(78.9, 2.72));
  const tip = inner.at(inner.length - 0.62, inner.width / 2);
  tables.shape([wall.at(-1)(0), tip, inner.at(0, inner.width / 2), wall.at(-1)(1.78)]);
  paving.gutter({ stations: [wall.at(-1), d => inner.at(inner.length - 0.62 - d, inner.width / 2)] });
}
