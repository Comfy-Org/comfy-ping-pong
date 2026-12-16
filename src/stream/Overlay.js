/**
 * What's written over the stream's picture (stream/Stream.js): a haiku for where the walker is,
 * and the latest thing that's been built.
 *
 * Everything it shows is read from three static files, written ahead of time and served with the
 * game. Nothing is asked of a model, nothing is typed in by anybody watching, and nothing comes
 * from another site:
 *
 *   /stream/haiku.json     the haiku, by place and by what a build was about (written by hand)
 *   /stream/feed.json      the builds: scripts/stream-feed.mjs makes it from the git log and the galleries
 *   /stream/approved.json  ideas Matt has approved, for an "Up next" line (empty until he does)
 *
 * A file that's missing, empty or malformed just leaves its part of the screen out. All of it is
 * put on the page as text, never as markup.
 */

/** How long a haiku stays (s), the least it stays when the walker's moved on somewhere else, and how long a build stays. */
const HAIKU = 150;
const HAIKU_LEAST = 40;
const BUILD = 45;
/** How often the files are looked at again (s): the feed's rewritten as things are built. */
const REFRESH = 600;
/** The most builds gone round. */
const MOST = 10;

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  parent?.appendChild(e);
  return e;
};

/** Three lines of words. */
const good = (h) => Array.isArray(h) && h.length === 3 && h.every((l) => typeof l === 'string' && l.trim());

export class Overlay {
  /** `brisk`: everything changes many times as often (the checks don't have all day). */
  constructor({ brisk = false } = {}) {
    this.pace = brisk ? 0.05 : 1;
    this.root = el('div', 'stream-over', document.body);
    this.root.setAttribute('aria-live', 'off');
    // A cut to black, for when the walker has to be put somewhere else. (Under the words: they stay.)
    this.black = el('div', 'so-black', this.root);

    // The haiku, bottom left: three lines, and under them where the walker is.
    this.verse = el('figure', 'so-verse', this.root);
    this.lines = [0, 1, 2].map(() => el('p', 'so-line', this.verse));
    this.placeEl = el('figcaption', 'so-place', this.verse);
    this.noteEl = el('p', 'so-note', this.verse);

    // The build, bottom right: before and after, what was done, and when.
    this.build = el('figure', 'so-build', this.root);
    this.build.hidden = true;
    this.prints = el('div', 'so-prints', this.build);
    this.what = el('figcaption', 'so-what', this.build);
    this.when = el('p', 'so-when', this.build);
    this.next = el('p', 'so-next', this.build);
    this.next.hidden = true;

    /** For the checks, and anyone looking from the console. */
    this.state = { haiku: null, place: '', group: '', build: null, builds: 0, upNext: '', haikus: 0 };
    this.pool = null;
    this.entries = [];
    this._bags = new Map();
    this._lastOf = new Map(); // (the last haiku drawn from each list)
    this._group = ''; // (no haiku until it's known where the walker is)
    this._spot = ''; // (the haiku that are only for the spot the walker's at, by their first lines)
    this._ownLeft = 0;
    this._due = false;
    this._haikuAt = -Infinity;
    this._buildAt = -Infinity;
    this._buildI = -1;
    this._turn = 0;
    this._loadedAt = -Infinity;
    this._swapping = false;
  }

  // ------------------------------------------------------------------ the files

  async _json(url) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async _load() {
    const [pool, feed, approved] = await Promise.all([this.pool ?? this._json('/stream/haiku.json'), this._json('/stream/feed.json'), this._json('/stream/approved.json')]);
    if (pool && typeof pool === 'object') this.pool = pool;
    const entries = Array.isArray(feed?.entries) ? feed.entries.filter((e) => e && typeof e.text === 'string' && e.text.trim() && typeof e.image === 'string') : [];
    // (The same builds as before: what's showing carries on.)
    const same = entries.length === this.entries.length && entries.every((e, i) => e.id === this.entries[i].id && e.image === this.entries[i].image);
    if (!same) {
      this.entries = entries.slice(0, MOST);
      this._buildI = -1;
      this._buildAt = -Infinity;
    }
    this.state.builds = this.entries.length;
    if (!this.entries.length) {
      this.build.hidden = true;
      this.state.build = null;
    }
    // Up next: the first idea that's been approved. There are none until Matt approves one.
    const idea = Array.isArray(approved) ? approved.find((a) => a && typeof a.title === 'string' && a.title.trim()) : null;
    this.state.upNext = idea ? idea.title.trim() : '';
    this.next.hidden = !idea;
    this.next.textContent = idea ? `Up next: ${idea.title.trim()}` : '';
  }

  // ------------------------------------------------------------------ what's asked of it

  /** Where the walker is: the name that's shown, and which of the haiku's places it counts as. */
  setPlace(name, group) {
    name = name.replace(/\s*·\s*/g, ', '); // (the street's own names: "Pier 7 · Fishing Pier")
    if (name && name !== this.state.place) {
      this.state.place = name;
      this.placeEl.textContent = name;
    }
    if (group) this._group = group;
  }

  /** A line under the haiku for something that's taking a moment ('' takes it away). */
  note(text = '') {
    if (this.noteEl.textContent !== text) this.noteEl.textContent = text;
  }

  /** To black, or back from it. Resolves when it's there. */
  fade(on) {
    this.black.classList.toggle('on', on);
    return new Promise((done) => setTimeout(done, 520));
  }

  /** Per frame. (It keeps its own time: nothing here needs the game.) */
  update() {
    const now = performance.now() / 1000;
    if (now - this._loadedAt > REFRESH) {
      this._loadedAt = now;
      this._load().then(() => this._tick(performance.now() / 1000));
    }
    this._tick(now);
  }

  _tick(now) {
    // The haiku: every few minutes, or sooner once the walker's somewhere new.
    if (this.pool && this._group) {
      // The haiku that are only for this spot ("Pier Seven at dawn"): one of them is due as the walker gets there.
      const spot = this._own().map((h) => h[0]).join('|');
      if (spot !== this._spot) {
        this._spot = spot;
        this._ownLeft = spot ? spot.split('|').length : 0;
        this._due = !!spot;
      }
      const shown = this.state.haiku;
      const moved = shown && !shown.theme && (this.state.group !== this._group || !this._fits(shown.lines));
      const age = now - this._haikuAt;
      if (age > HAIKU * this.pace || ((moved || this._due) && age > HAIKU_LEAST * this.pace)) this._nextHaiku(now);
    }
    // The build: round the recent ones, slowly.
    if (this.entries.length && !this._swapping && now - this._buildAt > BUILD * this.pace) this._showBuild((this._buildI + 1) % this.entries.length, now);
  }

  // ------------------------------------------------------------------ haiku

  /** The next from a list, none twice until all have been. */
  _draw(name, list) {
    let bag = this._bags.get(name);
    if (!bag?.length) {
      bag = list.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // (Not the last one from this list straight after itself, whatever's been shown between.)
      if (bag.length > 1 && list[bag[bag.length - 1]]?.join('|') === this._lastOf.get(name)) bag.unshift(bag.pop());
      this._bags.set(name, bag);
    }
    const next = list[bag.pop()];
    this._lastOf.set(name, next?.join('|'));
    return next;
  }

  /** The places a haiku is only for (haiku.json's "where", by its first line): null if it's for anywhere in its group. */
  _only(h) {
    const where = this.pool?.where?.[h[0]];
    const names = Array.isArray(where) ? where.filter((n) => typeof n === 'string' && n) : [];
    return names.length ? names : null;
  }

  /** Whether a haiku belongs where the walker is now. */
  _fits(h) {
    const names = this._only(h);
    return !names || names.some((n) => this.state.place.includes(n));
  }

  /** The haiku that are only for the spot the walker's at. */
  _own() {
    const list = this.pool?.places?.[this._group];
    return Array.isArray(list) ? list.filter((h) => good(h) && this._only(h) && this._fits(h)) : [];
  }

  _nextHaiku(now) {
    const of = (set, name) => (Array.isArray(set?.[name]) ? set[name].filter(good) : []);
    const due = this._due; // (the walker's just come to somewhere with haiku of its own: one of those, whoever's turn it is)
    this._due = false;
    if (!due) this._turn++;
    let lines = null;
    let theme = '';
    // Every third one is about what's just been built, where there's one for it (and the build it's about is shown with it).
    if (!due && this._turn % 3 === 0 && this.entries.length) {
      const order = this.entries.map((_, i) => (this._buildI + 1 + i) % this.entries.length);
      for (const i of order) {
        const t = (this.entries[i].themes ?? []).find((name) => of(this.pool.themes, name).length);
        if (!t) continue;
        theme = t;
        lines = this._draw(`theme:${t}`, of(this.pool.themes, t));
        if (i !== this._buildI && !this._swapping) this._showBuild(i, now);
        break;
      }
    }
    const own = lines ? [] : this._own();
    if (own.length && this._ownLeft > 0) {
      // This spot's own, before the ones for anywhere round here.
      this._ownLeft--;
      lines = this._draw(`spot:${own.map((h) => h[0]).join('|')}`, own);
    } else if (!lines) {
      const anywhere = (name) => of(this.pool.places, name).filter((h) => !this._only(h));
      const list = anywhere(this._group);
      const any = list.length ? list : Object.keys(this.pool.places ?? {}).flatMap(anywhere);
      if (!any.length) return void (this._haikuAt = now);
      lines = this._draw(`place:${list.length ? this._group : '*'}`, any);
    }
    this._haikuAt = now;
    this.state.haiku = { lines: [...lines], theme };
    this.state.group = this._group;
    this.state.haikus++;
    // Out, the words changed while it's gone, and in a line at a time.
    this.verse.classList.remove('in');
    clearTimeout(this._verseTimer);
    this._verseTimer = setTimeout(() => {
      lines.forEach((text, i) => (this.lines[i].textContent = text));
      this.verse.classList.toggle('built', !!theme);
      void this.verse.offsetWidth;
      this.verse.classList.add('in');
    }, this.verse.classList.contains('shown') ? 900 : 0);
    this.verse.classList.add('shown');
  }

  // ------------------------------------------------------------------ builds

  async _showBuild(i, now) {
    const e = this.entries[i];
    if (!e) return;
    this._swapping = true;
    this._buildAt = now;
    const src = `/stream/${e.image.replace(/^\/+/, '')}`;
    // (The picture's in hand before anything changes: a build whose picture won't load is passed over.)
    const ok = await new Promise((done) => {
      const img = new Image();
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = src;
    });
    if (this.entries[i] !== e) return void (this._swapping = false); // (the feed changed meanwhile)
    if (!ok) {
      this.entries.splice(i, 1);
      this.state.builds = this.entries.length;
      this._buildI = Math.min(this._buildI, this.entries.length - 1);
      this._buildAt = -Infinity;
      if (!this.entries.length) this.build.hidden = true;
      return void (this._swapping = false);
    }
    const first = this.build.hidden;
    this.build.classList.remove('in');
    await new Promise((done) => setTimeout(done, first ? 0 : 700));
    this._buildI = i;
    this.prints.textContent = '';
    const [W, H] = Array.isArray(e.size) ? e.size : [0, 0];
    const crop = (r) => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && W > 0 && H > 0 && r[2] > 8 && r[3] > 8;
    if (crop(e.before) && crop(e.after)) {
      // The gallery's side-by-side, cut into its two pictures.
      for (const [name, r] of [['before', e.before], ['after', e.after]]) {
        const print = el('div', `so-print ${name}`, this.prints);
        const [x, y, w, h] = r;
        const pic = el('i', '', print);
        pic.style.aspectRatio = `${w} / ${h}`;
        pic.style.backgroundImage = `url("${src}")`;
        pic.style.backgroundSize = `${(W / w) * 100}% ${(H / h) * 100}%`;
        pic.style.backgroundPosition = `${W > w ? (x / (W - w)) * 100 : 0}% ${H > h ? (y / (H - h)) * 100 : 0}%`;
        el('b', '', print).textContent = name;
      }
    } else {
      const print = el('div', 'so-print whole', this.prints);
      const pic = el('img', '', print);
      pic.alt = '';
      pic.src = src;
    }
    this.what.textContent = e.text.trim();
    this.when.textContent = when(e.time, i === 0);
    this.build.hidden = false;
    void this.build.offsetWidth;
    this.build.classList.add('in');
    this.state.build = { index: i, id: e.id ?? '', text: e.text.trim(), when: this.when.textContent, pair: crop(e.before) && crop(e.after) };
    this._swapping = false;
  }
}

/** "Latest build, Wed 16 Dec at 2:25 am": when something was built, said the way you'd say it. */
function when(time, latest) {
  const d = new Date(time);
  if (!time || Number.isNaN(d.getTime())) return latest ? 'Latest build' : '';
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  const at = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(/\s+/g, ' ');
  return `${latest ? 'Latest build,' : 'Built'} ${day} at ${at}`;
}
