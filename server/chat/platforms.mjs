/**
 * Every place the stream is shown has a chat, and they're all one chat here: what's said in any of
 * them goes the same way (service.mjs: the same votes, the same ideas for the street and for the
 * avatar, the same filters), and all that's kept of where it came from is the platform's name, so
 * that somebody called "sam" on one isn't taken for the "sam" on another.
 *
 *   PLATFORMS        which there are, and how each is read. A new one is a source (sources.mjs: start,
 *                    stop, round; every message says its `platform`) and a line here
 *   wanted(args)     which chats the command line asked for: [{ platform, target }]
 *   open(spec, …)    the source for one of them
 *   Many             several sources read as one. Each is on its own: one that can't connect, or
 *                    throws, or goes away for an hour, changes nothing for the others
 */
import { NotConfigured, Source, TwitchSource } from './sources.mjs';
import { YouTubeSource } from './youtube.mjs';
import { XChatSource } from './xchat.mjs';

export const PLATFORMS = {
  twitch: { name: 'Twitch', as: 'twitch:channel', open: (target, options) => new TwitchSource({ channel: target, ...options }) },
  youtube: { name: 'YouTube', as: 'youtube:@handle', open: (target, options) => new YouTubeSource({ channel: target, ...options }) },
  x: { name: 'X', as: 'x:sf or x:norfolk', open: (target, options) => new XChatSource({ city: target, ...options }) },
};

/**
 * Which chats are to be read, from the command line's --source= (as often as it's given) and
 * --sources= (several, with commas): each "platform:which" ("twitch:somechannel",
 * "youtube:@somechannel"). The older way is still read: --source=twitch with the channel by itself in
 * --channel=. The same one asked for twice is one. Throws NotConfigured for a platform there isn't.
 */
export function wanted({ source = [], sources = [], channel = '' } = {}) {
  const asked = [...[source].flat(), ...[sources].flat().flatMap((s) => (typeof s === 'string' ? s.split(',') : []))].filter((s) => typeof s === 'string').map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const one of asked) {
    const cut = one.indexOf(':');
    const platform = (cut < 0 ? one : one.slice(0, cut)).trim().toLowerCase();
    let target = cut < 0 ? '' : one.slice(cut + 1).trim();
    if (!Object.hasOwn(PLATFORMS, platform)) throw new NotConfigured(`"${platform}" isn't a chat that can be read. There are: ${Object.values(PLATFORMS).map((p) => p.as).join(', ')}`);
    if (!target && platform === 'twitch' && typeof channel === 'string') target = channel.trim();
    const same = (t) => t.replace(/^[#@]/, '').toLowerCase();
    if (!out.some((o) => o.platform === platform && same(o.target) === same(target))) out.push({ platform, target });
  }
  return out;
}

/** The source for one of them. `options` are the source's own (a log, and for the checks a YouTube or a Twitch of their own). */
export function open({ platform, target }, options = {}) {
  if (!Object.hasOwn(PLATFORMS, platform)) throw new NotConfigured(`"${platform}" isn't a chat that can be read`);
  return PLATFORMS[platform].open(target, options);
}

/**
 * Several sources read as one: what any of them hears is passed on, marked with where it's from.
 * They're started one by one and each is on its own after that. Before any is started they're all
 * looked at, and if one hasn't what it needs (no channel) none starts: that's a mistake in how it
 * was asked for, and it's said at once (NotConfigured). Anything else a source does wrong, at the
 * start or later, is its own trouble: it's logged, and the others go on.
 */
export class Many extends Source {
  constructor(sources = [], { log = () => {} } = {}) {
    super();
    this.sources = sources.filter(Boolean);
    this.log = log;
    /** How many messages came from each platform. */
    this.heard = {};
  }

  /** What they are, for the log: "Twitch chat, #a (read-only) and YouTube live chat, @b (read-only)". */
  get name() {
    const names = this.sources.map((s) => s.name ?? s.constructor.name);
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? 'nothing');
  }

  /** How each is doing, a line each. */
  status() {
    return this.sources.map((s) => (typeof s.status === 'function' ? s.status() : `${s.constructor.name}: ${s.state ?? 'going'}`));
  }

  /** Has each what it needs to start (a channel)? Throws NotConfigured, in the source's own words, for the first that hasn't. Nothing is started. */
  check() {
    for (const s of this.sources) {
      if (s.configured !== false) continue;
      // (It says what it's missing, by refusing to start.)
      try {
        s.start(() => {});
      } catch (e) {
        if (e instanceof NotConfigured) throw e;
      }
      try {
        s.stop();
      } catch {}
      throw new NotConfigured(`${s.name ?? s.constructor.name} hasn't what it needs to start`);
    }
  }

  start(say) {
    this.check();
    for (const s of this.sources) {
      const platform = s.platform ?? '';
      const pass = (message) => {
        const from = message?.platform ?? platform;
        this.heard[from] = (this.heard[from] ?? 0) + 1;
        try {
          say(from ? { ...message, platform: from } : message);
        } catch (e) {
          this._log(`a message from ${s.name ?? (from || 'a source')} couldn't be dealt with: ${e?.message ?? e}`);
        }
      };
      try {
        s.start(pass);
      } catch (e) {
        if (e instanceof NotConfigured) throw e;
        this._log(`${s.name ?? s.constructor.name} couldn't be started (${e?.message ?? e}); the rest go on without it`);
      }
    }
  }

  stop() {
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {}
    }
  }

  round(round) {
    for (const s of this.sources) {
      try {
        s.round(round);
      } catch (e) {
        this._log(`${s.name ?? s.constructor.name} couldn't be told of the round (${e?.message ?? e})`);
      }
    }
  }

  _log(line) {
    try {
      this.log(line);
    } catch {}
  }
}
