import { FRONTAGE, leafTints } from '../materials.js';
import { around, brickBlock, brickFace, face, lights } from './StreetFront.js';
import { display } from './GranbyRow.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, lintel, masonry, precast, silver, slate, tires, awnings } = FRONTAGE;

// Pale horizontal rails turn outwards just below the timber handrail.
function rail(mass, { rect, band }, start, end, y) {
  const n = Math.ceil((end - start) / 1.54);
  for (let j = 0; j <= n; j++) {
    const x = start + (end - start) * j / n;
    const post = d => rect(x - 0.031, x + 0.031, d, d - 0.064);
    band(x - 0.031, x + 0.031, y, y + 0.84, 0, lintel, -0.064);
    mass.loft(post(0), post(0.15), y + 0.84, y + 1.08, lintel);
  }
  for (let j = 1; j <= 7; j++) {
    const d = j === 7 ? 0.088 : 0;
    band(start, end, y + j * 0.14, y + j * 0.14 + 0.033, d, silver, d - 0.04);
  }
  band(start, end, y + 1.08, y + 1.15, 0.18, awnings[3], 0.04);
}

// The roof is a second dining level. Leave a passage from the stair
// across the deck between the timber shade structure and the tables.
function diningDeck(mass, glass, f, y, decks) {
  const { band, rect, point } = f;
  const head = rect(6.46, 10.48, -8.72, -12.44);
  mass.block(head, { base: y, top: y + 2.79, tone: precast, roof: slate });
  roofSheets(decks, head, y + 2.82, 0);
  around(mass, head, (wall, i) => {
    const w = wall.length;
    if (i === 0 || i === 3) lights(glass, wall, 0.34, w - 0.34, y + (i ? 0.93 : 0.04), y + 2.4, 4, bronze);
    wall.band(-0.21, w + 0.21, y + 2.57, y + 2.86, 0.25, bronze, -0.21);
  });

  for (const t of [0.35, 4.08]) {
    for (const d of [6.22, 9.16, 12.1]) band(t - 0.085, t + 0.085, y, y + 2.59, -d + 0.085, bronze, -d - 0.085);
    band(t - 0.11, t + 0.11, y + 2.53, y + 2.75, -5.97, masonry[2], -12.38);
  }
  for (let k = 0; k <= 14; k++) {
    const d = 6.05 + k * 0.44;
    band(0.08, 4.39, y + 2.75, y + 2.92, -d, masonry[1], -d - 0.11);
  }

  for (const [t, d, shade] of [[2.23, 7.62], [2.23, 10.65], [2.19, 2.41, true], [7.78, 3.15, true]]) {
    const box = (width, depth, base, high, tone) =>
      band(t - width, t + width, y + base, y + high, -d + depth, tone, -d - depth);
    box(0.33, 0.33, 0, 0.08, tires);
    box(0.07, 0.07, 0.08, 0.69, bronze);
    box(0.61, 0.67, 0.69, 0.78, masonry[1]);
    for (const s of [-1, 1]) {
      const x = t + s * 1.06;
      band(x - 0.34, x + 0.34, y, y + 0.37, -d + 0.78, bronze, -d - 0.78);
      band(x - 0.32, x + 0.32, y + 0.37, y + 0.49, -d + 0.75, lintel, -d - 0.75);
      const back = x + s * 0.31;
      band(back - 0.06, back + 0.06, y + 0.37, y + 0.91, -d + 0.78, bronze, -d - 0.78);
    }
    if (shade) {
      box(0.038, 0.038, 0.78, 2.65, bronze);
      const cover = r => rect(t - r, t + r, -d + r, -d - r);
      mass.loft(cover(1.74), cover(0.36), y + 2.25, y + 2.61, leafTints[3], { cap: true, soffit: true });
      mass.loft(cover(0.45), cover(0.08), y + 2.63, y + 2.8, leafTints[1], { cap: true, soffit: true });
    }
  }
  // Troughs sit behind the rail, inside the chamfered roof.
  for (const x of [1.1, 3.36, 5.62, 7.88, 9.67]) {
    const bed = w => rect(x - w, x + w, -0.17, -0.65);
    mass.loft(bed(0.62), bed(0.76), y, y + 0.53, bronze, { cap: true });
    for (let j = -1; j <= 1; j++) {
      const crown = r => Array.from({ length: 7 }, (_, i) => {
        const a = i * 2 * Math.PI / 7;
        return point(x + j * 0.47 + r * Math.cos(a), -0.4 - r * Math.sin(a));
      });
      mass.loft(crown(0.27), crown(0.18), y + 0.53, y + (j ? 0.89 : 1.07), leafTints[j + 1], { cap: true });
    }
  }
}

// Cut the covered porch and both banks of windows into the mapped
// corner. Only the fabric roof projects beyond the public frontage.
export function terrace({ mass, brick, formwork, glass: displays }, { ring, top }, glass, decks) {
  const f = face(mass, ring[3], ring[4]), side = face(mass, ring[1], ring[2]);
  const l = 3.74, r = f.length - 0.31, depth = 2.31;
  const bays = [[side, 0.48, side.length - 0.46, 8], [f, 0.36, l - 0.19, 3]];
  const recess = ([wall, a, b], d) => [wall.point(a), wall.point(a, -d), wall.point(b, -d), wall.point(b)];
  const lower = [ring[0], ring[1], ...recess(bays[0], 0.26), ring[2], ring[3],
    ...recess(bays[1], 0.26), ...recess([f, l, r], depth), ring[4]];
  brickBlock(mass, brick, lower, 3.09, masonry[4]);
  for (const [wall, a, b, n] of bays) {
    const inset = face(mass, wall.point(a, -0.26), wall.point(b, -0.26));
    lights(glass, inset, 0, b - a, 0.85, 3.01, n, tires);
    wall.band(a, b, 0, 0.8, 0, masonry[4], -0.27);
    brickFace(brick, wall.point(a), wall.point(b), 0.8, masonry[4], 0, { scale: 1 });
    wall.band(a, b, 0.8, 0.88, 0.045, tires, -0.27);
  }
  const porch = face(mass, f.point(l, -depth), f.point(r, -depth));
  lights(glass, porch, 0.09, 2.19, 0.06, 2.95, 2, tires);
  for (const x of [0.99, 1.29]) porch.band(x - 0.025, x + 0.025, 0.86, 1.51, 0.16, silver, 0.07);
  display(displays, porch, (2.28 + r - l) / 2, r - l - 2.36, false);
  f.band(l, r, 0, 0.055, 0, masonry[1], -depth);
  mass.block(ring, { base: 3.09, top, tone: precast, roof: cornice, soffit: true });
  around(mass, ring, (wall, i) => {
    const { length: w, band, point } = wall;
    if (i === 0 || i === 4) return;
    brickFace(formwork, point(0), point(w), top - 0.09, lintel, 3.23, { scale: 1.64 });
    band(0, w, 2.96, 3.26, 0.15, bronze, -0.17);
    band(0, w, top - 0.13, top, 0.17, cornice, -0.23);
    const n = Math.ceil(w / 2.33);
    for (let j = 0; j <= n; j++) {
      const x = j * w / n;
      const edge = !j || j === n;
      const b = edge ? 0.095 : 0.038;
      band(x - b, x + b, 3.26, top, edge ? 0.19 : 0.086, edge ? masonry[4] : precast, -0.04);
    }
    rail(mass, wall, 0, w, top);
  });

  // A continuous pitched canopy with a projecting gable over the entry.
  const eave = 2.67, ridge = 3.79, nose = 1.32, door = l + 1.13;
  mass.loft(f.rect(l - 0.12, r, nose, -0.22), f.rect(l - 0.12, r, 0.19, -0.22),
    eave, ridge, tires, { cap: true, soffit: true });
  f.band(l - 0.12, r, eave - 0.17, eave, nose, tires, nose - 0.09);
  mass.loft(f.rect(l - 0.12, l + 2.38, nose + 0.13, 0), f.rect(door - 0.035, door + 0.035, nose + 0.13, 0),
    eave, ridge + 0.09, tires, { cap: true, soffit: true });
  for (const t of [l, l + 2.28, (l + 2.28 + r) / 2, r - 0.07]) {
    f.band(t - 0.05, t + 0.05, 0, 3.06, 0, lintel, -0.1);
  }
  rail(mass, f, l + 2.28, r, 0.055);
  f.band(l + 2.28, r, 1.135, 1.205, 0.04, awnings[3], -0.46);
  diningDeck(mass, glass, f, top, decks);
}
