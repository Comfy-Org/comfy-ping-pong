import { edgeFrame } from '../landmarks/Frontage.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { FRONTAGE } from '../materials.js';
import { gutterPans } from './ChurchVerges.js';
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
export function towerApron({ trim, crossingBed, borders, brick }, mass, drive, east, west, before, after) {
  const right = after.stations[0](0), left = before.stations.at(-1)(0);
  const { point, length } = edgeFrame(east, west);
  trim.landing({ at: point, length, width: 2.4 });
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
  // Allow for the angled joint where the through walk meets the apron.
  const back = 1.32, radius = 1.3;
  for (const side of [-1, 1]) {
    const edge = t + side * drive.width / 2 * Math.hypot(1, skew);
    const at = (depth, offset = 0) => point(edge + (depth - d) * skew + side * offset, depth);
    const lip = Array.from({ length: 7 }, (_, i) => {
      const angle = i * Math.PI / 12;
      return at(back + radius * (1 - Math.cos(angle)), radius * (1 - Math.sin(angle)));
    });
    lip.push(at(4.24));
    banks(mass, borders, lip, 0, [-side]);
    crossingBed.shape([...lip, point(length / 2, 4.24), point(length / 2, back)]);
    const edgeBand = [at(4.24, 1.46), at(3.22, 2.24), at(back, 2.24)];
    brick.shape([...lip, ...edgeBand]);
  }
}

function offset(mass, points, width, side) {
  const runs = [];
  banks(mass, runs, points, width, [side], false);
  return runs[0].stations;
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
  const stations = [a, ...offset(mass, curve, 0, side).slice(1, -1), b];
  for (let i = 1; i < stations.length; i++) {
    const start = stations[i - 1], end = stations[i];
    const pan = cut => {
      const ring = [start(-0.42 + cut), end(-0.42 + cut), end(-cut), start(-cut)];
      return side < 0 ? ring : ring.reverse();
    };
    mass.loft(pan(0.008), pan(0.016), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  }
  crossingBed.shape([...curve, b(-1.6), a(-1.6)]);
  return stations.slice(1, -1);
}

// The garage bank steps in twice as the carriageway loses lanes.
// Carry a single curb from the Court ramp to the western driveway,
// dropping only at its two ends. Leave the median independent.
export function garageBank({ crossingBed, borders }, mass, drains, runs) {
  const bank = [];
  let previous;
  for (const [road, points] of runs) {
    const next = offset(mass, points, road.width, -1);
    if (previous) bank.push(...transition(mass, crossingBed, previous, next, -1));
    bank.push(...next);
    northGutter(mass, drains, next, -1);
    previous = next;
  }
  sidewalkCurb(mass, bank, 0.31);
  borders.push({ stations: bank, width: 0.31 });
  return bank;
}

// At the Cumberland fork the two parallel banks give way to narrower
// lanes. Ease the offsets into each other before the crossing.
export function cumberlandBank({ borders, crossingBed, drains, bend }, mass, side, start, branch, turn) {
  const head = offset(mass, [start, ...bend.pts.slice(7)], bend.width, side);
  const tail = offset(mass, turn, branch.width, side);
  const run = [...head, ...transition(mass, crossingBed, head, tail, side), ...tail];
  sidewalkCurb(mass, run, 0.31);
  borders.push({ stations: run, width: 0.31 });
  northGutter(mass, drains, head.slice(-3), side);
  northGutter(mass, drains, tail, side);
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
