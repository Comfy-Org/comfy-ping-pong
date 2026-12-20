import { FRONTAGE } from '../materials.js';
import { yorkDeck } from '../props/Parking.js';
import { around, brickBlock, brickFace, face, shopWindows } from './StreetFront.js';

const { masonry, lintel, cornice, roofs, slate, recess, officeGlass, tires } = FRONTAGE;
const rise = 3.21, deck = 5 * rise;

// York's single lift and the wider pair at Bute stand above the open
// deck. Long blue lights run unbroken between the brick piers.
function lift(mass, bricks, ring, side, lights) {
  const h = deck + (lights === 2 ? 4.74 : 4.15);
  brickBlock(mass, bricks, ring, h, masonry[0]);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (i === side || i === 1) {
      for (const x of [0, w - 0.42]) band(x, x + 0.42, 0, h, 0.14, lintel);
      const n = i === 1 ? lights : 1;
      const width = Math.min(2.3, (w - 2.6) / n);
      for (let j = 0; j < n; j++) {
        const x = w / 2 + (j - (n - 1) / 2) * (width + 0.62);
        const a = x - width / 2, b = a + width;
        panel(a, b, i === side ? 3.86 : 0.58, h - 1.06, slate, 0.05);
        for (let k = i === side ? 2 : 0; k < 12; k++) {
          const y = 0.62 + k * (h - 1.72) / 12;
          panel(a + 0.09, b - 0.09, y, y + (h - 1.72) / 12 - 0.066, recess, 0.089, officeGlass[1]);
        }
      }
      if (i === side) shopWindows(f, w / 2, 3.46, true);
    }
    band(-0.24, w + 0.24, h - 0.29, h + 0.13, 0.27, lintel, -0.5);
    band(0, w, h + 0.13, h + 0.23, 0.08, slate, -0.37);
  });
}

// Five elevated slabs and an open ramp well. The last flight climbs
// from the penultimate floor to the turning aisle at the Bute end.
export function yorkGarage(mass, bricks, { ring }) {
  const f = face(mass, ring[0], ring[1]);
  const depth = face(mass, ring[1], ring[2]).length;
  const { length: w, rect } = f;
  const well = rect(23, 30.5, -11, 11 - depth);
  mass.block(rect(8, w - 8, -8, 8 - depth), { top: deck - rise, tone: tires, edges: false });
  for (let k = 1; k <= 5; k++) {
    const y = k * rise;
    mass.block(ring, { base: y - 0.35, top: y, tone: recess, roof: k === 5 ? roofs[0] : slate,
      holes: k === 5 ? [well.slice().reverse()] : [], soffit: true, edges: false });
  }
  mass.loft(rect(23, 30.5, -11, -11.2), rect(23, 30.5, 11.2 - depth, 11 - depth),
    deck - rise, deck, roofs[1], { cap: true });
  for (const x of [22.64, 30.5]) {
    f.band(x, x + 0.36, deck - rise, deck + 0.89, -10.68, cornice, 10.68 - depth);
    f.band(x - 0.04, x + 0.4, deck + 0.89, deck + 1.05, -10.6, lintel, 10.6 - depth);
  }
  f.band(22.64, 30.86, deck, deck + 1.05, -10.68, cornice, -11);

  around(mass, ring, (wall, i) => {
    const { length, band, point } = wall;
    const l = i === 1 ? 6.3 : i === 2 ? 8.1 : 0;
    const r = length - (i === 0 ? 6.4 : i === 1 ? 7.5 : 0);
    const n = Math.round((r - l) / 7.65), pitch = (r - l - 0.92) / n;
    const brick = (a, b, y, h, d) => {
      band(a, b, y, h, d, masonry[0], -0.54);
      brickFace(bricks, point(a, d), point(b, d), h, masonry[0], y);
    };
    for (let j = 0; j <= n; j++) {
      const a = l + j * pitch;
      brick(a, a + 0.92, 0, deck + 1.2, 0.14);
      band(a, a + 0.92, 0, 0.53, 0.18, masonry[2]);
      // Set the second row of columns back behind the street openings.
      if (j > 0 && j < n) band(a, a + 0.92, 0, deck - 0.35, -4.7, roofs[1], -5.42);
      if (j === n) break;
      const b = a + 0.92, c = a + pitch;
      // The Bute apron follows the mapped drive through the fourth pier.
      const drive = (i === 2 && j === 4) || (i === 0 && j === 1);
      for (let k = 0; k <= 5; k++) {
        const y = k * rise;
        if (!k && drive) {
          band(b, c, 2.67, 3.06, 1.05, slate, -1);
          continue;
        }
        // Brick toward Boush, pale exposed slab edges toward the two drives.
        if (i % 2 || !k || k === 5) brick(b, c, y - (k ? 0.34 : 0), y + 0.91, 0.04);
        else band(b, c, y - 0.34, y + 0.91, 0.055, cornice, -0.4);
        band(b, c, y + 0.91, y + 1.04, 0.085, i % 2 ? masonry[2] : lintel, -0.39);
        if (k < 5) band(b, c, y + 1.04, y + 1.16, -0.13, slate, -0.22);
      }
    }
    band(l, r, deck + 1.04, deck + 1.28, 0.26, lintel, -0.56);
  });
  lift(mass, bricks, rect(w - 6.4, w, 0, -6.3), 0, 1);
  lift(mass, bricks, rect(w - 8.1, w, 7.5 - depth, -depth), 2, 2);
  yorkDeck(mass, f, deck);
}
