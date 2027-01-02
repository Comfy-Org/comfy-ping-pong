// The street needs the entrance positions and the slope of the drapes
// seen through the west glass. The foyer uses this same footprint when
// the shared interior loader brings in the full walking and camera plan.
export const FLOOR = 1.05; // the foyer floor above the plaza: seven risers of 0.15
export const GALLERY = FLOOR + 4.9; // the dress circle
const SETBACK = 5.3; // from the footprint in to the glass
const INSET = 2.6; // the colonnade's, from the footprint
const CORNER = 1.94; // and its shortened end bays
export const VESTIBULE = 1.32; // how far the doors stand in from the glass
export const STAIR = { from: 2.425, to: 5.575, start: 3, steps: 36 }; // the two flights: across, and where they start from the middle
export const NOTCH = 1.2; // first treads accessible from the ground floor
const CAMERA = 3.1; // room behind the walker on arrival
export const HEADROOM = 2.2; // clearance needed to walk under a flight
export const FINISH = 0.05; // height of the finished floor above the slab

export function hallFrontage(footprint) {
  const { minX: x0, maxX: x1, minZ: z0, maxZ: z1 } = footprint;
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  /** The three glass lines. */
  const west = x0 + SETBACK;
  const north = z0 + SETBACK;
  const south = z1 - SETBACK;
  const foyerW = w - 2 * SETBACK;
  const foyerD = d - 2 * SETBACK;
  /** A bay of the pool front, and of the two sides. */
  const bay = (d - 2 * (INSET + CORNER)) / 7;
  const sideBay = (w - 2 * INSET) / 9;
  const westDoors = [-2, -1, 1, 2].map((i) => cz + i * bay);
  const sideDoors = [-1, 1].map((i) => cx + i * sideBay);
  return { box: footprint, x0, x1, z0, z1, cx, cz, west, north, south, foyerW, foyerD, bay, sideBay, westDoors, sideDoors };
}

export function hallPortals({ x0, z1, west, south, westDoors, sideDoors }) {
  const door = west + VESTIBULE + 0.1; // the inside face of a pool-front vestibule
  return [
    ...[['plaza-north', westDoors[0]], ['plaza-south', westDoors[3]]].map(([id, z]) => ({
      id,
      // At the top of the pool steps, in front of the door, facing it.
      at: { x: x0 - 0.45, z, yaw: Math.PI / 2 },
      inside: { x: door + 0.6, z, yaw: Math.PI / 2 },
      arrive: { x: door + CAMERA, z, yaw: Math.PI / 2 },
      // The mark lies on the arcade's paving, between the columns.
      mark: { x: x0 + 0.8, z, y: FLOOR },
      r: 1.9,
      label: 'Enter Chrysler Hall',
      leave: 'Step out to the plaza',
    })),
    {
      id: 'charlotte',
      // At the top of the Charlotte Street steps, in front of the west of the two south doors.
      at: { x: sideDoors[0], z: z1 + 0.42, yaw: Math.PI },
      inside: { x: sideDoors[0], z: south - VESTIBULE - 0.7, yaw: Math.PI },
      // Stood looking along the lobby toward the tall hall, and not at the wall across it.
      arrive: { x: sideDoors[0] - 0.6, z: south - VESTIBULE - 1.5, yaw: -Math.PI / 2 },
      mark: { x: sideDoors[0], z: z1 - 0.8, y: FLOOR },
      r: 1.9,
      label: 'Enter Chrysler Hall',
      leave: 'Step out to Charlotte Street',
    },
  ];
}

// The bottom of each flight is closed until there is clearance to walk
// underneath. Its solid bounds also set the span of the exterior drape.
export function hallStairs({ west, cz, bay }) {
  const run = (2 * bay - 4.5) / STAIR.steps;
  const rise = (GALLERY - FLOOR) / STAIR.steps;
  /** Steps from the foot before there's headroom under the flight. */
  const low = Math.ceil((HEADROOM + 0.48) / rise);
  const flights = [-1, 1].map((dir) => {
    const foot = cz + dir * STAIR.start;
    const head = foot + dir * STAIR.steps * run;
    const clear = foot + dir * low * run;
    const start = foot + dir * NOTCH;
    const solid = {
      minX: west + STAIR.from - 0.08, maxX: west + STAIR.to + 0.08,
      minZ: Math.min(start, clear), maxZ: Math.max(start, clear), name: 'stairs',
    };
    return { dir, foot, head, clear, solid };
  });
  return { flights, run, rise, floor: FLOOR + FINISH };
}
