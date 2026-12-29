import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { face } from '../landmarks/StreetFront.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { gutterPans } from './ChurchVerges.js';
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

// West Virginia Beach Boulevard. The brick paving follows the splayed
// entrance all the way to the glass. Two pale joints line up with the
// outer jambs, leaving the whole width of the narrow sidewalk at grade.
function shopApron({ ring }, { mass, shrubs, trees, shadows, clay }) {
  const { point, length, rect, band } = face(mass, ring[2], ring[3]);
  const x = length / 2;
  clay.shape([point(-1.78, 1.96), point(-1.78, -1.68), point(length + 3.58, -1.68),
    point(length + 3.58, 1.96)]);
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
    shrubs.add(new IcosahedronGeometry(1, 0).scale(0.17, h, 0.14), a, STREET + h * 0.71, b, j);
    shadows.disc(a, STREET, b, 0.11, 0.19, 0.62);
  }
  pit(length + 0.38, length + 2.48, 0.21, -1.23);
  const at = point(length + 1.49, -0.52);
  trees.push({ id: 407402956, at, size: 0.47, clearance: 2.17 });
}

// Fill the gutter cut around the existing grate. The pan flares out
// to the street-side corners of the frame, leaving the ironwork clear.
function inletApron(mass, [x, z, turn]) {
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

// The service drive approaches at a skew. Cut the asphalt at the back
// of the concrete apron and flare the mouth only on the road side of
// the flags. The existing 2.4 m through walk continues across the cut.
function lotEntrance(bank, half, drive, { mass, borders, grass, crossingBed }) {
  const at = (t, d) => bank.point(t, -half - d);
  // A line of flush concrete pans follows the dropped curb. Taper
  // the end stones in towards the scored field on the ramp.
  const toe = [-1.47, -0.36, 0.67, 1.7, 2.73, 3.76, 4.96];
  const back = [-0.84, -0.23, 0.76, 1.75, 2.74, 3.73, 4.44];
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
      p(2.89, 5.2), p(3.28, 5.46), p(3.74, 5.55), p(29.85, 5.55)];
    grass.shape([...rim, p(29.85, 3.45), p(2.8, 3.45)]);
    banks(mass, borders, rim, 0, [sign]);
    turns.push(rim.slice(0, -1));
  }
  // Connect the flared mouth to the skewed drive, following
  // both quarter circles up to their tangents.
  const [, b, c] = drive.pts;
  const axis = edgeFrame(b, c);
  const edge = side => axis.point(axis.length, side * drive.width / 2);
  crossingBed.shape([...turns[0], edge(-1), edge(1), ...turns[1].reverse()]);
}

export function boulevardFrontage(road, drive, shop, context) {
  const { mass, shadows, drains } = context;
  const bank = edgeFrame(road.pts[4], road.pts[5]);
  shopApron(shop, context);
  lotEntrance(bank, road.width / 2, drive, context);
  // Keep the inlets off the drive and away from the shop threshold.
  for (const [start, end, side] of [[5, 39, -1], [15, 39, 1]]) {
    const first = drains.length;
    eastGutter(context, mass, shadows, drains, bank.point(start), bank.point(end), side, road.width);
    if (side === 1) {
      // Use the full standing curb for the joint spacing, ending the
      // channel where the concrete flags resume beyond the shop.
      const inlets = drains.slice(first);
      gutterPans(mass, [bank.point(0), bank.point(45)], side, road.width, inlets, 0, 8);
      for (const inlet of inlets) inletApron(mass, inlet);
    }
  }
}
