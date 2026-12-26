import { FRONTAGE as t, leafTints } from '../materials.js';

// The Blocker hall has a second, recessed gable inside its red-edged
// porch. Keep the centre of the tympanum plain and the approach open.
export function hallPorch(mass, { band, rect, point, panel }, x) {
  const column = (x, z, r) => Array.from({ length: 14 }, (_, i) => {
    const a = i * Math.PI / 7;
    return point(x + r * Math.cos(a), z - r * Math.sin(a));
  });
  const red = t.paint[3];
  for (const s of [-1, 1]) {
    for (const [d, r] of [[1.75, 0.32], [3.96, 0.23]]) {
      const a = x + s * d;
      mass.block(column(a, 0.93, r), { top: 3.6, tone: red, edges: false });
      for (const y of [0, 3.45]) {
        mass.block(column(a, 0.93, r + 0.055), { base: y, top: y + 0.15, tone: t.stationBrick, edges: false });
      }
    }
    const l = s < 0 ? x - 4.45 : x + 1.55;
    band(l, l + 2.9, 3.55, 4.63, 1.41, t.lintel);
    band(l, l + 2.9, 4.52, 4.65, 1.46, t.precast);
    const strip = (d, w) => rect(x + s * d - w, x + s * d + w, 1.43, 1.12);
    mass.loft(strip(2.66, 1.12), strip(1.11, 1.11), 4.63, 5.64, t.lintel);
    mass.loft(strip(1.11, 1.11), strip(0, 0.024), 5.64, 6.9, t.lintel);
    const flashing = d => rect(x + s * d - 0.102, x + s * d + 0.102, 1.49, 1.12);
    mass.loft(flashing(3.79), flashing(0), 4.62, 7, red, { cap: true });
    const verge = d => rect(x + s * d - 0.065, x + s * d + 0.065, 1.47, 1.12);
    mass.loft(verge(1.58), verge(0), 4.62, 5.65, t.precast, { cap: true });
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
  for (let j = 1; j < n; j++) {
    const x = l + j * (r - l) / n;
    band(x - 0.034, x + 0.034, 3.89, 6.64, j % 4 ? 0.148 : 0.39, t.slate, 0.051);
  }
  // Low terrace walls stay tight against the Duke frontage. Leave
  // the entrance bay and its neighbouring lights free of planting.
  const pitch = w / Math.round(w / 4.7);
  const bays = i === 2 ? [[0.4, 3 * pitch], [3 * pitch + 1, 6 * pitch]] : [[2, 12], [16, 29], [31, 41]];
  for (const [l, r] of bays) {
    const depth = i === 2 ? 0.87 : 1.68;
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
