import { FRONTAGE as t } from '../materials.js';
import { balcony, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';

// On Church the light siding stops against dark metal reveals. Keep
// the horizontal laps out of the window openings and behind the trim.
function siding({ panel, band, length: w }, a, b, y) {
  for (let i = 1; i < 14; i++) {
    const h = y + 0.236 * i;
    if (h < y + 0.55 || h > y + 2.78) {
      panel(0.13, w - 0.13, h, h + 0.018, t.cornice, 0.032);
    } else {
      panel(0.13, a - 0.05, h, h + 0.018, t.cornice, 0.032);
      panel(b + 0.05, w - 0.13, h, h + 0.018, t.cornice, 0.032);
    }
  }
  band(a - 0.132, b + 0.132, y + 2.766, y + 2.81, 0.201, t.silver, 0.041);
}

// Continue the street finish around the two exposed ends only.
export function streetFinish(f, y, clay) {
  const { band, panel, length: w } = f;
  const a = w * 0.26, b = w - a;
  if (!clay) return siding(f, a, b, y);
  const foot = y + 0.65, head = y + 2.68;
  // Upright brick heads over the paired sashes.
  band(a - 0.091, b + 0.091, head + 0.093, head + 0.276, 0.081, t.masonry[2]);
  for (let i = 1; i < 12; i++) {
    const u = a - 0.091 + i * (b - a + 0.182) / 12;
    panel(u - 0.009, u + 0.009, head + 0.097, head + 0.274, t.stone, 0.089);
  }
  band(a - 0.113, b + 0.113, foot - 0.138, foot - 0.09, 0.149, t.cornice);
}

// A folded metal frame around the glazed entrance. The broad head
// tucks into the underside of the white wraparound canopy.
function towerEntry({ band, panel }, x, w) {
  const r = (w - 0.48) / 4;
  band(x - r - 0.159, x + r + 0.159, 2.626, 2.74, 0.303, t.silver);
  for (const s of [-1, 1]) {
    const u = x + s * (r + 0.072);
    band(u - 0.063, u + 0.063, 0.024, 2.631, 0.232, t.slate);
    band(u - 0.025, u + 0.025, 0.07, 2.631, 0.255, t.silver, 0.18);
    const d = x + s * r / 2;
    band(d - r * 0.46, d + r * 0.46, 0.929, 1.004, 0.136, t.silver);
    // A shallow transom and the two outer glazing stops frame
    // the entrance separately from the adjacent display lights.
    band(d - r * 0.46, d + r * 0.46, 2.26, 2.348, 0.151, t.silver);
    band(d - r * 0.46, d + r * 0.46, 0.31, 0.391, 0.158, t.slate);
    const stop = x + s * (2 * r - 0.036);
    band(stop - 0.041, stop + 0.041, 0.39, 3.32, 0.207, t.silver);
    const side = x + s * r * 1.5;
    band(side - r * 0.442, side + r * 0.442, 0.929, 1.004, 0.137, t.silver);
    band(side - r * 0.442, side + r * 0.442, 2.26, 2.348, 0.144, t.silver);
    panel(side - r * 0.414, side + r * 0.414, 0.086, 0.44, t.slate, 0.1);
    band(side - r * 0.425, side + r * 0.425, 0.426, 0.48, 0.15, t.silver);
    for (const v of [u, side]) band(v - 0.031, v + 0.031, 2.88, 3.39, 0.136, t.bronze);
  }
}

// The light panel returns frame the dark balcony stacks in the Aspire
// elevation. Wrap the end posts down to the first projecting slab.
function balconyStack({ band, length: w }) {
  for (const u of [0.08, w - 0.08]) {
    band(u - 0.076, u + 0.076, 3.46, 13.89, 1.17, t.silver);
    band(u - 0.087, u + 0.087, 3.46, 13.89, 1.211, t.paint[0], 1.14);
  }
  band(0, w, 13.68, 13.89, 1.23, t.precast);
  band(0, w, 13.89, 14.04, 1.33, t.slate);
}

export function balconyDoor({ band, panel, length: w }, y) {
  const x = w / 2, l = w * 0.26, r = w - l;
  // Sliding leaf and fixed light share a track below the transom.
  band(l, r, y + 0.05, y + 0.16, 0.19, t.silver);
  band(x - 0.047, x + 0.047, y + 0.16, y + 2.68, 0.133, t.silver);
  band(x - 0.154, x - 0.111, y + 0.94, y + 1.37, 0.166, t.slate, 0.062);
  band(l - 0.26, r + 0.26, y + 2.68, y + 2.8, 0.33, t.tires);
  const u = r + 0.387;
  band(u - 0.092, u + 0.092, y + 1.65, y + 2.11, 0.167, t.tires);
  panel(u - 0.07, u + 0.07, y + 1.72, y + 2.04, t.shop, 0.18, t.lintel);
  band(0.16, w - 0.16, y - 0.155, y - 0.035, 1.204, t.slate, 1.163);
  band(0.16, w - 0.16, y + 1.093, y + 1.132, 1.089, t.silver, 0.965);
}

// The first residential storey retains pale brick below the red panels.
// Keep the canopy piers on the wall behind the sidewalk.
export function apartmentBay(f, high, corner, porch, clay, top, entrance, inset) {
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
    if (entrance) {
      doors(f, x, (w - 0.48) / 4, t.silver, 2.56);
      towerEntry(f, x, w);
      for (const u of [0.19, w - 0.19]) {
        f.band(u - 0.087, u + 0.087, 1.37, 2.29, 0.272, t.slate);
        f.panel(u - 0.051, u + 0.051, 1.48, 2.2, t.lintel, 0.281, t.shop);
      }
      f.band(0.24, w - 0.24, 2.75, 2.88, 0.205, t.slate);
    } else f.band(0.24, w - 0.24, 0.03, 0.4, 0.145, t.cornice);
    for (const u of [0.08, w - 0.08]) {
      f.band(u - 0.039, u + 0.039, 3.3, 3.39, 2.29, t.slate);
    }
    if (!inset) band(0, w, 6.89, 7.07, 0.16, t.lintel);
    return;
  } else {
    f.band(x - 1.04, x + 1.04, 0.72, 0.87, 0.189, t.precast);
    f.band(x - 1.07, x + 1.07, 2.99, 3.16, 0.126, t.masonry[3]);
    if (porch) {
      balconyStack(high);
    } else if (!clay) {
      for (const d of [0.09, w - 0.09]) band(d - 0.042, d + 0.042, 3.71, top, 0.093, t.precast);
    }
  }
  for (const y of [3.64, 7.02, 10.4]) {
    const foot = y + (porch ? 0.09 : 0.65), head = y + 2.68;
    const frame = porch ? t.silver : t.slate;
    panel(a, b, head - 0.68, head - 0.614, frame, 0.102);
    for (const u of [a, b]) band(u - 0.051, u + 0.051, foot, head, 0.136, frame);
    if (porch) {
      balconyDoor(high, y);
    } else {
      band(a - 0.102, b + 0.102, foot - 0.09, foot, 0.196, frame);
      band(a - 0.102, b + 0.102, head, head + 0.093, 0.129, frame);
      if (!clay) panel(0, w, y + 3.04, y + 3.088, t.cornice, 0.046);
    }
  }
}

// The balcony recess sits against the outside blade of the dark
// frame. Red sheet returns continue down to the canopy beside the
// brick storey. Keep the glazed door back behind the iron guard.
export function towerPorch(glass, f, depth, top) {
  const { band, panel, length: w } = f;
  const a = 1.41, b = w - 0.49, red = t.paint[3];
  band(a, b, 3.68, 13.55, 0.035, red);
  band(0, a, 3.68, 13.55, depth, red);
  band(b, w, 3.68, 13.55, depth, red);
  band(0, w, 13.55, top - 0.71, depth, red);
  for (const x of [0.51, a, b]) {
    panel(x - 0.014, x + 0.014, 3.72, top - 0.71, t.silver, depth + 0.029);
  }
  panel(0, w, 13.55, 13.58, t.silver, depth + 0.03);
  for (const y of [3.64, 7.02, 10.4]) {
    lights(glass, f, a + 0.22, a + 1.34, y + 0.14, y + 2.62, 1, t.slate);
    for (const u of [a + 0.22, a + 1.34]) band(u - 0.052, u + 0.052, y + 0.14, y + 2.62, 0.139, t.cornice);
    band(a + 0.16, a + 1.4, y + 2.56, y + 2.66, 0.139, t.cornice);
    band(a + 0.24, a + 1.32, y + 0.14, y + 0.42, 0.126, t.slate);
    band(b - 0.65, b - 0.43, y + 2.03, y + 2.29, 0.193, t.slate);
    panel(b - 0.607, b - 0.473, y + 2.065, y + 2.211, t.lintel, 0.201);
    balcony(f, (a + b) / 2, b - a - 0.15, y + 0.14, depth - 0.17);
    band(a, b, y - 0.19, y + 0.133, depth, red, depth - 0.14);
    for (const h of [y + 0.6, y + 2.73]) {
      panel(0, a, h, h + 0.028, t.silver, depth + 0.03);
      panel(b, w, h, h + 0.028, t.silver, depth + 0.03);
    }
  }
}

// Applied only to the east wing along Wood and Church. Use the actual
// bay divisions from Kindred, including the angled glazed corner.
export function woodBay(grade, high, x, pitch, width, type) {
  const entry = type === 'entry', corner = type === 'corner';
  if (type === 'porch') {
    // The dark railings return into light jambs. Cap the stack below
    // the parapet and close the gap behind each balcony slab.
    grade.band(x - 1.12, x + 1.12, 0.08, 0.16, 0.23, t.silver);
    grade.band(x - 0.045, x + 0.045, 0.16, 3.04, 0.139, t.silver);
    grade.band(x - 1.12, x + 1.12, 2.42, 2.51, 0.15, t.tires);
    for (const a of [0, pitch - 0.14]) grade.band(a, a + 0.14, 3.51, 13.76, 1.26, t.lintel);
    for (const y of [3.73, 7.06, 10.39]) {
      balconyDoor(grade, y);
      grade.band(0.11, pitch - 0.11, y - 0.19, y - 0.02, 1.31, t.tires, 1.29);
      grade.band(x - 0.031, x + 0.031, y, y + 1.02, 1.21, t.slate, 1.13);
    }
    grade.band(0, pitch, 13.74, 13.95, 1.34, t.lintel);
    grade.band(0, pitch, 13.95, 14.12, 1.43, t.tires, 0.16);
    grade.band(0, pitch, 14.12, 14.19, 1.43, t.roofs[2], 0.16);
    return;
  }
  if (type === 'panel' || type === 'brick') {
    // Lap lines sit behind the window frames. A dark drip separates
    // the light upper storey from the brick below.
    const l = x - pitch / 2, r = x + pitch / 2;
    if (type === 'brick') high.band(l, r, 10.32, 10.41, 0.092, t.slate);
    for (const y of type === 'brick' ? [10.39] : [3.73, 7.06, 10.39]) {
      for (let j = 1; j < 14; j++) {
        const h = y + j * 0.236;
        high.panel(l, r, h, h + 0.018, t.cornice, 0.028);
      }
    }
  }
  if (entry || corner) {
    grade.band(x - pitch / 2, x + pitch / 2, 3.51, 3.61, entry ? 2.18 : 1.14, t.silver);
    grade.panel(x - pitch / 2 + 0.21, x + pitch / 2 - 0.21, 2.54, 2.64, t.tires, 0.13);
    if (entry) {
      const span = pitch / 2;
      grade.band(x - span, x + span, 3.17, 3.28, 2.09, t.bronze);
      for (let i = -2; i <= 2; i++) {
        const u = x + i * pitch / 6;
        grade.band(u - 0.05, u + 0.05, 3.12, 3.17, 2, t.stone, 0.27);
      }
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
      // Recessed charcoal spandrels and a projecting silver fin at
      // each jamb tie the three levels of glass together.
      high.panel(x - w, x + w, y + 2.84, y + 3.18, t.tires, 0.064);
      for (const side of [-1, 1]) {
        const u = x + side * (w + 0.14);
        high.band(u - 0.054, u + 0.054, y, y + 3.33, 0.255, t.silver);
      }
      high.band(x - pitch / 2, x + pitch / 2, y - 0.13, y + 0.02, 0.21, t.slate);
      for (const u of [x - w, x + w]) high.band(u - 0.044, u + 0.044, sill, y + 2.68, 0.18, t.silver);
    }
  }
}
