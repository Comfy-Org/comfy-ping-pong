// Street layout shared by the Market, Bank and MacArthur Green approaches.
import { sidewalkCurb } from './PlazaApproach.js';
import { edgeFrame } from './landmarks/Frontage.js';

// The two one-way links reach different nodes on the same garage
// opening. Shape the throat with the island instead of round end caps.
export const serviceLink = 1493537484;
export const marketDrives = new Set([1079702664, 1071193923, 20612263, 1493537483, serviceLink]);

// Work clockwise round the paved court, with the brick on the right.
export function courtRim(line, side, kerbs, mass, borders, closed = false) {
  const stations = line.map(([x, z], i) => {
    const a = line[i - 1] ?? (closed ? line.at(-1) : line[i]);
    const b = line[i + 1] ?? (closed ? line[0] : line[i]);
    const { point } = edgeFrame([x, z], [x + b[0] - a[0], z + b[1] - a[1]]);
    return d => point(0, -side * d);
  });
  if (closed) stations.push(stations[0]);
  kerbs.ribbon(stations.map(at => at(0.13)), 0.65, false);
  sidewalkCurb(mass, stations, 0.31, !closed, !closed);
  borders.push({ stations, width: 0.31 });
  return stations;
}
