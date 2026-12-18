import { line } from './Queue.js';

/**
 * The stream's update screen (stream/Brb.js), the part of it that's only words and a file: what
 * /stream/maintenance.json may say, and what the screen says when the file says nothing. Nothing of
 * the page is in here, so the script that writes the file reads it by the same rules the page does
 * (scripts/stream-maintenance.mjs), and so do the checks.
 *
 *   { "active": false }                                  the file as it's given: the screen's off
 *   { "active": true }                                   it's up, with its own words
 *   { "active": true, "headline": "Rebuilding Pier 39",  …and with these instead: the title (its first
 *     "detail": "New boardwalk going in.",               word small, the rest large), the line under
 *     "status": ["Counting sea lions", "…"] }            "Be right back", and the lines that take turns
 *
 * On is `"active": true` and nothing else. Each of the file's lines is checked as every line the
 * stream shows is (stream/Queue.js: no address, no number but a pier's, nothing of indoors), and
 * one that doesn't pass isn't shown: the screen's own words are, in its place.
 */

export const MAINTENANCE_URL = '/stream/maintenance.json';
/**
 * How often the file is read, how long the screen takes to come and go, how long a line of status
 * stays and how long it takes to change (all s); how long the first reading is waited for before
 * the page gets on with loading, and the picture before the screen fades in without it; how long a
 * file that's gone is taken for a file that's on its way back.
 */
export const BRB = { poll: 2, fade: 1, turn: 4.5, swap: 0.45, first: 1.2, picture: 0.8, gone: 20 };
/** How long each of the file's own words may be, and how many lines of status it may give. */
export const BRB_MOST = { headline: 32, detail: 96, status: 56, lines: 12 };
/** The screen's own words. (The status lines are said with "…" after each.) */
export const BRB_WORDS = Object.freeze({
  kicker: 'The waterfront, rebuilt live by AI',
  headline: 'Updating San Francisco',
  sub: 'Be right back',
  detail: 'A bigger update to the waterfront is going in.',
  status: Object.freeze([
    'Retuning the Ferry Building clock',
    'Polishing Pier 39 reflections',
    'Teaching the avatar new moves',
    'Checking Embarcadero streetlights',
    'Counting seagulls on Pier 7',
    'Untangling the Bay Bridge cables',
    'Rolling the fog back in',
    'Waking the sea lions at Pier 39',
    'Sweeping the Embarcadero promenade',
    'Restringing the lights on the Bay Bridge',
  ]),
});

/** One of the file's lines as it may be shown, or '': a line, short enough, that passes every check as it stands. (Said with no "…" after it: the screen adds its own.) */
export const shown = (value, most) => (typeof value === 'string' ? line(value.replace(/\s+/g, ' ').trim().replace(/\s*(?:…|\.{3})$/, ''), most) : '');

/**
 * What a reading of the file says: { active, headline, detail, status }, or null if it isn't one.
 * `active` is true only for `"active": true`. The words are the file's where it gives some that
 * may be shown, and '' (or no lines) where it doesn't: the screen then says its own.
 */
export function readMaintenance(file) {
  if (!file || typeof file !== 'object' || Array.isArray(file)) return null;
  const status = (Array.isArray(file.status) ? file.status : []).map((s) => shown(s, BRB_MOST.status)).filter(Boolean);
  return {
    active: file.active === true,
    headline: shown(file.headline, BRB_MOST.headline),
    detail: shown(file.detail, BRB_MOST.detail),
    status: [...new Set(status)].slice(0, BRB_MOST.lines),
  };
}

/** A headline in its two lines: the first word small, over the rest large. One word is large by itself. */
export function headlineOf(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  return words.length > 1 ? { top: words[0], big: words.slice(1).join(' ') } : { top: '', big: words[0] ?? '' };
}

/** `?brb=` in the address: '1' is on, '0' is off, anything else leaves it to the file. */
export const forcedBy = (value) => (value === '1' ? true : value === '0' ? false : null);

