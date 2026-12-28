/**
 * A pack: what there is to find on one city's street, as plain data. This file says what a pack
 * may be, and refuses one that isn't (definePack), so that everything after it (Engine.js, Hud.js)
 * can take a pack at its word.
 *
 *   {
 *     city: 'norfolk',                  the city it's for (cities/index.js: the manifest's id)
 *     title: 'Downtown finds',          what the list of them is headed (optional)
 *     done: 'one line',                 what's said when every one of them is found (optional): a
 *                                       toast then, and the list's own first line from then on
 *     bounds: { minX, maxX, minZ, maxZ } the city's walk, if it's to be held to it (optional)
 *     entries: [ … ]
 *   }
 *
 * An entry is one of three kinds:
 *
 *   discovery   a place, found by walking up to it. Its name isn't shown until it's found.
 *   egg         something hidden: nothing says it's there (unless the pack gives it a `hint`).
 *   mission     something to do, in steps: its name and its steps are in the list from the start.
 *
 *   { id: 'great-dome', kind: 'discovery', title: 'The Great Dome', note: 'one line about it',
 *     hint: 'said in the list before it is found', trigger: { … },
 *     after: ['another-id'],     not live until those are found (optional)
 *     chunk: 'arena',            not live until that piece of the city is built (optional:
 *                                the street's CityChunks, cities/shared/CityChunks.js: get(id))
 *     effect: 'chime' }          what happens when it's found (effects.js; optional, or a list)
 *
 *   An Easter egg may also have
 *     clue: 'a short line'       what's said of it once the walker has come near it without finding
 *                                it: a toast then, and its line in the list from then on (optional)
 *
 *   A mission or an Easter egg may also have
 *     done: 'a short line'       what the tracker says for a few seconds when it's finished
 *                                (optional: finish.js has a plain line for one that doesn't say).
 *                                A place has no such line: its note is what's said when it's found
 *
 *   { id: 'full-circle', kind: 'mission', title: 'Full Circle', note: '…',
 *     steps: [{ title: 'North side', trigger: { … } }, … ],
 *     order: 'any' | 'sequence', within: 90,    in any order (the default), or in this one; and,
 *                                               in order, within so many seconds of the first
 *     guide: false,                             the tracker isn't to point the way to its next
 *                                               step, as it does for any other (optional)
 *     again: true }                             a mission against the clock (`within`) that can be
 *                                               run again once it's done, for a better time (optional)
 *
 * A trigger says when. All distances are metres on the ground, in the street's own frame (x, z):
 *
 *   { type: 'near', at: [x, z], r: 12 }                   within r of a point; and with
 *        dwell: 4                                         for that many seconds without leaving;
 *        still: true                                      standing still the while;
 *        facing: [x, z], arc: 25                          looking toward that point the while: the
 *                                                         eye within so many degrees either side of
 *                                                         it (30, if `arc` isn't given). The point is
 *                                                         what's looked at, wherever it is: it needn't
 *                                                         be anywhere a walker can get to
 *   { type: 'area', box: [minX, minZ, maxX, maxZ] }       inside a rectangle (dwell, still, facing as above)
 *   { type: 'zone', id: 'scope-plaza' }                   in one of the street's named zones (zoneAt); and with
 *        at: [x, z], r: 8                                 somewhere in it to make for, when the way to it is shown
 *                                                         (it's found anywhere in the zone, all the same)
 *   { type: 'interact', at: [x, z], r: 1.4, label: '…' }  F, at a spot the game prompts for
 *   { type: 'found', ids: ['a', 'b'] }                    when those entries have been found; or
 *   { type: 'found', kind: 'discovery' }                  every entry of a kind
 *   { type: 'all', of: [ … ] }                            each of them, in any order
 *   { type: 'any', of: [ … ] }                            any one of them
 *   { type: 'sequence', of: [ … ], within: 20 }           one after another (and in that long)
 *
 * What a pack can't be:
 *
 *   anywhere but the street   (`world`, if it's given at all, is 'lobby': nothing is ever placed
 *                             in an office, on a floor upstairs or on a roof)
 *   worded as it likes        every word it shows goes by privacy.js: no brand, no real person,
 *                             no number but a pier's, nothing indoors, no sign's lettering
 *
 * Nothing here needs a browser, or anything of the game.
 */
import { lint } from './privacy.js';
import { ARC } from './triggers.js';

export const KINDS = Object.freeze(['discovery', 'egg', 'mission']);
/** The world a pack is in: the street. (It's called 'lobby' wherever the game says which world you're in.) */
export const STREET = 'lobby';
export const LEAVES = Object.freeze(['near', 'area', 'zone', 'interact', 'found']);
export const GROUPS = Object.freeze(['all', 'any', 'sequence']);
/** How much of anything a pack may have. (r, dwell, within: metres and seconds.) */
export const LIMITS = Object.freeze({
  entries: 200, title: 40, note: 100, hint: 70, done: 60, label: 26, steps: 8, group: 8, depth: 3,
  near: [1, 80], interact: [0.6, 3], dwell: 30, within: 3600, effects: 4, arc: [5, 90],
});

const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const EFFECT = /^[a-z][A-Za-z]*$/;
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** A pack that can't be used: `problems` is every reason, each a line. */
export class PackError extends Error {
  constructor(city, problems) {
    super(`[missions] the pack for "${city}" can't be used:\n  ${problems.join('\n  ')}`);
    this.name = 'PackError';
    this.problems = problems;
  }
}

/**
 * A pack as it's used: checked, with its defaults filled in, and frozen. Throws PackError (with
 * every problem, not just the first) if it's anything but a pack.
 */
export function definePack(raw) {
  const { pack, problems } = read(raw);
  if (problems.length) throw new PackError(raw?.city ?? '?', problems);
  return pack;
}

/** What's wrong with a pack: a list of lines, empty if nothing is. (definePack, without the throw.) */
export const checkPack = (raw) => read(raw).problems;

function read(raw) {
  const problems = [];
  const bad = (where, what) => void problems.push(`${where}: ${what}`);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { pack: null, problems: ['a pack is an object: { city, entries }'] };

  const city = typeof raw.city === 'string' && ID.test(raw.city) ? raw.city : (bad('city', 'the id of the city it is for, as cities/index.js has it'), '?');
  if (own(raw, 'world') && raw.world !== STREET) bad('world', `a pack is for the street ('${STREET}'): nothing is placed indoors, upstairs or on a roof`);
  const title = own(raw, 'title') ? words(raw.title, 'title', LIMITS.title, bad) : '';
  // (Words like any others: held to the same length as an entry's own last line, and read for the same things.)
  const done = own(raw, 'done') ? words(raw.done, 'done', LIMITS.done, bad) : '';
  const bounds = own(raw, 'bounds') ? box(raw.bounds, 'bounds', bad) : null;
  if (!Array.isArray(raw.entries) || !raw.entries.length) return { pack: null, problems: [...problems, 'entries: a list of at least one thing to find'] };
  if (raw.entries.length > LIMITS.entries) bad('entries', `no more than ${LIMITS.entries}`);

  const ids = new Set();
  const entries = raw.entries.map((e, i) => entry(e, `entries[${i}]`, { ids, bounds, bad }));
  // What waits on what: an entry that's `after` another, or whose trigger is another's being found.
  const byId = new Map(entries.filter(Boolean).map((e) => [e.id, e]));
  const waits = new Map();
  for (const e of byId.values()) {
    const on = new Set(e.after);
    for (const leaf of leaves(e.trigger)) {
      if (leaf.type !== 'found') continue;
      for (const id of leaf.ids ?? [...byId.values()].filter((o) => o.kind === leaf.kind).map((o) => o.id)) on.add(id);
    }
    for (const id of on) if (!byId.has(id)) bad(e.id, `waits on "${id}", which isn't in the pack`);
    waits.set(e.id, [...on].filter((id) => byId.has(id)));
  }
  for (const id of byId.keys()) if (circles(id, waits)) bad(id, 'waits on itself, by one way or another: it could never be found');
  if (problems.length) return { pack: null, problems };
  return { pack: deepFreeze({ city, title, done, world: STREET, bounds, entries }), problems };
}

function entry(e, where, { ids, bounds, bad }) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return void bad(where, 'an entry is an object: { id, kind, title, trigger }');
  const id = typeof e.id === 'string' && ID.test(e.id) ? e.id : null;
  if (!id) return void bad(where, 'id: small letters, figures and hyphens ("great-dome")');
  where = id;
  if (ids.has(id)) bad(where, 'there is another entry with this id');
  ids.add(id);
  if (!KINDS.includes(e.kind)) return void bad(where, `kind: one of ${KINDS.join(', ')}`);
  if (own(e, 'world') && e.world !== STREET) bad(where, `world: only the street ('${STREET}'): nothing is placed indoors, upstairs or on a roof`);
  const out = {
    id,
    kind: e.kind,
    title: words(e.title, `${where}.title`, LIMITS.title, bad),
    note: own(e, 'note') ? words(e.note, `${where}.note`, LIMITS.note, bad) : '',
    hint: own(e, 'hint') ? words(e.hint, `${where}.hint`, LIMITS.hint, bad) : '',
    clue: '',
    done: '',
    after: [],
    chunk: null,
    guide: true,
    again: false,
    effect: null,
    steps: null,
    trigger: null,
  };
  if (own(e, 'after')) {
    const after = typeof e.after === 'string' ? [e.after] : e.after;
    if (!Array.isArray(after) || !after.every((a) => typeof a === 'string' && ID.test(a)) || after.includes(id)) bad(where, 'after: the id, or ids, of other entries');
    else out.after = [...new Set(after)];
  }
  if (own(e, 'chunk')) {
    if (typeof e.chunk !== 'string' || !e.chunk) bad(where, 'chunk: the id of a piece of the city (the street’s CityChunks)');
    else out.chunk = e.chunk;
  }
  if (own(e, 'done')) {
    if (e.kind === 'discovery') bad(where, 'done: only a mission or an Easter egg is finished (a place is found, and its note says so)');
    else out.done = words(e.done, `${where}.done`, LIMITS.done, bad);
  }
  if (own(e, 'clue')) {
    if (e.kind !== 'egg') bad(where, 'clue: only on an Easter egg (what’s said of it once the walker has come near it)');
    else out.clue = words(e.clue, `${where}.clue`, LIMITS.hint, bad);
  }
  if (own(e, 'guide')) {
    if (e.kind !== 'mission' || typeof e.guide !== 'boolean') bad(where, 'guide: true or false, and only on a mission (is the tracker to point the way to its next step?)');
    else out.guide = e.guide;
  }
  if (own(e, 'effect')) {
    const effect = typeof e.effect === 'string' ? [e.effect] : e.effect;
    if (!Array.isArray(effect) || effect.length > LIMITS.effects || !effect.every((f) => typeof f === 'string' && EFFECT.test(f))) bad(where, 'effect: the name of an effect, or a short list of them (effects.js)');
    else out.effect = effect;
  }
  const at = { bounds, bad };
  if (e.kind === 'mission') {
    if (own(e, 'trigger')) bad(where, 'a mission has steps, not a trigger');
    const order = e.order ?? 'any';
    if (order !== 'any' && order !== 'sequence') bad(where, "order: 'any' or 'sequence'");
    if (!Array.isArray(e.steps) || e.steps.length < 2 || e.steps.length > LIMITS.steps) return void bad(where, `steps: between 2 and ${LIMITS.steps} of them, each { title, trigger }`);
    const steps = e.steps.map((s, i) => {
      const here = `${where}.steps[${i}]`;
      if (!s || typeof s !== 'object') return void bad(here, 'a step is { title, trigger }');
      return { title: words(s.title, `${here}.title`, LIMITS.title, bad), trigger: trigger(s.trigger, here, 1, at) };
    });
    if (steps.some((s) => !s || !s.trigger)) return null;
    out.steps = steps.map((s) => ({ title: s.title }));
    out.trigger = { type: order === 'sequence' ? 'sequence' : 'all', of: steps.map((s) => s.trigger) };
    if (own(e, 'within')) {
      if (order !== 'sequence') bad(where, 'within: only steps that are in order can be timed');
      else if (!num(e.within) || e.within < 1 || e.within > LIMITS.within) bad(where, `within: seconds, 1 to ${LIMITS.within}`);
      else out.trigger.within = e.within;
    }
    if (own(e, 'again')) {
      if (typeof e.again !== 'boolean') bad(where, 'again: true or false (can it be run again once it is done, for a better time?)');
      else if (e.again && !out.trigger.within) bad(where, 'again: only a mission against the clock (`within`) is run again: it is for a better time');
      else out.again = e.again;
    }
  } else {
    if (own(e, 'steps')) bad(where, `only a mission has steps: a ${e.kind} has a trigger`);
    if (own(e, 'again')) bad(where, 'again: only a mission against the clock is run again');
    out.trigger = trigger(e.trigger, where, 0, at);
    if (!out.trigger) return null;
  }
  return out;
}

function trigger(t, where, depth, at) {
  const { bounds, bad } = at;
  if (!t || typeof t !== 'object' || Array.isArray(t)) return void bad(where, 'trigger: an object with a type ({ type: "near", at: [x, z], r })');
  const here = `${where}.${t.type}`;
  const point = (p) => {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(num)) return void bad(here, 'at: [x, z], in metres');
    if (bounds && !(p[0] >= bounds.minX && p[0] <= bounds.maxX && p[1] >= bounds.minZ && p[1] <= bounds.maxZ)) return void bad(here, `at: (${p}) is outside the pack's bounds`);
    return [p[0], p[1]];
  };
  const within = (v, [lo, hi], name) => (num(v) && v >= lo && v <= hi ? v : void bad(here, `${name}: ${lo} to ${hi}`));
  const waiting = (out) => {
    if (own(t, 'dwell')) out.dwell = within(t.dwell, [0, LIMITS.dwell], 'dwell (seconds)') ?? 0;
    if (own(t, 'still')) out.still = t.still === true ? true : t.still === false ? false : (bad(here, 'still: true or false'), false);
    if (out.still && !out.dwell) bad(here, 'still: goes with a dwell (how long to stand there)');
    return looking(out);
  };
  // What's looked at from there. It has to be far enough off to be the same way from wherever in the place the walker stands.
  const looking = (out) => {
    if (!own(t, 'facing')) {
      if (own(t, 'arc')) bad(here, 'arc: goes with facing (the point looked toward)');
      return out;
    }
    const f = t.facing;
    if (!Array.isArray(f) || f.length !== 2 || !f.every(num)) {
      bad(here, 'facing: [x, z], the point looked toward');
      return out;
    }
    if (out.at && Math.hypot(f[0] - out.at[0], f[1] - out.at[1]) < 2 * out.r) bad(here, `facing: (${f}) is too near (${out.at}) to be the same way from everywhere within ${out.r} m of it: at least twice r off`);
    if (out.box && f[0] >= out.box[0] && f[0] <= out.box[2] && f[1] >= out.box[1] && f[1] <= out.box[3]) bad(here, `facing: (${f}) is inside the box it is looked at from`);
    out.facing = [f[0], f[1]];
    out.arc = own(t, 'arc') ? (within(t.arc, LIMITS.arc, 'arc (degrees either side)') ?? ARC) : ARC;
    return out;
  };
  switch (t.type) {
    case 'near': {
      const p = point(t.at);
      const r = within(t.r, LIMITS.near, 'r (metres)');
      return p && r ? waiting({ type: 'near', at: p, r, dwell: 0, still: false }) : undefined;
    }
    case 'area': {
      const b = t.box;
      if (!Array.isArray(b) || b.length !== 4 || !b.every(num) || b[0] >= b[2] || b[1] >= b[3]) return void bad(here, 'box: [minX, minZ, maxX, maxZ]');
      if (!point([b[0], b[1]]) || !point([b[2], b[3]])) return undefined;
      return waiting({ type: 'area', box: [...b], dwell: 0, still: false });
    }
    case 'zone': {
      if (typeof t.id !== 'string' || !t.id) return void bad(here, 'id: one of the street’s zones (its zoneAt)');
      const out = { type: 'zone', id: t.id };
      // Somewhere in it to make for, when the way to it is shown: a zone is no one place unless it says.
      if (own(t, 'at') || own(t, 'r')) {
        const p = point(t.at);
        const r = own(t, 'r') ? within(t.r, LIMITS.near, 'r (metres)') : 8;
        if (!p || !r) return undefined;
        Object.assign(out, { at: p, r });
      }
      return out;
    }
    case 'interact': {
      const p = point(t.at);
      const r = own(t, 'r') ? within(t.r, LIMITS.interact, 'r (metres)') : 1.4;
      const label = words(t.label, `${here}.label`, LIMITS.label, bad);
      return p && r && label ? { type: 'interact', at: p, r, label } : undefined;
    }
    case 'found': {
      const some = Array.isArray(t.ids) && t.ids.length > 0 && t.ids.every((id) => typeof id === 'string' && ID.test(id));
      const kind = KINDS.includes(t.kind);
      if (some === kind) return void bad(here, 'either ids (a list of entries) or kind (every entry of one kind)');
      return some ? { type: 'found', ids: [...new Set(t.ids)] } : { type: 'found', kind: t.kind };
    }
    case 'all':
    case 'any':
    case 'sequence': {
      if (depth >= LIMITS.depth) return void bad(here, `no more than ${LIMITS.depth} deep`);
      if (!Array.isArray(t.of) || t.of.length < 2 || t.of.length > LIMITS.group) return void bad(here, `of: between 2 and ${LIMITS.group} triggers`);
      const of = t.of.map((c, i) => trigger(c, `${here}[${i}]`, depth + 1, at));
      if (of.some((c) => !c)) return undefined;
      const out = { type: t.type, of };
      if (own(t, 'within')) {
        if (t.type !== 'sequence') bad(here, 'within: only a sequence can be timed');
        else out.within = within(t.within, [1, LIMITS.within], 'within (seconds)');
      }
      return out;
    }
    default:
      return void bad(where, `trigger: type is one of ${[...LEAVES, ...GROUPS].join(', ')}`);
  }
}

/** Words that are shown: a string, not too long, and nothing in it that privacy.js won't have. */
function words(text, where, most, bad) {
  if (typeof text !== 'string' || !text.trim()) return void bad(where, 'some words') ?? '';
  const s = text.trim();
  if (s.length > most) bad(where, `no more than ${most} characters ("${s.slice(0, 24)}…" is ${s.length})`);
  for (const { why, found } of lint(s)) bad(where, `"${s}" has ${why} in it${found ? ` ("${found}")` : ''}`);
  return s;
}

function box(b, where, bad) {
  if (!b || ![b.minX, b.maxX, b.minZ, b.maxZ].every(num) || b.minX >= b.maxX || b.minZ >= b.maxZ) return void bad(where, '{ minX, maxX, minZ, maxZ }') ?? null;
  return { minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ };
}

/** Every trigger in a tree that isn't a group. */
export function* leaves(t) {
  if (!t) return;
  if (GROUPS.includes(t.type)) for (const c of t.of) yield* leaves(c);
  else yield t;
}

function circles(start, waits) {
  const seen = new Set();
  const walk = (id) => {
    for (const next of waits.get(id) ?? []) {
      if (next === start) return true;
      if (seen.has(next)) continue;
      seen.add(next);
      if (walk(next)) return true;
    }
    return false;
  };
  return walk(start);
}

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}
