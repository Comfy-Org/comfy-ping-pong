import { FRONTAGE as t } from '../materials.js';
import { lights } from './StreetFront.js';

// The low brick wing at the Llewellyn fork has two exposed walls
// facing the boulevard. Fit steel sash and divided hopper lights to
// the existing four panes, keeping each cast sill inside its bay.
export function llewellynBay({ band, panel }, x, span, head) {
  const l = x - span / 2, r = x + span / 2;
  band(l - 0.12, r + 0.12, 0.81, 0.983, 0.232, t.precast);
  band(l - 0.067, r + 0.067, 0.75, 0.811, 0.159, t.masonry[2]);
  band(l - 0.09, r + 0.09, head, head + 0.231, 0.123, t.masonry[0]);
  for (let j = 1; j < 18; j++) {
    const u = l - 0.09 + (span + 0.18) * j / 18;
    panel(u - 0.009, u + 0.009, head, head + 0.231, t.stone, 0.133);
  }
  for (let j = 0; j <= 4; j++) {
    const u = l + span * j / 4;
    band(u - 0.038, u + 0.038, 0.98, head, 0.164, t.slate);
    if (j === 4) break;
    const mid = u + span / 8;
    panel(mid - 0.021, mid + 0.021, head - 0.7, head, t.slate, 0.118);
  }
  band(l, r, head - 0.788, head - 0.68, 0.179, t.slate);
  band(l, r, 1.68, 1.76, 0.151, t.slate);
  panel(l, r, 2.862, 2.912, t.slate, 0.103);
  // The central pair of hoppers have separate lower rails and catches.
  // Fit the air bricks between the plinth and the cast sill.
  for (const sign of [-1, 1]) {
    const u = x + sign * span / 8, half = span / 8 - 0.047;
    for (const h of [1.018, 1.596]) band(u - half, u + half, h, h + 0.061, 0.136, t.slate);
    panel(u - 0.018, u + 0.018, 1.077, 1.596, t.slate, 0.119);
    band(u - 0.078, u + 0.078, 1.632, 1.685, 0.176, t.silver, 0.112);
    const vent = x + sign * span * 0.375;
    panel(vent - 0.315, vent + 0.315, 0.401, 0.684, t.masonry[2], 0.047);
    for (let j = -2; j <= 2; j++) {
      const d = vent + j * 0.112;
      panel(d - 0.033, d + 0.033, 0.446, 0.639, t.recess, 0.068);
    }
  }
  band(l - 0.14, r + 0.14, head + 0.231, head + 0.302, 0.179, t.precast);
}

// A straight offset leaves a wedge open at every bend. Intersect the
// adjacent offset lines once for each end of the full-width courses.
export function curvedBands(mass, runs, i) {
  const n = runs.length, f = runs[i].wall;
  const normal = wall => {
    const a = wall.point(0), b = wall.point(0, 1);
    return [b[0] - a[0], b[1] - a[1]];
  };
  const cut = (a, b) => {
    const [x, z] = normal(a), [u, v] = normal(b);
    return (x * v - z * u) / (1 + x * u + z * v);
  };
  const left = cut(runs[(i + n - 1) % n].wall, f);
  const right = cut(f, runs[(i + 1) % n].wall);
  const start = d => f.point(-left * d, d);
  const end = d => f.point(f.length + right * d, d);
  return (l, r, base, top, depth, tone, back = 0) => {
    if (l !== 0 || r !== f.length) return f.band(l, r, base, top, depth, tone, back);
    mass.block([start(depth), end(depth), end(back), start(back)], { base, top, tone, edges: false, soffit: true });
  };
}

// The short facets of the rounded shop are too narrow for the usual
// display bays. Turn a continuous ribbon of glass and metal around
// both corners, above the existing three courses of cast stone.
export function curvedDisplay(glass, f, edge) {
  const { length: w, band, panel } = f;
  if ((edge >= 3 && edge <= 7) || edge === 16) return;
  const n = Math.max(1, Math.round(w / 0.56));
  lights(glass, f, 0, w, 1.21, 3.55, n, t.patina, edge);
  band(0, w, 1.13, 1.23, 0.13, t.lintel);
  band(0, w, 3.51, 3.66, 0.16, t.precast);
  for (const y of [1.72, 2.26, 2.8, 3.23]) panel(0, w, y, y + 0.042, t.silver, 0.089);
  for (let j = 0; j < n; j++) {
    const x = j * w / n;
    band(x, x + 0.052, 1.21, 3.51, 0.117, t.patina);
  }
}

// Stack three shallow setbacks over the entrance to the curved shop.
// The slim vertical ribs continue down either side of the suspended hood.
function steppedCrown({ band, panel }, x, top) {
  for (let j = 0; j < 3; j++) {
    const half = 2.37 - j * 0.59, y = top + 0.17 * j;
    band(x - half, x + half, y - 0.02, y + 0.17, 0.375, t.lintel, -0.24);
    band(x - half, x + half, y + 0.17, y + 0.22, 0.402, t.patina, -0.26);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const u = x + s * (1.93 + i * 0.152);
      band(u - 0.056, u + 0.056, 3.26, top + 0.19 - i * 0.12, 0.43, t.precast);
    }
    const u = x + s * 1.67;
    band(u - 0.12, u + 0.12, 1.38, 2.57, 0.205, t.patina);
    panel(u - 0.081, u + 0.081, 1.52, 2.43, t.lintel, 0.215, t.shop);
  }
  // Return the green bands into a fluted cast-stone keystone. Stagger
  // the ends of the flutes to follow the silhouette of the parapet.
  for (const y of [4.39, 4.55]) band(x - 1.78, x + 1.78, y, y + 0.058, 0.134, t.patina);
  band(x - 0.69, x + 0.69, 4.21, top + 0.15, 0.32, t.precast);
  panel(x - 0.58, x + 0.58, 4.29, top - 0.06, t.patina, 0.327);
  for (let j = -3; j <= 3; j++) {
    const u = x + j * 0.157, rise = Math.abs(j) * 0.092;
    band(u - 0.052, u + 0.052, 4.21 + rise, top + 0.37 - rise, 0.452, t.lintel, 0.317);
  }
}

// Pressed metal shades and offset arms, mounted in the brick above
// the shopfronts. Keep their lower rims clear of the fabric hoods.
function wallLight(mass, f, x, y) {
  const { band, rect } = f;
  band(x - 0.08, x + 0.08, y - 0.04, y + 0.29, 0.154, t.bronze);
  band(x - 0.029, x + 0.029, y + 0.18, y + 0.25, 0.57, t.slate, 0.14);
  band(x - 0.04, x + 0.04, y, y + 0.21, 0.57, t.slate, 0.49);
  const shade = r => rect(x - r, x + r, 0.53 + r, 0.53 - r);
  mass.loft(shade(0.23), shade(0.074), y - 0.16, y + 0.04, t.slate, { cap: true });
  band(x - 0.19, x + 0.19, y - 0.19, y - 0.15, 0.72, t.shop, 0.34);
}

export function shopHead(mass, f, x, pitch, top, id, entry) {
  if (id === 407401734) {
    if (entry) steppedCrown(f, x, top);
    return;
  }
  if (top < 4.8) return;
  const { band, panel } = f;
  const y = top > 7 ? 4.18 : top - 0.87;
  wallLight(mass, f, x, y);
  if (entry) {
    for (const s of [-1, 1]) {
      const u = x + s * (pitch / 2 - 0.17);
      band(u - 0.13, u + 0.13, 0.44, 3.57, 0.204, t.masonry[2]);
      panel(u - 0.063, u + 0.063, 0.67, 3.18, t.brick[1], 0.215);
      band(u - 0.19, u + 0.19, 3.46, 3.66, 0.276, t.precast);
    }
  }
  // Above the separated upper lights the corbels align with each
  // storefront, including the recessed returns of the stepped block.
  for (const side of [-1, 1]) {
    const u = x + side * (pitch / 2 - 0.31);
    band(u - 0.17, u + 0.17, top - 0.81, top - 0.56, 0.14, t.masonry[2]);
    band(u - 0.21, u + 0.21, top - 0.56, top - 0.42, 0.203, t.brick[0]);
  }
  band(x - pitch / 2, x + pitch / 2, top - 0.48, top - 0.42, 0.235, t.bronze);
}

// The workshop doors face the service yard. Divide each overhead
// door into steel panels, keeping the vision strip and latch exposed.
export function shutter(f, x, half, h) {
  const { band, panel } = f;
  const width = (half * 2 - 0.24) / 4;
  for (let i = 0; i < 4; i++) {
    const u = x - half + 0.12 + width * i;
    for (const y of [0.18, 0.71, 1.77, 2.3, 2.83, 3.36]) {
      if (y + 0.32 > h - 0.12) break;
      panel(u + 0.061, u + width - 0.061, y, y + 0.294, t.stone, 0.088, t.precast);
      panel(u + 0.061, u + width - 0.061, y + 0.294, y + 0.32, t.bronze, 0.092);
    }
  }
  band(x - half, x + half, 0.025, 0.11, 0.133, t.tires);
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.22);
    for (const y of [0.61, 1.67, 2.73]) {
      if (y < h - 0.15) panel(u - 0.065, u + 0.065, y - 0.077, y + 0.077, t.slate, 0.115);
    }
  }
}
