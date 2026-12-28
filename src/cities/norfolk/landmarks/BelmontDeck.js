import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, lights } from './StreetFront.js';
import { deckGuard } from './WestApartments.js';

const floors = 4, bays = 5, depth = 2.36, sill = 1.04, head = 2.75;
const reveal = 0.21;

function openings(w, west) {
  const pitch = w / bays;
  return Array.from({ length: bays }, (_, i) => ({
    l: i * pitch + 0.38, r: (i + 1) * pitch - 0.38,
    stair: west && i === 1, gate: !west && i === bays - 1,
  }));
}

// Cut only the free ends of the deck. Keep the original corners, the
// glazed stair and both party walls flush with the apartment wings.
// Stop the brick skin at the openings but keep its courses continuous.
export function deckOutline(ring, bricks, base, foot) {
  const outline = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    outline.push(a);
    if (i !== 1 && i !== 4) return brickFace(bricks, a, b, base, foot);
    const { point, length } = edgeFrame(a, b);
    const brick = (l, r, bottom, top) =>
      brickFace(bricks, point(l), point(r), top, foot, bottom, { offset: l, rise: bottom });
    let start = 0;
    for (const { l, r, stair, gate } of openings(length, i === 4)) {
      if (stair) continue;
      outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
      brick(start, l, 0, base);
      if (!gate) brick(l, r, 0, sill);
      brick(l, r, head, base);
      start = r;
    }
    brick(start, length, 0, base);
  });
  return outline;
}

// Recess the shadow plane behind the actual slab edges. The double
// tees run in from the walk, with a strip light between their stems.
function deckOpening(f, l, r, y) {
  const { band, panel } = f;
  const x = (l + r) / 2, span = r - l;
  panel(l, r, y + sill, y + head, t.recess, 0.016 - depth, t.tires);
  band(l, r, y + head - 0.31, y + head, -depth + 0.32, t.slate, -depth);
  // Turn the shaded pier liners back into the jambs. Their outer
  // edges stop behind the exposed concrete at the mouth of each bay.
  for (const u of [l + 0.056, r - 0.056]) {
    band(u - 0.056, u + 0.056, y + sill, y + head, -reveal, t.recess, -depth);
  }
  for (const u of [x - span / 4, x + span / 4]) {
    band(u - 0.097, u + 0.097, y + head - 0.35, y + head, -0.12, t.roofs[1], -depth);
  }
  band(x - 0.78, x + 0.78, y + 2.57, y + head, -1.31, t.slate, -1.49);
  band(x - 0.71, x + 0.71, y + 2.53, y + 2.58, -1.327, t.lintel, -1.473);
  deckGuard(f, l, r, y);
}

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
  for (const { l, r, stair, gate } of openings(w, west)) {
    if (stair) {
      stairBay(glass, f, (l + r) / 2, top, pitch);
      continue;
    }
    // Bridge each notch from the head below to the next sill.
    const spandrel = (bottom, cap) => {
      band(l, r, bottom, cap, -reveal, t.slate, -depth);
      band(l, r, bottom, cap, 0, t.precast, -reveal);
    };
    for (let k = 0; k < floors; k++) {
      const y = k * dy;
      // The shop backs onto the first bays. The aisle reaches the
      // opposite end, next to the short return of the apartment wing.
      if (gate && k === 0) {
        band(l, r, 0, head, 0, t.slate, -depth);
        driveGate(f, l, r);
        continue;
      }
      spandrel(k ? y - dy + head : 0, y + sill);
      deckOpening(f, l, r, y);
      band(l - 0.066, r + 0.066, y + 0.93, y + 1.055, 0.193, t.cornice);
      band(l - 0.12, r + 0.12, y + head, y + 2.94, 0.24, t.precast);
      if (k >= 2) {
        panel(l + 0.18, r - 0.18, y + 0.14, y + 0.76, t.cornice, 0.047);
        panel(l + 0.28, r - 0.28, y + 0.22, y + 0.69, t.precast, 0.06);
      }
    }
    spandrel(top - dy + head, top);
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
