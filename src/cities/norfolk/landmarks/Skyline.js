import { FRONTAGE as tones } from '../materials.js';
import { plazaTower } from './PlazaTower.js';
import { epworth } from './Epworth.js';
import { rotunda } from './Rotunda.js';
import { edge } from './Frontage.js';

const { recess, windows, slate, sky, silver, precast, lintel, cornice, roofs } = tones;

function walls(mass, ring, draw) {
  ring.forEach((a, i) => {
    const frame = edge(mass, a, ring[(i + 1) % ring.length]);
    const panel = (l, r, y, top, tone, depth, high) =>
      mass.panel(frame.point(l), frame.point(r), y, top, tone, depth, high);
    draw({ ...frame, panel }, i);
  });
}

// The nine deep equipment floors at 500 Boush have much taller bays
// than the offices across York. The shorter returns frame the stair core.
function exchange(mass, { ring, top }) {
  const parapet = top - 6.5;
  mass.block(ring, { top: parapet, tone: cornice, roof: roofs[1] });
  walls(mass, ring, ({ length: w, panel, band }, i) => {
    if (w < 2) return;
    const count = Math.ceil(w / 5.7), bay = w / count;
    const floor = (parapet - 1) / 9;
    band(0, w, 0, 0.73, 0.19, slate);
    for (let j = 0; j < count; j++) {
      const left = j * bay, a = left + 0.55, b = left + bay - 0.55;
      const service = i === 0 || i === 4 || j === 0 || j === count - 1;
      band(left, left + 0.52, floor, parapet - 0.6, 0.68, precast);
      panel(a, b, 0.74, floor, service ? slate : windows[2], 0.09, service ? recess : sky);
      if (!service) panel((a + b) / 2 - 0.06, (a + b) / 2 + 0.06, 0.74, floor, slate, 0.14);
      for (let k = 1; k <= 8; k++) {
        const y = k * floor;
        if (service) {
          panel(a, b, y, y + floor - 0.09, precast, 0.08, cornice);
          panel(a + 0.33, a + 0.95, y + 0.69, y + floor - 0.56, recess, 0.13);
        } else {
          panel(a, b, y + 1.28, y + floor - 0.41, recess, 0.08, windows[(j + k) % 4]);
          panel(a, b, y + 0.22, y + 1.27, slate, 0.11);
          for (let m = 1; m <= 2; m++) {
            const x = a + m * (b - a) / 3;
            panel(x, x + 0.082, y + 1.28, y + floor - 0.41, silver, 0.15);
          }
        }
      }
    }
    for (const h of [floor, 5 * floor, parapet - 1]) band(0, w, h - 0.07, h + 0.21, 0.71, lintel);
    band(-0.5, w + 0.5, parapet - 0.72, parapet, 0.77, precast);
  });
  // Long inset screens parallel to West York, with an offset higher core.
  const { point } = edge(mass, ring[3], ring[4]);
  for (const [l, r, a, b, h] of [[6, 39, 7, 32, top - 2.1], [39, 57, 12, 42, top]]) {
    const screen = [point(l, -a), point(r, -a), point(r, -b), point(l, -b)];
    mass.block(screen, { base: parapet, top: h, tone: slate, roof: roofs[0] });
    walls(mass, screen, ({ length, band, panel }) => {
      for (let y = parapet + 0.55; y < h - 0.36; y += 0.44) panel(0, length, y, y + 0.15, cornice, 0.09);
      for (let x = 0; x < length; x += 3) band(x, x + 0.18, parapet, h, 0.23, precast);
      band(-0.3, length + 0.3, h - 0.32, h, 0.38, lintel);
    });
  }
}

export function addSkyline(mass, b, glass, bricks, shadows) {
  if (b.id === 833942976 && b.ring.length === 4) plazaTower(mass, glass, b);
  else if (b.id === 408722029 && b.ring.length === 6) exchange(mass, b);
  else if (b.id === 407402081) rotunda(mass, bricks, glass, b, shadows);
  else if (b.id === 408624618 && b.ring.length === 9) epworth(mass, b);
  else return false;
  return true;
}
