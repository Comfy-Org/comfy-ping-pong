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

// The gallery hangs one storey lower at the east end. Follow the
// court's radial paving, then continue tangentially over the lobby.
function gallery(mass, glass, ring) {
  const bend = 18, bays = 32;
  const arc = Math.atan2(ring[2][0] + 125.7, 420.6 - ring[2][1]);
  const at = (i, d = 0) => {
    if (i > bend) {
      const t = (i - bend) * 1.4;
      return [-125.7 - t, 397.16 + d + 0.015 * t];
    }
    const a = arc * (1 - i / bend), r = 23.44 - d;
    return [-125.7 + r * Math.sin(a), 420.6 - r * Math.cos(a)];
  };
  const slab = (a, b, y, top, d, tone) => {
    const row = depth => Array.from({ length: b - a + 1 }, (_, i) => at(a + i, depth));
    mass.block([...row(d), ...row(-3.1).reverse()], { base: y, top, tone, edges: false, soffit: true });
  };
  const split = 5;
  for (const [a, b, y] of [[0, split, 4.86], [split, bays, 10.24]]) {
    slab(a, b, y - 0.22, y, 0.08, bronze);
    slab(a, b, y, 18.08, 0, slate);
  }
  slab(0, bays, 18.08, 18.25, 0.12, silver);

  // Blue spandrels hide the slab edges. Carry the brighter vision
  // glass and narrower transoms around the exposed returns as well.
  function curtain(a, b, full) {
    const { band, length: w } = face(mass, a, b);
    const bottom = full ? 4.86 : 10.24;
    const rail = y => band(0, w, y - 0.033, y + 0.033, 0.097, silver);
    const pane = (y, h, low, high) => glass.panel(a, b, y, h, low, 0.051, high);
    if (full) {
      pane(bottom, 6.12, FRONTAGE.lancet, FRONTAGE.patina);
      pane(6.12, 10.24, FRONTAGE.officeGlass[0], FRONTAGE.sky);
      for (const y of [6.12, 7.21, 8.64]) rail(y);
    }
    pane(10.24, 11.54, FRONTAGE.lancet, FRONTAGE.patina);
    pane(11.54, 16.69, FRONTAGE.officeGlass[0], FRONTAGE.sky);
    pane(16.69, 18.08, FRONTAGE.lancet, FRONTAGE.officeGlass[1]);
    for (const y of [10.24, 11.54, 12.81, 14.13, 15.42, 16.69]) rail(y);
    band(-0.041, 0.041, bottom, 18.09, 0.147, silver, -0.04);
  }
  for (let i = 0; i < bays; i++) {
    curtain(at(i), at(i + 1), i < split);
    // Each projecting sun screen has its own open ends and two
    // outriggers. Narrow the screens along the straight run.
    if (i % 2 === 0) {
      const width = i < bend ? 1.86 : 1.74;
      for (let j = 0; j < 6; j++) {
        const d = 0.27 + j * 0.29;
        const blade = face(mass, at(i + 0.04, d), at(i + width, d));
        blade.band(0, blade.length, 15.89, 15.97, 0.16, precast);
      }
      for (const j of [i + 0.09, i + width - 0.05]) {
        const arm = face(mass, at(j), at(j, 1.98));
        arm.band(0, arm.length, 15.72, 15.91, 0.06, silver, -0.06);
      }
    }
  }
  curtain(at(0, -1.48), at(0), true);
  curtain(at(split), at(split, -2.2), true);
  curtain(at(bays), at(bays, -1.65), false);
}

// Set the two-storey vestibule back into the brick wing. Its outer
// frame carries the overhang without putting posts in the through walk.
function lobby(mass, glass, wall) {
  const { point, band, length: w } = wall;
  const { lancet, officeGlass, sky } = FRONTAGE;
  const inner = face(mass, point(10, -1.12), point(20.4, -1.12));
  const grid = (f, n, doors) => {
    const step = f.length / n;
    for (let i = 0; i < n; i++) {
      const a = step * i, b = a + step;
      const entry = doors && i >= 2 && i < 6;
      const pane = (y, h, tint) => glass.panel(f.point(a), f.point(b), y, h, tint, 0.046, sky);
      pane(0.07, 2.78, entry ? recess : officeGlass[0]);
      pane(2.78, 4.28, lancet);
      pane(4.28, 5.42, slate);
      pane(5.42, 10.04, officeGlass[1]);
      f.band(a - 0.048, a + 0.048, 0, 10.04, 0.15, silver);
      if (entry) f.band(b - 0.19, b - 0.13, 0.82, 1.55, 0.18, silver);
    }
    for (const y of [2.78, 4.28, 5.42, 7.04, 8.71]) f.band(0, f.length, y, y + 0.08, 0.14, silver);
  };
  grid(inner, 8, true);
  grid(face(mass, point(10), point(10, -1.12)), 1, false);
  grid(face(mass, point(20.4, -1.12), point(20.4)), 1, false);
  band(10, 20.4, 10, 10.4, 0, slate, -1.14);
  for (const t of [10, 17.12, 20.4]) {
    band(t - 0.12, t + 0.12, 0, 10.29, 0.21, cornice, -0.22);
    band(t - 0.12, t + 0.12, 4.2, 4.47, 1.51, cornice, -1.12);
    band(t - 0.12, t + 0.12, 4.47, 10.26, 1.51, cornice, 1.29);
  }
  for (const y of [4.2, 9.71]) band(10, 20.4, y, y + 0.25, 1.51, cornice, 1.24);
  for (let i = 0; i < 13; i++) {
    const t = 10.32 + i * 0.54;
    band(t, t + 0.08, 4.41, 9.74, 1.47, silver, 1.09);
  }
  band(11.94, 18.48, 3.25, 3.47, 2.58, bronze, -1.12);
  band(11.86, 18.56, 3.47, 3.54, 2.68, precast, -1.12);
  for (const [a, b, count] of [[0, 10, 4], [20.4, w, 1]]) {
    band(a, b, 0, 10.1, 0.046, cornice);
    const f = face(mass, point(a, 0.06), point(b, 0.06));
    for (let j = 0; j < count; j++) {
      const t = j * (b - a) / count, end = (j + 1) * (b - a) / count;
      lights(glass, f, t + 0.16, end - 0.16, 0.34, 4.35, 2, silver, j);
      lights(glass, f, t + 0.16, end - 0.16, 5.52, 8.89, 2, silver, j);
      for (const y of [3.02, 7.98]) f.panel(t, end, y, y + 0.08, silver, 0.12);
      f.band(t, t + 0.22, 0, 10, 0.23, precast);
    }
  }
}

// The Monticello elevation is mostly solid at street level. A narrow
// stair light rises through three floors beside four banks of steel sash.
function studentFront(mass, bricks, glass, decks, wall, top, tone) {
  const { length: w, band, panel, point } = wall;
  panel(0, w, 0, 5.1, cornice, 0.03);
  for (const [a, b] of [[0, 1.04], [6.94, 10.61], [16.58, w]]) band(a, b, 0, 4.21, 0.32, precast);
  band(0, w, 4.21, 5.13, 0.32, precast);
  band(0, w, 5.13, 5.39, 0.42, lintel);
  for (const y of [4.24, 4.69]) panel(0, w, y, y + 0.045, cornice, 0.34);
  panel(1.43, 6.55, 0, 3.84, recess, 0.04);
  for (let j = 0; j < 8; j++) {
    const y = j * 0.45;
    panel(1.67, 6.31, y, y + 0.43, slate, 0.09, cornice);
  }
  for (const t of [1.04, 6.55]) band(t, t + 0.39, 0, 4.21, 0.24, lintel);
  band(1.43, 6.55, 3.84, 4.21, 0.24, lintel);
  for (const t of [10.61, 16.01]) band(t, t + 0.57, 0, 4.21, 0.24, lintel);
  lights(glass, wall, 11.18, 16.01, 3.22, 4.21, 4, slate);
  band(11.18, 16.01, 2.19, 2.28, 0.11, silver);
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
    roofSheets(decks, screen, top + 2.76, 0);
    around(mass, screen, f => {
      for (let i = 0; i < 9; i++) {
        const y = top + 0.28 + 0.27 * i;
        f.panel(0, f.length, y, y + 0.2, silver, 0.04);
      }
      f.band(0, f.length, top + 2.67, top + 2.81, 0.09, silver, -0.18);
    });
  }
}

export function studentCenter(mass, bricks, { ring }, glass, decks) {
  const top = 22.1, low = 12.27, tone = masonry[1];
  const upper = [...ring.slice(0, 10), [-148.83, 380.1], ...ring.slice(13)];
  const courtWall = face(mass, ring[8], ring[9]);
  const lower = [...ring.slice(0, 9), courtWall.point(10), courtWall.point(10, -1.12),
    courtWall.point(20.4, -1.12), courtWall.point(20.4), ...ring.slice(9)];
  mass.block(lower, { top: low, tone, roof: roofs[1], edges: false });
  mass.block(upper, { base: low, top, tone, roof: roofs[0], edges: false });
  roofSheets(decks, upper, top + 0.036, 0);
  roofSheets(decks, [...ring.slice(9, 13), upper[10]], low + 0.036, 1);
  lobby(mass, glass, courtWall);
  gallery(mass, glass, ring);
  around(mass, ring, (wall, i) => {
    const { length: w, point, band } = wall;
    if (i === 0) return studentFront(mass, bricks, glass, decks, wall, top, tone);
    if (w < 1.2) return;
    const h = i <= 8 || i >= 13 ? top : low;
    const arc = i >= 2 && i <= 6;
    const entry = i === 8;
    if (arc) {
      const count = Math.max(1, Math.round(w / 3.12));
      const pitch = w / count;
      band(0, w, 0, 10.31, 0.065, precast);
      for (let j = 0; j < count; j++) {
        const a = j * pitch + 0.19, b = (j + 1) * pitch - 0.19;
        const inset = face(mass, point(a, 0.07), point(b, 0.07));
        lights(glass, inset, 0, b - a, 0.35, 4.41, 3, slate, j);
        inset.panel(0, b - a, 3.12, 3.25, silver, 0.09);
        lights(glass, inset, 0, b - a, 5.34, 8.86, 3, slate, j + 2);
        inset.panel(0, b - a, 7.8, 7.9, silver, 0.09);
        band(a - 0.38, a, 0, 10.22, 0.26, precast);
      }
      band(0, w, 4.48, 4.81, 0.31, lintel);
      band(0, w, 9.71, 10.31, 0.33, cornice);
    } else if (entry) {
      // The gallery leaves the last brick bay visible over the portal.
      brickFace(bricks, point(19.6), point(w), 18.34, tone, 10.18);
      for (const y of [10.89, 14.75]) lights(glass, wall, 20.38, 22.64, y, y + 2.87, 2, silver);
    } else {
      band(0, w, 0, 4.51, 0.045, precast);
      band(0, w, 4.51, 4.78, 0.24, lintel);
    }
    brickFace(bricks, point(0), point(w), h, tone, arc || entry ? 18.34 : 4.72);
    const n = Math.max(1, Math.round(w / 4.17)), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (!arc && !entry && dx > 2.3) {
        if (h === low) {
          const a = x - dx * 0.35, b = x + dx * 0.35;
          lights(glass, wall, a, b, 0.47, 4.18, 3, bronze, j);
          for (const y of [2.92, 3.53]) band(a, b, y, y + 0.07, 0.12, silver);
          band(a - 0.09, b + 0.09, 0.33, 0.47, 0.21, lintel);
          band(x - dx / 2, a - 0.09, 0, 4.51, 0.18, precast);
        } else {
          shopWindows(wall, x, dx - 0.65, false);
        }
        for (let k = 0; k < (h === top ? 3 : 2); k++) {
          windowBay(wall, x, Math.min(2.28, dx - 0.6), 5.52 + k * 4.08, 2.6, k + j);
        }
      }
      if (h === top) windowBay(wall, x, Math.min(2.29, dx - 0.52), 18.42, 2.39, j);
    }
    band(0, w, h - 0.53, h + 0.38, 0.19, cornice, -0.34);
    band(-0.09, w + 0.09, h + 0.38, h + 0.51, 0.27, precast, -0.41);
    if (h === top && !arc && !entry) band(0, w, 17.81, 18.19, 0.21, lintel);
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
  roofSheets(decks, east.rect(1.9, 12, -8.7, -25.2), top + 2.49, 1);
  for (let j = 0; j < 7; j++) {
    const y = top + 0.22 + 0.27 * j;
    east.band(2, 12, y, y + 0.19, -24.96, silver, -25.11);
    east.band(11.98, 12.11, y, y + 0.19, -9.2, silver, -25.11);
  }
}
