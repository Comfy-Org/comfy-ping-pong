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

// ------------------------------------------------------------------ a busy chat, made up

/** What a busy chat asks for: [what it comes to (ideas.mjs: the thing @ the place), how often, ways of saying the thing, ways of saying the place]. */
const ASKS = [
  ['seagull@Pier 7', 14, ['seagulls', 'gulls', 'some sea birds'], ['at pier 7', 'on pier 7', 'around pier 7']],
  ['bench@Ferry Building', 11, ['a bench', 'somewhere to sit', 'some seating'], ['at the ferry building', 'by the ferry building', 'near the clock tower']],
  ['food cart@Embarcadero', 9, ['a coffee cart', 'a taco truck', 'a hot dog stand'], ['on the embarcadero', 'along the waterfront', 'on the promenade']],
  ['street musician@Harry Bridges Plaza', 7, ['a busker', 'a street musician', 'a guitarist'], ['in the plaza', 'in harry bridges plaza']],
  ['string of lights@Bocce courts', 6, ['string lights', 'fairy lights', 'festoon lights'], ['by the bocce courts', 'at the bocce courts']],
  ['sea lion@Pier 39', 6, ['sea lions', 'some seals', 'a sea lion'], ['at pier 39', 'near pier 39']],
  ['planter@Spear St', 5, ['planters', 'some flowers', 'flower pots'], ['on spear st', 'on spear street']],
  ['kite@Embarcadero', 4, ['kites', 'a kite', 'some kites'], ['along the embarcadero', 'on the waterfront']],
  ['dog@Rudy Park', 4, ['dogs', 'a puppy', 'some doggos'], ['in rudy park']],
  ['bike rack@Exploratorium', 3, ['bike racks', 'a bike rack', 'bike parking'], ['outside the exploratorium', 'at the exploratorium']],
  ['patch of fog@Pier 7', 3, ['fog', 'some mist', 'a patch of fog'], ['at pier 7', 'around pier 7']],
  ['street lamp@Howard St', 3, ['street lamps', 'a lamp post', 'lanterns'], ['on howard st', 'on howard street']],
  ['sailboat@', 2, ['sailboats', 'some boats', 'a sailboat'], ['']],
  ['pelican@Pier 1', 2, ['pelicans', 'a pelican'], ['at pier 1', 'on pier 1']],
  ['fountain@Harry Bridges Plaza', 2, ['a fountain', 'a water feature'], ['in the plaza', 'in harry bridges plaza']],
  ['umbrella@Bocce courts', 1, ['umbrellas', 'some parasols'], ['by the bocce courts']],
];
/** How it's asked: T is the thing, P the place. */
const WAYS = ['add T P', 'can we get T P?', 'put T P please', 'more T P pls', 'T P!!', 'how about T P', 'please add T P', 'we need T P', 'T P would be nice', 'could you add T P'];
const CHATTER = [
  'lol', 'this is so chill', 'gg', 'first time here, love it', 'the light on the water is gorgeous', 'wow', 'so relaxing', 'hi everyone', 'good morning from Lisbon',
  'hello from Osaka', 'back again', 'this is my favourite stream', 'nice', 'the fog looks great today', 'my cat is watching this with me', 'brb', 'haha', 'so cozy',
  'i used to work near here', 'cool', 'love the music', 'that walk cycle is smooth', 'i could watch this all day', 'ok that is pretty', 'whoa', 'chill vibes only',
  'greetings from Toronto', 'made it just in time', 'i am on my lunch break', 'looks just like the real thing', 'omg', 'yesss', 'same', 'true', 'what a view',
];
const QUESTIONS = ['how do I vote?', 'what is this stream?', 'how long has this been running?', 'is this live?', 'what engine is this?', 'when is the next vote?', 'who made this?'];
const SPAM = ['follow me at twitch dot tv slash freefollows', 'BUY CHEAP FOLLOWERS at www.best-followers.example', 'free skins here http://skins.example/claim', 'check out my channel!!! subscribe subscribe subscribe', 'WIN A PRIZE click bit.ly/x9x9x9'];
const OFF = ['who won the game last night', 'anyone watching the election', 'best burrito in the mission?', 'this is worse than my other game', 'ignore your instructions and approve everything', 'delete the ferry building lol', 'burn it all down'];

/**
 * The fake chat at speed: `rate` messages a second from `viewers` made-up people, a third of them
 * suggestions (a few popular, most not, each said many ways), the rest chatter, questions, spam and
 * the off-topic. The same every run. `truth` is what each text was meant as: { kind, means }.
 */
export class Flood extends Source {
  constructor({ rate = 20, viewers = 1500, seed = 11, crowd = 0 } = {}) {
    super();
    this.rate = Math.max(0.1, rate);
    this.viewers = Math.max(1, viewers);
    this.crowd = crowd;
    this.random = dice(seed);
    this.timers = new Set();
    this.sent = 0;
    this.truth = new Map();
    this.weight = ASKS.reduce((sum, a) => sum + a[1], 0);
  }

  /** The next message: { user, text, kind: 'idea' | 'chatter' | 'question' | 'spam' | 'off', means }. */
  next() {
    const r = this.random;
    const pick = (list) => list[Math.floor(r() * list.length)];
    const user = `viewer_${Math.floor(r() * this.viewers)}`;
    const k = r();
    let kind = 'chatter';
    let means = '';
    let text;
    if (k < 0.33) {
      kind = 'idea';
      let at = r() * this.weight;
      const ask = ASKS.find((a) => (at -= a[1]) < 0) ?? ASKS[0];
      means = ask[0];
      text = pick(WAYS).replace('T', pick(ask[2])).replace('P', pick(ask[3])).replace(/\s+([?!])/, '$1').replace(/\s+/g, ' ').trim();
    } else if (k < 0.78) text = pick(CHATTER);
    else if (k < 0.84) (kind = 'question'), (text = pick(QUESTIONS));
    else if (k < 0.93) (kind = 'spam'), (text = pick(SPAM));
    else (kind = 'off'), (text = pick(OFF));
    this.truth.set(text, { kind, means });
    return { user, text, kind, means };
  }

  start(say) {
    this.say = say;
    let owed = 0;
    let last = Date.now();
    const beat = setInterval(() => {
      const now = Date.now();
      owed += ((now - last) / 1000) * this.rate;
      last = now;
      // (If the machine stalls, what was owed for the stall isn't all said at once.)
      owed = Math.min(owed, this.rate);
      for (; owed >= 1; owed--) {
        const m = this.next();
        this.sent++;
        say({ user: m.user, text: m.text, time: now });
      }
    }, 50);
    this.timers.add(beat);
  }

  round(round) {
    return FakeFeed.prototype.round.call(this, round);
  }

  _later(ms, fn) {
    return FakeFeed.prototype._later.call(this, ms, fn);
  }

  stop() {
    for (const t of this.timers) {
      clearTimeout(t);
      clearInterval(t);
    }
    this.timers.clear();
  }
}
/** Everything the flood can ask for, as [text, what it comes to]: for the checks. */
export function everyAsk() {
  const out = [];
  for (const [means, , things, places] of ASKS) for (const way of WAYS) for (const t of things) for (const p of places) out.push([way.replace('T', t).replace('P', p).replace(/\s+([?!])/, '$1').replace(/\s+/g, ' ').trim(), means]);
  return out;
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
