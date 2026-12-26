import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, sash } from './StreetFront.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
import { westUpper, westWall } from './WestFront.js';

const { masonry, brick, slate, roofs, precast, lintel, wilsonSage, bronze, officeGlass } = FRONTAGE;
const [red, clay, brown, buff] = masonry;

// Only the footprints wholly beyond the detailed fronts. Heights in metres
// are estimates by building type unless the map gives a height (null here).
// First comes the entrance edge of the OSM ring, then the height,
// main wall finish and (where different) masonry at grade.
const blocks = new Map([
  // Workshops, the Olney corner and the two arms of the apartment court.
  [407402844, [7, 4.6, clay]], [407402597, [10, 7.6, red]], [407402840, [13, 5.2, buff]],
  [407403206, [7, 5.6, brown]], [1367399195, [7, null, precast, brown]], [1390753088, [3, 14.4, red]],
  // Grace and Duke. The five-storey notched block is tagged white.
  [407402750, [7, 7.8, red]], [1273191022, [3, 4.2, brown]], [1180514588, [4, null, lintel, brown]],
  [407402909, [0, 7.6, clay]], [407403304, [3, 4.8, buff]],
  [407402585, [9, 6.4, red]], [1180514589, [2, 7.2, precast, red]],
  [6144344, [3, 14.8, brick[0], brown]], [407401912, [6, 8.2, brown]],
  [407402968, [13, 7.3, clay]], [407403018, [17, 7.3, red]],
  // The long York slab, two matching residential wings around the
  // parking deck, the recreation halls and the block facing Farragut.
  [408753402, [6, null, red, brown]], [407403056, [0, 15.4, red, brown]],
  [407401925, [3, 15.4, red, brown]], [407401924, [4, 12.4, precast, brown]],
  [407401923, [0, 7.3, brown]], [407401934, [2, 4.1, clay]], [407401693, [2, 7.4, buff, red]],
  [407402823, [0, 8.1, clay]],
  // Bute row and the detached houses around the Freemason bend.
  [407401913, [0, 7.1, clay]], [407401914, [3, 9.8, red]], [407401917, [4, 9.8, brown]],
  [407401919, [2, 9.5, brick[0]]], [407401920, [2, 7.1, wilsonSage, brown]],
  [407401921, [2, 10.6, red]], [407403087, [14, 9.9, red]], [407401926, [10, 7.4, buff]],
  [407402066, [5, 4.5, brown]], [407401906, [6, 9.8, red]], [407401909, [11, 8, clay]],
  [407402751, [2, 3.1, brown]], [407403066, [0, 7.8, wilsonSage, red]],
  [407401918, [2, 9.9, brown]], [407401931, [7, 7.8, red]], [407401947, [16, 7.6, buff]],
  // Yarmouth to the Mews.
  [407403176, [3, 10.3, red]], [407401937, [12, 9.6, brown]], [407401941, [8, 7.6, buff]],
  [407401953, [6, 9.8, red]], [407402941, [3, 7.6, clay]], [407401933, [14, 10.3, brick[0], brown]],
  [407403262, [5, 3.4, brown]],
]);

// Main roof rectangles measured along an OSM edge and inwards from
// it. Keep the rear ells, bows and narrow side bays below the hips.
const houses = new Map([
  // edge, start, end, near, far, ridge rise
  [407401913, [5, 5.6, 19.7, 0, 7.5, 2.1]],
  [407401914, [2, 0.3, 27, 0, 8.1, 2.4]],
  [407401917, [3, 0.1, 29, 0, 7.6, 2.4]],
  [407401919, [1, 0.1, 28.3, 0, 7.7, 2.2]],
  [407401920, [1, 8.2, 23.9, 0, 7.2, 2.1]],
  [407403087, [14, 0, 16, 1.6, 21.8, 3.7]],
  [407401926, [10, 0, 7.9, 0, 17.7, 2.5]],
  [407401906, [7, 0.4, 14.6, 0, 8.2, 2.6]],
  [407401909, [10, 0.5, 16.4, 0, 7.5, 2.4]],
  [407403066, [1, 0.1, 15.7, 0, 14.9, 3.8]],
  [407401918, [5, 0.3, 11.9, 0, 12.7, 3.4]],
  [407401947, [14, 0.3, 14.4, 0, 22.2, 3.6]],
  [407403176, [3, 0.2, 44.4, 0, 14.1, 3.5]],
  [407401937, [4, -9.3, 11.9, 0.7, 8, 2.5]],
  [407401941, [7, 0.1, 12.6, 0, 9, 2.6]],
  [407401953, [3, 0.1, 20.7, 0, 9.2, 2.6]],
  [407402941, [0, 0, 11.9, 0, 17, 3.2]],
  [407401933, [9, 0.1, 20.2, 0, 48.2, 4]],
]);

// The long fronts of the Freemason and Yarmouth rows have gabled
// dormers. Index the street-facing slope on the hip, not the lot ring.
const dormers = new Map([
  [407403087, [0, 3]], [407403066, [3, 3]], [407401918, [3, 2]], [407401947, [0, 3]],
  [407403176, [0, 10]], [407402941, [1, 3]], [407401933, [1, 10]],
]);

function houseRoof(mass, glass, wall, hip, id, eaves) {
  const [i, l, r, front, back, rise] = hip;
  const { rect } = wall(i);
  const w = r - l, d = back - front;
  const dx = w >= d ? d * 0.36 : w * 0.495;
  const dz = w >= d ? d * 0.495 : w * 0.36;
  const lower = rect(l, r, -front, -back);
  mass.loft(lower, rect(l + dx, r - dx, -front - dz, dz - back),
    eaves, eaves + rise, slate, { cap: true });
  const ridge = rect(l + dx - 0.06, r - dx + 0.06, -front - dz + 0.06, dz - back - 0.06);
  mass.block(ridge, { base: eaves + rise - 0.08, top: eaves + rise + 0.09, tone: bronze, edges: false });

  // Stepped brick stacks along the ridge, clear of the narrow ells.
  const count = Math.max(w, d) > 40 ? 4 : 1;
  for (let j = 0; j < count; j++) {
    const t = (j + 0.68) / count;
    const x = l + w * (w >= d ? t : 0.44), z = -front - d * (w >= d ? 0.44 : t);
    const cap = eaves + rise + 0.78;
    mass.block(rect(x - 0.48, x + 0.48, z + 0.32, z - 0.32), { base: eaves, top: cap, tone: brown });
    mass.block(rect(x - 0.57, x + 0.57, z + 0.41, z - 0.41), {
      base: cap - 0.22, top: cap + 0.06, tone: red, roof: slate, edges: false,
    });
    for (const dx of [-0.235, 0.235]) {
      const flue = (r) => rect(x + dx - r, x + dx + r, z + r, z - r);
      mass.loft(flue(0.162), flue(0.122), cap + 0.06, cap + 0.38, clay);
      mass.block(flue(0.152), { base: cap + 0.38, top: cap + 0.45, tone: brown, roof: bronze, edges: false });
    }
  }

  if (!dormers.has(id)) return;
  const [side, n] = dormers.get(id);
  const slope = face(mass, lower[side], lower[(side + 1) % 4]);
  const run = side % 2 ? dx : dz;
  const sill = eaves + rise * 0.2, head = eaves + rise * 0.68;
  for (let j = 0; j < n; j++) {
    const x = (j + 1) * slope.length / (n + 1);
    const box = slope.rect(x - 0.82, x + 0.82, -run * 0.24, -run * 0.7);
    mass.block(box, { base: sill, top: head, tone: lintel, edges: false });
    const gable = face(mass, box[0], box[1]);
    sash(glass, gable, 0.82, 1.22, sill + 0.28, head - 0.15, j);
    gable.band(0.09, 1.55, sill + 0.18, sill + 0.28, 0.148, precast);
    for (const a of [0.115, 1.525]) gable.band(a - 0.06, a + 0.06, sill, head, 0.104, lintel);
    gable.band(-0.09, 1.73, head - 0.1, head, 0.145, lintel);
    const section = (l, r) => gable.rect(l, r, 0.1, -run * 0.65);
    mass.loft(section(-0.08, 1.72), section(0.79, 0.85), head, head + 0.68, lintel);
    for (const s of [-1, 1]) {
      const t = 0.82 + s * 0.91;
      mass.loft(section(t - 0.11, t + 0.11), section(0.71, 0.93), head, head + 0.74, bronze, { cap: true });
    }
  }
}

// Dark mansards cap the two end pavilions on York. Stand the dormers
// on the slope, short of the ridge and behind the eave line.
function mansard(mass, glass, wall, start, end, base, top) {
  const lower = wall.rect(start, end, -0.28, -20.23);
  const upper = wall.rect(start + 2.35, end - 2.35, -2.63, -17.88);
  mass.loft(lower, upper, base, top, slate, { cap: true });
  around(mass, upper, ({ length, band }) => {
    band(-0.09, length + 0.09, top - 0.08, top + 0.16, 0.13, bronze, -0.15);
  });
  around(mass, lower, ({ length, rect }) => {
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * length / 4;
      const box = rect(x - 0.73, x + 0.73, -0.39, -1.93);
      mass.block(box, { base: base + 0.46, top: base + 2.58, tone: lintel, edges: false });
      const dormer = face(mass, box[0], box[1]);
      sash(glass, dormer, 0.73, 1.13, base + 0.65, base + 2.43, i);
      dormer.band(0.03, 1.43, base + 0.55, base + 0.65, 0.18, precast);
      for (const a of [0.06, 1.4]) dormer.band(a - 0.049, a + 0.049, base + 0.62, base + 2.57, 0.13, lintel);
      dormer.band(-0.09, 1.55, base + 2.58, base + 2.76, 0.12, bronze, -1.57);
    }
  });
}

export function westEdge(mass, bricks, b, glass, decks) {
  const finish = blocks.get(b.id);
  if (!finish) return false;
  const { ring, holes, id } = b;
  const [entrance, height, tone, foot = tone] = finish;
  const top = height ?? b.top;
  // York's projecting middle section carries the seventh floor.
  const eaves = id === 408753402 ? top - 3.6 : top;
  const hip = houses.get(id);
  mass.block(ring, { holes, top: eaves, tone, roof: hip ? slate : roofs[1] });
  const base = id === 408753402 ? eaves / 3 : foot === tone ? 0 : eaves / Math.max(2, Math.round(eaves / 3.65));
  const home = Boolean(hip) || b.kind === 'residential';
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  for (const loop of [ring, ...holes]) {
    around(mass, loop, (f, i) => {
      const start = loop[i], end = loop[(i + 1) % loop.length];
      brickFace(bricks, start, end, base || eaves, foot);
      if (base && tone === red && id !== 408753402) brickFace(bricks, start, end, eaves, tone, base);
      const front = loop === ring && (i === entrance || (id === 407401933 && [10, 12, 16, 18].includes(i)));
      westWall(mass, glass, f, id, i, eaves, front, home);
    });
  }
  if (!hip && !holes.length) roofSheets(decks, ring, eaves + 0.024, entrance);
  if (hip) houseRoof(mass, glass, wall, hip, id, eaves);

  // Separate the tall spans from their lower wings without filling
  // courts or extending any ground-floor wall across the walk.
  const upper = (i, l, r, front, back, high, colour) => {
    const outline = wall(i).rect(l, r, -front, -back);
    mass.block(outline, { base: eaves, top: high, tone: colour, roof: roofs[0] });
    roofSheets(decks, outline, high + 0.024, 0);
    westUpper(mass, glass, outline, id, eaves, high);
  };
  switch (id) {
    case 408753402:
      upper(6, 20.1, 102.4, 2.3, 22.7, top, precast);
      mansard(mass, glass, wall(6), 0.4, 19.6, eaves, top);
      mansard(mass, glass, wall(6), 103.1, 121.1, eaves, top);
      for (const x of [28, 57, 88]) plantScreen(mass, decks, wall(6).rect(x, x + 7, -9.4, -14.6), top, 1.55);
      break;
    case 407401924: {
      // The deck sits between two taller wings. Return the parapet
      // along the free ends and keep a clear centre aisle on top.
      const f = wall(0);
      for (const i of [1, 4]) {
        const { length, band } = wall(i);
        band(0, length, top, top + 0.83, 0.085, precast, -0.2);
        band(0, length, top + 0.83, top + 0.94, 0.14, lintel, -0.24);
      }
      for (const d of [1.2, 12.3, 19.7, 31.2]) {
        for (let i = 0; i < 17; i++) {
          const x = 4 + i * 2.82;
          const line = f.rect(x - 0.043, x + 0.043, -d, -d - 5.1);
          mass.block(line, { base: top + 0.025, top: top + 0.04, tone: lintel, roof: lintel, edges: false });
        }
      }
      break;
    }
    case 407401693: // large court and the narrower west hall
      upper(15, 1, 47.7, 1, 53.2, 13.4, red);
      upper(15, 55.6, 75.1, 0, 45.8, 11.6, clay);
      break;
    case 407402585: {
      upper(9, 8.7, 26.2, 0.7, 21.6, 9.8, bronze);
      // Low, four-sided rooflight over the older studio entrance.
      const { rect } = wall(9);
      mass.block(rect(1.5, 7.1, -1.9, -7.5), { base: top, top: top + 0.36, tone: slate });
      mass.loft(rect(1.4, 7.2, -1.8, -7.6), rect(4.18, 4.42, -4.58, -4.82),
        top + 0.36, top + 1.51, officeGlass[3], { cap: true });
      break;
    }
    case 1180514589: upper(3, 4, 41, 9, 33, 11.8, officeGlass[2]); break;
    case 407403206: upper(7, 3, 18.9, 3, 42.6, 8.9, buff); break;
    case 1180514588:
      plantScreen(mass, decks, wall(0).rect(6, 12, -4, -9), top, 1.45);
      break;
    case 407403056:
    case 407401925:
      for (const x of [8, 37]) plantScreen(mass, decks, wall(entrance).rect(x, x + 6, -4, -7.7), top, 1.21);
      break;
    case 407402909: upper(7, 1, 11.7, 1, 35, 11.2, brown); break;
    case 407401912: upper(7, 0.3, 29.4, 0.3, 29.4, 11.8, clay); break;
  }
  return true;
}
