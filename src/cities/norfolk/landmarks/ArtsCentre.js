import { airBank } from './EastRoofs.js';
import { festivalCorner } from './CharlotteDetails.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { brickPanel, roofSheets } from './parts.js';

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
  const [x0, z0] = f.point(0), [x1, z1] = f.point(1);
  const angle = Math.atan2(z1 - z0, x0 - x1);
  for (let j = 0; j < columns; j++) for (let i = 0; i < rows; i++) {
    const x = l + (j + 0.5) * width, y = bottom + (i + 0.5) * height;
    const w = width - 0.027, h = height - 0.027;
    f.band(x - w / 2, x + w / 2, y - h / 2, y + h / 2, depth, precast, depth - 0.1);
    // Take the fine aggregate between two seams of the shared cast
    // surface. Run its grain along the bed, with one cut per slab.
    const slab = brickPanel(w, h, exchangeStone);
    const { uv } = slab.attributes;
    const cut = Math.floor(3 * x + 5 * y) % 16;
    for (let k = 0; k < uv.count; k++) {
      const across = uv.getY(k) ? 0.86 : 0.16;
      uv.setXY(k, (cut + across) / 16, uv.getX(k) + y);
    }
    const [u, v] = f.point(x, depth + 0.012);
    formwork.add(slab, u, y, v, angle);
  }
}

// Recessed bronze frames, continuous vertical fins and a single
// reflection across each light. The tallest panes belong to the studio.
function screen(glass, f, l, r, base, head, cols, rows, projection = 0.14) {
  const dx = (r - l) / cols, dy = (head - base) / rows;
  const high = head - base > 5;
  f.panel(l, r, base, head, bronze, 0.028);
  for (let j = 0; j <= cols; j++) {
    const x = l + j * dx;
    f.band(x - 0.044, x + 0.044, base, head, projection, slate);
    f.panel(x - 0.026, x + 0.026, base, head, silver, projection + 0.008);
    if (j === cols) break;
    for (let i = 0; i < rows; i++) {
      const y = base + i * dy, k = i + j * 3;
      glass.panel(f.point(x + 0.046), f.point(x + dx - 0.046), y + 0.043, y + dy - 0.043,
        high ? officeGlass[k % 2] : windows[2], 0.055, i === rows - 1 ? officeGlass[2] : sky);
    }
  }
  for (let i = 1; i < rows; i++) {
    const y = base + dy * i;
    f.band(l, r, y - 0.055, y + 0.055, high ? 0.18 : 0.096, slate);
  }
}

// Punched groups of three lights. Carry the beds through the solid
// ends, the intermediate pier and both horizontal reveals.
function gallery(mass, { formwork, glass }, f, openings, depth, start = 0) {
  const beds = [3.43, 6.03, 7.38, 10.31, 11.66, 14.72];
  const pier = (a, b) => {
    const columns = Math.max(1, Math.round((b - a) / 2.9));
    for (let i = 1; i < beds.length; i++)
      stone(formwork, f, a, b, beds[i - 1], beds[i], depth, columns);
  };
  let edge = start;
  for (const [left, right] of openings) {
    pier(edge, left);
    // The limestone head and base span the opening. The middle
    // spandrel steps back between the two continuous stone piers.
    const pitch = (right - left) / 3;
    stone(formwork, f, left, right, beds[0], beds[1], depth, 3);
    stone(formwork, f, left, right, beds[2], beds[3], depth - 0.14, 3);
    stone(formwork, f, left, right, beds[4], beds[5], depth, 3);
    for (const y of [beds[1], beds[3]]) {
      const inset = depth - 0.52;
      f.band(left, right, y, y + 1.35, inset, bronze);
      for (let j = 0; j < 3; j++) {
        const a = left + pitch * j;
        glass.panel(f.point(a + 0.056), f.point(a + pitch - 0.056), y + 0.12, y + 1.25,
          j === 1 ? officeGlass[1] : windows[2], inset + 0.035, sky);
        if (j) f.band(a - 0.042, a + 0.042, y, y + 1.35, inset + 0.14, bronze, inset);
      }
      // Fold the bronze lining back to the glass. The splayed sill
      // sheds out beyond the joint below, even over the inset panel.
      const nose = depth + (y === beds[1] ? 0.065 : -0.075);
      const sill = d => f.rect(left, right, d, inset);
      f.band(left, right, y, y + 0.057, nose, cornice, inset);
      mass.loft(sill(nose), sill(inset + 0.11), y + 0.057, y + 0.12, silver, { cap: true });
      f.band(left, right, y + 1.25, y + 1.35, depth - 0.18, bronze, inset);
      for (const x of [left, right - 0.08])
        f.band(x, x + 0.08, y + 0.08, y + 1.25, depth - 0.19, slate, inset);
    }
    edge = right;
  }
  pier(edge, f.length);
}

// A folded blue-grey screen rises behind the stone. The exposed
// lower hem steps over the low lobby roof between the two high wings.
function attic(mass, decks, ring, top, base = 13.34) {
  mass.block(ring, { base, top: top - 0.44, tone: slate, roof: roofs[1], edges: false, soffit: true });
  roofSheets(decks, ring, top - 0.427, 0, 1.94);
  around(mass, ring, ({ band, panel, length }) => {
    const n = Math.ceil(length / 2.22);
    const hem = Math.max(14.78, base + 0.06);
    band(0, length, top - 0.46, top, 0.028, slate, -0.19);
    band(-0.08, length + 0.08, hem - 0.08, hem, 0.085, recess, -0.06);
    for (let i = 0; i < n; i++) {
      const l = i * length / n, r = (i + 1) * length / n;
      band(l + 0.012, r - 0.012, hem, top - 0.12, 0.068, slate);
      panel(l + 0.012, r - 0.012, hem, top - 0.12, officeGlass[0], 0.077, officeGlass[1]);
    }
    band(-0.12, length + 0.12, top - 0.12, top, 0.13, slate, -0.25);
    band(-0.16, length + 0.16, top, top + 0.055, 0.16, silver, -0.28);
  });
}

// On the south roof the paired fans and the longer panelled cabinet
// stand on a single raised curb. Keep the lower cross-roof unobstructed.
function roofPlant(mass, bank, roof) {
  const { band, rect } = bank;
  const base = roof + 0.28, top = base + 1.68;
  band(3.86, 16.8, roof, base - 0.09, -5.82, slate, -11.68);
  band(3.74, 16.92, base - 0.09, base, -5.71, silver, -11.79);
  for (const depth of [7.4, 10.1]) airBank(mass, bank, 6.68, depth, base, 2);

  const housing = rect(9.3, 16.58, -6.15, -11.35);
  mass.block(housing, { base, top, tone: recess, edges: false });
  around(mass, housing, ({ length, band }, side) => {
    const count = side % 2 ? 4 : 6;
    const pitch = length / count;
    for (let i = 0; i < count; i++) {
      const l = i * pitch + 0.019, r = (i + 1) * pitch - 0.019;
      if (side === 3 || (side === 0 && i < 2)) {
        for (let j = 0; j < 8; j++) {
          const y = base + 0.15 + j * 0.178;
          band(l, r, y, y + 0.086, 0.089, silver);
        }
      } else band(l, r, base + 0.083, top - 0.08, 0.064, silver);
    }
    band(-0.11, length + 0.11, top - 0.08, top + 0.045, 0.11, lintel, -0.16);
  });
  band(9.35, 16.53, top, top + 0.05, -6.2, roofs[2], -11.3);
  for (let j = 1; j < 6; j++) {
    const x = 9.3 + j * 7.28 / 6;
    band(x - 0.023, x + 0.023, top + 0.05, top + 0.088, -6.2, silver, -11.3);
  }
}

// The corner panes meet at a narrow dark post. Fold the projecting
// shelf around the actual corner, with one continuous metal nose.
function cornerGlass(mass, glass, bank, south) {
  const s = south.length;
  for (const [f, left, right, a, b] of [[bank, 0, 4.47, 0, 2.05], [south, s - 4.54, s, s - 2.04, s]]) {
    const { band, rect } = f;
    screen(glass, f, left, right, 0.8, 3.43, 4, 1);
    band(left, right, 2.39, 2.48, 0.158, slate);
    band(left, right, 2.415, 2.462, 0.175, silver, 0.15);
    band(left, right, 0.44, 0.69, 0.107, precast);
    band(left, right, 0.69, 0.76, 0.213, cornice);
    mass.loft(rect(left, right, 0.213, 0), rect(left, right, 0.098, 0), 0.76, 0.815, silver, { cap: true });
    screen(glass, f, a, b, 3.43, 14.72, 1, 5);
  }
  // Both rakes stop on the same diagonal so their undersides do
  // not overlap at the turn, even though the walls are off square.
  const shelf = (d, back, y, h, tone) => {
    const seam = bank.point(-d, d), heel = bank.point(-back, back);
    for (const ring of [
      [seam, bank.point(2.05, d), bank.point(2.05, back), heel],
      [south.point(s - 2.04, d), seam, heel, south.point(s - 2.04, back)],
    ]) mass.loft(ring, ring, y, h, tone, { cap: true, soffit: true });
  };
  for (let i = 0; i <= 5; i++) {
    const y = 3.43 + i * (14.72 - 3.43) / 5;
    shelf(0.81, -0.06, y - 0.108, y + 0.047, slate);
    shelf(0.855, 0.81, y - 0.092, y + 0.018, cornice);
    shelf(0.84, 0.69, y + 0.047, y + 0.072, silver);
  }
}

// The sidewalk fan and the six lights share a grid, measured along
// the slightly skewed Bank wall.
export const artsEntry = { left: 13.38, right: 20.86, bays: 6, toe: 0.146 };

function vestibule(mass, formwork, { band, point, rect }) {
  const { left, right, bays, toe } = artsEntry;
  const pitch = (right - left) / bays;
  // Rise to the mat tray in the centre and continue level along the
  // sidelights. Leave a dark bed visible in the joints between flags.
  const lip = -0.175;
  band(left, right, 0, 0.009, toe, slate, -1.56);
  band(left, right, 0.009, 0.029, lip, slate, -1.56);
  for (let i = 0; i < bays; i++) {
    const l = left + i * pitch, r = l + pitch;
    mass.loft(rect(l + 0.006, r - 0.006, toe, -1.39),
      rect(l + 0.012, r - 0.012, lip, -1.39), 0.009, 0.035, cornice, { cap: true });
  }

  // Match the different courses on the gallery and stair walls.
  // Fold each stone around the corner to a bronze stop at the glass.
  for (const [x, side, rows, depth] of [[left, 1, 3, 0.11], [right, -1, 2, 0.13]]) {
    const inner = x + side * 0.3;
    const l = Math.min(x, inner), r = Math.max(x, inner);
    band(l, r, 0, 0.45, 0.084, cornice, -1.56);
    band(l, r, 0.45, 3.19, depth - 0.06, recess, -1.56);
    band(l - 0.025, r + 0.025, 0.04, 3.19, -1.21, bronze, -1.39);
    const rise = (3.43 - 0.45) / rows;
    for (let i = 0; i < rows; i++) {
      const base = 0.45 + i * rise + 0.021, top = Math.min(3.19, base + rise - 0.042);
      const edge = inner + side * 0.045;
      const a = Math.min(x, edge), b = Math.max(x, edge);
      band(a, b, base, top, depth, precast, -1.225);
      const bond = { scale: 1.8, offset: a, rise: base - 0.021 };
      brickFace(formwork, point(a, depth), point(b, depth), top, exchangeStone, base, bond);
      const front = point(edge, depth), rear = point(edge, -1.225);
      brickFace(formwork, side > 0 ? front : rear, side > 0 ? rear : front,
        top, exchangeStone, base, bond);
    }
  }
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
  const inset = -0.56;
  const shell = [ring[0], point(13.38), point(13.38, inset), point(20.86, inset),
    point(20.86), ...ring.slice(1)];
  mass.block(shell, { base: 3.43, top: 13.43, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, shell, 13.45, 0);
  around(mass, entry, (f, i) => {
    if (i !== 2) f.band(0, f.length, 0, 0.45, 0.084, cornice);
  });

  // The south corner is glass on both faces with projecting shelves
  // carried around the turn. Set the tall blank panels above the plinth.
  cornerGlass(mass, glass, bank, south);
  const s = south.length;
  stone(formwork, bank, 4.47, 13.38, 0.45, 3.43, 0.11, 2, 3);
  stone(formwork, bank, 2.05, 13.38, 3.43, 14.72, 1.34, 5, 3);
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
  const lobby = face(mass, point(13.38, inset), point(20.86, inset));
  screen(glass, lobby, 0, lobby.length, 3.43, 13.09, 6, 3, 0.24);
  stone(formwork, bank, 13.38, 13.76, 3.43, 14.72, 1.34, 1, 3, inset);
  stone(formwork, bank, 14.76, 16.58, 4.52, 13.09, 1.64, 1, 3, inset);
  stone(formwork, bank, 13.76, 20.86, 13.09, 14.72, 1.34, 2, 1, inset);
  stone(formwork, bank, 13.76, 20.86, 3.43, 4.52, 1.34, 2, 1, inset);
  // A recessed door bank sits beneath the tall glazed cut. Fold
  // both cheeks into the opening, keeping the threshold at grade.
  vestibule(mass, formwork, bank);
  const doors = face(mass, point(artsEntry.left, -1.39), point(artsEntry.right, -1.39));
  screen(glass, doors, 0, doors.length, 0.04, 3.34, artsEntry.bays, 1);
  doors.band(0, doors.length, 2.53, 2.68, 0.2, silver);
  for (const x of [3.6, 3.88]) {
    doors.band(x - 0.025, x + 0.025, 0.88, 1.69, 0.27, silver, 0.224);
    for (const y of [0.96, 1.61]) {
      doors.band(x - 0.036, x + 0.036, y - 0.045, y + 0.045, 0.09, bronze, 0.05);
      doors.band(x - 0.018, x + 0.018, y - 0.019, y + 0.019, 0.23, silver, 0.09);
    }
  }
  band(13.38, 20.86, 3.19, 3.43, 0.77, bronze, -1.77);
  band(13.38, 20.86, 3.39, 3.47, 0.84, silver, -1.77);

  // The stair blade rises clear of both roof wells. Return the pale
  // stone down to the plinth alongside the recessed entrance.
  stone(formwork, bank, 20.86, 23.18, 0.45, 3.43, 0.13, 1, 2);
  stone(formwork, bank, 20.86, 23.18, 3.43, 18.76, 1.65, 1, 5, -4.35);
  band(20.76, 23.28, 18.76, 18.92, 1.75, slate, -4.45);
  bank.panel(21.47, 21.68, 4.42, 17.97, slate, 1.687);
  screen(glass, bank, 23.18, w, 0.84, 3.32, 12, 2);

  // The studio window fills the stone frame. Set the whole curtain
  // forward of the backing wall, leaving a shallow bronze reveal.
  const left = 24.25, right = w - 1.07, sill = 4.51, head = 12.83;
  for (const [a, b] of [[23.18, left], [right, w]]) stone(formwork, bank, a, b, 3.33, 14.72, 1.52, 1, 5);
  stone(formwork, bank, left, right, 3.33, sill, 1.52, 6);
  stone(formwork, bank, left, right, head, 14.72, 1.52, 6);
  const plane = 0.93;
  const studio = face(mass, point(left, plane), point(right, plane));
  const pitch = studio.length / 10;
  band(left, right, sill, head, plane, bronze);
  for (let j = 0; j <= 10; j++) {
    const x = j * pitch, wide = j % 2 === 0;
    const half = wide ? 0.078 : 0.036;
    studio.band(x - half, x + half, sill, head, wide ? 0.26 : 0.12, bronze);
    if (wide) studio.panel(x - half, x + half, sill, head, cornice, 0.268);
    if (j === 10) break;
    // Keep the reflection continuous through the horizontal rails.
    glass.panel(studio.point(x + 0.04), studio.point(x + pitch - 0.04), sill, head,
      officeGlass[j % 2], 0.055, sky);
  }
  for (let i = 1; i < 4; i++) {
    const y = sill + (head - sill) * i / 4;
    studio.band(0, studio.length, y - 0.052, y + 0.052, 0.16, bronze);
  }
  for (const y of [sill, head - 0.18]) band(left, right, y, y + 0.18, 1.36, precast, plane);
  for (const x of [left, right - 0.15]) band(x, x + 0.15, sill + 0.17, head - 0.17, 1.33, precast, plane);

  // Charlotte Street. Return the stone surround past the corner,
  // leaving the taller glass stair legible from the Hall steps.
  const end = north.length;
  screen(glass, north, 0, end, 0.8, 3.33, 11, 2);
  north.band(-1.52, end, 3.33, 3.43, 0.23, slate);
  gallery(mass, surfaces, north, [[1.89, 6.34], [8.84, end - 2.05]], 1.12, -1.52);
  // Return the stair glazing around the exposed east corner.
  // Keep the metal shelves above the narrow Charlotte walk.
  const turn = face(mass, ring[4], ring[5]);
  festivalCorner(mass, north, bank, doors, stair, turn, studio);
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

  // Spring the projecting crown from the top shelf, clear of the
  // corner glass. Close the exposed step down to the lobby deck.
  const southRoof = 16.86;
  band(16.58, 20.75, 13.43, 14.72, -3.26, slate, -4.35);
  attic(mass, decks, [point(-0.39, 0.42), point(16.58, 0.42),
    point(16.58, -3.26), point(20.75, -3.26), point(20.75, -17.48), point(0.46, -17.48)], southRoof, 14.72);
  roofPlant(mass, bank, southRoof - 0.427);
  attic(mass, decks, bank.rect(20.75, 23.27, -4.36, -17.48), 15.38);
  // Cap the stair separately. The high studio setback exposes the
  // limestone shoulder along Charlotte instead of covering the turn.
  attic(mass, decks, [point(23.27, 0.26), point(w + 0.32, 0.26),
    point(w + 0.32, -14.38), point(34.72, -14.38), point(34.72, -17.38),
    point(23.27, -17.38)], 16.43);
  attic(mass, decks, [ring[3], ring[4], ring[5], point(34.72, -14.38),
    point(w + 0.32, -14.38), point(w + 0.32, -15.38)], 15.51, 14.85);
}
