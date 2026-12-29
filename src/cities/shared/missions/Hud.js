import './missions.css';
import { onAir } from './mode.js';
import { Finishes, pace, rerun, taken } from './finish.js';

/**
 * What's on the screen of all this, and it isn't much: a small count in the top right corner, a
 * line under it while a mission's under way, a toast when something's found, and (J, or a tap on
 * the count) the list. When a mission or an Easter egg is finished, that line is its own for a few
 * seconds: a tick by its name, and a short note under it (finish.js). And what's been found can
 * be gone back to: its row in the list has a control for it, and the line then shows the way.
 * The places have one more, at their head: the way to the nearest of them that isn't found yet.
 *
 * The list is long, and what a toast has just said may be far down it (an Easter egg's clue is at
 * the very end). So opened while a toast is on the screen, or within RECENT seconds of one going
 * up, the list opens at the row of what that toast was about, and that row is marked for as long
 * as the list stays open. (A toast about no one row, such as everything found, has the list from
 * its top for as long.) Opened any other time it's where it was left: the row that was first in
 * view when it was shut is first in view again, at the same place (_where()). Only a few rows of
 * it show at once on a phone, and a reader's place in it is a long way from its top. Left at its
 * top, or never opened, it's the list from the top. That's for the visit, and isn't kept.
 *
 * A row can leave the list: what's found may be forgotten, and a place or an Easter egg that the
 * pack gives no hint for has no name again, and is counted, not listed. If that's the row the
 * list was left at, it opens at the nearest row that was in the list with it and still is: the
 * one under it before the one over it, since that one was in view with it. That row is whole at
 * the top of the list's window (or as far down it as the other was). None of them left: the top.
 *
 * Opened far down like that, the list would show a few rows and nothing to say what they're rows
 * of. So the heading of the part that's being read ("Places 5/24") is held at the top of the
 * list's window, from when its own place has gone off the top until the next part's has. Rows go
 * under it there, and nothing of them is to show through; but it isn't given a ground of its own
 * to hide them with, which would be a band of another shade than the list's glass (the glass is
 * the street behind it, dimmed, and no one colour matches that). Instead the list's glass is on
 * what the list is in (the pane), the list itself is cut off a heading's height down, and the
 * heading's words are written on the glass over that cut (the pin).
 *
 * Nothing of that moves with the list, and that's on purpose. A thumb's scroll is drawn many
 * times between two turns of this page's own work (the street is drawn in those), so whatever
 * a script places is late by then: by a frame on a quick phone, by many on a slow one. A heading
 * that the stylesheet holds (sticky) is where it should be at once, and the cut that this file
 * makes for it isn't there yet: rows are read through it, and scrolled back it's seen twice. So
 * the headings aren't held: each stays in its own place in the list and goes under the cut like
 * a row; the cut and the pin stay where they are; and all that _stick() does is say whose words
 * the pin has, and that there's a cut at all (none at the list's own top). Late, the pin says
 * the part before for a frame: nothing is over anything else, and no heading is seen twice,
 * because the one whose words the pin has is unseen in its own place (`held`) from the same
 * moment. The next part's heading isn't pushed against: it goes under, and has the pin when
 * it's all under. What can be read of the list starts at the pin's foot (_top()), and that's
 * what "first in view" and "the top of the list's window" mean above.
 *
 * The list is long (a pack's places alone are many rows) and a phone on its side shows three rows
 * of it, so its headings are also the way about it: a press on a part's heading, in its own place
 * or held at the top, goes on to the next part, and on the last part's to the list's own top
 * (_hop()). Each says so with a small mark by its count, down or up. And the list's very end isn't
 * left with the last part's heading part-way under the pin, cut through its letters under the
 * part before's words: where it would come to rest like that, there's just enough more of a list
 * to scroll for that heading to be the one that's held (_end()).
 *
 * On a phone the game's own action pills (ui/TouchControls.js: an "F" for whatever its prompt is
 * offering, this module's own Easter eggs among them) are stacked over the run button, and with the
 * phone on its side that's where the open list ends. They aren't ours to move, they come and go
 * with where the walker stands, and there may be several: so while the list is open it's measured
 * against them, and stops above them; or, where that would leave too little of a list (a short
 * screen, or more than one pill), stands beside them at its full height. A toast can't be made
 * shorter: where the pills would be under it, it stands beside them too, for as long as they're
 * there (_under(), and --mh-under and --mh-beside in missions.css).
 *
 * The game's hint to drag ("drag to look", until the first drag) is under the count's column too.
 * The list has a rule for it in missions.css, which knows where the hint is. A toast's foot
 * depends on what the toast says and on the mission's line over it, so that's measured as well:
 * where the hint would be written across the toast, what the toast says under its name is cut to
 * the lines there's room for (--mh-lines), and ends in an ellipsis. The list has it whole.
 *
 * It's a layer inside the game's own HUD (ui/HUD.js: `.hud`), so whatever puts that away puts
 * this away with it. And it's never on the stream: Missions.js doesn't make one there, show()
 * won't show one there, and missions.css hides one there, each without leaning on the others.
 *
 * Every word a pack gives it is put on the page as text, never as markup.
 *
 *   hud.show(on)                         the whole layer
 *   hud.update(dt)                       each frame it's showing (the toasts keep the game's time, and
 *                                        a mission against the clock has its time left beside its name;
 *                                        one that's run again, how it stands to its best under that)
 *   hud.tally(tally, current)            the count, and the mission under way
 *   hud.way(way, back)                   which way that mission goes next, and how far (Missions.js: _way);
 *                                        and which way it is back to what's being gone back to
 *   hud.next(step)                       which of its steps that is, by name: { id, title } (Engine.next), or null
 *   hud.pin(find)                        what's being gone back to: { id, kind, title }, or null; or the
 *                                        place that isn't found yet that's being made for ({ id, kind,
 *                                        note, seek: true }: its hint, and no name)
 *   hud.recall(entry)                    …and the walker's there: it's said over again
 *   hud.found(entry, tally, current, took)  a find's toast; and, for a mission or an Easter egg, its line
 *                                        (with how long it took, if it was a race)
 *   hud.again(entry, run, current)       a race that was found already has been run again: its time,
 *                                        and how that stands to its best (Engine.js: 'again')
 *   hud.forget()                         what's found was forgotten: nothing's finished after all
 *   hud.step(entry, done, total, step, current, gap)  a mission's getting somewhere (`current`:
 *                                        the one whose line it is, if another's being followed;
 *                                        `gap`: for a race run again, how far behind its best run
 *                                        it is there, in seconds: the toast says so)
 *   hud.lapse(entry, current)            …or running out of time
 *   hud.opened(entries)                  missions whose turn has come, now that what they waited on is
 *                                        found (Engine.js: 'open'): a toast names them
 *   hud.milestone({ at, found, total, left })  a place found made it half of them ('half'), or all
 *                                        but one ('last'): a toast says how many, and for the last
 *                                        what the list says of the one that's left (its hint)
 *   hud.clue(entry)                      an Easter egg that's been come near has given its clue
 *                                        (Engine.js: 'clue'): a toast says it, and not the egg's name
 *   hud.complete(tally)                  the last thing in the pack has been found (Engine.js:
 *                                        'complete'): a toast says so, with the pack's own last line
 *                                        (`done`), which is the list's first line from then on
 */

/** What a toast is headed, for each kind of thing. */
const SAID = { discovery: 'Discovered', egg: 'Easter egg', mission: 'Mission complete', step: 'Mission', lapse: 'Out of time', better: 'New best', again: 'Run again', open: 'New mission', opens: 'New missions', clue: 'A clue', all: 'Everything found', half: 'Halfway', last: 'One place left' };
/** How long each stays (s), and how long one takes to go (s). */
const STAYS = { discovery: 4.2, egg: 5, mission: 5.5, step: 2.6, lapse: 2.6, open: 4.2, clue: 4.6, milestone: 4.6, complete: 6.5 };
const GOING = 0.4;
/** How long after a toast goes up the list still opens at what it was about (s, by the game's time). */
/** What the last part's heading does, said for whoever's read to: there's no part after it. */
const TOP = 'Back to the top of the list';
export const RECENT = 12;
/** No more than this many wait their turn: a step's toast gives way first, then a clue, then one for a mission whose turn has come (the list has both). */
const WAITING = 4;
/** The list's parts, in the order they're shown. */
const PARTS = [['mission', 'Missions'], ['discovery', 'Places'], ['egg', 'Easter eggs']];

/** The line at the head of the places, for the way to the nearest that isn't found yet: what it says, and what its control is called. */
const NEW = { title: 'Somewhere new', note: 'The way to the nearest place not found yet.', ask: 'Show the way to the nearest place not found yet', stop: 'Stop showing the way to somewhere new' };

/** Under this much left on a clock (s), it's shown as running out. */
const HURRY = 10;
/** The open list and a toast keep this far (px) from the game's action pills on a phone: above them, or beside them. */
const CLEAR = 8;
/** The least of a list that's worth stopping above the pills for (px): its heading, and the name of the row under that. With less room than this over them, it stands beside them. */
const LEAST = 96;
/** A toast stops this far (px) above the game's hint to drag. Less than CLEAR: the hint is small type to be read, not something to press. */
const SHY = 4;
/** Seconds as a clock has them: 90 is 1:30. (Rounded up: 0:00 is when it's over.) */
export const time = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** How long something has still to be held, as the tracker says it: whole seconds, and never none. */
export const hold = (seconds) => `hold ${Math.max(1, Math.ceil(seconds - 1e-6))} s`;
/** How far, as it's said: to the nearest 5 m close by, 10 m further off, and a tenth of a kilometre beyond that. */
export const far = (metres) => {
  if (metres >= 995) return `${(metres / 1000).toFixed(1)} km`;
  const step = metres < 100 ? 5 : 10;
  return `${Math.max(step, Math.round(metres / step) * step)} m`;
};
/** The arrow turns in steps of this many degrees: no finer than can be seen, so it isn't written on every frame. */
const TURN = 5;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

export class Hud {
  /**
   * `root`: the game's HUD element. `title`: what the list is headed. `rows`: asks for the list
   * (Engine.journal). `clock`: asks for the clock on the mission under way (Engine.clock).
   * `revisit`: asks to be shown the way back to something found, by its id, or to stop (null):
   * true if the way is being shown (Missions.js: revisit). `follow`: asks for a mission to be kept
   * to, by its id, or for none (null): true if it's the one that is (Missions.js: follow). `seek`:
   * asks to be shown the way to the nearest place that isn't found yet (true), or to stop (false):
   * true if it's being shown (Missions.js: seek).
   */
  constructor(root, { title = '', done = '', rows = () => [], clock = () => null, pace: stands = () => null, revisit = () => false, follow = () => false, seek = () => false, env = globalThis, game = null } = {}) {
    this.env = env;
    this.game = game;
    this.rows = rows;
    this.clock = clock;
    /** How the race under way stands to its best run, as of its last step: { id, gap }, or null (Engine.pace). */
    this.stands = stands;
    this.revisit = revisit;
    this.follow = follow;
    this.seek = seek;
    /** What's being gone back to, or made for ({ id, kind, title, note, seek }), and whose the line is just now: 'pin' (that), 'mission', or nobody's. */
    this._pin = null;
    this._following = null;
    this._clock = '';
    this._paced = '';
    this._far = '';
    this._turn = null;
    /** The step that's next for the mission under way, as it was last told ({ id, title }, or null), and what's written of it. */
    this._step = null;
    this._named = '';
    /** The mission under way, as it was last told (Engine.current), and what's just been finished. */
    this._current = null;
    this.finishes = new Finishes();
    this.queue = [];
    this._now = null;
    /** What the last toast was about ({ id, age (s) }), and the row that's marked for it while the list is open. */
    this._last = null;
    this._marked = null;
    this._fresh = 0;
    this._tally = { found: 0, total: 0, kinds: {} };

    this.el = el('div', 'missions-hud');
    this.el.hidden = true;
    const corner = el('div', 'mh-corner');
    this.chip = el('button', 'mh-chip');
    this.chip.type = 'button';
    this.chip.setAttribute('aria-expanded', 'false');
    this.chip.setAttribute('aria-controls', 'mh-list');
    this.chip.append(el('i', 'mh-gem'), (this.count = el('span', 'mh-count', '0/0')));
    this.track = el('div', 'mh-track');
    this.track.hidden = true;
    this.trackWay = el('span', 'mh-track-way');
    this.trackWay.append((this.trackArrow = el('i', 'mh-arrow')), (this.trackFar = el('span', 'mh-far')));
    this.trackWay.hidden = this.trackArrow.hidden = true;
    this.trackDone = el('span', 'mh-track-done');
    this.trackNext = el('span', 'mh-track-next');
    // (How a race that's run again stands to its best: at the end of the line that names the next step. What's before
    // that line only starts it, when there's something to put at its end.)
    this.trackPace = el('span', 'mh-track-pace');
    this.trackPace.hidden = true;
    this.track.append((this.trackTitle = el('span', 'mh-track-title')), (this.trackCount = el('span', 'mh-track-count')), this.trackWay, (this.trackClock = el('span', 'mh-track-clock')), this.trackDone, el('i', 'mh-break'), this.trackNext, this.trackPace, el('i', 'mh-bar'));
    this.trackClock.hidden = this.trackDone.hidden = this.trackNext.hidden = true;
    this.trackBar = this.track.lastChild.appendChild(el('b'));
    this.card = el('div', 'mh-toast');
    this.card.setAttribute('role', 'status');
    this.card.setAttribute('aria-live', 'polite');
    const words = el('div', 'mh-words');
    words.append((this.kicker = el('div', 'mh-kicker')), (this.title = el('div', 'mh-title')), (this.note = el('div', 'mh-note')));
    this.card.append(el('i', 'mh-gem'), words);
    this.list = el('section', 'mh-list');
    this.list.id = 'mh-list';
    this.list.hidden = true;
    // (Which part's heading is held at the top of its window changes as it's scrolled.)
    this.list.addEventListener('scroll', () => this._stick(), { passive: true });
    // What the list is in: its glass, and over the list's top the heading that's held there, written on that glass.
    // (The words are the heading's own, which is still in the list for whoever's read to: this is only to be seen.)
    this.pane = el('div', 'mh-pane');
    this.pane.hidden = true;
    this.pinBar = el('div', 'mh-pin');
    this.pinBar.hidden = true;
    this.pinBar.setAttribute('aria-hidden', 'true');
    // (And its control: a press on the pin is a press on the held heading. Not for the keys: the heading's own is.)
    this.pinHop = this._hopper(() => this._hop(this._heldAt ?? -1));
    this.pinHop.tabIndex = -1;
    this.pinCount = el('span', '');
    this.pinCount.append((this.pinNum = document.createTextNode('')), this.pinHop);
    this.pinBar.append((this.pinName = el('b', '')), this.pinCount);
    this.pane.append(this.pinBar, this.list);
    this.list.setAttribute('aria-label', title || 'Finds');
    this.heading = title || 'Finds';
    /** The pack's own last line, for when everything's found (or none). */
    this.last = done || '';
    corner.append(this.chip, this.track, this.pane, this.card);
    this.el.appendChild(corner);
    root.appendChild(this.el);

    // J, or a tap on the count, opens the list; J again, Esc or another tap shuts it.
    this._key = (e) => {
      // (Not while something's being typed, and not as part of the browser's own shortcut.)
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || this.el.hidden) return;
      if (e.code === 'KeyJ') this.open(this.list.hidden);
      else if (e.code === 'Escape' && !this.list.hidden) this.open(false);
    };
    window.addEventListener('keydown', this._key);
    // (A press on it is ours, not the camera's or the stick's.)
    this.chip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.chip.addEventListener('click', (e) => {
      e.stopPropagation();
      this.open(this.list.hidden);
      this.chip.blur();
    });
    // Its key, among the game's own hints along the bottom (H hides them all).
    const help = root.querySelector?.('.explore-help');
    if (help) {
      this._hint = el('span', 'mh-hint', 'J: finds');
      help.insertBefore(this._hint, help.lastElementChild);
    }
  }

  /** The whole layer. Never on the stream, whatever it's asked. */
  show(on) {
    const show = !!on && !onAir(this.game, this.env);
    if (this.el.hidden === !show) return;
    this.el.hidden = !show;
    if (this._hint) this._hint.hidden = !show;
    if (!show) this.open(false);
  }

  /** Each frame it's showing: the toasts take their turns, and a clock runs down. */
  update(dt) {
    if (this._fresh > 0 && (this._fresh -= dt) <= 0) this.chip.classList.remove('fresh');
    // What's just been finished has the line for a while; a race that's under way has it back sooner.
    // (Not for standing on its own mark again, though: a race's time stays to be read until it's set off on once more.)
    const racing = this.finishes.now ? this.clock() : null;
    if (racing && !(racing.id === this.finishes.now.id && racing.left >= racing.within)) this.finishes.hurry();
    if (this.finishes.update(dt)) this._line();
    if (!this.track.hidden) this._tick();
    if (this._last) this._last.age += dt;
    const now = this._now;
    if (now) {
      now.left -= dt;
      if (now.left <= 0 && !now.going) {
        now.going = true;
        this.card.classList.remove('show');
      } else if (now.left <= -GOING) this._now = null;
    }
    if (!this._now && this.queue.length) this._put(this.queue.shift());
    // (The game's pills come and go with where the walker stands: the list that's open and the toast that's up keep clear of them.)
    this._under();
    // (…and the list may be another height for it, or the window another size: the room at its end and the heading that's held are looked at again.)
    this._end();
    this._stick();
  }

  /**
   * The time left to the mission under way, if it's against the clock: beside its name, and written
   * again only when it's another second. And for a race that's being run again, how it stands to
   * its best run as of the step it last reached ("+1.2 s", "−0.8 s", "level"): at the end of the
   * line under its name, for as long as that step is the last. A step's toast says the same, but a
   * toast waits its turn and may never have one: the line is always there.
   */
  _tick() {
    const c = this.track.hidden || this._following !== 'mission' ? null : this.clock();
    const p = c && !this.trackNext.hidden ? pace(((s) => (s && s.id === c.id ? s.gap : null))(this.stands())) : null;
    if ((p?.short ?? '') !== this._paced) {
      this._paced = p?.short ?? '';
      this.trackPace.textContent = this._paced;
      this.trackPace.hidden = !p;
      if (p) {
        this.trackPace.dataset.pace = p.is;
        this.trackPace.setAttribute('aria-label', p.says);
      }
      this.track.classList.toggle('paced', !!p);
    }
    // (Where a race's clock was, when it's finished: how long it took.)
    const took = this.track.hidden ? null : (this.finishes.now?.time ?? null);
    const text = took !== null ? taken(took) : c ? time(c.left) : '';
    if (text === this._clock) return;
    this._clock = text;
    this.trackClock.textContent = text;
    this.trackClock.hidden = !text;
    this.track.classList.toggle('hurry', !!c && c.left <= HURRY);
  }

  /**
   * Which way the mission under way goes next, beside its name: an arrow turned from straight
   * ahead (up is the way the eye is turned), and how far. `way`: { metres, turn, here, look }, or
   * null for nothing. In the place it's "here"; in a view's place it's "look", and the arrow is
   * to what's looked at. And while a step that has to be held is being held (`wait`: seconds to
   * go), it's "hold 2 s", in the colour of something done: the walker has it right, and has only
   * to wait. Written again only when what it says has changed.
   */
  way(way, back = null) {
    // (Nowhere to go for what's finished: the line is its own just now. Otherwise it's the way of whatever has the line.)
    way = this.finishes.now ? null : this._following === 'pin' ? back : this._following === 'mission' ? way : null;
    const holding = !!way && way.wait !== null && way.wait !== undefined;
    const text = !way ? '' : holding ? hold(way.wait) : way.look ? 'look' : way.here ? 'here' : far(way.metres);
    const turn = way && way.turn !== null && way.turn !== undefined ? (Math.round((way.turn * 180) / Math.PI / TURN) * TURN + 360) % 360 : null;
    if (text === this._far && turn === this._turn) return;
    this._far = text;
    this._turn = turn;
    this.trackWay.hidden = !text;
    this.trackWay.classList.toggle('holding', holding);
    this.trackFar.textContent = text;
    this.trackArrow.hidden = turn === null;
    if (turn !== null) this.trackArrow.style.setProperty('--turn', `${turn}deg`);
  }

  /**
   * Which step is next for the mission under way, under its name: `step` is { id, title }
   * (Engine.next), or null for nothing. It's that mission's line it's written on, and no other's:
   * not what's just been finished, and not the way back to something.
   */
  next(step) {
    this._step = step;
    this._name();
  }

  _name() {
    const mine = this._following === 'mission' && this._step && (this._current?.id === undefined || this._current.id === this._step.id);
    // (Somewhere that isn't found yet has no name to give, and no steps: what's under "Somewhere new" is its hint.)
    const text = mine ? this._step.title : this._following === 'pin' && this._pin?.seek ? (this._pin.note ?? '') : '';
    if (text === this._named) return;
    this._named = text;
    this.trackNext.textContent = text;
    this.trackNext.hidden = !text;
    this.track.classList.toggle('next', !!text);
  }

  _put(t) {
    this._now = { ...t, left: STAYS[t.kind] ?? 3, going: false };
    // What it's about has a row in the list, most often (`row`, when that isn't the toast's own id; null when there's
    // none). The list opens at it while this is fresh; and a list that's open already has it marked, where it lies.
    const about = t.row !== undefined ? t.row : t.id;
    // (One that's about no row is still the last thing said: `id` is null, and the list opened then is from its top.)
    this._last = { id: about ?? null, age: 0 };
    if (!this.list.hidden) this._mark(about ?? null);
    this.card.dataset.kind = t.kind;
    // (How a race's run stands to its best, if that's what the note under it says.)
    if (t.pace) this.card.dataset.pace = t.pace;
    else delete this.card.dataset.pace;
    this.kicker.textContent = t.kicker;
    this.title.textContent = t.title;
    this.note.textContent = t.note ?? '';
    this.note.hidden = !t.note;
    this.card.classList.add('show');
  }

  /** A toast, when its turn comes. */
  toast(t) {
    // A mission that's done needn't also say it got one step further.
    if (t.kind === 'mission' || t.kind === 'lapse') this.queue = this.queue.filter((q) => !(q.kind === 'step' && q.id === t.id));
    // …and an Easter egg that's found has no more use for its clue: not waiting to be said, and not on the screen.
    if (t.kind === 'egg') {
      this.queue = this.queue.filter((q) => !(q.kind === 'clue' && q.id === t.id));
      if (this._now?.kind === 'clue' && this._now.id === t.id) this._now.left = Math.min(this._now.left, 0);
    }
    if (this.queue.length >= WAITING) {
      const give = ['step', 'clue', 'open'].map((kind) => this.queue.findIndex((q) => q.kind === kind)).find((i) => i >= 0);
      // (A clue pushes nothing out but a step: it's about where the walker is now, and the list has it.)
      if (t.kind === 'clue' && this.queue[give ?? -1]?.kind !== 'step') return;
      // (Failing those it's the oldest that goes: but never the one that says everything's found, which is said once.)
      this.queue.splice(give ?? Math.max(0, this.queue.findIndex((q) => q.kind !== 'complete')), 1);
    }
    this.queue.push(t);
  }

  /** The count in the corner, and the line under it for the mission that's under way (`current`: Engine.current). */
  tally(tally, current = null) {
    this._tally = tally;
    this.count.textContent = `${tally.found}/${tally.total}`;
    this.chip.setAttribute('aria-label', `${this.heading}: ${tally.found} of ${tally.total} found. Press J for the list.`);
    this.chip.classList.toggle('all', tally.total > 0 && tally.found === tally.total);
    this._current = current;
    this._line();
    if (!this.list.hidden) this._draw();
  }

  /**
   * The line under the count. What's just been finished has it for a few seconds: its name with a
   * tick, all its steps counted, and its note underneath. After that a race that's under way has
   * it, for its clock; then whatever's being gone back to, with the way there; and then the
   * mission under way.
   */
  _line() {
    const done = this.finishes.now;
    const pin = !done && this._pin && !this.clock() ? this._pin : null;
    const now = done ? { title: done.title, done: done.steps, total: done.steps } : pin ? { title: pin.seek ? NEW.title : pin.title, done: 0, total: 0 } : this._current;
    const was = this._following;
    this._following = done || !now ? null : pin ? 'pin' : 'mission';
    // (Whose way it was is nobody's now: the next one is written when it's next worked out.)
    if (was !== this._following) this.way(null);
    this.track.hidden = !now;
    this.track.classList.toggle('done', !!done);
    this.track.classList.toggle('back', !!pin);
    this.track.classList.toggle('seek', !!pin?.seek);
    if (done || pin) this.track.dataset.kind = (done ?? pin).kind;
    else delete this.track.dataset.kind;
    this.trackDone.textContent = done ? done.note : '';
    this.trackDone.hidden = !done;
    if (now) {
      this.trackTitle.textContent = now.title;
      // (An Easter egg has no steps to count.)
      this.trackCount.textContent = now.total ? `${now.done}/${now.total}` : '';
      this.trackCount.hidden = !now.total;
      this.trackBar.style.width = `${now.total ? Math.round((now.done / now.total) * 100) : done ? 100 : 0}%`;
    }
    this._tick();
    this._name();
  }

  /**
   * What's being gone back to ({ id, kind, title }), or null for nothing: it has the line, and its
   * row in the list says so. Or a place that isn't found yet that's being made for (`seek`): the
   * line is headed "Somewhere new", not by the place's name, with its hint (`note`) under.
   */
  pin(find) {
    this._pin = find;
    this._line();
    if (!this.list.hidden) this._draw();
  }

  /** The walker's got back to it: it's said over again, as when it was found. (Not over a race's clock.) */
  recall(entry) {
    if (!this.clock() && this.finishes.add(entry, true)) this._line();
  }

  /** Is the line a race's, for its clock? Not if it's one that's being run again: that gives way, for a moment, to what's new. */
  _raced() {
    const c = this.clock();
    return !!c && !c.again;
  }

  found(entry, tally, current = null, took = null) {
    // (A race that's under way keeps the line: its clock isn't covered. The toast says what's found all the same.)
    if (!this._raced()) this.finishes.add(entry, false, took);
    this.tally(tally, current);
    this.chip.classList.add('fresh');
    this._fresh = 6;
    this.toast({ kind: entry.kind, id: entry.id, kicker: SAID[entry.kind], title: entry.title, note: entry.note });
  }

  /**
   * `current`: the mission that's under way now (Engine.current), if that may be another than the
   * one that's got further. `gap`: for a race that's being run again, how it stands to its best
   * run at this step (seconds behind; less than nought, ahead): said under the step's name, in
   * green for ahead and the clock's hurry colour for behind.
   */
  step(entry, done, total, step = '', current = undefined, gap = null) {
    this.tally(this._tally, current === undefined ? { title: entry.title, done, total } : current);
    const stands = pace(gap);
    this.toast({ kind: 'step', id: entry.id, kicker: `${entry.title} · ${done} of ${total}`, title: step || entry.title, note: stands?.says ?? '', pace: stands?.is ?? null });
  }

  lapse(entry, current = null) {
    this.tally(this._tally, current);
    this.toast({ kind: 'lapse', id: entry.id, kicker: SAID.lapse, title: entry.title, note: 'Back to the start to try again.' });
  }

  /**
   * A race that was found already has been run again. Nothing more is found, so the count is as
   * it was: the line says its time and how that stands to its best, and so does a toast.
   * `run`: { took, best, was, better }.
   */
  again(entry, run, current = null) {
    const line = rerun(entry, run);
    if (!this._raced()) this.finishes.say(line);
    this.tally(this._tally, current);
    this.toast({ kind: 'mission', id: entry.id, kicker: run.better ? SAID.better : SAID.again, title: entry.title, note: `Done in ${taken(run.took)}.` });
  }

  /**
   * Missions whose turn has come, now that what they waited on is found: a toast names them, after
   * the find's own. One has its note under its name; several are named together. (In the list
   * their rows have their steps and their arrows from now on.)
   */
  opened(entries) {
    if (!entries?.length) return;
    const one = entries.length === 1 ? entries[0] : null;
    this.toast({ kind: 'open', id: entries[0].id, kicker: one ? SAID.open : SAID.opens, title: entries.map((e) => e.title).join(' · '), note: one ? one.note : '' });
  }

  /**
   * A place found was a milestone: half of the places, or all but one. A toast says how many, in
   * its turn after the find's own. For the last, under it is what the list says of the one that's
   * left: its hint, if it has one, and never its name.
   */
  milestone({ at, found, total, left = null }) {
    const places = PARTS.find(([kind]) => kind === 'discovery')[1].toLowerCase();
    // (The one that's left has a row in the list if it has a hint: that's what this is about.)
    this.toast({ kind: 'milestone', id: at, row: (at === 'last' && left?.id) || null, kicker: at === 'last' ? SAID.last : SAID.half, title: `${found} of ${total} ${places}`, note: (at === 'last' && left?.hint) || '' });
  }

  /**
   * The last thing in the pack has been found: a toast says so, in its turn after that find's own
   * and anything else it had to say. How many, and under that the pack's own last line, if it has
   * one. It's about no one row: the list, opened then, is at its top, where the same line is.
   */
  complete(tally) {
    this.toast({ kind: 'complete', id: 'all', row: null, kicker: SAID.all, title: `${tally.total} of ${tally.total}`, note: this.last });
  }

  /**
   * An Easter egg that's been come near, and not found, has given its clue: a toast says it. Not
   * the egg's name, which it hasn't got until it's found; and nothing of where. (In the list its
   * line is there from now on, with the clue for a name.)
   */
  clue(entry) {
    if (!entry?.clue) return;
    this.toast({ kind: 'clue', id: entry.id, kicker: SAID.clue, title: entry.clue });
  }

  /** What's found was forgotten (Missions.js: reset): nothing's finished after all. */
  forget() {
    if (this.finishes.clear()) this._line();
    // (Where the list was left is kept. Most of it is the same list, and if the row it was left at has gone with what
    // was forgotten, it opens at the nearest that's still there: open().)
  }

  // ------------------------------------------------------------------ the list

  /**
   * The open list, or the toast that's up with the list shut, kept clear of what's the game's own
   * on a phone and comes and goes: its action pills, and its hint to drag. Said to missions.css as
   * custom properties, which have no say with nothing set: with the list shut and no toast, with
   * no pill up and the hint gone, or with them well away (as they are on a phone held upright),
   * everything is as it was.
   *
   * The pills. The list stops above them (--mh-under: how tall it may be, of which missions.css
   * takes the least of that and what it allows anyway) where that leaves LEAST of a list. Where it
   * doesn't, on a short screen or under several pills, it stands beside them at the height it had
   * (--mh-beside: how far to the left). And with no room on the screen for that either, it's the
   * least of a list, and the pills are over the end of it. A toast isn't made shorter for them:
   * where they would be under it, or within CLEAR of its foot, it stands beside them as the list
   * does (--mh-beside, on the toast), still under the mission's line; and where there's no room on
   * the screen for that, it's left where it is.
   *
   * The hint to drag, which is there until the first drag. (The list's rule for it is in
   * missions.css.) Beside it is the middle of the screen, so a toast whose foot would be on it,
   * or within SHY of it, says less instead: what's under its name is cut to the lines there's room
   * for over the hint (--mh-lines, and the class `brief`), and never to less than one. A toast
   * with nothing under its name is left as it is.
   *
   * Each is measured where it is in its column (its offsets: not where it's been moved to, and not
   * where a toast is on its way in), and a toast at the height it has with all its lines, so that
   * what's said doesn't change what's measured.
   */
  _under() {
    let most = '', beside = '', lines = '';
    const toast = this.list.hidden && !!this._now, it = toast ? this.card : this.pane;
    if (toast || !this.list.hidden) {
      this._pills = this._pills?.isConnected ? this._pills : document.querySelector('.touch-ui .tc-actions');
      const p = this._pills?.childElementCount ? this._pills.getBoundingClientRect() : null;
      if (toast) this._coach = this._coach?.isConnected ? this._coach : document.querySelector('.touch-ui .tc-coach.look');
      const c = toast && this._coach && !this._coach.classList.contains('done') ? this._coach.getBoundingClientRect() : null;
      const o = p?.height > 0 || c?.height > 0 ? it.offsetParent?.getBoundingClientRect() : null;
      if (o) {
        const left = o.left + it.offsetLeft, top = o.top + it.offsetTop, right = left + it.offsetWidth;
        let foot = top + it.offsetHeight;
        if (c?.height > 0 && !this.note.hidden && this.note.offsetHeight > 0) {
          // (All of what's under the name, cut or not, and so the toast with all of it; and how tall a line of it is.)
          const all = this.note.scrollHeight, whole = foot + all - this.note.offsetHeight;
          if (c.left < right && c.right > left && c.bottom > top && c.top - SHY < whole) {
            this._each ??= parseFloat(getComputedStyle(this.note).lineHeight) || 1.35 * parseFloat(getComputedStyle(this.note).fontSize);
            const has = Math.round(all / this._each), fit = Math.max(1, Math.floor((c.top - SHY - (whole - all)) / this._each));
            if (fit < has) lines = String(fit);
            foot = whole - (lines ? (has - fit) * this._each : 0);
          }
        }
        // (The list is as tall as it's let be: the pills are in its way if they're across it and not all above it.
        // The toast is as tall as it is: they're in its way if they also start above its foot, or close under it.)
        if (p?.height > 0 && p.left < right && p.right > left && p.bottom > top && (!toast || p.top - CLEAR < foot)) {
          const room = toast ? 0 : Math.floor(p.top - CLEAR - top), over = Math.ceil(right - (p.left - CLEAR));
          if (room < LEAST && left - over >= CLEAR) beside = `${over}px`;
          else if (!toast) most = `${Math.max(LEAST, room)}px`;
        }
      }
    }
    const said = `${toast}|${most}|${beside}|${lines}`;
    if (said === this._said) return;
    this._said = said;
    this._kept = { under: parseFloat(most) || null, beside: parseFloat(beside) || null, lines: Number(lines) || null };
    const say = (el, name, value) => (value ? el.style.setProperty(name, value) : el.style.removeProperty(name));
    say(this.pane, '--mh-under', most);
    say(this.pane, '--mh-beside', toast ? '' : beside);
    say(this.card, '--mh-beside', toast ? beside : '');
    say(this.card, '--mh-lines', lines);
    this.card.classList.toggle('brief', !!lines);
  }

  open(on) {
    on = !!on && !this.el.hidden;
    if (this.list.hidden === !on) return;
    // (Where it's left, for when it's opened again: read while it's still there to be read.)
    if (!on) this._left = this._where();
    this.list.hidden = !on;
    this.pane.hidden = !on;
    // (missions.css: on a phone the open list has the room, and a finished thing's note gives it up.)
    this.el.classList.toggle('listing', on);
    this.chip.setAttribute('aria-expanded', String(on));
    // What a toast has just said is where the list opens: at its row, if it has one, and from the top if it's about
    // no one row (everything found, or half the places: the list says so first of all). Otherwise, where it was left.
    const fresh = on && !!this._last && this._last.age <= RECENT;
    this._marked = fresh ? this._last.id : null;
    // (How tall it may be, before it's drawn and its place in it is found: not a frame later.)
    this._under();
    if (!on) return;
    this._draw();
    const row = this.list.querySelector('.mh-row.latest');
    const l = this.list.getBoundingClientRect();
    if (row) {
      // (In the middle of what's left of the window under its part's heading; or, taller than that, from its top.)
      const r = row.getBoundingClientRect(), head = this._head(row);
      this.list.scrollTop += r.top - l.top - head - Math.max(0, (l.height - head - r.height) / 2);
      this._stick();
      return;
    }
    // (The row it was left at may have more or less to say by now, or other rows over it may: it's the row that's put
    // back where it was, not a number of pixels.)
    this.list.scrollTop = 0;
    const rows = new Map([...this.list.querySelectorAll('.mh-row')].map((r) => [r.dataset.id, r]));
    // (A row that's no longer in the list: the nearest that was in it then and is in it now. That one wasn't being
    // read, so it's all of it that's shown: none of it off the top or under its part's heading, as the other may have been.)
    const id = fresh || !this._left ? null : [this._left.id, ...this._left.by].find((i) => rows.has(i));
    if (id) {
      const off = id === this._left.id ? this._left.off : Math.max(this._head(rows.get(id)), this._left.off);
      this.list.scrollTop = rows.get(id).getBoundingClientRect().top - l.top - off;
    }
    // (Whose heading is held there is known at once, and not a frame later, when the list hears of the scroll.)
    this._stick();
  }

  /**
   * Whose heading is held at the top of the list's window, said to the page: the pin has its
   * words, the pane is `pinned` and the list is cut off that heading's height down (`--mh-held`:
   * missions.css), and the heading itself is `held`, unseen in its own place. All at once, so
   * that no frame has the words twice. None is held at the list's own top: no pin, and no cut.
   * Nothing here is a place in the list (see the top of this file): the cut and the pin are where
   * they are for as long as there's a heading held. Written only when any of it has changed: it's
   * asked every frame the list is open, and whenever the list is scrolled.
   */
  _stick() {
    if (this.list.hidden) return;
    const held = this._held(this.list.getBoundingClientRect());
    const heads = [...this.list.querySelectorAll('.mh-part h3')];
    for (const h of heads) h.classList.toggle('held', h === held);
    const foot = held ? held.getBoundingClientRect().height : 0;
    // (A bar to scroll by that has a width of its own is beside the headings, and so beside the pin.)
    const bar = this.list.offsetWidth - this.list.clientWidth;
    // (Where a press on it goes: the part after, by name, or the list's top. At the list's end there's no further down
    // to go, whatever part that leaves held: it's the top from there.)
    const ended = this.list.scrollTop >= this.list.scrollHeight - this.list.clientHeight - 1;
    const at = heads.indexOf(held), next = ended ? null : (heads[at + 1]?.firstChild.textContent ?? null);
    const said = held && foot > 0 ? `${held.textContent}|${foot.toFixed(2)}|${bar}|${next}` : '';
    if (said === this._pinned) return;
    this._pinned = said;
    this._heldAt = said ? at : -1;
    this.pane.classList.toggle('pinned', !!said);
    this.pinBar.hidden = !said;
    if (!said) return void this.pane.style.removeProperty('--mh-held');
    this.pinName.textContent = held.firstChild.textContent;
    this.pinNum.data = held.querySelector('span')?.textContent ?? '';
    this._aim(this.pinHop, next);
    this.pane.style.setProperty('--mh-held', `${foot}px`);
    this.pane.style.setProperty('--mh-bar', `${bar}px`);
  }

  /**
   * The heading that's held at the top of the list's window (`l`: the window), or null: that of
   * the last part whose own top is above the window's. From there down its own heading is going
   * off the top, or has gone; and it's that part's until the next one's top is above the window
   * too, with all of its heading under where the pin is.
   */
  _held(l) {
    let held = null;
    for (const part of this.list.querySelectorAll('.mh-part')) if (part.getBoundingClientRect().top < l.top - 0.5) held = part.querySelector('h3') ?? held;
    return held;
  }

  /** The top of what can be read in the list's window (`l`: the window): its own top, or the foot of the pin while a heading is held there. */
  _top(l) {
    const held = this._held(l);
    return held ? l.top + held.getBoundingClientRect().height : l.top;
  }

  /** How much of the top of the list's window a row's part heading has while it's held there (px). */
  _head(row) {
    return row.closest('.mh-part')?.querySelector('h3')?.getBoundingClientRect().height ?? 0;
  }

  /**
   * On from one part of the open list to the next (`from`: which part, counted from nought): far
   * enough down that the next part's heading is the one that's held, with what's first in that
   * part right under it. From the last part, to the list's own top; and so with anything that
   * isn't a part. Where the list ends before the next part's heading can be held (that part is
   * short, and the window isn't), it's the list's end, with that part whole in it; and from the
   * list's end, where there's no further to go, it's the top again.
   */
  _hop(from) {
    const next = from >= 0 ? this.list.querySelectorAll('.mh-part')[from + 1] : null;
    const down = (part) => part.getBoundingClientRect().top - this.list.getBoundingClientRect().top;
    const was = this.list.scrollTop;
    this.list.scrollTop = next ? was + down(next) + 1 : 0;
    // (Held is from half a px over the window's top, _held(), and a list is scrolled by whole px of the screen.)
    if (next && down(next) >= -0.5) this.list.scrollTop += 1;
    if (next && Math.abs(this.list.scrollTop - was) < 1) this.list.scrollTop = 0;
    this._stick();
  }

  /**
   * Room at the list's end for its last part's heading to go all the way under the pin
   * (`--mh-end`: missions.css adds it under the last row). Where that heading would come to rest
   * less than its own height down the window, the list is given just that much more to scroll,
   * and a px: at its end that heading is then the one that's held. Where it rests further down,
   * whole and in its own place, or the last part is taller than the window, none is given.
   * Asked every frame the list is open: the window's height is the phone's to change.
   */
  _end() {
    if (this.list.hidden) return;
    const parts = this.list.querySelectorAll('.mh-part'), last = parts[parts.length - 1], had = this._room ?? 0;
    let room = 0;
    if (last && parts.length > 1) {
      const l = this.list.getBoundingClientRect(), head = last.querySelector('h3')?.getBoundingClientRect().height ?? 0;
      // (How far down the window that part's top is with the list at its end, and no room given.)
      const rests = last.getBoundingClientRect().top - l.top + this.list.scrollTop - Math.max(0, this.list.scrollHeight - this.list.clientHeight - had);
      if (rests > -0.5 && rests < head) room = Math.ceil(rests) + 1;
    }
    if (room === had) return;
    this._room = room;
    if (room) this.list.style.setProperty('--mh-end', `${room}px`);
    else this.list.style.removeProperty('--mh-end');
  }

  /** A heading's control: `press`ed, it's on to the next part. It has no words: a mark by the count, and what it does said for whoever's read to (_aim()). */
  _hopper(press) {
    const hop = el('button', 'mh-hop');
    hop.type = 'button';
    hop.appendChild(el('i', ''));
    // (A press on it is ours, not the camera's or the stick's.)
    hop.addEventListener('pointerdown', (e) => e.stopPropagation());
    hop.addEventListener('click', (e) => {
      e.stopPropagation();
      press();
    });
    return hop;
  }

  /** Where a heading's control goes, said on it and shown by its mark: the part after (`next`: that part's name), or with none after, the list's top. */
  _aim(hop, next) {
    const says = next ? `Go to ${next}` : TOP;
    hop.classList.toggle('up', !next);
    hop.setAttribute('aria-label', says);
    hop.title = says;
  }

  /**
   * Where the open list is at: the first row with any of it in view (`id`: under the heading
   * that's held at the top, if one is), and how far down the list's window that row's top is
   * (`off`, px, from the window's own top; less than nought when part of it is off the top).
   * And `by`: every other row there is, nearest to that one first, for a time when that one's gone
   * (open()). Of two as near, the one under it comes first: it was in view with it, and the one
   * over it wasn't. null at the list's top. Asked of a list that can't be measured (the whole HUD
   * has been put away), it's where it was last known to be.
   */
  _where() {
    const l = this.list.getBoundingClientRect();
    if (this.list.hidden || !l.height) return this._left ?? null;
    if (this.list.scrollTop < 1) return null;
    const rows = [...this.list.querySelectorAll('.mh-row')], top = this._top(l);
    const at = rows.findIndex((row) => row.getBoundingClientRect().bottom > top + 1);
    if (at < 0) return null;
    const by = [];
    for (let d = 1; d < rows.length; d++) for (const i of [at + d, at - d]) if (rows[i]) by.push(rows[i].dataset.id);
    return { id: rows[at].dataset.id, off: rows[at].getBoundingClientRect().top - l.top, by };
  }

  /** Which row is marked in the open list as what was last said (an entry's id, or null): where it lies, with no scrolling under a reader. */
  _mark(id) {
    this._marked = id;
    for (const row of this.list.querySelectorAll('.mh-row')) row.classList.toggle('latest', !!id && row.dataset.id === id);
  }

  /** The list: missions with their steps, then places, then eggs. What isn't found yet has no name; the nameless with no hint are counted, not listed. */
  _draw() {
    const rows = this.rows();
    const out = [];
    const head = el('header', 'mh-head');
    head.append(el('b', '', this.heading), el('span', 'mh-key', 'J'));
    out.push(head);
    const heads = [];
    // (With everything found the list says so first, in the pack's own words if it has any: for good, not for a toast's few seconds.)
    if (this._tally && this._tally.total > 0 && this._tally.found === this._tally.total) out.push(el('p', 'mh-all', this.last || SAID.all));
    for (const [kind, name] of PARTS) {
      const mine = rows.filter((r) => r.kind === kind);
      if (!mine.length) continue;
      const part = el('div', 'mh-part');
      const h = el('h3', '', name);
      h.appendChild(el('span', '', `${mine.filter((r) => r.found).length}/${mine.length}`));
      part.appendChild(h);
      heads.push([h, name]);
      // (While there's a place left that can be pointed at, the way to the nearest is there to be asked for.)
      if (mine.some((r) => r.seek)) part.appendChild(this._new());
      let hidden = 0;
      for (const r of mine) {
        if (!r.title && !r.hint) {
          hidden++;
          continue;
        }
        const waits = r.waits?.length > 0;
        const row = el('div', `mh-row${r.found ? ' found' : ''}${waits ? ' waits' : ''}${r.clue ? ' clued' : ''}${r.id === this._marked ? ' latest' : ''}`);
        row.dataset.id = r.id;
        const say = el('div', 'mh-say');
        say.appendChild(el('div', 'mh-name', r.title ?? r.hint));
        if (waits) say.appendChild(el('div', 'mh-sub', r.waits[0] ? `After ${r.waits[0]}` : 'Something else comes first'));
        else if (r.title && (r.note || r.hint)) say.appendChild(el('div', 'mh-sub', r.found ? r.note : r.hint || r.note));
        // (One that's against the clock says so, and how long it's given, until it's done. Then it says how long it
        // took at its best; and if it can be run again, that it can, and where from.)
        if (r.within > 0 && !r.found && !waits) say.appendChild(el('div', 'mh-sub mh-race', `Against the clock: ${time(r.within)}`));
        else if (r.found && (r.best !== null || r.again)) say.appendChild(el('div', 'mh-sub mh-best', [r.best !== null ? `${r.again ? 'Best' : 'Done in'} ${taken(r.best)}.` : '', r.again ? 'Run it again from its start.' : ''].filter(Boolean).join(' ')));
        if (waits) {
          // (Its turn hasn't come: no steps to tick off yet.)
        } else if (r.steps && !r.found) {
          const steps = el('ol', 'mh-steps');
          for (const s of r.steps) steps.appendChild(el('li', s.done ? 'done' : '', s.title));
          say.appendChild(steps);
        }
        row.append(el('i', 'mh-gem'), say);
        if (r.steps && !r.found && !waits) row.appendChild(el('span', 'mh-n', `${r.count[0]}/${r.count[1]}`));
        // (What's found, and has a place to be, can be gone back to. A mission that isn't done, and whose turn has come, can be followed.)
        if (r.found && r.back) row.appendChild(this._go(r));
        else if (r.follow) row.appendChild(this._lead(r));
        part.appendChild(row);
      }
      if (hidden) part.appendChild(el('div', 'mh-more', hidden === mine.length ? `${hidden} to find` : `and ${hidden} more to find`));
      out.push(part);
    }
    // (Each part's heading is the way on to the part after it; the last one's, back to the top.)
    heads.forEach(([h], i) => {
      const hop = this._hopper(() => this._hop(i));
      this._aim(hop, heads[i + 1]?.[1] ?? null);
      h.lastChild.appendChild(hop);
    });
    this.list.replaceChildren(...out);
    this._end();
    this._stick();
  }

  /**
   * The control on a found row: show the way back to it, or stop showing it. Shown the way, the
   * list is in the way of it, and shuts; stopped, it stays open for another to be chosen.
   */
  _go(r) {
    const on = this._pin?.id === r.id;
    return this._arrow('mh-go', on, on ? `Stop showing the way to ${r.title}` : `Show the way back to ${r.title}`, on ? 'Stop showing the way' : 'Show the way back', () => this.revisit(on ? null : r.id));
  }

  /**
   * The line at the head of the places: show the way to the nearest of them that isn't found
   * yet, or stop. It names none of them. Shown the way, the list shuts, as for the way back.
   */
  _new() {
    const on = !!this._pin?.seek;
    const row = el('div', `mh-new${on ? ' on' : ''}`);
    const say = el('div', 'mh-say');
    say.append(el('div', 'mh-name', NEW.title), el('div', 'mh-sub', NEW.note));
    row.append(el('i', 'mh-gem'), say, this._arrow('mh-seek', on, on ? NEW.stop : NEW.ask, on ? 'Stop showing the way' : 'Show the way', () => this.seek(!on)));
    return row;
  }

  /**
   * The control on the row of a mission that isn't done: follow it, or stop. Followed, it has
   * the tracker's line from the first, with the way to its next step, and keeps it while other
   * missions get further. The list shuts and stays open as it does for the way back.
   */
  _lead(r) {
    const on = !!r.followed;
    return this._arrow('mh-lead', on, on ? `Stop following ${r.title}` : `Follow ${r.title}`, on ? 'Stop following' : 'Follow', () => this.follow(on ? null : r.id));
  }

  /** A row's arrow: lit while it's `on`, and `ask`ed on a click. If what's asked for is under way, the list shuts. */
  _arrow(cls, on, label, title, ask) {
    const go = el('button', `${cls}${on ? ' on' : ''}`);
    go.type = 'button';
    go.setAttribute('aria-pressed', String(on));
    go.setAttribute('aria-label', label);
    go.title = title;
    go.appendChild(el('i', 'mh-arrow'));
    // (A press on it is ours, not the camera's or the stick's.)
    go.addEventListener('pointerdown', (e) => e.stopPropagation());
    go.addEventListener('click', (e) => {
      e.stopPropagation();
      if (ask()) this.open(false);
    });
    return go;
  }

  // ------------------------------------------------------------------ for the checks

  get state() {
    const shown = !this.el.hidden;
    return {
      shown,
      count: this.count.textContent,
      track: this.track.hidden ? null : `${this.trackTitle.textContent} ${this.trackCount.textContent}`.trim(),
      // (What's just been finished, while it has the line: as it's written there.)
      done: this.track.hidden || !this.finishes.now ? null : { id: this.finishes.now.id, kind: this.finishes.now.kind, title: this.trackTitle.textContent, note: this.trackDone.textContent, time: this.trackClock.hidden ? null : this.trackClock.textContent },
      // (Which step is next, as it's written under the mission's name.)
      next: this.track.hidden || this.trackNext.hidden ? null : this.trackNext.textContent,
      // (A clock that's running down: how long a finished race took is in `done`, above.)
      clock: this.track.hidden || this.trackClock.hidden || this.finishes.now ? null : this.trackClock.textContent,
      // (Which way, as it's drawn: degrees round to the right from straight ahead, or null with no arrow.)
      way: this.track.hidden || this.trackWay.hidden ? null : { text: this.trackFar.textContent, turn: this.trackArrow.hidden ? null : this._turn },
      hurry: !this.track.hidden && this.track.classList.contains('hurry'),
      // (How a race that's being run again stands to its best, as it's written at the end of the line under its name.)
      pace: this.track.hidden || this.trackPace.hidden ? null : { text: this.trackPace.textContent, is: this.trackPace.dataset.pace },
      // (What's being gone back to, while it has the line.)
      back: this.track.hidden || this._following !== 'pin' || this._pin.seek ? null : { id: this._pin.id, title: this.trackTitle.textContent },
      // (Somewhere that isn't found yet, while the way to it has the line: what it's headed, and the hint under that.)
      seek: this.track.hidden || this._following !== 'pin' || !this._pin.seek ? null : { title: this.trackTitle.textContent, hint: this.trackNext.hidden ? null : this.trackNext.textContent },
      toast: this._now && !this._now.going ? { kind: this._now.kind, kicker: this._now.kicker, title: this._now.title, note: this._now.note ?? '', pace: this._now.pace ?? null } : null,
      waiting: this.queue.length,
      open: !this.list.hidden,
      // (What's been said to keep clear of the game's action pills on a phone, in px, or null: how tall the open list
      // may be to stop above them; and how far left it stands to be beside them, or the toast does with the list shut.)
      under: this._kept?.under ?? null,
      beside: this._kept?.beside ?? null,
      // (…and how many lines the toast that's up has under its name, where that's fewer than it would say: cut to stop
      // above the game's hint to drag, until the first drag. null: it says it all.)
      lines: this._kept?.lines ?? null,
      // (Where the list was left when it was last shut, which is where it opens: the id of the row that was first in
      // view, or null for the top. A row that's left the list since is still what's kept: the list opens by the
      // nearest to it.)
      left: this._left?.id ?? null,
      // (The part of the open list that's being read, by its heading, while that's held at the top of the list's
      // window: what the pin says.)
      part: this.list.hidden || this.pinBar.hidden ? null : this.pinName.textContent,
      // (The row that's marked in the open list as what a toast last said: an entry's id.)
      latest: this.list.hidden ? null : (this.list.querySelector('.mh-row.latest')?.dataset.id ?? null),
      // (With everything found: what the open list says of it, first of all.)
      all: this.list.hidden ? null : (this.list.querySelector('.mh-all')?.textContent ?? null),
    };
  }

  destroy() {
    window.removeEventListener('keydown', this._key);
    this._hint?.remove();
    this.el.remove();
  }
}
