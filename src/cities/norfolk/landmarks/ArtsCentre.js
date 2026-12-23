import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, precast, exchangeStone, cornice, slate, recess, silver, windows,
  officeGlass, shop, sky, roofs, bronze } = FRONTAGE;

// Ashlar panels hung clear of a darker backing wall. The full-depth
// edges form the reveals at the ribbon windows and the tall entry slot.
function stone(formwork, f, l, r, bottom, top, depth, columns, rows = 1, back = 0) {
  const width = (r - l) / columns, height = (top - bottom) / rows;
  f.band(l, r, bottom, top, depth - 0.055, cornice, back);
  for (let j = 0; j < columns; j++) for (let i = 0; i < rows; i++) {
    const x = l + j * width, y = bottom + i * height;
    const a = x + 0.014, b = x + width - 0.014;
    f.band(a, b, y + 0.014, y + height - 0.014, depth, lintel, depth - 0.071);
    brickFace(formwork, f.point(a, depth), f.point(b, depth), y + height - 0.014,
      exchangeStone, y + 0.014, { scale: 1.8, offset: x, rise: y });
  }
}

// Recessed bronze frames, continuous vertical fins and a single
// reflection across each light. The tallest panes belong to the studio.
function screen(glass, f, l, r, base, head, cols, rows, projection = 0.14) {
  const dx = (r - l) / cols, dy = (head - base) / rows;
  f.panel(l, r, base, head, bronze, 0.028);
  for (let j = 0; j <= cols; j++) {
    const x = l + j * dx;
    f.band(x - 0.044, x + 0.044, base, head, projection, slate);
    f.panel(x - 0.026, x + 0.026, base, head, silver, projection + 0.008);
    if (j === cols) break;
    for (let i = 0; i < rows; i++) {
      const y = base + i * dy, k = i + j * 3;
      glass.panel(f.point(x + 0.046), f.point(x + dx - 0.046), y + 0.043, y + dy - 0.043,
        i ? officeGlass[k % 4] : windows[2], 0.055, k % 13 === 4 ? shop : sky);
    }
  }
  for (let i = 1; i < rows; i++) {
    const y = base + dy * i;
    f.band(l, r, y - 0.045, y + 0.045, 0.096, slate);
  }
}

// The office block wraps the south corner with narrow punched openings.
// Continue the two stone spandrels down the east service elevation.
function offices({ formwork, glass }, f, left, right, depth, cols) {
  const width = f.length;
  const clad = (a, b, y, h, rows) =>
    stone(formwork, f, a, b, y, h, depth, Math.max(1, Math.round((b - a) / 3.3)), rows);
  clad(0, left, 3.43, 14.72, 5);
  clad(right, width, 3.43, 14.72, 5);
  for (const [y, h, n] of [[3.43, 6.03, 1], [7.38, 10.31, 2], [11.66, 14.72, 2]]) {
    clad(left, right, y, h, n);
  }
  for (const y of [6.03, 10.31]) {
    screen(glass, f, left, right, y, y + 1.35, cols, 1);
    f.band(left, right, y, y + 0.082, depth + 0.036, roofs[1]);
    f.band(left, right, y + 1.25, y + 1.35, depth, bronze);
  }
}

// Dark folded-metal perimeter above the stone. The two flat roof wells
// sit at different heights, separated by the tall stair and lower lobby.
function attic(mass, decks, ring, top) {
  mass.block(ring, { base: 13.34, top: top - 0.44, tone: slate, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top - 0.427, 0, 0.78);
  around(mass, ring, ({ band, panel, length }) => {
    const n = Math.ceil(length / 1.68);
    band(0, length, top - 0.46, top, 0.028, slate, -0.19);
    for (let i = 0; i < n; i++) {
      panel(i * length / n + 0.016, (i + 1) * length / n - 0.016,
        13.41, top - 0.08, windows[2], 0.052, officeGlass[i % 2]);
    }
    band(-0.09, length + 0.09, top - 0.08, top + 0.05, 0.1, slate, -0.25);
  });
}

export function artsCentre(mass, { ring }, surfaces) {
  const { glass, formwork, decks } = surfaces;
  const bank = face(mass, ring[0], ring[1]);
  const { point, length: w, band } = bank;
  const north = face(mass, ring[1], ring[2]);
  const south = face(mass, ring[11], ring[0]);
  const stair = face(mass, ring[3], ring[4]);

  // Cut the two-storey lobby back into the footprint. Keep the lower
  // doors on the surveyed building line under the cantilever.
  mass.block(ring, { top: 3.43, tone: precast, edges: false });
  const shell = [ring[0], point(13.38), point(13.38, -1.88), point(20.86, -1.88),
    point(20.86), ...ring.slice(1)];
  mass.block(shell, { base: 3.43, top: 13.43, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, shell, 13.45, 0);
  around(mass, ring, f => f.band(0, f.length, 0, 0.45, 0.084, cornice));

  // The south corner is glass on both faces with projecting shelves
  // carried around the turn. Set the tall blank panels above the plinth.
  screen(glass, bank, 0, 4.47, 0.8, 3.43, 4, 2);
  screen(glass, bank, 0, 2.05, 3.43, 14.72, 2, 6);
  const s = south.length;
  screen(glass, south, s - 4.54, s, 0.8, 3.43, 4, 2);
  screen(glass, south, s - 2.04, s, 3.43, 14.72, 2, 6);
  for (let i = 0; i <= 6; i++) {
    const y = 3.43 + i * (14.72 - 3.43) / 6;
    band(-0.72, 2.05, y - 0.07, y + 0.065, 0.72, slate);
    south.band(s - 2.04, s, y - 0.07, y + 0.065, 0.72, slate);
  }
  stone(formwork, bank, 4.47, 13.38, 0.45, 3.43, 0.11, 2, 3);
  stone(formwork, bank, 2.05, 13.38, 3.43, 14.72, 1.12, 5);
  const returnWall = face(mass, ring[11], south.point(s - 2.04));
  offices(surfaces, returnWall, 6.2, returnWall.length - 1.68, 0.92, 4);
  stone(formwork, south, 0, s - 4.54, 0.45, 3.43, 0.11, 4, 3);

  const lobby = face(mass, point(13.38, -1.88), point(20.86, -1.88));
  screen(glass, lobby, 0, lobby.length, 3.43, 12.71, 5, 3, 0.24);
  stone(formwork, bank, 13.38, 15.04, 3.43, 14.72, 0.68, 1, 3, -1.88);
  stone(formwork, bank, 15.04, 20.86, 12.71, 14.72, 0.68, 2, 1, -1.88);
  stone(formwork, bank, 15.04, 20.86, 3.43, 4.95, 0.68, 2, 1, -1.88);
  screen(glass, bank, 13.41, 20.84, 0.06, 3.43, 6, 1);
  band(15.92, 18.33, 0.06, 0.32, 0.15, bronze);
  band(13.4, 20.86, 2.56, 2.68, 0.16, slate);
  band(13.38, 20.86, 3.27, 3.42, 2.41, slate);
  band(13.32, 20.9, 3.42, 3.53, 2.48, silver);
  for (const x of [17.02, 17.24]) band(x - 0.025, x + 0.025, 0.89, 1.62, 0.18, silver);

  // Stair blade, then a deep stone picture frame around the hall.
  stone(formwork, bank, 20.86, 23.18, 0.45, 3.43, 0.13, 1, 2);
  stone(formwork, bank, 20.86, 23.18, 3.43, 17.86, 1.28, 1, 3, -4.35);
  band(20.76, 23.28, 17.86, 18.02, 1.38, slate, -4.45);
  bank.panel(21.47, 21.63, 4.42, 16.93, slate, 1.314);
  screen(glass, bank, 23.18, w, 0.84, 3.32, 12, 2);
  const right = w - 1.07;
  for (const [a, b] of [[23.18, 24.25], [right, w]]) stone(formwork, bank, a, b, 3.33, 14.58, 1.52, 1, 5);
  for (const [a, b] of [[3.33, 4.51], [12.83, 14.58]]) {
    stone(formwork, bank, 24.25, right, a, b, 1.52, 6);
  }
  screen(glass, bank, 24.25, right, 4.51, 12.83, 10, 3, 0.49);
  for (const y of [4.51, 12.65]) band(24.25, right, y, y + 0.18, 1.36, bronze);
  for (const x of [24.25, right - 0.15]) band(x, x + 0.15, 4.68, 12.66, 1.33, bronze);

  // Charlotte Street. Return the stone surround past the corner,
  // leaving the taller glass stair legible from the Hall steps.
  const end = north.length;
  screen(glass, north, 0, end, 0.8, 3.33, 11, 2);
  north.band(-1.52, end, 3.33, 3.43, 0.23, slate);
  offices(surfaces, north, 2.08, end - 2.07, 0.87, 7);
  stone(formwork, north, -1.52, 0, 3.43, 14.58, 0.87, 1, 5);
  screen(glass, stair, 0.08, stair.length - 0.08, 0.48, 14.89, 3, 7);
  for (let i = 1; i <= 7; i++) {
    const y = 0.48 + i * (14.89 - 0.48) / 7;
    stair.band(-0.12, stair.length + 0.12, y - 0.09, y + 0.065, 0.58, slate);
  }
  stair.band(0, stair.length, 13.43, 14.92, -0.02, slate, -6.31);
  stone(formwork, stair, 0, stair.length, 14.92, 16.55, 0.19, 2, 1, -6.31);
  stair.band(-0.09, stair.length + 0.09, 16.55, 16.68, 0.28, slate, -6.4);

  // Follow the two indents in the mapped east elevation. Interrupt
  // the office ribbons with the projecting stair and service core.
  for (const i of [4, 6, 8, 10]) {
    const f = face(mass, ring[i], ring[i + 1]), n = f.length;
    if (i === 8) {
      stone(formwork, f, 0, n, 0.45, 15.05, 0.18, 1, 5);
      continue;
    }
    screen(glass, f, 0.4, n - 0.4, 0.95, 3.12, Math.round(n / 1.45), 2);
    offices(surfaces, f, 0.98, n - 1.05, 0.52, Math.round((n - 2) / 1.53));
  }
  attic(mass, decks, bank.rect(0, 20.75, -0.045, -17.48), 16.37);
  attic(mass, decks, bank.rect(23.27, w - 0.04, -0.12, -16.98), 15.61);
}
