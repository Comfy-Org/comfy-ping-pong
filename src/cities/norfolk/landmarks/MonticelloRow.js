import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, windowBay } from './StreetFront.js';

const { masonry, brick, roofs, slate, bronze, lintel, cornice, tires, windows, sky } = FRONTAGE;

// Narrow steel glazing bars cross three large openings on each floor.
// Draw them over one reflected sheet per bay to keep the sky continuous.
function industrialWindow(glass, f, x, w, y, h, seed) {
  const { point, panel, band } = f;
  const l = x - w / 2, r = x + w / 2;
  panel(l - 0.08, r + 0.08, y - 0.08, y + h + 0.08, tires, 0.05);
  glass.panel(point(l), point(r), y, y + h, windows[seed % 3], 0.074, seed % 4 ? windows[3] : sky);
  const n = Math.max(3, Math.round(w / 0.47));
  for (let j = 1; j < n; j++) {
    const t = l + j * w / n, half = j % 4 ? 0.022 : 0.044;
    panel(t - half, t + half, y, y + h, tires, 0.105);
  }
  for (const t of [y + h / 3, y + h * 2 / 3]) panel(l, r, t, t + 0.052, tires, 0.119);
  band(l - 0.12, r + 0.12, y - 0.14, y, 0.2, bronze);
  band(l - 0.12, r + 0.12, y + h, y + h + 0.18, 0.22, masonry[2]);
}

// 435 Monticello. The wide wall faces the Charlotte lot. The narrower
// brick piers and the shallow stepped gable turn towards the tracks.
export function warehouse(mass, bricks, { ring, top }, glass) {
  brickBlock(mass, bricks, ring, top, brick[1]);
  around(mass, ring, (f, i) => {
    const { length: w, panel, band } = f;
    if (w < 2) return;
    band(0, w, top, top + 0.47, 0.06, brick[0], -0.42);
    band(-0.1, w + 0.1, top + 0.47, top + 0.62, 0.16, cornice, -0.51);
    if (w < 4) return;
    const front = i === 2, north = i === 1;
    const n = w > 15 ? 3 : Math.max(1, Math.floor(w / 4));
    const pitch = (w - 0.82) / n;
    for (let j = 0; j < n; j++) {
      const a = 0.41 + pitch * j, x = a + pitch / 2;
      if (front) {
        band(a - 0.33, a + 0.33, 0, top, 0.16, masonry[1]);
        brickFace(bricks, f.point(a - 0.33, 0.16), f.point(a + 0.33, 0.16), top, masonry[1], 0, { offset: a });
      }
      if (front || (north && j === 1)) {
        const width = front ? pitch - 1.05 : 3.65;
        const l = x - width / 2, r = x + width / 2;
        const h = front ? 4.43 : 2.86;
        panel(l, r, 0, h, tires, 0.05);
        for (let k = 0; k < 4; k++) {
          const u = l + k * width / 4;
          glass.panel(f.point(u + 0.06), f.point(u + width / 4 - 0.06), 0.14, h - 0.11, slate, 0.09, windows[1]);
        }
        band(l, r, 2.43, 2.56, 0.16, tires);
        band(l - 0.12, r + 0.12, h, h + 0.24, 0.21, bronze);
      } else industrialWindow(glass, f, x, pitch * 0.69, 1.17, 2.52, j);
      for (let k = 0; k < 4; k++) {
        const y = 5.76 + k * 3.55;
        industrialWindow(glass, f, x, pitch - (front ? 1.17 : 1.46), y, front ? 2.64 : 2.03, j + k);
      }
    }
  });
  const front = face(mass, ring[2], ring[3]);
  const w = front.length;
  mass.loft(front.rect(1.14, w - 1.14, 0.075, -0.54), front.rect(6.3, w - 6.3, 0.075, -0.54),
    top + 0.52, top + 1.86, brick[0], { cap: true });
  const north = face(mass, ring[1], ring[2]);
  const tower = north.rect(0, 5.19, 0.08, -5.27);
  mass.block(tower, { base: top, top: top + 3.06, tone: masonry[1], roof: roofs[0] });
  around(mass, tower, f => {
    brickFace(bricks, f.point(0), f.point(f.length), top + 3.06, brick[1], top);
    f.band(-0.1, f.length + 0.1, top + 3.06, top + 3.21, 0.14, cornice, -0.34);
  });
}

// The smaller white brick office at 425 has six upright sashes,
// shallow arched heads and one folded awning across the shop floor.
export function officeRow(mass, bricks, { ring, top }) {
  brickBlock(mass, bricks, ring, top, lintel);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel, rect } = f;
    const n = i === 0 ? 6 : Math.round(w / 3.6), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      for (const y of [5.27, 9.22]) {
        windowBay(f, x, 1.04, y, 2.29, i + j, 0, 1);
        mass.loft(rect(x - 0.71, x + 0.71, 0.14, 0), rect(x - 0.29, x + 0.29, 0.14, 0),
          y + 2.43, y + 2.65, lintel, { cap: true, soffit: true });
      }
      if (i === 0 && j === 3) {
        band(x - 0.66, x + 0.66, 0, 2.98, 0.12, bronze);
        panel(x - 0.52, x + 0.52, 0.18, 2.53, slate, 0.16, windows[1]);
      } else windowBay(f, x, 1.02, 0.73, 2.04, j, 0, 1);
    }
    for (const y of [4.18, 8.27, top - 0.17]) {
      band(-0.11, w + 0.11, y, y + 0.21, 0.29, cornice, -0.37);
      band(-0.2, w + 0.2, y + 0.21, y + 0.34, 0.46, lintel, -0.55);
    }
    if (i === 0) {
      mass.loft(rect(0.08, w - 0.08, 1.42, 0), rect(0.08, w - 0.08, 0.12, 0),
        3.04, 4.14, roofs[1], { cap: true, soffit: true });
      band(0.08, w - 0.08, 2.83, 3.04, 1.42, slate, 1.28);
    }
  });
}
