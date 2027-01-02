import { transitTraffic } from '../shared/transit/TransitTraffic.js';
import { liveTraffic } from '../shared/LiveTraffic.js';
import { trafficGates } from '../shared/RiverProps.js';
import { quality } from '../../render/Quality.js';
import { riverFinishes } from './materials.js';
import { plan } from './plan.js';
import { boundary } from './SkyLocation.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { busService } from './BusService.js';
import { busInside } from './BusRoute.js';

export { drive } from '../shared/transit/TransitTraffic.js';

export function makeStreetTraffic(parent, routes, options = {}) {
  let flow = options.flow;
  if (!flow && options.camera && routes.some(route => route.fleet.length)) {
    const works = { boundary, crossings:plan.paths.filter(p => p.kind === 'crossing') };
    flow = liveTraffic({ city:'norfolk',file:'__traffic.json',camera:options.camera,...works,
      cap:{ low:7,medium:9,high:11 }[quality.name] ?? 7,
      barriers:sites => trafficGates(parent,sites,STREET,riverFinishes().paint) });
    flow.works = works;
  }
  return transitTraffic(parent, routes, {
    ...options, flow, busInside, buses: options.buses ?? (options.camera && busService()),
    liveFile: '__buses.json', scheduleFile: '__bus-schedule.json',
  });
}
