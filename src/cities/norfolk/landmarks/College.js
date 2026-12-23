import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, cornice, precast, masonry, brick, roofs, slate, recess, silver, bronze } = FRONTAGE;

// A three-bay street end and an eight-bay return above the old store.
// Build the piers and spandrels outside a recessed backing so the sashes
// stay in shadow even when seen almost edge-on from the lamp walk.
function walkerRoof({ mass, brick: bricks }, north, length, width, base, glass, decks) {
  const top = base + 7.96, tone = masonry[2];
  const upper = north.rect(0, length, 0, -width);
  const core = north.rect(0.24, length - 0.24, -0.24, 0.24 - width);
  mass.block(core, { base, top, tone: recess, roof: roofs[1], edges: false });
  roofSheets(decks, core, top + 0.035, 0);
  around(mass, upper, ({ band, point, panel, length: w }, i) => {
    const n = i % 2 ? 3 : 8, pitch = w / n;
    const brickwork = (a, b, y, h) => {
      band(a, b, y, h, 0, tone, -0.26);
      brickFace(bricks, point(a), point(b), h, tone, y, { offset: a, rise: y - base });
    };
    const rows = [base + 0.76, base + 4.45], height = 2.43;
    brickwork(0, w, base, rows[0]);
    brickwork(0, w, rows[0] + height, rows[1]);
    brickwork(0, w, rows[1] + height, top);
    for (const y of rows) {
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * pitch;
        brickwork(j ? x - pitch + 1.34 : 0, x - 1.34, y, y + height);
        brickwork(x - 0.13, x + 0.13, y, y + height);
        for (const centre of [x - 0.735, x + 0.735]) {
          const a = centre - 0.605, b = centre + 0.605;
          panel(a, b, y, y + height, bronze, -0.19);
          glass.panel(point(a + 0.07), point(b - 0.07), y + 0.06, y + height - 0.07,
            FRONTAGE.windows[j % 3], -0.17, FRONTAGE.officeGlass[(i + j) % 4]);
          panel(a, b, y + 1.19, y + 1.26, bronze, -0.13);
          band(a - 0.06, b + 0.06, y - 0.1, y, 0.1, brick[0], -0.21);
        }
      }
      brickwork(w - pitch / 2 + 1.34, w, y, y + height);
    }
    // Raised parapet panels wrap the corners. Carry the stone coping
    // over each step, with a continuous corbel course underneath.
    band(-0.14, w + 0.14, top - 0.36, top - 0.23, 0.14, brick[0]);
    band(-0.22, w + 0.22, top - 0.23, top - 0.1, 0.22, cornice);
    function parapet(a, b, rise) {
      band(a, b, top, top + rise, 0, tone, -0.4);
      brickFace(bricks, point(a), point(b), top + rise, tone, top, { offset: a });
      band(a, b, top + rise, top + rise + 0.11, 0.09, brick[0], -0.48);
    }
    for (let j = 0; j < n; j++) {
      const x = j * pitch;
      parapet(x, x + pitch * 0.19, 0.73);
      parapet(x + pitch * 0.19, x + pitch * 0.81, 0.42);
      parapet(x + pitch * 0.81, x + pitch, 0.73);
    }
  });
}

// The display glass turns onto Freemason, ending in a blind panel.
// The transoms continue across the doors in the centre Granby bay.
function walkerDisplay(glass, f, a, b, entry, blind) {
  const { panel, band } = f;
  const low = entry ? 0.04 : 0.49;
  if (blind) {
    panel(a, b, low, 4.84, cornice, 0.062, precast);
  } else {
    lights(glass, f, a, b, low, 4.84, entry ? 5 : 4, bronze);
  }
  for (const y of entry ? [2.65, 3.72] : [1.54, 2.65, 3.72]) {
    panel(a, b, y, y + 0.065, blind ? brick[0] : silver, 0.091);
  }
  if (entry) band(a, b, 2.6, 2.71, 0.17, lintel);
  for (const x of [a, b]) band(x - 0.12, x + 0.12, 0, 4.86, 0.13, precast);
}

export function walker(granby, { ring, top }, glass, decks) {
  const { mass, brick: bricks } = granby;
  const tone = masonry[1];
  mass.block(ring, { top, tone, roof: roofs[2], edges: false });
  roofSheets(decks, ring, top + 0.035, 1, 1.09);
  const west = face(mass, ring[0], ring[1]), north = face(mass, ring[1], ring[2]);
  const width = west.length * 3 / 5, length = north.length * 8 / 12;
  walkerRoof(granby, north, length, width, top, glass, decks);
  for (const f of [west, north]) {
    const { band, panel, point, length: w } = f;
    const n = f === west ? 5 : 12, pitch = w / n;
    const a = f === west ? w - width : 0, b = f === west ? w : length;
    brickFace(bricks, point(0), point(w), top, tone);
    // Projecting cream belt under the tall block, then a lower coping
    // around the exposed L-shaped deck behind it.
    band(a - 0.23, b + 0.23, top - 0.63, top - 0.46, 0.23, precast);
    band(a - 0.35, b + 0.35, top - 0.46, top - 0.16, 0.35, brick[0]);
    band(a - 0.52, b + 0.52, top - 0.16, top, 0.52, lintel);
    const l = f === west ? 0 : b, r = f === west ? a : w;
    band(l, r, top, top + 0.36, 0, tone, -0.34);
    band(l, r, top + 0.36, top + 0.51, 0.14, precast, -0.46);
    band(0, w, 4.83, 5.01, 0.19, masonry[2]);
    band(0, w, 6.32, 6.5, 0.16, brick[0]);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch, left = j * pitch, right = left + pitch;
      const entry = f === west && j === 2;
      if (!entry) band(left, right, 0, 0.49, 0.09, cornice);
      if (f === west || j < 3) {
        walkerDisplay(glass, f, left + 0.12, right - 0.12, entry, f === north && j === 2);
        // Large terracotta panels wrap the corner above the display glass.
        band(left, right, 5.01, 6.32, 0.055, masonry[2]);
        const tile = pitch / 7;
        for (let k = 0; k < 7; k++) {
          const t = left + k * tile;
          panel(t, t + tile - 0.023, 5.05, 6.28, masonry[0], 0.072, FRONTAGE.awnings[3]);
        }
      } else {
        lights(glass, f, x - 1.04, x + 1.04, 0.79, 4.46, 2, bronze, j);
        for (const y of [1.98, 3.2]) panel(x - 1.04, x + 1.04, y, y + 0.085, silver, 0.11);
        band(x - 1.14, x + 1.14, 0.64, 0.79, 0.17, cornice);
      }
      for (const t of [x - 0.735, x + 0.735]) {
        lights(glass, f, t - 0.605, t + 0.605, 6.96, 9.66, 1, bronze, j);
        panel(t - 0.605, t + 0.605, 8.28, 8.36, bronze, 0.11);
        band(t - 0.66, t + 0.66, 6.84, 6.96, 0.17, brick[0]);
      }
    }
  }
  const f = face(mass, ring[2], ring[3]);
  const { length: w, band, panel } = f;
  brickFace(bricks, ring[2], ring[3], top, tone);
  band(0, w, 0, 0.54, 0.09, cornice);
  band(0, w, 4.26, 4.55, 0.23, masonry[2]);
  band(0, w, top - 0.5, top, 0.32, cornice);
  band(0, w, top, top + 0.91, 0.08, tone, -1.3);
  band(0, w, top + 0.91, top + 1.12, 0.26, lintel, -1.41);
  for (let j = 0; j < 5; j++) {
    const x = w * (j + 0.5) / 5;
    for (const d of [-0.85, 0.85]) windowBay(f, x + d, 1.34, 6.25, 2.47, j);
    if (j < 3) shopWindows(f, x, 4.34, j === 1);
    else {
      panel(x - 2.04, x + 2.04, 0, 3.76, recess, 0.11);
      panel(x - 1.91, x + 1.91, 0, 3.57, slate, 0.14, silver);
      band(x - 2.24, x + 2.24, 3.76, 3.99, 0.41, lintel);
    }
  }
}

// Sweep the blue projecting gallery from the Monticello end of the
// court towards the lobby. Its sill steps up over the two recessed floors.
// The actual brick wall stays on the surveyed chords behind the glass.
function gallery(mass, glass, ring) {
  const centre = [-125.7, 420.6];
  const angle = ([x, z]) => Math.atan2(x - centre[0], centre[1] - z);
  const start = angle(ring[2]), end = angle(ring[7]), bays = 17;
  const at = (i, radius) => {
    const a = start + (end - start) * i / bays;
    return [centre[0] + radius * Math.sin(a), centre[1] - radius * Math.cos(a)];
  };
  const strip = (a, b, front, back) => {
    const arc = r => Array.from({ length: b - a + 1 }, (_, i) => at(a + i, r));
    return [...arc(front), ...arc(back).reverse()];
  };
  const slab = (a, b, base, top, r, tint) => mass.block(strip(a, b, r, 26.25),
    { base, top, tone: tint, roof: tint, edges: false, soffit: true });
  for (const [a, b, base] of [[0, 4, 4.81], [4, bays, 10.26]]) {
    slab(a, b, base, 18.49, 23.94, slate);
    slab(a, b, base - 0.23, base, 23.72, silver);
  }
  slab(0, bays, 18.49, 18.71, 23.68, silver);
  // Open horizontal blades follow the curve on projecting outriggers.
  for (const r of [22.87, 23.14, 23.41, 23.68]) {
    mass.block(strip(0, bays, r, r + 0.14),
      { base: 16.38, top: 16.47, tone: silver, edges: false, soffit: true });
  }
  // Keep all panes in the shared reflection batch. Wrap the thin
  // horizontal rails around the two exposed ends and the step.
  function pane(a, b, first) {
    const wall = face(mass, a, b);
    const w = wall.length;
    for (let k = first; k < 10; k++) {
      const y = 4.81 + 1.365 * k;
      glass.panel(a, b, y, y + 1.32, FRONTAGE.lancet, 0.043, FRONTAGE.officeGlass[2]);
      wall.panel(0, w, y, y + 0.049, silver, 0.063);
    }
    wall.band(-0.033, 0.033, 4.81 + first * 1.365, 18.51, 0.12, silver, -0.08);
  }
  for (let i = 0; i < bays; i++) {
    pane(at(i, 23.94), at(i + 1, 23.94), i < 4 ? 0 : 4);
    const fin = [at(i, 22.83), at(i + 0.064, 22.83), at(i + 0.064, 24), at(i, 24)];
    mass.block(fin, { base: 16.22, top: 16.4, tone: silver, edges: false });
  }
  pane(at(0, 25), at(0, 23.94), 0);
  pane(at(bays, 23.94), at(bays, 25.96), 4);
  const step = face(mass, at(4, 23.94), at(4, 25.9));
  lights(glass, step, 0, step.length, 4.81, 10.25, 2, silver);
}

// The Monticello elevation is mostly solid at street level. A narrow
// stair light rises through three floors beside four banks of steel sash.
function studentFront(mass, bricks, glass, wall, top, tone) {
  const { length: w, band, panel, point } = wall;
  panel(0, w, 0, 5.1, cornice, 0.03);
  for (const [a, b] of [[0, 1.04], [6.94, 10.61], [16.58, w]]) band(a, b, 0, 4.21, 0.32, precast);
  band(0, w, 4.21, 5.13, 0.32, precast);
  band(0, w, 5.13, 5.39, 0.42, lintel);
  for (const y of [4.24, 4.69]) panel(0, w, y, y + 0.045, cornice, 0.34);
  panel(1.43, 6.55, 0, 3.84, recess, 0.04);
  panel(1.76, 6.22, 0, 3.61, slate, 0.06, cornice);
  for (const t of [1.04, 6.55]) band(t, t + 0.39, 0, 4.21, 0.24, lintel);
  band(1.43, 6.55, 3.84, 4.21, 0.24, lintel);
  band(10.61, 16.58, 2.91, 4.21, 0.13, precast);
  lights(glass, wall, 11.18, 16.01, 0, 2.91, 4, slate);
  band(10.22, 16.97, 2.91, 3.12, 2.17, silver);
  band(10.12, 17.07, 3.12, 3.22, 2.26, lintel);
  brickFace(bricks, point(0), point(w), top, tone, 5.39);
  const sash = (x, span, low, high, rows, seed) => {
    const a = x - span / 2, b = x + span / 2;
    lights(glass, wall, a, b, low, high, 3, silver, seed);
    for (let j = 1; j < rows; j++) {
      const y = low + (high - low) * j / rows;
      panel(a, b, y, y + 0.074, silver, 0.1);
    }
    band(a - 0.05, b + 0.05, low - 0.11, low, 0.16, lintel);
  };
  for (let j = 0; j < 4; j++) {
    const x = 2.77 + j * 4.48;
    sash(x, 2.78, 6.26, 8.58, 2, j);
    sash(x, 2.78, 9.94, 12.26, 2, j + 1);
    sash(x, 2.54, 13.25, 17.18, 4, j + 2);
    sash(x, 2.78, 18.78, 20.96, 2, j + 3);
  }
  sash(w - 2.47, 1.82, 9.94, 17.18, 7, 1);
  sash(w - 2.47, 1.82, 18.78, 20.96, 2, 2);
  band(0, w, 17.81, 18.19, 0.21, lintel);
  band(0, w, top - 0.58, top - 0.15, 0.28, lintel);
  band(-0.25, w + 0.25, top - 0.15, top + 0.21, 0.49, silver, -0.5);

  // Two offset roof screens, with the longer one facing the theatre.
  for (const [a, b, d] of [[0.34, 18.42, -0.41], [18.42, w - 0.34, -1.26]]) {
    const screen = wall.rect(a, b, d, -10);
    mass.block(screen, { base: top, top: top + 2.72, tone: cornice, roof: roofs[1] });
    around(mass, screen, f => {
      for (let i = 0; i < 9; i++) {
        const y = top + 0.28 + 0.27 * i;
        f.panel(0, f.length, y, y + 0.2, silver, 0.04);
      }
      f.band(0, f.length, top + 2.67, top + 2.81, 0.09, silver, -0.18);
    });
  }
}

export function studentCenter(mass, bricks, { ring }, glass) {
  const top = 22.1, low = 12.27, tone = masonry[1];
  const upper = [...ring.slice(0, 10), [-148.83, 380.1], ...ring.slice(13)];
  mass.block(ring, { top: low, tone, roof: roofs[1] });
  mass.block(upper, { base: low, top, tone, roof: roofs[0] });
  gallery(mass, glass, ring);
  around(mass, ring, (wall, i) => {
    const { length: w, point, band } = wall;
    if (i === 0) return studentFront(mass, bricks, glass, wall, top, tone);
    if (w < 1.2) return;
    const h = i <= 8 || i >= 13 ? top : low;
    const arc = i >= 2 && i <= 6;
    const entry = i === 8;
    if (arc || entry) {
      const count = Math.max(1, Math.round(w / 3.12));
      const pitch = w / count;
      band(0, w, 0, 10.31, 0.065, precast);
      for (let j = 0; j < count; j++) {
        const a = j * pitch + 0.19, b = (j + 1) * pitch - 0.19;
        const doors = entry && Math.abs((a + b - w) / 2) < 5;
        const inset = face(mass, point(a, 0.07), point(b, 0.07));
        lights(glass, inset, 0, b - a, doors ? 0.08 : 0.35, 4.41, 3, slate, j);
        inset.panel(0, b - a, 3.12, 3.25, silver, 0.09);
        if (doors) {
          inset.band(-0.05, b - a + 0.05, 2.72, 2.94, 0.31, slate);
          inset.panel(0, b - a, 0, 0.29, silver, 0.12);
          for (const t of [0, (b - a) / 2, b - a]) inset.band(t - 0.06, t + 0.06, 0, 2.72, 0.18, silver);
        }
        lights(glass, inset, 0, b - a, 5.34, 8.86, 3, slate, j + 2);
        inset.panel(0, b - a, 7.8, 7.9, silver, 0.09);
        band(a - 0.38, a, 0, 10.22, 0.26, precast);
      }
      band(0, w, 4.48, 4.81, 0.31, lintel);
      band(0, w, 9.71, 10.31, 0.33, cornice);
      if (entry) {
        // The full-height glazed lobby turns into the lower end of
        // the gallery. Carry its mullions up past the entrance canopy.
        const lobby = face(mass, point(0, 1.34), point(7.42, 1.34));
        band(0, 7.42, 4.53, 18.5, 1.34, slate);
        const end = face(mass, point(7.42, 1.34), point(7.42));
        for (let k = 0; k < 10; k++) {
          const y = 4.81 + k * 1.365;
          lights(glass, end, 0, end.length, y, y + 1.36, 1, silver, k);
        }
        for (let k = 0; k < 10; k++) {
          const y = 4.81 + k * 1.365;
          lights(glass, lobby, 0, 7.42, y, y + 1.36, 6, silver, k);
        }
        for (const y of [4.52, 9.94, 13.91, 18.41]) band(0, 7.48, y, y + 0.27, 1.56, slate);
        band(7.42, w, 10.3, 18.35, 0.08, tone);
        brickFace(bricks, point(7.42, 0.08), point(w, 0.08), 18.35, tone, 10.3);
        const back = face(mass, point(7.42, 0.08), point(w, 0.08));
        for (let j = 0; j < 4; j++) {
          const x = (j + 0.5) * back.length / 4;
          for (const y of [10.79, 14.87]) lights(glass, back, x - 1.21, x + 1.21, y, y + 2.91, 3, silver, j);
        }
        band(3.4, w - 2, 3.96, 4.27, 2.92, slate);
        band(3.27, w - 1.87, 4.27, 4.42, 3.06, silver);
      }
    } else {
      band(0, w, 0, 4.51, 0.045, precast);
      band(0, w, 4.51, 4.78, 0.24, lintel);
    }
    brickFace(bricks, point(0), point(w), h, tone, arc || entry ? 18.34 : 4.72);
    const n = Math.max(1, Math.round(w / 4.17)), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (!arc && !entry && dx > 2.3) {
        shopWindows(wall, x, dx - 0.65, false);
        for (let k = 0; k < (h === top ? 3 : 2); k++) {
          windowBay(wall, x, Math.min(2.28, dx - 0.6), 5.52 + k * 4.08, 2.6, k + j);
        }
      }
      if (h === top) windowBay(wall, x, Math.min(2.29, dx - 0.52), 18.42, 2.39, j);
    }
    band(0, w, h - 0.58, h - 0.15, 0.28, lintel);
    band(-0.25, w + 0.25, h - 0.15, h + 0.21, 0.49, silver, -0.5);
    if (h === top) band(0, w, 17.81, 18.19, 0.21, lintel);
  });
  // The end wall looks over the lower Granby roof.
  for (const i of [9, 10]) {
    const wall = face(mass, upper[i], upper[i + 1]);
    const { length, point, band } = wall;
    brickFace(bricks, point(0), point(length), top, tone, low);
    band(0, length, top - 0.31, top + 0.21, 0.49, silver, -0.52);
    for (let j = 0; j < 3; j++) {
      for (const y of [13.68, 18.42]) windowBay(wall, (j + 0.5) * length / 3, 2.24, y, 2.39, j);
    }
  }
  const east = face(mass, ring[0], ring[1]);
  east.band(2.1, 11.8, top, top + 2.21, -8.9, cornice, -25);
  east.band(1.9, 12, top + 2.21, top + 2.46, -8.7, slate, -25.2);
}
