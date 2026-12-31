import { FRONTAGE as t } from '../materials.js';
import { bar } from './NorthTrim.js';

// A slice through a round head, or all the way round a rose.
// Keep these thin panes in the massing batch so the colours of the
// stained glass stay visible even when the sky is reflected in it.
function disc(mass, f, x, y, r, d, tone, half = false) {
  const steps = r < 0.26 ? 4 : r < 1 ? 8 : 16;
  const chord = a => {
    const w = Math.max(0.002, r * Math.cos(a));
    return [f.point(x - w, d), f.point(x + w, d)];
  };
  for (let i = half ? 0 : -steps / 2; i < steps / 2; i++) {
    const a = i * Math.PI / steps, b = (i + 1) * Math.PI / steps;
    mass.loft(chord(a), chord(b), y + r * Math.sin(a), y + r * Math.sin(b), tone);
  }
}

function rose(mass, f, x, y, r, d, frame, glass) {
  disc(mass, f, x, y, r, d, frame);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const u = x + 0.65 * r * Math.cos(a), v = y + 0.65 * r * Math.sin(a);
    disc(mass, f, u, v, 0.238 * r, d + 0.017, t.bronze);
    disc(mass, f, u, v, 0.205 * r, d + 0.031, i % 2 ? glass : t.sky);
  }
  disc(mass, f, x, y, 0.34 * r, d + 0.018, t.bronze);
  disc(mass, f, x, y, 0.294 * r, d + 0.033, glass);
  if (r > 1) {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      disc(mass, f, x + 0.336 * Math.cos(a), y + 0.336 * Math.sin(a), 0.162, d + 0.049, t.shop);
    }
  }
}

// The round heads are built up from the masonry reveal, the dark
// lining and the smaller glass opening. All share one spring line.
export function lancet(mass, f, x, r, base, spring, pane, d = 0.13) {
  const rim = Math.min(0.087, 0.21 * r);
  const layers = [[r + rim, d - 0.054, t.masonry[2]], [r, d - 0.024, t.bronze], [r - rim, d, pane]];
  for (const [radius, depth, tone] of layers) {
    f.panel(x - radius, x + radius, base, spring, tone, depth);
    disc(mass, f, x, spring, radius, depth, tone, true);
  }
  f.band(x - r - rim, x + r + rim, base - 0.105, base, d + 0.064, t.stone);
  if (pane === t.recess || r > 1) return;
  f.panel(x - 0.022, x + 0.022, base, spring, t.bronze, d + 0.016);
  for (const y of [base + 0.31, spring - 0.16]) {
    f.panel(x - r, x + r, y, y + 0.047, t.bronze, d + 0.017);
  }
}

export function towerRose(mass, f, x, y) {
  disc(mass, f, x, y, 1.04, 0.091, t.masonry[2]);
  rose(mass, f, x, y, 0.925, 0.12, t.stone, t.windows[1]);
}

export function bellOpening(mass, f, x) {
  lancet(mass, f, x, 1.63, 15.51, 18.32, t.masonry[0]);
  for (const s of [-1, 1]) {
    const u = x + s * 0.77;
    lancet(mass, f, u, 0.68, 15.57, 18.07, t.recess, 0.214);
    for (let j = 0; j < 12; j++) {
      const h = 15.68 + j * 0.245;
      const r = Math.sqrt(0.575 ** 2 - Math.max(h - 18.07, 0) ** 2);
      f.panel(u - r, u + r, h, h + 0.126, t.paint[1], 0.235, t.cornice);
    }
    bar(mass, f, x, 20.85, x + s * 1.94, 19.27, 0.149, 0.197, t.masonry[2]);
  }
  disc(mass, f, x, 19.17, 0.486, 0.192, t.bronze);
  disc(mass, f, x, 19.17, 0.373, 0.208, t.cornice);
}

export function greatWindow(mass, f, x) {
  const blue = t.paint[4];
  lancet(mass, f, x, 2.02, 5.75, 11.65, t.stone);
  for (const s of [-1, 1]) {
    const u = x + s * 0.946;
    lancet(mass, f, u, 0.879, 5.86, 8.81, blue, 0.223);
    for (let j = -2; j <= 2; j++) {
      const a = u + j * 0.308;
      f.panel(a - 0.024, a + 0.024, 5.87, 8.8, t.cornice, 0.256);
      f.panel(a - 0.099, a + 0.099, 6.12, 6.63, t.lancet, 0.246);
      disc(mass, f, a, 6.78, 0.081, 0.249, t.shop);
    }
    for (const y of [6.02, 6.94, 8.21]) f.panel(u - 0.86, u + 0.86, y, y + 0.073, t.precast, 0.265);
    for (const y of [7.58, 8.84]) {
      disc(mass, f, u, y, 0.456, 0.277, t.sky);
      disc(mass, f, u, y, 0.357, 0.29, t.lancet);
      for (const sign of [-1, 1]) {
        const edge = u + sign * 0.619;
        bar(mass, f, edge, y, u, y + 0.556, 0.037, 0.31, t.churchGold);
        bar(mass, f, edge, y, u, y - 0.556, 0.037, 0.31, t.churchGold);
      }
      disc(mass, f, u, y, 0.136, 0.307, t.shop);
    }
    for (const base of [0.83, 4.96]) lancet(mass, f, x + s * 4.59, 0.414, base, base + 1.97, t.windows[2]);
    lancet(mass, f, x + s * 0.347, 0.169, 16.51, 17.56, t.recess);
  }
  rose(mass, f, x, 11.61, 1.866, 0.211, t.cornice, blue);
  for (const sign of [-1, 1]) {
    const u = x + sign * 1.54;
    disc(mass, f, u, 9.65, 0.223, 0.214, t.lancet);
  }
  f.band(x - 2.19, x + 2.19, 5.57, 5.76, 0.356, t.precast);
}

// Two genuine arched openings, with a separate set of timber doors
// behind them. The shallow steps stop before the Bute through walk.
export function portico(mass, f, x) {
  const { band, rect, panel } = f;
  const r = 1.62, spring = 3.05;
  band(x - 4.32, x + 4.32, 0, 0.15, 1.53, t.cornice);
  band(x - 4.16, x + 4.16, 0.15, 0.294, 1.26, t.precast);
  for (const sign of [-1, 1]) {
    const u = x + 2.04 * sign;
    lancet(mass, f, u, 1.28, 0.32, 2.77, t.bronze);
    for (const s of [-1, 1]) {
      const a = u + 0.54 * s;
      panel(a - 0.514, a + 0.514, 0.33, 2.78, t.masonry[2], 0.177);
      for (const y of [0.48, 1.26, 2.04]) {
        panel(a - 0.409, a + 0.409, y, y + 0.588, t.bronze, 0.192);
        panel(a - 0.349, a + 0.349, y + 0.057, y + 0.53, y > 2 ? t.windows[2] : t.masonry[2], 0.204);
      }
      const post = u + 0.116 * s;
      band(post - 0.032, post + 0.032, 1.2, 1.61, 0.25, t.shop, 0.191);
      const arch = a => {
        const inner = r * Math.cos(a), outer = 2.04;
        return rect(u + (s < 0 ? -outer : inner), u + (s < 0 ? -inner : outer), 1.092, 0.299);
      };
      for (let j = 0; j < 10; j++) {
        const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
        mass.loft(arch(a), arch(b), spring + r * Math.sin(a), spring + r * Math.sin(b), t.lintel);
      }
    }
    const pier = x + 3.91 * sign;
    band(pier - 0.28, pier + 0.28, 0.295, 5.45, 1.18, t.lintel);
    band(pier - 0.351, pier + 0.351, 0, 1.12, 1.33, t.precast);
    const cap = w => rect(pier - w, pier + w, 0.79 + w, 0.79 - w);
    mass.loft(cap(0.356), cap(0.064), 5.45, 5.72, t.lintel, { cap: true });
    band(u - 0.114, u + 0.114, 4.73, 5.27, 1.37, t.bronze, 1.026);
    panel(u - 0.079, u + 0.079, 4.81, 5.14, t.shop, 1.394);
  }
  band(x - 0.67, x + 0.67, 0.294, 1.29, 1.194, t.precast, 0.34);
  for (const u of [x - 0.43, x, x + 0.43]) {
    const shaft = r => Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return f.point(u + r * Math.cos(a), 0.92 - r * Math.sin(a));
    });
    mass.loft(shaft(0.143), shaft(0.116), 1.4, 2.86, t.lintel);
    mass.loft(shaft(0.125), shaft(0.193), 2.71, 2.87, t.precast);
    for (const y of [1.29, 2.866]) band(u - 0.192, u + 0.192, y, y + 0.188, 1.156, t.precast, 0.669);
  }
  band(x - 0.654, x + 0.654, 2.998, 3.12, 1.114, t.lintel, 0.31);
  band(x - 4.08, x + 4.08, spring + r, 5.24, 1.093, t.lintel);
  band(x - 4.26, x + 4.26, 5.22, 5.41, 1.23, t.precast);
}
