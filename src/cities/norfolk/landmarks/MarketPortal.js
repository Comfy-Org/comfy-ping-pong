import { FRONTAGE } from '../materials.js';
import { face } from './StreetFront.js';

const { awnings, bronze, cornice, lintel, masonry, patina, precast, roofs, silver, sky, slate, tires } = FRONTAGE;

// A level lower rail under a bowed fascia. Follow the segmental
// opening back to the spring line so the soffit closes at both ends.
function hood(mass, { rect, band }, x, half, base, rise, front, back) {
  const section = i => {
    const w = Math.max(0.02, half * (1 - i / 12));
    return rect(x - w, x + w, front, back);
  };
  band(x - half, x + half, base - 0.08, base, front + 0.03, bronze, back);
  const height = i => 1 - (1 - i / 12) ** 2;
  for (let i = 0; i < 12; i++) {
    const t = height(i), u = height(i + 1);
    mass.loft(section(i), section(i + 1), base + rise * t, base + rise * u, awnings[0], { cap: i === 11 });
  }
}

// Carry the drive's stone courses across the two narrower side
// openings. The bronze frames sit back behind the rusticated jambs.
function sideBay(mass, f, x, width) {
  const { band, panel } = f;
  const half = width / 2, span = half - 0.48;
  band(x - span, x + span, 0, 3.41, 0.214, tires, 0.1);
  for (const sign of [-1, 1]) {
    const centre = x + sign * span / 2;
    panel(centre - span / 2 + 0.064, centre + span / 2 - 0.064, 0.16, 2.34, slate, 0.226, FRONTAGE.glass);
    const u = x + sign * (half - 0.24);
    band(u - 0.24, u + 0.24, 0, 0.62, 0.347, roofs[1], 0.1);
    for (let i = 0; i < 4; i++) {
      const y = 0.62 + i * 0.705;
      band(u - 0.24, u + 0.24, y, y + 0.68, 0.313, lintel, 0.1);
    }
    const stile = x + sign * 0.128;
    band(stile - 0.018, stile + 0.018, 0.88, 1.41, 0.304, silver, 0.22);
  }
  band(x - span, x + span, 2.34, 2.44, 0.263, bronze, 0.21);
  panel(x - span + 0.06, x + span - 0.06, 2.44, 2.84, FRONTAGE.glass, 0.226);
  hood(mass, f, x, span, 2.93, 0.49, 0.66, 0.18);
}

// Broaden the foot of each brick pier, then roll it back into the
// narrower shaft. The pale returns above follow the deck parapet.
function shoulders(mass, f, eave, shoulder, bayWidth) {
  const { length: w, band, rect } = f;
  const half = 6.1, side = w / 2 + bayWidth - half;
  for (const sign of [-1, 1]) {
    const outside = w / 2 + sign * half;
    const stone = (a, b, ...args) => sign < 0 ? band(outside - b, outside - a, ...args)
      : band(outside + a, outside + b, ...args);
    const step = (shoulder - 0.76 - 5.57) / 10;
    stone(0, side, 5.57, shoulder - 0.76, 0.103, roofs[1], 0.06);
    for (let i = 0; i < 10; i++) {
      const y = 5.57 + i * step;
      stone(0, side, y, y + step - 0.038, 0.147, precast, 0.096);
    }
    stone(0, side, shoulder - 0.76, shoulder - 0.54, 0.36, cornice, 0.06);
    stone(0, side, shoulder - 0.54, shoulder, 0.49, lintel, 0.06);
    const cheek = d => rect(Math.min(outside, outside + sign * d), Math.max(outside, outside + sign * d), 0.16, 0.09);
    stone(0, 1.14, 5.57, 10.34, 0.16, masonry[0], 0.09);
    // Continue the running bond across the narrow flares. Stagger
    // the cut bricks against the quirk at the edge of the shaft.
    const start = Math.min(outside, outside + sign * 1.14);
    for (let row = 0; row < 65; row++) {
      const y = 5.57 + row * 0.88 / 12;
      for (let col = 0; col < 6; col++) {
        const l = col * 0.22 - (row % 2) * 0.11;
        const r = Math.min(1.14, l + 0.22);
        if (r <= l) break;
        // Let the backing show for full-tone bricks. Vary the cut
        // by row and column so the mortar never reads as a diagonal.
        const shade = (col * 27 + row * 19 + row * col * 17 + 32) % 38;
        if (shade < 19) f.panel(start + Math.max(0, l) + 0.004, start + r - 0.004,
          y + 0.005, y + 0.071, masonry[0], 0.178, masonry[2]);
      }
    }
    stone(0, 1.14, 10.33, 10.45, 0.26, cornice, 0.15);
    const arc = t => cheek(1.14 - Math.sqrt(1 - (1 - t) ** 2) * 1.12);
    for (let i = 0; i < 8; i++) {
      mass.loft(arc(i / 8), arc((i + 1) / 8), 10.34 + i * 0.15, 10.49 + i * 0.15, masonry[0]);
    }
    // Project each capital past the glazing header. The outermost
    // shelf returns down the long side of the pitched copper roof.
    stone(-3.06, 0.09, eave - 1.46, eave - 1.25, 0.42, lintel, -0.22);
    stone(-3.13, 0.15, eave - 1.25, eave - 1.11, 0.5, cornice, -0.22);
    stone(-3.13, 0.15, eave - 1.11, eave - 0.27, 0.56, precast, -0.22);
    stone(-3.19, 0.21, eave - 0.27, eave - 0.11, 0.68, lintel, -0.28);
    stone(-3.27, 0.32, eave - 0.11, eave + 0.21, 0.83, cornice, -6.38);
    stone(-3.31, 0.38, eave + 0.21, eave + 0.36, 0.92, lintel, -6.48);
    const rake = (r, d, b) => rect(w / 2 + sign * r - 0.16, w / 2 + sign * r + 0.16, d, b);
    mass.loft(rake(5.26, 0.56, 0.25), rake(0.16, 0.56, 0.25), eave + 0.36, eave + 3.1, lintel, { cap: true });
    mass.loft(rake(6.38, 0.86, -6.58), rake(0.16, 0.86, -6.58), eave + 0.48, eave + 3.66, patina,
      { cap: true, soffit: true });
  }
}

// A near-square light over a recessed stone panel. Two rows of
// frosted glass surround the clearer centre on all four sides.
function towerLight({ length: w, band, panel }, head) {
  const a = w / 2 - 3.04, b = w / 2 + 3.04, sill = head - 7.24;
  const dx = (b - a) / 8, dy = (head - sill - 0.12) / 8;
  // Return the belt course around the flared piers. Keep the
  // infill in front of the older sill embedded in the backing wall.
  band(a, b, 5.59, sill - 0.36, 0.209, cornice, -0.09);
  for (const u of [a, b - 0.26]) band(u, u + 0.26, 5.59, sill - 0.36, 0.331, precast, 0.2);
  const pitch = (10.39 - 5.59) / 2;
  for (const y of [5.59, 5.59 + pitch, 10.39]) {
    band(a + 0.26, b - 0.26, y + 0.018, Math.min(y + pitch, sill - 0.36), 0.236, lintel, 0.2);
  }
  band(a, b, sill - 0.36, sill, 0.35, cornice, -0.86);
  band(a, b, sill, sill + 0.12, 0.39, lintel, -0.86);
  panel(a, b, sill, head, patina, -0.48);
  for (let i = 0; i < 8; i++) {
    const x = a + i * dx;
    for (let j = 0; j < 8; j++) {
      const y = sill + 0.12 + j * dy;
      const clear = i >= 2 && i < 6 && j >= 2 && j < 6;
      panel(x + 0.035, x + dx - 0.035, y + 0.036, y + dy - 0.036, clear ? FRONTAGE.windows[1] : sky,
        -0.431, clear ? sky : silver);
    }
  }
}

// Line both lanes back to the first supports. Keep the side kerbs
// behind the building line and run the white edges up to the apron.
function driveLining(mass, { length: w, band, point }) {
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : w;
    const wall = face(mass, point(x, side < 0 ? 0 : -3.88), point(x, side < 0 ? -3.88 : 0));
    wall.band(0, wall.length, 0.03, 0.44, 0.18, cornice);
    for (let i = 0; i < 5; i++) {
      const y = 0.44 + i * 0.67;
      wall.band(0, wall.length, y, y + 0.64, 0.09, i < 2 ? precast : cornice);
    }
    for (const offset of [0.81, w / 2 - 0.45]) {
      const line = w / 2 + side * offset;
      band(line - 0.064, line + 0.064, 0.031, 0.044, 0, lintel, -6.1);
    }
  }
  for (const y of [0.24, 3.39]) band(w / 2 - 0.49, w / 2 + 0.49, y, y + 0.36, -0.71, precast, -1.76);
}

// Use the same two survey points as the flared apron. All distances
// run from the north jamb to the south jamb of the existing drive.
export function marketPortal(mass, gate, garage) {
  const f = face(mass, gate.north, gate.south);
  const { length: w, band } = f;
  const width = Math.hypot(gate.turn[0] - gate.south[0], gate.turn[1] - gate.south[1]);
  const eave = garage.top + 2.44;
  shoulders(mass, f, eave, garage.top + 0.72, width);
  towerLight(f, eave - 1.32);
  for (const x of [-width / 2, w + width / 2]) sideBay(mass, f, x, width);
  driveLining(mass, f);
  hood(mass, f, w / 2, w / 2, 3.79, 1.08, 0.86, -0.28);
  band(-1.25, w + 1.25, 5.09, 5.26, 0.67, cornice, 0.05);
  band(-1.25, w + 1.25, 5.26, 5.59, 0.74, lintel, 0.05);
}
