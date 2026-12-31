import { FRONTAGE as t, leafTints } from '../materials.js';
import { guard } from './FusionTerraces.js';
import { circle } from './MemorialDome.js';
import { face } from './StreetFront.js';

// The garden balcony turns out from the last four upper lights, with
// a deep pale return against the brick tower and an open end on Duke.
export function gardenGallery(mass, f, end, pitch) {
  const { length: w, band, point, panel } = f;
  const l = end - 4 * pitch, depth = 2.32;
  for (const [low, high, soffitEnd] of [[3.28, 3.89, w], [6.64, 7.21, end]]) {
    band(l, w, low, high, depth, t.lintel, 0.49);
    for (let j = 1; j <= 4; j++) {
      const u = l + j * pitch;
      panel(u - 0.012, u + 0.012, low, high, t.cornice, depth + 0.008);
    }
    band(l, soffitEnd, low - 0.07, low, depth, t.recess, 0.5);
    for (let j = 0; j < 4; j++) {
      const x = l + (j + 0.5) * pitch;
      band(x - 0.088, x + 0.088, low - 0.09, low - 0.07, 2.01, t.lintel, 1.84);
    }
  }
  band(l, w, 7.21, 7.29, depth + 0.03, t.silver, 0.52);
  band(end, w, 3.89, 6.64, depth, t.lintel, 0.49);
  const cheek = face(mass, point(w, depth), point(w, 0.5));
  for (let j = 1; j < 6; j++) {
    const y = 3.89 + 2.75 * j / 6;
    panel(end, w, y, y + 0.014, t.cornice, depth + 0.008);
    cheek.panel(0, cheek.length, y, y + 0.014, t.cornice, 0.008);
  }
  const corner = l + 0.11;
  guard(f, corner, end, 3.89, 4.97, depth - 0.12, 4, t.slate);
  const side = face(mass, point(corner, 0.12), point(corner, depth - 0.12));
  guard(side, 0, side.length, 3.89, 4.97, 0, 2, t.slate);

  // Two café tables and the red metal chairs behind the open guard.
  for (const x of [end - pitch, end - 3 * pitch]) studioTable(mass, f, x, 3.89);
}

export function studioTable(mass, { point, band }, x, floor) {
  const table = circle(point(x, 1.27), 0.42, 12);
  mass.loft(table, table, floor + 0.71, floor + 0.77, t.silver, { cap: true, soffit: true });
  band(x - 0.045, x + 0.045, floor, floor + 0.71, 1.315, t.slate, 1.225);
  for (const s of [-1, 1]) {
    const seat = x + s * 0.74, back = x + s * 0.96;
    band(seat - 0.24, seat + 0.24, floor + 0.42, floor + 0.48, 1.53, t.studioPaint[3], 1.01);
    band(back - 0.032, back + 0.032, floor + 0.61, floor + 0.9, 1.53, t.studioPaint[3], 1.01);
    for (const d of [1.05, 1.49]) {
      band(back - 0.018, back + 0.018, floor, floor + 0.61, d + 0.018, t.awnings[0], d - 0.018);
      const leg = seat - s * 0.19;
      band(leg - 0.018, leg + 0.018, floor, floor + 0.42, d + 0.018, t.awnings[0], d - 0.018);
    }
  }
}

// Rounded cast-stone edging, with sprays of strap leaves and yellow
// flower heads. The longer bed runs along the glazing. The narrow
// beds turn out towards the aisle in the gap between the parking rows.
function rainBed(mass, { point }, left, right, back, front) {
  const outline = inset => {
    const r = 0.33, loop = [];
    for (let j = 0; j < 4; j++) {
      const x = j < 2 ? right - r : left + r;
      const d = j === 0 || j === 3 ? front - r : back + r;
      for (let k = 0; k <= 3; k++) {
        const a = (j + k / 3) * Math.PI / 2;
        loop.push(point(x + (r - inset) * Math.sin(a), d + (r - inset) * Math.cos(a)));
      }
    }
    return loop;
  };
  mass.block(outline(0.025), { top: 0.24, tone: t.cornice, edges: false });
  mass.block(outline(0), { base: 0.24, top: 0.3, tone: t.precast, edges: false });
  mass.block(outline(0.096), { base: 0.3, top: 0.31, tone: t.bronze, roof: t.bronze, edges: false });
  gardenPlanting(mass, point, left, right, back, front, 0.31);
}

// The same plantings continue at the higher soil line on Duke.
export function gardenPlanting(mass, point, left, right, back, front, soil, spacing = 0.58) {
  const lift = soil - 0.31;
  const cols = Math.max(1, Math.round((right - left) / spacing));
  const rows = Math.max(1, Math.round((front - back) / spacing));
  for (let i = 0; i < cols * rows; i++) {
    const x = left + (right - left) * (i % cols + 0.5) / cols;
    const stagger = rows === 1 ? 0.085 * Math.sin(2.87 * i) : 0;
    const d = back + (front - back) * (Math.floor(i / cols) + 0.5) / rows + stagger;
    const mound = circle(point(x, d), 0.26, 7);
    const crown = circle(point(x, d), 0.14, 7);
    mass.loft(mound, crown, soil, lift + 0.49 + 0.06 * Math.sin(i * 3), leafTints[i % 5], { cap: true });
    for (let j = 0; j < 9; j++) {
      const a = 2.4 * j + i, u = Math.sin(a), v = Math.cos(a);
      const blade = (reach, half) => [-half, half].map(w => point(x + u * reach + v * w, d + v * reach - u * w));
      const tip = lift + 0.92 - 0.04 * j + 0.09 * Math.sin(i * 8 + j);
      mass.loft(blade(0.018, 0.071), blade(0.1 + j * 0.032, 0.009), lift + 0.308, tip, leafTints[j % 5]);
      if (i % 3 === 1 && j < 3) {
        const centre = point(x + 0.14 * u, d + 0.14 * v);
        mass.loft(blade(0.02, 0.016), blade(0.14, 0.012), soil, tip, leafTints[2]);
        mass.loft(circle(centre, 0.042, 6), circle(centre, 0.083, 6), tip - 0.036, tip, t.theatreBlock, { cap: true });
      }
    }
  }
}

export function gardenWalk(mass, f, jamb) {
  const { band, length: w } = f;
  rainBed(mass, f, 24.16, jamb - 0.32, 0.14, 1.7);
  // Keep the landing level. The transverse slabs meet the timber
  // crossing at the outside corner of the tower, clear of the stops.
  const centre = w / 0.8; // Recover the outer corner beyond the tower cut in gardenTower.
  const pitch = (centre + 1.16 - jamb) / 8;
  band(jamb, centre + 1.16, 0, 0.012, 2.18, t.cornice);
  for (let j = 0; j < 8; j++) {
    const x = jamb + pitch * j;
    band(x + 0.013, x + pitch - 0.013, 0.012, 0.022, 2.16, t.paint[0], 0.03);
  }
  band(centre - 1.16, centre + 1.16, 0, 0.013, 7.08, t.bronze, 2.18);
  for (let j = 0; j < 28; j++) {
    const d = 2.18 + 0.175 * j;
    band(centre - 1.16, centre + 1.16, 0.013, 0.024, d + 0.165, j % 5 ? t.stone : t.masonry[3], d);
  }
  for (const s of [-1, 1]) {
    const x = centre + s * 1.47, rail = centre + s * 1.13;
    rainBed(mass, f, x - 0.34, x + 0.34, 2.45, 6.98);
    band(rail - 0.06, rail + 0.06, 0.024, 0.115, 6.95, t.slate, 2.47);
    for (let j = 0; j <= 4; j++) {
      const d = 2.79 + j;
      band(rail - 0.033, rail + 0.033, 0.02, 1, d + 0.033, t.slate, d - 0.033);
    }
    for (const y of [0.43, 0.69, 0.98]) band(rail - 0.034, rail + 0.034, y, y + 0.054, 6.85, t.slate, 2.73);
  }
}
