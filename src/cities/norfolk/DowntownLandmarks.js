import { Mesh } from 'three';
import { epworthStone } from './materials.js';
import { STREET } from './landmarks/Podium.js';
import { epworth, epworthWalls } from './landmarks/Epworth.js';
import { andrews } from './landmarks/Andrews.js';

// Share the pavilion download, but build each facade in footprint order
// while the street's masonry, glazing and shadow batches are still open.
export { buildPavilion } from './landmarks/PerryPavilion.js';

// These builders also contribute to the street and shared building
// batches before their own textured panels are ready for installation.
export { Granby } from './landmarks/Granby.js';
export { addAutoRow } from './landmarks/AutoRow.js';
export { youngWalks } from './props/YoungWalks.js';
export { Brambleton, brambletonGround } from './landmarks/Brambleton.js';
export { addEastBrambleton, eastCorner } from './landmarks/EastBrambleton.js';

// The limestone batch extends from the courthouse to the Custom House.
export { customHouse, customHouseId } from './landmarks/CustomHouse.js';

// Set out the avenues and courts using the same crossings as the southern paths.
export { arenaGardens, arenaRoad, brambletonStreet, hotelTerrace, courtDrive, hotelLoop, northCourt, poseyDrive,
  pressAisle, hotelAvenue, scopeAvenue, westboundApproach, scopeDrives, stationDrive } from './BrambletonStreet.js';
export { hotelVerge, monticelloNorth, olneyFork, starkeRoad } from './MonticelloNorth.js';
export { GREEN, garageLane, greenCrossing, greenPaths, greenStreets, greenTerrace } from './MacArthurGreen.js';
export { boulevards } from './Boulevards.js';

// The southern paths and facades use the same row plan. The remaining
// edges also contribute to the street's material batches in footprint order.
export { southWalks } from './props/SouthWalks.js';
export { southEdge } from './landmarks/SouthEdge.js';
export { westEdge } from './landmarks/WestEdge.js';
export { eastEdge, marinerReturn } from './landmarks/EastEdge.js';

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
