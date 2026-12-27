import { rows, band, turned } from '../../shared/interiors/shapes.js';

/**
 * Norfolk Scope's public concourse, as a plan: the ring you walk round at plaza level, between the
 * glass of the drum and the wall of the seating bowl, set out from the arena's footprint the same
 * way the arena itself is (landmarks/ScopeArena.js takes one circle from the map and builds
 * everything round it in twenty-four bays, one to a fork).
 *
 * It's the public concourse and nothing else. The five banks of doors the arena has are its ways
 * in. The seating bowl and everything behind it stay shut: every door in the bowl's wall is drawn
 * closed and none opens. The stairs up to the gallery are roped off: this is the ground floor only.
 * There's no office on it, no counter with a name over it, nothing lettered.
 *
 * Nothing here needs three.js, or a browser: it's numbers, for the scene (ArenaConcourse.js), for
 * the city's list (index.js) and for the checks. The doors are worked out at once (the list wants
 * them when the game starts); the walls, of which a round room has a great many, only when asked
 * for (`walls()`), which is when the concourse is built.
 *
 * The frame is Norfolk's (frame.js). Round the arena, a place is an angle and a depth: the angle
 * as the arena's own files measure it (bay i is at i × 15°; a point at angle a is toward
 * (cos a, sin a) in x and z), the depth in metres in from the mapped circle, which is the glass.
 * Bay 6 looks down the pool.
 */

/** The arena's own numbers (landmarks/ScopeArena.js, ArenaGallery.js, ArenaEntrance.js). Its building, kept in step by tests/interiors-test.mjs. */
export const BAYS = 24;
export const FLOOR = 0; // level with the plaza
export const GALLERY = 3.96; // the upper concourse
export const DECK = GALLERY - 0.52; // its underside: the ceiling down here
export const BOWL = 9.5; // the lining of the seating bowl
export const PORTAL = { at: 9.12, deep: 0.52, wide: 3.52, high: 2.94, foot: 0.12, frame: 0.13 }; // the dark portals in it, two to a bay; and how far their frames stand out from their faces
export const PIER = { at: 4.65, wide: 0.76, deep: 1 }; // a concrete pier under each fork
const MULLION = 1.06; // how far in the fins of the lower glass reach
export const SILL = 0.94; // and its stone sill
export const DOORS = { inner: 3.76, inset: 0.34, pool: 1.34 }; // a bank of doors: the outer row stands in by `inset`, the inner row `inner` behind it
export const STAIR = { at: 3.2, wide: 2.45, steps: 23, run: 0.35, thick: 0.32 }; // a flight up to the gallery, along the glass
/** A walker's own half-width, and how far behind it the camera rides (world/Explore.js). */
const RADIUS = 0.26;
const CAMERA = 3.1;
/** How far the finished floor stands above the structural one (shared/interiors/kit.js: FLOOR_FINISH). */
export const FINISH = 0.05;
/** The carpet down the middle of the concourse: its two edges. */
export const RUNNER = { from: 8.05, to: 5.75 };

const TURN = Math.PI * 2;

/** The middle of a ring of points, and how far out they are. (As landmarks/ScopeArena.js reads the footprint.) */
export function circle(ring) {
  let x = 0;
  let z = 0;
  for (const p of ring) (x += p[0]), (z += p[1]);
  x /= ring.length;
  z /= ring.length;
  let r = 0;
  for (const p of ring) r += Math.hypot(p[0] - x, p[1] - z);
  return { x, z, r: r / ring.length };
}

/**
 * @param footprint the arena's outline from the map ([x, z] points), or its circle: { x, z, r }
 */
export function arenaConcoursePlan(footprint) {
  const { x: cx, z: cz, r: R } = Array.isArray(footprint) ? circle(footprint) : footprint;
  const step = TURN / BAYS;
  /** A place round the arena: at an angle, `depth` in from the glass line, and `u` metres along the wall toward lower angles. */
  const at = (angle, depth = 0, u = 0) => ({
    x: cx + Math.cos(angle) * (R - depth) + Math.sin(angle) * u,
    z: cz + Math.sin(angle) * (R - depth) - Math.cos(angle) * u,
  });
  /** How far in from the glass line a place is, and the angle it's at. */
  const depthOf = (x, z) => R - Math.hypot(x - cx, z - cz);
  const angleOf = (x, z) => (Math.atan2(z - cz, x - cx) + TURN) % TURN;
  /** The way a piece is turned to look out from the centre at an angle, and in toward it (shared/interiors/kit.js: turn). */
  const outward = (angle) => Math.PI / 2 - angle;
  const inward = (angle) => -Math.PI / 2 - angle;
  /** A rectangle w along the wall by d through it, standing at such a place and turned to the wall there (for rows()). */
  const standing = (angle, depth, u, w, d) => {
    const p = at(angle, depth, u);
    return turned(p.x, p.z, w, d, outward(angle));
  };
  /** The way a walker faces (yaw) to look in toward the centre, and along the concourse toward higher angles. */
  const facingIn = (angle) => Math.atan2(-Math.cos(angle), -Math.sin(angle));
  const facingAlong = (angle) => Math.atan2(-Math.sin(angle), Math.cos(angle));

  // ---------------------------------------------------------------- the twenty-four bays

  const pool = BAYS / 4;
  const bays = Array.from({ length: BAYS }, (_, i) => {
    const door = i === pool || i % 6 === 4;
    const dir = door ? 0 : i % 6 === 3 ? -1 : i % 6 === 5 ? 1 : 0;
    return {
      i,
      a: i * step,
      /** A bank of doors, a flight of stairs up to the gallery (roped off), or windows on the plaza. */
      kind: door ? 'door' : dir ? 'stair' : 'window',
      pool: i === pool,
      /** How far the bank's outer doors stand in from the glass line. */
      inset: door ? (i === pool ? DOORS.pool : DOORS.inset) : 0,
      /** Which way its flight climbs along the wall (toward lower angles, +1, or higher, −1). */
      dir,
    };
  });
  const doorBays = bays.filter((b) => b.kind === 'door');
  /** The inner row of a bank's doors, in from the glass line. */
  const doorLine = (b) => b.inset + DOORS.inner;

  /** The clear way round: from the frames of the bowl's portals out to the inside of the piers. */
  const lane = { from: PORTAL.at - PORTAL.deep / 2 - PORTAL.frame, to: PIER.at + PIER.deep / 2 };

  // The flights: each a straight run along the glass, twenty-three risers to the gallery.
  const rise = GALLERY / STAIR.steps;
  const flights = bays
    .filter((b) => b.dir)
    .map((b) => {
      const half = (STAIR.steps * STAIR.run) / 2;
      /** Which end its foot is at, along u. */
      const foot = -b.dir;
      const from = foot * (half + 0.78);
      const to = -foot * (half + 0.12);
      return {
        bay: b.i,
        a: b.a,
        dir: b.dir,
        foot,
        half,
        /** Where the rope across its foot stands, along u. */
        rope: foot * (half + 0.5),
        /** How high the underside of the flight is at a place along it (above the floor). */
        under: (u) => Math.max(0, (b.dir * u) / STAIR.run + (STAIR.steps - 1) / 2 + 1) * rise - STAIR.thick,
        /** All of it that's closed to a walker: the flight, the rope at its foot, and the strip between it and the glass. */
        shape: standing(b.a, 2.7, (from + to) / 2, Math.abs(to - from), 3.6),
      };
    });

  // ---------------------------------------------------------------- the ways in

  const names = { [pool]: 'plaza', 4: 'plaza-east', 10: 'monticello', 16: 'brambleton', 22: 'east' };
  const outside = { 10: 'Step out to Monticello Avenue', 16: 'Step out to Brambleton Avenue' };
  const portals = doorBays.map((b) => {
    const line = doorLine(b);
    // Stood in the lane a little way round from the doors, looking along it: the bowl's wall is
    // only a few steps in from the doors, and the camera wants the length of the concourse behind you.
    const round = b.a + 2.2 / (R - 6.9);
    return {
      id: names[b.i] ?? `bay-${b.i}`,
      bay: b.i,
      // On the entrance paving, in front of the middle doors of the bank, facing them.
      at: { ...at(b.a, -1.5), yaw: facingIn(b.a) },
      inside: { ...at(b.a, line + 1.05), yaw: facingIn(b.a) },
      arrive: { ...at(round, 6.9), yaw: facingAlong(round) },
      mark: { ...at(b.a, -0.85), y: FLOOR },
      // (A bank is six pairs of doors wide: F at any of the middle four.)
      r: 3.2,
      label: 'Enter Scope Arena',
      leave: outside[b.i] ?? 'Step out to the plaza',
    };
  });

  // ---------------------------------------------------------------- what stops a walker, and the camera

  /**
   * The walls, as boxes: `colliders` cut fine for walking along, `camera` coarse (the camera's
   * given the few of them near you each frame: ArenaConcourse.js), and the one square both keep to.
   */
  function walls() {
    const cut = (fine) => {
      const s = fine ? 0.3 : 0.6;
      const out = [
        // The seating bowl: all of it, out to the frames of its portals (a shoulder doesn't go through a door).
        ...rows(band(cx, cz, 0, R - lane.from + 0.01), { step: s }),
        // The glass, all the way round.
        ...rows(band(cx, cz, R - (fine ? MULLION + 0.06 : SILL + 0.02), R + 1.8), { step: s }),
      ];
      // A bank of doors: both rows of them and the vestibule between. (You go through with F, not on foot.)
      for (const b of doorBays) out.push(...rows(band(cx, cz, R - doorLine(b) - 0.14, R - 1, b.a - step / 2, b.a + step / 2), { step: s }));
      // A pier under each fork, between one bay and the next.
      for (const b of bays) {
        const a = b.a - step / 2;
        out.push(...rows(standing(a, PIER.at, 0, PIER.wide + 0.08, PIER.deep + 0.08), { step: fine ? 0.2 : 0.4 }));
      }
      for (const f of flights) out.push(...rows(f.shape, { step: fine ? 0.3 : 0.5, name: 'stairs' }));
      return out;
    };
    const reach = R + 3;
    const square = { minX: cx - reach, maxX: cx + reach, minZ: cz - reach, maxZ: cz + reach };
    return {
      colliders: cut(true),
      camera: cut(false),
      /** A round room is kept to by its walls, all the way round: the square is only what they stand in. */
      rects: [{ ...square }],
      camRects: [{ ...square, top: DECK - 0.14 }],
    };
  }

  return {
    cx, cz, R, step, bays, doorBays, pool, flights, lane, rise,
    at, depthOf, angleOf, outward, inward, facingIn, facingAlong, doorLine,
    floor: FLOOR + FINISH,
    portals,
    walls,
    RADIUS, CAMERA,
  };
}
