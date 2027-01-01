import { Color } from 'three';
import { FRONTAGE } from '../materials.js';
import { face } from './StreetFront.js';
import { tube } from './NauticusSteel.js';

const { awnings, bronze, cornice, lintel, masonry, patina, precast, roofs, silver, sky, slate, tires } = FRONTAGE;

// Bowed fabric over a dark metal frame. The front valance is
// shallow enough to see the cross rails and stays from the street.
function hood(mass, { rect, band }, x, half, base, rise, front, back) {
  const drive = half > 2, n = drive ? 12 : 6;
  const hem = drive ? 0.22 : 0.12, width = drive ? 0.12 : 0.064;
  const claret = new Color(awnings[0]).lerp(new Color(bronze), 0.24);
  const height = t => base + rise * (1 - t * t);
  for (const sign of [-1, 1]) {
    // Keep the fold centred on the same parabola across each pitch.
    const strip = (t, w, a, b) => {
      const mid = x + sign * (half - width / 2) * t;
      return rect(mid - w / 2, mid + w / 2, a, b);
    };
    for (let j = 0; j < n; j++) {
      const t = 1 - j / n, u = 1 - (j + 1) / n;
      const rail = (w, a, b, lift, tone) => mass.loft(strip(t, w, a, b), strip(u, w, a, b),
        height(t) + lift, height(u) + lift, tone, { cap: j === n - 1, soffit: j === 0 });
      rail(width, front, back, 0, awnings[0]);
      rail(width * 1.14, front + 0.028, front - 0.045, 0.018, claret);
      for (const edge of [back + 0.08, front - 0.06]) {
        rail(width, edge, edge - 0.08, -hem, bronze);
      }
      // The deep valance closes only the street edge of the hood.
      if (sign < 0) {
        const fascia = t => rect(x - half * t, x + half * t, front - 0.01, front - 0.07);
        mass.loft(fascia(t), fascia(Math.max(0.001, u)), height(t), height(u),
          awnings[0], { cap: j === n - 1 });
      }
      if (j && j % 2 === 0) {
        const mid = x + sign * (half - width / 2) * t;
        band(mid - 0.036, mid + 0.036, height(t) - hem, height(t), front - 0.08, bronze, back);
      }
    }
  }
  for (const end of [x - half, x + half - width]) {
    band(end, end + width, base - hem, base, front - 0.07, bronze, back);
  }
  band(x - half, x + half, base - hem, base, front - 0.01, claret, front - 0.07);
  band(x - half, x + half, base - hem - 0.044, base - hem, front, bronze, front - 0.14);
  band(x - 0.05, x + 0.05, base + rise - hem, base + rise, front - 0.08, bronze, back);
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
  for (const sign of [-1, 1]) {
    const jamb = x + sign * (span - 0.052);
    band(jamb - 0.052, jamb + 0.052, 0.08, 2.92, 0.29, bronze, 0.21);
    const a = x + sign * span / 2;
    band(a - span / 2 + 0.06, a + span / 2 - 0.06, 0.045, 0.19, 0.256, cornice, 0.21);
  }
  band(x - 0.041, x + 0.041, 0.08, 2.92, 0.272, bronze, 0.21);
  band(x - span, x + span, 2.84, 2.94, 0.31, bronze, 0.21);
  hood(mass, f, x, span, 2.98, 0.49, 0.93, 0.18);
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
  }
}

// Join both capitals across the light. The rear of the pediment
// sits on the deck headhouse. Fold the exposed rakes and standing
// seams back to the same ridge so the corner views see one roof.
function pediment(mass, { length, band, rect }, eave) {
  const x = length / 2;
  const course = (r, y, h, out, back, tone) =>
    band(x - r, x + r, eave + y, eave + y + h, out, tone, back);
  course(6.26, -0.27, 0.16, 0.685, -0.28, lintel);
  course(6.37, -0.11, 0.12, 0.78, -6.36, cornice);
  course(6.48, 0.01, 0.22, 0.93, -6.48, lintel);
  course(6.49, 0.23, 0.12, 0.88, -6.5, precast);
  const metal = new Color(patina).lerp(new Color(slate), 0.53);
  for (const sign of [-1, 1]) {
    const rake = (span, y, rise, width, out, back, tone) => {
      const run = r => rect(x + sign * r - width / 2, x + sign * r + width / 2, out, back);
      mass.loft(run(span), run(0), eave + y, eave + y + rise, tone, { cap: true, soffit: true });
    };
    rake(5.39, 0.35, 2.7, 0.28, 0.54, 0.24, lintel);
    rake(5.87, 0.35, 2.94, 0.36, 0.8, 0.25, cornice);
    rake(6.18, 0.35, 3.09, 0.39, 0.88, 0.25, lintel);
    rake(6.48, 0.35, 3.24, 0.42, 0.99, -6.56, precast);
    rake(6.59, 0.45, 3.295, 0.21, 1.05, -6.62, metal);
    for (let j = 0; j <= 12; j++) {
      const d = 1.02 - 7.61 * j / 12;
      rake(6.59, 0.51, 3.295, 0.14, d + 0.026, d - 0.026, patina);
    }
  }
  course(0.184, 3.69, 0.15, 1.08, -6.65, metal);
  course(0.119, 3.84, 0.048, 1.08, -6.65, patina);
}

// A near-square light over a recessed stone panel. Two rows of
// frosted glass surround the clearer centre on all four sides.
function towerLight(mass, { length: w, band, panel, rect }, head) {
  const a = w / 2 - 3.04, b = w / 2 + 3.04, sill = head - 7.24;
  const start = a + 0.102, bottom = sill + 0.12, top = head - 0.125;
  const dx = (b - a - 0.204) / 8, dy = (top - bottom) / 8;
  // Return the belt course around the flared piers. Keep the
  // infill in front of the older sill embedded in the backing wall.
  band(a, b, 5.59, sill - 0.36, 0.209, cornice, -0.09);
  for (const u of [a, b - 0.26]) band(u, u + 0.26, 5.59, sill - 0.36, 0.331, precast, 0.2);
  const pitch = (10.39 - 5.59) / 2;
  for (const y of [5.59, 5.59 + pitch, 10.39]) {
    band(a + 0.26, b - 0.26, y + 0.018, Math.min(y + pitch, sill - 0.36), 0.236, lintel, 0.2);
  }
  band(a, b, sill - 0.36, sill, 0.35, cornice, -0.86);
  const cap = d => rect(a, b, d, -0.86);
  mass.loft(cap(0.39), cap(0.39), sill, sill + 0.062, lintel, { soffit: true });
  mass.loft(cap(0.39), cap(-0.31), sill + 0.062, bottom, precast, { cap: true });
  // Flush, milky outer lights surround a cooler central field.
  // The frame returns to the inset grid on all four sides.
  const frost = new Color(sky).lerp(new Color(lintel), 0.44);
  const clearGlass = new Color(FRONTAGE.windows[1]).lerp(new Color(silver), 0.34);
  for (const x of [a, b - 0.102]) band(x, x + 0.102, sill, head, 0.105, precast, -0.52);
  band(a, b, head - 0.125, head, 0.16, lintel, -0.52);
  panel(a, b, sill, head, patina, -0.48);
  // The pressure caps stand proud of the panes. Bring the frame
  // around the clearer centre forward by one more step.
  for (let i = 0; i <= 8; i++) {
    const x = start + i * dx, y = bottom + i * dy;
    band(x - 0.034, x + 0.034, bottom, top, -0.357, patina, -0.48);
    band(start, b - 0.102, y - 0.034, y + 0.034, -0.369, patina, -0.48);
    if (i === 2 || i === 6) {
      band(x - 0.048, x + 0.048, bottom + 2 * dy - 0.048, bottom + 6 * dy + 0.048, -0.305, patina, -0.431);
      band(start + 2 * dx, start + 6 * dx, y - 0.048, y + 0.048, -0.316, patina, -0.431);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = start + i * dx;
    for (let j = 0; j < 8; j++) {
      const y = bottom + j * dy;
      const clear = i >= 2 && i < 6 && j >= 2 && j < 6;
      panel(x + 0.034, x + dx - 0.034, y + 0.034, y + dy - 0.034,
        clear ? clearGlass : silver, -0.431, clear ? sky : frost);
      panel(x + 0.034, x + dx - 0.034, y + 0.034, y + 0.067, clear ? sky : frost, -0.418);
    }
  }
}

// The garage stops behind the first pair of columns. Set a rolling
// grille in the shadow of the last beam, inside the existing closure.
function laneGrille(mass, { band, rect }, l, r) {
  for (const x of [l, r]) {
    band(x - 0.09, x + 0.09, 0.031, 3.76, -5.19, slate, -5.61);
    band(x - 0.048, x + 0.048, 0.031, 3.55, -5.16, FRONTAGE.windows[2], -5.21);
  }
  band(l - 0.12, r + 0.12, 3.51, 3.89, -5.03, tires, -5.58);
  band(l - 0.14, r + 0.14, 3.51, 3.59, -4.99, slate, -5.05);
  band(l, r, 0.031, 0.16, -5.29, FRONTAGE.windows[2], -5.48);
  // Angle the blades down towards the drive. The dark backing
  // remains visible between them and through the side channels.
  const blade = d => rect(l, r, d, d - 0.027);
  for (let j = 0; j < 21; j++) {
    const y = 0.16 + j * 0.16;
    mass.loft(blade(-5.34), blade(-5.44), y, y + 0.087, slate, { cap: true, soffit: true });
  }
  for (let j = 1; j < 5; j++) {
    const x = l + (r - l) * j / 5;
    band(x - 0.016, x + 0.016, 0.16, 3.51, -5.324, FRONTAGE.windows[2], -5.41);
  }
}

// Four removable iron sections span the gap between the white
// edge lines. End the channel just inside the brick wheel paths.
function laneDrain({ band }, l, r) {
  band(l, r, 0.031, 0.036, -0.042, tires, -0.284);
  const pitch = (r - l) / 4;
  for (let i = 0; i < 4; i++) {
    const a = l + pitch * i + 0.008, b = a + pitch - 0.016;
    for (let j = 0; j < 6; j++) {
      const d = -0.042 - 0.044 * j;
      band(a, b, 0.036, 0.044, d, slate, d - 0.022);
    }
    for (const x of [a, (a + b) / 2 - 0.014, b - 0.028]) {
      band(x, x + 0.028, 0.036, 0.046, -0.042, roofs[1], -0.284);
    }
  }
}

// Suspend both clearance bars from the front beam. Keep the rods
// outside the strip lights and the end caps inside the lane lines.
function clearanceBar(mass, { point, band }, x) {
  const at = u => point(x + u, -1.415);
  const tubeAt = (l, r, radius, tone) => tube(mass, at(l), 3.32, at(r), 3.32, radius, tone);
  tubeAt(-1.78, 1.78, 0.068, precast);
  for (const side of [-1, 1]) {
    const u = side * 1.32;
    band(x + u - 0.078, x + u + 0.078, 3.83, 3.89, -1.34, silver, -1.49);
    tube(mass, at(u), 3.36, at(u), 3.83, 0.017, silver);
    tubeAt(u - 0.046, u + 0.046, 0.081, bronze);
    tubeAt(side * 1.52, side * 1.69, 0.071, awnings[0]);
    tubeAt(side * 1.75, side * 1.805, 0.074, slate);
  }
}

// Line both lanes back to the first supports. Keep the side kerbs
// behind the building line and run the white edges up to the apron.
function driveLining(mass, f) {
  const { length: w, band, point, rect } = f;
  const mid = w / 2;
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : w;
    const wall = face(mass, point(x, side < 0 ? 0 : -3.88), point(x, side < 0 ? -3.88 : 0));
    wall.band(0, wall.length, 0.03, 0.44, 0.18, cornice);
    for (let i = 0; i < 5; i++) {
      const y = 0.44 + i * 0.67;
      wall.band(0, wall.length, y, y + 0.64, 0.09, i < 2 ? precast : cornice);
    }
    const at = d => mid + side * d;
    const inner = at(0.58), outer = at(mid - 0.94);
    laneGrille(mass, f, Math.min(inner, outer), Math.max(inner, outer));
    clearanceBar(mass, f, at(3));
    const lines = [at(0.81), at(mid - 0.45)];
    laneDrain(f, Math.min(...lines) + 0.064, Math.max(...lines) - 0.064);
    for (const line of lines) {
      band(line - 0.064, line + 0.064, 0.031, 0.044, 0, lintel, -6.1);
    }
  }

  // Return the stone courses around the divider nose. The rear
  // pilaster closes the gap between the two inner grille guides.
  band(mid - 0.52, mid + 0.52, 0.24, 3.89, -5.26, cornice, -5.74);
  const base = rect(mid - 0.49, mid + 0.49, -0.71, -1.76);
  const shaft = rect(mid - 0.43, mid + 0.43, -0.77, -1.7);
  for (const y of [0.24, 3.39]) band(mid - 0.49, mid + 0.49, y, y + 0.36, -0.71, precast, -1.76);
  mass.loft(base, shaft, 0.6, 0.67, lintel);
  mass.loft(shaft, base, 3.32, 3.39, lintel);
  for (let i = 0; i < 4; i++) {
    const y = 0.67 + i * 0.67;
    band(mid - 0.43, mid + 0.43, y, y + 0.64, -0.77, i ? precast : cornice, -1.7);
  }
}

// Use the same two survey points as the flared apron. All distances
// run from the north jamb to the south jamb of the existing drive.
export function marketPortal(mass, gate, garage) {
  const f = face(mass, gate.north, gate.south);
  const { length: w, band } = f;
  const width = Math.hypot(gate.turn[0] - gate.south[0], gate.turn[1] - gate.south[1]);
  const eave = garage.top + 2.44;
  shoulders(mass, f, eave, garage.top + 0.72, width);
  pediment(mass, f, eave);
  towerLight(mass, f, eave - 1.32);
  for (const x of [-width / 2, w + width / 2]) sideBay(mass, f, x, width);
  driveLining(mass, f);
  hood(mass, f, w / 2, w / 2, 3.94, 0.98, 1.76, 0.35);
  band(-1.25, w + 1.25, 5.09, 5.26, 0.67, cornice, 0.05);
  band(-1.25, w + 1.25, 5.26, 5.59, 0.74, lintel, 0.05);
}
