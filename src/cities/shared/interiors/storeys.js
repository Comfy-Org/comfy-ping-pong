/**
 * A room on more than one storey: a foyer with a stair up to a landing, a concourse with a gallery
 * over it.
 *
 * world/Explore.js walks on a plan: boxes that stop you, rectangles you keep to, and one height
 * for the ground at each place. That's a storey. Where a landing hangs over the floor you came in
 * on, one place on the plan is two places to stand, and which you're in is a matter of how you got
 * there. So a room with more than one storey gives a set of lists for each and says where its
 * stairs are, and this keeps track of which storey you're on and keeps the lists Explore was handed
 * filled with that storey's. They're the same arrays throughout, emptied and filled: Explore, the
 * camera and the edge pegs all read them afresh, so nothing else needs telling.
 *
 *   const up = storeys({
 *     start: 'ground',
 *     levels: {
 *       ground:  { rects, colliders, camRects, camBlocks, groundAt },
 *       landing: { rects, colliders, camRects, camBlocks, groundAt },
 *     },
 *     stairs: [{ lower: 'ground', upper: 'landing', along: steps.along, at: 0.4 }],
 *   });
 *   return up.room({ group });         // with the lists, groundAt, surfaceAt, and enter, leave and update
 *
 * You change storey on a stair, at one place along it: `at`, in metres from its foot (a step or two
 * up is right). Short of it you're still on the lower storey, past it on the upper. That asks two
 * things of the lists. Both storeys' have to let you stand a stride either side of that place, and
 * the lower storey's has to stop you within `reach` of it (the rest of the flight is the upper
 * storey's, and the floor underneath it may well be the lower's to walk on). And the camera rides
 * some three metres behind you, so both storeys' camRects should take in that much of the stair
 * and of the floor at its foot: it's over the low treads as you step off them, and over the floor
 * as you step on. Where they don't it's pulled in to you as the storeys change hands.
 *
 * A stair can pass through more than two: a flight up through a hole in a deck has the floor it
 * starts from, the deck it comes up onto, and in between a storey of its own, where the camera's
 * room is the well it climbs in. Storeys that differ only in that share their walls: hand both the
 * same arrays.
 *
 * A landing can hang over a door. The room's doors are the storey's you came in on, unless a
 * storey says otherwise (`doors: true`, or false): on the others F doesn't take you out
 * (`canLeave`, which the manager asks).
 *
 * The camera's room has a ceiling (a camRect's `top`) and walls, and no floor: on the level it
 * can't get under yours, since it looks at your head from a little above or a little below. On a
 * stair it can. Coming down with the camera tilted low, it's behind you and so further up the
 * flight, at the height of your eyes, where the treads are higher than that. So a storey can say
 * what's under the camera at each place (`camFloor`: the line of a flight's nosings, a deck, the
 * floor), and where the line from your eyes to the camera would come within `clear` of that, a box
 * is stood across it for the camera to stop at, as it stops at a wall: it comes in closer to you
 * and stays above the treads. (The manager says where the line is: `sight()`.)
 *
 * Nothing here needs three.js, or a browser: a plan and a check can use it.
 */
import { near } from './shapes.js';

const LISTS = ['rects', 'colliders', 'camRects', 'camBlocks'];
const NONE = [];
/** Along the camera's line, how far from your eyes it's first looked at, how often, and how far past the camera (m). */
const SIGHT = { from: 0.3, every: 0.08, past: 0.2 };
/** The box that stops the camera short of a floor: how big across (m). It's the near side that matters. */
const STOP = 0.6;

/**
 * @param levels  each storey by name: { rects, colliders, camRects, camBlocks, groundAt(x, z) or floor, surfaceAt?, doors?, camFloor? }.
 *                Any of the four lists can be a function that gives it, called the first time the
 *                storey's walked on: a room with a great many walls needn't work them out until someone's in it.
 *                `camFloor(x, z)`: how high what's under the camera is there, seen from this storey
 *                (null where there's nothing to keep off); or true, for the storey's own groundAt.
 * @param start   the storey its doors are on (the first, unless it says)
 * @param stairs  [{ lower, upper, along(x, z) → metres up it from its foot, or null beside it, at, reach? }]
 * @param slack   how far past `at` you go before the storey changes, either way (m): standing on the line doesn't flicker
 * @param near    for a room with a great many walls: the camera's given only those of a storey's
 *                camBlocks that come within this far of you (m; or { reach, moved }: picked again
 *                when you've moved that far, 2 m unless it says). It asks every one it's given
 *                about every step of its line of sight, and only looks a few metres from you.
 * @param clear   how far the camera's kept above a storey's camFloor (m)
 */
export function storeys({ levels, start, stairs = [], slack = 0.1, near: nearby = null, clear = 0.25 }) {
  const names = Object.keys(levels ?? {});
  if (!names.length) throw new Error('A room with storeys needs at least one');
  start ??= names[0];
  if (!levels[start]) throw new Error(`No storey called "${start}" to start on`);
  const floored = (name, rects) => {
    if (!Array.isArray(rects) || !rects.length) throw new Error(`Storey "${name}" has no floor to keep to (rects)`);
  };
  for (const name of names) if (typeof levels[name].rects !== 'function') floored(name, levels[name].rects);
  for (const s of stairs) {
    if (!levels[s.lower] || !levels[s.upper] || s.lower === s.upper) throw new Error(`A stair goes between two storeys of the room: "${s.lower}" to "${s.upper}" isn't that`);
    if (typeof s.along !== 'function' || !Number.isFinite(s.at)) throw new Error('A stair says how far up it a place is (along), and where its storeys change hands (at)');
  }
  const reach = nearby ? (typeof nearby === 'number' ? nearby : (nearby.reach ?? 9)) : 0;
  const moved = (nearby && typeof nearby === 'object' ? nearby.moved : null) ?? 2;

  const live = Object.fromEntries(LISTS.map((k) => [k, []]));
  /** Which list of a storey's each of Explore's was last filled from: two storeys that share one (the walls, say, and differ in the camera's room) don't copy it. */
  const from = {};
  let level = start;
  let filled = false;
  /** Where the camera's walls were last picked round. */
  let picked = null;
  /** The box the camera stops at short of a floor: one, moved to where it's wanted, and among the camera's walls only while it is. */
  const stop = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, name: 'floor' };
  let stopped = false;
  const unstop = () => {
    if (!stopped) return;
    stopped = false;
    const i = live.camBlocks.lastIndexOf(stop);
    if (i >= 0) live.camBlocks.splice(i, 1);
  };
  /** A storey's list, worked out if it hasn't been. */
  const list = (name, k) => {
    const of = levels[name];
    if (typeof of[k] === 'function') {
      of[k] = of[k]();
      if (k === 'rects') floored(name, of[k]);
    }
    return of[k] ?? NONE;
  };
  const fill = (name) => {
    level = name;
    for (const k of LISTS) {
      const source = list(name, k);
      if (from[k] === source) continue;
      from[k] = source;
      picked = k === 'camBlocks' ? null : picked;
      const into = live[k];
      into.length = 0;
      // (The camera's walls, of a great many, are the ones near you: look() puts them in.)
      if (k === 'camBlocks' && reach) continue;
      for (const item of source) into.push(item);
    }
  };
  /** Nothing's worked out, or put in Explore's lists, until something asks. */
  const ensure = () => {
    if (filled) return;
    filled = true;
    fill(level);
  };
  /** The camera's walls round a place; with none, it has none (you've left). */
  const look = (position) => {
    if (!reach) return;
    if (!position) {
      live.camBlocks.length = 0;
      picked = null;
      return;
    }
    if (picked && Math.abs(picked.x - position.x) < moved && Math.abs(picked.z - position.z) < moved) return;
    ensure();
    picked = { x: position.x, z: position.z };
    near(from.camBlocks, position.x, position.z, reach, live.camBlocks);
  };
  /** What's under the camera at a place, as high as it is, from the storey you're on; null if the storey doesn't say. */
  const camFloorAt = (x, z) => {
    const under = levels[level].camFloor;
    return under === true ? groundAt(x, z) : typeof under === 'function' ? under(x, z) : null;
  };
  /**
   * The camera's line this frame: { x, y, z } your eyes, { dx, dy, dz } the way from them to the
   * camera (a length of 1), `far` how far off it rides. Where that comes within `clear` of the
   * storey's camFloor, the stop is stood across it, its near side there; where it doesn't, there's
   * no stop. (The camera's stopped a hand short of whatever it's given: world/Explore.js.)
   */
  const sightline = (sight) => {
    unstop();
    if (!sight || !levels[level].camFloor) return null;
    const { x, y, z, dx, dy, dz, far } = sight;
    const flat = Math.hypot(dx, dz);
    if (!(flat > 1e-3) || !(far > 0)) return null;
    for (let d = SIGHT.from; d <= far + SIGHT.past; d += SIGHT.every) {
      const px = x + dx * d;
      const pz = z + dz * d;
      const under = camFloorAt(px, pz);
      if (under === null || under === undefined || y + dy * d >= under + clear) continue;
      // A square with that place on its near side: its middle is on along the line by as much as takes its edge there.
      const on = STOP / 2 / Math.max(Math.abs(dx), Math.abs(dz));
      const [cx, cz] = [px + dx * on, pz + dz * on];
      Object.assign(stop, { minX: cx - STOP / 2, maxX: cx + STOP / 2, minZ: cz - STOP / 2, maxZ: cz + STOP / 2 });
      ensure();
      live.camBlocks.push(stop);
      stopped = true;
      return d;
    }
    return null;
  };
  /** Onto a storey, wherever you are. With where that is, the camera's walls are picked at once. */
  const set = (name, position = null) => {
    if (!levels[name]) throw new Error(`No storey called "${name}"`);
    ensure();
    if (name === level) return false;
    unstop();
    fill(name);
    look(position);
    return true;
  };

  /**
   * Where you are now. On a stair, past the place its storeys change hands, you're on the other
   * one: true if that's just happened. `sight`: the camera's line (see sightline), for a storey
   * that keeps it off its floor.
   */
  const update = (position, sight = null) => {
    ensure();
    unstop();
    let changed = false;
    for (const s of stairs) {
      if (level !== s.lower && level !== s.upper) continue;
      const u = s.along(position.x, position.z);
      // (Only by passing the place itself: under the top of the flight, or over its foot on a landing, you're nowhere near it.)
      if (u === null || u === undefined || Math.abs(u - s.at) > (s.reach ?? 1)) continue;
      if (level === s.lower && u > s.at + slack) changed = set(s.upper, position);
      else if (level === s.upper && u < s.at - slack) changed = set(s.lower, position);
      if (changed) break;
    }
    look(position);
    sightline(sight);
    return changed;
  };
  const reset = () => set(start);
  function groundAt(x, z) {
    return levels[level].groundAt?.(x, z) ?? levels[level].floor ?? 0;
  }
  const surfaceAt = (x, z) => levels[level].surfaceAt?.(x, z) ?? 'concrete';
  const canLeave = () => levels[level].doors ?? level === start;
  /** Explore's four lists, as getters: reading one is what works a storey's out. */
  const lists = (onto) => {
    for (const k of LISTS) Object.defineProperty(onto, k, { enumerable: true, get: () => (ensure(), live[k]) });
    return onto;
  };

  const up = lists({
    /** The storey you're on. */
    get level() {
      return level;
    },
    names,
    set,
    reset,
    update,
    groundAt,
    surfaceAt,
    canLeave,
    /** What's under the camera at a place on the storey you're on (its camFloor), or null. */
    camFloorAt,
    /** How far the camera's kept above that. */
    clear,
    /**
     * All of it as a room hands it back to the manager (Interiors.js), with whatever else the room
     * has: `return up.room({ group, floor })`. (Or spread into a result, `...up.room()`, which
     * reads the lists there and then.) You come in on the storey the doors are on, whichever you
     * left from; and nothing changes hands unless you're in the room.
     */
    room: (more = {}) => {
      let inside = false;
      return Object.assign(
        lists({
          groundAt,
          surfaceAt,
          canLeave,
          enter: (manager, position) => {
            inside = true;
            reset();
            look(position ?? null);
          },
          leave: () => {
            inside = false;
            unstop();
            reset();
            look(null);
          },
          // (The manager knows where the camera's looking from: Interiors.js, sight().)
          update: (dt, manager, position) => void (inside && position && update(position, manager?.sight?.() ?? null)),
          storeys: up,
        }),
        more
      );
    },
  });
  return up;
}

/**
 * A straight flight of steps, for a storey's groundAt and a stair's `along`. Its foot is at (x, z),
 * the middle of its first riser, and it climbs toward `yaw` (as a walker faces: (sin yaw, cos yaw)):
 * `steps` treads, each `run` deep and `rise` above the last, the first of them `rise` above `base`.
 */
export function flight({ x, z, yaw, width, steps, run, rise, base = 0 }) {
  const dx = Math.sin(yaw);
  const dz = Math.cos(yaw);
  const length = steps * run;
  return {
    x, z, yaw, width, steps, run, rise, base, length,
    /** The height of its head: the landing's. */
    top: base + steps * rise,
    /**
     * How far up it a place is: metres along the ground from its foot (less than 0 short of the
     * foot, more than `length` past the head), or null if the place is off to one side of it, give
     * or take `margin`.
     */
    along(px, pz, margin = 0) {
      const u = (px - x) * dx + (pz - z) * dz;
      const v = (px - x) * dz - (pz - z) * dx;
      return Math.abs(v) <= width / 2 + margin ? u : null;
    },
    /** The height of the tread `s` metres from the foot: `base` short of it, the top from the head on. */
    heightAt(s) {
      return base + rise * Math.min(steps, Math.max(0, Math.floor(s / run + 1e-9) + 1));
    },
    /**
     * The line its nosings make, `s` metres from the foot: no steps in it, and never lower than the
     * treads. `base` a tread short of the foot, the top from the last tread on. It's what a rail
     * runs parallel to, and what a camera keeps clear of (a storey's camFloor).
     */
    rampAt(s) {
      return base + rise * Math.min(steps, Math.max(0, s / run + 1));
    },
    /** The middle of tread `i` (0 at the foot), for something that stands on it: { x, y, z }, moved `side` metres to the climber's left. */
    tread(i, side = 0) {
      const u = (i + 0.5) * run;
      return { x: x + dx * u + dz * side, y: base + rise * (i + 1), z: z + dz * u - dx * side };
    },
    /** A place `s` metres along it and `side` to the climber's left, on the plan: { x, z }. */
    place(s, side = 0) {
      return { x: x + dx * s + dz * side, z: z + dz * s - dx * side };
    },
  };
}
