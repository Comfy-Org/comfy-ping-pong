import './brb.css';
import backdrop from './brb-backdrop.jpg';
import { MAINTENANCE_URL, BRB, readMaintenance, headlineOf } from './Maintenance.js';
import { CITY_STREAM, streamFile } from './CityStream.js';

/** This city's own words for the screen (stream/CityStream.js): San Francisco's unless it's another city. */
const BRB_WORDS = CITY_STREAM.brb;

export { forcedBy } from './Maintenance.js';

/**
 * The stream's update screen: "Updating San Francisco. Be right back." It's for when something
 * bigger is going in than the page can pick up as it walks (a new build of the game is loaded, the
 * scene comes back from nothing): the screen is put over the whole picture first, the work's done
 * behind it, and it's taken away when the walk is ready to be looked at again. Whoever's watching
 * sees a card and not a page loading; and the broadcast never stops, so it's still one broadcast.
 *
 * It's off unless it's turned on, and there are two ways to turn it on:
 *
 *   /stream/maintenance.json   { "active": true } puts it up, with a second's fade, on every page
 *                              that's showing the stream; false (or no file) takes it away again.
 *                              Read every couple of seconds. scripts/stream-maintenance.mjs writes it.
 *   ?brb=1 in the address      this page only, whatever the file says: to look at it. Nothing is
 *                              written anywhere. (?brb=0: never on this page, whatever the file says.)
 *
 * What it is, as a loading screen in a driving game is: a picture of the place with a slow move
 * across it (the end of Pier 7 at dusk, the Bay Bridge over the water: drawn by the game itself,
 * scripts/stream-brb-backdrop.mjs), dark bars above and below (the upper one says what the stream
 * is), the title large and at a slant in the bottom left, and along the foot a line that says
 * what's being seen to, a new one every few seconds, beside a bar that fills.
 *
 * The file can say what the words are: "headline" (for "Updating San Francisco"), "detail" (the
 * line under "Be right back") and "status" (the lines that take turns). Each is checked as every
 * line the stream shows is (stream/Queue.js: no address, no number but a pier's, nothing of
 * indoors), and one that doesn't pass isn't shown: the screen's own words are, in its place.
 *
 * It's by itself, and it's the first thing the stream page sets going (ui/Lobby.js), before any of
 * the game is fetched: so a page that's loaded again while it's on comes back with it already up,
 * over the loading card. It has its own timer, not the game's frames: it doesn't matter to it what
 * the game is doing, or whether there's a game.
 *
 * What's read is taken at its word only where it's what it should be (stream/Maintenance.js): on is
 * `"active": true` and nothing else. A reading that can't be had (the site not answering) changes nothing. A file that
 * isn't there changes nothing for a little while (a build of the game empties the folder it's in,
 * and puts it back), and after that means off.
 */

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  parent?.append(e);
  return e;
};
const LATER = Symbol('later');

export class Brb {
  /**
   * `force`: true, this page shows it whatever the file says; false, it never does; null, the file
   * says. `brisk`: for the checks, everything sooner.
   */
  constructor({ force = null, brisk = false, url = CITY_STREAM.id === 'sf' ? MAINTENANCE_URL : streamFile('maintenance.json') } = {}) {
    this.force = force;
    this.url = url;
    this.quick = brisk ? 0.25 : 1;
    /**
     * For whoever's looking (the checks do). `on`: it's wanted. `shown`: it's on the page (still,
     * for the second it takes to go). `forced`: by the address. `reads`: readings of the file that
     * got an answer, `ok` whether the last was a file. And the words that are up.
     */
    this.state = { on: false, shown: false, forced: force, reads: 0, ok: false, ups: 0, turns: 0, kicker: '', top: '', big: '', sub: '', detail: '', line: '', lines: [] };
    this._copy = { headline: '', detail: '', status: [] };
    this._absent = 0;
    this.el = null;
    /** The first reading's in (or wasn't to be had in time): the page can get on with loading. */
    this.ready = force === false ? Promise.resolve() : this._begin();
  }

  // ------------------------------------------------------------------ the file

  async _begin() {
    if (this.force) this._set(true, { now: true });
    // (Whatever goes wrong with a reading, there's another after it: this has to go on for days.)
    const read = (first) => this._read(first).catch((e) => console.warn('[stream] update screen:', e));
    const first = read(true);
    await Promise.race([first, new Promise((r) => setTimeout(r, BRB.first * 1000))]);
    const again = () => {
      if (this._stopped) return;
      this._timer = setTimeout(async () => {
        await read(false);
        again();
      }, BRB.poll * this.quick * 1000);
    };
    first.then(again);
  }

  async _json() {
    try {
      const res = await fetch(this.url, { cache: 'no-store' });
      if (res.status >= 500) return LATER;
      if (!res.ok) return null;
      return await res.json().catch(() => null);
    } catch {
      return LATER;
    }
  }

  /** Reads the file, and does what it says. `first`: the page has only just been opened: if it's on, it's up at once. */
  async _read(first) {
    const file = await this._json();
    if (file === LATER) return;
    const s = this.state;
    s.reads++;
    const read = readMaintenance(file);
    s.ok = !!read;
    if (!read) {
      // (No file. For a moment that's a build of the game; for longer, it's off.)
      this._absent ||= performance.now();
      if (performance.now() - this._absent < BRB.gone * this.quick * 1000) return;
      this._copy = { headline: '', detail: '', status: [] };
      if (this.force === null) this._set(false);
      return;
    }
    this._absent = 0;
    const was = JSON.stringify(this._copy);
    const words = CITY_STREAM.words ?? (text => text);
    this._copy = { headline: words(read.headline), detail: words(read.detail), status: read.status.map(words) };
    this._set(this.force ?? read.active, { now: first });
    if (s.shown && JSON.stringify(this._copy) !== was) this._words();
  }

  // ------------------------------------------------------------------ the screen

  _build() {
    const root = (this.el = el('div', 'brb'));
    root.hidden = true;
    root.setAttribute('aria-hidden', 'true');
    root.style.setProperty('--brb-fade', `${BRB.fade}s`);
    const scene = el('div', 'brb-scene', root);
    this.art = el('img', 'brb-art', scene);
    this.art.alt = '';
    this.art.decoding = 'async';
    el('div', 'brb-grade', root);
    this.kicker = el('p', 'brb-kicker', el('div', 'brb-bar top', root));
    const card = el('div', 'brb-card', root);
    const title = (this.title = el('h1', 'brb-title', card));
    this.top = el('span', 'brb-top', title);
    this.big = el('span', 'brb-big', title);
    this.sub = el('p', 'brb-sub', card);
    this.detail = el('p', 'brb-detail', card);
    const foot = el('div', 'brb-bar foot', root);
    const status = el('p', 'brb-status', foot);
    el('i', 'brb-dot', status);
    this.line = el('span', 'brb-line', status);
    const load = el('div', 'brb-load', foot);
    el('b', '', load).textContent = 'Loading';
    el('i', '', el('span', 'brb-track', load));
    document.body.append(root);
  }

  /** On or off. `now`: at once, with no fade (a page that's only just been opened has nothing to fade from). */
  _set(on, { now = false } = {}) {
    const s = this.state;
    if (on === s.on) return;
    s.on = on;
    clearTimeout(this._gone);
    if (on) {
      if (!this.el) this._build();
      // (The picture's asked for the first time it's wanted, not before: a page that never shows this never fetches it.)
      if (!this.art.getAttribute('src')) this.art.src = backdrop;
      const root = this.el;
      root.hidden = false;
      this._words();
      root.classList.toggle('now', now);
      s.shown = true;
      s.ups++;
      this._turning();
      const up = () => {
        if (!s.on) return;
        void root.offsetWidth; // (so that the fade starts from nothing)
        root.classList.add('on');
      };
      // (The fade begins when the picture's there to fade in, which is at once but for the first time; and isn't kept waiting for it.)
      if (now || (this.art.complete && this.art.naturalWidth > 0)) up();
      else Promise.race([this.art.decode().catch(() => {}), new Promise((r) => setTimeout(r, BRB.picture * 1000))]).then(up);
    } else if (this.el) {
      this.el.classList.remove('now');
      this.el.classList.remove('on');
      this._gone = setTimeout(() => {
        this.el.hidden = true;
        s.shown = false;
        clearTimeout(this._turn);
      }, (now ? 0 : BRB.fade * 1000) + 60);
    }
  }

  /** The words that are up: the file's where it has some, the screen's own where it hasn't. */
  _words() {
    const c = this._copy;
    const s = this.state;
    const head = headlineOf(c.headline || BRB_WORDS.headline);
    const lines = c.status.length ? c.status : BRB_WORDS.status;
    const fresh = JSON.stringify(lines) !== JSON.stringify(s.lines);
    Object.assign(s, { kicker: BRB_WORDS.kicker, top: head.top, big: head.big, sub: BRB_WORDS.sub, detail: c.detail || BRB_WORDS.detail, lines: [...lines] });
    this.kicker.textContent = s.kicker;
    this.top.textContent = s.top;
    this.top.hidden = !s.top;
    this.big.textContent = s.big;
    this.sub.textContent = s.sub;
    this.detail.textContent = s.detail;
    if (fresh || !s.line) {
      // (Somewhere different in the list each time it's put up: a page loaded again doesn't begin where the last did.)
      this._at = c.status.length ? 0 : Math.floor(Math.random() * lines.length);
      this._say(lines[this._at]);
    }
    this._fit();
  }

  _say(text) {
    this.state.line = `${text}…`;
    this.line.textContent = this.state.line;
  }

  /** A long headline is set smaller, to stay in its part of the picture. */
  _fit() {
    const t = this.title;
    t.style.removeProperty('--fit');
    const room = t.parentElement.clientWidth;
    const wide = Math.max(this.top.offsetWidth, this.big.offsetWidth);
    if (room > 0 && wide > room) t.style.setProperty('--fit', Math.max(0.4, room / wide).toFixed(3));
  }

  /** The status lines take turns while it's up: each fades out, and the next fades in. */
  _turning() {
    clearTimeout(this._turn);
    const next = () => {
      this._turn = setTimeout(() => {
        const s = this.state;
        if (!s.shown) return;
        if (s.lines.length > 1) {
          this.line.classList.add('turn');
          setTimeout(() => {
            this._at = (this._at + 1) % s.lines.length;
            this._say(s.lines[this._at]);
            s.turns++;
            this.line.classList.remove('turn');
          }, BRB.swap * this.quick * 1000);
        }
        next();
      }, BRB.turn * this.quick * 1000);
    };
    next();
  }

  /** Stops reading, and takes it off the page. (The checks.) */
  stop() {
    this._stopped = true;
    clearTimeout(this._timer);
    clearTimeout(this._turn);
    clearTimeout(this._gone);
    this.el?.remove();
  }
}
