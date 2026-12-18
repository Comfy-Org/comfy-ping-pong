/**
 * Where the walker is, in words, in the bottom right corner of the walk (stream/Stream.js): the street
 * or the place in large type and the part of town under it, the way a driving game says where you've
 * got to. "Spear St / Rincon Hill", "The Embarcadero / Northeast Waterfront", "Pier 39 / Fisherman's
 * Wharf".
 *
 * Every word of it is written in this file. Which street comes from the game's own word for the
 * ground the walker is on (world/Lobby.js: zoneAt), but only its id is read, never its name: the
 * game's names for places are the builder's, and some are a business's or a building's. A place with
 * a name of its own is round one or more of the tour's stops (stream/Tour.js), so it's still right if
 * a stop is moved. The part of town goes by how far along the shore the walker is.
 *
 * No name here is a building's number, and none is shown that has a number in it but a pier's: the
 * stream doesn't say which building the walk begins in (stream/Discreet.js).
 */
import { discreet } from './Discreet.js';

/** The game's ground, by its id → the street it's on. (The lobby and the café are on Spear St: the stream says no more than that of where it begins.) */
export const STREETS = {
  lobby: 'Spear St',
  cafe: 'Spear St',
  street: 'Spear St',
  howard: 'Howard St',
  steuart: 'Steuart St',
  mission: 'Mission St',
  embarcadero: 'The Embarcadero',
  waterfront: 'The Embarcadero',
};
/** Ground with any other id (a pier, a plaza, a market: the builder adds them weekly) is on the Embarcadero if it's by the water, as nearly all of it is. */
const SHORE = { x: -200, z: -125 };
export const EMBARCADERO = 'The Embarcadero';
const FIRST = 'Spear St';

/** Somewhere with a name of its own: within `r` metres of the tour's stops of these ids (of the line through them, if there's more than one). */
export const SPOTS = [
  { name: 'Bocce courts', stops: ['bocce'], r: 20 },
  { name: 'Harry Bridges Plaza', stops: ['harry-bridges'], r: 40 },
  { name: 'Ferry Building', stops: ['ferry-portico', 'ferry-hall', 'ferry-bayside'], r: 30 },
  { name: 'Pier 7', stops: ['pier-7', 'pier-7-end'], r: 34 },
  { name: 'Exploratorium', stops: ['exploratorium', 'fog-bridge'], r: 34 },
  { name: 'Cruise Terminal', stops: ['cruise-terminal'], r: 50 },
  { name: 'Alcatraz Landing', stops: ['alcatraz-landing'], r: 40 },
  { name: 'Rudy Park', stops: ['rudy-park'], r: 45 },
  { name: 'Aquarium', stops: ['aquarium'], r: 36 },
  { name: 'Pier 39', stops: ['pier-39', 'pier-39-walk'], r: 55 },
];

/** The parts of town the walk goes through, from the lobby's end: each as far along the shore as `to` (the street's x, which falls all the way to Pier 39). */
export const DISTRICTS = [
  { name: 'Rincon Hill', to: -330 },
  { name: 'Financial District', to: -790 },
  { name: 'Northeast Waterfront', to: -2200 },
  { name: "Fisherman's Wharf", to: -Infinity },
];

/** Is this fit to be shown as where the walker is? Nothing with a number in it but a pier's, and nothing stream/Discreet.js would change. */
export const fit = (name) => typeof name === 'string' && name.length > 0 && name.length <= 28 && discreet(name) === name && !/\d/.test(name.replace(/^Pier \d{1,2}$/, 'Pier'));

const apart = (x, z, a, b) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};

/**
 * Where [x, z] is: `{ name, district }`. `zone`: the id of the game's ground there ('' if it has none);
 * `spot(id)`: where the tour's stop of that id is, [x, z] or null; `last`: the street it was on before
 * (kept while the ground says nothing about streets).
 */
export function placeAt(x, z, zone, spot, last = FIRST) {
  let street = STREETS[zone] ?? (x < SHORE.x || z < SHORE.z ? EMBARCADERO : last);
  if (!fit(street)) street = FIRST;
  let name = street;
  let nearest = Infinity;
  for (const s of SPOTS) {
    const at = s.stops.map(spot).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (!at.length || !fit(s.name)) continue;
    let d = Infinity;
    if (at.length === 1) d = Math.hypot(x - at[0][0], z - at[0][1]);
    else for (let i = 0; i + 1 < at.length; i++) d = Math.min(d, apart(x, z, at[i], at[i + 1]));
    if (d <= s.r && d / s.r < nearest) {
      nearest = d / s.r;
      name = s.name;
    }
  }
  const district = DISTRICTS.find((d) => x > d.to) ?? DISTRICTS[DISTRICTS.length - 1];
  return { name, street, district: fit(district.name) ? district.name : '' };
}

/** A name longer than this is set a little smaller (stream.css). */
const LONG = 15;
/** A new name has to hold this long before it's shown (s): no flicker at a corner. */
const HOLD = 0.9;
/** The old one's gone and the new one's come in this long (s; stream.css has the same). */
const TURN = 0.32;

export class Whereabouts {
  /**
   * `overlay`: the stream's overlay (this goes in it, under the cut to black). `stops`: the tour.
   * `say`: another city's own word for where a point is, (x, z) → { name, district, street }, in place
   * of San Francisco's streets (placeAt, above).
   */
  constructor(overlay, { stops, say = null }) {
    this.say = say;
    this.ids = new Map(stops.map((s, i) => [s.id, i]));
    this.el = document.createElement('div');
    this.el.className = 'so-here';
    this.el.hidden = true;
    this.name = document.createElement('b');
    this.name.className = 'so-street';
    this.district = document.createElement('span');
    this.district.className = 'so-district';
    this.el.append(this.name, this.district);
    overlay.root.insertBefore(this.el, overlay.black);
    /** For the checks. `name`/`district`: what's on the screen. `changes`: how many times it's changed. */
    this.state = { shown: false, name: '', district: '', street: '', changes: 0 };
    this._want = null;
    this._since = 0;
    this._swap = 0;
    this._street = FIRST;
  }

  /**
   * `at`: where the walker is ({ x, z, spot(i) }: as the map is given it), `zone`: the id of the game's ground
   * there, `now` (s). Without `at`, or with `shown` false, nothing's shown.
   */
  update(at, shown, zone, now) {
    const on = !!at && shown;
    if (this.el.hidden === on) this.el.hidden = !on;
    this.state.shown = on;
    if (!on) return;
    const p = this.say ? this.say(at.x, at.z) : placeAt(at.x, at.z, zone, (id) => (this.ids.has(id) ? at.spot(this.ids.get(id)) : null), this._street);
    this._street = p.street;
    const key = `${p.name}\n${p.district}`;
    const have = `${this.state.name}\n${this.state.district}`;
    if (!this.state.name) return this._set(p);
    if (key === have) {
      this._want = null;
      if (this._swap && now >= this._swap) this._settle();
      return;
    }
    if (!this._want || this._want.key !== key) {
      this._want = { key, p };
      this._since = now;
      return;
    }
    // Held long enough: the old one goes, and the new one comes in its place.
    if (!this._swap && now - this._since >= HOLD) {
      this.el.classList.add('turn');
      this._swap = now + TURN;
    }
    if (this._swap && now >= this._swap) {
      this._set(this._want.p);
      this._settle();
    }
  }

  _settle() {
    this._swap = 0;
    this._want = null;
    this.el.classList.remove('turn');
  }

  _set(p) {
    if (this.name.textContent !== p.name) this.name.textContent = p.name;
    this.el.classList.toggle('long', p.name.length > LONG);
    if (this.district.textContent !== p.district) this.district.textContent = p.district;
    this.district.hidden = !p.district;
    if (this.state.name) this.state.changes++;
    this.state.name = p.name;
    this.state.district = p.district;
    this.state.street = p.street;
  }
}
