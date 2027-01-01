/**
 * What's been found of a pack, and what's left to find: the part of this that knows nothing of the
 * game. It's told where the walker is (update) and when F is pressed at one of its spots (press);
 * it says what's happened (on: 'found', 'step', 'lapse', 'open', 'clue', 'milestone', 'complete'), and keeps
 * what's been found for the next visit (store.js).
 *
 *   const engine = new Engine(definePack(pack), { store: localStore(pack.city) });
 *   engine.on('found', ({ entry, tally }) => …);
 *   engine.update(dt, { x, z, speed, zone, lookX, lookZ, built: (chunk) => true });   // every so often
 *   engine.spots();        // where F does something just now: [{ key, label, x, z, r }]
 *   engine.press(key);     // …and F was pressed at one of them
 *   engine.journal();      // every entry as the list shows it (what's waiting on another says which: `waits`)
 *   engine.clock();        // the clock on the mission under way, if it's against one: { id, left, within }
 *   engine.way();          // where the mission under way goes next: { id, x, z, r, facing }
 *   engine.next();         // …and which of its steps that is, by name: { id, index, title }
 *   engine.back(id);       // where something that's been found is, to go back to: the same
 *   engine.nearest();      // the nearest place that isn't found yet, to be shown the way to: the same
 *   engine.place(id);      // …and where one such place is, while it's still to find
 *   engine.follow(id);     // keep to this mission from here on (null: to none): `engine.chosen`
 *   engine.pass(seconds);  // time that went by with the walker off the street: a race's clock doesn't stop for it
 *   engine.wait();         // how long the step that's next has still to be held: seconds, or null
 *   engine.best;           // how long each race took, at its best: { id: seconds }
 *   engine.splits;         // …and what its clock said at each step of that run: { id: [0, seconds, …] }
 *   engine.pace();         // how the race under way stands to that run, as of its last step: { id, gap }
 *   engine.clues;          // which Easter eggs have given their clue: { id: 1 }
 *
 * A race (a mission in order, against the clock) is timed: 'found' says how long it `took`. One
 * that says it can be run `again` is asked again after it's found, from its first step, and each
 * time it's run says 'again': { entry, took, best, was, better }. It's found once all the same.
 *
 * What the clock said at each step of a race's best run is kept with its time (`splits`). Run
 * again, each step says how the run stands to that one, there: 'step' has `gap`, the seconds it's
 * behind by (less than nought: ahead), to the tenth; null for any other step, for the mark the
 * clock starts from, and for a race with no best run to go by.
 *
 * A mission that waits on something (`after`) has its turn when the last of what it waits on is
 * found, and that's said, once, there and then: 'open', { entries, by }. Only a mission: a place or
 * an Easter egg that waits is nobody's business until it's found.
 *
 * A place found may be a milestone: half the pack's places, or all but one. That's said as it
 * happens, after the find: 'milestone', { at: 'half' | 'last', found, total, left } (`left`: the
 * one place still to find, at 'last'). Only places are counted, and only in a pack with
 * MILESTONES_FROM of them or more.
 *
 * The last thing in the pack found, whatever kind it is, is the whole of it found: 'complete',
 * { tally, by } (`by`: the entry that was last), once, as it happens and after everything else
 * that find has to say. `engine.complete` says whether it is so, at any time: a visit that begins
 * with everything found is told nothing.
 *
 * An Easter egg with a `clue` gives it when the walker first comes near its place without finding
 * it (CLUE_WITHIN): 'clue', { entry }, once. It's kept, and is what the list says of the egg from
 * then on. Where the egg is, is still never said.
 *
 * The mission that's under way is the one that last got somewhere. One that's been chosen
 * (follow) is under way before any of it is done, and stays so while others get further: until
 * it's found, or another is chosen, or none. Only a race with its clock up comes before it.
 *
 * A mission whose turn comes when something's found follows on from it (`sequel`: the first of
 * them, if there are several). With none of it done it's the one under way, so that a chain of
 * missions carries on by itself: but only when nothing's chosen, and nothing else has just got
 * somewhere. Once any of it is done it's a mission like any other. It's let go of with whatever's
 * chosen (follow(null)).
 *
 * Whose the line is, is kept between visits (store.js: `follow`, `going`, `sequel`): the mission
 * that was chosen, the one that last got somewhere, and the one that follows on. So the next
 * visit begins with the same mission under way as this one ended with, and not with whichever
 * happens to be furthest along. Each is taken back only if it still can be: a mission of this
 * pack that isn't done, and whose turn has come.
 *
 * A place that isn't found can be pointed at (nearest, place): a place, and nothing else. An Easter
 * egg is to be looked for, and where one is is never said; a mission is followed.
 *
 * An entry is live while it's unfound, everything it comes `after` is found, and the piece of the
 * city it belongs to (`chunk`) is built. Only live entries are asked anything, and only live
 * ones have spots.
 *
 * Nothing here needs a browser, or anything of the game.
 */
import { compile } from './triggers.js';
import { memoryStore } from './store.js';

const ORIGIN = Object.freeze({ x: 0, z: 0 });
/** How many places a pack has to have for finding half of them, or all but one, to be worth saying. */
export const MILESTONES_FROM = 4;
/** How near an Easter egg's place the walker has to come for its clue (m, to the place's edge): a few strides off, walking past. */
export const CLUE_WITHIN = 12;
/** A time, to the tenth of a second it's said to. */
const tenth = (seconds) => Math.round(seconds * 10) / 10;

export class Engine {
  constructor(pack, { store = memoryStore(), now = () => Date.now() } = {}) {
    this.pack = pack;
    this.store = store;
    this.now = now;
    this.listeners = {};
    /** Goes up whenever what's found, or which spots are live, changes: for whoever keeps a copy. */
    this.rev = 0;
    this._at = null;
    this._has = (what) => (Array.isArray(what) ? what : this._ofKind(what)).every((id) => id in this.found);
    /**
     * What a node needs to say where it's to be done (triggers.js: where). An Easter egg has no
     * place to give: a step that waits for one is to be looked for, as the egg is, not pointed at.
     */
    this._ctx = {
      has: (id) => id in this.found,
      of: (id) => {
        const it = this.byId.get(id);
        return it && it.entry.kind !== 'egg' ? it.root : null;
      },
    };
    /**
     * …and to say where something that's found is, to go back to: the whole of it, done or not,
     * and only by way of what's found (an Easter egg that isn't is still nobody's to point at).
     */
    this._all = { all: true, has: () => false, of: (id) => (id in this.found ? (this.byId.get(id)?.root ?? null) : null) };
    /** The mission that's been asked for by name (its id), or null: follow(). */
    this.chosen = null;
    /** The mission that follows on from the last thing found (its id): what that find opened, the first of them. */
    this.sequel = null;
    /** The mission that last got somewhere (its id): the one the tracker shows, with nothing chosen. */
    this._going = null;
    this._load();
  }

  on(name, fn) {
    (this.listeners[name] ??= []).push(fn);
    return this;
  }

  _emit(name, data) {
    for (const fn of this.listeners[name] ?? []) fn(data);
  }

  _ofKind(kind) {
    return this.pack.entries.filter((e) => e.kind === kind).map((e) => e.id);
  }

  /** Reads what's kept, and sets every entry up from it. */
  _load() {
    const kept = this.store.load() ?? {};
    /** id → when it was found (s since 1970). (An id that's no longer in the pack is kept: it may come back.) */
    this.found = { ...(kept.found ?? {}) };
    /** id → how long a race took at its best (s, to the tenth). */
    this.best = { ...(kept.best ?? {}) };
    /** id → what its clock said at each step of that run (s, to the tenth): [0, …], one for each step. */
    this.splits = {};
    /** id → 1, for each Easter egg whose clue has been given. */
    this.clues = { ...(kept.clues ?? {}) };
    const parts = kept.parts ?? {};
    this.items = this.pack.entries.map((entry) => {
      const nodes = [];
      const root = compile(entry.trigger, entry.id, nodes);
      if (!(entry.id in this.found)) for (const n of nodes) n.take(parts[n.key]);
      // (Which of a mission's steps are already done: the next one to be done is then known for the new one.)
      const seen = new Set(entry.steps ? entry.steps.map((s, i) => i).filter((i) => root.has(i)) : []);
      return { entry, root, nodes, seen };
    });
    this.byId = new Map(this.items.map((it) => [it.entry.id, it]));
    // (A best run's times are taken back only if they're that race's: one for each of its steps, ending in its best.)
    for (const [id, at] of Object.entries(kept.splits ?? {})) {
      const it = this.byId.get(id);
      if (it?.entry.steps && it.root.within > 0 && Array.isArray(at) && at.length === it.entry.steps.length && at.at(-1) === this.best[id]) this.splits[id] = [...at];
    }
    // Whose the line was, as it was left: each is taken back if it still can be (it's a mission of this pack that isn't
    // found, and its turn hasn't gone again).
    const open = (id) => (typeof id === 'string' && this._open(this.byId.get(id)) ? id : null);
    this.chosen = open(kept.follow);
    // (What last got somewhere has to have got there still: a race's run isn't kept, and starts again.)
    this._going = open(kept.going);
    if (this._going && !this.byId.get(this._going).root.count()[0]) this._going = null;
    this.sequel = open(kept.sequel);
    // (What's kept of it, as it was read: if any of that couldn't be taken back, the next asking puts it right.)
    this._kept = [kept.follow, kept.going, kept.sequel].map((id) => (typeof id === 'string' ? id : '')).join('|');
    this._spots = [];
    this._keys = '';
    this.rev++;
  }

  /** Whose the line is, as it's kept: what's chosen, what last got somewhere (and isn't done), what follows on. */
  _line() {
    return [this.chosen, this._going && !(this._going in this.found) ? this._going : null, this.sequel].map((id) => id ?? '').join('|');
  }

  _save() {
    const parts = {};
    for (const it of this.items) {
      if (it.entry.id in this.found) continue;
      for (const n of it.nodes) {
        const v = n.keep();
        if (v !== undefined) parts[n.key] = v;
      }
    }
    // (A race being run again isn't kept, any more than one being run the first time: it's run in one go.)
    const state = { v: 1, found: this.found, parts };
    if (Object.keys(this.best).length) state.best = this.best;
    if (Object.keys(this.splits).length) state.splits = this.splits;
    if (Object.keys(this.clues).length) state.clues = this.clues;
    // Whose the line is, for the next visit to begin with: each there only if there is one.
    const [follow, going, sequel] = (this._kept = this._line()).split('|');
    if (follow) state.follow = follow;
    if (going) state.going = going;
    if (sequel) state.sequel = sequel;
    this.store.save(state);
  }

  has(id) {
    return id in this.found;
  }

  _live(it, at) {
    return !(it.entry.id in this.found) && it.entry.after.every((id) => id in this.found) && (!it.entry.chunk || !at?.built || at.built(it.entry.chunk) !== false);
  }

  /** Can it be followed: is it a mission that isn't done, whose turn has come? */
  _open(it) {
    return !!it?.entry.steps && !(it.entry.id in this.found) && it.entry.after.every((id) => id in this.found);
  }

  /**
   * Keep to one mission from here on (its id), or to none (null). It's then the one under way,
   * for the tracker and the way to its next step, though none of it is done yet; and it stays
   * so while other missions get further. Only a mission that isn't done, and whose turn has
   * come: true if it's the one that's kept to. (Asking for anything else is asking for none.)
   */
  follow(id = null) {
    const it = id ? this.byId.get(id) : null;
    const chosen = it && this._open(it) ? it.entry.id : null;
    if (chosen !== this.chosen) {
      this.chosen = chosen;
      this.rev++;
    }
    // (None is none: what followed on from the last thing found is let go of too.)
    if (!chosen && this.sequel) {
      this.sequel = null;
      this.rev++;
    }
    // (It's kept as it's asked: the next visit has the same line.)
    if (this._line() !== this._kept) this._save();
    return !!chosen;
  }

  /** Is it a race that's been run, and can be run again? */
  _again(it, at) {
    return it.entry.again && it.entry.id in this.found && (!it.entry.chunk || !at?.built || at.built(it.entry.chunk) !== false);
  }

  /** Is it asked anything: is it still to find, or to run again? */
  _asked(it, at) {
    return this._live(it, at) || this._again(it, at);
  }

  /**
   * Asks every live entry whether it's happened. `at`: { x, z, speed, zone, lookX, lookZ,
   * built(chunk) } (the walker, which way the eye is turned on the ground, and the street's word on
   * which of its pieces are up); `dt`: seconds since the last time.
   */
  update(dt, at) {
    this._at = at;
    let saved = false;
    for (const it of this.items) {
      if (!this._asked(it, at)) continue;
      const again = it.entry.id in this.found;
      const before = it.root.count()[0];
      if (it.root.test(at, dt, this._has)) {
        saved = this._done(it) || saved;
        continue;
      }
      // (How far along a race being run again is, isn't kept: only its time, when it's a better one.)
      const moved = this._moved(it, before);
      saved = (moved && !again) || saved;
      // (Come near, and not found: an Easter egg's clue is given.)
      if (!again && this._brush(it, at)) saved = true;
    }
    // (…or the line is another's now: a race that ran out of time has given it up.)
    if (saved || this._line() !== this._kept) this._save();
    this._offer(at);
  }

  /**
   * Has the walker just come near an Easter egg that has a clue to give, for the first time? Near
   * is within CLUE_WITHIN of the edge of its place: where it's done, or where it begins. An egg
   * with no place of its own (one that waits on other things) never gives one this way.
   */
  _brush(it, at) {
    const { entry } = it;
    if (!entry.clue || entry.id in this.clues) return false;
    // (Its own place, and not that of anything it waits on: asked with nothing to look the others up in.)
    const to = it.root.where(at, null);
    if (!to || Math.hypot(to.x - at.x, to.z - at.z) - (to.r ?? 0) > CLUE_WITHIN) return false;
    this.clues[entry.id] = 1;
    this.rev++;
    this._emit('clue', { entry });
    return true;
  }

  /** Did an entry get further (or lose its place) at that asking? Says so, to whoever's listening. */
  _moved(it, before) {
    const [done, total] = it.root.count();
    if (it.root.lapsed) {
      it.root.lapsed = false;
      if (this._going === it.entry.id) this._going = null;
      // (Whoever shows which mission is under way has something new to show.)
      this.rev++;
      // (Only a mission says so, and only one that had got somewhere: an egg's clock is its own business.)
      if (before > 1 && it.entry.steps) this._emit('lapse', { entry: it.entry, total });
      return false;
    }
    if (done === before) return false;
    if (done > before && it.entry.steps) {
      this._going = it.entry.id;
      // (Which step that was: the last one in order, or the one of them that's newly done.)
      const index = it.entry.trigger.type === 'sequence' ? done - 1 : it.entry.steps.findIndex((s, i) => it.root.has(i) && !it.seen.has(i));
      it.seen = new Set(it.entry.steps.map((s, i) => i).filter((i) => it.root.has(i)));
      this._emit('step', { entry: it.entry, done, total, step: it.entry.steps[index]?.title ?? '', gap: this._gap(it, done) });
    }
    this.rev++;
    return true;
  }

  /** It's happened: found, or (a race that's found already) run again. True if there's something new to keep. */
  _done(it) {
    if (!(it.entry.id in this.found)) return this._find(it), true;
    return this._ran(it);
  }

  _find(it) {
    const { entry } = it;
    // (A race says how long it took, and that's its best so far.)
    const took = this._took(it);
    this.found[entry.id] = Math.round(this.now() / 1000);
    if (took !== null) this._record(it, took);
    // (Its clue has done its work.)
    delete this.clues[entry.id];
    for (const n of it.nodes) n.rest();
    if (this._going === entry.id) this._going = null;
    if (this.chosen === entry.id) this.chosen = null;
    if (this.sequel === entry.id) this.sequel = null;
    this.rev++;
    this._emit('found', { entry, tally: this.tally(), took });
    // (A place found may be half of them, or all but one.)
    const milestone = entry.kind === 'discovery' ? this._milestone() : null;
    if (milestone) this._emit('milestone', milestone);
    // What was waiting on it, and waits on nothing now: the missions whose turn has come, in the pack's order.
    const entries = this.items.filter((o) => o.entry.after.includes(entry.id) && this._open(o)).map((o) => o.entry);
    if (entries.length) {
      // (The first of them follows on: it's under way from here, with none of it done, unless something else is.)
      this.sequel = entries[0].id;
      this.rev++;
      this._emit('open', { entries, by: entry });
    }
    // That was the last of them: everything in the pack is found. Said once, as it happens, after all the rest.
    if (this.complete) this._emit('complete', { tally: this.tally(), by: entry });
  }

  /** Is everything in the pack found? */
  get complete() {
    return this.items.length > 0 && this.items.every((it) => it.entry.id in this.found);
  }

  /**
   * Is the place just found a milestone? Half of the pack's places found ('half': the first find
   * that makes it half or more), or all but one ('last', with the one that's left). Every place in
   * the pack counts, whether or not its turn has come: it's what the list counts.
   */
  _milestone() {
    const places = this.items.filter((o) => o.entry.kind === 'discovery');
    const total = places.length;
    if (total < MILESTONES_FROM) return null;
    const left = places.filter((o) => !(o.entry.id in this.found));
    const found = total - left.length;
    if (left.length === 1) return { at: 'last', found, total, left: left[0].entry };
    return found === Math.ceil(total / 2) ? { at: 'half', found, total, left: null } : null;
  }

  /** A race that was found already has been run again: its time, and whether that's a better one. */
  _ran(it) {
    const { entry } = it;
    const took = this._took(it);
    const was = this.best[entry.id] ?? null;
    const better = took !== null && (was === null || took < was);
    if (better) this._record(it, took);
    for (const n of it.nodes) n.rest();
    if (this._going === entry.id) this._going = null;
    this.rev++;
    this._emit('again', { entry, took, best: this.best[entry.id] ?? null, was, better });
    return better;
  }

  /** That run is the race's best: its time, and what the clock said at each step of it. (Asked before it's rested.) */
  _record(it, took) {
    const { id } = it.entry;
    this.best[id] = took;
    const marks = it.root.marks?.() ?? null;
    // (The last of them is the time it took, as that's kept: they're the same run, and say the same.)
    if (marks && marks.length === it.entry.steps?.length) this.splits[id] = marks.map((t, i) => (i === marks.length - 1 ? took : Math.min(took, tenth(t))));
    else delete this.splits[id];
  }

  /**
   * How a race that's being run stands to its best run, at the step it's just reached (`done` of
   * them): seconds behind, to the tenth (less than nought: ahead). Null with no best run to go
   * by, and at the mark, where the clock hasn't started.
   */
  _gap(it, done) {
    const was = this.splits[it.entry.id]?.[done - 1];
    const now = done > 1 ? it.root.marks?.()?.[done - 1] : undefined;
    return was === undefined || now === undefined ? null : tenth(tenth(now) - was);
  }

  /** How long it took, if it's a race that's just been done: seconds, to the tenth. (Asked before it's rested.) */
  _took(it) {
    const took = it.root.took?.() ?? null;
    return took === null ? null : Math.max(0.1, tenth(took));
  }

  /** Which spots are live just now. (Worked out as the entries are asked: `rev` says when it's changed.) */
  _offer(at) {
    const spots = [];
    for (const it of this.items) if (this._asked(it, at)) for (const n of it.root.waiting()) spots.push({ ...n.spot, id: it.entry.id });
    const keys = spots.map((s) => s.key).join(' ');
    if (keys === this._keys) return;
    this._keys = keys;
    this._spots = spots;
    this.rev++;
  }

  /** Where F does something just now: [{ key, id, label, x, z, r }]. */
  spots() {
    return this._spots;
  }

  /** F was pressed at the spot `key`. It's answered there and then, not at the next asking. True if it was a live one. */
  press(key) {
    for (const it of this.items) {
      if (!this._asked(it, this._at)) continue;
      const node = it.root.waiting().find((n) => n.key === key);
      if (!node) continue;
      node.pressed = true;
      const before = it.root.count()[0];
      const at = this._at ?? { x: node.spot.x, z: node.spot.z, speed: 0, zone: '' };
      if (it.root.test(at, 0, this._has)) this._done(it);
      else this._moved(it, before);
      this._save();
      this._offer(this._at);
      return true;
    }
    return false;
  }

  /** How much is found: { found, total, kinds: { discovery: [found, total], … } }. */
  tally() {
    const kinds = {};
    let found = 0;
    for (const { entry } of this.items) {
      const k = (kinds[entry.kind] ??= [0, 0]);
      k[1]++;
      if (entry.id in this.found) {
        k[0]++;
        found++;
      }
    }
    return { found, total: this.items.length, kinds };
  }

  /**
   * Every entry as the list shows it, in the pack's order. A mission says what it is from the
   * start, and how far along it is; a discovery or an egg is nameless until it's found (`title`
   * is null), with its hint if the pack gave it one; and an Easter egg whose clue has been given
   * has that for its hint (`clue`: true).
   */
  journal() {
    // (The one that follows on, while it has the tracker unasked: it's as good as followed, and is let go of the same way.)
    const led = this._led();
    return this.items.map(({ entry, root }) => {
      const found = entry.id in this.found;
      const open = found || entry.kind === 'mission';
      const clued = !found && !!entry.clue && entry.id in this.clues;
      const [done, total] = found ? [root.count()[1], root.count()[1]] : root.count();
      return {
        id: entry.id,
        kind: entry.kind,
        found,
        // What it's waiting on, if anything: a mission by its name, anything else by nothing at all.
        waits: found ? [] : entry.after.filter((id) => !(id in this.found)).map((id) => this.byId.get(id).entry).map((e) => (e.kind === 'mission' ? e.title : null)),
        when: found ? this.found[entry.id] : 0,
        title: open ? entry.title : null,
        note: open ? entry.note : '',
        hint: found ? '' : clued ? entry.clue : entry.hint,
        clue: clued,
        steps: entry.steps ? entry.steps.map((s, i) => ({ title: s.title, done: found || root.has(i) })) : null,
        // (Can it be gone back to? Only what's found, and has one place to be.)
        back: found && !!this.back(entry.id),
        // (A mission against the clock says how long it's given.)
        within: entry.steps ? (entry.trigger.within ?? 0) : 0,
        // (A race that's been run: how long it took at its best, and whether it can be run again.)
        best: found ? (this.best[entry.id] ?? null) : null,
        again: found && entry.again,
        // (A mission that isn't done, and whose turn has come, can be followed. Is it the one that is?)
        follow: this._open({ entry }),
        followed: entry.id === this.chosen || entry.id === led,
        // (A place that isn't found, and can be pointed at: one of those the nearest is chosen from.)
        seek: !found && !!this.place(entry.id),
        count: [done, total],
      };
    });
  }

  /**
   * The mission that's under way, for the tracker: { id, title, done, total }, or null. The one
   * that's been chosen (follow), though none of it is done; or else the one that last got
   * somewhere; failing that, the one that follows on from the last thing found, while none of
   * it is done (`sequel`); failing that, the furthest along. A race that last got somewhere
   * comes before the one that's chosen while its clock is up: that's not to be lost sight of. A
   * race that's being run again is under way like any other (`again`: true).
   */
  current() {
    let best = null;
    let going = null;
    let chosen = null;
    let next = null;
    for (const it of this.items) {
      const { entry, root } = it;
      const again = entry.id in this.found;
      if (!entry.steps || (again && !entry.again)) continue;
      const [done, total] = root.count();
      const mine = entry.id === this.chosen;
      const follows = !done && entry.id === this.sequel && this._open(it);
      if (!done && !mine && !follows) continue;
      const now = again ? { id: entry.id, title: entry.title, done, total, again } : { id: entry.id, title: entry.title, done, total };
      if (mine) chosen = now;
      if (follows) next = now;
      if (entry.id === this._going) going = { now, racing: (root.left?.() ?? null) !== null };
      if (done && (!best || done / total > best.done / best.total)) best = now;
    }
    if (going && (!chosen || going.racing)) return going.now;
    return chosen ?? next ?? best;
  }

  /** Is the mission under way the one that follows on, with nobody having chosen it? Its id, or null. */
  _led() {
    if (!this.sequel || this.chosen === this.sequel) return null;
    return this.current()?.id === this.sequel && this.byId.get(this.sequel).root.count()[0] === 0 ? this.sequel : null;
  }

  /**
   * Where the mission that's under way goes next, for the tracker to point at: the place of its
   * next step (or of whichever step is nearest to `at`, if they're in no order), as { id, x, z, r,
   * facing }. Null if nothing's under way, if the mission asks not to be shown the way (`guide:
   * false`), or if what's next has no one place (a zone) or is an Easter egg, which is to be looked
   * for. `at`: where the walker is (as it was last told, if it isn't said).
   */
  way(at = this._at) {
    const now = at ? this.current() : null;
    const it = now ? this.byId.get(now.id) : null;
    if (!it || it.entry.guide === false) return null;
    const to = it.root.where(at, this._ctx);
    return to ? { id: now.id, x: to.x, z: to.z, r: to.r, facing: to.facing } : null;
  }

  /**
   * How long the mission that's under way has still to hold its next step, if that's one that
   * takes a while (`dwell`) and its clock is running: seconds, or null. With an id, the same of a
   * place that isn't found (the one being made for). The clock runs only while everything the
   * step asks is so (in the place, standing still, looking the right way): so a number here says
   * the walker has it right, and has only to wait. Null for a mission that asks not to be shown
   * the way, as for anything else that isn't to be pointed at: an Easter egg is never held for.
   */
  wait(id = null) {
    const it = this.byId.get(id ?? this.current()?.id);
    if (!it) return null;
    // (A place that isn't found; or the mission under way, unless it asks not to be shown the way.)
    if (id ? it.entry.kind !== 'discovery' || id in this.found : it.entry.guide === false) return null;
    return it.root.wait(this._ctx);
  }

  /**
   * Which step is next for the mission that's under way, for the tracker to name: { id, index,
   * title }, or null if nothing's under way. It's the one the way leads to (way()): in order,
   * the step that's due; in any order, whichever of those still to do is nearest to `at`. With
   * no way to show (the mission asks not to be shown it, or nothing that's left has a place) it's
   * the first that's still to do, which says nothing of where. A step is named whether or not it
   * has a place: a mission says what its steps are from the start.
   */
  next(at = this._at) {
    const now = this.current();
    const it = now ? this.byId.get(now.id) : null;
    if (!it) return null;
    const { entry, root } = it;
    const todo = entry.steps.map((s, i) => i).filter((i) => !root.has(i));
    if (!todo.length) return null;
    let index = todo[0];
    if (entry.trigger.type !== 'sequence' && entry.guide !== false && at) {
      // (The same place way() has: whose it is, is asked of each step that's left.)
      const to = root.where(at, this._ctx);
      const mine = to ? todo.find((i) => ((p) => !!p && p.x === to.x && p.z === to.z)(root.kids?.[i]?.where(at, this._ctx))) : undefined;
      if (mine !== undefined) index = mine;
    }
    return { id: now.id, index, title: entry.steps[index].title };
  }

  /**
   * Where something that's been found is, to go back to: { id, x, z, r, facing }. A place or an
   * Easter egg is where it was found. A mission is where it began, if it was done in order, or
   * else whichever of its steps is nearest to `at`. Null for what isn't found (nothing is given
   * away by asking), and for what has no one place.
   */
  back(id, at = this._at ?? ORIGIN) {
    const it = id in this.found ? this.byId.get(id) : null;
    const to = it ? it.root.where(at, this._all) : null;
    return to ? { id, x: to.x, z: to.z, r: to.r, facing: to.facing } : null;
  }

  /**
   * Where a place that isn't found yet is, to be shown the way to: { id, x, z, r, facing }. Only a
   * place (a discovery) whose turn has come: null for what's found, for an Easter egg or a mission
   * (asking says nothing of where those are), and for a place with no one place to make for (a
   * zone that doesn't say where in it). A piece of the city that isn't built yet is no bar: it's
   * built by the time the walker is near it.
   */
  place(id, at = this._at ?? ORIGIN) {
    const it = this.byId.get(id);
    if (!it || it.entry.kind !== 'discovery' || it.entry.id in this.found || !it.entry.after.every((a) => a in this.found)) return null;
    const to = it.root.where(at, this._ctx);
    return to ? { id, x: to.x, z: to.z, r: to.r, facing: to.facing } : null;
  }

  /**
   * The nearest of those to `at` (to its edge: a wide place is near sooner than a small one), or
   * null if there's none left to point at.
   */
  nearest(at = this._at ?? ORIGIN) {
    let best = null;
    let least = Infinity;
    for (const { entry } of this.items) {
      const to = this.place(entry.id, at);
      if (!to) continue;
      const d = Math.hypot(to.x - at.x, to.z - at.z) - to.r;
      if (d < least) (least = d), (best = to);
    }
    return best;
  }

  /**
   * How the race that's under way stands to its best run, as of the step it last reached:
   * { id, gap } (seconds behind there, to the tenth; less than nought, ahead), or null with
   * nothing to say: no race under way, no best run to go by, or still on the mark. It's what
   * that step's 'step' said, for as long as the step is the last one reached.
   */
  pace() {
    const c = this.clock();
    const it = c ? this.byId.get(c.id) : null;
    const gap = it ? this._gap(it, it.root.count()[0]) : null;
    return gap === null ? null : { id: c.id, gap };
  }

  /**
   * The clock on the mission that's under way, if it's against one: { id, left, within } in
   * seconds, or null. (`again`: true, if it's a race that's being run again.)
   */
  clock() {
    const now = this.current();
    const root = now ? this.byId.get(now.id).root : null;
    const left = root?.left?.() ?? null;
    if (left === null) return null;
    return now.again ? { id: now.id, left, within: root.within, again: true } : { id: now.id, left, within: root.within };
  }

  /**
   * Time that went by with nobody asking (the walker was off the street: indoors, say). A race's
   * clock doesn't stop for it: one that's run out says so the next time it's asked.
   */
  pass(seconds) {
    if (!(seconds > 0)) return;
    // (What's found and isn't run again has nothing on a clock: its nodes are at rest.)
    for (const it of this.items) for (const n of it.nodes) n.pass?.(seconds);
  }

  /** Forgets everything that's been found (or just the entries named), and starts again. */
  reset(ids = null) {
    if (ids) for (const id of ids) delete this.found[id], delete this.best[id], delete this.splits[id], delete this.clues[id];
    else (this.found = {}), (this.best = {}), (this.splits = {}), (this.clues = {});
    const keep = ids ? new Set(ids) : null;
    for (const it of this.items) if (!keep || keep.has(it.entry.id)) for (const n of it.nodes) n.rest();
    this._going = null;
    this.sequel = null;
    this._save();
    this._load();
    this._emit('reset', { tally: this.tally() });
  }
}
