import { clamp, minute } from './EnvironmentData.js';

// The forecast cell is lower than the peak. The lapse rate is only an
// estimate. A cold, dry forecast alone never adds snow.
export function summitConditions(f, elevation, gridHeight, previous, now) {
  const delta = Math.max(0, elevation - gridHeight);
  const temperature = f.temperature == null ? null : f.temperature - .0065 * delta;
  const saturated = f.temperature != null && f.dewpoint != null && f.temperature - f.dewpoint < 2;
  const obscured = f.visibility == null ? 0 : clamp((8000 - f.visibility) / 6600);
  const low = f.ceiling == null ? 0 : clamp((delta + 320 - f.ceiling) / 400);
  const layer = low * clamp(((f.skyCover ?? 0) - 40) / 40);
  const fog = clamp(Math.max(obscured, layer, /fog|mist/.test(f.weather) ? .8 : 0) +
    (saturated && f.humidity >= 90 ? .12 : 0));
  const snowing = f.snowfall > 0 || /snow|sleet/.test(f.weather);
  const wet = snowing || /rain|drizzle|showers|precipitation/.test(f.weather) || (!f.weather && f.precipitation >= 70);
  const snowy = (snowing && f.snowLevel != null && f.snowLevel <= elevation) ||
    (temperature != null && temperature <= 1 && wet);
  const hours = Math.max(0, now - (previous?.at ?? now)) / (60 * minute);
  // Integrate elapsed time, not watcher ticks. A warm summit takes hours
  // to lose the cap. Keep the snow line on the upper slopes.
  const snow = snowy ? 1 : clamp((previous?.snow ?? 0) - hours * Math.max(0, temperature ?? 0) / 30);
  const line = snowy ? clamp((f.snowLevel ?? elevation - 170) / elevation, .59, .94) : previous?.line ?? .86;
  return { fog, snow, line, at: now };
}
