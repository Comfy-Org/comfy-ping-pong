import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

// The window heads, horizontal strips and corner folds share these levels.
const upperFloors = [3.73, 7.06, 10.39];
export const reunionPanelDepth = 0.38, reunionPanelTop = 14.18;

// Virginia Housing's Sykes market study, p. 87. The corner windows
// continue around the return under one deep, pale roof. Use the two
// actual street bearings for the mitre and for the bands below it.
export function reunionCorner(mass, glass, decks, ring) {
  const wood = face(mass, ring[0], ring[1]), drive = face(mass, ring[9], ring[0]);
  const end = drive.length, width = 5.85, depth = 5.58;
  const [x, z] = ring[0], [u, v] = wood.point(0, 1), [a, b] = drive.point(end, 1);
  const scale = 1 / (1 + (u - x) * (a - x) + (v - z) * (b - z));
  const mitre = d => [x + d * scale * (u + a - 2 * x), z + d * scale * (v + b - 2 * z)];
  const outline = d => [mitre(d), wood.point(width, d), wood.point(width, -depth), drive.point(end - depth, d)];
  const slab = (d, base, top, tone) =>
    mass.block(outline(d), { base, top, tone, edges: false, soffit: true });

  // The lower glazing sits behind the slab ends. Keep the columns
  // within the grass strip beside the through walk.
  slab(0.28, 0, 3.48, t.slate);
  slab(0.89, 3.48, 13.9, t.slate);
  for (const y of [3.48, 6.81, 10.14, 13.47]) {
    slab(1.27, y, y + 0.18, t.tires);
    slab(1.28, y + 0.18, y + 0.23, t.silver);
  }
  for (const [floor, y] of [0, 3.71, 7.04, 10.37].entries()) {
    const p = outline(floor ? 0.89 : 0.28);
    for (const wall of [face(mass, p[0], p[1]), face(mass, p[3], p[0])]) {
      const w = wall.length;
      if (floor) {
        // Two silver surrounds turn the corner. The grey infill
        // between them is opaque, with a joint at each sash rail.
        pairedLights(glass, wall, 0.22, w - 0.22, y + 0.19, y + 3.08, floor, true);
        wall.band(0, 0.086, y, y + 3.1, 0.1, t.silver);
        wall.band(w - 0.086, w, y, y + 3.1, 0.1, t.silver);
      } else {
        lights(glass, wall, 0.16, w - 0.16, 0.23, 2.99, 5, t.tires);
        wall.panel(0.16, w - 0.16, 2.44, 2.52, t.slate, 0.095);
        for (const m of [0.22, w - 0.22]) wall.band(m - 0.17, m + 0.17, 0, 3.48, 0.3, t.recess);
      }
    }
  }

  const tower = outline(0.49);
  slab(0.49, 13.9, 16.33, t.slate);
  tower.forEach((p, i) => {
    const wall = face(mass, p, tower[(i + 1) % 4]);
    const w = wall.length;
    wall.panel(0, w, 13.91, 16.3, t.paint[1], 0.017);
    lights(glass, wall, 0.19, w - 0.19, 15.24, 16.27, 5, t.tires, i);
    if (i === 0 || i === 3) {
      const start = i ? w - 2.23 : 0.19;
      lights(glass, wall, start, start + 2.04, 14.03, 15.25, 2, t.tires, i);
    }
    wall.band(0, 0.13, 13.9, 16.33, 0.09, t.lintel);
  });
  const roof = [mitre(1.72), wood.point(width + 0.92, 1.72), wood.point(width + 0.92, -depth - 0.92),
    drive.point(end - depth - 0.92, 1.72)];
  mass.block(roof, { base: 16.33, top: 16.56, tone: t.lintel, edges: false, soffit: true });
  mass.block(roof, { base: 16.56, top: 16.75, tone: t.tires, edges: false });
  roofSheets(decks, roof, 16.77, 0);
  return { wood: width, drive: end - depth };
}

// Door centres on the two paved approaches. Carry the head and roof
// over the recess, with the landing flush to the existing sidewalk.
export function reunionEntry(mass, glass, f, x) {
  const { point, band } = f;
  const l = x - 2.62, r = x + 2.62;
  const back = face(mass, point(l, -1.12), point(r, -1.12));
  band(l, r, 0, 0.023, 0.23, t.precast, -1.12);
  band(l, r, 3.26, 14.06, -0.34, t.slate, -1.13);
  band(l, r, 14.06, 14.21, 0.18, t.tires, -1.16);
  lights(glass, back, 0.12, 5.12, 0.04, 3.25, 4, t.tires);
  back.band(0, 5.24, 2.36, 2.47, 0.13, t.silver);
  for (const s of [-1, 1]) {
    const m = 2.62 + s * 0.13;
    back.band(m - 0.025, m + 0.025, 0.82, 1.63, 0.18, t.silver, 0.07);
    const jamb = x + s * 2.48;
    band(jamb - 0.14, jamb + 0.14, 0, 3.26, 0.12, t.slate, -1.12);
  }
  band(l - 0.24, r + 0.24, 3.12, 3.22, 2.24, t.lintel, -0.78);
  band(l - 0.28, r + 0.28, 3.22, 3.49, 2.28, t.slate, -0.78);
  // Continue the door mullions up behind the projecting spandrels.
  // The depth is inferred from the recess underneath the canopy.
  const screen = face(mass, point(l, -0.34), point(r, -0.34));
  for (const u of [l, r - 0.38]) band(u, u + 0.38, 3.49, 14.06, 0, t.slate, -0.35);
  band(l + 0.38, r - 0.38, 3.49, 3.83, 0, t.slate, -0.35);
  for (const [i, y] of upperFloors.entries()) {
    const head = y + 2.92;
    lights(glass, screen, 0.38, 4.86, y + 0.1, head, 4, t.tires, i);
    screen.band(0.38, 4.86, head - 0.61, head - 0.55, 0.12, t.silver);
    band(l + 0.38, r - 0.38, head, i === 2 ? 14.06 : y + 3.43, 0, t.slate, -0.35);
    band(l, r, head + 0.03, head + 0.15, 0.15, t.silver, -0.04);
  }
  for (let j = 0; j <= 4; j++) {
    const u = l + 0.38 + j * 1.12;
    band(u - 0.042, u + 0.042, 3.49, 14.06, 0.065, t.silver, -0.31);
  }
  return { left: l, right: r, inset: [point(l), point(l, -1.12), point(r, -1.12), point(r)] };
}

// Norfolk City Planning Commission annual report (2024, p. 15).
// The horizontal openings contain two dark sashes separated by a
// metal centre panel. Only the end lights have a low opening rail.
function pairedLights(glass, f, l, r, sill, head, seed, corner = false) {
  const gap = Math.min(1.34, (r - l) * 0.23);
  const left = (l + r - gap) / 2, right = left + gap;
  const rail = sill + (corner ? 0.56 : 0.85);
  f.panel(l, r, sill, head, t.tires, 0.034);
  f.panel(left, right, sill + 0.055, head - 0.055, corner ? t.paint[2] : t.paint[1], 0.056);
  f.panel(left, right, rail, rail + 0.034, t.recess, 0.063);
  for (const [a, b] of [[l, left], [right, r]]) {
    if (corner) f.panel(a - 0.065, b + 0.065, sill - 0.065, head + 0.065, t.silver, 0.043);
    lights(glass, f, a, b, sill, head, 2, t.tires, seed);
    const mid = (a + b) / 2;
    const start = corner || a === l ? a : mid;
    const end = corner || b === r ? b : mid;
    f.panel(start, end, rail, rail + 0.064, t.tires, 0.086);
  }
}

// The dark base steps back below the pale continuous course. Cut the
// projecting brick into piers and spandrels, with the running bond
// turning into the reveals and lining up across adjacent openings.
export function reunionBrick(mass, brick, glass, f, bays) {
  const { band, point, length } = f;
  const pitch = length / bays, width = Math.min(6.28, pitch * 0.72);
  const top = length > 7 ? 14.68 : 14.42;
  for (const [i, base] of [0, 3.7, 7.06, 10.39].entries()) {
    const high = [3.53, 7.06, 10.39, top][i];
    const sill = base + (i ? 0.73 : 0.99), head = base + (i ? 2.59 : 2.91);
    const depth = i ? 0.72 : 0.21, back = i ? 0.43 : 0;
    const tone = t.masonry[i ? 0 : 2];
    const wall = (a, b, y, h) => {
      band(a, b, y, h, depth, tone, -0.025);
      brickFace(brick, point(a, depth), point(b, depth), h, tone, y, { offset: length - b, rise: y });
    };
    wall(0, length, base, sill);
    wall(0, length, head, high);
    const frame = face(mass, point(0, back), point(length, back));
    let start = 0;
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * pitch, l = x - width / 2, r = x + width / 2;
      wall(start, l, sill, head);
      brickFace(brick, point(l, depth), point(l, back), head, tone, sill, { rise: sill });
      brickFace(brick, point(r, back), point(r, depth), head, tone, sill, { rise: sill });
      pairedLights(glass, frame, l, r, sill, head, i + j);
      band(l, r, sill - 0.083, sill, depth + 0.062, t.cornice, back);
      if (!i) band(l - 0.12, r + 0.12, head, head + 0.17, depth + 0.08, t.precast);
      // Small paired vents below the next sill, clear of the lintel.
      if (i && i < 3) {
        for (const offset of [-0.19, 0.19]) {
          const u = x + offset;
          f.panel(u - 0.085, u + 0.085, head + 0.31, head + 0.47, t.recess, depth + 0.042);
        }
      }
      start = r;
    }
    wall(start, length, sill, head);
  }
  for (const [a, b] of [[point(0), point(0, 0.72)], [point(length, 0.72), point(length)]]) {
    brickFace(brick, a, b, top, t.masonry[0], 3.7, { rise: 3.7 });
  }
  band(0, length, 0.02, 0.34, 0.24, t.recess);
  band(0, length, 3.53, 3.7, 0.8, t.lintel, -0.04);
  band(0, length, 13.87, top, 0, t.masonry[0], -0.36);
  band(0, length, top, top + 0.09, 0.79, t.tires, -0.43);
}

// Narrow slate bays flanking the brick. Keep the existing window
// centres and fold the silver trim back to the recessed glazing.
export function reunionPanels(mass, formwork, glass, f, count, width, seed) {
  const depth = reunionPanelDepth;
  const { point, band, length } = f;
  const pitch = length / count, half = width / 2;
  const back = 0.08, frame = face(mass, point(0, back), point(length, back));
  const skin = (a, b, low, high) => {
    band(a, b, low, high, depth, t.slate, -0.04);
    brickFace(formwork, point(a, depth), point(b, depth), high, t.slate, low,
      { offset: length - b, rise: low });
  };
  let base = 3.7;
  for (const [i, y] of upperFloors.entries()) {
    const sill = y + 0.7, head = y + 2.68;
    skin(0, length, base, sill);
    let start = 0;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * pitch, l = x - half, r = x + half;
      skin(start, l, sill, head);
      lights(glass, frame, l, r, sill, head, width > 2.8 ? 3 : 2, t.tires, seed + 5 * j + i + 1);
      frame.band(l, r, sill + 0.61, sill + 0.68, 0.11, t.tires, 0.04);
      for (const u of [l, r]) band(u - 0.045, u + 0.045, sill, head, depth + 0.06, t.silver, back);
      band(l - 0.08, r + 0.08, sill - 0.1, sill, depth + 0.15, t.precast, back);
      band(l - 0.045, r + 0.045, head, head + 0.09, depth + 0.06, t.silver, back);
      start = r;
    }
    skin(start, length, sill, head);
    band(0, length, head + 0.1, head + 0.17, depth + 0.048, t.silver, depth);
    base = head;
  }
  skin(0, length, base, reunionPanelTop);
}

// Bridge the two projecting faces on the actual survey angle. The
// base, pale belt and coping all meet on the same corner bisector.
export function reunionReturn({ mass, brick }, ring, i, top, panel = false) {
  const origin = ring[i];
  const a = face(mass, ring[i - 1], origin), b = face(mass, origin, ring[i + 1]);
  const normal = (f, x) => f.point(x, 1).map((v, k) => v - origin[k]);
  const u = normal(a, a.length), v = normal(b, 0);
  const scale = 1 / (1 + u[0] * v[0] + u[1] * v[1]);
  const corner = (d, base, high, tone, bond = false) => {
    const tip = origin.map((x, k) => x + d * (u[k] + v[k]) * scale);
    const first = a.point(a.length, d), last = b.point(0, d);
    mass.block([origin, first, tip, last], { base, top: high, tone, edges: false, soffit: true });
    if (bond) {
      brickFace(brick, first, tip, high, tone, base, { rise: base });
      brickFace(brick, tip, last, high, tone, base, { rise: base });
    }
  };
  if (panel) {
    const d = reunionPanelDepth;
    corner(d + 0.09, 3.53, 3.7, t.lintel);
    corner(d, 3.7, top, t.slate);
    for (const y of upperFloors) corner(d + 0.048, y + 2.78, y + 2.85, t.silver);
    corner(d + 0.16, top, top + 0.17, t.tires);
    corner(d + 0.16, top + 0.17, top + 0.24, t.roofs[2]);
    return;
  }
  corner(0.24, 0.02, 0.34, t.recess);
  corner(0.21, 0.34, 3.53, t.masonry[2], true);
  corner(0.8, 3.53, 3.7, t.lintel);
  corner(0.72, 3.7, top, t.masonry[0], true);
  corner(0.79, top, top + 0.09, t.tires);
}

// A folded coping and a recessed louvred screen finish the stair
// enclosure above the rear wing, clear of the roof equipment.
export function reunionHead(mass, decks, { rect }) {
  const footprint = rect(30, 37, -40, -45.8);
  mass.block(footprint, { base: 13.88, top: 15.58, tone: t.slate, edges: false });
  around(mass, footprint, ({ band, length, panel }) => {
    band(0, length, 13.92, 14.16, 0.09, t.tires);
    panel(0.46, length - 0.46, 14.29, 15.44, t.tires, 0.023);
    for (let i = 0; i < 6; i++) {
      const y = 14.33 + i * 0.18;
      band(0.46, length - 0.46, y, y + 0.087, 0.14, t.paint[2]);
    }
  });
  const cap = rect(29.78, 37.22, -39.78, -46.02);
  mass.block(cap, { base: 15.58, top: 15.76, tone: t.silver, soffit: true, edges: false });
  roofSheets(decks, cap, 15.78, 0);
}
