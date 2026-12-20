import { FRONTAGE } from './materials.js';
import { medianIsland } from './Median.js';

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
export function boushStreet(roads, { grass, brick, trees, walks }, kerbs, asphalt, mass) {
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
    const [west, east] = medianIsland(start, end, (z, scale) => {
      const pair = runs.filter((r) => z >= r.start && z < r.end).sort((a, b) => a.centre(z) - b.centre(z));
      if (pair.length !== 2) return;
      const [a, b] = pair;
      const l = a.centre(z) + a.half(z) + 0.14, r = b.centre(z) - b.half(z) - 0.14;
      const mid = (l + r) / 2, half = (r - l) * scale / 2;
      return [[mid - half, z], [mid + half, z]];
    }, grass, kerbs, mass);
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
  freemasonCrossing(runs, { brick, grass, walks, kerbs, asphalt, mass });

  // Continue the brick sidewalk to the school doors and across the
  // forecourt beside the sanctuary, stopping at the public walk.
  brick.shape([[-290.5, 205], [-282, 205], [-282, 221], [-259.4, 221], [-259.4, 231.8], [-290.5, 231.8]]);
  brick.shape([[-276.4, 278.7], [-235.7, 278.4], [-235.4, 281.3], [-276.4, 282.1]]);
}

// Follow the outside lane through the turn pockets. Interrupt the raised
// stone at every crosswalk and driveway, including the Abbey's rear lot.
function freemasonCrossing(runs, { brick, grass, walks, kerbs, asphalt, mass }) {
  const { cornice, lintel } = FRONTAGE;
  function curb(side, start, end, verge) {
    const n = Math.ceil((end - start) / 1.5);
    const edge = Array.from({ length: n + 1 }, (_, i) => {
      const z = start + i * (end - start) / n;
      const r = runs.find(run => z >= run.start && z < run.end && side * (run.centre(z) + 306) > 0);
      return [r.centre(z) + side * r.half(z), z];
    });
    const offset = d => edge.map(([x, z]) => [x + d * side, z]);
    const strip = (a, b) => [...offset(a), ...offset(b).reverse()];
    kerbs.shape(strip(-0.12, 0.54));
    mass.block(side > 0 ? strip(0.34, 0) : strip(0, 0.34),
      { top: 0.115, tone: cornice, roof: lintel, edges: false });
    if (verge) grass.shape(strip(0.54, verge));
  }
  curb(-1, 162, 212, 3.75);
  curb(-1, 223.6, 264.9);
  curb(-1, 281, 318.5, 2.58);
  curb(-1, 327, 416, 2.58);
  curb(1, 165, 264.9, 2.4);
  curb(1, 281, 374.6);
  curb(1, 385, 418);

  // Fill the aprons between the mapped walks and the four corner buildings.
  // Carry the two walks around the bend and into the striped crossings.
  brick.shape([[-347.2, 260], [-323, 259.9], [-323, 226.8], [-315, 226.8],
    [-315, 268.8], [-344.2, 268.1], [-344.2, 261], [-347.2, 261]]);
  brick.shape([[-342, 275.6], [-314, 276.1], [-314, 319], [-323, 319], [-323, 282.6], [-342, 282.6]]);
  brick.shape([[-298, 262.2], [-290, 262.1], [-290, 268.6], [-298, 268.6]]);
  brick.shape([[-297, 276.4], [-271, 276.4], [-271, 281.8], [-290.7, 283.2], [-290.7, 288], [-297, 288]]);
  walks.ribbon([[-319.8, 278.5], [-319.9, 276.6]], 2.4, false);
  walks.ribbon([[-320.7, 265.5], [-320.1, 267.6], [-318, 267.6]], 2.4, false);

  // Quarter-circle returns between the straight kerbs. Crossings stay
  // flush, with a narrow gutter beyond the painted lane edges.
  for (const [x, z, sx, sz] of [[-316.1, 269.2, -1, -1], [-314.7, 276.7, -1, 1],
    [-297.8, 269.2, 1, -1], [-296.37, 276.7, 1, 1]]) {
    const r = 4.35, corner = [x - sx * 0.35, z - sz * 0.35];
    const arc = d => Array.from({ length: 13 }, (_, i) => {
      const a = i * Math.PI / 24;
      return [x + sx * (r - d * Math.cos(a)), z + sz * (r - d * Math.sin(a))];
    });
    kerbs.shape([corner, ...arc(r - 0.46)]);
    asphalt.shape([corner, ...arc(r)]);
  }
  // Frame the walk down West Freemason and break up the unpaved
  // through-block areas on either side of the two service lanes.
  brick.shape([[-398.7, 276.1], [-341.8, 275.2], [-341.8, 282], [-398.7, 282.2]]);
  brick.shape([[-398, 263], [-346.5, 262.9], [-346.5, 268.3], [-398, 269.4]]);
  grass.shape([[-393, 308.3], [-382, 307.9], [-379, 296], [-367, 295],
    [-365, 318], [-389, 318], [-393, 314]]);
  grass.shape([[-396.5, 282.1], [-366, 281.2], [-366, 294], [-381.7, 294], [-381.7, 282.6]]);
  grass.shape([[-394.9, 348.1], [-377, 348.1], [-376.3, 400], [-394.9, 400]]);
}
