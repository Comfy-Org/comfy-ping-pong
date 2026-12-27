import { flight } from '../../shared/interiors/storeys.js';

/**
 * Chrysler Hall's foyer, as a plan: where its walls are, where you can walk and where its doors
 * are, worked out from the hall's footprint the same way the hall itself is (landmarks/ChryslerHall.js
 * sets its glass, its stairs and its auditorium wall out from that one rectangle).
 *
 * It's the public foyer and nothing else: the tall west hall behind the pool front with its two
 * flights of stairs, the strip under the dress circle in front of the auditorium's curved wall, and
 * the two side lobbies along the north and south glass; and up either flight to its landing, a
 * balcony over the hall against the glass. The auditorium, the stage and everything behind them
 * stay shut: the side lobbies stop at a wall short of the stage end, the dress circle beyond the
 * landings is behind its guard, and no door in here opens.
 *
 * That's two storeys (shared/interiors/storeys.js): `ground`, which is everything above but the
 * flights, and `landings`, which is the two flights and what's at their heads. You pass from one
 * to the other a step or two up a flight.
 *
 * Nothing here needs three.js, or a browser: it's numbers, for the scene (HallLobby.js), for
 * the city's list (index.js) and for the checks.
 *
 * The frame is Norfolk's (frame.js): the pool front faces −x, Charlotte Street is +z.
 */

/** The hall's own numbers (landmarks/ChryslerHall.js, HallColonnade.js, Facade.js). Its building, kept in step by tests/interiors-test.mjs. */
export const FLOOR = 1.05; // the foyer floor above the plaza: seven risers of 0.15
export const GALLERY = FLOOR + 4.9; // the dress circle
export const SOFFIT = GALLERY - 0.46; // the underside of the dress circle and the stair landings
const SETBACK = 5.3; // from the footprint in to the glass
const INSET = 2.6; // the colonnade's, from the footprint
const CORNER = 1.94; // and its shortened end bays
export const VESTIBULE = 1.32; // how far the doors stand in from the glass
const SILL = 1.0; // how far a window's sill stands in from it
const LIP = 5.6; // the dress circle's edge, in from the west glass
export const STAIR = { from: 2.425, to: 5.575, start: 3, steps: 36 }; // the two flights: across, and where they start from the middle
export const LANDING = { to: 5.78, deep: 4.3 };
/**
 * The rails either side of a flight, in from the west glass: the hall's own on the glass side, and
 * the foyer's (HallLobby.js) on the other, which stands clear of the dress circle's fascia (0.3
 * thick about its lip) where the flight comes up beside it.
 */
export const RAIL = { west: 2.5, east: 5.33 };
/** How far up a flight the storeys change hands, and how much of a flight the ground floor has: its first treads (m from the foot). */
export const STEP_ON = 0.4;
const NOTCH = 1.2;
/**
 * How far up a flight the camera may be while you're on the ground floor (m from the foot). It
 * rides three metres behind you and higher than your head: as you step off the stair it's still
 * over the low treads, which are below it that far up and no further.
 */
const OVER = 3.6;
/** A walker's own half-width, and how far behind it the camera rides (world/Explore.js). */
const RADIUS = 0.26;
const CAMERA = 3.1;
/** Headroom under a flight before you can walk beneath it (m). */
const HEADROOM = 2.2;
/** How far the finished floor stands above the structural one (shared/interiors/kit.js: FLOOR_FINISH). */
export const FINISH = 0.05;

const box = (minX, maxX, minZ, maxZ, more = {}) => ({ minX, maxX, minZ, maxZ, ...more });

/**
 * @param footprint the hall's box on the ground: { minX, maxX, minZ, maxZ }
 */
export function hallLobbyPlan(footprint) {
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
  /** Where the glass stops and the stone corners begin. */
  const glassN = cz - 2.5 * bay;
  const glassS = cz + 2.5 * bay;
  const glassW = cx - 3.5 * sideBay;

  // The auditorium: a plain box, with a wall bowed toward the foyer in front of it.
  const core = box(cx + 3 - (foyerW - 16) / 2, cx + 3 + (foyerW - 16) / 2, cz - (foyerD - 10) / 2, cz + (foyerD - 10) / 2);
  const bowR = foyerD / 2 - 5;
  /** The bowed wall's west face at a place along it (t from −1 at its north end to 1), and the way it faces there. */
  const bow = (t) => {
    const slope = (2.75 * 2 * t) / bowR;
    return { x: west + 10.9 - 2.75 * (1 - t * t) - 0.11, z: cz + bowR * t, turn: Math.atan2(-1, slope) };
  };
  /** The wall as `n` boxes, each from its face back to the auditorium. */
  const bowBoxes = (n) =>
    Array.from({ length: n }, (_, i) => {
      const a = bow((2 * i) / n - 1);
      const b = bow((2 * (i + 1)) / n - 1);
      return box(Math.min(a.x, b.x), core.minX + 0.2, a.z, b.z, { name: 'wall' });
    });
  /** Where the public side lobbies stop: a wall of the lobby's own at the last mullion but one, short of the stage end. */
  const east = cx + 2.5 * sideBay;

  // Doors. Pool front: bays 0, 1, 3 and 4 of five (the middle one is the box office). Sides: bays 2 and 4 of seven.
  const jamb = (bay / 3) * 0.62;
  const sideJamb = (sideBay / 3) * 0.62;
  const westDoors = [-2, -1, 1, 2].map((i) => cz + i * bay);
  const sideDoors = [-1, 1].map((i) => cx + i * sideBay);
  const sideBays = Array.from({ length: 7 }, (_, i) => ({ i, x: cx + (i - 3) * sideBay, door: i === 2 || i === 4 }));

  // The stairs: one flight each way from the middle, up to a landing against the glass.
  const run = (2 * bay - 4.5) / STAIR.steps;
  const rise = (GALLERY - FLOOR) / STAIR.steps;
  /** Steps from the foot before there's headroom under the flight. */
  const low = Math.ceil((HEADROOM + 0.48) / rise);
  const flights = [-1, 1].map((dir) => {
    const foot = cz + dir * STAIR.start;
    const head = foot + dir * STAIR.steps * run;
    const clear = foot + dir * low * run;
    const span = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const first = span(foot - dir * 0.05, foot + dir * NOTCH);
    return {
      dir,
      foot,
      head,
      clear,
      /** Its treads, for how high you stand on them (the hall draws each `rise` above the last, the first above the foyer's own floor). */
      stair: flight({ x: west + (STAIR.from + STAIR.to) / 2, z: foot, yaw: dir > 0 ? 0 : Math.PI, width: STAIR.to - STAIR.from, steps: STAIR.steps, run, rise, base: FLOOR }),
      /** The far edge of its landing, out over the hall. */
      far: head + dir * LANDING.deep,
      /** How high the underside of the flight is, `n` steps up from the foot (above the floor). */
      under: (n) => rise * (n + 1) - 0.48,
      /**
       * On the ground floor: the part you can't walk under (from past its first treads, which are
       * the way onto it), and its two sides there; the part you can walk under; and the landing at its head.
       */
      solid: box(west + STAIR.from - 0.08, west + STAIR.to + 0.08, ...span(foot + dir * NOTCH, clear), { name: 'stairs' }),
      cheeks: [
        box(west + STAIR.from - 0.08, west + RAIL.west + 0.06, ...first, { name: 'stairs' }),
        box(west + RAIL.east - 0.06, west + STAIR.to + 0.08, ...first, { name: 'stairs' }),
      ],
      /** And the part of it the camera's kept out of from the ground floor: where the treads are as high as it rides. */
      mass: box(west + STAIR.from - 0.08, west + STAIR.to + 0.08, ...span(foot + dir * OVER, clear), { name: 'stairs' }),
      open: box(west + STAIR.from, west + STAIR.to, ...span(clear, head)),
      landing: box(west, west + LANDING.to, ...span(head, head + dir * LANDING.deep)),
    };
  });

  // ---------------------------------------------------------------- what stops a walker, and the camera

  const fixed = [];
  const wall = (minX, maxX, minZ, maxZ) => fixed.push(box(minX, maxX, minZ, maxZ, { name: 'wall' }));
  wall(core.minX - 0.1, core.maxX, core.minZ, core.maxZ);
  // The glazed vestibules stand into the room, and the window sills along the sides.
  const pockets = { west: [], north: [], south: [] };
  for (const z of westDoors) {
    wall(west - 0.4, west + VESTIBULE + 0.1, z - jamb - 0.1, z + jamb + 0.1);
    pockets.west.push([z - jamb - 0.07, z + jamb + 0.07]);
  }
  for (const [side, glass, out] of [['north', north, -1], ['south', south, 1]]) {
    for (const b of sideBays) {
      const edge = glass + out * 0.4;
      if (b.door) {
        const deep = glass - out * (VESTIBULE + 0.1);
        wall(b.x - sideJamb - 0.1, b.x + sideJamb + 0.1, Math.min(deep, edge), Math.max(deep, edge));
        pockets[side].push([b.x - sideJamb - 0.07, b.x + sideJamb + 0.07]);
      } else if (!(out > 0 && b.i === 3)) {
        // (The south front's middle bay is the Charlotte box office: a flush wall, with nothing standing in.)
        const deep = glass - out * SILL;
        wall(b.x - sideBay / 2, b.x + sideBay / 2, Math.min(deep, edge), Math.max(deep, edge));
      }
    }
  }
  /** The bowed wall is cut fine for walking along, and coarse for the camera, which asks every box many times a frame. */
  const colliders = [...fixed, ...bowBoxes(48), ...flights.flatMap((f) => [f.solid, ...f.cheeks])];
  const camBlocks = [...fixed, ...bowBoxes(12), ...flights.map((f) => f.mass)];

  /** Where a walker's centre may be: everything inside the glass, as far as the lobby's own end walls. */
  const room = box(west + 0.16, east, north + 0.16, south - 0.16);
  const rects = [box(room.minX + RADIUS, room.maxX - RADIUS, room.minZ + RADIUS, room.maxZ - RADIUS)];

  // ---------------------------------------------------------------- where the camera may be

  const lip = west + LIP;
  const high = 16.5; // under the ceiling of the tall hall
  const under = SOFFIT - 0.2;
  const lap = 0.05; // (the pieces overlap by this, so there's no seam between them to be stopped at)
  const camRects = [];
  const cam = (minX, maxX, minZ, maxZ, top) => camRects.push(box(minX, maxX, minZ, maxZ, { top }));
  const [nf, sf] = flights;
  // The tall hall between the glass and the dress circle, cut where the landings and the flights hang over it.
  const strip = [west + 0.14, lip + lap];
  cam(...strip, room.minZ - 0.02, nf.landing.minZ + lap, high);
  cam(...strip, nf.landing.minZ, nf.landing.maxZ + lap, under);
  cam(west + 0.14, west + STAIR.from + lap, nf.head, sf.head, high);
  cam(west + STAIR.from, lip + lap, nf.foot - OVER, sf.foot + OVER, high);
  for (const f of flights) {
    // Under a flight the camera keeps below the treads: lower toward the foot.
    const mid = (f.clear + f.head) / 2;
    cam(west + STAIR.from, lip + lap, Math.min(mid, f.head), Math.max(mid, f.head) + lap, FLOOR + HEADROOM + 1.0);
    cam(west + STAIR.from, lip + lap, Math.min(f.clear, mid), Math.max(f.clear, mid) + lap, FLOOR + HEADROOM - 0.12);
  }
  cam(...strip, sf.landing.minZ, sf.landing.maxZ + lap, under);
  cam(...strip, sf.landing.maxZ, room.maxZ + 0.02, high);
  // Under the dress circle: in front of the auditorium, and down both side lobbies.
  cam(lip, core.minX + 0.3, room.minZ - 0.02, room.maxZ + 0.02, under);
  cam(core.minX + 0.3 - lap, east - 0.1, room.minZ - 0.02, core.minZ, under);
  cam(core.minX + 0.3 - lap, east - 0.1, core.maxZ, room.maxZ + 0.02, under);

  // ---------------------------------------------------------------- up the stairs

  /**
   * The storey over the ground floor: each flight between its rails, and its landing inside its
   * guards (the hall's own along the dress circle's lip, the foyer's on the two sides that are
   * open to the hall). Rectangles are all it takes: nothing stands in the way up there but what
   * the foyer puts there (HallLobby.js). The camera has the whole of the tall hall to be in, from
   * the glass to the fascia: not the dress circle, nor under it (between the two is its slab).
   */
  const order = (a, b) => [Math.min(a, b), Math.max(a, b)];
  const upper = {
    rects: flights.flatMap((f) => [
      box(west + RAIL.west + 0.06 + RADIUS, west + RAIL.east - 0.06 - RADIUS, ...order(f.foot - f.dir * 0.3, f.head + f.dir * 0.6)),
      box(west + 0.16 + RADIUS, lip - 0.15 - RADIUS, ...order(f.head + f.dir * 0.4, f.far - f.dir * 0.4)),
    ]),
    colliders: [],
    camRects: [box(west + 0.14, lip - 0.15, room.minZ - 0.02, room.maxZ + 0.02, { top: high })],
    camBlocks: [],
  };
  const on = (b, x, z) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
  /**
   * How high you stand on a flight or its landing; null anywhere else. `low`: as the ground floor
   * has it, which is a flight's first treads and no more (under the rest of it is floor).
   */
  const stairGround = (x, z, low = false) => {
    for (const f of flights) {
      const s = f.stair.along(x, z);
      if (s !== null && s >= 0 && s <= (low ? NOTCH + 0.4 : f.stair.length + 1)) return f.stair.heightAt(s);
      if (!low && on(f.landing, x, z)) return GALLERY;
    }
    return null;
  };
  /**
   * What's under the camera over a flight or a landing, for a storey to keep it off (shared/
   * interiors/storeys.js: camFloor): the line of the flight's nosings, and the landing's floor;
   * null anywhere else, where it's the hall's own floor. `low`: from the ground floor, which is
   * the treads the camera's let over from there (the rest it's kept out from under by its walls).
   */
  const camFloor = (x, z, low = false) => {
    for (const f of flights) {
      const s = f.stair.along(x, z);
      if (s !== null && s > -run && s <= (low ? OVER + 0.5 : f.stair.length)) return f.stair.rampAt(s);
      if (!low && on(f.landing, x, z)) return GALLERY;
    }
    return null;
  };
  /** Where the two storeys change hands: a step or two up each flight. */
  const stairs = flights.map((f) => ({ lower: 'ground', upper: 'landings', along: f.stair.along, at: STEP_ON }));

  // ---------------------------------------------------------------- the ways in

  const door = west + VESTIBULE + 0.1; // the inside face of a pool-front vestibule
  const portals = [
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

  return {
    x0, x1, z0, z1, cx, cz, west, north, south, east, lip, bay, sideBay, jamb, sideJamb, glassN, glassS, glassW,
    core, bow, bowR, westDoors, sideDoors, sideBays, pockets, flights, run, rise,
    floor: FLOOR + FINISH,
    room, rects, colliders, camRects, camBlocks, portals,
    upper, stairs, stairGround, camFloor,
  };
}
