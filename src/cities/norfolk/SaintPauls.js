import { medianIsland } from './Median.js';

// Half widths from the way centre, first towards the footway and then
// towards the median. North of Brambleton the turn lanes are all on
// the inside. A symmetric five-lane ribbon would cover the west walk.
function ease(z, a, b) {
  const t = Math.min(1, Math.max(0, (z - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function boulevardSection(road, z) {
  const half = road.width / 2;
  switch (road.id) {
    case 619538114:
      return [half - 0.87 * ease(z, -267, -238), half + 3.35 * ease(z, -255, -226)];
    case 1355600007:
      return [4.55 - 0.53 * ease(z, -199, -173), half];
    case 47973224: {
      const h = half + 1.675 * ease(z, -221, -249);
      return [h, h];
    }
    case 1477357010: {
      const h = half + 1.675 * ease(z, 160, 120);
      return [h, h];
    }
    case 1477357012: {
      const h = half + 3.35 * ease(z, 246, 268);
      return [h, h];
    }
    default: return null;
  }
}

// Offset along the local normal. Adjacent segments share a common
// tangent at their join, including the short links at the intersections.
function edges(road) {
  const { pts, width } = road;
  const left = [], right = [];
  const slope = (i) => {
    const [a, b] = pts[Math.max(0, i - 1)], [x, z] = pts[Math.min(i + 1, pts.length - 1)];
    return (x - a) / (z - b);
  };
  const sign = Math.sign(pts.at(-1)[1] - pts[0][1]);
  for (let j = 1; j < pts.length; j++) {
    const [a, b] = pts[j - 1], [x, z] = pts[j];
    const n = Math.ceil(Math.hypot(x - a, z - b) / 2);
    for (let i = j === 1 ? 0 : 1; i <= n; i++) {
      const t = i / n, station = b + t * (z - b);
      const k = slope(j - 1) * (1 - t) + slope(j) * t;
      const u = sign / Math.hypot(1, k);
      const at = (d) => [a + (x - a) * t + d * u, station - d * u * k];
      const [outer, inner] = boulevardSection(road, station) ?? [width / 2, width / 2];
      left.push((extra) => at(inner + extra));
      right.push((extra) => at(-outer - extra));
    }
  }
  return { left, right, sign };
}

// Replace the constant-width asphalt only on the five flaring links.
export function paveApproach(road, kerbs, roadway) {
  if (!boulevardSection(road, road.pts[0][1])) return false;
  const { left, right } = edges(road);
  for (const [layer, extra] of [[kerbs, 0.28], [roadway, 0]]) {
    const contour = (at) => at(extra);
    layer.shape([...left.map(contour), ...right.map(contour).reverse()]);
  }
  return true;
}

export function boulevardIslands(roads, { grass, brick, walks }, kerbs, mass) {
  const west = [], east = [];
  for (const road of roads) {
    if (road.name !== 'Saint Pauls Boulevard' || !road.oneWay) continue;
    const { left, sign } = edges(road);
    const bank = sign > 0 ? west : east;
    for (const at of left) bank.push(at(0.17));
  }
  // Sample the facing gutters at the same northing, not at the same
  // distance along each carriageway. Their lengths differ on the curve.
  function bankAt(bank, z) {
    const i = bank.findIndex((p) => p[1] > z);
    if (i <= 0) return;
    const [a, b] = bank[i - 1], [x, end] = bank[i];
    return a + (x - a) * (z - b) / (end - b);
  }
  for (const bank of [west, east]) bank.sort((a, b) => a[1] - b[1]);
  const section = (z, scale) => {
    const l = bankAt(west, z), r = bankAt(east, z);
    if (l === undefined || r === undefined || r - l < 0.55) return;
    const mid = (l + r) / 2, half = (r - l) * scale / 2;
    return [[mid - half, z], [mid + half, z]];
  };
  // Leave the crossings, the garage turn and the mouths of Bute,
  // Charlotte, Freemason and Market flush with the roadway.
  for (const [from, to] of [[-263, -180], [-124, -19], [14, 66], [106, 217], [264, 375]]) {
    medianIsland(from, to, section, grass, kerbs, mass);
  }
  // Brick aprons and a concrete path to Little Hall. These sit
  // below the mapped sidewalk, along with the exhibition paving.
  brick.shape([[123, 32], [134, 32], [151, 58], [173, 87], [165, 92], [124, 92]]);
  walks.shape([[124, 49], [145, 50], [157, 67], [124, 74]]);
  walks.ribbon([[124, 62], [158, 61]], 4.25, false);
  brick.shape([[78.3, -73], [84.6, -81.2], [94.4, -55.2], [87.2, -51.8]]);
}
