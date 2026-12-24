import { FRONTAGE } from '../materials.js';
import { distantFront } from './Frontage.js';
import { brickFace, face } from './StreetFront.js';

const { masonry, brick, slate, roofs, precast, lintel, wilsonSage, bronze, officeGlass } = FRONTAGE;
const [red, clay, brown, buff] = masonry;

// Only the footprints wholly beyond the detailed fronts. Heights in metres
// are estimates by building type unless the map gives a height (null here).
// Each finish is the main wall and, where different, the masonry at grade.
const blocks = new Map([
  // Workshops, the Olney corner and the two arms of the apartment court.
  [407402844, [4.6, clay]], [407402597, [7.6, red]], [407402840, [5.2, buff]],
  [407403206, [5.6, brown]], [1367399195, [null, precast, brown]], [1390753088, [14.4, red]],
  // Grace and Duke. The five-storey notched block is tagged white.
  [407402750, [7.8, red]], [1273191022, [4.2, brown]], [1180514588, [null, lintel, brown]],
  [407402909, [7.6, clay]], [407403304, [4.8, buff]],
  [407402585, [6.4, red]], [1180514589, [7.2, precast, red]],
  [6144344, [14.8, brick[0], brown]], [407401912, [8.2, brown]],
  [407402968, [7.3, clay]], [407403018, [7.3, red]],
  // The long York slab, two matching residential wings around the
  // parking deck, the recreation halls and the block facing Farragut.
  [408753402, [null, red, brown]], [407403056, [15.4, red, brown]],
  [407401925, [15.4, red, brown]], [407401924, [12.4, precast, brown]],
  [407401923, [7.3, brown]], [407401934, [4.1, clay]], [407401693, [7.4, buff, red]],
  [407402823, [8.1, clay]],
  // Bute row and the detached houses around the Freemason bend.
  [407401913, [7.1, clay]], [407401914, [9.8, red]], [407401917, [9.8, brown]],
  [407401919, [9.5, brick[0]]], [407401920, [7.1, wilsonSage, brown]],
  [407401921, [10.6, red]], [407403087, [9.9, red]], [407401926, [7.4, buff]],
  [407402066, [4.5, brown]], [407401906, [9.8, red]], [407401909, [8, clay]],
  [407402751, [3.1, brown]], [407403066, [7.8, wilsonSage, red]],
  [407401918, [9.9, brown]], [407401931, [7.8, red]], [407401947, [7.6, buff]],
  // Yarmouth to the Mews.
  [407403176, [10.3, red]], [407401937, [9.6, brown]], [407401941, [7.6, buff]],
  [407401953, [9.8, red]], [407402941, [7.6, clay]], [407401933, [10.3, brick[0], brown]],
  [407403262, [3.4, brown]],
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

export function westEdge(mass, bricks, b) {
  const finish = blocks.get(b.id);
  if (!finish) return false;
  const { ring, holes, id } = b;
  const [height, tone, foot = tone] = finish;
  const top = height ?? b.top;
  // York's projecting middle section carries the seventh floor.
  const eaves = id === 408753402 ? top - 3.6 : top;
  const hip = houses.get(id);
  mass.block(ring, { holes, top: eaves, tone, roof: hip ? slate : roofs[1] });
  const base = foot === tone ? 0 : eaves / Math.max(2, Math.floor(eaves / 3.35));
  ring.forEach((a, i) => {
    const next = ring[(i + 1) % ring.length];
    brickFace(bricks, a, next, base || eaves, foot);
    if (base && tone === red) brickFace(bricks, a, next, eaves, tone, base);
  });
  // Retain the city's simple distant openings at the new wall heights.
  if (b.area > 110) distantFront(mass, { ring, id, top: eaves });

  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  if (hip) {
    const [i, l, r, front, back, rise] = hip;
    const { rect } = wall(i);
    const w = r - l, d = back - front;
    const dx = w >= d ? d * 0.36 : w * 0.495;
    const dz = w >= d ? d * 0.495 : w * 0.36;
    mass.loft(rect(l, r, -front, -back), rect(l + dx, r - dx, -front - dz, dz - back),
      eaves, eaves + rise, slate, { cap: true });
  }

  // Separate the tall spans from their lower wings without filling
  // courts or extending any ground-floor wall across the walk.
  const upper = (i, l, r, front, back, high, colour) => {
    const outline = wall(i).rect(l, r, -front, -back);
    mass.block(outline, { base: eaves, top: high, tone: colour, roof: roofs[0] });
  };
  switch (id) {
    case 408753402: upper(6, 20.1, 102.4, 2.3, 22.7, top, precast); break;
    case 407401693: // large court and the narrower west hall
      upper(15, 1, 47.7, 1, 53.2, 13.4, red);
      upper(15, 55.6, 75.1, 0, 45.8, 11.6, clay);
      break;
    case 407402585: upper(9, 8.7, 26.2, 0.7, 21.6, 9.8, bronze); break;
    case 1180514589: upper(3, 4, 41, 9, 33, 11.8, officeGlass[2]); break;
    case 407403206: upper(7, 3, 18.9, 3, 42.6, 8.9, buff); break;
    case 407402909: upper(7, 1, 11.7, 1, 35, 11.2, brown); break;
    case 407401912: upper(7, 0.3, 29.4, 0.3, 29.4, 11.8, clay); break;
  }
  return true;
}
