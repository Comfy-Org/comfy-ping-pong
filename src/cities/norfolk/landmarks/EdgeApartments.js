import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, storefront, windowBay } from './StreetFront.js';
import { curtain } from './BoushGateway.js';

const { masonry, slate, roofs, lintel, cornice, tires, bronze, precast, windows, patina } = FRONTAGE;
const podium = 7.8;

// Dark-framed glazing turns the clipped corner between Bute and Boush.
// The upper section rises through the parapet to a broad floating cap.
function stair(mass, f, top) {
  const { length: w, band, rect } = f;
  storefront(f, w / 2, w - 0.74, true, slate);
  const outline = rect(0.36, w - 0.36, 0.82, -4.85);
  mass.block(outline, { base: 3.94, top: top + 3.13, tone: slate, roof: roofs[1] });
  around(mass, outline, (s, i) => {
    const n = i % 2 ? 4 : 5;
    if (i !== 2) {
      curtain(s, 0, s.length, 4, top, n, 5, 0.09);
      for (let j = 0; j < 5; j++) {
        const y = 4 + j * (top - 4) / 5;
        s.band(0, s.length, y, y + 0.55, 0.24, slate);
      }
    }
    curtain(s, 0, s.length, top, top + 3.1, n, 2, 0.12);
    for (const t of [0, s.length - 0.17]) s.band(t, t + 0.17, 4, top + 3.12, 0.23, bronze);
  });
  band(-1.18, w + 1.18, top + 3.11, top + 3.3, 2.44, cornice, -6.14);
  band(-1.23, w + 1.23, top + 3.3, top + 3.64, 2.49, slate, -6.19);
}

// Alternate projecting brick frames with recessed, metal-clad bays.
// Openings in the lower band face the parking floor above the shops.
function elevation(bricks, f, side, top) {
  const { length: w, point, band, panel } = f;
  const rise = (top - podium - 0.56) / 4;
  const n = Math.round(w / 4.35), pitch = w / n;
  const tower = side === 0;
  band(0, w, 3.89, 4.18, 0.34, slate);
  band(0, w, podium - 0.45, podium, 0.41, precast);
  band(0, w, top - 0.42, top + 0.21, 0.43, cornice, -0.46);
  band(0, w, top + 0.21, top + 0.36, 0.51, slate, -0.49);
  if (tower) {
    curtain(f, 0.8, w - 0.84, 4.2, top + 0.58, 4, 5, 0.4);
    band(-0.48, w + 0.48, top + 0.58, top + 0.85, 1.19, slate, -4.1);
  }
  for (let j = 0; j < n; j++) {
    const l = j * pitch, r = l + pitch, x = (l + r) / 2;
    const brick = side === 2 ? j % 2 === 0 : (j + side) % 4 < 2;
    storefront(f, x, pitch - 0.48, j === 1, j % 3 === 0 ? slate : null);
    if (tower) continue;
    const finish = top + (brick ? 1.12 : -0.56);
    const depth = brick ? 0.92 : 0.18;
    const tone = brick ? masonry[0] : slate;
    band(l, r, podium, finish, depth, tone, -0.4);
    if (brick) {
      brickFace(bricks, point(l, depth), point(r, depth), finish, tone, podium);
      band(l, r, 4.18, podium, depth, tone, -0.45);
      band(l, r, finish, finish + 0.16, 1.04, bronze, -2.9);
      band(l, r, top - 0.13, finish, -0.4, tone, -2.84);
    }
    panel(l + 0.44, r - 0.44, 4.69, 6.92, tires, depth + 0.046, windows[2]);
    band(l + 0.41, r - 0.41, 4.59, 4.79, depth + 0.12, cornice);
    for (let k = 0; k < 4; k++) {
      const y = podium + rise * k;
      windowBay(f, x, pitch - (brick ? 1.24 : 0.92), y + 0.58, 2.46, j * 7 + k, depth, 3);
      if (brick) panel(l + 0.7, r - 0.7, y + 3.04, y + 3.25, precast, depth + 0.06);
      else band(l, r, y, y + 0.25, depth + 0.25, bronze);
    }
  }
  // Short, pale two-storey frontage under the south end of the block.
  if (side === 1) {
    band(0, w, 3.85, podium + 0.41, 1.12, lintel, -0.35);
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * w / 5;
      panel(x - 0.41, x + 0.41, 4.81, 7.09, tires, 1.16, windows[2]);
    }
    band(-0.13, w + 0.13, 3.48, 3.86, 1.76, slate);
  }
}

// 450 Boush. A two-level podium carries four residential floors around
// an open pool court. Only the upper volume has the courtyard cutout.
export function edgeApartments(mass, bricks, { ring, top }) {
  const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
  const court = box(-275, 128, 34, 16).reverse();
  mass.block(ring, { top: podium, tone: masonry[0], roof: precast, edges: false });
  mass.block(ring, { base: podium, top, holes: [court], tone: masonry[0], roof: roofs[1] });
  around(mass, ring, (f, i) => {
    if (i === 3) stair(mass, f, top);
    else {
      brickFace(bricks, ring[i], ring[(i + 1) % ring.length], top, masonry[0]);
      if (i < 6) elevation(bricks, f, i, top);
      else {
        const n = Math.round(f.length / 4);
        for (let j = 0; j < n; j++) {
          const x = (j + 0.5) * f.length / n;
          f.panel(x - 1.4, x + 1.4, 4.5, 7.25, tires, 0.08, windows[2]);
          for (let k = 0; k < 4; k++) windowBay(f, x, 2.5, 8.4 + k * 3.56, 2.46, j + k);
        }
        f.band(0, f.length, top - 0.26, top + 0.42, 0.34, cornice, -0.42);
      }
    }
  });
  around(mass, court, ({ length, band, panel }) => {
    const n = Math.round(length / 3.9);
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < 4; k++) {
        const y = podium + k * 3.55;
        panel(j * length / n + 0.52, (j + 1) * length / n - 0.52, y + 0.51, y + 3.04, slate, 0.08, windows[3]);
      }
    }
    band(0, length, top - 0.23, top + 0.32, 0.28, lintel, -0.55);
  });
  mass.block(box(-270, 132, 23, 8), { base: podium, top: podium + 0.19, tone: lintel, roof: lintel });
  mass.block(box(-269.5, 132.5, 22, 7), { base: podium + 0.19, top: podium + 0.24, tone: patina, roof: patina });
  const back = face(mass, ring[7], ring[0]);
  for (const x of [9, 42]) {
    const screen = back.rect(x, x + 12, -3, -9.5);
    mass.block(screen, { base: top, top: top + 1.58, tone: slate, roof: roofs[0] });
    around(mass, screen, f => {
      for (let j = 0; j < 4; j++) f.panel(0, f.length, top + j * 0.37, top + j * 0.37 + 0.13, cornice, 0.07);
      f.band(0, f.length, top + 1.48, top + 1.72, 0.23, lintel);
    });
  }
}
