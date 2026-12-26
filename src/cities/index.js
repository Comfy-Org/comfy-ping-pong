/**
 * The cities the game can be played in, and which of them this page is.
 *
 *   /                 San Francisco, as it's always been
 *   /?city=sf         the same
 *   /?city=norfolk    Norfolk, Virginia
 *
 * A city is a folder here with an index.js that says, in plain values (nothing in it needs three.js:
 * the start screen reads it before any of the game's code is fetched):
 *
 *   id, name, title   what it's called
 *   places            where a game can begin: { id: { name, where, world, at, loading, go, tip } },
 *                     as game/Places.js hands them to the start screen and the game
 *   start             the place you begin in if you've never chosen
 *   streamStart       the place the stream's walk begins in (ui/Lobby.js: stream), and
 *   streamLoading     what its card says while that's fetched
 *   tour              where the stream walks: { stops, links, iconic, home } (stream/Tour.js has San
 *                     Francisco's, and says what the words mean; without one, those are the walk)
 *   office            is there an office over the street? With one, the game has its elevator, its
 *                     roof, the TV on its wall and the narrator; without, the street is all there is
 *   rides, bocce      are San Francisco's scooters and bocce courts on its street?
 *   missions()        fetches what there is to find on its street: places, Easter eggs, missions
 *                     (cities/shared/missions/). A city that has none says nothing, and has none
 *   shots             fixed views it's pictured from (scripts/norfolk-timelapse.mjs)
 *   world()           fetches the scene (its own chunk, with three.js in it), which gives the game:
 *
 *     floors(game, explore)   puts up the city's street as `explore.lobby`, and whatever stands in
 *                             for the elevator as `explore.elevator` (world/Explore.js: _buildFloors)
 *     stream                  what the stream's walk needs of the scene: which way is north, the
 *                             map's shapes, where the roadway is, its words for where a point is
 *                             (stream/Stream.js)
 *
 * San Francisco has no world(): its scene is the game's own (world/Lobby.js and the rest), built in.
 * So nothing about it is fetched or done differently for there being other cities.
 *
 * What every city shares is everything else: world/Materials.js (one material a surface), the
 * characters and how they walk, Explore and its camera, the light and shadow settings, the stream
 * and its overlay, the map in its corner.
 */
import { sf } from './sf/index.js';
import { norfolk } from './norfolk/index.js';

export const CITIES = { sf, norfolk };
export const DEFAULT = 'sf';
/** Other ways of asking for one. */
const ALSO = { 'san-francisco': 'sf', sanfrancisco: 'sf', 'norfolk-va': 'norfolk' };

/** The city an address asks for (`?city=`); San Francisco if it asks for none, or for one there isn't. */
export function cityOf(search = typeof location === 'undefined' ? '' : location.search) {
  const asked = (new URLSearchParams(search).get('city') ?? '').trim().toLowerCase();
  const found = CITIES[ALSO[asked] ?? asked];
  if (asked && !found) console.warn(`[city] no city called "${asked}": San Francisco instead`);
  return found ?? CITIES[DEFAULT];
}

/** This page's city. It's settled by the address the page was opened at, and doesn't change. */
export const city = cityOf();

/**
 * What goes after the path in an address of this page's: the city, unless it's San Francisco (whose
 * addresses are as they always were), and then `more` ('room=ABCD'). '' if there's nothing to say.
 */
export const query = (more = '') => {
  const parts = [city.id === DEFAULT ? '' : `city=${city.id}`, more].filter(Boolean);
  return parts.length ? `?${parts.join('&')}` : '';
};
/** This page's own start: where Back, and starting again, go. */
export const home = () => location.pathname + query();
