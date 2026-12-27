import { doors } from './NorthTrim.js';
import { lights } from './StreetFront.js';
import { FRONTAGE as t, leafTints } from '../materials.js';

// The Blocker hall has a second, recessed gable inside its red-edged
// porch. Keep the centre of the tympanum plain and the approach open.
export function hallPorch(mass, { band, rect, point, panel }, x) {
  const column = (x, z, r) => Array.from({ length: 14 }, (_, i) => {
    const a = i * Math.PI / 7;
    return point(x + r * Math.cos(a), z - r * Math.sin(a));
  });
  const red = t.paint[3];
  // Close the shallow returns against the brickwork and carry the
  // red drip edge back along the roof, above the smaller inset gable.
  band(x - 4.45, x + 4.45, 3.5, 3.59, 1.44, t.cornice);
  band(x - 4.49, x + 4.49, 3.59, 3.68, 1.49, t.lintel);
  band(x - 1.55, x + 1.55, 3.68, 4.62, 1.29, t.precast, 1.1);
  const inset = r => rect(x - r, x + r, 1.29, 1.1);
  mass.loft(inset(1.56), inset(0.023), 4.62, 5.62, t.precast);
  band(x - 1.14, x + 1.14, 4.46, 4.54, 1.36, t.lintel, 1.27);
  for (let i = 0; i < 6; i++) {
    const r = 0.89 - i * 0.135, y = 4.55 + i * 0.091;
    panel(x - r, x + r, y, y + 0.065, t.cornice, 1.303, t.bronze);
  }
  for (const s of [-1, 1]) {
    for (const [d, r] of [[1.75, 0.32], [3.96, 0.23]]) {
      const a = x + s * d;
      mass.block(column(a, 0.93, r), { top: 3.6, tone: red, edges: false });
      for (const y of [0, 3.45]) {
        mass.block(column(a, 0.93, r + 0.055), { base: y, top: y + 0.15, tone: t.stationBrick, edges: false });
      }
      for (const y of [0.15, 3.38]) {
        mass.block(column(a, 0.93, r + 0.028), { base: y, top: y + 0.07, tone: t.precast, edges: false });
      }
    }
    const l = s < 0 ? x - 4.45 : x + 1.55;
    band(l, l + 2.9, 3.55, 4.63, 1.41, t.lintel);
    band(l, l + 2.9, 4.52, 4.65, 1.46, t.precast);
    const strip = (d, w) => rect(x + s * d - w, x + s * d + w, 1.43, 1.12);
    mass.loft(strip(2.66, 1.12), strip(1.11, 1.11), 4.63, 5.64, t.lintel);
    mass.loft(strip(1.11, 1.11), strip(0, 0.024), 5.64, 6.9, t.lintel);
    const flashing = d => rect(x + s * d - 0.102, x + s * d + 0.102, 1.49, 0);
    mass.loft(flashing(3.79), flashing(0), 4.62, 7, red, { cap: true });
    const verge = d => rect(x + s * d - 0.065, x + s * d + 0.065, 1.47, 1.12);
    mass.loft(verge(1.58), verge(0), 4.62, 5.65, t.precast, { cap: true });
    const light = x + s * 1.06;
    band(light - 0.19, light + 0.19, 3.45, 3.51, 1.19, t.bronze, 0.77);
    band(light - 0.14, light + 0.14, 3.43, 3.45, 1.14, t.shop, 0.82);
    const jamb = x + s * 0.91;
    band(jamb - 0.062, jamb + 0.062, 0.04, 2.41, 0.156, t.bronze);
    const door = x + s * 0.451;
    band(door - 0.395, door + 0.395, 0.91, 0.983, 0.143, t.bronze);
    band(door - 0.395, door + 0.395, 0.057, 0.246, 0.148, t.silver);
    // Clipped hedges terminate short of the link between the two halls.
    const a = x + s * 2.54;
    band(a - 0.47, a + 0.47, 0, 0.16, 3.13, t.masonry[2], 1.31);
    mass.loft(rect(a - 0.46, a + 0.46, 3.12, 1.32), rect(a - 0.39, a + 0.39, 3.04, 1.4),
      0.16, 0.69, leafTints[4], { cap: true });
  }
  panel(x - 2.8, x + 2.8, 2.65, 2.72, t.bronze, 0.122);
  for (let j = -5; j <= 5; j++) {
    const a = x + j * 0.465;
    panel(a - 0.019, a + 0.019, 2.4, 3.58, t.bronze, 0.112);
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

// On Duke, the light terracotta belt turns the corner above a dark
// glazed base. Break the cladding into individual panels with a narrow
// recessed joint. The second elevation faces the rain garden.
export function studioFrame(mass, f, i, a, b) {
  const { band, panel, length: w } = f;
  if (i !== 2 && i !== 3) return;
  const count = Math.ceil((b - a) / 0.92);
  for (let j = 1; j < count; j++) {
    const x = a + j * (b - a) / count;
    for (const y of [3.28, 6.64]) panel(x - 0.014, x + 0.014, y, y + 0.57, t.cornice, 0.497);
  }
  const end = i === 2 ? a : b - 2.6;
  for (let k = 1; k < 3; k++) {
    const x = end + k * 2.6 / 3;
    panel(x - 0.013, x + 0.013, 3.89, 6.64, t.cornice, 0.497);
  }
  band(a, b, 7.21, 7.29, 0.52, t.silver, 0.28);
  band(a, b, 3.21, 3.28, 0.5, t.recess);
  const l = i === 2 ? 2.6 : 0.32, r = i === 2 ? b - 0.32 : b - 2.6;
  const n = Math.round((r - l) / 1.48);
  if (i === 2) gallery(f, r, (r - l) / n);
  for (let j = 1; j < n; j++) {
    const x = l + j * (r - l) / n;
    band(x - 0.034, x + 0.034, 3.89, 6.64, j % 4 ? 0.148 : 0.39, t.slate, 0.051);
  }
  // Low terrace walls stay tight against the Duke frontage. Leave
  // the entrance bay and its neighbouring lights free of planting.
  const pitch = w / Math.round(w / 4.7);
  const bays = i === 2 ? [[0.4, 3 * pitch], [3 * pitch + 1, 6 * pitch]] : [[2, 12], [16, 29], [31, 41]];
  studioBeds(mass, f, bays, i === 2 ? 0.87 : 1.68);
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
export function studioScreen({ length: w, band, panel }, bottom, top) {
  const bays = Math.ceil(w / 3);
  for (let j = 0; j <= bays; j++) {
    const a = w * j / bays;
    band(a - 0.051, a + 0.051, bottom + 0.07, top - 0.27, 0.16, t.slate);
  }
  const rows = Math.round((top - bottom - 0.58) / 0.205);
  for (let j = 0; j < rows; j++) {
    const y = bottom + 0.15 + j * 0.205;
    panel(0, w, y, y + 0.105, t.recess, 0.12, t.roofs[1]);
  }
}
