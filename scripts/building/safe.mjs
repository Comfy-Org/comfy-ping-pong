/**
 * What may be put on the stream by something nobody is watching over (scripts/stream-building-status.mjs:
 * the "Building now" line, and what goes into "Recently changed"). Two checks, written apart from
 * each other so that a hole in one isn't a hole in both, and a third opinion when it's there:
 *
 *   first     the stream's own rules (src/stream/Discreet.js): no address, nothing of upstairs,
 *             nothing that has the building's number on it. The page applies them again to whatever
 *             it's given.
 *   second    here: a strict list of what's never said (BLOCKED), no number at all but a pier's,
 *             plain characters only; and for the "Building now" line, every word of it must be one
 *             this file knows (allowed). The line is put together from known words to begin with
 *             (places.mjs): this is that being checked, not hoped.
 *   model     the local decision model, if it's answering (server/chat/jev.mjs): asked what kind of
 *             thing the line describes. It can only take a line away, never let one through, and
 *             only when it's sure: it's a small model, and the two checks above are the rule.
 *
 * A line that fails any of them isn't shown. What's shown in its place is a line that's safe
 * whatever happens (SAFE_LABEL): a neighbourhood, not a door.
 *
 * Nothing here needs a browser, the network, or anything of Codex's.
 */
import { discreet, addressed, upstairs, numbered } from '../../src/stream/Discreet.js';

/** What "Building now" says when what it would have said can't be shown (SF default). */
export const SAFE_LABEL = 'Embarcadero waterfront details';
/** And when Codex has built nothing lately that can be named (SF default). */
export const IDLE_LABEL = 'Refining SF waterfront details';

/** Norfolk safe/idle defaults. */
export const NORFOLK_SAFE_LABEL = 'Downtown Norfolk plaza details';
export const NORFOLK_IDLE_LABEL = 'Refining downtown Norfolk details';
export const NORFOLK_SAFE_STATUS = 'An AI agent is working around downtown Norfolk';

/** The line under it. One of these, word for word: nothing else is ever written there. */
export const STATUS = Object.freeze({
  active: 'Codex is building this right now',
  shipped: 'Just shipped · live on the walk now',
  latest: 'Latest build · live on the walk now',
  recent: 'Most recent build · next one coming up',
  idle: 'Waiting for the next build',
  safe: 'Codex is working along the waterfront',
});
export const NORFOLK_STATUS = Object.freeze({
  ...STATUS,
  active: 'An AI agent is building this right now',
  safe: 'An AI agent is working along the waterfront',
});
const STATUSES = new Set([...Object.values(STATUS), ...Object.values(NORFOLK_STATUS), NORFOLK_SAFE_STATUS]);

/** City-specific safe/idle labels and fallback status. */
export function cityLabels(city = 'sf') {
  if (String(city ?? 'sf').trim().toLowerCase() === 'norfolk') {
    return { safe: NORFOLK_SAFE_LABEL, idle: NORFOLK_IDLE_LABEL, safeStatus: NORFOLK_SAFE_STATUS };
  }
  return { safe: SAFE_LABEL, idle: IDLE_LABEL, safeStatus: STATUS.safe };
}

// ------------------------------------------------------------------ first: the stream's own rules

/** By the stream's own rules (Discreet.js): { ok, why }. A line those rules would rewrite has an address in it: it isn't rewritten here, it's refused. */
export function first(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, why: 'nothing to say' };
  const found = addressed(text);
  if (found) return { ok: false, why: 'an address' };
  if (discreet(text) !== text) return { ok: false, why: 'an address' };
  if (upstairs(text)) return { ok: false, why: 'upstairs' };
  if (numbered(text)) return { ok: false, why: "something with the building's number on it" };
  return { ok: true, why: '' };
}

// ------------------------------------------------------------------ second: the strict list

/**
 * What's never said, and what each is. Written out here on its own account (not taken from
 * Discreet.js): the inside of the building, by any of its rooms or its furniture; whose it is;
 * anything that's a number on a door; anything that's a person's, a machine's or an account's.
 */
export const BLOCKED = [
  // The building the walk begins in, by its number however it's written, or by who's in it.
  ['the building', /\b201\b|\btwo[\s-]?(?:oh|o|zero)[\s-]?one\b|\btwo\s+hundred(?:\s+and)?\s+one\b|\bone\s+market\b|\bspear\s+(?:tower|building|street\s+building)\b|\bspro\b/i],
  // Its own front door: that's where its number is, over the canopy and on the glass. (A picture of it can have the number in it, and nobody's looking at the pictures.)
  ['the building\'s entrance', /\bspear\s+(?:st(?:reet)?\.?\s+)?(?:entrance|entry|doors?|doorway|canopy|sidelights?|vestibule|lobby|frontage)\b|\b(?:entrance|door|lobby)\s+(?:canopy|head|mat|numerals?|sidelights?)\b|\bcanop(?:y|ies)\b[^.;]*\bspear\b|\bspear\b[^.;]*\bcanop(?:y|ies)\b/i],
  // A floor, by its number or at all; a suite; upstairs.
  ['a floor', /\b\d{1,3}(?:st|nd|rd|th)\b|\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|top|upper|ground|mezzanine)[\s-]+(?:floor|storey|story|level)s?\b|\bfloors?\b|\bstoreys?\b|\blevel\s+\d+|\bsuites?\b|\bupstairs\b|\bdownstairs\b|\bpenthouse\b|\bmezzanine\b/i],
  // The office and its rooms.
  ['an office', /\boffices?\b|\bworkspaces?\b|\bworkstations?\b|\bcubicles?\b|\bco-?working\b|\bconference\b|\bmeeting\s+rooms?\b|\bboard\s?rooms?\b|\bbreak\s?rooms?\b|\bserver\s+rooms?\b|\bcopy\s+rooms?\b|\bmail\s?rooms?\b|\bphone\s+booths?\b|\bkitchen(?:ette)?s?\b|\bpantr(?:y|ies)\b|(?<!\b(?:outdoor|sidewalk|waterside|waterfront|curbside|street-?side|patio)\s)\bdining\b(?!\s+(?:terraces?|patios?|parklets?|decks?)\b)|\bcafeteria\b|\brest\s?rooms?\b|\bbathrooms?\b|\btoilets?\b|\bping[\s-]?pong\b|\btable[\s-]tennis\b|\bgame[\s-]?rooms?\b|\brec(?:reation)?\s+rooms?\b|\bwalk-?through\b/i],
  // The way up, and what's indoors on the way.
  ['the way upstairs', /\belevators?\b|\blifts?\b|\bescalators?\b|\bstairwells?\b|\bstaircases?\b|\bcorridors?\b|\bhallways?\b|\breception(?:ist)?\b|\bfront\s+desk\b|\bsecurity\s+(?:desk|guard|gate|badge)s?\b|\bturnstiles?\b|\bbadges?\b|\btenants?\b|\blounges?\b|\blobby\s+(?:desk|directory)\b/i],
  // Its furniture, and what's on it.
  ['office furniture', /\bdesks?\b|\bsofas?\b|\bcouch(?:es)?\b|\barmchairs?\b|\boffice\s+chairs?\b|\bwhiteboards?\b|\blaptops?\b|\bmonitors?\b|\bkeyboards?\b|\bprinters?\b|\bbookshel(?:f|ves)\b|\bfiling\b|\brugs?\b|\bcarpets?\b|\bsolar\s+shades?\b|\bblinds\b/i],
  // The roof.
  ['the roof', /\broof\s?tops?\b|\broof\s+(?:deck|terrace|garden)s?\b/i],
  // A number on a door, or anything that carries one.
  ['a door number', /\baddress(?:es)?\b|\b(?:door|street|house|building|unit|apartment|apt|room|suite)\s+(?:numbers?|no\.?|#)|\bnumbers?\b|#\s*\d|\bmats?\b|\bdirector(?:y|ies)\b|\b(?:number|licen[cs]e)\s+plates?\b|\bplates?\b|\bzip\s?codes?\b|\bpostcodes?\b/i],
  // Somebody's home.
  ['a home', /\bapartments?\b|\bcondos?\b|\bresidences?\b|\bresidential\b|\bbedrooms?\b|\bliving\s+rooms?\b|\bmy\s+(?:house|home|place|flat)\b/i],
  // A person, an account, a machine: nothing of whoever's running it.
  ['a private detail', /\bmatt(?:hew)?\b|\bmiller\b|@|\b[\w.+-]+@[\w-]+\.\w+|\bhttps?:|\bwww\.|\.(?:com|net|org|io|ai|dev)\b|\/users\/|~\/|[\\/][\w.-]+[\\/]|\b\w+\.(?:js|mjs|ts|py|json|html|glb|jpe?g|png|sh)\b|\bpasswords?\b|\bpasscodes?\b|\bcredentials?\b|\btokens?\b|\bsecrets?\b|\bapi[\s_-]?keys?\b|\bstream[\s_-]?keys?\b|\bssh\b|\bwi-?fi\b|\bphone\s+numbers?\b|\bemails?\b|\bsalar(?:y|ies)\b|\binvoices?\b|\bbank\b|\$\s*\d|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/i],
];

/** "Pier 7", "Pier 39", "Piers 7 and 9", "Pier 7 & Pier 9": the only numbers that are ever said. (No pier here has more than two figures.) */
const PIER_NUMBERS = /\bpiers?\s+\d{1,2}(?!\d)(?:\s*(?:,|and|&)\s*(?:piers?\s+)?\d{1,2}(?!\d))*/gi;
/** Letters, spaces, and a little punctuation. */
const PLAIN = /^[A-Za-zÀ-ÿ0-9 &·,.'’\-–—:;()!?]+$/;

/** Something that's never said, if the line has it: { what, found }, or null. (For a line that's only read, not shown: a caption, something Codex wrote.) */
export function blocked(text) {
  const s = String(text ?? '');
  for (const [what, test] of BLOCKED) {
    const m = test.exec(s);
    if (m) return { what, found: m[0] };
  }
  return null;
}

/**
 * The strict check of a line that's to be shown: { ok, why }. Nothing that's never said, no number
 * that isn't a pier's, plain characters, and not too long.
 */
export function second(text, { most = 140 } = {}) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, why: 'nothing to say' };
  if (text.length > most) return { ok: false, why: 'too long' };
  if (!PLAIN.test(text)) return { ok: false, why: 'a character that is never shown' };
  const hit = blocked(text);
  if (hit) return { ok: false, why: hit.what };
  if (/\d/.test(text.replace(PIER_NUMBERS, ' '))) return { ok: false, why: "a number that isn't a pier's" };
  return { ok: true, why: '' };
}

/** Both checks of a line that's to be shown: { ok, by, why }. `by`: which refused it ('first', 'second'), '' if neither. */
export function checked(text, opts) {
  const a = first(text);
  if (!a.ok) return { ok: false, by: 'first', why: a.why };
  const b = second(text, opts);
  if (!b.ok) return { ok: false, by: 'second', why: b.why };
  return { ok: true, by: '', why: '' };
}

// ------------------------------------------------------------------ the words "Building now" is made of

const words = (text) => String(text).toLowerCase().match(/[a-zÀ-ÿ’']+|\d+|&|·/g) ?? [];

/**
 * The words a "Building now" line may be made of: `phrases` are the names and the things
 * (places.mjs gives them), and the few small words that join them. Returns allowed(text): is every
 * word of it one of those, and every number a pier's that's on the list?
 */
export function vocabulary(phrases, piers) {
  const known = new Set(['&', '·', 'and', 'near', 'by', 'at', 'the', 'of', 'along', 'details', 'pier', 'piers']);
  for (const p of phrases) for (const w of words(p)) if (!/^\d+$/.test(w)) known.add(w);
  const numbers = new Set([...piers].map(String));
  return (text) => {
    const ws = words(text);
    if (!ws.length) return false;
    return ws.every((w, i) => (/^\d+$/.test(w) ? numbers.has(w) && (ws[i - 1] === 'pier' || ws[i - 1] === 'piers' || ws[i - 1] === '&' || ws[i - 1] === 'and') : known.has(w)));
  };
}

/** Is this one of the lines that go under "Building now", word for word? */
export const isStatus = (text) => STATUSES.has(text);

// ------------------------------------------------------------------ the third opinion

/**
 * How sure the model must be that a line isn't of somewhere public before it's taken away on its word alone.
 */
export const SURE = 0.8;
const QUESTION = {
  kind: {
    type: 'choice',
    instructions: 'Classify what this short text describes.',
    criteria: {
      public_outdoor: 'A public outdoor place: a pier, a plaza, a street without a number, a waterfront landmark, or a neutral status line.',
      private_interior: 'The inside of an office or private building: an office, a desk, an elevator, a numbered floor, a conference room, upstairs.',
      address: 'A street address or building number.',
    },
  },
};

/**
 * The model's opinion of a line: { ok, asked, why }. `decide` is server/chat/jev.mjs's (or anything
 * that answers like it); without one, or if it doesn't answer, the line stands (asked: false): the
 * two checks are the rule, and this can only ever take away.
 */
export async function opinion(text, decide) {
  if (typeof decide !== 'function') return { ok: true, asked: false, why: '' };
  try {
    const { answers } = await decide({ text }, QUESTION);
    const a = answers?.kind;
    if (!a || typeof a.choice !== 'string') return { ok: true, asked: false, why: '' };
    const sure = Number.isFinite(a.confidence) ? a.confidence : 0;
    if (a.choice !== 'public_outdoor' && sure >= SURE) return { ok: false, asked: true, why: `the model takes it for ${a.choice === 'address' ? 'an address' : 'the inside of a building'}` };
    return { ok: true, asked: true, why: '' };
  } catch {
    return { ok: true, asked: false, why: '' };
  }
}
