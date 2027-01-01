import { fields, message, text } from './gtfs.mjs';
import { fresh, minute } from '../../src/cities/shared/EnvironmentData.js';

// Trip updates may contain only the next stop. Filter on the stop ID,
// not the route. Absolute arrival times already include reported delay.
export function railUpdates(bytes, platforms, now) {
  const feed = fields(bytes);
  const header = message(feed.find(([k]) => k === 1)?.[1]);
  const sourceAt = header[3] ? header[3] * 1000 : now;
  if (!header[1] || !fresh(sourceAt, now, 3)) throw Error('Invalid rail update');
  const arrivals = new Map();
  for (const [key, value] of feed) {
    if (key !== 2) continue;
    const entity = message(value);
    if (entity[2] || !entity[3]) continue;
    const update = fields(entity[3]);
    const trip = message(update.find(([k]) => k === 1)?.[1]);
    if ([3,7].includes(trip[4])) continue;
    const id = text.decode(trip[1] ?? entity[1]);
    if (!id || id.length > 128) continue;
    for (const [k, v] of update) {
      if (k !== 2) continue;
      const stop = message(v), code = text.decode(stop[4]);
      if (!Object.hasOwn(platforms, code) || stop[5] === 1) continue;
      const platform = platforms[code];
      const time = (message(stop[2])[2] ?? message(stop[3])[2]) * 1000;
      if (!(time >= now - 7 * minute && time < now + 120 * minute)) continue;
      arrivals.set(id, { trip: id, platform, time, direction: platform === 1 ? 'north' : platform === 2 ? 'south' : null });
    }
  }
  return { sourceAt, arrivals: [...arrivals.values()] };
}
