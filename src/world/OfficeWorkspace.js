// Game-space metres. The sketch fixes adjacencies, while the table and working lift
// anchor the dimensions. The long desk wing turns at the lounge into the return wing.
export const HALL = { minX: -15.45, maxX: 8.2, minZ: -38.4, maxZ: -6.6 };
export const KITCHEN = { minX: -8.3, maxX: -1.1, minZ: -27.8, maxZ: -21.5 };
export const RETURN_WING = { ...HALL, maxZ: KITCHEN.minZ };
// These two spaces face the return desks between the kitchen and the rear lift door.
export const RETURN_MEETING = { minX: KITCHEN.maxX, maxX: 2.15, minZ: RETURN_WING.maxZ, maxZ: RETURN_WING.maxZ + 3.45 };
export const RETURN_SPACE = { ...RETURN_MEETING, minX: RETURN_MEETING.maxX, maxX: 5.2 };
export const LOUNGE = { ...RETURN_WING, maxX: -8.8 };
export const LANDING = { minX: -4.2, maxX: 3.2, minZ: -8.45, maxZ: HALL.maxZ };
export const ENTRY_DESKS = { minX: -12.8, maxX: LANDING.minX, minZ: -10.2, maxZ: HALL.maxZ };
export const GLASS_ROOMS = [[-14.2, -10.6], [-17.65, -14.2], [KITCHEN.maxZ, -17.65]].map(([minZ, maxZ]) => ({
  minX: KITCHEN.minX, maxX: KITCHEN.minX + 3.4, minZ, maxZ,
}));
export const LONG_WING = { minX: HALL.minX, maxX: GLASS_ROOMS[0].minX, minZ: KITCHEN.maxZ, maxZ: ENTRY_DESKS.minZ };
export const KITCHEN_AISLE = { minX: HALL.minX, maxX: KITCHEN.minX, minZ: KITCHEN.minZ, maxZ: KITCHEN.maxZ };
export const ENTRY_AISLE = { ...LANDING, minZ: ENTRY_DESKS.minZ, maxZ: LANDING.minZ };
export const HEAD_AISLE = { minX: LONG_WING.maxX, maxX: LANDING.maxX, minZ: GLASS_ROOMS[0].maxZ, maxZ: ENTRY_AISLE.minZ };
export const DESK_AREAS = [ENTRY_AISLE, HEAD_AISLE, LONG_WING, KITCHEN_AISLE, RETURN_WING];
export const COLUMNS = [[-15.05,-12.2], [-15.05,-17.4], [-15.05,-22.6], [2,-37.5]];

// Matt faces -Z across the table. Along the long desk aisle, forward is +X.
// Both office sections use the same quarter turn, with separate local origins.
function quarterTurn(originX, originZ) {
  const point = ({ x, z }) => ({ x: originX - z, z: originZ + x });
  const local = ({ x, z }) => ({ x: z - originZ, z: originX - x });
  const bounds = (r) => ({
    ...r, minX: originX - r.maxZ, maxX: originX - r.minZ,
    minZ: originZ + r.minX, maxZ: originZ + r.maxX,
  });
  const place = (group) => {
    group.rotation.y = -Math.PI / 2;
    group.position.set(originX, 0, originZ);
  };
  return { point, local, bounds, place };
}

export const deskWing = quarterTurn(-3.4, -0.7);
export const liftHall = quarterTurn(14.6, 0);
export const TURN = { minX: -4.2, maxX: 3.2, minZ: -10.05, maxZ: -6.6 };
// At 0:30 in the walkthrough the whiteboard stands against a single small glass room.
export const END_MEETING = { ...TURN, maxX: TURN.minX + 3.15, maxZ: TURN.minZ + 2.85 };
// The wood aisle continues past the small glass room to the same window line as the desks.
export const WINDOW_AISLE = {
  minX: END_MEETING.maxX, maxX: TURN.maxX, minZ: deskWing.bounds(ENTRY_DESKS).minZ, maxZ: TURN.minZ,
};
export const BOOTH_X = -5.0;
