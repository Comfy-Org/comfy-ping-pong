import { FRONTAGE } from '../materials.js';
import { around, balcony, canopy, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { awnings, bronze, cornice, lintel, paint, precast, recess, roofs, slate, stone } = FRONTAGE;
const belt = 8.45, pitch = 3.18, crown = belt + 11 * pitch, roof = crown + 2 * pitch;

// The grocery frontage wraps both corners. Leave the pale bands
// above the awnings blank and break the stripes at the stone piers.
function shops(mass, glass, f, count, striped) {
  const { band, length, rect } = f;
  const bay = length / count;
  band(0, length, 0, 0.64, 0.13, bronze);
  band(0, length, 3.96, 5.48, 0.14, cornice);
  for (let j = 0; j < count; j++) {
    const a = j * bay + 0.32, b = (j + 1) * bay - 0.32;
    lights(glass, f, a, b, 0.64, 3.91, 4, bronze, j);
    lights(glass, f, a + 0.09, b - 0.09, 5.63, 7.82, 4, bronze, j);
    band(a - 0.32, a, 0.64, belt, 0.23, lintel);
    band(b, b + 0.32, 0.64, belt, 0.23, lintel);
    band(a, b, 5.38, 5.61, 0.25, lintel);
    canopy(mass, f, a, b, 2.86, 4.14, 1.72, awnings[0]);
    if (!striped && j > 3 && j < count - 4) continue;
    for (const side of [a + 0.38, b - 0.67]) {
      for (const start of [side, side + 0.18]) {
        const strip = d => rect(start, start + 0.095, d, d - 0.022);
        mass.loft(strip(1.74), strip(0.16), 2.86, 4.14, lintel, { cap: true });
      }
    }
  }
}

// Canted stacks of windows stand proud of the Boush wall. The same
// pale spandrels continue around the diagonal entrance bays.
function stack(mass, glass, outline) {
  mass.block(outline, { base: belt, top: roof + 0.46, tone: lintel, roof: roofs[0], soffit: true });
  for (let i = 1; i < outline.length; i++) {
    const f = face(mass, outline[i - 1], outline[i]);
    for (let k = 0; k < 13; k++) {
      const y = belt + pitch * k;
      lights(glass, f, 0, f.length, y + 0.28, y + 2.58, Math.ceil(f.length / 1.22), bronze, k);
      f.panel(0, f.length, y + 2.58, y + 2.66, cornice, 0.06);
    }
  }
}

function corner(mass, glass, { point, length: w, band }) {
  const back = face(mass, point(0, -0.92), point(w, -0.92));
  lights(glass, back, 0, w, 0.06, 3.08, 4, bronze);
  back.band(0, w, 2.58, 2.69, 0.14, bronze);
  for (const x of [w / 4, w / 2, 3 * w / 4]) back.band(x - 0.05, x + 0.05, 0, 2.58, 0.14, bronze);
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 0.17;
    back.band(x - 0.028, x + 0.028, 0.88, 1.49, 0.19, lintel);
  }
  back.band(w / 4, w * 0.75, 0.02, 0.18, 0.15, bronze);
  band(0, w, 3.1, 5.35, 0.32, lintel, -0.94);
  band(0, w, 3.02, 3.25, 0.46, cornice, -0.94);
  lights(glass, back, 0, w, 5.35, belt, 4, bronze);
  for (const x of [0, w - 0.28]) band(x, x + 0.28, 0, belt, 0.14, lintel, -0.94);
  stack(mass, glass, [point(0), point(0.34, 0.55), point(w - 0.34, 0.55), point(w)]);
}

// Warm stone wings, a white centre and a two-floor white cap. Project
// the piers and floor edges around recessed glazing on the three streets.
function elevation(mass, glass, f, bays, long) {
  const { length, point, band, panel } = f;
  const step = length / bays;
  for (let j = 0; j < bays; j++) {
    const a = j * step, b = a + step, x = (a + b) / 2;
    if (long && (j === 4 || j === bays - 5)) {
      stack(mass, glass, [point(a), point(a + 0.52, 0.82), point(b - 0.52, 0.82), point(b)]);
      continue;
    }
    const centre = long && j > 4 && j < bays - 5;
    const tone = centre ? lintel : precast;
    const terrace = long ? [0, 3, 5, 8, 10, 12, 15].includes(j) : j === 2 || j === bays - 2;
    const opening = terrace ? 2.94 : 2.72;
    const l = x - opening / 2, r = x + opening / 2;
    for (const [lo, hi] of [[a, l], [r, b]]) {
      band(lo, hi, belt, crown, 0.19, tone);
      band(lo, hi, crown, roof, 0.19, lintel);
    }
    for (let k = 0; k < 13; k++) {
      const y = belt + k * pitch, sill = terrace ? 0.08 : 0.73;
      const finish = k < 11 ? tone : lintel;
      band(l, r, y, y + sill, 0.19, finish);
      band(l, r, y + 2.63, y + pitch, 0.19, finish);
      lights(glass, f, l, r, y + sill, y + 2.63, 3, bronze, k + j);
      panel(l, r, y + 2.14, y + 2.21, bronze, 0.092);
      panel(a, b, y + 2.98, y + 3.02, cornice, 0.21);
      if (terrace) balcony(f, x, opening + 0.26, y + 0.04, 1.32);
    }
    band(a, b, crown - 0.16, crown + 0.08, 0.33, lintel);
    if (terrace) band(a, a + 0.38, crown, roof + 1.28, 0.34, lintel, -0.54);
  }
  band(0, length, roof, roof + 0.73, 0.22, lintel, -0.44);
  band(0, length, roof + 0.73, roof + 0.84, 0.28, cornice, -0.49);
}

export function harborHeights(mass, glass, decks, ring) {
  // Pull the two entrance walls into the footprint below the tower.
  const lower = ring.flatMap((p, i) => {
    if (i !== 6 && i !== 8) return [p];
    const f = face(mass, p, ring[i + 1]);
    return [p, f.point(0, -0.94), f.point(f.length, -0.94)];
  });
  mass.block(lower, { top: belt, tone: stone });
  mass.block(ring, { base: belt, top: roof, tone: precast, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, roof + 0.024, 7);
  around(mass, ring, (f, i) => {
    const w = f.length;
    if (i === 6 || i === 8) {
      corner(mass, glass, f);
    } else if (i === 5 || i === 7 || i === 9) {
      const count = i === 7 ? 16 : 7;
      shops(mass, glass, f, count, i !== 7);
      elevation(mass, glass, f, count, i === 7);
    } else if (w > 4) {
      // The rear court opens above the lower connecting block.
      const bays = Math.round(w / 4.25);
      for (let j = 0; j < bays; j++) {
        const x = (j + 0.5) * w / bays;
        for (let k = 4; k < 13; k++) {
          const y = belt + pitch * k;
          lights(glass, f, x - 1.31, x + 1.31, y + 0.7, y + 2.6, 3, bronze, j + k);
        }
      }
      f.band(0, w, crown, roof, 0.026, lintel);
      f.band(0, w, roof, roof + 0.6, 0.19, lintel, -0.34);
    }
    if (w > 4) f.band(0, w, belt - 0.44, belt, 0.43, lintel, -0.34);
  });
  const street = face(mass, ring[7], ring[8]);
  for (const x of [17, street.length - 17]) {
    const core = street.rect(x - 5.6, x + 5.6, -6.2, -13.1);
    mass.block(core, { base: roof, top: roof + 2.92, tone: cornice });
    roofSheets(decks, core, roof + 2.95, 0);
    around(mass, core, f => {
      f.band(0, f.length, roof + 2.74, roof + 3.01, 0.17, lintel);
      f.panel(0.63, f.length - 0.63, roof + 0.44, roof + 2.24, slate, 0.05);
    });
  }
}

export function harborCourt(mass, glass, decks, ring) {
  const top = belt + pitch * 4;
  mass.block(ring, { top, tone: paint[5], roof: roofs[1] });
  roofSheets(decks, ring, top + 0.024, 4);
  around(mass, ring, (f, i) => {
    if (i < 1 || i > 5 || f.length < 3) return;
    const n = Math.ceil(f.length / 5);
    for (let k = 0; k < 6; k++) {
      const y = k < 2 ? k * belt / 2 : belt + (k - 2) * pitch;
      for (let j = 0; j < n; j++) {
        lights(glass, f, j * f.length / n + 0.36, (j + 1) * f.length / n - 0.36,
          y + 0.72, y + 2.84, 3, bronze, k + j);
      }
    }
    f.band(0, f.length, top - 0.22, top + 0.44, 0.26, lintel, -0.48);
  });
}
