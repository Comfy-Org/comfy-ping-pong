/**
 * A pack's triggers (schema.js says what they are), made into things that can be asked: has it
 * happened yet? Each is a node; a group's nodes are its `kids`.
 *
 *   node.test(at, dt, has)   has it happened? Asked every so often while its entry is unfound
 *                            (Engine.js). `at`: where the walker is and how fast ({ x, z, speed,
 *                            zone }); `dt`: seconds since it was last asked; `has(id)`: is that
 *                            entry found?
 *   node.count()             [how many of its parts are done, of how many]
 *   node.waiting()           the F spots it's waiting on just now (an 'interact' that's live)
 *   node.keep() / take(v)    what of it is worth remembering between visits, and that given back:
 *                            which of a group's parts are done. (A dwell's clock and a timed
 *                            sequence aren't: they start again.)
 *   node.rest()              forget everything
 *
 * Nothing here needs a browser, or anything of the game.
 */

/** Slower than this (m/s) is standing still. (A walker that's stopped eases down through it.) */
export const STILL = 0.25;

/** The node for a trigger, and (by way of `all`) every node under it. `key`: its own name in the pack ("great-dome", "full-circle/2"). */
export function compile(spec, key, all = []) {
  const node = GROUP[spec.type]?.(spec, key, all) ?? LEAF[spec.type](spec, key);
  node.key = key;
  node.type = spec.type;
  all.push(node);
  return node;
}

/** Stays true for `dwell` seconds on end (and, if it's asked, without moving) before it counts. */
function held(spec, inside) {
  let t = 0;
  return {
    test(at, dt) {
      const on = inside(at) && (!spec.still || (at.speed ?? 0) <= STILL);
      if (!spec.dwell) return on;
      t = on ? t + dt : 0;
      return t >= spec.dwell;
    },
    rest: () => void (t = 0),
  };
}

const once = { count: () => [0, 1], waiting: () => [], keep: () => undefined, take() {}, rest() {} };

const LEAF = {
  near(spec) {
    const [x, z] = spec.at;
    const r2 = spec.r * spec.r;
    return { ...once, ...held(spec, (at) => (at.x - x) ** 2 + (at.z - z) ** 2 <= r2) };
  },
  area(spec) {
    const [minX, minZ, maxX, maxZ] = spec.box;
    return { ...once, ...held(spec, (at) => at.x >= minX && at.x <= maxX && at.z >= minZ && at.z <= maxZ) };
  },
  zone: (spec) => ({ ...once, test: (at) => at.zone === spec.id }),
  found: (spec) => ({ ...once, test: (at, dt, has) => has(spec.ids ?? spec.kind) }),
  /** F at a spot. `pressed` is set by whoever hears the key (Engine.press), and used up by the asking. */
  interact(spec, key) {
    const node = {
      ...once,
      pressed: false,
      spot: Object.freeze({ key, label: spec.label, x: spec.at[0], z: spec.at[1], r: spec.r }),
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
      waiting: () => kids.flatMap((k) => k.waiting()),
      rest: () => kids.forEach((k) => k.rest()),
    };
  },
  /**
   * One after another. With `within`, the clock starts as the walker leaves the first (being
   * there again is starting again), and running out of time is starting again too: `lapsed` says
   * that's just happened, to whoever asks, once.
   */
  sequence(spec, key, all) {
    const kids = spec.of.map((c, i) => compile(c, `${key}/${i}`, all));
    const timed = spec.within > 0;
    let i = 0;
    let t = 0;
    const node = {
      kids,
      lapsed: false,
      test(at, dt, has) {
        if (timed && i > 0 && i < kids.length) {
          if (kids[0].test(at, dt, has)) {
            i = 1;
            t = 0;
          } else if ((t += dt) > spec.within) {
            node.rest();
            node.lapsed = true;
            return false;
          }
        }
        if (i < kids.length && kids[i].test(at, dt, has)) i++;
        return i >= kids.length;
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
        kids.forEach((k) => k.rest());
      },
    };
    return node;
  },
};
