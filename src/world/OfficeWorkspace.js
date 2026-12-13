// Game-space metres. The sketch fixes adjacencies, while the table and working lift
// anchor the dimensions. The long desk wing turns at the lounge into the return wing.
export const HALL = { minX: -8.7, maxX: 7.5, minZ: -33, maxZ: -6.6 };
export const KITCHEN = { minX: -2.7, maxX: 4.5, minZ: -27.8, maxZ: -21.5 };
export const RETURN_WING = { ...HALL, maxZ: KITCHEN.minZ };
export const LOUNGE = { ...RETURN_WING, maxX: -4.8 };
export const LANDING = { minX: -4.2, maxX: 3.2, minZ: -8.45, maxZ: HALL.maxZ };
export const CORNER_ROOM = { minX: HALL.minX, maxX: LANDING.minX, minZ: -10.2, maxZ: HALL.maxZ, door: [-9.55, -8.45] };
export const GLASS_ROOMS = [[-14.2, -10.6], [-17.65, -14.2], [KITCHEN.maxZ, -17.65]].map(([minZ, maxZ]) => ({
  minX: 0, maxX: 3.2, minZ, maxZ,
}));
export const LONG_WING = { minX: HALL.minX, maxX: GLASS_ROOMS[0].minX, minZ: KITCHEN.maxZ, maxZ: CORNER_ROOM.minZ };
export const KITCHEN_AISLE = { minX: HALL.minX, maxX: KITCHEN.minX, minZ: KITCHEN.minZ, maxZ: KITCHEN.maxZ };
export const ENTRY_AISLE = { ...LANDING, minZ: CORNER_ROOM.minZ, maxZ: LANDING.minZ };
export const HEAD_AISLE = { minX: LONG_WING.maxX, maxX: LANDING.maxX, minZ: GLASS_ROOMS[0].maxZ, maxZ: ENTRY_AISLE.minZ };
export const DESK_AREAS = [ENTRY_AISLE, HEAD_AISLE, LONG_WING, KITCHEN_AISLE, RETURN_WING];
export const COLUMNS = [[-6.9,-12.2], [-6.9,-17.4], [-6.9,-22.6], [2,-31.8]];
