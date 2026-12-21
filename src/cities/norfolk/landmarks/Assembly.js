import { monticelloWing } from './MonticelloWing.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows, windowBay } from './StreetFront.js';
import { curtain } from './BoushGateway.js';

const { slate, lintel, cornice, precast, masonry, bronze, brick, roofs, shop, patina, officeGlass } = FRONTAGE;

// Three connected buildings at 400 Granby. The long Freemason elevation
// runs east to west. Keep the warehouse and middle store below the deck.
const HEIGHT = 18.45;

function store(f, left, right, bays) {
  const { band, panel } = f, dx = (right - left) / bays;
  band(left, right, 0, 0.61, 0.12, cornice);
  band(left, right, 5.18, 5.53, 0.43, lintel);
  band(left, right, 9.72, 10.08, 0.49, lintel);
  band(left, right, 10.08, 10.19, 0.28, cornice);
  for (let j = 0; j < bays; j++) {
    const x = left + dx * (j + 0.5), half = dx / 2 - 0.53;
    const edge = j === 0 || j === bays - 1;
    shopWindows(f, x, 2 * half + 0.32, edge);
    panel(x - half - 0.16, x + half + 0.16, 3.87, 4.92, bronze, 0.08);
    for (let k = 0; k < 5; k++) {
      const u = x - half + k * half * 0.4;
      panel(u, u + half * 0.4 - 0.073, 3.97, 4.81, slate, 0.114, officeGlass[1]);
    }
    band(x - half - 0.24, x + half + 0.24, 3.73, 3.93, edge ? 1.38 : 0.32, bronze);
    windowBay(f, x, 2 * half, 6.18, 2.97, j, 0, 4);
    for (const y of [10.93, 14.56]) {
      const n = edge ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const t = x + (i - (n - 1) / 2) * 1.35;
        windowBay(f, t, 1.14, y, 2.66, j + i, 0, 1);
      }
    }
  }
  // Rusticated corner bays terminate in a deep folded-metal cornice.
  for (const x of [left, right - dx]) {
    for (let y = 5.56; y < 17.65; y += 0.44) {
      band(x, x + 0.51, y, y + 0.39, 0.19, lintel);
      band(x + dx - 0.51, x + dx, y, y + 0.39, 0.19, lintel);
    }
  }
  band(left, right, 17.78, 18.06, 0.24, precast);
  for (const [h, extra, tone] of [[18.06, 0.38, bronze], [18.32, 0.6, slate], [18.58, 0.93, bronze]]) {
    band(left - extra, right + extra, h, h + 0.26, extra, tone, -0.46);
  }
}

function terrace(mass, f) {
  const { rect, band } = f;
  // Warm boards follow the long direction. The roof light faces the
  // open end of the deck; its ribs slope with the glass.
  const l = 28.9, r = 64.46;
  const deck = rect(l, r, -0.86, -30.37);
  mass.block(deck, { base: HEIGHT, top: 18.87, tone: bronze, roof: shop, edges: false });
  for (let i = 1; i < 53; i++) {
    const d = -0.86 - 0.56 * i;
    band(l, r, 18.87, 18.88, d, brick[2], d - 0.036);
  }
  around(mass, deck, ({ length, band }) => {
    band(0, length, 18.87, 19.13, 0.1, slate, -0.21);
    band(0, length, 19.93, 20.02, 0.08, bronze, -0.11);
    const n = Math.ceil(length / 1.58);
    for (let i = 0; i < n; i++) {
      const x = i * length / n;
      band(x, x + 0.069, 19.13, 19.93, 0.04, slate, -0.057);
    }
  });
  const room = rect(30.36, 47.58, -5.4, -21.95);
  mass.block(room, { base: 18.87, top: 23.05, tone: precast, roof: slate });
  around(mass, room, (wall, i) => {
    const w = wall.length;
    if (i === 0 || i === 1) curtain(wall, 0.37, w - 0.37, 18.9, 22.72, 11, 2, 0.09);
    else wall.band(0, w, 18.87, 22.91, 0.15, slate);
  });
  for (const x of [30.7, 39.03, 47.23]) {
    band(x - 0.09, x + 0.09, 18.87, 23.06, -2.09, bronze, -2.29);
  }
  band(29.5, 48.53, 23.05, 23.28, -1.37, bronze, -22.98);
  band(29.38, 48.65, 23.28, 23.47, -1.25, roofs[1], -23.1);
  const roofLight = (start, end, h, tone) => mass.loft(rect(47.46, 53.04, start, end),
    rect(47.46, 47.63, start, end), 18.89, h, tone, { cap: true });
  roofLight(-10.04, -17.92, 21.27, officeGlass[2]);
  for (let j = 0; j < 7; j++) {
    const d = -9.99 - j * 1.31;
    roofLight(d, d - 0.12, 21.36, slate);
  }
  // Open pergola at the garden end, parallel to the roof light.
  for (const x of [56.72, 62.49]) {
    for (const d of [-7.1, -18.27]) band(x - 0.09, x + 0.09, 18.88, 21.68, d, bronze, d - 0.17);
    band(x - 0.1, x + 0.1, 21.68, 21.88, -6.63, bronze, -18.87);
  }
  for (let i = 0; i < 17; i++) {
    const d = -6.63 - i * 0.75;
    band(56.22, 62.99, 21.88, 22.05, d, brick[2], d - 0.14);
  }
  // Long planted beds divide the gathering spaces around the skylight.
  for (const [a, b, d] of [[54, 63, -2], [55, 62, -26], [31, 46, -28.1], [48, 54, -20]]) {
    band(a, b, 18.88, 19.61, d, slate, d - 1.27);
    mass.loft(rect(a + 0.14, b - 0.14, d - 0.09, d - 1.18), rect(a + 0.34, b - 0.34, d - 0.19, d - 1.06),
      19.61, 20.27, patina, { cap: true });
  }
}

export function assembly(mass, bricks, { ring }, glass) {
  const south = face(mass, ring[1], ring[2]), w = south.length;
  const split = 28.1, low = 15.48;
  // The former Sears addition runs from the narrow north end
  // along the station to the first two bays of Freemason.
  const corner = 8.58, joint = south.point(corner);
  const main = [joint, ...ring.slice(2, 7)];
  mass.block(main, { top: low, tone: masonry[0], roof: roofs[0] });
  monticelloWing(mass, bricks, glass, [ring[0], ring[1], joint, ...ring.slice(6)]);
  const block = [south.point(split), ...ring.slice(2, 5), south.point(split, -31.56)];
  mass.block(block, { base: low, top: HEIGHT, tone: lintel, roof: roofs[2] });
  const west = face(mass, ring[2], ring[3]);
  for (const [wall, l, r, count] of [[west, 0, west.length, 6], [south, split, w, 7]]) {
    brickFace(bricks, wall.point(l), wall.point(r), HEIGHT, lintel, 0, { scale: 3.8 });
    store(wall, l, r, count);
  }
  terrace(mass, south);
  // A pale frame around the red middle store, with a stepped pediment.
  const { band, rect, point } = south;
  band(corner, split, low, 16.13, 0.1, masonry[0], -0.42);
  mass.loft(rect(11, 25.7, 0.14, -0.34), rect(17.92, 18.78, 0.14, -0.34), 16.13, 17.01, masonry[0], { cap: true });
  brickFace(bricks, joint, point(split), low, masonry[0]);
  const pitch = (split - corner) / 4;
  for (let j = 0; j < 4; j++) {
    const x = corner + (j + 0.5) * pitch;
    shopWindows(south, x, pitch - 0.66, j === 0);
    for (const y of [4.81, 8.32, 11.83]) windowBay(south, x, pitch - 1.03, y, 2.6, j, 0, 3);
  }
  band(corner, split, 4.1, 4.42, 0.29, lintel);
  band(corner, split, low - 0.2, low + 0.16, 0.41, cornice);
  around(mass, main, (wall, i) => {
    if (i < 2 || i === main.length - 1 || wall.length < 3) return;
    const { length, point, band } = wall, n = Math.max(1, Math.round(length / 4.9));
    brickFace(bricks, point(0), point(length), low, brick[2]);
    band(0, length, low - 0.26, low + 0.28, 0.32, cornice, -0.33);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * length / n;
      windowBay(wall, x, 2.24, 1.25, 2.4, j);
      for (const y of [4.81, 8.32, 11.83]) windowBay(wall, x, 2.88, y, 2.48, j, 0, 3);
    }
  });
}
