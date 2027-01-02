import { riverScene } from '../shared/RiverScene.js';
import { quality } from '../../render/Quality.js';
import { riverFinishes } from './materials.js';
import { serviceDays } from './BusClock.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { riverPath } from './RiverRoute.js';

export function river(street) {
  return riverScene(street, { path:riverPath,serviceDays,grade:STREET,finishes:riverFinishes(),
    limit:{ low:8,medium:16,high:28 }[quality.name] ?? 8 });
}
