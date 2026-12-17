/**
 * Where chat comes from. A source is anything with these:
 *
 *   start(say)     begin; call say({ user, text, time }) for each message (time in ms; now if left out)
 *   stop()         end
 *   round(round)   told when a round of voting opens or closes (a source may do nothing with it)
 *
 * There are two. FakeFeed replays a file of sample messages, for building and testing with. Twitch
 * is a stub: it has nothing to connect with, and no code that connects. Nothing here goes live.
 */
import { readFileSync } from 'node:fs';

export class Source {
  // eslint-disable-next-line no-unused-vars
  start(say) {
    throw new Error('a source has to say how it starts');
  }
  stop() {}
  // eslint-disable-next-line no-unused-vars
  round(round) {}
}

/** A small repeatable random number, so a fake crowd votes the same way every run. */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A JSONL file of chat: one {"t": seconds from the start, "user": "…", "text": "…"} a line. Lines that aren't that are skipped. */
export function readFeed(file) {
  const out = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('//')) continue;
    try {
      const m = JSON.parse(line);
      if (typeof m.text === 'string' && typeof m.user === 'string') out.push({ t: Number.isFinite(m.t) ? m.t : 0, user: m.user, text: m.text });
    } catch {}
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * The fake chat: a file of sample messages said at their times (`speed` times as fast; over again
 * from the top if `loop`), and a made-up crowd of `crowd` viewers who vote while a round is open,
 * leaning toward the first option.
 */
export class FakeFeed extends Source {
  constructor({ file, speed = 1, loop = false, crowd = 0, seed = 7 } = {}) {
    super();
    this.messages = readFeed(file);
    this.speed = Math.max(0.01, speed);
    this.loop = loop;
    this.crowd = crowd;
    this.random = dice(seed);
    this.timers = new Set();
    this.lap = 0;
  }

  _later(ms, fn) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  start(say) {
    this.say = say;
    this._play();
  }

  _play() {
    const end = this.messages.at(-1)?.t ?? 0;
    for (const m of this.messages) this._later((m.t * 1000) / this.speed, () => this.say({ user: m.user, text: m.text, time: Date.now() }));
    if (this.loop && this.messages.length)
      this._later(((end + 20) * 1000) / this.speed, () => {
        this.lap++;
        this._play();
      });
  }

  /** A round's open: the crowd votes over the length of it, a few of them changing their minds. */
  round(round) {
    if (!this.crowd || round.state !== 'open' || !this.say) return;
    const span = Math.max(1000, round.ends - Date.now() - 1500);
    const options = round.options.length;
    for (let i = 0; i < this.crowd; i++) {
      const user = `viewer_${round.id}_${i}`;
      const r = this.random();
      const pick = r < 0.5 ? 1 : r < 0.8 ? Math.min(2, options) : options;
      this._later(this.random() ** 0.7 * span, () => this.say({ user, text: `!${pick}`, time: Date.now() }));
      if (this.random() < 0.12) this._later(this.random() * span, () => this.say({ user, text: `!${1 + Math.floor(this.random() * options)}`, time: Date.now() }));
    }
  }

  stop() {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
  }
}

/** A line of Twitch chat as its IRC server sends it, read: { user, text }, or null if it isn't someone saying something. (No network: just the reading.) */
export function readIrc(line) {
  const m = /^(?:@\S+ )?:([a-z0-9_]{1,25})!\S+ PRIVMSG #\S+ :(.*)$/i.exec(String(line ?? '').replace(/\r?\n$/, ''));
  return m ? { user: m[1].toLowerCase(), text: m[2] } : null;
}

export class NotConfigured extends Error {}

/**
 * Twitch chat: NOT CONNECTED. This is the place for an IRC or EventSub reader, and that's all it
 * is: there is no socket here, no address to connect to, and no credentials are read. start()
 * refuses. (When it is written, it wants a channel name and a token from the environment, never
 * from a file in the repository, and it only ever reads.)
 */
export class TwitchSource extends Source {
  constructor({ channel = '' } = {}) {
    super();
    this.channel = channel;
    this.configured = false;
  }

  start() {
    throw new NotConfigured('Twitch is not set up in this build: there are no credentials, and nothing connects. Use the fake feed.');
  }
}
