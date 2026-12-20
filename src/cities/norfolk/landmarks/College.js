import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, masonry, brick, roofs, slate, recess, silver } = FRONTAGE;

// The campus has quite different elevations on the two streets. Keep
// Granby's historic shop fronts and marquee on the far side of the block.
export function collegeFront(mass, bricks, { ring, id, top }, i) {
  const roper = id === 408722003 && i === 3;
  const walker = id === 408722005 && i === 2;
  const student = id === 407402893 && i === 0;
  if (!roper && !walker && !student) return false;
  const f = face(mass, ring[i], ring[i + 1]);
  const { length: w, band, panel, rect } = f;
  const tone = roper ? brick[1] : walker ? masonry[1] : masonry[0];
  brickFace(bricks, ring[i], ring[i + 1], top, tone);
  band(0, w, 0, 0.54, 0.09, cornice);
  if (roper) {
    // Five grouped window bays above the glass doors. The light upper
    // storey turns the corner behind a much taller, set-back fly tower.
    const pitch = w / 5;
    band(0, w, 0, 5.05, 0.035, precast);
    band(0, w, 5.05, 5.42, 0.42, lintel);
    band(0, w, 9.51, 9.85, 0.34, cornice);
    band(0, w, 9.85, top + 0.4, 0.12, lintel, -1);
    for (let j = 0; j < 5; j++) {
      const x = (j + 0.5) * pitch;
      shopWindows(f, x, pitch - 1.27, j === 0 || j === 4);
      band(x - pitch / 2, x - pitch / 2 + 0.38, 0, 5.05, 0.2, lintel);
      windowBay(f, x, pitch - 1.21, 6.29, 2.42, j, 0, 5);
      windowBay(f, x, pitch - 2.13, 10.94, 2.55, j + 7, 0.12, 4);
    }
    const tower = rect(2.3, w - 2.3, -6.7, -22.5);
    mass.block(tower, { base: top, top: 22.6, tone: lintel, roof: roofs[2] });
    around(mass, tower, ({ length, band }) => {
      const n = Math.round(length / 3.6);
      for (let j = 1; j < n; j++) {
        const t = length * j / n;
        band(t - 0.08, t + 0.08, top, 22.2, 0.15, precast);
      }
      band(-0.24, length + 0.24, 22.2, 22.72, 0.29, cornice, -0.35);
    });
    mass.loft(rect(3, w - 3, -7.1, -22.1), rect(4, w - 4, -14.4, -14.8),
      22.6, 24.08, roofs[1], { cap: true });
    band(0, w, top + 0.4, top + 0.64, 0.37, cornice, -1.25);
  } else if (walker) {
    // Lower, warmer service wing at Freemason with paired punched
    // openings and a recessed loading bay below a stepped parapet.
    band(0, w, 4.26, 4.55, 0.23, masonry[2]);
    band(0, w, top - 0.5, top, 0.32, cornice);
    band(0, w, top, top + 0.91, 0.08, tone, -1.3);
    band(0, w, top + 0.91, top + 1.12, 0.26, lintel, -1.41);
    for (let j = 0; j < 5; j++) {
      const x = w * (j + 0.5) / 5;
      for (const d of [-0.85, 0.85]) windowBay(f, x + d, 1.34, 6.25, 2.47, j);
      if (j < 3) shopWindows(f, x, 4.34, j === 1);
      else {
        panel(x - 2.04, x + 2.04, 0, 3.76, recess, 0.11);
        panel(x - 1.91, x + 1.91, 0, 3.57, slate, 0.14, silver);
        band(x - 2.24, x + 2.24, 3.76, 3.99, 0.41, lintel);
      }
    }
  } else {
    // The upper floors of the student centre step back over the low
    // Granby wing. Return the brick and punched lights on all four sides.
    const upper = rect(0.22, w - 0.6, -0.24, -24.7);
    mass.block(upper, { base: top, top: 22.1, tone, roof: roofs[0] });
    around(mass, upper, wall => {
      const { length, point, band } = wall;
      brickFace(bricks, point(0), point(length), 22.1, tone, top);
      band(0, length, top, top + 0.31, 0.42, lintel);
      band(0, length, 19.2, 19.57, 0.29, precast);
      band(-0.34, length + 0.34, 21.84, 22.38, 0.35, lintel, -0.48);
      for (let j = 0; j < 6; j++) {
        const x = (j + 0.5) * length / 6;
        for (const y of [11.48, 15.53]) windowBay(wall, x, 2.12, y, 2.77, j);
        windowBay(wall, x, 1.65, 19.93, 1.15, j);
      }
    });
    band(0, w, 4.48, 4.95, 0.48, precast);
    for (let j = 0; j < 6; j++) {
      const x = (j + 0.5) * w / 6;
      shopWindows(f, x, w / 6 - 0.63, j === 2 || j === 3);
      windowBay(f, x, 2.12, 6.22, 3.27, j);
    }
    band(7, w - 7, 3.82, 4.17, 2.6, slate);
  }
  return true;
}
