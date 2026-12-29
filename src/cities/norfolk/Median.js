import { FRONTAGE } from './materials.js';

// Sample both kerbs at the same station. Ease the planting down to a
// rounded nose over the final two metres before each crossing.
export function medianIsland(start, end, section, grass, kerbs, mass, gutter) {
  const left = [], right = [];
  function course(t, scale = 1) {
    const pair = section(t, scale);
    if (!pair) return;
    left.push(pair[0]);
    right.push(pair[1]);
  }
  for (let i = 0; i < 6; i++) {
    const t = i * Math.PI / 12;
    course(start + 2 * (1 - Math.cos(t)), Math.sin(t));
  }
  for (let t = start + 2; t < end - 2; t += 2) course(t);
  for (let i = 6; i >= 0; i--) {
    const t = i * Math.PI / 12;
    course(end - 2 * (1 - Math.cos(t)), Math.sin(t));
  }
  const loop = [...left, ...right.slice(1, -1).reverse()];
  if (loop.length < 3) return [[], []];
  grass.shape(loop);
  kerbs.ribbon([...loop, loop[0]], 0.47);
  // Adjacent lengths share their end sections, including around
  // the two radiused noses. This keeps daylight out of the joints.
  const normal = loop.map(([x, z], i) => {
    const [u, v] = loop[(i + 1) % loop.length];
    const length = Math.hypot(u - x, v - z);
    return [(v - z) / length, (x - u) / length];
  });
  const joints = loop.map(([x, z], i) => {
    const [a, b] = normal[(i + loop.length - 1) % loop.length], [c, d] = normal[i];
    const scale = 1 / (1 + a * c + b * d);
    return (w) => [x + w * (a + c) * scale, z + w * (b + d) * scale];
  });
  joints.forEach((p, i) => {
    const q = joints[(i + 1) % loop.length];
    const strip = (w) => [p(w), q(w), q(-w), p(-w)];
    mass.loft(strip(0.154), strip(0.128), 0, 0.108, FRONTAGE.cornice, { cap: true });
    gutter?.(mass, p, q);
  });
  return [left, right];
}

// Carry the dished channel around both noses. Use the kerb's mitres
// so each pour meets its neighbour through the changing radius.
export function arenaGutter(mass, start, end) {
  const strip = (inner, outer) => [start(outer), end(outer), end(inner), start(inner)];
  mass.loft(strip(0.15, 0.37), strip(0.15, 0.34), 0, 0.012, FRONTAGE.roofs[1], { cap: true });
  mass.loft(strip(0.15, 0.28), strip(0.13, 0.16), 0.012, 0.065, FRONTAGE.cornice, { cap: true });
}

// The Tide shares Monticello south of Charlotte. Tracks flare around
// the boarding island, then come together again beyond Freemason.
export const trackBedWidth = 3.04;
export const tideAlignment = [
  [-86.4, 127.5, 1.95], [-85.6, 143, 2.06], [-85.12, 172, 3.42],
  [-84.8, 187, 3.56], [-83.82, 265, 3.56], [-83.8, 280, 3.45],
  [-83.74, 315, 1.94], [-83.7, 330, 1.84], [-82.7, 429.9, 1.84],
  // Past the cinema drop-off the two lanes swing east together.
  [-82.34, 453, 1.84], [-82.09, 471, 1.84], [-81.62, 523, 1.84],
  [-80.86, 583, 1.84], [-80.5, 620, 1.84],
];

// Carry the lane all the way to the brick rail bed. Both the
// yellow line and the asphalt follow this edge as the tracks part.
function trackWidth(road, z, side) {
  const half = road.width / 2;
  if (z < 125 || z > 265) return half;
  const i = tideAlignment.findIndex(([, end]) => end >= z);
  const [a, b, gap] = tideAlignment[Math.max(0, i - 1)], [x, end, width] = tideAlignment[i];
  const t = i ? (z - b) / (end - b) : 0;
  const rail = a + (x - a) * t + side * (gap + (width - gap) * t + trackBedWidth / 2);
  const j = road.pts.findIndex(([, v]) => side * (z - v) >= 0);
  if (j <= 0) return half;
  const [u, v] = road.pts[j - 1], [r, s] = road.pts[j];
  const centre = u + (r - u) * (z - v) / (s - v);
  return Math.max(half, side * (centre - rail) + 0.06);
}

// Half widths from the way centre, first towards the footway and then
// towards the median. North of Brambleton the turn lanes are all on
// the inside. A symmetric five-lane ribbon would cover the west walk.
function ease(z, a, b) {
  const t = Math.min(1, Math.max(0, (z - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function stationTree({ at: [x, z] }) {
  return x > -73 && x < -70 && z > 165 && z < 263;
}

// Tight corners inside the station parking bay, broader shoulders
// on the two projecting brick walks. The line between the circle
// centres passes through their common tangent point.
export function stationBay(z) {
  const depth = 2.12, inner = 1.27, outer = 1.78;
  const sum = inner + outer;
  const length = Math.sqrt(depth * (2 * sum - depth));
  const t = Math.max(220.3 - z, z - 252.8, 0);
  if (t >= length) return 0;
  if (t < length * inner / sum) return depth - inner + Math.sqrt(inner ** 2 - t ** 2);
  return outer - Math.sqrt(outer ** 2 - (length - t) ** 2);
}

export function boulevardSection(road, z) {
  const half = road.width / 2;
  switch (road.id) {
    // The northbound outside lane tapers at the Bute crossing.
    // Carry both the stripe and the asphalt inside the apartment walk.
    case 1062816105: {
      // Meet the narrower three-lane link at Wood without a square
      // shoulder projecting past its edge line.
      const setback = (1.43 - 0.74 * ease(z, 16, 48)) * ease(z, 0.8, 13) + 0.985 * ease(z, 62.18, 64.96);
      return [half - setback, half];
    }
    // Southbound Monticello passes within 2.8 m of the Assembly
    // frontage. Narrow the outside of the lane to leave a through-walk.
    case 794634701: {
      const taper = ease(z, 130, 156);
      return [half - taper * (1.66 - 0.47 * ease(z, 211, 263)), trackWidth(road, z, -1)];
    }
    case 1585467994:
      return [half + stationBay(z), trackWidth(road, z, 1)];
    case 619538114:
      return [half - 0.87 * ease(z, -267, -238), half + 3.35 * ease(z, -255, -226)];
    case 1355600007:
      return [4.55 - 0.53 * ease(z, -199, -173), half];
    // Bring the outer gutter around Scope's exhibition forecourt.
    // Ease back to the surveyed width at both boulevard crossings.
    case 47973225: {
      const inset = 0.38 * ease(z, -117, -85) * (1 - ease(z, -48, -21));
      return [half - inset, half];
    }
    case 47973224: {
      const h = half + 1.675 * ease(z, -221, -249);
      return [h, h];
    }
    case 1477357010: {
      const h = half + 1.675 * ease(z, 160, 120);
      return [h, h];
    }
    // At the Rotunda the mapped centreline hugs the sidewalk. Fit
    // the two extra southbound lanes towards the median and recover
    // the full outside width as the Market Street slip lane opens.
    case 1477357012:
    case 690929588:
    case 1064331020: {
      const split = ease(z, 246, 267.95);
      const bend = ease(z, 290, 313);
      const release = ease(z, 335, 355);
      const outer = 5.45 + 0.91 * bend, inner = 9.825 - 0.41 * bend;
      const width = target => 5.425 + split * (target - 5.425 + release * (8.775 - target));
      return [width(outer), width(inner)];
    }
    // At the churchyard the first extra lane opens on the median
    // side. Only flare the outer lane once the walk turns into the yard.
    case 1493537471:
    case 690929536: {
      const outer = 5.425 + 0.38 * ease(z, 466, 515) + 2.97 * ease(z, 531, 553);
      return [outer, 5.425 + 3.35 * ease(z, 466, 499)];
    }
    // Boush gains a pair of northbound lanes at York. Across the
    // divider, southbound traffic gains a turn lane approaching Bute.
    case 277422288: {
      const h = half - 3.35 * ease(z, 45, 75.22);
      return [h, h];
    }
    case 555199920: {
      const h = half + 1.25 * ease(z, 56, 82.09);
      return [h, h];
    }
    default: return null;
  }
}

// Offset along the local normal. Adjacent segments share a common
// tangent at their join, including the short links at the intersections.
export function carriagewayEdges(road) {
  const { pts, width } = road;
  const left = [], right = [];
  const slope = (i) => {
    if (i === 0 && road.id === 1493537471) return -0.086;
    if ((i === 0 && road.id === 690929536) || (i === pts.length - 1 && road.id === 1493537471)) return -0.17;
    // Keep the normals common at the two way splits along the bend.
    if ((i === 0 && road.id === 690929588) || (i === pts.length - 1 && road.id === 1477357012)) return 0.69;
    if ((i === 0 && road.id === 1064331020) || (i === pts.length - 1 && road.id === 690929588)) return 0.32;
    const [a, b] = pts[Math.max(0, i - 1)], [x, z] = pts[Math.min(i + 1, pts.length - 1)];
    return (x - a) / (z - b);
  };
  const sign = Math.sign(pts.at(-1)[1] - pts[0][1]);
  for (let j = 1; j < pts.length; j++) {
    const [a, b] = pts[j - 1], [x, z] = pts[j];
    const n = Math.ceil(Math.hypot(x - a, z - b) / 2);
    // Sample the tight station returns at most a quarter metre apart.
    // The long straight portions keep their usual spacing.
    const sample = t => {
      const station = b + t * (z - b);
      const k = slope(j - 1) * (1 - t) + slope(j) * t;
      const u = sign / Math.hypot(1, k);
      const at = (d) => [a + (x - a) * t + d * u, station - d * u * k];
      const [outer, inner] = boulevardSection(road, station) ?? [width / 2, width / 2];
      left.push((extra) => at(inner + extra));
      right.push((extra) => at(-outer - extra));
    };
    if (j === 1) sample(0);
    for (let i = 1; i <= n; i++) {
      if (road.id === 1585467994 && stationBay(b + (i - 1) / n * (z - b)) !== stationBay(b + i / n * (z - b))) {
        for (let step = 1; step < 8; step++) sample((i - 1 + step / 8) / n);
      }
      sample(i / n);
    }
  }
  // At the parking returns the curb turns independently of the road
  // axis. Bisect the adjoining segments so the gutter, granite and
  // brick courses keep their true widths through both arcs.
  if (road.id === 1585467994) {
    const edge = right.map(at => at(0));
    const normal = ([x, z], [u, v]) => {
      const length = Math.hypot(u - x, v - z);
      return [(z - v) / length, (u - x) / length];
    };
    for (let i = 1; i < edge.length - 1; i++) {
      const [x, z] = edge[i];
      if (z < 215 || z > 258 || (z > 221 && z < 252)) continue;
      const [a, b] = normal(edge[i - 1], edge[i]), [c, d] = normal(edge[i], edge[i + 1]);
      const scale = 1 / (1 + a * c + b * d);
      right[i] = offset => [x + offset * scale * (a + c), z + offset * scale * (b + d)];
    }
  }
  return { left, right, sign };
}

// Replace the constant-width asphalt only on the flaring links.
export function paveApproach(road, kerbs, roadway) {
  if (!boulevardSection(road, road.pts[0][1])) return false;
  const { left, right } = carriagewayEdges(road);
  for (const [layer, extra] of [[kerbs, 0.28], [roadway, 0]]) {
    const contour = (at) => at(extra);
    layer.shape([...left.map(contour), ...right.map(contour).reverse()]);
    if (road.id === 690929536) layer.disc(...road.pts.at(-1), road.width / 2 + extra);
  }
  return true;
}

export function medianSection(west, east) {
  // Sample the facing gutters at the same northing, not at the same
  // distance along each carriageway. Their lengths differ on the curve.
  function bankAt(bank, z) {
    const i = bank.findIndex((p) => p[1] > z);
    if (i <= 0) return;
    const [a, b] = bank[i - 1], [x, end] = bank[i];
    return a + (x - a) * (z - b) / (end - b);
  }
  for (const bank of [west, east]) bank.sort((a, b) => a[1] - b[1]);
  return (z, scale) => {
    const l = bankAt(west, z), r = bankAt(east, z);
    if (l === undefined || r === undefined || r - l < 0.55) return;
    const mid = (l + r) / 2, half = (r - l) * scale / 2;
    return [[mid - half, z], [mid + half, z]];
  };
}
