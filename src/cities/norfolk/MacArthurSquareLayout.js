// Parallel to the mapped diagonal walks. Measure across from the
// track centre, along from the middle of the boarding zone.
export const at = (d, t) => [0.8 * t + 0.6 * d - 4, 672.33 + 0.6 * t - 0.8 * d];
export const inner = 3.42, outer = 7.3, first = -20, last = 31, run = 4, rise = 0.26;

export function squareRise(x, z) {
  const d = Math.abs(0.6 * (x + 4) - 0.8 * (z - 672.33));
  const t = 0.8 * (x + 4) + 0.6 * (z - 672.33);
  if (d < inner || d > outer || t <= first || t >= last) return 0;
  return rise * Math.min(1, (t - first) / run, (last - t) / run);
}
