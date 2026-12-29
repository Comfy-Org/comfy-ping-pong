/**
 * What the tracker says when something's finished: a mission, or an Easter egg. It's a line of the
 * pack's own (`done`: schema.js, held to privacy.js like every word a pack shows) or, for a pack
 * that doesn't give one, a plain line of ours. A place isn't finished, it's found: its toast is
 * all that's said of it.
 *
 * Something that's been found and is come back to (Missions.js: revisit) is said again when the
 * walker gets there: a mission's or an Easter egg's line as it was, and a place's own note.
 *
 * A race says how long it took, beside its name where its clock was. One that's run again has a
 * line each time (Engine.js: 'again'): its time, and whether that's a new best. On the way round,
 * each of its steps says how the run stands to the best one, there (pace(): the step's toast has it).
 *
 * A line has the tracker for a few seconds (Hud.js puts it there). Two things finished at once
 * take turns. A race that's under way wants its clock back, so what's showing is hurried along:
 * it stays long enough to be read, and no longer.
 *
 *   const finishes = new Finishes();
 *   finishes.add(entry);     // something's been found: its line, or null if it has none (a place)
 *   finishes.add(entry, true);  // …or come back to: a place has a line then, too
 *   finishes.say(line);      // a line that's ready made (rerun()): it takes the place of an older one of the same thing
 *   finishes.update(dt);     // each frame: true when what's showing has changed
 *   finishes.now;            // the line that's showing: { id, kind, title, note, steps }, or null
 *   finishes.hurry();        // something else wants the tracker
 *   finishes.clear();        // nothing's finished after all (what's found was forgotten)
 *
 * Nothing here needs a browser, or anything of the game.
 */

/** What's said of each kind of thing that's finished, if its pack doesn't say. (No place and no name in either: they'd do for any city.) */
export const FINISHED = Object.freeze({ mission: 'Mission complete', egg: 'Easter egg found' });
/**
 * What's said of a race that's been run again: a better time than its best; the first time it's
 * had one on record; or not as good. (`{best}` and `{was}` are times, put in as they're said.)
 */
export const RERUN = Object.freeze({ better: 'A new best. It was {was}.', first: 'A time to beat.', slower: 'Not this time. Best is still {best}.' });
/**
 * What's said at a step of a race that's being run again: how it stands to the best run, there.
 * (`{by}` is seconds, to the tenth, put in as they're said.)
 */
export const PACE = Object.freeze({ ahead: '{by} s ahead of your best', behind: '{by} s behind your best', level: 'Level with your best' });
/** What's said of a place that's come back to, if its pack gave it no note. */
export const AGAIN = 'Back again';
/** How long a line stays (s), and how long when something else wants the tracker (s). */
export const STAYS = 6;
export const BRIEF = 2.5;
/** No more than this many wait their turn: the one that's waited longest gives way. */
export const WAITING = 3;

/** A time taken, as it's said: 69.44 seconds is 1:09.4. */
export const taken = (seconds) => {
  const tenths = Math.max(0, Math.round(seconds * 10));
  const rest = tenths % 600;
  return `${Math.floor(tenths / 600)}:${String(Math.floor(rest / 10)).padStart(2, '0')}.${rest % 10}`;
};

/**
 * The line for an entry that's just been found: its name, what's said of it, and how many steps
 * it had (none, for an Easter egg). Null for a place. `took`: how long it took, if it was a race
 * (seconds): the line has it as `time`.
 */
export function finish(entry, took = null) {
  if (!entry || !(entry.kind in FINISHED)) return null;
  const line = { id: entry.id, kind: entry.kind, title: entry.title, note: entry.done || FINISHED[entry.kind], steps: entry.steps?.length ?? 0 };
  return took === null ? line : { ...line, time: took };
}

/**
 * How a run stands to the best one at a step, from how far behind it is there (`gap`: seconds,
 * less than nought for ahead; Engine.js: 'step'): which it is ('ahead', 'behind', 'level'), the
 * words for it, and the same in short for the tracker's line. Null with nothing to go by.
 */
export function pace(gap) {
  if (typeof gap !== 'number' || !Number.isFinite(gap)) return null;
  const by = Math.round(Math.abs(gap) * 10) / 10;
  const is = by === 0 ? 'level' : gap < 0 ? 'ahead' : 'behind';
  // (`short`: the same in a few characters, for beside a clock: "+1.2 s" is behind, "−0.8 s" ahead.)
  return { is, says: PACE[is].replace('{by}', by.toFixed(1)), short: is === 'level' ? 'level' : `${is === 'ahead' ? '−' : '+'}${by.toFixed(1)} s` };
}

/**
 * The line for a race that's been run again (Engine.js: 'again'): its time, and how that stands
 * to its best. `was`: the best before this run, or null if it had none on record.
 */
export function rerun(entry, { took, best, was = null, better = false }) {
  const note = !better ? RERUN.slower.replace('{best}', taken(best)) : was === null ? RERUN.first : RERUN.better.replace('{was}', taken(was));
  return { id: entry.id, kind: entry.kind, title: entry.title, note, steps: entry.steps?.length ?? 0, time: took };
}

/**
 * The line for something found that's been come back to: what was said when it was finished, for
 * a mission or an Easter egg; and for a place, its own note.
 */
export function recall(entry) {
  if (!entry) return null;
  return finish(entry) ?? { id: entry.id, kind: entry.kind, title: entry.title, note: entry.note || AGAIN, steps: 0 };
}

export class Finishes {
  constructor() {
    this.now = null;
    this.queue = [];
    this._for = 0;
    this._hurried = false;
  }

  /** `again`: it's been come back to, not found just now. `took`: how long it took, if it was a race. */
  add(entry, again = false, took = null) {
    const line = again ? recall(entry) : finish(entry, took);
    // (Nothing's found twice; and if it were, it wouldn't be said twice.)
    if (!line || this.now?.id === line.id || this.queue.some((q) => q.id === line.id)) return null;
    return this._put(line);
  }

  /** A line that's ready made. It's news: one already showing, or waiting, for the same thing gives way to it. */
  say(line) {
    if (!line) return null;
    if (this.now?.id === line.id) {
      this.now = line;
      this._for = 0;
      // (Whatever hurried the old one along has to ask again: this hasn't been read yet.)
      this._hurried = false;
      return line;
    }
    const waiting = this.queue.findIndex((q) => q.id === line.id);
    if (waiting >= 0) {
      this.queue[waiting] = line;
      return line;
    }
    return this._put(line);
  }

  _put(line) {
    if (!this.now) {
      this.now = line;
      this._for = 0;
      this._hurried = false;
    } else {
      if (this.queue.length >= WAITING) this.queue.shift();
      this.queue.push(line);
    }
    return line;
  }

  /** Something else wants the tracker: what's showing, and whatever's waiting, has only as long as it takes to read. */
  hurry() {
    if (this.now) this._hurried = true;
  }

  update(dt) {
    if (!this.now) return false;
    this._for += dt;
    if (this._for < (this._hurried ? BRIEF : STAYS)) return false;
    this.now = this.queue.shift() ?? null;
    this._for = 0;
    if (!this.now) this._hurried = false;
    return true;
  }

  /** True if something was showing. */
  clear() {
    const was = !!this.now;
    this.now = null;
    this.queue.length = 0;
    this._hurried = false;
    return was;
  }
}
