import { gardenGallery, gardenWalk } from './StudioGarden.js';
import { topLight } from './Yarmouth.js';
import { doors } from './NorthTrim.js';
import { face, lights } from './StreetFront.js';
import { FRONTAGE as t, leafTints } from '../materials.js';

// The entry roof stands proud of the flat side wings. Cut the inner
// gable all the way back to the transom, leaving a plain recessed face.
function hallGable(mass, { band, rect }, x) {
  const red = t.paint[3];
  const back = r => rect(x - r, x + r, 1.36, 0);
  band(x - 1.5, x + 1.5, 3.33, 4.46, 1.36, t.precast);
  mass.loft(back(1.5), back(0.01), 4.46, 5.51, t.precast);
  for (const s of [-1, 1]) {
    const section = (inner, outer, depth, tail = 0) => s < 0
      ? rect(x - outer, x - inner, depth, tail)
      : rect(x + inner, x + outer, depth, tail);
    const cheek = (inner, outer, d) => {
      const plan = section(inner, outer, d);
      mass.block(plan, { base: 3.22, top: 4.08, tone: t.lintel, soffit: true, edges: false });
      mass.block(section(inner, outer, d - 0.037), { base: 4.08, top: 4.125, tone: t.cornice, edges: false });
    };
    cheek(3, 4.46, 1.39);
    cheek(1.5, 3, 2.28);
    mass.block(section(3, 4.46, 1.39), { base: 4.125, top: 4.92, tone: t.lintel, edges: false });
    mass.block(section(3, 4.49, 1.42), { base: 4.92, top: 5, tone: red, edges: false });
    const light = x + s * 3.72;
    band(light - 0.19, light + 0.19, 4.49, 4.66, 1.48, t.stationBrick, 1.38);
    band(light - 0.14, light + 0.14, 4.54, 4.61, 1.49, t.lintel, 1.46);
    const wing = (inner, outer) => section(inner, outer, 2.28);
    mass.block(wing(1.5, 3), { base: 4.125, top: 4.46, tone: t.lintel, edges: false });
    mass.loft(wing(1.5, 3), wing(0.7, 3), 4.46, 5.02, t.lintel);
    mass.loft(wing(0.7, 3), wing(0, 2.3), 5.02, 5.51, t.lintel);
    mass.loft(wing(0, 2.3), wing(0, 0.01), 5.51, 7.12, t.lintel);

    const trim = u => section(u - 0.025, u + 0.025, 1.4, 1.34);
    mass.loft(trim(1.48), trim(0), 4.45, 5.49, t.bronze);
    const reveal = x + s * 1.48;
    band(reveal - 0.025, reveal + 0.025, 3.33, 4.47, 1.4, t.bronze, 1.34);

    // The two downlights sit flush with the sloping soffit. Follow
    // the same pitch as the reveal all the way across each bezel.
    const lamp = (r, drop, tone) => {
      const cut = u => section(u - 0.04, u + 0.04, 1.78 + r, 1.78 - r);
      const y = u => 5.51 - u * 0.7 - drop;
      mass.loft(cut(0.76 + r), cut(0.76 - r), y(0.76 + r), y(0.76 - r), tone,
        { cap: true, soffit: true });
    };
    lamp(0.105, 0.014, t.bronze);
    lamp(0.071, 0.026, t.lintel);

    // Fold the red metal over the rake and carry the raised seams
    // down to the side eaves. The inner returns stay pale underneath.
    const roof = (u, d, tail) => section(u - 0.09, u + 0.09, d, tail);
    mass.loft(roof(3, 2.34, 0), roof(0, 2.34, 0), 5.02, 7.12, red, { cap: true, soffit: true });
    for (let i = 1; i <= 5; i++) {
      const d = i * 0.43;
      mass.loft(roof(3.055, d, d - 0.042), roof(0.055, d, d - 0.042), 5.02, 7.12, t.stationBrick);
    }
  }
  // A narrow drip below the plain inset face, with a pale soffit
  // returning to the transom at the back of the porch.
  band(x - 1.5, x + 1.5, 3.24, 3.33, 1.36, t.lintel);
  band(x - 1.5, x + 1.5, 3.23, 3.29, 1.39, t.bronze, 1.32);
  band(x - 0.12, x + 0.12, 7.12, 7.21, 2.35, red);
}

export function hallPorch(mass, glass, f) {
  const { band, point, panel, length } = f, x = length / 2;
  hallGable(mass, f, x);
  // The paired doors sit behind the sidelights. Run the transom
  // across all three bays and fold the outer frame back to the brick.
  const screen = face(mass, point(0, 0.18), point(length, 0.18));
  lights(glass, f, x - 0.94, x + 0.94, 0.016, 2.38, 2, t.bronze);
  lights(glass, screen, x - 0.94, x + 0.94, 2.49, 3.24, 1, t.bronze, 2);
  band(x - 2.83, x + 2.83, 2.38, 2.49, 0.312, t.bronze);
  band(x - 2.83, x + 2.83, 3.19, 3.24, 0.326, t.bronze);
  band(x - 0.94, x + 0.94, 0, 0.016, 0.33, t.silver);
  band(x - 0.038, x + 0.038, 0.016, 2.38, 0.126, t.bronze);
  const column = (x, z, r) => Array.from({ length: 14 }, (_, i) => {
    const a = i * Math.PI / 7;
    return point(x + r * Math.cos(a), z - r * Math.sin(a));
  });
  const red = t.paint[3];
  for (const s of [-1, 1]) {
    // Straight painted shafts under the outer wing and the deeper
    // gable. Keep the foot rings inside the brick apron.
    for (const [d, out, r] of [[2.29, 1.28, 0.27], [3.96, 0.93, 0.21]]) {
      const a = x + s * d;
      mass.block(column(a, out, r), { base: 0.09, top: 3.17, tone: red, edges: false });
      for (const [base, top] of [[0, 0.09], [3.17, 3.22]]) {
        mass.block(column(a, out, r + 0.024), { base, top, tone: t.stationBrick, edges: false });
      }
    }
    const side = x + s * 1.87;
    lights(glass, screen, side - 0.93, side + 0.93, 0.68, 3.24, 2, t.bronze, 1);
    band(side - 0.93, side + 0.93, 0, 0.63, 0.274, t.cornice);
    for (let i = 0; i < 6; i++) {
      const u = side + (i - 2.5) * 0.31;
      for (const y of [0, 0.31]) panel(u - 0.146, u + 0.146, y, y + 0.292, t.masonry[2], 0.285);
    }
    band(side - 0.94, side + 0.94, 0.63, 0.71, 0.355, t.precast);
    band(side - 0.93, side + 0.93, 2.98, 3.04, 0.285, t.bronze, 0.22);
    for (const d of [1.87, 2.8]) {
      const mullion = x + s * d;
      band(mullion - 0.046, mullion + 0.046, 0.71, 3.19, 0.305, t.bronze);
    }
    const jamb = x + s * 0.94;
    band(jamb - 0.062, jamb + 0.062, 0.016, 3.19, 0.324, t.bronze);
    const door = x + s * 0.46;
    band(door - 0.41, door + 0.41, 0.91, 0.983, 0.143, t.bronze);
    band(door - 0.41, door + 0.41, 0.016, 0.2, 0.148, t.silver);
    band(door - 0.41, door + 0.41, 2.27, 2.38, 0.142, t.bronze);
    const pull = x + s * 0.094;
    band(pull - 0.025, pull + 0.025, 0.81, 1.16, 0.212, t.silver, 0.16);
    for (const y of [0.83, 1.1]) band(pull - 0.026, pull + 0.026, y, y + 0.04, 0.17, t.silver);
    band(door - 0.34, door + 0.34, 1.06, 1.108, 0.162, t.silver, 0.065);
  }
}

// Repeat the four-light rhythm of the high court windows. Carry the
// piers through the belt course to a folded cap on the roof upstand.
export function hallClerestory(mass, f, base, top) {
  const { length, band, panel } = f;
  const bays = Math.round(length / 5.9), pitch = length / bays;
  band(0, length, base + 0.02, base + 0.24, 0.17, t.slate);
  band(0, length, top - 2.87, top - 2.75, 0.19, t.cornice);
  band(0, length, top + 0.08, top + 0.53, 0.13, t.masonry[2], -0.28);
  band(-0.09, length + 0.09, top + 0.53, top + 0.62, 0.21, t.slate, -0.37);
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * pitch, half = pitch / 2 - 0.63;
    const rail = top - 1.52, head = top - 0.81;
    band(x - half - 0.11, x + half + 0.11, head, head + 0.17, 0.218, t.precast);
    band(x - half, x + half, rail, rail + 0.074, 0.123, t.bronze);
    for (let k = -2; k <= 2; k++) {
      const u = x + k * half / 2;
      band(u - 0.037, u + 0.037, top - 2.61, head, 0.115, t.bronze);
    }
    if (j % 2) topLight(mass, f, x, half / 2 - 0.041, rail, head);
    if (j === 0) continue;
    const u = j * pitch;
    band(u - 0.29, u + 0.29, base, top - 0.42, 0.26, t.masonry[2]);
    panel(u - 0.17, u + 0.17, base + 0.48, top - 0.81, t.stationBrick, 0.268);
    band(u - 0.36, u + 0.36, top - 0.68, top - 0.43, 0.32, t.precast);
  }
}

// The court windows have a deep lintel, a continuous stone drip and
// smaller opening lights above the fixed panes. Recess the upper grille
// between the heads and the coping, clear of the porch returns.
export function hallWindow({ band, panel }, l, r) {
  const x = (l + r) / 2;
  band(l - 0.11, r + 0.11, 1.21, 1.31, 0.21, t.cornice);
  band(l - 0.17, r + 0.17, 5.49, 5.57, 0.27, t.precast);
  band(l, r, 3.73, 3.87, 0.167, t.bronze);
  for (let i = 1; i < 4; i++) {
    const a = l + (r - l) * i / 4;
    band(a - 0.045, a + 0.045, 1.42, 5.29, 0.137, t.bronze, 0.06);
  }
  panel(l, r, 4.49, 4.54, t.bronze, 0.122);
  for (const s of [-1, 1]) {
    const u = x + s * (r - l) * 0.37;
    band(u - 0.18, u + 0.18, 5.57, 6.96, 0.114, t.precast);
    panel(u - 0.105, u + 0.105, 5.75, 6.77, t.stone, 0.121);
  }
  panel(x - 0.86, x + 0.86, 5.92, 6.64, t.bronze, 0.055);
  for (let j = 0; j < 6; j++) {
    const y = 5.96 + 0.11 * j;
    panel(x - 0.81, x + 0.81, y, y + 0.071, t.masonry[2], 0.08, t.cornice);
  }
  band(x - 0.94, x + 0.94, 5.84, 5.93, 0.158, t.precast);
}

// Continue the two ceramic bands across the open outside corner.
// The outer mitre is the intersection of the offset wall planes.
export function studioCorner(mass, duke, garden) {
  const origin = garden.point(0);
  const a = duke.point(duke.length, 1), b = garden.point(0, 1);
  const bisector = a.map((v, i) => v + b[i] - 2 * origin[i]);
  const scale = 2 / (bisector[0] ** 2 + bisector[1] ** 2);
  function joint(base, top, depth, tone) {
    const tip = origin.map((v, i) => v + depth * scale * bisector[i]);
    const ring = [duke.point(duke.length, depth), tip, garden.point(0, depth), origin];
    mass.block(ring, { base, top, tone, edges: false, soffit: true });
  }
  joint(0.34, 3.21, 0.14, t.slate);
  joint(3.21, 3.28, 0.5, t.recess);
  joint(3.28, 3.89, 0.49, t.lintel);
  joint(3.89, 6.64, 0.152, t.slate);
  joint(6.64, 7.21, 0.49, t.lintel);
  joint(7.21, 7.29, 0.52, t.silver);
}

// Dark folded screens alternate with the low windows behind the
// rain garden. Keep the paired entry flush with the gap in the beds.
export function studioBay(glass, f, x, pitch, entrance, j) {
  const { band, panel } = f;
  if (entrance) {
    const l = x - 1.92, r = x + 1.92;
    lights(glass, f, l, r, 0.065, 2.95, 4, t.slate);
    doors(f, x, 0.96, t.silver, 2.32);
    band(l, r, 2.32, 2.41, 0.136, t.silver);
    band(l - 0.32, r + 0.32, 2.94, 3.13, 1.65, t.slate);
    band(l - 0.36, r + 0.36, 3.13, 3.21, 1.7, t.silver);
    for (const s of [-1, 1]) {
      const u = x + s * 2.09, lamp = x + s * 0.92;
      band(u - 0.17, u + 0.17, 0.035, 2.94, 0.207, t.slate);
      band(u - 0.054, u + 0.054, 1.46, 2.22, 0.238, t.shop, 0.2);
      band(lamp - 0.19, lamp + 0.19, 2.91, 2.94, 1.32, t.shop, 1.17);
    }
  } else if (j % 4 === 1) {
    const l = x - pitch / 2, r = x + pitch / 2;
    panel(l, r, 0.36, 3.21, t.recess, 0.063);
    for (let k = 0; k < 24; k++) {
      const a = l + pitch * k / 24;
      panel(a, a + pitch / 32, 0.36, 3.21, t.slate, 0.089, t.windows[2]);
    }
    for (const u of [l, x, r]) band(u - 0.036, u + 0.036, 0.36, 3.21, 0.157, t.tires);
  } else {
    lights(glass, f, x - 1.73, x + 1.73, 0.52, 3.12, 3, t.tires, j);
    band(x - 1.81, x + 1.81, 0.41, 0.52, 0.16, t.slate);
    panel(x - 1.73, x + 1.73, 2.42, 2.5, t.tires, 0.098);
    for (const s of [-1, 1]) {
      const u = x + s * 1.75;
      band(u - 0.048, u + 0.048, 0.52, 3.21, 0.133, t.tires);
    }
  }
}

// A sheltered gallery above the Duke entrance. Align the cheeks and
// fascia joints with the seven upper lights behind the open guard.
function gallery({ band, panel }, end, pitch) {
  const l = end - 8 * pitch, r = end - pitch;
  for (const [bottom, top] of [[3.28, 3.89], [6.64, 7.21]]) {
    band(l, r, bottom, top, 1.42, t.lintel, 0.48);
    for (let j = 1; j < 7; j++) {
      const u = l + j * pitch;
      panel(u - 0.014, u + 0.014, bottom, top, t.cornice, 1.427);
    }
  }
  band(l, r, 7.21, 7.29, 1.46, t.silver, 0.51);
  band(l, r, 3.21, 3.28, 1.42, t.recess, 0.49);
  for (const u of [l + 0.092, r - 0.092]) band(u - 0.092, u + 0.092, 3.89, 6.64, 1.42, t.lintel);
  for (let j = 1; j < 7; j++) {
    const u = l + j * pitch;
    band(u - 0.032, u + 0.032, 3.89, 4.96, 1.35, t.slate, 1.28);
  }
  for (let k = 1; k < 7; k++) {
    const y = 3.89 + k * 0.148;
    panel(l + 0.18, r - 0.18, y, y + 0.024, t.slate, 1.317);
  }
  band(l + 0.18, r - 0.18, 4.92, 4.99, 1.37, t.slate, 1.26);
}

// The terracotta frame is open at the Duke / garden corner. On the
// other elevations both ends turn down over the charcoal cladding.
export function studioFrame(mass, glass, f, i) {
  const { band, panel, length: w } = f;
  const duke = i === 2, garden = i === 3;
  const a = i === 1 || i === 5 ? w * 0.15 : 0;
  const b = duke || garden ? w : w * 0.85;
  const l = a + (garden ? 0.32 : 2.6), r = b - (duke ? 0.32 : garden ? 1.12 : 2.6);
  const n = Math.round((r - l) / 1.48);
  panel(0, w, 0.36, 7.16, t.slate, 0.03);
  band(a, b, 3.28, 3.89, 0.49, t.lintel);
  band(a, b, 6.64, 7.21, 0.49, t.lintel);
  lights(glass, f, l, r, 3.89, 6.64, n, t.slate, i);
  if (!garden) band(a, l, 3.89, 6.64, 0.49, t.lintel);
  if (!duke) band(r, b, 3.89, 6.64, 0.49, t.lintel);
  // Align the joints across the head, jambs and sill.
  const count = Math.ceil((b - a) / 0.92);
  for (let j = 1; j < count; j++) {
    const x = a + j * (b - a) / count;
    if (x < l || x > r) panel(x - 0.014, x + 0.014, 3.28, 7.21, t.cornice, 0.497);
    else {
      panel(x - 0.014, x + 0.014, 3.28, 3.89, t.cornice, 0.497);
      panel(x - 0.014, x + 0.014, 6.64, 7.21, t.cornice, 0.497);
    }
  }
  band(a, b, 7.21, 7.29, 0.52, t.silver, 0.28);
  band(a, b, 3.21, 3.28, 0.5, t.recess);
  if (duke) gallery(f, r, (r - l) / n);
  if (garden) gardenGallery(mass, f, r, (r - l) / n);
  for (let j = 1; j < n; j++) {
    const x = l + j * (r - l) / n;
    band(x - 0.034, x + 0.034, 3.89, 6.64, j % 4 ? 0.148 : 0.39, t.slate, 0.051);
  }
  if (!duke && !garden) {
    // Fold the sill into the reveal. Dark fins finish the strips
    // between the ends of the frame and the building corners.
    band(l, r, 3.89, 3.96, 0.37, t.silver);
    band(l, r, 6.56, 6.64, 0.32, t.slate);
    for (const [start, end] of [[0, a], [b, w]]) {
      const fins = Math.ceil((end - start) / 0.65);
      for (let j = 0; j < fins; j++) {
        const x = start + (j + 0.5) * (end - start) / fins;
        band(x - 0.032, x + 0.032, 3.21, 7.08, 0.158, t.tires);
      }
    }
    return;
  }
  // Low terrace walls stay tight against the Duke frontage. Leave
  // the entrance bay and its neighbouring lights free of planting.
  const pitch = w / Math.round(w / 4.7);
  if (duke) studioBeds(mass, f, [[0.4, 3 * pitch], [3 * pitch + 1, 6 * pitch]], 0.87);
  else {
    studioBeds(mass, f, [[2, 12], [16, 24]], 1.68);
    gardenWalk(mass, f, w - pitch);
  }
}

export function studioBeds(mass, f, bays, depth) {
  const { band } = f;
  for (const [l, r] of bays) {
    band(l, r, 0, 0.44, depth, t.cornice);
    band(l, r, 0.44, 0.49, depth + 0.04, t.precast);
    band(l + 0.12, r - 0.12, 0.49, 0.51, depth - 0.09, t.bronze, 0.1);
    const count = Math.floor((r - l) / 0.68);
    for (let j = 0; j < count; j++) {
      const x = l + 0.48 + j * (r - l - 0.96) / (count - 1);
      const outline = scale => Array.from({ length: 7 }, (_, k) => {
        const a = 2 * Math.PI * k / 7 + j;
        return f.point(x + 0.47 * scale * Math.cos(a), depth * (0.5 - 0.38 * scale * Math.sin(a)));
      });
      const high = 0.83 + 0.17 * Math.sin(2.4 * j);
      mass.loft(outline(0.82), outline(1), 0.5, high - 0.11, leafTints[4]);
      mass.loft(outline(1), outline(0.48), high - 0.11, high, leafTints[j % 4], { cap: true });
    }
  }
}

// The ventilation screen has a folded metal cap, narrow horizontal
// louvers and a regular grid of dark supports.
export function studioScreen(mass, { length: w, band, rect }, bottom, top) {
  const bays = Math.ceil(w / 3);
  band(0, w, bottom + 0.05, bottom + 0.15, 0.21, t.slate);
  for (let j = 0; j <= bays; j++) {
    const a = w * j / bays;
    band(a - 0.051, a + 0.051, bottom + 0.15, top - 0.27, 0.235, t.slate);
  }
  const clear = top - bottom - 0.57;
  const rows = Math.round(clear / 0.205), pitch = clear / rows;
  const lip = rect(0, w, 0.21, 0.165), heel = rect(0, w, 0.116, 0.071);
  for (let j = 0; j < rows; j++) {
    const y = bottom + 0.15 + j * pitch;
    mass.loft(lip, heel, y, y + 0.114, t.roofs[1], { cap: true, soffit: true });
  }
}
