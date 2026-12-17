/**
 * The scoreboard: what chat has suggested, with like put with like.
 *
 *   clean(text)   a suggestion as it can be put on the screen: plain characters, no links, no
 *                 names called out, no address (stream/Discreet.js), nothing rude, not too long.
 *                 '' if there's no fit way to show it.
 *   canon(text)   the same suggestion made of fixed parts, if it's as simple as "add a thing
 *                 somewhere on the map": { title: 'Add a wooden bench at the Ferry Building', … }.
 *                 null if it says more than that, or anything a winner mustn't (words.mjs).
 *   Board         the ideas. One that's much like one already there is the same idea with another
 *                 supporter, not a new one.
 *
 * An idea's title is its fixed-parts form if it has one, and the cleaned-up words if not. Only an
 * idea with a fixed-parts form can ever be built without Matt (winner.mjs).
 */
import { discreet, addressed, upstairs } from '../../src/stream/Discreet.js';
import { OBJECTS, PLACES, COUNTS, NUMBER_WORDS, MODS, FILLER, DELETES, WRITES, OUTSIDE, EXPANDS, INJECTS, rude, named, strayPier } from './words.mjs';

const all = (re) => new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
const lower = (text) => ` ${String(text ?? '').toLowerCase().replace(/['’]s\b/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ')} `;

/**
 * A door's number, in front of the street it's on: "201 spear". The number is never kept, on the
 * screen or in a brief. The suggestion is about the street.
 */
const DOOR = /\b\d{1,5}\s+(?=(?:the\s+)?(?:spear|howard|steuart|main|market|mission|folsom|harrison|beale|fremont|drumm|davis|embarcadero|broadway)\b)/gi;

/** The longest a title is on the screen (characters). */
export const LONGEST = 72;

export function clean(text) {
  let s = String(text ?? '').normalize('NFKC');
  s = s.replace(/https?:\/\/\S+|www\.\S+/gi, ' ').replace(/@\w+/g, ' ').replace(DOOR, '');
  // Plain characters only: no emoji, no letters that only look like letters, no markup.
  s = s.replace(/[^A-Za-z0-9 ,.'!?&()/-]/g, ' ');
  s = s.replace(/([!?.,-])\1+/g, '$1').replace(/\s+/g, ' ').trim();
  s = s.replace(/^(?:(?:hey|hi|hello|yo|ok|okay|um|so|and|also|pls|plz|please|suggestion|idea|request|chat|dev|devs)\b[\s,:!.-]*)+/i, '');
  s = s.replace(/[\s,;:!.-]*\b(?:please|pls|plz|thanks|thank you|thx|ty|lol|lmao|haha|would be (?:so |really |very )?(?:nice|cool|sick|great|awesome|fun|cute|lovely|neat|amazing|rad|dope))[\s!.]*$/i, '');
  s = s.replace(/[\s,;:!.?-]+$/, '').trim();
  const letters = s.replace(/[^A-Za-z]/g, '');
  if (letters.length > 6 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) s = s.toLowerCase();
  s = discreet(s);
  if (!s) return '';
  s = s[0].toUpperCase() + s.slice(1);
  if (s.length > LONGEST) s = `${s.slice(0, LONGEST - 2).replace(/\s+\S*$/, '')}…`;
  if (s.length < 8 || s.split(' ').length < 2) return '';
  // (A long number is a phone, a price or an address, none of them a suggestion.)
  if (/\d{3,}/.test(s) || addressed(s) || upstairs(s) || rude(s)) return '';
  return s;
}

const an = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

/** A suggestion made of fixed parts, or null. */
export function canon(text) {
  const raw = String(text ?? '');
  if (DELETES.test(raw) || WRITES.test(raw) || OUTSIDE.test(raw) || EXPANDS.test(raw) || INJECTS.test(raw)) return null;
  if (named(raw) || rude(raw) || strayPier(raw) || upstairs(raw)) return null;
  let s = lower(raw.replace(DOOR, ''));
  // Where.
  const places = [];
  for (const p of PLACES) {
    const was = s;
    s = s.replace(all(p.re), ' | ');
    if (s !== was) places.push(p);
  }
  if (places.length > 1) return null;
  // What: one kind of thing.
  const things = [];
  for (const [one, many, re] of OBJECTS) {
    let hit = false;
    let plural = false;
    s = s.replace(all(re), (m) => {
      hit = true;
      plural ||= /(?:[^s]s|men|ies)$/.test(m.trim());
      return ' | ';
    });
    if (hit) things.push({ one, many, plural });
  }
  if (things.length !== 1) return null;
  const thing = things[0];
  // How many.
  let count = null;
  for (const [re, n] of COUNTS) {
    if (!re.test(s)) continue;
    count ??= n;
    s = s.replace(all(re), ' ');
  }
  if (/\d/.test(s)) return null; // (a number that isn't a small count)
  count ??= thing.plural ? 'few' : 1;
  // What it's like.
  const mods = [];
  for (const [re, word] of MODS) {
    if (!re.test(s)) continue;
    mods.push(word);
    s = s.replace(all(re), ' ');
  }
  if (mods.length > 2) return null;
  // And nothing else but the words of asking.
  if (s.split(/[\s|]+/).some((w) => w && !FILLER.has(w))) return null;

  const place = places[0] ?? null;
  const noun = count === 1 ? thing.one : thing.many;
  const lead = mods[0] ?? noun;
  const qty = count === 1 ? an(lead) : count === 'few' ? 'a few' : NUMBER_WORDS[count];
  const what = [qty, ...mods, noun].join(' ');
  return {
    object: thing.one,
    count,
    mods,
    place: place?.name ?? null,
    what,
    where: place?.at ?? '',
    key: `${thing.one}@${place?.name ?? ''}`,
    title: `Add ${what}${place ? ` ${place.at}` : ''}`,
  };
}

// ------------------------------------------------------------------ like with like

const COUNT_WORDS = new Set(['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'dozen', 'one']);
const stem = (w) => {
  let s = w.replace(/(ch|sh|ss|x)es$/, '$1').replace(/ies$/, 'y').replace(/([^s])s$/, '$1');
  if (s.length > 5) s = s.replace(/ing$/, '');
  return s;
};

/** What a suggestion is about: its place (@), its thing (#), and its other words down to their stems. */
export function tokens(text) {
  let s = lower(text);
  const out = new Set();
  for (const p of PLACES) {
    const was = s;
    s = s.replace(all(p.re), ' ');
    if (s !== was) out.add(`@${p.name}`);
  }
  for (const [one, , re] of OBJECTS) {
    const was = s;
    s = s.replace(all(re), ' ');
    if (s !== was) out.add(`#${one}`);
  }
  for (const w of s.split(/\s+/)) {
    if (!w || FILLER.has(w) || COUNT_WORDS.has(w) || /^\d+$/.test(w)) continue;
    out.add(stem(w));
  }
  return out;
}

/** How alike two suggestions are, 0 to 1, from their tokens. A different thing, or a different place, is a different idea. */
export function similar(a, b) {
  const A = a instanceof Set ? a : new Set(a);
  const B = b instanceof Set ? b : new Set(b);
  for (const mark of ['#', '@']) {
    const mine = [...A].filter((t) => t[0] === mark);
    const theirs = [...B].filter((t) => t[0] === mark);
    if (mine.length && theirs.length && !mine.some((t) => B.has(t))) return 0;
  }
  const shared = [...A].filter((t) => B.has(t)).length;
  if (!shared) return 0;
  const jaccard = shared / (A.size + B.size - shared);
  const within = shared / Math.min(A.size, B.size);
  return Math.max(jaccard, shared >= 2 ? within * 0.75 : 0);
}
/** This alike, and they're one idea. */
export const SAME = 0.6;

// ------------------------------------------------------------------ the board

/**
 * How a suggestion would go on the board: { title, canon, tokens }, or { review: why } if it
 * can't be shown as it is and needs Matt to look at it.
 */
export function present(text) {
  if (upstairs(text)) return { review: "it's about upstairs, which the stream doesn't show" };
  const c = canon(text);
  const who = c ? '' : named(text);
  if (who) return { review: `it may name a person or a brand ("${who}")` };
  const title = c?.title ?? clean(text);
  if (!title) return { review: "there's no fit way to put it on the screen" };
  return { title, canon: c, tokens: [...tokens(text)] };
}

export class Board {
  constructor(saved = null) {
    this.ideas = Array.isArray(saved?.ideas) ? saved.ideas : [];
    this.n = Number.isFinite(saved?.n) ? saved.n : this.ideas.length;
  }

  static points(idea) {
    return idea.supporters.length + idea.votes;
  }

  /** The open ideas, best first: most points, then the one that's been waiting longest. */
  top(n = Infinity) {
    return this.ideas
      .filter((i) => i.state === 'open')
      .sort((a, b) => Board.points(b) - Board.points(a) || a.first - b.first)
      .slice(0, n);
  }

  get(id) {
    return this.ideas.find((i) => i.id === id) ?? null;
  }

  /** The open idea this is another way of saying, if there's one. */
  like(shown) {
    let best = null;
    let most = 0;
    for (const idea of this.ideas) {
      if (idea.state !== 'open') continue;
      const s = shown.canon && idea.key === shown.canon.key ? 1 : similar(idea.tokens, shown.tokens);
      if (s >= SAME && s > most) [best, most] = [idea, s];
    }
    return best;
  }

  /**
   * A suggestion that's been accepted goes on: `shown` is present(text), `who` is the hash of who
   * said it. Returns { idea, merged }.
   */
  add(shown, text, who, now) {
    const twin = this.like(shown);
    if (twin) {
      if (!twin.supporters.includes(who)) twin.supporters.push(who);
      twin.last = now;
      if (twin.said.length < 5 && !twin.said.includes(text)) twin.said.push(text);
      return { idea: twin, merged: true };
    }
    const idea = {
      id: `c${++this.n}`,
      title: shown.title,
      source: 'chat',
      key: shown.canon?.key ?? '',
      canon: shown.canon ?? null,
      tokens: shown.tokens,
      supporters: [who],
      votes: 0,
      rounds: 0,
      state: 'open',
      first: now,
      last: now,
      /** What was typed, kept off the screen: for Matt, and for the checks a winner goes through. */
      said: [text],
    };
    this.ideas.push(idea);
    return { idea, merged: false };
  }

  /** What the stream page may have of an idea: no one's name or hash, and none of what was typed. */
  static shown(idea) {
    return {
      id: idea.id,
      title: idea.title,
      source: idea.source,
      points: Board.points(idea),
      supporters: idea.supporters.length,
      votes: idea.votes,
      state: idea.state,
      first: new Date(idea.first).toISOString(),
      last: new Date(idea.last).toISOString(),
    };
  }

  save() {
    return { n: this.n, ideas: this.ideas };
  }
}
