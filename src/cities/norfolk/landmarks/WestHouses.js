import { basementGrille, stoopTrim, transom } from './Yarmouth.js';
import { curvedBands } from './BoulevardShops.js';
import { brickFace, canopy, face } from './StreetFront.js';
import { FRONTAGE as t } from '../materials.js';

// Side-lit Federal doors and the bracketed hoods of the later rows.
// Restrict steps and porch rails to the deeper, brick-paved approaches.
// The Yarmouth row has separate entrances in the projecting returns.
const stoops = new Set([407401913, 407401914, 407401917, 407401919, 407401920,
  407401926, 407401941, 407403176, 407401933]);
const shutters = new Set([407401913, 407401917, 407401920, 407401918, 407401937,
  407401941, 407401953, 407403066, 407403176, 407401933]);

// Use the same spacing for the cuts in the brickwork and the joinery.
export function houseGrid(w, h, front, id) {
  const floors = h > 8.6 ? 3 : 2, dy = h / floors;
  const units = front && w > 18 ? Math.round(w / 9) : 1;
  const unit = w / units;
  const bays = Math.max(1, Math.round(unit / (front ? 2.72 : 3.54)));
  const pitch = unit / bays;
  const width = Math.min(pitch * 0.59, front && bays <= 2 ? 1.64 : 1.32);
  const opening = k => ({ sill: k * dy + (k ? 0.65 : 0.79), head: (k + 1) * dy - 0.68 });
  const doorBay = unit > 11 ? Math.floor(bays / 2) : id % 2 ? 0 : bays - 1;
  return { floors, dy, units, unit, bays, pitch, width, opening, doorBay };
}

// Only the three inner runs of the stepped Yarmouth row are fully
// inside the survey. Leave the two clipped fronts on their old planes.
export const terraceWalls = new Map([
  [407403176, [3]], [407401933, [14, 16, 18]],
]);

// Cut each stack of windows into its own wall plane, going deeper at
// the door. Keep the darker ground floor bond through the jambs.
const setback = 0.56, reveal = 0.87, sashBack = 0.29;
export function terraceCuts(mass, bricks, { point, length, band, panel }, { id, top, tone, base, foot }) {
  const { floors, units, bays, pitch, width, opening, doorBay } = houseGrid(length, top, true, id);
  const outline = [];
  const wall = (a, b, low, high, depth = 0) => {
    if (depth) band(a, b, low, high, 0, tone, -depth);
    if (low < base) brickFace(bricks, point(a), point(b), Math.min(base, high), foot, low,
      { offset: -b, rise: low });
    if (high > base) brickFace(bricks, point(a), point(b), high, tone, Math.max(low, base),
      { offset: -b, rise: Math.max(0, low - base) });
    if (low === 0) panel(a, b, 0, 0.49, t.bronze, 0.042, t.cornice);
  };
  let start = 0;
  for (let i = 0; i < units * bays; i++) {
    const door = i % bays === doorBay, x = (i + 0.5) * pitch;
    const l = x - width / 2, r = x + width / 2;
    const a = door ? x - reveal : l, b = door ? x + reveal : r;
    const depth = door ? setback : sashBack;
    wall(start, a, 0, top);
    outline.push(point(a), point(a, -depth), point(b, -depth), point(b));
    let low = door ? 2.63 : 0;
    if (door) {
      wall(a, l, low, top, depth);
      wall(r, b, low, top, depth);
      band(l, r, low, top, -sashBack, tone, -depth);
    }
    for (let k = door ? 1 : 0; k < floors; k++) {
      const { sill, head } = opening(k);
      wall(l, r, low, sill - 0.08, sashBack);
      low = head + 0.07;
      const finish = sill < base ? foot : tone, rise = sill < base ? sill : sill - base;
      brickFace(bricks, point(l), point(l, -sashBack), low, finish, sill, { offset: -l - sashBack, rise });
      brickFace(bricks, point(r, -sashBack), point(r), low, finish, sill, { offset: -r, rise });
    }
    wall(l, r, low, top, sashBack);
    start = b;
  }
  wall(start, length, 0, top);
  return outline;
}

// Six over six on the brick walls, four over four in the dormers.
// The upper sash runs outside the lower one above a sloping sill.
export function terraceSash(mass, glass, f, l, r, sill, head, seed, columns = 3) {
  const { band, point, rect } = f, mid = (sill + head) / 2;
  const left = l + 0.071, right = r - 0.071;
  band(l, r, head, head + 0.07, -0.104, t.precast, -sashBack);
  for (const [a, b, d] of [[sill, mid, -0.213], [mid, head, -0.17]]) {
    band(l, r, a, b, d, t.lintel, -sashBack);
    glass.panel(point(left), point(right), a + 0.052, b - 0.052,
      t.windows[seed % 3], d + 0.012, seed % 7 ? t.sky : t.shop);
    for (let i = 1; i < columns; i++) {
      const x = left + (right - left) * i / columns;
      f.panel(x - 0.014, x + 0.014, a, b, t.lintel, d + 0.034);
    }
    const y = (a + b) / 2;
    f.panel(left, right, y - 0.014, y + 0.014, t.lintel, d + 0.035);
  }
  band(l, r, mid - 0.04, mid + 0.04, -0.122, t.precast, -0.22);
  // The sash stops sit inside the reveal. Back the projecting trim
  // beside the shutters with a separate casing at the face of the wall.
  for (const [u, side] of [[l, -1], [r, 1]]) {
    band(u - 0.034, u + 0.034, sill, head + 0.07, -0.095, t.precast, -0.245);
    const edge = u + side * 0.036;
    band(edge - 0.038, edge + 0.038, sill - 0.035, head + 0.07, 0.122, t.precast);
  }
  const slab = d => rect(l - 0.12, r + 0.12, d, -sashBack);
  band(l - 0.12, r + 0.12, sill - 0.11, sill - 0.036, 0.14, t.precast, -sashBack);
  mass.loft(slab(0.14), slab(-0.209), sill - 0.036, sill, t.precast, { cap: true });
}

// Return the cheek boards into the opening. Keep the lower rail above
// the standing seams where the main roof rises behind the flashing.
export function terraceDormer(mass, glass, f, box, base, top, seed) {
  const { point, length, band, rect } = f;
  const l = 0.21, r = length - l, sill = base + 0.32, head = top - 0.15;
  const outline = [box[0], point(l), point(l, -sashBack), point(r, -sashBack), point(r), ...box.slice(1)];
  mass.block(outline, { base, top, tone: t.lintel, edges: false });
  band(l, r, base, sill - 0.11, 0, t.lintel, -sashBack);
  band(l, r, head + 0.07, top, 0, t.cornice, -sashBack);
  terraceSash(mass, glass, f, l, r, sill, head, seed, 2);

  // Stepped louvres follow the pitch inside the triangular moulding.
  const mid = length / 2;
  const vent = (half, out) => rect(mid - half, mid + half, out, 0.09);
  mass.loft(vent(0.435, 0.112), vent(0.045, 0.112), top + 0.073, top + 0.378, t.recess);
  for (let i = 0; i < 4; i++) {
    const y = top + 0.078 + i * 0.076, half = 0.432 - i * 0.097;
    mass.loft(vent(half, 0.157), vent(half - 0.061, 0.117), y, y + 0.048, t.precast, { soffit: true });
  }
}

// The three short faces beside the Bute stoop form one timber bay.
// Cut the sash pockets normal to each face but carry the rails and
// cornice through the two angled corners on shared mitres.
export function buteHouseBay(mass, glass, ring, top) {
  const runs = ring.map((p, i) => ({ wall: face(mass, p, ring[(i + 1) % ring.length]) }));
  const { floors, opening } = houseGrid(runs[4].wall.length, top, false);
  return ring.flatMap((p, i) => {
    if (i < 3 || i > 5) return [p];
    const f = runs[i].wall, { point, length: w, band, panel } = f;
    const course = curvedBands(mass, runs, i);
    const l = 0.31, r = w - l;
    course(0, w, 0, 0.49, 0.046, t.masonry[2], -sashBack);
    if (i === 4) basementGrille(f, w / 2);
    course(0, w, 0.49, 0.59, 0.119, t.precast, -sashBack);
    for (const u of [0.14, w - 0.14]) {
      band(u - 0.092, u + 0.092, 0.59, top - 0.34, 0.089, t.precast);
      band(u - 0.046, u + 0.046, 0.59, top - 0.34, 0.107, t.lintel, 0.089);
      const bracket = d => f.rect(u - 0.07, u + 0.07, d, 0.08);
      mass.loft(bracket(0.13), bracket(0.234), top - 0.55, top - 0.24, t.lintel);
    }
    let start = 0.59;
    for (let k = 0; k < floors; k++) {
      const { sill, head } = opening(k);
      course(0, w, start, sill - 0.11, 0.032, t.precast, -sashBack);
      if (k) {
        // Paired raised fields sit below the drip edge of the next sill.
        for (const x of [w * 0.25, w * 0.75]) {
          const half = w / 4 - 0.159;
          panel(x - half, x + half, start + 0.078, sill - 0.19, t.cornice, 0.045);
          band(x - half + 0.047, x + half - 0.047, start + 0.125, sill - 0.237, 0.069, t.lintel, 0.032);
        }
      }
      for (const [a, b] of [[0, l], [r, w]]) {
        band(a, b, sill - 0.11, head + 0.07, 0.032, t.precast);
      }
      terraceSash(mass, glass, f, l, r, sill, head, i + k);
      start = head + 0.22;
      course(0, w, head + 0.07, start, 0.118, t.lintel, -sashBack);
    }
    course(0, w, start, top - 0.23, 0.062, t.precast, -sashBack);
    course(0, w, top - 0.23, top - 0.12, 0.24, t.bronze, -sashBack);
    course(0, w, top - 0.12, top + 0.055, 0.29, t.lintel, -sashBack);
    return [p, point(l), point(l, -sashBack), point(r, -sashBack), point(r)];
  });
}

// Leave the pediment, columns and iron rails at the garden edge.
// The fanlight and sidelights sit behind the panelled returns.
function terraceDoor(mass, f, x, half, head, trim, paint, gabled) {
  const { point, length, band } = f;
  const back = face(mass, point(0, -setback), point(length, -setback));
  band(x - reveal, x + reveal, 0, 0.42, 0, t.masonry[2], -setback);
  band(x - half, x + half, 0.42, 0.452, -0.25, t.lintel, -setback);
  band(x - reveal, x + reveal, head - 0.045, head, 0.08, trim, -setback);
  for (const s of [-1, 1]) {
    const u = x + s * half;
    band(u - 0.075, u + 0.075, 0.42, head, 0.04, trim, -setback);
    const side = u - s * 0.075;
    const jamb = face(mass, point(side, -0.16 - 0.2 * s), point(side, -0.16 + 0.2 * s));
    for (const [low, high] of [[0.68, 1.12], [1.21, 2.39]]) {
      jamb.panel(0.038, 0.362, low, high, t.cornice, 0.009);
      jamb.panel(0.069, 0.331, low + 0.036, high - 0.036, t.lintel, 0.018);
    }
    const light = x + s * 0.58;
    for (const y of [1.03, 1.39, 1.75]) back.band(light - 0.074, light + 0.074, y, y + 0.029, 0.164, trim, 0.127);
    back.band(light - 0.082, light + 0.082, 0.63, 0.694, 0.19, trim, 0.108);
    // Bevel the lower door panels so even the darkest painted leaves
    // catch a narrow highlight under the porch.
    const centre = x + s * 0.23;
    const field = (w, d) => back.rect(centre - w, centre + w, d, 0.142);
    back.band(centre - 0.16, centre + 0.16, 0.56, 1.005, 0.166, paint, 0.142);
    mass.loft(field(0.16, 0.166), field(0.135, 0.189), 0.56, 0.59, paint);
    back.band(centre - 0.135, centre + 0.135, 0.59, 0.975, 0.189, paint, 0.16);
    mass.loft(field(0.135, 0.189), field(0.16, 0.166), 0.975, 1.005, paint, { cap: true });
    // Yarmouth has pilasters against the jambs under its slate
    // hoods. The pedimented terrace has free-standing posts.
    if (!gabled) band(u - 0.069, u + 0.069, 0.42, head, 0.157, trim);
    for (const y of [0.42, 0.61, head - 0.185]) {
      band(u - 0.099, u + 0.099, y, y + 0.051, gabled ? 0.68 : 0.195, t.lintel, gabled ? 0.48 : 0);
    }
  }
  if (!gabled) {
    // Box in the underside between the brackets and the slate lip.
    band(x - half - 0.12, x + half + 0.12, head, head + 0.13, 0.702, trim);
    band(x - half - 0.16, x + half + 0.16, head - 0.037, head, 0.71, t.lintel);
    return back;
  }
  for (let i = -6; i <= 6; i++) {
    const u = x + 0.142 * i;
    band(u - 0.037, u + 0.037, head + 0.151, head + 0.22, 0.721, trim, 0.653);
  }
  return back;
}

export function houseEntry(mass, porch, id, x, half, head, trim, detailed, paint, inset) {
  const f = inset ? terraceDoor(mass, porch, x, half, head, trim, paint, id % 2 === 0) : porch;
  const { panel, band } = f;
  band(x - half, x + half, 0, head, 0.084, trim);
  panel(x - half + 0.12, x + half - 0.12, 0.09, head - 0.11, paint, 0.106);
  panel(x - half + 0.2, x + half - 0.2, 1.15, 2.03, t.recess, 0.125, t.windows[3]);
  panel(x - half + 0.12, x + half - 0.12, 2.17, head - 0.07, t.slate, 0.13, t.silver);
  if (id % 2) canopy(mass, porch, x - half - 0.19, x + half + 0.19, head + 0.13, head + 0.42, 0.8, t.slate);
  else {
    for (const u of [x - half, x + half]) porch.band(u - 0.09, u + 0.09, 0, head, 0.14, t.lintel);
    porch.band(x - half - 0.19, x + half + 0.19, head, head + 0.22, 0.67, trim);
    porch.band(x - half - 0.23, x + half + 0.23, head + 0.22, head + 0.31, 0.74, t.lintel);
  }
  const wide = half > 0.65, stoop = stoops.has(id);
  const leaf = Math.min(0.49, half - 0.14);
  const base = stoop ? 0.42 : 0.09;
  // Raised lower panels, narrow upper lights and a brass backplate.
  panel(x - leaf, x + leaf, base, 2.16, paint, 0.135);
  for (const s of [-1, 1]) {
    const a = x + s * leaf * 0.47, w = leaf * 0.37;
    panel(a - w, a + w, base + 0.1, 1.04, t.recess, 0.144);
    panel(a - w + 0.03, a + w - 0.03, base + 0.14, 1, paint, 0.15);
    panel(a - w, a + w, 1.21, 2.01, t.lancet, 0.145, t.windows[3]);
    if (wide) {
      const c = x + s * (leaf + 0.09);
      panel(c - 0.065, c + 0.065, base + 0.27, 2.1, t.lancet, 0.137, t.sky);
    }
    const j = x + s * half;
    band(j - 0.083, j + 0.083, base, head, 0.173, trim);
    band(j - 0.115, j + 0.115, base, base + 0.26, 0.2, t.lintel);
    band(j - 0.115, j + 0.115, head - 0.13, head, 0.21, t.lintel);
  }
  band(x + leaf - 0.1, x + leaf - 0.048, 1.07, 1.26, 0.184, t.shop, 0.134);
  if (detailed && stoop) {
    transom(mass, f, x, half, head, trim, id % 2 ? porch : null);
    band(x - 0.159, x + 0.159, 1.083, 1.164, 0.173, t.shop, 0.134);
    panel(x - 0.124, x + 0.124, 1.105, 1.14, t.bronze, 0.18);
  } else {
    for (let k = -1; k <= 1; k++) {
      const a = x + k * (half - 0.11) / 2;
      panel(a - 0.017, a + 0.017, 2.16, head - 0.07, trim, 0.15);
    }
  }
  if (detailed) stoopTrim(mass, porch, x, half, head, stoop && id % 2 === 0, trim, f);
  if (stoop) frontSteps(mass, porch, id, x, half, head, trim);
}

function frontSteps(mass, { band, rect }, id, x, half, head, trim) {
  // Keep the masonry landing inside the existing front garden.
  for (let k = 0; k < 3; k++) {
    const d = 1.43 - 0.3 * k, y = 0.14 * (k + 1);
    band(x - 0.84, x + 0.84, 0, y, d, t.masonry[2], k === 2 ? 0 : d - 0.3);
    band(x - 0.87, x + 0.87, y - 0.044, y + 0.008, d + 0.034, t.precast, d - 0.14);
  }
  for (const s of [-1, 1]) {
    const a = x + s * 0.789;
    for (let j = 0; j < 7; j++) {
      const d = 0.27 + j * 0.18;
      const top = 1.26 - Math.max(0, j - 3) * 0.13;
      const r = j === 0 || j === 6 ? 0.035 : 0.018;
      band(a - r, a + r, 0.12, top, d + r, t.tires, d - r);
    }
    band(a - 0.037, a + 0.037, 1.23, 1.3, 0.82, t.tires, 0.18);
    const rail = d => rect(a - 0.037, a + 0.037, d + 0.055, d - 0.055);
    mass.loft(rail(1.39), rail(0.81), 0.84, 1.3, t.tires, { cap: true, soffit: true });
    if (id % 2 === 0) {
      const pier = x + s * half;
      band(pier - 0.066, pier + 0.066, 0.42, head, 0.65, trim, 0.51);
      band(pier - 0.101, pier + 0.101, head - 0.13, head, 0.7, t.lintel, 0.47);
    }
  }
  if (id % 2 === 0) {
    const spring = head + 0.31;
    const gable = w => rect(x - w, x + w, 0.74, 0.015);
    mass.loft(gable(half + 0.225), gable(0.024), spring, spring + 0.45, trim);
    for (const s of [-1, 1]) {
      const rake = a => rect(a - 0.07, a + 0.07, 0.81, 0);
      mass.loft(rake(x + s * (half + 0.26)), rake(x), spring, spring + 0.51, t.lintel, { cap: true });
    }
  }
}

// The small lights, stone keys and louvres read from the opposite
// sidewalk. Use the existing sash and sill as the datum for each.
export function historicWindow(mass, f, id, l, r, sill, head, pitch, trim, row, inset) {
  const { band, rect, panel } = f;
  const x = (l + r) / 2;
  if (!inset) for (const t of [0.2, 0.38, 0.78]) {
    const y = sill + (head - sill) * t;
    panel(l + 0.05, r - 0.05, y, y + 0.029, trim, 0.114);
  }
  const key = w => rect(x - w, x + w, 0.18, 0.112);
  mass.loft(key(0.081), key(0.138), head + 0.046, head + 0.284, t.lintel, { cap: true });
  if (!(shutters.has(id) || id % 3) || pitch - (r - l) < 1) return;
  for (const s of [-1, 1]) {
    const a = x + s * ((r - l) / 2 + 0.277);
    const tone = id % 2 ? t.slate : t.patina;
    band(a - 0.16, a + 0.16, sill, head, 0.084, tone, 0.046);
    // Solid fielded panels below the louvred shutters of the two rows.
    if (row && sill < 1) {
      const mid = sill + (head - sill) * 0.56;
      for (const [bottom, top] of [[sill, mid], [mid, head]]) {
        panel(a - 0.13, a + 0.13, bottom + 0.047, top - 0.047, t.tires, 0.093);
        band(a - 0.103, a + 0.103, bottom + 0.083, top - 0.083, 0.115, tone, 0.081);
      }
      for (const y of [sill + 0.16, head - 0.16]) {
        panel(a - 0.146, a + 0.146, y, y + 0.043, t.tires, 0.124);
      }
      continue;
    }
    for (let k = 1; k < 12; k++) {
      const y = sill + (head - sill) * k / 12;
      panel(a - 0.122, a + 0.122, y - 0.014, y + 0.014, t.tires, 0.089);
    }
  }
}
