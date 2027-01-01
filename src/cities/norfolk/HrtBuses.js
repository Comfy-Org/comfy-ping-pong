import { transitTraffic } from '../shared/transit/TransitTraffic.js';
import { busService } from './BusService.js';
import { busInside } from './BusRoute.js';

export { drive } from '../shared/transit/TransitTraffic.js';

export function makeStreetTraffic(parent, routes, options = {}) {
  return transitTraffic(parent, routes, {
    ...options, busInside, buses: options.buses ?? (options.camera && busService()),
    liveFile: '__buses.json', scheduleFile: '__bus-schedule.json',
  });
}
