// Charlotte's corners and Boush's turn pockets share the same curb layout.
// Read the road exclusions first, then assemble both streets in paint order.
export {
  boushStreet, townPointLane, harbourDrive, bankLanes, exchangeLanes, greensLanes,
  mewsLanes, studioApproach, yorkAisle, yorkLoadingLane,
} from './BoushStreet.js';
export { boushGardens } from './props/BoushGardens.js';
export { addCharlotte, charlottePaving } from './landmarks/Charlotte.js';
export { stationPlanting } from './landmarks/FireStation.js';
export { academyId, academyGarden, buildAcademy } from './landmarks/NorfolkAcademy.js';

// These footprints also serve the collision pass after the facades are built.
export { bankFootprint, bankId } from './landmarks/BoushBank.js';
export { hotelFootprint, residenceInn } from './landmarks/BoushGateway.js';
