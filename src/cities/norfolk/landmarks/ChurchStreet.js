import { FRONTAGE as t } from '../materials.js';
import { bar, doors, roundel } from './NorthTrim.js';

// The corner rendering in the Aspire study (p. 17) has a pale first
// residential storey under the red brick tower. The canopy turns with
// the street. Keep its piers on the wall behind the sidewalk.
export function apartmentBay(f, high, corner, porch, clay, top, entrance) {
  const { length: w, band, panel } = high;
  const x = w / 2, a = w * 0.26, b = w - a;
  if (corner) {
    f.band(0, w, 3.39, 3.47, 2.35, t.slate);
    f.band(0, w, 3.64, 3.72, 2.38, t.lintel);
    f.band(0.12, w - 0.12, 3.33, 3.4, 2.21, t.cornice, 2.06);
    for (const u of [x * 0.5, x * 1.5]) {
      f.band(u - 0.13, u + 0.13, 3.35, 3.4, 1.65, t.silver, 1.16);
      f.band(u - 0.09, u + 0.09, 3.33, 3.35, 1.6, t.shop, 1.21);
    }
    f.band(0.11, 0.28, 0, 3.42, 0.21, t.precast);
    f.band(w - 0.28, w - 0.11, 0, 3.42, 0.21, t.precast);
    f.band(0.24, w - 0.24, 2.61, 2.74, 0.17, t.bronze);
    if (entrance) doors(f, x, (w - 0.48) / 4, t.silver, 2.56);
    else f.band(0.24, w - 0.24, 0.03, 0.4, 0.145, t.cornice);
    for (const y of [6.89, 13.55]) band(0, w, y, y + 0.18, 0.16, t.lintel);
    band(0, w, top - 0.19, top, 0.41, t.tires);
  } else {
    f.band(x - 1.04, x + 1.04, 0.72, 0.87, 0.189, t.precast);
    f.band(x - 1.07, x + 1.07, 2.99, 3.16, 0.126, t.masonry[3]);
    if (porch) {
      band(0.04, w - 0.04, 13.68, 13.89, 1.23, t.cornice);
      band(0, w, 13.89, 14.04, 1.33, t.slate);
      for (const u of [0.16, w - 0.16]) {
        band(u - 0.054, u + 0.054, 3.62, 13.68, 1.12, t.slate, 1.01);
      }
    } else if (!clay) {
      for (const d of [0.09, w - 0.09]) band(d - 0.042, d + 0.042, 3.71, top, 0.093, t.precast);
    }
  }
  for (const y of [3.64, 7.02, 10.4]) {
    const foot = y + (porch ? 0.09 : 0.65), head = y + 2.68;
    const frame = corner ? t.lintel : porch ? t.silver : t.slate;
    panel(a, b, head - 0.68, head - 0.614, frame, 0.102);
    for (const u of [a, b]) band(u - 0.051, u + 0.051, foot, head, 0.136, frame);
    if (porch) {
      // The short ends of the balcony rails turn back to the doors.
      for (const side of [-1, 1]) {
        const u = x + side * (x - 0.14);
        for (let k = 1; k < 6; k++) {
          const d = k * 0.17;
          band(u - 0.023, u + 0.023, y, y + 1.06, d, t.slate, d - 0.043);
        }
      }
      band(a - 0.26, b + 0.26, head, head + 0.12, 0.33, t.tires);
    } else {
      band(a - 0.102, b + 0.102, foot - 0.09, foot, 0.196, frame);
      band(a - 0.102, b + 0.102, head, head + 0.093, 0.129, frame);
      if (!clay) panel(0, w, y + 3.04, y + 3.088, t.cornice, 0.046);
    }
  }
}

// Applied only to the east wing along Wood and Church. Use the actual
// bay divisions from Kindred, including the angled glazed corner.
export function woodBay(grade, high, x, pitch, width, entry, corner) {
  if (entry || corner) {
    grade.band(x - pitch / 2, x + pitch / 2, 3.51, 3.61, entry ? 2.18 : 1.14, t.silver);
    grade.panel(x - pitch / 2 + 0.21, x + pitch / 2 - 0.21, 2.54, 2.64, t.tires, 0.13);
    if (entry) {
      doors(grade, x, (pitch - 0.46) / 4, t.silver, 2.54);
      for (const s of [-1, 1]) {
        const u = x + s * (pitch / 2 - 0.18);
        grade.band(u - 0.135, u + 0.135, 0, 3.29, 0.213, t.precast);
        grade.band(u - 0.12, u + 0.12, 3.22, 3.3, 2.04, t.tires);
      }
    }
  } else {
    grade.band(x - width / 2 - 0.11, x + width / 2 + 0.11, 0.85, 0.98, 0.164, t.cornice);
  }
  for (const y of [3.73, 7.06, 10.39]) {
    const sill = y + (entry || corner ? 0.16 : 0.7);
    const w = width / 2;
    high.band(x - w - 0.12, x + w + 0.12, sill - 0.106, sill, 0.176, t.silver);
    high.band(x - w - 0.08, x + w + 0.08, y + 2.68, y + 2.83, 0.122, t.tires);
    if (corner || entry) {
      high.band(x - pitch / 2, x + pitch / 2, y - 0.13, y + 0.02, 0.21, t.slate);
      for (const u of [x - w, x + w]) high.band(u - 0.044, u + 0.044, sill, y + 2.68, 0.18, t.silver);
    }
  }
}

// Wood Street chapel. Keep the opening centred over the mapped walk.
// The gable vent, narrow leaded lights and projecting rake boards are
// fitted to the retained roof slope and the existing brick end wall.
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
    for (let j = 1; j <= 5; j++) panel(b - 0.5, b + 0.5, 1.36 + j * 0.57, 1.42 + j * 0.57, t.bronze, 0.162);
    bar(mass, f, x, 10.07, x + s * (x + 0.29), 6.24, 0.19, 0.584, t.lintel);
  }
  band(-0.21, w + 0.21, 6.14, 6.34, 0.59, t.lintel);
  roundel(mass, f, x, 7.54, 0.951, 0.531, t.lintel, 24);
  roundel(mass, f, x, 7.54, 0.812, 0.564, t.recess, 24);
  for (let j = -4; j <= 4; j++) {
    const y = 7.54 + j * 0.16, r = Math.sqrt(0.79 ** 2 - (y - 7.54) ** 2);
    band(x - r, x + r, y - 0.047, y + 0.047, 0.615, t.lintel, 0.534);
  }
}
