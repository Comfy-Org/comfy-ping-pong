import { environmentData, waterAt as levelAt } from '../shared/EnvironmentData.js';

export { minute, clamp, fresh, fair, weatherAt, predictedAt, approach } from '../shared/EnvironmentData.js';
export const { localTime, sunPosition } = environmentData({
  latitude: 36.846, longitude: -76.288, timeZone: 'America/New_York',
});

const tide = { mid: 1.4, scale: 0.095, min: -0.18, max: 0.14 };
export const waterAt = (data, now) => levelAt(data, now, tide);
