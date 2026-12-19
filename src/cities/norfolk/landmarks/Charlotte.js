import { FRONTAGE } from '../materials.js';
import { around, brickBlock, face, shopWindows, storefront, windowBay } from './StreetFront.js';

const { brick, masonry, lintel, precast, cornice, roofs, slate, silver, sky, recess, windows, officeGlass, shop } = FRONTAGE;

// Continuous ribbons of glazing with a shadowed head and thin metal stops.
function lights({ band, panel }, l, r, base, top, cols, rows) {
  const dx = (r - l) / cols, dy = (top - base) / rows;
  panel(l, r, base, top, slate, 0.05);
  for (let j = 0; j < cols; j++) {
    const x = l + j * dx;
    for (let i = 0; i < rows; i++) {
      const y = base + i * dy;
      const high = (j + i * 5) % 13 === 2 ? shop : sky;
      panel(x + 0.05, x + dx - 0.05, y + 0.045, y + dy - 0.075,
        i ? officeGlass[(j + i) % 4] : recess, 0.084, high);
    }
    if (j) band(x - 0.04, x + 0.04, base, top, 0.15, windows[2]);
  }
  band(l, r, base - 0.13, base, 0.18, cornice);
  band(l, r, top, top + 0.12, 0.22, slate);
}

// Virginia Arts Festival. Bank Street faces the pavilion. A tall slot
// separates the office wing from the big rehearsal room window.
function artsCentre(mass, { ring }) {
  const bank = face(mass, ring[0], ring[1]);
  const north = face(mass, ring[1], ring[2]);
  mass.block(ring, { top: 13.9, tone: precast, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (w < 2) return;
    band(0, w, 0, 0.52, 0.13, cornice);
    for (let y = 1.1; y < 13.7; y += 1.1) panel(0, w, y, y + 0.036, cornice, 0.03);
    band(0, w, 13.24, 13.94, 0.16, lintel, -0.28);
    if (i < 2 || w < 6) return;
    for (const y of [1.15, 6.15, 10.26]) {
      lights(f, 0.81, w - 0.81, y, y + 1.45, Math.ceil(w / 2), 1);
    }
  });
  const { band, panel, length: w } = bank;
  lights(bank, 0, 4.6, 1.1, 3.37, 4, 2);
  lights(bank, 0, 1.92, 3.45, 13.21, 2, 5);
  for (let j = 0; j <= 5; j++) {
    const y = 3.42 + j * 1.95;
    band(-0.24, 2.15, y, y + 0.14, 0.67, slate);
  }
  band(1.92, 13.34, 3.5, 13.97, 0.92, lintel);
  for (let j = 1; j < 5; j++) {
    const x = 1.92 + j * 11.42 / 5;
    panel(x, x + 0.045, 3.5, 13.96, cornice, 0.94);
  }
  lights(bank, 13.34, 20.77, 3.79, 12.54, 6, 3);
  band(13.34, 20.77, 12.54, 13.97, 0.93, lintel);
  band(14.28, 16.37, 3.5, 12.54, 1.15, precast);
  shopWindows(bank, 17.04, 6.52, true);
  band(13.46, 20.77, 3.42, 3.76, 2.43, slate);
  band(13.38, 20.85, 3.76, 3.91, 2.56, silver);
  band(20.77, 23.15, 0, 3.4, 0.21, lintel);
  band(20.77, 23.15, 3.4, 16.24, 1.31, lintel, -4.3);
  panel(21.4, 21.6, 4.22, 15.65, slate, 1.34);
  band(20.63, 23.29, 16.24, 16.43, 1.46, slate, -4.44);
  lights(bank, 23.15, w, 0.86, 3.08, 12, 2);
  lights(bank, 24.32, w - 1.03, 4.39, 12.25, 10, 3);
  for (const x of [23.15, w - 1.03]) band(x, x + 1.03, 3.08, 13.97, 0.96, lintel);
  band(23.15, w, 3.08, 4.39, 0.96, lintel);
  band(23.15, w, 12.25, 13.97, 0.96, lintel);
  for (let j = 1; j < 10; j++) {
    const x = 24.32 + j * (w - 25.35) / 10;
    band(x - 0.07, x + 0.07, 4.39, 12.25, 0.46, slate);
    panel(x - 0.05, x + 0.05, 4.39, 12.25, silver, 0.48);
  }
  // Return the gallery glass and the projecting stone surround around
  // Charlotte's corner. The stair volume stands above the metal attic.
  lights(north, 0, 9.5, 0.86, 3.08, 7, 2);
  const stair = face(mass, ring[3], ring[4]);
  lights(stair, 0.44, stair.length - 0.44, 1.13, 13.22, 2, 6);
  for (let j = 0; j <= 6; j++) {
    const y = 1.08 + j * 12.09 / 6;
    stair.band(0.24, stair.length - 0.24, y, y + 0.13, j ? 0.49 : 0.2, slate);
  }
  stair.band(0, stair.length, 13.94, 15.47, 0.12, precast, -5.46);
  stair.band(-0.16, stair.length + 0.16, 15.47, 15.66, 0.32, slate, -5.62);
  for (const y of [5.45, 9.88]) lights(north, 1.22, 10.49, y, y + 1.72, 6, 1);
  north.band(0, 0.95, 3.08, 13.97, 0.66, lintel);
  north.band(10.55, 15.16, 3.08, 13.97, 0.56, lintel);
  north.band(0, 15.16, 12.32, 13.97, 0.66, lintel);
  const attic = bank.rect(0.37, w - 0.4, -0.37, -15.32);
  mass.block(attic, { base: 13.9, top: 15.14, tone: windows[0], roof: roofs[1] });
  around(mass, attic, ({ length, band }) => band(0, length, 15.14, 15.37, 0.16, slate, -0.28));
}

// Station 1 across St Paul's. The tall apparatus bays have a lower,
// flat roof. The occupied wing carries a hipped metal roof.
function stationOne(mass, bricks, { ring }) {
  const tone = masonry[0];
  brickBlock(mass, bricks, ring, 6.58, tone);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 2) return;
    band(0, w, 0, 2.46, 0.041, lintel);
    band(0, w, 2.46, 2.64, 0.047, precast);
    band(-0.17, w + 0.17, 6.4, 6.73, 0.36, slate, -0.26);
    if (i === 4 || i === 6) {
      const n = i === 4 ? 4 : 1, dx = w / n;
      for (let j = 0; j < n; j++) {
        const l = dx * j + 0.63, r = dx * (j + 1) - 0.63;
        lights(f, l, r, 0.14, 5.01, 6, 6);
        for (let k = 0; k <= 6; k++) {
          const t = l + k * (r - l) / 6;
          band(t - 0.055, t + 0.055, 0.05, 5.01, 0.19, lintel);
          const y = 0.14 + k * 4.87 / 6;
          f.panel(l, r, y - 0.056, y + 0.056, silver, 0.2);
        }
        band(l - 0.23, r + 0.23, 5.01, 5.4, 0.51, lintel);
      }
    } else if (i === 1) {
      lights(f, 0.72, 5.57, 0.8, 2.43, 5, 2);
      shopWindows(f, 10.23, 8.9, true);
      band(5.48, 15.02, 3.24, 3.58, 1.69, lintel);
    } else if (w > 5) {
      const n = Math.round(w / 5);
      for (let j = 0; j < n; j++) windowBay(f, (j + 0.5) * w / n, 2.62, 3.15, 2.24, j + i);
    }
  });
  const front = face(mass, ring[1], ring[2]), w = front.length;
  const hall = front.rect(0, w, 0.49, -14.3);
  mass.block(hall, { base: 3.64, top: 8.93, tone, soffit: true });
  around(mass, hall, (f, i) => {
    const { length, band } = f;
    lights(f, 3.27, length - 3.27, 5.34, 8.43, i % 2 ? 6 : 12, 3);
    for (const x of [1.92, length - 1.92]) {
      lights(f, x - 0.42, x + 0.42, 3.85, 8.75, 1, 4);
      for (const d of [-0.48, 0.48]) band(x + d - 0.056, x + d + 0.056, 3.64, 8.93, 0.19, lintel);
    }
  });
  const eaves = front.rect(-0.88, w + 0.88, 1.39, -15.18);
  const ridge = front.rect(6.42, w - 6.42, -6.78, -7.01);
  mass.block(eaves, { base: 8.93, top: 9.21, tone: silver, edges: false, soffit: true });
  mass.loft(eaves, ridge, 9.21, 11.74, windows[3], { cap: true });
  front.band(6.36, w - 6.36, 11.74, 11.91, -6.7, silver, -7.09);
}

// Smaller brick buildings behind the festival and at the bend.
function bankStreet(mass, bricks, { ring, id }) {
  const corner = id === 407402140;
  const top = corner ? 9.48 : 12.29;
  brickBlock(mass, bricks, ring, top, corner ? brick[0] : masonry[1]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 3) return;
    const main = i === (corner ? 2 : 7);
    const n = Math.max(1, Math.round(w / 5.18)), dx = w / n;
    band(0, w, 0, 0.56, 0.14, cornice);
    band(0, w, 4.14, 4.42, 0.38, lintel);
    band(0, w, top - 0.47, top + 0.46, 0.28, masonry[2], -0.34);
    band(-0.22, w + 0.22, top + 0.46, top + 0.68, 0.53, lintel, -0.49);
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (main) storefront(f, x, dx - 0.64, j === Math.floor(n / 2), j % 2 ? slate : null);
      else windowBay(f, x, dx * 0.67, 1, 2.58, j, 0, 3);
      for (let k = 0; k < (corner ? 1 : 2); k++) {
        const y = 5.15 + 3.64 * k;
        windowBay(f, x, dx * 0.61, y, 2.48, j + k, 0, 3);
        band(x - dx * 0.33, x + dx * 0.33, y + 2.48, y + 2.74, 0.31, precast);
      }
      if (main) band(j * dx, j * dx + 0.32, 4.42, top - 0.47, 0.35, masonry[2]);
    }
    if (main) {
      band(w * 0.31, w * 0.69, top + 0.68, top + 1.59, 0.18, masonry[2], -0.43);
      band(w * 0.31 - 0.19, w * 0.69 + 0.19, top + 1.59, top + 1.79, 0.39, lintel, -0.58);
      band(2.8, 10.5, top, top + 2.12, -4.22, cornice, -9.71);
      band(2.6, 10.7, top + 2.12, top + 2.38, -4.02, slate, -9.88);
    }
  });
}

export function addCharlotte(mass, b, bricks) {
  switch (b.id) {
    case 407402134: artsCentre(mass, b); break;
    case 407402677: stationOne(mass, bricks, b); break;
    case 407402140:
    case 407402071: bankStreet(mass, bricks, b); break;
    default: return false;
  }
  return true;
}

// Brick borders around the mapped concrete walks, below the crossings.
// Keep the three broad stairs and the drive at the east end in stone.
export function charlottePaving({ brick, walks, grass }) {
  for (const [l, r] of [[-72, -56], [-45, 13], [25, 67], [79, 138]]) {
    brick.ribbon([[l, 99.7], [r, 99.7]], 7.6, false);
  }
  for (const x of [-50.5, 18.6, 73.3]) walks.ribbon([[x, 99.8], [x, 103.65]], 10, false);
  brick.ribbon([[-66.8, 122.7], [10.6, 122.7]], 3.88, false);
  brick.ribbon([[65.7, 126], [65.7, 160]], 6.86, false);
  brick.ribbon([[90.15, 125], [89.7, 163.7]], 4.12, false);
  brick.ribbon([[112, 127], [150, 127]], 7.3, false);
  walks.ribbon([[62, 144], [74.4, 144]], 5.48, false);
  walks.ribbon([[14.4, 144], [20, 144]], 5.48, false);
  // West of Granby the street narrows beside the long triangular green.
  grass.shape([[-243, 98.74], [-178.94, 98.74], [-179.35, 104.92], [-237.6, 104.13], [-243, 102.84]]);
  brick.ribbon([[-240, 98.42], [-179, 98.42]], 1.07, false);
  brick.ribbon([[-235, 111.28], [-179, 111.86]], 3.12, false);
}
