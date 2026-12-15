// Game-space metres. The sketch fixes adjacencies, while the table and working lift
// anchor the dimensions. The long desk wing turns at the lounge into the return wing.
export const HALL = { minX: -15.45, maxX: 8.2, minZ: -38.4, maxZ: -6.6 };
export const DESK_WIDTH = 1.50; // standing_desk.glb, unscaled
const firstDividerZ = HALL.maxZ - 4.95;
// Centre-to-centre pitch includes the 20 cm partition and 3 cm clearance at each desk end.
const privateOfficePitch = DESK_WIDTH + 0.20 + 2 * 0.03;
const secondDividerZ = firstDividerZ - privateOfficePitch;
export const KITCHEN = { minX: -8.3, maxX: -1.1, minZ: -27.8, maxZ: secondDividerZ - privateOfficePitch };
// The 0:50 reverse and 1:00 kitchen views put the bin pier between the
// rounded end of the island and the dining chairs. Its footprint is estimated.
export const KITCHEN_PIER = { x: -5.25, z: -24.91, width: .76, depth: .54 };
export const KITCHEN_BINS = [-.194,.194].map(dx=>({
  x: KITCHEN_PIER.x+dx, z: KITCHEN_PIER.z+KITCHEN_PIER.depth/2+.18,
  width: .36, depth: .329,
}));
export const RETURN_WING = { ...HALL, maxZ: KITCHEN.minZ };
// These two spaces face the return desks between the kitchen and the rear lift door.
export const RETURN_MEETING = { minX: KITCHEN.maxX, maxX: 2.15, minZ: RETURN_WING.maxZ, maxZ: RETURN_WING.maxZ + 3.45 };
export const RETURN_SPACE = { ...RETURN_MEETING, minX: RETURN_MEETING.maxX, maxX: 5.2 };
export const LOUNGE = { ...RETURN_WING, maxX: -8.8 };
// The first room starts at the sofa wall. The three doors share the kitchen's aisle line.
export const GLASS_ROOMS = [[firstDividerZ, HALL.maxZ], [secondDividerZ, firstDividerZ], [KITCHEN.maxZ, secondDividerZ]].map(([minZ, maxZ]) => ({
  minX: KITCHEN.minX, maxX: KITCHEN.minX + 3.4, minZ, maxZ,
}));
export const [TEAM_OFFICE, ...SINGLE_OFFICES] = GLASS_ROOMS;
export const LONG_WING = { minX: HALL.minX, maxX: KITCHEN.minX, minZ: KITCHEN.maxZ, maxZ: HALL.maxZ };
export const KITCHEN_AISLE = { ...LONG_WING, minZ: KITCHEN.minZ, maxZ: KITCHEN.maxZ };
export const DESK_AREAS = [LONG_WING, KITCHEN_AISLE, RETURN_WING];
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
export const TURN = { minX: -4.2, maxX: 3.2, minZ: deskWing.bounds(LONG_WING).minZ, maxZ: -6.6 };
// The small meeting room occupies the corner of the same exterior window line as the desks.
export const END_MEETING = { ...TURN, maxX: TURN.minX + 3.15, maxZ: TURN.minZ + 2.85 };
// The wood aisle continues past the small glass room to the same window line as the desks.
export const WINDOW_AISLE = {
  ...TURN, minX: END_MEETING.maxX,
};
export const BOOTH_X = -5.0;

// Anchor the first bank and its walking pad to the same wood/carpet seam seen past the sofa.
export const FIRST_DESK_BANK = {
  x: WINDOW_AISLE.maxX + 0.47,
  z: WINDOW_AISLE.minZ + DESK_WIDTH / 2 + 0.14,
};
