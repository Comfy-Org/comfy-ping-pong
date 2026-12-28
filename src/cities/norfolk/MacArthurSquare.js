import { medianIsland } from './Median.js';
import { plan } from './plan.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { face } from './landmarks/StreetFront.js';
import { bar } from './landmarks/NorthTrim.js';
import { FRONTAGE } from './materials.js';
import { visitorId } from './landmarks/VisitorCentre.js';
import { banks, panels } from './props/WalkRuns.js';

// Parallel to the mapped diagonal walks. Measure across from the
// track centre, along from the middle of the boarding zone.
const at = (d, t) => [0.8 * t + 0.6 * d - 4, 672.33 + 0.6 * t - 0.8 * d];
const inner = 3.42, outer = 7.3, first = -20, last = 31, run = 4, rise = 0.26;

export function squareRise(x, z) {
  const d = Math.abs(0.6 * (x + 4) - 0.8 * (z - 672.33));
  const t = 0.8 * (x + 4) + 0.6 * (z - 672.33);
  if (d < inner || d > outer || t <= first || t >= last) return 0;
  return rise * Math.min(1, (t - first) / run, (last - t) / run);
}

// Continue the quarter turn from City Hall, then ease east into
// Plume. Offset each running rail along the normal of the same cubic.
export function squareTracks(offset) {
  const line = [];
  function bend(a, b, c, d) {
    for (let i = 1; i <= 16; i++) {
      const t = i / 16, s = 1 - t;
      const [dx, dz] = a.map((v, j) => s * s * (b[j] - v) + 2 * s * t * (c[j] - b[j]) + t * t * (d[j] - c[j]));
      const k = offset / Math.hypot(dx, dz);
      const [x, z] = a.map((v, j) => s ** 3 * v + 3 * s * s * t * b[j] + 3 * s * t * t * c[j] + t ** 3 * d[j]);
      line.push([x + dz * k, z - dx * k]);
    }
  }
  bend([-56, 644.5], [-42, 644.5], at(0, -36), at(0, -22));
  line.push(at(offset, 40));
  bend(at(0, 40), at(0, 56), [50, 711.2], [65, 705.65]);
  line.push(edgeFrame([50, 711.2], [65, 705.65]).point(36, offset));
  return line;
}

// The straight section carries a centre row of masts. Keep the feet
// entirely in the space between the two track beds.
function overhead(mass, colliders) {
  const { slate, silver } = FRONTAGE;
  const masts = [-19, 4, 28];
  for (const t of masts) {
    const f = face(mass, at(0, t), at(1, t));
    const [x, z] = at(0, t);
    colliders.push({ name: 'post', minX: x - 0.22, maxX: x + 0.22, minZ: z - 0.22, maxZ: z + 0.22 });
    f.band(-0.18, 0.18, 0, 0.46, 0.18, slate, -0.18);
    f.band(-0.11, 0.11, 0.46, 7.18, 0.11, slate, -0.11);
    f.band(-2.73, 2.73, 6.16, 6.26, 0.06, silver, -0.06);
    for (const side of [-1, 1]) {
      bar(mass, f, 0, 7.03, side * 2.55, 6.2, 0.045, 0.0225, silver);
      bar(mass, f, side * 1.84, 6.2, side * 1.84, 5.8, 0.066, 0.033, slate);
    }
  }
  for (const d of [-1.84, 1.84]) {
    const f = face(mass, at(d, masts[0]), at(d, masts.at(-1)));
    f.band(0, f.length, 5.79, 5.82, 0.015, slate, -0.015);
  }
}

function boardingWalk(mass, canopy, side) {
  const { cornice, theatreBlock, roofs } = FRONTAGE;
  const strip = (a, b, tone) => {
    const l = side > 0 ? a : -b, r = side > 0 ? b : -a;
    const bed = inset => [at(l, first + inset), at(r, first + inset), at(r, last - inset), at(l, last - inset)];
    mass.loft(bed(0), bed(run), 0, rise, tone, { cap: true });
  };
  strip(inner, inner + 0.09, cornice);
  strip(inner + 0.09, inner + 0.49, theatreBlock);
  strip(inner + 0.49, outer - 0.16, roofs[2]);
  strip(outer - 0.16, outer, cornice);
  const centre = (inner + outer) / 2;
  for (const start of [-14, 8]) {
    canopy((d, t) => at(side * centre + d, t), start, start + 13.2, rise, Math.atan2(0.8, 0.6), side);
  }
}

// The City Hall carriageways diverge at the turn pocket. Ease the
// median back from the track crossing and the Bank Street landing.
function cityHall(roads, { grass, white, yellow }, kerbs, mass, roadway) {
  const lane = id => roads.find(r => r.id === id).pts;
  const north = lane(1057592544).slice().reverse();
  const south = [...lane(690929537), ...lane(1037152976).slice(1)];
  const height = (line, x) => {
    const i = line.findIndex(([a]) => a > x);
    const [a, z] = line[i - 1], [b, v] = line[i];
    return z + (v - z) * (x - a) / (b - a);
  };
  const section = (x, scale) => {
    const a = height(north, x) + 4.24;
    const b = height(south, x) - 4.24 - 1.75 * Math.min(1, Math.max(0, (x + 22) / 12));
    const mid = (a + b) / 2, half = (b - a) * scale / 2;
    return [[x, mid - half], [x, mid + half]];
  };
  // Pave the taper outside each nose, ending on the curb line.
  const stations = [-33, -27, -22, -10, 0, 19, 24];
  const strip = (line, offset) => stations.map(x => [x, height(line, x) + offset]);
  const [left, right] = medianIsland(-27, 19, section, grass, kerbs, mass);
  roadway.shape([...strip(north, 3.6), ...strip(south, -3.6).reverse()],
    [[...left, ...right.slice(1, -1).reverse()]]);
  for (const [line, sign] of [[left, -1], [right, 1]]) {
    yellow.ribbon(line.map(([x, z]) => [x, z + sign * 0.86]), 0.12, false);
  }
  for (let x = -25; x < 19; x += 8) {
    white.ribbon([x, x + 2.8].map(t => [t, height(north, t)]), 0.14, false);
    for (const offset of x < -10 ? [0] : [-1.84, 1.84]) {
      white.ribbon([x, x + 2.8].map(t => [t, height(south, t) + offset]), 0.14, false);
    }
  }
}

// The two Bank crossings are separated by the visitor centre entrance.
// Continue the through walk past the steps and fan the corner into the
// narrow strip between the Plume wall and the tracks.
function visitorWalk({ brick, borders, walks, landings, downtown }, mass, kerbs, roadway, lip) {
  const { ring } = plan.buildings.find(b => b.id === visitorId);
  const { point: at } = edgeFrame(ring[8], ring[7]);
  const path = id => plan.paths.find(p => p.id === id).pts;
  const side = path(611704392).slice(0, 6).reverse();
  const arc = [lip(66.7), lip(69.7), [58.68, 701.7], [59.32, 702.74],
    [60.23, 703.42], [61.18, 703.61], [62.28, 703.48]];
  // Stop either side of the refuge walk. Splay the bonded edge to
  // follow the bend in the north rail, leaving the crossing flush.
  const plume = [[66.38, 702.35], [67.72, 702.03], [71.9, 700.62],
    [78.36, 698.27], [86.07, 695.39], [92.52, 692.94], [99.04, 690.9], [106.17, 688.7]];
  const edge = [...arc, ...plume];
  kerbs.ribbon(edge, 0.61, false);
  roadway.shape([...arc, [63.14, 706.46], [55.12, 710.06], [52.45, 700.59]]);
  for (const line of [arc, plume]) banks(mass, borders, line, 0, [1]);
  brick.shape([lip(5), lip(66.7), ...edge.slice(1), at(38.8, 1.2), ring[7],
    ...ring.slice(8, 20), [48.2, 638.1]]);
  // Close the bare service court behind the gallery and connect the
  // existing diagonal walk to the brick on the Plume side.
  brick.shape([...ring.slice(0, 8), at(39, 0), [143.7, 674.21], [128.84, 636.7],
    [107.35, 644.48], [83.16, 655.03]]);
  panels(downtown, side, 2.4);
  walks.ribbon(side, 2.4, false);
  const flags = (a, b, width, files) => {
    const { point, length } = edgeFrame(a, b);
    walks.ribbon([a, b], width, false);
    landings.push({ at: point, length, width, files });
  };
  flags(at(-4.82, 21.845), at(0.54, 21.845), 6.79, 5);
  flags(side.at(-1), at(0, -1.18), 2.04, 2);
  for (let i = 1; i < plume.length; i++) {
    const { point, length } = edgeFrame(plume[i - 1], plume[i]);
    const width = i < 5 ? 1.86 : 1.52;
    const inset = width / 2 + 0.37;
    flags(point(0, inset), point(length, inset), width, 2);
  }
}

function bankStreet(roads, avenues, kerbs, mass, roadway) {
  const { borders, brick, white, yellow } = avenues;
  const { pts, width } = roads.find(r => r.id === 1493526844);
  const { point } = edgeFrame(pts[5], pts[2]);
  // Continue the low granite returns south from the Memorial court.
  // Break at both crosswalks, before the embedded rails.
  for (const [a, b] of [[3.35, 37.7], [42.6, 61.3]]) {
    const line = [point(a), point(b)];
    banks(mass, borders, line, width);
    kerbs.ribbon(line, width + 0.52, false);
    for (const d of [-1.93, -1.69]) yellow.ribbon([point(a, d), point(b, d)], 0.11, false);
    for (let t = a + 1; t + 3 < b; t += 8) white.ribbon([point(t, 1.81), point(t + 3, 1.81)], 0.14, false);
  }
  brick.shape([[22.1, 638.2], point(3, -5), point(64, -5), [43, 697]]);
  visitorWalk(avenues, mass, kerbs, roadway, t => point(t, width / 2));
}

export function macArthurSquare(roads, avenues, kerbs, roadway, mass, colliders, canopy) {
  const { borders, brick, downtown, trees } = avenues;
  cityHall(roads, avenues, kerbs, mass, roadway);
  overhead(mass, colliders);
  bankStreet(roads, avenues, kerbs, mass, roadway);
  // Cut the mapped lawns out of the paving, retaining the original
  // grass surface and the concrete walks which frame each triangle.
  const lawns = [1057382873, 1057382874].map(id => plan.areas.find(a => a.id === id).ring);
  brick.shape([[-36.3, 656.6], [22.1, 638.2], [43, 697], [35.7, 708.1],
    [32.2, 710.9], [1.4, 717.7], [-10.5, 679.9], [-27.4, 667.5]], lawns);
  brick.shape([[-27.4, 667.5], [-10.5, 679.9], [1.4, 717.7], [-11.76, 721.8]]);
  brick.shape([[1.4, 717.7], [32.2, 710.9], [36.6, 717.7], [4.7, 726.5]]);
  for (const side of [-1, 1]) {
    boardingWalk(mass, canopy, side);
    avenues.walks.ribbon([at(side * 4.8, last), at(side * 4.8, 33)], 2.2, false);
  }
  for (const id of [1493526857, 472377137, 472377133, 472377135, 611709210]) {
    const { pts, width } = plan.paths.find(p => p.id === id);
    panels(downtown, pts, width);
  }
  const grove = [[4, 705], [10, 703], [1, 695], [11, 662], [20, 659], [28, 672], [20, 670]];
  grove.forEach((at, i) => trees.push({ id: -74000 - i, at, size: 0.94, spreading: true, clearance: 3.2 }));

  // Return the curb around the closed end of Atlantic, dropping it
  // before the cross path. Leave the Plume alley and both ramps open.
  const { pts, width } = roads.find(r => r.id === 690929579);
  const { point, length } = edgeFrame(pts[1], pts[2]);
  const r = width / 2;
  const turn = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return point(length + r * Math.sin(a), r * Math.cos(a));
  });
  for (const line of [
    [point(1.6, r), ...turn, point(1.6, -r)],
    [[-32.7, 728.14], [-12.1, 726.04]],
    [[5.88, 721.76], [31.92, 714.53]],
  ]) {
    banks(mass, borders, line, 0, [1]);
    kerbs.ribbon(line, 0.53, false);
  }
}
