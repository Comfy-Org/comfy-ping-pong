// Shared footprints for the floor builder and the furniture placement script (metres).
export const HALL = { minX: -4.2, maxX: 15.6, minZ: -20.5, maxZ: -6.6 };
export const WINDOW_RETURN = { x: 2.05, z: -10.35 };
export const KITCHEN = { minX: 8.4, maxX: HALL.maxX, minZ: -17.4, maxZ: -11.1 };
export const GLASS_ROOMS = [
  { minX: KITCHEN.minX, maxX: HALL.maxX, minZ: KITCHEN.maxZ, maxZ: -8.35 },
  { minX: KITCHEN.minX, maxX: HALL.maxX, minZ: HALL.minZ, maxZ: KITCHEN.minZ },
];
export const COLUMNS = [[2.35, -11.8], [2.35, -15.8], [5.35, -11.8], [5.35, -15.8]];
