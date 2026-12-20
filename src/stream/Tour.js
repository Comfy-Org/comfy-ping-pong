/**
 * Where the stream walks (stream/Stream.js does the walking): the places of the street, which of
 * them are next to which, and an explorer that decides where to go next.
 *
 * It used to be one fixed way round, forty stops in the same order every time. Now it wanders, the
 * way somebody with an afternoon would: it picks somewhere worth going, walks there by the street
 * (past whatever's on the way), stops and looks, and picks again. No two hours of it are the same.
 * All of it is on the street, the one world that runs from the lobby to Pier 39, inside the game's
 * own border: the Embarcadero from the Ferry Building to Pier 39, and Spear, Howard and Steuart by
 * the building. The stream doesn't take the elevator, so there's no office in it.
 *
 * A place is somewhere to walk to, and perhaps something to do there.
 *
 *   name    what the map in the corner calls it (stream/Minimap.js). A plain name for the place, never
 *           a building's number: the stream doesn't say which building the walk begins in
 *   at      [x, z] in the street's frame; or 'bocce' (asked of the game when it's wanted, so it's
 *           right wherever the courts have been put)
 *   fine    the way there is indoors: found on a finer grid, through doorways
 *   linger  stop here and look round, for about this long (s)
 *   look    while lingering, turn to face this point first: [x, z]
 *   act     'bocce' (when the walk has come here on purpose: not when it's only passing)
 *   w       how much it's worth going to, set against the others (none: it's only ever on the way)
 *   icon    one of the places the stream is for (ICONIC): it's never long without a visit
 *   hot     what a line about something built says when it's about here (heat, below)
 *
 * The points are only where to aim for. Each is taken to the nearest place that can be walked to
 * from where the walker is (stream/Nav.js), so the walk still gets there when the street's been
 * built on since: Codex adds to it every few minutes.
 *
 * The ids are remembered (Stream.js keeps the place the walk has got to, to carry on from it when
 * the page is loaded again): a place that's renamed is one the walk can't be picked up at.
 *
 * These are San Francisco's. Another city brings its own places, links and icons, in the same
 * words (cities/index.js: `tour`; Norfolk's are cities/norfolk/tour.js), and they're what TOUR, LINKS,
 * ICONIC and HOME are then.
 *
 * Nothing here needs a browser, or anything else of the game.
 */
import { city } from '../cities/index.js';

/** "Pier 7", "Piers 7 and 9", "Pier 5 & Pier 7": a line that names this pier (and not Pier 70). */
const pier = (n) => new RegExp(`\\bpiers?\\s+(?:\\d{1,2}\\s*(?:,|and|&)\\s*(?:piers?\\s+)?)*${n}(?![\\d½])`, 'i');

const SF_TOUR = [
  // The lobby: where it begins, and where it looks in again once in a long while.
  { id: 'lobby', name: 'Lobby', at: [6.0, 7.4], fine: true, linger: 10, w: 0.22 },
  // Through the doors onto Spear St, and round the corner onto Howard.
  { id: 'spear-out', at: [5.6, 12.6], fine: true },
  { id: 'spear-howard', name: 'Spear St', at: [-14.5, 12.4], linger: 9, look: [-60, 40], w: 1.05, hot: /\bspear\b/i },
  { id: 'howard', name: 'Howard St', at: [-15.2, -60], linger: 6, w: 0.9, hot: /\bhoward\b/i },
  { id: 'howard-steuart', name: 'Steuart St', at: [-15, -94], linger: 6, w: 0.75, hot: /\bsteuart\b/i },
  { id: 'steuart', name: 'Steuart St', at: [-129.8, -96], linger: 6, w: 0.9, hot: /\bsteuart\b/i },
  // The courts, and a game on them.
  { id: 'bocce', name: 'Bocce courts', at: 'bocce', act: 'bocce', linger: 6, w: 1.45, icon: 'Bocce courts', hot: /\bbocce\b/i },
  // The Ferry Building: across the plaza, through its hall, out to the water.
  { id: 'harry-bridges', name: 'Harry Bridges Plaza', at: [-416.2, -180], linger: 12, look: [-412, -246], w: 1.5, icon: 'Harry Bridges Plaza', hot: /harry\s+bridges|\bplaza\b/i },
  { id: 'ferry-portico', name: 'Ferry Building', at: [-414.8, -231.8], linger: 5, w: 0.7, icon: 'Ferry Building', hot: /\bferry\b/i },
  { id: 'ferry-hall', name: 'Ferry Building', at: [-408, -261.8], linger: 8, w: 1.0, icon: 'Ferry Building', hot: /\bferry\b/i },
  { id: 'ferry-bayside', name: 'Ferry Building', at: [-405, -290.2], linger: 12, look: [-380, -420], w: 1.3, icon: 'Ferry Building', hot: /\bferry\b/i },
  // North along the Embarcadero.
  { id: 'pier-1', name: 'Pier 1', at: [-589.5, -302.2], linger: 6, w: 0.9, hot: pier(1) },
  { id: 'pier-3', name: 'Pier 3', at: [-739.5, -297], linger: 6, w: 0.9, hot: pier(3) },
  { id: 'pier-5', name: 'Pier 5', at: [-810.8, -299.2], linger: 6, w: 0.9, hot: pier(5) },
  // (The promenade itself, where Pier 7 leaves it: the palms, the streetcars, the piers' fronts either way.)
  { id: 'embarcadero', name: 'Embarcadero', at: [-852, -318], linger: 9, look: [-1000, -330], w: 1.35, icon: 'Embarcadero', hot: /\bembarcadero\b|\bpromenade\b|herb\s+caen/i },
  { id: 'pier-7', name: 'Pier 7', at: [-846, -420], linger: 8, w: 0.9, icon: 'Pier 7', hot: pier(7) },
  { id: 'pier-7-end', name: 'Pier 7', at: [-823, -571], linger: 14, look: [-700, -700], w: 1.45, icon: 'Pier 7', hot: pier(7) }, // (by the rail at the tip, with the deck behind for the camera)
  { id: 'broadway', name: 'Broadway', at: [-935.2, -312.8], linger: 6, w: 0.9, hot: /\bbroadway\b/i },
  { id: 'pier-9', name: 'Pier 9', at: [-1029.8, -330.8], linger: 6, w: 0.9, hot: pier(9) },
  { id: 'exploratorium', name: 'Exploratorium', at: [-1136.3, -351], linger: 8, w: 1.2, hot: /\bexploratorium\b|\bpier\s+15\b/i },
  { id: 'fog-bridge', name: 'Fog Bridge', at: [-1182.8, -465.8], linger: 12, w: 1.0, hot: /\bfog\s+bridge\b/i },
  { id: 'pier-17', name: 'Pier 17', at: [-1242, -381], linger: 6, w: 0.95, hot: pier(17) },
  { id: 'pier-23', name: 'Pier 23', at: [-1430.2, -411], linger: 7, w: 1.05, hot: pier(23) },
  { id: 'cruise-terminal', name: 'Cruise Terminal', at: [-1601.2, -474.8], linger: 12, w: 1.1, hot: /\bcruise\b|\bpier\s+27\b/i },
  { id: 'pier-29', name: 'Pier 29', at: [-1763.2, -429.8], linger: 6, w: 0.95, hot: pier(29) },
  { id: 'pier-31', name: 'Pier 31', at: [-1890.8, -437.2], linger: 6, w: 0.95, hot: pier(31) },
  { id: 'alcatraz-landing', name: 'Alcatraz Landing', at: [-1979.2, -453], linger: 12, look: [-1960, -700], w: 1.2, hot: /\balcatraz\b|\bpier\s+33\b/i },
  { id: 'pier-35', name: 'Pier 35', at: [-2130, -401.2], linger: 6, w: 1.0, hot: pier(35) },
  { id: 'rudy-park', name: 'Rudy Park', at: [-2276.2, -369.8], linger: 10, w: 0.9 },
  { id: 'aquarium', name: 'Aquarium', at: [-2421.8, -318], linger: 6, w: 1.1, hot: /\baquarium\b/i },
  { id: 'pier-39', name: 'Pier 39', at: [-2571.8, -363], linger: 14, w: 2.1, icon: 'Pier 39', hot: pier(39) },
  { id: 'pier-39-walk', name: 'Pier 39', at: [-2619.8, -375], linger: 12, w: 1.6, icon: 'Pier 39', hot: pier(39) },
];

/**
 * Which places are next to which: from either you can walk straight to the other. The walk goes
 * from place to place along these, so it never sets off across the bay. Where there are two ways
 * (through the Ferry Building's hall or round by its bayside, out along Pier 7 or past the end of
 * it, over the Fog Bridge or by the road) it takes one this time and the other another.
 */
const SF_LINKS = [
  ['lobby', 'spear-out'],
  ['spear-out', 'spear-howard'],
  ['spear-howard', 'howard'],
  ['howard', 'howard-steuart'],
  ['howard-steuart', 'steuart'],
  ['howard', 'steuart'],
  ['steuart', 'bocce'],
  ['bocce', 'harry-bridges'],
  ['steuart', 'harry-bridges'],
  ['harry-bridges', 'ferry-portico'],
  ['ferry-portico', 'ferry-hall'],
  ['ferry-hall', 'ferry-bayside'],
  ['harry-bridges', 'ferry-bayside'],
  ['ferry-bayside', 'pier-1'],
  ['pier-1', 'pier-3'],
  ['pier-3', 'pier-5'],
  ['pier-5', 'embarcadero'],
  ['pier-5', 'pier-7'],
  ['embarcadero', 'pier-7'],
  ['pier-7', 'pier-7-end'],
  ['embarcadero', 'broadway'],
  ['pier-7-end', 'broadway'],
  ['broadway', 'pier-9'],
  ['pier-9', 'exploratorium'],
  ['exploratorium', 'fog-bridge'],
  ['fog-bridge', 'pier-17'],
  ['exploratorium', 'pier-17'],
  ['pier-17', 'pier-23'],
  ['pier-23', 'cruise-terminal'],
  ['cruise-terminal', 'pier-29'],
  ['pier-29', 'pier-31'],
  ['pier-31', 'alcatraz-landing'],
  ['alcatraz-landing', 'pier-35'],
  ['pier-35', 'rudy-park'],
  ['rudy-park', 'aquarium'],
  ['aquarium', 'pier-39'],
  ['pier-39', 'pier-39-walk'],
];

/** The places the stream is for. However it wanders, it's never long without each of these. */
const SF_ICONIC = ['Ferry Building', 'Pier 7', 'Pier 39', 'Harry Bridges Plaza', 'Bocce courts', 'Embarcadero'];

/** The walk's places, which are next to which, and the ones it's for: this page's city's, which is San Francisco's unless it brought its own. */
export const TOUR = city.tour?.stops ?? SF_TOUR;
export const LINKS = city.tour?.links ?? SF_LINKS;
export const ICONIC = city.tour?.iconic ?? SF_ICONIC;
/** Where the walk begins, where "onward" is measured from, and what a lap is back to. */
export const HOME = city.tour?.home ?? 'lobby';

/**
 * The game's border, as the walk keeps to it: every place is inside this box (the street's frame,
 * metres). West to the far side of Pier 39, east to Spear St by the building, south to its lobby,
 * north to the tip of Pier 7.
 */
export const BORDER = Object.freeze({ minX: -2700, maxX: 60, minZ: -600, maxZ: 40 });

/** Where the courts are when the game hasn't said (Stream.js asks it). */
const COURTS = [-346.4, -121.8];
/** The stops of the old way round that were the same places on the way back: a walk remembered at one of them is picked up at the place. */
const ONCE = { 'back-rudy-park': 'rudy-park', 'back-cruise-terminal': 'cruise-terminal', 'back-pier-17': 'pier-17', 'back-pier-7': 'embarcadero', 'back-ferry': 'ferry-bayside', 'back-harry-bridges': 'harry-bridges', 'back-steuart': 'steuart', 'back-howard': 'howard', 'back-spear': 'spear-howard', 'spear-door': 'spear-out' };
const BY_ID = new Map(TOUR.map((p, i) => [p.id, i]));

/** The place an id is (one of TOUR's), whichever way round it was remembered. '' if it's nowhere. */
export function placeOf(id) {
  if (typeof id !== 'string') return '';
  return BY_ID.has(id) ? id : BY_ID.has(ONCE[id]) ? ONCE[id] : '';
}

// ------------------------------------------------------------------ what's been built lately

/** A build that's this old (ms) draws the walk half as much as one just made. */
const HALF = 14 * 60 * 60e3;

/**
 * How lately each place was built on, 0 to 1: a Map of place id → heat. `lines` is what's been
 * built or is being built, newest or not: [{ text, time }] ("Recently changed", what chat's vote
 * had built, and what "Building now" says: Stream.js gathers them). A line counts for every place
 * it names; one with no time is being built now.
 */
export function heat(lines, now = Date.now()) {
  const out = new Map();
  for (const line of Array.isArray(lines) ? lines : []) {
    const text = typeof line?.text === 'string' ? line.text : '';
    if (!text) continue;
    const at = line.time === undefined || line.time === null || line.time === '' ? now : typeof line.time === 'number' ? line.time : Date.parse(line.time);
    if (!Number.isFinite(at)) continue;
    const h = Math.min(1, 0.5 ** (Math.max(0, now - at) / HALF));
    if (h < 0.02) continue;
    for (const p of TOUR) if (p.hot?.test(text) && h > (out.get(p.id) ?? 0)) out.set(p.id, h);
  }
  return out;
}

// ------------------------------------------------------------------ the explorer

/** A place isn't gone to again until this many others have been (by name: the Ferry Building's hall and its bayside are one place). */
export const COOL = 6;
/** After that it's worth more the longer it's been: this many more choices, and it's most of the way back. */
const RAMP = 7;
/** Somewhere it's never been is worth this much more than somewhere it has. */
const FRESH = 1.25;
/** Somewhere just walked past is worth this much of itself: it's been seen. */
const PASSED = 0.45;
/** Somewhere this far off (m, by the street) is worth half what it would be next door. */
const REACH = 2200;
/** Nearer than this (m) is hardly a walk at all. */
const CLOSE = 70;
/** Onward, the way it was already going, is worth this much more than back the way it came. */
const ONWARD = 1.45;
/** Somewhere just built on is worth this many times more (and somewhere built on a day ago, part of that). */
const HEAT = 2.2;
/** One of the places the stream is for (ICONIC) that hasn't been gone to in this many choices is worth more with each one after; and in this many, it's where the walk goes next, whatever else. */
export const DUE = 11;
export const MUST = 18;
/** Passing a place with a name, it stops for a moment about this often. */
const PAUSE = 0.3;
/** A walk longer than this (m) is jogged, but for its last stretch (m). */
const LONG = 650;
const LAST = 260;
/** Two ways to the same place: each stretch of street is reckoned this much longer or shorter than it is, a different amount each time. */
const VARY = [0.7, 1.5];

/** A seed (any number or words) as the whole number a generator starts from. */
function seedOf(seed) {
  const s = String(seed);
  if (/^-?\d+$/.test(s)) return Number(s) >>> 0;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Numbers from 0 up to 1, the same ones every time for the same seed (mulberry32). */
export function seeded(seed) {
  let a = seedOf(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What a place goes by when it's a matter of having been there: its name (several places can be one). */
const known = (p) => p.name ?? p.id;

/**
 * Decides where the walk goes. It's at a place, heading for another (`dest`) by the places between
 * (`path`); when it gets there it chooses again, by weight and by chance:
 *
 *   worth       a place the stream is for is worth more than a stretch of sidewalk
 *   not lately  somewhere it's been isn't gone to again until six other places have been (COOL),
 *               and for a while after that is worth less; somewhere just walked past, less too
 *   built on    somewhere that's just been built on is worth several times more (`heat`), so what's
 *               new is what's walked to, while it's new
 *   not far     nearer is worth more, but nowhere is too far
 *   onward      the way it was going already is worth more than back again
 *   overdue     the Ferry Building, Pier 7, Pier 39, Harry Bridges Plaza, the bocce courts and the
 *               Embarcadero (ICONIC) are each worth more the longer they've gone without, and after
 *               fifteen choices without one it's simply next (MUST)
 *
 * Without a seed it's different every time. With one (`?seed=` in the address, for the checks) it's
 * the same every time.
 *
 * `at`: the place to begin at. `memory`: what save() gave, from a page that was open a little
 * while ago: where it was heading and where it had been lately, so a page that's loaded again
 * doesn't go straight back to where it's just been.
 */
export class Explorer {
  constructor({ seed = null, at = HOME, memory = null, random = null } = {}) {
    this.seed = seed === null || seed === undefined || seed === '' ? null : String(seed);
    this.random = random ?? (this.seed === null ? Math.random : seeded(this.seed));
    this.places = new Map(TOUR.map((p) => [p.id, p]));
    /** id → [[id, metres], …]: the places next to each, and how far by the street (near enough: as the crow flies). */
    this.next = new Map(TOUR.map((p) => [p.id, []]));
    for (const [a, b] of LINKS) {
      const len = Explorer.between(a, b);
      this.next.get(a).push([b, len]);
      this.next.get(b).push([a, len]);
    }
    /** How far along the water each place is, from the lobby (m): which way is onward. */
    this.along = this._far(HOME);
    /** How many times it's chosen somewhere to go. */
    this.picks = 0;
    /** name → the choice it was last gone to at; id → the choice it was last walked past at. */
    this.seen = {};
    this.passed = {};
    /** +1 away from the lobby, -1 back toward it, 0 not yet. */
    this.dir = 0;
    this.dest = '';
    this.path = [];
    /** How long the walk to `dest` was when it was chosen (m). */
    this.total = 0;
    /** How lately each place was built on (heat, above): Stream.js says, before each choice. */
    this.heat = new Map();
    /** Where it's chosen to go, oldest first (the last sixty): for the checks, and anyone looking. */
    this.trail = [];
    this._paused = false;
    this.at = placeOf(at) || HOME;
    if (memory && this.at === placeOf(memory.at)) this._recall(memory);
    const here = this.places.get(this.at);
    const arrive = !this.path.length;
    if (arrive) {
      this.dest = this.at;
      this.seen[known(here)] = this.picks;
    }
    /** The stretch it's on: { id, from, arrive, pause, pace, left }. `arrive`: this is where it was going (stop, look, play). `pause`: it's on the way, but worth a moment. `pace`: 0 a walk, 1 a jog. `left`: how far there is still to go after it (m). */
    this.hop = { id: this.at, from: '', arrive, pause: false, pace: 0, left: arrive ? 0 : this._length([this.at, ...this.path]) };
  }

  /** How far it is between two places (m), as the crow flies. */
  static between(a, b) {
    const spot = (id) => {
      const p = TOUR[BY_ID.get(id)];
      return Array.isArray(p.at) ? p.at : COURTS;
    };
    const [p, q] = [spot(a), spot(b)];
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  }

  /**
   * The place it's heading for has been reached (or given up on): on to the next. Returns the
   * stretch that's next (this.hop). If that was where it was going, somewhere new is chosen first.
   */
  step() {
    if (!this.path.length) this._choose();
    const from = this.at;
    const id = this.path.shift();
    const p = this.places.get(id);
    const arrive = !this.path.length;
    const left = arrive ? 0 : this._length([id, ...this.path]);
    let pause = false;
    if (arrive) this.seen[known(p)] = this.picks;
    else {
      this.passed[id] = this.picks;
      pause = !!p.name && !!p.linger && !this._paused && this.random() < PAUSE;
    }
    this._paused = pause;
    // (Indoors it's always a walk: the lobby isn't jogged through.)
    const indoors = !!p.fine || !!this.places.get(from)?.fine;
    const pace = !arrive && !indoors && this.total > LONG && left > LAST ? 1 : 0;
    this.at = id;
    return (this.hop = { id, from, arrive, pause, pace, left });
  }

  /** The place after this one, if it's known yet ('' when this is where it was going: the next isn't chosen till it's there). */
  get ahead() {
    return this.path[0] ?? '';
  }

  /**
   * Go to `id` next, whatever it was doing: for the checks, and for the host's console
   * (stream.walk.head('pier-7-end')). The stretch it's on is finished first. False if `id` is nowhere.
   */
  head(id) {
    const to = placeOf(id);
    if (!to || to === this.at) return false;
    this.picks++;
    this._going(to);
    return true;
  }

  /**
   * The walker's been put down somewhere else (the host had it): the walk carries on from the place
   * nearest, `id`, to where it was going anyway. Returns the stretch to that place.
   */
  from(id) {
    const at = placeOf(id) || this.at;
    const dest = this.dest && this.dest !== at ? this.dest : '';
    this.at = at;
    this.path = dest ? this._route(at, dest) : [];
    this._paused = false;
    return (this.hop = { id: at, from: '', arrive: !dest, pause: false, pace: 0, left: dest ? this._length([at, ...this.path]) : 0 });
  }

  /** What a page that's loaded again needs to carry on as this one was (JSON). */
  save() {
    return { v: 1, at: this.at, dest: this.dest, path: [...this.path], picks: this.picks, seen: { ...this.seen }, passed: { ...this.passed }, dir: this.dir, total: Math.round(this.total) };
  }

  _recall(m) {
    const count = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
    this.picks = count(m.picks);
    const names = new Set(TOUR.map(known));
    for (const [k, v] of Object.entries(m.seen && typeof m.seen === 'object' ? m.seen : {})) if (names.has(k) && Number.isFinite(v) && v <= this.picks) this.seen[k] = Math.round(v);
    for (const [k, v] of Object.entries(m.passed && typeof m.passed === 'object' ? m.passed : {})) if (this.places.has(k) && Number.isFinite(v) && v <= this.picks) this.passed[k] = Math.round(v);
    this.dir = Math.sign(m.dir) || 0;
    // Where it was heading, if that's still somewhere, by the way it was going (if that's still a way).
    const dest = placeOf(m.dest);
    if (!dest || dest === this.at) return;
    const path = Array.isArray(m.path) ? m.path.map(placeOf) : [];
    let was = this.at;
    const joined = path.length > 0 && path.at(-1) === dest && path.every((id) => { const ok = !!id && this.next.get(was).some(([n]) => n === id); was = id; return ok; });
    this.dest = dest;
    this.path = joined ? path : this._route(this.at, dest);
    this.total = Number.isFinite(m.total) && m.total > 0 ? m.total : this._length([this.at, ...this.path]);
  }

  /** How worth going to each place is from here, now: [[place, weight], …] (nothing that's cooling off, or that's here). */
  weights() {
    const here = this.places.get(this.at);
    const far = this._far(this.at);
    const out = [];
    for (const p of TOUR) {
      if (!(p.w > 0) || known(p) === known(here)) continue;
      const k = known(p);
      const ago = k in this.seen ? this.picks - this.seen[k] : Infinity;
      if (ago < COOL) continue;
      let w = p.w * (ago === Infinity ? FRESH : 1 - Math.exp(-(ago - COOL + 1) / RAMP));
      if (p.id in this.passed && this.picks - this.passed[p.id] <= 1) w *= PASSED;
      const d = far.get(p.id);
      w *= d < CLOSE ? 0.35 : 1 / (1 + (d / REACH) ** 2);
      if (this.dir && Math.sign(this.along.get(p.id) - this.along.get(this.at)) === this.dir) w *= ONWARD;
      w *= 1 + HEAT * Math.max(0, Math.min(1, this.heat.get(p.id) ?? 0));
      const since = this.since(p);
      if (since > DUE) w *= 1 + (since - DUE) * 0.5;
      out.push([p, w]);
    }
    return out;
  }

  /** How many choices it's been since one of the places the stream is for was gone to (0 for anywhere else). */
  since(p) {
    return p.icon ? this.picks - (this.seen[known(p)] ?? 0) : 0;
  }

  _choose() {
    let list = this.weights();
    // (Everything's cooling off, which can't happen with this many places: then wherever it's longest since.)
    if (!list.length) {
      const rest = TOUR.filter((p) => p.w > 0 && p.id !== this.at).sort((a, b) => (this.seen[known(a)] ?? -1) - (this.seen[known(b)] ?? -1));
      list = [[rest[0], 1]];
    }
    // One of the places the stream is for has gone too long without: it's next (the longest without, if there are several).
    const most = Math.max(...list.map(([p]) => this.since(p)));
    if (most >= MUST) list = list.filter(([p]) => this.since(p) === most);
    const sum = list.reduce((a, [, w]) => a + w, 0);
    let r = this.random() * sum;
    let pick = list.at(-1)[0];
    for (const [p, w] of list) {
      if ((r -= w) < 0) {
        pick = p;
        break;
      }
    }
    this.picks++;
    this._going(pick.id);
  }

  _going(dest) {
    this.dest = dest;
    this.path = this._route(this.at, dest);
    this.total = this._length([this.at, ...this.path]);
    this.dir = Math.sign(this.along.get(dest) - this.along.get(this.at)) || this.dir;
    this._paused = false;
    this.trail.push(dest);
    if (this.trail.length > 60) this.trail.shift();
  }

  _length(ids) {
    let sum = 0;
    for (let i = 1; i < ids.length; i++) sum += Explorer.between(ids[i - 1], ids[i]);
    return sum;
  }

  /** How far every place is from `from` by the street (m): a Map. */
  _far(from) {
    return this._reach(from, () => 1).far;
  }

  /** The places to walk through from `from` to `to`, `to` last (and not `from`). Where there are two ways it's one or the other, by chance. */
  _route(from, to) {
    if (from === to) return [];
    const [lo, hi] = VARY;
    const { back } = this._reach(from, () => lo + this.random() * (hi - lo));
    const path = [];
    for (let id = to; id !== from; id = back.get(id)) {
      if (!back.has(id)) return [to]; // (no way by the street, which the links don't allow: then straight there)
      path.unshift(id);
    }
    return path;
  }

  /** From `from` to everywhere, each stretch reckoned `vary()` times its length: { far, back } (how far, and the place before on the way). */
  _reach(from, vary) {
    const far = new Map([[from, 0]]);
    const back = new Map();
    const done = new Set();
    for (;;) {
      let at = null;
      for (const [id, d] of far) if (!done.has(id) && (at === null || d < far.get(at))) at = id;
      if (at === null) break;
      done.add(at);
      for (const [to, len] of this.next.get(at)) {
        const d = far.get(at) + len * vary();
        if (!far.has(to) || d < far.get(to)) {
          far.set(to, d);
          back.set(to, at);
        }
      }
    }
    return { far, back };
  }
}
