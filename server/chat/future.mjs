/**
 * Requests for places outside the current map border, kept for when the border reaches them.
 *
 *   LANDMARKS        known places outside each city's current border, with approximate lat/lng
 *   landmarkIn(text) the outside landmark a message names, if any (checked before the person/brand
 *                    name filter, so "Lyon Street Steps" isn't taken for a name)
 *   toGame(city, lat, lng)   lat/lng -> the city's game frame [x, z], metres
 *   borderOf(city)   the city's current border box (SF: Tour.js BORDER; Norfolk: frame.js WALK)
 *   inside(box, x, z)
 *   FutureBacklog    var/chat/future-perimeter.jsonl: one line per place, counted up as it's asked again
 *   releasable(...)  entries whose spot is inside the current border (scripts/future-perimeter.mjs)
 *
 * Nothing here changes a border.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const cityOf = (env = process.env) => (String(env.STREAM_CITY ?? 'sf').trim().toLowerCase() === 'norfolk' ? 'norfolk' : 'sf');

/** Each city's frame: origin lat/lng, and the compass bearing of game -z (world/Lobby.js; cities/norfolk/frame.js). */
export const FRAMES = {
  sf: { lat: 37.791242, lng: -122.391977, bearing: 44 },
  norfolk: { lat: 36.8529, lng: -76.2869, bearing: 22.5 },
};

/** The current borders, as the walks keep to them. SF: src/stream/Tour.js BORDER. Norfolk: src/cities/norfolk/frame.js WALK. */
export const BORDERS = {
  sf: { minX: -2700, maxX: 60, minZ: -600, maxZ: 40 },
  norfolk: { minX: -430, maxX: 430, minZ: -430, maxZ: 430 },
};

export const borderOf = (city) => ({ ...(BORDERS[city] ?? BORDERS.sf) });

export function inside(box, x, z) {
  return Number.isFinite(x) && Number.isFinite(z) && x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ;
}

const R = 6371000;
/** lat/lng -> [x, z] in the city's game frame: metres east/north of the origin, turned to the streets. */
export function toGame(city, lat, lng) {
  const f = FRAMES[city] ?? FRAMES.sf;
  const e = (((lng - f.lng) * Math.PI) / 180) * R * Math.cos((f.lat * Math.PI) / 180);
  const n = (((lat - f.lat) * Math.PI) / 180) * R;
  const b = (f.bearing * Math.PI) / 180;
  const x = e * Math.cos(b) - n * Math.sin(b);
  const z = -(e * Math.sin(b) + n * Math.cos(b));
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}

/**
 * Known places outside the current borders. Coordinates are approximate (the middle of the place).
 * `re` is how chat names it.
 */
export const LANDMARKS = {
  sf: [
    { name: 'Lyon Street Steps', lat: 37.8024, lng: -122.4477, re: /\blyon\s+(?:street\s+|st\.?\s+)?steps\b|\blyon\s+street\b|\bpacific\s+heights\b/i },
    { name: 'Palace of Fine Arts', lat: 37.8029, lng: -122.4484, re: /\bpalace\s+of\s+fine\s+arts\b/i },
    { name: 'Painted Ladies', lat: 37.7763, lng: -122.4328, re: /\bpainted\s+ladies\b|\balamo\s+square\b/i },
    { name: 'Golden Gate Park', lat: 37.7694, lng: -122.4862, re: /\bgolden\s+gate\s+park\b/i },
    { name: 'Lombard Street', lat: 37.8021, lng: -122.4187, re: /\blombard\s+(?:street|st\.?)\b/i },
    { name: 'Coit Tower', lat: 37.8024, lng: -122.4058, re: /\bcoit\s+tower\b/i },
    { name: "Fisherman's Wharf", lat: 37.808, lng: -122.4177, re: /\bfisherman'?s\s+wharf\b/i },
    { name: 'Ghirardelli Square', lat: 37.8056, lng: -122.4228, re: /\bghirardelli(?:\s+square)?\b/i },
    { name: 'Twin Peaks', lat: 37.7544, lng: -122.4477, re: /\btwin\s+peaks\b/i },
    { name: 'Golden Gate Bridge', lat: 37.8199, lng: -122.4783, re: /\bgolden\s+gate\s+bridge\b/i },
    { name: 'Oracle Park', lat: 37.7786, lng: -122.3893, re: /\boracle\s+park\b/i },
    { name: 'Chase Center', lat: 37.768, lng: -122.3877, re: /\bchase\s+center\b/i },
    { name: 'Salesforce Tower', lat: 37.7897, lng: -122.3972, re: /\bsalesforce\s+tower\b/i },
    { name: 'Transamerica Pyramid', lat: 37.7952, lng: -122.4028, re: /\btransamerica(?:\s+pyramid)?\b/i },
    { name: 'Union Square', lat: 37.788, lng: -122.4075, re: /\bunion\s+square\b/i },
    { name: 'Chinatown', lat: 37.7941, lng: -122.4078, re: /\bchinatown\b/i },
    { name: 'Crissy Field', lat: 37.804, lng: -122.465, re: /\bcrissy\s+field\b/i },
    { name: 'Ocean Beach', lat: 37.7594, lng: -122.5107, re: /\bocean\s+beach\b/i },
    { name: 'Sutro Tower', lat: 37.7552, lng: -122.4528, re: /\bsutro\s+tower\b/i },
    { name: 'Mission Dolores Park', lat: 37.7596, lng: -122.4269, re: /\bdolores\s+park\b/i },
    { name: 'Grace Cathedral', lat: 37.7919, lng: -122.413, re: /\bgrace\s+cathedral\b/i },
  ],
  norfolk: [
    { name: 'Town Point Park', lat: 36.8447, lng: -76.2905, re: /\btown\s+point(?:\s+park)?\b/i },
    { name: 'Nauticus', lat: 36.8478, lng: -76.2949, re: /\bnauticus\b/i },
    { name: 'USS Wisconsin', lat: 36.8476, lng: -76.2955, re: /\b(?:uss\s+)?wisconsin\b/i },
    { name: 'Waterside District waterfront', lat: 36.8436, lng: -76.2916, re: /\bwaterside\s+(?:district\s+)?waterfront\b/i },
    { name: 'Norfolk Botanical Garden', lat: 36.859, lng: -76.199, re: /\b(?:norfolk\s+)?botanical\s+gardens?\b/i },
    { name: 'Norfolk Naval Station', lat: 36.946, lng: -76.303, re: /\bnaval\s+station\b/i },
    { name: 'Ocean View', lat: 36.95, lng: -76.25, re: /\bocean\s+view\b/i },
    { name: 'Ghent', lat: 36.861, lng: -76.294, re: /\bghent\b/i },
    { name: 'Harbor Park', lat: 36.8419, lng: -76.2797, re: /\bharbor\s+park\b/i },
  ],
};

/** The outside landmark a message names for this city, or null: { name, lat, lng, x, z }. */
export function landmarkIn(text, city = cityOf()) {
  const s = String(text ?? '');
  for (const l of LANDMARKS[city] ?? []) {
    if (!l.re.test(s)) continue;
    const [x, z] = toGame(city, l.lat, l.lng);
    // (A listed place that is inside the current border isn't a future request.)
    if (inside(borderOf(city), x, z)) return null;
    return { name: l.name, lat: l.lat, lng: l.lng, x, z };
  }
  return null;
}

/** The message with known landmarks blanked, so the name filter doesn't read them as names. */
export function withoutLandmarks(text) {
  let s = String(text ?? '');
  for (const list of Object.values(LANDMARKS)) for (const l of list) s = s.replace(new RegExp(l.re.source, 'gi'), ' . ');
  return s;
}

const iso = (t) => new Date(t).toISOString();

export class FutureBacklog {
  constructor(file, city = cityOf()) {
    this.file = file;
    this.city = city;
    this.entries = FutureBacklog.read(file);
  }

  static read(file) {
    if (!existsSync(file)) return [];
    const out = [];
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        const e = JSON.parse(line);
        if (e && typeof e.place === 'string') out.push(e);
      } catch {}
    }
    return out;
  }

  /**
   * One request for an outside place: a new line, or one more on the place's line.
   * `who` is the hashed viewer id. Returns { entry, added }.
   */
  note(place, { who = '', platform = '', time = Date.now(), text = '' } = {}) {
    let entry = this.entries.find((e) => e.city === this.city && e.place === place.name);
    const added = !entry;
    if (!entry) {
      entry = {
        city: this.city,
        place: place.name,
        lat: place.lat,
        lng: place.lng,
        x: place.x,
        z: place.z,
        status: 'waiting',
        count: 0,
        platform: platform || 'unknown',
        platforms: {},
        viewer: who,
        viewers: [],
        firstSeen: iso(time),
        lastSeen: iso(time),
        said: [],
      };
      this.entries.push(entry);
    }
    Object.assign(entry, { lat: place.lat, lng: place.lng, x: place.x, z: place.z });
    entry.count = (entry.count ?? 0) + 1;
    const p = platform || 'unknown';
    entry.platforms = { ...(entry.platforms ?? {}), [p]: ((entry.platforms ?? {})[p] ?? 0) + 1 };
    if (who && !(entry.viewers ?? []).includes(who)) entry.viewers = [...(entry.viewers ?? []), who];
    if (!entry.viewer && who) entry.viewer = who;
    if (time < Date.parse(entry.firstSeen)) entry.firstSeen = iso(time);
    if (time > Date.parse(entry.lastSeen)) entry.lastSeen = iso(time);
    if (text && !(entry.said ?? []).includes(text)) entry.said = [...(entry.said ?? []), text].slice(-5);
    this.save();
    return { entry, added };
  }

  save() {
    mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    writeFileSync(tmp, this.entries.map((e) => JSON.stringify(e)).join('\n') + (this.entries.length ? '\n' : ''));
    renameSync(tmp, this.file);
  }
}

/**
 * Which waiting entries are inside `box` now. `safe(entry)`: the privacy check; one that fails stays
 * waiting, with why. Returns { ready: [...], blocked: [{ entry, why }] }. Changes nothing.
 */
export function releasable(entries, city, box = borderOf(city), safe = () => '') {
  const ready = [];
  const blocked = [];
  for (const e of entries) {
    if (e.city !== city || (e.status ?? 'waiting') !== 'waiting') continue;
    const [x, z] = Number.isFinite(e.lat) && Number.isFinite(e.lng) ? toGame(city, e.lat, e.lng) : [e.x, e.z];
    if (!inside(box, x, z)) continue;
    const why = safe(e);
    if (why) blocked.push({ entry: e, why });
    else ready.push(e);
  }
  return { ready, blocked };
}
