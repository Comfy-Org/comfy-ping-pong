import { FRONTAGE as t } from '../materials.js';
import { edge } from './Frontage.js';

// Thin rails read against the deck and sky. The posts and both runs of
// steel stay in the massing mesh, including the curved ends of the hull.
function lifelines(mass, plan, y, pitch) {
  for (let i = 0; i < plan.length; i++) {
    const { band, length } = edge(mass, plan[i], plan[(i + 1) % plan.length]);
    const n = Math.ceil(length / pitch);
    for (let j = 0; j < n; j++) {
      const x = j * length / n;
      band(x, x + .075, y, y + 1.06, .044, t.slate, -.058);
    }
    band(0, length, y + .48, y + .534, .035, t.windows[1], -.035);
    band(0, length, y + .985, y + 1.07, .05, t.slate, -.05);
  }
}

export function shipFittings(mass, { hull, ring, rect, house }) {
  const box = (p, base, top, tone, roof = tone) =>
    mass.block(p, { base, top, tone, roof, edges: false, soffit: true });
  const pad = (u, v, r) => ring(Array.from({ length: 12 }, (_, i) =>
    [u + r * Math.cos(i * Math.PI / 6), v + r * Math.sin(i * Math.PI / 6)]));
  const post = (u, v, r) => rect(u - r, u + r, v - r, v + r);
  const beam = (a, b, lo, hi, tone) =>
    mass.loft(a, b, lo, hi, tone, { cap: true, soffit: true });

  // Follow the actual flare through the upper strakes, just clear of
  // the plating. Include fairleads under the sheer and a pair of bow
  // hawse openings, leaving the grey hull free of any lettering.
  const strake = y => hull(.94 + .06 * (y - 3.2) / 5.05 + .004);
  for (const y of [4.72, 6.34, 8.06]) {
    mass.loft(strake(y), strake(y + .075), y, y + .075, t.roofs[1]);
  }
  const sheer = hull(1);
  for (const [i, forward] of [[2, false], [22, false], [5, false], [19, false], [9, true], [15, true]]) {
    const { band, length } = edge(mass, sheer[i], sheer[i + 1]);
    const n = Math.max(1, Math.round(length / 11));
    for (let j = 0; j < n; j++) {
      const m = (j + .5) * length / n;
      band(m - .79, m + .79, 7.09, 7.88, .07, t.windows[1], -.28);
      band(m - .62, m + .62, 7.22, 7.75, .085, t.recess, .062);
    }
    if (forward) {
      const m = i === 9 ? length - 2.8 : 2.8;
      band(m - 1.28, m + 1.28, 4.84, 6.97, .16, t.windows[1], -.24);
      band(m - 1, m + 1, 5.05, 6.79, .175, t.recess, .15);
      band(m - .19, m + .19, 4.43, 6.21, .42, t.slate, .16);
      band(m - 1.46, m + 1.46, 4.36, 4.72, .51, t.slate, -.22);
    }
  }

  lifelines(mass, hull(.99), 8.72, 2.45);
  lifelines(mass, house(67, 195, 10.85, 4.58), 11.75, 2.65);
  lifelines(mass, house(145, 168, 8.92, 2), 23.9, 2.1);
  // Bridge wrap, segmented observation windows and a shallow visor.
  for (const [outline, lo, hi] of [[house(146, 167, 7.4, 3.108), 24.08, 25.85],
    [house(149, 160, 5, 2.1), 37.11, 38.64]]) {
    for (let i = 0; i < outline.length; i++) {
      const { length, point, band } = edge(mass, outline[i], outline[(i + 1) % outline.length]);
      const n = Math.round(length / 1.38);
      for (let j = 0; j < n; j++) {
        mass.panel(point(length * j / n + .08), point(length * (j + 1) / n - .08), lo, hi, t.recess, .052, t.sky);
        band(length * j / n, length * j / n + .08, lo, hi, .085, t.silver);
      }
      band(0, length, hi, hi + .13, .35, t.paint[1]);
    }
  }

  for (const side of [-1, 1]) {
    // Repeating hatches and dark ports on the three stepped levels.
    for (const [a, b, width, y] of [[73, 189, 10.5, 8.84], [85, 170, 9.3, 11.75], [97, 162, 7.2, 15.1]]) {
      const ends = ring([[a, width * side], [b, width * side]]);
      const { point, band } = edge(mass, ...(side > 0 ? ends.reverse() : ends));
      band(0, b - a, y + 2.24, y + 2.4, .28, t.windows[1]);
      for (let x = 1.2; x < b - a - 1; x += 3.2) {
        if (Math.floor(x / 3.2) % 5 === 2) {
          band(x - .58, x + .58, y + .08, y + 2.11, .12, t.windows[1]);
          band(x - .47, x + .47, y + .17, y + 2, .16, t.silver);
        } else {
          mass.panel(point(x - .46), point(x + .46), y + 1.28, y + 1.86, t.recess, .045, t.windows[0]);
        }
      }
    }
    // Outboard tubs and their cantilevered supports break up the deck edge.
    for (const u of [86, 101, 121, 141, 158]) {
      const v = 12.25 * side;
      beam(pad(u, v, 1.78), pad(u, v, 3.18), 8.84, 10.92, t.windows[1]);
      box(pad(u, v, 3.18), 10.92, 11.87, t.paint[1], t.windows[0]);
      box(pad(u, v, 2.05), 11.87, 12.51, t.silver);
      beam(pad(u, v, 1.96), pad(u, v, 1.47), 12.51, 14.16, t.paint[1]);
    }
    for (const u of [103, 137]) {
      const v = 3.25 * side;
      beam(post(u - 3, v, .26), post(u - 4, v, .26), 18.8, 30.64, t.slate);
      box(rect(u - 7, u + 3, Math.min(v, 4.3 * side), Math.max(v, 4.3 * side)), 28.84, 29.22, t.windows[1]);
    }
    beam(post(151, 4 * side, .21), post(154.5, 7.8 * side, .21), 37.22, 42.1, t.windows[1]);
    beam(post(154.5, 0, .15), post(154.5, side * 5, .15), 43.2, 47, t.slate);
    box(post(154.5, side * 7.6, .09), 43.2, 46.25, t.recess);
    box(post(121, side * 4.85, .13), 35.4, 42.3, t.recess);
  }

  // Open radar frames on the two masts, seen in silhouette from the pier.
  for (const [u, y, half] of [[154.5, 47, 5.5], [121, 39.8, 3.8]]) {
    for (let i = 0; i <= 2; i++) {
      box(rect(u - .19, u + .19, -half, half), y + i * .85, y + i * .85 + .14, t.slate);
    }
    for (let i = -4; i <= 4; i++) box(post(u, half * i / 4, .078), y, y + 1.84, t.slate);
  }
  for (const [u, y, r] of [[112, 18.8, 2.18], [91, 15.1, 2.05]]) {
    box(pad(u, 0, r), y, y + 2.4, t.windows[1]);
    beam(pad(u, 0, r), pad(u, 0, r * .8), y + 2.4, y + 3.7, t.silver);
    beam(pad(u, 0, r * .8), pad(u, 0, r * .22), y + 3.7, y + 4.32, t.paint[0]);
  }
}
