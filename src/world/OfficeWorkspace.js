// Game-space metres. The sketch fixes adjacencies, while the table and working lift
// anchor the dimensions. The long desk wing turns at the lounge into the return wing.
export const HALL = { minX: -14.3, maxX: 7.5, minZ: -38.4, maxZ: -6.6 };
export const KITCHEN = { minX: -8.3, maxX: -1.1, minZ: -27.8, maxZ: -21.5 };
export const RETURN_WING = { ...HALL, maxZ: KITCHEN.minZ };
// These two spaces face the return desks between the kitchen and the rear lift door.
export const RETURN_MEETING = { minX: KITCHEN.maxX, maxX: 2.15, minZ: RETURN_WING.maxZ, maxZ: RETURN_WING.maxZ + 3.45 };
export const RETURN_SPACE = { ...RETURN_MEETING, minX: RETURN_MEETING.maxX, maxX: 4.5 };
export const LOUNGE = { ...RETURN_WING, maxX: -8.8 };
export const LANDING = { minX: -4.2, maxX: 3.2, minZ: -8.45, maxZ: HALL.maxZ };
export const CORNER_ROOM = { minX: -8.7, maxX: LANDING.minX, minZ: -10.2, maxZ: HALL.maxZ, door: [-9.55, -8.45] };
export const GLASS_ROOMS = [[-14.2, -10.6], [-17.65, -14.2], [KITCHEN.maxZ, -17.65]].map(([minZ, maxZ]) => ({
  minX: -3.3, maxX: 3.2, minZ, maxZ,
}));
export const LONG_WING = { minX: HALL.minX, maxX: GLASS_ROOMS[0].minX, minZ: KITCHEN.maxZ, maxZ: CORNER_ROOM.minZ };
export const KITCHEN_AISLE = { minX: HALL.minX, maxX: KITCHEN.minX, minZ: KITCHEN.minZ, maxZ: KITCHEN.maxZ };
export const ENTRY_AISLE = { ...LANDING, minZ: CORNER_ROOM.minZ, maxZ: LANDING.minZ };
export const HEAD_AISLE = { minX: LONG_WING.maxX, maxX: LANDING.maxX, minZ: GLASS_ROOMS[0].maxZ, maxZ: ENTRY_AISLE.minZ };
export const DESK_AREAS = [ENTRY_AISLE, HEAD_AISLE, LONG_WING, KITCHEN_AISLE, RETURN_WING];
export const COLUMNS = [[-12.5,-12.2], [-12.5,-17.4], [-12.5,-22.6], [2,-37.5]];
