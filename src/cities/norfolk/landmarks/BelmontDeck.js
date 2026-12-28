import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { lights } from './StreetFront.js';
import { deckGuard } from './WestApartments.js';

const floors = 4, bays = 5;

// The west opening faces the paved walk between the deck and the hall.
// Carry the paired entrance lights up the stair bay, with opaque panels
// at the landings. Hang the canopy clear of the walk without posts.
function stairBay(glass, f, x, top, pitch) {
  const { band, panel } = f;
  const dy = top / floors, half = 2.28;
  for (let k = 0; k < floors; k++) {
    const y = k * dy;
    lights(glass, f, x - half, x + half, y + (k ? 0.18 : 0.04), y + dy - 0.31, 4, t.bronze, k);
    for (const dx of [-half, -half / 2, 0, half / 2, half]) {
      band(x + dx - 0.047, x + dx + 0.047, y + 0.045, y + dy - 0.27, 0.137, t.bronze);
    }
    if (k) {
      band(x - half, x + half, y - 0.32, y + 0.18, 0.148, t.slate);
      band(x - half, x + half, y + 0.13, y + 0.21, 0.21, t.silver);
      panel(x - half, x + half, y + 1.62, y + 1.71, t.bronze, 0.144);
    }
  }
  doors(f, x, half / 2, t.bronze, 2.32);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.21);
    const pier = x + s * (pitch / 2 - 0.25);
    band(Math.min(pier, u), Math.max(pier, u), dy + 0.93, dy + 1.055, 0.193, t.cornice);
    band(u - 0.21, u + 0.21, 0, top + 0.47, 0.21, t.precast);
    band(u - 0.26, u + 0.26, 0, 0.49, 0.24, t.cornice);
    band(u - 0.094, u + 0.094, 1.61, 2.12, 0.29, t.bronze, 0.2);
    panel(u - 0.061, u + 0.061, 1.68, 2.05, t.shop, 0.301);
    const side = x + s * 1.71;
    panel(side - 0.53, side + 0.53, 0.05, 0.62, t.slate, 0.112);
    band(side - 0.55, side + 0.55, 0.59, 0.66, 0.161, t.silver);
    panel(side - 0.53, side + 0.53, 2.32, 2.405, t.bronze, 0.119);
  }
  band(x - 2.75, x + 2.75, 2.68, 2.88, 1.32, t.bronze);
  band(x - 2.81, x + 2.81, 2.88, 2.96, 1.38, t.silver);
  for (const dx of [-half, -half / 2, half / 2, half]) {
    band(x + dx - 0.032, x + dx + 0.032, 2.63, 2.68, 1.3, t.slate, 0.13);
  }
  for (const u of [x - 1.71, x, x + 1.71]) band(u - 0.31, u + 0.31, 2.646, 2.68, 1.11, t.lintel, 0.91);
  band(x - 2.76, x + 2.76, top - 0.32, top + 0.53, 0.37, t.precast, -0.27);
  band(x - 2.86, x + 2.86, top + 0.53, top + 0.64, 0.41, t.lintel, -0.31);
}

// A closed rolling grille on the service lane. Keep the guides and
// their protective shoes against the wall, inside the existing apron.
function driveGate({ band, panel }, l, r) {
  panel(l, r, 0.03, 2.76, t.tires, 0.066, t.recess);
  for (let j = 1; j < 24; j++) {
    const u = l + (r - l) * j / 24;
    panel(u - 0.017, u + 0.017, 0.14, 2.54, t.windows[1], 0.083);
  }
  for (let j = 1; j < 16; j++) {
    const y = 0.13 + j * 0.15;
    panel(l, r, y, y + 0.032, t.roofs[0], 0.098);
  }
  band(l, r, 0.035, 0.16, 0.136, t.slate);
  band(l, r, 2.51, 2.79, 0.23, t.bronze);
  band(l - 0.21, r + 0.21, 2.78, 3.09, 0.37, t.precast);
  for (const u of [l + 0.93, r - 0.93]) {
    band(u - 0.37, u + 0.37, 2.55, 2.76, 0.322, t.slate, 0.23);
    panel(u - 0.29, u + 0.29, 2.59, 2.71, t.lintel, 0.332);
  }
  for (const u of [l, r]) {
    band(u - 0.106, u + 0.106, 0.035, 2.78, 0.187, t.slate);
    band(u - 0.125, u + 0.125, 0.04, 1.08, 0.222, t.tires);
    for (const y of [0.73, 0.92]) panel(u - 0.12, u + 0.12, y, y + 0.074, t.shop, 0.231);
  }
}

export function belmontDeck(glass, f, top, west) {
  const { length: w, panel, band } = f;
  const pitch = w / bays, dy = top / floors;
  for (let i = 0; i < bays; i++) {
    const a = i * pitch, b = a + pitch, l = a + 0.38, r = b - 0.38;
    if (west && i === 1) {
      stairBay(glass, f, (a + b) / 2, top, pitch);
      continue;
    }
    for (let k = 0; k < floors; k++) {
      const y = k * dy;
      // The shop backs onto the first bays. The aisle reaches the
      // opposite end, next to the short return of the apartment wing.
      if (!west && i === bays - 1 && k === 0) {
        driveGate(f, l, r);
        continue;
      }
      panel(l, r, y + 1.04, y + 2.75, t.recess, 0.07, t.slate);
      deckGuard(f, l, r, y);
      band(l - 0.066, r + 0.066, y + 0.93, y + 1.055, 0.193, t.cornice);
      band(l - 0.12, r + 0.12, y + 2.75, y + 2.94, 0.24, t.precast);
      if (k >= 2) {
        panel(l + 0.18, r - 0.18, y + 0.14, y + 0.76, t.cornice, 0.047);
        panel(l + 0.28, r - 0.28, y + 0.22, y + 0.69, t.precast, 0.06);
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const x = i * pitch, a = Math.max(0, x - 0.27), b = Math.min(w, x + 0.27);
    band(a, b, 0, top - 0.18, 0.216, t.precast);
    band(a, b, 0.04, 0.54, 0.24, t.cornice);
    for (let k = 1; k <= floors; k++) {
      const y = k * dy;
      band(a, b, y - 0.48, y - 0.18, 0.285, t.lintel);
    }
  }
}
