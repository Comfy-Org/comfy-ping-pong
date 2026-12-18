/**
 * "Building next", along the top of the walk (stream/Overlay.js draws it): what's queued to be
 * built, in the order it's queued. (It pairs with "Building now", at the top of the panel beside
 * it: that one is what's being built, this one what's after it.)
 *
 *   first   what chat picked, while it's waiting to be built: a vote's winner, or the one idea
 *           of a round that had no other. "Avatar dance (from chat)"
 *   then    the passes to come along the waterfront: the public places the walk stops at, on
 *           from the one being built now, leaving out what's only just been built. "Aquarium",
 *           "Pier 39"
 *
 * The second is a reckoning and not a promise. Nothing says where the builder goes next; what's
 * known is where it is ("Building now") and where it's lately been ("Recently changed"), and that
 * it works along the water a place at a time. So what's said to come next is what comes next
 * along the walk. The host can say instead, in /stream/sidebar.json, and then that's the list:
 *
 *     "queue": ["Pier 39 entrance", "Ferry Building clock tower"]
 *
 * EVERY LINE IS CHECKED TWICE before it's shown, whoever wrote it, by two sets of rules written
 * apart from each other (the two that "Building now" goes by: scripts/building/safe.mjs):
 *
 *   first    the stream's own (stream/Discreet.js): no address, nothing of upstairs, nothing with
 *            the building's number on it. A line those rules would have to rewrite isn't rewritten
 *            here: it has an address in it, and it's left out
 *   second   the strict list: nothing of the inside of any building, whose it is, or anybody's
 *            own; no number at all but a pier's; plain characters
 *
 * and a pass along the waterfront by one more: every word of it has to be one of the known public
 * places and things (scripts/building/status.mjs: vet). So what's up there is a public place on
 * the waterfront by its name, or an idea in the chat service's own fixed words. Never a door's
 * number, and never the office: not the floor, not the elevator, not a desk.
 *
 * Nothing here needs a browser, or anything of the game.
 */
import { discreet, showable } from './Discreet.js';
import { TOUR } from './Tour.js';
import { checked } from '../../scripts/building/safe.mjs';
import { vet } from '../../scripts/building/status.mjs';
import { mentions } from '../../scripts/building/places.mjs';

/** What the strip calls itself, and what's said after an idea that came from chat. */
export const BUILDING_NEXT = 'BUILDING NEXT';
export const FROM_CHAT = '(from chat)';
/**
 * How long a line of it may be, and chat's pick (its words are the chat service's own, and some of
 * those run longer: "Street musicians in Harry Bridges Plaza". Where there isn't the room for all of
 * one, the page cuts it at a word); how many passes are said to be coming, and how many the host may list.
 */
export const QUEUE = { most: 44, pick: 60, passes: 3, listed: 6 };

/**
 * A line as it may be shown up there: one line, not too long, and passed by both checks. '' if
 * it's nothing, or fails either.
 */
export function line(text, most = QUEUE.most) {
  if (typeof text !== 'string') return '';
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t || t.length > most) return '';
  // First, the stream's own rules, as for everything else the page shows.
  if (discreet(t) !== t || !showable({ text: t })) return '';
  // Then both of safe.mjs's: its own reading of those rules, and the strict list.
  return checked(t, { most }).ok ? t : '';
}

/** And a pass along the waterfront: a line every word of which is a known public place or thing. '' if it isn't. */
export function pass(text) {
  const t = line(text);
  return t && vet(t).ok ? t : '';
}

/**
 * The places a pass can be said to be coming to: where the walk stops, by the names the map in the
 * corner has for them, in the order the walk meets them going north. Each is a place by itself (not
 * a street, which every line names in passing), and each has passed pass(): [{ name, i }], `i` its
 * place in the walk.
 */
export const WALK = (() => {
  const out = [];
  TOUR.forEach((stop, i) => {
    if (!stop.name || !stop.hot || out.some((p) => p.name === stop.name)) return;
    const found = mentions(stop.name);
    if (found.length !== 1 || found[0].area || !pass(stop.name)) return;
    out.push({ name: stop.name, i });
  });
  return out;
})();

/** The stops a line about something built is about (the walk's own reading of it: Tour.js, `hot`), as places in the walk: [i, …]. */
const about = (text) => (typeof text === 'string' && text ? TOUR.flatMap((stop, i) => (stop.hot?.test(text) ? [i] : [])) : []);
const nameAt = (i) => TOUR[i]?.name ?? '';

/**
 * The passes to come: the next few places along the walk after the one that's being built now.
 *
 *   building   what "Building now" says ("Pier 35 railings"): where the builder is
 *   recent     what "Recently changed" says, newest first: where it's lately been. Those places
 *              aren't said to be next (they've just been done), and with nowhere named in
 *              `building`, the newest of them is where it's taken to be
 *   count      how many
 *
 * After the last place on the walk it's the first again. Returns names, each passed by pass().
 */
export function upcoming({ building = '', recent = [], count = QUEUE.passes } = {}) {
  const walked = new Set(WALK.map((p) => p.i));
  const spots = (text) => about(text).filter((i) => WALK.some((p) => p.name === nameAt(i)));
  const lately = (Array.isArray(recent) ? recent : []).filter((t) => typeof t === 'string');
  const here = [building, ...lately].map(spots).find((found) => found.length) ?? [];
  const done = new Set([building, ...lately].flatMap(spots).map(nameAt));
  const from = here.length ? Math.max(...here) : -1;
  const order = [...WALK.filter((p) => p.i > from), ...WALK.filter((p) => p.i <= from)];
  const out = [];
  for (const p of order) {
    if (out.length >= count) break;
    if (!walked.has(p.i) || done.has(p.name) || out.includes(p.name)) continue;
    if (pass(p.name)) out.push(p.name);
  }
  return out;
}

/**
 * The whole of "Building next": [{ text, from: 'chat' | 'pass' }], chat's pick first.
 *
 *   picked   what chat picked and is waiting to be built, in the service's own words (its short
 *            form if it has one): '' if there's nothing waiting
 *   listed   the host's own list of what's coming (sidebar.json: "queue"), or null for none given
 *   building, recent   as upcoming() has them, for when the host hasn't said
 *
 * Whatever's given, nothing is in it that hasn't passed line() (chat's pick) or pass() (the rest).
 */
export function upNext({ picked = '', listed = null, building = '', recent = [] } = {}) {
  const out = [];
  const pick = line(picked, QUEUE.pick);
  if (pick) out.push({ text: `${pick} ${FROM_CHAT}`, from: 'chat' });
  const passes = Array.isArray(listed) ? listed.slice(0, QUEUE.listed * 3).map(pass).filter(Boolean).slice(0, QUEUE.listed) : upcoming({ building, recent });
  for (const text of passes) if (!out.some((o) => o.text === text)) out.push({ text, from: 'pass' });
  return out;
}
