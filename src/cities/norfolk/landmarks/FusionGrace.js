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
  slab(width + 0.48, 3.13, 1.45, top + 1.24, top + 1.28, t.cornice);
  slab(width + 0.54, 3.19, 1.51, top + 1.28, top + 1.46, t.slate);
  slab(width + 0.57, 3.22, 1.55, top + 1.46, top + 1.74, indigo);
  slab(width + 0.59, 3.24, 1.57, top + 1.74, top + 1.81, t.tires);
  const brow = top / 4 + 0.28;
  slab(width + 0.45, 2.15, 1.89, brow, brow + 0.082, t.fusionLime);
  slab(width + 0.45, 2.15, 1.92, brow + 0.082, brow + 0.53, t.slate);
  slab(width + 0.48, 2.18, 1.95, brow + 0.53, brow + 0.59, t.silver);
  // Leave the front open below the transom for the inset door pair.
  slab(0.08, 1.32, 0.23, 0.04, 2.56, t.tires);
  slab(w / 9, 1.32, 0.23, 2.56, top + 1.24, t.tires);
  // One mitred post closes the gap between the two glazing planes.
  slab(0.068, 0.068, 0.35, 0.06, top + 1.24, t.tires);
}

// The broad green panel and its two narrow companions sit behind
// folded returns. Stagger the foliage in the existing vertex colour batch.
function planting(mass, { band, panel, point }, a, b, top) {
  const brow = top / 4 + 0.28, head = top - 0.67;
  // The upper blue box projects over the planting. The pale parapet
  // steps back from its folded metal cap below the flying roof.
  band(a, b, top, top + 0.075, 1.12, t.slate);
  band(a + 0.09, b - 0.09, top + 0.075, top + 0.68, 0.89, t.lintel);
  band(a + 0.06, b - 0.06, top + 0.68, top + 0.74, 0.93, t.silver);
  const pier = (l, r) => {
    band(l, r, 0.08, brow, 0.58, indigo);
    band(l, r, brow + 0.59, head, 1.08, indigo);
  };
  band(a, b, 0.08, top, 0.26, t.recess);
  let start = a;
  for (const [l, r] of [[a + 0.47, a + 2.56], [b - 1.72, b - 1.29], [b - 0.91, b - 0.48]]) {
    pier(start, l);
    band(l, r, 0.08, 0.51, 0.49, t.slate);
    // Carry the trays forward with the box so the narrow green slots
    // remain visible on the diagonal approach from Grace.
    panel(l, r, 0.51, brow, leafTints[4], 0.28);
    band(l, r, brow + 0.59, head, 0.78, leafTints[4], 0.25);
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
        const tray = y < brow ? 0.295 : 0.795;
        const d = tray + 0.115 + 0.068 * Math.sin(phase * 0.47);
        const base = [point(x - pitch * 0.64, tray), point(x + pitch * 0.64, tray)];
        const high = [point(tip - 0.054, d), point(tip + 0.054, d)];
        mass.loft(base, high, y, y + 0.32 + 0.064 * Math.sin(phase), leafTints[(i + j * 3) % 5]);
      }
    }
    start = r;
  }
  pier(start, b);
  band(a, b, head, top, 1.08, indigo);
  band(a - 0.45, a, 0, brow, 0.58, t.slate);
  band(a - 0.45, a + 0.06, 0, 0.47, 0.6, t.precast);
  band(a - 0.23, a + 0.06, 0.47, brow, 0.61, t.fusionLime, 0.58);
}

// Two fixed sidelights flank each leaf. Return the jambs from the
// projecting corner glass to a second plane of glass behind the hood.
function cornerEntry(mass, glass, f, l, r, brow) {
  const { point, band } = f, x = (l + r) / 2;
  const inset = face(mass, point(l, 0.04), point(r, 0.04));
  const mid = inset.length / 2;
  lights(glass, inset, mid - 1, mid + 1, 0.04, 2.47, 2, t.tires);
  doors(inset, mid, 1, t.tires, 2.47);
  for (const s of [-1, 1]) {
    const jamb = x + s, end = s < 0 ? l : r;
    const a = Math.min(jamb, end), b = Math.max(jamb, end);
    const fixed = face(mass, point(a, 0.175), point(b, 0.175));
    lights(glass, fixed, 0, fixed.length, 0.16, 2.56, 2, t.tires, 2);
    band(a, b, 0, 0.16, 0.31, t.slate);
    band(jamb - 0.062, jamb + 0.062, 0.04, 2.56, 0.34, t.tires, 0.04);
    const post = (a + b) / 2;
    band(post - 0.035, post + 0.035, 0.16, 2.56, 0.31, t.tires, 0.22);
    band(a, b, 2.03, 2.11, 0.29, t.tires, 0.22);
    const light = x + s * 1.52;
    band(light - 0.11, light + 0.11, brow - 0.023, brow, 1.42, t.lintel, 1.2);
    band(jamb - 0.09, jamb + 0.09, 2.53, 2.56, 0.81, t.lintel, 0.63);
  }
  band(x - 1, x + 1, 0, 0.04, 0.28, t.silver);
  band(l - 0.12, r + 0.34, 2.56, 2.83, 1.08, t.slate);
  band(l - 0.15, r + 0.37, 2.83, 2.88, 1.11, t.silver);
}

export function stairGlass(mass, glass, f, edge, top) {
  const { band, panel, length: w } = f;
  const entry = edge === 6;
  const l = entry ? w - w / 9 : 0, r = entry ? w : 1.32;
  const brow = top / 4 + 0.28;
  if (entry) planting(mass, f, w - 2 * w / 9, l, top);
  const panes = entry ? 5 : 2, roof = top + 1.24, step = (roof - brow) / 4;
  // Keep the curtain wall just outside the corner post.
  const pane = (x, u, y, v, seed) => glass.panel(f.point(x), f.point(u), y, v,
    t.windows[seed % 3], 0.243, t.officeGlass[seed % 4]);
  for (let j = 0; j < panes; j++) {
    const a = l + j * (r - l) / panes, b = a + (r - l) / panes;
    pane(a, b, entry ? 2.88 : 0.07, brow, j);
    for (let i = 0; i < 4; i++) {
      const y = brow + step * i;
      pane(a, b, y, y + step, j + i);
    }
    if (entry || j) band(a, a + 0.068, entry && j ? 2.88 : 0.06, roof, 0.35, t.tires, 0.22);
  }
  if (!entry) band(r - 0.068, r, 0.06, roof, 0.35, t.tires, 0.22);
  for (let i = 0; i < 4; i++) {
    const y = brow + step * i;
    if (i === 1 || i === 3) panel(l, r, y - 0.36, y + 0.44, indigo, 0.25);
    for (const h of [y - 0.38, y + 0.44, y + 0.83]) {
      if (h > brow + 0.59) band(l, r, h, h + 0.063, 0.302, t.tires, 0.22);
    }
  }
  if (entry) cornerEntry(mass, glass, f, l, r, brow);
  else band(l, r, 2.56, 2.72, 0.32, t.slate, 0.21);
}

// Grace Street exterior. The grille sits behind the two guide channels,
// under a lit soffit. Keep the backing opaque and the sill flush.
function rollingGrille({ band, panel }, a, b, head) {
  const l = a + 0.23, r = b - 0.23;
  band(a, b, 0, head, 0.076, t.tires);
  for (const u of [a, r]) {
    band(u, u + 0.23, 0, head, 0.321, t.bronze);
    band(u, u + 0.23, 0, 0.67, 0.364, t.precast);
    band(u, u + 0.23, 0.67, 0.72, 0.354, t.lintel);
  }
  for (const u of [l, r]) {
    band(u - 0.046, u + 0.046, 0, head, 0.261, t.slate, 0.082);
    panel(u - 0.022, u + 0.022, 0.04, head, t.silver, 0.268);
  }
  const count = Math.round((r - l) / 0.16);
  for (let i = 1; i < count; i++) {
    const u = l + i * (r - l) / count;
    panel(u - 0.012, u + 0.012, 0.09, head, t.roofs[1], 0.196);
  }
  for (let i = 1; i < 16; i++) {
    const y = 0.09 + (head - 0.09) * i / 16;
    panel(l, r, y, y + 0.018, t.roofs[1], 0.208);
  }
  band(l, r, 0, 0.09, 0.226, t.slate, 0.12);
  band(l, r, 0.09, 0.119, 0.232, t.silver, 0.12);
  band(l, r, head - 0.15, head, 0.34, t.slate);
  band(l, r, head - 0.066, head, 0.94, t.tires, 0.4);
  band(l + 0.22, r - 0.22, head - 0.09, head - 0.066, 0.78, t.lintel, 0.58);
}

// Two banks of tall glass share a pale projecting pier. Fold the
// cladding back over the parapet between the blue balcony frames.
export function graceStack(mass, glass, f, a, b, levels) {
  const { point, band, panel } = f;
  const podium = levels[1], top = levels.at(-1), mid = (a + b) / 2;
  rollingGrille(f, a, b, podium - 0.34);
  band(a, b, podium - 0.34, podium, 1.04, t.silver);
  band(a, b, podium, top - 0.26, 0.68, t.roofs[1]);
  band(a, b, top - 0.31, top + 0.34, 1.04, t.silver, -0.34);
  band(a, b, top + 0.34, top + 0.41, 1.09, t.slate, -0.39);
  for (const [l, r] of [[a, a + 0.25], [mid - 0.19, mid + 0.19], [b - 0.25, b]]) {
    band(l, r, podium, top - 0.31, 1.04, t.silver, 0.66);
    for (const y of levels.slice(2, -1)) panel(l, r, y, y + 0.027, t.roofs[1], 1.048);
  }
  for (const [l, r, side] of [[a + 0.25, mid - 0.19, -1], [mid + 0.19, b - 0.25, 1]]) {
    const wall = face(mass, point(l, 0.68), point(r, 0.68));
    const w = wall.length;
    for (let i = 1; i < levels.length - 1; i++) {
      const y = levels[i], head = levels[i + 1] - 0.61;
      lights(glass, wall, 0, w, y + 0.17, head, 2, t.tires, i + side);
      wall.band(0, w, y + 0.1, y + 0.19, 0.18, t.slate);
      wall.band(0, w, y + 0.81, y + 0.87, 0.112, t.slate);
      wall.band(w / 2 - 0.026, w / 2 + 0.026, y + 0.18, head, 0.135, t.slate);
      wall.panel(0, w, head + 0.12, head + 0.146, t.slate, 0.009);
      const vent = side < 0 ? 0.16 : w - 0.16;
      wall.band(vent - 0.066, vent + 0.066, head + 0.19, head + 0.285, 0.082, t.tires);
    }
  }
}

// Frames wrap one window group and one adjacent balcony. Alternate the
// height of the bottom rail, as on the built elevation along Grace.
export function colourFrames(f, edge, levels, pitch) {
  const { band, panel } = f;
  // Window bay, balcony bay, lowest framed level and finish.
  const groups = edge === 7
    ? [[1, 2, 2, indigo], [4, 3, 1, t.studioPaint[0]], [6, 7, 1, t.wilsonBlue]]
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
