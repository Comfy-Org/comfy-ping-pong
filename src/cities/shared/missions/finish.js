/**
 * What the tracker says when something's finished: a mission, or an Easter egg. It's a line of the
 * pack's own (`done`: schema.js, held to privacy.js like every word a pack shows) or, for a pack
 * that doesn't give one, a plain line of ours. A place isn't finished, it's found: its toast is
 * all that's said of it.
 *
 * Something that's been found and is come back to (Missions.js: revisit) is said again when the
 * walker gets there: a mission's or an Easter egg's line as it was, and a place's own note.
 *
 * A line has the tracker for a few seconds (Hud.js puts it there). Two things finished at once
 * take turns. A race that's under way wants its clock back, so what's showing is hurried along:
 * it stays long enough to be read, and no longer.
 *
 *   const finishes = new Finishes();
 *   finishes.add(entry);     // something's been found: its line, or null if it has none (a place)
 *   finishes.add(entry, true);  // …or come back to: a place has a line then, too
 *   finishes.update(dt);     // each frame: true when what's showing has changed
 *   finishes.now;            // the line that's showing: { id, kind, title, note, steps }, or null
 *   finishes.hurry();        // something else wants the tracker
 *   finishes.clear();        // nothing's finished after all (what's found was forgotten)
 *
 * Nothing here needs a browser, or anything of the game.
 */

/** What's said of each kind of thing that's finished, if its pack doesn't say. (No place and no name in either: they'd do for any city.) */
export const FINISHED = Object.freeze({ mission: 'Mission complete', egg: 'Easter egg found' });
/** What's said of a place that's come back to, if its pack gave it no note. */
export const AGAIN = 'Back again';
/** How long a line stays (s), and how long when something else wants the tracker (s). */
export const STAYS = 6;
export const BRIEF = 2.5;
/** No more than this many wait their turn: the one that's waited longest gives way. */
export const WAITING = 3;

/**
 * The line for an entry that's just been found: its name, what's said of it, and how many steps
 * it had (none, for an Easter egg). Null for a place.
 */
export function finish(entry) {
  if (!entry || !(entry.kind in FINISHED)) return null;
  return { id: entry.id, kind: entry.kind, title: entry.title, note: entry.done || FINISHED[entry.kind], steps: entry.steps?.length ?? 0 };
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

  /** `again`: it's been come back to, not found just now. */
  add(entry, again = false) {
    const line = again ? recall(entry) : finish(entry);
    // (Nothing's found twice; and if it were, it wouldn't be said twice.)
    if (!line || this.now?.id === line.id || this.queue.some((q) => q.id === line.id)) return null;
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
