/**
 * A YouTube channel's live chat, read as it's said (a source: sources.mjs). It only reads, and it
 * reads as nobody: the pages anyone can open without signing in, and the same public polling the
 * chat box on those pages does. No account, no OAuth, no Data API key and so no quota; there's no
 * way in the code to say anything in chat (the one thing it ever posts is "what's been said since
 * here?": ASKS).
 *
 * How it goes:
 *
 *   look    GET /@handle/live. YouTube answers with the watch page of whatever the channel is
 *           streaming now, so the video never has to be given: its id is read from the page
 *           (readLivePage). Not live: it looks again every minute.
 *   open    GET /live_chat?v=<id>, the chat box as a page of its own. From it (readChatPage): the
 *           place to begin reading (a "continuation"; the "Live chat" view, which is everything
 *           said, rather than "Top chat", which leaves some out), and what YouTube's own page
 *           would say of itself when it asks (its client name and version, and the key that's in
 *           every page: read from the page each time, never written here).
 *   read    POST /youtubei/v1/live_chat/get_live_chat with that continuation, over and over. Each
 *           answer (readChat) has what's been said since, the continuation to ask with next, and
 *           how long YouTube would like waited before asking (timeoutMs): that's how long it waits.
 *
 * When the answer has no way to go on, or the place is refused, or the stream turns out to have
 * ended or begun again as another video, it goes back to looking: so a stream that restarts is
 * found again by itself. What can go wrong on the way (YouTube not answering, a page that isn't
 * what it was) is waited out, a little longer each time, and never thrown at whoever started it:
 * another source reading at the same time (platforms.mjs) never knows.
 *
 * What was said before it began listening is never passed on (a chat opens with its last few dozen
 * lines), and nothing is passed on twice, however often YouTube says it again: by the message's
 * own time and id. Only what a chat opens with is ever taken for history; what comes after, in
 * answer to "what's been said since?", is new whatever the clock here says.
 */
import { BOTS, NotConfigured, Source } from './sources.mjs';

/**
 *   origin    where
 *   agent     how it says what it is: a desktop browser, so that it's given the same pages as one
 *   wait      a page or an answer that hasn't come in this long (s) has failed
 *   poll      between asks (s): what YouTube asks for, but never less than `least` or more than
 *             `most`; `usual` if it doesn't say
 *   offline   not live: look again this often (s)
 *   relook    while reading, the channel's looked at again this often (s), in case the stream has
 *             begun again as another video while the old one's chat still answers
 *   backoff   after something's gone wrong, how long before trying again (s): `first`, then `factor`
 *             times as long each time, up to `most`
 *   settled   a chat that was read for this long (s) was a good one: the next wait is `first` again
 *   retries   asks that may fail one after another (YouTube not answering) before it looks afresh
 *   fresh     of what a chat opens with (when it's opened again after a gap), what's older than
 *             this (s) is history: it isn't acted on
 *   seen      how many messages' ids are remembered, so none is passed on twice
 */
export const YOUTUBE = {
  origin: 'https://www.youtube.com',
  agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  wait: 20,
  poll: { least: 1, most: 30, usual: 5 },
  offline: 60,
  relook: 600,
  backoff: { first: 2, factor: 2, most: 120 },
  settled: 60,
  retries: 3,
  fresh: 120,
  seen: 4000,
};

/** The one thing it ever posts: the question "what's been said since here?". Nothing that says anything. */
const ASKS = /^\/youtubei\/v1\/live_chat\/get_live_chat$/;
/** The pages it opens. */
const PAGES = /^\/(?:@[\w.-]{3,30}|channel\/UC[\w-]{22})\/(?:live|streams)$|^\/live_chat$|^\/watch$/;

// ------------------------------------------------------------------ reading what YouTube sends

/**
 * The JSON object that begins at the first "{" at or after `from` in a page, read brace by brace
 * with strings minded (a "}" in something someone typed doesn't end it). null if there isn't one,
 * or it isn't JSON.
 */
export function objectAt(text, from) {
  const begin = text.indexOf('{', from);
  if (from < 0 || begin < 0) return null;
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (let i = begin; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === 92) escaped = true;
      else if (c === 34) quoted = false;
    } else if (c === 34) quoted = true;
    else if (c === 123) depth++;
    else if (c === 125 && --depth === 0) {
      try {
        return JSON.parse(text.slice(begin, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** A page's `ytInitialData`, however the page sets it (`var ytInitialData = {…}`, `window["ytInitialData"] = {…}`). */
export function initialData(html) {
  const m = /(?:var\s+ytInitialData|window\[["']ytInitialData["']\])\s*=\s*/.exec(html);
  return m ? objectAt(html, m.index + m[0].length) : null;
}

/** The first thing of this name anywhere inside, looked for breadth first (so the nearest the top). */
function find(data, name) {
  const line = [data];
  for (let i = 0; i < line.length && i < 200000; i++) {
    const o = line[i];
    if (!o || typeof o !== 'object') continue;
    if (!Array.isArray(o) && Object.hasOwn(o, name)) return o[name];
    for (const v of Array.isArray(o) ? o : Object.values(o)) if (v && typeof v === 'object') line.push(v);
  }
  return null;
}

const VIDEO = /^[\w-]{11}$/;

/**
 * What /@handle/live came back as: { video, live, upcoming, wall }.
 *   video      the id of the stream the channel's page is showing ('' if it's showing none: the
 *              channel isn't streaming, and YouTube gave its ordinary page)
 *   live       and it's on the air now
 *   upcoming   it's one that's been scheduled and hasn't begun
 *   wall       not the page at all: YouTube asked for a consent click, or to prove there's a person
 */
export function readLivePage(html) {
  const text = String(html ?? '');
  const wall = /consent\.(?:youtube|google)\.com|google\.com\/sorry\//.test(text.slice(0, 20000)) && !/ytInitialData/.test(text);
  const canonical = /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/.exec(text)?.[1] ?? '';
  const at = text.indexOf('"videoDetails":');
  const details = at < 0 ? null : objectAt(text, at);
  const video = [details?.videoId, canonical].find((v) => typeof v === 'string' && VIDEO.test(v)) ?? '';
  const upcoming = !!video && details?.isUpcoming === true;
  const live = !!video && !upcoming && (details ? details.isLive === true : /"isLiveNow":true/.test(text));
  return { video, live, upcoming, wall };
}

/** A continuation, whichever kind it's wrapped as: { continuation, wait (ms, or null) }. A replay's isn't one. */
function next(continuations) {
  for (const c of Array.isArray(continuations) ? continuations : []) {
    const d = c?.invalidationContinuationData ?? c?.timedContinuationData ?? c?.reloadContinuationData;
    if (typeof d?.continuation === 'string' && d.continuation) return { continuation: d.continuation, wait: Number.isFinite(Number(d.timeoutMs)) && Number(d.timeoutMs) > 0 ? Number(d.timeoutMs) : null };
  }
  return { continuation: '', wait: null };
}

/**
 * What /live_chat?v=<id> came back as: { continuation, all, plain, key, client: { name, version } }.
 *   continuation   where to begin reading ('' if the page has no chat: it's turned off, or there's
 *                  no such stream)
 *   all            it's the "Live chat" view, everything said. (The page opens on "Top chat", which
 *                  leaves out what YouTube takes for possible spam; the other is the second in its
 *                  menu, whatever language the menu's in. Only the chat's own page is believed about
 *                  that: the watch page has the same menu, with places in it that can't be asked with.)
 *   plain          the view the page opened on, to fall back to if the other is refused ('' if
 *                  that's what `continuation` is already)
 *   key, client    what YouTube's page says of itself when it asks: read from the page's settings
 */
export function readChatPage(html) {
  const text = String(html ?? '');
  const data = initialData(text);
  const own = data?.contents?.liveChatRenderer;
  const chat = own ?? find(data, 'liveChatRenderer');
  const views = own?.header?.liveChatHeaderRenderer?.viewSelector?.sortFilterSubMenuRenderer?.subMenuItems;
  const everything = Array.isArray(views) && views.length > 1 ? next([views[1]?.continuation]).continuation : '';
  const opened = next(chat?.continuations).continuation;
  return {
    continuation: everything || opened,
    all: !!everything,
    plain: everything && opened !== everything ? opened : '',
    key: /"INNERTUBE_API_KEY":"([\w-]{10,80})"/.exec(text)?.[1] ?? '',
    client: { name: /"INNERTUBE_CLIENT_NAME":"([\w ]{1,40})"/.exec(text)?.[1] ?? 'WEB', version: /"INNERTUBE_CLIENT_VERSION":"([\w.-]{3,40})"/.exec(text)?.[1] ?? '' },
  };
}

/** What was typed, from the pieces YouTube sends it in: the words, and the ordinary emoji among them (a channel's own pictures are left out). */
export function words(message) {
  if (typeof message?.simpleText === 'string') return message.simpleText.replace(/\s+/g, ' ').trim();
  let out = '';
  for (const run of Array.isArray(message?.runs) ? message.runs : []) {
    if (typeof run?.text === 'string') out += run.text;
    else if (run?.emoji) out += run.emoji.isCustomEmoji || typeof run.emoji.emojiId !== 'string' || run.emoji.emojiId.length > 16 ? ' ' : run.emoji.emojiId;
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** One thing added to the chat, if it's somebody saying something: { id, user, name, text, at (ms, or null) }. A notice, a membership, a sticker: null. */
function said(item) {
  const r = item?.liveChatTextMessageRenderer ?? item?.liveChatPaidMessageRenderer;
  if (!r || typeof r.id !== 'string' || !r.id) return null;
  const text = words(r.message);
  if (!text) return null;
  const name = words(r.authorName);
  // (A person is their channel, which is theirs alone and doesn't change; the name on it can be anyone's.)
  const user = typeof r.authorExternalChannelId === 'string' && r.authorExternalChannelId ? r.authorExternalChannelId : name.toLowerCase();
  if (!user) return null;
  const usec = Number(r.timestampUsec);
  return { id: r.id, user, name, text, at: Number.isFinite(usec) && usec > 0 ? Math.round(usec / 1000) : null };
}

/**
 * An answer from get_live_chat: { continuation, wait, messages, why }.
 *   continuation   what to ask with next ('' if there's no going on: `why` says)
 *   wait           how long YouTube would like waited first (ms), or null
 *   messages       what's been said, oldest first: [{ id, user, name, text, at }]
 */
export function readChat(body) {
  const chat = body?.continuationContents?.liveChatContinuation;
  if (!chat || typeof chat !== 'object') {
    const error = body?.error;
    return { continuation: '', wait: null, messages: [], why: error ? `YouTube refused (${error.status ?? error.code ?? 'an error'})` : 'the answer had no chat in it' };
  }
  const messages = [];
  for (const action of Array.isArray(chat.actions) ? chat.actions : []) {
    const m = said(action?.addChatItemAction?.item);
    if (m) messages.push(m);
  }
  const to = next(chat.continuations);
  return { ...to, messages, why: to.continuation ? '' : 'the chat gave no way to go on (the stream may have ended)' };
}

// ------------------------------------------------------------------ the source

/** Why something failed, in a few words. */
const reason = (e) => (e?.status ? `HTTP ${e.status}` : e?.name === 'AbortError' || e?.name === 'TimeoutError' ? 'no answer in time' : (e?.cause?.code ?? e?.code ?? e?.message ?? 'it failed'));
const seconds = (s) => (s < 10 ? s.toFixed(1) : String(Math.round(s)));

/**
 * A channel's live chat on YouTube, read as it's said.
 *
 *   new YouTubeSource({ channel: '@somechannel', log: (line) => … })
 *
 * `channel`: its handle ("@name"), its id ("UC…"), or its address. `state`: 'idle' | 'looking' |
 * 'offline' | 'reading' | 'waiting' (to try again) | 'stopped'. `video`: the stream it's reading.
 * `counts`: { looks, opens, polls, messages, old (history, not passed on), repeats, errors, drops }.
 * `fetch`, `now` and the times are the world's and YOUTUBE's unless given (the checks give a
 * YouTube of their own, and shorter times).
 */
/**
 * The channel's streams page: the live stream whose title names `city` ('sf' or 'norfolk').
 * { video, live, wall }. Both streams are on one channel, and the channel's /live page is only one of them.
 */
export function liveForCity(html, city) {
  const text = String(html ?? '');
  const wall = /consent\.(?:youtube|google)\.com|google\.com\/sorry\//.test(text.slice(0, 20000)) && !/ytInitialData/.test(text);
  const want = city === 'norfolk' ? /norfolk/i : /san francisco/i;
  const other = city === 'norfolk' ? /san francisco/i : /norfolk/i;
  for (const part of text.split('"lockupViewModel"').slice(1)) {
    const vid = /i\.ytimg\.com\/vi\/([\w-]{11})\//.exec(part)?.[1];
    if (!vid) continue;
    const live = part.includes('THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE"');
    const title = /"content":"([^"]{5,200})"/.exec(part)?.[1] ?? '';
    if (live && want.test(title) && !other.test(title)) return { video: vid, live: true, wall };
  }
  return { video: '', live: false, wall };
}

export class YouTubeSource extends Source {
  constructor({ channel = '', fetch: fetcher = globalThis.fetch, log = () => {}, random = Math.random, now = Date.now, ...times } = {}) {
    super();
    /** Where its messages are from: everything it hears says so. */
    this.platform = 'youtube';
    let given = String(channel ?? '').trim().replace(/^https?:\/\/(?:www\.|m\.)?youtube\.com\//i, '').replace(/^channel\//i, '');
    /**
     * One video by its id (`video:ID`, or a watch address), or one city's live stream on a channel that
     * has several (`@handle:norfolk`, `@handle:sf`: the live one on the channel's streams page whose
     * title names that city, found again if it restarts as another video).
     */
    this.video_ = '';
    this.city = '';
    const watch = /^(?:watch\?v=|video:)([\w-]{11})$/.exec(given);
    if (watch) this.video_ = watch[1];
    const pick = /^(.*[^:]):(sf|norfolk)$/i.exec(given);
    if (pick && !watch) {
      given = pick[1];
      this.city = pick[2].toLowerCase();
    }
    if (!this.video_) given = given.replace(/\/(?:live|streams|featured|videos)?\/?$/i, '');
    const id = /^UC[\w-]{22}$/.test(given) ? given : '';
    const handle = id || this.video_ ? '' : `@${given.replace(/^@/, '')}`;
    /** There's a channel to read, by a name that could be one. */
    this.configured = !!this.video_ || !!id || /^@[\w.-]{3,30}$/.test(handle);
    this.channel = this.video_ ? `video ${this.video_}` : id || (this.configured ? handle : '');
    this.path = this.video_ ? '/watch' : this.city ? (id ? `/channel/${id}/streams` : `/${handle}/streams`) : id ? `/channel/${id}/live` : `/${handle}/live`;
    const t = { ...YOUTUBE, ...times };
    this.origin = String(t.origin).replace(/\/+$/, '');
    this.agent = t.agent;
    this.wait = t.wait;
    this.poll = { ...YOUTUBE.poll, ...times.poll };
    this.offline = t.offline;
    this.relook = t.relook;
    this.backoff = { ...YOUTUBE.backoff, ...times.backoff };
    this.settled = t.settled;
    this.retries = t.retries;
    this.fresh = t.fresh;
    this.most = t.seen;
    this.fetch = fetcher;
    this.log = log;
    this.random = random;
    this.now = now;
    this.state = 'idle';
    this.video = '';
    /** How long it's waiting between asks just now (s). */
    this.every = 0;
    this.counts = { looks: 0, opens: 0, polls: 0, messages: 0, old: 0, repeats: 0, errors: 0, drops: 0 };
    this.fails = 0;
    this.ids = new Set();
    this.stopped = true;
    /** Which start this is: a run that isn't the latest is over. */
    this.run = 0;
    this.timer = null;
    this.wake = null;
    this.asking = null;
    this.note = '';
  }

  /** What it is, for the log. */
  get name() {
    return `YouTube live chat, ${this.channel} (read-only)`;
  }

  /** How it's doing, in a line. Nobody's name, and nothing anyone said. */
  status() {
    const c = this.counts;
    const where = this.state === 'reading' ? `reading video ${this.video}, asking every ${seconds(this.every)} s` : this.state;
    return `YouTube ${this.channel}: ${where}, ${c.polls} poll${c.polls === 1 ? '' : 's'}, ${c.messages} message${c.messages === 1 ? '' : 's'} heard, ${c.errors} error${c.errors === 1 ? '' : 's'}`;
  }

  /** Is it in a live chat and hearing what's said? */
  get reading() {
    return this.state === 'reading';
  }

  start(say) {
    if (!this.configured) throw new NotConfigured('YouTube needs a channel to read: --source=youtube:@handle');
    if (typeof this.fetch !== 'function') throw new NotConfigured('YouTube can only be read where there is fetch (Node 18 or later)');
    if (!this.stopped) return;
    this.say = say;
    this.stopped = false;
    /** From now: what was said before isn't this run's to act on. */
    this.since = this.now();
    const mine = ++this.run;
    // (Whatever happens in there, it isn't this caller's problem, or any other source's.)
    this._run(() => this.stopped || this.run !== mine).catch((e) => this._log(`YouTube live chat: reading stopped (${reason(e)})`));
  }

  stop() {
    this.stopped = true;
    this.state = 'stopped';
    clearTimeout(this.timer);
    this.timer = null;
    this.wake?.();
    try {
      this.asking?.abort();
    } catch {}
  }

  _log(line) {
    try {
      this.log(line);
    } catch {}
  }

  /** Waits (s), unless it's stopped first. */
  _sleep(s) {
    if (this.stopped) return Promise.resolve();
    return new Promise((done) => {
      this.wake = () => {
        this.wake = null;
        done();
      };
      this.timer = setTimeout(this.wake, Math.max(0, s) * 1000);
    });
  }

  /** One request to YouTube: a page it may open, or the one question it may ask. The text of the answer. */
  async _fetch(pathname, { query = {}, body = null } = {}) {
    if (body === null ? !PAGES.test(pathname) : !ASKS.test(pathname)) throw new Error(`not asked of YouTube (this only reads): ${body === null ? 'GET' : 'POST'} ${pathname}`);
    const url = new URL(this.origin + pathname);
    for (const [k, v] of Object.entries(query)) if (v !== '' && v !== undefined && v !== null) url.searchParams.set(k, v);
    const control = new AbortController();
    this.asking = control;
    const timer = setTimeout(() => control.abort(), this.wait * 1000);
    try {
      // (The cookie says the consent question's been answered, with "no": it's nobody's, and without it some places get that question and not the page.)
      const headers = { 'user-agent': this.agent, 'accept-language': 'en-US,en;q=0.9', cookie: 'SOCS=CAI; CONSENT=YES+1' };
      const ask = this.fetch;
      const res = await ask(String(url), body === null ? { method: 'GET', headers, signal: control.signal } : { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: control.signal });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
      return await res.text();
    } finally {
      clearTimeout(timer);
      if (this.asking === control) this.asking = null;
    }
  }

  /** Is the channel streaming, and what? */
  async _look() {
    this.counts.looks++;
    if (this.video_) {
      const page = readLivePage(await this._fetch('/watch', { query: { v: this.video_ } }));
      if (page.wall) throw new Error("YouTube asked for a person's click instead of giving the page");
      return { ...page, video: page.video || this.video_ };
    }
    if (this.city) {
      const found = liveForCity(await this._fetch(this.path), this.city);
      if (found.wall || !found.video) return { video: '', live: false, upcoming: false, wall: found.wall };
      const page = readLivePage(await this._fetch('/watch', { query: { v: found.video } }));
      if (page.wall) throw new Error("YouTube asked for a person's click instead of giving the page");
      return { ...page, video: found.video, live: page.live || found.live };
    }
    const page = readLivePage(await this._fetch(this.path));
    if (page.wall) throw new Error("YouTube asked for a person's click instead of giving the page");
    return page;
  }

  
  /** The chat of this stream: where to begin reading it, and what to ask as. */
  async _open(video) {
    return readChatPage(await this._fetch('/live_chat', { query: { v: video, is_popout: 1 } }));
  }

  /** "What's been said since here?" */
  async _ask(chat, continuation) {
    const text = await this._fetch('/youtubei/v1/live_chat/get_live_chat', {
      query: { key: chat.key, prettyPrint: 'false' },
      body: { context: { client: { clientName: chat.client.name, clientVersion: chat.client.version, hl: 'en', gl: 'US' } }, continuation },
    });
    try {
      return JSON.parse(text);
    } catch {
      // (Not the parser's own words: they quote what couldn't be read, and that may be something someone typed.)
      throw new Error("an answer that wasn't JSON");
    }
  }

  /** Said once, not every minute. */
  _quiet(line) {
    if (this.note === line) return;
    this.note = line;
    this._log(line);
  }

  /** Looks, opens, reads; and when that ends, for whatever reason, looks again. `over()`: this run's been stopped. */
  async _run(over) {
    while (!over()) {
      let began = 0;
      try {
        if (this.state !== 'offline') this.state = 'looking';
        const found = await this._look();
        if (over()) return;
        const chat = found.live ? await this._open(found.video) : null;
        if (over()) return;
        if (!chat?.continuation) {
          this.state = 'offline';
          this.video = '';
          this.fails = 0;
          this._quiet(
            chat
              ? `YouTube live chat: ${this.channel} is live (video ${found.video}) but there's no chat to read on it; looking again every ${seconds(this.offline)} s`
              : `YouTube live chat: ${this.channel} isn't live just now${found.upcoming ? ' (a stream is scheduled)' : ''}; looking again every ${seconds(this.offline)} s`,
          );
          await this._sleep(this.offline * (0.9 + this.random() * 0.2));
          continue;
        }
        this.note = '';
        this.video = found.video;
        this.state = 'reading';
        this.counts.opens++;
        began = this.now();
        this._log(`YouTube live chat: ${this.channel} is live (video ${found.video}); reading its chat${chat.all ? '' : ' (the "Top chat" view: the full one wasn\'t offered)'}, as nobody and read-only`);
        const why = await this._read(chat, over);
        if (over()) return;
        this.counts.drops++;
        if (this.now() - began >= this.settled * 1000) this.fails = 0;
        await this._again(why);
      } catch (e) {
        if (over()) return;
        this.counts.errors++;
        if (began && this.now() - began >= this.settled * 1000) this.fails = 0;
        await this._again(`${began ? 'reading failed' : "couldn't look"} (${reason(e)})`);
      }
    }
  }

  /** Try again in a while: a couple of seconds at first, then twice as long each time, up to a couple of minutes. */
  async _again(why) {
    const { first, factor, most } = this.backoff;
    const wait = Math.min(most, first * factor ** this.fails) * (0.75 + this.random() * 0.5);
    this.fails++;
    this.state = 'waiting';
    this._log(`YouTube live chat: ${why}; looking again in ${seconds(wait)} s (try ${this.fails})`);
    await this._sleep(wait);
  }

  /** Reads a chat for as long as it can be read. Resolves why it couldn't be any longer ('' if stopped). */
  async _read(chat, over) {
    let { continuation } = chat;
    let failed = 0;
    let first = true;
    let looked = this.now();
    for (;;) {
      let body;
      try {
        body = await this._ask(chat, continuation);
      } catch (e) {
        if (over()) return '';
        this.counts.errors++;
        if ([400, 401, 403, 404, 410].includes(e?.status)) {
          // (The full view was refused before anything was read: the view the page opened on is tried.)
          if (first && chat.plain && continuation !== chat.plain) {
            continuation = chat.plain;
            this._log(`YouTube live chat: the "Live chat" view was refused (HTTP ${e.status}); reading the "Top chat" view`);
            continue;
          }
          // (The place in the chat isn't good any more, or the chat's gone: there's nothing to ask again with.)
          return `its place in the chat was refused (HTTP ${e.status})`;
        }
        if (++failed > this.retries) return `the chat stopped answering (${reason(e)})`;
        const wait = Math.min(this.backoff.most, this.backoff.first * this.backoff.factor ** (failed - 1));
        this._log(`YouTube live chat: an ask failed (${reason(e)}); asking again in ${seconds(wait)} s (${failed} of ${this.retries})`);
        await this._sleep(wait);
        if (over()) return '';
        continue;
      }
      if (over()) return '';
      failed = 0;
      this.counts.polls++;
      const got = readChat(body);
      this._hear(got.messages, first);
      first = false;
      if (!got.continuation) return got.why;
      continuation = got.continuation;
      this.every = Math.min(this.poll.most, Math.max(this.poll.least, (got.wait ?? this.poll.usual * 1000) / 1000));
      await this._sleep(this.every);
      if (over()) return '';
      // (Now and then: is this still the stream? One that's begun again is another video, and the old one's chat may go on answering.)
      if (this.now() - looked >= this.relook * 1000) {
        looked = this.now();
        const found = await this._look().catch(() => null);
        if (over()) return '';
        if (found && found.video !== this.video) return found.live ? `the stream has begun again as another video (${found.video})` : 'the stream has ended';
      }
    }
  }

  /**
   * What's been said, passed on: once each. `first`: it's what the chat opened with, which is its
   * last few dozen lines whenever they were said: of those, not what was said before this began, or
   * too long ago to act on now (a vote in a round that's since closed).
   */
  _hear(messages, first) {
    for (const m of messages) {
      if (this.ids.has(m.id)) {
        this.counts.repeats++;
        continue;
      }
      this.ids.add(m.id);
      // (The oldest are forgotten, a quarter at a time: they're far behind what YouTube repeats.)
      if (this.ids.size > this.most) {
        for (const old of this.ids) {
          if (this.ids.size <= this.most * 0.75) break;
          this.ids.delete(old);
        }
      }
      const now = this.now();
      // (One with no time on it, in what a chat opens with, is taken for history.)
      if (first && ((m.at ?? 0) < this.since || now - m.at > this.fresh * 1000)) {
        this.counts.old++;
        continue;
      }
      if (BOTS.has(m.name.toLowerCase().replace(/\s+/g, ''))) continue;
      this.counts.messages++;
      try {
        this.say?.({ platform: this.platform, user: m.user, text: m.text, time: now, id: m.id });
      } catch (e) {
        this._log(`YouTube live chat: a message couldn't be passed on (${reason(e)})`);
      }
    }
  }
}
