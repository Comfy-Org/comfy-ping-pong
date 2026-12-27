import './missions.css';
import { onAir } from './mode.js';
import { Finishes } from './finish.js';

/**
 * What's on the screen of all this, and it isn't much: a small count in the top right corner, a
 * line under it while a mission's under way, a toast when something's found, and (J, or a tap on
 * the count) the list. When a mission or an Easter egg is finished, that line is its own for a few
 * seconds: a tick by its name, and a short note under it (finish.js).
 *
 * It's a layer inside the game's own HUD (ui/HUD.js: `.hud`), so whatever puts that away puts
 * this away with it. And it's never on the stream: Missions.js doesn't make one there, show()
 * won't show one there, and missions.css hides one there, each without leaning on the others.
 *
 * Every word a pack gives it is put on the page as text, never as markup.
 *
 *   hud.show(on)                         the whole layer
 *   hud.update(dt)                       each frame it's showing (the toasts keep the game's time, and
 *                                        a mission against the clock has its time left beside its name)
 *   hud.tally(tally, current)            the count, and the mission under way
 *   hud.way(way)                         which way that mission goes next, and how far (Missions.js: _way)
 *   hud.found(entry, tally, current)     a find's toast; and, for a mission or an Easter egg, its line
 *   hud.forget()                         what's found was forgotten: nothing's finished after all
 *   hud.step(entry, done, total, step)   a mission's getting somewhere
 *   hud.lapse(entry, current)            …or running out of time
 */

/** What a toast is headed, for each kind of thing. */
const SAID = { discovery: 'Discovered', egg: 'Easter egg', mission: 'Mission complete', step: 'Mission', lapse: 'Out of time' };
/** How long each stays (s), and how long one takes to go (s). */
const STAYS = { discovery: 4.2, egg: 5, mission: 5.5, step: 2.6, lapse: 2.6 };
const GOING = 0.4;
/** No more than this many wait their turn: a step's toast gives way first. */
const WAITING = 4;
/** The list's parts, in the order they're shown. */
const PARTS = [['mission', 'Missions'], ['discovery', 'Places'], ['egg', 'Easter eggs']];

/** Under this much left on a clock (s), it's shown as running out. */
const HURRY = 10;
/** Seconds as a clock has them: 90 is 1:30. (Rounded up: 0:00 is when it's over.) */
export const time = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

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
   */
  constructor(root, { title = '', rows = () => [], clock = () => null, env = globalThis, game = null } = {}) {
    this.env = env;
    this.game = game;
    this.rows = rows;
    this.clock = clock;
    this._clock = '';
    this._far = '';
    this._turn = null;
    /** The mission under way, as it was last told (Engine.current), and what's just been finished. */
    this._current = null;
    this.finishes = new Finishes();
    this.queue = [];
    this._now = null;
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
    this.track.append((this.trackTitle = el('span', 'mh-track-title')), (this.trackCount = el('span', 'mh-track-count')), this.trackWay, (this.trackClock = el('span', 'mh-track-clock')), this.trackDone, el('i', 'mh-bar'));
    this.trackClock.hidden = this.trackDone.hidden = true;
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
    this.list.setAttribute('aria-label', title || 'Finds');
    this.heading = title || 'Finds';
    corner.append(this.chip, this.track, this.list, this.card);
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
    if (this.finishes.now && this.clock()) this.finishes.hurry();
    if (this.finishes.update(dt)) this._line();
    if (!this.track.hidden) this._tick();
    const now = this._now;
    if (now) {
      now.left -= dt;
      if (now.left <= 0 && !now.going) {
        now.going = true;
        this.card.classList.remove('show');
      } else if (now.left <= -GOING) this._now = null;
    }
    if (!this._now && this.queue.length) this._put(this.queue.shift());
  }

  /** The time left to the mission under way, if it's against the clock: beside its name, and written again only when it's another second. */
  _tick() {
    const c = this.track.hidden || this.finishes.now ? null : this.clock();
    const text = c ? time(c.left) : '';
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
   * to what's looked at. Written again only when what it says has changed.
   */
  way(way) {
    // (Nowhere to go for what's finished: the line is its own just now.)
    if (this.finishes.now) way = null;
    const text = !way ? '' : way.look ? 'look' : way.here ? 'here' : far(way.metres);
    const turn = way && way.turn !== null && way.turn !== undefined ? (Math.round((way.turn * 180) / Math.PI / TURN) * TURN + 360) % 360 : null;
    if (text === this._far && turn === this._turn) return;
    this._far = text;
    this._turn = turn;
    this.trackWay.hidden = !text;
    this.trackFar.textContent = text;
    this.trackArrow.hidden = turn === null;
    if (turn !== null) this.trackArrow.style.setProperty('--turn', `${turn}deg`);
  }

  _put(t) {
    this._now = { ...t, left: STAYS[t.kind] ?? 3, going: false };
    this.card.dataset.kind = t.kind;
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
    if (this.queue.length >= WAITING) {
      const step = this.queue.findIndex((q) => q.kind === 'step');
      this.queue.splice(step >= 0 ? step : 0, 1);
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
   * tick, all its steps counted, and its note underneath. Otherwise it's the mission under way's.
   */
  _line() {
    const done = this.finishes.now;
    const now = done ? { title: done.title, done: done.steps, total: done.steps } : this._current;
    this.track.hidden = !now;
    this.track.classList.toggle('done', !!done);
    if (done) this.track.dataset.kind = done.kind;
    else delete this.track.dataset.kind;
    this.trackDone.textContent = done ? done.note : '';
    this.trackDone.hidden = !done;
    if (now) {
      this.trackTitle.textContent = now.title;
      // (An Easter egg has no steps to count.)
      this.trackCount.textContent = now.total ? `${now.done}/${now.total}` : '';
      this.trackCount.hidden = !now.total;
      this.trackBar.style.width = `${now.total ? Math.round((now.done / now.total) * 100) : 100}%`;
    }
    if (done || !now) this.way(null);
    this._tick();
  }

  found(entry, tally, current = null) {
    // (A race that's under way keeps the line: its clock isn't covered. The toast says what's found all the same.)
    if (!this.clock()) this.finishes.add(entry);
    this.tally(tally, current);
    this.chip.classList.add('fresh');
    this._fresh = 6;
    this.toast({ kind: entry.kind, id: entry.id, kicker: SAID[entry.kind], title: entry.title, note: entry.note });
  }

  step(entry, done, total, step = '') {
    this.tally(this._tally, { title: entry.title, done, total });
    this.toast({ kind: 'step', id: entry.id, kicker: `${entry.title} · ${done} of ${total}`, title: step || entry.title });
  }

  lapse(entry, current = null) {
    this.tally(this._tally, current);
    this.toast({ kind: 'lapse', id: entry.id, kicker: SAID.lapse, title: entry.title, note: 'Back to the start to try again.' });
  }

  /** What's found was forgotten (Missions.js: reset): nothing's finished after all. */
  forget() {
    if (this.finishes.clear()) this._line();
  }

  // ------------------------------------------------------------------ the list

  open(on) {
    on = !!on && !this.el.hidden;
    if (this.list.hidden === !on) return;
    this.list.hidden = !on;
    // (missions.css: on a phone the open list has the room, and a finished thing's note gives it up.)
    this.el.classList.toggle('listing', on);
    this.chip.setAttribute('aria-expanded', String(on));
    if (on) this._draw();
  }

  /** The list: missions with their steps, then places, then eggs. What isn't found yet has no name; the nameless with no hint are counted, not listed. */
  _draw() {
    const rows = this.rows();
    const out = [];
    const head = el('header', 'mh-head');
    head.append(el('b', '', this.heading), el('span', 'mh-key', 'J'));
    out.push(head);
    for (const [kind, name] of PARTS) {
      const mine = rows.filter((r) => r.kind === kind);
      if (!mine.length) continue;
      const part = el('div', 'mh-part');
      const h = el('h3', '', name);
      h.appendChild(el('span', '', `${mine.filter((r) => r.found).length}/${mine.length}`));
      part.appendChild(h);
      let hidden = 0;
      for (const r of mine) {
        if (!r.title && !r.hint) {
          hidden++;
          continue;
        }
        const waits = r.waits?.length > 0;
        const row = el('div', `mh-row${r.found ? ' found' : ''}${waits ? ' waits' : ''}`);
        row.dataset.id = r.id;
        const say = el('div', 'mh-say');
        say.appendChild(el('div', 'mh-name', r.title ?? r.hint));
        if (waits) say.appendChild(el('div', 'mh-sub', r.waits[0] ? `After ${r.waits[0]}` : 'Something else comes first'));
        else if (r.title && (r.note || r.hint)) say.appendChild(el('div', 'mh-sub', r.found ? r.note : r.hint || r.note));
        // (One that's against the clock says so, and how long it's given, until it's done.)
        if (r.within > 0 && !r.found && !waits) say.appendChild(el('div', 'mh-sub mh-race', `Against the clock: ${time(r.within)}`));
        if (waits) {
          // (Its turn hasn't come: no steps to tick off yet.)
        } else if (r.steps && !r.found) {
          const steps = el('ol', 'mh-steps');
          for (const s of r.steps) steps.appendChild(el('li', s.done ? 'done' : '', s.title));
          say.appendChild(steps);
        }
        row.append(el('i', 'mh-gem'), say);
        if (r.steps && !r.found && !waits) row.appendChild(el('span', 'mh-n', `${r.count[0]}/${r.count[1]}`));
        part.appendChild(row);
      }
      if (hidden) part.appendChild(el('div', 'mh-more', hidden === mine.length ? `${hidden} to find` : `and ${hidden} more to find`));
      out.push(part);
    }
    this.list.replaceChildren(...out);
  }

  // ------------------------------------------------------------------ for the checks

  get state() {
    const shown = !this.el.hidden;
    return {
      shown,
      count: this.count.textContent,
      track: this.track.hidden ? null : `${this.trackTitle.textContent} ${this.trackCount.textContent}`.trim(),
      // (What's just been finished, while it has the line: as it's written there.)
      done: this.track.hidden || !this.finishes.now ? null : { id: this.finishes.now.id, kind: this.finishes.now.kind, title: this.trackTitle.textContent, note: this.trackDone.textContent },
      clock: this.track.hidden || this.trackClock.hidden ? null : this.trackClock.textContent,
      // (Which way, as it's drawn: degrees round to the right from straight ahead, or null with no arrow.)
      way: this.track.hidden || this.trackWay.hidden ? null : { text: this.trackFar.textContent, turn: this.trackArrow.hidden ? null : this._turn },
      hurry: !this.track.hidden && this.track.classList.contains('hurry'),
      toast: this._now && !this._now.going ? { kind: this._now.kind, kicker: this._now.kicker, title: this._now.title } : null,
      waiting: this.queue.length,
      open: !this.list.hidden,
    };
  }

  destroy() {
    window.removeEventListener('keydown', this._key);
    this._hint?.remove();
    this.el.remove();
  }
}
