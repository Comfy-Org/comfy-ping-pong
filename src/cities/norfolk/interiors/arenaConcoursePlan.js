import { rows, band, turned, fence } from '../../shared/interiors/shapes.js';
import { flight } from '../../shared/interiors/storeys.js';

/**
 * Norfolk Scope's public concourse, as a plan: the ring you walk round at plaza level, between the
 * glass of the drum and the wall of the seating bowl, and the gallery over it, set out from the
 * arena's footprint the same way the arena itself is (landmarks/ScopeArena.js takes one circle
 * from the map and builds everything round it in twenty-four bays, one to a fork).
 *
 * It's the public concourse and nothing else. The five banks of doors the arena has are its ways
 * in. The seating bowl and everything behind it stay shut: every door in the bowl's wall is drawn
 * closed and none opens, on either floor. There's no office on it, no counter with a name over
 * it, nothing lettered.
 *
 * Eight flights go up to the gallery, one either side of each bank of doors but the pool's, each
 * through a well in the gallery's floor. The gallery is the same ring a storey up: all the way
 * round, between the handrail that stands in from the upper glass and the bowl's wall, past the
 * wells. That's storeys (shared/interiors/storeys.js): the concourse, the gallery, and one for each
 * flight between them, where the camera keeps to the well the flight climbs in.
 *
 * Round each well, and up each flight, the rails are lines on this plan (`rails`): the scene draws
 * them post to post, and what stops a walker is cut along the same lines, so you're stopped at the
 * rail you see. And each storey says what's under the camera (`camFloor`): the line of a flight's
 * nosings, the gallery's floor behind its head. The camera stops short of those as it does of a wall.
 *
 * At the head of each flight the gallery's floor is made good (`landing`): the arena leaves a
 * wedge of its well open between the last tread and the floor, and the scene lays floor over it.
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
export const STAIR = { at: 3.2, wide: 2.45, steps: 23, run: 0.35, thick: 0.32, rail: 1.2 }; // a flight up to the gallery, along the glass; its handrail is that far out from its middle
export const WELL = { from: 1.66, to: 4.58 }; // the hole in the gallery's floor a flight comes up through: from the glass side to the edge of the deck
export const GUARD = { at: 1.18, high: 1.07 }; // the gallery's handrail, in from the glass line
export const REVEAL = { at: 9.18, deep: 0.45, wide: 3.16, high: 3.14 }; // the dark portals in the bowl's wall upstairs, two to a bay
export const SPRING = GALLERY + 3.42; // where the bowl's wall starts to lean out over the gallery: the lowest of its ceiling
/** How far up a flight the storeys change hands at its foot, and how far short of its head (m). */
export const STEP_ON = 0.4;
export const STEP_OFF = 0.45;
/**
 * How much of a flight the concourse has: its first treads, which are the way onto it (m from its
 * foot). A flight here stands at an angle to the scene, so what closes the rest of it is rows of
 * boxes that can reach a row's height further than it does: there's that much to spare.
 */
const NOTCH = 1.6;
/** How far up a flight the camera may be while you're on the concourse: over its low treads, behind you as you step off (as the hall's: hallLobbyPlan.js). */
const OVER = 3.6;
/** Where a flight's own rails are to a walker: the arena's on the glass side, the concourse's on the other (in from the glass line). */
export const RAILS = { out: STAIR.at - STAIR.rail, in: STAIR.at + STAIR.rail - 0.02 };
/** How wide those rails are, and the guards round a well: what's drawn, and so what stops you (m). */
export const RAIL = { stair: 0.1, guard: 0.08 };
/** The guard across a well's end stands this far back from the edge, over the foot of the flight (m). */
const BACK = 0.33;
/**
 * How far the floor that's laid at the head of a flight laps over the gallery's own, past the edge
 * of its well; and how far under the deck's edge on the other side of it (m). Enough that the two
 * can't part, and no more: they're the same surface at the same height.
 */
const LAP = { head: 0.04, deck: 0.03 };
/** A walker's own half-width, and how far behind it the camera rides (world/Explore.js). */
const RADIUS = 0.26;
const CAMERA = 3.1;
/** How fine the camera's room in a well is cut: no row of it reaches further than this past the well (m). */
const WELL_ROW = 0.12;
/** And the gallery's handrail, to a walker: no further out from it than this (m). */
const HANDRAIL_ROW = 0.12;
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
      /** A bank of doors, a flight of stairs up to the gallery, or windows on the plaza. */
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
      const base = at(b.a, STAIR.at, foot * half);
      /** A piece of it on the plan: from `s0` to `s1` metres up it from its foot (less than 0 is short of the foot), between two depths. */
      const part = (s0, s1, d0, d1) => standing(b.a, (d0 + d1) / 2, foot * (half - (s0 + s1) / 2), Math.abs(s1 - s0), Math.abs(d1 - d0));
      const length = 2 * half;
      /** The well's two ends as angles round the arena: the gallery's floor stops at a line from the centre, not across the flight. */
      const gap = Math.atan(half / (R - WELL.to));
      const [over, head] = [b.a - foot * gap, b.a + foot * gap];
      const stair = flight({ x: base.x, z: base.z, yaw: Math.atan2(-foot * Math.sin(b.a), foot * Math.cos(b.a)), width: STAIR.wide, steps: STAIR.steps, run: STAIR.run, rise, base: FLOOR });
      /** To a climber's left, how far the concourse's side of it is (the glass is the other way): for flight.tread(i, side). */
      const inner = -foot;
      const sides = { inner: inner * (RAILS.in - STAIR.at), outer: -inner * STAIR.rail };
      /** A post, as a railing takes one ([x, y, z], y what it stands on): on a tread; on the last, at the gallery's height; on the gallery's floor. */
      const onTread = (t, side) => {
        const p = stair.tread(t, side);
        return [p.x, p.y, p.z];
      };
      const atHead = (side) => {
        const p = stair.tread(STAIR.steps - 1, side);
        return [p.x, GALLERY, p.z];
      };
      const onDeck = (angle, depth) => {
        const p = at(angle, depth);
        return [p.x, GALLERY, p.z];
      };
      /** The guard across the well's end, and the deck's edge it turns along. */
      const end = over - (foot * BACK) / (R - STAIR.at);
      const edge = WELL.to + RAIL.guard / 2;
      /** How far up the flight (less than 0: short of its foot) a line along it, `side` out from its middle, comes to that guard. */
      const meets = (side) => {
        const [p, q] = [stair.place(0, side), stair.place(1, side)];
        const cross = (x, z) => x * Math.sin(end) - z * Math.cos(end);
        return -cross(p.x - cx, p.z - cz) / cross(q.x - p.x, q.z - p.z);
      };
      return {
        bay: b.i,
        a: b.a,
        dir: b.dir,
        foot,
        half,
        length,
        level: `stairs-${b.i}`,
        /** Its treads (shared/interiors/storeys.js: flight): how far up it a place is, and how high you stand there. */
        stair,
        inner,
        /** The angles its well ends at: over its foot, and at its head. */
        over,
        head,
        /**
         * Its rails and the guards round its well, each a line of posts ([x, y, z]) for the scene
         * to draw and for a walker to be stopped along (shared/interiors: kit.js railing(), shapes.js fence()).
         *   inner   its own rail on the concourse's side, a post on every other tread
         *   outer   the arena's rail on the glass side (landmarks/ArenaGallery.js: drawn there), the length of the flight
         *   guard   round the well on the gallery: across its end over the foot of the flight, along
         *           the deck's edge, and in to the head of the flight's own rail
         *   head    from the gallery's handrail in to the head of the arena's rail
         */
        rails: {
          inner: Array.from({ length: Math.ceil(STAIR.steps / 2) }, (_, i) => onTread(i * 2, sides.inner)),
          outer: [0, length].map((s) => {
            const p = stair.place(s, sides.outer);
            return [p.x, stair.heightAt(s), p.z];
          }),
          guard: [
            ...Array.from({ length: 4 }, (_, i) => onDeck(end, GUARD.at + ((edge - GUARD.at) * i) / 3)),
            ...Array.from({ length: 7 }, (_, i) => onDeck(end + ((head - end) * (i + 1)) / 7, edge)),
            atHead(sides.inner),
          ],
          head: [onDeck(head, GUARD.at), atHead(sides.outer)],
        },
        /**
         * Where its two rails would come to the guard over its foot, were they to run on down to
         * it: on the flight you're kept between them from the first tread, and nothing of that
         * stands out past the guard on the gallery.
         */
        short: [sides.inner, sides.outer].map((side) => {
          const p = stair.place(meets(side) + RAIL.stair / 2, side);
          return [p.x, p.z];
        }),
        /**
         * The gallery's floor, made good at its head. The arena builds the flight straight and
         * cuts the well it comes up through along a line from its own centre, so the last tread
         * and the edge of the floor part company: a wedge of open well a hand wide at the glass
         * side, and a notch either side of the tread where the guards come in to their last posts.
         * This is the outline of what closes it ([x, z] corners in order, for kit.js's plate()):
         * the width of the well, from the nosing of the last tread to a little past the floor's
         * edge. With it the last tread is a landing, and where you step off the flight there's
         * floor under you.
         */
        landing: (() => {
          // (Along the wall from the middle of the bay, the nosing of the last tread is this far: at()'s u.)
          const nosing = -foot * (half - STAIR.run);
          const onNosing = (depth) => at(b.a, R - Math.sqrt((R - depth) ** 2 - nosing ** 2), nosing);
          const past = head + (foot * LAP.head) / (R - STAIR.at);
          return [onNosing(WELL.to + LAP.deck), onNosing(WELL.from), at(past, WELL.from), at(past, WELL.to + LAP.deck)].map((p) => [p.x, p.z]);
        })(),
        /** How high the underside of the flight is at a place along it (above the floor). */
        under: (u) => Math.max(0, (b.dir * u) / STAIR.run + (STAIR.steps - 1) / 2 + 1) * rise - STAIR.thick,
        /**
         * On the concourse: all of it that's closed to a walker (the flight from past its first
         * treads, which are the way onto it, and the strip between it and the glass); the two
         * sides of those first treads; and the part of it the camera's kept out of from down
         * there, where the treads are as high as it rides.
         */
        shape: part(NOTCH, length + 0.12, 0.9, 4.5),
        cheeks: [part(-0.05, NOTCH, 0.9, RAILS.out + 0.04), part(-0.05, NOTCH, RAILS.in - 0.04, 4.5)],
        mass: part(OVER, length + 0.12, 0.9, 4.5),
        /**
         * The well it climbs in, and the gallery's floor behind its head for as far as the camera
         * trails: where the camera may be at any height while you're on it. Kept a little inside
         * the well's own edges, by what its rows can reach past it (walls(): they're cut fine):
         * beyond them is the deck, which the camera's under or it's nowhere.
         */
        well: part(0.1, length + OVER, 1.9, 4.42),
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
   * The walls, as boxes, a set to each storey: `colliders` cut fine for walking along, `camera`
   * coarse (the camera's given the few of them near you: shared/interiors/storeys.js), and the one
   * square all of them keep to. Each set is only cut when it's asked for.
   */
  function walls() {
    const once = (make) => {
      let made = null;
      return () => (made ??= make());
    };
    /** A pier under each fork, between one bay and the next, on both floors. */
    const piers = (fine) => bays.flatMap((b) => rows(standing(b.a - step / 2, PIER.at, 0, PIER.wide + 0.08, PIER.deep + 0.08), { step: fine ? 0.2 : 0.4 }));
    /** The concourse. `on`: as the camera has it from a flight, which is none of the flights and none of the door banks (it's over them by then). */
    const ground = (fine, on = false) => {
      const s = fine ? 0.3 : 0.6;
      const out = [
        // The seating bowl: all of it, out to the frames of its portals (a shoulder doesn't go through a door).
        ...rows(band(cx, cz, 0, R - lane.from + 0.01), { step: s }),
        // The glass, all the way round.
        ...rows(band(cx, cz, R - (fine ? MULLION + 0.06 : SILL + 0.02), R + 1.8), { step: s }),
        ...piers(fine),
      ];
      if (on) return out;
      // A bank of doors: both rows of them and the vestibule between. (You go through with F, not on foot.)
      for (const b of doorBays) out.push(...rows(band(cx, cz, R - doorLine(b) - 0.14, R - 1, b.a - step / 2, b.a + step / 2), { step: s }));
      for (const f of flights) {
        if (!fine) out.push(...rows(f.mass, { step: 0.5, name: 'stairs' }));
        else {
          out.push(...rows(f.shape, { step: 0.3, name: 'stairs' }));
          // (Its first treads are walked between these: cut as fine as a rail is.)
          for (const cheek of f.cheeks) out.push(...rows(cheek, { step: 0.1, name: 'stairs' }));
        }
      }
      return out;
    };
    /** The gallery, and the flights up to it. */
    const upper = (fine) => {
      const s = fine ? 0.3 : 0.6;
      const out = [
        // The bowl's wall upstairs, out to the faces of its portals.
        ...rows(band(cx, cz, 0, R - (REVEAL.at - REVEAL.deep / 2) + 0.01), { step: s }),
        // The gallery's handrail to a walker, cut as fine as a rail is (you walk up to it and lean on
        // it, all the way round); the upper glass behind it to the camera.
        ...(fine ? rows(band(cx, cz, R - GUARD.at - RAIL.guard / 2, R + 0.3), { step: HANDRAIL_ROW, name: 'handrail' }) : rows(band(cx, cz, R - 0.3, R + 1.8), { step: s })),
        ...piers(fine),
      ];
      // Round each well and up each flight, the rails themselves: the guards as they're drawn, and the
      // flight's two rails from a little short of its foot. Between those is the flight; past its
      // head, the gallery's floor. (The camera's free over a well: it's air.)
      if (fine)
        for (const f of flights) {
          for (const line of [f.rails.guard, f.rails.head]) out.push(...fence(line, { wide: RAIL.guard }));
          for (const [i, line] of [f.rails.inner, f.rails.outer].entries()) out.push(...fence([f.short[i], ...line], { wide: RAIL.stair }));
        }
      return out;
    };
    const reach = R + 3;
    const square = { minX: cx - reach, maxX: cx + reach, minZ: cz - reach, maxZ: cz + reach };
    /** A round room is kept to by its walls, all the way round: the square is only what they stand in. */
    const rects = [{ ...square }];
    const low = { ...square, top: DECK - 0.14 };
    const high = SPRING - 0.3;
    return {
      rects,
      concourse: { colliders: once(() => ground(true)), camera: once(() => ground(false)), camRects: [low] },
      gallery: { colliders: once(() => upper(true)), camera: once(() => upper(false)), camRects: [{ ...square, top: high }] },
      /** On a flight: the gallery's walls to walk by, the concourse's to the camera, which is under the deck unless it's in the flight's own well. */
      stairs: {
        camera: once(() => ground(false, true)),
        // (Rows that lap over each other by a hair: a place on the line between two is in neither, as the camera asks.
        // And fine ones: a row reaches its own height past the well at the most, and past the well is the deck.)
        camRects: (f) => [low, ...rows(f.well, { step: WELL_ROW }).map((b) => ({ ...b, minZ: b.minZ - 0.01, maxZ: b.maxZ + 0.01, top: high }))],
      },
    };
  }

  /** How high you stand on a flight at a place, or null if the place isn't on it between `s0` and `s1` metres up it. */
  const treadAt = (f, x, z, s0, s1) => {
    const s = f.stair.along(x, z);
    return s !== null && s >= s0 && s <= s1 ? f.stair.heightAt(s) : null;
  };
  /**
   * The ground to each storey, over the flights: on the concourse they're their first treads and
   * no more (under the rest is floor); on a flight, all of it; on the gallery, its last treads.
   */
  const stairGround = {
    concourse: (x, z) => {
      for (const f of flights) {
        const y = treadAt(f, x, z, 0, NOTCH + 0.4);
        if (y !== null) return y;
      }
      return null;
    },
    on: (f) => (x, z) => treadAt(f, x, z, -1, f.length + 1),
    gallery: (x, z) => {
      for (const f of flights) {
        const y = treadAt(f, x, z, f.length - STEP_OFF - 1.2, f.length);
        if (y !== null) return y;
      }
      return null;
    },
  };
  /**
   * What's under the camera, to each storey that needs telling (shared/interiors/storeys.js:
   * camFloor). From the concourse: its floor, and where the camera's let over the low treads of a
   * flight, the line of their nosings. From a flight: that line from its foot to its head and the
   * gallery's floor on behind it, the width of its well; anywhere else it's under the deck, over
   * the concourse's floor. (From the gallery it's never lower than your knees: nothing to say.)
   */
  const camFloor = {
    concourse: (x, z) => {
      for (const f of flights) {
        const s = f.stair.along(x, z);
        if (s !== null && s > -STAIR.run && s < f.length + STAIR.run) return Math.max(FLOOR + FINISH, f.stair.rampAt(s));
      }
      return FLOOR + FINISH;
    },
    on: (f) => (x, z) => {
      const s = f.stair.along(x, z, 0.3);
      return s === null || s < -STAIR.run ? FLOOR + FINISH : Math.max(FLOOR + FINISH, f.stair.rampAt(s));
    },
  };
  /** Where the storeys change hands: a step up each flight from the concourse, and a step short of its head. */
  const stairs = flights.flatMap((f) => [
    { lower: 'concourse', upper: f.level, along: f.stair.along, at: STEP_ON },
    { lower: f.level, upper: 'gallery', along: f.stair.along, at: f.length - STEP_OFF },
  ]);

  return {
    cx, cz, R, step, bays, doorBays, pool, flights, lane, rise,
    at, depthOf, angleOf, outward, inward, facingIn, facingAlong, doorLine,
    floor: FLOOR + FINISH,
    portals,
    walls, stairs, stairGround, camFloor,
    RADIUS, CAMERA,
  };
}
