/**
 * What the game takes from Norfolk once it's going (cities/index.js: `world()`). This is the part
 * with three.js in it, fetched as a chunk of its own when you've said you're going to Norfolk, and
 * never for San Francisco.
 */
import { StreetLevel } from '../StreetLevel.js';
import { Ground } from './Ground.js';
import { BEARING, WALK } from './frame.js';
import { chart } from './chart.js';

/** The street, and (there being no office over it) what stands in for the elevator. world/Explore.js: _buildFloors. */
export function floors(game, explore) {
  explore.lobby = new Ground(game, explore);
  explore.elevator = new StreetLevel(explore, explore.lobby);
}

/**
 * What the stream's walk needs of a city once the scene's there (stream/Stream.js). (Where it walks
 * is in the city's index.js, `tour`: the stream's own modules read that as they load.)
 *
 *   north       how far the scene is turned from the compass (rad), for the map
 *   chart()     the city's shapes for the map (stream/MapData.js's shape)
 *   roads       the box all the roadway is in, and
 *   road(street, x, z)          whether the ground there is roadway: the walk keeps to the sidewalk, and the map draws the streets
 *   whereabouts(street, x, z)   that point in words, from the ground's own name for it: { name, district, street }
 */
export const stream = {
  north: BEARING,
  chart: () => Promise.resolve(chart()),
  roads: { ...WALK },
  road: (street, x, z) => street.roadAt(x, z),
  whereabouts: (street, x, z) => {
    const zone = street.zoneAt(x, z);
    return { name: zone.name, district: zone.id === 'downtown' ? 'Virginia' : 'Downtown Norfolk', street: '' };
  },
};
