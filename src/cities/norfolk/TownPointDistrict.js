import { watersideWaterfront } from './landmarks/WatersideWaterfront.js';

// The shoreline, promenade, stage and fountains feed shared draws in
// street order. Fetch their builders once and install each site separately.
export { waterfront } from './WaterfrontLayout.js';
export { watersideBuildings } from './landmarks/WatersideWaterfront.js';
export { promenade } from './Promenade.js';
export { parkFurniture } from './props/TownPointFurniture.js';
export { bandShell } from './landmarks/TownPointStage.js';
export { northGate, watersideLanding } from './landmarks/TownPointFountains.js';

// Keep the original paint order, even where the pier covers the quay.
// Only the finished meshes survive this stage.
export function installWaterfront(chunks, mass) {
  const base = [];
  const { asphalt, riverWalk, gardens, flags, pier } = watersideWaterfront(mass, (...layer) => base.push(layer));
  return chunks.preloadLayers([
    ['waterfront-ground', base],
    ['waterfront-drives', asphalt],
    ['river-walk', riverWalk],
    ['garden-walks', gardens],
    ['quay-decks', flags],
    ['boarding-pier', pier],
  ]);
}

// The seating pads and stage join the shared massing after the street.
export async function installPark(chunks) {
  const [, , north, landing] = await chunks.preloadLayers([
    ['town-point-furniture'], ['town-point-stage'],
    ['north-gate-fountain'], ['waterside-landing-fountain'],
  ]);
  return (time, camera) => {
    north.update(time, camera);
    landing.update(time, camera);
  };
}
