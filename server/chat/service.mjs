/**
 * The chat service: what's said in chat goes in (sources.mjs), and out come a backlog of ideas,
 * rounds of voting, and at most a few briefs a day.
 *
 *   a vote ("!2")       counted at once, one a person a round. No model.
 *   a command ("!dance") the avatar does it, there and then, if nothing of the kind has been done
 *                       for a while: one for the whole chat every so often (emotes.mjs). No model.
 *   anything else       sorted on the spot where it can be, with no model:
 *                         one person saying a lot           not read (FLOOD)
 *                         one person, an idea just counted  not read (RATE: an idea a person in two minutes)
 *                         plainly spam, or worse            dropped (the rules: classify.mjs screen)
 *                         asks for what's been built        not an idea: the page says what to type
 *                                                           instead ("teach him to dance": !dance)
 *                         the same words as a moment ago    what was made of them then
 *                         exactly an idea that's open       one more for it
 *                       and what's left waits in a line for the decision model, which is slow
 *                       (about a second a message). The line is short and taken a few at a time;
 *                       when it's full, one of those waiting, any of them, is let go for each
 *                       that comes (config.mjs: QUEUE). Hearing the next thing never waits.
 *   the model's verdict   accept   onto the backlog, like with like by what's meant (ideas.mjs).
 *                                  Unless it's for something permanent (a bench, a fountain, a
 *                                  street lamp: words.mjs, FIXTURES): that's read for what it is
 *                                  and goes onto the "needs Matt" list in fixed words, never the
 *                                  backlog, a vote or a brief
 *                         drop     flagged; forgotten
 *                         review   onto the "needs Matt" list, and not the backlog
 *                         ignore   chatter or a question
 *   every so often      a round: the three with most people behind them lately, "vote !1 !2 !3"
 *                       (vote.mjs). The rest stay, and gather support, and go after a few hours
 *                       with nobody mentioning them. With two ideas it's a vote between the two;
 *                       with one, there's nothing to vote between and it's chat's pick as it
 *                       stands; with none, the next round is a whole wait away
 *   chat's pick         a round's winner, or the one idea there was: checked, and built without
 *                       asking only if it passes everything (winner.mjs); if not, it's Matt's
 *
 * What it writes:
 *
 *   public/stream/ideas.json, vote.json   for the stream page (and dist/stream, if there's a build).
 *                                         Ideas in fixed words, and counts. No one's name, and
 *                                         nothing anyone typed. With them, in ideas.json: `action`,
 *                                         the last thing chat made the avatar do ({ id, cmd, at,
 *                                         cooldownUntil }), and `acks`, what's just been taken note
 *                                         of, for a line in the panel (emotes.mjs)
 *   var/chat/state.json                   to carry on from after a restart
 *   var/chat/needs-matt.json              what's waiting for Matt, and why
 *   var/chat/decisions.jsonl              every message's verdict, with the model's numbers
 *   var/chat/auto-builds.jsonl, briefs/   every auto-build, and its brief (winner.mjs)
 *
 * Nobody's name is kept: a person is a salted hash, enough to count them once. Chat may come from
 * several platforms at once (platforms.mjs), and it all goes the same way; a person is who they are
 * on the platform they said it on, so the same name on two of them is two people, each with a vote.
 */
import { createHash, randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AUTO, BACKLOG, BUILT, EMOTE, FILES, FLOOD, MEANING, PATHS, QUEUE, RATE, VOTE } from './config.mjs';
import { classify, screen, brief as numbers } from './classify.mjs';
import { ACKS, command } from './emotes.mjs';
import { Board, present, ability, canon, fixtures, fixtureWhy } from './ideas.mjs';
import { FutureBacklog, cityOf, landmarkIn } from './future.mjs';
import { Replier } from './reply.mjs';
import { ABILITIES } from './words.mjs';
import { decide } from './jev.mjs';
import { ballot, Rounds } from './vote.mjs';
import { Builder } from './winner.mjs';

/** How many ideas the page is given (the best, and the latest), and how many of what's waiting for Matt are kept. */
const SHOWN = 10;
const FEED = 14;
const KEPT = 300;
/** The page takes the files for live while they're this fresh, so they're written at least this often (s). */
const BEAT = 5;
/** And however much is going on, not more often than this (s); what's needed to carry on later, less often still. */
const PAGE = 1;
const STATE = 5;
/** The backlog is tidied this often (s). The log of verdicts starts a new file at this size (bytes). */
const TIDY = 20;
const LOG = 16e6;
/** The question put to the model about two suggestions that might be one (ideas.mjs: MAYBE). */
export const SAME_QUESTION = {
  same: {
    type: 'noul',
    instructions: 'Two requests for a street scene are given, `first` and `second`. Do they ask for the same kind of thing to be added, in the same place, however they are worded?',
  },
};
/** A message as it's looked up: the same words, whatever the capitals, the spaces and the punctuation. */
export const plain = (text) => String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const iso = (t) => new Date(t).toISOString();

function read(file, otherwise) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return otherwise;
  }
}

/** A file written whole or not at all. False if its folder has gone (a build clears dist). */
function put(file, data, indent = 1) {
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(tmp, `${JSON.stringify(data, null, indent)}\n`);
    renameSync(tmp, file);
    return true;
  } catch {
    rmSync(tmp, { force: true });
    return false;
  }
}

export class Service {
  /**
   * `ask`: the decision model (jev.mjs's decide, or a stand-in). `state`: the private folder.
   * `out`: the folders the page's files go in (those that exist). `fresh`: forget what was saved.
   * `rate`, `queue`, `backlog`, `meaning`: config.mjs. `random`: which of those waiting is let go.
   * `emote`: what chat can make the avatar do, and how long between (config.mjs: EMOTE). `built`: the
   * abilities that have been built, each with its command (config.mjs: BUILT; {} for none).
   */
  constructor({
    ask = decide,
    state = PATHS.state,
    out = PATHS.public,
    vote = VOTE,
    cap = AUTO.cap,
    flood = FLOOD,
    rate = RATE,
    queue = QUEUE,
    backlog = BACKLOG,
    meaning = MEANING,
    emote = EMOTE,
    built = BUILT,
    random = Math.random,
    fresh = false,
    say = () => {},
  } = {}) {
    this.ask = ask;
    this.emote = { ...EMOTE, ...emote };
    this.built = { ...built };
    this.dir = state;
    this.out = out;
    this.flood = flood;
    this.rate = rate;
    this.limits = { ...QUEUE, ...queue };
    this.meaning = { ...MEANING, ...meaning };
    this.random = random;
    this.say = say;
    mkdirSync(this.dir, { recursive: true });
    if (fresh) for (const f of [FILES.state, FILES.review]) rmSync(path.join(this.dir, f), { force: true });
    const saved = read(path.join(this.dir, FILES.state), null);
    this.board = new Board(saved?.board, { ...BACKLOG, ...backlog });
    this.rounds = new Rounds(saved?.rounds, vote);
    /**
     * heard: everything. votes. accepted: suggestions counted for an idea (merged: for one that was
     * there). dropped: flagged. ignored: chatter and questions. review: for Matt. flooded, limited:
     * not read, from someone saying a lot, or whose idea was just counted. shed: let go unread
     * because the line was full or they'd waited too long. again: asking for what chat's already
     * picked. asked: put to the model. fixtures: suggestions for something permanent, which went to
     * Matt (each time one was made, however many times it's on his list).
     */
    this.counts = { heard: 0, votes: 0, accepted: 0, merged: 0, dropped: 0, review: 0, ignored: 0, flooded: 0, limited: 0, shed: 0, again: 0, asked: 0, commands: 0, cooled: 0, built: 0, fixtures: 0, ...saved?.counts };
    /**
     * The last thing chat made the avatar do, and when another may be: { id, cmd, at, until } (ms), or
     * null. commands: taken. cooled: typed too soon after one, and ignored. built: asked for what's
     * been built.
     */
    this.action = saved?.action && Number.isFinite(saved.action.at) && Number.isFinite(saved.action.until) ? saved.action : null;
    /** What's just been taken note of, for a line in the page's panel: [{ id, kind, summary, cmd, key, at }] (emotes.mjs). */
    this.acks = [];
    this.acked = 0;
    /** Since the last round opened: { since, ideas, filtered, touched: [idea ids] }. */
    this.lap = { since: Date.now(), ideas: 0, filtered: 0, touched: [], ...saved?.lap };
    this.touched = new Set(this.lap.touched);
    /** The last winner, for the page: { title, summary, state: 'queued' | 'held', votes, total, round, at }; and `alone: true` if it was the only idea of its round, picked with no vote. */
    this.picked = saved?.picked ?? null;
    /**
     * When this board began (ms): at the first thing heard or the first tick of the clock, if
     * nothing was saved (a first run, or one after the saved state was put aside). What was built
     * before then was another board's, a demo's say: the log keeps it, but it isn't shown as
     * chat's and doesn't count toward today's cap.
     */
    this.began = Number.isFinite(saved?.began) ? saved.began : saved ? 0 : null;
    this.review = read(path.join(this.dir, FILES.review), { waiting: [] }).waiting ?? [];
    this.builder = new Builder({ dir: this.dir, ask, cap });
    this.builder.since = this.began ?? Infinity;
    this.salt = this._salt();
    /** Who's said how much lately (hash → times), so one person can't fill the board. */
    this.recent = new Map();
    /** When each person's idea was last counted (hash → ms). */
    this.counted = new Map();
    /** What's waiting for the model: [{ key, text, at, riders: [{ who, time, done }] }], and the same by key. */
    this.line = [];
    this.inLine = new Map();
    /** What the model made of something lately (plain words → { at, verdict }). */
    this.known = new Map();
    this.working = null;
    this.settle = Promise.resolve();
    this.log = [];
    this.wrote = 0;
    this.saved = 0;
    this.tidied = 0;
    this.dirty = true;
    /** Called when a round opens (the fake crowd votes in it). */
    this.onRound = null;
    /** What's come from each platform since this started: { twitch: { heard, votes, ideas }, … }. Not kept, and not the page's. */
    this.from = {};
    /** Requests for places outside the current map, kept for when the border reaches them (future.mjs). */
    this.city = cityOf();
    this.future = new FutureBacklog(path.join(this.dir, 'future-perimeter.jsonl'), this.city);
    /** Drafts of replies, never sent (reply.mjs). */
    this.replier = new Replier({ file: path.join(this.dir, 'reply-drafts.jsonl') });
    this.counts.future = this.counts.future ?? 0;
  }

  _salt() {
    const file = path.join(this.dir, FILES.salt);
    if (!existsSync(file)) writeFileSync(file, randomBytes(16).toString('hex'), { mode: 0o600 });
    return readFileSync(file, 'utf8').trim();
  }

  /**
   * A person, as the service knows them: not by name. `platform`: where they said it ('twitch',
   * 'youtube'), and then they're that platform's own (its source gives the name as the platform
   * has it: a login in small letters, a channel's id). With none, as it is from the fake chat,
   * it's the name alone.
   */
  who(user, platform = '') {
    const where = String(platform ?? '').toLowerCase();
    const name = where ? `${where}:${String(user ?? '')}` : String(user ?? '').toLowerCase();
    return createHash('sha256').update(`${this.salt}:${name}`).digest('hex').slice(0, 16);
  }

  /** One more of something from a platform. */
  _from(via, what) {
    if (!via) return;
    const f = (this.from[via] ??= { heard: 0, votes: 0, ideas: 0 });
    f[what]++;
  }

  /** How many are waiting for the model. */
  get waiting() {
    return this.line.length;
  }

  /**
   * Something's said in chat. Most of it is settled before this returns; what needs the model
   * resolves when the model's been asked, or when it's let go unasked. Resolves what was done:
   * { type: 'vote' | 'flood' | 'rate' | 'accept' | 'again' | 'drop' | 'review' | 'ignore' | 'shed', … }.
   */
  hear({ user, text, time = Date.now(), platform = '' }) {
    this._begin(time);
    const said = String(text ?? '').slice(0, 500);
    /** Where it was said, for the counts and the log of verdicts. */
    const via = /^[a-z][a-z0-9_-]{0,19}$/i.test(String(platform ?? '')) ? String(platform).toLowerCase() : '';
    const who = this.who(user, via);
    this.counts.heard++;
    this._from(via, 'heard');
    const n = ballot(said);
    if (n) {
      const result = this.rounds.vote(who, n, time);
      if (result === 'counted' || result === 'moved') {
        if (result === 'counted') {
          this.counts.votes++;
          this._from(via, 'votes');
        }
        this.dirty = true;
      }
      return Promise.resolve({ type: 'vote', result, n });
    }
    // A command for the avatar: taken if nothing of the kind has been for a while, and ignored if not.
    const cmd = command(said, this.emote.commands);
    if (cmd) return Promise.resolve(this._command(cmd, said, who, time, via));
    // One person, a few at a time.
    const span = this.flood.within * 1000;
    const times = (this.recent.get(who) ?? []).filter((t) => time - t < span);
    if (times.length >= this.flood.most) {
      this.counts.flooded++;
      this._decided({ time, who, text: said, outcome: 'flood', ...(via ? { platform: via } : {}) });
      return Promise.resolve({ type: 'flood' });
    }
    times.push(time);
    this.recent.set(who, times);
    if (this.recent.size > 5000) for (const [k, v] of this.recent) if (!v.some((t) => time - t < span)) this.recent.delete(k);
    // And one idea from them at a time: nothing they say is read until theirs has had its two minutes.
    if (this._limited(who, time)) {
      this.counts.limited++;
      this._decided({ time, who, text: said, outcome: 'rate', ...(via ? { platform: via } : {}) });
      return Promise.resolve({ type: 'rate' });
    }

    // What the rules can say by themselves.
    const key = plain(said);
    if (!/[a-z]{2}/.test(key)) return Promise.resolve(this._done({ outcome: 'ignore', why: 'nothing said' }, said, who, time, via));
    const screened = screen(said);
    const flags = ['injection', 'spam', 'offensive'].filter((f) => screened[f]);
    if (flags.length) return Promise.resolve(this._done({ outcome: 'drop', why: `flagged: ${flags.join(', ')}`, flags }, said, who, time, via));
    // Plainly asking for something that's been built ("teach him to dance", "can he dance?"): it isn't an idea any more.
    const was = this._builtAsk(said);
    if (was) return Promise.resolve(this._done({ outcome: 'built', why: `already built: !${was}`, cmd: was }, said, who, time, via));
    if (screened.question && !landmarkIn(said, this.city)) return Promise.resolve(this._done({ outcome: 'ignore', why: 'a question' }, said, who, time, via));
    // A request for a known place outside the current map: saved for when the border reaches it, and not put to the model.
    if (landmarkIn(said, this.city)) return Promise.resolve(this._done({ outcome: 'future', why: 'a place outside the current map' }, said, who, time, via));
    // The same words as a moment ago: what was made of them then.
    const before = this.known.get(key);
    if (before && Math.abs(time - before.at) < this.limits.remember * 1000) return Promise.resolve(this._done(before.verdict, said, who, time, via));
    // Exactly an idea that's open: one more for it. Exactly one chat's already picked: it's been picked.
    const shown = present(said);
    if (shown.canon && this.board.picked(shown, time)) return Promise.resolve(this._done({ outcome: 'accept', why: 'already picked', shown }, said, who, time, via));
    if (shown.canon && this.board.keys.get(shown.key)?.state === 'open') return Promise.resolve(this._done({ outcome: 'accept', why: 'an idea that is open', shown }, said, who, time, via));
    // With the line half full, a word or two that names nothing on the map is taken for chatter.
    if (this.line.length * 2 >= this.limits.most && !shown.title && key.split(' ').length <= 3) {
      return Promise.resolve(this._done({ outcome: 'ignore', why: 'a word or two, with the model busy' }, said, who, time, via));
    }

    // The model's. It waits its turn: with others saying the same, if they are.
    return new Promise((done) => {
      const rider = { who, time, done, via };
      const waiting = this.inLine.get(key);
      if (waiting) {
        if (waiting.riders.length < 500) waiting.riders.push(rider);
        else this._shed([rider], said, 'too many saying it at once');
        return;
      }
      const entry = { key, text: said, shown, at: Date.now(), riders: [rider] };
      this.line.push(entry);
      this.inLine.set(key, entry);
      // Full: one of those waiting, any of them, is let go.
      if (this.line.length > this.limits.most) this._drop(Math.floor(this.random() * this.line.length), 'the line was full');
      this._work();
    });
  }

  /**
   * A command for the avatar ("!dance"). ONE FOR THE WHOLE CHAT at a time: it's taken if none has been
   * for `emote.cooldown` seconds, whoever typed that one; typed sooner, it's ignored, and it isn't kept
   * for later. Taken, the page is told with a record of its own (shown: `action`), which says the
   * command and when, and nothing of who or of what was typed.
   */
  _command(cmd, text, who, time, via = '') {
    const last = this.action;
    const where = via ? { platform: via } : {};
    if (last && time >= last.at && time < last.until) {
      // (Counted, and that's all: like a vote that isn't counted, it's not written down, however many type it.)
      this.counts.cooled++;
      return { type: 'command', cmd, result: 'cooldown', left: (last.until - time) / 1000 };
    }
    this.counts.commands++;
    this.action = { id: `${cmd}-${Math.round(time).toString(36)}`, cmd, at: time, until: time + this.emote.cooldown * 1000 };
    this._decided({ time, who, text, outcome: 'command', cmd, why: 'taken', ...where });
    this.say(`!${cmd}: taken (the next may be in ${this.emote.cooldown} s)`);
    this.dirty = true;
    return { type: 'command', cmd, result: 'taken', id: this.action.id };
  }

  /**
   * Does this plainly ask for an ability that's been built? Its command if so ('dance'), '' if not.
   * Plainly: by the rules alone it asks for it of the avatar ("dance", "teach him to dance", "can he
   * dance?", "make him dance for the tourists"). What only mentions one ("i love to dance") is read
   * as it always was, and if it comes to that ability after all, _done says the same.
   */
  _builtAsk(text) {
    const a = ability(text);
    const cmd = a ? this.built[a.ability] : '';
    return cmd && (a.asked || !a.exact) ? cmd : '';
  }

  /** The command for a suggestion's ability, if that ability has been built: by its key ("avatar:dance"). '' if not. */
  _builtKey(key) {
    return (typeof key === 'string' && key.startsWith('avatar:') && this.built[key.slice(7)]) || '';
  }

  /**
   * Something's taken note of, for a line in the page's panel (emotes.mjs: ACKS). `summary` is the
   * service's own fixed words for an idea, never what was typed. The same thing isn't said twice in
   * a little while (`key`: what it's about).
   */
  _ack(kind, { summary = '', cmd = '', key = '' } = {}, time = Date.now()) {
    const same = this.acks.find((a) => a.kind === kind && a.key === key && Math.abs(time - a.at) < ACKS.again * 1000);
    if (same) return null;
    const ack = { id: `k${Math.round(time).toString(36)}${(this.acked++ % 36).toString(36)}`, kind, summary, cmd, key, at: time };
    this.acks.push(ack);
    if (this.acks.length > ACKS.most) this.acks.splice(0, this.acks.length - ACKS.most);
    this.dirty = true;
    return ack;
  }

  /**
   * What chat had picked, or has open, that's since been built (config.mjs: BUILT) isn't waiting to
   * be built any more: an open idea for it leaves the board, a pick that was queued is marked built
   * (so the page stops saying it's next, and says it's live), and its brief is put aside. Looked at
   * when the service starts, and now and then.
   */
  _retire(now) {
    if (!Object.keys(this.built).length) return;
    for (const idea of this.board.ideas) {
      if (!this._builtKey(idea.key) || (idea.state !== 'open' && idea.state !== 'building' && idea.state !== 'review')) continue;
      // (Not one that's in a vote that's open: that's settled when the vote is. _won.)
      if (this.rounds.open && this.rounds.round.options.some((o) => o.idea === idea.id)) continue;
      this.board.close(idea, 'built', now);
      this.dirty = true;
    }
    const p = this.picked;
    const title = typeof p?.title === 'string' ? p.title : '';
    const was = ABILITIES.find((a) => a.title === title && this.built[a.key]);
    if (!was || (p.state !== 'queued' && p.state !== 'held')) return;
    const cmd = this.built[was.key];
    this.picked = { ...p, state: 'built', cmd, builtAt: iso(now) };
    const aside = this.builder.retire(title);
    this._ack('live', { summary: was.summary, cmd, key: `avatar:${was.key}` }, now);
    this.say(`"${title}" is built (chat types !${cmd}): it isn't waiting to be built any more${aside.length ? `. Put aside: ${aside.join(', ')}` : ''}`);
    this.dirty = true;
  }

  /**
   * Nothing permanent is built from chat (words.mjs: FIXTURES), and that goes for what was on the
   * board or picked before it was the rule. An open idea for one leaves the board for Matt's list.
   * A pick of one that was waiting to be built is held. And a brief that was written for one and is
   * still waiting is put aside (briefs/held/; nothing's deleted), with a line on his list. An idea
   * that's in a vote that's open is left to the vote: if it wins, it's his then (winner.mjs:
   * check), and if it loses it's his the next time this looks. Looked at when the service starts,
   * now and then, and before every round opens, so no such idea is ever put to a new vote.
   */
  _held(now) {
    for (const idea of this.board.ideas) {
      const names = idea.state === 'open' ? fixtures(idea.key) : [];
      if (!names.length) continue;
      // (Nor one whose vote is being settled this moment: _won has it.)
      if (this.settling || (this.rounds.open && this.rounds.round.options.some((o) => o.idea === idea.id))) continue;
      this.board.close(idea, 'review', now);
      this._forMatt({ time: now, kind: 'idea', title: idea.title, key: idea.key, said: idea.said, why: `${fixtureWhy(names)} (it was on the board from before that was the rule)`, fixture: names, supporters: Board.points(idea) });
      this.say(`"${idea.title}" is for something permanent (${names.join(', ')}): off the board, and on the list for Matt`);
      this.dirty = true;
    }
    const kept = (title) => (typeof title === 'string' && canon(title)?.fixture ? fixtures(canon(title).key) : []);
    const p = this.picked;
    const waiting = p?.state === 'queued' && kept(p.title).length > 0;
    if (waiting) this.picked = { ...p, state: 'held' };
    // (The briefs are looked through once: none can be written for one now.)
    const aside = this.swept ? [] : this.builder.hold((title) => kept(title).length > 0);
    this.swept = true;
    for (const b of aside) {
      this._forMatt({ time: now, kind: 'brief', title: b.title, why: `${fixtureWhy(kept(b.title))} (its brief was written before that was the rule: put aside in ${b.file}, and nothing is built from it)`, fixture: kept(b.title) });
      this.say(`"${b.title}" is for something permanent: its brief is put aside (${b.file}), and it's on the list for Matt`);
    }
    if (waiting && !aside.some((b) => b.title === p.title)) {
      this._forMatt({ time: now, kind: 'winner', title: p.title, why: `${fixtureWhy(kept(p.title))} (it was picked before that was the rule)`, fixture: kept(p.title), round: p.round, votes: p.votes, total: p.total });
      this.say(`"${p.title}" is for something permanent: it isn't waiting to be built any more, and it's on the list for Matt`);
    }
    if (waiting || aside.length) this.dirty = true;
  }

  /** Has an idea of theirs been counted too lately for another to be? */
  _limited(who, time) {
    const last = this.counted.get(who);
    return last !== undefined && time - last < this.rate.within * 1000 && time >= last;
  }

  _drop(i, why) {
    const [entry] = this.line.splice(i, 1);
    if (!entry) return;
    this.inLine.delete(entry.key);
    this._shed(entry.riders, entry.text, why);
  }

  _shed(riders, text, why) {
    for (const r of riders) {
      this.counts.shed++;
      this._decided({ time: r.time, who: r.who, text, outcome: 'shed', why, ...(r.via ? { platform: r.via } : {}) });
      r.done({ type: 'shed', why });
    }
  }

  /** The line is worked through, a few at a time, for as long as there's anything in it. */
  _work() {
    this.working ??= this._batches()
      .catch((e) => this.say(`the line stopped: ${e.message}`))
      .finally(() => {
        this.working = null;
        if (this.line.length) this._work();
      });
  }

  async _batches() {
    while (this.line.length) {
      // (What's waited too long is let go: an answer that late is no use to a live chat.)
      const old = Date.now() - this.limits.stale * 1000;
      while (this.line.length && this.line[0].at < old) this._drop(0, 'it had waited too long');
      const batch = this.line.splice(0, this.limits.batch);
      if (!batch.length) break;
      // (They stay findable while the model has them: someone saying the same rides along.)
      const judged = await Promise.all(batch.map((entry) => this._judge(entry)));
      batch.forEach((entry, i) => {
        this.inLine.delete(entry.key);
        this._remember(entry.key, judged[i], entry.riders[0]?.time ?? Date.now());
        for (const r of entry.riders.sort((a, b) => a.time - b.time)) r.done(this._done(judged[i], entry.text, r.who, r.time, r.via));
      });
    }
  }

  /** One message put to the model: what it is, and, if it's a suggestion that may be an idea that's there in other words, whether it is. */
  async _judge(entry) {
    this.counts.asked++;
    const c = await classify(entry.text, this.ask);
    const verdict = { outcome: c.outcome, why: c.why, flags: c.flags, numbers: numbers(c.answers), rules: Object.keys(c.screened).filter((k) => c.screened[k]), shown: entry.shown, twin: null };
    // (Only for one that has no fixed words of its own: two that have, and differ, are two ideas by what they say.)
    if (c.outcome !== 'accept' || entry.shown.review || entry.shown.title || this.board.like(entry.shown)) return verdict;
    for (const { idea } of this.board.near(entry.shown, this.meaning.maybe, 2)) {
      try {
        const { answers } = await this.ask({ first: idea.title, second: entry.text }, SAME_QUESTION);
        if (answers.same.p >= this.meaning.agree) {
          verdict.twin = idea.id;
          break;
        }
      } catch {
        break;
      }
    }
    return verdict;
  }

  _remember(key, verdict, time) {
    // (Not when the model couldn't be asked: that isn't a verdict.)
    if (verdict.numbers === null && verdict.outcome === 'review') return;
    this.known.set(key, { at: time, verdict });
    if (this.known.size > this.limits.verdicts) {
      const old = time - this.limits.remember * 1000;
      for (const [k, v] of this.known) if (v.at < old || this.known.size > this.limits.verdicts) this.known.delete(k);
    }
  }

  /**
   * A verdict is carried out for one person's saying of it. (The verdict is of the words; whose
   * idea is counted, and what's on the board by now, is of the moment.)
   */
  _done(given, text, who, time, via = '') {
    const outside = given.outcome === 'drop' ? null : landmarkIn(text, this.city);
    if (outside) return this._future(outside, text, who, time, via);
    const result = this._doneNow(given, text, who, time, via);
    if (result.type === 'accept' && result.idea) {
      this.replier.offer(result.merged ? 'backed' : 'queued', { who, platform: via, idea: result.idea.summary || result.idea.title, time });
    }
    return result;
  }

  /**
   * A request for a known place outside the current border: counted on its line in
   * future-perimeter.jsonl, logged, and a reply drafted (never sent). Not on the board, not for Matt.
   */
  _future(place, text, who, time, via = '') {
    const { entry, added } = this.future.note(place, { who, platform: via, time, text });
    this.counts.future = (this.counts.future ?? 0) + 1;
    const why = `${place.name} is outside the current map: saved for when the border reaches it (asked ${entry.count}x)`;
    this._decided({ time, who, text, outcome: 'future', why, place: place.name, ...(via ? { platform: via } : {}) });
    this.replier.offer('future', { who, platform: via, place: place.name, time });
    this.dirty = true;
    return { type: 'future', why, place: place.name, added };
  }

  _doneNow(given, text, who, time, via = '') {
    let verdict = given;
    let { outcome, why } = verdict;
    let idea = null;
    let merged = false;
    if (outcome === 'accept') {
      if (!verdict.shown) verdict = { ...verdict, shown: present(text) };
      const shown = verdict.shown;
      if (shown.review) {
        outcome = 'review';
        why = shown.review;
      } else if (this._builtKey(shown.key)) {
        // (An ability that's been built, come to by the model's reading: it isn't an idea either.)
        outcome = 'built';
        why = `already built: !${this._builtKey(shown.key)}`;
        verdict = { ...verdict, cmd: this._builtKey(shown.key) };
      } else if (!this.board.like(shown) && this.board.picked(shown, time)) {
        outcome = 'again';
        why = "chat's already picked that";
      } else if (this._limited(who, time)) {
        // (Two of theirs were waiting at once: the first was counted.)
        outcome = 'rate';
        why = 'an idea of theirs was just counted';
      } else {
        const twin = this.board.like(shown) ?? (verdict.twin ? this.board.get(verdict.twin) : null);
        ({ idea, merged } = this.board.add(shown, text, who, time, twin?.state === 'open' ? twin : null));
        if (!idea) {
          outcome = 'review';
          why = shown.unsaid;
        } else {
          this.counts.accepted++;
          this._from(via, 'ideas');
          if (merged) this.counts.merged++;
          this.counted.set(who, time);
          if (this.counted.size > 20000) for (const [k, t] of this.counted) if (time - t > this.rate.within * 1000) this.counted.delete(k);
          this.lap.ideas++;
          this.touched.add(idea.id);
          // (For the page: it's in the running for the next vote, or it's one more for an idea that is.)
          this._ack(merged ? 'backed' : 'queued', { summary: idea.summary, key: idea.id }, time);
        }
      }
    }
    if (outcome === 'built') {
      this.counts.built++;
      this._ack('built', { cmd: verdict.cmd, key: verdict.cmd }, time);
    }
    if (outcome === 'rate') this.counts.limited++;
    if (outcome === 'again') this.counts.again++;
    if (outcome === 'drop') this.counts.dropped++;
    if (outcome === 'ignore') this.counts.ignored++;
    if (outcome === 'drop' || outcome === 'ignore') this.lap.filtered++;
    // (Something permanent, a bench or a fountain: it's Matt's whatever else is thought of it, and his list says that first.)
    const kept = outcome === 'review' ? (verdict.shown?.fixture ?? null) : null;
    if (kept) {
      this.counts.fixtures++;
      if (why !== verdict.shown.review) why = `${verdict.shown.review} (and: ${why})`;
    }
    // (For Matt once, however many say it, and however many ways.)
    if (outcome === 'review' && !this._waiting(text, verdict.shown)) {
      this._forMatt({ time, kind: 'message', text, why, numbers: verdict.numbers ?? null, ...(verdict.shown?.key ? { idea: verdict.shown.title, key: verdict.shown.key } : {}), ...(kept ? { fixture: kept } : {}), times: 1 });
      if (kept) this.say(`"${verdict.shown.title}" is for something permanent (${kept.join(', ')}): on the list for Matt, not the board`);
    }
    this._decided({ time, who, text, outcome, why, flags: verdict.flags, idea: idea?.id, merged, numbers: verdict.numbers, rules: verdict.rules, ...(via ? { platform: via } : {}) });
    this.dirty = true;
    return { type: outcome, why, flags: verdict.flags ?? [], idea, merged, ...(outcome === 'built' ? { cmd: verdict.cmd } : {}) };
  }

  /**
   * Is this already waiting for Matt (the same words, or the same idea in others; or it's for a
   * fixture that's on his list as an idea taken off the board)? If so it's one more time for that,
   * not another to read.
   */
  _waiting(text, shown) {
    const key = plain(text);
    const there = this.review.slice(-80).find((e) => (e.kind === 'message' && (plain(e.text) === key || (shown?.key && e.key === shown.key))) || (e.kind === 'idea' && shown?.fixture && e.key === shown.key));
    if (!there) return false;
    there.times = (there.times ?? 1) + 1;
    this.reviewed = true;
    return true;
  }

  _forMatt(entry) {
    this.counts.review++;
    this.review.push({ n: this.counts.review, ...entry, time: iso(entry.time) });
    if (this.review.length > KEPT) this.review.splice(0, this.review.length - KEPT);
    // (Written at once when they come now and then; a rush of them is written at the next tick, together.)
    if (Date.now() - (this.listedAt ?? 0) > 1000) this._listed();
    else this.reviewed = true;
  }

  _listed() {
    put(path.join(this.dir, FILES.review), { updated: iso(Date.now()), note: 'Waiting for Matt. Nothing here is on the scoreboard or is built. `times`: how often it has been said.', waiting: this.review });
    this.reviewed = false;
    this.listedAt = Date.now();
  }

  /** What's been held back for a moment (the log of verdicts, the list for Matt) is written now. */
  flush() {
    this._logged();
    if (this.reviewed) this._listed();
  }

  /** A verdict for the log. They're written a tick's worth at a time, not one by one. */
  _decided(entry) {
    this.log.push(`${JSON.stringify({ ...entry, time: iso(entry.time) })}\n`);
    if (this.log.length >= 400) this._logged();
  }

  _logged() {
    if (!this.log.length) return;
    const file = path.join(this.dir, FILES.decisions);
    try {
      if (statSync(file).size > LOG) renameSync(file, `${file}.1`);
    } catch {}
    appendFileSync(file, this.log.join(''));
    this.log = [];
  }

  /** The first moment of a board that had nothing saved: what was built before it isn't this board's. */
  _begin(now) {
    if (this.began !== null) return;
    this.began = now;
    this.builder.since = now;
  }

  /** The clock: rounds open and close, the backlog's kept to what's alive, and the page's files are kept fresh. Call it twice a second or so. */
  tick(now = Date.now()) {
    this._begin(now);
    const r = this.rounds;
    if (r.over(now) && !this.settling) {
      this.settling = true;
      this.settle = this._settle(now)
        .catch((e) => this.say(`a round couldn't be settled: ${e.message}`))
        .finally(() => (this.settling = false));
    }
    if (r.round?.state === 'closed') {
      r.clear(now);
      if (!r.round) this.dirty = true;
    }
    if (now - this.tidied >= TIDY * 1000) {
      this.tidied = now;
      this._retire(now);
      this._held(now);
      const went = this.board.tidy(now, r.open ? r.round.options.map((o) => o.idea) : []);
      if (went) {
        this.dirty = true;
        this.say(`${went} idea${went === 1 ? '' : 's'} nobody's mentioned lately ${went === 1 ? 'has' : 'have'} gone from the backlog`);
      }
    }
    if (!this.settling && r.due(now)) {
      // (Whatever's left on the board from before that's Matt's to decide goes to him first.)
      this._held(now);
      const top = this.board.top(r.settings.options, now);
      if (top.length >= r.settings.least) {
        const round = r.start(top, now);
        for (const idea of top) idea.rounds++;
        // (A round's numbers are since it opened.)
        this.lap = { since: now, ideas: 0, filtered: 0, touched: [] };
        this.touched = new Set();
        this.dirty = true;
        this.say(`round ${round.id} opens: ${round.options.map((o) => `!${o.n} ${o.title}`).join(' | ')}`);
        this.onRound?.(round);
        this.write(now, true);
      } else {
        // Nothing to vote between. The next round is a whole wait on (vote.mjs: pass: the time the page counts down to
        // moves once, and doesn't jump). And an idea that's the only one there is, is chat's pick as it stands.
        const alone = top.length === 1 ? top[0] : null;
        const id = r.pass(now, !!alone);
        this.lap = { since: now, ideas: 0, filtered: 0, touched: [] };
        this.touched = new Set();
        this.dirty = true;
        const next = new Date(r.nextAt).toTimeString().slice(0, 5);
        if (alone) {
          this.say(`round ${id}: one idea and no other, so no vote: "${alone.title}" is chat's pick. The next round is at ${next}`);
          this.settling = true;
          this.settle = this._won(alone, { id, votes: 0, total: 0, alone: true }, now)
            .then(() => this.write(now, true))
            .catch((e) => this.say(`chat's pick couldn't be dealt with: ${e.message}`))
            .finally(() => (this.settling = false));
        } else this.say(`no ideas to vote on: the next round is at ${next}`);
        this.write(now, true);
      }
    }
    this.flush();
    if ((this.dirty && now - this.wrote >= PAGE * 1000) || now - this.wrote >= BEAT * 1000) this.write(now);
  }

  /** A round's time is up: who voted for an idea is behind it now, and the winner's dealt with. */
  async _settle(now) {
    const voters = { ...this.rounds.round?.voters };
    const round = this.rounds.close(now);
    if (!round) return null;
    for (const o of round.options) {
      const idea = this.board.get(o.idea);
      if (!idea) continue;
      idea.votes += o.votes;
      // (So what didn't win goes back with what it gathered, and may rise.)
      for (const who in voters) if (voters[who] === o.n) this.board.back(idea, who, now);
    }
    const won = round.options.find((o) => o.n === round.winner);
    const idea = won && this.board.get(won.idea);
    if (!idea) {
      round.outcome = 'none';
      this.say(`round ${round.id} closes with no votes`);
    } else round.outcome = await this._won(idea, { id: round.id, votes: won.votes, total: round.total }, now);
    this.dirty = true;
    this.write(now, true);
    return round;
  }

  /**
   * Chat's pick is dealt with: a vote's winner, or the one idea there was when a round was due
   * (`round.alone`: no vote was held). Either way it goes the same way: built without asking if it
   * passes everything (winner.mjs: a brief is written, and it's queued), Matt's if it doesn't.
   * `round`: { id, votes, total, alone }. Resolves what became of it: 'building' or 'review'.
   */
  async _won(idea, round, now) {
    const how = round.alone ? 'is picked with no vote (the only idea)' : `wins with ${round.votes} of ${round.total}`;
    // (Something that's been built since it went on the board isn't built again: the page says it's live.)
    const cmd = this._builtKey(idea.key);
    if (cmd) {
      this.board.close(idea, 'built', now);
      this.picked = { title: idea.title, summary: idea.summary ?? '', state: 'built', cmd, builtAt: iso(now), votes: round.votes, total: round.total, round: round.id, at: iso(now), ...(round.alone ? { alone: true } : {}) };
      this._ack('live', { summary: idea.summary ?? '', cmd, key: idea.key }, now);
      this.say(`round ${round.id}: "${idea.title}" ${how}. It's built already (chat types !${cmd}): nothing's written for the builder`);
      this.dirty = true;
      return 'built';
    }
    const result = await this.builder.handle(idea, round, now);
    const built = result.outcome === 'built';
    this.board.close(idea, built ? 'building' : 'review', now);
    this.picked = { title: built ? result.title : idea.title, summary: idea.summary ?? '', state: built ? 'queued' : 'held', votes: round.votes, total: round.total, round: round.id, at: iso(now), ...(round.alone ? { alone: true } : {}) };
    if (built) this.say(`round ${round.id}: "${result.title}" ${how}. Brief written: ${path.relative(this.dir, result.file)}`);
    else {
      this._forMatt({ time: now, kind: 'winner', title: idea.title, said: idea.said, why: result.reasons.join('; '), round: round.id, votes: round.votes, total: round.total, ...(round.alone ? { alone: true } : {}) });
      this.say(`round ${round.id}: "${idea.title}" ${how}. Needs Matt: ${result.reasons.join('; ')}`);
    }
    this.dirty = true;
    return built ? 'building' : 'review';
  }

  /** What the page is given. */
  shown(now = Date.now()) {
    const open = this.board.top(Infinity, now);
    // (Not one that was written up and held back after: a brief for something permanent, from before those were Matt's.)
    const built = this.builder.log().filter((b) => Date.parse(b.time) >= (this.began ?? now) && !canon(b.title)?.fixture);
    const c = this.counts;
    const a = this.action;
    return {
      ideas: {
        updated: iso(now),
        /** The best: most people behind them lately. */
        ideas: open.slice(0, SHOWN).map(Board.shown),
        /** The latest: what's coming in, the one last spoken up for first. One line each and how many are behind it. */
        feed: this.board.latest(FEED).map((idea) => ({ id: idea.id, summary: idea.summary, count: Board.points(idea) })),
        counts: {
          ideas: open.length,
          suggestions: c.accepted,
          votes: c.votes,
          messages: c.heard,
          filtered: c.dropped + c.ignored,
          /** Not read at all: from someone saying a lot, or let go with the model busy. */
          skipped: c.flooded + c.limited + c.shed + c.again,
          waiting: this.line.length,
          /** Since the last round opened: suggestions counted, how many ideas they came to, and what was read and wasn't one. */
          round: { since: iso(this.lap.since), ideas: this.lap.ideas, distinct: this.touched.size, filtered: this.lap.filtered },
        },
        picked: this.picked,
        built: built.slice(-5).map((b) => ({ title: b.title, at: b.time, votes: b.votes, total: b.total })),
        /** What chat can make the avatar do by typing its word ("!dance"), and how long there is between one and the next (s). */
        commands: this.emote.commands.map((cmd) => ({ cmd, cooldown: this.emote.cooldown })),
        /** The last of those that was taken, while it's news: the command and two times. Nobody's name, and nothing anyone typed. */
        action: a && now >= a.at && now < Math.max(a.until, a.at + 30e3) ? { id: a.id, cmd: a.cmd, at: iso(a.at), cooldownUntil: iso(a.until) } : null,
        /** What's just been taken note of, for a line in the panel: a kind, and at most the service's own summary of an idea or a command's word. */
        acks: this.acks.filter((k) => now - k.at < ACKS.keep * 1000 && now >= k.at).map((k) => ({ id: k.id, kind: k.kind, ...(k.summary ? { summary: k.summary } : {}), ...(k.cmd ? { cmd: k.cmd } : {}), at: iso(k.at) })),
        round: { next: !this.rounds.open && this.rounds.nextAt ? iso(this.rounds.nextAt) : null, every: this.rounds.settings.every, length: this.rounds.settings.length },
      },
      vote: { updated: iso(now), round: this.rounds.shown() },
    };
  }

  /** The page's files, and (less often, or when `all`) what's needed to carry on later. */
  write(now = Date.now(), all = false) {
    const { ideas, vote } = this.shown(now);
    for (const dir of this.out) {
      if (!existsSync(dir)) continue;
      put(path.join(dir, 'ideas.json'), ideas);
      put(path.join(dir, 'vote.json'), vote);
    }
    if (all || now - this.saved >= STATE * 1000) {
      this.lap.touched = [...this.touched];
      put(path.join(this.dir, FILES.state), { saved: iso(now), began: this.began, board: this.board.save(), rounds: this.rounds.save(), counts: this.counts, lap: this.lap, picked: this.picked, action: this.action }, 0);
      this.saved = now;
    }
    this.flush();
    this.wrote = now;
    this.dirty = false;
  }

  /** Everything said so far has been dealt with. */
  async settled() {
    while (this.working || this.settling) {
      await this.working;
      await this.settle;
    }
  }

  /** The page's files are taken away (so the stream goes back to how it is with no chat). */
  clear() {
    for (const dir of this.out) for (const f of ['ideas.json', 'vote.json']) rmSync(path.join(dir, f), { force: true });
  }
}
