import { curb } from './PlazaApproach.js';

// Interpolate only on the short downtown reaches where the way is
// monotone. Offsets are across Bank and along the fall of Freemason.
function section(pts, axis) {
  return (t, offset = 0) => {
    const i = pts.findIndex((p, j) => j && p[axis] >= t);
    const a = pts[i - 1], b = pts[i];
    const u = (t - a[axis]) / (b[axis] - a[axis]);
    const s = a[1 - axis] * (1 - u) + b[1 - axis] * u + offset;
    return axis ? [s, t] : [t, s];
  };
}

export function bankStreet(roads, { brick, grass, walks, yellow, white }, kerbs, asphalt, mass) {
  stationAprons(roads, brick, kerbs, asphalt, mass);
  const bank = roads.find(r => r.id === 20587031);
  const east = roads.find(r => r.id === 1492972459);
  const street = section(bank.pts, 1);
  const cross = section(east.pts.slice().reverse(), 0);
  const half = bank.width / 2, lane = east.width / 2;

  // Lay brick to the building line under the concrete through walks.
  // Keep the paving continuous across the entrances to both courts.
  brick.shape([[68, 163], [91, 163], [99, 176], [99, 221], [102, 259],
    [149, 262], [149, 278], [34, 276], [34, 263], [68, 263]]);
  brick.shape([[54, 214], [73, 214], [73, 256], [54, 256]]);
  brick.shape([[77, 279], [159, 279], [160, 291], [105, 292], [86, 308], [77, 305]]);
  walks.ribbon([[90.63, 184.27], [91.5, 204], [91.72, 221], [92.19, 269.24]], 2.46, false);
  walks.ribbon([[71, 235.23], [77.23, 235.23]], 3.92, false);
  walks.shape([[102.5, 261.8], [114.6, 261.8], [114.6, 266.7], [118.7, 272.94],
    [98.4, 272.5], [102.5, 266.7]]);
  walks.ribbon([[92.1, 260.4], [103, 265.8]], 2.08, false);
  grass.shape([[93, 218.1], [96.4, 218.1], [98.4, 220.1], [98.3, 255.5],
    [96.6, 257.2], [93.5, 257.2]]);
  grass.shape([[116.2, 264.3], [143.6, 264.3], [146.6, 267.2], [146.6, 271.13], [120.5, 271.03]]);
  for (const [lo, hi] of [[225.6, 232.3], [238.2, 248.6]]) {
    grass.shape([[70.9, lo], [75, lo], [75, hi], [70.9, hi]]);
  }

  // Wrap the paved court behind the projecting brick bay. Turn the
  // inside of the parking aisle without raising the through walk.
  walks.ribbon([[55, 246.5], [54.79, 225.21], [72, 225.47], [76.86, 225.47]], 2.16, false);
  curb([[54.77, 223.23], [72.65, 223.56]], kerbs, mass);
  curb([[52.56, 225.43], [52.65, 240.8]], kerbs, mass);
  turn((u, v) => [52.38 + u, 223.04 + v], 2.04);
  brick.shape([[97.6, 216.13], [145, 216.13], [145, 225], [97.6, 225]]);
  walks.ribbon([[91.6, 217.53], [140.8, 217.87], [146.4, 222.1]], 2.18, false);
  walks.ribbon([[108.31, 217.43], [108.31, 216.53]], 3.7, false);
  grass.shape([[127.9, 219.36], [142.4, 219.36], [145.22, 222.15], [145.22, 223.67], [127.9, 223.67]]);
  curb([[97.3, 215.73], [105.9, 215.78]], kerbs, mass);
  curb([[110.7, 215.81], [120.44, 215.85]], kerbs, mass);
  curb([[127.9, 215.91], [141.3, 216]], kerbs, mass);

  // The two service mouths are staggered. Round the asphalt into each
  // opening and stop the raised kerb before the pedestrian crossing.
  for (const side of [-1, 1]) {
    const drive = roads.find(r => r.id === (side < 0 ? 20593380 : 20587469));
    const station = drive.pts.at(-1)[1];
    for (const [lo, hi] of [[178, station - 6.7], [station + 6.7, 265.5]]) {
      const at = z => street(z, side * (half + 0.16));
      curb([at(lo), ...bank.pts.filter(p => p[1] > lo && p[1] < hi).map(p => at(p[1])), at(hi)], kerbs, mass);
    }
    for (const dir of [-1, 1]) {
      const z = station + dir * drive.width / 2;
      turn((u, v) => street(z + dir * v, side * (half + u)), 2.78);
    }
    const z = cross(bank.pts.at(-1)[0] + side * half, -lane)[1];
    turn((u, v) => street(z - v, side * (half + u)), 4.83);
  }

  // The northern footway hugs the road east of the church. Use a
  // flush stone gutter here and a raised edge on the opposite side.
  museumWalk(roads, { brick, grass, walks }, kerbs, asphalt, mass, cross, lane);
  kerbs.ribbon([cross(94, -lane), cross(151, -lane)], 0.86, false);
  for (const d of [-0.13, 0.13]) {
    for (const [a, b] of [[178, 205.5], [228, 265]]) yellow.ribbon([street(a, d), street(b, d)], 0.12, false);
    yellow.ribbon([cross(95, d), cross(149, d)], 0.12, false);
  }
  white.ribbon([street(265.6, -half + 0.27), street(265.6, -0.28)], 0.4, false);

  function turn(at, radius) {
    for (const [layer, lip] of [[kerbs, 0.38], [asphalt, 0]]) {
      const arc = Array.from({ length: 11 }, (_, i) => {
        const angle = i * Math.PI / 20;
        return at(radius - (radius - lip) * Math.cos(angle), radius - (radius - lip) * Math.sin(angle));
      });
      layer.shape([at(-0.3, -0.3), ...arc]);
    }
  }
}

// At the north side of Freemason the two driveways meet the road
// at different angles. Follow the bend in the centreline, flaring
// the asphalt only between the through walk and the gutter.
function stationAprons(roads, brick, kerbs, asphalt, mass) {
  const street = roads.find(r => r.id === 834860205);
  const line = street.pts.slice().reverse();
  const at = section(line, 0);
  const lip = (x, offset = 0) => at(x, offset - street.width / 2);
  brick.shape([[-42, 263.8], [36, 263.8], [36, 274], [-42, 274]]);
  // The western walk runs tight to the gutter. Keep the curb
  // flush from the Monticello crossing through the pinch point.
  let start = -27;
  kerbs.ribbon([lip(-66.4, -0.14), lip(start, -0.14)], 0.56, false);
  for (const id of [407973502, 407973504]) {
    const { pts, width } = roads.find(r => r.id === id);
    const [[x], [u, z], [end, back]] = pts;
    const half = width / 2, radius = 1.66;
    const centre = x + (u - x) * street.width / (2 * (pts[0][1] - z));
    const turn = half + radius;
    edge(start, centre - turn);
    start = centre + turn;
    kerbs.ribbon([[end, back], [u, z]], 6.43, false);
    asphalt.shape([[end - 2.75, back - 0.15], [end + 2.75, back - 0.15],
      [u + half, z], [u - half, z]]);
    for (const sign of [-1, 1]) {
      for (const [layer, inset] of [[kerbs, 0.34], [asphalt, 0]]) {
        const arc = Array.from({ length: 9 }, (_, i) => {
          const a = i * Math.PI / 16;
          return lip(centre + sign * (turn - (radius - inset) * Math.cos(a)), (radius - inset) * Math.sin(a) - radius);
        });
        layer.shape([lip(centre, 0.42), lip(centre, -radius), ...arc, lip(centre + sign * turn, 0.42)]);
      }
    }
  }
  // The walk swings close to the second exit before turning north.
  kerbs.ribbon([lip(start, -0.14), lip(42, -0.14)], 0.56, false);
  edge(42, 74.6);

  function edge(l, r) {
    const xs = [l, ...line.map(([x]) => x).filter(x => x > l && x < r), r];
    curb(xs.map(x => lip(x, -0.16)), kerbs, mass);
  }
}

// South side of Freemason. The concrete walk almost touches the
// gutter at the west end. Leave the Bank crossings flush on both sides.
function museumWalk(roads, { brick, grass, walks }, kerbs, asphalt, mass, cross, lane) {
  const west = roads.find(r => r.id === 834860205);
  const left = section(west.pts.slice().reverse(), 0);
  const edge = (x, d) => cross(x, lane + d);
  const lip = x => left(x, west.width / 2 + 0.16);
  kerbs.ribbon([lip(27), lip(31.21), lip(40)], 0.66, false);
  curb([lip(40), lip(75.22)], kerbs, mass);
  kerbs.ribbon([lip(75.22), lip(77.94), lip(84.17), edge(91.19, 0.16), edge(95, 0.16)], 0.68, false);

  // Ease out to the wider shoulder opposite the museum and back
  // into the existing east curb, following the fall of the street.
  const points = [[95, 0], [97, 0], [98.5, 0.19], [102, 1.19], [103.5, 1.38],
    [138, 1.38], [139.5, 1.19], [143, 0.19], [144.5, 0], [151, 0]];
  asphalt.shape([...points.map(([x, d]) => edge(x, d)), edge(151, -0.38), edge(95, -0.38)]);
  curb(points.map(([x, d]) => edge(x, d + 0.16)), kerbs, mass);

  // Brick forecourts with clipped lawn panels and direct stone
  // approaches to the twin side stairs and the gallery steps.
  brick.shape([[94, 285], [129, 285], [129, 306], [94, 309]]);
  grass.shape([[72.64, 283.46], [75.8, 283.56], [76.72, 284.51], [76.58, 286.44], [72.55, 286.32]]);
  grass.shape([[72.24, 294.01], [76.64, 294.18], [76.94, 302.71], [75.6, 304.12], [75.2, 304.1],
    [75.12, 299.48], [72.03, 299.27]]);
  walks.ribbon([[72.49, 287.98], [78.6, 288.22]], 1.59, false);
  walks.ribbon([[72.35, 292.28], [78.78, 292.54]], 1.59, false);
  grass.shape([[96.27, 288.97], [97.94, 287.33], [105.29, 287.43], [105.26, 292.57],
    [101.54, 292.56], [101.54, 302.68], [100.12, 304.13], [96.03, 304.1]]);
  grass.shape([[123.03, 287.54], [126.67, 287.58], [127.72, 288.69], [127.7, 302.56],
    [126.51, 303.83], [123.03, 303.81]]);
  walks.shape([[111.75, 285.63], [117.64, 285.67], [116.69, 288.17], [116.69, 290.86],
    [112.72, 290.86], [112.72, 288.17]]);
}
