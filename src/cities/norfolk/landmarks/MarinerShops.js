import { FRONTAGE as t } from '../materials.js';

// Deep transoms above the existing display glass. Carry the shade
// on thin steel stays and keep both ends above a walker's head.
export function displayBay(mass, f, x, width, door, frame, glass) {
  const { band, panel, rect } = f;
  const l = x - width / 2, r = l + width;
  const n = door ? 4 : Math.round(width / 1.4);
  for (let j = 0; j < n; j++) {
    const a = l + j * width / n, b = l + (j + 1) * width / n;
    const u = (a + b) / 2;
    // On Wood and Bute, fit the reflective panes inside the existing
    // coloured shop frames. Keep the kick panels and pulls in front.
    if (glass) {
      const leaf = door && (j === 1 || j === 2);
      glass.panel(f.point(a + 0.067), f.point(b - 0.067), leaf ? 0.29 : 0.49, 2.718,
        t.windows[j % 3], 0.116, t.sky);
      glass.panel(f.point(a + 0.067), f.point(b - 0.067), 2.86, 3.72, t.lancet, 0.116, t.sky);
      if (j) band(a - 0.04, a + 0.04, 0.08, 3.78, 0.159, frame, 0.06);
      band(a + 0.022, b - 0.022, 2.313, 2.406, 0.153, frame, 0.061);
      if (leaf) {
        const pull = j === 1 ? b - 0.18 : a + 0.18;
        band(pull - 0.027, pull + 0.027, 0.929, 1.56, 0.226, t.silver, 0.187);
        for (const y of [0.953, 1.476]) band(pull - 0.046, pull + 0.046, y, y + 0.057, 0.206, frame);
      }
    }
    panel(u - 0.026, u + 0.026, 2.85, 3.78, frame, 0.144);
    if (door && (j === 1 || j === 2)) {
      panel(a, b, 0.1, 0.28, t.silver, 0.137);
      panel(a, b, 0.91, 0.99, t.bronze, 0.14);
    } else {
      band(a, b, 0.04, 0.43, 0.149, frame);
      panel(a + 0.094, b - 0.094, 0.14, 0.35, t.recess, 0.158);
      band(a, b, 0.4, 0.49, 0.206, t.precast);
    }
  }
  band(l, r, 2.75, 2.84, 0.175, frame);
  const depth = door ? 1.64 : 0.89;
  for (const d of [l + 0.18, r - 0.18]) {
    const stay = z => rect(d - 0.031, d + 0.031, z, z - 0.075);
    mass.loft(stay(depth - 0.07), stay(0.128), 3.36, 3.97, t.slate);
    band(d - 0.09, d + 0.09, 3.03, 3.11, depth - 0.1, t.bronze);
  }
  if (glass) {
    band(l - 0.148, r + 0.148, 3.085, 3.141, depth + 0.018, t.silver, depth - 0.061);
    for (const a of [l, r]) {
      band(a - 0.069, a + 0.069, 0.086, 3.89, 0.191, frame);
      band(a - 0.093, a + 0.093, 0.021, 0.503, 0.229, t.precast);
    }
  }
  if (door) band(x - 0.44, x + 0.44, 3.057, 3.11, 1.21, t.lintel, 0.97);
}

export function pairedSills(f, x, pitch, sill, wood) {
  const { band, panel } = f;
  const radius = pitch * 0.343;
  band(x - radius - 0.12, x + radius + 0.12, sill - 0.14, sill, 0.204, t.precast);
  band(x - radius - 0.12, x + radius + 0.12, sill + 1.98, sill + 2.18, 0.168, wood ? t.masonry[1] : t.lintel);
  for (const s of [-1, 1]) {
    const a = x + s * pitch * 0.206;
    for (const u of [a - pitch * 0.132, a + pitch * 0.132]) {
      band(u - 0.038, u + 0.038, sill, sill + 1.99, 0.132, t.lintel);
    }
    if (wood) panel(a - 0.031, a + 0.031, sill, sill + 1.97, t.lintel, 0.134);
  }
}

// Pick up the bronze and green panels of the Mariner corner on the
// smaller Fenchurch entrance. The two centre panes are the door leaves.
export function marinerEntry(glass, { band, panel, point }, x, width) {
  const pane = width / 4;
  band(x - pane, x + pane, 2.34, 2.46, 0.179, t.bronze);
  band(x - 0.047, x + 0.047, 0.06, 2.35, 0.167, t.bronze);
  for (const s of [-1, 1]) {
    const jamb = x + s * pane, side = x + s * pane * 1.5;
    // Reflect the same street as the adjacent display panes. Stop
    // inside the bronze stiles and above the existing kick rails.
    const leaf = x + s * pane / 2;
    for (const u of [side, leaf]) {
      glass.panel(point(u - pane / 2 + 0.061), point(u + pane / 2 - 0.061),
        0.49, 2.34, t.windows[2], 0.118, t.sky);
    }
    panel(leaf - pane / 2, leaf + pane / 2, 0.27, 0.462, t.bronze, 0.149);
    band(jamb - 0.053, jamb + 0.053, 0.05, 2.76, 0.186, t.bronze);
    band(side - pane / 2, side + pane / 2, 2.34, 2.408, 0.162, t.bronze);
    panel(side - pane * 0.39, side + pane * 0.39, 0.137, 0.352, t.patina, 0.171);
    for (const a of [side, leaf]) {
      panel(a - 0.024, a + 0.024, 2.4, 2.75, t.bronze, 0.126);
    }
    const pier = x + s * (width / 2 + 0.072);
    band(pier - 0.137, pier + 0.137, 0.11, 3.09, 0.241, t.precast);
    band(pier - 0.164, pier + 0.164, 0.03, 0.5, 0.273, t.cornice);
    band(pier - 0.162, pier + 0.162, 2.93, 3.1, 0.308, t.cornice);
    band(pier - 0.091, pier + 0.091, 1.53, 2.39, 0.309, t.bronze, 0.226);
    panel(pier - 0.064, pier + 0.064, 1.62, 2.3, t.shop, 0.321, t.lintel);
  }
  // Return the folded leading edge down both sides of the hung hood.
  const half = width / 2 + 0.15;
  band(x - half, x + half, 3.095, 3.163, 1.66, t.patina, 1.59);
  for (const u of [x - half, x + half]) {
    band(u - 0.023, u + 0.023, 3.095, 3.163, 1.65, t.patina);
  }
}

// Paired bronze frames sit between the canopy and the upstairs sill.
// Follow each wall's own bay spacing around the bend.
export function marinerSpandrel({ panel }, centre, pitch) {
  const quarter = (pitch - 0.82) / 4, half = quarter - 0.045;
  for (const s of [-1, 1]) {
    const u = centre + s * quarter;
    panel(u - half, u + half, 4.211, 4.827, t.bronze, 0.132);
    panel(u - half + 0.079, u + half - 0.079, 4.285, 4.754, t.patina, 0.143);
  }
}

// Brick piers and blind panels above the upper lights turn around
// the two Mariner returns. Keep the original corner tower intact.
export function marinerBays(f, top, pitch) {
  const { length: w, band, panel } = f;
  band(0, w, 4.01, 4.13, 0.59, t.precast);
  band(0, w, 7.41, 7.53, 0.183, t.cornice);
  band(0, w, top - 0.88, top - 0.65, 0.24, t.masonry[2]);
  band(0, w, top - 0.68, top - 0.55, 0.34, t.cornice);
  for (let i = 0; i < 4; i++) {
    const a = i * pitch, b = a + pitch;
    // Recess the paired upper lights behind a deep brick reveal.
    band(a + 0.23, b - 0.23, 4.92, 5.05, 0.23, t.cornice);
    const centre = a + pitch / 2;
    band(centre - 0.055, centre + 0.055, 5.12, 7.18, 0.146, t.slate);
    for (const u of [a + 0.26, b - 0.26]) {
      band(u - 0.067, u + 0.067, 5.04, 7.18, 0.184, t.masonry[2]);
    }
    for (let k = 0; k < 6; k++) {
      const u = a + (k + 0.5) * pitch / 6;
      band(u - 0.11, u + 0.11, top - 0.49, top - 0.23, 0.338, t.precast, 0.24);
    }
    for (const x of [a + 0.36, b - 0.36]) {
      band(x - 0.13, x + 0.13, 3.38, 3.7, 0.46, t.slate);
      band(x - 0.08, x + 0.08, 4.13, 4.92, 0.145, t.masonry[2]);
    }
    marinerSpandrel(f, centre, pitch);
    band(a + 0.2, b - 0.2, 7.18, 7.4, 0.194, t.lintel);
    panel(a + 0.37, b - 0.37, 7.86, top - 1.19, t.masonry[2], 0.082);
    panel(a + 0.53, b - 0.53, 7.99, top - 1.34, t.masonry[0], 0.101);
    if (i) {
      band(a - 0.147, a + 0.147, 0.14, top - 0.52, 0.205, t.masonry[2]);
      band(a - 0.21, a + 0.21, 0, 0.54, 0.235, t.cornice);
      band(a - 0.22, a + 0.22, top - 1.13, top - 0.72, 0.268, t.precast);
    }
  }
}
