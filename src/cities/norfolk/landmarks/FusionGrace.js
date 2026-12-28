import { FRONTAGE as t, leafTints } from '../materials.js';
import { face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';

// The exterior photos show two different corners. At Grace, a blue
// portal and planting rise beside a glass stair under a thin flying roof.
const indigo = t.studioPaint[5];

// Use both mapped wall directions for the turn. The roof continues
// over the stair so the raised strip of glass closes against a soffit.
export function graceCorner(mass, side, grace, top) {
  const w = side.length, origin = grace.point(0);
  const p = side.point(w, 1), q = grace.point(0, 1);
  const sum = p.map((v, i) => v + q[i] - 2 * origin[i]);
  const scale = 2 / (sum[0] ** 2 + sum[1] ** 2);
  const turn = d => origin.map((v, i) => v + d * scale * sum[i]);
  const far = (l, r) => side.point(w - l).map((v, i) => v + grace.point(r)[i] - origin[i]);
  function slab(l, r, depth, base, high, tone) {
    const ring = [side.point(w - l, depth), turn(depth), grace.point(r, depth), far(l, r)];
    mass.block(ring, { base, top: high, tone, roof: tone, soffit: true, edges: false });
  }
  const width = 2 * w / 9;
  slab(width, 2.2, 0.13, top, top + 1.28, t.glass);
  slab(width + 0.54, 3.19, 1.51, top + 1.28, top + 1.46, t.slate);
  slab(width + 0.57, 3.22, 1.55, top + 1.46, top + 1.74, indigo);
  slab(width + 0.59, 3.24, 1.57, top + 1.74, top + 1.81, t.tires);
  const brow = top / 4 + 0.28;
  slab(width + 0.45, 2.15, 1.89, brow, brow + 0.082, leafTints[3]);
  slab(width + 0.45, 2.15, 1.92, brow + 0.082, brow + 0.53, t.slate);
  slab(width + 0.48, 2.18, 1.95, brow + 0.53, brow + 0.59, t.silver);
  slab(w / 9, 1.32, 0.23, 0.04, top + 1.28, t.tires);
}

// The broad green panel and its two narrow companions sit behind
// folded returns. Stagger the foliage in the existing vertex colour batch.
function planting(mass, { band, panel, point }, a, b, top) {
  const head = top - 0.67;
  band(a, b, 0.08, top, 0.26, t.recess);
  let start = a;
  for (const [l, r] of [[a + 0.47, a + 2.56], [b - 1.72, b - 1.29], [b - 0.91, b - 0.48]]) {
    band(start, l, 0.08, head, 0.58, indigo);
    band(l, r, 0.08, 0.51, 0.49, t.slate);
    panel(l, r, 0.51, head, leafTints[4], 0.28);
    // Short tapered sprays break up the face of each planting tray.
    // Vary their tips and inclination without changing between loads.
    const cols = Math.ceil((r - l) / 0.19);
    for (let i = 0; i < cols; i++) {
      const pitch = (r - l) / cols;
      for (let j = 0; j < 49; j++) {
        const phase = i * 31 + j * 47 + i * j;
        const y = 0.52 + (head - 0.82) * (j + 0.43 * Math.sin(phase)) / 49;
        const x = l + pitch * (i + 0.5);
        const tip = x + 0.085 * Math.cos(phase);
        const d = 0.41 + 0.068 * Math.sin(phase * 0.47);
        const base = [point(x - pitch * 0.64, 0.295), point(x + pitch * 0.64, 0.295)];
        const high = [point(tip - 0.054, d), point(tip + 0.054, d)];
        mass.loft(base, high, y, y + 0.32 + 0.064 * Math.sin(phase), leafTints[(i + j * 3) % 5]);
      }
    }
    start = r;
  }
  band(start, b, 0.08, head, 0.58, indigo);
  band(a, b, head, top, 0.58, indigo);
  band(a, a + 0.17, 0.09, top / 4 + 0.28, 0.6, leafTints[3], 0.55);
}

export function stairGlass(mass, glass, f, edge, top) {
  const { band, panel, length: w } = f;
  const entry = edge === 6;
  const l = entry ? w - w / 9 : 0, r = entry ? w : 1.32;
  const brow = top / 4 + 0.28;
  if (entry) planting(mass, f, w - 2 * w / 9, l, top);
  const panes = entry ? 5 : 2, step = (top + 1.28 - brow) / 4;
  // Keep the curtain wall just outside the corner post.
  const pane = (x, u, y, v, seed) => glass.panel(f.point(x), f.point(u), y, v,
    t.windows[seed % 3], 0.243, t.officeGlass[seed % 4]);
  for (let j = 0; j < panes; j++) {
    const a = l + j * (r - l) / panes, b = a + (r - l) / panes;
    pane(a, b, 0.07, brow, j);
    for (let i = 0; i < 4; i++) {
      const y = brow + step * i;
      pane(a, b, y, y + step, j + i);
    }
    band(a, a + 0.068, entry && j ? 2.72 : 0.06, top + 1.28, 0.31, t.tires, 0.22);
  }
  band(r - 0.068, r, 0.06, top + 1.28, 0.31, t.tires, 0.22);
  for (let i = 0; i < 4; i++) {
    const y = brow + step * i;
    for (const h of [y + 0.44, y + 0.83, y + 2.72]) panel(l, r, h, h + 0.063, t.tires, 0.269);
  }
  band(l, r, 2.56, 2.72, 0.49, t.slate, 0.21);
  if (entry) {
    const x = (l + r) / 2;
    const front = face(mass, f.point(0, 0.23), f.point(w, 0.23));
    for (const s of [-1, 1]) {
      const u = x + s * 1.52;
      band(u - 0.034, u + 0.034, 0.06, 2.56, 0.314, t.tires, 0.22);
      band(u - 0.11, u + 0.11, brow - 0.023, brow, 1.42, t.lintel, 1.2);
    }
    doors(front, x, 1.02, t.tires, 2.47);
    band(x - 0.045, x + 0.045, 0.06, 2.48, 0.37, t.slate, 0.22);
    band(l, r, 2.68, 2.79, 1.05, t.silver, 0.21);
  }
}

// Between the two blue frames on Grace, a strip of dark cladding
// projects over a rolling grille. Recess the gate between the metal
// guides and keep the full width of the apron level to the sill.
export function graceStack(mass, glass, f, a, b, levels) {
  const { point, band, panel } = f;
  const podium = levels[1], top = levels.at(-1), width = b - a;
  band(a, b, 0, podium, 0.11, t.tires);
  band(a, b, 0, 0.09, 0.238, t.slate);
  for (const u of [a, b - 0.23]) {
    band(u, u + 0.23, 0, podium, 0.321, t.slate);
    band(u - 0.018, u + 0.248, 0, 0.67, 0.364, t.precast);
    band(u + 0.082, u + 0.148, 0.67, podium - 0.34, 0.354, t.silver);
  }
  const count = Math.round((width - 0.46) / 0.19);
  for (let i = 1; i < count; i++) {
    const u = a + 0.23 + i * (width - 0.46) / count;
    panel(u - 0.016, u + 0.016, 0.09, podium - 0.34, t.roofs[1], 0.196);
  }
  for (let i = 1; i < 16; i++) {
    const y = 0.09 + (podium - 0.43) * i / 16;
    panel(a + 0.23, b - 0.23, y, y + 0.021, t.roofs[1], 0.208);
  }
  band(a, b, podium - 0.34, podium, 0.96, t.slate);
  band(a + 0.36, b - 0.36, podium - 0.368, podium - 0.336, 0.71, t.lintel, 0.57);
  const wall = face(mass, point(a, 0.71), point(b, 0.71));
  band(a, b, podium, top - 0.26, 0.71, t.roofs[1]);
  for (const u of [a, b - 0.28]) band(u, u + 0.28, podium - 0.19, top - 0.26, 0.964, t.silver);
  band(a, b, podium - 0.19, podium, 0.963, t.silver);
  band(a, b, top - 0.31, top, 0.963, t.silver);
  for (let i = 1; i < levels.length - 1; i++) {
    const y = levels[i], head = levels[i + 1] - 0.57;
    lights(glass, wall, 0.45, width - 0.45, y + 0.34, head, 3, t.slate, i);
    for (const h of [y + 0.26, y + 0.94, head]) wall.band(0.4, width - 0.4, h, h + 0.072, 0.156, t.slate);
    for (let j = 0; j <= 3; j++) {
      const u = 0.45 + (width - 0.9) * j / 3;
      wall.band(u - 0.031, u + 0.031, y + 0.32, head, 0.131, t.slate);
    }
    for (const u of [0.64, width - 0.64]) {
      wall.band(u - 0.079, u + 0.079, head + 0.14, head + 0.23, 0.094, t.tires);
    }
  }
}

// Frames wrap one window group and one adjacent balcony. Alternate the
// height of the bottom rail, as on the built elevation along Grace.
export function colourFrames(f, edge, levels, pitch) {
  const { band, panel } = f;
  // Window bay, balcony bay, lowest framed level and finish.
  const groups = edge === 7
    ? [[1, 2, 2, indigo], [4, 3, 1, t.studioPaint[0]], [6, 7, 1, t.wilsonBlue],
      [11, 12, 2, t.studioPaint[0]], [14, 13, 2, t.wilsonBlue]]
    : [[4, 3, 1, t.studioPaint[0]], [6, 5, 2, indigo]];
  for (const [windows, balcony, first, tone] of groups) {
    const a = Math.min(windows, balcony) * pitch, b = a + 2 * pitch;
    const bottom = levels[first], head = levels.at(-1) - 0.25;
    // Extend the painted cheek back to the cladding on each side.
    for (const x of [a, b - 0.24]) band(x, x + 0.24, bottom, head, 1.61, tone, 0.044);
    band(a, b, bottom - 0.14, bottom + 0.16, 1.61, tone, 0.044);
    band(a, b, head - 0.26, head, 1.61, tone, 0.044);
    const x = windows * pitch;
    for (let i = first; i < levels.length - 1; i++) {
      const y = levels[i];
      panel(x + 0.03, x + pitch - 0.03, y + 0.04, levels[i + 1] - 0.03, tone, 0.045);
      for (const s of [-1, 1]) {
        const u = x + pitch * (0.5 + s * 0.224);
        const head = levels[i + 1] - 0.42;
        band(u - 0.57, u + 0.57, head, head + 0.085, 0.31, tone);
        for (const v of [u - 0.54, u + 0.54]) band(v - 0.045, v + 0.045, y + 0.38, head, 0.228, tone);
      }
    }
  }
}
