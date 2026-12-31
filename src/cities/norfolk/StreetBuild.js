import { breathe } from '../../render/Backstage.js';
import { cameraWalls } from '../shared/CameraWalls.js';
import { collectWalls, installBuildings } from './BlockBuild.js';
import { createDaylight } from './Daylight.js';
import { BlockMassing, Flat } from './geometry.js';
import * as layout from './plan.js';
import { installRoads } from './RoadBuild.js';
import { enterStreet } from './StreetSession.js';
import { Shadows } from './Shadows.js';
import { streetChunks } from './streetChunks.js';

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
  // Resolve the prefetched layouts once. Build in street order, sharing
  // the same modules across paving, facades and the collision pass.
  const [blocks, scope, roads, fittings, promenade, downtown] = await Promise.all([
    chunks.prefetchId('buildings'), chunks.prefetchId('scope-verge'),
    chunks.prefetchId('street-kerbs'), chunks.prefetchId('monticello-platform'),
    chunks.prefetchId('granby-promenade'), chunks.prefetchId('green-paths'),
  ]);
  const districts = { blocks, scope, roads, fittings, promenade, downtown };
  // Wait for the first build slot and any pedestrian module in Ground.
  return (haze, span) => assemble(street, chunks, mass, shadows, districts, haze, span);
}

async function assemble(street, chunks, mass, shadows, districts, haze, span) {
  const { roads } = districts;
  street._enter = enterStreet;
  street.chunks = chunks;
  const { hemi, sun, aim, sky } = createDaylight(haze);
  street.hemi = hemi;
  street.sun = sun;
  street._aim = aim;
  street.group.add(hemi, sun, sun.target);
  street._aim(0, 0, span);
  street._skyMesh = sky;
  street.group.add(sky);
  await breathe();
  // Paint the Green above the mapped parks and below the parking lots.
  await chunks.preloadIds(['map-ground', 'map-water', 'map-lawns', 'map-parks', 'green-turf', 'parking-areas']);
  await breathe();
  await roads.installWaterfront(chunks, mass);
  const { bays, trees } = await installRoads(street, mass, shadows, districts);
  street.parkSpray = await roads.installPark(chunks);
  await breathe();
  const massed = await installBuildings(street, mass, shadows, bays, districts);
  await breathe();
  await installPlaza(street);
  await breathe();
  await chunks.preloadIds(['lamps-downtown', 'railings-granby', 'railings-quay', 'railings-marine', 'railings-landing']);
  const { treeLayers } = await chunks.prefetchId('trees-downtown');
  const sites = [...layout.plan.trees, ...trees, ...(street.arena?.trees ?? []), ...(street.gardens?.trees ?? [])];
  await chunks.preloadLayers(treeLayers(sites, street.podium?.groundAt, shadows));
  street.trees = chunks.get('trees-downtown');
  await chunks.preloadId('contact-shade');
  await breathe();
  collectWalls(street, districts);
  street._nearby = cameraWalls(street.colliders, street.camBlocks, { cell: 24, reach: 18, margin: 4 });
  await breathe();
  /** The ground by the metre: what's roadway, and what each place is called (plan.js: lay). */
  street.laid = layout.lay(roads.waterfront.drives);
  await breathe();
  street.group.updateMatrixWorld(true);
  /** What it's made of, for the checks and anyone looking from the console. */
  street.stats = { ...layout.counts(), massed, colliders: street.colliders.length, landmarks: ['Scope Arena', 'Chrysler Hall'].filter((name) => street.group.getObjectByName(name)) };
}
