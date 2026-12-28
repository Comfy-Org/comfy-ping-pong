import { FRONTAGE as t } from '../materials.js';
import { lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';

// Open metal guards. Only the posts and rails need solid returns.
// Align the pickets between posts, even on the shorter court balconies.
function guard({ band, panel }, l, r, base, top, depth, bays, tone) {
  const span = (r - l) / bays, n = Math.ceil(span / 0.135);
  band(l, r, top - 0.068, top, depth + 0.04, tone, depth - 0.04);
  band(l, r, base + 0.065, base + 0.11, depth + 0.026, tone, depth - 0.026);
  for (let j = 0; j <= bays; j++) {
    const u = l + span * j;
    band(u - 0.028, u + 0.028, base, top - 0.05, depth + 0.031, tone, depth - 0.031);
    if (j === bays) break;
    for (let k = 1; k < n; k++) {
      const x = u + span * k / n;
      panel(x - 0.014, x + 0.014, base + 0.11, top - 0.068, tone, depth + 0.014);
    }
  }
}

// Virginia Housing annual report, p. 43, and the NEON district's
// exterior views. Keep the dark podium continuous under the pale
// balcony frames. No setback or projection at the foot of a door.
function balconyStack(glass, f, a, b, y, seed) {
  const { band, panel } = f;
  const x = (a + b) / 2, l = a + 0.17, r = b - 0.17;
  panel(a, b, y, y + 3.82, t.precast, 0.054);
  const offset = seed % 2 ? 0.12 : -0.12;
  const left = a + 0.79 + offset, right = b - 0.79 + offset;
  lights(glass, f, left, right, y + 0.13, y + 2.98, 3, t.tires, seed);
  band(left - 0.07, right + 0.07, y + 2.94, y + 3.08, 0.166, t.tires);
  for (let i = 0; i <= 3; i++) {
    const u = left + (right - left) * i / 3;
    panel(u - 0.047, u + 0.047, y + 0.14, y + 2.96, t.tires, 0.095);
  }
  panel(left, right, y + 2.36, y + 2.44, t.tires, 0.102);
  // Pale soffits with a thin dark fascia and a recessed light.
  band(l, r, y - 0.05, y + 0.14, 1.32, t.lintel);
  band(l, r, y - 0.065, y + 0.16, 1.35, t.tires, 1.29);
  band(x - 0.099, x + 0.099, y - 0.084, y - 0.049, 0.78, t.shop, 0.58);
  guard(f, l, r, y + 0.14, y + 1.23, 1.25, 3, t.tires);
}

// Mitre both canopies around the actual corner. The planes meet
// along the bisector of the two wall normals, even on the acute turn.
export function fusionCorner(mass, olney, side, top) {
  const w = olney.length, origin = olney.point(w);
  const a = olney.point(w, 1), b = side.point(0, 1);
  const bisector = a.map((v, i) => v + b[i] - 2 * origin[i]);
  const scale = 2 / (bisector[0] ** 2 + bisector[1] ** 2);
  const ledge = (base, high, depth, tone) => {
    const tip = origin.map((v, i) => v + depth * scale * bisector[i]);
    const l = w - w / 10, r = side.length * 2 / 9;
    const ring = [olney.point(l, depth), tip, side.point(r, depth), side.point(r), origin, olney.point(l)];
    mass.block(ring, { base, top: high, tone, edges: false, soffit: true });
  };
  const dy = top / 4;
  ledge(dy - 0.39, dy - 0.16, 1.21, t.tires);
  ledge(dy - 0.16, dy - 0.08, 1.24, t.silver);
  ledge(2 * dy - 0.41, 2 * dy + 0.07, 1.74, t.slate);
  ledge(2 * dy + 0.07, 2 * dy + 0.19, 1.79, t.silver);
  ledge(top - 0.26, top + 0.17, 0.74, t.lintel);
  ledge(top + 0.17, top + 0.26, 0.78, t.slate);
}

// The white frame at the intersection turns over a taller glass bay.
// Two continuous dark bands join the glazing across the corner.
function corner(glass, f, a, b, floor, seed, pier) {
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
  // Tall pale blades flank the upper corner. Below the projecting
  // brow only the shallow wall trim comes down to the pavement.
  if (pier) {
    const u = pier < 0 ? a : b - 1.16;
    band(u, u + 1.16, 0.06, floor * 2 - 0.41, 0.22, t.slate);
    band(u, u + 1.16, floor * 2 + 0.19, floor * 4 - 0.26, 0.54, t.lintel);
    panel(u, u + 1.16, floor * 3, floor * 3 + 0.035, t.cornice, 0.548);
  }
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
  const start = edge === 6 ? 2 * pitch : 0, end = edge === 5 ? w - 2 * pitch : w;
  band(start, end, top - 0.26, top + 0.17, 0.72, t.lintel, -0.27);
  band(start, end, top + 0.17, top + 0.26, 0.76, t.slate, -0.31);
  for (let j = 0; j < n; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    if ((edge === 5 && j >= n - 2) || (edge === 6 && j < 2)) {
      corner(glass, f, a, b, dy, j, j === n - 2 ? -1 : j === 1 ? 1 : 0);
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
      band(l, r, 2.62, 2.71, 0.135, t.silver);
      for (const s of [-1, 1]) {
        const u = x + s * (r - l) * 0.375;
        const half = (r - l) / 8;
        panel(u - half, u + half, 0.06, 0.32, t.slate, 0.103);
        band(u - half, u + half, 0.94, 1.01, 0.124, t.silver);
      }
      band(l - 0.35, r + 0.35, 3.02, 3.27, 2.29, t.tires);
      band(l - 0.37, r + 0.37, 3.27, 3.35, 2.32, t.silver);
      for (const u of [l + 0.18, r - 0.18]) {
        band(u - 0.18, u + 0.18, 0.04, 3.02, 0.23, t.slate);
        band(u - 0.077, u + 0.077, 1.51, 2.23, 0.275, t.shop, 0.22);
      }
      for (let k = -4; k <= 4; k++) {
        const u = x + k * 0.49;
        band(u - 0.21, u + 0.21, 2.97, 3.02, 2.15, t.stone, 0.23);
      }
      for (const u of [x - 0.78, x + 0.78]) {
        band(u - 0.087, u + 0.087, 2.94, 2.98, 1.39, t.shop, 1.21);
      }
    } else {
      band(l, r, 0.37, 0.54, 0.21, t.slate);
      panel(l, r, 2.54, 2.64, t.tires, 0.117);
    }
    if (porch) {
      band(a, a + 0.15, dy, top, 1.31, t.lintel);
      // The paired white frames step down on alternate stacks.
      const base = dy * (j % 5 === 2 ? 1 : 3);
      band(a, b, base - 0.24, base + 0.02, 1.43, t.lintel, 1.31);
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
          panel(u - 0.52, u + 0.52, y + 1.05, y + 1.12, t.tires, 0.097);
          panel(u - 0.081, u + 0.081, y + 3.45, y + 3.56, t.slate, 0.077);
          band(u - 0.61, u + 0.61, y + 0.45, y + 0.57, 0.19, t.slate);
        }
      }
    }
  }
}

// The return rails meet the back rail one handrail depth from the
// wall. The slab and bronze fascia continue behind the corner posts.
function courtDeck(f, a, b, y, left, right, bays) {
  f.band(a, b, y - 0.19, y + 0.17, 0.51, t.stone);
  f.band(a, b, y - 0.18, y - 0.09, 0.545, t.bronze, 0.49);
  guard(f, left, right, y + 0.17, y + 1.13, 0.45, bays, t.bronze);
}

// At Duke Grace, the entrance lies in the right-hand bay of the
// recessed court. Frame the existing balcony glazing from slab to slab.
export function dukeCourt(glass, f, top) {
  const { length: w, band, panel } = f, x = w * 0.75, dy = top / 5;
  const l = w / 2 + 0.32, r = w - 0.32;
  panel(0, w, 0.05, dy - 0.19, t.stone, 0.029);
  lights(glass, f, 0.42, l - 0.85, 0.44, dy - 0.53, 3, t.bronze);
  band(0.32, l - 0.75, 0.32, 0.44, 0.21, t.precast);
  panel(0.42, l - 0.85, 2.49, 2.57, t.bronze, 0.103);
  // Glaze each sidelight separately so no mullion crosses a door leaf.
  lights(glass, f, l, x - 0.9, 0.11, 2.84, 1, t.bronze);
  lights(glass, f, x - 0.9, x + 0.9, 0.07, 2.84, 2, t.bronze);
  lights(glass, f, x + 0.9, r, 0.11, 2.84, 1, t.bronze);
  doors(f, x, 0.9, t.bronze, 2.36);
  band(l, r, 2.36, 2.45, 0.136, t.bronze);
  band(l, r, 2.8, 2.91, 0.23, t.bronze);
  band(l - 0.32, w, 2.91, 3.11, 1.75, t.bronze);
  band(l - 0.32, w, 3.11, 3.21, 1.79, t.silver);
  for (const u of [x - 0.83, x + 0.83]) {
    band(u - 0.11, u + 0.11, 2.87, 2.92, 1.17, t.shop, 0.95);
  }
  for (const u of [l - 0.14, r + 0.14]) {
    band(u - 0.14, u + 0.14, 0.02, 2.91, 0.247, t.stone);
    band(u - 0.083, u + 0.083, 1.72, 2.18, 0.312, t.bronze);
    panel(u - 0.059, u + 0.059, 1.76, 2.13, t.shop, 0.32);
  }
  band(0, w, top - 0.09, top + 0.09, 0.43, t.precast, -0.18);
  band(0, w, top + 0.09, top + 0.16, 0.47, t.slate, -0.19);
  for (let i = 1; i < 5; i++) {
    const y = i * dy;
    for (const a of [0, w / 2]) {
      const b = a + w / 2;
      lights(glass, f, a + 0.12, b - 0.12, y + 0.17, y + dy - 0.46, 3, t.bronze, i);
      panel(a + 0.12, b - 0.12, y + 2.49, y + 2.57, t.bronze, 0.09);
    }
    courtDeck(f, 0, w, y, 0.45, w - 0.45, 6);
  }
}

// The stone cheeks of the notch turn in front of the bronze balcony
// rails. Stop the return at the outer blade, short of the public walk.
export function dukeReturn(glass, f, edge, top) {
  const { length: w, band, panel } = f;
  const dy = top / 5, left = edge === 3;
  const a = left ? w - 4.96 : 0, b = left ? w : 4.96;
  const l = left ? 0 : b, r = left ? a : w;
  const bays = left ? 1 : 2, pitch = (r - l) / bays;
  band(l, r, 0.05, top + 0.04, 0.21, t.stone);
  band(0, w, top - 0.09, top + 0.09, 0.43, t.precast, -0.18);
  band(0, w, top + 0.09, top + 0.16, 0.47, t.slate, -0.19);
  for (let j = 0; j < 5; j++) {
    const y = dy * j;
    lights(glass, f, a, b, y + 0.26, y + dy - 0.46, 4, t.bronze, j);
    panel(a, b, y + 2.49, y + 2.57, t.bronze, 0.09);
    if (!left) {
      for (let k = 0; k < bays; k++) {
        const x = l + (k + 0.5) * pitch;
        panel(x - 0.82, x + 0.82, y + 0.42, y + dy - 0.48, t.bronze, 0.223);
        panel(x - 0.73, x + 0.73, y + 0.51, y + dy - 0.57, t.windows[2], 0.235, t.sky);
        panel(x - 0.73, x + 0.73, y + 2.53, y + 2.61, t.bronze, 0.245);
        band(x - 0.87, x + 0.87, y + 0.32, y + 0.43, 0.29, t.precast);
      }
    }
    if (!j) continue;
    panel(l, r, y, y + 0.034, t.cornice, 0.222);
    courtDeck(f, a, b, y, left ? a : a + 0.45, left ? b - 0.45 : b, 4);
  }
}
