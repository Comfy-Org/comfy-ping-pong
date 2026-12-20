import { FRONTAGE } from './materials.js';

// One-lane links narrow gradually at the three turn pockets between
// Bute and College Place. Share the taper between asphalt and paint.
const transitions = new Map([
  // OSM way, wide end (z), direction towards the single lane
  [1492961073, [230, -1]],
  [1061019847, [160.36, 1]],
  [1061019845, [318.34, 1]],
]);

export function flare(id, z) {
  const end = transitions.get(id);
  if (!end) return 0;
  const t = Math.max(0, Math.min(1, 1 - (z - end[0]) * end[1] / 19));
  return 1.25 * t * t * (3 - 2 * t);
}

// The existing centre lines are monotone along the divided blocks.
// Sample both sides at the same station so the median follows the bend.
export function boushStreet(roads, { grass, brick, trees }, kerbs, asphalt, mass) {
  const runs = [];
  for (const r of roads) {
    if (r.name !== 'Boush Street' || !r.oneWay) continue;
    for (let j = 1; j < r.pts.length; j++) {
      const [x, z] = r.pts[j - 1], [u, v] = r.pts[j];
      if (Math.max(z, v) < 125 || Math.min(z, v) > 420 || z === v) continue;
      const centre = (t) => x + (u - x) * (t - z) / (v - z);
      const half = (t) => r.width / 2 + flare(r.id, t);
      runs.push({ start: Math.min(z, v), end: Math.max(z, v), centre, half });
      if (!transitions.has(r.id)) continue;
      const n = Math.ceil(Math.abs(v - z) / 1.4);
      for (let i = 0; i < n; i++) {
        const a = z + i * (v - z) / n, b = z + (i + 1) * (v - z) / n;
        if (!flare(r.id, a) && !flare(r.id, b)) continue;
        const edge = (t, side, extra) => [centre(t) + side * (half(t) + extra), t];
        for (const [layer, extra] of [[kerbs, 0.28], [asphalt, 0]]) {
          layer.shape([edge(a, -1, extra), edge(a, 1, extra), edge(b, 1, extra), edge(b, -1, extra)]);
        }
      }
    }
  }

  // A low chamfered stone rim encloses the planted ground. A second
  // contour leaves room for the gutter. Both turn back at each crossing.
  function island(start, end) {
    const west = [], east = [];
    function course(z, scale = 1) {
      const pair = runs.filter((r) => z >= r.start && z < r.end).sort((a, b) => a.centre(z) - b.centre(z));
      if (pair.length !== 2) return;
      const [a, b] = pair;
      const l = a.centre(z) + a.half(z) + 0.14, r = b.centre(z) - b.half(z) - 0.14;
      const mid = (l + r) / 2, half = (r - l) * scale / 2;
      west.push([mid - half, z]);
      east.push([mid + half, z]);
    }
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 12;
      course(start + 2 * (1 - Math.cos(t)), Math.sin(t));
    }
    for (let z = start + 2; z < end - 2; z += 2) course(z);
    for (let i = 6; i >= 0; i--) {
      const t = i * Math.PI / 12;
      course(end - 2 * (1 - Math.cos(t)), Math.sin(t));
    }
    const loop = [...west, ...east.slice(1, -1).reverse()];
    if (loop.length < 3) return;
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
    });
    // Keep the crossings and turn pockets open. Stagger the crowns
    // away from the view down Freemason and the Epworth entrance.
    for (let i = 9; i < west.length - 8; i += 9) {
      const [x, z] = west[i];
      const at = [(x + east[i][0]) / 2, z];
      trees.push({ id: -1000 - trees.length, at, clearance: 4.1, size: 0.94 });
    }
  }
  island(129, 155);
  island(166, 264);
  island(282, 375);
  island(385, 417);

  // Continue the brick sidewalk to the school doors and across the
  // forecourt beside the sanctuary, stopping at the public walk.
  brick.shape([[-290.5, 205], [-282, 205], [-282, 221], [-259.4, 221], [-259.4, 231.8], [-290.5, 231.8]]);
  brick.shape([[-276.4, 278.7], [-235.7, 278.4], [-235.4, 281.3], [-276.4, 282.1]]);
}
