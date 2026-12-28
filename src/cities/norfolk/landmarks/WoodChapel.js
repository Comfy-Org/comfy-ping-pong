import { FRONTAGE as t } from '../materials.js';
import { bar, doors, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';
import { face } from './StreetFront.js';

// Keep the rake above the side wing on the axis of the nave. The
// rear wall steps out to one side beyond the ridge line.
export function chapelRoof(mass, decks, front) {
  const { length: w, point, rect, band } = front;
  const x = w / 2, span = x + 0.32, back = -23.4;
  const gable = r => rect(x - r, x + r, 0.43, back);
  mass.loft(gable(span), gable(0.08), 6.27, 10.13, t.slate, { cap: true, soffit: true });
  const slope = (10.13 - 6.27) / (span - 0.08);
  for (const side of [-1, 1]) {
    const eave = x + side * span;
    const pitch = rect(Math.min(eave, x), Math.max(eave, x), 0.43, back);
    roofSheets(decks, pitch, 6.309, side < 0 ? 3 : 1, 0.81, slope);
    band(eave - 0.084, eave + 0.084, 6.113, 6.27, 0.46, t.lintel, back);
    band(eave - 0.107, eave + 0.107, 6.266, 6.34, 0.46, t.slate, back);
  }
  mass.loft(gable(0.23), gable(0.044), 10.115, 10.285, t.slate, { cap: true });

  const rear = face(mass, point(w, back), point(0, back));
  for (const [f, d] of [[front, 0.48], [rear, 0.04]]) {
    mass.loft(f.rect(0, w, d, -0.1), f.rect(x - 0.08, x + 0.08, d, -0.1), 6.27, 9.99, t.precast);
    for (const s of [-1, 1]) {
      bar(mass, f, x, 10.07, x + s * (x + 0.29), 6.24, 0.19, d + 0.104, t.lintel);
      bar(mass, f, x, 9.73, x + s * (x - 0.64), 6.42, 0.067, d + 0.071, t.cornice);
    }
    f.band(-0.21, w + 0.21, 6.14, 6.34, d + 0.11, t.lintel);
    f.band(-0.32, w + 0.32, 6.33, 6.421, d + 0.162, t.cornice);
    roundel(mass, f, x, 7.54, 0.951, d + 0.051, t.lintel, 24);
    roundel(mass, f, x, 7.54, 0.812, d + 0.084, t.recess, 24);
    for (let j = -4; j <= 4; j++) {
      const y = 7.54 + j * 0.16, r = Math.sqrt(0.79 ** 2 - (y - 7.54) ** 2);
      f.band(x - r, x + r, y - 0.047, y + 0.047, d + 0.135, t.lintel, d + 0.054);
    }
  }
}

// A narrow leaded border follows the panes around the bronze centre
// bar. Set the coloured glass behind the projecting stone.
export function chapelLight({ band, panel }, x, half, sill, head) {
  const h = (head - sill) / 6;
  band(x - half - 0.129, x + half + 0.129, sill - 0.17, sill - 0.031, 0.259, t.precast);
  band(x - half - 0.084, x + half + 0.084, head, head + 0.107, 0.201, t.lintel);
  for (const s of [-1, 1]) {
    const u = x + s * half;
    band(u - 0.046, u + 0.046, sill - 0.034, head, 0.187, t.cornice);
    const lead = u - s * 0.145, edge = u - s * 0.087;
    panel(lead - 0.017, lead + 0.017, sill, head, t.bronze, 0.174);
    for (let j = 0; j < 6; j++) {
      const y = sill + j * h;
      panel(edge - 0.038, edge + 0.038, y + 0.056, y + h - 0.014,
        j % 2 ? t.patina : t.lancet, 0.165, t.sky);
    }
  }
  for (let j = 1; j < 6; j++) panel(x - half, x + half, sill + h * j, sill + h * j + 0.046, t.bronze, 0.175);
}

// Keep the opening centred over the mapped walk. Brace the
// projecting canopy back to the piers either side of the doors.
export function chapelFront(mass, f) {
  const { length: w, band, panel } = f;
  const x = w / 2;
  doors(f, x, 1.075, t.bronze, 2.67);
  band(x - 2.25, x + 2.25, 2.67, 2.78, 0.172, t.bronze);
  band(x - 2.67, x + 2.67, 3.57, 3.68, 1.62, t.slate);
  for (const s of [-1, 1]) {
    const a = x + 2.34 * s, b = x + 4.29 * s;
    band(a - 0.18, a + 0.18, 0, 3.35, 0.29, t.lintel);
    band(a - 0.28, a + 0.28, 0, 0.43, 0.34, t.precast);
    band(a - 0.25, a + 0.25, 3.08, 3.34, 0.39, t.precast);
    band(b - 0.6, b + 0.6, 1.23, 4.93, 0.12, t.precast);
    panel(b - 0.49, b + 0.49, 1.37, 4.78, t.lancet, 0.143, t.sky);
    panel(b - 0.035, b + 0.035, 1.38, 4.8, t.bronze, 0.159);
    chapelLight(f, b, 0.49, 1.37, 4.78);
    const lamp = x + s * 2.92;
    band(lamp - 0.113, lamp + 0.113, 1.72, 2.48, 0.174, t.bronze);
    panel(lamp - 0.078, lamp + 0.078, 1.81, 2.39, t.shop, 0.184, t.lintel);
    const brace = d => f.rect(a - 0.05, a + 0.05, d, d - 0.109);
    mass.loft(brace(0.33), brace(1.28), 2.76, 3.31, t.bronze);
    band(a - 0.128, a + 0.128, 3.23, 3.33, 1.43, t.lintel);
    for (const u of [x + s * 0.54, x + s * 1.61]) {
      panel(u - 0.027, u + 0.027, 2.78, 3.32, t.bronze, 0.135);
      band(u - 0.504, u + 0.504, 0.83, 0.935, 0.139, t.bronze);
    }
  }
  band(x - 2.63, x + 2.63, 3.282, 3.371, 1.59, t.cornice, 1.5);
  band(x - 2.49, x + 2.49, 3.442, 3.512, 1.572, t.lintel, 1.511);
}
