import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, doors, fanlight, roundel } from './NorthTrim.js';
import { courtBays, courtRoof, roofLight } from './Tazewell.js';
import { rainPipe } from './SouthRows.js';

// West Tazewell. The district inventory counts three bays at street
// level. Its elevation description distinguishes the mezzanine lights
// and four upper openings of the stone front from the taller neighbour.
const inset = 0.29, upperFraction = 0.83;
const gardenTop = 8.32, wingTop = 4.17;

function vestibule(mass, glass, wall, x, half, depth, stone) {
  const { point, band } = wall;
  const l = x - half, r = x + half;
  const back = face(mass, point(l, -depth), point(r, -depth));
  const frame = stone ? t.bronze : t.slate;
  const head = stone ? 2.62 : 3.18;
  lights(glass, back, 0, 2 * half, 0.08, 2.42, stone ? 2 : 1, frame);
  lights(glass, back, 0, 2 * half, 2.42, head, stone ? 2 : 1, frame, 2);
  if (stone) doors(back, half, half - 0.08, frame);
  else {
    for (const a of [0.06, 2 * half - 0.06]) back.band(a - 0.04, a + 0.04, 0, head, 0.117, frame);
    back.band(0, 2 * half, 2.39, 2.47, 0.12, frame);
    back.band(0.18, 0.22, 0.9, 1.52, 0.18, t.silver, 0.062);
    back.panel(0, 2 * half, 0.08, 0.31, frame, 0.111);
  }
  for (const u of [l, r]) {
    band(u - 0.036, u + 0.036, 0, head, 0, stone ? t.cornice : frame, -depth);
  }
  // A shallow stone sill joins the recessed tile to the brick paving.
  // The stone facade sits closer to the inside course of the walk.
  const reach = stone ? 0.19 : 0.31;
  mass.loft(wall.rect(l, r, reach, -0.012), wall.rect(l, r, reach - 0.064, -0.012),
    0.004, 0.035, t.lintel, { cap: true });
  band(l, r, 0, 0.035, -0.012, frame, -depth);
  band(l + 0.11, r - 0.11, 0.035, 0.043, -0.084, t.precast, 0.16 - depth);
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.19;
    const tile = [point(u - 0.057, -0.24), point(u, -0.183), point(u + 0.057, -0.24), point(u, -0.297)];
    mass.block(tile, { base: 0.043, top: 0.048, tone: frame, roof: frame, edges: false });
  }
  return [point(l, -inset), point(l, -depth), point(r, -depth), point(r, -inset)];
}

// Both the arch soffit and the fanlight follow the same chords.
// Fill the spandrels out to the jambs, leaving a real opening below.
function stoneArch(mass, f, x, radius, depth) {
  const { rect, band, point } = f;
  const spring = 2.62, outer = radius + 0.21;
  const back = face(mass, point(0, -depth), point(f.length, -depth));
  const section = (u, side, rim) => {
    const a = Math.max(0.003, radius * Math.cos(u));
    const edge = Math.sqrt(outer * outer - (radius * Math.sin(u)) ** 2);
    const l = rim ? a : edge, r = rim ? edge : outer + 0.06;
    return rect(x + (side < 0 ? -r : l), x + (side < 0 ? -l : r),
      rim ? 0.113 : 0, rim ? -depth : -inset);
  };
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
    const lo = spring + radius * Math.sin(a), hi = spring + radius * Math.sin(b);
    for (const side of [-1, 1]) for (const rim of [true, false]) {
      mass.loft(section(a, side, rim), section(b, side, rim), lo, hi,
        rim ? t.lintel : t.precast);
    }
    const pane = u => {
      const r = Math.max(0.004, radius * Math.cos(u));
      return back.rect(x - r, x + r, 0.081, 0);
    };
    mass.loft(pane(a), pane(b), lo, hi, t.windows[1]);
  }
  // Continue the outer curve across the solid wall above the opening.
  const crown = a => {
    const r = Math.max(0.003, outer * Math.cos(a));
    return rect(x - r, x + r, 0.113, -inset);
  };
  const start = Math.asin(radius / outer), step = (Math.PI / 2 - start) / 4;
  for (let i = 0; i < 4; i++) {
    const angle = start + i * step, next = angle + step;
    mass.loft(crown(angle), crown(next), spring + outer * Math.sin(angle),
      spring + outer * Math.sin(next), t.lintel);
  }
  fanlight(mass, back, x, spring, radius, t.bronze, 0.13);
  const key = r => rect(x - r, x + r, 0.165, -inset);
  mass.loft(key(0.102), key(0.181), spring + radius - 0.08, spring + radius + 0.31, t.lintel, { cap: true });
  for (const s of [-1, 1]) {
    const u = x + s * (radius + 0.106);
    band(u - 0.105, u + 0.105, 0, spring, 0.092, t.lintel, -inset);
    band(u - 0.149, u + 0.149, spring - 0.14, spring, 0.152, t.lintel, -inset);
  }
}

// The stone office has a stone head below each projecting cap.
// Fold the sill brackets back into the wall above the panelled apron.
function stoneSash(mass, f, x, half, sill, head) {
  const { band, panel, rect } = f;
  band(x - half - 0.13, x + half + 0.13, head, head + 0.17, 0.16, t.precast);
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
  const r = half - 0.207;
  panel(x - r, x + r, sill - 0.602, sill - 0.115, t.cornice, 0.055);
  panel(x - r + 0.066, x + r - 0.066, sill - 0.557, sill - 0.16, t.precast, 0.071);
  const y = sill - 0.358;
  for (const s of [-1, 1]) {
    bar(mass, f, x - 0.435, y, x, y + s * 0.133, 0.031, 0.119, t.cornice);
    bar(mass, f, x + 0.435, y, x, y + s * 0.133, 0.031, 0.119, t.cornice);
  }
}

function stoneFront(mass, glass, f, back, top) {
  const { length: w, band, rect } = f;
  const x = w / 2, half = 0.99, depth = 1.38;
  const cut = vestibule(mass, glass, f, x, half, depth, true);
  stoneArch(mass, f, x, half, depth);
  const bay = (w - 0.44) / 3;
  for (const side of [-1, 1]) {
    const u = x + side * bay;
    // A narrow stone mullion separates each pair. The grille stops
    // beneath the nearly square lights at the mezzanine.
    for (const sign of [-1, 1]) {
      const m = u + sign * 0.48;
      lights(glass, back, m - 0.43, m + 0.43, 0.78, 2.47, 1, t.bronze);
      lights(glass, back, m - 0.43, m + 0.43, 2.65, 3.53, 1, t.bronze, 2);
      for (const offset of [-0.245, 0, 0.245]) {
        band(m + offset - 0.014, m + offset + 0.014, 0.8, 2.47, -0.039, t.bronze, -0.075);
      }
      for (const y of [0.91, 2.24]) band(m - 0.43, m + 0.43, y, y + 0.046, 0, t.bronze, -0.083);
    }
    band(u - 0.05, u + 0.05, 0.78, 3.53, 0.014, t.lintel, -inset);
    band(u - 0.91, u + 0.91, 0, 0.78, 0.02, t.precast, -inset);
    band(u - 0.91, u + 0.91, 2.47, 2.65, 0.073, t.precast, -inset);
    band(u - 0.91, u + 0.91, 3.53, 3.62, 0, t.precast, -inset);
    band(u - 1, u + 1, 0.65, 0.8, 0.109, t.lintel, -inset);
    // Projecting paired jambs and the two dressed end piers.
    for (const [a, b] of [[1.2, bay - 0.91], [bay + 0.91, x]]) {
      const l = x + (side < 0 ? -b : a), r = x + (side < 0 ? -a : b);
      band(l, r, 0, 3.64, 0.048, t.precast, -inset);
      band(l, r, 0, 0.61, 0.149, t.cornice);
      band(l, r, 3.21, 3.52, 0.181, t.lintel);
      band(l - 0.04, r + 0.04, 3.51, 3.63, 0.244, t.cornice);
      for (let i = 1; i < 6; i++) {
        const m = l + i * (r - l) / 6;
        band(m - 0.027, m + 0.027, 0.73, 3.18, 0.082, t.lintel, 0.048);
      }
      for (const m of [l + 0.088, r - 0.088]) {
        roundel(mass, f, m, 3.37, 0.101, 0.226, t.precast, 8);
        roundel(mass, f, m, 3.37, 0.043, 0.257, t.cornice, 8);
      }
    }
  }
  band(0, w, 3.61, 4.52, 0.03, t.precast, -inset);
  band(0, w, 3.97, 4.13, 0.231, t.cornice);
  band(0, w, 4.13, 4.24, 0.314, t.lintel);
  const sill = 4.85, head = 7.34, margin = 0.44, pitch = (w - 2 * margin) / 4;
  const pier = 0.254, radius = pitch / 2 - pier;
  band(0, w, 4.52, sill, 0, t.precast, -inset);
  band(0, w, head, top + 0.52, 0.012, t.precast, -inset);
  for (let j = 0; j < 4; j++) {
    const u = margin + (j + 0.5) * pitch;
    lights(glass, back, u - radius, u + radius, sill, head, 2, t.bronze, j);
    back.band(u - radius, u + radius, head - 0.71, head - 0.644, 0.135, t.bronze);
    stoneSash(mass, f, u, radius, sill, head);
  }
  // Pair the shafts and the brackets on the same axes. The corner
  // piers continue the jambs into the return below the coping.
  for (let j = 0; j <= 4; j++) {
    const u = margin + j * pitch;
    band(j ? u - pier : 0, j < 4 ? u + pier : w, sill, head, 0, t.precast, -inset);
    f.panel(u - 0.188, u + 0.188, 4.52, 7.36, t.cornice, 0.018);
    for (const sign of [-1, 1]) {
      const m = u + sign * 0.111;
      const section = (r, out) => rect(m - r, m + r, out, -0.014);
      band(m - 0.098, m + 0.098, 4.24, 4.52, 0.176, t.lintel);
      mass.loft(section(0.082, 0.15), section(0.067, 0.13), 4.52, 7.36, t.lintel);
      band(m - 0.095, m + 0.095, 4.52, 4.61, 0.19, t.lintel);
      band(m - 0.1, m + 0.1, 7.36, 7.55, 0.175, t.lintel);
      mass.loft(section(0.065, 0.177), section(0.078, 0.325), 7.55, top - 0.13, t.precast);
    }
  }
  band(0, w, top - 0.43, top - 0.31, 0.217, t.cornice);
  mass.loft(rect(0, w, 0.31, -0.29), rect(-0.05, w + 0.05, 0.49, -0.31),
    top - 0.12, top + 0.08, t.lintel, { cap: true });
  band(0, w, top + 0.48, top + 0.58, 0.154, t.cornice, -0.35);
  return cut;
}

// Two recessed street doors flank a single shop window. Carry the
// cream fins past the bronze panels to the stepped parapet.
function decoFront(mass, glass, f, back, top) {
  const { length: w, band, panel } = f;
  const pitch = (w - 0.44) / 3, mid = w / 2;
  const cut = [];
  for (const side of [-1, 1]) {
    const x = mid + side * (mid - 1.056);
    cut.push(...vestibule(mass, glass, f, x, 0.635, 0.91, false));
    for (const s of [-1, 1]) {
      const u = x + s * 0.844;
      band(u - 0.21, u + 0.21, 0, 3.59, 0.016, t.precast, -inset);
      band(u - 0.21, u + 0.21, 0, 0.327, 0.046, t.slate);
    }
    // The exterior photograph shows a triple stepped stone reveal
    // and a reeded soffit over the bronze-framed glass door.
    band(x - 0.645, x + 0.645, 3.18, 3.59, 0, t.precast, -inset);
    for (let i = 0; i < 3; i++) {
      const r = 0.64 + i * 0.081, y = 3.18 + i * 0.081;
      const out = 0.055 - i * 0.015;
      band(x - r - 0.08, x + r + 0.08, y, y + 0.08, out, t.lintel, -0.034);
      for (const s of [-1, 1]) {
        const u = x + s * (r + 0.04);
        band(u - 0.04, u + 0.04, 0.327, y, out, t.lintel, 0.015);
      }
    }
    for (let i = -9; i <= 9; i++) {
      const u = x + i * 0.063;
      band(u - 0.017, u + 0.017, 3.138, 3.18, 0.045, t.cornice, -0.91);
    }
  }
  lights(glass, back, 2.11, w - 2.11, 0.46, 3.56, 2, t.slate, 3);
  band(2.11, w - 2.11, 0, 0.46, -0.038, t.bronze, -inset);
  band(2.03, w - 2.03, 0.39, 0.49, 0.099, t.lintel, -inset);
  back.band(2.11, w - 2.11, 2.56, 2.63, 0.105, t.slate);
  band(0, w, 3.55, 4.17, 0.031, t.paint[0], -inset);
  band(0, w, 3.56, 3.69, 0.197, t.slate);
  for (let i = 0; i < 4; i++) {
    const x = 0.22 + pitch * i, end = !i || i === 3;
    const r = end ? 0.22 : 0.119, high = top + (end ? 0.36 : 0.76);
    band(x - r, x + r, 4.1, high, 0.067, t.paint[0], -inset);
    band(x - r / 2, x + r / 2, 4.19, high - 0.08, 0.137, t.lintel);
    if (i === 3) continue;
    const l = x + r, h = x + pitch - (i === 2 ? 0.22 : 0.119);
    for (const y of [4.33, 7.74]) {
      lights(glass, back, l, h, y, y + 2.31, 2, t.slate, i);
      back.band(l, h, y + 1.62, y + 1.69, 0.115, t.slate);
      band(l, h, y - 0.16, y, 0.058, t.lintel, -inset);
      band(l, h, y + 2.31, y + 3.25, -0.053, t.bronze, -inset);
      for (let j = 1; j < 8; j++) {
        const u = l + (h - l) * j / 8;
        panel(u - 0.027, u + 0.027, y + 2.41, y + 3.14, t.paint[2], -0.044);
      }
    }
    const highBay = top + (i === 1 ? 0.68 : 0.27);
    band(l, h, top - 0.12, highBay, 0.018, t.paint[0], -inset);
    band(l, h, highBay - 0.086, highBay, 0.106, t.lintel, -0.38);
  }
  return cut;
}

// The narrow passage between the two brick flanks has only
// high service lights at grade. Keep the drain shoes against the
// wall and carry the brick heads across the smaller upper sashes.
function shopReturn(mass, bricks, glass, f, base, top, tone) {
  const { length, rect, band, panel, point } = f;
  const back = face(mass, point(0, -inset), point(length, -inset));
  const lower = [], upper = [];
  // Lay the bond from the same end of every pier and spandrel.
  // The broad service lights cut the lower wall only. Above the
  // floor joint the two sashes in each bay share a narrower reveal.
  const skin = (a, b, low, high) => brickFace(bricks, point(a), point(b), high, tone, low,
    { offset: length - b, rise: low });
  const opening = (cuts, a, b, low, high) => {
    cuts.push(point(a), back.point(a), back.point(b), point(b));
    for (const [l, r] of [[point(a), back.point(a)], [back.point(b), point(b)]]) {
      brickFace(bricks, l, r, high, tone, low, { rise: low });
    }
  };
  const fill = (a, b, low, high) => {
    band(a, b, low, high, 0, tone, -inset);
    skin(a, b, low, high);
  };
  for (const u of [0.57, length - 0.57]) {
    rainPipe(f, u, top - 0.63);
    const hopper = r => rect(u - r, u + r, r + 0.116, 0.043);
    mass.loft(hopper(0.057), hopper(0.181), top - 1.03, top - 0.699, t.bronze);
    band(u - 0.209, u + 0.209, top - 0.713, top - 0.569, 0.322, t.slate);
  }
  let foot = 0, pier = 0;
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * length / 5, l = x - 0.6125, r = x + 0.6125;
    skin(pier, l, base, top + 0.27);
    opening(upper, l, r, base, top);
    pier = r;
    let low = base;
    for (const floor of [0, 1]) {
      const head = top - 4.83 + floor * 3.41, sill = head - 1.996;
      fill(l, r, low, sill);
      sash(glass, back, x, r - l, sill, head, j + 1 - floor);
      for (const y of [sill + 0.54, head - 0.456]) back.panel(l, r, y, y + 0.033, t.lintel, 0.117);
      band(x - 0.741, x + 0.741, sill - 0.129, sill, 0.177, t.precast, -inset);
      const lintel = half => rect(x - half, x + half, 0.149, -inset);
      mass.loft(lintel(0.706), lintel(0.845), head, head + 0.267, t.masonry[2],
        { cap: true, soffit: true });
      // The joints fan out to the wider top of the flat arch.
      for (let k = 1; k < 9; k++) {
        const u = 2 * k / 9 - 1;
        bar(mass, f, x + u * 0.706, head, x + u * 0.845, head + 0.267, 0.013, 0.155, t.stone);
      }
      low = head + 0.267;
    }
    fill(l, r, low, top);
    skin(l, r, top, top + 0.27);
    if (j % 2) {
      panel(x - 0.471, x + 0.471, 0.094, 0.492, t.bronze, 0.08);
      for (let i = 0; i < 5; i++) {
        const y = 0.132 + i * 0.072;
        panel(x - 0.419, x + 0.419, y, y + 0.032, t.cornice, 0.094);
      }
      continue;
    }
    const a = x - 1.072, b = x + 1.072;
    skin(foot, a, 0, base);
    opening(lower, a, b, 0, base);
    foot = b;
    fill(a, b, 0, 2.066);
    lights(glass, back, a, b, 2.066, base, 4, t.slate, j);
    band(x - 1.175, x + 1.175, 1.93, 2.066, 0.183, t.cornice, -inset);
    band(x - 1.146, x + 1.146, base, base + 0.204, 0.13, t.masonry[2], -inset);
    back.band(a, b, 2.591, 2.65, 0.125, t.slate);
    for (let i = 1; i < 4; i++) {
      const u = a + i * (b - a) / 4;
      back.band(u - 0.029, u + 0.029, 2.066, base, 0.128, t.slate);
    }
  }
  skin(foot, length, 0, base);
  skin(pier, length, base, top + 0.27);
  return { lower, upper };
}

// A lower version of the Brooke court monitor, parallel to the
// passage. Leave the flue and original roof light at the far end.
function passageRoof(mass, decks, glass, { rect, band }, top) {
  const curb = rect(5.32, 12.52, -2.28, -4.98);
  band(5.18, 12.66, top, top + 0.19, -2.14, t.slate, -5.12);
  mass.block(curb, { base: top + 0.19, top: top + 1.09, tone: t.bronze, edges: false });
  around(mass, curb, (wall, i) => {
    const count = i % 2 ? 3 : 8;
    lights(glass, wall, 0.09, wall.length - 0.09, top + 0.24, top + 1.04, count, t.slate, i);
    wall.band(0, wall.length, top + 0.19, top + 0.28, 0.11, t.silver);
  });
  const rim = rect(5.15, 12.69, -2.11, -5.15), ridge = rect(5.15, 12.69, -3.56, -3.7);
  mass.loft(rim, ridge, top + 1.09, top + 1.68, t.slate, { cap: true, soffit: true });
  for (const i of [0, 2]) {
    roofSheets(decks, [rim[i], rim[i + 1], ridge[i + 1], ridge[i]], top + 1.11, 0, 0.8, 0.59 / 1.45);
  }
  band(5.1, 12.74, top + 1.68, top + 1.77, -3.51, t.slate, -3.75);
}

// Cut the garden wall back only at the openings. The low wing and
// upper storey end on different survey lines, so each has its own
// row of reveals. Keep the projecting stonework above the passage.
function gardenWall(mass, glass, wall, side, top) {
  const { length: w, band } = wall;
  const wing = w - side.length;
  const lower = [], upper = [];
  function opening(f, cuts, x, sill, head, seed, steel = false) {
    const { band, point } = f;
    const half = steel ? 0.71 : 0.62, l = x - half, r = x + half;
    const base = f === wall ? 0 : wingTop, high = f === wall ? wingTop : top;
    cuts.push(point(l), point(l, -inset), point(r, -inset), point(r));
    band(l, r, base, sill, 0, t.paint[0], -inset);
    band(l, r, head, high, 0, t.paint[0], -inset);
    if (steel) {
      const rear = face(mass, point(0, -inset), point(f.length, -inset));
      lights(glass, rear, l, r, sill, head, 3, t.slate);
      rear.band(l, r, 2.5, 2.56, 0.11, t.slate);
    } else {
      sash(glass, f, x, 2 * half, sill, head, seed, -inset);
      f.panel(l, r, head - 0.42, head - 0.38, t.lintel, 0.127 - inset);
    }
    band(l - 0.105, r + 0.105, sill - 0.136, sill, 0.153, t.lintel, -inset);
    band(l - 0.105, r + 0.105, head, head + 0.143, 0.079, t.precast);
    for (const u of [l, r]) band(u - 0.038, u + 0.038, sill, head, 0.038, t.precast, -inset);
  }
  band(0, w, 0, 0.58, 0.06, t.cornice);
  band(0, w, 0.58, 0.68, 0.094, t.lintel);
  band(0, w, 4.03, 4.18, 0.103, t.lintel);
  // Lead the downpipes into flared collector boxes under the two
  // parapets. The shoes remain tight against the garden plinth.
  for (const [x, y] of [[0.53, wingTop], [wing + 0.36, top]]) {
    rainPipe(wall, x, y);
    const throat = r => wall.rect(x - r, x + r, r + 0.115, 0.046);
    mass.loft(throat(0.062), throat(0.177), y - 0.48, y - 0.21, t.bronze);
    band(x - 0.185, x + 0.185, y - 0.21, y + 0.055, 0.303, t.bronze);
    band(x - 0.211, x + 0.211, y + 0.055, y + 0.123, 0.329, t.slate);
  }
  for (const x of [wing * 0.29, wing * 0.75]) opening(wall, lower, x, 1.89, 3.12, 0, true);
  band(w - 0.64, w, 0.68, top, 0.073, t.precast);
  band(w - 0.77, w, top - 0.43, top + 0.08, 0.12, t.lintel);
  side.band(0, side.length, top - 0.25, top - 0.13, 0.089, t.cornice);
  side.band(0, side.length, top - 0.13, top, 0.144, t.lintel);
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * side.length / 5;
    opening(side, upper, x, 5.02, 7.11, j);
    if (j === 4) continue;
    const u = wing + x;
    opening(wall, lower, u, 1.69, 3.22, j + 1);
    // Vent frames sit inside the existing plinth projection.
    if (j % 2) {
      wall.panel(u - 0.42, u + 0.42, 0.122, 0.463, t.recess, 0.069);
      for (let i = 0; i < 5; i++) {
        const y = 0.152 + i * 0.061;
        wall.panel(u - 0.385, u + 0.385, y, y + 0.026, t.bronze, 0.079);
      }
    }
  }
  return { lower, upper };
}

// The short end of the low wing faces the service court. Keep its
// doorway on the return, clear of the tighter passage to the lawn.
function courtWing(mass, glass, end, rear, upper) {
  const { length: w, band, panel } = end;
  band(0, w, 0, 0.46, 0.086, t.stone);
  band(0, w, 3.54, 3.73, 0.137, t.cornice);
  band(0.34, w - 0.34, 0, 3.01, 0.123, t.precast);
  const frame = face(mass, end.point(0, 0.105), end.point(w, 0.105));
  lights(glass, frame, 0.48, w - 0.48, 0.09, 2.83, 2, t.slate);
  doors(frame, w / 2, w / 2 - 0.48, t.slate, 2.23);
  panel(0.48, w - 0.48, 2.22, 2.31, t.slate, 0.193);
  band(0.22, w - 0.22, 2.98, 3.15, 0.28, t.lintel);
  rear.band(0, rear.length, 0, 0.46, 0.086, t.stone);
  rear.band(0, rear.length, 3.54, 3.73, 0.137, t.cornice);
  rainPipe(rear, 0.32, 4.22);
  for (let i = 0; i < 3; i++) {
    const x = rear.length * (i + 0.5) / 3;
    lights(glass, rear, x - 0.94, x + 0.94, 1.38, 3.04, 3, t.slate, i);
    rear.panel(x - 0.94, x + 0.94, 2.5, 2.56, t.slate, 0.11);
    rear.band(x - 1.05, x + 1.05, 1.23, 1.38, 0.19, t.precast);
    const u = upper.length * (i + 0.5) / 3;
    sash(glass, upper, u, 1.24, 5.02, 7.11, i);
    upper.band(u - 0.74, u + 0.74, 4.84, 4.96, 0.18, t.lintel);
  }
}

// The shared brick wall rises above both garden roofs. Step the
// metal flashing down at the low wing and turn it up the end pier.
// Only the upper courses are exposed over the lower building.
function partyWall({ band, length: w }) {
  // The neighbouring lot shares this OSM edge. Measure from the
  // court and include the bit behind the recessed street facade.
  const step = (w + inset) * (1 - upperFraction);
  const low = wingTop + 0.21, high = gardenTop + 0.34;
  for (const [l, r, y] of [[0, step, low], [step, w, high]]) {
    band(l, r, y, y + 0.17, 0.125, t.slate);
    band(l, r, y + 0.17, y + 0.23, 0.157, t.patina);
  }
  band(step - 0.094, step + 0.094, low, high + 0.2, 0.125, t.slate);
}

// Return the stepped street parapet down both brick flanks.
// The passage runs from the street, the party wall from the court.
function steppedCoping(mass, { band, length: w, rect }, top, passage) {
  for (const [a, b, rise] of [[0, 3.4, 0.65], [3.4, 6.8, 0.46], [6.8, w, 0.27]]) {
    const [l, r] = passage ? [a, b] : [w - b, w - a];
    if (rise > 0.27) band(l, r, top + 0.27, top + rise, 0, t.masonry[1], -0.24);
    const y = top + rise;
    mass.loft(rect(l, r, 0.069, -0.31), rect(l, r, 0.052, -0.29), y, y + 0.091, t.cornice,
      { cap: true, soffit: true });
  }
}

// The rear of the stone office drops to a single storey. Intersect
// the second floor with each surveyed flank at the same fraction.
export function tazewellOffices(mass, bricks, glass, decks, { id, ring }) {
  const stone = id === 408624584;
  if (!stone && id !== 408624583) return false;
  // The extra survey point on the Deco front splits the middle bay.
  // Span it with one facade, retaining the rear jog on the stone lot.
  const [a, b, c, d] = stone ? [ring[3], ring[4], ring[0], ring[2]] : [ring[4], ring[1], ring[2], ring[3]];
  const front = face(mass, a, b), w = front.length;
  const left = front.point(0, -inset), right = front.point(w, -inset);
  const back = face(mass, left, right);
  const top = stone ? gardenTop : 11.09, base = stone ? 3.61 : 3.18;
  const tone = stone ? t.paint[0] : t.masonry[1];
  const frontage = stone ? stoneFront : decoFront;
  const cut = frontage(mass, glass, front, back, top);
  const rear = stone ? [c, ring[1], d] : [c, d];
  const shell = [left, right, ...rear];
  const step = (a, b) => a.map((v, i) => v + upperFraction * (b[i] - v));
  const roof = stone ? [left, right, step(b, c), step(a, d)] : shell;
  // The two exposed flanks have opposite winding in the footprints.
  const passage = face(mass, right, c);
  const { lower, upper } = stone
    ? gardenWall(mass, glass, face(mass, d, left), face(mass, roof[3], left), top)
    : shopReturn(mass, bricks, glass, passage, base, top, tone);
  const ground = stone ? [...rear, ...lower] : [...lower, ...rear];
  mass.block([left, ...cut, right, ...ground], { top: base, tone, edges: false });
  if (stone) {
    mass.block([...shell, ...lower], { base, top: wingTop, tone, roof: t.roofs[1], edges: false, soffit: true });
    const low = [roof[3], roof[2], ...rear];
    roofSheets(decks, low, wingTop + 0.02, 0, 0.82);
    courtWing(mass, glass, face(mass, c, ring[1]), face(mass, ring[1], d), face(mass, roof[2], roof[3]));
    for (let i = 1; i < low.length; i++) {
      const edge = face(mass, low[i], low[(i + 1) % low.length]);
      edge.band(0, edge.length, wingTop, wingTop + 0.14, 0.01, tone, -0.21);
      edge.band(0, edge.length, wingTop + 0.14, wingTop + 0.21, 0.055, t.cornice, -0.25);
    }
  }
  const storey = stone ? [...roof, ...upper] : [left, right, ...upper, ...rear];
  mass.block(storey, { base: stone ? wingTop : base, top, tone, roof: t.roofs[1], edges: false, soffit: true });
  roofSheets(decks, roof, top + 0.024, 0, 0.86);
  // Borrow the low glazed ridge and capped brick stack of the Brooke
  // courts. Set them back at the court end behind the street cornices.
  const court = face(mass, roof[2], roof[3]);
  if (stone) {
    roofLight(mass, court, court.length / 2, top);
  } else {
    passageRoof(mass, decks, glass, passage, top);
    // The stack occupies the first 1.95 m of the narrower roof.
    courtRoof(mass, bricks, court, top, (court.length + 1.95) / 2);
  }
  for (let i = 1; i < roof.length; i++) {
    const side = face(mass, roof[i], roof[(i + 1) % roof.length]);
    const { length: run, band } = side;
    band(0, run, top, top + 0.27, 0, tone, -0.24);
    if (!stone && i !== 2) steppedCoping(mass, side, top, i === 1);
    else band(0, run, top + 0.27, top + 0.34, 0.043, t.cornice, -0.3);
    if (!stone && i !== 1) brickFace(bricks, roof[i], roof[(i + 1) % roof.length], top + 0.27, tone);
    if (!stone && i === 3) partyWall(side);
    if (!stone && i === 2) courtBays(mass, bricks, glass, side, top, { bays: 2, tone });
  }
  return true;
}
