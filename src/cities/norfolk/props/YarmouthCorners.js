import { edgeFrame } from '../landmarks/Frontage.js';

// The granite drops replace the curb across the walk. Use the last
// cut of each standing curb to close the channel, including the flat
// bank along the parking aisle. The brick header stays on the walk.
export function droppedCurbs({ paving, clay }, { point, distance, width }, curbs) {
  const inner = distance - width / 2, outer = distance + width / 2;
  for (const curb of curbs) {
    const [x, z] = curb(0);
    const gap = ([u, v]) => Math.hypot(x - u, z - v);
    const side = gap(point(outer, 3.75)) < gap(point(outer, -3.75)) ? 1 : -1;
    const at = (t, d) => point(t, side * (3.75 + d));
    const start = d => at(outer, d);
    const stations = [start, curb];
    paving.gutter({ stations });
    paving.trim.curbBorder({ width: 0.31, stations });
    clay.shape([at(inner, 0), start(0), curb(0), curb(2.38), at(inner, 2.38)]);
    if (side > 0) paving.sill(at(inner, 0), start(0));
    else paving.sill(start(0), at(inner, 0));
  }
}

// At Bute the west corner is shared with the skew zebra landing.
// End the setts against its side, leaving the full width of the
// concrete in place. On the east, sweep the gutter out to the curb.
export function buteCorners({ paving, clay, setts }, y, landings) {
  const { point } = edgeFrame(y[11], y[10]);
  const arc = paving.returnGutter(point(5.1, 3.75), point(3.8, 3.75), point(3.8, 5.1));
  const ramps = landings.filter(l => l.crossing === 1324742539);
  const near = ramps.find(r => r.at(0, 0)[1] > y[11][1]);
  const lip = near.at(near.length, -near.width / 2);
  setts.shape([lip, point(5.1, -3.75), ...arc, point(3.8, 3.75)]);
  paving.sill(lip, point(3.8, 3.75));
  paving.sill(lip, point(5.1, -3.75));

  // Carry the herringbone up to the two through walks. A transverse
  // stone at the west end closes the brick against the concrete strip.
  clay.shape([...arc, point(3.85, 15.51), point(7.51, 15.51), point(7.48, 6.59), point(7.22, 3.75)]);
  clay.shape([point(3.8, -5.17), point(3.77, -16.6), point(6.6, -16.6), point(6.64, -5.38)]);
  paving.sill(point(4.3, -16.6), point(5.65, -16.6));
  // Follow the shallow skew of each Bute curb to the first drain.
  for (const [start, end, offset] of [[5.1, 17.09, 3.85], [-6.78, -19.04, 3.75]]) {
    paving.gutter({ stations: [d => point(3.8 + d, start), d => point(offset + d, end)] });
  }
  for (const { at, length } of ramps) {
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    paving.plates.push([...at(length - 0.79, 0), Math.atan2(u - x, v - z)]);
  }
}
