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
  await chunks.preloadIds(['arena', 'pavilion', 'hall']);
  street.arena = chunks.get('arena');
  street.hall = chunks.get('hall');
  street.colliders.push(...chunks.get('pavilion').colliders);
  const { arena } = street;
  if (layout.PLAZA) {
    const [podium, paving, plaza] = await chunks.preloadLayers([
      ['plaza-podium', street.hall?.box],
      ['plaza-paving'],
      ['plaza-gardens', arena],
    ]);
    street.podium = podium;
    street._plaza = paving.group;
    street.gardens = plaza.gardens;
  } else street.gardens = null;
  const { gardens } = street;
  const layers = [['benches-chrysler']];
  if (gardens) {
    layers.push(
      ['plaza-lawns', gardens.lawns],
      ['plaza-bands', gardens.bands],
      ['pool-apron', gardens.paving.brick],
    );
  }
  // Both landings paint their stone before the joints, in footprint order.
  if (gardens || arena) {
    const paving = gardens?.paving;
    layers.push(
      ['plaza-stone', Flat.join(paving?.slabs, arena?.apron)],
      ['plaza-joints', Flat.join(paving?.seams, arena?.joints)],
    );
  }
  await chunks.preloadLayers(layers);
}

// Bring the plan and chart in with the builders at ready(). A stream
// can also request the same chart before the first street is built.
export async function prepareStreet(street) {
  const shadows = new Shadows(), mass = new BlockMassing();
  const chunks = streetChunks(street, shadows, [], mass);
  // The manifest shares two downloads. Request each once before the
  // first build slot, then install the individual layers in street order.
  const [downtown, roads] = await Promise.all([
    chunks.prefetchId('buildings'), chunks.prefetchId('street-asphalt'),
  ]);
  const districts = { downtown, roads };
  // Wait for the first build slot and any pedestrian module in Ground.
  return (haze, span) => assemble(street, chunks, mass, shadows, districts, haze, span);
}

async function assemble(street, chunks, mass, shadows, districts, haze, span) {
  const { roads } = districts;
  street._enter = enterStreet;
  street.chunks = chunks;
  street.daylight = createDaylight(haze);
  const { hemi, sun, aim, sky } = street.daylight;
  street.hemi = hemi;
  street.sun = sun;
  street._aim = aim;
  street.group.add(hemi, sun, sun.target);
  street._aim(0, 0, span);
  street._skyMesh = sky;
  street.group.add(sky);
  await breathe();
  // The water and the Green keep their own finishes above the solid ground.
  await chunks.preloadLayers([['map-ground'], ['map-water'], ['green-turf']]);
  await breathe();
  await roads.installWaterfront(chunks, mass);
  const { bays, trees } = await installRoads(street, mass, shadows, districts);
  street.parkSpray = await roads.installPark(chunks);
  await breathe();
  const massed = await installBuildings(street, mass, shadows, bays, districts);
  await breathe();
  await installPlaza(street);
  await breathe();
  // The lamp and railing rows contribute shade in this order before the trees.
  await chunks.preloadLayers([
    ['lamps-downtown'], ['railings-granby'], ['railings-quay'], ['railings-marine'], ['railings-landing'],
  ]);
  const sites = [...layout.plan.trees, ...trees, ...(street.arena?.trees ?? []), ...(street.gardens?.trees ?? [])];
  await chunks.preloadLayers([
    ...roads.treeLayers(sites, street.podium?.groundAt, shadows),
    ['contact-shade'],
  ]);
  street.trees = chunks.get('trees-downtown');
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
