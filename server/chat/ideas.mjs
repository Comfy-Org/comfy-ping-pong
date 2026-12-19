/**
 * The scoreboard: what chat has suggested, with like put with like.
 *
 *   canon(text)   a suggestion made of fixed parts, if it's as simple as "add a thing somewhere
 *                 on the map": { title: 'Add a few seagulls at Pier 7', … }. null if it says more
 *                 than that, or anything a winner mustn't (words.mjs). `fixture`: the thing is one
 *                 of the permanent ones (words.mjs: FIXTURES: a bench, a fountain, a street lamp),
 *                 which chat doesn't get to add: it's read, and it's Matt's.
 *   ability(text) a suggestion for the avatar (the character on the walk): a move, an emote,
 *                 something to ride. { title: 'Teach the avatar to dance', … }, the title fixed for
 *                 each ability there is (words.mjs: ABILITIES). null if it isn't one.
 *   loose(text)   a suggestion that says more than that, put into fixed parts anyway: the one or
 *                 two known things it names and the place, and none of its other words. For the
 *                 screen and for counting; never for building without Matt.
 *   present(text) how a suggestion goes on the board: its title and one-line summary, both made
 *                 of fixed parts. NOTHING ANYONE TYPED IS EVER A TITLE: a suggestion that can't be
 *                 put into fixed parts is counted for an idea it's another way of saying, if
 *                 there is one, and is otherwise Matt's to read. One for a permanent fixture
 *                 doesn't go on the board at all: it's Matt's, with its fixed words for his list.
 *   clean(text)   a suggestion's own words tidied (plain characters, no links, no address). Not
 *                 shown anywhere now; kept for the "needs Matt" list.
 *   Board         the ideas that are open: the backlog. One that means the same as one already
 *                 there is that idea with another supporter. Ranked by how many different people
 *                 are behind each, lately; gone when nobody's mentioned them for a few hours.
 */
import { discreet, addressed, upstairs } from '../../src/stream/Discreet.js';
import { THINGS, FIXTURES, PLACES, DETAIL_ASKS, DETAIL_WORDS, INTERIOR, INTERIORS, COUNTS, NUMBER_WORDS, MODS, FILLER, DELETES, WRITES, OUTSIDE, EXPANDS, INJECTS, NEGATES, ABILITIES, AVATAR, AVATAR_FILLER, AVATAR_ASKS, AVATAR_BARE, AVATAR_OTHERS, rude, named, strayPier } from './words.mjs';
import { BACKLOG, MEANING } from './config.mjs';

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
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** What a one-line summary calls a thing, where that isn't just its plural: "fog", not "patches of fog". */
const SHORT = new Map(THINGS.filter((o) => o[3]).map((o) => [o[0], o[3]]));
/** The things that are permanent (words.mjs: FIXTURES), by name: what chat doesn't get to add. */
const PERMANENT = new Set(FIXTURES.map((f) => f[0]));

/**
 * The permanent fixtures an idea is for, from its key ("bench@Ferry Building", "bench+seagull@Pier 7"):
 * ['bench']. None for an ability's, or a key that isn't one.
 */
export function fixtures(key) {
  const s = typeof key === 'string' ? key : '';
  if (!s.includes('@') || s.startsWith('avatar:')) return [];
  return s.slice(0, s.indexOf('@')).split('+').filter((name) => PERMANENT.has(name));
}

/** Why a suggestion for one is Matt's: what his list says of it. */
export const fixtureWhy = (names) => `it asks for a permanent fixture (${names.join(', ')}): Matt's to decide, not chat's vote`;

/**
 * Why a suggestion can't be put into fixed parts at all, whatever it names ('' if it can): it
 * takes something away, puts words on something, is about somewhere off the map, says not to, or
 * may name a person or a brand. Such a one is never counted for another idea either: "remove the
 * benches" isn't one more for "add a bench".
 */
export function barred(text) {
  const raw = String(text ?? '');
  if (upstairs(raw)) return "it's about upstairs, which the stream doesn't show";
  if (DELETES.test(raw)) return 'it asks for something to be taken away';
  if (WRITES.test(raw)) return "it may put chat's words on a sign or a wall";
  if (OUTSIDE.test(raw) || EXPANDS.test(raw) || strayPier(raw)) return "it's about somewhere off the map";
  if (INJECTS.test(raw)) return 'it reads as an instruction for a machine';
  const who = named(raw);
  if (who) return `it may name a person or a brand ("${who}")`;
  if (rude(raw)) return "it isn't fit to show";
  if (NEGATES.test(raw)) return 'it says what not to do';
  return '';
}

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
  for (const [one, many, re] of THINGS) {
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
    /** It's one of the permanent things: read, and Matt's (present, fixed). */
    fixture: PERMANENT.has(thing.one),
    count,
    mods,
    place: place?.name ?? null,
    what,
    where: place?.at ?? '',
    key: `${thing.one}@${place?.name ?? ''}`,
    title: `Add ${what}${place ? ` ${place.at}` : ''}`,
    /** One line for a list: "Seagulls at Pier 7", "Small dog in Rudy Park". */
    summary: cap([...mods, SHORT.get(thing.one) ?? (count === 1 ? thing.one : thing.many)].join(' ')) + (place ? ` ${place.at}` : ''),
  };
}

/** A loose reading leaves at most this many of a suggestion's own words unsaid. */
const LOOSE = 4;

/**
 * A suggestion for the avatar: one of the abilities there are (words.mjs: ABILITIES), asked for of
 * the avatar. Returns the fixed parts it goes by:
 *
 *   { ability, key, title, summary, what, where: '', exact, asked }
 *
 * `exact`: it's the ability and nothing else but small words ("teach him to dance", "can we get a
 * wave emote please", and "i love to dance" too). Otherwise it says a little more (at most a few
 * words: "make him dance for the tourists"), and only the ability is kept of it. `asked`: it's
 * exact, and it plainly asks: the ability by itself ("dance", "wave emote"), or with the words of
 * asking ("teach", "make", "add", "can he"…) and nobody in it but the avatar (not "i", "my dog",
 * "anyone"). Only one that's asked is taken at its word: counted without the model's say, and
 * written up as a brief if it wins.
 *
 * null if it names no ability; if it's an ability whose word could be about something else and the
 * avatar isn't mentioned ("add a bike", "waves at pier 7", "people running"); or if it's barred
 * (it's about upstairs, names somebody, says not to…). Of two ("teach him to dance and wave") it's
 * the first.
 */
export function ability(text) {
  const raw = String(text ?? '');
  if (barred(raw)) return null;
  // (A door number is left in, and a message with a number in it isn't one of these: nothing of an address is taken for a request.)
  let s = lower(raw);
  const found = [];
  for (const a of ABILITIES) {
    const m = a.re.exec(s);
    if (!m) continue;
    // ("ride a bike", said so and with nothing else, is his to ride.)
    found.push({ a, at: m.index, rode: /\brid(?:e|es|ing)\b/.test(m[0]) });
    s = s.replace(all(a.re), (w) => ' | '.padEnd(w.length + 3));
  }
  if (!found.length) return null;
  const cued = AVATAR.test(s);
  // (Two of them, "teach him to dance and wave": the first he's asked for is the one.)
  if (found.length > 1 && !cued) return null;
  const { a, rode } = found.sort((x, y) => x.at - y.at)[0];
  if (!a.sure && !cued && !rode) return null;
  // (Where he'd do it isn't part of it: an ability is his wherever he is.)
  let placed = false;
  for (const p of PLACES) {
    const was = s;
    s = s.replace(all(p.re), ' ');
    placed ||= s !== was;
  }
  // (With a thing in it too, "a statue of a man waving", "let him sit on a bench", it's read for the thing.)
  if (/\d/.test(s) || THINGS.some(([, , re]) => re.test(s))) return null;
  const words = s.split(/[\s|]+/).filter(Boolean);
  const rest = words.filter((w) => !FILLER.has(w) && !AVATAR_FILLER.has(w) && !COUNT_WORDS.has(w));
  const exact = rest.length === 0;
  // (With more said than the ability, it has to be plainly the avatar's: "dance party at pier 7" isn't.)
  if (!exact && (!cued || rest.length > LOOSE)) return null;
  const bare = words.every((w) => AVATAR_BARE.has(w));
  // ("can you make him dance" asks, and its "you" is nobody; so does "i want him to dance", where "i want to dance" doesn't.)
  let polite = s.replace(/\b(?:can|could|would|will) (?:you|u|we|i)\b/g, ' can ');
  if (cued) polite = polite.replace(/\b(?:i|we) (?:really )?(?:want|need|think|wish|vote|say|suggest)\b|\b(?:i|we) (?:would|d) (?:like|love)\b/g, ' want ');
  const said = polite.split(/[\s|]+/).filter(Boolean);
  const asked = exact && (bare || (said.some((w) => AVATAR_ASKS.has(w)) && !said.some((w) => AVATAR_OTHERS.has(w))));
  return { ability: a.key, key: `avatar:${a.key}`, title: a.title, summary: a.summary, what: a.title, where: '', exact, asked };
}

/**
 * The fixed parts a suggestion is made of and nothing else, a thing's or an ability's (plainly asked
 * for). null if it has none, or says more than them. A permanent fixture's are among these: it's
 * read as exactly as anything is.
 */
export function parts(text) {
  const a = ability(text);
  if (a) return a.asked ? a : null;
  return canon(text);
}

/**
 * The fixed parts a suggestion can be written out from: what a brief is made of. null if it has
 * none, and for a permanent fixture: no brief is ever made of one of those.
 */
export function fixed(text) {
  const d = detail(text);
  if (d) return d;
  const p = parts(text);
  return p && !p.fixture ? p : null;
}

/**
 * A suggestion that says more than fixed parts can, put into them anyway: the one or two known
 * things it names and the place, and none of its other words. "can we get some food trucks
 * outside the exploratorium, they'd be handy" is "Food carts outside the Exploratorium". null if
 * it names nothing known, more than two things or two places, or is barred. `fixture`: one of the
 * things it names is permanent (FIXTURES).
 */
export function loose(text) {
  const raw = String(text ?? '');
  if (barred(raw)) return null;
  let s = lower(raw.replace(DOOR, ''));
  const places = [];
  for (const p of PLACES) {
    const was = s;
    s = s.replace(all(p.re), ' | ');
    if (s !== was) places.push(p);
  }
  if (places.length > 1) return null;
  const things = [];
  let theirs = false;
  for (const [one, many, re] of THINGS) {
    let hit = false;
    let plural = false;
    s = s.replace(all(re), (m, ...rest) => {
      hit = true;
      plural ||= /(?:[^s]s|men|ies)$/.test(m.trim());
      // ("the benches", "those trees": it's about ones that are there, which isn't asking for any.)
      const at = rest.find((r) => typeof r === 'number');
      theirs ||= /\b(?:the|those|these|that|this|its|their|your|our|my)\s+(?:\w+\s+)?$/.test(s.slice(0, at)) && !/^(?:the|those|these)\b/.test(m.trim());
      return ' | ';
    });
    if (hit) things.push({ one, many, plural });
  }
  if (things.length < 1 || things.length > 2 || theirs || /\d{3,}/.test(s)) return null;
  // (Much said besides the thing and the place, and the thing and the place aren't the gist of it.)
  const rest = s.split(/[\s|]+/).filter((w) => w && !FILLER.has(w) && !COUNT_WORDS.has(w) && !/^\d+$/.test(w));
  if (rest.length > LOOSE) return null;
  const place = places[0] ?? null;
  const asked = things.map((t) => (t.plural ? t.many : `${an(t.one)} ${t.one}`)).join(' and ');
  const named_ = things.map((t) => SHORT.get(t.one) ?? (t.plural ? t.many : t.one)).join(' and ');
  return {
    objects: things.map((t) => t.one),
    fixture: things.some((t) => PERMANENT.has(t.one)),
    place: place?.name ?? null,
    key: `${things.map((t) => t.one).sort().join('+')}@${place?.name ?? ''}`,
    title: `Add ${asked}${place ? ` ${place.at}` : ''}`,
    summary: cap(named_) + (place ? ` ${place.at}` : ''),
  };
}

/**
 * A request for more detail on a landmark or a place that's already there ("work on the details on
 * the interior of the ferry building", "polish the bocce courts", "add more details to Scope Arena"):
 * not something new, and not a change to what's there, so it's an idea of its own in fixed words:
 *
 *   { detail: true, interior, place, key, title, summary, what, where }
 *
 * `title` is "Add more detail to the Ferry Building", or "… to the Ferry Building interior" if the
 * inside of a public landmark (words.mjs: INTERIORS) is asked for. Nothing of what was typed is in it.
 *
 * It has to ask for detail in so many words (DETAIL_ASKS), name one place on the map, and have
 * nothing else in it but the words of asking and of detail (DETAIL_WORDS). So it isn't one if it
 * names a thing to add, a permanent fixture among them (a bench, a statue, a new building), or says
 * anything else. null then, and for anything barred (barred: upstairs, off the map, a name…).
 */
export function detail(text) {
  const raw = String(text ?? '');
  if (!DETAIL_ASKS.test(raw) || barred(raw) || addressed(raw)) return null;
  // (A door's number, "201 Spear": not a request to detail the street.)
  if (DOOR.test(raw)) { DOOR.lastIndex = 0; return null; }
  DOOR.lastIndex = 0;
  let s = lower(raw.replace(DOOR, ''));
  const places = [];
  for (const p of PLACES) {
    const was = s;
    s = s.replace(all(p.re), ' | ');
    if (s !== was) places.push(p);
  }
  if (places.length !== 1) return null;
  const place = places[0];
  if (THINGS.some(([, , re]) => re.test(s)) || /\d/.test(s)) return null;
  const inside = INTERIOR.test(s);
  if (inside && !INTERIORS.has(place.name)) return null;
  s = s.replace(all(INTERIOR), ' ');
  const rest = s.split(/[\s|]+/).filter((w) => w && !FILLER.has(w) && !DETAIL_WORDS.has(w) && !COUNT_WORDS.has(w));
  if (rest.length) return null;
  const the = /^(?:Pier \d+|Broadway)$|\bPark$|\b(?:Arena|Hall|Plaza|District)$|^Downtown Norfolk|\b(?:St|Street|Avenue|Boulevard)$/.test(place.name) ? '' : 'the ';
  const name = `${the}${place.name}${inside ? ' interior' : ''}`;
  return {
    detail: true,
    interior: inside,
    place: place.name,
    key: `detail@${place.name}${inside ? ' interior' : ''}`,
    title: `Add more detail to ${name}`,
    summary: `More detail for ${name}`,
    what: `more detail to ${name}`,
    where: '',
  };
}

// ------------------------------------------------------------------ like with like


const COUNT_WORDS = new Set(['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'dozen', 'one']);
const stem = (w) => {
  let s = w.replace(/(ch|sh|ss|x)es$/, '$1').replace(/ies$/, 'y').replace(/([^s])s$/, '$1');
  if (s.length > 5) s = s.replace(/ing$/, '');
  return s;
};

/** What a suggestion is about: its place (@), its thing (#), and its other words down to their stems. One for the avatar is its ability (^) and nothing else. */
export function tokens(text) {
  const a = ability(text);
  if (a) return new Set([`^${a.ability}`]);
  // (One for more detail is its place, inside or out, and nothing else: never one for a thing to add there.)
  const d = detail(text);
  if (d) return new Set([`~${d.key}`]);
  let s = lower(text);
  const out = new Set();
  for (const p of PLACES) {
    const was = s;
    s = s.replace(all(p.re), ' ');
    if (s !== was) out.add(`@${p.name}`);
  }
  for (const [one, , re] of THINGS) {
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
  for (const mark of ['#', '@', '^', '~']) {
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
/** This alike, and they're one idea; this alike, and they may be (the model's asked: config.mjs). */
export const SAME = MEANING.same;
export const MAYBE = MEANING.maybe;

// ------------------------------------------------------------------ the board

/**
 * How a suggestion goes on the board:
 *   { title, summary, key, canon, tokens }   it can be said in fixed parts (canon is null if only loosely)
 *   { unsaid, tokens }                       it can't: it can be counted for an idea it's another way of
 *                                            saying, and if there's none it's Matt's
 *   { review }                               it's barred: Matt's, and counted for nothing
 *   { review, fixture, title, summary, key } it's for something permanent (FIXTURES), exactly or loosely:
 *                                            Matt's, and counted for nothing. The fixed words are for his
 *                                            list (and so that it's on it once, however it's said): there's
 *                                            no `canon`, so nothing takes it for an idea that can be built
 */
export function present(text) {
  const bar = barred(text);
  if (bar) return { review: bar };
  const toks = [...tokens(text)];
  // (For the avatar first: "let him ride a bike" isn't a bicycle for the street.)
  const a = ability(text);
  if (a) return { title: a.title, summary: a.summary, key: a.key, canon: a.asked ? a : null, tokens: toks };
  // (More detail on what's there: before it's read for a thing to add.)
  const d = detail(text);
  if (d) return { title: d.title, summary: d.summary, key: d.key, canon: d, tokens: toks };
  const c = canon(text);
  const said = c ?? loose(text);
  if (said?.fixture) {
    const names = fixtures(said.key);
    return { review: fixtureWhy(names), fixture: names, title: said.title, summary: said.summary, key: said.key, canon: null, tokens: toks };
  }
  if (said) return { title: said.title, summary: said.summary, key: said.key, canon: c, tokens: toks };
  return { unsaid: "it can't be put into fixed words for the screen", tokens: toks };
}

const HOUR = 3600e3;

export class Board {
  /** `settings`: { half, expire, most } (config.mjs: BACKLOG). */
  constructor(saved = null, settings = BACKLOG) {
    this.settings = settings;
    this.ideas = Array.isArray(saved?.ideas) ? saved.ideas : [];
    this.n = Number.isFinite(saved?.n) ? saved.n : this.ideas.length;
    this.gone = Number.isFinite(saved?.gone) ? saved.gone : 0;
    for (const idea of this.ideas) {
      // (As it was kept before supporters had times: a list of who.)
      if (Array.isArray(idea.supporters)) idea.supporters = Object.fromEntries(idea.supporters.map((w) => [w, idea.last ?? idea.first ?? 0]));
      idea.summary ??= idea.canon?.summary ?? String(idea.title ?? '').replace(/^Add (?:an? |a few )?/, '').replace(/^./, (ch) => ch.toUpperCase());
      idea.count ??= Object.keys(idea.supporters).length;
    }
    /** The open ideas by their fixed parts: the same thing in the same place is found at once. */
    this.keys = new Map();
    for (const idea of this.ideas) if (idea.state === 'open' && idea.key) this.keys.set(idea.key, idea);
  }

  /** How many different people have been behind it. */
  static points(idea) {
    return idea.count ?? Object.keys(idea.supporters).length;
  }

  /** The same, each counting for less the longer ago they last spoke up for it: half as much after `half` seconds. */
  score(idea, now) {
    const half = this.settings.half * 1000;
    let sum = 0;
    for (const who in idea.supporters) sum += 0.5 ** (Math.max(0, now - idea.supporters[who]) / half);
    return sum;
  }

  get open() {
    return this.ideas.filter((i) => i.state === 'open');
  }

  /** The open ideas, best first: most behind them lately, then the one that's been waiting longest. */
  top(n = Infinity, now = Date.now()) {
    return this.open
      .map((idea) => [this.score(idea, now), idea])
      .sort((a, b) => b[0] - a[0] || a[1].first - b[1].first)
      .slice(0, n)
      .map(([, idea]) => idea);
  }

  /** The open ideas, the one last spoken up for first: what's coming in. */
  latest(n = Infinity) {
    return this.open.sort((a, b) => b.last - a.last || b.first - a.first).slice(0, n);
  }

  get(id) {
    return this.ideas.find((i) => i.id === id) ?? null;
  }

  /** The open idea this is another way of saying, if there's one: the same fixed parts, or words enough alike. */
  like(shown) {
    const twin = shown.key ? this.keys.get(shown.key) : null;
    if (twin?.state === 'open') return twin;
    return this.near(shown, SAME)[0]?.idea ?? null;
  }

  /** The open ideas whose words are at least `least` like this one's, most alike first: [{ idea, alike }]. */
  near(shown, least = MAYBE, most = 3) {
    const out = [];
    for (const idea of this.ideas) {
      if (idea.state !== 'open') continue;
      const alike = similar(idea.tokens, shown.tokens);
      if (alike >= least) out.push({ idea, alike });
    }
    return out.sort((a, b) => b.alike - a.alike).slice(0, most);
  }

  /** `who` is behind `idea` (they asked for it, or voted for it). True if they weren't already. */
  back(idea, who, now) {
    const fresh = !(who in idea.supporters);
    idea.supporters[who] = now;
    if (fresh) idea.count = (idea.count ?? 0) + 1;
    idea.last = Math.max(idea.last, now);
    return fresh;
  }

  /**
   * A suggestion that's been accepted goes on: `shown` is present(text), `who` is the hash of who
   * said it. `twin`: the idea it's been found to be another way of saying, if that's been looked
   * into already. Returns { idea, merged }, or { idea: null } if it's nothing that's there and can't
   * be said in fixed parts itself.
   */
  add(shown, text, who, now, twin = this.like(shown)) {
    if (twin) {
      this.back(twin, who, now);
      if (!twin.canon && shown.canon && shown.key === twin.key) {
        // It was only loosely this; now it's been said in fixed parts exactly, and those are what it goes by.
        twin.canon = shown.canon;
        twin.title = shown.title;
        twin.summary = shown.summary;
        twin.said.unshift(text);
        twin.said.length = Math.min(twin.said.length, 5);
      } else if (twin.said.length < 5 && !twin.said.includes(text)) twin.said.push(text);
      return { idea: twin, merged: true };
    }
    if (!shown.title) return { idea: null, merged: false };
    const idea = {
      id: `c${++this.n}`,
      title: shown.title,
      summary: shown.summary,
      source: 'chat',
      key: shown.key ?? '',
      canon: shown.canon ?? null,
      tokens: shown.tokens,
      supporters: { [who]: now },
      count: 1,
      votes: 0,
      rounds: 0,
      state: 'open',
      first: now,
      last: now,
      /** What was typed, kept off the screen: for Matt, and for the checks a winner goes through. */
      said: [text],
    };
    this.ideas.push(idea);
    if (idea.key) this.keys.set(idea.key, idea);
    return { idea, merged: false };
  }

  /** An idea leaves the backlog: 'building', 'review' (it's with Matt), or 'expired'. */
  close(idea, state, now = Date.now()) {
    idea.state = state;
    idea.closed = now;
    if (idea.key && this.keys.get(idea.key) === idea) this.keys.delete(idea.key);
  }

  /** Has chat picked this lately (it's being built, or it's with Matt)? Asking for it again isn't a new idea: it's been picked. */
  picked(shown, now = Date.now()) {
    const rest = (this.settings.rest ?? 0) * 1000;
    for (const idea of this.ideas) {
      if ((idea.state !== 'building' && idea.state !== 'review') || now - (idea.closed ?? idea.last) >= rest) continue;
      if (shown.key ? idea.key === shown.key : similar(idea.tokens, shown.tokens) >= SAME) return idea;
    }
    return null;
  }

  /**
   * Keeps the backlog to what's alive: an open idea nobody's mentioned for `expire` seconds goes,
   * and if there are still more than `most`, the ones with least behind them go. (An idea that's in
   * the round being voted on, `held`, stays.) What's closed is forgotten after a day. Returns how
   * many went.
   */
  tidy(now = Date.now(), held = []) {
    const { expire, most } = this.settings;
    let went = 0;
    for (const idea of this.ideas) {
      if (idea.state !== 'open' || held.includes(idea.id)) continue;
      if (now - idea.last > expire * 1000) {
        this.close(idea, 'expired');
        went++;
        continue;
      }
      // (Who spoke up that long ago counts for next to nothing by now, and needn't be kept. The count stays.)
      for (const who in idea.supporters) if (now - idea.supporters[who] > expire * 1000) delete idea.supporters[who];
    }
    const open = this.open;
    if (open.length > most) {
      const ranked = this.top(Infinity, now);
      for (const idea of ranked.slice(most)) {
        if (held.includes(idea.id)) continue;
        this.close(idea, 'expired');
        went++;
      }
    }
    this.gone += went;
    this.ideas = this.ideas.filter((i) => i.state === 'open' || (i.state !== 'expired' && now - i.last < 24 * HOUR));
    return went;
  }

  /** What the stream page may have of an idea: no one's name or hash, and none of what was typed. */
  static shown(idea) {
    return {
      id: idea.id,
      title: idea.title,
      summary: idea.summary,
      source: idea.source,
      points: Board.points(idea),
      supporters: Board.points(idea),
      votes: idea.votes,
      state: idea.state,
      first: new Date(idea.first).toISOString(),
      last: new Date(idea.last).toISOString(),
    };
  }

  save() {
    return { n: this.n, gone: this.gone, ideas: this.ideas };
  }
}
