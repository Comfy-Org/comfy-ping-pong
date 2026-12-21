import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { masonry, lintel, cornice, slate, roofs, windows, silver } = FRONTAGE;
const parapet = 5.1;

// Two higher halls anchor opposite ends of the one-storey classroom wings.
// Measure their setbacks from the long walls so they follow the campus grid.
function hall(mass, bricks, loop, height) {
  mass.block(loop, { base: parapet, top: height, tone: masonry[0], roof: roofs[0] });
  around(mass, loop, (f, i) => {
    const { band, point, length: w } = f;
    brickFace(bricks, point(0), point(w), height, masonry[0], parapet);
    if (i % 2 === 0) {
      const bays = Math.floor(w / 4);
      for (let j = 0; j < bays; j++) {
        windowBay(f, w * (j + 0.5) / bays, w / bays - 0.81, height - 2.17, 1.43, j, 0, 3);
      }
    }
    band(0, w, height - 0.38, height - 0.21, 0.23, slate);
    band(-0.26, w + 0.26, height - 0.21, height + 0.08, 0.29, lintel, -0.39);
  });
}

export function youngSchool(mass, bricks, { ring }) {
  brickBlock(mass, bricks, ring, parapet, masonry[2]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, 0, 0.42, 0.08, cornice);
    band(0, w, parapet - 0.21, parapet + 0.05, 0.22, lintel, -0.35);
    if (i === 30) {
      // The glazed entrance faces the curved drop-off. Cantilever the
      // whole canopy so the walk to the double doors stays open.
      for (const side of [-1, 0, 1]) shopWindows(f, w / 2 + side * 4.4, 4.31, !side);
      band(1.4, w - 1.4, 3.83, 4.12, 4.5, slate);
      band(1.3, w - 1.3, 4.12, 4.53, 4.65, lintel);
      return;
    }
    if (w < 6 || i === 8 || i === 24) return;
    const n = Math.max(1, Math.round(w / 7.6)), pitch = (w - 1.2) / n;
    band(0.34, w - 0.34, 3.76, 3.98, 0.58, cornice);
    for (let j = 0; j < n; j++) {
      const x = 0.6 + pitch * (j + 0.5);
      if ((i === 37 || i === 6 || i === 34) && j === n - 1) {
        shopWindows(f, x, pitch - 1.4, true);
        band(x - pitch / 2, x + pitch / 2, 3.46, 3.76, 2.25, slate);
      } else {
        windowBay(f, x, pitch - 1.12, 0.93, 2.76, i + j, 0, 5);
      }
    }
  });

  const wing = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const north = wing(8), entry = wing(30);
  hall(mass, bricks, north.rect(0.7, north.length - 0.7, -0.6, -21), 9.46);
  hall(mass, bricks, entry.rect(0.55, entry.length - 0.55, -0.6, -16), 8.16);

  // Low banks of roof lights parallel the classroom runs. Keep the
  // equipment screens on the deeper portion of each wing.
  for (const i of [6, 16, 34, 37]) {
    const { rect, length: w } = wing(i);
    for (let x = 3; x < w - 16; x += 7) {
      mass.block(rect(x, x + 4.7, -5, -8), { base: parapet, top: parapet + 0.47, tone: slate });
      mass.loft(rect(x, x + 4.7, -5, -8), rect(x + 0.48, x + 4.22, -6.3, -6.7),
        parapet + 0.47, parapet + 1.18, silver, { cap: true });
    }
    const plant = rect(w - 12, w - 4, -5, -9.5);
    mass.block(plant, { base: parapet, top: parapet + 1.74, tone: windows[2], roof: roofs[1] });
    around(mass, plant, ({ length, band }) =>
      band(0, length, parapet + 1.53, parapet + 1.85, 0.16, cornice, -0.18));
  }
}
