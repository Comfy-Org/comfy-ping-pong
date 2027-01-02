import { crossingFrame } from '../../shared/StreetFrame.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { hallLantern, seat } from './DukeWalk.js';
import { banks, panels } from './WalkRuns.js';

// Yarmouth turns into York at the end of Belmont. The two zebras
// are skewed independently, so each curb needs its own end cuts.
export function belmontReturn({ mass, borders, paving, downtown, clay, crossingBed, landings }, street, wall, walk) {
  const [inner, outer] = landings.filter(l => l.crossing === 400602403);
  const [near, far] = landings.filter(l => l.crossing === 1492961056);
  const { point, length } = edgeFrame(street.pts[3], street.pts[4]);
  const lip = (ramp, sign, d = 0) => ramp.at(ramp.length - d, sign * (ramp.width / 2 + 0.04));
  function bank(side, start, points, end) {
    const line = [lip(start, side), ...points];
    if (end) line.push(lip(end, -side));
    banks(mass, borders, line, 0, [side], false);
    const curb = borders.at(-1);
    // Cut the full depth of each dropped stone parallel to its ramp.
    curb.stations[0] = d => lip(start, side, d);
    if (end) curb.stations[line.length - 1] = d => lip(end, -side, d);
    curb.width = 0.31;
    sidewalkCurb(mass, curb.stations, curb.width);
    paving.gutter(curb, { frameInlets: true });
    // Trim the old straight kerb to the outside of the curved stones.
    crossingBed.shape([...line, ...curb.stations.map(s => s(-0.92)).reverse()]);
    return line;
  }
  const half = street.width / 2;
  const front = bank(-1, inner, [point(-1.4, -half - 0.18), point(0, -half),
    point(length, -half), point(length + 1.56, -half - 0.08)], near);
  const opposite = bank(1, outer, [point(-3.46, half - 0.43), point(-2.12, half - 0.1),
    point(0, half), point(length, half), point(length + 0.98, half - 0.09)], far);

  // Continue the paired flags from the last panel beside the lawn.
  // Lay brick beneath the turn and out to the opposing sidewalk.
  const first = downtown.length;
  panels(downtown, walk.pts.slice(8), walk.width);
  for (const run of downtown.slice(first)) run.promenade = true;
  const turn = walk.pts.slice(8, 13);
  clay.shape([...front, near.at(near.length, near.width / 2), ...turn.slice().reverse(),
    wall[0], wall[7], inner.at(0, inner.width / 2)]);
  clay.shape([...opposite, far.at(0, 0), point(-7.92, half + 3.62), outer.at(0, 0)]);

  // Round the exposed end of the brick walk beyond the second ramp.
  // Keep the stone channel outside the through flags at the tight turn.
  const { point: at } = edgeFrame(wall[7], wall[0]);
  const corner = bank(-1, near, [at(24.5, 8.92), at(25.12, 8.08),
    at(25.68, 6.87), at(26.46, 4.46), at(26.92, 2.7), at(27.38, -1)]);
  clay.shape([...corner, ...turn]);
  const lawn = at(20.23, -2.29);
  clay.shape([wall[0], lawn, turn[0]]);
  paving.sill(lawn, at(24.52, -1.44));

  // The asphalt cuts diagonally across both final flags. Draw them
  // with the channel stones, still below the zebra paint.
  crossingBed.shape([lip(near, 1), lip(near, -1), lip(far, 1), lip(far, -1)]);
  paving.trim.landing(inner);
  paving.trim.landing(near);
}

// The two York walks end at different points on the skew crossing.
// Bring the narrower park-side flags back to the path around the lawn.
function parkApproach({ mass, clay, paving, crossingBed, landings }, { point }, half, link, wall, lawn) {
  const ramp = landings.find(l => l.crossing === 400602401);
  const depth = 2.44, lip = half + 0.31, back = half + depth;
  const park = { width: ramp.width, length: depth, at: (t, d) => point(0.34 + d, back - t) };
  // Trim the skew path ribbons to the two sills before the bars go on.
  const corner = ({ at, length, width }, sign) => at(length, sign * width / 2);
  crossingBed.shape([corner(ramp, -1), corner(ramp, 1), corner(park, -1), corner(park, 1)]);
  const turn = landings.find(l => l.crossing === 400602406);
  crossingBed.shape([corner(ramp, 1), corner(turn, -1), point(-4.32, -1.14), point(-1.14, -1.3)]);
  paving.trim.landing(park);
  for (const landing of [ramp, park]) {
    const { at, length } = landing;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    paving.plates.push([...at(length - 0.85, 0), Math.atan2(u - x, v - z)]);
  }

  // Carry the standing curb up to the Belmont ramp. On the park
  // side the mapped path shares the lip, so use flush stones there.
  const front = d => ramp.at(ramp.length - d, -ramp.width / 2);
  const verge = d => park.at(park.length - d, park.width / 2);
  const stations = [front, wall];
  sidewalkCurb(mass, stations, 0.31);
  paving.trim.curbBorder({ stations, width: 0.31 });
  paving.gutter({ stations }, { frameInlets: true });
  paving.gutter({ stations: [verge, lawn] }, { frameInlets: true });
  paving.sill(verge(0), lawn(0));
  clay.shape([front(0), wall(0), wall(5.44), point(3.08, -7.74), point(3.08, -5.3)]);

  // Draw the park flags between the back of the curb and the tree well.
  const start = verge(depth);
  const { point: along, length } = edgeFrame(start, lawn(depth));
  clay.shape([verge(0), lawn(0), lawn(depth), start]);
  paving.trim.landing({ width: back - lip, length, at: (t, d) => along(t, d - (back - lip) / 2) });

  // Project each joint of the diagonal path onto the lawn edge of
  // the flags. The opposite end butts against the park's curved walk.
  const { point: across } = edgeFrame(link.pts[0], link.pts.at(-1));
  const [x, z] = start, [u, v] = along(1);
  const gap = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
  const rate = gap(across(0)) - gap(across(1));
  const reach = d => gap(across(0, d)) / rate;
  const span = reach(0) - 1.1;
  const at = (t, d) => across(1.1 + (reach(d) - 1.1) * t / span, d);
  // The mapped ribbon bows slightly between the two ends. Keep
  // both bends under the brick and lap the backing under the sill.
  const side = link.width / 2 + 0.16;
  clay.shape([at(0, side), at(span + 0.42, side), at(span + 0.42, -side), at(0, -side)]);
  paving.trim.landing({ at, length: span, width: 2.4 });
}

// West York at Belmont. The drives both come in from the tree side.
// The opposite bank runs unbroken up to the Yarmouth zebra.
export function yorkWalk(surfaces, york, park, garage, paths, workshop, wing) {
  const { mass, borders, paving, grass, clay, tables, crossingBed, landings, gardens } = surfaces;
  const walk = paths.get(400602402), link = paths.get(400602392);
  const [, , a, b, c, end] = york.pts;
  const { point, length: block } = edgeFrame(a, b);
  const half = york.width / 2;
  // On the two lawns, keep the gutter continuous but wait for the
  // entrance paths before placing the raised granite and its header.
  function bank(line, side, split = false) {
    const runs = split ? [] : borders;
    banks(mass, runs, line, york.width, [side], !split);
    const curb = runs.at(-1);
    paving.gutter(curb, { frameInlets: true });
    return curb.stations;
  }
  const start = [-474.5, 100.28];
  const wall = bank([start, a, b, c, end], -1);
  const parkBank = bank([start, [-495.99, 110.96]], 1);
  parkApproach(surfaces, edgeFrame(york.pts[1], a), half, link, wall[0], parkBank[0]);
  const middle = bank([[-503.39, 114.64], [-528.57, 127.17]], 1, true);
  const west = bank([[-536.01, 130.84], c, end], 1, true);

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

  // Opposite Belmont the workshop door is set to one side of its
  // display. Splay both paths past the tree wells and fit the
  // landings between the mapped sidewalk and the channel.
  function verge(stations, path, gate, toe, limit, seats) {
    const [first, next] = stations;
    const { pts, width } = paths.get(path);
    const walk = edgeFrame(...pts.slice(-2));
    const top = d => cut(walk.point(0, width / 2), walk.point(walk.length, width / 2), gate + d);
    const foot = d => cut(first(0), next(0), toe + d);
    const length = edgeFrame(top(0), foot(0)).length;
    const at = (t, d) => {
      const from = top(d), to = foot(d);
      return from.map((v, i) => v + (to[i] - v) * t / length);
    };
    paving.trim.landing({ at, length, width: 2.48 });

    // The two cuts continue the sloping edges of the flags across
    // both the granite and the brick course behind it.
    const side = d => [foot(d), top(d)];
    const lip = d => h => h === 0 ? foot(d) : crossingFrame(side(d), [first(h), next(h)])(0);
    for (const run of [[first, lip(-1.24)], [lip(1.24), ...stations.slice(1)]]) {
      sidewalkCurb(mass, run, 0.31);
      borders.push({ stations: run, width: 0.31 });
    }

    const start = along(first(0));
    const lawn = stations.map(at => at(0));
    lawn[lawn.length - 1] = cut(lawn.at(-2), lawn.at(-1), limit);
    grass.shape([...lawn, point(limit, 8.32), point(start, 8.32)]);
    clay.shape([point(start, 8.32), point(limit, 8.32), point(limit, 14.6), point(start, 14.6)]);
    const join = d => h => crossingFrame(side(d), [point(start, 8.32 + h), point(limit, 8.32 + h)])(0);

    // Turn the brick header around the recessed bench pads. Leave
    // the full width of the promenade clear in front of each seat.
    for (const [l, r, x] of [
      [h => point(start, 8.32 + h), join(-1.24), seats[0]],
      [join(1.24), h => point(limit, 8.32 + h), seats[1]],
    ]) {
      const pad = x == null ? [] : [
        point(x - 2.42, 8.32), point(x - 2.42, 6.74), point(x - 1.98, 6.3),
        point(x + 1.98, 6.3), point(x + 2.42, 6.74), point(x + 2.42, 8.32),
      ];
      if (pad.length) {
        clay.shape(pad);
        seat(mass, (t, d) => point(x - 0.38 - t, 7.17 - d), 0, 0);
        const base = (t, d) => point(x + 1.21 + t, 7.17 + d);
        paving.trim.landing({ at: base, length: 0.68, width: 0.68, files: 1 });
        hallLantern(mass, base(0.34, 0));
      }
      const border = [];
      banks(mass, border, [l(0), ...pad, r(0)], 0, [1], false);
      const rim = border[0].stations;
      rim[0] = l;
      rim[rim.length - 1] = r;
      paving.trim.curbBorder(border[0]);
    }
  }
  const shopDoor = edgeFrame(workshop[0], workshop[1]).point(1.52, 1.89);
  const front = edgeFrame(wing[0], wing[1]);
  verge(middle, 400602398, along(shopDoor), 14.12, along(middle[1](0)), [10.65, 23.44]);
  verge(west, 400602397, along(front.point(front.length / 2)), 48.92, 78.9, [null, 58.24]);
  for (const [l, r] of [[42.26, 46.74], [65.07, 72.85]]) gardens.bed(point(l, 7.42), point(r, 7.42));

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
