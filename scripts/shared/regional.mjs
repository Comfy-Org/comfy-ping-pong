import { localFeeds } from './localFeeds.mjs';
import { railUpdates } from './rail.mjs';
import { summitGrid, summitInterval } from './summit.mjs';
import { departures, railSnapshot } from '../../src/cities/shared/transit/RailArrivals.js';
import { nearbyQuakes } from '../../src/cities/shared/Seismic.js';
import { summitConditions } from '../../src/cities/shared/Summit.js';
import { fresh, minute } from '../../src/cities/shared/EnvironmentData.js';

// Rail ETD and Trip Updates, USGS real-time GeoJSON, NWS grid forecast.
// Each public snapshot is a whitelist, never a dump of a feed or request.
export function regionalFeeds({ origin, station, platforms, key, summit, railUrls, feeds = {}, ...options }) {
  const { rail = 'rail', quakes = 'quakes', summit: peak = 'summit' } = feeds;
  const endpoints = {
    etd: { output: rail, interval: minute, url: async () => {
      const url = new URL(railUrls.departures);
      const token = await key();
      if (!token) throw Error();
      url.search = new URLSearchParams({ cmd: 'etd', orig: station, key: token, json: 'y' });
      return url;
    }, parse: (body, now) => departures(body, station, now) },
    rail: { output: rail, interval: minute, binary: true, accept: '*/*',
      url: () => railUrls.updates,
      parse: (body, now) => railUpdates(body, platforms, now) },
    seismic: { output: quakes, interval: minute,
      url: () => 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson',
      parse: (body, now, previous, initial) => nearbyQuakes(body, origin, now, previous, initial) },
    summit: { output: peak, interval: 30 * minute, accept: 'application/geo+json',
      url: () => 'https://api.weather.gov/gridpoints/' + summit.grid, parse: summitGrid },
  };
  const outputs = {
    [rail]({ etd, rail }, prior, now) {
      const memory = railSnapshot({ etd, rail }, prior, now);
      // Cancellation matching belongs only to the private watcher cache.
      const { withdrawn, ...snapshot } = memory;
      return { snapshot, memory };
    },
    [quakes]({ seismic: row }, prior, now) {
      const events = row.data?.events ?? [];
      const stale = !!row.failed || !fresh(row.fetchedAt, now, 3) || !fresh(row.data?.sourceAt, now, 5);
      return { snapshot: { sourceAt: row.data?.sourceAt ?? null, fetchedAt: row.fetchedAt ?? null,
        stale, status: stale ? 'unavailable' : 'live', events, count: events.length } };
    },
    [peak]({ summit: row }, prior, now) {
      const expired = !fresh(row.fetchedAt, now, 180);
      const time = Math.floor(now / minute) * minute;
      const weather = !expired && row.data ? summitInterval(row.data, now) : null;
      const stale = !weather;
      const memory = weather ? summitConditions(weather, summit.height, row.data.gridHeight ?? summit.gridHeight, prior, time) : prior;
      const { fog = 0, floor = 1, snow = 0, line = .86, wind = null, direction = null } = memory ?? {};
      return { memory, snapshot: { sourceAt: row.data?.sourceAt ?? null, fetchedAt: row.fetchedAt ?? null,
        status: stale ? 'unavailable' : row.failed ? 'cached' : 'forecast', forecast: true, stale,
        count: weather ? 1 : 0, fog, floor, snow, line, wind, direction } };
    },
  };
  return localFeeds({ ...options, endpoints, outputs });
}
