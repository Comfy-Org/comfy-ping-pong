/**
 * San Francisco: the game's first city, and the one you're in unless the address says otherwise
 * (cities/index.js).
 *
 * It was here before there were cities, so its scene isn't in this folder: the office is
 * entities/Office.js and world/Floor.js, the street from the lobby to Pier 39 is world/Lobby.js and
 * everything it builds, the roof is world/Rooftop.js, and the stream's walk round them is
 * stream/Tour.js. This is only what the start screen and the game ask of any city, said for this one.
 */
import { PLACES } from './places.js';

export const sf = {
  id: 'sf',
  name: 'San Francisco',
  title: 'San Francisco, California',
  places: PLACES,
  /** Where you begin if you've never chosen, and where the stream's walk does. */
  start: 'office',
  streamStart: 'street',
  /** The office on the 17th floor, with the elevator to it and the roof over it; the scooters parked on the street; the courts by One Market. */
  office: true,
  rides: true,
  bocce: true,
};
