import { curtain } from './BoushGateway.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, masonry, brick, roofs, slate, recess, silver, bronze } = FRONTAGE;

// Walker's two brick colours meet at the projecting stone belt. The
// continuous display windows turn the corner onto East Freemason.
export function walker({ mass, brick: bricks }, { ring, top }, glass) {
  const tone = masonry[1];
  mass.block(ring, { top, tone, roof: roofs[2] });
  for (let i = 0; i < 3; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    const { length: w, band, panel } = f;
    brickFace(bricks, ring[i], ring[i + 1], top, tone);
    if (i) band(0, w, 0, 0.54, 0.09, cornice);
    else {
      band(0, w * 0.4, 0, 0.54, 0.09, cornice);
      band(w * 0.6, w, 0, 0.54, 0.09, cornice);
    }
    if (i < 2) {
      const n = i ? 12 : 5, dx = w / n;
      const end = i ? 31.2 : w;
      band(-0.2, end, top - 0.55, top - 0.37, 0.29, masonry[2]);
      band(-0.43, end, top - 0.37, top - 0.12, 0.43, precast);
      band(-0.56, end, top - 0.12, top, 0.56, lintel);
      if (i) band(end, w, top, top + 0.26, 0.29, cornice, -0.35);
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * dx;
        const a = j * dx + 0.16, b = a + dx - 0.32;
        if (!i || j === 0) {
          const entry = !i && j === 2;
          lights(glass, f, a, b, entry ? 0.03 : 0.55, 4.86, entry ? 5 : 3, slate, j);
          for (const y of entry ? [2.66, 3.69] : [1.48, 2.66, 3.69]) panel(a, b, y, y + 0.075, silver, 0.11);
          if (entry) {
            band(a, b, 2.6, 2.71, 0.17, lintel);
            for (let k = 1; k <= 4; k++) {
              const t = a + k * (b - a) / 5;
              band(t - 0.055, t + 0.055, 0, 2.6, 0.14, silver);
            }
          }
          band(a - 0.16, a, 0, 4.87, 0.14, precast);
          band(b, b + 0.16, 0, 4.87, 0.14, precast);
        } else {
          lights(glass, f, x - 1.16, x + 1.16, 0.79, 4.46, 2, bronze, j);
          band(x - 1.28, x + 1.28, 0.64, 0.79, 0.21, precast);
        }
        pairedLights(glass, f, x, 6.71, 2.91, j);
      }
      band(0, w, 4.86, 5.09, 0.21, masonry[2]);
      band(0, w, 6.32, 6.51, 0.13, masonry[0]);
      continue;
    }
    // Lower, warmer service wing at Freemason with paired punched
    // openings and a recessed loading bay below a stepped parapet.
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
  walkerRoof(mass, bricks, ring, top, glass);
}

function pairedLights(glass, wall, centre, y, height, seed) {
  for (const d of [-0.79, 0.79]) {
    const x = centre + d;
    lights(glass, wall, x - 0.67, x + 0.67, y, y + height, 1, bronze, seed);
    wall.panel(x - 0.67, x + 0.67, y + 1.34, y + 1.42, silver, 0.11);
    wall.band(x - 0.75, x + 0.75, y - 0.12, y, 0.2, cornice);
  }
}

// Walker's Granby end rises two floors above the long Freemason wing.
// Keep the department store's close pairs of lights in the tall brick bays.
function walkerRoof(mass, bricks, ring, base, glass) {
  const west = face(mass, ring[0], ring[1]);
  const upper = west.rect(0.18, west.length - 0.13, -0.09, -31.2);
  const top = 19.52;
  mass.block(upper, { base, top, tone: masonry[2], roof: roofs[1] });
  around(mass, upper, (wall, i) => {
    const { length, band, point } = wall;
    brickFace(bricks, point(0), point(length), top, masonry[2], base);
    const n = i % 2 ? 6 : 5, pitch = length / n;
    for (let j = 0; j < n; j++) {
      for (const y of [12.11, 15.82]) pairedLights(glass, wall, (j + 0.5) * pitch, y, 2.53, j);
    }
    band(0, length, top - 0.57, top - 0.38, 0.17, brick[0]);
    band(-0.28, length + 0.28, top - 0.22, top, 0.29, precast, -0.48);
    band(0, length, top, top + 0.48, 0.03, masonry[2], -0.39);
    band(-0.1, length + 0.1, top + 0.48, top + 0.61, 0.13, cornice, -0.48);
  });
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

// Four lab floors behind broad window grids. The raised stair tower
// and its projecting pale cap mark the corner above the Granby entry.
export function andrews(mass, bricks, { ring }) {
  const top = 17.47;
  brickBlock(mass, bricks, ring, top, brick[0]);
  around(mass, ring, (wall, i) => {
    const { length: w, band } = wall;
    if (w < 1.65) return;
    const street = i === 1 || i >= 7;
    if (i === 12 || i === 9 || i === 10) {
      if (i === 12) {
        for (const side of [-1, 1]) shopWindows(wall, w / 2 + side * w / 4, w / 2 - 0.28, true);
        curtain(wall, 0.03, w - 0.03, 4.56, 16.94, Math.ceil(w), 9, 0.12);
      } else curtain(wall, 0.03, w - 0.03, 0.12, 16.94, Math.ceil(w), 12, 0.12);
      for (const y of [4.3, 8.49, 12.65, 16.9]) band(-0.17, w + 0.17, y, y + 0.4, 0.36, lintel);
      for (const x of [0, w - 0.21]) band(x, x + 0.21, 0, top, 0.21, lintel);
      return;
    }
    const n = Math.max(1, Math.round(w / 6.4)), dx = w / n;
    band(0, w, 0, 0.67, 0.11, cornice);
    for (const y of [4.33, 8.49, 12.65, 16.81]) band(0, w, y, y + 0.31, 0.23, lintel);
    for (let j = 0; j < n; j++) {
      const l = dx * j + 0.53, r = dx * (j + 1) - 0.53;
      if (street) curtain(wall, l, r, 0.14, 4.31, Math.ceil(r - l), 3, 0.11);
      else windowBay(wall, (l + r) / 2, r - l, 1.06, 2.66, j, 0, 4);
      for (let k = 0; k < 3; k++) {
        const y = 5.08 + k * 4.16;
        curtain(wall, l, r, y, y + 2.95, Math.ceil(r - l), 3, 0.08);
      }
    }
    band(-0.19, w + 0.19, top - 0.05, top + 0.21, 0.4, lintel, -0.32);
    if (street) band(0, w, 16.48, 16.78, 1.12, slate);
  });
  const front = face(mass, ring[7], ring[8]);
  const entry = face(mass, ring[12], ring[0]);
  const tower = entry.rect(0.04, entry.length - 0.04, 0.11, -9.53);
  mass.block(tower, { base: top, top: 22.51, tone: lintel, roof: roofs[2] });
  around(mass, tower, ({ length: w, band, panel }) => {
    for (const d of [-0.99, 0, 0.99]) panel(w / 2 + d - 0.21, w / 2 + d + 0.21, 18.02, 21.16, slate, 0.036);
    band(-0.38, w + 0.38, 21.97, 22.33, 0.39, cornice, -0.31);
    band(-1.13, w + 1.13, 22.33, 22.66, 1.14, lintel, -0.51);
  });
  entry.band(-0.45, entry.length + 0.45, 4.12, 4.45, 2.54, slate);
  entry.band(-0.55, entry.length + 0.55, 4.45, 4.61, 2.66, lintel);
  front.band(3.21, 12.17, top, top + 1.94, -17, roofs[1], -33.41);
  front.band(2.89, 12.49, top + 1.94, top + 2.17, -16.78, silver, -33.63);
}
