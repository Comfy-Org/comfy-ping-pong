/**
 * Voting. Every so often the top few ideas are put up as 1, 2 and 3, and chat votes with
 * "!1", "!2" or "!3". One vote a person a round: voting again moves your vote, it doesn't add one.
 * Who voted is kept only as a hash, and only until the round is over; what's shown is counts.
 *
 * When a round is due, what happens goes by how many ideas there are to choose between
 * (service.mjs does it):
 *
 *   none          nothing happens, and the next round is a whole wait away (pass)
 *   one           there's nothing to vote between: it's chat's pick as it stands (pass, with a
 *                 number for it; service.mjs then deals with it as it does a vote's winner)
 *   two           a vote between the two, "!1" or "!2" (start)
 *   three or more the top three, "!1", "!2" or "!3" (start)
 *
 * The time of the next round is only ever moved on by whole waits. The page counts down to it, and
 * a time that kept being put back a minute (as it once was, while there was nothing to vote on)
 * is a clock that jumps.
 */
import { VOTE } from './config.mjs';

/** Which option a message votes for ("!2", "!2 the benches"), or 0 if it isn't a vote. */
export function ballot(text) {
  const m = /^\s*!\s?([1-9])(?!\d)/.exec(String(text ?? ''));
  return m ? +m[1] : 0;
}

export class Rounds {
  constructor(saved = null, settings = VOTE) {
    this.settings = settings;
    this.n = Number.isFinite(saved?.n) ? saved.n : 0;
    /** The round that's open, or the last one while its result is up. */
    this.round = saved?.round ?? null;
    /** When the next may open (ms). */
    this.nextAt = Number.isFinite(saved?.nextAt) ? saved.nextAt : null;
  }

  get open() {
    return this.round?.state === 'open';
  }

  /** Is it time for a round? (Not while one's open.) */
  due(now) {
    if (this.open) return false;
    const wait = this.settings.every * 1000;
    this.nextAt ??= now + wait;
    // (Never further off than a whole wait. A time that is was kept from when the waits were longer: two hours, once.)
    if (this.nextAt - now > wait) this.nextAt = now + wait;
    return now >= this.nextAt;
  }

  /** A round opens with these ideas (the board's best, in order): they're 1, 2, 3. */
  start(ideas, now) {
    this.round = {
      id: ++this.n,
      state: 'open',
      opened: now,
      ends: now + this.settings.length * 1000,
      options: ideas.slice(0, this.settings.options).map((idea, i) => ({ n: i + 1, idea: idea.id, title: idea.title, votes: 0 })),
      voters: {},
      winner: null,
    };
    this.nextAt = this.round.ends + this.settings.every * 1000;
    return this.round;
  }

  /**
   * A round was due and there's no vote to hold: the next is a whole wait on from when this one was
   * due (as many waits as it takes to be after `now`, if this has been stopped a while). So the time
   * the page counts down to moves on once, by the whole wait, and never by a little at a time.
   * `counted`: it's a round all the same (the one idea there was is chat's pick), and has a number:
   * that's what's returned (0 otherwise).
   */
  pass(now, counted = false) {
    const wait = Math.max(1, this.settings.every * 1000);
    const from = Number.isFinite(this.nextAt) ? Math.min(this.nextAt, now) : now;
    this.nextAt = from + (Math.floor((now - from) / wait) + 1) * wait;
    return counted ? ++this.n : 0;
  }

  /** A vote from `who` (a hash) for option n. Returns 'counted', 'moved' (they'd voted for another), 'same', or '' if it isn't one. */
  vote(who, n, now) {
    const r = this.round;
    if (!this.open || now > r.ends || !r.options.some((o) => o.n === n)) return '';
    const was = r.voters[who];
    if (was === n) return 'same';
    r.voters[who] = n;
    for (const o of r.options) o.votes = 0;
    for (const pick of Object.values(r.voters)) r.options.find((o) => o.n === pick).votes++;
    return was ? 'moved' : 'counted';
  }

  /** Has the open round run its time? */
  over(now) {
    return this.open && now >= this.round.ends;
  }

  /**
   * The round closes. The winner is the option with most votes (level: the one that was higher on
   * the board); with no votes at all there isn't one. Who voted is forgotten. Returns the round.
   */
  close(now) {
    const r = this.round;
    if (!this.open) return null;
    r.state = 'closed';
    r.closed = now;
    r.total = r.options.reduce((sum, o) => sum + o.votes, 0);
    const best = [...r.options].sort((a, b) => b.votes - a.votes || a.n - b.n)[0];
    r.winner = best && best.votes > 0 ? best.n : null;
    r.voters = {};
    return r;
  }

  /** The result has been up long enough: nothing's showing. */
  clear(now) {
    if (this.round?.state === 'closed' && now - this.round.closed > this.settings.result * 1000) this.round = null;
  }

  /** What the stream page may have: the options and their counts. No one's name or hash. */
  shown() {
    const r = this.round;
    if (!r) return null;
    return {
      id: r.id,
      state: r.state,
      opened: new Date(r.opened).toISOString(),
      ends: new Date(r.ends).toISOString(),
      options: r.options.map((o) => ({ n: o.n, title: o.title, votes: o.votes })),
      total: r.options.reduce((sum, o) => sum + o.votes, 0),
      winner: r.winner,
      /** What became of the winner: 'building' (a brief's written) or 'review' (it's with the host). */
      outcome: r.outcome ?? null,
    };
  }

  save() {
    return { n: this.n, round: this.round, nextAt: this.nextAt };
  }
}
