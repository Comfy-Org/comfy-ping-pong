import { FRONTAGE as t } from '../materials.js';
import { deckRecess, deckStair } from './CityHallFronts.js';
import { brickFace, face, lights, sash } from './StreetFront.js';
import { rainPipe } from './SouthRows.js';
import { bar, doors } from './NorthTrim.js';

// Short commercial lots on West Tazewell and the service lane behind
// them. The corner across Granby is built with the civic block.
// Omit the corner returns onto Granby and the Market Street frontage.
const shops = new Map([
  [408624584, [3, 2]], [408624583, [0, 4]], [408624581, [3]],
  [408624579, [0]], [408624580, [0]],
]);

export function shopLayout(width) {
  const count = Math.max(1, Math.round(width / 5.36));
  return { count, bay: width / count, door: Math.floor(count / 2) };
}

export function recessedShopEdge(id) {
  return id === 408624583 || id === 408624584 ? shops.get(id)[0] : -1;
}

// The narrow shop and its taller neighbour share a transom line. Fold
// just the lower glass back under it, leaving the street piers in place.
export function shopShell(mass, bricks, glass, { ring, id }, edge, top, tone) {
  const { length: w, point, band } = face(mass, ring[edge], ring[(edge + 1) % ring.length]);
  const { bay, door } = shopLayout(w);
  const x = (door + 0.5) * bay, l = door * bay + 0.29, r = (door + 1) * bay - 0.29;
  const corner = id === 408624584, frame = corner ? t.slate : t.bronze;
  const depth = corner ? 1.68 : 1.23, half = corner ? 1.11 : 1.02, head = 2.72;
  const opening = [point(l), point(x - half, -depth), point(x + half, -depth), point(r)];
  const outline = ring.slice();
  outline.splice(edge + 1, 0, ...opening);
  mass.block(outline, { top: head, tone, edges: false });
  mass.block(ring, { base: head, top, tone, roof: t.roofs[1], soffit: true, edges: false });
  for (const [a, b] of [[0, l], [r, w]]) {
    brickFace(bricks, point(a), point(b), head, tone, 0, { offset: a });
    mass.panel(point(a), point(b), 0, 0.58, t.bronze, 0.056, t.stone);
  }
  brickFace(bricks, point(0), point(w), top, tone, head, { rise: head });
  mass.panel(point(0), point(w), top - 0.44, top, t.cornice, 0.056, t.lintel);

  // Return the panelled stall risers along both splayed display cases.
  for (const i of [0, 2]) {
    const side = face(mass, opening[i], opening[i + 1]), end = side.length;
    lights(glass, side, 0, end, 0.51, head, corner ? 2 : 1, frame, id + i);
    side.band(0, end, 0, 0.5, 0.11, frame);
    side.panel(0.12, end - 0.12, 0.12, 0.39, t.recess, 0.122);
    side.band(0, end, 0.48, 0.56, 0.158, corner ? t.lintel : t.stone);
    side.band(0, end, 2.14, 2.2, 0.11, frame);
    for (const u of [0, end]) side.band(u - 0.043, u + 0.043, 0.05, head, 0.123, frame);
  }
  const back = face(mass, opening[1], opening[2]);
  lights(glass, back, 0, half * 2, 0.09, head, 2, frame, id);
  doors(back, half, half - 0.116, frame);
  back.band(0, half * 2, 0, 0.093, 0.194, t.silver);
  back.panel(0.116, half * 2 - 0.116, 0.31, 0.51, frame, 0.112);
  back.panel(0, half * 2, 2.14, 2.2, frame, 0.118);

  // A dark border follows the tapered stone landing, wholly inside the lot.
  mass.block([...opening].reverse(), { top: 0.047, tone: frame, roof: frame, edges: false });
  const inset = [point(l + 0.26, -0.127), point(r - 0.26, -0.127),
    point(x + half - 0.1, -depth + 0.24), point(x - half + 0.1, -depth + 0.24)];
  mass.block(inset, { base: 0.047, top: 0.055, tone: t.stone, roof: t.precast, edges: false });
  const tiles = corner ? 5 : 3;
  for (let i = -tiles; i <= tiles; i++) {
    const u = x + i * 0.264;
    const diamond = [point(u - 0.088, -0.32), point(u, -0.232), point(u + 0.088, -0.32), point(u, -0.408)];
    mass.block(diamond, { base: 0.055, top: 0.06, tone: frame, roof: i % 2 ? frame : t.stone, edges: false });
  }
  for (const u of corner ? [x - 0.58, x + 0.58] : [x]) {
    const d = -depth / 2;
    band(u - 0.184, u + 0.184, 2.625, head, d + 0.184, frame, d - 0.184);
    band(u - 0.145, u + 0.145, 2.58, 2.625, d + 0.145, t.shop, d - 0.145);
  }
}

// The narrow passage between the brick and buff shops has only
// high service lights at grade. Keep the drain shoes against the
// wall and carry the brick heads across the smaller upper sashes.
export function shopReturn(mass, glass, f, top) {
  const { length, rect, band, panel } = f;
  for (const u of [0.57, length - 0.57]) {
    rainPipe(f, u, top - 0.63);
    const hopper = r => rect(u - r, u + r, r + 0.116, 0.043);
    mass.loft(hopper(0.057), hopper(0.181), top - 1.03, top - 0.699, t.bronze);
    band(u - 0.209, u + 0.209, top - 0.713, top - 0.569, 0.322, t.slate);
  }
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * length / 5;
    const head = top - 1.42, sill = head - 1.996;
    sash(glass, f, x, 1.225, sill, head, j);
    for (const y of [sill + 0.54, head - 0.456]) panel(x - 0.596, x + 0.596, y, y + 0.033, t.lintel, 0.117);
    band(x - 0.741, x + 0.741, sill - 0.129, sill, 0.177, t.precast);
    const lintel = r => rect(x - r, x + r, 0.149, 0.034);
    mass.loft(lintel(0.706), lintel(0.845), head + 0.062, head + 0.329, t.masonry[2], { cap: true });
    if (j % 2) {
      panel(x - 0.471, x + 0.471, 0.094, 0.492, t.bronze, 0.08);
      for (let i = 0; i < 5; i++) {
        const y = 0.132 + i * 0.072;
        panel(x - 0.419, x + 0.419, y, y + 0.032, t.cornice, 0.094);
      }
      continue;
    }
    lights(glass, f, x - 1.072, x + 1.072, 2.052, 3.238, 4, t.slate, j);
    band(x - 1.175, x + 1.175, 1.93, 2.066, 0.183, t.cornice);
    band(x - 1.146, x + 1.146, 3.225, 3.429, 0.13, t.masonry[2]);
    panel(x - 1.069, x + 1.069, 2.591, 2.65, t.slate, 0.125);
  }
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

// The taller corner shop has a stone head below each projecting cap.
// Fold the sill brackets back into the wall above the panelled apron.
function stoneSash(mass, f, x, half, sill, head, upper) {
  const { band, panel, rect } = f;
  if (!upper) band(x - half - 0.13, x + half + 0.13, head, head + 0.17, 0.16, t.precast);
  band(x - half - 0.17, x + half + 0.17, head + 0.17, head + 0.258, 0.235, t.lintel);
  const key = r => rect(x - r, x + r, 0.244, 0.121);
  mass.loft(key(0.076), key(0.142), head, head + 0.294, t.precast, { cap: true });
  band(x - half - 0.12, x + half + 0.12, sill - 0.045, sill, 0.218, t.precast);
  for (const sign of [-1, 1]) {
    const u = x + sign * (half - 0.044);
    const bracket = d => rect(u - 0.093, u + 0.093, d, 0.021);
    mass.loft(bracket(0.079), bracket(0.178), sill - 0.408, sill - 0.17, t.lintel);
    panel(u - 0.124, u + 0.124, head + 0.045, head + 0.135, t.cornice, 0.171);
  }
  if (!upper) return;
  const r = half - 0.207;
  panel(x - r, x + r, sill - 0.864, sill - 0.201, t.cornice, 0.055);
  panel(x - r + 0.066, x + r - 0.066, sill - 0.801, sill - 0.27, t.masonry[2], 0.071);
  const y = sill - 0.537;
  for (const s of [-1, 1]) {
    bar(mass, f, x - 0.435, y, x, y + s * 0.185, 0.04, 0.119, t.precast);
    bar(mass, f, x + 0.435, y, x, y + s * 0.185, 0.04, 0.119, t.precast);
  }
}

// The adjacent low shop has taller sashes with divided top lights.
function dividedSash({ panel, band }, x, half, sill, head) {
  const rail = head - 0.49;
  panel(x - half, x + half, rail, rail + 0.052, t.lintel, 0.128);
  for (let m = -3; m <= 3; m += 2) {
    const u = x + m * half / 4;
    panel(u - 0.016, u + 0.016, rail, head - 0.07, t.lintel, 0.126);
  }
  band(x - half - 0.16, x + half + 0.16, sill - 0.267, sill - 0.17, 0.147, t.masonry[2]);
  for (let m = -5; m <= 5; m++) {
    const u = x + m * (half + 0.16) / 5.5;
    panel(u - 0.011, u + 0.011, sill - 0.266, sill - 0.17, t.cornice, 0.154);
  }
}

export function tazewellTrim(mass, f, id, edge, top, entry, count, n, floors) {
  if (!shops.get(id)?.includes(edge)) return;
  const { length: w, panel, band } = f;
  const bay = w / count, pitch = w / n, dy = (top - 4.1) / floors;
  const frame = id % 2 ? t.bronze : t.slate;
  const stone = id === 408624584;
  for (let j = 0; j < count; j++) {
    const a = j * bay + 0.29, b = (j + 1) * bay - 0.29, x = (a + b) / 2;
    const door = entry && j === Math.floor(count / 2);
    const inset = door && edge === recessedShopEdge(id);
    shopTrim(mass, f, x, (b - a) / 2, door, frame, stone, inset);
    if (door && id % 3) shade(mass, f, x - bay * 0.46, x + bay * 0.46, id % 2 ? t.patina : t.slate);
    const panes = door ? 2 : Math.max(2, Math.round((b - a) / 1.42));
    const spacing = (b - a) / panes;
    // Individual transom lights over a framed timber stall riser.
    for (let i = 0; i < panes; i++) {
      const d = a + i * spacing;
      panel(d + spacing / 2 - 0.022, d + spacing / 2 + 0.022, 2.82, 3.47, frame, 0.118);
      if (stone && entry) {
        const mid = d + spacing / 2;
        for (const y of [2.875, 3.409]) {
          bar(mass, f, d, 3.142, mid, y, 0.026, 0.149, t.shop);
          bar(mass, f, d + spacing, 3.142, mid, y, 0.026, 0.149, t.shop);
        }
      }
      if (i) band(d - 0.039, d + 0.039, inset ? 2.77 : 0.1, 3.52, 0.123, frame);
      if (door) continue;
      panel(d, d + spacing, 0.04, 0.36, frame, 0.104);
      panel(d + 0.087, d + spacing - 0.087, 0.11, 0.27, t.recess, 0.119);
    }
    if (door && !inset) doors(f, x, Math.min(1.02, bay * 0.32), frame);
    if (!door && stone && bay > 3.8) {
      band(a, b, 2.87, 2.99, 0.97, frame);
      for (const d of [a + 0.28, b - 0.28]) {
        const tether = z => f.rect(d - 0.023, d + 0.023, z, z - 0.068);
        mass.loft(tether(0.91), tether(0.163), 2.98, 3.61, t.bronze);
      }
    }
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
        band(d - 0.044, d + 0.044, sill - 0.06, head, 0.135, stone ? t.lintel : t.masonry[2]);
        const m = x + s * half / 2;
        panel(m - 0.018, m + 0.018, sill + 0.07, head - 0.07, t.lintel, 0.114);
      }
      if (stone) stoneSash(mass, f, x, half, sill, head, k === floors - 1);
      else {
        for (const s of [-1, 1]) {
          bar(mass, f, x + s * (half + 0.096), head + 0.057, x, head + 0.248,
            0.106, 0.192, t.masonry[2]);
        }
        if (id === 408624583) dividedSash(f, x, half, sill, head);
      }
    }
  }
  // Break the upper frieze into panels above the shop piers.
  const y = top - 0.86;
  for (let i = 0; i < count; i++) {
    const a = i * bay, b = a + bay;
    band(a + 0.22, b - 0.22, y, y + 0.103, 0.25, stone ? t.precast : t.masonry[2]);
    for (const x of [a + 0.29, b - 0.29]) {
      band(x - 0.11, x + 0.11, y - 0.086, top - 0.337, 0.338, t.cornice);
      band(x - 0.144, x + 0.144, y + 0.37, y + 0.463, 0.393, t.lintel);
    }
  }
  const teeth = Math.ceil(w / (stone ? 0.48 : 0.67));
  for (let j = 0; j < teeth; j++) {
    const x = w * (j + 0.5) / teeth;
    band(x - 0.096, x + 0.096, top - 0.535, top - 0.294, 0.324, t.lintel, 0.18);
  }
}

// Framed timber kick panels and smaller upper shop lights. Carry
// the paired doors out to the sidelights without widening the leaves.
function shopTrim(mass, f, x, half, door, frame, stone, inset) {
  const { band, panel, rect } = f;
  const w = half * 2, leaf = Math.min(1.02, (w + 0.58) * 0.32);
  if (door && !inset) {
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
  } else if (!door) {
    band(x - half, x + half, 0.411, 0.504, 0.204, stone ? t.lintel : t.stone);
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
export function deckExit(mass, glass, f, dy, floors) {
  const { band, rect, panel } = f;
  const { left, right, half } = deckStair, centre = (left + right) / 2;
  stairEntry(mass, glass, f, centre, dy);
  for (let i = 0; i < floors; i++) {
    const y = i * dy;
    for (let j = 1; j <= 2; j++) {
      const x = left + j * (right - left) / 3 - 0.045;
      band(x - 0.055, x + 0.055, y + (i ? 0.22 : 2.46), y + dy - 0.14, 0.407, t.silver, 0.31);
    }
    band(0.4, right, y + dy - 0.25, y + dy + 0.04, 0.458, t.slate, 0.27);
    if (i) {
      band(0.36, right, y + 0.04, y + 0.16, 0.412, t.bronze);
      band(0.36, right, y + 1.06, y + 1.134, 0.421, t.silver, 0.33);
    }
  }
  // Continue the frame across the sidelights. Keep all the supports
  // on the stair face, leaving the brick footway open below the hood.
  for (const x of [0.419, right - 0.045]) {
    band(x - 0.058, x + 0.058, 0.03, dy * floors, 0.439, t.slate);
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
