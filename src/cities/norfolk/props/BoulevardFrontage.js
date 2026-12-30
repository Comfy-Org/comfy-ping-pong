import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { face } from '../landmarks/StreetFront.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { gutterPans } from './ChurchVerges.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { eastGutter } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// Close the cut edges of the herringbone with a single stretcher course.
// Fit whole bricks between the corners, keeping the joints open at grade.
function brickCourse(mass, a, b) {
  const { rect, length } = face(mass, a, b);
  const count = Math.max(1, Math.round(length / 0.215));
  const pitch = length / count;
  const tones = [FRONTAGE.masonry[2], FRONTAGE.stationBrick, FRONTAGE.masonry[0], FRONTAGE.masonry[2]];
  for (let i = 0; i < count; i++) {
    const brick = d => rect(i * pitch + d, (i + 1) * pitch - d, 0.052 - d, d - 0.052);
    mass.loft(brick(0.002), brick(0.007), 0, 0.019, tones[i % tones.length], { cap: true });
  }
}

// Cut the herringbone square to the last concrete flag on each side.
// The two walks change bearing at the tree. Carry the closing course
// back past the tree well to the paving under the overhang.
export function shopPaving(mass, clay, east, bend, west) {
  clay.shape([east(0.31), bend(0.31), west(0.31), west(3.94), east(3.94)]);
  for (const edge of [east, west]) brickCourse(mass, edge(0.53), edge(3.94));
}

// West Virginia Beach Boulevard. The brick paving follows the splayed
// entrance all the way to the glass. Two pale joints line up with the
// outer jambs, leaving the whole width of the narrow sidewalk at grade.
function shopApron({ ring }, { mass, shrubs, trees, shadows }) {
  const { point, length, rect, band } = face(mass, ring[2], ring[3]);
  const x = length / 2;
  for (const side of [-1, 1]) {
    const u = x + side * 2.6;
    // Carry the pale strips through the soldier course to the curb,
    // with the last joint aligned to the edge of the brick field.
    for (const [a, b] of [[0, 0.88], [0.88, 1.76], [1.76, 1.98]]) {
      const stone = d => rect(u - 0.071 + d, u + 0.071 - d, b - d, a + d);
      mass.loft(stone(0.003), stone(0.009), 0, 0.018, FRONTAGE.lintel, { cap: true });
    }
    brickCourse(mass, point(x + side * 2.45, 0), point(x + side * 1.43, -1.29));
  }
  brickCourse(mass, point(x - 1.395, -1.222), point(x + 1.395, -1.222));
  band(x - 1.34, x + 1.34, 0, 0.023, -1.39, FRONTAGE.silver, -1.61);
  band(x - 1.31, x + 1.31, 0, 0.015, -1.28, FRONTAGE.recess, -1.39);

  // The western planting cut is almost bare. The small tree at the
  // other end sits back in the wider space between the two buildings.
  const pit = (l, r, front, back) => {
    const outline = rect(l, r, front, back);
    mass.block(outline, { top: 0.013, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
    for (const d of [front - 0.052, back + 0.052]) brickCourse(mass, point(l, d), point(r, d));
    for (const u of [l + 0.052, r - 0.052]) {
      brickCourse(mass, point(u, back + 0.104), point(u, front - 0.104));
    }
  };
  pit(3.84, 7.71, 1.96, 1.48);
  for (let j = 0; j < 4; j++) {
    const [a, b] = point(4.52 + Math.floor(j / 2) * 1.46 + j * 0.16, 1.72 + 0.03 * Math.sin(j * 2));
    const h = 0.11 + 0.042 * Math.sin(j * 2);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.17, h, 0.14), a, STREET + h * 0.71, b, j);
    shadows.disc(a, STREET, b, 0.11, 0.19, 0.62);
  }
  pit(length + 0.38, length + 2.48, 0.21, -1.23);
  const at = point(length + 1.49, -0.52);
  trees.push({ id: 407402956, at, size: 0.47, clearance: 2.17 });
}

// Fill the gutter cut around the existing grate. The pan flares out
// to the street-side corners of the frame, leaving the ironwork clear.
export function inletApron(mass, [x, z, turn]) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, d) => [x + u * c - d * s, z - u * s - d * c];
  const lip = d => [at(-0.72 + d, 0.47 - d), at(0.72 - d, 0.47 - d),
    at(0.72 - d, 0.324 + d), at(-0.72 + d, 0.324 + d)];
  mass.loft(lip(0.006), lip(0.014), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  for (const side of [-1, 1]) {
    const cheek = d => {
      const p = (u, v) => at(side * u, v);
      const rim = [p(0.561 + d, 0.324 - d), p(0.72 - d, 0.324 - d),
        p(0.72 - d, 0.05 + d), p(0.62 - d, -0.324 + d), p(0.561 + d, -0.324 + d)];
      return side > 0 ? rim : rim.reverse();
    };
    mass.loft(cheek(0.006), cheek(0.014), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  }
}

// Measured from the driveway node, on the same bank as the apron.
const islandStart = 2.5 - 29.85;

// Stagger low planting behind the quarter circle, leaving a clear
// view down the aisle from the paved openings.
function plantedTurn({ shrubs, shadows }, point, t, sign) {
  const arc = [point(t, 3.59)];
  for (let i = 0; i <= 4; i++) {
    const angle = i * Math.PI / 8;
    arc.push(point(t + sign * (1 - Math.cos(angle)), 4.55 + Math.sin(angle)));
  }
  for (let j = 0; j < 4; j++) {
    const [x, z] = point(t + sign * (1.28 + j * 0.78), 4.31 + 0.14 * Math.sin(j * 2.4));
    const h = 0.31 + 0.07 * Math.sin(j * 4.2 + sign);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.46, h, 0.43), x, STREET + h * 0.62, z, j);
    shadows.disc(x, STREET, z, 0.36, 0.68, 0.64);
  }
  return arc;
}

// The lot aisle runs behind three grass islands. Turn the granite
// back towards the walk on both sides of each paved cut, keeping
// the transverse brick strip on the through walk uninterrupted.
export function lotWalk(surfaces, mass, stations, drive) {
  const { grass, borders, landings, shadows, drains, crossingBed } = surfaces;
  const [start, bend, corner] = stations;
  const run = edgeFrame(start(0), bend(0));
  const at = (t, d) => run.point(t, -d);
  const cut = (point, t) => {
    const link = edgeFrame(point(t, 3.26), point(t, 5.55));
    landings.push({ at: link.point, width: 2.4, length: link.length });
  };
  // Set the first two links on the centres of sidewalk panels.
  // The last meets the dropped end of the existing driveway island.
  const pitch = run.length / Math.round(run.length / 2.1);
  const first = 7.5 * pitch, second = 18.5 * pitch;
  cut(at, first);
  cut(at, second);
  cut(drive, islandStart - 1.2);

  const island = (l, r, finish = at, bends = []) => {
    const rim = [...plantedTurn(surfaces, at, l, 1), ...bends.map(p => p(5.55)),
      ...plantedTurn(surfaces, finish, r, -1).reverse()];
    banks(mass, borders, rim, 0, [1]);
    grass.shape([...rim, finish(r - 0.24, 3.44), ...bends.map(p => p(3.44)).reverse(), at(l + 0.24, 3.44)]);
  };
  island(2.58, first - 1.2);
  island(first + 1.2, second - 1.2);
  island(second + 1.2, islandStart - 2.4, drive, [bend, corner]);

  // Joint the gutter to the existing curb stones from the zebra
  // to the service drive. Cut each pour around its own inlet.
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1](0), b = stations[i](0);
    const bank = edgeFrame(a, b);
    const turn = Math.atan2(b[1] - a[1], a[0] - b[0]);
    const inlet = [...bank.point(bank.length / 2, 0.47), turn];
    inletSeat(inlet, crossingBed, mass, shadows);
    inletApron(mass, inlet);
    drains.push(inlet);
    gutterPans(mass, [a, b], -1, 0, [inlet]);
  }
}

// The service drive approaches at a skew. Cut the asphalt at the back
// of the concrete apron and flare the mouth only on the road side of
// the flags. The existing 2.4 m through walk continues across the cut.
function lotEntrance(bank, half, drive, context) {
  const { mass, borders, grass, crossingBed } = context;
  const at = (t, d) => bank.point(t, -half - d);
  // A line of flush concrete pans follows the dropped curb. Taper
  // the end stones in towards the scored field on the ramp.
  const toe = [-1.47, -0.36, 0.67, 1.7, 2.73, 3.76, 4.96];
  const back = [-0.84, -0.23, 0.76, 1.75, 2.74, 3.73, 4.44];
  gutterPans(mass, [at(toe[0], 0), at(toe.at(-1), 0)], -1, 0, []);
  for (let i = 1; i < toe.length; i++) {
    const slab = d => [at(toe[i - 1] + d, 0), at(toe[i] - d, 0),
      at(back[i] - d, 0.48), at(back[i - 1] + d, 0.48)];
    mass.loft(slab(0.004), slab(0.013), 0, 0.021, FRONTAGE.cornice, { cap: true });
  }

  // Round the two long grass islands into the parking aisle. Hold
  // both returns behind the flags, clear of the pedestrian crossing.
  const turns = [];
  for (const sign of [-1, 1]) {
    const p = (t, d) => at(2.5 + sign * t, d);
    const rim = [p(2.54, 3.69), p(2.54, 4.35), p(2.63, 4.81),
      p(2.89, 5.2), p(3.28, 5.46), p(3.74, 5.55)];
    turns.push(rim.slice());
    if (sign < 0) rim.push(...plantedTurn(context, at, islandStart, 1).reverse());
    else rim.push(p(29.85, 5.55));
    const tail = sign < 0 ? at(islandStart + 0.24, 3.44) : p(29.85, 3.45);
    grass.shape([...rim, tail, p(2.8, 3.45)]);
    banks(mass, borders, rim, 0, [sign]);
  }
  // Connect the flared mouth to the skewed drive, following
  // both quarter circles up to their tangents.
  const [, b, c] = drive.pts;
  const axis = edgeFrame(b, c);
  const edge = side => axis.point(axis.length, side * drive.width / 2);
  crossingBed.shape([...turns[0], edge(-1), edge(1), ...turns[1].reverse()]);
  return toe.at(-1);
}

export function boulevardFrontage(road, drive, shop, context) {
  const { mass, shadows, drains } = context;
  const bank = edgeFrame(road.pts[4], road.pts[5]);
  shopApron(shop, context);
  const lotStart = lotEntrance(bank, road.width / 2, drive, context);
  // Keep the inlets off the drive and away from the shop threshold.
  for (const [start, end, side] of [[5, 39, -1], [15, 39, 1]]) {
    const first = drains.length;
    eastGutter(context, mass, shadows, drains, bank.point(start), bank.point(end), side, road.width);
    // Both standing curbs continue beyond the grates. On the lot
    // side start at the apron toe and finish at the next bend.
    const inlets = drains.slice(first);
    const run = side === 1 ? [0, 45] : [lotStart, bank.length];
    gutterPans(mass, run.map(t => bank.point(t)), side, road.width, inlets);
    for (const [x, z, turn] of inlets) inletApron(mass, [x, z, side === 1 ? turn : turn + Math.PI]);
  }
}
