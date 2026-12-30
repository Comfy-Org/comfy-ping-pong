import { Group, Mesh } from 'three';
import { epworthStone, towerGlass } from './materials.js';
import { STREET } from './landmarks/Podium.js';
import { epworth, epworthWalls } from './landmarks/Epworth.js';
import { andrews } from './landmarks/Andrews.js';

// Share the pavilion download, but build each facade in footprint order
// while the street's masonry, glazing and shadow batches are still open.
export { buildPavilion } from './landmarks/PerryPavilion.js';

// These builders also contribute to the street and shared building
// batches before their own textured panels are ready for installation.
export { Granby } from './landmarks/Granby.js';
export { granbyCorners } from './landmarks/GranbyCorners.js';
export { addAutoRow } from './landmarks/AutoRow.js';
export { Brambleton, brambletonGround } from './landmarks/Brambleton.js';
export { addEastBrambleton, eastCorner } from './landmarks/EastBrambleton.js';

// The limestone batch extends from the courthouse to the Custom House.
export { addSkyline } from './landmarks/Skyline.js';
export { customHouse, customHouseId } from './landmarks/CustomHouse.js';

// Boush and the Exchange block contribute to the same reflection batch.
export { addBoush } from './landmarks/Boush.js';
export { addExchangeBlock } from './landmarks/Exchange.js';

// The southern paths and facades use the same row plan. All four
// edges contribute to the street's material batches in footprint order.
export { southWalks } from './props/SouthWalks.js';
export { northEdge } from './landmarks/NorthEdge.js';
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

export function buildTowerGlass(panes) {
  if (panes.empty) return { group: new Group() };
  const glass = new Mesh(panes.geometry(), towerGlass());
  glass.name = 'Monticello, Granby and Rotunda glazing';
  glass.receiveShadow = true;
  glass.position.y = STREET;
  return { group: glass, glass };
}
