// Station geometry shares the walking frame. Driveway cuts and the
// carriageway return only enter with the road builders.
export { at, first, last, run, rise, half, platformRise } from './MonticelloFloor.js';

export const assemblyDrive = 408722016;

// The straight mapped centreline puts the edge of a full-width
// carriageway inside the south stair of 435. Shift both banks together
// around the projection, then splay the mouth into southbound Monticello.
export const warehouseDrive = 408722013;
// Shared tangent on the far side of Webster's 7.5 m turning head.
export const websterReturn = ([x, z]) => [x, z + 3.96];
