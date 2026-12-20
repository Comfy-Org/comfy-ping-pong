import { FRONTAGE as tones } from '../materials.js';
import { plazaTower } from './PlazaTower.js';
import { epworth } from './Epworth.js';
import { edge } from './Frontage.js';

const { recess, windows, slate, sky, silver, precast, officeGlass, lintel, cornice, roofs, masonry } = tones;

function walls(mass, ring, draw) {
  ring.forEach((a, i) => {
    const frame = edge(mass, a, ring[(i + 1) % ring.length]);
    const panel = (l, r, y, top, tone, depth, high) =>
      mass.panel(frame.point(l), frame.point(r), y, top, tone, depth, high);
    draw({ ...frame, panel }, i);
  });
}


// Vertical strips keep the sky reflection continuous across floors.
// Spandrels cross behind the projecting mullions, including at the crown.
function curtain({ panel, band }, left, right, base, top, rows, pitch) {
  const n = Math.max(1, Math.round((right - left) / pitch));
  const step = (right - left) / n;
  for (let i = 0; i < n; i++) {
    const x = left + step * i;
    const tone = officeGlass[(i + Math.floor(i / 3)) % 4];
    const horizon = base + (top - base) * 0.36;
    panel(x, x + step, base, horizon, windows[2], 0.094, tone);
    panel(x, x + step, horizon, top, tone, 0.094, i % 3 ? sky : silver);
    if (rows > 2 && i % 3 === 0) {
      // A few blinds are visible through the long Charlotte curtain wall.
      const dy = (top - base) / rows;
      const head = top - (1 + (i * 7) % (rows - 1)) * dy;
      panel(x, x + step, head - dy * 0.39, head, windows[3], 0.118, tones.shop);
    }
    band(x, x + 0.074, base, top, 0.19, windows[2]);
    if (base > 0) panel(x, x + 0.047, base, top, silver, 0.197);
  }
  for (let k = 0; k < rows; k++) {
    const y = base + (top - base) * k / rows;
    panel(left, right, y, y + 0.23, slate, 0.13, windows[0]);
    if (base > 0) panel(left, right, y + 0.23, y + 0.31, silver, 0.14);
  }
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

// VIA's conversion of the Rotunda added a mezzanine within the masonry
// base and a glazed penthouse above six radial floors. Sample the actual
// round wall at column spacing rather than placing a window per OSM edge.
function rotunda(mass, { ring, box, top }) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const r = (box.maxX - box.minX + box.maxZ - box.minZ) / 4;
  const circle = (dr) => Array.from({ length: 48 }, (_, i) => {
    const a = i * Math.PI / 24;
    return [x + (r + dr) * Math.cos(a), z + (r + dr) * Math.sin(a)];
  });
  const rim = top - 4.62, body = circle(-0.08);
  const disc = (dr, base, h, tone) =>
    mass.block(circle(dr), { base, top: h, tone, roof: roofs[1], soffit: true, edges: false });
  mass.block(ring, { top: 5.98, tone: masonry[0] });
  mass.block(body, { base: 5.98, top: rim, tone: slate, edges: false });
  const floor = (rim - 5.98) / 6;
  walls(mass, body, ({ length: w, band, panel }, i) => {
    panel(0.16, w - 0.16, 0.39, 5.52, recess, 0.21, sky);
    panel(0.16, w - 0.16, 2.87, 3.11, slate, 0.23);
    if (i % 2 === 0) band(-0.15, 0.15, 5.98, rim, 0.44, lintel);
    for (let j = 0; j < 6; j++) {
      const y = 5.98 + j * floor;
      panel(0, w, y, y + 0.89, cornice, 0.15, precast);
      panel(0.07, w - 0.07, y + 0.89, y + floor - 0.12, windows[2], 0.094, i % 4 ? sky : silver);
    }
  });
  for (let i = 0; i <= 6; i++) {
    const y = 5.98 + floor * i;
    disc(i % 6 ? 0.13 : 0.61, y - 0.16, y + 0.12, lintel);
  }
  const attic = circle(-1.25);
  mass.block(attic, { base: rim, top: top - 0.43, tone: slate, edges: false });
  walls(mass, attic, (face) => curtain(face, 0, face.length, rim + 0.12, top - 0.43, 1, 1.2));
  disc(-0.49, top - 0.44, top, lintel);
  disc(-0.75, top - 0.64, top - 0.44, slate);
}

export function addSkyline(mass, b, glass) {
  if (b.id === 833942976 && b.ring.length === 4) plazaTower(mass, glass, b);
  else if (b.id === 408722029 && b.ring.length === 6) exchange(mass, b);
  else if (b.id === 407402081) rotunda(mass, b);
  else if (b.id === 408624618 && b.ring.length === 9) epworth(mass, b);
  else return false;
  return true;
}
