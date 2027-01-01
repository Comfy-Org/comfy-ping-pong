/**
 * The stream panel's own settings (stream/Overlay.js), kept in one small file that can be edited
 * while the stream is live: /stream/sidebar.json. The page reads it again every few seconds, so a
 * change is on the screen in a moment, with nothing restarted.
 *
 *   {
 *     "support":  { "title": "Support the AI Compute", "raised": 0, "goal": 500, "unit": "/mo",
 *                   "url": "https://buymeacoffee.com/…" },
 *     "notice":   "",
 *     "building": { "label": "Refining SF waterfront details",
 *                   "status": "Waiting for next 2h chat vote winner" }
 *   }
 *
 *   support    the card at the foot of the panel: a QR code of `url` (made on the page), `title`,
 *              and a bar of `raised` out of `goal` ("$0 / $500 mo"). `label` is the small line over
 *              the title ("Keep the AI Running" unless it says otherwise; "" for none).
 *   notice     a line from the host, shown near the top of the panel while it isn't empty.
 *              ("announcement" is read too, if there's no notice.)
 *   building   what's said under "Building now" while chat hasn't picked anything: what's being
 *              worked on (`label`) and a line under it (`status`). To say by hand what's being
 *              built, whatever chat picked, give it a `title` (and a `state`: "building", "queued",
 *              "held" or "built"; and `at`, a time); take the title away again to go back.
 *
 * Whoever wrote the file, what's shown of it goes by the stream's rules (stream/Discreet.js): a
 * door number is taken out, and a line about upstairs isn't shown at all. Everything is text; a
 * link is only ever drawn as a QR code. A file that's missing or isn't an object is no file
 * (readSidebar gives null, and the page keeps what it last had: these defaults, to begin with).
 *
 * Nothing here needs a browser.
 */
import { discreet, addressed, showable } from './Discreet.js';
import { CITY_STREAM } from './CityStream.js';

export const SIDEBAR_URL = '/stream/sidebar.json';

const DEFAULTS = Object.freeze({
  support: Object.freeze({ title: 'Support the AI Compute', label: 'Keep the AI Running', raised: 0, goal: 500, unit: 'mo', url: 'https://buymeacoffee.com/yOd1JU9MQe' }),
  notice: '',
  building: Object.freeze({ label: 'Refining SF waterfront details', status: 'Waiting for next 2h chat vote winner', title: '', state: '', at: '' }),
});

/** The defaults for this page's city: another city's "Building now" starts from its own words (stream/CityStream.js). */
export const SIDEBAR_DEFAULTS = CITY_STREAM.id === 'sf' ? DEFAULTS : Object.freeze({ ...DEFAULTS, building: Object.freeze({ ...DEFAULTS.building, label: CITY_STREAM.idle }) });

/** The states a build can be said to be in, and what the panel says for each. */
export const BUILD_STATES = Object.freeze({
  building: 'WON CHAT VOTE • BUILDING NOW',
  queued: CITY_STREAM.sources ? 'WON CHAT VOTE • QUEUED FOR AN AI AGENT' : 'WON CHAT VOTE • QUEUED FOR THE AI AGENT',
  held: 'WON CHAT VOTE • WAITING FOR HOST OK',
  built: 'WON CHAT VOTE • BUILT',
});

/**
 * Words from the file as they may be shown: one line of at most `most` characters, with no door
 * number in it. '' if there aren't any, or they're about upstairs.
 */
export function said(value, most = 120) {
  if (typeof value !== 'string') return '';
  const t = discreet(value.replace(/\s+/g, ' ').trim()).slice(0, most).trim();
  return t && showable({ text: t }) && !addressed(t) ? t : '';
}

const amount = (value, or) => {
  const n = typeof value === 'string' ? Number(value.replace(/[$,\s]/g, '')) : value;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : or;
};
/** A link to draw as a QR code: http or https, and short enough to be one. '' if it isn't. */
const link = (value) => {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  try {
    const u = new URL(s);
    return (u.protocol === 'https:' || u.protocol === 'http:') && s.length <= 160 ? s : '';
  } catch {
    return '';
  }
};

/** "$0", "$1,250", "$12.50". */
export const money = (n) => `$${(Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 })}`;

/** "$0 / $500 mo": how much of the goal there is. */
export const raisedOf = (support) => `${money(support.raised)} / ${money(support.goal)}${support.unit ? ` ${support.unit}` : ''}`;

/**
 * The settings in a file as read (already parsed), each part of it that's missing or wrong made
 * up from the defaults. null if it isn't a file of settings at all.
 */
export function readSidebar(file) {
  if (!file || typeof file !== 'object' || Array.isArray(file)) return null;
  const D = SIDEBAR_DEFAULTS;
  const part = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const s = part(file.support);
  const b = part(file.building);
  const title = said(b.title, 90);
  return {
    support: {
      title: said(s.title, 44) || D.support.title,
      label: s.label === undefined ? D.support.label : said(s.label, 44),
      raised: amount(s.raised, D.support.raised),
      goal: amount(s.goal, D.support.goal) || D.support.goal,
      // ("/mo" is said as "mo".)
      unit: typeof s.unit === 'string' ? s.unit.replace(/[^A-Za-z]/g, '').slice(0, 8) : D.support.unit,
      url: link(s.url) || D.support.url,
    },
    notice: said(typeof file.notice === 'string' && file.notice.trim() ? file.notice : file.announcement, 140),
    building: {
      label: said(b.label, 64) || D.building.label,
      status: b.status === undefined ? D.building.status : said(b.status, 72),
      title,
      state: title ? (Object.hasOwn(BUILD_STATES, b.state) ? b.state : 'building') : '',
      at: typeof b.at === 'string' && Number.isFinite(Date.parse(b.at)) ? b.at : '',
    },
  };
}
