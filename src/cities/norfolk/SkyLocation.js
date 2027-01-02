import { CORE } from './frame.js';
import { shore } from './WaterfrontFloor.js';

export const location = { latitude:36.846, longitude:-76.288, timeZone:'America/New_York' };
// Follow the downtown floor to the quay. The open river backdrop
// and the land across the channel do not belong to this service area.
export const boundary = [
  [CORE.minX,CORE.minZ], [CORE.minX,CORE.maxZ], [-425,CORE.maxZ], [-425,697],
  ...shore.slice(5,24), [-566,809], [-550,829], [-491,836], ...shore.slice(37,73),
  [140,1089], [140,952], [88,901], [88,CORE.maxZ], [CORE.maxX,CORE.maxZ], [CORE.maxX,CORE.minZ],
];
