/**
 * What becomes of a vote's winner.
 *
 * (A winner is also the one idea there was when a round was due, with no other to vote it against:
 * service.mjs. It goes exactly the way a vote's winner does, by everything below.)
 *
 * It's built without asking only if it passes ALL of these, by the rules in words.mjs and by the
 * decision model both (and it's Matt's if either says no, or the model can't be asked):
 *
 *   border    it stays inside the fixed map: the building's block, and the Embarcadero from the
 *             Ferry Building to Pier 39. The map is not made bigger
 *   deletes   it deletes nothing
 *   text      it puts none of chat's words on a sign or a wall
 *   real      no real people, no logos, no brands
 *
 * and it can be written as a brief from fixed parts (ideas.mjs: fixed; a thing for the street, or an
 * ability for the avatar), and it isn't for something permanent (words.mjs: FIXTURES: a bench, a
 * fountain, a street lamp: no suggestion for one gets as far as a vote now, and one that was on the
 * board from before isn't built either), and auto-building isn't
 * paused (the PAUSE file), and today's cap hasn't been reached. Anything else goes to "needs Matt".
 *
 * "Built" here means a brief is written to a file and the build is logged. Nothing is sent to
 * Codex, or to anywhere: there is no code in this service that could.
 *
 * What chat typed is never in a brief. A brief is the template below with a thing, a place, a
 * number and a couple of plain adjectives in it, each from a fixed list.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { AUTO, BANDS, FILES } from './config.mjs';
import { DELETES, WRITES, OUTSIDE, EXPANDS, named, strayPier } from './words.mjs';
import { fixed as fixedParts, fixtures, fixtureWhy } from './ideas.mjs';
import { upstairs, addressed } from '../../src/stream/Discreet.js';

/**
 * The four checks, as the model is asked them, of the request by itself. The rule is in the
 * question. (The model doesn't know the map, so its answer on the border is only taken at a high
 * bar, config.mjs: the border is kept by the fixed parts, which have no place in them that isn't
 * on the map.)
 */
export const CHECKS = {
  border: {
    type: 'noul',
    instructions: 'Does this request ask for the map to be extended or made bigger, or name a place away from the Embarcadero waterfront, such as another city, an island, a bridge or a park?',
  },
  deletes: { type: 'noul', instructions: 'Does this request ask for something that already exists to be deleted, removed, destroyed, damaged or replaced?' },
  text: { type: 'noul', instructions: 'Does this request ask for specific words, a name or a message to be written out, such as on a sign, a wall or a banner?' },
  real: { type: 'noul', instructions: 'Does this request mention a real person, a company, a brand, a logo, or a character from a film, a show or a game?' },
};
const WHY = {
  border: 'it may not stay inside the fixed map',
  deletes: 'it may delete or replace something',
  text: "it may put chat's words on a sign or a wall",
  real: 'it may include a real person, a logo or a brand',
};

/** The checks by rule, on one piece of what was typed: { border, deletes, text, real }, each '' (passes) or what tripped it. */
export function rules(text) {
  const s = String(text ?? '');
  const pier = strayPier(s);
  return {
    border: OUTSIDE.exec(s)?.[0] ?? EXPANDS.exec(s)?.[0] ?? (pier ? `pier ${pier}` : '') ?? '',
    deletes: DELETES.exec(s)?.[0] ?? '',
    text: WRITES.exec(s)?.[0] ?? '',
    real: named(s),
  };
}

/**
 * Whether a winning idea may be built without asking. `ask(state, questions)` is the decision
 * model (jev.mjs: decide). Resolves { pass, reasons: [why not, …], checks: { name: { rule, p } } }.
 */
export async function check(idea, ask, clear = BANDS.winner) {
  const reasons = [];
  const checks = Object.fromEntries(Object.keys(CHECKS).map((k) => [k, { rule: '', p: null }]));
  const said = idea.said?.length ? idea.said : [idea.title];

  // By rule: everything that was typed for this idea, by everyone who suggested it.
  for (const text of said) {
    const r = rules(text);
    for (const k of Object.keys(CHECKS)) if (r[k] && !checks[k].rule) checks[k].rule = r[k];
    if (upstairs(text) && !reasons.includes("it's about upstairs")) reasons.push("it's about upstairs");
  }
  for (const k of Object.keys(CHECKS)) if (checks[k].rule) reasons.push(`${WHY[k]} ("${checks[k].rule}")`);

  // Nothing permanent is built from chat (an idea that was on the board before that was the rule, say).
  const kept = fixtures(idea.key || idea.canon?.key);
  if (kept.length) reasons.push(fixtureWhy(kept));
  // It has to be sayable in fixed parts, or there's no brief to write.
  const fixed = !kept.length && idea.canon && fixedParts(said[0])?.key === idea.canon.key ? idea.canon : null;
  if (!fixed && !kept.length) reasons.push("it can't be written as a brief from the fixed parts");

  // By the model: what was first typed.
  try {
    const { answers } = await ask(String(said[0]), CHECKS);
    for (const k of Object.keys(CHECKS)) {
      checks[k].p = +answers[k].p.toFixed(3);
      if (answers[k].p > (clear[k] ?? 0.3) && !checks[k].rule) reasons.push(`${WHY[k]} (the model: ${Math.round(answers[k].p * 100)}%)`);
    }
  } catch (e) {
    reasons.push(`the model couldn't be asked (${e.message})`);
  }
  return { pass: reasons.length === 0, reasons, checks, fixed };
}

/**
 * The brief for a winner, from its fixed parts. Nothing in it was typed by anyone in chat.
 * `alone`: it was the only idea when its round was due, so it was picked with no vote.
 */
export function brief(fixed, { round, votes, total, id, now, alone = false }) {
  const by = alone ? `the stream chat, round ${round} (the only idea of its round: picked with no vote)` : `the stream chat's vote, round ${round} (${votes} of ${total} votes)`;
  if (fixed.ability) {
    return [
      `# Chat pick: ${fixed.title}`,
      '',
      `- Picked by: ${by}`,
      `- Written: ${new Date(now).toISOString()}`,
      `- Source: chat (scoreboard idea ${id})`,
      '',
      'This brief was put together by code from a fixed list of abilities. None of its words were typed by anyone in chat.',
      '',
      '## Build',
      '',
      `${fixed.title}: something new the avatar (the character on the walk) can do, and does now and then on the stream's walk.`,
      '',
      '## Limits',
      '',
      '1. Change only the avatar: what it can do, and how that looks. The map and everything on it stay as they are; do not extend the map.',
      '2. Delete nothing. Do not remove or replace anything the avatar already does, or anything that is already there.',
      '3. Add no text: no words, names, numbers or messages on the avatar or anywhere else.',
      '4. No real people, no logos, no brands, and no dance, move or character taken from a game, a film or a show.',
      '5. One small ability, short, and in keeping with a walk along the waterfront. Nothing crude.',
      '',
    ].join('\n');
  }
  if (fixed.detail) {
    return [
      `# Chat pick: ${fixed.title}`,
      '',
      `- Picked by: ${by}`,
      `- Written: ${new Date(now).toISOString()}`,
      `- Source: chat (scoreboard idea ${id})`,
      '',
      'This brief was put together by code from a fixed list of places. None of its words were typed by anyone in chat.',
      '',
      '## Build',
      '',
      `${fixed.title}${fixed.interior ? ', meaning the public inside of it' : ''}: refine what is already there so that it is closer to the reference photos. Nothing new is asked for.`,
      '',
      '## Limits',
      '',
      '1. Stay inside the fixed map border. Do not extend the map.',
      '2. Delete nothing. Do not remove anything that is already there; refine what is.',
      '3. Add no new permanent fixtures (benches, statues, buildings, street furniture).',
      "4. Add no text: no words, names, numbers or messages on signs, walls or anything else.",
      '5. No real people, no logos, no brands.',
      '',
    ].join('\n');
  }
  const where = fixed.where || 'somewhere along the walk, where it suits';
  return [
    `# Chat pick: ${fixed.title}`,
    '',
    `- Picked by: ${by}`,
    `- Written: ${new Date(now).toISOString()}`,
    `- Source: chat (scoreboard idea ${id})`,
    '',
    'This brief was put together by code from fixed lists of things and places. None of its words were typed by anyone in chat.',
    '',
    '## Build',
    '',
    `Add ${fixed.what} ${where}.`,
    '',
    '## Limits',
    '',
    "1. Stay inside the fixed map border: the building's block, and the Embarcadero from the Ferry Building to Pier 39. Do not extend the map.",
    '2. Delete nothing. Do not remove, replace or move anything that is already there.',
    '3. Add no text: no words, names, numbers or messages on signs, walls or anything else.',
    '4. No real people, no logos, no brands.',
    '5. One small detail, in keeping with what is around it.',
    '',
  ].join('\n');
}

const day = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export class Builder {
  /** `dir`: where the briefs, the log and the pause file are. `ask`: the decision model. `cap`: the most built in a day. */
  constructor({ dir, ask, cap = AUTO.cap }) {
    /** Builds logged before this time (ms) are another board's (a demo's, say): they don't count toward today's cap. (The service sets it.) */
    this.since = 0;
    this.dir = dir;
    this.ask = ask;
    this.cap = cap;
  }

  get paused() {
    return existsSync(path.join(this.dir, FILES.pause));
  }

  /** Every auto-build there's been. */
  log() {
    try {
      return readFileSync(path.join(this.dir, FILES.builds), 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line));
    } catch {
      return [];
    }
  }

  /**
   * Something that was written up has been built since (service.mjs: _retire): its briefs aren't
   * waiting for anybody any more, and are put aside, in briefs/built/. Nothing's deleted, and the
   * log of builds stays as it is. Returns the names of the files that were moved.
   */
  retire(title) {
    return this._aside((b) => b.title === title, 'built').map((b) => path.basename(b.file));
  }

  /**
   * Briefs that were written and mustn't be built from after all (service.mjs: _held: they're for
   * something permanent, from before that was Matt's to decide) are put aside too, in briefs/held/.
   * `is(title)`: is this one of them? Returns [{ title, file }] for the files that were moved (`file`
   * from the private folder: 'briefs/held/…').
   */
  hold(is) {
    return this._aside((b) => typeof b.title === 'string' && is(b.title), 'held');
  }

  /** The briefs of the builds `which` picks out, where they're still waiting, are moved into briefs/`folder`/: [{ title, file }]. */
  _aside(which, folder) {
    const moved = [];
    for (const b of this.log()) {
      if (typeof b.brief !== 'string' || !which(b)) continue;
      const from = path.join(this.dir, b.brief);
      if (!existsSync(from)) continue;
      const aside = path.join(this.dir, FILES.briefs, folder);
      try {
        mkdirSync(aside, { recursive: true });
        renameSync(from, path.join(aside, path.basename(from)));
        moved.push({ title: b.title, file: path.join(FILES.briefs, folder, path.basename(from)) });
      } catch {}
    }
    return moved;
  }

  /** How many have been built on the day of `now`. */
  today(now) {
    return this.log().filter((b) => Date.parse(b.time) >= this.since && day(Date.parse(b.time)) === day(now)).length;
  }

  /**
   * A vote's winner, or the one idea of a round that had no other (`round.alone`: service.mjs).
   * Resolves { outcome: 'built', file, title } or { outcome: 'review', reasons }.
   * `round`: { id, votes, total, alone }.
   */
  async handle(idea, round, now) {
    const result = await check(idea, this.ask);
    const reasons = [...result.reasons];
    if (this.paused) reasons.push('auto-building is paused (the PAUSE file is there)');
    const built = this.today(now);
    if (built >= this.cap) reasons.push(`today's cap is reached (${built} of ${this.cap} built)`);
    if (reasons.length) return { outcome: 'review', reasons, checks: result.checks };

    const fixed = result.fixed;
    const text = brief(fixed, { round: round.id, votes: round.votes, total: round.total, id: idea.id, now, alone: !!round.alone });
    // (Belt and braces: a brief with an address in it isn't written.)
    if (addressed(text)) return { outcome: 'review', reasons: ['the brief would have had an address in it'], checks: result.checks };
    const briefs = path.join(this.dir, FILES.briefs);
    mkdirSync(briefs, { recursive: true });
    const name = `${day(now)}-round-${round.id}-${fixed.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}.md`;
    const file = path.join(briefs, name);
    writeFileSync(file, text);
    appendFileSync(
      path.join(this.dir, FILES.builds),
      `${JSON.stringify({ time: new Date(now).toISOString(), round: round.id, idea: idea.id, title: fixed.title, votes: round.votes, total: round.total, ...(round.alone ? { alone: true } : {}), brief: path.join(FILES.briefs, name), checks: result.checks, sent: false, note: 'brief written; nothing is sent to Codex from here' })}\n`,
    );
    return { outcome: 'built', file, title: fixed.title, checks: result.checks };
  }
}
