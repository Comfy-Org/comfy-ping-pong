import { CityMap } from '../CityMap.js';
import { collectWalls, installBuildings } from './BlockBuild.js';
import { chart } from './chart.js';
import { createDaylight } from './Daylight.js';
import { BEARING, WALK } from './frame.js';
import { BlockMassing, Flat, Massing } from './geometry.js';
import { Parts } from './landmarks/parts.js';
import { pool, shopGlass, towerGlass, trafficFinishes } from './materials.js';
import * as layout from './plan.js';
import { Shadows } from './Shadows.js';
import { streetChunks } from './streetChunks.js';
import { STOPS } from './tour.js';

// Load the player's map and styles with the street, leaving the stream
// free to request just the chart.
function makeMap(street) {
  return new CityMap({
    explore: street.explore, stops: STOPS, north: BEARING, chart: chart(),
    road: { ...WALK, is: (x, z) => street.roadAt(x, z) },
  });
}

// Keep plaza assembly with the district download. The hall sets the stair
// limits and the gardens finish the bench rows before the fittings are cast.
async function installPlaza(street) {
  const { chunks } = street;
  const { PLAZA } = layout;
  await chunks.preloadIds(['arena', 'pavilion', 'hall']);
  street.arena = chunks.get('arena');
  street.hall = chunks.get('hall');
  street.colliders.push(...chunks.get('pavilion').colliders);
  if (PLAZA) {
    street.podium = await chunks.preloadId('plaza-podium', street.hall?.box);
    street._plaza = (await chunks.preloadId('plaza-paving')).group;
  }
  const { arena } = street;
  street.gardens = PLAZA && (await chunks.preloadId('plaza-gardens', arena)).gardens;
  const { gardens } = street;
  await chunks.preloadId('benches-chrysler');
  if (gardens) {
    await chunks.preloadId('plaza-lawns', gardens.lawns);
    await chunks.preloadId('plaza-bands', gardens.bands);
    await chunks.preloadId('pool-apron', gardens.paving.brick);
  }
  // Both landings paint their stone before the joints, in footprint order.
  if (gardens || arena) {
    const paving = gardens?.paving;
    await chunks.preloadId('plaza-stone', Flat.join(paving?.slabs, arena?.apron));
    await chunks.preloadId('plaza-joints', Flat.join(paving?.seams, arena?.joints));
  }
}

// Bring the plan and chart in with the builders at ready(). A stream
// can also request the same chart before the first street is built.
export async function prepareStreet(street) {
  const shadows = new Shadows(), mass = new BlockMassing();
  const chunks = streetChunks(street, shadows, [], mass);
  await chunks.prefetch();
  return {
    chunks, shadows, mass, layout, makeMap, createDaylight, Flat, Massing, Parts,
    installBuildings: (bays, districts) => installBuildings(street, mass, shadows, bays, districts),
    installPlaza: () => installPlaza(street),
    collectWalls: districts => collectWalls(street, districts),
    // Only these factories are needed again when entering the street.
    finishes: { pool, shopGlass, towerGlass, trafficFinishes },
  };
}
