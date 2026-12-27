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
 *   return { group, ...up.room() };    // the lists, groundAt, surfaceAt, and enter, leave and update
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
 * A landing can hang over a door. The room's doors are the storey's you came in on, unless a
 * storey says otherwise (`doors: true`, or false): on the others F doesn't take you out
 * (`canLeave`, which the manager asks).
 *
 * Nothing here needs three.js, or a browser: a plan and a check can use it.
 */

const LISTS = ['rects', 'colliders', 'camRects', 'camBlocks'];

/**
 * @param levels  each storey by name: { rects, colliders, camRects, camBlocks, groundAt(x, z) or floor, surfaceAt?, doors? }
 * @param start   the storey its doors are on (the first, unless it says)
 * @param stairs  [{ lower, upper, along(x, z) → metres up it from its foot, or null beside it, at, reach? }]
 * @param slack   how far past `at` you go before the storey changes, either way (m): standing on the line doesn't flicker
 */
export function storeys({ levels, start, stairs = [], slack = 0.1 }) {
  const names = Object.keys(levels ?? {});
  if (!names.length) throw new Error('A room with storeys needs at least one');
  start ??= names[0];
  if (!levels[start]) throw new Error(`No storey called "${start}" to start on`);
  for (const name of names) if (!Array.isArray(levels[name].rects) || !levels[name].rects.length) throw new Error(`Storey "${name}" has no floor to keep to (rects)`);
  for (const s of stairs) {
    if (!levels[s.lower] || !levels[s.upper] || s.lower === s.upper) throw new Error(`A stair goes between two storeys of the room: "${s.lower}" to "${s.upper}" isn't that`);
    if (typeof s.along !== 'function' || !Number.isFinite(s.at)) throw new Error('A stair says how far up it a place is (along), and where its storeys change hands (at)');
  }

  const live = Object.fromEntries(LISTS.map((k) => [k, []]));
  let level = null;
  const set = (name) => {
    if (!levels[name]) throw new Error(`No storey called "${name}"`);
    if (name === level) return false;
    level = name;
    for (const k of LISTS) {
      const into = live[k];
      into.length = 0;
      for (const item of levels[name][k] ?? []) into.push(item);
    }
    return true;
  };
  set(start);

  /** Where you are now. On a stair, past the place its storeys change hands, you're on the other one: true if that's just happened. */
  const update = (position) => {
    for (const s of stairs) {
      if (level !== s.lower && level !== s.upper) continue;
      const u = s.along(position.x, position.z);
      // (Only by passing the place itself: under the top of the flight, or over its foot on a landing, you're nowhere near it.)
      if (u === null || u === undefined || Math.abs(u - s.at) > (s.reach ?? 1)) continue;
      if (level === s.lower && u > s.at + slack) return set(s.upper);
      if (level === s.upper && u < s.at - slack) return set(s.lower);
    }
    return false;
  };
  const reset = () => set(start);
  const groundAt = (x, z) => levels[level].groundAt?.(x, z) ?? levels[level].floor ?? 0;
  const surfaceAt = (x, z) => levels[level].surfaceAt?.(x, z) ?? 'concrete';
  const canLeave = () => levels[level].doors ?? level === start;

  const up = {
    ...live,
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
    /**
     * All of it as a room hands it back to the manager (Interiors.js): spread it into the result
     * beside `group`. You come in on the storey the doors are on, whichever you left from.
     */
    room: () => ({
      ...live,
      groundAt,
      surfaceAt,
      canLeave,
      enter: () => void reset(),
      leave: () => void reset(),
      update: (dt, manager, position) => void (position && update(position)),
      storeys: up,
    }),
  };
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
