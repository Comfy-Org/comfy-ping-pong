import { medianIsland } from './Median.js';

// The westbound roadway gains two approach lanes at St Paul's. Its
// outside edge follows the north sidewalk, offset from the way centre.
// Use the same cross-section for the turn lanes, gutter and median.
const start = 216, join = 170.78;
export function brambletonSection(id, x) {
  if (id !== 1055331186 && (id !== 690929534 || x > start)) return null;
  const t = Math.min(1, Math.max(0, (start - x) / (start - join)));
  const mix = t * t * (3 - 2 * t);
  const north = 5.1 + 0.003 * (x - 100);
  return [3.75 + (north - 3.75) * mix, 3.75 + 3.35 * mix];
}

export function brambletonStreet(roads, { grass, walks, brick }, kerbs, asphalt, mass) {
  const runs = [];
  for (const r of roads) {
    if (r.name !== 'East Brambleton Avenue' || !r.oneWay) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [x, z] = r.pts[i - 1], [u, v] = r.pts[i];
      if (Math.max(x, u) < 103 || Math.min(x, u) > 421 || x === u) continue;
      const slope = (v - z) / (u - x), normal = Math.hypot(1, slope);
      const centre = (t) => z + (t - x) * slope;
      const edge = (t) => {
        const half = brambletonSection(r.id, t)?.[1] ?? r.width / 2;
        return centre(t) + Math.sign(x - u) * (half + 0.16) * normal;
      };
      runs.push({ start: Math.min(x, u), end: Math.max(x, u), edge });

      if (r.id !== 690929534 || u >= start) continue;
      // Extend the two-lane ribbon back to the full width at the join.
      for (const [layer, extra] of [[kerbs, 0.28], [asphalt, 0]]) {
        const left = [], right = [];
        for (let j = 0; j <= 30; j++) {
          const t = u + (start - u) * j / 30;
          const [north, south] = brambletonSection(r.id, t);
          const at = (d) => [t - slope * d / normal, centre(t) + d / normal];
          left.push(at(-north - extra));
          right.push(at(south + extra));
        }
        layer.shape([...left, ...right.reverse()]);
      }
    }
  }

  // Stop short of the St Paul's zebra and the mouth of Posey Lane.
  for (const [from, to] of [[104, 274], [288, 420]]) {
    medianIsland(from, to, (x, scale) => {
      const edges = runs.filter((r) => x >= r.start && x < r.end).map((r) => r.edge(x));
      if (edges.length !== 2) return;
      const mid = (edges[0] + edges[1]) / 2, half = Math.abs(edges[1] - edges[0]) * scale / 2;
      return [[x, mid - half], [x, mid + half]];
    }, grass, kerbs, mass);
  }

  // A flush paver strip between the narrow carriageway and sidewalk,
  // and a short walk through the lawn to the Murray Center entrance.
  brick.ribbon([[213, -202], [342.8, -236.6], [393.7, -250.3], [420, -257.1]], 2.4, false);
  grass.shape([[246, -178.7], [244.6, -187], [278.5, -196], [282, -172], [268, -172]]);
  walks.ribbon([[258.17, -182.06], [256, -190.06]], 3.15, false);
}
