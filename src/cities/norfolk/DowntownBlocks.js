import { Group, LineSegments, Mesh } from 'three';
import { indexStaticSegments, indexStaticTriangles } from '../shared/StaticTriangles.js';
import { massing, outline, planterFinish, towerGlass } from './materials.js';
import { STREET } from './landmarks/Podium.js';

// The approaches and the nearby blocks use the same curb layouts.
export { boulevardIslands, hallApproach, hallDrive, garageDrive, rotundaApproach } from './SaintPauls.js';
export { northEdge } from './landmarks/NorthEdge.js';

// The towers and western returns share the roof, brick and stone batches.
// Fetch their builders with the block layout before walking the footprints.
export { addSkyline } from './landmarks/Skyline.js';
export { westEdge } from './landmarks/WestEdge.js';
export { customHouse, customHouseId } from './landmarks/CustomHouse.js';

// Collect these facades in footprint order before sealing the two citywide draws.
export { addFrontage, distantFront, facesPlaza, wallTones } from './landmarks/Frontage.js';
export { bendFootprint } from './landmarks/FreemasonBend.js';
export { parishFootprint, parishId } from './landmarks/ParishHall.js';
export { garageId as watersideDeckId, garageWalls } from './landmarks/WatersideHall.js';
export { hagueCenter, hagueId } from './landmarks/HagueCenter.js';
export { addDowntown } from './landmarks/Downtown.js';
export { broadcastBlock, westOffice } from './landmarks/BroadcastBlock.js';
export { martin } from './landmarks/Martin.js';
export { martinsLane } from './landmarks/MartinsLane.js';

// Boush and the Exchange block contribute to the same reflection batch.
export { addBoush } from './landmarks/Boush.js';
export { addExchangeBlock } from './landmarks/Exchange.js';

// The Myers courtyard shares its layout with the facade, but its stones
// need a separate draw without the building material's depth bias.
export { myersCourt } from './landmarks/FreemasonCorner.js';

export function buildCrossingFlags(paving) {
  if (paving.empty) return { group: new Group() };
  const group = new Mesh(paving.geometry(), planterFinish());
  group.name = 'Saint Pauls crossing flags';
  group.receiveShadow = true;
  group.position.y = STREET;
  return { group };
}

export function buildBlocks(mass) {
  if (mass.empty) return { group: new Group() };
  const group = new Mesh(mass.geometry(), massing());
  group.name = 'buildings';
  group.castShadow = group.receiveShadow = true;
  group.frustumCulled = false;
  group.position.y = STREET;
  return { group };
}

export function buildOutlines(mass) {
  if (!mass.lines.length) return { group: new Group() };
  const group = new LineSegments(indexStaticSegments(mass.edges()), outline());
  group.name = 'building outlines';
  group.renderOrder = 1;
  group.frustumCulled = false;
  group.position.y = STREET;
  return { group };
}

export function buildTowerGlass(panes) {
  if (panes.empty) return { group: new Group() };
  const glass = new Mesh(indexStaticTriangles(panes.geometry()), towerGlass());
  glass.name = 'Monticello, Granby and Rotunda glazing';
  glass.receiveShadow = true;
  glass.position.y = STREET;
  return { group: glass, glass };
}
