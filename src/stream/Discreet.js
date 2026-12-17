/**
 * What the stream keeps to itself (stream/Stream.js).
 *
 * The walk begins in the lobby of an office building, and the stream is for anybody to watch. So
 * nothing it puts on the screen says which building that is: no door number, of that building or
 * of any other. And nothing it shows is from upstairs. The walk doesn't go there, and builds of
 * the office aren't among what's "Recently changed".
 *
 * The rules for both are here, in one place, for everything that needs them:
 *
 *   scripts/stream-feed.mjs    what goes into the feed
 *   stream/Overlay.js          what's put on the screen from it (whoever wrote the file)
 *   hush(), below              the signs painted in the street itself
 *   tests/stream-test.mjs      that none of it gets through
 *
 * Nothing here needs a browser but hush(), or anything else of the game.
 */

/** The streets the walk is on or near. A number in front of one of these is an address. */
const STREETS = ['Spear', 'Howard', 'Steuart', 'Main', 'Market', 'Mission', 'Folsom', 'Harrison', 'Beale', 'Fremont', 'Drumm', 'Davis', 'Front', 'Battery', 'Sansome', 'Montgomery', 'Kearny', 'Broadway', 'Embarcadero', 'Jefferson', 'California', 'Sacramento', 'Washington', 'Jackson', 'Vallejo', 'Greenwich', 'Lombard', 'Chestnut', 'Filbert'];
/** As written in a sentence, or on a sign: Spear, SPEAR (not "main" or "front", which are just words). */
const either = (words) => words.flatMap((w) => [w, w.toUpperCase()]).join('|');
const STREET = `(?:(?:The|THE)\\s+)?(?:${either(STREETS)})`;
const KIND = `(?:${either(['St', 'Street', 'Ave', 'Avenue', 'Blvd', 'Boulevard', 'Way', 'Plaza', 'Place', 'Center'])})\\b\\.?`;
/** A number that's part of something's name isn't a door's: "Pier 39 Market", "Suite 1800". */
const NAMED = `(?<!\\b(?:${either(['Pier', 'Piers', 'Suite', 'Level', 'Route', 'Gate', 'Dock', 'Berth', 'Building', 'Floor', 'Car'])})\\s+)`;
/** "211 Main", "188 The Embarcadero", "1 Market Street"; and "12 Anything Street". */
const NUMBERED = new RegExp(`${NAMED}\\b\\d{1,5}\\s+(${STREET})\\b(\\s+${KIND})?`, 'g');
const NUMBERED_ANY = new RegExp(`${NAMED}\\b\\d{1,5}\\s+([A-Z][A-Za-z]+\\s+${KIND})`, 'g');
/** On a sign, closer written: "188 The Embarcadero". (A list that's numbered, "1   Main Prison", "9   Eagle Plaza", is nobody's address.) */
const SIGNED = new RegExp(`${NAMED}\\b\\d{2,5} (${STREET})\\b( ${KIND})?`, 'g');
const SIGNED_ANY = new RegExp(`${NAMED}\\b\\d{1,5} ([A-Z][A-Za-z]+ (?:${either(['St', 'Street', 'Ave', 'Avenue'])})\\b\\.?)`, 'g');
/** The building the walk begins in, by its address. */
const OWN = `201\\s+(?:Spear|SPEAR)(?:\\s+(?:St|Street|ST|STREET)\\b\\.?)?`;

/**
 * A line about what was built, with no address in it. Said of the building the walk begins in,
 * an address was only ever saying "here": "the 201 Spear lobby" is "the lobby", and "at 201 Spear"
 * is "at the lobby". Any other building is its street: "211 Main" is "Main St".
 */
export function discreet(text) {
  const was = String(text ?? '');
  let s = was;
  // Before a thing: "the 201 Spear paving" is "the paving".
  s = s.replace(new RegExp(`\\b(the|a|an|its|this|that|each|both|every)\\s+${OWN}\\s+(?=[a-z])`, 'gi'), '$1 ');
  s = s.replace(new RegExp(`\\b${OWN}[’']s\\b`, 'g'), 'the lobby’s');
  // As a place.
  s = s.replace(new RegExp(`\\b${OWN}`, 'g'), 'the lobby');
  // (The number by itself.)
  s = s.replace(/\b(the|a|an)\s+201\s+(?=[A-Za-z])/gi, '$1 ').replace(/\b201\b/g, 'the building');
  s = s.replace(NUMBERED, (all, street, kind) => (kind ? street + kind : /embarcadero|broadway/i.test(street) ? street : `${street} St`));
  s = s.replace(NUMBERED_ANY, '$1');
  // (A plaza that's named for its address.)
  s = s.replace(/\bOne\s+Market\b/g, 'Market St').replace(/\bONE\s+MARKET\b/g, 'MARKET ST');
  s = s.replace(/\s{2,}/g, ' ').replace(/\b(the)\s+the\b/gi, '$1').trim();
  // (A line that began with the address begins with a capital still.)
  return s !== was && /^[A-Z0-9]/.test(was) ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/**
 * A sign, with no door number on it: "201 TENANT LOUNGE" is "TENANT LOUNGE", and a number by itself
 * over a door isn't painted at all (''). Pier numbers, floor numbers and streetcar numbers are
 * none of them doors: they're left.
 */
export function plainSign(text) {
  const was = String(text ?? '');
  if (!/\d/.test(was) && !/\bone\s+market\b/i.test(was)) return was;
  let s = was.replace(/\b201\b/g, '');
  s = s.replace(SIGNED, (all, street, kind) => street + (kind ?? '')).replace(SIGNED_ANY, '$1');
  // (A building's number either side of its name: "88   THE TOWERS   88".)
  s = s.replace(/^\s*(\d{1,5})(\s+.*\S)\s+\1\s*$/, '$2');
  // (Three figures and nothing else is a door. Streetcars have four, piers and floors one or two.)
  s = s.replace(/^\s*\d{3}\s*$/, '');
  s = s.replace(/\bone\s+market\b/gi, (m) => (m === m.toUpperCase() ? 'MARKET ST' : 'Market St'));
  return s === was ? was : s.trim();
}

const ADDRESSES = [/\b201\b/, new RegExp(NUMBERED.source), new RegExp(NUMBERED_ANY.source), /\bone\s+market\b/i];
/** The address in a piece of text, if it has one ('' if not): what mustn't be on the screen. */
export function addressed(text) {
  const s = String(text ?? '');
  for (const test of ADDRESSES) {
    const m = test.exec(s);
    if (m) return m[0];
  }
  return '';
}

/**
 * Upstairs, going by the words: the office on the 17th floor, the ping pong room, the inside of the
 * elevator, the roof. ('' if not: the lobby and the street are neither.) The feed script knows
 * better than words can (it sees which files a build touched); this is for a feed from anywhere else.
 */
const UPSTAIRS = /\b(?:17th|seventeenth)\b|\boffices?\b|\bping[\s-]?pong\b|\btable[\s-]tennis\b|\bgame[\s-]?room\b|\belevators?\b|\blift\s+(?:cab|car|cabin|interior|ride)\b|\bupstairs\b|\brooftop\b|\broof\s+deck\b|\bworkspaces?\b|\bconference\b|\bmeeting\s+room\b|\bboardroom\b/i;
export function upstairs(text) {
  return UPSTAIRS.exec(String(text ?? ''))?.[0] ?? '';
}

/**
 * Things that have the building's number on them: the mat inside the doors, the number over the
 * canopy, the directory, the lettering on the lounge's glass, the plate of the car parked outside.
 * ('' if the words name none.) The stream paints its own signs without the number (hush, below),
 * but a picture of one of these was taken of the game as it's played, and has it.
 */
const NUMBERED_THINGS = /\baddress\b|\bmat\b|\bdirectory\b|\b(?:door|street|house|building)\s+numbers?\b|\btenant\s+lounge\b|\bplates?\b/i;
export function numbered(text) {
  return NUMBERED_THINGS.exec(String(text ?? ''))?.[0] ?? '';
}

/** Whether a build in the feed may be shown: it says what it is, it isn't upstairs or of something with the number on it, and where it is (if the feed says) is the lobby or the street. */
export function showable(e) {
  return !!e && typeof e.text === 'string' && !!e.text.trim() && !upstairs(e.text) && !numbered(e.text) && (e.place === undefined || e.place === 'street' || e.place === 'lobby');
}

/**
 * The signs in the street are painted as canvas text (world/*.js: a door number over an entrance,
 * a name woven into a mat). From when this is called, for as long as the page is open, a door
 * number isn't painted: every piece of text drawn on any canvas goes by plainSign() first.
 * Returns what it changed, for the checks: { changed: [[was, now], …] }.
 *
 * It's the stream's alone (ui/Lobby.js calls it before the street is built): the game as it's
 * played has its signs as they are.
 */
export function hush() {
  const kept = (globalThis.__hush ??= { changed: [] });
  for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
    if (!C || kept.done?.includes(C)) continue;
    (kept.done ??= []).push(C);
    for (const name of ['fillText', 'strokeText']) {
      const draw = C.prototype[name];
      C.prototype[name] = function (text, ...rest) {
        const said = plainSign(text);
        if (said !== String(text) && kept.changed.length < 200) kept.changed.push([String(text), said]);
        if (said) return draw.call(this, said, ...rest);
      };
    }
  }
  return kept;
}
