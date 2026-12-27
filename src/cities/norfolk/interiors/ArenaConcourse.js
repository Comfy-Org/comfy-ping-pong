import { Fitout, FLOOR_FINISH, CARPET_PILE } from '../../shared/interiors/kit.js';
import * as finish from '../../shared/interiors/materials.js';
import { near } from '../../shared/interiors/shapes.js';
import { arenaConcoursePlan, FLOOR, DECK, BOWL, PORTAL, SILL, RUNNER } from './arenaConcoursePlan.js';

/**
 * Norfolk Scope's concourse, fitted out to be walked round.
 *
 * The room is there already: the arena's own files (landmarks/ScopeArena.js, ArenaGallery.js,
 * ArenaEntrance.js) build its glass, the five banks of doors, the piers, the flights up to the
 * gallery, the deck overhead and the wall of the seating bowl with its dark portals, because all of
 * it shows through the glass from the plaza. None of that is touched or drawn again. This is what
 * a concourse has that a view through a window doesn't need: a finished floor with a carpet down
 * the middle of it, a lit ceiling, doors in every portal of the bowl (shut), somewhere to sit, by
 * the windows and against the bowl's wall, planting, and a rope across the foot of each flight.
 *
 * It's the whole ring: you can walk all the way round and out by any of the five banks of doors.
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

  const group = fit.build('Scope Arena concourse');
  const floor = FLOOR + FLOOR_FINISH;
  // The walls are only worked out if you go in (in the dark of the door, where nobody's waiting on
  // a frame): coming up to the doors builds what's seen through the glass and no more.
  let walls = null;
  let all = null;
  const built = () => (walls ??= plan.walls());
  const onCarpet = (x, z) => {
    const depth = plan.depthOf(x, z);
    return depth < RUNNER.from && depth > RUNNER.to;
  };

  // A round room has hundreds of boxes for walls, and the camera asks every one it's given about
  // every step of its line of sight. It only looks a few metres from you: it's given the ones near
  // you, picked again as you move (as cities/norfolk/Ground.js does for the street).
  const camBlocks = [];
  let picked = null;
  let within = false;
  const look = (position) => {
    if (picked && Math.abs(picked.x - position.x) < MOVED && Math.abs(picked.z - position.z) < MOVED) return;
    picked = { x: position.x, z: position.z };
    near(built().camera, position.x, position.z, NEAR, camBlocks);
  };

  return {
    group,
    floor,
    groundAt: (x, z) => (onCarpet(x, z) ? floor + CARPET_PILE : floor),
    surfaceAt: (x, z) => (onCarpet(x, z) ? 'carpet' : 'concrete'),
    get rects() {
      return built().rects;
    },
    get colliders() {
      return (all ??= [...built().colliders, ...fit.colliders]);
    },
    get camRects() {
      return built().camRects;
    },
    camBlocks,
    enter: (_, position) => {
      within = true;
      picked = null;
      look(position);
    },
    leave: () => {
      within = false;
      camBlocks.length = 0;
    },
    update: (_, __, position) => within && look(position),
    /** For the checks. */
    plan,
    get camera() {
      return built().camera;
    },
  };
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
 * one on each bay's centre, planting in the one under each fork.
 */
function bowlWall(fit, plan) {
  const { step, bays } = plan;
  const face = PORTAL.at - PORTAL.deep / 2;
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

/**
 * Under a flight to the gallery: a rope across its foot, planting where the treads are too low to
 * walk beneath, and a seat under its head, looking into the concourse.
 */
function underFlight(fit, plan, f) {
  const spot = (depth, u) => {
    const p = plan.at(f.a, depth, u);
    return [p.x, p.z];
  };
  fit.ropeLine([2.05, 3.2, 4.35].map((depth) => spot(depth, f.rope)));
  fit.planter(...spot(3.7, 0), 2.1, 0.7, 0.4, plan.outward(f.a));
  fit.banquette(...spot(4.05, -f.foot * 2.55), plan.inward(f.a), 2.7);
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
