import { STREET } from '../landmarks/Podium.js';

// Reserve the verge posts in street order. The ramp lights sit on existing
// guards and the shelter pendants need no ground footprint.
export function stationLamps(platform, shadows, guards, verge, pendants) {
  for (const [x, z, elevation = 0] of verge) {
    shadows.disc(x, STREET + elevation, z, .2, .49, .7, 16);
    platform.colliders.push({ name: 'lamp', minX: x - .2, maxX: x + .2, minZ: z - .2, maxZ: z + .2 });
  }
  platform.lamps = { guards, verge, pendants };
}
