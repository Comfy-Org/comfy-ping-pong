import { Color, IcosahedronGeometry, Vector3 } from 'three';
import { bark, FRONTAGE, TONES } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { circle } from '../landmarks/MemorialDome.js';
import { stairJoints } from '../landmarks/MemorialTrim.js';
import { STREET } from '../landmarks/Podium.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { forkPans } from './ChurchVerges.js';
import { banks, panels } from './WalkRuns.js';
import { shopWalk } from './NorthCorners.js';

const petal = new Color(FRONTAGE.studioPaint[3]);
const blush = petal.clone().lerp(new Color(FRONTAGE.lintel), 0.18);
const throat = new Color(FRONTAGE.stationBrick);
const bud = petal.clone().lerp(new Color(FRONTAGE.paint[3]), 0.48);

// Two fans share a five-lobed rim. Tip the cup out towards the
// edge of the shrub so the flowers also read from the brick walk.
function bloom(mass, x, y, z, angle, tilt, size) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const axis = new Vector3(c * Math.sin(tilt), Math.cos(tilt), s * Math.sin(tilt));
  const origin = new Vector3(x, y, z);
  const base = origin.clone().addScaledVector(axis, -size);
  const rim = Array.from({ length: 15 }, (_, i) => {
    const a = angle + i * 2 * Math.PI / 15, r = size * (i % 3 ? 1 : 0.71);
    const u = r * Math.cos(a), v = r * Math.sin(a);
    return new Vector3(x + c * u * axis.y - s * v, y - u * Math.sin(tilt), z + s * u * axis.y + c * v)
      .addScaledVector(axis, r * 0.42);
  });
  const normal = new Vector3(), edge = new Vector3();
  const fan = (a, b, d, centre, lip) => {
    normal.subVectors(b, a).cross(edge.subVectors(d, a)).normalize();
    for (const p of [a, b, d]) mass._corner(p.x, p.y, p.z, normal.x, normal.y, normal.z, p === a ? centre : lip);
  };
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    fan(base, a, b, throat, bud);
    fan(origin, b, a, throat, i % 3 === 1 ? blush : petal);
  }
}

function azaleas(mass, x, z, centre, h, seed) {
  for (let i = 0; i < 6; i++) {
    const a = seed + i * 2.4, r = 0.13 + 0.056 * i;
    const y = centre + h * Math.sqrt(1 - (r / 0.56) ** 2);
    for (const side of [-1, 1]) {
      const b = a + side * 0.059 / r;
      bloom(mass, x + r * Math.cos(b), y + 0.012, z + r * Math.sin(b),
        b, r * 2.25, side > 0 ? 0.077 : 0.057);
    }
  }
}

// Taper the root shoulders into the existing trunks. The smaller
// lawn has just over a metre of turf between the tree and the walk.
function treeFoot(mass, shadows, at, size) {
  const ring = r => circle(at, r * size, 24);
  const wood = bark().color;
  mass.loft(ring(0.81), ring(0.75), 0.004, 0.024, FRONTAGE.bronze);
  mass.loft(ring(0.75), ring(0.24), 0.024, 0.061, FRONTAGE.bronze, { cap: true });
  const roots = (radius, spread) => ring(1).map(([x, z], i) => {
    const r = radius + spread * (i % 4 ? 0 : 0.78 + 0.22 * Math.cos(i + size));
    return [at[0] + (x - at[0]) * r, at[1] + (z - at[1]) * r];
  });
  const flare = roots(0.241, 0.097);
  mass.loft(roots(0.3, 0.41), flare, 0.019, 0.15, wood);
  mass.loft(flare, ring(0.185), 0.15, 0.5, wood);
  shadows.disc(at[0], STREET, at[1], 0.23 * size, 0.48 * size, 0.46, 24, 0.064);
}

// The lawns in the register photographs are different shapes.
// Cut the garden side back for the diagonal walk to the visitor centre.
// Offset the kerbstones *into* each bed, keeping the brick flush outside.
function garden({ point, grass, mass, borders, shrubs, trees, shadows }, outline, tree, size, id, groups) {
  // Ease the exposed corners without enlarging the garden into
  // the path. Keep the inside corner square beside the landing.
  const bed = outline.flatMap(([x, d], i) => {
    const [a, b] = outline.at(i - 1), [c, e] = outline[(i + 1) % outline.length];
    if ((x - a) * (e - d) <= (d - b) * (c - x)) return [point(x, d)];
    const prev = Math.hypot(a - x, b - d), next = Math.hypot(c - x, e - d);
    const r = Math.min(0.82, 0.44 * prev, 0.44 * next);
    const back = r / prev, ahead = r / next;
    return Array.from({ length: 5 }, (_, j) => {
      const u = back * (1 - j / 4) ** 2, v = ahead * (j / 4) ** 2;
      return point(x + u * (a - x) + v * (c - x), d + u * (b - d) + v * (e - d));
    });
  });
  grass.shape(bed);
  // Carry the closing mitre through the granite and its brick header.
  const loop = [];
  banks(mass, loop, [bed.at(-1), ...bed, bed[0], bed[1]], 0, [1], false);
  const stations = loop[0].stations.slice(1, -1);
  sidewalkCurb(mass, stations, 0.26, false, false);
  borders.push({ stations, width: 0.26 });
  if (tree) {
    const at = point(...tree);
    trees.push({ id, at, size, clearance: 3.35, spreading: true });
    treeFoot(mass, shadows, at, size);
  }
  // The clipped shrubs have a clear stem below the skirt. Let the
  // lawn show between them, with the flowers resting on the crown.
  for (const [a, b, c, d, n, height = 1] of groups) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const [x, z] = point(a + (c - a) * t, b + (d - b) * t);
      const h = height * (0.313 + 0.04 * Math.sin(x * 2.7 + z));
      const centre = h + 0.065 + 0.035 * Math.sin(z * 3.1);
      for (const side of [-1, 1]) {
        const fork = [x + side * 0.144 * Math.cos(x), z + side * 0.144 * Math.sin(x)];
        mass.loft(circle([x, z], 0.047, 5), circle(fork, 0.025, 5), 0, 0.24, FRONTAGE.bronze);
      }
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.59, h, 0.56), x, STREET + centre, z, z);
      if ((i + Math.abs(id)) % 7 < 3) azaleas(mass, x, z, centre, h, i + a);
      shadows.disc(x, STREET, z, 0.28, 0.62, 0.57);
    }
  }
}

// The aerial shows two overlapping crowns between the visitor wing
// and the diagonal. Estimate the beds below them, stepping the second
// one towards Bank to keep an open crossing between the lawns.
function visitorGarden(beds, clay, middle, fork) {
  const { point, borders } = beds;
  garden(beds, [[-3.6, 9.5], [2.9, 9.5], [6.28, 12.34], [6.28, 17.08],
    [4.24, 19.11], [-2.28, 19.11], [-3.6, 17.79]],
    [1.42, 14.67], 1.23, -76591, [
      [-2.54, 10.57, 2.39, 10.57, 8, 1.36], [3.02, 10.91, 5.18, 12.76, 5],
      [5.18, 13.42, 5.18, 16.49, 6], [-2.52, 16.63, -2.52, 13.78, 5, 1.48],
      [-1.47, 18.04, 1.18, 18.04, 5],
    ]);
  garden(beds, [[-2.95, 22.48], [5.48, 22.48], [8.57, 25.08],
    [8.57, 30.29], [-1.31, 32.21], [-2.95, 30.57]],
    [2.95, 26.95], 1.16, -76590, [
      [-1.85, 24.23, -1.85, 30.06, 9, 1.35], [-0.61, 30.92, 4.1, 30, 8],
      [7.46, 29.31, 7.46, 25.62, 6, 1.45], [6.92, 25.26, 4.94, 23.57, 5],
    ]);

  // Cut the cross path and both its headers to the same edge of
  // the diagonal. Measure its slope in the stair's local frame.
  const [x, z] = point(middle, 15.8), [u, v] = point(middle + 1, 15.8);
  const dx = fork[0] - x, dz = fork[1] - z;
  const along = dx * (u - x) + dz * (v - z);
  const out = dx * (v - z) - dz * (u - x);
  const start = d => point(-4, d);
  const end = d => point(middle + ((d - 15.8) * along - 1.6 * Math.hypot(dx, dz)) / out, d);
  // Continue the brick field to the clipped lawn corner. Let the
  // diagonal overlap its inside edge so no strip of plain paving shows.
  clay.shape([point(6.28, 15.8), point(middle, 15.8), end(19.54),
    point(-3.6, 19.54), point(-3.6, 19.11), point(4.24, 19.11), point(6.28, 17.08)]);
  clay.shape([start(19.54), end(19.54), end(22.06), start(22.06)]);
  for (const edge of [t => 19.54 + t, t => 22.06 - t]) {
    borders.push({ stations: [t => start(edge(t)), t => end(edge(t))], width: 0 });
  }
}

function gutterPans(mass, walks, stations, side) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    walks.shape([a(0), b(0), b(-0.42), a(-0.42)]);
    forkPans(mass, a, b, side, []);
  }
}

// Wrap the garden walk round the back of the hall. Ease the kerb
// into the service court at both ends, leaving the mapped driveway
// and the through walk on City Hall Avenue clear.
function rearWalk(mass, clay, walks, borders, point) {
  const turn = (x, d, radius, start) => Array.from({ length: 9 }, (_, i) => {
    const a = start + i * Math.PI / 16;
    return point(x + radius * Math.cos(a), d + radius * Math.sin(a));
  });
  const garden = turn(-5.5, -23.7, 3.5, Math.PI);
  const avenue = turn(18.1, -31, 3.8, 0).reverse();
  const edge = [...garden, ...avenue];
  clay.shape([...edge, point(24.76, -31), point(24.76, -23.68),
    point(-3.59, -23.68), point(-3.59, -14.86), point(-9, -14.86)]);
  const runs = [];
  banks(mass, runs, edge, 0, [1], false);
  const [{ stations }] = runs;
  sidewalkCurb(mass, stations, 0.26);
  borders.push({ stations, width: 0.26 });
  gutterPans(mass, walks, stations, 1);
  // Lay the cross courses on the seven rear bays. Keep the close
  // course against the granite clear of the mitred kerb border.
  const margin = 1.08 - 1.04 / 2;
  const pitch = (21.4 + 3.28 - 2 * margin) / 7;
  const header = (a, b) => banks(mass, borders, [a, b], 0, [1], false);
  header(point(-8.61, -14.86), point(-8.61, -23.7));
  header(point(-8.39, -19.32), point(-3.91, -19.32));
  banks(mass, borders, [point(-3.91, -14.86), point(-3.91, -23.99), point(21.64, -23.99)], 0, [1], false);
  for (let j = 1; j < 7; j++) {
    const x = -3.28 + margin + j * pitch;
    header(point(x, -23.99), point(x, -26.72));
  }
}

// The exterior view shows brick up to the foot of the stair. Keep
// one shallow granite course to catch the last riser, with its joints
// directly beneath the cuts on the treads. All paving stays flush.
function stairApron(mass, clay, shadows, point, length, header) {
  const cuts = stairJoints(length);
  const course = (l, r, near, far) => [point(l, far), point(r, far), point(r, near), point(l, near)];
  const base = course(cuts[0], cuts.at(-1), 0, 0.44);
  mass.loft(base, base, 0, 0.005, FRONTAGE.roofs[1], { cap: true });
  for (let j = 1; j < cuts.length; j++) {
    const slab = d => course(cuts[j - 1] + d, cuts[j] - d, 0, 0.44 - d);
    mass.loft(slab(0.004), slab(0.011), 0.005, 0.015, TONES.commercial[j % 2], { cap: true });
  }
  const shade = d => course(cuts[0] - d, cuts.at(-1) + d, -0.12 - d, 0.018 + d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.58], [shade(0.052), 0.25], [shade(0.27), 0]], 0.018);
  clay.shape(course(cuts[0], cuts.at(-1), 0, 2.32));
  header(point(cuts[0], 0.44), point(cuts.at(-1), 0.44));
  for (let i = 2; i < cuts.length - 2; i += 2) {
    const x = (cuts[i] + cuts[i + 1]) / 2;
    header(point(x + 0.11, 0.66), point(x + 0.11, 2.1));
  }
}

export function memorialCourt(plan, { borders, downtown, landings, grass, brick, trees, crossingBed, walks }, mass, clay, shrubs, shadows) {
  const hall = plan.buildings.find(b => b.id === 407402659).ring;
  const { point, length } = edgeFrame(hall[3], hall[4]);
  const middle = length / 2;
  const path = id => plan.paths.find(p => p.id === id).pts;
  const avenue = plan.roads.find(r => r.id === 47972859);
  const m = avenue.pts;
  const museum = path(611704393);
  const bank = path(611704395);
  const [, turn] = path(1216908589);
  const walk = (points, width) => shopWalk(clay, borders, mass, points, width);
  const header = (a, b) => banks(mass, borders, [a, b], 0, [1], false);

  // Widen the brick apron to the visitor centre walk. Let the two
  // mapped ramps own the ends of the crossing and turn the curb
  // short of each tactile sill.
  brick.shape([[22.96, 636.21], [15.85, 618.89], [30.7, 609.01], m[0], m[1],
    [66.7, 618.54], [78.49, 616.07], hall[4], hall[3], point(0, -3.3),
    point(-3.6, -3.3), point(-3.6, -23.7), point(-9, -23.7), point(-9, 8.5),
    point(-7.55, 8.7), point(-7.55, 38.24), path(611704392).at(-3),
    [45.6, 638.1], [36.2, 637.3]]);
  grass.shape([[20.64, 619.48], [25.84, 617.3], [29.18, 625.81],
    [32.01, 629.47], [24.98, 631.16]]);
  const street = plan.roads.find(r => r.id === 1493526844);
  crossingBed.ribbon(street.pts.slice(-3), street.width, false);
  const west = plan.roads.find(r => r.id === 1037152976);
  // Trim only the corner where the two zebra landings meet.
  crossingBed.ribbon(west.pts.slice(-3), west.width, false);
  banks(mass, borders, [[41.76, 634.7], [42.44, 637.48]], 0, [1]);
  banks(mass, borders, [[30.69, 637.96], [29.98, 635.16]], 0, [-1]);
  panels(downtown, [bank[2], [46.16, 629.88], [46.57, 637.4]], 2.4);

  // Use a single mitred line for the raised ends and the flush
  // stretch at the plinth. Pour the gutter on the carriageway side.
  const curb = [];
  banks(mass, curb, [[38.42, 623.17], m[1], [64.9, 612.99], m[2],
    [80.73, 606.86], m[3], m[4], [102.76, 598.47]], avenue.width, [-1], false);
  const [{ stations }] = curb;
  for (const [a, b, width] of [[0, 2, 0.31], [2, 4, 0], [4, 7, 0.31]]) {
    const run = stations.slice(a, b + 1);
    if (width) sidewalkCurb(mass, run, width);
    borders.push({ stations: run, width });
  }
  gutterPans(mass, walks, stations, -1);
  const corner = [55.83, 622.62], fork = [56.16, 626.64];
  walk([museum[3], corner, point(23, 0.2), point(23.48, -9.8), [105.04, 603.65]], 2.4);
  // Cover the old diagonal slab at the bend and cut its street edge
  // back to the lane. Keep the stone facing exposed along the gutter.
  const lane = [];
  banks(mass, lane, m.slice(0, 3), avenue.width, [-1, 1], false);
  const [near, far] = lane;
  crossingBed.shape([...near.stations.map(at => at(-0.42)), ...far.stations.map(at => at(0)).reverse()]);
  clay.shape([bank[2], [45.97, 626.78], [55.22, 620.72], corner, point(22.2, 9.9),
    point(13, 12), fork]);
  // Turn the headers into the side entrance and finish on a pair
  // of threshold stones centred on the double doors. Keep the turn
  // and the entire landing flush beside the foot of the ramp.
  const door = -13.535;
  walk([point(-7.29, 6.11), point(-7.29, door), point(-5.88, door)], 2.64);
  const sill = edgeFrame(point(-5.88, door), point(-3.59, door));
  landings.push({ at: sill.point, length: sill.length, width: 2.64 });
  const [sx, sz] = point(-3.59, door);
  const [tx, tz] = point(-3.59, door + 1);
  shadows.pad(sx, STREET, sz, 2.19, 0.07, Math.atan2(sz - tz, tx - sx), 0.33, 0.43);

  rearWalk(mass, clay, walks, borders, point);

  // The two diagonal links merge into one brick field at the head
  // of the approach. Stop their headers where they meet the centre
  // walk so there are no crossing seams through its rectangular bays.
  const l = middle - 2.6, r = middle + 2.6;
  const link = path(1216908590)[1];
  clay.ribbon([corner, turn, link], 2.4, false);
  clay.ribbon([bank[2], fork, point(middle, 15.8), point(middle, 12.9)], 3.2, false);
  clay.ribbon([point(21.88, 11.64), point(r, 11.64)], 2.55, false);
  // Close the triangular gap between the crossing and the Bank walk.
  clay.shape([point(r, 15.8), point(r, 12.9), corner, fork]);
  const diagonal = [];
  banks(mass, diagonal, [link, turn, corner], 1.96, [-1, 1], false);
  const [ox, oz] = point(l, 0), [dx, dz] = point(l + 1, 0);
  const distance = ([x, z]) => (x - ox) * (dx - ox) + (z - oz) * (dz - oz);
  for (const { stations: [start, bend, end] } of diagonal) {
    // Intersect both edges of the soldier course with the same cut.
    const stop = d => {
      const a = bend(d), b = end(d);
      const [x, z] = a, [u, v] = b;
      const t = distance(a) / (distance(a) - distance(b));
      return [x + (u - x) * t, z + (v - z) * t];
    };
    borders.push({ stations: [start, bend, stop], width: 0 });
  }
  header(point(r, 10.365), point(21.55, 10.365));
  header(point(r, 12.695), point(21.55, 12.695));

  stairApron(mass, clay, shadows, point, length, header);
  // Ease the short garden corner in two turns so the inside brick
  // edge clears the granite. Cut the adjoining paving to the same line.
  const nose = [[6.5, 4.99], [5.4, 5.51], [4.2, 4.6]];
  clay.shape([point(-4, 6.11), point(4.16, 6.11), point(3.1, 9.5), point(-4, 9.5)]);
  clay.shape([point(6.5, 2.32), point(13.26, 2.32), point(13.26, 8.41),
    point(14.54, 9.69), point(r, 10.365), point(r, 15.8), point(6.28, 15.8),
    point(6.28, 12.34), point(3.1, 9.5), ...nose.map(([x, d]) => point(x, d)).reverse()]);
  header(point(l, 2.32), point(0.12, 2.32));
  header(point(length - 0.12, 2.32), point(r, 2.32));
  for (const x of [l, r - 0.22]) header(point(x, 15.8), point(x, 2.1));
  for (let i = 0; i <= 5; i++) {
    const d = 2.32 + i * (15.8 - 2.32) / 5;
    header(point(r - 0.22, d), point(l + 0.22, d));
  }

  const beds = { point, grass, mass, borders, shrubs, trees, shadows };
  garden(beds, [[-5.63, -0.83], [-0.42, -0.83], [-0.42, 2.34], [6.5, 2.34],
    ...nose, [-4.95, 4.6], [-5.63, 3.92]],
    [2.72, 3.46], 0.95, 407402659, [
      [-4.56, 0.06, -1.31, 0.06, 7, 1.62], [-4.61, 0.66, -4.61, 3.3, 5, 1.36],
      [-4.13, 3.58, 1.48, 3.58, 10], [3.8, 3.25, 5.51, 3.25, 4],
      [-3.98, 0.94, -1.36, 0.94, 6, 1.2],
    ]);
  // Low planting against the exposed end of the steps. Leave the
  // avenue walk and the stone apron at their full mapped widths.
  garden(beds, [[20.04, -3.07], [21.62, -3.07], [21.62, 1.82], [20.04, 1.82]],
    null, 0, 407402659, [[20.83, -2.31, 20.83, 1.05, 7, 1.42]]);
  garden(beds, [[13.26, 2.35], [19.99, 2.35], [20.89, 3.25], [20.89, 8.1],
    [19.3, 9.69], [14.54, 9.69], [13.26, 8.41]],
    [17.31, 5.85], 1.14, 407402660, [
      [14.25, 3.38, 19.68, 3.38, 9, 1.43], [19.88, 4.1, 19.88, 7.55, 7, 1.32],
      [14.68, 4.1, 19.18, 4.1, 8],
      [18.97, 8.58, 15.05, 8.58, 8], [14.32, 7.92, 14.32, 6.4, 4],
    ]);
  walk([point(-5.56, 9.5), point(-5.56, 36.55)], 3.12);
  visitorGarden(beds, clay, middle, fork);
}
