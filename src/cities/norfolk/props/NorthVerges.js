import { edgeFrame } from '../landmarks/Frontage.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { FRONTAGE } from '../materials.js';
import { forkPans, gutterPans } from './ChurchVerges.js';
import { driveSill } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// Joint the channel to the actual curb stones. Reserve a whole stone
// at each inlet, leaving the two dropped ends of the bank free.
export function northGutter(mass, drains, stations, side) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1](0), b = stations[i](0);
    const { length, point } = edgeFrame(a, b);
    if (length < 1.2) continue;
    const count = Math.round(length / 1.55);
    const inlets = [];
    if (length > 15) {
      const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
      const n = Math.max(1, Math.round(length / 29));
      for (let j = 0; j < n; j++) {
        const bay = Math.floor((j + 0.5) * count / n);
        inlets.push([...point((bay + 0.5) * length / count, -side * 0.47), turn]);
      }
    }
    gutterPans(mass, [a, b], side, 0, inlets);
    drains.push(...inlets);
  }
}

// Both tower drives cut across the City Hall walk at a skew. Use the
// paving layer above the asphalt to keep the whole crossing flush.
// Face the street from the tower, working from east to west.
export function towerApron({ trim, crossingBed, borders, brick, gutter }, mass, drive, eastWalk, westWalk, before, after) {
  const east = eastWalk.at(0, 0), west = westWalk.at(westWalk.length, 0);
  const right = after.stations[0](0), left = before.stations.at(-1)(0);
  const { point, length } = edgeFrame(east, west);
  // The walk changes direction at both ends of the drive. Cut the
  // outside panels to the adjoining flags.
  const across = (t, d) => {
    const p = eastWalk.at(0, -d), q = westWalk.at(westWalk.length, -d);
    return p.map((v, i) => v + (q[i] - v) * t / length);
  };
  trim.landing({ at: across, length, width: 2.4 });
  driveSill({ crossingBed }, mass, east, west, right, left);
  gutterPans(mass, [right, left], 1, 0, []);

  // Project both sides of the drive into sidewalk coordinates. Round
  // the rear corners from the back of the walk onto those lines.
  const [a, b] = drive.pts.slice(-2);
  const dx = (west[0] - east[0]) / length, dz = (west[1] - east[1]) / length;
  const project = ([x, z]) => {
    const u = x - east[0], v = z - east[1];
    return [u * dx + v * dz, u * dz - v * dx];
  };
  const [t, d] = project(a), [u, v] = project(b);
  const skew = (u - t) / (v - d);
  // Leave room behind the flags for the flush granite channel.
  const back = 1.78, radius = 1.3;
  for (const side of [-1, 1]) {
    const edge = t + side * drive.width / 2 * Math.hypot(1, skew);
    const at = (depth, offset = 0) => point(edge + (depth - d) * skew + side * offset, depth);
    const lip = Array.from({ length: 7 }, (_, i) => {
      const angle = i * Math.PI / 12;
      return at(back + radius * (1 - Math.cos(angle)), radius * (1 - Math.sin(angle)));
    });
    lip.push(at(4.24));
    banks(mass, borders, lip, 0, [-side]);
    const bank = borders.at(-1);
    gutter(bank);
    // Fan the asphalt out to the rear corners of the crossing. Turn
    // the brick header back along the clipped edge of each shoulder.
    crossingBed.shape([...lip, point(length / 2, 4.24),
      across(length / 2, 1.2), across(side < 0 ? 0 : length, 1.2)]);
    const tail = bank.stations.at(-1);
    const edgeBand = [tail(1.46), at(2.15, 3.55), at(back, 3.55)];
    brick.shape([...lip, ...edgeBand]);
    banks(mass, borders, [tail(bank.width), edgeBand[0], edgeBand[1]], 0, [-side], false);
  }
}

function offset(mass, points, width, side) {
  const runs = [];
  banks(mass, runs, points, width, [side], false);
  return runs[0].stations;
}

// The drive crossing ends less than one slab from the through walk.
// Give the whole turn to the landing and cut the promenade to its side.
export function garageTurn({ landings, borders, crossingBed, grass, gutter, drains }, mass, walk, crossing, fork, deck, end) {
  const [, lane, heel] = crossing.pts;
  const { point } = edgeFrame(heel, lane);
  const half = crossing.width / 2;
  const [x, z] = point(0, half), [u, v] = point(1, half);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const across = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
  const rate = across(walk.at(1, 0)) - across(walk.at(0, 0));
  walk.length = -across(walk.at(0, 0)) / rate;
  walk.endCut = -across(walk.at(walk.length, 1)) / rate;
  const back = along(walk.at(walk.length - walk.half * walk.endCut, -walk.half));
  const length = 0.72 - back;
  const at = (t, d) => point(t + back, d);
  landings.push({ crossing: crossing.id, width: crossing.width, length, at });

  // Follow the inside offsets of the two carriageways, rounding the
  // narrow tip before they converge. Keep the curb off the ramp itself.
  const inner = offset(mass, fork.pts, fork.width, 1).slice(2).reverse().map(f => f(0));
  const outer = offset(mass, [...deck.pts.slice(0, 11), end], deck.width, -1).slice(1).map(f => f(0));
  const lip = at(length, -half - 0.34);
  const bend = [lip, [262.19, 534.85], [262.96, 535.32], ...inner];
  const nose = [[282.48, 540.77], [283.51, 541.52], [283.82, 542.32],
    [283.57, 543.13], [282.81, 543.68], [281.67, 543.81]];
  const rim = [...bend, ...nose, ...outer];
  banks(mass, borders, rim, 0, [-1]);
  // The flat gutter layer ends at the second avenue station. Cast
  // the rest in the curb batch, matching the mitres around the nose.
  const { stations } = borders.at(-1);
  const join = bend.length + nose.length + 1;
  for (let i = 1; i <= join; i++) {
    const a = stations[i - 1], b = stations[i];
    const inlets = [];
    if (i === join - 1) {
      const [x, z] = a(0), [u, v] = b(0);
      const edge = edgeFrame(a(0), b(0));
      inlets.push([...edge.point(edge.length / 4, 0.47), Math.atan2(z - v, u - x)]);
      drains.push(...inlets);
    }
    forkPans(mass, a, b, -1, inlets);
  }
  gutter({ stations: stations.slice(join) }, { frameInlets: true });
  crossingBed.shape([[257.42, 525.9], [260.13, 529.42], at(length, -half), at(length, half), [252.7, 535.08]]);
  crossingBed.shape([lane, ...fork.pts.slice(1).reverse(), ...nose.slice(0, 3).reverse(), ...bend.slice().reverse(),
    at(length, -half)]);
  // Cover the pointed end of the old brick apron beyond the radius.
  crossingBed.shape([fork.pts[1], [288.1, 540.48], [288.1, 545.52], [280, 545.52],
    ...nose.slice(2).reverse()]);
  const lawn = [[262.48, 537.56], [263.23, 536.64], [266.1, 536.59], [272.42, 537.97],
    [277.28, 539.41], [280.84, 541.03], [281.56, 541.88], [281.02, 542.43],
    [275.66, 542.13], [265.29, 541.72], [262.78, 540.8], [262.32, 539.89]];
  grass.shape(lawn);
  banks(mass, borders, [...lawn, lawn[0]], 0, [1], false);
  return stations.slice(-outer.length);
}

// Take both end cuts from the standing banks. The intermediate
// granite and gutter share the same normals through the reverse bend.
function transition(mass, crossingBed, head, tail, side) {
  const a = head.at(-1), b = tail[0];
  const from = a(0), to = b(0);
  const handle = edgeFrame(from, to).length / 3;
  const p = edgeFrame(from, head.at(-2)(0)).point(-handle);
  const q = edgeFrame(to, tail[1](0)).point(-handle);
  const arc = Array.from({ length: 5 }, (_, i) => {
    const t = (i + 1) / 6, u = 1 - t;
    return from.map((v, k) => u ** 3 * v + 3 * t * u * u * p[k] +
      3 * u * t * t * q[k] + t ** 3 * to[k]);
  });
  const curve = [from, ...arc, to];
  crossingBed.shape([...curve, b(-1.6), a(-1.6)]);
  return offset(mass, curve, 0, side).slice(1, -1);
}

// The shared recessed paving stops at z = 600. Beyond it, pour
// a whole panel in the curb batch and back it with flat concrete
// so it stays visible at grazing angles. Both use the same mitres.
export function avenueGutter(mass, walks, gutter, stations, side) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const pan = [a(0), b(0), b(-0.42), a(-0.42)];
    if (pan.some(p => Math.hypot(...p) > 620)) continue;
    if (pan.every(([, z]) => z <= 600)) {
      gutter({ stations: [a, b] }, { frameInlets: true });
    } else {
      walks.shape(pan);
      forkPans(mass, a, b, side, []);
    }
  }
}

// The garage and median curbs step apart twice as the carriageway
// widens. Ease each side onto its own tangent. Only the crossing
// and the driveway ends drop to grade.
export function avenueBank({ crossingBed, borders, walks }, mass, gutter, side, runs) {
  const bank = [];
  let previous;
  for (const [road, points] of runs) {
    const next = offset(mass, points, road.width, side);
    if (previous) bank.push(...transition(mass, crossingBed, previous, next, side));
    bank.push(...next);
    previous = next;
  }
  sidewalkCurb(mass, bank, 0.31);
  borders.push({ stations: bank, width: 0.31 });
  avenueGutter(mass, walks, gutter, bank, side);
  return bank;
}

// At the Cumberland fork the two parallel banks give way to narrower
// lanes. Ease the offsets into each other before the crossing.
export function cumberlandBank({ borders, crossingBed, drains, bend }, mass, side, start, branch, turn) {
  const head = offset(mass, [start, ...bend.pts.slice(7)], bend.width, side);
  const tail = offset(mass, turn, branch.width, side);
  const arc = transition(mass, crossingBed, head, tail, side);
  const stations = [head.at(-1), ...arc, tail[0]];
  for (let i = 1; i < stations.length; i++) {
    const start = stations[i - 1], end = stations[i];
    const pan = cut => {
      const ring = [start(-0.42 + cut), end(-0.42 + cut), end(-cut), start(-cut)];
      return side < 0 ? ring : ring.reverse();
    };
    mass.loft(pan(0.008), pan(0.016), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  }
  const run = [...head, ...arc, ...tail];
  sidewalkCurb(mass, run, 0.31);
  borders.push({ stations: run, width: 0.31 });
  // Match the short pours to the curb mitres all the way round the
  // bend. Keep the two catch basins on the straight approaches.
  for (let i = 1; i < head.length - 2; i++) {
    const inlets = [];
    if (i === 1) {
      const a = head[0](0), b = head[1](0);
      const { point, length } = edgeFrame(a, b);
      inlets.push([...point(length / 2, -side * 0.47), Math.atan2(a[1] - b[1], b[0] - a[0])]);
      drains.push(...inlets);
    }
    forkPans(mass, head[i - 1], head[i], side, inlets);
  }
  northGutter(mass, drains, head.slice(-3), side);
  northGutter(mass, drains, tail, side);
  return head[0](0);
}

// Round the narrow point between the fork and City Hall. Follow the
// two road offsets with one bank, dropping beside the ramp instead
// of cutting across the path to the garage. Use its mitres for both
// the brick header and the jointed channel outside the curb.
export function cumberlandReturn(surfaces, mass, deck, fork, drive, crossing, walk) {
  const { borders, grass, clay, gutter, crossingBed, landings } = surfaces;
  // Extend the short mapped stub to the opposite edge of the through
  // walk. The ramp head and the final flag share a square end cut.
  const width = 3.2;
  const axis = edgeFrame(crossing[1], crossing[2]);
  const sill = d => axis.point(drive.width / 2 + 0.08, -d);
  const corner = walk.length;
  const head = d => walk.at(corner - d, -walk.half);
  walk.length = corner - width / 2;
  const length = edgeFrame(head(0), sill(0)).length;
  const at = (t, d) => {
    const a = head(d), b = sill(d);
    return a.map((v, i) => v + (b[i] - v) * t / length);
  };
  landings.push({ at, length, width, crossing: 1493526850 });
  crossingBed.shape([[257.42, 529.32], [260.13, 529.42], sill(-width / 2),
    sill(width / 2), [252.7, 535.08]]);

  const stem = offset(mass, fork.pts, fork.width, 1);
  const avenue = offset(mass, [[279.92, 547.46], ...deck.pts.slice(1, 11), [156.65, 563.98]], deck.width, -1);
  const start = sill(-width / 2 - 0.21);
  const side = stem.slice(1, -1).reverse().map(at => at(0));
  const nose = [[282.36, 540.9], [282.68, 541.49], [282.69, 542.24],
    [282.32, 543.01], [281.61, 543.52], [280.94, 543.72]];
  const rim = [start, [262, 534.67], [262.81, 535.18], [263.88, 535.5], ...side, ...nose];
  const road = avenue.map(at => at(0));
  banks(mass, borders, [...rim, ...road], 0, [-1]);
  gutter(borders.at(-1), { frameInlets: true });
  crossingBed.shape([...rim, road[0], [290, 544.43], [290, 541.26], [266, 531.86], [261.52, 532.09]]);

  // Leave a brick turning space behind the landing. The lawn follows
  // the inside edge of the curve, with a flush soldier course around it.
  clay.shape([start, ...rim.slice(1, 4), [264.12, 542.81], [243, 542.99],
    [243, 538.32], [257.91, 536.48], [258.12, 533.98]]);
  const bed = [[265, 537.03], [266.07, 536.83], [271.95, 537.91], [275.62, 538.98],
    [279.57, 540.64], [279.97, 541.33], [279.44, 542.03], [266.07, 541.64], [265, 541.09]];
  grass.shape(bed);
  banks(mass, borders, [...bed, bed[0]], 0, [1], false);
}

// Low segmented collars around the existing trees in the grass strip.
// The edge of the opening stops short of the through walk.
export function cumberlandWell(mass, [x, z]) {
  const at = (i, r) => [x + r * Math.cos(i * Math.PI / 8), z + r * Math.sin(i * Math.PI / 8)];
  const bed = Array.from({ length: 16 }, (_, i) => at(i, 0.86));
  mass.block(bed, { top: 0.018, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  for (let i = 0; i < 16; i++) {
    const rim = d => [at(i + d, 1.01 - d), at(i + 1 - d, 1.01 - d),
      at(i + 1 - d, 0.84 + d), at(i + d, 0.84 + d)];
    mass.loft(rim(0.007), rim(0.023), 0, 0.039, FRONTAGE.lintel, { cap: true });
  }
}

// The Tazewell arcade leaves a strip of brick between the flags and
// the curb. Continue each fourth joint across the narrowing strip.
export function arcadeBand(clay, trim, walk, bank) {
  const edge = edgeFrame(bank.stations[1](0), bank.stations[2](0));
  const [a, b] = edge.point(0), [u, v] = edge.point(1);
  const curb = ([x, z]) => edge.point((x - a) * (u - a) + (z - b) * (v - b), 0.53);
  // Keep the first two flags clear at the crossing.
  for (const [index, { at, length, half }] of walk.entries()) {
    const count = Math.round(length / 2.1);
    const inner = t => at(t * length / count, -half);
    const first = inner(index === 0 ? 2 : 0), last = inner(count);
    clay.shape([first, last, curb(last), curb(first)]);
    for (let i = 4; i < count - 1; i += 4) {
      const p = inner(i);
      const joint = edgeFrame(p, curb(p));
      // Match the width and the diamond keys on the adjoining flag.
      // The transverse axis points from the curb back to the walk.
      const vertex = (t, d, u, v, tone, y) => {
        const [x, z] = joint.point(joint.length / 2 - d, t);
        return [x, y, z, u, v, tone];
      };
      trim.keyedJoint(vertex, 0, joint.length / 2);
    }
  }
}
