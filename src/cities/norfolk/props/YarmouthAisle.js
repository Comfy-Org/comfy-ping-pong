import { edgeFrame } from '../frame.js';
import { banks } from './WalkRuns.js';

// The two drives off Yarmouth flank a narrow outbuilding. The south
// one runs all the way back to the garage bend on West Freemason.
// Measure from the zebra so the two sides share a station at each cut.
export function yarmouthAisle({ mass, borders, paving, gardens, clay, grass, tables, crossingBed }, aisle, join, lot, footprint) {
  const [, crossing, bend] = aisle.pts;
  const { point, length } = edgeFrame(crossing, bend);
  const half = aisle.width / 2;
  const shed = footprint(407402751), row = footprint(407401918);
  const house = footprint(407401909), court = footprint(407403087);
  const terrace = footprint(407403066);
  const channel = (side, ...cuts) => {
    const stations = cuts.map(([t, depth = half]) => d => point(t, side * (depth + d)));
    paving.gutter({ stations }, { frameInlets: true });
  };

  // A flat stone skirt at the pinch between the two walls. Start the
  // brick against the end of the refuge, just outside the painted bars.
  shed.forEach((a, i) => paving.sill(a, shed[(i + 1) % shed.length]));
  tables.shape([point(1.48, 3.99), point(1.48, 1.48), shed[1], shed[0],
    point(11.69, half), point(11.69, 4.03), point(10.35, 4.01)]);
  paving.sill(row[8], row[9]);
  paving.sill(row[9], row[10]);
  tables.shape([point(1.4, -half), point(3.87, -half), row[8], point(5.06, -5.64), point(1.4, -5.64)]);
  paving.sill(point(5.06, -5.64), point(1.4, -5.64));
  channel(-1, [1.4], [3.87], [5.14, 1.95]);

  // South bank. Keep the overhanging bay and the end wall flush.
  // Ease the channel out to the full-width lane between the two.
  const start = 12.74, end = 34.72;
  const south = t => point(t, -half);
  channel(-1, [11, 1.95], [start], [end], [length - join.south]);
  banks(mass, borders, [south(start), south(end)], 0, [-1]);
  const verge = [point(11.96, -6.57), point(12.61, -5.92),
    point(33.68, -5.92), point(34.47, -6.71)];
  clay.shape([row[9], south(start), south(end), house[7], house[6],
    ...verge.slice().reverse(), point(11.12, -6.57)]);
  grass.shape([...verge, terrace[3], terrace[2], row[11], row[10]]);
  banks(mass, borders, verge, 0, [1], false);

  // Square the openings to the passage between the house rows and
  // the shorter path to the back wall. The sills stop at the brick.
  for (const [x, depth] of [[17.92, 26.12], [30.18, 10.49]]) {
    const a = point(x, -5.68), b = point(x, -depth);
    clay.ribbon([a, b], 1.96, false);
    banks(mass, borders, [a, b], 1.52, [-1, 1], false);
    paving.sill(point(x + 0.98, -5.63), point(x - 0.98, -5.63));
  }
  paving.sill(terrace[2], terrace[3]);
  for (const [a, b] of [[12.88, 16.44], [19.43, 23.36], [24.58, 28.73], [31.68, 33.62]]) {
    gardens.bed(point(a, -6.96), point(b, -6.96));
  }

  // North bank. The first court opens onto the other Yarmouth
  // drive. Leave its crossing level and turn the granite around the
  // projecting building, where the apron is barely a metre deep.
  const north = t => point(t, half);
  const corner = paving.returnGutter(point(18.57, 4.26), point(18.57, half), north(19.83));
  const lotTurn = paving.returnGutter(north(38.61), point(39.93, half), point(39.93, 4.32));
  // The north drive has a round asphalt end. Square off the gap
  // between it and the south channel with a flush brick separator.
  channel(1, [10.21, 1.61], [11.69], [18.57]);
  paving.sill(point(18.57, half), point(18.57, 4.26));
  crossingBed.shape([point(10.35, 4.01), point(11.69, 4.03), point(16.83, 4.16),
    point(18.46, 4.85), court[5], court[6], point(15.48, 7.29), point(10.35, 6.23)]);
  paving.sill(court[5], court[6]);
  tables.shape([point(11.69, half), ...corner.slice().reverse(), court[5],
    point(18.46, 4.85), point(16.83, 4.16), point(11.69, 4.03)]);
  paving.sill(point(16.83, 4.16), point(10.35, 4.01));
  paving.sill(point(18.46, 4.85), point(16.83, 4.16));
  // Keep the entire narrow apron walkable. Start the standing curb
  // beyond the projecting wall, continuing around the parking cut.
  const rise = north(27.48);
  banks(mass, borders, [...corner, rise], 0, [1], false);
  banks(mass, borders, [rise, ...lotTurn], 0, [1]);
  channel(1, [19.83], [38.61]);
  const lawn = [point(27.92, 6.78), point(28.76, 5.94), point(35.71, 5.94), point(36.57, 6.8)];
  clay.shape([...corner, ...lotTurn, point(39.93, 5.94), lot[2],
    ...lawn.slice().reverse(), court[3], court[4], court[5]]);
  paving.sill(court[4], court[5]);
  grass.shape([...lawn, lot[2], court[0], court[1], court[2], court[3]]);
  banks(mass, borders, lawn, 0, [-1], false);
  gardens.bed(point(29.03, 7.01), point(35.36, 7.01));

  // The parking apron meets the existing round return. Follow the
  // skew of the survey at the far edge and leave both cuts drivable.
  const tie = length - join.north;
  crossingBed.shape([...lotTurn, north(39.93)]);
  tables.shape([point(39.93, 4.32), north(39.93), north(tie), lot[1], lot[2], point(39.93, 5.94)]);
  paving.sill(lot[1], lot[2]);
  paving.sill(north(39.93), north(tie));
  paving.sill(point(39.93, 5.94), point(39.93, 4.32));
  paving.sill(lot[2], point(39.93, 5.94));
  paving.sill(lot[1], north(tie));
}
