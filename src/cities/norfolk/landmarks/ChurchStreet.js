import { FRONTAGE as t } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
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

// The brick piers below the red tower don't line up with the upper
// sashes. The broad corner light has four panes on the entry side,
// three on Church. The smaller windows at either end have two each.
export const displayInset = 0.26;
export function towerStorefront(mass, brick, glass, f, porch) {
  const { point, length: w, band, panel } = f;
  const mid = w / 2, clay = t.masonry[4];
  const cuts = [];
  let start = 0;
  function opening(l, r, panes, { entry = false, cut } = {}) {
    const depth = entry ? 0.78 : displayInset;
    const back = face(mass, point(l, -depth), point(r, -depth));
    const a = l - 0.06, b = r + 0.06;
    const span = r - l;
    // Run the bond round both cheeks. Bury the shell edges just
    // inside the piers to leave a single surface at the reveals.
    brickFace(brick, point(start), point(l), 3.39, clay, 0, { offset: start });
    brickFace(brick, point(l), point(l, -depth), 3.39, clay, 0, { offset: l });
    brickFace(brick, point(r, -depth), point(r), 3.39, clay, 0, { offset: r - depth });
    start = r;
    band(a, l, 0, 3.39, 0, clay, -depth);
    band(r, b, 0, 3.39, 0, clay, -depth);
    band(l, r, 3.32, 3.39, 0, t.slate, -depth);
    if (entry) {
      // Carry the level landing through the recess to the door track.
      band(l, r, 0, 0.028, 0.04, t.precast, -depth);
      back.band(0, span, 0.028, 0.054, 0.24, t.silver);
      doors(back, span / 2, span / 2 - 0.08, t.silver, 2.46);
    } else {
      band(l, r, 0, 0.31, 0, clay, -depth);
      brickFace(brick, point(l), point(r), 0.31, clay, 0, { offset: l });
      band(l - 0.045, r + 0.045, 0.31, 0.4, 0.105, t.lintel, -depth);
    }
    const sill = entry ? 0.054 : 0.4;
    lights(glass, back, 0, span, sill, 3.32, panes, t.silver, panes);
    for (let i = 0; i <= panes; i++) {
      const u = span * i / panes;
      const foot = entry && i === 1 ? 2.545 : sill;
      back.band(u - 0.034, u + 0.034, foot, 3.25, 0.128, t.silver);
    }
    back.band(0, span, 3.25, 3.32, 0.13, t.silver);
    if (!entry) back.band(0, span, 2.48, 2.55, 0.14, t.silver);
    // The last opening on Church shares the deeper balcony cut.
    cuts.push(...(cut ?? [point(a), point(a, -depth), point(b, -depth), point(b)]));
  }
  if (porch) {
    opening(0.49, mid - 0.18, 3);
    opening(mid + porch.left, mid + porch.right, 2, { cut: porch.cut });
  } else {
    opening(0.44, mid - 2.12, 2);
    opening(mid - 1.04, mid + 1.04, 2, { entry: true });
    opening(mid + 1.54, w - 0.49, 4);
    // The dark trim from the roof continues down beside the doors.
    band(mid + 1.1, mid + 1.47, 0, 3.39, 0.072, t.slate);
    band(mid + 1.1, mid + 1.47, 0, 0.38, 0.094, t.cornice);
  }
  brickFace(brick, point(start), point(w), 3.39, clay, 0, { offset: start });
  const lamps = porch ? [0.23, mid + 0.36] : [mid - 1.58, w - 0.23];
  for (const x of lamps) {
    band(x - 0.08, x + 0.08, 1.49, 2.36, 0.128, t.slate);
    panel(x - 0.056, x + 0.056, 1.56, 2.29, t.silver, 0.14, t.lintel);
  }
  // Bridge the openings with one uninterrupted soffit and folded lip.
  band(0, w, 3.39, 3.47, 2.35, t.slate, -0.81);
  band(0, w, 3.47, 3.64, 2.367, t.slate, -0.81);
  band(0, w, 3.64, 3.72, 2.38, t.lintel);
  band(0, w, 3.33, 3.39, 2.21, t.cornice, 2.06);
  const count = porch ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * w / count;
    band(x - 0.13, x + 0.13, 3.35, 3.39, 1.65, t.silver, 1.16);
    band(x - 0.09, x + 0.09, 3.33, 3.35, 1.6, t.shop, 1.21);
  }
  return cuts;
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

export function slidingDoor({ band, panel, length: w }, y) {
  const x = w / 2, l = w * 0.26, r = w - l;
  // Sliding leaf and fixed light share a track below the transom.
  band(l, r, y + 0.05, y + 0.16, 0.19, t.silver);
  band(x - 0.047, x + 0.047, y + 0.16, y + 2.68, 0.133, t.silver);
  band(x - 0.154, x - 0.111, y + 0.94, y + 1.37, 0.166, t.slate, 0.062);
  band(l - 0.26, r + 0.26, y + 2.68, y + 2.8, 0.33, t.tires);
  const u = r + 0.387;
  band(u - 0.092, u + 0.092, y + 1.65, y + 2.11, 0.167, t.tires);
  panel(u - 0.07, u + 0.07, y + 1.72, y + 2.04, t.shop, 0.18, t.lintel);
}

export function balconyDoor(f, y) {
  slidingDoor(f, y);
  const { band, length: w } = f;
  band(0.16, w - 0.16, y - 0.155, y - 0.035, 1.204, t.slate, 1.163);
  band(0.16, w - 0.16, y + 1.093, y + 1.132, 1.089, t.silver, 0.965);
}

export function apartmentBay(f, high, porch, clay, top) {
  const { length: w, band, panel } = high;
  const x = w / 2, a = w * 0.26, b = w - a;
  f.band(x - 1.04, x + 1.04, 0.72, 0.87, 0.189, t.precast);
  f.band(x - 1.07, x + 1.07, 2.99, 3.16, 0.126, t.masonry[3]);
  if (porch) {
    balconyStack(high);
  } else if (!clay) {
    for (const d of [0.09, w - 0.09]) band(d - 0.042, d + 0.042, 3.71, top, 0.093, t.precast);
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

// Applied only to the east wing along Wood and Church. The angled
// bay between these two runs is built separately in WoodCorner.
export function woodBay(grade, high, x, pitch, width, type) {
  const entry = type === 'entry';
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
  if (entry) {
    grade.band(x - pitch / 2, x + pitch / 2, 3.51, 3.61, 2.18, t.silver);
    grade.panel(x - pitch / 2 + 0.21, x + pitch / 2 - 0.21, 2.54, 2.64, t.tires, 0.13);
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
  } else {
    grade.band(x - width / 2 - 0.11, x + width / 2 + 0.11, 0.85, 0.98, 0.164, t.cornice);
  }
  for (const y of [3.73, 7.06, 10.39]) {
    const sill = y + (entry ? 0.16 : 0.7);
    const w = width / 2;
    high.band(x - w - 0.12, x + w + 0.12, sill - 0.106, sill, 0.176, t.silver);
    high.band(x - w - 0.08, x + w + 0.08, y + 2.68, y + 2.83, 0.122, t.tires);
    if (entry) {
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
