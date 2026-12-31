import { BlockMassing, Flat, Massing } from './geometry.js';
import { Parts } from './landmarks/parts.js';
import { FRONTAGE, TONES, entranceGlass, pool, shopGlass, towerGlass, trafficFinishes } from './materials.js';
import { Shadows } from './Shadows.js';
import { streetChunks } from './streetChunks.js';

// Keep the street builders and their rendering dependencies out of the
// menu's world import. Start all district downloads together at ready().
export async function prepareStreet(street) {
  const shadows = new Shadows(), mass = new BlockMassing();
  const chunks = streetChunks(street, shadows, [], mass);
  await chunks.prefetch();
  return {
    chunks, shadows, mass, Flat, Massing, Parts, FRONTAGE, TONES, entranceGlass,
    // Only these factories are needed again when entering the street.
    finishes: { pool, shopGlass, towerGlass, trafficFinishes },
  };
}
