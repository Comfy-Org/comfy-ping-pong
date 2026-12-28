import { FRONTAGE as t } from '../materials.js';
import { lights, windowBay } from './StreetFront.js';

// Three steel-framed lights in each opening. Divide only the smaller
// opening lights above the rail.
function steelWindow(glass, f, x, width, sill, head, seed) {
  const { band, panel } = f, l = x - width / 2, r = x + width / 2;
  const rail = sill + (head - sill) * 0.66;
  lights(glass, f, l, r, sill, head, 3, t.slate, seed);
  band(l, r, rail, rail + 0.09, 0.156, t.slate);
  for (let j = 0; j <= 3; j++) {
    const u = l + j * width / 3;
    band(u - 0.047, u + 0.047, sill, head, 0.139, t.slate);
    if (j < 3) panel(u + width / 6 - 0.018, u + width / 6 + 0.018, rail + 0.09, head, t.slate, 0.117);
  }
  band(l - 0.11, r + 0.11, sill - 0.13, sill, 0.18, t.lintel);
}

// The red brick returns on Wood and Bute have a shallow string course
// above the windows. Stop the brick heads short of the storey band.
export function courtWindow(glass, f, x, pitch, seed, wood) {
  const { band, panel } = f, half = pitch * 0.34;
  if (wood) {
    steelWindow(glass, f, x, half * 2, 0.93, 3.14, seed);
    for (const s of [-1, 1]) {
      const u = x + s * (half - 0.085);
      band(u - 0.103, u + 0.103, 0.631, 0.8, 0.134, t.cornice);
    }
  } else {
    // The mapped Bute walk meets the brickwork. Keep the original
    // opening at grade and fit the divided lights above its rail.
    windowBay(f, x, half * 2, 0.93, 2.21, seed, 0, 3);
    for (const u of [x - half * 2 / 3, x, x + half * 2 / 3]) {
      panel(u - 0.023, u + 0.023, 2.475, 3.14, t.slate, 0.111);
    }
  }
  const r = half + 0.14, count = Math.round(2 * r / 0.18);
  band(x - r, x + r, 3.14, 3.423, 0.128, t.masonry[2]);
  for (let j = 1; j < count; j++) {
    const u = x - r + 2 * r * j / count;
    panel(u - 0.01, u + 0.01, 3.14, 3.423, t.stone, 0.137);
  }
  band(x - r - 0.049, x + r + 0.049, 3.423, 3.502, 0.186, t.precast);
}

// The front of the hall sits against the walk. Seat the short canopy
// stays in the frieze and fit reflective glass only above the door rail.
export function workshopHead(glass, f, x, width, door) {
  const { band, panel, point } = f;
  const l = x - width / 2, r = x + width / 2;
  const n = door ? 4 : Math.round(width / 1.4);
  for (let j = 0; j < n; j++) {
    const a = l + j * width / n, b = l + (j + 1) * width / n;
    glass.panel(point(a + 0.067), point(b - 0.067), 2.86, 3.72, t.lancet, 0.116, t.sky);
  }
  band(l - 0.12, r + 0.12, 3.857, 3.999, 0.201, t.precast);
  for (const u of [l + 0.18, r - 0.18]) {
    band(u - 0.091, u + 0.091, 3.794, 4.049, 0.246, t.bronze);
    band(u - 0.14, u + 0.14, 4.049, 4.774, 0.153, t.masonry[1]);
    band(u - 0.19, u + 0.19, 4.774, 5.043, 0.219, t.precast);
  }
  panel(l + 0.429, r - 0.429, 4.146, 4.776, t.cornice, 0.052);
  panel(l + 0.511, r - 0.511, 4.223, 4.694, t.masonry[3], 0.068);
}

// A folded sun hood and two tapered brackets on the buff brick hall.
// Place the ventilation grilles in the wall below alternate sills.
export function workshopWindow(mass, glass, f, x, pitch, seed) {
  const { band, panel, rect } = f, half = pitch * 0.35;
  steelWindow(glass, f, x, half * 2, 1.18, 3.8, seed);
  panel(x - half, x + half, 2.011, 2.057, t.slate, 0.11);
  band(x - half - 0.17, x + half + 0.17, 3.8, 3.976, 0.224, t.precast);
  band(x - half - 0.21, x + half + 0.21, 3.976, 4.044, 0.569, t.slate);
  band(x - half - 0.21, x + half + 0.21, 4.044, 4.086, 0.59, t.silver, 0.483);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.098);
    const brace = d => rect(u - 0.048, u + 0.048, d, 0.073);
    band(u - 0.054, u + 0.054, 1.05, 3.8, 0.125, t.masonry[1]);
    mass.loft(brace(0.143), brace(0.535), 3.62, 3.976, t.slate);
  }
  if (seed % 2) return;
  panel(x - 0.69, x + 0.69, 0.493, 0.92, t.cornice, 0.06);
  panel(x - 0.634, x + 0.634, 0.548, 0.865, t.recess, 0.075);
  for (let i = 0; i < 4; i++) {
    const y = 0.567 + i * 0.076;
    panel(x - 0.623, x + 0.623, y, y + 0.037, t.slate, 0.093, t.silver);
  }
}

// The raised roof monitor keeps its eight bays on each side. The
// bronze uprights bridge the sill flashing and the parapet above.
export function monitorLights(glass, f) {
  const { length: w, band, panel } = f, pitch = (w - 2) / 8;
  lights(glass, f, 1, w - 1, 6.11, 7.65, 8, t.bronze);
  band(0.89, w - 0.89, 5.98, 6.11, 0.18, t.lintel);
  band(1, w - 1, 7.126, 7.216, 0.141, t.bronze);
  band(0.87, w - 0.87, 7.65, 7.75, 0.243, t.slate);
  for (let j = 0; j <= 8; j++) {
    const u = 1 + j * pitch;
    band(u - 0.056, u + 0.056, 5.61, 8.22, 0.209, t.bronze);
    if (j < 8) panel(u + pitch / 2 - 0.023, u + pitch / 2 + 0.023, 6.11, 7.65, t.bronze, 0.127);
  }
  band(0, w, 5.46, 5.61, 0.234, t.slate, -0.093);
  band(0, w, 8.21, 8.69, 0.22, t.lintel, -0.29);
  band(0, w, 8.69, 8.771, 0.274, t.silver, -0.331);
}
