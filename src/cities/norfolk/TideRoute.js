import { tideAlignment } from './Median.js';
import { squareTracks } from './MacArthurSquare.js';
import { at as square } from './MacArthurSquareLayout.js';
import { BEARING, toGame } from './frame.js';

// Turn both tracks on concentric arcs into the City Hall median.
// Take the offset along the normal so the gauge survives the turn.
export function cityHallBend(offset) {
  const radius = 24.5 - offset;
  const bend = Array.from({ length: 25 }, (_, i) => {
    const a = Math.PI / 2 * i / 24;
    return [-56 - radius * Math.cos(a), 620 + radius * Math.sin(a)];
  });
  return bend.concat(squareTracks(offset));
}

// Keep the bed, running faces and train on exactly the same chords.
// Eastbound to Newtown runs south on the west side, then turns east.
export function trackLine(side, gauge = 0) {
  return [
    ...tideAlignment.map(([x, z, gap]) => [x + side * gap + gauge, z]),
    ...cityHallBend(side * tideAlignment.at(-1)[2] + gauge).slice(1),
  ];
}

export function makeAxis(dir) {
  const side = dir ? 1 : -1;
  const points = trackLine(side);
  let length = 0;
  const segments = points.slice(1).map(([u, v], i) => {
    const [x, z] = points[i], size = Math.hypot(u - x, v - z);
    const start = length;
    length += size;
    return { x, z, dx: (u - x) / size, dz: (v - z) / size, size, start, end: length };
  });
  function at(distance) {
    const s = segments.find(s => distance <= s.end) ?? segments.at(-1);
    const t = Math.min(s.size, Math.max(0, distance - s.start));
    return [s.x + s.dx * t, s.z + s.dz * t];
  }
  function project(x, z) {
    let best = Infinity, distance;
    for (const s of segments) {
      const a = x - s.x, b = z - s.z;
      const t = Math.max(0, Math.min(s.size, a * s.dx + b * s.dz));
      const error = (a - t * s.dx) ** 2 + (b - t * s.dz) ** 2;
      if (error < best) {
        best = error;
        distance = s.start + t;
      }
    }
    return { distance, error: Math.sqrt(best) };
  }
  const mont = project(-84.12 + side * 3.56, 240).distance;
  const mac = project(...square(side * 1.84, 5)).distance;
  return { dir, side, length, mont, mac, at, project, points };
}

export const axes = [makeAxis(0), makeAxis(1)];

// Same equirectangular survey as scripts/fetch-norfolk-osm.mjs. The
// schematic MacArthur curve lies up to 38 m from the published stop.
// Reject off-corridor fixes and points clamped to either open end.
const degree = 6371000 * Math.PI / 180;
export function projectVehicle({ lat, lon, dir, bearing }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const [x, z] = toGame([(lon + 76.2869) * degree * Math.cos(36.8529 * Math.PI / 180), (lat - 36.8529) * degree]);
  if (dir !== 0 && dir !== 1) {
    if (!Number.isFinite(bearing)) return null;
    const angle = bearing * Math.PI / 180 - BEARING;
    const along = axes[0].project(x, z).distance;
    const [a, b] = axes[0].at(along - 1), [u, v] = axes[0].at(along + 1);
    dir = (u - a) * Math.sin(angle) - (v - b) * Math.cos(angle) > 0 ? 0 : 1;
  }
  const axis = axes[dir];
  const { distance, error } = axis.project(x, z);
  if (error > (z > 620 ? 44 : 19) || distance < 0.01 || distance > axis.length - 0.01) return null;
  return { dir, distance };
}
