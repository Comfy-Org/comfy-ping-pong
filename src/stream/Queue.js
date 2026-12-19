/**
 * "Building next", along the top of the walk (stream/Overlay.js draws it): what's queued to be
 * built, in the order it's queued. City-aware for both San Francisco and Norfolk.
 *
 * EVERY LINE IS CHECKED TWICE before it's shown, whoever wrote it, by two sets of rules written
 * apart from each other (stream/Discreet.js and scripts/building/safe.mjs), plus city-appropriate
 * vocabulary vetting (scripts/building/status.mjs: vet).
 *
 * Nothing here needs a browser, or anything of the game.
 */
import { discreet, showable } from './Discreet.js';
import { city as currentCity } from '../cities/index.js';
import { TOUR } from './Tour.js';
import { checked } from '../../scripts/building/safe.mjs';
import { vet } from '../../scripts/building/status.mjs';
import { mentions, normalizeCity } from '../../scripts/building/places.mjs';

const defaultCity = () => normalizeCity(currentCity?.id ?? 'sf');

/** What the strip calls itself, and what's said after an idea that came from chat. */
export const BUILDING_NEXT = 'BUILDING NEXT';
export const FROM_CHAT = '(from chat)';
export const QUEUE = { most: 44, pick: 60, passes: 3, listed: 6 };

/**
 * A line as it may be shown up there: one line, not too long, and passed by both checks. '' if
 * it's nothing, or fails either.
 */
export function line(text, most = QUEUE.most) {
  if (typeof text !== 'string') return '';
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t || t.length > most) return '';
  if (discreet(t) !== t || !showable({ text: t })) return '';
  return checked(t, { most }).ok ? t : '';
}

/** And a pass for this city: a line every word of which is a known public place or thing for that city. '' if it isn't. */
export function pass(text, city = defaultCity()) {
  const t = line(text);
  return t && vet(t, { city }).ok ? t : '';
}

/**
 * The places a pass can be said to be coming to: where the walk stops, by the names the map in the
 * corner has for them. Each has passed pass() for the current city.
 */
export const WALK = (() => {
  const out = [];
  const c = defaultCity();
  TOUR.forEach((stop, i) => {
    if (!stop.name || !stop.hot || out.some((p) => p.name === stop.name)) return;
    const found = mentions(stop.name, { city: c });
    if (found.length !== 1 || found[0].area || !pass(stop.name, c)) return;
    out.push({ name: stop.name, i });
  });
  return out;
})();

const about = (text) => (typeof text === 'string' && text ? TOUR.flatMap((stop, i) => (stop.hot?.test(text) ? [i] : [])) : []);
const nameAt = (i) => TOUR[i]?.name ?? '';

/**
 * The passes to come: the next few places along the walk after the one that's being built now.
 */
export function upcoming({ building = '', recent = [], count = QUEUE.passes, city = defaultCity() } = {}) {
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
    if (pass(p.name, city)) out.push(p.name);
  }
  return out;
}

/**
 * The whole of "Building next": [{ text, from: 'chat' | 'pass' }], chat's pick first.
 */
export function upNext({ picked = '', listed = null, building = '', recent = [], city = defaultCity() } = {}) {
  const out = [];
  const pick = line(picked, QUEUE.pick);
  if (pick) out.push({ text: `${pick} ${FROM_CHAT}`, from: 'chat' });
  const passes = Array.isArray(listed)
    ? listed.slice(0, QUEUE.listed * 3).map((t) => pass(t, city)).filter(Boolean).slice(0, QUEUE.listed)
    : upcoming({ building, recent, city });
  for (const text of passes) if (!out.some((o) => o.text === text)) out.push({ text, from: 'pass' });
  return out;
}
