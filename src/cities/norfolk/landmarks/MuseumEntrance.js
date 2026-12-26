import { FRONTAGE as t } from '../materials.js';
import { tube } from './NauticusSteel.js';

// Carry the two sloping green trusses past the folded glazing. Feet
// land on the canopy, leaving the door bays and public approach clear.
export function entranceSteel(mass, { point, band }) {
  const round = (x, d, base, top, radius, tone) =>
    tube(mass, point(x, d), base, point(x, d), top, radius, tone, radius, 12);
  for (const side of [-1, 1]) {
    const slope = (f, d) => point(22.5 + side * (15.06 - f * 13.63), d);
    for (const d of [3.76, 4.47]) {
      tube(mass, slope(0, d), 5.1, slope(1, d), 23.84, .21, t.rotundaGreen);
    }
    for (let j = 0; j < 16; j++) {
      const a = j / 16, b = (j + 1) / 16;
      tube(mass, slope(a, j % 2 ? 3.76 : 4.47), 5.1 + 18.74 * a,
        slope(b, j % 2 ? 4.47 : 3.76), 5.1 + 18.74 * b, .087, t.patina);
    }
    // Suspended front lip, paired fork braces and collared columns.
    for (const x of [22.5 + side * 6.2, 22.5 + side * 12.4]) {
      const foot = point(x, .38);
      round(x, .38, 0, 3.92, .28, t.awnings[2]);
      round(x, .38, 0, .43, .36, t.windows[1]);
      round(x, .38, 2.72, 2.87, .32, t.silver);
      for (const offset of [-1.18, 1.18]) {
        tube(mass, foot, 2.86, point(x + offset, 3.96), 4.56, .108, t.rotundaGreen);
      }
      tube(mass, point(x, 5.65), 5.05, point(x, 3.61), 7.48, .064, t.silver);
    }
  }
  band(20.91, 24.09, 23.63, 23.99, 4.65, t.rotundaGreen, 3.18);
  band(6.9, 38.1, 4.74, 5.07, 5.87, t.patina, 5.62);
  band(6.83, 38.17, 5.07, 5.18, 5.94, t.rotundaGreen, 5.42);
  for (let j = 0; j < 10; j++) {
    const x = 8.55 + 3.1 * j;
    for (const d of [1.67, 4.46]) {
      round(x, d, 4.43, 4.55, .25, t.slate);
      round(x, d, 4.4, 4.43, .196, t.lintel);
    }
  }

  // Three pairs of glazed entrance leaves, with a continuous recessed
  // head, thick jambs and returned stainless handles on both sides.
  band(17.78, 27.22, 2.64, 2.95, .37, t.awnings[2]);
  band(17.76, 27.24, 2.91, 2.99, .4, t.rotundaGreen);
  for (const x of [18, 21, 24, 27]) band(x - .107, x + .107, 0, 2.68, .24, t.paint[1]);
  for (const x of [19.5, 22.5, 25.5]) {
    for (const s of [-1, 1]) {
      const u = x + .17 * s;
      round(u, .26, .77, 1.72, .034, t.lintel);
      for (const h of [.83, 1.66]) tube(mass, point(u, .11), h, point(u, .26), h, .028, t.silver);
      const l = x + .055 * s, r = x + 1.38 * s;
      mass.panel(point(Math.min(l, r)), point(Math.max(l, r)), .24, 2.58, t.glass, .094, t.sky);
    }
  }
}

// Flush fan of contrasting paving, centred on the middle pair of doors.
// Keep the outer arc inside the through walk across the drop-off loop.
export function entryFan(mass, point) {
  const inlay = (ring, tone) => mass.block(ring, { top: .012, tone, roof: tone, edges: false });
  const at = (r, i) => point(22.5 + r * Math.sin(i * Math.PI / 28), .4 + r * Math.cos(i * Math.PI / 28));
  for (const r of [5.66, 8.86]) {
    for (let i = -14; i < 14; i++) {
      const a = i + .018, b = i + .982;
      inlay([at(r, a), at(r + .4, a), at(r + .4, b), at(r, b)], i % 4 ? t.cornice : t.precast);
    }
  }
  for (let i = -12; i <= 12; i += 3) {
    for (const [a, b] of [[1.08, 5.64], [6.08, 8.84]]) {
      inlay([at(a, i - .35 / a), at(b, i - .35 / b), at(b, i + .35 / b), at(a, i + .35 / a)], t.stone);
    }
  }
  for (const x of [18, 21, 24]) {
    inlay([point(x, .98), point(x + 2.97, .98), point(x + 2.97, 0), point(x, 0)], t.slate);
  }
}
