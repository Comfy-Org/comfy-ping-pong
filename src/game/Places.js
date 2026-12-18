import { city } from '../cities/index.js';

/**
 * Where a game can begin, in the city this page is (cities/index.js). The start screen lists these
 * (ui/Lobby.js), and the game then loads the one that's chosen and nothing else (game/Loading.js).
 *
 * `world` is the floor a place is on: 'office' (San Francisco's, on the 17th floor of 201 Spear),
 * or 'lobby' (the street: the city's one world at ground level). A place on the street says where
 * you stand and which way you face, in the street's own frame. San Francisco's are in
 * cities/sf/places.js, Norfolk's in cities/norfolk/index.js.
 *
 * Nothing here needs three.js: the start screen is up before any of the game's code is fetched.
 */
export const PLACES = city.places;

/** (San Francisco's is kept where it always was; another city's beside it, so each remembers its own.) */
const KEY = city.id === 'sf' ? 'start' : `start:${city.id}`;
/** Where you began last time (the city's usual place, the first time: in San Francisco, the office). */
export const loadStart = () => {
  try {
    const v = localStorage.getItem(KEY);
    return v in PLACES ? v : city.start;
  } catch {
    return city.start;
  }
};
export const saveStart = (id) => {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
};
