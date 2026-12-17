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
 *
 * While the chat service is running (server/chat/, scripts/stream-chat.mjs) the panel has more to
 * say, a card at a time: what's recently changed, the ideas chat has had with the most behind
 * them, what chat last picked, and how to suggest something. When a vote is open its card has
 * the panel until it's over: the three ideas and the count for each, as it stands. All of that
 * is read from two more files the service writes, /stream/ideas.json and /stream/vote.json, which
 * hold titles and counts and nobody's name. With no service writing them (they're missing, or
 * they've stopped changing) none of it shows, and the panel is as it was.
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

/**
 * The chat's cards. How often its files are read while the service is running, and while it
 * isn't (s); how long they may go unchanged before it's taken to have stopped; how long each card
 * is up; how many ideas the board lists.
 */
const CHAT = { poll: 2, look: 10, gone: 20 };
const CARDS = ['changed', 'feed', 'board', 'now', 'how'];
const CARD = { changed: BUILD, feed: 24, board: 20, now: 12, how: 14 };
const TOP = 6;
/**
 * "Ideas coming in": how many lines it lists, how many may come in at a reading of the files
 * once it's full, and how many of the counts that went up are marked for a moment. (One, and
 * two: however fast chat goes, a line slides in every couple of seconds at most, and the rest of
 * what happens is counts going up where they are.)
 */
const FEED = { most: 8, each: 1, marked: 2 };
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const figure = (n) => Math.max(0, Math.round(n) || 0).toLocaleString('en-US');
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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
    // A card at a time. "Recently changed" is the one that's always there.
    const changed = el('div', 'so-card so-changed on', this.side);
    el('h2', 'so-title', changed).textContent = TITLE;
    this.sideBuild = el('div', 'so-build', changed);
    this.next = el('p', 'so-next', changed);
    this.next.hidden = true;
    this.cards = { changed };
    for (const name of ['vote', 'feed', 'board', 'now', 'how']) this.cards[name] = el('div', `so-card so-${name}`, this.side);
    this._howTo();
    this._feedCard();
    // Over the walk, when it's Matt walking (Stream.js: host mode).
    this.tag = el('p', 'so-host', this.root);
    this.tag.textContent = 'Host driving';
    this.tag.hidden = true;

    // Over it.
    this.stage = el('section', 'so-show', this.root);
    this.stage.hidden = true;
    el('h2', 'so-title', this.stage).textContent = TITLE;
    this.stageBuild = el('div', 'so-build', this.stage);

    /** For the checks, and anyone looking from the console. `build`: what's in the panel. `show`: what has the whole screen, while something has. */
    this.state = { build: null, builds: 0, side: false, upNext: '', show: null, shows: 0, loads: 0, banner: STREAM_BANNER_TEXT, card: 'changed', chat: { live: false, ideas: 0, round: null }, host: false };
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
    /** The chat service's files, as last read. `changed`: when they were last seen to have changed (what "running" is judged by). */
    this.chat = { ideas: null, vote: null, stamp: undefined, changed: -Infinity, at: -Infinity, read: 0, live: false, busy: false };
    this._cardAt = performance.now() / 1000;
    this._pinned = '';
    this._drawn = {};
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
    this._chat(now);
    this._turn(now);
    // The panel: round the recent builds, slowly. (With the chat's cards going round too, the next build is put up as its card comes round.)
    if (this.entries.length && !this._swapping && this.state.card === 'changed' && now - this._buildAt > BUILD * this.pace) this._showBuild((this._buildI + 1) % this.entries.length, now);
  }

  // ------------------------------------------------------------------ chat: ideas and votes

  /** Is a vote open? (Stream.js doesn't give the whole screen to anything else while one is.) */
  get voting() {
    return this.chat.live && this.chat.vote?.state === 'open';
  }

  /** Holds the panel on one card ('changed', 'vote', 'feed', 'board', 'now', 'how'), or lets it go round again (''). For the checks, and for looking. */
  pin(card = '') {
    this._pinned = this.cards[card] ? card : '';
    this._cardAt = -Infinity;
  }

  /** It's Matt walking, or it isn't: a small tag over the walk says so. (No name.) */
  hosting(on) {
    this.state.host = !!on;
    this.tag.hidden = !on;
  }

  /**
   * Reads the chat service's files again when it's time. They're taken for live while they keep
   * changing: the service writes them every few seconds, so files that sit unchanged are from one
   * that's stopped, and nothing of them is shown.
   */
  async _chat(now) {
    const c = this.chat;
    const quick = this.brisk ? 0.15 : 1;
    if (c.busy || now - c.at < (c.live || c.stamp ? CHAT.poll : CHAT.look) * quick) {
      if (c.live && now - c.changed > CHAT.gone * quick) this._chatLive(false);
      return;
    }
    c.busy = true;
    c.at = now;
    try {
      const ideas = await this._json('/stream/ideas.json');
      if (ideas === LATER) return;
      const stamp = typeof ideas?.updated === 'string' && Array.isArray(ideas.ideas) ? ideas.updated : '';
      if (stamp !== c.stamp) {
        // (The first sight of a file says nothing: it may have been lying there since yesterday.)
        if (c.stamp !== undefined && stamp) c.changed = performance.now() / 1000;
        c.stamp = stamp;
      }
      const live = !!stamp && performance.now() / 1000 - c.changed < CHAT.gone * quick;
      if (!live) return void this._chatLive(false);
      const vote = await this._json('/stream/vote.json');
      if (vote === LATER) return;
      c.read = performance.now() / 1000;
      c.ideas = ideas;
      // A round, with nothing in it that shouldn't be on the screen.
      const r = vote?.round;
      const options = (Array.isArray(r?.options) ? r.options : []).filter((o) => o && Number.isFinite(o.n) && typeof o.title === 'string').slice(0, 3);
      c.vote =
        r && options.length
          ? {
              id: r.id,
              state: r.state === 'open' ? 'open' : 'closed',
              // (How long is left is reckoned from the service's own clock, not this screen's.)
              left: (Date.parse(r.ends) - Date.parse(vote.updated)) / 1000,
              options: options.map((o) => ({ n: o.n, title: this._title(o.title) || `Idea ${o.n}`, votes: Math.max(0, Math.round(o.votes) || 0) })),
              winner: Number.isFinite(r.winner) ? r.winner : null,
              outcome: typeof r.outcome === 'string' ? r.outcome : '',
            }
          : null;
      this._chatLive(true);
      this._chatDraw();
    } finally {
      c.busy = false;
    }
  }

  /** A title from the chat service as it may be shown: no address, nothing of upstairs, not too long. '' if it can't be. */
  _title(text) {
    const t = discreet(String(text ?? '').trim()).slice(0, 90);
    return t && showable({ text: t }) ? t : '';
  }

  _chatLive(on) {
    const c = this.chat;
    if (c.live === on) return;
    c.live = on;
    if (!on) {
      c.vote = c.ideas = null;
      this._feedClear();
    }
    this.state.chat = { live: on, ideas: 0, round: null };
    this._cardAt = -Infinity;
    // (With chat going there's a panel even if there are no builds to show in it.)
    this._beside(on || !!this.state.build);
  }

  /** The words of a card, set where they've changed. */
  _set(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  /** "How to suggest": it says the same thing every time. */
  _howTo() {
    const card = this.cards.how;
    el('h2', 'so-head', card).textContent = 'Suggest something';
    const steps = el('ol', 'so-steps', card);
    for (const [lead, rest] of [
      ['Type an idea in chat.', 'Something small for the street: a bench by the Ferry Building, gulls on Pier 7.'],
      ['The top three go to a vote.', 'Type !1, !2 or !3. One vote each.'],
      ['The winner gets built.', 'Then it turns up here, in "Recently changed".'],
    ]) {
      const li = el('li', '', steps);
      el('b', '', li).textContent = lead;
      el('span', '', li).textContent = ` ${rest}`;
    }
    el('p', 'so-foot', card).textContent = 'Keep it on the waterfront, from the Ferry Building to Pier 39. No names, logos or writing.';
  }

  // "Ideas coming in": what chat's suggesting, as the service has put it into its own fixed words.

  _feedCard() {
    const card = this.cards.feed;
    el('h2', 'so-head', card).textContent = 'Ideas coming in';
    const stats = el('dl', 'so-stats', card);
    this.figures = {};
    for (const [name, label] of [
      ['ideas', 'ideas this round'],
      ['distinct', 'distinct'],
      ['filtered', 'filtered out'],
    ]) {
      const cell = el('div', '', stats);
      this.figures[name] = el('dd', '', cell);
      this.figures[name].textContent = '0';
      el('dt', '', cell).textContent = label;
    }
    // (The lines are one sheet that slides down behind a window when a new one comes in on top: nothing else moves.)
    this.feedList = el('ol', 'so-rows', el('div', 'so-lines', card));
    this.feedFoot = el('p', 'so-foot', card);
    /** The lines that are up, the top one first: [{ id, summary, count, node, text, times }]. And how many each idea had when it was last up. */
    this.rows = [];
    this._was = new Map();
  }

  _feedClear() {
    for (const row of this.rows ?? []) row.node.remove();
    this.rows = [];
    this._was?.clear();
  }

  /** A line of the feed as it may be shown: the service's fixed words, with no address in them, no long number, nothing of upstairs. '' if it can't be. */
  _line(text) {
    const t = this._title(String(text ?? '').slice(0, 64));
    return t && !/\d{3,}/.test(t) ? t : '';
  }

  /**
   * The feed, from what was last read. A line that's up has its count changed where it is; an idea
   * that isn't up (new, or back with more behind it) slides in at the top, and the bottom line goes.
   */
  _feedDraw(file) {
    const lines = [];
    const ids = new Set();
    for (const i of Array.isArray(file?.feed) ? file.feed : []) {
      const id = typeof i?.id === 'string' ? i.id.slice(0, 24) : '';
      const summary = this._line(i?.summary);
      if (!id || !summary || ids.has(id)) continue;
      ids.add(id);
      lines.push({ id, summary, count: Math.max(1, Math.round(i.count) || 1) });
    }
    const rose = [];
    for (const row of this.rows) {
      const line = lines.find((l) => l.id === row.id);
      if (!line) continue;
      if (line.summary !== row.summary) row.text.textContent = row.summary = line.summary;
      if (line.count === row.count) continue;
      if (line.count > row.count) rose.push([line.count - row.count, row]);
      this._feedCount(row, line.count);
    }
    // (The ones that rose most are marked for a moment: all of them, in a busy chat, would be all of them all the time.)
    for (const [, row] of rose.sort((x, y) => y[0] - x[0]).slice(0, FEED.marked)) this._feedMark(row);
    // What isn't up. The never seen come in the order they came, so the latest ends on top; with none of those, whatever's gained most since it was last up.
    const up = new Set(this.rows.map((r) => r.id));
    const waiting = lines.filter((l) => !up.has(l.id) && l.count > (this._was.get(l.id) ?? 0));
    const fresh = waiting.filter((l) => !this._was.has(l.id)).reverse();
    const back = waiting.filter((l) => this._was.has(l.id)).sort((x, y) => y.count - this._was.get(y.id) - (x.count - this._was.get(x.id)));
    const first = !this.rows.length;
    const room = Math.max(0, FEED.most - this.rows.length);
    const take = (first ? fresh.slice(-FEED.most) : [...fresh, ...back].slice(0, Math.max(FEED.each, Math.min(room, 3))));
    for (const line of take) this._feedIn(line, !first);
    while (this.rows.length > FEED.most) {
      const row = this.rows.pop();
      this._was.set(row.id, row.count);
      row.node.classList.add('out');
      setTimeout(() => row.node.remove(), 350);
    }
    if (this._was.size > 400) this._was = new Map([...this._was].slice(-200));

    const r = file?.counts?.round;
    const stats = { ideas: r?.ideas ?? file?.counts?.suggestions, distinct: r?.distinct ?? file?.counts?.ideas, filtered: r?.filtered ?? file?.counts?.filtered };
    for (const name of Object.keys(this.figures)) this._set(this.figures[name], figure(stats[name]));
    return { rows: this.rows.map((row) => ({ summary: row.summary, count: row.count, marked: row.marked ?? 0 })), stats: Object.fromEntries(Object.keys(this.figures).map((k) => [k, Math.max(0, Math.round(stats[k]) || 0)])) };
  }

  _feedIn(line, slide) {
    const node = document.createElement('li');
    const text = el('span', 'so-line', node);
    text.textContent = line.summary;
    const times = el('b', 'so-times', node);
    const row = { ...line, node, text, times, count: 0 };
    this._feedCount(row, line.count);
    this.feedList.prepend(node);
    this.rows.unshift(row);
    if (!slide || calm() || !node.animate) return;
    // The sheet starts a line's height up and slides down to where it belongs; the new line comes into sight as it does.
    const h = node.offsetHeight;
    this.feedList.animate([{ transform: `translateY(${-h}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });
    node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
  }

  /** "×14": how many are behind a line, said once there's more than one. */
  _feedCount(row, n) {
    row.count = n;
    const text = n > 1 ? `×${figure(n)}` : '';
    if (row.times.textContent !== text) row.times.textContent = text;
  }

  /** A count that's just gone up, marked for a moment. */
  _feedMark(row) {
    row.marked = (row.marked ?? 0) + 1;
    if (calm() || !row.times.animate) return;
    row.mark?.cancel();
    row.mark = row.times.animate([{ color: '#ffd21f', transform: 'scale(1.2)' }, { color: '#c3d0cb', transform: 'none' }], { duration: 700, easing: 'ease-out' });
  }

  /** The chat's cards, drawn from what was last read. (Only what's changed is touched.) */
  _chatDraw() {
    const c = this.chat;
    const ideas = (c.ideas?.ideas ?? [])
      .map((i) => ({ title: this._title(i?.title), points: Math.max(0, Math.round(i?.points) || 0) }))
      .filter((i) => i.title)
      .slice(0, TOP);
    const total = Number.isFinite(c.ideas?.counts?.ideas) ? Math.max(ideas.length, c.ideas.counts.ideas) : ideas.length;

    // The board.
    let key = JSON.stringify(ideas);
    if (key !== this._drawn.board) {
      this._drawn.board = key;
      const card = this.cards.board;
      card.textContent = '';
      el('h2', 'so-head', card).textContent = "Chat's ideas";
      el('p', 'so-sub', card).textContent = 'One point for everyone behind an idea';
      const list = el('ol', 'so-ideas', card);
      for (const [n, idea] of ideas.entries()) {
        const li = el('li', '', list);
        el('b', 'so-n', li).textContent = String(n + 1);
        el('span', 'so-idea', li).textContent = idea.title;
        el('span', 'so-pts', li).textContent = String(idea.points);
      }
      this.boardFoot = el('p', 'so-foot', card);
    }

    // The vote.
    const v = c.vote;
    key = JSON.stringify(v && { ...v, left: 0 });
    if (key !== this._drawn.vote) {
      this._drawn.vote = key;
      const card = this.cards.vote;
      card.textContent = '';
      if (v) {
        const open = v.state === 'open';
        const sum = v.options.reduce((a, o) => a + o.votes, 0);
        const most = Math.max(1, ...v.options.map((o) => o.votes));
        const won = v.options.find((o) => o.n === v.winner);
        el('h2', 'so-head', card).textContent = open ? 'Vote: what gets built next?' : won ? 'Chat picked' : 'No votes this time';
        el('p', 'so-sub', card).textContent = open ? `Type ${v.options.map((o) => `!${o.n}`).join(', ').replace(/, ([^,]*)$/, ' or $1')} in chat` : won ? `${count(won.votes, 'vote')} of ${sum}` : 'The same ideas will be back';
        const list = el('ol', 'so-opts', card);
        for (const o of v.options) {
          const li = el('li', open ? (o.votes === most && sum ? 'lead' : '') : o === won ? 'lead won' : 'lost', list);
          el('b', 'so-n', li).textContent = `!${o.n}`;
          el('span', 'so-idea', li).textContent = o.title;
          el('span', 'so-pts', li).textContent = String(o.votes);
          el('i', '', el('span', 'so-bar', li)).style.width = `${((o.votes / most) * 100).toFixed(1)}%`;
        }
        this.voteFoot = el('p', 'so-foot', card);
      }
    }

    // What chat last picked.
    const p = c.ideas?.picked;
    const before = (Array.isArray(c.ideas?.built) ? c.ideas.built : []).map((b) => this._title(b?.title)).filter((t) => t && t !== this._title(p?.title)).slice(-3).reverse();
    const picked = p && this._title(p.title) ? { title: this._title(p.title), held: p.state !== 'queued', votes: Math.round(p.votes) || 0, total: Math.round(p.total) || 0, before } : null;
    key = JSON.stringify(picked);
    if (key !== this._drawn.now) {
      this._drawn.now = key;
      const card = this.cards.now;
      card.textContent = '';
      if (picked) {
        // (It's a brief in a queue, not yet a build under way: the card says so.)
        el('h2', 'so-head', card).textContent = picked.held ? 'Chat picked' : 'Building next';
        el('p', 'so-pick', card).textContent = picked.title;
        el('p', 'so-sub', card).textContent = `Chat's pick, with ${count(picked.votes, 'vote')} of ${picked.total}`;
        el('p', 'so-status', card).textContent = picked.held ? "Waiting for the host's OK" : 'Queued for the builder';
        if (before.length) {
          el('p', 'so-sub so-earlier', card).textContent = 'Picked before';
          const list = el('ul', 'so-before', card);
          for (const t of before) el('li', '', list).textContent = t;
        }
      }
    }
    const feed = this._feedDraw(c.ideas);
    this._has = { changed: this.entries.length > 0, feed: feed.rows.length > 0, board: ideas.length > 0, now: !!picked, how: true, vote: !!v };
    this.state.chat = { live: true, ideas: total, shown: ideas.length, feed, round: v ? { id: v.id, open: v.state === 'open', options: v.options, total: v.options.reduce((a, o) => a + o.votes, 0), winner: v.winner, outcome: v.outcome } : null, picked: picked?.title ?? '' };
    this._feet(performance.now() / 1000);
  }

  /** Which card the panel's on: the vote while there's one, and round the rest otherwise. And the lines that count down. */
  _turn(now) {
    const c = this.chat;
    let want = 'changed';
    if (this._pinned) want = this._pinned;
    else if (c.live) {
      const has = this._has ?? {};
      if (c.vote) want = 'vote';
      else {
        want = this.state.card;
        // (However brisk, a card's up long enough to come in and be read.)
        if (!has[want] || want === 'vote' || now - this._cardAt > Math.max(2.5, CARD[want] * this.pace)) {
          const from = CARDS.indexOf(want);
          for (let k = 1; k <= CARDS.length; k++) {
            const next = CARDS[(from + k + CARDS.length) % CARDS.length];
            if (has[next]) {
              want = next;
              break;
            }
          }
        }
      }
    }
    if (want !== this.state.card) {
      const was = this.state.card;
      for (const [name, card] of Object.entries(this.cards)) card.classList.toggle('on', name === want);
      this.state.card = want;
      this._cardAt = now;
      // "Recently changed" comes back with the next build in it; it's put there once the card's out of sight.
      if (was === 'changed' && this.entries.length > 1) setTimeout(() => this.state.card !== 'changed' && !this._swapping && this._showBuild((this._buildI + 1) % this.entries.length, performance.now() / 1000), 700);
      if (want === 'changed') this._buildAt = now;
    }
    this._feet(now);
  }

  /** The lines at the foot of the vote and the board, which count down. */
  _feet(now) {
    const c = this.chat;
    if (!c.live) return;
    const since = now - c.read;
    if (c.vote && this.voteFoot) {
      const sum = c.vote.options.reduce((a, o) => a + o.votes, 0);
      const outcome = { building: 'Queued for the builder', review: "Waiting for the host's OK", none: 'Next vote soon' }[c.vote.outcome] ?? 'Counting';
      this._set(this.voteFoot, c.vote.state === 'open' ? `${count(sum, 'vote')} so far. ${clock(c.vote.left - since)} left` : outcome);
    }
    if (this.boardFoot) {
      const next = Date.parse(c.ideas?.round?.next) - Date.parse(c.ideas?.updated);
      const n = this.state.chat.ideas;
      this._set(this.boardFoot, `${count(n, 'idea')} so far${Number.isFinite(next) ? `. Next vote in ${clock(Math.max(0, next / 1000 - since))}` : ''}`);
    }
    if (this.feedFoot) {
      const next = Date.parse(c.ideas?.round?.next) - Date.parse(c.ideas?.updated);
      this._set(this.feedFoot, `The top three go to a vote${Number.isFinite(next) ? `. Next in ${clock(Math.max(0, next / 1000 - since))}` : ''}`);
    }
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
    this._beside(this.chat.live);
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
    this._cancelled = false;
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
        if (this._cancelled) break;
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

  /** Back to the walk now, and what was still to be shown isn't. */
  cancel() {
    this._cancelled = true;
    return this.hide();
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
