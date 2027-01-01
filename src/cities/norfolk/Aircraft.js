import { toGame, toward } from './frame.js';

// The OSM origin and the same local metre grid as busPoint. The query
// radius is in nautical miles, the inner rendering limit is in metres.
export const airspace = {
  agent: 'comfy-ping-pong/1.0 Norfolk aircraft watcher',
  latitude: 36.8529, longitude: -76.2869, radius: 40000, toGame, toward,
  snapshot: (import.meta.env?.DEV ? '/dist/' : '/') + '__planes.json',
  primary: { name: 'adsb.fi', url: 'https://opendata.adsb.fi/api/v3/lat/36.8529/lon/-76.2869/dist/22', seconds: 45, ttl: 120 },
  fallback: { name: 'adsb.lol', url: 'https://api.adsb.lol/v2/point/36.8529/-76.2869/22', seconds: 240, ttl: 300 },
};
