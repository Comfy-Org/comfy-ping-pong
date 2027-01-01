import { FRONTAGE as t } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { rainPipe } from './SouthRows.js';
import { bar, doors } from './NorthTrim.js';

// Short commercial lots on West Tazewell and the service lane behind
// them. The corner across Granby is built with the civic block.
// Omit the corner returns onto Granby and the Market Street frontage.
const shops = new Map([
  [408624579, [0]], [408624580, [0]],
]);

// Three iron landings on the painted building. The open flights switch
// ends so the stair fits between the brick return and the opposite wall.
function alleyEscape(mass, f, rise) {
  const { band } = f;
  // Begin beyond the jog in the opposite wall at the brick apron.
  const left = 2.96, right = 6;
  for (let i = 0; i < 3; i++) {
    const y = 4.12 + i * rise, a = i % 2 ? right : left, b = i % 2 ? left : right;
    band(left - 0.88, right + 0.88, y - 0.12, y, 0.61, t.tires);
    band(left - 0.88, left, y - 0.12, y, 1.38, t.tires, 0.61);
    band(right, right + 0.88, y - 0.12, y, 1.38, t.tires, 0.61);
    for (const h of [0, 0.96]) band(left - 0.88, right + 0.88, y + h, y + h + 0.06, 1.38, t.tires, 1.32);
    for (let k = 0; k <= 24; k++) {
      const x = left - 0.85 + k * (right - left + 1.7) / 24;
      band(x - 0.019, x + 0.019, y, y + 0.97, 1.37, t.tires, 1.33);
    }
    for (const x of [left - 0.85, right + 0.85]) {
      band(x - 0.03, x + 0.03, y + 0.96, y + 1.02, 1.32, t.tires);
      const bracket = d => f.rect(x - 0.04, x + 0.04, d, d - 0.09);
      mass.loft(bracket(0.28), bracket(1.29), y - 0.67, y - 0.12, t.tires);
      for (let d = 0.39; d < 1.3; d += 0.19) band(x - 0.02, x + 0.02, y, y + 0.96, d, t.tires, d - 0.04);
    }
    if (i === 2) continue;
    for (const d of [0.69, 1.29]) {
      bar(mass, f, a, y, b, y + rise, 0.1, d, t.tires);
      bar(mass, f, a, y + 0.9, b, y + rise + 0.9, 0.05, d, t.tires);
    }
    for (let j = 1; j < 18; j++) {
      const x = a + (b - a) * j / 18, h = y + rise * j / 18;
      band(x - 0.092, x + 0.092, h - 0.057, h, 1.29, t.tires, 0.61);
      if (j % 3 === 0) band(x - 0.023, x + 0.023, h, h + 0.91, 0.69, t.tires, 0.64);
    }
  }
}

// The two long walls face service lanes, not the shopping street.
// Keep the original bond behind the reveals. The outer wythe starts
// above the lane, leaving only a low stone curb along the foot of it.
export function tazewellLane(mass, bricks, glass, f, top, painted) {
  const { point, band, panel, length: w } = f;
  const tone = painted ? t.paint[3] : t.masonry[2];
  const rise = painted ? (top - 4.54) / 3 : 3.39;
  const facing = (a, b, low, high) => {
    band(a, b, low, high, 0.216, tone);
    brickFace(bricks, point(a, 0.216), point(b, 0.216), high, tone, low, { offset: -b, rise: low });
  };
  const count = painted ? 13 : 7;
  let start = 0;
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * w / count;
    const half = painted ? 0.58 : 0.71;
    const a = x - half, b = x + half;
    facing(start, a, 3.36, top);
    let low = 3.36;
    for (let i = 0; i < (painted ? 3 : 2); i++) {
      const sill = 4.84 + rise * i, head = sill + 1.74;
      facing(a, b, low, sill);
      lights(glass, f, a, b, sill, head, 2, t.tires, j + i);
      panel(a, b, sill + 0.78, sill + 0.84, t.tires, 0.095);
      band(a - 0.08, b + 0.08, sill - 0.102, sill, 0.31, t.cornice);
      band(a - 0.13, b + 0.13, head, head + 0.16, 0.258, t.masonry[2]);
      low = head;
    }
    facing(a, b, low, top);
    start = b;
    // Shallow service doors interrupt the plinth. Avoid projecting
    // steps in the narrow throat where the lane meets Tazewell.
    const door = j === 2 || (painted && j === 9);
    const l = x - 0.76, r = x + 0.76;
    if (door) {
      panel(l, r, 0, 2.73, t.tires, 0.069);
      panel(l + 0.08, r - 0.08, 0.08, 2.62, t.slate, 0.083);
      band(l, r, 0, 0.047, 0.12, t.cornice);
      band(l - 0.1, r + 0.1, 2.73, 2.91, 0.16, t.stone);
      band(r - 0.23, r - 0.19, 0.93, 1.36, 0.124, t.silver, 0.078);
    }
    if (door || j % 3 === 1) {
      const y = door ? 1.81 : 2.19;
      panel(a, b, y, y + 0.54, t.tires, 0.094);
      for (let k = 0; k < 5; k++) panel(a + 0.05, b - 0.05, y + k * 0.09 + 0.06, y + k * 0.09 + 0.1, t.recess, 0.11);
    }
    // Leave the flush stone keys across the mouth of the east lane.
    const left = painted && !j ? 1.91 : w * j / count;
    const right = w * (j + 1) / count;
    band(left + 0.01, door ? l : right - 0.01, 0, 0.18, 0.104, t.cornice);
    if (door) band(r, right - 0.01, 0, 0.18, 0.104, t.cornice);
  }
  facing(start, w, 3.36, top);
  band(0, w, top, top + 0.29, 0.216, tone, -0.24);
  band(0, w, top + 0.29, top + 0.37, 0.26, painted ? t.bronze : t.stone, -0.28);
  if (painted) alleyEscape(mass, f, rise);
}

// The passage from Tazewell opens onto a small court behind the
// shops. Fit the returns to the exposed lengths between party walls.
// The three-bay end has a covered loading door under a raised parapet.
export function courtBays(mass, bricks, glass, f, top, { bays, floors = 2, loading = false, tone = t.masonry[1] }) {
  const { length: w, point, panel, rect, band } = f;
  const pitch = w / bays, rise = (top - 4.1) / floors;
  const facing = (a, b, low, high) => {
    band(a, b, low, high, 0.24, tone);
    brickFace(bricks, point(a, 0.24), point(b, 0.24), high, tone, low, { offset: -b, rise: low });
  };
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * pitch;
    const half = loading ? 0.94 : 0.69;
    const a = x - half, b = x + half;
    // Lay the outer brick leaf around the dark steel lights. Flare
    // each soldier head out to the jamb by half a brick.
    facing(j * pitch, a, 3.66, top);
    facing(b, (j + 1) * pitch, 3.66, top);
    let low = 3.66;
    for (let k = 0; k < floors; k++) {
      const sill = 4.64 + k * rise, head = sill + rise * 0.58;
      facing(a, b, low, sill);
      lights(glass, f, a, b, sill, head, loading ? 3 : 2, t.tires, j + k);
      for (const h of [0.35, 0.7]) {
        const y = sill + (head - sill) * h;
        panel(a, b, y, y + 0.052, t.tires, 0.088);
      }
      band(a - 0.092, b + 0.092, sill - 0.138, sill, 0.34, t.precast);
      const cut = d => rect(a - d, b + d, 0.293, 0.025);
      mass.loft(cut(0.05), cut(0.185), head, head + 0.26, t.masonry[2], { cap: true, soffit: true });
      low = head + 0.26;
    }
    facing(a, b, low, top);

    if (j === (loading ? 1 : 0)) {
      const l = x - half - 0.16, r = x + half + 0.16;
      panel(l, r, 0, 2.99, t.tires, 0.084);
      for (const mid of [(x + l) / 2, (x + r) / 2]) {
        const d = (r - l) / 4 - 0.035;
        panel(mid - d, mid + d, 0.055, 2.36, t.slate, 0.108);
        for (const y of [0.19, 1.27]) panel(mid - d + 0.08, mid + d - 0.08, y, y + 0.93, t.tires, 0.12);
      }
      band(x - 0.132, x - 0.09, 0.94, 1.31, 0.174, t.silver, 0.113);
      lights(glass, face(mass, point(l, 0.05), point(r, 0.05)), 0, r - l, 2.39, 2.97, 4, t.tires);
      band(l, r, 0, 0.033, 0.24, t.stone);
      band(l - 0.16, r + 0.16, 2.99, 3.18, 0.19, t.cornice);
      if (loading) {
        const roof = d => rect(l - 0.38, r + 0.38, d, d - 0.105);
        mass.loft(roof(1.46), roof(0.1), 3.12, 3.47, t.patina, { cap: true, soffit: true });
        band(l - 0.38, r + 0.38, 3, 3.12, 1.46, t.bronze, 1.35);
        for (const u of [l - 0.18, r + 0.18]) {
          const rod = d => rect(u - 0.024, u + 0.024, d, d - 0.05);
          mass.loft(rod(1.4), rod(0.15), 3.12, 4.21, t.tires);
        }
      }
    } else {
      lights(glass, f, a, b, 1.51, 2.93, 3, t.tires, j);
      band(a - 0.09, b + 0.09, 1.37, 1.51, 0.19, t.cornice);
      panel(a, b, 2.21, 2.27, t.tires, 0.1);
      band(a - 0.12, b + 0.12, 2.93, 3.14, 0.14, t.masonry[2]);
    }
  }
  band(0, w, 3.53, 3.66, 0.28, t.cornice);
  const pipe = loading ? w - 0.43 : 0.43;
  rainPipe(f, pipe, 3.66);
  band(pipe - 0.074, pipe + 0.074, 3.41, 3.53, 0.392, t.bronze, 0.068);
  band(pipe - 0.06, pipe + 0.06, 3.44, top - 0.4, 0.392, t.bronze, 0.25);
  band(pipe - 0.18, pipe + 0.18, top - 0.54, top - 0.3, 0.47, t.slate, 0.23);
  const cap = (a, b, y) => {
    band(a, b, top - 0.04, y, 0.24, tone, -0.23);
    band(a, b, y, y + 0.12, 0.32, t.cornice, -0.31);
    band(a, b, y + 0.12, y + 0.17, 0.35, t.slate, -0.34);
  };
  if (loading) {
    cap(0, pitch, top + 0.28);
    cap(pitch, w - pitch, top + 0.96);
    cap(w - pitch, w, top + 0.28);
  } else cap(0, w, top + 0.28);
}

// Low wired-glass roof lights over the narrow lots on either side
// of the court. The glazing and metal ribs share the ridge line.
export function roofLight(mass, { rect, band }, x, top) {
  band(x - 1.86, x + 1.86, top, top + 0.32, -3.13, t.recess, -5.61);
  const strip = (a, b, y, tone) => mass.loft(rect(a, b, -3.17, -5.57), rect(a, b, -4.32, -4.42),
    top + 0.32, top + y, tone, { cap: true });
  strip(x - 1.8, x + 1.8, 0.96, t.windows[1]);
  for (let i = -3; i <= 3; i++) strip(x + i * 0.6 - 0.032, x + i * 0.6 + 0.032, 1.025, t.slate);
  band(x - 1.84, x + 1.84, top + 0.95, top + 1.04, -4.29, t.slate, -4.45);
}

// Only the court end of the Brooke lot is inside the survey. Keep
// the top light, stack and flashing on this side of the roof.
export function courtRoof(mass, bricks, f, top) {
  const { band, length: w, rect } = f;
  roofLight(mass, f, w / 2, top);
  const stack = rect(0.79, 1.81, -2.66, -3.45);
  band(0.66, 1.94, top, top + 0.22, -2.53, t.slate, -3.58);
  mass.block(stack, { base: top, top: top + 2.13, tone: t.masonry[2], edges: false });
  around(mass, stack, ({ point, length }) => {
    brickFace(bricks, point(0), point(length), top + 2.13, t.masonry[2], top, { rise: 0 });
  });
  band(0.69, 1.91, top + 1.93, top + 2.12, -2.56, t.masonry[0], -3.55);
  band(0.65, 1.95, top + 2.12, top + 2.23, -2.52, t.cornice, -3.59);
  for (const x of [1.08, 1.52]) {
    band(x - 0.16, x + 0.16, top + 2.23, top + 2.48, -2.89, t.masonry[0], -3.21);
    band(x - 0.11, x + 0.11, top + 2.48, top + 2.49, -2.94, t.tires, -3.16);
  }
}

// Both roof decks sit behind the street cornices. Retain the footprint
// of the upper addition but lower its rear half to a louvered plant room.
export function tazewellRoofs(mass, bricks, glass, decks, ring, top, painted) {
  const f = painted ? face(mass, ring[3], ring[4]) : face(mass, ring[2], ring[3]);
  const { rect } = f;
  if (!painted) {
    roofSheets(decks, ring, top + 0.026, 3, 0.86);
    for (const x of [7.6, 17.3]) roofLight(mass, f, x, top);
    return;
  }
  // The photograph shows a shallow corbel course in the same red
  // as the painted front, with a thin metal drip above it.
  const front = face(mass, ring[2], ring[3]);
  const pitch = front.length / 42;
  for (let j = 0; j < 42; j++) {
    front.band((j + 0.19) * pitch, (j + 0.81) * pitch, top - 0.62, top - 0.43, 0.17, t.paint[3]);
  }
  front.band(0, front.length, top - 0.43, top - 0.37, 0.19, t.masonry[2]);
  front.band(0, front.length, top + 0.074, top + 0.13, 0.326, t.tires, -0.23);
  const wing = (a, b, high, plant) => {
    const outline = rect(a, b, -0.8, -10.3);
    mass.block(outline, { base: top, top: high, tone: t.masonry[2], roof: t.roofs[1], edges: false });
    roofSheets(decks, outline, high + 0.03, 0, 0.9);
    around(mass, outline, (wall, i) => {
      const { length: w, band, point, panel } = wall;
      brickFace(bricks, point(0), point(w), high, t.masonry[2], top, { rise: top });
      band(0, w, high - 0.15, high + 0.15, 0.09, t.cornice, -0.25);
      band(0, w, high + 0.15, high + 0.22, 0.14, t.slate, -0.29);
      if (plant ? i === 3 : i === 1) return;
      if (plant) {
        panel(0.75, w - 0.75, top + 0.51, high - 0.36, t.tires, 0.06);
        for (let k = 0; k < 7; k++) {
          const y = top + 0.57 + k * 0.13;
          band(0.78, w - 0.78, y, y + 0.057, 0.146, t.slate, 0.05);
        }
      } else {
        for (const x of [w * 0.27, w * 0.73]) {
          lights(glass, wall, x - 1.32, x + 1.32, top + 0.97, high - 0.65, 3, t.tires);
          band(x - 1.39, x + 1.39, top + 0.84, top + 0.97, 0.19, t.precast);
        }
      }
    });
  };
  wing(11, 19.8, top + 3.5, false);
  wing(19.8, 26, top + 1.86, true);
}

export function shopLayout(width) {
  const count = Math.max(1, Math.round(width / 5.36));
  return { count, bay: width / count, door: Math.floor(count / 2) };
}

// Fabric drops below the sloping cover, with a narrow return at each
// end. The valance and folding arms stay well above head height.
function shade(mass, { rect, band, panel }, l, r, tone) {
  const n = 4 * Math.round((r - l) / 1.44) - 1;
  for (let j = 0; j < n; j++) {
    const a = l + j * (r - l) / n, b = l + (j + 1) * (r - l) / n;
    const cloth = j % 4 === 1 ? t.precast : tone;
    const fold = (d, inset = 0) => rect(a + inset, b - inset, d, d - 0.063);
    mass.loft(fold(1.17), fold(0.18), 2.99, 3.52, cloth, { cap: true });
    panel(a, b, 2.815, 2.992, cloth, 1.17);
    mass.loft(fold(1.17, 0.054), fold(1.17), 2.752, 2.817, cloth, { soffit: true });
  }
  for (const u of [l + 0.072, r - 0.072]) {
    band(u - 0.031, u + 0.031, 2.797, 2.858, 1.109, t.bronze, 0.113);
  }
}

export function tazewellTrim(mass, f, id, edge, top, entry, count, n, floors) {
  if (!shops.get(id)?.includes(edge)) return;
  const { length: w, panel, band } = f;
  const bay = w / count, pitch = w / n, dy = (top - 4.1) / floors;
  const frame = id % 2 ? t.bronze : t.slate;
  for (let j = 0; j < count; j++) {
    const a = j * bay + 0.29, b = (j + 1) * bay - 0.29, x = (a + b) / 2;
    const door = entry && j === Math.floor(count / 2);
    shopTrim(mass, f, x, (b - a) / 2, door, frame);
    if (door && id % 3) shade(mass, f, x - bay * 0.46, x + bay * 0.46, id % 2 ? t.patina : t.slate);
    const panes = door ? 2 : Math.max(2, Math.round((b - a) / 1.42));
    const spacing = (b - a) / panes;
    // Individual transom lights over a framed timber stall riser.
    for (let i = 0; i < panes; i++) {
      const d = a + i * spacing;
      panel(d + spacing / 2 - 0.022, d + spacing / 2 + 0.022, 2.82, 3.47, frame, 0.118);
      if (i) band(d - 0.039, d + 0.039, 0.1, 3.52, 0.123, frame);
      if (door) continue;
      panel(d, d + spacing, 0.04, 0.36, frame, 0.104);
      panel(d + 0.087, d + spacing - 0.087, 0.11, 0.27, t.recess, 0.119);
    }
    if (door) doors(f, x, Math.min(1.02, bay * 0.32), frame);
    for (const d of [a - 0.112, b + 0.112]) {
      band(d - 0.068, d + 0.068, 0.09, 3.56, 0.174, frame);
      band(d - 0.097, d + 0.097, 0.065, 0.47, 0.197, t.stone);
      band(d - 0.092, d + 0.092, 3.41, 3.61, 0.214, t.precast);
    }
  }
  const half = Math.min(0.89, pitch * 0.31);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch;
    for (let k = 0; k < floors; k++) {
      const sill = 4.1 + dy * (k + 0.19), head = 4.1 + dy * (k + 0.76);
      for (const s of [-1, 1]) {
        const d = x + s * (half + 0.066);
        band(d - 0.044, d + 0.044, sill - 0.06, head, 0.135, t.masonry[2]);
        const m = x + s * half / 2;
        panel(m - 0.018, m + 0.018, sill + 0.07, head - 0.07, t.lintel, 0.114);
      }
      for (const s of [-1, 1]) {
        bar(mass, f, x + s * (half + 0.096), head + 0.057, x, head + 0.248,
          0.106, 0.192, t.masonry[2]);
      }
    }
  }
  // Break the upper frieze into panels above the shop piers.
  const y = top - 0.86;
  for (let i = 0; i < count; i++) {
    const a = i * bay, b = a + bay;
    band(a + 0.22, b - 0.22, y, y + 0.103, 0.25, t.masonry[2]);
    for (const x of [a + 0.29, b - 0.29]) {
      band(x - 0.11, x + 0.11, y - 0.086, top - 0.337, 0.338, t.cornice);
      band(x - 0.144, x + 0.144, y + 0.37, y + 0.463, 0.393, t.lintel);
    }
  }
  const teeth = Math.ceil(w / 0.67);
  for (let j = 0; j < teeth; j++) {
    const x = w * (j + 0.5) / teeth;
    band(x - 0.096, x + 0.096, top - 0.535, top - 0.294, 0.324, t.lintel, 0.18);
  }
}

// Framed timber kick panels and smaller upper shop lights. Carry
// the paired doors out to the sidelights without widening the leaves.
function shopTrim(mass, f, x, half, door, frame) {
  const { band, panel, rect } = f;
  const w = half * 2, leaf = Math.min(1.02, (w + 0.58) * 0.32);
  if (door) {
    for (const s of [-1, 1]) {
      const u = x + s * leaf * 0.5;
      panel(u - leaf * 0.46, u + leaf * 0.46, 0.36, 0.58, frame, 0.123);
      panel(u - 0.021, u + 0.021, 0.59, 2.41, frame, 0.125);
      for (const y of [0.91, 1.89]) panel(u - leaf * 0.48, u + leaf * 0.48, y, y + 0.044, frame, 0.129);
      if (half - leaf < 0.24) continue;
      const a = x + s * (leaf + half) / 2, r = (half - leaf) / 2;
      band(a - r, a + r, 0.075, 0.57, 0.155, frame);
      panel(a - r + 0.08, a + r - 0.08, 0.151, 0.49, t.recess, 0.169);
      panel(a - 0.024, a + 0.024, 0.58, 2.77, frame, 0.144);
    }
    band(x - half, x + half, 2.46, 2.53, 0.169, frame);
  } else {
    band(x - half, x + half, 0.411, 0.504, 0.204, t.stone);
    panel(x - half, x + half, 2.17, 2.213, frame, 0.132);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.123);
    const section = d => rect(u - 0.081, u + 0.081, d, 0.076);
    mass.loft(section(0.197), section(0.347), 3.25, 3.54, t.cornice);
    band(u - 0.115, u + 0.115, 3.54, 3.61, 0.391, t.lintel);
    if (!door) continue;
    band(u - 0.068, u + 0.068, 1.57, 2.08, 0.27, frame, 0.134);
    panel(u - 0.042, u + 0.042, 1.64, 2.012, t.shop, 0.284);
  }
}

// The stair faces the paired grates on the West Tazewell landing.
// Share the same splay between the concrete cut and the glazed returns.
export const deckStair = { left: 0.48, right: 6.1, half: 1.34, depth: 1.05, head: 2.46 };
export function deckRecess(point) {
  const { left, right, half, depth } = deckStair, x = (left + right) / 2;
  return [point(x - half), point(x - 1.16, -depth), point(x + 1.16, -depth), point(x + half)];
}

// The two sidelights turn back under the continuous transom. Carry
// the steel rails around the splay, stopping at the bronze door stops.
function stairEntry(mass, glass, { point, band }, x, dy) {
  const { left, right, half, head, depth } = deckStair;
  const [a, b, c, d] = deckRecess(point);
  const back = face(mass, b, c);
  lights(glass, back, 0, back.length, 0.035, head, 2, t.bronze);
  doors(back, back.length / 2, 1.06, t.bronze, 2.36);
  back.band(0, back.length, 0.02, 0.086, 0.164, t.silver);
  for (const offset of [0.122, 0.143]) {
    back.band(0.091, back.length - 0.091, 0.086, 0.09, offset + 0.008, t.slate, offset);
  }
  // Close the soffit between the concrete opening and the projecting transom.
  band(x - half, x + half, 2.409, head, 0.35, t.cornice, -0.055);
  for (const [l, r] of [[left, x - half], [x + half, right]]) {
    glass.panel(point(l), point(r), 0.09, head, t.windows[0], 0.35, t.sky);
  }
  glass.panel(point(left), point(right), head, dy - 0.2, t.windows[0], 0.35, t.sky);
  for (const [start, end] of [[point(x - half, 0.35), b], [c, point(x + half, 0.35)]]) {
    const side = face(mass, start, end), w = side.length;
    lights(glass, side, 0, w, 0.62, head, 1, t.slate);
    side.band(0, w, 0, 0.61, 0.081, t.slate);
    for (const [base, top] of [[0.03, 0.28], [0.61, 0.68], [1.018, 1.096]]) {
      side.band(0, w, base, top, 0.103, t.silver, 0.044);
    }
    side.band(0, w, 2.395, head, 0.109, t.bronze);
  }

  // Extend the paired flags up to the threshold. Keep their centre
  // joint on the seam between the two grates already in the walk.
  const front = s => point(x + s * half, 0.42);
  mass.block([front(-1), front(1), d, c, b, a], { top: 0.022, tone: t.slate, edges: false });
  for (const sign of [-1, 1]) {
    const flag = [point(x + sign * 0.012, 0.405), point(x + sign * (half - 0.078), 0.405),
      point(x + sign * (back.length / 2 - 0.096), 0.176 - depth), point(x + sign * 0.012, 0.176 - depth)];
    mass.block(sign > 0 ? flag : flag.reverse(), { base: 0.022, top: 0.035, tone: t.precast, edges: false });
    const u = x + sign * 0.54;
    band(u - 0.16, u + 0.16, 2.385, head, -0.33, t.slate, -0.58);
    band(u - 0.121, u + 0.121, 2.371, 2.385, -0.364, t.shop, -0.546);
  }
}

// Keep the canopy cantilevered off the brick jambs above the walk.
export function deckExit(mass, glass, f, dy) {
  const { band, rect, panel } = f;
  const { left, right, half } = deckStair, centre = (left + right) / 2;
  stairEntry(mass, glass, f, centre, dy);
  for (let j = 1; j <= 2; j++) {
    const x = left + j * (right - left) / 3 - 0.045;
    band(x - 0.055, x + 0.055, deckStair.head, dy - 0.14, 0.407, t.silver, 0.31);
  }
  band(0.4, right, dy - 0.25, dy + 0.04, 0.458, t.slate, 0.27);
  for (const [a, b] of [[0.35, centre - half], [centre + half, right]]) {
    band(a, b, 0.02, 0.28, 0.433, t.silver);
    panel(a, b, 0, 0.58, t.bronze, 0.056, t.masonry[2]);
  }
  // Continue the frame across the sidelights. Keep all the supports
  // on the stair face, leaving the brick footway open below the hood.
  for (const x of [0.419, right - 0.045]) {
    band(x - 0.058, x + 0.058, 0.03, dy, 0.439, t.slate);
  }
  for (const s of [-1, 1]) {
    const u = centre + s * half;
    band(u - 0.07, u + 0.07, 0.04, 2.52, 0.487, t.bronze, 0.313);
    const end = s < 0 ? left : right - 0.1;
    const l = Math.min(u, end), r = Math.max(u, end);
    band(l, r, 0.28, 0.61, 0.405, t.slate);
    band(l, r, 0.61, 0.68, 0.458, t.silver);
    band(l, r, 1.018, 1.096, 0.433, t.silver);
    band(l, r, 2.418, 2.501, 0.43, t.bronze);
    const lamp = s < 0 ? 0.23 : right + 0.13;
    band(lamp - 0.089, lamp + 0.089, 1.52, 2.31, 0.552, t.slate, 0.439);
    panel(lamp - 0.061, lamp + 0.061, 1.604, 2.228, t.lintel, 0.564, t.shop);
    const tie = d => rect(u - 0.027, u + 0.027, d, d - 0.061);
    mass.loft(tie(1.15), tie(0.442), 3.01, dy + 0.1, t.silver);
    band(u - 0.08, u + 0.08, dy - 0.021, dy + 0.158, 0.494, t.slate, 0.394);
    band(u - 0.041, u + 0.041, 2.703, 2.76, 1.19, t.bronze, 0.41);
  }
  band(centre - half, centre + half, 2.41, 2.54, 0.481, t.bronze, 0.31);
  band(centre - 1.61, centre + 1.61, 2.76, 2.94, 1.21, t.slate, 0.15);
  band(centre - 1.66, centre + 1.66, 2.94, 3.02, 1.26, t.silver, 0.15);
  band(centre - 0.69, centre + 0.69, 2.72, 2.76, 0.96, t.lintel, 0.79);
}

// Project the Tazewell courses past the corner to meet the Granby
// face. The two surveyed walls are slightly off a right angle.
function cornerBand({ band, length }, granby, from, low, high, depth, tone) {
  band(from, granby ? length : length + depth, low, high, depth, tone);
}

// The narrow end on Granby has just two lights across. Continue the
// rusticated second storey around to the recessed sashes on Tazewell,
// interrupting each pale course at the actual opening.
function stripedBase(glass, f, base, granby) {
  const { length: w, band } = f;
  const count = granby ? 2 : 13;
  const left = granby ? 1.36 : 1.32, right = w - (granby ? 1.36 : 1.26);
  const pitch = (right - left) / count;
  const course = (a, b) => {
    for (let i = 0; i < 4; i++) {
      const y = 4.52 + i * 0.86;
      band(a, b, y, y + 0.39, 0.09, t.precast);
    }
  };
  let prev = 0;
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * pitch;
    if (granby) {
      sash(glass, f, x, 1.42, 4.73, 7.36, i);
      band(x - 0.85, x + 0.85, 4.57, 4.73, 0.18, t.lintel);
    }
    const half = granby ? 0.8 : 0.89;
    course(prev, x - half);
    prev = x + half;
  }
  course(prev, w);
  cornerBand(f, granby, 0, base - 0.65, base - 0.22, 0.17, t.precast);
  cornerBand(f, granby, 0, base - 0.22, base, 0.28, t.lintel);
}

// A shallow segmental head with a pale key and two splayed springers.
// The attic windows finish square immediately under the bracket course.
function cornerSash(mass, glass, f, x, y, seed, attic) {
  const { band, panel, rect } = f;
  const head = y + (attic ? 2.41 : 2.82);
  sash(glass, f, x, 1.26, y + 0.49, head, seed);
  band(x - 0.76, x + 0.76, y + 0.36, y + 0.49, 0.158, t.lintel);
  for (const dx of [-0.29, 0.29]) {
    panel(x + dx - 0.02, x + dx + 0.02, y + 1.47, head, t.lintel, 0.114);
  }
  if (attic) return;
  const arch = r => rect(x - r, x + r, 0.084, 0.026);
  mass.loft(arch(0.68), arch(0.09), head, head + 0.14, t.recess);
  for (const s of [-1, 1]) {
    bar(mass, f, x + s * 0.7, head, x, head + 0.14, 0.098, 0.13, t.cornice);
  }
  for (const dx of [-0.68, 0, 0.68]) {
    const key = (u, r) => rect(u - r, u + r, 0.176, 0.02);
    const low = head + (dx ? -0.035 : 0.084);
    mass.loft(key(x + dx, 0.086), key(x + dx * 1.12, 0.145), low, low + 0.31, t.precast, { cap: true });
  }
}

function bracketCornice(mass, f, top, granby) {
  const { length: w, band, rect } = f;
  // Run the long mouldings through the corner and butt the short
  // return into them. Leave the party wall behind the end bracket.
  const strip = (a, b, d, tone) => band(granby ? 0 : -d, granby ? w : w + d, top + a, top + b, d, tone, -0.24);
  strip(-0.92, -0.77, 0.21, t.precast);
  strip(-0.77, -0.24, 0.14, t.bronze);
  const count = Math.round(w / 1.14);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * w / count;
    const cut = d => rect(x - 0.113, x + 0.113, d, 0.12);
    mass.loft(cut(0.27), cut(0.68), top - 0.74, top - 0.32, t.cornice, { soffit: true });
    band(x - 0.15, x + 0.15, top - 0.32, top - 0.22, 0.73, t.precast);
  }
  strip(-0.22, 0.07, 0.87, t.bronze);
  strip(0.07, 0.16, 0.94, t.cornice);
  strip(0.16, 0.29, 0.97, t.slate);
}

export function tazewellCorner(mass, bricks, glass, decks, ring, base, tone) {
  // The storey count is visible from both streets. Estimate the rise
  // from the window spacing above the existing two-storey base.
  const pitch = 3.46, top = base + pitch * 4;
  mass.block(ring, { base, top, tone, roof: t.roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.035, 3);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), top, tone, base, { rise: base });
    if (i !== 3 && i !== 4) {
      // A plain coping follows the jog in the service lane. The long
      // shared wall rises blind above the neighbouring shop roofs.
      band(0, w, top, top + 0.27, 0.025, t.cornice, -0.24);
      if (i === 0) {
        for (let j = 0; j < 4; j++) {
          const y = base + pitch * j;
          sash(glass, f, w / 2, 1.1, y + 0.5, y + 2.58, j);
        }
      }
      return;
    }
    const granby = i === 4, bays = granby ? 2 : 10;
    stripedBase(glass, f, base, granby);
    for (let j = 0; j < 4; j++) {
      const y = base + j * pitch;
      if (j) band(0, w, y - 0.09, y + 0.04, 0.114, t.precast);
      for (let k = 0; k < bays; k++) {
        const x = 1.36 + (k + 0.5) * (w - 2.72) / bays;
        cornerSash(mass, glass, f, x, y, j + k, j === 3);
      }
    }
    const step = (top - 0.92 - 4.08) / 40;
    for (let k = 0; k < 40; k++) {
      const y = 4.08 + k * step, run = k % 2 ? 0.81 : 1.16;
      band(0, run, y, y + step - 0.031, 0.194, t.precast);
      cornerBand(f, granby, w - run, y, y + step - 0.031, 0.194, t.precast);
    }
    bracketCornice(mass, f, top, granby);
  });
}
