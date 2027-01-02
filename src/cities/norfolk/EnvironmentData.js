import { location } from './SkyLocation.js';
import { environmentData, waterAt as levelAt } from '../shared/EnvironmentData.js';

export { minute, clamp, fresh, fair, weatherAt, predictedAt, approach } from '../shared/EnvironmentData.js';
export const { localTime, sunPosition } = environmentData(location);

const tide = { mid: 1.4, scale: 0.095, min: -0.18, max: 0.14 };
export const waterAt = (data, now) => levelAt(data, now, tide);
