import { FRONTAGE as t } from '../materials.js';

// The Duke/Grace wings have pale masonry blades in front of continuous
// narrow strips of dark glazing. Inside the notch the spandrels wrap
// onto the balconies instead. Keep the supports out of the entry.
export function dukeBay(f, a, b, dy, half, central, street) {
  const { band, panel } = f;
  const top = dy * 5, x = (a + b) / 2;
  for (const s of [-1, 1]) {
    const l = s < 0 ? a : x + half, r = s < 0 ? x - half : b;
    // Butt the blades together along the centreline of each pier.
    band(l, r, 0.17, top - 0.11, 0.24, t.lintel);
    const edge = s < 0 ? r : l;
    band(edge - 0.04, edge + 0.04, 0.22, top - 0.18, 0.31, t.precast);
    // Stop the base short of the outside corner where the walk
    // meets the wall. The brow lights flank the wider central bay.
    if (street) {
      const start = Math.max(l, 0.48);
      band(start, r, 0.04, 0.347, 0.282, t.stone);
      band(start, r, 0.347, 0.398, 0.304, t.precast);
      if (central) {
        const u = edge + s * 0.36;
        band(u - 0.086, u + 0.086, 2.45, 2.936, 0.37, t.bronze, 0.22);
        band(u - 0.112, u + 0.112, 2.877, 2.96, 0.416, t.bronze, 0.232);
        panel(u - 0.057, u + 0.057, 2.497, 2.831, t.lintel, 0.377, t.shop);
      }
    }
    for (let k = 1; k < 5; k++) {
      const y = k * dy;
      panel(l, r, y, y + 0.026, t.cornice, 0.246);
    }
  }
  if (central) band(a, b, top - 0.18, top + 0.19, 0.57, t.lintel);
  if (!street) {
    for (let k = 1; k < 5; k++) {
      const y = k * dy;
      panel(x - half, x + half, y - 0.55, y + 0.48, t.bronze, 0.079, t.stone);
      band(x - half, x + half, y - 0.14, y + 0.14, 0.137, t.cornice);
    }
    return;
  }
  // Narrow lights with bronze reveals and folded sill flashings.
  for (const u of [x - half, x + half]) {
    band(u - 0.047, u + 0.047, 0.22, top - 0.18, 0.193, t.bronze);
  }
  for (let k = 0; k < 5; k++) {
    const y = k * dy;
    band(x - half, x + half, y + 0.366, y + 0.48, 0.213, t.bronze);
    band(x - half, x + half, y + dy - 0.55, y + dy - 0.47, 0.18, t.bronze);
    if (!k) continue;
    // In the Duke Grace exterior photos only the broad paired light
    // has projecting buff spandrels. The side slots stay dark.
    if (central) {
      band(x - half, x + half, y - 0.47, y + 0.366, 0.318, t.stone);
      band(x - half, x + half, y + 0.29, y + 0.366, 0.352, t.precast);
      panel(x - 0.016, x + 0.016, y - 0.46, y + 0.29, t.cornice, 0.329);
    } else {
      panel(x - half, x + half, y - 0.47, y + 0.366, t.bronze, 0.154, t.windows[2]);
      panel(x - half, x + half, y - 0.06, y + 0.008, t.tires, 0.168);
    }
  }
}

export function dukeRoof({ band, length }, top) {
  // Set the maintenance rail back from the parapet on both short wings.
  const end = length - 0.42, n = Math.ceil((end - 0.42) / 1.65);
  band(0, length, top + 0.035, top + 0.116, 0.339, t.silver, -0.25);
  for (let j = 0; j <= n; j++) {
    const u = 0.42 + j * (end - 0.42) / n;
    band(u - 0.022, u + 0.022, top, top + 0.96, -0.49, t.slate, -0.54);
  }
  for (const y of [top + 0.52, top + 0.94]) band(0.42, end, y, y + 0.047, -0.48, t.slate, -0.55);
}

// The York end pavilions sit on a two-storey brick base. Recessed
// panels join the window pairs vertically. At each change of finish
// the projecting sill course steps around the corner.
export function belmontBay(f, a, b, dy, floors, split, tower, rail, door) {
  const { panel, band } = f;
  const pitch = b - a, x = a + pitch / 2, base = split * dy;
  const half = Math.min(0.985, pitch * 0.31);
  if (pitch < 2.7) return;
  if (tower) {
    for (const d of [a + 0.19, b - 0.19]) {
      band(d - 0.089, d + 0.089, base, dy * floors - 0.47, 0.19, t.precast);
    }
  }
  for (let k = door ? 1 : 0; k < floors; k++) {
    const y = k * dy;
    if (rail && k >= split) {
      // Paired full-height casements behind the Juliet rails. The
      // projecting hood and stop ends cast a shadow over the transom.
      const half = Math.min(1.14, pitch * 0.35), head = y + dy - 0.55;
      band(x - half - 0.15, x + half + 0.15, head, head + 0.138, 0.233, t.precast);
      panel(x - half, x + half, head - 0.51, head - 0.439, t.bronze, 0.107);
      for (const u of [x - half, x, x + half]) {
        band(u - 0.042, u + 0.042, y + 0.15, head, 0.124, t.bronze, 0.052);
      }
      for (const s of [-1, 1]) {
        const u = x + s * 0.105;
        panel(u - 0.022, u + 0.022, y + 1.26, y + 1.54, t.shop, 0.132);
      }
      continue;
    }
    const head = y + dy - 0.55;
    band(x - half - 0.13, x + half + 0.13, y + 0.747, y + 0.87, 0.2, t.precast);
    for (const dx of [-0.49, 0.49]) {
      const d = x + dx * half;
      panel(d - 0.018, d + 0.018, y + 0.94, head - 0.07, t.lintel, 0.139);
    }
    if (k < split) {
      band(x - half - 0.14, x + half + 0.14, head + 0.064, head + 0.28, 0.126, t.masonry[2]);
      for (let j = -5; j <= 5; j++) {
        const d = x + j * (half + 0.09) / 5.5;
        panel(d - 0.012, d + 0.012, head + 0.07, head + 0.28, t.cornice, 0.131);
      }
      band(x - 0.117, x + 0.117, head, head + 0.34, 0.173, t.lintel);
    } else {
      band(x - half - 0.13, x + half + 0.13, head + 0.046, head + 0.16, 0.15, t.lintel);
      if (k === split) continue;
      const tone = tower ? t.stone : t.precast;
      panel(x - half, x + half, y - 0.37, y + 0.71, tone, 0.049);
      panel(x - half + 0.13, x + half - 0.13, y - 0.23, y + 0.57, tower ? t.masonry[3] : t.lintel, 0.06);
    }
  }
  if (door) {
    for (const s of [-1, 1]) {
      const d = x + s * (pitch / 2 - 0.22);
      band(d - 0.153, d + 0.153, 0.07, base, 0.2, t.precast);
      band(d - 0.19, d + 0.19, 0.04, 0.51, 0.24, t.cornice);
    }
    band(a, b, base - 0.39, base - 0.17, 0.36, t.precast);
  }
}

export function deckGuard(f, l, r, y) {
  const { band, panel } = f;
  // Guard cables stand proud of the shaded garage openings.
  panel(l, r, y + 2.47, y + 2.75, t.tires, 0.076);
  for (const z of [1.24, 1.44, 1.64]) panel(l, r, y + z, y + z + 0.033, t.silver, 0.123);
  for (const a of [l + (r - l) * 0.33, l + (r - l) * 0.67]) {
    band(a - 0.035, a + 0.035, y + 1, y + 1.7, 0.132, t.slate, 0.073);
  }
}
