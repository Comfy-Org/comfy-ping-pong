import { Fitout, FLOOR_FINISH, CARPET_PILE } from '../../shared/interiors/kit.js';
import * as finish from '../../shared/interiors/materials.js';
import { storeys } from '../../shared/interiors/storeys.js';
import { arenaConcoursePlan, FLOOR, GALLERY, DECK, BOWL, PORTAL, REVEAL, SILL, RUNNER, GUARD, RAIL, STAIR } from './arenaConcoursePlan.js';

/**
 * Norfolk Scope's concourse, fitted out to be walked round.
 *
 * The room is there already: the arena's own files (landmarks/ScopeArena.js, ArenaGallery.js,
 * ArenaEntrance.js) build its glass, the five banks of doors, the piers, the flights up to the
 * gallery, the deck overhead and the wall of the seating bowl with its dark portals, because all of
 * it shows through the glass from the plaza. None of that is touched or drawn again. This is what
 * a concourse has that a view through a window doesn't need: a finished floor with a carpet down
 * the middle of it, a lit ceiling, doors in every portal of the bowl (shut), somewhere to sit, by
 * the windows and against the bowl's wall, and planting.
 *
 * It's the whole ring: you can walk all the way round and out by any of the five banks of doors.
 * And up any of the eight flights to the gallery, which is the same ring a storey higher, behind
 * the upper glass. The arena draws the flights, a handrail down the glass side of each, the
 * gallery's floor and the handrail that stands in from its glass. The concourse adds the rail down
 * the other side of each flight, a guard round the well each comes up through, the piece of floor
 * that's missing at the head of each, and on the gallery a carpet, seats and planting against the
 * bowl's wall and a pair of doors, shut, in each of its portals. It's a room on storeys (shared/interiors/storeys.js): the concourse, the gallery, and
 * each flight between them.
 *
 * It stands where the building does, so what's through the glass from in here is the plaza itself.
 * Fetched when you come up to a bank of doors, and let go when you've walked away
 * (shared/interiors).
 *
 * No lettering anywhere in it, no numbers, no posters, no counter with a name on: surfaces and
 * furniture. Every surface is a name from the interiors' palette (shared/interiors/materials.js),
 * the same ones Chrysler Hall's foyer wears across the plaza.
 *
 * @param footprint the arena's outline from the map ([x, z] points), or its circle: { x, z, r }
 */
export function buildArenaConcourse(footprint) {
  const plan = arenaConcoursePlan(footprint);
  const fit = new Fitout(FLOOR);
  floors(fit, plan);
  ceiling(fit, plan);
  bowlWall(fit, plan);
  for (const f of plan.flights) underFlight(fit, plan, f);
  // All of that stands in or against a wall the plan has already: none of it stops you a second time.
  fit.colliders.length = 0;
  for (const b of plan.bays) if (b.kind === 'window') lounge(fit, plan, b);
  // The gallery's seats and planting are against a wall the plan has, like the concourse's.
  fit.on(GALLERY, () => gallery(fit, plan));

  const group = fit.build('Scope Arena concourse');
  const floor = FLOOR + FLOOR_FINISH;
  const onCarpet = (x, z) => {
    const depth = plan.depthOf(x, z);
    return depth < RUNNER.from && depth > RUNNER.to;
  };
  const surfaceAt = (x, z) => (onCarpet(x, z) ? 'carpet' : 'concrete');

  // The walls are only worked out if you go in (in the dark of the door, where nobody's waiting on
  // a frame), and the gallery's only if you go up: coming up to the doors builds what's seen
  // through the glass and no more. A round room has hundreds of boxes for walls, and the camera
  // asks every one it's given about every step of its line of sight; it only looks a few metres
  // from you, so it's given the ones near you, picked again as you move (`near`).
  const walls = plan.walls();
  const up = storeys({
    start: 'concourse',
    near: { reach: NEAR, moved: MOVED },
    levels: {
      concourse: {
        rects: walls.rects,
        colliders: () => [...walls.concourse.colliders(), ...fit.colliders],
        camRects: walls.concourse.camRects,
        camBlocks: walls.concourse.camera,
        // (The first treads of each flight are the concourse's too: they're the way onto it.)
        groundAt: (x, z) => Math.max(onCarpet(x, z) ? floor + CARPET_PILE : floor, plan.stairGround.concourse(x, z) ?? 0),
        surfaceAt,
        // (Stepped off a flight with the camera tilted low, it's behind you over the treads.)
        camFloor: plan.camFloor.concourse,
      },
      gallery: {
        rects: walls.rects,
        colliders: walls.gallery.colliders,
        camRects: walls.gallery.camRects,
        camBlocks: walls.gallery.camera,
        groundAt: (x, z) => plan.stairGround.gallery(x, z) ?? (onCarpet(x, z) ? GALLERY + CARPET_PILE : GALLERY),
        surfaceAt,
      },
      // On a flight you walk by the gallery's walls (the flight's own rails are among them), and
      // the camera keeps under the deck or in the well the flight climbs in, and off the treads
      // and the deck behind you as you come down.
      ...Object.fromEntries(
        plan.flights.map((f) => {
          const tread = plan.stairGround.on(f);
          return [
            f.level,
            { rects: walls.rects, colliders: walls.gallery.colliders, camRects: () => walls.stairs.camRects(f), camBlocks: walls.stairs.camera, groundAt: (x, z) => Math.max(floor, tread(x, z) ?? GALLERY), camFloor: plan.camFloor.on(f) },
          ];
        })
      ),
    },
    stairs: plan.stairs,
  });

  return up.room({
    group,
    floor,
    /** For the checks. */
    plan,
    walls,
  });
}

/**
 * How far round you the camera's walls are picked, and how far you move before they're picked again
 * (m). The camera rides 6 m behind you at its furthest (world/Explore.js): every wall within
 * NEAR − MOVED of you is always among them.
 */
const NEAR = 9;
const MOVED = 2;

/**
 * Terrazzo from the bowl's wall out to the glass, a bay at a time: in a bay of doors it stops at
 * the inner row, where the arena's own vestibule floor and its mats begin. And a carpet all the way
 * round, down the middle of the way.
 */
function floors(fit, plan) {
  const { cx, cz, R, step, bays } = plan;
  for (const b of bays) {
    const r1 = b.kind === 'door' ? R - plan.doorLine(b) - 0.2 : R - SILL + 0.04;
    fit.ringFloor(finish.terrazzo, { cx, cz, r0: R - BOWL + 0.03, r1, from: b.a - step / 2, to: b.a + step / 2 }, { every: step / 8 });
  }
  fit.ringCarpet({ cx, cz, r0: R - RUNNER.from, r1: R - RUNNER.to }, { every: step / 8 });
}

/** A plastered ceiling under the deck, over the way round, with a downlight in front of each of the bowl's doors. */
function ceiling(fit, plan) {
  const { cx, cz, R, step, bays, lane } = plan;
  const drop = 0.05;
  const y = DECK - drop;
  fit.ringCeiling(finish.plaster, { cx, cz, r0: R - BOWL + 0.02, r1: R - lane.to - 0.1 }, y, drop, step / 8);
  for (const b of bays)
    for (const side of [-1, 1]) {
      const p = plan.at(b.a + (side * step) / 4, 6.9);
      fit.downlight(p.x, y, p.z, 0.11, 12);
    }
}

/**
 * The wall of the seating bowl. The arena draws two dark portals in it to a bay: each gets a pair
 * of doors, shut. Between one portal and the next the wall stands back in a niche: a seat in the
 * one on each bay's centre, planting in the one under each fork. (`face`: how far in the portals'
 * faces are. The gallery's are a little further than the concourse's.)
 */
function bowlWall(fit, plan, face = PORTAL.at - PORTAL.deep / 2) {
  const { step, bays } = plan;
  for (const b of bays) {
    for (const side of [-1, 1]) {
      const a = b.a + (side * step) / 4;
      const p = plan.at(a, face);
      fit.doors(p.x, p.z, plan.outward(a), 2.4, 2.5, { light: false });
    }
    const seat = plan.at(b.a, BOWL - 0.32);
    fit.banquette(seat.x, seat.z, plan.outward(b.a), 2, 0.56);
    const edge = b.a + step / 2;
    const pot = plan.at(edge, BOWL - 0.3);
    fit.planter(pot.x, pot.z, 1.6, 0.5, 0.55, plan.outward(edge));
  }
}

/** The arena's own metalwork, for what's added to it: bronze posts, a satin rail. */
const METAL = { surface: finish.bronze, top: finish.brass };

/**
 * A flight to the gallery. The arena's handrail is down its glass side, a post every other tread:
 * the same down the other. Under it, planting where the treads are too low to walk beneath, and a
 * seat under its head, looking into the concourse.
 */
function underFlight(fit, plan, f) {
  const spot = (depth, u) => {
    const p = plan.at(f.a, depth, u);
    return [p.x, p.z];
  };
  // Its rail on the concourse's side, a post on every other tread (where the plan has it, and stops you at it).
  fit.railing(f.rails.inner, { ...METAL, height: 1.05, post: 0.07, rail: RAIL.stair });
  fit.planter(...spot(3.7, 0), 2.1, 0.7, 0.4, plan.outward(f.a));
  fit.banquette(...spot(4.05, -f.foot * 2.55), plan.inward(f.a), 2.7);
}

/**
 * The gallery (stood on it: `fit.on(GALLERY, …)`). A carpet all the way round, over the one below.
 * Against the bowl's wall, what the concourse has: a pair of doors, shut, in each of its portals,
 * a seat between the two of a bay and planting under each fork. And round the well each flight
 * comes up through, a guard: across its end over the foot of the flight, along the edge of the
 * deck, and in to the head of each of the flight's rails. And at the head of each flight, floor:
 * the arena's own stops at a line from its centre, a hand short of the last tread at the glass
 * side, with the concourse to be seen through the gap. It's laid flush, in the concrete the treads
 * and the floor are both cast in, as thick as a tread: from above there's floor, and from below
 * the last tread reaches the slab.
 *
 * The arena's own handrail stands in from the upper glass, a post to every pane. Its two rails are
 * drawn to be seen from the plaza, through the glass, and from in here they aren't there at all:
 * the same two are put on its posts, to be seen from the gallery.
 */
function gallery(fit, plan) {
  const { cx, cz, R, step } = plan;
  fit.ringCarpet({ cx, cz, r0: R - RUNNER.from, r1: R - RUNNER.to }, { every: step / 8, lift: CARPET_PILE });
  bowlWall(fit, plan, REVEAL.at - REVEAL.deep / 2);
  const along = { cx, cz, r: R - GUARD.at };
  fit.ringRail(finish.brass, along, GUARD.high, { wide: 0.09, high: 0.08, every: step / 8 });
  fit.ringRail(finish.bronze, along, 0.18, { wide: 0.06, high: 0.08, every: step / 8 });
  // (Each along its line on the plan, which is also where you're stopped: arenaConcoursePlan.js, rails.)
  const guard = { ...METAL, height: GUARD.high, post: 0.075, rail: RAIL.guard };
  for (const f of plan.flights) {
    for (const line of [f.rails.guard, f.rails.head]) fit.railing(line, guard);
    // (finish.stone is the arena's own concrete, to the number: norfolk/materials.js, concreteDeep.)
    fit.plate(finish.stone, f.landing, { lift: 0, thick: STAIR.thick, tile: 1 });
  }
}

/**
 * A bay of windows on the plaza: two benches along the glass, with planting between them and at
 * each end. Each piece is turned to the curve of the wall where it stands.
 */
function lounge(fit, plan, b) {
  const depth = 1.5;
  const along = (s) => {
    const a = b.a + s / (plan.R - depth);
    const p = plan.at(a, depth);
    return [p.x, p.z, plan.outward(a)];
  };
  for (const s of [-4.9, 0, 4.9]) {
    const [x, z, turn] = along(s);
    fit.planter(x, z, 1.6, 0.6, 0.5, turn);
  }
  for (const s of [-2.5, 2.5]) {
    const [x, z, turn] = along(s);
    fit.bench(x, z, turn, 2.4);
  }
}
