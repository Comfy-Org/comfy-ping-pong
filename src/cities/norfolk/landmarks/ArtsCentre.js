import { festivalEntry, galleryReveal } from './FestivalEntrance.js';
import { festivalCorner } from './CharlotteDetails.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, precast, exchangeStone, cornice, slate, recess, silver, windows,
  officeGlass, shop, sky, roofs, bronze } = FRONTAGE;

// Ashlar panels hung clear of a darker backing wall. The full-depth
// edges form the reveals at the ribbon windows and the tall entry slot.
function stone(formwork, f, l, r, bottom, top, depth, columns, rows = 1, back = 0) {
  const width = (r - l) / columns, height = (top - bottom) / rows;
  // A continuous shadow bed keeps the panel joints legible on the
  // sunlit walls, including where the stone returns over the soffit.
  f.band(l, r, bottom, top, depth - 0.09, cornice, back);
  f.panel(l, r, bottom, top, recess, depth - 0.075);
  for (let j = 0; j < columns; j++) for (let i = 0; i < rows; i++) {
    const x = l + j * width, y = bottom + i * height;
    const a = x + 0.023, b = x + width - 0.023;
    f.band(a, b, y + 0.021, y + height - 0.021, depth, precast, depth - 0.1);
    brickFace(formwork, f.point(a, depth), f.point(b, depth), y + height - 0.021,
      exchangeStone, y + 0.021, { scale: 1.8, offset: x, rise: y });
  }
}

// Recessed bronze frames, continuous vertical fins and a single
// reflection across each light. The tallest panes belong to the studio.
function screen(glass, f, l, r, base, head, cols, rows, projection = 0.14) {
  // The short transoms on the street and the studio clerestory
  // interrupt an otherwise evenly spaced grid.
  const rails = Array.isArray(rows) ? rows :
    Array.from({ length: rows - 1 }, (_, i) => base + (i + 1) * (head - base) / rows);
  const cuts = [base, ...rails, head], dx = (r - l) / cols;
  const high = head - base > 5;
  f.panel(l, r, base, head, bronze, 0.028);
  for (let j = 0; j <= cols; j++) {
    const x = l + j * dx;
    f.band(x - 0.044, x + 0.044, base, head, projection, slate);
    f.panel(x - 0.026, x + 0.026, base, head, silver, projection + 0.008);
    if (j === cols) break;
    for (let i = 0; i < cuts.length - 1; i++) {
      const k = i + j * 3;
      glass.panel(f.point(x + 0.046), f.point(x + dx - 0.046), cuts[i] + 0.043, cuts[i + 1] - 0.043,
        high ? officeGlass[k % 2] : windows[2], 0.055, i === rails.length ? officeGlass[2] : sky);
    }
  }
  for (const y of rails) f.band(l, r, y - 0.055, y + 0.055, high ? 0.18 : 0.096, slate);
}

// Punched groups of three lights. Carry the beds through the solid
// ends, the intermediate pier and both horizontal reveals.
function gallery(mass, { formwork, glass }, f, openings, depth, returnWidth = 0) {
  const clad = (a, b, y, h, rows = 1) =>
    stone(formwork, f, a, b, y, h, depth, Math.max(1, Math.round((b - a) / 3.3)), rows);
  // On Charlotte the ashlar beds continue from the lower sill through
  // the middle spandrel and upper head, including the projecting corner.
  const pier = (l, r) => {
    if (!returnWidth) return clad(l, r, 3.43, 14.72, 4);
    clad(l, r, 3.43, 6.03);
    clad(l, r, 6.03, 11.66, 2);
    clad(l, r, 11.66, 14.72);
  };
  if (returnWidth) pier(-returnWidth, 0);
  let edge = 0;
  for (const [left, right] of openings) {
    pier(edge, left);
    clad(left, right, 3.43, 6.03);
    clad(left, right, 7.38, 10.31, 2);
    clad(left, right, 11.66, 14.72);
    // Set the three lights just inside the stone face. A full-depth
    // recess here hides the glass from the opposite Charlotte walk.
    const reveal = depth - 0.36;
    const sash = face(mass, f.point(left, reveal), f.point(right, reveal));
    for (const y of [6.03, 10.31]) {
      screen(glass, sash, 0, sash.length, y, y + 1.35, 3, 1);
      f.band(left, right, y, y + 0.083, depth + 0.036, silver, reveal);
      f.band(left, right, y - 0.036, y, depth + 0.052, slate, depth - 0.025);
      f.band(left, right, y + 1.25, y + 1.35, depth, bronze, reveal);
      for (const x of [left, right - 0.08]) f.band(x, x + 0.08, y + 0.08, y + 1.25, depth, slate, reveal);
      if (returnWidth) {
        // Three folded sill pans, with upturned ends at the jambs.
        const pitch = (right - left) / 3;
        for (let i = 0; i < 3; i++) {
          const a = left + i * pitch;
          f.band(a + 0.012, a + pitch - 0.012, y + 0.083, y + 0.106, depth + 0.098, silver, reveal + 0.1);
          f.band(a + 0.012, a + pitch - 0.012, y + 0.029, y + 0.083, depth + 0.098, cornice, depth + 0.06);
        }
        for (const x of [left, right - 0.041]) f.band(x, x + 0.041, y + 0.106, y + 0.19, depth + 0.098, silver, depth);
        f.band(left, right, y + 1.31, y + 1.35, depth + 0.068, silver, depth - 0.02);
      }
    }
    edge = right;
  }
  pier(edge, f.length);
}

// Dark folded-metal perimeter above the stone. The two flat roof wells
// sit at different heights, separated by the tall stair and lower lobby.
function attic(mass, decks, ring, top) {
  mass.block(ring, { base: 13.34, top: top - 0.44, tone: slate, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top - 0.427, 0, 0.78);
  // Fold the skin around the stair jog and the clipped back wall.
  // Each run ends on the bisector, even at the two inside corners.
  const angles = ring.map(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return Math.atan2(v - z, u - x);
  });
  const mitres = angles.map((angle, i) => Math.tan((angle - angles.at(i - 1)) / 2));
  around(mass, ring, ({ point, length }, i) => {
    const left = mitres[i], right = mitres[(i + 1) % ring.length];
    const strip = (front, back) => [point(-left * front, front), point(length + right * front, front),
      point(length + right * back, back), point(-left * back, back)];
    const course = (base, head, bottom, upper, tone) =>
      mass.loft(bottom, upper, base, head, tone, { cap: true, soffit: true });
    // The blue-grey trays turn in at both sides, leaving a dark
    // vertical fold between faces. Short returns get one whole tray.
    const count = Math.max(1, Math.round(length / 1.54));
    const cut = (j, d) => (length + (left + right) * d) * j / count - left * d;
    const backing = strip(0.037, -0.19);
    course(top - 0.46, top - 0.19, backing, backing, slate);
    for (let j = 0; j < count; j++) {
      const tray = d => [point(cut(j, d) + 0.055, d), point(cut(j + 1, d) - 0.055, d),
        point(cut(j + 1, 0.022) - 0.012, 0.022), point(cut(j, 0.022) + 0.012, 0.022)];
      const skin = tray(0.113);
      course(13.41, top - 0.39, skin, skin, officeGlass[j % 2 ? 0 : 3]);
      course(top - 0.39, top - 0.33, skin, tray(0.054), slate);
    }
    // Recess the head under a flared fascia. The silver edge folds
    // down past the dark soffit and back over the membrane upstand.
    course(top - 0.24, top - 0.09, strip(0.105, -0.23), strip(0.244, -0.23), FRONTAGE.glass);
    course(top - 0.09, top + 0.012, strip(0.244, -0.23), strip(0.244, -0.23), slate);
    course(top - 0.035, top + 0.012, strip(0.272, 0.244), strip(0.272, 0.244), silver);
    course(top + 0.012, top + 0.066, strip(0.272, -0.28), strip(0.23, -0.26), silver);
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
  const entry = [ring[0], point(13.38), point(13.38, -1.56), point(20.86, -1.56),
    point(20.86), ...ring.slice(1)];
  mass.block(entry, { top: 3.43, tone: precast, edges: false });
  const shell = [ring[0], point(13.38), point(13.38, -1.88), point(20.86, -1.88),
    point(20.86), ...ring.slice(1)];
  mass.block(shell, { base: 3.43, top: 13.43, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, shell, 13.45, 0);
  around(mass, entry, (f, i) => {
    if (i !== 2) f.band(0, f.length, 0, 0.45, 0.084, cornice);
  });

  // The south corner is glass on both faces with projecting shelves
  // carried around the turn. Set the tall blank panels above the plinth.
  screen(glass, bank, 0, 4.47, 0.8, 3.43, 3, [2.58]);
  screen(glass, bank, 0, 2.05, 3.43, 14.72, 1, 5);
  const s = south.length;
  screen(glass, south, s - 4.54, s, 0.8, 3.43, 3, [2.58]);
  screen(glass, south, s - 2.04, s, 3.43, 14.72, 1, 5);
  for (let i = 0; i <= 5; i++) {
    const y = 3.43 + i * (14.72 - 3.43) / 5;
    band(-0.84, 2.05, y - 0.11, y + 0.055, 0.84, slate);
    south.band(s - 2.04, s, y - 0.11, y + 0.055, 0.84, slate);
    band(-0.84, 2.05, y - 0.11, y - 0.04, 0.855, cornice, 0.82);
    south.band(s - 2.04, s + 0.84, y - 0.11, y - 0.04, 0.855, cornice, 0.82);
  }
  stone(formwork, bank, 4.47, 13.38, 0.45, 3.43, 0.11, 2, 3);
  stone(formwork, bank, 2.05, 13.38, 3.43, 14.72, 1.34, 5);
  band(2.05, 13.38, 3.29, 3.43, 1.22, bronze);
  const returnWall = face(mass, ring[11], south.point(s - 2.04));
  gallery(mass, surfaces, returnWall, [[returnWall.length - 7.48, returnWall.length - 1.52]], 1.03);
  stone(formwork, south, 0, s - 4.54, 0.45, 3.43, 0.11, 4, 3);

  // The metal band turns behind the south stack of corner lights.
  // Close the gap between the staggered cheeks above the glazing.
  band(0, 2.05, 13.43, 14.72, -0.03, slate, -2.09);
  // A continuous high stone frame projects past the two-storey cut.
  // The freestanding blade splits the glass into a narrow side light
  // and a broad recessed opening. Both pass over the entrance doors.
  for (const [left, right, lights] of [[13.76, 14.76, 1], [16.58, 20.86, 3]]) {
    const lobby = face(mass, point(left, -1.88), point(right, -1.88));
    screen(glass, lobby, 0, lobby.length, 4.52, 13.09, lights, 3, 0.24);
    galleryReveal(mass, formwork, bank, left, right, lights);
  }
  stone(formwork, bank, 13.38, 13.76, 3.43, 14.72, 1.34, 1, 3, -1.88);
  stone(formwork, bank, 14.76, 16.58, 4.52, 13.09, 1.64, 1, 3, -1.88);
  stone(formwork, bank, 13.76, 20.86, 13.09, 14.72, 1.34, 2, 1, -1.88);
  stone(formwork, bank, 13.76, 20.86, 3.43, 4.52, 1.34, 2, 1, -1.88);
  // A recessed door bank sits beneath the tall glazed cut. Fold
  // both cheeks into the opening, keeping the threshold at grade.
  const doors = face(mass, point(13.38, -1.39), point(20.86, -1.39));
  screen(glass, doors, 0, doors.length, 0.04, 3.34, 6, 1);
  doors.band(0, doors.length, 2.53, 2.68, 0.2, silver);
  festivalEntry(mass, formwork, bank, doors);
  for (const x of [13.38, 20.56]) band(x, x + 0.3, 0, 3.32, 0.06, precast, -1.56);
  band(13.38, 20.86, 0, 0.035, 0.04, slate, -1.56);
  band(13.38, 20.86, 3.19, 3.43, 0.77, bronze, -1.77);
  band(13.38, 20.86, 3.39, 3.47, 0.84, silver, -1.77);

  // Stair blade, then a deep stone picture frame around the hall.
  stone(formwork, bank, 20.86, 23.18, 0.45, 3.43, 0.13, 1, 2);
  stone(formwork, bank, 20.86, 23.18, 3.43, 17.86, 1.65, 1, 5, -4.35);
  band(20.76, 23.28, 17.86, 18.02, 1.75, slate, -4.45);
  bank.panel(21.47, 21.68, 4.42, 17.37, slate, 1.687);
  screen(glass, bank, 23.18, w, 0.84, 3.32, 12, [2.58]);
  const right = w - 1.07;
  for (const [a, b] of [[23.18, 24.25], [right, w]]) stone(formwork, bank, a, b, 3.33, 14.58, 1.52, 1, 5);
  for (const [a, b] of [[3.33, 4.51], [12.83, 14.58]]) {
    stone(formwork, bank, 24.25, right, a, b, 1.52, 6);
  }
  // The studio wall reads as one deep window, with paired jambs
  // at the main structural bays and a narrow band of upper lights.
  const rails = [6.87, 9.15, 11.43];
  screen(glass, bank, 24.25, right, 4.51, 12.83, 10, rails, 0.32);
  for (let j = 1; j < 5; j++) {
    const x = 24.25 + (right - 24.25) * j / 5;
    band(x - 0.094, x + 0.094, 4.64, 12.71, 0.79, bronze);
    bank.panel(x - 0.073, x + 0.073, 4.64, 12.71, cornice, 0.8);
  }
  for (const y of [4.51, 12.65]) band(24.25, right, y, y + 0.18, 1.36, precast);
  for (const x of [24.25, right - 0.15]) band(x, x + 0.15, 4.68, 12.66, 1.33, precast);

  // Charlotte Street. Return the stone surround past the corner,
  // leaving the taller glass stair legible from the Hall steps.
  const end = north.length;
  screen(glass, north, 0, end, 0.84, 3.33, 11, [2.58]);
  north.band(-1.52, end, 3.33, 3.43, 0.23, slate);
  const openings = [[1.89, 6.34], [8.84, end - 2.05]];
  gallery(mass, surfaces, north, openings, 1.12, 1.52);
  // Cap the projecting gallery in the same courses as the ashlar
  // below. Stop the sloped stones at the stair's metal return.
  north.band(-1.52, end, 14.69, 14.77, 1.137, slate, -0.13);
  let last = -1.52;
  for (const x of [0, ...openings.flat(), end]) {
    const n = Math.max(1, Math.round((x - last) / 3.3));
    const pitch = (x - last) / n;
    for (let i = 0; i < n; i++) {
      const a = last + i * pitch + 0.018, b = a + pitch - 0.036;
      mass.loft(north.rect(a, b, 1.206, -0.12), north.rect(a, b, 1.144, -0.12),
        14.77, 14.896, lintel, { cap: true, soffit: true });
    }
    last = x;
  }
  // Return the stair glazing around the exposed east corner.
  // Keep the metal shelves above the narrow Charlotte walk.
  // The short jog between the ribbon glazing and the stair is exposed
  // below the overhang. Fold the sill and bronze head back to the jamb.
  const jog = face(mass, ring[2], ring[3]);
  jog.band(0, jog.length, 0.45, 3.43, 0.037, bronze);
  jog.band(0, jog.length, 0.84, 3.22, 0.058, slate);
  for (const y of [0.84, 2.56, 3.22]) jog.band(0, jog.length, y, y + 0.04, 0.078, silver);
  const turn = face(mass, ring[4], ring[5]);
  festivalCorner(mass, formwork, north, bank, doors, stair, turn, rails);
  screen(glass, stair, 0, stair.length, 0.48, 14.89, 3, 7);
  screen(glass, turn, 0, turn.length, 0.48, 14.89, 4, 7);
  for (let i = 1; i <= 7; i++) {
    const y = 0.48 + i * (14.89 - 0.48) / 7;
    const overhang = i === 1 ? 0.12 : 0.68;
    stair.band(-0.12, stair.length + overhang, y - 0.09, y + 0.065, overhang, slate);
    turn.band(0, turn.length, y - 0.09, y + 0.065, overhang, slate);
  }
  // Carry the glazed corner into a folded metal crown, with a continuous
  // soffit over both faces instead of a separate box on top of the stair.
  stair.band(0, stair.length, 13.43, 14.82, -0.02, slate, -6.31);
  stair.band(-0.08, stair.length + 0.17, 14.82, 14.97, 0.17, slate, -6.52);

  // The Academy walk faces two unequal wings. Return the limestone
  // over the deep steps of the core and down between the ground-floor
  // lights rather than carrying a ribbon of glass across the service bay.
  for (const i of [6, 8, 10]) {
    const f = face(mass, ring[i], ring[i + 1]), n = f.length;
    if (i === 8) {
      stone(formwork, f, 0, n, 0.45, 15.05, 0.18, 1, 5);
      continue;
    }
    const bays = i === 6 ? [[1.53, 5.51], [7.09, n - 1.57]] : [[3.02, 7.68], [10.64, n - 2.78]];
    gallery(mass, surfaces, f, bays, 0.83);
    let start = 0;
    for (const [left, right] of bays) {
      stone(formwork, f, start, left, 0.45, 3.43, 0.12, 1, 3);
      screen(glass, f, left, right, 0.88, 3.29, 3, 2);
      f.band(left, right, 0.45, 0.88, 0.14, cornice);
      f.band(left, right, 3.29, 3.43, 0.83, bronze);
      start = right;
    }
    stone(formwork, f, start, n, 0.45, 3.43, 0.12, 1, 3);
  }
  for (const i of [5, 7, 9]) {
    const cheek = face(mass, ring[i], ring[i + 1]);
    stone(formwork, cheek, 0, cheek.length, 0.45, 14.72, 0.14, 1, 5);
  }

  // Follow the clipped south wall and the stair projection on Charlotte.
  // The tall rehearsal roof clears the lower gallery at the entrance slot.
  attic(mass, decks, [point(0.12, -0.14), point(20.75, -0.14),
    point(20.75, -17.48), point(0.96, -17.48)], 16.47);
  attic(mass, decks, bank.rect(20.75, 23.27, -4.36, -17.48), 15.38);
  attic(mass, decks, [point(23.27, -0.16), point(w - 0.12, -0.16),
    point(w - 0.12, -15.62), point(41.06, -15.62), point(41.06, -19.04),
    point(34.72, -19.04), point(34.72, -17.38), point(23.27, -17.38)], 17.26);
}
