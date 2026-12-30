import { IcosahedronGeometry } from 'three';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { FRONTAGE } from '../materials.js';
import { forkPans, gutterPans } from './ChurchVerges.js';
import { inletApron } from './BoulevardFrontage.js';
import { curbReturn, eastGutter, serviceApron } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// The drive off Lincoln bends immediately behind the scored footway.
// Keep the walk level and carry the outside curb round the same centre
// as the asphalt, from the diagonal mouth to the long apartment wing.
export function tulipDrive(avenues, mass, shrubs, shadows, drive, start, end) {
  const { grass, brick, borders, crossingBed } = avenues;
  const [a, b, c] = drive.pts;
  const lane = edgeFrame(b, c), mouth = edgeFrame(a, b);
  const at = lane.point, half = drive.width / 2;
  serviceApron(avenues, drive, start, end, b);
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]);
  const arc = Array.from({ length: 9 }, (_, i) => {
    const theta = angle * (1 - i / 8);
    return at(half * Math.sin(theta), half * Math.cos(theta));
  });
  const turn = [at(-5.64, -3.59), at(-5.02, -3.34), at(-4.47, -2.89),
    mouth.point(mouth.length - 3.48, half), ...arc];
  // Carry the pan around both flares and the tight inside radius.
  // Share the curb's radial joints so the wedge pours meet the straight run.
  const bank = (points, side) => {
    banks(mass, borders, points, 0, [side]);
    const { stations } = borders.at(-1);
    for (let i = 1; i < stations.length; i++) {
      forkPans(mass, stations[i - 1], stations[i], side, []);
    }
  };
  const tail = side => Array.from({ length: 6 }, (_, i) => {
    const theta = i * Math.PI / 10;
    return at(30 + 1.35 * Math.sin(theta), side * (half + 1.35 * (1 - Math.cos(theta))));
  });
  const outside = [...turn, ...tail(1)];
  bank(outside, 1);

  // Round the lawn into the corner behind the sidewalk. The narrow
  // opposite verge widens as Lincoln curves away from the service lane.
  grass.shape([...outside, at(31.35, 6.21), at(30.6, 6.96), at(-19.8, 6.96), at(-20.58, 6.18),
    at(-20.58, -3.84), at(-19.93, -4.49), at(-16.22, -5.37), at(-6.34, -3.69)]);
  const inside = [at(2.39, -3.57), at(2.68, -3.28), at(3.08, -3.08),
    at(3.52, -half), ...tail(-1)];
  bank(inside, -1);
  // Close the skew mouth against the back of the scored walk. The
  // rectangular lane alone leaves brick teeth beside both dropped tips.
  const walk = edgeFrame(start, end);
  crossingBed.shape([walk.point(0, 1.2), ...turn, b, at(3.52, 0),
    ...inside.slice(0, 4).reverse(), walk.point(walk.length, 1.2)]);
  grass.shape([...inside, at(31.35, -6.15), at(30.7, -6.8), at(22.05, -5.38),
    at(12.05, -4.02), at(2.65, -3.78)]);
  brick.shape([at(-21.68, -6.85), at(-6, -4.09), at(2.26, -4.09),
    at(12, -4.35), at(32, -7.32), at(32, 7.72), at(-21.68, 7.72)]);

  // Low planting follows the two wider shoulders, outside the
  // sight line from the drive and the pedestrian strip at its mouth.
  for (const [from, to, count] of [
    [[-17.9, -3.83], [-9.1, -2.43], 11],
    [[-5.6, 1.12], [-3.92, 3.56], 5],
    [[-2.36, 4.65], [4.76, 4.65], 9],
    [[13.3, 4.65], [21.63, 4.65], 10],
    [[21.5, -4.14], [28.5, -4.67], 9],
  ]) {
    const row = edgeFrame(at(...from), at(...to));
    for (let i = 0; i < count; i++) {
      const [x, z] = row.point(row.length * i / (count - 1), 0.12 * Math.sin(2.1 * i));
      const h = 0.36 + 0.084 * Math.sin(x + z);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.55, h, 0.5), x, STREET + h * 0.63, z, i);
      shadows.disc(x, STREET, z, 0.39, 0.81, 0.62);
    }
  }
}

// The gutter changes bearing twice on the last approach to Lincoln.
// Use the mitred curb faces for the ends of the pours and trim the old
// sidewalk ribbon back to the same line, short of the crossing.
export function olneyGutter(avenues, mass, shadows, drains, stations) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    avenues.crossingBed.shape([a(0), b(0), b(-1.12), a(-1.12)]);
    const bank = [a(0), b(0)], inlets = [];
    eastGutter(avenues, mass, shadows, inlets, ...bank, -1, 0);
    gutterPans(mass, bank, -1, 0, inlets);
    for (const [x, z, turn] of inlets) inletApron(mass, [x, z, turn + Math.PI]);
    drains.push(...inlets);
  }
}

// On the terrace corner the two straight walks meet behind a rounded
// curb. Fan the flags from the brick border to the mitre in the walk.
// The ends of the back edge are the intersections with the ramp sides.
function terraceCorner(mass, { stations, width }) {
  const joint = [419.76, -418.58];
  const olney = edgeFrame([417.01, -419.85], joint);
  const lincoln = edgeFrame(joint, [421.96, -415.57]);
  const half = (stations.length - 1) / 2;
  const back = i => i <= half ? olney.point(olney.length * i / half)
    : lincoln.point(lincoln.length * (i - half) / half);

  // Each joint runs through the curb into the gutter. Inset the four
  // edges along their own directions so the cut stones stay trapezoidal.
  const pour = (a, b, c, d, top, tone) => {
    const corner = (p, q, r, gap) => {
      const u = edgeFrame(p, q).point(gap), v = edgeFrame(p, r).point(gap);
      return [u[0] + v[0] - p[0], u[1] + v[1] - p[1]];
    };
    const ring = gap => [corner(a, b, d, gap), corner(b, c, a, gap),
      corner(c, d, b, gap), corner(d, a, c, gap)];
    mass.loft(ring(0.006), ring(0.016), 0, top, tone, { cap: true });
  };
  const border = width + 0.22;
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    pour(a(-0.42), b(-0.42), b(0), a(0), 0.016, FRONTAGE.roofs[2]);
    pour(a(border), b(border), back(i), back(i - 1), 0.012, FRONTAGE.precast);
  }
}

// Lincoln crosses Olney obliquely. Cut the ends of each ladder
// parallel to the gutters, with the skew taken up by the bars.
export function olneyCorners(avenues, mass, plates) {
  const { eastPaint, bars, crossingBed, brick } = avenues;
  const fitted = [], ids = new Set();
  // The inside edge runs into a curved return on each bank.
  function crossing(id, [dx, dz], near, far, inside, { shift = 0, splay = 0 } = {}) {
    ids.add(id);
    const spans = eastPaint.filter(p => p.id === id);
    const { width } = spans[0], half = width / 2;
    const cut = (lip, side, length, offset) => {
      const { point } = edgeFrame(lip, [lip[0] + side * dx, lip[1] + side * dz]);
      // The eastern walk stands back from Lincoln. Let both aprons
      // lean towards it, keeping the sill square to the gutter.
      const at = (t, d) => point(t - length, d + offset + side * splay * (t - length));
      fitted.push({ crossing: id, at, length, width });
      plates.push([...at(length - 1.12, 0), Math.atan2(side * dx, side * dz)]);
      return d => at(length, d);
    };
    const a = cut(spans[0].run[0], 1, near, 0);
    const b = cut(spans.at(-1).run[1], -1, far, shift);
    const { length } = edgeFrame(a(0), b(0));
    const across = (t, d) => {
      const [x, z] = a(d), [u, v] = b(-d);
      return [x + (u - x) * t / length, z + (v - z) * t / length];
    };
    // The old angled ends project past the paint on alternate sides.
    // Trim back to the sill line all the way to the return stones.
    const trim = half + 1.18;
    crossingBed.shape([a(trim), b(-trim), b(trim), a(-trim)]);
    const n = Math.round(length / 1.15), pitch = length / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * pitch;
      bars.shape([across(t - 0.27, half), across(t + 0.27, half),
        across(t + 0.27, -half), across(t - 0.27, -half)]);
    }
    return [a(inside * half), b(-inside * half)];
  }

  // The short diagonal at the works used to finish inside the
  // neighbouring ramp. Slide each seat along its own kerb there.
  const [nw, sw] = crossing(1304480170, [0.05, -1], 2.22, 4.93, -1);
  const [ws, es] = crossing(1304480171, [1, -0.184], 3.89, 2.65, -1, { shift: -0.52 });
  const [ne, se] = crossing(1304480172, [0.25, -1], 4.63, 2.16, 1, { shift: 0.48, splay: 0.36 });
  const [wn, en] = crossing(1304480173, [1, -0.18], 2.6, 3.1, 1);

  // Replace only the generic cuts for these four crossings.
  avenues.landings = avenues.landings.filter(r => !ids.has(r.crossing)).concat(fitted);
  avenues.eastRamps = avenues.eastRamps.filter(r => !ids.has(r.id));
  avenues.eastPaint = eastPaint.filter(r => !ids.has(r.id));

  const turn = (a, tip, b) => curbReturn(avenues, mass, a, tip, b);
  turn(nw, [422.29, -420.74], wn);
  terraceCorner(mass, avenues.borders.at(-1));
  turn(ws, [420.91, -428.24], sw);
  turn(se, [428.94, -426.53], es);
  turn(en, [430.25, -418.38], ne);
  brick.shape([[411, -421.2], [422.41, -420.68], [424, -412.46],
    [420.1, -411.84], [417.52, -416.7], [411, -418.68]]);
  brick.shape([[409, -428.85], [420.86, -428.22], [419.25, -437.54],
    [414.1, -437.5], [408.34, -432.67]]);
  brick.shape([[427.42, -434.72], [428.96, -426.56], [438.18, -424.14],
    [438.44, -427.52], [432.14, -429.83], [431.23, -435.5]]);
  brick.shape([[430.25, -418.33], [432.33, -407.7], [435.87, -408.85],
    [437.17, -411.19], [441.4, -412.17], [442, -414.69]]);
}
