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
  // Ceiling is above the forecast cell. A low layer can intersect the
  // crest without filling the valleys. Dense visibility fog can reach lower.
  const base = layer > 0 ? clamp((gridHeight+f.ceiling)/elevation,.4,1) : 1;
  const floor = Math.min(base, 1-.59*obscured, /fog|mist/.test(f.weather) ? .64 : 1);
  const snowing = f.snowfall > 0 || /snow|sleet/.test(f.weather);
  const wet = snowing || /rain|drizzle|showers|precipitation/.test(f.weather) || (!f.weather && f.precipitation >= 70);
  const snowy = (snowing && f.snowLevel != null && f.snowLevel <= elevation) ||
    (temperature != null && temperature <= 1 && wet);
  const hours = Math.max(0, now - (previous?.at ?? now)) / (60 * minute);
  // Integrate elapsed time, not watcher ticks. A warm summit takes hours
  // to lose the cap. Keep the snow line on the upper slopes.
  const snow = snowy ? 1 : clamp((previous?.snow ?? 0) - hours * Math.max(0, temperature ?? 0) / 30);
  // During a thaw the lowest snow recedes first. Use the change in
  // coverage so additional watcher heartbeats cannot accelerate melting.
  const lost = Math.max(0,(previous?.snow ?? 0)-snow);
  const line = snowy ? clamp((f.snowLevel ?? elevation-170)/elevation,.59,.94)
    : clamp((previous?.line ?? .86)+.24*lost,.59,.94);
  return { fog, floor, snow, line, wind:f.wind ?? null, direction:f.direction ?? null, at:now };
}
