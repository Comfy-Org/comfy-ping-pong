import { visitorHalf, visitorToe } from '../landmarks/VisitorEntry.js';
import { hotelAxis } from '../landmarks/CityHallHotel.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { face } from '../landmarks/StreetFront.js';
import { roundel } from '../landmarks/NorthTrim.js';
import { circle } from '../landmarks/MemorialDome.js';
import { forkPans } from './ChurchVerges.js';
import { banks } from './WalkRuns.js';
import { FRONTAGE as t, leafTints } from '../materials.js';

function stonework(mass, point) {
  return (l, r, near, far, base, top, tone, bevel = 0) => {
    const ring = d => [point(l + d, far - d), point(r - d, far - d),
      point(r - d, near + d), point(l + d, near + d)];
    mass.loft(ring(0), ring(bevel), base, top, tone, { cap: true, soffit: base > 0.1 });
  };
}

// Centre each root opening on its existing trunk, parallel to the
// garage walk. Seat the short iron end guards in the granite frame.
// Both long sides stay open, including the side by the parked cars.
export function avenueWell(mass, [x, z], walk) {
  const [a, b] = walk.at(0, 0), [u, v] = walk.at(1, 0);
  const { point } = edgeFrame([x, z], [x + u - a, z + v - b]);
  const block = stonework(mass, point);
  block(-1.23, 1.23, -0.75, 0.75, 0, 0.018, t.bronze);
  for (const side of [-1, 1]) {
    const end = side * 1.27, lip = side * 0.8;
    for (let j = -1; j <= 1; j++) {
      const mid = j * 0.79;
      block(mid - 0.39, mid + 0.39, lip - 0.085, lip + 0.085, 0, 0.068, t.precast, 0.013);
    }
    block(end - 0.086, end + 0.086, -0.885, 0.885, 0, 0.068, t.lintel, 0.014);
    for (const d of [-0.66, 0.66]) {
      block(end - 0.062, end + 0.062, d - 0.062, d + 0.062, 0.068, 0.16, t.slate, 0.012);
      block(end - 0.036, end + 0.036, d - 0.036, d + 0.036, 0.16, 0.55, t.tires);
      block(end - 0.05, end + 0.05, d - 0.05, d + 0.05, 0.55, 0.596, t.slate, 0.015);
    }
    for (const y of [0.21, 0.47]) block(end - 0.023, end + 0.023, -0.645, 0.645, y, y + 0.043, t.tires);
    for (const d of [-0.33, 0, 0.33]) block(end - 0.016, end + 0.016, d - 0.016, d + 0.016, 0.25, 0.48, t.slate);
  }
}

// The verge tapers to less than two metres at the last garage bays.
// Keep the lamps in the narrow section and the root guards at the
// wider ends. Leave the cut through each bed on a full sidewalk bay.
export function garageVerge({ mass, trim, trees, grass }, shops, garage, rim) {
  vergeFlags(trim, shops, rim, [5, 11, 18]);
  vergeFlags(trim, garage, rim, [5, 13, 17]);
  grass.shape([[157, 553.1], [171.37, 548.99], [207.57, 543.62], [220, 542.46],
    [243.9, 540.96], [253.1, 540.32], [254.04, 540.94], [253.12, 541.78],
    [244, 542.02], [231.62, 542.99], [219.15, 544.38], [205.92, 546.02],
    [177.2, 552.9], [158.77, 558.77]]);
  const sites = [[201, 545.77], [215.3, 543.87], [225.6, 542.91], [250, 541.22], [267.3, 539.1]];
  for (const [i, at] of sites.entries()) {
    avenueWell(mass, at, i ? garage : shops);
    trees.push({ id: 4074021430 + i, at, size: i === 4 ? 0.92 : 0.76, spreading: true, clearance: 4.2 });
  }
  for (const centre of [[197.32, 546.31], [211.59, 544.26], [231.86, 542.4], [243.32, 541.56], [277.2, 540.74]]) {
    mass.loft(circle(centre, 0.32, 12), circle(centre, 0.27, 12), 0, 0.115, t.precast, { cap: true });
    globeLamp(mass, centre, t.awnings[1], t.patina);
  }
}

// Passages between the tree wells. Pick up a full paving bay
// on the promenade and splay the last stone to the local curb angle.
export function vergeFlags(trim, walk, bank, bays = [0, 15, 22]) {
  const step = walk.length / Math.round(walk.length / 2.1);
  for (const bay of bays) {
    const start = walk.at((bay + 0.5) * step, -walk.half);
    const [x, z] = start;
    for (let j = 1; j < bank.length; j++) {
      const a = bank[j - 1](0.53), b = bank[j](0.53);
      const edge = edgeFrame(a, b);
      const along = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / edge.length;
      if (along < step / 2 || along > edge.length - step / 2) continue;
      const length = edgeFrame(start, edge.point(along)).length;
      const at = (s, d) => {
        const p = walk.at((bay + 0.5) * step + d, -walk.half), q = edge.point(along - d);
        return p.map((v, i) => v + (q[i] - v) * s / length);
      };
      trim.landing({ at, width: step, length });
      break;
    }
  }
}

function projectToWalk([x, z], at, d = 0) {
  const [u, v] = at(0, d), [p, q] = at(1, d);
  return at((x - u) * (p - u) + (z - v) * (q - v), d);
}

// Turn the flared foot, slender shaft and opal globe in one batch.
function globeLamp(mass, centre, iron, ribs) {
  const profile = [
    [0.19, 0.115], [0.19, 0.19], [0.16, 0.222], [0.14, 0.314],
    [0.192, 0.352], [0.192, 0.39], [0.112, 0.49], [0.091, 0.59],
    [0.071, 0.64], [0.057, 3.59], [0.099, 3.63], [0.099, 3.7],
    [0.151, 3.81], [0.151, 3.85], [0.113, 3.87],
    [0.172, 3.97, t.paint[0]], [0.195, 4.08, t.paint[0]],
    [0.159, 4.18, t.paint[0]], [0.052, 4.25, t.paint[0]],
    [0.062, 4.28], [0.022, 4.35],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1], [radius, top, tone = iron] = profile[i];
    mass.loft(circle(centre, r, 12), circle(centre, radius, 12), y, top, tone,
      { cap: i === profile.length - 1 });
  }
  // The narrow ribs follow the taper between the two collars.
  const foot = circle(centre, 0.069, 12), head = circle(centre, 0.055, 12);
  foot.forEach((p, i) => {
    mass.loft(circle(p, 0.009, 5), circle(head[i], 0.007, 5), 0.64, 3.59, ribs);
  });
}

// The two iron lids on Tazewell have rolled rims and a low cast
// tread. Leave a smooth strip for the lifting slots on either side.
function accessLid(mass, point, x) {
  const centre = point(x, 1.15), rim = r => circle(centre, r, 32);
  mass.loft(rim(0.439), rim(0.426), 0.02, 0.024, t.roofs[1], { cap: true });
  mass.loft(rim(0.407), rim(0.402), 0.024, 0.026, t.tires, { cap: true });
  mass.loft(rim(0.389), rim(0.386), 0.026, 0.028, t.bronze, { cap: true });
  const block = stonework(mass, point);
  for (const side of [-1, 1]) {
    const u = x + side * 0.317;
    block(u - 0.04, u + 0.04, 1.069, 1.231, 0.028, 0.032, t.slate, 0.006);
    block(u - 0.022, u + 0.022, 1.09, 1.21, 0.032, 0.033, t.tires);
  }
  for (let j = -4; j <= 4; j++) {
    const d = j * 0.073, half = Math.sqrt(0.345 ** 2 - d ** 2);
    const span = Math.abs(j) > 1 ? half : 0.25;
    for (const side of [-1, 1]) {
      const mid = x + side * span / 2;
      block(mid - span / 2 + 0.012, mid + span / 2 - 0.012, 1.137 + d, 1.163 + d,
        0.028, 0.035, t.recess, 0.005);
    }
  }
}

// The storefronts diverge from the curb. Keep a single soldier course
// on the granite side and fit the last two bays to the ironwork.
export function shopPaving(mass, clay, trim, { stations }, start, end) {
  const { point } = edgeFrame(stations.at(-1)(0), stations.at(-2)(0));
  const walk = edgeFrame(start, end);
  const header = (...stations) => trim.curbBorder({ width: 0, stations });
  const back = (s, d) => walk.point(s, d - 0.91);
  const front = projectToWalk(start, point, 0.31);
  clay.shape([back(0, 0), back(walk.length, 0), walk.point(walk.length, 0.91), point(0, 0.31), front]);

  // Carry one continuous file behind the covers. Both hatches sit
  // square to the curb, so stop their side courses at the same joint.
  const frame = (l, r, near, far) => {
    header(d => point(l - d, near), d => point(l - d, far));
    header(d => point(r + d, near), d => point(r + d, far));
    return [r + 0.22, l - 0.22].map(x => d => point(x, far + d));
  };
  const covers = frame(3.36, 8.44, 0.53, 1.96);
  const hatch = frame(-2.23, -1.39, 0.68, 1.92);
  header(d => back(0, 0.22 - d), ...covers, ...hatch);

  // Take each transverse joint right up to the inside of the curb
  // border. The plate frame replaces the last joint before the alley.
  const pitch = walk.length / 7;
  const rear = edgeFrame(back(0, 0.22), covers[0](0));
  for (let i = 0; i < 6; i++) {
    const top = d => rear.point(i * pitch + d);
    header(top, d => projectToWalk(top(d), point, 0.53));
  }

  const block = stonework(mass, point);
  block(0.56, 1.08, 0.035, 0.514, 0, 0.115, t.precast, 0.015);
  globeLamp(mass, point(0.82, 0.287), t.awnings[1], t.patina);

  block(3.36, 8.44, 0.34, 1.96, 0, 0.012, t.roofs[2], 0.008);
  block(3.42, 8.38, 0.4, 1.9, 0.012, 0.016, t.tires);
  for (let i = 0; i < 4; i++) {
    const x = 3.42 + i * 1.24;
    block(x + 0.008, x + 1.232, 0.414, 1.886, 0.016, 0.02, t.windows[0], 0.006);
  }
  for (const x of [4.04, 7.76]) accessLid(mass, point, x);

  // Small round valve box beside the lamp, set down in the brick.
  const valve = r => circle(point(1.63, 0.92), r, 16);
  mass.loft(valve(0.168), valve(0.154), 0, 0.013, t.roofs[1], { cap: true });
  mass.loft(valve(0.137), valve(0.131), 0.013, 0.018, t.bronze, { cap: true });
  block(1.59, 1.67, 0.899, 0.941, 0.018, 0.021, t.tires);

  // A smaller paired hatch sits just inside the alley apron.
  block(-2.23, -1.39, 0.68, 1.92, 0, 0.014, t.bronze);
  for (const x of [-2.18, -1.8]) {
    block(x, x + 0.36, 0.73, 1.87, 0.014, 0.02, t.glass, 0.009);
    for (const d of [0.83, 1.77]) block(x + 0.123, x + 0.237, d - 0.021, d + 0.021, 0.02, 0.023, t.tires);
    for (let i = 0; i < 8; i++) {
      const d = 0.937 + i * 0.1;
      block(x + 0.035, x + 0.325, d, d + 0.026, 0.02, 0.026, t.windows[0], 0.005);
    }
  }
}

// Run a single file of flags along the painted wall from the stone
// keys at Tazewell. Its two service doors occupy bays in the same
// thirteen-bay elevation as tazewellLane. No step at either landing.
export function shopPassage(plan, mass, { clay, trim, borders, crossingBed }, [left, right]) {
  const ring = id => plan.buildings.find(b => b.id === id).ring;
  const shop = ring(408624581), corner = ring(408624577);
  const row = ring(408624576), end = ring(408624575);
  const { point, length } = edgeFrame(shop[3], shop[4]);
  const along = p => edgeFrame(shop[3], projectToWalk(p, point)).length;
  const start = along(left), turn = along(row[3]);
  // The last bay of the wall crosses the map edge. End both walks
  // on a common cut inside it and leave the service road open.
  const stop = length - 2.2;
  clay.shape([left, right, corner[1], corner[0], row[3], point(turn, 1.7),
    point(stop, 1.7), point(stop)]);
  const border = (a, b, offset) => trim.curbBorder({
    width: 0, stations: [a, b].map(s => d => point(s, offset + d)),
  });
  const flags = (a, b, offset, width, tone) => {
    const count = Math.round((b - a) / 1.52);
    const vertex = (s, d, u, v, light, y) => {
      const [x, z] = point(s, offset + d);
      return [x, y, z, u, v, light];
    };
    for (let i = 0; i < count; i++) {
      trim.flag(vertex, a + i * (b - a) / count, a + (i + 1) * (b - a) / count,
        width, 1, tone + 0.035 * Math.sin(i * 2.7));
    }
  };
  const walk = (a, b) => {
    border(a, b, 0.1);
    flags(a, b, 0.32, 1.16, 0.86);
    border(a, b, 1.48);
  };
  const block = stonework(mass, point);
  let from = start;
  for (const bay of [2, 9]) {
    const x = length * (bay + 0.5) / 13;
    walk(from, x - 1.14);
    trim.landing({ at: (s, d) => point(x - d, 0.1 + s), length: 1.6, width: 2.28 });
    // A slotted iron scraper sits flush against the existing stone sill.
    block(x - 0.68, x + 0.68, 0.13, 0.55, 0, 0.012, t.bronze, 0.008);
    block(x - 0.64, x + 0.64, 0.16, 0.52, 0.012, 0.016, t.tires);
    for (let i = -7; i <= 7; i++) {
      const u = x + i * 0.084;
      block(u - 0.022, u + 0.022, 0.16, 0.52, 0.016, 0.022, t.slate, 0.004);
    }
    from = x + 1.14;
  }
  walk(from, stop);

  // A narrow slot drain against the opposite wall serves the brick
  // strip under the window sills. At the jog it opens into the gutter.
  const lead = turn + 0.82, radius = 1.63;
  const tangent = lead + radius, drainEdge = 2.68, lip = drainEdge + radius;
  passageDrain(mass, trim, edgeFrame(point(start), point(lead)), drainEdge - 0.41);
  block(turn, lead, 1.7, drainEdge - 0.41, 0, 0.014, t.roofs[2], 0.012);

  // Swing the bank clear of the projecting shop corner. Use the same
  // tangent for the granite, the asphalt cut and the far file of flags.
  const arc = Array.from({ length: 9 }, (_, i) => {
    const angle = i * Math.PI / 16;
    return point(tangent - radius * Math.cos(angle), drainEdge + radius * Math.sin(angle));
  });
  const edge = [...arc, point(stop, lip)];
  crossingBed.shape([point(lead, 1.7), ...edge, point(stop, 1.7)]);
  const rear = edgeFrame(end[3], end[2]);
  clay.shape([point(turn, 1.7), row[3], end[3], projectToWalk(point(stop), rear.point),
    ...edge.slice().reverse(), point(lead, 1.7)]);
  banks(mass, borders, edge, 0, [1]);
  const { stations } = borders.at(-1);
  for (let i = 1; i < arc.length; i++) forkPans(mass, stations[i - 1], stations[i], 1, []);
  passageDrain(mass, trim, edgeFrame(point(tangent), point(stop)), lip - 0.41);
  flags(tangent, stop, lip + 0.53, 0.9, 0.78);
}

// Project the centre of the Tazewell stair doors to the near edge
// of the flags. Fit two inset grates in front of the kick plates.
export function deckLanding(mass, trim, ring, walk) {
  const wall = edgeFrame(ring[6], ring[7]);
  const x = (0.48 + 6.1) / 2; // same pair of jambs as deckExit
  const a = wall.point(x, 0.42);
  const { point, length } = edgeFrame(a, projectToWalk(a, walk.at, walk.half));
  trim.landing({ at: point, length, width: 3.18 });
  const block = stonework(mass, point);
  for (const side of [-1, 1]) {
    const d = side * 0.53;
    block(0.085, 0.6, d - 0.5, d + 0.5, 0, 0.012, t.slate, 0.008);
    block(0.126, 0.559, d - 0.457, d + 0.457, 0.012, 0.016, t.tires);
    for (let i = 0; i < 7; i++) {
      const u = 0.148 + i * 0.061;
      block(u, u + 0.026, d - 0.452, d + 0.452, 0.016, 0.021, t.windows[1]);
    }
  }
}

// Only the garage half of the stagger is signal-controlled. Set
// the mast behind the ramp and face the two hooded heads up the
// carriageway. Use dark, unlit lenses on this static perimeter prop.
function courtMast(mass, { at, length, width }) {
  const d = width / 2 + 0.87;
  const foot = at(length - 1.24, d);
  const f = face(mass, foot, at(length, d));
  const iron = t.awnings[1];
  const shaft = (base, top, a, b, tone) => mass.loft(circle(foot, a, 10), circle(foot, b, 10),
    base, top, tone, { cap: true });
  shaft(0, 0.13, 0.375, 0.35, t.precast);
  shaft(0.13, 0.58, 0.245, 0.174, iron);
  shaft(0.58, 7.82, 0.156, 0.096, iron);
  for (const y of [0.55, 6.64, 7.76]) shaft(y, y + 0.08, 0.18, 0.18, t.slate);
  f.band(0, 7.38, 6.61, 6.8, 0.093, iron, -0.093);
  // Call box turned towards the landing, with no sign or lettering.
  f.band(-0.11, 0.11, 0.91, 1.23, -0.12, t.slate, -0.245);
  f.band(-0.064, 0.064, 1.01, 1.13, -0.245, t.silver, -0.268);
  for (const u of [3.12, 6.86]) {
    f.band(u - 0.06, u + 0.06, 6.31, 6.63, 0.06, iron, -0.06);
    f.band(u - 0.255, u + 0.255, 5.08, 6.38, 0.025, t.tires, -0.095);
    f.band(u - 0.183, u + 0.183, 5.16, 6.3, 0.155, t.slate, 0.025);
    for (const [i, tone] of [t.stationBrick, t.hotelGlass[0], t.lancet].entries()) {
      const y = 6.1 - i * 0.37;
      roundel(mass, f, u, y, 0.133, 0.176, tone, 8);
      f.band(u - 0.16, u + 0.16, y + 0.135, y + 0.162, 0.39, t.tires, 0.155);
    }
  }
}

// Opposite the visitor centre, carry the brick to the garage walk
// on either side of the concrete crossing. Set the same globe lamps
// back from the gutter on the wide shoulders of the landing.
export function courtFrontage(mass, clay, [east, right], [left, west], ramp, verge) {
  clay.shape([east(0.31), right(0.31), left(0.31), west(0.31),
    ...verge.slice().reverse(), [131.6, 561.83], [139.37, 558.67], east(5.28)]);
  for (const [a, b] of [[right, east], [left, west]]) {
    const { point } = edgeFrame(a(0.76), b(0.76));
    const block = stonework(mass, point);
    const u = 4.15;
    block(u - 0.265, u + 0.265, -0.265, 0.265, 0, 0.115, t.precast, 0.015);
    globeLamp(mass, point(u), t.tires, t.slate);
  }
  courtMast(mass, ramp);
}

// Carry the herringbone from the visitor centre steps to the curb.
// Project both ends onto the through walk so the adjoining concrete
// flags finish square, even though the wall and street diverge.
export function visitorLanding(mass, clay, trim, ring, { stations, width }, walk) {
  const wall = edgeFrame(ring[13], ring[0]);
  const curb = edgeFrame(stations[1](0), stations[2](0));
  const ends = [0, wall.length].map(u => projectToWalk(wall.point(u), walk.point));
  clay.shape([wall.point(0), wall.point(wall.length), ends[1], stations[2](width),
    stations[1](width), ends[0]]);

  // A narrow course of flush stone follows the full width of the stair.
  const length = 0.56;
  const at = (t, d) => wall.point(wall.length / 2 + d, visitorToe + length - t);
  trim.landing({ at, length, width: 2 * visitorHalf, files: 6 });

  // Both lamp shoes sit behind the curb face, outside the through walk.
  const block = stonework(mass, curb.point);
  for (const u of [0.15 * curb.length, 0.76 * curb.length]) {
    block(u - 0.265, u + 0.265, -0.59, -0.06, 0, 0.115, t.precast, 0.015);
    globeLamp(mass, curb.point(u, -0.325), t.tires, t.slate);
  }
  return ends;
}

// The flags narrow just past the doors. Fan the landing back from
// the last wide slab to the two jambs and keep its granite sill
// parallel to the wall. The through walk keeps its full width.
export function hotelLanding(mass, trim, trees, hotel, walk) {
  const { ring, id } = hotel;
  const wall = edgeFrame(ring[3], ring[4]);
  const x = hotelAxis(wall.length), width = 3.78;
  const street = d => walk.at(walk.length - 1.4 + d * 2.8 / width, -walk.half);
  const length = edgeFrame(street(0), wall.point(x, 0.09)).length;
  const at = (t, d) => {
    const end = wall.point(x + d, 0.09);
    return street(d).map((v, i) => v + (end[i] - v) * t / length);
  };
  trim.landing({ at, width, length, files: 3 });

  // The walk pinches against the flagstaff pier. Put the second
  // tree in the setback around the corner, clear of the narrow flags.
  const block = stonework(mass, wall.point);
  for (const [i, u, d] of [[0, 4.34, 1.35], [1, wall.length + 2.21, -2.1]]) {
    trees.push({ id: id + i, at: wall.point(u, d), size: 0.36 + i * 0.08, spreading: true, clearance: 2.62 });
    block(u - 0.81, u + 0.81, d - 0.55, d + 0.55, 0, 0.018, t.precast, 0.014);
    block(u - 0.69, u + 0.69, d - 0.45, d + 0.45, 0.018, 0.024, t.tires);
    for (let j = -6; j <= 6; j++) {
      const v = u + 0.104 * j;
      for (const side of [-1, 1]) {
        const cut = Math.abs(j) < 2 ? 0.18 : 0.014;
        const a = d + side * cut, b = d + side * 0.414;
        block(v - 0.029, v + 0.029, Math.min(a, b), Math.max(a, b), 0.024, 0.034, t.slate);
      }
    }
  }
}

// Slatted seat on a low stone plinth with iron arms facing the road.
function gardenSeat(mass, point, x, depth = -4.32) {
  const at = (u, d) => point(x + u, d + depth);
  const block = stonework(mass, at);
  block(-1.13, 1.13, -0.34, 0.34, 0, 0.11, t.roofs[1], 0.022);
  block(-1.07, 1.07, -0.29, 0.29, 0.11, 0.36, t.precast, 0.016);
  block(-1.11, 1.11, -0.32, 0.32, 0.36, 0.41, t.slate);
  for (let i = 0; i < 6; i++) {
    const d = i * 0.106 - 0.308;
    block(-1.09, 1.09, d, d + 0.09, 0.41, 0.468, t.masonry[i % 2], 0.009);
  }
  for (const u of [-0.94, 0.94]) {
    for (const s of [-1, 1]) {
      const leg = d => [at(u - 0.033, s * d + 0.031), at(u + 0.033, s * d + 0.031),
        at(u + 0.033, s * d - 0.031), at(u - 0.033, s * d - 0.031)];
      mass.loft(leg(0.244), leg(0.198), 0.41, 0.655, t.tires);
    }
    block(u - 0.052, u + 0.052, -0.24, 0.24, 0.65, 0.716, t.slate, 0.016);
  }
}

// Follow the service aisle round the back of the Cumberland verge.
// The opening at its far end meets the first of the three court links.
export function cumberlandGarden(mass, { grass, clay, landings, borders }, aisle, drive, entrance) {
  const edges = [];
  banks(mass, edges, aisle.pts.slice(1, 10), aisle.width, [-1], false);
  const bank = edges[0].stations;
  const rim = [drive.point(16.09, -4.96), ...bank.slice(1, 7).map(at => at(0.09)), [278.16, 466.03]];
  banks(mass, borders, rim, 0, [-1]);
  const { stations } = borders.at(-1);
  for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], -1, []);
  grass.shape([drive.point(15.65, -3.33), ...rim, [280.91, 512.1], [273.1, 512.1], [273.08, 461.57], [275.8, 446.12],
    entrance.at(0, 1.27), drive.point(10.52, -8.66), drive.point(15.58, -7.24)]);

  // The garage yard photo shows a green bench and lamp on the lawn.
  // Set them behind the flags on a brick pad with clipped corners.
  const { point } = edgeFrame([276, 438.56], [273.9, 443.97]);
  const pad = [[0.14, 1.2], [0.14, 4.41], [0.61, 4.88], [5.02, 4.88], [5.49, 4.41], [5.49, 1.2]];
  const outline = pad.map(([x, d]) => point(x, d));
  clay.shape(outline);
  banks(mass, borders, outline, 0, [-1], false);
  gardenSeat(mass, point, 2.39, 3.82);
  const block = stonework(mass, point);
  for (const x of [1.47, 3.31]) block(x - 0.04, x + 0.04, 4.05, 4.13, 0.36, 1.01, t.awnings[1]);
  for (const y of [0.56, 0.72, 0.88]) block(1.29, 3.49, 3.99, 4.07, y, y + 0.13, t.awnings[1], 0.008);
  const foot = point(4.64, 3.84);
  mass.loft(circle(foot, 0.26, 12), circle(foot, 0.23, 12), 0, 0.115, t.precast, { cap: true });
  globeLamp(mass, foot, t.awnings[1], t.patina);
  landings.push({ at: (s, d) => point(2.39 - d, 1.2 + s), width: 2.42, length: 2.1 });
}

// The planted strip and dark green streetlights at the Boush corner
// carry around the block. Set the seats and wells behind the walk,
// with a full bay of level flags between the seats for a wheelchair.
export function tazewellGarden(mass, clay, trim, garden, trees, frontage, bank) {
  const { at, length, half } = garden;
  const pitch = length / Math.round(length / 2.1);
  const pad = (u, d) => at(u * pitch, -d);
  const outline = [pad(1, half), pad(1, 5.92), pad(1.5, 6.96), pad(12.5, 6.96),
    pad(13, 5.92), pad(13, half)];
  clay.shape(outline);
  // Turn the brick header around the two chamfers. Keep the street
  // side open to the scored flags except for the existing edge band.
  for (let i = 1; i < outline.length; i++) {
    const edge = edgeFrame(outline[i - 1], outline[i]);
    trim.curbBorder({ width: 0, stations: [d => edge.point(0, d), d => edge.point(edge.length, d)] });
  }
  for (const tree of trees) avenueWell(mass, tree, garden);
  for (const u of [5.5, 8.5]) gardenSeat(mass, at, u * pitch);
  trim.landing({ at: (s, d) => at(7 * pitch + d, -half - s), width: pitch, length: 5.54 });

  // The arcade narrows toward the glazed stair. Set the lamp feet
  // from the gutter, between the transverse bands in the brick.
  const curb = edgeFrame(bank.stations[1](0), bank.stations[2](0));
  for (const [i, walk] of frontage.entries()) {
    const step = walk.length / Math.round(walk.length / 2.1);
    for (const bay of i ? [3, 14] : [3, 11]) {
      const p = walk.at((bay + 0.5) * step, -walk.half);
      const centre = projectToWalk(p, curb.point, 0.78);
      const base = r => circle(centre, r, 12);
      mass.loft(base(0.256), base(0.225), 0, 0.115, t.precast, { cap: true });
      globeLamp(mass, centre, t.awnings[1], t.patina);
    }
  }
}

// The Wells renovation photograph shows a splayed brick apron below
// the marquee, a parking strip and low pale posts along the displays.
// Set the apron out from the actual door axis, the bay from the road.
export function theatreWalk({ mass, borders, clay, crossingBed, gutter, pave, bars }, road, front) {
  const { point, length } = front;
  const axis = edgeFrame(road.pts[1], road.pts[2]);
  const half = road.width / 2;
  const door = point(length - 5.25);
  const centre = projectToWalk(door, axis.point);
  const station = edgeFrame(road.pts[1], centre).length;
  const at = (s, d = 0) => axis.point(station + s, half + d);
  const curb = [at(-34.1), at(-6.17), at(-4.81, -0.52), at(4.81, -0.52),
    at(6.48, 0.94), at(26.54, 0.94), at(28.43), at(29.88)];
  banks(mass, borders, curb, 0, [1]);
  const bank = borders.at(-1);
  gutter(bank, { frameInlets: true });
  // Follow the curb into the parking strip. Keep the approach to
  // the crossing clear of the last stripe and the end of the flare.
  crossingBed.shape([...curb, at(29.88, -road.width), at(-34.1, -road.width)]);
  const stripe = s => at(s, -0.91);
  bars.ribbon([stripe(6.58), stripe(25.96)], 0.095, false);
  for (const s of [6.58, 13.04, 19.5, 25.96]) {
    bars.ribbon([stripe(s), at(s, 0.53)], 0.1, false);
  }

  // Change from concrete to herringbone at the party wall. Line
  // the transverse courses up with the piers between shop doors.
  const join = point(length, 2.37);
  pave([[-151.5, 520.62], join]);
  const lip = bank.stations.map(f => f(0.53));
  clay.shape([...curb, point(0), point(length), [-157.07, 518.15], [-157.1, 520.008]]);
  const pitch = (length - 10.5) / 11;
  for (const [i, j] of [[0, 6], [4, 4], [8, 4], [11, 3]]) {
    const wall = point(i * pitch);
    const end = projectToWalk(wall, edgeFrame(lip[j], lip[j + 1]).point);
    banks(mass, borders, [wall, end], 0, [1], false);
  }
  for (const i of [1, 3, 5, 7, 9]) {
    const p = point(i * pitch, 0.63);
    const rim = r => circle(p, r, 12);
    mass.loft(rim(0.221), rim(0.198), 0, 0.532, t.precast);
    mass.loft(rim(0.198), rim(0.143), 0.532, 0.606, t.lintel, { cap: true });
  }
  for (const u of [length - 10.5, length]) theatrePot(mass, point(u, 0.637));
  accessLid(mass, (s, d) => at(s, d - 4.1), 1.1);

  // The opposite verge widens toward the zebra. Use narrow flush
  // grates here so the full surveyed footway remains available.
  for (const s of [3.1, 16.8, 27.2]) {
    const base = at(s, -road.width - 0.64);
    mass.loft(circle(base, 0.238, 12), circle(base, 0.213, 12), 0, 0.115, t.precast, { cap: true });
    globeLamp(mass, base, t.awnings[1], t.patina);
  }
  const trees = [11.9, 22.66].map((s, i) => {
    const tree = at(s, -road.width - 0.92);
    const block = stonework(mass, (u, v) => at(s + u, v - road.width - 0.92));
    block(-1.13, 1.13, -0.46, 0.46, 0, 0.017, t.tires);
    for (const side of [-1, 1]) {
      const u = side * 1.11, v = side * 0.45;
      block(u - 0.065, u + 0.065, -0.51, 0.51, 0, 0.034, t.precast, 0.012);
      block(-1.044, 1.044, v - 0.06, v + 0.06, 0, 0.034, t.precast, 0.012);
      for (let j = 0; j < 11; j++) {
        const x = side * (0.28 + j * 0.072);
        block(x - 0.021, x + 0.021, -0.39, 0.39, 0.017, 0.03, t.slate);
      }
    }
    return { id: 4087219950 + i, at: tree, size: 0.78, clearance: 4.4 };
  });
  return { trees, start: curb[0] };
}

function theatrePot(mass, p) {
  const rim = r => circle(p, r, 12);
  mass.loft(rim(0.204), rim(0.285), 0, 0.44, t.tires);
  mass.loft(rim(0.302), rim(0.314), 0.44, 0.51, t.slate, { cap: true });
  for (const [i, c] of circle(p, 0.168, 7).entries()) {
    const top = 0.64 + 0.056 * Math.cos(i * 2);
    mass.loft(circle(c, 0.093, 6), circle(c, 0.152, 6), 0.51, top, leafTints[i % 3]);
    mass.loft(circle(c, 0.152, 6), circle(c, 0.036, 6), top, top + 0.125, leafTints[1], { cap: true });
  }
}

// The half-round canopy marks the sixth of seven College Place bays.
// Keep the planter rims against the pilasters. The street side of
// this short brick walk is too narrow for a freestanding planting bed.
export function collegeFront(mass, clay, borders, { point, length }, south, verge) {
  const pitch = length / 7, x = pitch * 5.5;
  const block = stonework(mass, point);
  const mat = pitch / 2 - 1.21;
  block(x - mat, x + mat, -0.51, 0.43, 0, 0.015, t.tires, 0.008);
  for (const side of [-1, 1]) theatrePot(mass, point(x + side * (pitch / 2 - 0.19), 0.53));
  // Return the brick bond to the recessed doors and pick up the
  // staggered edge of the curb at the two changes in wall finish.
  clay.shape([point(x - 1.37, -0.84), point(x + 1.37, -0.84), point(x + 1.37, 0.26), point(x - 1.37, 0.26)]);
  for (let bay = 1; bay <= 4; bay++) {
    const wall = point(pitch * bay);
    const bank = edgeFrame(south[bay], south[bay + 1]);
    banks(mass, borders, [wall, projectToWalk(wall, bank.point, -0.8)], 0, [1], false);
  }
  const foot = point(pitch * 6.6, 0.54);
  mass.loft(circle(foot, 0.238, 12), circle(foot, 0.213, 12), 0, 0.115, t.precast, { cap: true });
  globeLamp(mass, foot, t.awnings[1], t.patina);

  // Two low planting strips on the broader verge opposite. Leave
  // a full bay of brick between them for access from the curb.
  const bed = stonework(mass, verge.point);
  for (const start of [5, 14.5]) {
    bed(start, start + 4.8, -2.31, -1.53, 0, 0.055, t.stone, 0.015);
    bed(start + 0.08, start + 4.72, -2.23, -1.61, 0.055, 0.061, t.bronze);
    for (let i = 0; i < 9; i++) {
      const centre = verge.point(start + 0.4 + i * 0.5, -1.92 + 0.054 * Math.sin(i * 4));
      const rim = r => circle(centre, r, 7);
      const height = 0.21 + 0.054 * Math.cos(i * 2 + start);
      mass.loft(rim(0.17), rim(0.29), 0.061, height, leafTints[i % 3]);
      mass.loft(rim(0.29), rim(0.1), height, height + 0.14, leafTints[(i + 1) % 3], { cap: true });
    }
  }
}

// The two walks around the narrow shop on College Place meet at the
// back of the lot. Follow the wall jogs right through the passage.
// Keep the narrow arm entirely flush between the two brick plinths.
export function collegePassage(plan, mass, clay, trim, shopWalk, westWalk) {
  const ring = id => plan.buildings.find(b => b.id === id).ring;
  const shop = ring(407403303), marquee = ring(407401733), timber = ring(407401748);
  const east = ring(408624588), side = ring(408624586), rear = ring(408624589);
  const front = edgeFrame(shop[2], shop[3]);
  const porch = edgeFrame(marquee[5], marquee[0]);
  const west = edgeFrame(marquee[0], marquee[1]);
  const { at, half, length } = shopWalk;
  const join = p => projectToWalk(p, at, -half);
  const apron = join(marquee[5]);
  const back = projectToWalk(marquee[2], edgeFrame(rear[4], rear[3]).point);
  clay.shape([apron, at(length, -half), east[1], east[0], side[1], rear[4], rear[3], back,
    marquee[2], marquee[1], marquee[0], marquee[5]], [shop]);

  // Wrap a single header around the shop. Break it for the threshold
  // and turn two courses across the necks where the brick meets stone.
  const border = (...stations) => trim.curbBorder({ stations, width: 0 });
  const arm = edgeFrame(shop[3], shop[0]), narrow = edgeFrame(shop[2], shop[1]);
  const end = edgeFrame(shop[0], shop[1]);
  border(d => join(arm.point(0, d)), d => arm.point(arm.length + d, d),
    d => narrow.point(narrow.length + d, -d), d => join(narrow.point(0, -d)));
  border(d => west.point(0, d), d => west.point(west.length, d));

  // Behind the brick mouth the long wall runs at a slight angle to
  // the shop. Centre the concrete flags between the two window lines.
  const wall = edgeFrame(side[2], side[1]);
  const centre = s => {
    const p = arm.point(s), q = projectToWalk(p, wall.point);
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  };
  const run = edgeFrame(centre(1.12), centre(arm.length + 1.64));
  trim.landing({ at: run.point, length: run.length, width: 2.52 });
  border(d => run.point(-d, -1.26), d => run.point(-d, 1.26));
  border(d => run.point(run.length + d, -1.26), d => run.point(run.length + d, 1.26));
  accessLid(mass, end.point, end.length / 2);
  passageDrain(mass, trim, run, 1.35);

  // The display returns to an offset door. Splay its apron from the
  // lip of the existing sill to the back edge of the through walk.
  const pad = (f, x, depth, width, flare, lip = join) => {
    const inner = d => f.point(x - d, depth);
    const outer = d => lip(f.point(x - d * flare));
    const length = edgeFrame(inner(0), outer(0)).length;
    const at = (s, d) => {
      const a = inner(d), b = outer(d);
      return a.map((v, i) => v + s / length * (b[i] - v));
    };
    trim.landing({ at, length, width });
  };
  pad(front, 3.69, 0.37, 1.86, 1.52);
  pad(porch, porch.length / 2, -2.06, 1.58, 3.14);
  for (const x of [0.43, front.length - 0.43]) theatrePot(mass, front.point(x, 0.53));
  // On the opposite side of the drive the walk bends between the
  // two doors. Cut each landing square to its own run of edging.
  const wood = edgeFrame(timber[5], timber[0]);
  const lip = i => p => projectToWalk(p, edgeFrame(westWalk[i], westWalk[i + 1]).point, -0.97);
  pad(wood, 1.22, -1.08, 1.22, 1.23, lip(0));
  pad(wood, (5.14 + wood.length - 0.41) / 2, -0.56, 1.27, 1.14, lip(1));

  const lamp = arm.point(-1.98, 3.66);
  mass.loft(circle(lamp, 0.24, 12), circle(lamp, 0.21, 12), 0, 0.115, t.precast, { cap: true });
  globeLamp(mass, lamp, t.awnings[1], t.patina);
}

// Cut a continuous slot through the stone channel, with a removable
// iron grate one full stone in from each end of the passage.
function passageDrain(mass, trim, { point, length }, offset) {
  const at = (s, d) => point(s, offset + d);
  const block = stonework(mass, at);
  const count = Math.round(length / 1.48);
  const stone = (s, d, u, v, tone, y) => {
    const [x, z] = at(s, d);
    return [x, y, z, u, v, tone];
  };
  for (let i = 0; i < count; i++) {
    const l = i * length / count + 0.008, r = (i + 1) * length / count - 0.008;
    trim.flag(stone, l, r, 0.41, 1, 0.66);
    const x = (l + r) / 2;
    if (i === 1 || i === count - 2) {
      block(x - 0.42, x + 0.42, 0.03, 0.38, 0, 0.024, t.tires);
      for (let j = -5; j <= 5; j++) {
        const u = x + j * 0.075;
        block(u - 0.018, u + 0.018, 0.035, 0.375, 0.024, 0.031, t.slate);
      }
    } else block(l + 0.01, r - 0.01, 0.178, 0.232, 0, 0.021, t.slate);
  }
}
