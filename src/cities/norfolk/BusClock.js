import { busClock } from '../shared/transit/BusClock.js';
import { toGame } from './frame.js';

export const { busPoint, serviceDays } = busClock({
  origin: { lat: 36.8529, lon: -76.2869 }, toGame, timeZone: 'America/New_York', civil: true,
});

// Use the same survey frame as the OSM chart. Allow fixes on approaches
// just beyond the edge, but only draw complete vehicles on built streets.
export function nearby(x, z) {
  return x >= -520 && x <= 530 && z >= -530 && z <= 520 ||
    x >= -550 && x <= 200 && z > 520 && z <= 1160;
}
