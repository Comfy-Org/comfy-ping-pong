import { Mesh } from 'three';
import { epworthStone } from './materials.js';
import { GREEN } from './MacArthurGreen.js';
import { STREET } from './landmarks/Podium.js';
import { epworth, epworthWalls } from './landmarks/Epworth.js';
import { andrews } from './landmarks/Andrews.js';

// The blocks, plaza approaches and courts all contribute to the same
// street layout. Prefetch once, then install in street and podium order.
export * from './DowntownBlocks.js';
export * from './ScopeDistrict.js';

// Share the pavilion download, but build each facade in footprint order
// while the street's masonry, glazing and shadow batches are still open.
export { buildPavilion } from './landmarks/PerryPavilion.js';

// These builders also contribute to the street and shared building
// batches before their own textured panels are ready for installation.
export { Brambleton, brambletonGround } from './landmarks/Brambleton.js';
export { addEastBrambleton, eastCorner } from './landmarks/EastBrambleton.js';

// Set out the avenues and courts using the same crossings as the southern paths.
export { arenaGardens, arenaRoad, brambletonStreet, hotelTerrace, courtDrive, hotelLoop, northCourt, poseyDrive,
  pressAisle, hotelAvenue, scopeAvenue, westboundApproach, scopeDrives, stationDrive } from './BrambletonStreet.js';
export { hotelVerge, monticelloNorth, olneyFork, starkeRoad } from './MonticelloNorth.js';
export { GREEN };
// The base paint shares the stream map’s shoreline and market apron.
export { outline, shore, waterfront } from './WaterfrontLayout.js';
export { greenLampSites } from './props/LampSites.js';
export { garageLane, greenCrossing, greenPaths, greenStreets, greenTerrace } from './MacArthurGreen.js';
export { boulevards } from './Boulevards.js';

// The southern paths and facades use the same row plan. The remaining
// edges also contribute to the street's material batches in footprint order.
export { southEdge } from './landmarks/SouthEdge.js';
export { addBoulevard, bendFront, olneyFront, terraceLawns } from './landmarks/Boulevard.js';

export function buildEpworth(mass, site, shadows) {
  shadows.pad(-286.97, STREET, 256.4, 5.58, 5.58, 0, 0.55);
  const group = new Mesh(epworth(mass, site), epworthStone());
  group.name = 'Epworth granite';
  group.position.y = STREET;
  group.castShadow = group.receiveShadow = true;
  return { group, colliders: epworthWalls(site.ring) };
}

export function buildAndrews(mass, site, shadows, { streetBrick, towerPanes, roofDecks }) {
  const entry = andrews(mass, streetBrick, towerPanes, roofDecks, site, shadows);
  return { group: entry.screens, ...entry };
}
