/**
 * A pack's triggers (schema.js says what they are), made into things that can be asked: has it
 * happened yet? Each is a node; a group's nodes are its `kids`.
 *
 *   node.test(at, dt, has)   has it happened? Asked every so often while its entry is unfound
 *                            (Engine.js). `at`: where the walker is, how fast, and which way the
 *                            eye is turned on the ground ({ x, z, speed, zone, lookX, lookZ });
 *                            `dt`: seconds since it was last asked; `has(id)`: is that entry found?
 *   node.count()             [how many of its parts are done, of how many]
 *   node.waiting()           the F spots it's waiting on just now (an 'interact' that's live)
 *   node.keep() / take(v)    what of it is worth remembering between visits, and that given back:
 *                            which of a group's parts are done. (A dwell's clock and a timed
 *                            sequence aren't: they start again.)
 *   node.rest()              forget everything
 *   node.wait(ctx)           how long it has still to be held, if it's one that takes a while
 *                            (`dwell`) and its clock is running now: seconds, or null. The clock
 *                            runs only while everything it asks is so, so a number here means
 *                            there's nothing to do but wait. A group answers for whichever of
 *                            its parts is nearest to done; a `found` for the entries it names
 *                            (`ctx`, as for where)
 *   node.where(at, ctx)      where on the ground it's to be done, for whoever points the way: the
 *                            nearest place to `at` that's still to do, as { x, z, r, facing } (a
 *                            box is the nearest point of itself, with no r), or null if it has
 *                            no one place (a zone that doesn't say where in it to make for). With `ctx.all` it's where the whole of it
 *                            is, done or not: the nearest of all its places, or where it begins
 *                            if it's done in order (Engine.back). `ctx`: { has(id), of(id) }: is
 *                            that entry found, and its own node (a 'found' is done at the places
 *                            of the entries it waits for)
 *
 * A sequence against the clock also has:
 *
 *   node.within              how long it's given (s)
 *   node.left()              how long is left on its clock (s), or null if it isn't running
 *   node.pass(dt)            time that went by with nobody asking (the walker was off the street)
 *   node.took()              how long it took, once it's done (s, from leaving the first of them
 *                            to the last): until it's rested. Null before, and for one that isn't timed
 *   node.marks()             what its clock said as each of them was reached, this run: [0, …], one
 *                            for each that's done (the first is where the clock starts). The last
 *                            of a run that's done is how long it took. Null for one that isn't timed
 *
 * Nothing here needs a browser, or anything of the game.
 */

/** Slower than this (m/s) is standing still. (A walker that's stopped eases down through it.) */
export const STILL = 0.25;
/** How far either side of a point is still looking toward it (degrees), where a trigger doesn't say. */
export const ARC = 30;

/** The node for a trigger, and (by way of `all`) every node under it. `key`: its own name in the pack ("great-dome", "full-circle/2"). */
export function compile(spec, key, all = []) {
  const node = GROUP[spec.type]?.(spec, key, all) ?? LEAF[spec.type](spec, key);
  node.key = key;
  node.type = spec.type;
  all.push(node);
  return node;
}

/**
 * Is the eye turned toward a point: within `arc` degrees either side of the line to it from where
 * the walker stands? (`at.lookX`, `at.lookZ`: which way the eye's turned, on the ground. A street
 * that can't say has nothing looked at.)
 */
function turned(spec) {
  const [fx, fz] = spec.facing;
  const least = Math.cos(((spec.arc ?? ARC) * Math.PI) / 180);
  return (at) => {
    const lx = at.lookX ?? 0;
    const lz = at.lookZ ?? 0;
    const dx = fx - at.x;
    const dz = fz - at.z;
    const n = Math.hypot(lx, lz) * Math.hypot(dx, dz);
    return n > 0 && (lx * dx + lz * dz) / n >= least;
  };
}

/** Stays true for `dwell` seconds on end (and, if it's asked, without moving, or looking the right way) before it counts. */
function held(spec, inside) {
  let t = 0;
  const toward = spec.facing ? turned(spec) : null;
  return {
    test(at, dt) {
      const on = inside(at) && (!spec.still || (at.speed ?? 0) <= STILL) && (!toward || toward(at));
      if (!spec.dwell) return on;
      t = on ? t + dt : 0;
      return t >= spec.dwell;
    },
    rest: () => void (t = 0),
    wait: () => (spec.dwell && t > 0 ? Math.max(0, spec.dwell - t) : null),
  };
}

const once = { count: () => [0, 1], waiting: () => [], keep: () => undefined, take() {}, rest() {}, where: () => null, wait: () => null };
/** The least of some waits (any that are null aren't waiting), or null. */
const least = (waits) => waits.reduce((a, b) => (b === null || b === undefined ? a : a === null ? b : Math.min(a, b)), null);

/** How far `at` is from the edge of a place (less than nothing, inside it). */
const short = (at, p) => Math.hypot(p.x - at.x, p.z - at.z) - p.r;
/** The nearest of some places (any that are null aren't places), or null. */
function nearest(at, places) {
  let best = null;
  for (const p of places) if (p && (!best || short(at, p) < short(at, best))) best = p;
  return best;
}

const LEAF = {
  near(spec) {
    const [x, z] = spec.at;
    const r2 = spec.r * spec.r;
    const place = Object.freeze({ x, z, r: spec.r, facing: spec.facing ?? null });
    return { ...once, ...held(spec, (at) => (at.x - x) ** 2 + (at.z - z) ** 2 <= r2), where: () => place };
  },
  area(spec) {
    const [minX, minZ, maxX, maxZ] = spec.box;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    return {
      ...once,
      ...held(spec, (at) => at.x >= minX && at.x <= maxX && at.z >= minZ && at.z <= maxZ),
      // (The nearest of it to whoever asks: a long box is a long way from its middle to its end.)
      where: (at) => ({ x: clamp(at.x, minX, maxX), z: clamp(at.z, minZ, maxZ), r: 0, facing: spec.facing ?? null }),
    };
  },
  zone(spec) {
    // (No one place, unless it says where in it to make for.)
    const place = spec.at ? Object.freeze({ x: spec.at[0], z: spec.at[1], r: spec.r, facing: null }) : null;
    return { ...once, test: (at) => at.zone === spec.id, where: () => place };
  },
  found: (spec) => ({
    ...once,
    test: (at, dt, has) => has(spec.ids ?? spec.kind),
    // (Every entry of a kind is no one place: only those it names are somewhere to go.)
    where: (at, ctx) => (spec.ids && ctx ? nearest(at, spec.ids.map((id) => (ctx.has(id) ? null : (ctx.of(id)?.where(at, ctx) ?? null)))) : null),
    // (…and what's being held is whichever of those is.)
    wait: (ctx) => (spec.ids && ctx ? least(spec.ids.map((id) => (ctx.has(id) ? null : (ctx.of(id)?.wait?.(ctx) ?? null)))) : null),
  }),
  /** F at a spot. `pressed` is set by whoever hears the key (Engine.press), and used up by the asking. */
  interact(spec, key) {
    const place = Object.freeze({ x: spec.at[0], z: spec.at[1], r: spec.r, facing: null });
    const node = {
      ...once,
      pressed: false,
      spot: Object.freeze({ key, label: spec.label, x: spec.at[0], z: spec.at[1], r: spec.r }),
      where: () => place,
      test() {
        const was = node.pressed;
        node.pressed = false;
        return was;
      },
      waiting: () => [node],
      rest: () => void (node.pressed = false),
    };
    return node;
  },
};

const GROUP = {
  /** Each of them, in any order: one that's happened stays happened. */
  all(spec, key, all) {
    const kids = spec.of.map((c, i) => compile(c, `${key}/${i}`, all));
    const done = new Set();
    return {
      kids,
      test(at, dt, has) {
        kids.forEach((k, i) => !done.has(i) && k.test(at, dt, has) && done.add(i));
        return done.size === kids.length;
      },
      count: () => [done.size, kids.length],
      has: (i) => done.has(i),
      where: (at, ctx) => nearest(at, kids.map((k, i) => (done.has(i) && !ctx?.all ? null : k.where(at, ctx)))),
      wait: (ctx) => least(kids.map((k, i) => (done.has(i) ? null : k.wait(ctx)))),
      waiting: () => kids.flatMap((k, i) => (done.has(i) ? [] : k.waiting())),
      keep: () => (done.size ? [...done].sort((a, b) => a - b) : undefined),
      take(v) {
        done.clear();
        if (Array.isArray(v)) for (const i of v) if (Number.isInteger(i) && i >= 0 && i < kids.length) done.add(i);
      },
      rest() {
        done.clear();
        kids.forEach((k) => k.rest());
      },
    };
  },
  any(spec, key, all) {
    const kids = spec.of.map((c, i) => compile(c, `${key}/${i}`, all));
    return {
      ...once,
      kids,
      // (Every one of them is asked each time: a press that was meant for one isn't left waiting.)
      test: (at, dt, has) => kids.map((k) => k.test(at, dt, has)).some(Boolean),
      where: (at, ctx) => nearest(at, kids.map((k) => k.where(at, ctx))),
      wait: (ctx) => least(kids.map((k) => k.wait(ctx))),
      waiting: () => kids.flatMap((k) => k.waiting()),
      rest: () => kids.forEach((k) => k.rest()),
    };
  },
  /**
   * One after another. With `within`, the clock starts as the walker leaves the first (being
   * there again is starting again), and running out of time is starting again too: `lapsed` says
   * that's just happened, to whoever asks, once. It may end where it began (a lap): being there
   * when that's the one that's due is finishing, not starting again.
   */
  sequence(spec, key, all) {
    const kids = spec.of.map((c, i) => compile(c, `${key}/${i}`, all));
    const timed = spec.within > 0;
    let i = 0;
    let t = 0;
    /** What the clock said as each was reached, this run. */
    let marks = [];
    const node = {
      kids,
      lapsed: false,
      within: timed ? spec.within : 0,
      test(at, dt, has) {
        if (i >= kids.length) return true;
        // (The one that's due and the first are each asked once, whatever the other says: a dwell's clock is its own, and has to be kept.)
        const due = kids[i].test(at, dt, has);
        if (timed && i > 0) {
          const back = kids[0].test(at, dt, has);
          if (back && !due) {
            i = 1;
            t = 0;
            marks = [0];
            return false;
          }
          if ((t += dt) > spec.within) {
            node.rest();
            node.lapsed = true;
            return false;
          }
        }
        if (due) {
          i++;
          if (timed) marks.push(t);
        }
        return i >= kids.length;
      },
      left: () => (timed && i > 0 && i < kids.length ? Math.max(0, spec.within - t) : null),
      took: () => (timed && i >= kids.length ? t : null),
      marks: () => (timed ? [...marks] : null),
      where: (at, ctx) => (ctx?.all ? kids[0].where(at, ctx) : i < kids.length ? kids[i].where(at, ctx) : null),
      // (The one that's due. Back on the first of a race that's being run, that one's clock is no step's to wait for.)
      wait: (ctx) => (i < kids.length ? kids[i].wait(ctx) : null),
      pass(dt) {
        if (timed && i > 0 && i < kids.length && dt > 0) t += dt;
      },
      count: () => [i, kids.length],
      has: (k) => k < i,
      waiting: () => (i >= kids.length ? [] : [...kids[i].waiting(), ...(timed && i > 0 ? kids[0].waiting() : [])]),
      keep: () => (timed || !i ? undefined : i),
      take(v) {
        i = !timed && Number.isInteger(v) && v > 0 && v < kids.length ? v : 0;
      },
      rest() {
        i = 0;
        t = 0;
        marks = [];
        kids.forEach((k) => k.rest());
      },
    };
    return node;
  },
};
