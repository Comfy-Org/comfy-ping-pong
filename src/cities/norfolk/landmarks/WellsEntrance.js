import { FRONTAGE as t } from '../materials.js';
import { bar, roundel } from './NorthTrim.js';

// The Tazewell entrance photograph shows one broad, shallow arch
// above the marquee. The lower panels of the bronze screen are plain,
// with crossed bars in the smaller panels under the curved head.
export function bronzeScreen(mass, f, centre) {
  const { band, panel, rect } = f;
  const spring = 6.02, radius = 4.22;
  const height = u => spring + 0.59 * (1 - (u / radius) ** 2);
  const bays = 12, pitch = 2 * radius / bays;
  panel(centre - radius, centre + radius, 3.83, spring, t.recess, 0.074);
  // Horizontal cuts keep the curved border continuous even where
  // the slope flattens out above the central pair of panels.
  for (const [extra, out, tone] of [[0.136, 0.085, t.masonry[1]], [0, 0.112, t.recess]]) {
    const cut = r => rect(centre - r, centre + r, out, 0.024);
    for (let j = 0; j < bays; j++) {
      const a = radius * (1 - j / bays), b = Math.max(0.002, a - radius / bays);
      mass.loft(cut(a), cut(b), height(a) + extra, height(b) + extra, tone);
    }
  }
  for (let i = 0; i < bays; i++) {
    const a = centre - radius + i * pitch, b = a + pitch;
    const y = height(a - centre), h = height(b - centre);
    const lo = Math.min(y, h);
    panel(a + 0.061, b - 0.061, 4.02, 5.48, t.slate, 0.097, t.windows[2]);
    panel(a + 0.112, b - 0.112, 4.08, 5.41, t.recess, 0.112, t.slate);
    band(a - 0.041, a + 0.041, 3.85, y, 0.173, t.bronze);
    for (const s of [-1, 1]) {
      const x = (a + b) / 2;
      bar(mass, f, x + s * 0.3, 5.62, x - s * 0.3, lo - 0.082, 0.045, 0.157, t.slate);
    }
  }
  band(centre - radius, centre + radius, 5.47, 5.61, 0.19, t.bronze);
  for (const s of [-1, 1]) {
    const x = centre + s * radius;
    band(x - 0.08, x + 0.08, 3.84, spring, 0.235, t.masonry[1]);
    for (const [dx, y] of [[4.77, 4.55], [4.77, 5.72], [4.37, 6.53], [1.43, 7.12]]) {
      const u = centre + s * dx;
      const tile = r => rect(u - r, u + r, 0.219, 0.032);
      mass.loft(tile(0.002), tile(0.317), y - 0.317, y, t.precast);
      mass.loft(tile(0.317), tile(0.002), y, y + 0.317, t.lintel);
      roundel(mass, f, u, y, 0.116, 0.247, t.stone, 8);
    }
  }
  // Drop a dark swag from the two inner tiles to the cartouche.
  for (const s of [-1, 1]) {
    const at = i => centre + s * (0.52 + i * 0.15);
    const dip = i => 7.13 - 0.17 * Math.sin(i * Math.PI / 6);
    for (let i = 0; i < 6; i++) {
      bar(mass, f, at(i), dip(i), at(i + 1), dip(i + 1), 0.071, 0.281, t.slate);
      roundel(mass, f, at(i), dip(i) - 0.055, 0.074, 0.301, t.cornice, 6);
    }
  }
  // A blank inset with a scalloped stone surround replaces the crest.
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    roundel(mass, f, centre + 0.54 * Math.cos(a), 7.18 + 0.56 * Math.sin(a), 0.164, 0.284, t.lintel, 8);
  }
  roundel(mass, f, centre, 7.18, 0.53, 0.326, t.precast);
  roundel(mass, f, centre, 7.18, 0.414, 0.366, t.masonry[0]);
}

// Narrow timber lights in each of the three double doors. Keep
// the centre stile and brass pulls clear of the glazing bars.
export function theatreDoors({ band, panel }, x) {
  for (const s of [-1, 1]) {
    const u = x + s * 0.466;
    panel(u - 0.405, u + 0.405, 0.18, 2.38, t.masonry[2], 0.125);
    panel(u - 0.33, u + 0.33, 0.44, 2.29, t.recess, 0.144, t.windows[2]);
    panel(u - 0.021, u + 0.021, 0.44, 2.29, t.bronze, 0.161);
    for (let k = 1; k <= 4; k++) {
      const y = 0.42 + k * 0.37;
      panel(u - 0.33, u + 0.33, y, y + 0.035, t.bronze, 0.166);
    }
    const a = x + s * 1.193;
    band(a - 0.173, a + 0.173, 0.03, 3.28, 0.169, t.bronze);
    panel(a - 0.116, a + 0.116, 0.35, 2.77, t.tires, 0.185);
  }
  band(x - 1.39, x + 1.39, 2.52, 2.69, 0.21, t.masonry[2]);
}

// Globe standards rise behind the iron loggia rail.
export function loggiaLamp(mass, { band, point }, x) {
  band(x - 0.071, x + 0.071, 8.1, 9.62, 0.38, t.tires, 0.24);
  for (const h of [8.89, 9.42, 9.55]) band(x - 0.101, x + 0.101, h, h + 0.064, 0.411, t.slate, 0.21);
  const globe = r => Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5;
    return point(x + r * Math.cos(a), 0.31 - r * Math.sin(a));
  });
  const cuts = [[9.59, 0.085], [9.67, 0.191], [9.8, 0.227], [9.93, 0.191], [10.02, 0.058]];
  for (let i = 1; i < cuts.length; i++) {
    const [y, a] = cuts[i - 1], [h, b] = cuts[i];
    mass.loft(globe(a), globe(b), y, h, t.lintel, { cap: i === cuts.length - 1 });
  }
}
