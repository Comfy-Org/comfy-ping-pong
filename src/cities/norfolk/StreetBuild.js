import { chart } from './chart.js';
import { BlockMassing, Flat, Massing } from './geometry.js';
import { Parts } from './landmarks/parts.js';
import { FRONTAGE, TONES, entranceGlass, pool, shopGlass, towerGlass, trafficFinishes } from './materials.js';
import * as layout from './plan.js';
import { Shadows } from './Shadows.js';
import { streetChunks } from './streetChunks.js';

// Bring the plan and chart in with the builders at ready(). A stream
// can also request the same chart before the first street is built.
export async function prepareStreet(street) {
  const shadows = new Shadows(), mass = new BlockMassing();
  const chunks = streetChunks(street, shadows, [], mass);
  await chunks.prefetch();
  return {
    chunks, shadows, mass, layout, chart, Flat, Massing, Parts, FRONTAGE, TONES, entranceGlass,
    // Only these factories are needed again when entering the street.
    finishes: { pool, shopGlass, towerGlass, trafficFinishes },
  };
}
