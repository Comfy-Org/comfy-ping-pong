/**
 * Norfolk for the map in the corner (stream/Minimap.js): the same shapes the scene is built from
 * (plan.js: OpenStreetMap's, which is why the map carries their credit), as the map wants them:
 * `{ pts: [x, z, x, z, …], box: [minX, minZ, maxX, maxZ] }` in the scene's frame, as
 * stream/MapData.js makes San Francisco's.
 *
 * Only shapes are taken. No name from the map data is drawn: the names on the map are tour.js's.
 */
import { shore, waterfront } from './landmarks/WatersideWaterfront.js';
import { plan, SOURCE } from './plan.js';

function shape(points, more) {
  const pts = new Float32Array(points.length * 2);
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  points.forEach(([x, z], i) => {
    pts[2 * i] = x;
    pts[2 * i + 1] = z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  });
  return { pts, box: [minX, minZ, maxX, maxZ], ...more };
}

/** How far the land is drawn (m): well past the map's reach from anywhere a walker can be. */
const LAND = 1400;

let made = null;
/** `{ land, blocks, parks, streets, credit }`: what Minimap.chart() takes. */
export function chart() {
  return (made ??= {
    land: [
      shape([[-LAND, -LAND], [LAND, -LAND], [LAND, 1050], ...shore.slice().reverse(), [-LAND, 650]]),
      shape(waterfront.buildings[0]), // ship in the basin
    ],
    blocks: plan.buildings.map((b) => shape(b.ring)),
    parks: [
      ...plan.areas.filter((a) => a.kind === 'park' || a.kind === 'grass').map((a) => shape(a.ring)),
      ...waterfront.lawns.map(ring => shape(ring)),
    ],
    streets: [
      ...plan.roads.filter((r) => r.kind !== 'service'),
      ...waterfront.drives, ...waterfront.decks, ...waterfront.walks,
    ].map(r => shape(r.pts, { width: r.width })),
    credit: SOURCE.includes('OpenStreetMap') ? '© OpenStreetMap' : '',
  });
}
