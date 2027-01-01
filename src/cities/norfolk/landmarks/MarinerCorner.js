import { FRONTAGE as t } from '../materials.js';
import { face, lights } from './StreetFront.js';
import { marinerSpandrel } from './MarinerShops.js';
import { bar } from './NorthTrim.js';

// Keep the stepped metalwork continuous across the two entrances.
// The upper lights repeat the rise and fall of the relief above them.
function cornerLights(mass, glass, f, x) {
  const { band, panel, point } = f;
  // Set the tall glass just ahead of the stone return, behind the
  // bronze relief. The lower panels occupy the full depth of the sill.
  const upper = face(mass, point(0, 0.34), point(f.length, 0.34));
  lights(glass, upper, x - 2.39, x + 2.39, 5.31, 9.64, 4, t.bronze);
  band(x - 2.5, x + 2.5, 4.26, 4.39, 0.52, t.lintel, 0.33);
  panel(x - 2.68, x + 2.68, 0.04, 3.14, t.bronze, 0.07);
  for (let j = 0; j < 4; j++) {
    const u = x + (j - 1.5) * 1.195;
    panel(u - 0.545, u + 0.545, 4.408, 5.315, t.slate, 0.431);
    panel(u - 0.467, u + 0.467, 4.483, 5.241, t.patina, 0.449);
    for (const s of [-1, 1]) {
      bar(mass, f, u + s * 0.54, 9.034, u, 9.537, 0.048, 0.477, t.bronze);
      bar(mass, f, u + s * 0.539, 9.552, u, 9.034, 0.037, 0.473, t.bronze);
    }
    for (const v of [u - 0.237, u + 0.237]) {
      band(v - 0.017, v + 0.017, 7.882, 8.976, 0.458, t.bronze, 0.403);
    }
    const d = x + (j - 1.5) * 1.34;
    const leaf = j === 1 || j === 2;
    const left = point(d - 0.61), right = point(d + 0.61);
    glass.panel(left, right, leaf ? 0.498 : 0.622, 2.704, t.windows[2], 0.112, t.sky);
    glass.panel(left, right, 2.839, 3.14, t.lancet, 0.113, t.sky);
    band(d - 0.029, d + 0.029, 2.827, 3.142, 0.16, t.bronze);
    band(d - 0.633, d + 0.633, 2.704, 2.839, 0.171, t.bronze);
    if (leaf) {
      panel(d - 0.603, d + 0.603, 0.33, 0.498, t.bronze, 0.139);
      band(d - 0.634, d + 0.634, 0.913, 0.998, 0.146, t.bronze);
      band(d - 0.037, d + 0.037, 0.992, 2.711, 0.142, t.bronze);
      const pull = x + (j === 1 ? -0.18 : 0.18);
      for (const y of [0.96, 1.51]) {
        band(pull - 0.055, pull + 0.055, y - 0.047, y + 0.047, 0.202, t.bronze, 0.1);
      }
      band(pull - 0.031, pull + 0.031, 0.9, 1.57, 0.237, t.silver, 0.184);
    } else {
      band(d - 0.63, d + 0.63, 0.041, 0.561, 0.169, t.bronze);
      panel(d - 0.54, d + 0.54, 0.119, 0.48, t.patina, 0.182);
      band(d - 0.642, d + 0.642, 0.548, 0.622, 0.211, t.precast);
      panel(d - 0.62, d + 0.62, 1.903, 1.964, t.bronze, 0.136);
    }
  }
  for (const h of [4.395, 5.277]) band(x - 2.443, x + 2.443, h, h + 0.061, 0.527, t.bronze, 0.399);
}

// Close the rear edges of the raised corner roof. The stepped coping
// meets the street cornice at each end, with a low flashing skirt and
// louvres facing the main roof behind the glazed tower.
function roofReturn({ length, band, panel }, top) {
  band(0, length, top + 0.02, top + 0.19, 0.17, t.slate);
  band(0, length, top + 1.49, top + 1.8, 0.07, t.precast, -0.28);
  band(-0.12, length + 0.12, top + 1.8, top + 1.91, 0.14, t.slate, -0.36);
  for (const x of [length * 0.28, length * 0.72]) {
    panel(x - 0.89, x + 0.89, top + 0.42, top + 1.21, t.recess, 0.025);
    for (const u of [x - 0.88, x, x + 0.88]) {
      band(u - 0.038, u + 0.038, top + 0.39, top + 1.24, 0.125, t.bronze);
    }
    for (let j = 0; j < 6; j++) {
      const y = top + 0.46 + j * 0.132;
      band(x - 0.88, x + 0.88, y, y + 0.062, 0.102, t.slate);
    }
    band(x - 0.97, x + 0.97, top + 1.2, top + 1.29, 0.226, t.precast);
  }
}

// Both entrances turn around a single tall glazed bay. Make one
// folded canopy and one coping, with a common point at the mitre.
export function marinerCorner(mass, glass, ring, top) {
  const [a, b, c] = ring;
  const left = face(mass, a, b), right = face(mass, b, c);
  const l = left.length - 6.26;
  const p = left.point(left.length, 1), q = right.point(0, 1);
  const normal = p.map((v, i) => v + q[i] - 2 * b[i]);
  const scale = 2 / (normal[0] ** 2 + normal[1] ** 2);
  const mitre = d => b.map((v, i) => v + normal[i] * d * scale);
  const wrap = (base, high, depth, back, tone) => {
    const strip = [left.point(l, depth), mitre(depth), right.point(6.26, depth),
      right.point(6.26, back), mitre(back), left.point(l, back)];
    mass.block(strip, { base, top: high, tone, soffit: true, edges: false });
  };
  // Close the small gap between the two lamp piers at the turn.
  const pier = (gap, depth, base, high, tone) => {
    const outline = [left.point(left.length - gap, depth), mitre(depth),
      right.point(gap, depth), right.point(gap), left.point(left.length - gap)];
    mass.block(outline, { base, top: high, tone, edges: false });
  };
  pier(0.02, 0.245, 0, 0.51, t.cornice);
  pier(0.03, 0.205, 0.51, 3.14, t.precast);
  wrap(3.14, 3.23, 1.68, 0, t.patina);
  wrap(3.23, 3.58, 1.62, 0, t.bronze);
  wrap(3.58, 3.66, 1.69, 0, t.precast);
  // Turn the narrow drip and raised fascia mouldings around the
  // same mitre as the hood. Keep the open corner clear of posts.
  wrap(3.093, 3.14, 1.65, 1.54, t.bronze);
  wrap(3.264, 3.31, 1.652, 1.605, t.cornice);
  wrap(3.493, 3.539, 1.652, 1.605, t.cornice);
  wrap(3.66, top + 1.46, 0.33, -0.28, t.cornice);
  wrap(top + 1.46, top + 1.68, 0.51, -0.33, t.lintel);
  wrap(top + 1.68, top + 1.84, 0.61, -0.35, t.precast);
  wrap(top + 1.84, top + 1.93, 0.66, -0.4, t.slate);
  const back = left.point(l, -6.26);
  mass.block([left.point(l), b, right.point(6.26), back],
    { base: top, top: top + 1.55, tone: t.cornice, roof: t.roofs[1], edges: false });
  roofReturn(face(mass, right.point(6.26), back), top);
  roofReturn(face(mass, back, left.point(l)), top);
  for (let i = 1; i < 8; i++) {
    const u = l + i * 6.26 / 8;
    left.band(u - 0.018, u + 0.018, top + 1.55, top + 1.592, -0.24, t.slate, -6.08);
  }

  for (const f of [left, right]) {
    const { band, panel } = f, x = f === left ? l + 3.13 : 3.13;
    cornerLights(mass, glass, f, x);
    band(x - 1.34, x + 1.34, 0, 0.078, 0.26, t.precast);
    panel(x - 1.34, x + 1.34, 0.09, 0.31, t.bronze, 0.142);
    for (const u of [x - 1.34, x, x + 1.34]) band(u - 0.052, u + 0.052, 0.07, 2.86, 0.161, t.bronze);
    for (const s of [-1, 1]) {
      const u = x + s * 2.87;
      band(u - 0.23, u + 0.23, 0, 3.14, 0.205, t.precast);
      band(u - 0.24, u + 0.24, 0, 0.51, 0.245, t.cornice);
      band(u - 0.102, u + 0.102, 1.6, 2.48, 0.279, t.bronze);
      panel(u - 0.077, u + 0.077, 1.69, 2.39, t.shop, 0.288, t.lintel);
      const lamp = x + s * 1.31;
      band(lamp - 0.19, lamp + 0.19, 3.09, 3.14, 1.26, t.bronze, 0.86);
      band(lamp - 0.15, lamp + 0.15, 3.071, 3.09, 1.22, t.shop, 0.9);
      band(u - 0.057, u + 0.057, 3.054, 3.14, 1.54, t.bronze, 0.19);
      const tie = d => f.rect(u - 0.028, u + 0.028, d, d - 0.065);
      mass.loft(tie(1.508), tie(0.491), 3.655, 4.29, t.bronze);
      band(u - 0.083, u + 0.083, 4.21, 4.352, 0.562, t.bronze, 0.43);
    }

    // Bronze divisions and a lower spandrel frame the two tiers of
    // glazing. Fluted piers rise through the recessed head panel.
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.195;
      band(u - 0.058, u + 0.058, 4.39, 9.68, 0.508, t.bronze, 0.33);
    }
    for (const y of [5.31, 7.82, 8.95]) band(x - 2.4, x + 2.4, y, y + 0.071, 0.483, t.bronze, 0.34);
    for (const s of [-1, 1]) {
      const u = x + s * 2.77;
      band(u - 0.244, u + 0.244, 3.66, top + 1.46, 0.46, t.precast);
      for (const dx of [-0.134, 0, 0.134]) band(u + dx - 0.04, u + dx + 0.04, 4.19, top + 1.14, 0.528, t.lintel);
      for (const y of [3.89, top + 1.13]) band(u - 0.29, u + 0.29, y, y + 0.21, 0.57, t.lintel);
    }
    band(x - 2.5, x + 2.5, 9.61, 9.82, 0.55, t.precast);
    panel(x - 2.4, x + 2.4, 10.03, 11.34, t.stone, 0.342);
    panel(x - 2.29, x + 2.29, 10.14, 11.23, t.precast, 0.359);
    for (let i = -5; i <= 5; i++) {
      const u = x + i * 0.389, r = 0.43 - Math.abs(i) * 0.058;
      band(u - 0.066, u + 0.066, 10.68 - r, 10.68 + r, 0.442, t.lintel, 0.33);
    }
  }
}

// Turn the recessed metal stall risers and the short outriggers
// beneath the window shades onto the Fenchurch side.
export function displayFrame(f, x, width, panes, sill, inset = f) {
  const { band, panel } = f;
  const l = x - width / 2, r = x + width / 2;
  const pitch = width / panes;
  for (let i = 0; i < panes; i++) {
    const a = l + pitch * i, b = a + pitch;
    panel(a + 0.029, b - 0.029, 0.088, sill - 0.139, t.bronze, 0.118);
    panel(a + 0.11, b - 0.11, 0.171, sill - 0.224, t.slate, 0.136);
    if (i) inset.band(a - 0.045, a + 0.045, sill, 3.297, 0.139, t.slate);
  }
  for (const u of [l + 0.109, r - 0.109]) {
    inset.band(u - 0.036, u + 0.036, sill, 3.341, 0.129, t.slate);
    band(u - 0.061, u + 0.061, 3.571, 3.693, 0.512, t.bronze);
  }
  band(l, r, 3.319, 3.418, 0.174, t.slate);
}

// Use the same rail height and inset glazing on all four elevations.
// Each fixed pane has two narrow transom lights above it.
export function marinerLight(glass, f, x, width, sill, head, panes, seed) {
  const a = x - width / 2, b = x + width / 2;
  const rail = sill + (head - sill) * 0.66;
  lights(glass, f, a, b, sill, head, panes, t.slate, seed);
  f.band(a, b, rail, rail + 0.09, 0.128, t.slate);
  for (let k = 0; k < panes; k++) {
    const u = a + (k + 0.5) * width / panes;
    f.panel(u - 0.022, u + 0.022, rail + 0.09, head, t.slate, 0.124);
  }
}

// Carry the same brick relief and divided transoms onto the two
// front walls. The narrower bays here follow the surviving end piers.
export function marinerFront(glass, f, x, pitch, top, seed) {
  const { band, panel } = f;
  const width = pitch - 0.37, a = x - width / 2, b = x + width / 2;
  displayFrame(f, x, width, 2, 0.69);
  marinerSpandrel(f, x, pitch);
  band(a - 0.18, b + 0.18, 4.02, 4.13, 0.807, t.precast);
  band(a - 0.18, b + 0.18, 3.632, 3.68, 0.794, t.patina, 0.708);
  const l = x - pitch / 2, r = l + pitch;
  // Hold the glazing on the original shop line. Bring the two
  // halves of each pier out around it, with a bronze rebate at the
  // glass and a deeper, two-piece sill below the upper pair.
  // The diagonal walk cuts close to the Fenchurch end. Step that
  // pier back below the shade and shorten the last sill stone.
  const corner = Math.abs(r - f.length) < 0.01;
  for (const u of [l + 0.092, r - 0.092]) {
    const narrow = corner && u > x;
    if (narrow) {
      band(u - 0.092, u + 0.092, 0.55, 3.68, 0.084, t.masonry[0]);
      band(u - 0.062, u + 0.062, 0.55, 3.68, 0.117, t.masonry[2], 0.084);
    }
    const start = narrow ? 3.68 : 0.55;
    band(u - 0.092, u + 0.092, start, top - 0.69, 0.29, t.masonry[0]);
    band(u - 0.062, u + 0.062, start, top - 1.04, 0.353, t.masonry[2], 0.29);
    band(u - 0.092, u + 0.092, 0, 0.55, narrow ? 0.136 : 0.382, t.precast);
    band(u - 0.092, u + 0.092, top - 1.04, top - 0.64, 0.398, t.cornice);
  }
  for (const [sill, head] of [[0.69, 3.32], [5.12, 7.18]]) {
    for (const u of [a + 0.036, b - 0.036]) {
      const depth = corner && sill < 1 && u > x ? 0.164 : 0.223;
      band(u - 0.036, u + 0.036, sill, head, depth, t.bronze, 0.049);
    }
    for (const [start, end] of [[a, x - 0.008], [x + 0.008, b]]) {
      const depth = corner && sill < 1 && start > x ? 0.193 : 0.378;
      band(start, end, sill - 0.146, sill - 0.041, depth, t.lintel);
      band(start, end, sill - 0.041, sill, depth - 0.045, t.precast);
    }
    band(a, b, head - 0.046, head, 0.266, t.bronze, 0.049);
  }
  band(a, b, 3.42, 3.632, 0.29, t.masonry[0]);
  for (const u of [a + 0.109, b - 0.109]) {
    band(u - 0.061, u + 0.061, 3.44, 3.571, 0.396, t.cornice, 0.29);
  }
  marinerLight(glass, f, x, width, 0.69, 3.32, 2, seed);
  marinerLight(glass, f, x, width, 5.12, 7.18, 2, seed);
  band(x - 0.055, x + 0.055, 5.12, 7.18, 0.146, t.slate);
  band(a, b, 7.18, 7.39, 0.32, t.lintel);
  band(a, b, 7.39, 7.45, 0.354, t.cornice);
  panel(l + 0.23, r - 0.23, 7.86, top - 1.19, t.masonry[2], 0.082);
  panel(l + 0.37, r - 0.37, 7.99, top - 1.34, t.masonry[0], 0.101);
  // Echo the fluted relief of the corner in the blind brick panels.
  // Centre the cast key on the mullion of each pair of upper lights.
  band(x - 0.151, x + 0.151, 7.23, 7.59, 0.402, t.precast);
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.23, rise = 0.328 - Math.abs(j) * 0.084;
    band(u - 0.064, u + 0.064, 8.426 - rise, 8.426 + rise, 0.172, t.masonry[2], 0.092);
  }
  for (let k = 0; k < 5; k++) {
    const u = l + (k + 0.5) * pitch / 5;
    band(u - 0.11, u + 0.11, top - 0.49, top - 0.23, 0.338, t.precast, 0.24);
  }
}
