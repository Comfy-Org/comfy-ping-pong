/**
 * What the stream shows of what's been built (stream/Stream.js does the walking; this is the rest
 * of the screen): each recent build as a before and an after, with the date of each.
 *
 *   beside the walk   a panel down the right-hand third of the screen: one build at a time, the
 *                     before above the after, with words big enough to read on a phone
 *   over the walk     every few minutes "Recently changed" has the whole screen for half a minute:
 *                     a few builds one after another, before on the left and after on the right
 *                     (Stream.js says when: `show()`)
 *   along its top     a slim strip: on the left "Building next", what's queued to be built (what
 *                     chat picked, then the passes to come along the waterfront: stream/Queue.js,
 *                     which checks every line of it twice); and at its right-hand end the vote's clock,
 *                     "NEXT VOTE 42:18", or "VOTE CLOSING 0:20 · !1 !2 !3" while one's open. The
 *                     strip and the map in the corner (stream/Minimap.js) are put away while
 *                     "Recently changed" has the screen; the clock stays, whatever else is up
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
 * say, a card at a time: what's recently changed, the ideas chat is having (or, with none yet, that
 * it's waiting for one), the ones with the most behind them, and how to suggest something. A vote
 * has its own card: the ideas (three, or two if that's all there were) and the count for each, as
 * it stands. A short vote has the panel until it's over; a long one (an hour) takes turns with the
 * other cards until its last few minutes, and from then until its result has been up it's pinned:
 * nothing else has a turn, and nothing takes the whole screen. How long is left, there and in the
 * strip, is counted down steadily, and never steps back up between one reading of the service's
 * files and the next. All of that is read from two more files the service writes, /stream/ideas.json and
 * /stream/vote.json, which hold titles and counts and nobody's name. With no service writing them
 * (they're missing, or they've stopped changing) none of it shows.
 *
 * Chat can also make the avatar dance, by typing "!dance" (stream/Emotes.js; the service says when,
 * in ideas.json: `action`). Stream.js has the walker do it; what's here is the line over the walk
 * that says chat did ("CHAT TRIGGERED !dance"), and a line that comes and goes at the top of the
 * cards when the service has taken note of something (`acks`): an idea's in the running for the
 * next vote, somebody's asked for what's built already ("Already built. Type !dance in chat!"),
 * something chat picked is live. The stream never answers in chat: it answers here. And while it
 * waits for ideas the panel suggests some, three at a time from a bank of them (stream/Prompts.js),
 * the next three every half a minute or so.
 *
 * Above the cards and below them the panel has two things that are always there, and a third when
 * the host has something to say. They're set in /stream/sidebar.json (stream/Sidebar.js), which is
 * read again every few seconds, so it can be edited while the stream is live:
 *
 *   at the top    "Building now": what's being built right now, as the settings have it (kept
 *                 up to date from the builder: scripts/stream-building-status.mjs). Always that:
 *                 what chat picked doesn't take its place. A pick that's queued is first in
 *                 "Building next", along the top of the walk
 *   under it      a notice from the host, while there is one
 *   at the foot   how to support the stream: a QR code (made here: stream/Qr.js), and how much of
 *                 the month's goal has come in
 */
import { dataFlowMeter } from '../cities/shared/DataFlowMeter.js';
import { SidebarLayout } from './SidebarLayout.js';
import { originalLabel } from './AgentLabel.js';
import { discreet, showable } from './Discreet.js';
import { qr, qrPath, QUIET } from './Qr.js';
import { SIDEBAR_URL, SIDEBAR_DEFAULTS, BUILD_STATES, readSidebar, raisedOf } from './Sidebar.js';
import { upNext, BUILDING_NEXT, FROM_CHAT } from './Queue.js';
import { EMOTES, EMOTE, ACK, builtAs, readAction, readCommands, readAcks } from './Emotes.js';
import { PROMPTS, pool, trio } from './Prompts.js';
import { CITY_STREAM, streamFile } from './CityStream.js';
import { countSceneObjects } from './sceneCount.js';

/**
 * The strip along the top of the walk. What's up next in it is as many of the queue's lines as fit
 * whole beside the vote's clock, the first first; the rest aren't shown until they're nearer the
 * front. Nothing in it scrolls or takes turns: it changes when the queue does, with a fade this
 * long (s). `least`: how much smaller its words may be set to fit one long line (1.84 hundredths
 * of the frame, by the stylesheet: this keeps them over 1.7).
 */
const STRIP = { fade: 0.5, least: 0.93 };
/** What the vote's clock says before the time: with no vote open, and with one. */
export const PILL = { next: 'NEXT VOTE', vote: 'VOTE CLOSING' };

const TITLE = 'Recently changed';
/** How long a build stays in the panel (s), and how often the files are looked at again. */
const BUILD = 10;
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
// (How to suggest isn't a card of its own any more: it's the line under the cards, always there: _cta.)
const CARDS = ['changed', 'stats', 'feed', 'board'];
const CARD = { changed: 30, stats: 12, feed: 12, board: 12, how: 12, vote: 24 };
/** Without chat's cards, the panel still goes round "Recently changed" and the world stats. */
const CALM_CARDS = ['changed', 'stats'];
/** How often the world stats are read again, and the live scene counted again (s). */
const STATS = { poll: 60, scene: CITY_STREAM.smooth ? 60 : 5 };
const TOP = 6;
/**
 * A vote with no longer than this to go (s) is pinned: it has the panel to itself until it's
 * closed and its result has been up, and nothing takes the whole screen from it. One with longer
 * (an hour's round, for most of it) takes turns with the other cards instead.
 */
export const HOLD = 300;
/** How often the panel's settings are read again (s). */
const SIDEBAR = { poll: 6 };
/** The pictures in the panel: no taller than this, and no shorter (hundredths of the frame). What there's room for is in between (_room). */
const PRINT = { most: 15.7, least: 3 };
/** How big the QR code is, about (hundredths of the frame): its squares are a whole number of pixels each, so it's a little under. */
const CODE = 9.7;
/**
 * "Ideas coming in": how many lines it lists, how many may come in at a reading of the files
 * once it's full, and how many of the counts that went up are marked for a moment. (One, and
 * two: however fast chat goes, a line slides in every couple of seconds at most, and the rest of
 * what happens is counts going up where they are.)
 */
const FEED = { most: 8, each: 1, marked: 2 };
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const figure = (n) => Math.max(0, Math.round(n) || 0).toLocaleString('en-US');
/** How long is left: "0:42", "59:07"; from an hour up, "1h 59m". */
export const clock = (s) => {
  const t = Math.max(0, s) || 0;
  if (t >= 3600) return `${Math.floor(t / 3600)}h ${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}m`;
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
};
/** "7:42 pm". '' if it isn't a time. */
const hour = (time) => {
  const d = new Date(time);
  return !time || Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(/\s+/g, ' ');
};
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  parent?.appendChild(e);
  return e;
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
// The previous profile keeps its onload timing until the next launch.
async function fetched(entry) {
  const img = new Image();
  if (!CITY_STREAM.smooth) return new Promise(done => {
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = source(entry);
  });
  img.decoding = 'async';
  img.src = source(entry);
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}
const source = (e) => `${CITY_STREAM.dir}${e.image.replace(/^\/+/, '')}`;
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
   * `act(action)`: called when chat's made the avatar do something ({ id, cmd, cooldown }: stream/Emotes.js), for the walker to do it.
   */
  constructor({ brisk = false, layout = null, act = null } = {}) {
    this.brisk = brisk;
    this.pace = brisk ? 0.05 : 1;
    this.layout = layout;
    this.act = act;
    this.root = el('div', 'stream-over', document.body);
    this.root.setAttribute('aria-live', 'off');
    // A cut to black over the walk, for when the walker has to be put somewhere else.
    this.black = el('div', 'so-black', this.root);

    // Along the top of it: what's building next.
    this.banner = el('header', 'so-banner', this.root);
    const line = el('p', 'so-queue', this.banner);
    el('b', 'so-queue-tag', line).textContent = BUILDING_NEXT;
    this.queueList = el('span', 'so-queue-list', line);
    const resize = () => {
      this._fit();
      if (this.panel) this.panel.resize();
      else this._room();
    };
    window.addEventListener('resize', resize);
    document.fonts?.ready.then(resize);

    // Beside the walk.
    this.side = el('aside', 'so-side', this.root);
    this.side.hidden = true;
    // At its top: what's being built now.
    this.top = el('section', 'so-top', this.side);
    this.topTag = el('p', 'so-tag', this.top);
    this.topWhat = el('p', 'so-doing', this.top);
    this.topNote = el('p', 'so-note', this.top);
    // Under that, a line from the host, when there is one.
    this.notice = el('p', 'so-notice', this.side);
    this.notice.hidden = true;
    // Then a card at a time. "Recently changed" is the one that's always there.
    this.deck = el('div', 'so-deck', this.side);
    const changed = el('div', 'so-card so-changed on', this.deck);
    el('h2', 'so-title', changed).textContent = TITLE;
    this.sideBuild = el('div', 'so-build', changed);
    this.next = el('p', 'so-next', changed);
    this.next.hidden = true;
    this.cards = { changed };
    for (const name of ['vote', 'feed', 'board', 'how', 'stats']) this.cards[name] = el('div', `so-card so-${name === 'stats' ? 'worldstats' : name}`, this.deck);
    this._statsCard();
    this._howTo();
    this._feedCard();
    // Over the top of whichever card is up, for a few seconds: what the chat service has just taken note of.
    this.ack = el('p', 'so-ack', this.deck);
    this.ack.hidden = true;
    this.ackTag = el('b', '', this.ack);
    this.ack.append(' ');
    this.ackText = el('span', '', this.ack);
    // Under the cards, always there while chat's going: how to join in.
    this.cta = el('p', 'so-cta', this.side);
    this.cta.hidden = true;
    el('b', '', this.cta).textContent = 'Drop ideas in chat';
    this.ctaRest = el('span', '', this.cta);
    this.ctaRest.textContent = ' · vote with !1 !2 !3';
    // Reserve a fixed slot outside the card rotation, including while offline.
    if (CITY_STREAM.flow) {
      this.side.classList.add('has-flow');
      dataFlowMeter(this.side, CITY_STREAM.flow, keys => CITY_STREAM.sources?.(this.side, keys));
    }
    // And at its foot: how to support the stream.
    this.support = el('section', 'so-support', this.side);
    this.code = el('div', 'so-qr', this.support);
    const give = el('div', 'so-give', this.support);
    this.giveLabel = el('p', 'so-give-label', give);
    this.giveTitle = el('p', 'so-give-title', give);
    this.giveBar = el('i', '', el('span', 'so-give-bar', give));
    this.giveSum = el('p', 'so-give-sum', give);
    CITY_STREAM.sources?.(this.side, CITY_STREAM.flow ? [] : undefined);
    // Over the walk, when it's Matt walking (Stream.js: host mode).
    this.tag = el('p', 'so-host', this.root);
    this.tag.textContent = 'Host driving';
    this.tag.hidden = true;
    // And when chat's made the avatar do something: what it was, over the walk, while it lasts.
    this.shoutBox = el('div', 'so-shout', this.root);
    this.shoutBox.hidden = true;
    this.shoutTag = el('p', 'so-shout-tag', this.shoutBox);
    this.shoutWord = el('p', 'so-shout-word', this.shoutBox);
    this.shoutNote = el('p', 'so-shout-note', this.shoutBox);

    // Over it.
    this.stage = el('section', 'so-show', this.root);
    this.stage.hidden = true;
    el('h2', 'so-title', this.stage).textContent = TITLE;
    this.stageBuild = el('div', 'so-build', this.stage);
    // And over the right-hand end of the strip, whatever else is up: the vote's clock. (It's no part of the strip or of
    // the panel's cards, so it doesn't go when they do.)
    this.pill = el('div', 'so-pill', this.root);
    this.pill.hidden = true;
    const chip = el('p', '', this.pill);
    this.pillTag = el('b', '', chip);
    // (A space between them that's in the words and not only in the look of it: read out, or copied, it's "NEXT VOTE 42:18".)
    chip.append(' ');
    this.pillClock = el('time', '', chip);
    this.pillHow = el('span', 'so-pill-how', chip);

    /** For the checks, and anyone looking from the console. `build`: what's in the panel. `show`: what has the whole screen, while something has. */
    /**
     * `queue`: what's up next along the top ({ items: [{ text, from }], up: [the ones showing, as they read] }).
     * `pill`: the vote's clock ({ on, form: 'next' | 'vote' | '', text, left, closing, options }). `votePinned`: the vote's card is being
     * held in the panel (its last minutes, or its result).
     */
    /**
     * `emote`: the line over the walk for something chat's made the avatar do ({ on, cmd, tag, word, note, shown: how many times, heard:
     * how many the service has told of, old: how many of those weren't news }). `ack`: the line over the foot of the cards ({ on, kind, tag,
     * text, shown, waiting }). `prompts`: what the panel's suggesting ({ turn, turns, up: [the three], pool: how many there are to go
     * round }). `commands`: what the service says chat can type (['dance']).
     */
    this.state = { build: null, builds: 0, side: false, upNext: '', show: null, shows: 0, loads: 0, queue: { items: [], up: [] }, pill: { on: false, form: '', text: '', left: null, closing: false, options: '' }, votePinned: false, card: 'changed', chat: { live: false, ideas: 0, round: null }, host: false, sidebar: { loads: 0, ok: false, notice: '', support: null, building: null }, emote: { on: false, cmd: '', tag: '', word: '', note: '', shown: 0, heard: 0, old: 0 }, ack: { on: false, kind: '', tag: '', text: '', shown: 0, waiting: 0 }, prompts: { turn: 0, turns: 0, up: [], pool: 0 }, commands: [] };
    this.entries = [];
    if (CITY_STREAM.smooth) this._pictures = new Map();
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
    /**
     * The chat service's files, as last read. `changed`: when they were last seen to have changed (what "running" is judged by).
     * `nextAt`: when the next vote is, by this screen's clock (s; NaN if it isn't known). The vote's own end is `vote.at`.
     */
    this.chat = { ideas: null, vote: null, stamp: undefined, changed: -Infinity, at: -Infinity, read: 0, live: false, busy: false, nextAt: NaN };
    /** The times being counted down to, as reckoned so far (_due). */
    this._dues = {};
    /** What's up next, and the pieces of the strip it's drawn in. */
    this._queue = { items: [], nodes: [] };
    this._cardAt = performance.now() / 1000;
    this._pinned = '';
    this._drawn = {};
    /**
     * The panel's settings as last read (stream/Sidebar.js): the defaults until there's a file, and the last good one after.
     * `queue`: the host's own list of what's coming up, if the file has one (stream/Queue.js); null if it hasn't.
     */
    this.bar = { config: SIDEBAR_DEFAULTS, at: -Infinity, busy: false, queue: null };
    this._other = '';
    /** The last thing the service said chat made the avatar do, by its id (undefined until the service's been heard from: what it says then is old news). */
    this._actionId = undefined;
    /** The acknowledgements waiting their turn, the ones that have had it (by id), and when the one that's up went up (s). */
    this._acks = { waiting: [], seen: new Set(), at: -Infinity, up: null };
    this._hostSaid = 0;
    /** What's being suggested: which three (a turn of the bank, begun somewhere different each time the page loads), and when they came up. */
    this._prompts = { turn: Math.floor(Math.random() * 1000), at: performance.now() / 1000, key: '', swap: 0 };
    if (CITY_STREAM.smooth) {
      this.root.classList.add('so-smooth');
      this.panel = new SidebarLayout(this, PRINT, CODE);
    }
    this._promptsDraw(true);
    this._sideDraw();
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
    const [feed, approved] = await Promise.all([this._json(streamFile('feed.json')), this._json(streamFile('approved.json'))]);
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
        // Keep only pictures from this edition of the feed (at most MOST).
        if (this._pictures) {
          const active = new Set(entries.map(e => e.image));
          for (const name of this._pictures.keys()) if (!active.has(name)) this._pictures.delete(name);
        }
        this._buildI = -1;
        this._buildAt = -Infinity;
        this._showI = 0;
      }
      this.state.builds = this.entries.length;
      if (!this.entries.length) this._none();
      // (What's just been built isn't what's coming up.)
      this._queueDraw();
    }
    if (approved !== LATER) {
      // Up next: the first idea that's been approved. There are none until Matt approves one.
      const idea = Array.isArray(approved) ? approved.find((a) => a && typeof a.title === 'string' && a.title.trim() && showable({ text: a.title })) : null;
      const title = idea ? discreet(idea.title.trim()) : '';
      if (this.panel && this.state.upNext === title && this.next.hidden === !idea) return;
      this.state.upNext = title;
      this.next.hidden = !idea;
      this._set(this.next, idea ? `Up next: ${title}` : '');
      this.side.classList.toggle('has-next', !!idea);
      if (this.panel) this.panel.fit();
      else this._room();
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
    this._sidebar(now);
    this._chat(now);
    this._turn(now);
    this._statsDraw(now);
    this._pillDraw(now);
    this._ackTurn(now);
    if (this.state.emote.on) this._shoutNote(now);
    // What's suggested: the next three, when these have had their time. (However brisk, long enough to be read.)
    if (now - this._prompts.at > Math.max(2.5, PROMPTS.every * this.pace)) {
      this._prompts.at = now;
      this._prompts.turn++;
      this.state.prompts.turns++;
      this._promptsDraw();
    }
    // (A vote that comes into its last minutes while "Recently changed" has the screen has it back: its card is under that.)
    if (this._showing && !this._cancelled && this.voting) this.cancel();
    // The panel: round the recent builds, slowly. (With the chat's cards going round too, the next build is put up as its card comes round.)
    if (this.entries.length && !this._swapping && this.state.card === 'changed' && now - this._buildAt > Math.max(1.5, BUILD * this.pace)) this._showBuild((this._buildI + 1) % this.entries.length, now);
  }

  // ------------------------------------------------------------------ the world stats

  /** "World stats": how much has been built, counted from git (scripts/stream-stats.mjs) and from the live scene. */
  _statsCard() {
    const card = this.cards.stats;
    const head = el('h2', 'so-head', card);
    head.textContent = 'World stats';
    this.statsDay = el('span', 'so-stats-day', head);
    const grid = el('div', 'so-world', card);
    this.worldFigs = {};
    for (const [key, label] of [
      ['builds', 'builds shipped'],
      ['lines', 'lines of world code'],
      ['objects', '3D objects in the scene'],
      ['ideas', 'viewer ideas built'],
      ['live', 'hours live'],
    ]) {
      const d = el('div', 'so-world-fig', grid);
      const dd = el('b', '', d);
      dd.textContent = '–';
      el('span', '', d).textContent = label;
      this.worldFigs[key] = dd;
    }
    this.statsFoot = el('p', 'so-foot', card);
    this.statsFoot.textContent = 'Built live, around the clock, by an AI agent and chat';
    this.stats = { file: null, at: -Infinity, sceneAt: -Infinity, busy: false, scene: null };
  }

  async _statsRead(now) {
    const st = this.stats;
    if (st.busy || now - st.at < STATS.poll * (this.brisk ? 0.15 : 1)) return;
    st.busy = true;
    st.at = now;
    try {
      const file = await this._json(streamFile('stats.json'));
      if (file !== LATER && file && typeof file === 'object') st.file = file;
    } finally {
      st.busy = false;
    }
  }

  /** What's in the live scene: every mesh, instances counted one by one, as the city was built (sceneCount.js). */
  _sceneCount(now) {
    const st = this.stats;
    const scene = this.game?.scene;
    if (!scene || now - st.sceneAt < STATS.scene) return;
    st.sceneAt = now;
    st.scene = { meshes: countSceneObjects(scene) };
  }

  _statsDraw(now) {
    const st = this.stats;
    this._statsRead(now);
    this._sceneCount(now);
    const f = st.file ?? {};
    const num = (v) => (Number.isFinite(v) && v > 0 ? figure(v) : '–');
    const ideas = this.chat.ideas;
    const built = Array.isArray(ideas?.built) ? ideas.built.length : null;
    const since = Date.parse(f.since ?? '');
    const hours = Number.isFinite(since) ? Math.max(0, (Date.now() - since) / 3600e3) : null;
    const day = hours === null ? '' : `Day ${Math.floor(hours / 24) + 1}`;
    this._set(this.statsDay, day);
    this._set(this.worldFigs.builds, num(f.builds));
    this._set(this.worldFigs.lines, num(f.lines));
    this._set(this.worldFigs.objects, st.scene ? num(st.scene.meshes) : '–');
    this._set(this.worldFigs.ideas, built === null ? '–' : figure(built));
    this._set(this.worldFigs.live, hours === null ? '–' : figure(hours));
    this.state.stats = { builds: f.builds ?? null, lines: f.lines ?? null, objects: st.scene?.meshes ?? null, ideas: built, day };
  }

  // ------------------------------------------------------------------ chat: ideas and votes

  /**
   * Is a vote open, and near its end? (Stream.js doesn't give the whole screen to anything else
   * while one is. A round that's hours long is only that for its last few minutes: HOLD.)
   */
  get voting() {
    const v = this.chat.vote;
    return this.chat.live && v?.state === 'open' && v.at - performance.now() / 1000 <= HOLD;
  }

  /**
   * When something the service gives a time for is due, by this screen's clock (s). The service
   * says "it's now `updated`, and that's at `target`"; the file was read at `read`. NaN if it
   * doesn't say.
   *
   * The file is written every few seconds and read every couple, so a reading may be of a file
   * that's some seconds old: taken as it comes, each reading puts the time that much too late (never
   * too early), and by a different amount each time. Counting down from each in turn is a clock that
   * ticks down two and jumps back up two. So of the readings of one time, the earliest is the
   * nearest, and it's kept: the count only ever goes down, until there's a new time to count to.
   */
  _due(slot, target, updated, read) {
    const left = (Date.parse(target) - Date.parse(updated)) / 1000;
    if (typeof target !== 'string' || !Number.isFinite(left)) {
      delete this._dues[slot];
      return NaN;
    }
    const was = this._dues[slot];
    const at = was?.target === target ? Math.min(was.at, read + left) : read + left;
    this._dues[slot] = { target, at };
    return at;
  }

  /** Holds the panel on one card ('changed', 'vote', 'feed', 'board', 'how'), or lets it go round again (''). For the checks, and for looking. */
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
      const got = performance.now() / 1000;
      const stamp = typeof ideas?.updated === 'string' && Array.isArray(ideas.ideas) ? ideas.updated : '';
      // (A reading with nothing in it while the service is going isn't the service stopping: a build of the game empties the
      // folder its files are in, and they're back in a moment. What's showing stays, a vote that's pinned with it, until
      // it's been long enough to be a stop.)
      if (!stamp && c.live && got - c.changed < CHAT.gone * quick) return;
      if (stamp !== c.stamp) {
        // (The first sight of a file says nothing: it may have been lying there since yesterday.)
        if (c.stamp !== undefined && stamp) c.changed = performance.now() / 1000;
        c.stamp = stamp;
      }
      const live = !!stamp && performance.now() / 1000 - c.changed < CHAT.gone * quick;
      if (!live) return void this._chatLive(false);
      const vote = await this._json('/stream/vote.json');
      if (vote === LATER) return;
      // (And the same of the vote's file by itself: not there this once, with a vote up, changes nothing.)
      if ((!vote || typeof vote !== 'object') && c.live && c.vote) return;
      c.read = performance.now() / 1000;
      c.ideas = ideas;
      c.nextAt = this._due('next', ideas.round?.next, ideas.updated, got);
      this._heard(ideas);
      // A round, with nothing in it that shouldn't be on the screen.
      const r = vote?.round;
      const options = (Array.isArray(r?.options) ? r.options : []).filter((o) => o && Number.isFinite(o.n) && typeof o.title === 'string').slice(0, 3);
      c.vote =
        r && options.length
          ? {
              id: r.id,
              state: r.state === 'open' ? 'open' : 'closed',
              // (How long is left is reckoned from the service's own clock, not this screen's; `at` is when that comes to, by this screen's, kept steady: _due.)
              left: (Date.parse(r.ends) - Date.parse(vote.updated)) / 1000,
              at: this._due('vote', r.ends, vote.updated, c.read),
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
    return t && showable({ text: t }) ? (CITY_STREAM.words?.(t) ?? t) : '';
  }

  _chatLive(on) {
    const c = this.chat;
    if (c.live === on) return;
    c.live = on;
    if (!on) {
      c.vote = c.ideas = null;
      c.nextAt = NaN;
      this._dues = {};
      this._feedClear();
    }
    this.state.chat = { live: on, ideas: 0, round: null };
    this._cardAt = -Infinity;
    // (With chat going there's a panel even if there are no builds to show in it.)
    this._beside(on || !!this.state.build);
    this.cta.hidden = !on;
    if (on && !this.panel) this._room();
    this._queueDraw();
  }

  /** The words of a card, set where they've changed. */
  _set(node, text) {
    text = (CITY_STREAM.words ?? originalLabel)(text);
    if (node.textContent !== text) node.textContent = text;
  }

  /** "How to suggest": it says the same thing every time. */
  _howTo() {
    const card = this.cards.how;
    el('h2', 'so-head', card).textContent = 'Suggest something';
    const steps = el('ol', 'so-steps', card);
    for (const [lead, rest] of [
      ['Type an idea in chat.', 'For the waterfront or the avatar: a kite, gulls on Pier 7, a backflip.'],
      ['The top three go to a vote.', 'Type !1, !2 or !3. One vote each.'],
      ['The winner gets built.', 'Watch for it up top, in "Building next".'],
    ]) {
      const li = el('li', '', steps);
      el('b', '', li).textContent = lead;
      el('span', '', li).textContent = ` ${rest}`;
    }
    // What chat can do there and then, while the service says it can: "!dance", "!cheer". (_heard)
    this.howTry = el('p', 'so-try', card);
    this.howTry.hidden = true;
    el('p', 'so-foot', card).textContent = 'On the waterfront, Ferry Building to Pier 39. No names, logos or writing.';
  }

  // ------------------------------------------------------------------ chat: "!dance", and what the service has taken note of

  /**
   * What the service's file says besides ideas: what chat can type, the last thing it made the
   * avatar do, and what's just been taken note of. An action is done (the walker is told: `act`)
   * when its id is one that hasn't been seen and it's news. What the service says the first time
   * it's heard from is old news whatever its time: the page has only just come, and whoever typed
   * it has had their dance.
   */
  _heard(file) {
    const commands = readCommands(file);
    if (commands.join() !== this.state.commands.join()) {
      this.state.commands = commands;
      // ("!dance  !cheer  Type one in chat!": the avatar does it, there and then.)
      this.howTry.textContent = '';
      for (const cmd of commands) el('b', '', this.howTry).textContent = EMOTES[cmd].say;
      if (commands.length) el('span', '', this.howTry).textContent = commands.length > 1 ? 'Type one in chat!' : `Type it: the avatar ${EMOTES[commands[0]].does}!`;
      this.howTry.hidden = !commands.length;
      this._roomCards();
    }
    const a = readAction(file);
    const first = this._actionId === undefined;
    if ((a?.id ?? '') !== (this._actionId ?? '') || first) {
      this._actionId = a?.id ?? '';
      if (a) {
        this.state.emote.heard++;
        // (`until`: when chat can do another, on this page's clock, s.)
        if (!first && a.age <= EMOTE.fresh && a.age > -EMOTE.fresh) this.act?.({ id: a.id, cmd: a.cmd, until: a.cooldown > 0 ? performance.now() / 1000 + a.cooldown - a.age : 0 });
        else this.state.emote.old++;
      }
    }
    this._ackQueue(readAcks(file));
  }

  /** Acknowledgements that have passed the checks (Emotes.js: readAcks), put in line for their turn in the panel: each once. */
  _ackQueue(acks) {
    const k = this._acks;
    for (const ack of acks) {
      if (k.seen.has(ack.id)) continue;
      k.seen.add(ack.id);
      // (What's asked for and built already, and what's just gone live, are said before the rest; of the rest, the latest few.)
      if (ack.kind === 'built' || ack.kind === 'live') k.waiting.splice(k.waiting.filter((w) => w.kind === 'built' || w.kind === 'live').length, 0, { ...ack, since: performance.now() / 1000 });
      else k.waiting.push({ ...ack, since: performance.now() / 1000 });
      while (k.waiting.length > ACK.waiting) {
        const oldest = k.waiting.findIndex((w) => w.kind !== 'built' && w.kind !== 'live');
        k.waiting.splice(oldest >= 0 ? oldest : 0, 1);
      }
    }
    if (k.seen.size > 400) k.seen = new Set([...k.seen].slice(-200));
    this.state.ack.waiting = k.waiting.length;
  }

  /**
   * The line over the walk while the avatar does what chat told it to: "CHAT TRIGGERED" and the
   * command's word, large, and under them how to do it again, and how long before chat can (counted
   * down). `until`: when the service will take another, on this page's clock (s; 0 if that isn't
   * known). Stream.js puts it up as the walker begins, and takes it down (hush) when it's done.
   */
  shout(cmd, { until = 0 } = {}) {
    const emote = EMOTES[cmd];
    if (!emote) return;
    this._shout = { emote, until };
    this._set(this.shoutTag, EMOTE.said);
    this._set(this.shoutWord, emote.say);
    clearTimeout(this._hushing);
    this.shoutBox.hidden = false;
    void this.shoutBox.offsetWidth; // (so that it comes in, the first time too)
    this.shoutBox.classList.add('on');
    this.state.emote = { ...this.state.emote, on: true, cmd: emote.cmd, tag: EMOTE.said, word: emote.say, note: '', shown: this.state.emote.shown + 1 };
    this._shoutNote(performance.now() / 1000);
  }

  /** "Type !dance in chat · again in 1:09": what's under the word, while it's up. */
  _shoutNote(now) {
    const { emote, until } = this._shout;
    const left = until - now;
    const note = `Type ${emote.say} in chat${left >= 1 ? ` · again in ${clock(left)}` : ''}`;
    if (note === this.state.emote.note) return;
    this._set(this.shoutNote, note);
    this.state.emote = { ...this.state.emote, note };
  }

  hush() {
    if (!this.state.emote.on) return;
    this.shoutBox.classList.remove('on');
    this.state.emote = { ...this.state.emote, on: false };
    clearTimeout(this._hushing);
    this._hushing = setTimeout(() => (this.shoutBox.hidden = true), 450);
  }

  /**
   * The acknowledgements, one at a time: each is up for a few seconds, and then the next that's
   * waiting (if it's still news). Not over the vote's card: that has the tally down to its foot, and
   * in a vote's last minutes the panel to itself. One that's up when the vote's card comes goes.
   */
  _ackTurn(now) {
    const k = this._acks;
    const quick = this.brisk ? 0.3 : 1;
    const vote = this.state.card === 'vote';
    if (k.up) {
      if (now - k.at < ACK.show * quick && !vote) return;
      k.up = null;
      this.ack.classList.remove('on');
      this.state.ack = { ...this.state.ack, on: false };
      clearTimeout(this._ackGone);
      this._ackGone = setTimeout(() => !this._acks.up && (this.ack.hidden = true), ACK.fade * 1000 + 50);
      k.at = now;
      return;
    }
    // (A breath between one and the next; and none while the whole screen's taken up with something else.)
    if (!k.waiting.length || now - k.at < ACK.fade + 0.25 || this._showing || vote) return;
    const next = k.waiting.shift();
    this.state.ack.waiting = k.waiting.length;
    if (now - next.since > ACK.fresh * quick) return;
    k.up = next;
    k.at = now;
    this._set(this.ackTag, next.tag);
    this._set(this.ackText, next.text);
    this.ack.dataset.kind = next.kind;
    clearTimeout(this._ackGone);
    this.ack.hidden = false;
    void this.ack.offsetWidth;
    this.ack.classList.add('on');
    this.state.ack = { on: true, kind: next.kind, tag: next.tag, text: next.text, shown: this.state.ack.shown + 1, waiting: k.waiting.length };
  }

  /**
   * What the panel's suggesting now: three from the bank (stream/Prompts.js), two for the waterfront
   * and one for the avatar, in the card that waits for ideas. Not what's built already, nor what
   * chat has picked. When the three change they fade out and the next fade in; `now`: just put there
   * (the first time).
   */
  _promptsDraw(now = false) {
    const c = this.chat;
    const taken = c.live && c.ideas ? [...(Array.isArray(c.ideas.built) ? c.ideas.built.map((b) => b?.title) : []), c.ideas.picked?.title] : [];
    const from = pool({ built: taken.filter((t) => typeof t === 'string'), bank: CITY_STREAM.prompts });
    const up = trio(from, this._prompts.turn);
    const key = JSON.stringify(up);
    this.state.prompts = { ...this.state.prompts, turn: this._prompts.turn, pool: from.details.length + from.abilities.length };
    if (key === this._prompts.key) return;
    this._prompts.key = key;
    const put = () => {
      this.such.textContent = '';
      for (const one of up) el('li', '', this.such).textContent = one;
      this.such.hidden = !up.length;
      this.such.classList.remove('turn');
      this.state.prompts = { ...this.state.prompts, up };
      if (!this.panel) this._roomCards();
    };
    const swap = ++this._prompts.swap;
    if (now || calm()) return put();
    this.such.classList.add('turn');
    setTimeout(() => swap === this._prompts.swap && put(), PROMPTS.fade * 1000);
  }

  // "Ideas coming in": what chat's suggesting, as the service has put it into its own fixed words.

  _feedCard() {
    const card = this.cards.feed;
    this.feedHead = el('h2', 'so-head', card);
    this.feedHead.textContent = 'Ideas coming in';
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
    const lines = el('div', 'so-lines', card);
    this.feedList = el('ol', 'so-rows', lines);
    // With no ideas yet, what's there instead: that it's waiting for one, and what one might be.
    this.feedNone = el('div', 'so-none', lines);
    el('p', '', this.feedNone).textContent = `Waiting for chat ideas. Suggest a new ${CITY_STREAM.short} detail or an avatar ability:`;
    // (Which ones: three at a time from a bank of them, the next three every so often. _promptsDraw.)
    this.such = el('ul', 'so-such', this.feedNone);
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
    const none = !this.rows.length;
    this.feedNone.hidden = !none;
    this.cards.feed.classList.toggle('none', none);
    this._set(this.feedHead, none ? 'Drop an idea in chat!' : 'Ideas coming in');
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
      const list = el('ol', 'so-ideas', card);
      for (const [n, idea] of ideas.entries()) {
        const li = el('li', '', list);
        el('b', 'so-n', li).textContent = String(n + 1);
        el('span', 'so-idea', li).textContent = idea.title;
        el('span', 'so-pts', li).textContent = String(idea.points);
      }
      this.boardFoot = el('p', 'so-foot', card);
      this._roomCards();
    }

    // The vote.
    const v = c.vote;
    key = JSON.stringify(v && { ...v, left: 0, at: 0 });
    if (key !== this._drawn.vote) {
      this._drawn.vote = key;
      const card = this.cards.vote;
      card.textContent = '';
      if (v) {
        const open = v.state === 'open';
        const sum = v.options.reduce((a, o) => a + o.votes, 0);
        const most = Math.max(1, ...v.options.map((o) => o.votes));
        const won = v.options.find((o) => o.n === v.winner);
        el('h2', 'so-head', card).textContent = open ? "Vote: what's built next?" : won ? 'Chat picked' : 'No votes this time';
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
      this._roomCards();
    }

    // What chat last picked is first in what's building next, along the top, while it's queued. (The top of the panel is
    // what's being built now, whatever chat picked: _nowDraw.)
    this._queueDraw();
    this._promptsDraw();
    const feed = this._feedDraw(c.ideas);
    // Only rotate in the feed card once real viewer ideas have come in; the one-line CTA bar covers the empty state.
    this._has = { changed: this.entries.length > 0, stats: true, feed: feed.rows.length > 0, board: ideas.length > 0, how: false, vote: !!v };
    this.state.chat = { live: true, ideas: total, shown: ideas.length, feed, waiting: !feed.rows.length, round: v ? { id: v.id, open: v.state === 'open', options: v.options, total: v.options.reduce((a, o) => a + o.votes, 0), winner: v.winner, outcome: v.outcome, left: v.left } : null, picked: this._picked() };
    // (The lines that count down, and the strip's clock with them: the two say the same time at every moment.)
    const at = performance.now() / 1000;
    this._feet(at);
    this._pillDraw(at);
  }

  /**
   * Which card the panel's on: the vote while there's one, and round the rest otherwise. And the lines that count down.
   *
   * A vote in its last minutes is pinned: from HOLD seconds before it closes, through the count,
   * until its result has been up and the service has taken it away, its card is the panel's and no
   * other has a turn, however long any of them has been waiting for one. (By the steady clock: a
   * reading of the files that's a few seconds old doesn't unpin it for a moment. And "Recently
   * changed" doesn't take the whole screen meanwhile: `voting`, and update().)
   */
  _turn(now) {
    const c = this.chat;
    let want = 'changed';
    let pinned = false;
    if (this._pinned) want = this._pinned;
    else if (!c.live) {
      want = CALM_CARDS.includes(this.state.card) ? this.state.card : 'changed';
      if (now - this._cardAt > Math.max(2.5, CARD[want] * this.pace)) want = CALM_CARDS[(CALM_CARDS.indexOf(want) + 1) % CALM_CARDS.length];
    } else if (c.live) {
      const has = this._has ?? {};
      const v = c.vote;
      // A vote that's closing (or just has) keeps the panel. One with most of an hour to go takes turns: itself, a card, itself, the next card.
      const long = !!v && v.state === 'open' && v.at - now > HOLD;
      pinned = !!v && !long;
      if (pinned) want = 'vote';
      else {
        want = this.state.card;
        if (long && this._voteUp !== v.id) {
          this._voteUp = v.id;
          want = 'vote';
        } else if (!has[want] || (want === 'vote' && !long) || now - this._cardAt > Math.max(2.5, CARD[want] * this.pace)) {
          // (However brisk, a card's up long enough to come in and be read.)
          if (long && want !== 'vote') want = 'vote';
          else {
            const from = CARDS.indexOf(want === 'vote' ? this._other : want);
            for (let k = 1; k <= CARDS.length; k++) {
              const next = CARDS[(from + k + CARDS.length) % CARDS.length];
              if (has[next]) {
                want = next;
                break;
              }
            }
          }
        }
        if (want !== 'vote') this._other = want;
      }
      if (!v) this._voteUp = null;
    }
    this.state.votePinned = pinned;
    // (While a vote's card is up it says how to vote itself, and it needs the room: the line under the cards steps aside.)
    if (c.live) {
      const hide = want === 'vote';
      if (this.cta.hidden !== hide) {
        this.cta.hidden = hide;
        if (!this.panel) this._room();
      }
    }
    if (want !== this.state.card) {
      const was = this.state.card;
      for (const [name, card] of Object.entries(this.cards)) card.classList.toggle('on', name === want);
      this.state.card = want;
      this._cardAt = now;
      // "Recently changed" comes back leading with the latest build; it's put there once the card's out of sight.
      if (was === 'changed' && this.entries.length && this._buildI !== 0) setTimeout(() => this.state.card !== 'changed' && !this._swapping && this._showBuild(0, performance.now() / 1000), 700);
      // (Unless the feed changed while another card was up and the newest is still to be put up: then it goes up straight away.)
      if (want === 'changed' && this._buildI >= 0) this._buildAt = now;
    }
    this._feet(now);
  }

  /** The lines at the foot of the vote and the board, which count down. */
  _feet(now) {
    const c = this.chat;
    if (!c.live) return;
    // (All three by the steady clock, the one the strip's clock goes by: _due.)
    if (c.vote && this.voteFoot) {
      const sum = c.vote.options.reduce((a, o) => a + o.votes, 0);
      const outcome = { building: 'Queued for the builder', review: "Waiting for the host's OK", none: 'Next vote soon' }[c.vote.outcome] ?? 'Counting';
      this._set(this.voteFoot, c.vote.state === 'open' ? `${sum ? `${count(sum, 'vote')} so far.` : 'No votes yet. Be the first!'} ${clock(c.vote.at - now)} left` : outcome);
    }
    const next = c.nextAt - now;
    if (this.boardFoot) {
      const n = this.state.chat.ideas;
      this._set(this.boardFoot, `${count(n, 'idea')} so far${Number.isFinite(next) ? `. Next vote in ${clock(next)}` : ''}`);
    }
    if (this.feedFoot) this._set(this.feedFoot, `The top three go to a vote${Number.isFinite(next) ? `. Next in ${clock(next)}` : ''}`);
  }

  // ------------------------------------------------------------------ along the top: what's up next, and the vote's clock

  /**
   * What's queued to be built that chat picked, as it may be put first in "Building next": '' if
   * there's nothing. Chat's pick is that while it's queued (not one that's waiting for the host's
   * OK), while it's news (a pick older than a whole round and the wait for it is last time's: by
   * the service's clock, not this screen's), and only if its title is one that can be shown. In the
   * service's own short form of it, if it gave one: "Avatar dance". As it came: stream/Queue.js
   * leaves out a line the rules would have to rewrite. (A title the host has put in the settings
   * with "queued" beside it is said first instead; one the host says is being built is "Building
   * now"'s, and isn't next.) Nor is it next if it's been built since: the service says so (its
   * state is "built"), and the page knows for itself what the avatar can already do (Emotes.js).
   */
  _picked() {
    const cfg = this.bar.config.building;
    if (cfg.title && cfg.state === 'queued') return cfg.title;
    const c = this.chat;
    const p = c.live ? c.ideas?.picked : null;
    const title = p?.state === 'queued' ? this._title(p.title) : '';
    if (!title || title === cfg.title) return '';
    // (Something that's been built since it was picked isn't waiting to be: the avatar's dance, which chat now does by typing "!dance".)
    if (builtAs(p.title) || builtAs(p.summary)) return '';
    const age = (Date.parse(c.ideas.updated) - Date.parse(p.at)) / 1000;
    const turn = (Number(c.ideas.round?.every) || 3600) + (Number(c.ideas.round?.length) || 3600);
    if (!(age >= 0 && age < turn)) return '';
    return (typeof p.summary === 'string' && p.summary.trim()) || String(p.title ?? '');
  }

  /**
   * "Building next", from what's known now: what chat picked, while it's queued; then the passes to
   * come along the waterfront, the host's list of them if the settings have one (stream/Queue.js
   * makes it, and checks every line twice). Drawn again only when it's changed. Returns what's in it.
   */
  _queueDraw() {
    const picked = this._picked();
    const items = upNext({ picked, listed: this.bar.queue, building: this.bar.config.building.label, recent: this.entries.map((e) => e.text) });
    const key = JSON.stringify(items);
    if (key === this._drawn.queue) return items;
    this._drawn.queue = key;
    this.queueList.textContent = '';
    const nodes = items.map((item) => {
      const node = el('span', `so-item${item.from === 'chat' ? ' chat' : ''}`, this.queueList);
      el('i', 'so-sep', node).textContent = ' · ';
      const chat = item.from === 'chat' && item.text.endsWith(` ${FROM_CHAT}`);
      const words = el('span', 'so-item-text', node);
      this._set(words, chat ? item.text.slice(0, -FROM_CHAT.length - 1) : item.text);
      if (chat) {
        el('em', '', node).textContent = ` ${FROM_CHAT}`;
        // (Kept, for when there isn't the room for all of it: _fit.)
        node._words = words;
        node._whole = words.textContent;
      }
      return node;
    });
    // (Not the first time, when there's nothing for it to have changed from: then it's just there.)
    const changed = this._queue.nodes.length > 0;
    this._queue = { items, nodes };
    this._fit();
    // A change comes in softly: the line is there again in half a second, and nothing slides.
    if (changed && !calm() && this.queueList.animate) this.queueList.animate([{ opacity: 0 }, { opacity: 1 }], { duration: STRIP.fade * 1000, easing: 'ease-out' });
    return items;
  }

  /**
   * The vote's clock, at the right-hand end of the strip: how long till the next vote, or, with one
   * open, how long till it closes and what to type for each idea that's in it ("!1 !2" for a vote
   * between two). Always there while chat's being read: it isn't one of the panel's cards, so it
   * doesn't go when they take their turns. In a vote's last minutes (HOLD) it's marked.
   */
  _pillDraw(now) {
    const c = this.chat;
    const v = c.live ? c.vote : null;
    let form = '';
    let left = NaN;
    let how = '';
    if (v?.state === 'open' && Number.isFinite(v.at)) {
      form = 'vote';
      left = v.at - now;
      how = v.options.map((o) => `!${o.n}`).join(' ');
    } else if (c.live && Number.isFinite(c.nextAt)) {
      form = 'next';
      left = c.nextAt - now;
    }
    // (Chat's being read, and for a moment there's no time to give: the service's two files are read one after the other,
    // and a vote that closes between the two is closed in one with the time of the next not yet in the other. What's
    // drawn stays for a reading or two, till there is one: the clock isn't away while there's a vote to wait for.)
    const gap = !form && c.live && this.state.pill.on;
    if (!gap) this._pillGap = undefined;
    else if (now - (this._pillGap ??= now) < CHAT.poll * 3 * (this.brisk ? 0.15 : 1)) return;
    const time = form ? clock(left) : '';
    const closing = form === 'vote' && left <= HOLD;
    const key = `${form}|${time}|${how}|${closing}`;
    if (key === this._drawn.pill) {
      // (Nothing to draw: only how long is left, to the moment, for whoever's watching it. tests/stream-test.mjs does.)
      this.state.pill.left = form ? Math.max(0, left) : null;
      return;
    }
    this._drawn.pill = key;
    this.pill.hidden = !form;
    this.pill.classList.toggle('closing', closing);
    this._set(this.pillTag, form ? PILL[form] : '');
    this._set(this.pillClock, time);
    this._set(this.pillHow, how ? ` · ${how}` : '');
    this.state.pill = { on: !!form, form, text: form ? `${PILL[form]} ${time}${how ? ` · ${how}` : ''}` : '', left: form ? Math.max(0, left) : null, closing, options: how };
    // (How wide it is changes with what it says, not with each second: what's up next is fitted beside it again only then.)
    const shape = `${form}|${time.length}|${how}`;
    if (shape !== this._pillShape) {
      this._pillShape = shape;
      this._fit();
    }
  }

  // ------------------------------------------------------------------ the panel's own: what's building, a notice, support

  /** Reads the panel's settings again when it's time. A file that isn't there, or isn't one, changes nothing: what was last read stays. */
  async _sidebar(now) {
    const b = this.bar;
    if (b.busy || now - b.at < SIDEBAR.poll * (this.brisk ? 0.15 : 1)) return;
    b.busy = true;
    b.at = now;
    try {
      const file = await this._json(CITY_STREAM.id === 'sf' ? SIDEBAR_URL : streamFile('sidebar.json'));
      if (file === LATER) return;
      const read = readSidebar(file);
      this.state.sidebar.loads++;
      this.state.sidebar.ok = !!read;
      if (!read) return;
      // (What's coming up, if the host has said: a list of lines. Each is checked twice before it's shown: stream/Queue.js.)
      const queue = Array.isArray(file.queue) ? file.queue.filter((q) => typeof q === 'string') : null;
      const key = JSON.stringify([read, queue]);
      if (key === b.key) return;
      b.key = key;
      b.config = read;
      b.queue = queue;
      // (The host says something chat picked is built: the panel says it's live, once. Not what the file says when the page first
      // reads it: that's old news. The title's been through the settings' own checks, and goes through the acknowledgements' too.)
      const built = read.building.title && read.building.state === 'built' ? read.building.title : '';
      if (b.built !== undefined && built && built !== b.built) {
        const at = new Date().toISOString();
        this._ackQueue(readAcks({ updated: at, acks: [{ id: `host-${++this._hostSaid}`, kind: 'live', summary: built, at, ...(builtAs(built) ? { cmd: builtAs(built).cmd } : {}) }] }));
      }
      b.built = built;
      this._sideDraw();
    } finally {
      b.busy = false;
    }
  }

  /** The settings, drawn: the support card, the notice, and what's building. */
  _sideDraw() {
    const { support, notice } = this.bar.config;
    if (this.panel) {
      const key = JSON.stringify([support, notice]);
      if (key === this._drawn.support) {
        this._nowDraw();
        this._queueDraw();
        return;
      }
      this._drawn.support = key;
    }
    this._set(this.giveLabel, support.label);
    this.giveLabel.hidden = !support.label;
    this._set(this.giveTitle, support.title);
    const sum = raisedOf(support);
    this._set(this.giveSum, sum);
    const part = Math.max(0, Math.min(1, support.raised / support.goal)) || 0;
    this.giveBar.style.width = `${(part * 100).toFixed(1)}%`;
    if (support.url !== this._coded) {
      // The link, as a QR code: dark squares on white, with the quiet border the standard asks for.
      this._coded = support.url;
      const made = qr(support.url);
      this.code.textContent = '';
      this._squares = made ? made.size + QUIET * 2 : 0;
      if (made) {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${this._squares} ${this._squares}`);
        svg.setAttribute('shape-rendering', 'crispEdges');
        svg.setAttribute('aria-hidden', 'true');
        const ground = document.createElementNS(NS, 'rect');
        ground.setAttribute('width', this._squares);
        ground.setAttribute('height', this._squares);
        ground.setAttribute('fill', '#fff');
        const dark = document.createElementNS(NS, 'path');
        dark.setAttribute('d', qrPath(made));
        dark.setAttribute('fill', '#06141a');
        svg.append(ground, dark);
        this.code.appendChild(svg);
      }
      this.code.hidden = !made;
      this.panel?.resize();
    }
    this._set(this.notice, notice);
    this.notice.hidden = !notice;
    this.state.sidebar = { ...this.state.sidebar, notice, support: { label: support.label, title: support.title, sum, part: +part.toFixed(4), url: support.url, squares: this._squares } };
    this._nowDraw();
    this._queueDraw();
    if (!this.panel) this._room();
  }

  /**
   * "Building now", at the top of the panel: what's being built right now, as the settings have it
   * (`label` and the line under it, `status`: kept up to date from the builder). It's always that.
   * What chat picked never takes its place, queued or not: a pick that's queued is first in
   * "Building next", along the top (_picked). The one thing said over it is a `title` the host has
   * put in the settings by hand, to say what's being built. Returns what it's showing.
   */
  _nowDraw() {
    const cfg = this.bar.config.building;
    let now = null;
    if (cfg.title) now = { won: true, from: 'host', title: cfg.title, state: cfg.state, at: cfg.at, votes: 0, total: 0 };
    now ??= { won: false, from: 'settings', title: cfg.label, state: '', at: '', votes: 0, total: 0 };
    const tag = now.won ? BUILD_STATES[now.state] : 'BUILDING NOW';
    const at = hour(now.at);
    const note = now.won ? [at ? `Picked ${at}` : 'Picked by chat', now.total ? `${count(now.votes, 'vote')} of ${now.total}` : ''].filter(Boolean).join(' · ') : cfg.status;
    const key = JSON.stringify([tag, now.title, note]);
    if (key !== this._drawn.top) {
      this._drawn.top = key;
      this.top.classList.toggle('won', now.won);
      this._set(this.topTag, tag);
      this._set(this.topWhat, now.title);
      this._set(this.topNote, note);
      this.topNote.hidden = !note || (!!CITY_STREAM.flow && note.toUpperCase() === tag);
      this.state.sidebar = { ...this.state.sidebar, building: { won: now.won, from: now.from, state: now.state, tag, title: now.title, note } };
      if (!this.panel) this._room();
    }
    return now;
  }

  /**
   * The cards have what's left of the panel between its top and its foot, and that changes (a
   * notice comes, a title runs to two lines). The pictures of "Recently changed" are made as tall
   * as there's room for; the QR code's squares are made a whole number of pixels, on whole pixels.
   */
  _room() {
    if (this.side.hidden) return;
    const u = Math.min(innerWidth / 100, innerHeight / 56.25);
    if (this._squares) {
      const side = Math.max(2, Math.floor((CODE * u) / this._squares)) * this._squares;
      this.code.style.width = this.code.style.height = `${side}px`;
      // (Moved onto whole pixels by where it's laid out, not by a transform: a picture transformed by part of a pixel is drawn
      // smeared by that part, a grey line down the side of every square, whatever it's told about crisp edges.)
      this.code.style.left = this.code.style.top = '0px';
      const r = this.code.getBoundingClientRect();
      // (To the sixty-fourth of a pixel the layout is kept in, and written out in full: "0.031" is cut down to one sixty-fourth, and it's two.)
      const whole = (v) => `${(Math.round((Math.round(v) - v) * 64) / 64).toFixed(6)}px`;
      this.code.style.left = whole(r.left);
      this.code.style.top = whole(r.top);
    }
    const card = this.cards.changed;
    const fits = () => card.scrollHeight <= card.clientHeight + 1;
    const tall = (v) => this.side.style.setProperty('--ph', `${(v * u).toFixed(2)}px`);
    let [lo, hi] = [PRINT.least, PRINT.most];
    tall(hi);
    if (!fits()) {
      for (let k = 0; k < 7; k++) {
        const mid = (lo + hi) / 2;
        tall(mid);
        if (fits()) lo = mid;
        else hi = mid;
      }
      tall(lo);
    }
    this._roomCards();
  }

  /**
   * The chat's cards, in the room there is. The vote, and how to join in, are set closer if they
   * won't fit, and closer again if they still won't. The board lists as many ideas as there's
   * room for whole (a title cut short says nothing).
   */
  _roomCards() {
    if (this.panel) return this.panel.cards();
    if (this.side.hidden) return;
    const over = (card) => card.scrollHeight > card.clientHeight + 1;
    for (const name of ['vote', 'how']) {
      const card = this.cards[name];
      card.classList.remove('tight', 'tighter');
      if (over(card)) card.classList.add('tight');
      if (over(card)) card.classList.add('tighter');
    }
    const board = this.cards.board;
    const rows = [...board.querySelectorAll('.so-ideas li')];
    for (const li of rows) li.hidden = false;
    for (let k = rows.length - 1; k >= 2 && over(board); k--) rows[k].hidden = true;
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
    const panel = into === this.sideBuild && this.panel;
    const caption = panel?.caption;
    const src = source(e);
    const pair = el('div', 'so-pair');
    if (caption) into.firstElementChild.replaceWith(pair);
    else {
      into.textContent = '';
      into.appendChild(pair);
    }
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
      if (this.panel) pic.decoding = 'async';
      pic.alt = '';
      pic.src = src;
      const dates = el('figcaption', 'so-dates', print);
      dated(dates, 'before', e.previous?.time);
      dated(dates, 'after', e.time);
    }
    const what = caption || el('p', 'so-what', into);
    this._set(what, e.text.trim());
    if (panel) panel.picture(what, pair.querySelector('.so-dates'));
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
    if (this.panel) this.panel.resize();
    else this._room();
  }

  /**
   * The strip along the top is one line, however much room the walk has: what's up next, as many
   * of its lines as fit whole beside the vote's clock, from the front of the queue (a line cut
   * short says nothing, and what's furthest off is what can best wait). There's always the first:
   * if that alone is too long for the room it's set a little smaller, though never under the size
   * the rest of the frame keeps to (1.7 hundredths of it), and past that it ends in "…".
   */
  _fit() {
    const b = this.banner;
    const q = this._queue;
    if (!q) return;
    const pad = parseFloat(getComputedStyle(b).paddingLeft) || 0;
    // (The clock isn't in the strip, but it's over its right-hand end: the strip keeps clear of it.)
    b.style.paddingRight = this.pill.hidden ? '' : `${Math.ceil(this.pill.firstElementChild.offsetWidth + pad * 2)}px`;
    b.style.removeProperty('--fit');
    for (const node of q.nodes) {
      node.hidden = false;
      if (node._words) node._words.textContent = node._whole;
    }
    const room = this.queueList.clientWidth;
    let used = 0;
    let up = 0;
    for (const node of q.nodes) {
      // (The first has no dot before it.)
      const wide = node.offsetWidth - (up ? 0 : node.firstElementChild.offsetWidth);
      if (up && used + wide > room) break;
      used += wide;
      up++;
    }
    q.nodes.forEach((node, i) => {
      node.hidden = i >= up;
      node.classList.toggle('first', i === 0);
    });
    if (room > 0 && used > room) {
      b.style.setProperty('--fit', Math.max(STRIP.least, room / used).toFixed(3));
      // (Chat's pick, still too long: it's cut at a word, with "…", and what follows it, "(from chat)", stays.)
      const head = q.nodes[0];
      const left = head._whole?.split(' ') ?? [];
      while (left.length > 1 && head.offsetWidth > room) {
        left.pop();
        // (Not left hanging on a little word: "Street musicians…", not "Street musicians in…".)
        while (left.length > 1 && /^(?:a|an|and|at|by|for|in|of|on|or|the|to|with)$/i.test(left.at(-1))) left.pop();
        head._words.textContent = `${left.join(' ')}…`;
      }
    }
    // (As they read on the screen.)
    this.state.queue = { items: q.items, up: q.nodes.slice(0, up).map((node) => node.textContent.replace(/^ · /, '')) };
  }

  _none() {
    this.state.build = null;
    this.sideBuild.classList.remove('in');
    this._beside(this.chat.live);
  }

  // The showcase, idle preload and panel share a feed picture, including
  // an in-progress decode. A miss must be retried on the next feed read.
  _picture(entry) {
    if (!this._pictures) return fetched(entry);
    const name = entry.image;
    if (!this._pictures.has(name)) {
      const pending = fetched(entry).then(img => {
        if (!img && this._pictures.get(name) === pending) this._pictures.delete(name);
        return img;
      });
      this._pictures.set(name, pending);
    }
    return this._pictures.get(name);
  }

  async _showBuild(i, now) {
    const e = this.entries[i];
    if (!e) return;
    this._swapping = true;
    this._buildAt = now;
    try {
      // (The picture's in hand before anything changes: a build whose picture won't load is passed over.)
      const img = await this._picture(e);
      if (this.entries[i] !== e) return void (this._buildAt = -Infinity); // (the feed changed meanwhile)
      if (!img) {
        // (Passed over for now; the files are read again next time, so a picture missing only while a new build is being put in place comes back.)
        this._key = null;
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
      if (this.panel) {
        // The same layer has already faded out. Start the return fade on
        // a frame boundary without making the browser lay out the new DOM.
        await new Promise(requestAnimationFrame);
        if (this.entries[i] !== e) return void (this._buildAt = -Infinity);
        const next = this.entries[(i + 1) % this.entries.length];
        const preload = () => {
          if (this.entries[i] === e && this.entries.includes(next)) void this._picture(next);
        };
        if (window.requestIdleCallback) window.requestIdleCallback(preload, { timeout: 2000 });
        else setTimeout(preload, 800);
      } else {
        this._room();
        void this.sideBuild.offsetWidth;
      }
      this.sideBuild.classList.add('in');
      this.state.build = this._said(e, i);
    } finally {
      this._swapping = false;
    }
  }

  // ------------------------------------------------------------------ over the walk

  /**
   * "Recently changed" takes the whole screen: the latest few builds one after another, before and
   * after side by side, then back to the walk. Each time it leads with the latest builds. Resolves
   * true when it's over; false if there was nothing to show.
   */
  async show() {
    if (this._showing || !this.entries.length) return false;
    this._showing = true;
    this._cancelled = false;
    this.fresh = false;
    try {
      // The pictures in hand first: the latest few builds that have theirs.
      const all = this.entries;
      const list = [];
      for (let k = 0; k < all.length && list.length < Math.min(PER, all.length); k++) {
        const e = all[k];
        const img = await this._picture(e);
        if (img) list.push([e, img]);
      }
      this._showI = 0;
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
