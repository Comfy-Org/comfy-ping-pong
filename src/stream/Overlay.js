/**
 * What the stream shows of what's been built (stream/Stream.js does the walking; this is the rest
 * of the screen): each recent build as a before and an after, with the date of each.
 *
 *   beside the walk   a panel down the right-hand third of the screen: one build at a time, the
 *                     before above the after, with words big enough to read on a phone
 *   over the walk     every few minutes "Recently changed" has the whole screen for half a minute:
 *                     a few builds one after another, before on the left and after on the right
 *                     (Stream.js says when: `show()`)
 *   along its top     a slim strip that says what this is (STREAM_BANNER_TEXT, below). It and the
 *                     map in the corner (stream/Minimap.js) are put away while "Recently changed"
 *                     has the screen
 *
 * Everything it shows is read from two static files, written ahead of time and served with the
 * game. Nothing is asked of a model, nothing is typed in by anybody watching, and nothing comes
 * from another site:
 *
 *   /stream/feed.json      the builds: scripts/stream-feed.mjs makes it from the git log and the galleries
 *   /stream/approved.json  ideas Matt has approved, for an "Up next" line (empty until he does)
 *
 * Both are looked at again every minute, and what's on the screen changes where it is: a new build
 * is shown without the page being loaded again. A file that's missing, empty or malformed just
 * leaves its part out (with no builds there's no panel, and the walk has the whole screen); one
 * that can't be asked for at the moment leaves what's showing as it is. All of it is put on the
 * page as text, never as markup.
 *
 * Whatever the files say, two things are never shown (stream/Discreet.js): a building's address
 * (a line that has one is shown without it), and a build of the office upstairs (it's left out).
 */
import { discreet, showable } from './Discreet.js';

/**
 * What the strip along the top of the walk says. Change it here. A " · " in it sets what follows
 * a little apart. (No address in it: the stream doesn't say which building the walk begins in.)
 */
export const STREAM_BANNER_TEXT = 'San Francisco, rebuilt live by AI, one detail at a time · Rincon Hill to Pier 39';

const TITLE = 'Recently changed';
/** How long a build stays in the panel (s), and how often the files are looked at again. */
const BUILD = 45;
const REFRESH = 60;
/** The most builds gone round. */
const MOST = 10;
/** "Recently changed", with the whole screen: how many builds a time, and how long each is up (s). */
const PER = 3;
const EACH = 8;

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  parent?.appendChild(e);
  return e;
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
/** A picture, fetched: the image, or null if it isn't to be had. */
const fetched = (src) =>
  new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
const source = (e) => `/stream/${e.image.replace(/^\/+/, '')}`;
/** Whether a build's picture has its two views marked in it (the feed's `before` and `after`: [x, y, w, h]). */
const paired = (e) => {
  const [W, H] = Array.isArray(e.size) ? e.size : [0, 0];
  const ok = (r) => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && r[2] > 8 && r[3] > 8;
  return W > 0 && H > 0 && ok(e.before) && ok(e.after);
};
/** Something that couldn't be asked for just now (as against something that isn't there). */
const LATER = Symbol('later');

export class Overlay {
  /**
   * `brisk`: everything changes many times as often (the checks don't have all day).
   * `layout()`: called when the panel beside the walk comes or goes, for the game to fit its picture to the room that's left.
   */
  constructor({ brisk = false, layout = null } = {}) {
    this.brisk = brisk;
    this.pace = brisk ? 0.05 : 1;
    this.layout = layout;
    this.root = el('div', 'stream-over', document.body);
    this.root.setAttribute('aria-live', 'off');
    // A cut to black over the walk, for when the walker has to be put somewhere else.
    this.black = el('div', 'so-black', this.root);

    // Along the top of it: what this is.
    this.banner = el('header', 'so-banner', this.root);
    const line = el('p', '', this.banner);
    const [what, ...where] = STREAM_BANNER_TEXT.split(' · ');
    el('span', 'so-what-is', line).textContent = what;
    if (where.length) el('span', 'so-where', line).textContent = ` · ${where.join(' · ')}`;
    window.addEventListener('resize', () => this._fit());
    document.fonts?.ready.then(() => this._fit());

    // Beside the walk.
    this.side = el('aside', 'so-side', this.root);
    this.side.hidden = true;
    el('h2', 'so-title', this.side).textContent = TITLE;
    this.sideBuild = el('div', 'so-build', this.side);
    this.next = el('p', 'so-next', this.side);
    this.next.hidden = true;

    // Over it.
    this.stage = el('section', 'so-show', this.root);
    this.stage.hidden = true;
    el('h2', 'so-title', this.stage).textContent = TITLE;
    this.stageBuild = el('div', 'so-build', this.stage);

    /** For the checks, and anyone looking from the console. `build`: what's in the panel. `show`: what has the whole screen, while something has. */
    this.state = { build: null, builds: 0, side: false, upNext: '', show: null, shows: 0, loads: 0, banner: STREAM_BANNER_TEXT };
    this.entries = [];
    /** A build newer than any shown yet has come in (Stream.js gives it the whole screen at the next stop). */
    this.fresh = false;
    this._key = null;
    this._newest = '';
    this._buildAt = -Infinity;
    this._buildI = -1;
    this._showI = 0;
    this._loadedAt = -Infinity;
    this._swapping = false;
    this._showing = false;
  }

  // ------------------------------------------------------------------ the files

  async _json(url) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.status >= 500) return LATER;
      if (!res.ok) return null;
      return await res.json().catch(() => null);
    } catch {
      return LATER;
    }
  }

  /** Reads the files again, and shows what's changed in them. (Per minute, from update(); the checks ask for it sooner.) */
  async refresh() {
    this._loadedAt = performance.now() / 1000;
    const [feed, approved] = await Promise.all([this._json('/stream/feed.json'), this._json('/stream/approved.json')]);
    this.state.loads++;
    if (feed !== LATER) {
      // (What may be shown of it: nothing from upstairs, and what was done said without an address.)
      const entries = (Array.isArray(feed?.entries) ? feed.entries : [])
        .filter((e) => showable(e) && typeof e.image === 'string' && e.image)
        .slice(0, MOST)
        .map((e) => ({ ...e, text: discreet(e.text) }));
      const key = JSON.stringify(entries);
      if (key !== this._key) {
        // Not the builds there were: round again from the newest, which is in the panel next.
        if (this._key !== null && entries[0] && entries[0].id !== this._newest) this.fresh = true;
        this._key = key;
        this._newest = entries[0]?.id ?? '';
        this.entries = entries;
        this._buildI = -1;
        this._buildAt = -Infinity;
        this._showI = 0;
      }
      this.state.builds = this.entries.length;
      if (!this.entries.length) this._none();
    }
    if (approved !== LATER) {
      // Up next: the first idea that's been approved. There are none until Matt approves one.
      const idea = Array.isArray(approved) ? approved.find((a) => a && typeof a.title === 'string' && a.title.trim() && showable({ text: a.title })) : null;
      const title = idea ? discreet(idea.title.trim()) : '';
      this.state.upNext = title;
      this.next.hidden = !idea;
      this.next.textContent = idea ? `Up next: ${title}` : '';
      this.side.classList.toggle('has-next', !!idea);
    }
  }

  // ------------------------------------------------------------------ what's asked of it

  /** The walk to black, or back from it (`whole`: the panel too). Resolves when it's there. */
  fade(on, whole = false) {
    if (on) this.black.classList.toggle('whole', whole);
    this.black.classList.toggle('on', on);
    // (Coming back, it's over everything it was over until it's gone.)
    return pause(520).then(() => void (this.black.classList.contains('on') || this.black.classList.remove('whole')));
  }

  /** Per frame. (It keeps its own time: nothing here needs the game.) */
  update() {
    const now = performance.now() / 1000;
    if (now - this._loadedAt > REFRESH * this.pace) this.refresh();
    // The panel: round the recent builds, slowly.
    if (this.entries.length && !this._swapping && now - this._buildAt > BUILD * this.pace) this._showBuild((this._buildI + 1) % this.entries.length, now);
  }

  // ------------------------------------------------------------------ a build, drawn

  /** "Wed 16 Dec, 2:55 am": when something was built, said the way you'd say it. '' if it isn't known. */
  static when(time) {
    const d = new Date(time);
    if (!time || Number.isNaN(d.getTime())) return '';
    const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
    const at = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(/\s+/g, ' ');
    return `${day}, ${at}`;
  }

  /** A build as the checks see it: the words that are on the screen for it. */
  _said(e, index) {
    return { index, id: e.id ?? '', text: e.text.trim(), before: Overlay.when(e.previous?.time), after: Overlay.when(e.time), pair: paired(e) };
  }

  /** Draws a build into `into` (the panel's, or the whole screen's): its two pictures, the date under each, and what was done. */
  _draw(into, e, img) {
    into.textContent = '';
    const src = source(e);
    const pair = el('div', 'so-pair', into);
    const dated = (parent, name, time) => {
      const line = el('span', `so-date ${name}`, parent);
      el('b', '', line).textContent = name;
      el('time', '', line).textContent = Overlay.when(time);
    };
    if (paired(e)) {
      // The gallery's side-by-side, cut into its two pictures.
      const [W, H] = e.size;
      for (const [name, r, time] of [['before', e.before, e.previous?.time], ['after', e.after, e.time]]) {
        const [x, y, w, h] = r;
        const print = el('figure', `so-print ${name}`, pair);
        print.style.setProperty('--a', (w / h).toFixed(4));
        const pic = el('i', '', el('span', 'so-mat', print));
        pic.style.backgroundImage = `url("${src}")`;
        pic.style.backgroundSize = `${(W / w) * 100}% ${(H / h) * 100}%`;
        pic.style.backgroundPosition = `${W > w ? (x / (W - w)) * 100 : 0}% ${H > h ? (y / (H - h)) * 100 : 0}%`;
        dated(el('figcaption', '', print), name, time);
      }
    } else {
      // The picture as it came, both views in it, with a date under each half.
      pair.classList.add('whole');
      const print = el('figure', 'so-print whole', pair);
      print.style.setProperty('--a', (img.naturalWidth / Math.max(1, img.naturalHeight) || 2).toFixed(4));
      const pic = el('img', '', el('span', 'so-mat', print));
      pic.alt = '';
      pic.src = src;
      const dates = el('figcaption', 'so-dates', print);
      dated(dates, 'before', e.previous?.time);
      dated(dates, 'after', e.time);
    }
    el('p', 'so-what', into).textContent = e.text.trim();
  }

  // ------------------------------------------------------------------ beside the walk

  /** The panel's there, or it isn't: the walk has what's left of the screen. */
  _beside(on) {
    if (this.state.side === on) return;
    this.state.side = on;
    this.side.hidden = !on;
    document.body.classList.toggle('stream-side', on);
    this.layout?.();
    this._fit();
  }

  /** The strip along the top is one line, whatever it says and however much room the walk has: set smaller if it must be. */
  _fit() {
    const b = this.banner;
    b.style.removeProperty('--fit');
    const room = b.clientWidth - parseFloat(getComputedStyle(b).paddingLeft) * 2;
    const wide = b.firstElementChild.scrollWidth;
    if (room > 0 && wide > room) b.style.setProperty('--fit', Math.max(0.5, room / wide).toFixed(3));
  }

  _none() {
    this.state.build = null;
    this.sideBuild.classList.remove('in');
    this._beside(false);
  }

  async _showBuild(i, now) {
    const e = this.entries[i];
    if (!e) return;
    this._swapping = true;
    this._buildAt = now;
    try {
      // (The picture's in hand before anything changes: a build whose picture won't load is passed over.)
      const img = await fetched(source(e));
      if (this.entries[i] !== e) return void (this._buildAt = -Infinity); // (the feed changed meanwhile)
      if (!img) {
        this.entries.splice(i, 1);
        this.state.builds = this.entries.length;
        this._buildI = Math.min(this._buildI, this.entries.length - 1);
        this._buildAt = -Infinity;
        if (!this.entries.length) this._none();
        return;
      }
      this.sideBuild.classList.remove('in');
      await pause(this.state.side ? 600 : 0);
      if (this.entries[i] !== e) return void (this._buildAt = -Infinity);
      this._buildI = i;
      this._draw(this.sideBuild, e, img);
      this._beside(true);
      void this.sideBuild.offsetWidth;
      this.sideBuild.classList.add('in');
      this.state.build = this._said(e, i);
    } finally {
      this._swapping = false;
    }
  }

  // ------------------------------------------------------------------ over the walk

  /**
   * "Recently changed" takes the whole screen: the next few builds one after another, before and
   * after side by side, then back to the walk. Each time it carries on round the builds from where
   * it left off. Resolves true when it's over; false if there was nothing to show.
   */
  async show() {
    if (this._showing || !this.entries.length) return false;
    this._showing = true;
    this.fresh = false;
    try {
      // The pictures in hand first: the next few builds that have theirs.
      const all = this.entries;
      const list = [];
      let k = 0;
      for (; k < all.length && list.length < Math.min(PER, all.length); k++) {
        const e = all[(this._showI + k) % all.length];
        const img = await fetched(source(e));
        if (img) list.push([e, img]);
      }
      if (this.entries === all) this._showI = (this._showI + k) % all.length;
      if (!list.length) return false;
      const each = EACH * (this.brisk ? 0.25 : 1) * 1000;
      for (const [n, [e, img]] of list.entries()) {
        if (n) {
          this.stageBuild.classList.remove('in');
          await pause(500);
        }
        this._draw(this.stageBuild, e, img);
        if (!n) {
          this.stage.hidden = false;
          void this.stage.offsetWidth;
          this.stage.classList.add('on');
          this.root.classList.add('showing'); // (the strip along the top and the map go, while it has the screen)
        }
        void this.stageBuild.offsetWidth;
        this.stageBuild.classList.add('in');
        this.state.show = { ...this._said(e, this.entries.indexOf(e)), n: n + 1, of: list.length };
        await pause(each);
      }
      this.state.shows++;
      return true;
    } finally {
      await this.hide();
      this._showing = false;
    }
  }

  /** Back to the walk. */
  async hide() {
    if (this.stage.hidden) return;
    this.root.classList.remove('showing');
    this.stage.classList.remove('on');
    await pause(800);
    this.stage.hidden = true;
    this.stageBuild.classList.remove('in');
    this.stageBuild.textContent = '';
    this.state.show = null;
  }
}
