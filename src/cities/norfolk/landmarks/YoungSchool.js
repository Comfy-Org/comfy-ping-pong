import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, shopWindows } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, cornice, slate, roofs, windows, silver, bronze, precast, patina } = FRONTAGE;
const parapet = 5.1;

// Measured from the east corner of the brick hall, shared with the
// landing and the lowered section of the school drive.
export const schoolEntry = { center: 5.55, width: 8.4, depth: 3.49, sideDoor: 1.35 };

// Keep the side doors and their paved approaches on the same bay grid.
export function schoolBays(w) {
  const n = Math.max(1, Math.round(w / 7.6));
  const pitch = (w - 1.2) / n;
  return { n, pitch, center: j => 0.6 + pitch * (j + 0.5) };
}

export function centerBays(w) {
  return Math.max(1, Math.round(w / 5.64));
}

// Two higher halls anchor opposite ends of the one-storey classroom wings.
// Measure their setbacks from the long walls so they follow the campus grid.
function hall(mass, bricks, glass, decks, loop, height, base = parapet, entryHall = false) {
  mass.block(loop, { base, top: height, tone: masonry[0], roof: roofs[0] });
  roofSheets(decks, loop, height + 0.026, 0);
  around(mass, loop, (f, i) => {
    const { band, point, length: w } = f;
    // One uninterrupted field of running bond down to the lawn.
    const streetWall = entryHall && i === 0;
    brickFace(bricks, point(0), point(w), height, masonry[0], streetWall ? 0 : base);
    if (!streetWall && (i % 2 === 0 || height - base > 4)) {
      const bays = Math.floor(w / 4);
      for (let j = 0; j < bays; j++) {
        const a = j * w / bays, b = (j + 1) * w / bays;
        lights(glass, f, a + 0.38, b - 0.38, height - 2.21, height - 0.71, 3, slate, j);
        band(a + 0.23, b - 0.23, height - 2.34, height - 2.21, 0.19, lintel);
        if (j) band(a - 0.16, a + 0.16, base, height - 0.39, 0.17, masonry[2]);
      }
    }
    if (entryHall) {
      band(0, w, height - 0.16, height - 0.1, 0.073, slate);
      band(-0.105, w + 0.105, height - 0.1, height + 0.08, 0.105, bronze, -0.26);
    } else {
      band(0, w, height - 0.38, height - 0.21, 0.23, slate);
      band(-0.26, w + 0.26, height - 0.21, height + 0.08, 0.29, lintel, -0.39);
    }
  });
}

// The school doors occupy only one end of the hall. Recess the bank
// of transoms behind a folded metal fascia and a panelled soffit.
function schoolDoors(glass, { band, point, panel }) {
  const { center: x, width, depth } = schoolEntry;
  const l = x - width / 2, r = x + width / 2;
  const pitch = 1.12;
  band(x - 3 * pitch, x + 3 * pitch, 0.03, 3.26, 0.105, bronze);
  const pane = (a, b, y, top) => glass.panel(point(a + 0.042), point(b - 0.042),
    y, top, FRONTAGE.recess, 0.126, windows[1]);
  for (let j = -3; j < 3; j++) {
    const a = x + pitch * j, b = a + pitch;
    const door = j === -1 || j === 0;
    pane(a, b, 2.48, 3.19);
    pane(a, b, 1.01, 2.35);
    pane(a, b, door ? 0.24 : 0.12, 0.88);
    band(a, b, 0.88, 1.01, 0.174, bronze, 0.105);
    if (door) {
      band(a + 0.022, b - 0.022, 0.053, 0.24, 0.155, slate, 0.1);
      const t = x + Math.sign(j + 0.5) * 0.17;
      for (const y of [0.9, 1.37]) band(t - 0.023, t + 0.023, y, y + 0.044, 0.234, silver, 0.124);
      band(t - 0.024, t + 0.024, 0.9, 1.414, 0.272, lintel, 0.223);
    }
  }
  for (let j = -3; j <= 3; j++) {
    const t = x + pitch * j;
    band(t - 0.041, t + 0.041, 0.035, 3.27, 0.187, bronze, 0.098);
  }
  band(x - 3 * pitch, x + 3 * pitch, 2.35, 2.48, 0.193, bronze, 0.104);
  band(x - 1.15, x + 1.15, 0, 0.048, 0.33, silver);
  band(l, r, 3.28, 3.58, depth, cornice);
  band(l - 0.045, r + 0.045, 3.44, 3.74, depth + 0.068, silver);
  band(l - 0.07, r + 0.07, 3.71, 3.78, depth + 0.095, lintel);
  for (let i = 0; i < 6; i++) {
    const a = l + i * width / 6;
    band(a + 0.018, a + width / 6 - 0.018, 3.249, 3.283, depth - 0.086, lintel, 0.13);
  }
  for (const t of [l + 0.35, r - 0.35]) {
    band(t - 0.062, t + 0.062, 0.08, 3.28, 0.22, bronze);
    panel(t - 0.044, t + 0.044, 0.09, 3.26, slate, 0.226);
  }
}

// Two tiers of dark metal windows turn the corner behind the tall
// brick face. The projecting sill shelters the single side door.
function schoolReturn(glass, f) {
  const { length: w, band, point, panel } = f;
  const x = schoolEntry.sideDoor, l = x - 0.56, r = x + 0.56;
  band(l, r, 0, 2.57, 0.095, slate);
  glass.panel(point(l + 0.14), point(l + 0.39), 1.06, 2.27, windows[0], 0.12, FRONTAGE.sky);
  band(l + 0.08, l + 0.12, 0.88, 1.25, 0.189, silver, 0.092);
  band(l, r, 0.016, 0.065, 0.245, cornice);
  lights(glass, f, r, w - 0.35, 0.74, 2.57, 4, bronze, 2);
  panel(r, w - 0.35, 1.48, 1.553, bronze, 0.099);
  band(r, w - 0.28, 0.66, 0.74, 0.164, silver);
  lights(glass, f, l, w - 0.35, 2.57, 3.44, 5, bronze, 1);
  band(0, w, 3.44, 3.6, 0.81, silver);
  lights(glass, f, l, w - 0.35, 3.6, 4.79, 5, bronze, 3);
  band(0, w, 4.79, parapet, 0.87, cornice);
}

// Set dark metal frames behind the concrete reveals. The transom and
// the smaller opening lights share their mullions with the tall panes.
function classroom(glass, f, x, width, seed) {
  const { band, panel } = f;
  const l = x - width / 2, r = x + width / 2;
  const count = Math.max(3, Math.round(width / 1.18));
  lights(glass, f, l, r, 0.94, 3.72, count, slate, seed);
  for (const t of [l, r]) band(t - 0.068, t + 0.068, 0.91, 3.74, 0.19, cornice);
  band(l - 0.13, r + 0.13, 0.78, 0.95, 0.27, lintel);
  panel(l, r, 2.89, 2.99, slate, 0.11);
  for (const j of [0, count - 1]) {
    const a = l + j * width / count;
    panel(a, a + width / count, 1.57, 1.66, slate, 0.11);
  }
}

// Glazed double doors under a cantilevered roof. Leave the space
// between the end piers open along the full depth of the canopy.
function entrance(glass, f, x, width, depth) {
  const { band } = f;
  const half = width / 2;
  shopWindows(f, x, 4.24, true);
  for (const s of [-1, 1]) {
    const a = x + s * 2.19, b = x + s * half;
    lights(glass, f, Math.min(a, b), Math.max(a, b), 0.41, 3.81, 4, slate, s + 1);
    const t = b + s * 0.23;
    band(t - 0.23, t + 0.23, 0, 4.42, 0.21, precast);
    band(Math.min(a, b), Math.max(a, b), 2.73, 2.85, 0.13, silver);
  }
  const cap = half + 0.64;
  band(x - cap, x + cap, 3.85, 4.06, depth, slate);
  band(x - cap, x + cap, 4.06, 4.42, depth, lintel);
  band(x - cap, x + cap, 4.42, 4.53, depth, patina);
}

export function youngSchool(mass, bricks, glass, decks, { ring }) {
  brickBlock(mass, bricks, ring, parapet, masonry[2], 30);
  roofSheets(decks, ring, parapet + 0.025, 6);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i === 30) return schoolDoors(glass, f);
    if (i === 32) return schoolReturn(glass, f);
    band(0, w, 0, 0.42, 0.08, cornice);
    band(0, w, parapet - 0.21, parapet + 0.05, 0.22, lintel, -0.35);
    if (w < 1) return;
    band(0, w, parapet - 0.48, parapet - 0.31, 0.12, bronze);
    if (w < 6 || i === 8 || i === 24) return;
    const { n, pitch, center } = schoolBays(w);
    band(0.34, w - 0.34, 3.76, 3.98, 0.58, cornice);
    for (let j = 0; j < n; j++) {
      const x = center(j);
      if ((i === 37 || i === 6 || i === 34) && j === n - 1) {
        shopWindows(f, x, pitch - 1.4, true);
        band(x - pitch / 2, x + pitch / 2, 3.46, 3.76, 2.25, slate);
      } else {
        classroom(glass, f, x, pitch - 1.12, i + j);
      }
      if (j) {
        const t = 0.6 + pitch * j;
        band(t - 0.24, t + 0.24, 0.42, 3.76, 0.2, masonry[0]);
      }
    }
  });

  const wing = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const north = wing(8), entry = wing(30);
  hall(mass, bricks, glass, decks, north.rect(0.7, north.length - 0.7, -0.6, -21), 9.46);
  hall(mass, bricks, glass, decks, entry.rect(0, entry.length, 0, -16), 7.04, parapet, true);

  // Low banks of roof lights parallel the classroom runs. Keep the
  // equipment screens on the deeper portion of each wing.
  for (const i of [6, 16, 34, 37]) {
    const { rect, length: w } = wing(i);
    for (let x = 3; x < w - 16; x += 7) {
      mass.block(rect(x, x + 4.7, -5, -8), { base: parapet, top: parapet + 0.47, tone: slate });
      mass.loft(rect(x, x + 4.7, -5, -8), rect(x + 0.48, x + 4.22, -6.3, -6.7),
        parapet + 0.47, parapet + 1.18, windows[3], { cap: true });
      for (const t of [0, 1.5, 3, 4.5]) {
        mass.loft(rect(x + t, x + t + 0.16, -4.98, -8.02),
          rect(x + 0.47 + t * 0.8, x + 0.63 + t * 0.8, -6.28, -6.72),
          parapet + 0.47, parapet + 1.21, silver, { cap: true });
      }
    }
    const plant = rect(w - 12, w - 4, -5, -9.5);
    mass.block(plant, { base: parapet, top: parapet + 1.74, tone: windows[2], roof: roofs[1] });
    around(mass, plant, ({ length, band }) =>
      band(0, length, parapet + 1.53, parapet + 1.85, 0.16, cornice, -0.18));
  }
}

// Young Terrace Community Center. The original stepped massing follows
// the two long sides of the courtyard. Use its short return as the axis
// of both halls so the clerestories align with the brick wings below.
export function communityCenter(mass, bricks, glass, decks, { ring }) {
  const base = 4.76;
  brickBlock(mass, bricks, ring, base, FRONTAGE.brick[2]);
  roofSheets(decks, ring, base + 0.025, 16);
  around(mass, ring, (f, i) => {
    const { band, length: w } = f;
    if (w < 0.5) return;
    band(0, w, 0, 0.42, 0.08, cornice);
    band(0, w, base - 0.33, base, 0.17, lintel, -0.29);
    band(0, w, base, base + 0.13, 0.2, patina, -0.34);
    if (w < 5) return;
    const front = i === 16;
    const n = front ? 5 : centerBays(w), pitch = w / n;
    if (front) entrance(glass, f, pitch, 9.9, 3.78);
    for (let j = front ? 2 : 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (i === 14 && j === 1) {
        shopWindows(f, x, pitch - 0.81, true);
        band(x - pitch / 2, x + pitch / 2, 3.57, 3.84, 1.92, patina);
      } else {
        classroom(glass, f, x, pitch - 1.11, i + j);
        band(x - pitch / 2, x + pitch / 2, 3.72, 3.95, 0.27, precast);
      }
    }
  });
  const { rect } = face(mass, ring[17], ring[18]);
  hall(mass, bricks, glass, decks, rect(1.6, 55.4, -0.5, -22.35), 10.16, base);
  hall(mass, bricks, glass, decks, rect(10.1, 41.3, -41.8, -59.6), 7.26, base);
}
