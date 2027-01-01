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
    const w = width - 0.034, h = height - 0.034;
    f.band(x - w / 2, x + w / 2, y - h / 2, y + h / 2, depth, precast, depth - 0.1);
    // Take the fine aggregate between two seams of the shared cast
    // surface. Run its grain along the bed, with one cut per slab.
    const slab = brickPanel(w, h, exchangeStone);
    const { uv, color } = slab.attributes;
    const cut = Math.floor(3 * x + 5 * y) % 16;
    // Subtle block-to-block value changes keep the large unbroken
    // panels legible on the shaded side of Charlotte.
    const value = 0.95 + (cut % 5) * 0.025;
    for (let k = 0; k < uv.count; k++) {
      color.setXYZ(k, color.getX(k) * value, color.getY(k) * value, color.getZ(k) * value);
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
  const dx = (r - l) / cols;
  const high = head - base > 5;
  // A narrow row of transoms runs under the cantilever. The stair
  // lights instead divide evenly at each of the projecting shelves.
  const level = i => rows === 2 && i === 1 ? head - 0.62 : base + (head - base) * i / rows;
  f.panel(l, r, base, head, bronze, 0.028);
  for (let j = 0; j <= cols; j++) {
    const x = l + j * dx;
    f.band(x - 0.044, x + 0.044, base, head, projection, slate);
    f.panel(x - 0.026, x + 0.026, base, head, silver, projection + 0.008);
    if (j === cols) break;
    for (let i = 0; i < rows; i++) {
      const k = i + j * 3;
      glass.panel(f.point(x + 0.046), f.point(x + dx - 0.046), level(i) + 0.043, level(i + 1) - 0.043,
        high ? officeGlass[k % 2] : windows[2], 0.055, i === rows - 1 ? officeGlass[0] : sky);
    }
  }
  for (let i = 1; i < rows; i++) {
    const y = level(i);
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
    // The pale stone folds into both deep reveals before the bronze
    // liner begins. Stop the returns at the recessed middle spandrel.
    const inset = Math.max(0.08, depth - 0.79);
    for (const y of [beds[1], beds[3]]) {
      const front = y === beds[1] ? depth : depth - 0.14;
      const rear = inset + 0.16;
      for (const [x, side] of [[left, 1], [right, -1]]) {
        const a = f.point(x, front), b = f.point(x, rear);
        brickFace(formwork, side > 0 ? a : b, side > 0 ? b : a, y + 1.35,
          exchangeStone, y, { scale: 1.8, rise: y });
      }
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
      f.band(left, right, y + 1.25, y + 1.35, front - 0.07, bronze, inset);
      for (const x of [left, right - 0.08])
        f.band(x, x + 0.08, y + 0.08, y + 1.25, rear, slate, inset);
    }
    edge = right;
  }
  pier(edge, f.length);
}

// One light membrane runs behind the stair blade. Follow the two
// jogs of the garden wall and turn the blue fascia over the glass
// corner. Mitre all the offsets, including the two internal corners.
function attic(mass, decks, bank) {
  const { point, length: w } = bank;
  const top = 16.86, roof = top - 0.48;
  const rim = d => [
    point(0.12 - d, 0.34 + d), point(w + 0.26 + d, 0.34 + d),
    point(w + 0.26 + d, -19.03 - d), point(34.72 - d, -19.03 - d),
    point(34.72 - d, -17.48 - d), point(21.77 + d, -17.48 - d),
    point(21.77 + d, -18.57 - d), point(19.21 - d, -18.57 - d),
    point(19.21 - d, -17.48 - d), point(0.12 - d, -17.48 - d),
  ];
  const shell = rim(0);
  mass.block(shell, { base: 14.72, top: roof - 0.018, tone: slate, edges: false, soffit: true });
  roofSheets(decks, shell, roof, 0, 4.22);
  const course = (outer, inner, low, high, tone, cap) =>
    mass.block(rim(outer), { holes: [rim(inner).reverse()], base: low, top: high,
      tone, roof: cap, edges: false, soffit: true });
  course(0.026, -0.21, roof - 0.026, top - 0.086, silver, silver);
  course(0.14, -0.27, top - 0.086, top, slate, silver);
  course(0.155, -0.286, top, top + 0.055, silver, lintel);
  around(mass, shell, ({ band, panel, length }) => {
    const n = Math.ceil(length / 2.22);
    for (let i = 0; i < n; i++) {
      const l = i * length / n + 0.014, r = (i + 1) * length / n - 0.014;
      band(l, r, 14.79, top - 0.12, 0.068, slate);
      panel(l, r, 14.79, top - 0.12, officeGlass[0], 0.077, officeGlass[1]);
    }
  });
  roofPlant(mass, bank, roof);
}

// The paired fans and the long cabinet share a high slatted screen.
// Leave a service passage between the screen and the entrance blade.
function roofPlant(mass, bank, roof) {
  const { band, rect } = bank;
  const base = roof + 0.28, top = base + 1.68;
  band(3.86, 16.8, roof, base - 0.09, -5.82, slate, -11.68);
  band(3.74, 16.92, base - 0.09, base, -5.71, silver, -11.79);
  for (const depth of [7.4, 10.1]) airBank(mass, bank, 6.68, depth, base, 2);
  around(mass, rect(3.87, 16.81, -5.83, -11.67), ({ length, band, panel }) => {
    const bays = Math.round(length / 1.48);
    band(0, length, base + 0.12, top + 0.28, 0, slate, -0.1);
    for (let i = 0; i < bays; i++) {
      const l = length * i / bays, r = length * (i + 1) / bays;
      band(l, l + 0.061, base, base + 0.24, 0.032, slate, -0.074);
      band(l, r - 0.032, base + 0.24, top + 0.25, 0.058, silver);
      for (let j = 1; j < 8; j++) {
        const x = l + j * (r - l) / 8;
        panel(x - 0.014, x + 0.014, base + 0.24, top + 0.25, roofs[1], 0.061);
      }
    }
    band(-0.09, length + 0.09, top + 0.25, top + 0.34, 0.09, lintel, -0.13);
  });

  // Only the lid is exposed above the screen.
  band(9.3, 16.58, base, top, -6.15, recess, -11.35);
  band(9.19, 16.69, top - 0.08, top + 0.045, -6.04, lintel, -11.46);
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

// The garden lights sit behind the stone piers. Cut the shell on the
// same lines as the reveals so the glass stays visible from the side.
function gardenLights(mass, glass, f, left, right) {
  const { band, rect, point } = f;
  const back = -0.39, sill = 0.88, head = 3.29;
  const frame = face(mass, point(left, back), point(right, back));
  screen(glass, frame, 0, frame.length, sill, head, 3, 2);
  for (const x of [left, right - 0.079]) {
    band(x, x + 0.079, sill, head, 0.132, precast, back);
    band(x - 0.012, x + 0.091, sill, head, back + 0.17, bronze, back);
  }
  // A continuous sloping cap covers the three stone panels. Return
  // the outer lip over the darker course down at the brick walk.
  band(left, right, 0, sill - 0.09, 0.065, recess, back);
  const pitch = frame.length / 3;
  for (let j = 0; j < 3; j++) {
    const x = left + j * pitch;
    band(x + 0.012, x + pitch - 0.012, 0.11, 0.44, 0.113, cornice, 0.074);
    band(x + 0.012, x + pitch - 0.012, 0.45, sill - 0.09, 0.138, precast);
    band(x + 0.012, x + pitch - 0.012, head - 0.036, head, 0.745, slate, back);
  }
  band(left, right, sill - 0.09, sill - 0.04, 0.196, cornice, back);
  mass.loft(rect(left, right, 0.196, back), rect(left, right, back + 0.15, back),
    sill - 0.04, sill + 0.045, silver, { cap: true });
  band(left, right, head, 3.43, 0.83, bronze, back);
  band(left, right, head - 0.065, head, 0.855, silver, 0.745);
  return [point(left), point(left, back), point(right, back), point(right)];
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
  const inset = -0.94;
  const shell = [ring[0], point(13.38), point(13.38, inset), point(20.86, inset),
    point(20.86), ...ring.slice(1)];
  mass.block(shell, { base: 3.43, top: 14.72, tone: recess, roof: roofs[1], edges: false });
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

  // The stair blade rises through the continuous roof. Return the pale
  // stone down to the plinth alongside the recessed entrance.
  stone(formwork, bank, 20.86, 23.18, 0.45, 3.43, 0.13, 1, 2);
  stone(formwork, bank, 20.86, 23.18, 3.43, 18.76, 1.65, 1, 5, -4.35);
  band(20.76, 23.28, 18.76, 18.92, 1.75, slate, -4.45);
  bank.panel(21.47, 21.68, 4.42, 17.97, slate, 1.687);
  screen(glass, bank, 23.18, w, 0.84, 3.32, 12, 2);

  // Set the curtain well behind the heavy stone frame. Return the
  // warm metal around the glass, under the projecting head and sill.
  const left = 24.25, right = w - 1.07, sill = 4.51, head = 12.83;
  for (const [a, b] of [[23.18, left], [right, w]]) stone(formwork, bank, a, b, 3.33, 14.72, 1.52, 1, 5);
  stone(formwork, bank, left, right, 3.33, sill, 1.52, 6);
  stone(formwork, bank, left, right, head, 14.72, 1.52, 6);
  const plane = 0.32;
  for (const x of [left, right - 0.095]) {
    band(x, x + 0.095, sill, head, 1.33, bronze, plane);
    band(x, x + 0.095, sill, head, 1.36, cornice, 1.33);
  }
  band(left, right, head - 0.17, head, 1.36, bronze, plane);
  band(left, right, sill, sill + 0.1, 1.36, bronze, plane);
  mass.loft(bank.rect(left, right, 1.36, plane), bank.rect(left, right, plane + 0.22, plane),
    sill + 0.1, sill + 0.18, cornice, { cap: true });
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

  // Charlotte Street. Return the stone surround past the corner,
  // leaving the taller glass stair legible from the Hall steps.
  const end = north.length;
  screen(glass, north, 0, end, 0.8, 3.33, 11, 2);
  north.band(-1.52, end, 3.33, 3.43, 0.23, slate);
  gallery(mass, surfaces, north, [[1.89, 6.34], [8.84, end - 2.05]], 1.36, -1.52);
  // Close the underside of the cantilever up to the narrow plinth
  // over the windows. Fold the bronze drip around the street corner.
  north.band(-1.52, end, 3.365, 3.43, 1.36, bronze, 0.23);
  north.band(-1.52, end, 3.328, 3.365, 1.33, slate, 1.22);
  const west = face(mass, north.point(-1.52, 0), north.point(-1.52, 1.36));
  stone(formwork, west, 0, west.length, 3.43, 14.72, 0.018, 1, 5, -0.14);
  const cheek = face(mass, north.point(end, 1.36), north.point(end, 0));
  stone(formwork, cheek, 0, cheek.length, 3.43, 14.72, 0.102, 1, 5);

  // Clad the short diagonal between the end of the ribbon and the
  // projecting stair. Continue the two horizontal joints at eye level.
  const fold = face(mass, ring[2], ring[3]);
  stone(formwork, fold, 0, fold.length, 0.45, 3.43, 0.096, 1, 3);
  fold.band(0, fold.length, 3.43, 14.72, 0.067, slate);

  // Return the stair glazing around the exposed east corner.
  // Keep the metal shelves above the narrow Charlotte walk.
  const turn = face(mass, ring[4], ring[5]);
  festivalCorner(mass, north, bank, doors, stair, turn, studio);
  screen(glass, stair, 0, stair.length, 0.48, 14.89, 3, 7);
  screen(glass, turn, 0, turn.length, 0.48, 14.89, 4, 7);
  // Carry the glazed corner into a folded metal crown, with a continuous
  // soffit over both faces instead of a separate box on top of the stair.
  stair.band(0, stair.length, 13.43, 14.82, -0.02, slate, -6.31);
  stair.band(-0.08, stair.length + 0.17, 14.82, 14.97, 0.17, slate, -6.52);

  // The Academy walk faces two unequal wings. Return the limestone
  // over the deep steps of the core and down between the ground-floor
  // lights rather than carrying a ribbon of glass across the service bay.
  const cuts = new Map();
  for (const i of [6, 8, 10]) {
    const f = face(mass, ring[i], ring[i + 1]), n = f.length;
    if (i === 8) {
      stone(formwork, f, 0, n, 0.45, 15.05, 0.18, 1, 5);
      continue;
    }
    const bays = i === 6 ? [[1.53, 5.51], [7.09, n - 1.57]] : [[3.02, 7.68], [10.64, n - 2.78]];
    gallery(mass, surfaces, f, bays, 0.83);
    const reveals = [];
    f.band(0, n, 0, 0.11, 0.103, slate);
    let start = 0;
    for (const [left, right] of bays) {
      stone(formwork, f, start, left, 0.45, 3.43, 0.12, 1, 3);
      reveals.push(...gardenLights(mass, glass, f, left, right));
      start = right;
    }
    stone(formwork, f, start, n, 0.45, 3.43, 0.12, 1, 3);
    cuts.set(ring[i], reveals);
  }
  for (const i of [5, 7, 9]) {
    const cheek = face(mass, ring[i], ring[i + 1]);
    stone(formwork, cheek, 0, cheek.length, 0.45, 14.72, 0.14, 1, 5);
  }

  const ground = entry.flatMap(p => [p, ...(cuts.get(p) ?? [])]);
  mass.block(ground, { top: 3.43, tone: precast, edges: false });
  attic(mass, decks, bank);
}
