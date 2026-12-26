import { FRONTAGE as t } from '../materials.js';
import { balcony, lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';

// Virginia Housing annual report, p. 43, and the NEON district's
// exterior views. Keep the dark podium continuous under the pale
// balcony frames. No setback or projection at the foot of a door.
function balconyStack(glass, f, a, b, y, seed) {
  const { band, panel } = f;
  const x = (a + b) / 2;
  panel(a, b, y, y + 3.82, t.tires, 0.054, t.slate);
  lights(glass, f, a + 0.39, b - 0.39, y + 0.13, y + 3.16, 3, t.slate, seed);
  band(a + 0.28, b - 0.28, y + 3.15, y + 3.29, 0.166, t.tires);
  balcony(f, x, b - a - 0.32, y + 0.14, 1.18);
  band(a + 0.05, b - 0.05, y - 0.05, y + 0.06, 1.32, t.tires, 1.19);
  for (const side of [-1, 1]) {
    const u = x + side * ((b - a) / 2 - 0.16);
    for (let k = 1; k <= 6; k++) band(u - 0.022, u + 0.022, y + 0.14, y + 1.18,
      k * 0.17, t.slate, k * 0.17 - 0.042);
  }
}

// The white frame at the intersection turns over a taller glass bay.
// Two continuous dark bands join the glazing across the corner.
function corner(glass, f, a, b, floor, seed) {
  const { band, panel } = f;
  const l = a + 0.105, r = b - 0.105;
  panel(a, b, 0.18, floor * 4 - 0.15, t.tires, 0.047);
  for (let i = 0; i < 4; i++) {
    const y = floor * i, sill = y + (i ? 0.21 : 0.31);
    lights(glass, f, l, r, sill, y + floor - 0.36, 3, t.tires, seed + i);
    // Mullions and spandrels stand proud of the reflective batch.
    band(a, b, y + floor - 0.38, y + floor - 0.09, 0.28, t.tires);
    panel(l, r, sill + 0.74, sill + 0.84, t.slate, 0.115);
    for (let k = 0; k <= 3; k++) {
      const d = l + (r - l) * k / 3;
      band(d - 0.042, d + 0.042, sill, y + floor - 0.36, 0.147, t.slate);
    }
  }
  band(a, b, floor - 0.48, floor - 0.13, 1.83, t.tires);
  band(a, b, floor - 0.13, floor - 0.025, 1.86, t.silver);
  band(a, b, floor * 2 - 0.3, floor * 2 + 0.18, 1.01, t.slate);
}

// The public art programme has thirteen inset panels. These are original
// studies in intersecting coloured bands, with neither words nor logos.
function artPanel(mass, f, x, seed) {
  const { rect, band, panel } = f;
  const colors = t.studioPaint, tone = n => colors[(seed + n) % colors.length];
  const l = x - 1.55, r = x + 1.55;
  band(l - 0.15, r + 0.15, 0.08, 1.88, 0.456, t.precast);
  band(l - 0.19, r + 0.19, 1.88, 1.99, 0.49, t.lintel);
  panel(l, r, 0.24, 1.77, tone(0), 0.462);
  const cut = (a, b, depth) => rect(x + a, x + b, depth, depth - 0.006);
  const s = seed % 2 ? -1 : 1;
  if (seed % 3 === 1) {
    for (let i = 0; i < 4; i++) {
      roundel(mass, f, x + (i - 1.5) * 0.54, 1 + s * (i % 2 ? 0.16 : -0.16),
        0.53 - i * 0.05, 0.475 + i * 0.009, tone(i + 1), 10);
    }
    return;
  }
  if (seed % 3 === 2) {
    for (let j = 0; j < 5; j++) {
      const a = j * 0.61 - 1.22;
      const tip = cut(a - 0.01, a + 0.01, 0.478), base = cut(a - 0.3, a + 0.3, 0.478);
      mass.loft(j % 2 ? tip : base, j % 2 ? base : tip, 0.24, 1.77, tone(j + 1));
    }
    return;
  }
  for (let j = 0; j < 3; j++) {
    const a = -0.64 + j * 0.61, d = 0.47 + j * 0.008;
    const shift = (j === 1 ? -0.54 : 0.51) * s;
    const section = u => cut(a + u - 0.36, a + u + 0.36, d);
    mass.loft(section(-shift), section(shift), 0.24, 1.77, tone(j + 2));
  }
  const y = 0.58 + (seed % 4) * 0.25;
  panel(l + 0.22, r - 0.22, y, y + 0.097, t.lintel, 0.496);
}

// Only the three exposed street faces of the mapped Olney wing.
// The west building and the L2 court returns retain their own rhythms.
export function fusionFront(mass, glass, f, edge, top) {
  const { length: w, panel, band } = f;
  const n = edge === 5 ? 20 : edge === 6 ? 9 : 16;
  const pitch = w / n, dy = top / 4;
  band(0, w, 0, dy, 0.043, t.tires);
  band(0, w, dy, top, 0.042, t.lintel);
  band(0, w, top - 0.26, top + 0.17, 0.72, t.lintel, -0.27);
  band(0, w, top + 0.17, top + 0.26, 0.76, t.slate, -0.31);
  for (let j = 0; j < n; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    if ((edge === 5 && j >= n - 2) || (edge === 6 && j < 2)) {
      corner(glass, f, a, b, dy, j);
      continue;
    }
    const entry = edge === 7 && j === n / 2;
    const porch = j % 5 === 2 || j % 5 === 3;
    const mural = edge === 5 && j < 13;
    const l = a + 0.21, r = b - 0.21;
    lights(glass, f, l, r, entry ? 0.06 : mural ? 2.12 : 0.54, dy - 0.52, 4, t.tires, j);
    band(a, a + 0.19, 0.02, dy, 0.19, t.slate);
    band(a, b, dy - 0.22, dy, 0.46, t.slate);
    if (mural) artPanel(mass, f, x, j);
    else if (entry) {
      doors(f, x, (r - l) / 4, t.silver, 2.62);
      band(l - 0.35, r + 0.35, 3.02, 3.27, 2.29, t.tires);
      band(l - 0.37, r + 0.37, 3.27, 3.35, 2.32, t.silver);
    } else {
      band(l, r, 0.37, 0.54, 0.21, t.slate);
      panel(l, r, 2.54, 2.64, t.tires, 0.117);
    }
    if (porch) {
      band(a, a + 0.15, dy, top, 1.31, t.lintel);
      band(b - 0.15, b, dy, top, 1.31, t.lintel);
      band(a, b, top - 0.29, top + 0.17, 1.48, t.lintel);
      band(a, b, top + 0.17, top + 0.26, 1.51, t.slate);
    }
    for (let i = 1; i < 4; i++) {
      const y = i * dy;
      if (porch) balconyStack(glass, f, a, b, y, j + i);
      else {
        panel(a, b, y, y + 0.023, t.cornice, 0.052);
        for (const s of [-1, 1]) {
          const u = x + s * pitch * 0.224;
          panel(u - 0.59, u + 0.59, y + 0.51, y + 3.22, t.slate, 0.048);
          lights(glass, f, u - 0.51, u + 0.51, y + 0.57, y + 3.17, 1, t.tires, i + j);
          panel(u - 0.52, u + 0.52, y + 2.42, y + 2.5, t.tires, 0.097);
          band(u - 0.61, u + 0.61, y + 0.45, y + 0.57, 0.19, t.slate);
        }
      }
    }
  }
}

// At Duke Grace, the entrance lies in the right-hand bay of the
// recessed court. Frame the existing balcony glazing from slab to slab.
export function dukeCourt(f, top) {
  const { length: w, band, panel } = f, x = w * 0.75, dy = top / 5;
  band(x - 1.99, w, 2.91, 3.11, 1.75, t.bronze);
  band(x - 2.02, w, 3.11, 3.21, 1.79, t.silver);
  for (const u of [x - 1.77, w - 0.137]) {
    band(u - 0.126, u + 0.126, 0.02, 2.91, 0.247, t.stone);
    band(u - 0.083, u + 0.083, 1.72, 2.18, 0.312, t.bronze);
    panel(u - 0.059, u + 0.059, 1.76, 2.13, t.shop, 0.32);
  }
  for (let i = 1; i < 5; i++) {
    const y = i * dy;
    band(0, w, y - 0.18, y - 0.09, 0.583, t.bronze);
    for (let j = 0; j <= 6; j++) {
      const a = 0.13 + j * (w - 0.26) / 6;
      band(a - 0.037, a + 0.037, y + 0.22, y + 1.11, 0.512, t.bronze, 0.44);
    }
  }
}
