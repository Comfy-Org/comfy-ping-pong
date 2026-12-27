import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { lights } from './StreetFront.js';

// The end elevations in Clancy & Theys' Belmont exterior views have
// a small entrance between the middle pair of windows. Keep both
// thresholds flush with the path and the canopy above the door lights.
export function endPortal(glass, f) {
  const { band, panel, length } = f, x = length / 2;
  lights(glass, f, x - 0.8, x + 0.8, 0.06, 2.84, 2, t.bronze);
  doors(f, x, 0.76, t.bronze, 2.31);
  panel(x - 0.034, x + 0.034, 2.32, 2.84, t.bronze, 0.13);
  band(x - 0.92, x + 0.92, 0, 0.046, 0.31, t.cornice);
  band(x - 1.14, x + 1.14, 2.84, 3.04, 0.65, t.lintel);
  band(x - 1.21, x + 1.21, 3.04, 3.13, 0.72, t.cornice);
  for (const s of [-1, 1]) {
    const a = x + s * 0.91;
    band(a - 0.111, a + 0.111, 0.04, 2.84, 0.21, t.lintel);
    band(a - 0.15, a + 0.15, 0.05, 0.41, 0.25, t.precast);
    band(a - 0.15, a + 0.15, 2.68, 2.84, 0.36, t.precast);
    band(a - 0.075, a + 0.075, 1.61, 1.98, 0.33, t.bronze, 0.2);
    panel(a - 0.053, a + 0.053, 1.67, 1.93, t.shop, 0.342);
  }
}

// Rolled caps over tall paired casements. The arch flattens at the
// crown and continues back into the pitch to close the dormer cheeks.
export function dormerHead(mass, glass, f, y) {
  const { band, rect } = f;
  lights(glass, f, 0.18, 1.28, y + 0.69, y + 2.46, 2, t.lintel);
  band(0.03, 1.43, y + 0.6, y + 0.7, 0.18, t.precast);
  for (const a of [0.095, 1.365]) band(a - 0.054, a + 0.054, y + 0.62, y + 2.53, 0.13, t.lintel);
  band(-0.045, 1.505, y + 2.49, y + 2.57, 0.16, t.precast);
  const section = (w, d) => rect(0.73 - w, 0.73 + w, d, -1.56);
  for (const [r, h, d, tone] of [[0.76, 2.55, 0.13, t.lintel], [0.82, 2.62, 0.17, t.bronze]]) {
    mass.loft(section(r, d), section(0.46, d), y + h, y + h + 0.11, tone, { soffit: true });
    mass.loft(section(0.46, d), section(0.13, d), y + h + 0.11, y + h + 0.15, tone, { cap: true });
  }
}

// Standing seams run up the slope, ending against the diagonal
// hip where the available width narrows before the ridge.
export function mansardSeams(mass, { length, rect, band }, base, top) {
  const n = Math.round(length / 0.54);
  band(0, length, base, base + 0.09, 0.11, t.tires, -0.13);
  for (let i = 1; i < n; i++) {
    const x = i * length / n, run = Math.min(x, length - x, 2.35);
    const fold = d => rect(x - 0.023, x + 0.023, 0.042 - d, -0.018 - d);
    mass.loft(fold(0), fold(run), base, base + (top - base) * run / 2.35, t.tires);
  }
}

// Ochre grilles beside the Juliet rails and narrow shadow lines
// under the paired lights break up the tall rendered end walls.
export function endBay({ band, panel }, x, y, side) {
  if (!side) {
    band(x - 0.94, x + 0.94, y + 0.56, y + 0.66, 0.151, t.precast);
    return;
  }
  const u = x + side * 1.29;
  panel(u - 0.21, u + 0.21, y + 0.85, y + 1.78, t.stone, 0.055);
  for (let j = 0; j < 6; j++) {
    const h = y + 0.94 + j * 0.106;
    panel(u - 0.166, u + 0.166, h, h + 0.052, t.masonry[1], 0.071);
  }
  band(x - 0.98, x + 0.98, y + 2.72, y + 2.82, 0.23, t.precast);
}

// The York walk runs tight to the doors. Hang the deeper canopy from
// the brick piers, with a folded edge and lights under the outer beam.
export function yorkCanopy(mass, { band, panel, rect }, x, pitch) {
  const w = pitch / 2;
  band(x - w, x + w, 2.97, 3.13, 1.62, t.bronze, 0.93);
  band(x - w, x + w, 3.13, 3.22, 1.67, t.silver, 0.96);
  band(x - w, x + w, 2.914, 2.98, 1.58, t.precast, 0.19);
  for (const s of [-1, 1]) {
    const u = x + s * (w - 0.37);
    const strut = d => rect(u - 0.034, u + 0.034, d, d - 0.081);
    mass.loft(strut(1.52), strut(0.185), 3.21, 3.87, t.bronze);
    band(u - 0.081, u + 0.081, 3.78, 3.97, 0.205, t.silver);
    band(u - 0.073, u + 0.073, 3.22, 3.29, 1.56, t.bronze, 1.37);
    const lamp = x + s * (w - 0.22);
    band(lamp - 0.082, lamp + 0.082, 1.66, 2.19, 0.296, t.slate, 0.153);
    panel(lamp - 0.055, lamp + 0.055, 1.73, 2.12, t.shop, 0.308);
    const light = x + s * 0.83;
    band(light - 0.22, light + 0.22, 2.89, 2.92, 1.27, t.shop, 1.068);
  }
}
