/**
 * The chat service: what's said in chat goes in (sources.mjs), and out come a scoreboard of ideas,
 * rounds of voting, and at most a few briefs a day.
 *
 *   a vote ("!2")       counted at once, one a person a round. No model.
 *   anything else       put to the decision model (classify.mjs), one at a time:
 *                         accept   onto the scoreboard, like with like (ideas.mjs)
 *                         drop     flagged; forgotten
 *                         review   onto the "needs Matt" list, and not the scoreboard
 *                         ignore   chatter or a question
 *   every so often      a round: the top three, "vote !1 !2 !3" (vote.mjs)
 *   a round's winner    checked, and built without asking only if it passes everything
 *                       (winner.mjs); if not, it's Matt's
 *
 * What it writes:
 *
 *   public/stream/ideas.json, vote.json   for the stream page (and dist/stream, if there's a build).
 *                                         Titles and counts. No one's name, nothing as typed.
 *   var/chat/state.json                   to carry on from after a restart
 *   var/chat/needs-matt.json              what's waiting for Matt, and why
 *   var/chat/decisions.jsonl              every message's verdict, with the model's numbers
 *   var/chat/auto-builds.jsonl, briefs/   every auto-build, and its brief (winner.mjs)
 *
 * Nobody's name is kept: a person is a salted hash, enough to count them once.
 */
import { createHash, randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AUTO, FILES, FLOOD, PATHS, VOTE } from './config.mjs';
import { classify, brief as numbers } from './classify.mjs';
import { Board, present } from './ideas.mjs';
import { decide } from './jev.mjs';
import { ballot, Rounds } from './vote.mjs';
import { Builder } from './winner.mjs';

/** How many ideas the page is given, and how many of what's waiting for Matt are kept. */
const SHOWN = 10;
const KEPT = 300;
/** The page takes the files for live while they're this fresh, so they're written at least this often (s). */
const BEAT = 5;

const iso = (t) => new Date(t).toISOString();

function read(file, otherwise) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return otherwise;
  }
}

/** A file written whole or not at all. False if its folder has gone (a build clears dist). */
function put(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(tmp, `${JSON.stringify(data, null, 1)}\n`);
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
   */
  constructor({ ask = decide, state = PATHS.state, out = PATHS.public, vote = VOTE, cap = AUTO.cap, flood = FLOOD, fresh = false, say = () => {} } = {}) {
    this.ask = ask;
    this.dir = state;
    this.out = out;
    this.flood = flood;
    this.say = say;
    mkdirSync(this.dir, { recursive: true });
    if (fresh) for (const f of [FILES.state, FILES.review]) rmSync(path.join(this.dir, f), { force: true });
    const saved = read(path.join(this.dir, FILES.state), null);
    this.board = new Board(saved?.board);
    this.rounds = new Rounds(saved?.rounds, vote);
    this.counts = { heard: 0, votes: 0, accepted: 0, merged: 0, dropped: 0, review: 0, ignored: 0, flooded: 0, ...saved?.counts };
    /** The last winner, for the page: { title, state: 'queued' | 'held', votes, total, round, at }. */
    this.picked = saved?.picked ?? null;
    this.review = read(path.join(this.dir, FILES.review), { waiting: [] }).waiting ?? [];
    this.builder = new Builder({ dir: this.dir, ask, cap });
    this.salt = this._salt();
    /** Who's said how much lately (hash → times), so one person can't fill the board. */
    this.recent = new Map();
    this.queue = Promise.resolve();
    this.waiting = 0;
    this.wrote = 0;
    this.dirty = true;
    /** Called when a round opens (the fake crowd votes in it). */
    this.onRound = null;
  }

  _salt() {
    const file = path.join(this.dir, FILES.salt);
    if (!existsSync(file)) writeFileSync(file, randomBytes(16).toString('hex'), { mode: 0o600 });
    return readFileSync(file, 'utf8').trim();
  }

  /** A person, as the service knows them: not by name. */
  who(user) {
    return createHash('sha256').update(`${this.salt}:${String(user ?? '').toLowerCase()}`).digest('hex').slice(0, 16);
  }

  /**
   * Something's said in chat. A vote is settled at once; anything else resolves when the model's
   * been asked. Resolves what was done: { type: 'vote' | 'flood' | 'accept' | 'drop' | 'review' | 'ignore', … }.
   */
  hear({ user, text, time = Date.now() }) {
    const said = String(text ?? '').slice(0, 500);
    const who = this.who(user);
    this.counts.heard++;
    const n = ballot(said);
    if (n) {
      const result = this.rounds.vote(who, n, time);
      if (result === 'counted' || result === 'moved') {
        if (result === 'counted') this.counts.votes++;
        this.dirty = true;
      }
      return Promise.resolve({ type: 'vote', result, n });
    }
    // One person, a few at a time.
    const span = this.flood.within * 1000;
    const times = (this.recent.get(who) ?? []).filter((t) => time - t < span);
    if (times.length >= this.flood.most) {
      this.counts.flooded++;
      this._decided({ time, who, text: said, outcome: 'flood' });
      return Promise.resolve({ type: 'flood' });
    }
    times.push(time);
    this.recent.set(who, times);
    if (this.recent.size > 5000) for (const [k, v] of this.recent) if (!v.some((t) => time - t < span)) this.recent.delete(k);

    this.waiting++;
    const done = this.queue.then(() => this._judge(said, who, time));
    this.queue = done.catch(() => {});
    return done.finally(() => this.waiting--);
  }

  async _judge(text, who, time) {
    const c = await classify(text, this.ask);
    let { outcome, why } = c;
    let idea = null;
    let merged = false;
    if (outcome === 'accept') {
      const shown = present(text);
      if (shown.review) {
        outcome = 'review';
        why = shown.review;
      } else {
        ({ idea, merged } = this.board.add(shown, text, who, time));
        this.counts.accepted++;
        if (merged) this.counts.merged++;
      }
    }
    if (outcome === 'drop') this.counts.dropped++;
    if (outcome === 'ignore') this.counts.ignored++;
    if (outcome === 'review') this._forMatt({ time, kind: 'message', text, why, numbers: numbers(c.answers) });
    this._decided({ time, who, text, outcome, why, flags: c.flags, idea: idea?.id, merged, numbers: numbers(c.answers), rules: Object.keys(c.screened).filter((k) => c.screened[k]) });
    this.dirty = true;
    return { type: outcome, why, flags: c.flags, idea, merged };
  }

  _forMatt(entry) {
    this.counts.review++;
    this.review.push({ n: this.counts.review, ...entry, time: iso(entry.time) });
    if (this.review.length > KEPT) this.review.splice(0, this.review.length - KEPT);
    put(path.join(this.dir, FILES.review), { updated: iso(Date.now()), note: 'Waiting for Matt. Nothing here is on the scoreboard or is built.', waiting: this.review });
  }

  _decided(entry) {
    appendFileSync(path.join(this.dir, FILES.decisions), `${JSON.stringify({ ...entry, time: iso(entry.time) })}\n`);
  }

  /** The clock: rounds open and close, and the page's files are kept fresh. Call it every second or so. */
  tick(now = Date.now()) {
    const r = this.rounds;
    if (r.over(now) && !this.settling) {
      this.settling = true;
      this.queue = this.queue
        .then(() => this._settle(now))
        .catch((e) => this.say(`a round couldn't be settled: ${e.message}`))
        .finally(() => (this.settling = false));
    }
    if (r.round?.state === 'closed') {
      r.clear(now);
      if (!r.round) this.dirty = true;
    }
    if (!this.settling && r.due(now)) {
      const top = this.board.top(r.settings.options);
      if (top.length >= r.settings.least) {
        const round = r.start(top, now);
        for (const idea of top) idea.rounds++;
        this.dirty = true;
        this.say(`round ${round.id} opens: ${round.options.map((o) => `!${o.n} ${o.title}`).join(' | ')}`);
        this.onRound?.(round);
      } else r.put_off(now);
    }
    if (this.dirty || now - this.wrote >= BEAT * 1000) this.write(now);
  }

  /** A round's time is up: the votes go to the ideas, and the winner's dealt with. */
  async _settle(now) {
    const round = this.rounds.close(now);
    if (!round) return null;
    for (const o of round.options) {
      const idea = this.board.get(o.idea);
      if (idea) idea.votes += o.votes;
    }
    const won = round.options.find((o) => o.n === round.winner);
    const idea = won && this.board.get(won.idea);
    if (!idea) {
      round.outcome = 'none';
      this.say(`round ${round.id} closes with no votes`);
    } else {
      const result = await this.builder.handle(idea, { id: round.id, votes: won.votes, total: round.total }, now);
      if (result.outcome === 'built') {
        idea.state = 'building';
        round.outcome = 'building';
        this.picked = { title: result.title, state: 'queued', votes: won.votes, total: round.total, round: round.id, at: iso(now) };
        this.say(`round ${round.id}: "${result.title}" wins with ${won.votes} of ${round.total}. Brief written: ${path.relative(this.dir, result.file)}`);
      } else {
        idea.state = 'review';
        round.outcome = 'review';
        this.picked = { title: idea.title, state: 'held', votes: won.votes, total: round.total, round: round.id, at: iso(now) };
        this._forMatt({ time: now, kind: 'winner', title: idea.title, said: idea.said, why: result.reasons.join('; '), round: round.id, votes: won.votes, total: round.total });
        this.say(`round ${round.id}: "${idea.title}" wins with ${won.votes} of ${round.total}. Needs Matt: ${result.reasons.join('; ')}`);
      }
    }
    this.dirty = true;
    this.write(now);
    return round;
  }

  /** What the page is given. */
  shown(now = Date.now()) {
    const open = this.board.top();
    const built = this.builder.log();
    return {
      ideas: {
        updated: iso(now),
        ideas: open.slice(0, SHOWN).map(Board.shown),
        counts: { ideas: open.length, suggestions: this.counts.accepted, votes: this.counts.votes, messages: this.counts.heard },
        picked: this.picked,
        built: built.slice(-5).map((b) => ({ title: b.title, at: b.time, votes: b.votes, total: b.total })),
        round: { next: !this.rounds.open && this.rounds.nextAt ? iso(this.rounds.nextAt) : null, every: this.rounds.settings.every, length: this.rounds.settings.length },
      },
      vote: { updated: iso(now), round: this.rounds.shown() },
    };
  }

  /** The page's files, and what's needed to carry on later. */
  write(now = Date.now()) {
    const { ideas, vote } = this.shown(now);
    for (const dir of this.out) {
      if (!existsSync(dir)) continue;
      put(path.join(dir, 'ideas.json'), ideas);
      put(path.join(dir, 'vote.json'), vote);
    }
    put(path.join(this.dir, FILES.state), { saved: iso(now), board: this.board.save(), rounds: this.rounds.save(), counts: this.counts, picked: this.picked });
    this.wrote = now;
    this.dirty = false;
  }

  /** Everything said so far has been dealt with. */
  async settled() {
    let q;
    do {
      q = this.queue;
      await q;
    } while (q !== this.queue);
  }

  /** The page's files are taken away (so the stream goes back to how it is with no chat). */
  clear() {
    for (const dir of this.out) for (const f of ['ideas.json', 'vote.json']) rmSync(path.join(dir, f), { force: true });
  }
}
