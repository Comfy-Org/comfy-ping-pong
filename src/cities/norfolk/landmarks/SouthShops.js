import { FRONTAGE as t } from '../materials.js';
import { bar, doors, fanlight, roundel } from './NorthTrim.js';

// On the rounded shop the projecting green course steps around the
// entire corner, including the short segments between display windows.
export function curvedCourse({ length: w, band }) {
  band(0, w, 3.71, 3.79, 0.369, t.silver);
  band(0, w, 4.01, 4.11, 0.395, t.lintel);
  for (const h of [0.66, 0.87, 1.08]) band(0, w, h, h + 0.046, 0.056, t.cornice);
}

// Set the stay ends in the wall above the transom. The two suspended
// shelves stop inside the returns, away from the short street corners.
function shade(mass, f, l, r, y, out, tone) {
  f.band(l, r, y, y + 0.135, out, tone);
  f.band(l, r, y + 0.12, y + 0.19, out + 0.036, t.silver);
  for (const x of [l + 0.21, r - 0.21]) {
    const tie = z => f.rect(x - 0.027, x + 0.027, z, z - 0.068);
    mass.loft(tie(out - 0.08), tie(0.105), y + 0.17, y + 0.81, t.bronze);
    f.band(x - 0.084, x + 0.084, y - 0.052, y, out - 0.08, t.slate);
  }
}

// Glazed pairs on the boulevard. Return the metal around the side
// lights and support the fabric hood above the door swings.
function shopEntry(mass, f, x, half, frame) {
  const { band, panel, rect } = f;
  band(x - half, x + half, 2.61, 2.7, 0.165, frame);
  for (const s of [-1, 1]) {
    const leaf = x + s * 0.485, edge = x + s * half;
    const side = x + s * (half + 0.97) / 2, width = (half - 0.97) / 2;
    band(leaf - 0.435, leaf + 0.435, 0.962, 1.047, 0.137, frame);
    panel(leaf - 0.429, leaf + 0.429, 0.101, 0.223, t.silver, 0.132);
    band(side - width, side + width, 0.087, 0.483, 0.162, frame);
    panel(side - width + 0.086, side + width - 0.086, 0.148, 0.402, t.recess, 0.175);
    band(side - width, side + width, 0.46, 0.53, 0.213, t.precast);
    band(side - width, side + width, 0.964, 1.045, 0.151, frame);
    const arm = d => rect(edge - 0.034, edge + 0.034, d, d - 0.08);
    mass.loft(arm(0.161), arm(1.083), 2.66, 3.077, frame);
    band(edge - 0.059, edge + 0.059, 3.022, 3.091, 1.21, frame);
    band(edge - 0.064, edge + 0.064, 1.57, 2.38, 0.223, frame);
    panel(edge - 0.044, edge + 0.044, 1.65, 2.29, t.shop, 0.234, t.lintel);
  }
}

export function display(mass, f, id, l, r, high, frame, panes, entry) {
  const { panel, band, point } = f;
  const w = r - l, x = (l + r) / 2;
  const rounded = id === 407401734;
  if (entry) {
    doors(f, x, Math.min(0.97, w / 2), frame, high - 0.91);
    if ([407402631, 407401767, 407402634].includes(id)) shopEntry(mass, f, x, w / 2, frame);
    if (rounded) shade(mass, f, l - 0.19, r + 0.19, 2.94, 1.82, t.patina);
  }
  if (rounded) {
    // A run of leaded lights under the green belt. Meet at the existing
    // centre muntin and stop at the frame on both sides of each pane.
    band(l, r, high - 0.598, high - 0.548, 0.153, t.patina);
    band(l, r, high - 0.074, high, 0.149, t.patina);
    if (entry) {
      band(l - 0.19, r + 0.19, 2.968, 3.012, 1.83, t.shop, 1.815);
      for (const u of [x - 0.68, x + 0.68]) {
        band(u - 0.16, u + 0.16, 2.91, 2.94, 1.12, t.shop, 0.85);
      }
    }
  }
  if (id === 407402631) {
    // Deep steel transom and a low opening light on each fixed bay.
    band(l, r, high - 0.72, high - 0.61, 0.181, t.slate);
    if (!entry) {
      band(l, r, 1.19, 1.264, 0.137, frame);
      panel(l, r, 2.33, 2.395, frame, 0.111);
    }
  }
  for (let i = 0; i < panes; i++) {
    const a = l + i * w / panes, b = a + w / panes;
    const d = (a + b) / 2;
    panel(d - 0.022, d + 0.022, high - 0.55, high, frame, 0.108);
    if (rounded) {
      for (const u of [a + 0.043, b - 0.043]) {
        bar(mass, f, u, high - 0.08, d, high - 0.53, 0.034, 0.134, t.patina);
      }
      panel(d - 0.05, d + 0.05, high - 0.54, high - 0.39, t.shop, 0.14);
    }
    if (entry) continue;
    panel(a, b, 0.043, 0.37, frame, 0.103);
    panel(a + 0.094, b - 0.094, 0.12, 0.29, t.recess, 0.118);
    if (i) band(a - 0.042, a + 0.042, 0.48, high, 0.129, frame);
  }
  for (const side of [-1, 1]) {
    const d = x + side * (w / 2 + 0.076);
    band(d - 0.066, d + 0.066, 0.08, high, 0.186, rounded ? t.lintel : frame);
    band(d - 0.09, d + 0.09, 0.05, 0.41, 0.207, t.stone);
    band(d - 0.094, d + 0.094, high - 0.14, high + 0.048, 0.242, t.precast);
  }
  const shop = [407402634, 407402639, 407401767, 407402789].includes(id);
  if (!entry && shop && [l, r].every(a => Math.hypot(...point(a, 1.09)) < 620)) {
    shade(mass, f, l, r, 2.91, 1.04, id === 407402634 ? t.patina : t.slate);
  }
}

// Folded steel drip edge with short ribs and two stays above each of
// the stepped workshop's rolling doors. Leave the lamp below the shelf.
export function workshopHood(mass, f, x, half, h) {
  const y = h + 0.26;
  shade(mass, f, x - half - 0.2, x + half + 0.2, y, 1.17, t.slate);
  for (let j = -4; j <= 4; j++) {
    const u = x + half * j / 4;
    f.band(u - 0.026, u + 0.026, y + 0.19, y + 0.225, 1.18, t.slate, 0.09);
  }
}

// Industrial sash rows and raised monitor windows. Group the steel
// mullions under one continuous head instead of dividing the masonry.
export function steelSash({ band, panel }, x, w, sill, h) {
  const a = x - w / 2, b = x + w / 2;
  panel(a, b, sill + h * 0.34, sill + h * 0.34 + 0.046, t.slate, 0.132);
  for (let i = 1; i < 3; i++) {
    const d = a + w * i / 3;
    panel(d - 0.032, d + 0.032, sill, sill + h, t.slate, 0.14);
  }
  band(a - 0.11, b + 0.11, sill + h, sill + h + 0.136, 0.183, t.precast);
}

export function loadingBay({ band, panel }, x, half, h) {
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.045), d = x + s * half * 0.43;
    band(u - 0.067, u + 0.067, 0.07, h, 0.128, t.slate);
    band(u - 0.092, u + 0.092, 0.09, 0.73, 0.199, t.tires);
    panel(d - 0.068, d + 0.068, 1.2, 1.59, t.silver, 0.126);
    panel(u - 0.081, u + 0.081, h - 0.29, h, t.bronze, 0.142);
  }
  band(x - half - 0.18, x + half + 0.18, h + 0.17, h + 0.26, 0.411, t.silver);
  band(x - 0.37, x + 0.37, h - 0.08, h, 0.31, t.shop, 0.16);
  panel(x - 0.28, x + 0.28, 0.67, 0.73, t.bronze, 0.126);
}

export function chapelEntry(mass, f) {
  const { length: w, band, panel } = f, x = w / 2;
  for (const s of [-1, 1]) {
    const u = x + s * (x - 0.75) / 2;
    panel(u - 0.49, u + 0.49, 1.09, 2.84, t.lintel, 0.14);
    panel(u - 0.412, u + 0.412, 1.17, 2.76, t.lancet, 0.159, t.sky);
    for (const y of [1.64, 2.24]) panel(u - 0.42, u + 0.42, y, y + 0.056, t.lintel, 0.171);
    panel(u - 0.036, u + 0.036, 1.16, 2.77, t.lintel, 0.177);
    panel(u - 0.47, u + 0.47, 0.24, 0.84, t.masonry[2], 0.14);
    const d = x + s * 0.12;
    band(d - 0.028, d + 0.028, 0.89, 1.43, 0.21, t.shop, 0.134);
    const pier = x + s * (x - 0.49);
    band(pier - 0.133, pier + 0.133, 0.06, 3.47, 0.236, t.lintel);
    band(pier - 0.19, pier + 0.19, 3.02, 3.26, 0.323, t.precast);
  }
  band(0.23, w - 0.23, 3.39, 3.54, 1.17, t.lintel);
  band(0.19, w - 0.19, 3.54, 3.65, 1.21, t.slate);
  roundel(mass, f, x, 4.32, 0.578, 0.128, t.lintel);
  roundel(mass, f, x, 4.32, 0.487, 0.156, t.lancet);
  fanlight(mass, f, x, 4.32, 0.487, t.lintel);
}

export function chapelLight({ panel, band }, x, r) {
  for (const s of [-1, 1]) {
    const u = x + s * r * 0.47;
    panel(u - 0.023, u + 0.023, 1.02, 4.38, t.lintel, 0.147);
    for (const y of [1.05, 3.94]) panel(u - r * 0.24, u + r * 0.24, y, y + 0.38, t.lancet, 0.121);
  }
  band(x - r - 0.14, x + r + 0.14, 4.49, 4.68, 0.18, t.precast);
  band(x - 0.134, x + 0.134, 4.45, 4.79, 0.22, t.lintel);
}

// Only the crest and the street side of the gable lie inside the
// survey. Terminate the rake on the other slope at the survey chord.
export function chapelGable(mass, f, base) {
  const x = f.length / 2, y = base + 4.34;
  for (const s of [-1, 1]) {
    const end = s < 0 ? x : 5.25;
    bar(mass, f, x, y, x + s * end, y - 4.34 * end / x, 0.163, 0.236, t.lintel);
  }
  roundel(mass, f, x, base + 1.82, 1.03, 0.159, t.precast, 24);
  roundel(mass, f, x, base + 1.82, 0.855, 0.18, t.lancet, 24);
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4;
    bar(mass, f, x, base + 1.82, x + 0.86 * Math.cos(a), base + 1.82 + 0.86 * Math.sin(a), 0.061, 0.23, t.lintel);
  }
  roundel(mass, f, x, base + 1.82, 0.186, 0.246, t.lintel, 10);
}
