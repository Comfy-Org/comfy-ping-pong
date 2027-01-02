import { createLiveDaylight } from '../shared/Daylight.js';
import { moonPosition } from '../shared/Moon.js';
import { toward } from './frame.js';
import { sunPosition } from './EnvironmentData.js';

export function createDaylight(haze) {
  return createLiveDaylight(haze, {
    toward, sunPosition, lunarDisc: true, layeredSky: true, moonAt: now => moonPosition(now, 36.85, -76.29),
  });
}
