import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';

const { awnings, exchangeStone, lintel, masonry, officeGlass, paint, precast, recess, roofs, silver, slate } = FRONTAGE;

// Museum Apartments. The long elevations alternate projecting pairs
// of flats with open loggias, all carried on the red parking piers.
function apartments(mass, glass, wall) {
  const { length: w, point, band } = wall;
  const bay = w / 9;
  const colours = [awnings[1], awnings[3], officeGlass[0]];
  for (let i = 0; i < 9; i++) {
    const a = i * bay, b = a + bay, x = (a + b) / 2;
    band(x - 0.29, x + 0.29, 0, 3.12, -0.21, paint[3], -0.88);
    if (i % 2 === 0) {
      band(a, b, 3.32, 13.82, 0, exchangeStone, -1.62);
      band(a, b, 13.82, 13.97, 0.08, silver, -1.65);
      for (let j = 0; j < 3; j++) {
        const y = 4.03 + 3.36 * j;
        for (const u of [x - 1.91, x + 1.91]) sash(glass, wall, u, 1.73, y, y + 1.79, i + j);
      }
      continue;
    }
    const back = face(mass, point(a, -1.51), point(b, -1.51));
    for (let j = 0; j < 3; j++) {
      const y = 3.32 + 3.36 * j;
      back.panel(0, bay, y, y + 3.33, precast, 0.02);
      back.panel(bay / 2 - 0.56, bay / 2 + 0.56, y, y + 3.33, colours[(i + j) % 3], 0.03);
      for (const l of [0.32, bay / 2 + 0.77]) {
        lights(glass, back, l, l + 2.75, y + 0.05, y + 2.43, 2, lintel, i + j);
      }
      if (j) band(a, b, y - 0.2, y, 0.08, paint[0], -1.55);
      band(a, b, y + 1, y + 1.075, 0.05, lintel, -0.05);
      for (let k = 1; k < 24; k++) {
        const u = a + k * bay / 24;
        wall.panel(u - 0.022, u + 0.022, y, y + 1, lintel, 0.01);
      }
    }
  }
}

export function museumApartments({ mass }, { ring }, glass) {
  const f = face(mass, ring[0], ring[1]);
  const { length: w, rect, band } = f;
  const d = Math.hypot(ring[2][0] - ring[1][0], ring[2][1] - ring[1][1]);
  band(0, w, 0, 3.12, -4.8, recess, 4.8 - d);
  band(0, w, 3.12, 3.32, 0, slate, -d);
  const court = rect(14, w - 14, -8.6, 8.6 - d);
  const wings = rect(0, w, -1.51, 1.51 - d);
  mass.block(wings, { base: 3.32, top: 13.48, tone: exchangeStone, roof: roofs[1], holes: [court.slice().reverse()], edges: false });
  around(mass, court, ({ band, length }) => band(0, length, 13.48, 13.85, 0.22, silver));
  around(mass, wings, ({ band, length }) => band(0, length, 13.48, 13.87, 0, exchangeStone, -0.29));
  around(mass, rect(0, w, 0, -d), (wall, i) => {
    if (i % 2 === 0) return apartments(mass, glass, wall);
    wall.band(3.22, d - 3.22, 0, 3.12, 0, paint[0], -3);
    lights(glass, wall, d / 2 - 2.6, d / 2 + 2.6, 0.09, 2.84, 5, slate);
    for (const x of [5.5, d - 5.5]) {
      for (let j = 0; j < 3; j++) sash(glass, wall, x, 1.67, j * 3.36 + 4, j * 3.36 + 5.85, j + i);
    }
  });
}

// Painted masonry and translucent block lights above the old dairy
// garage. Keep the splayed shop entrance inside the boulevard wall.
function clerestory({ panel }, a, b) {
  for (const y of [4.63, 5.29]) {
    panel(a, b, y, y + 0.47, officeGlass[0], 0.034, officeGlass[2]);
    panel(a, b, y + 0.21, y + 0.24, silver, 0.051);
    const n = Math.round((b - a) / 0.32);
    for (let j = 1; j < n; j++) {
      const x = a + j * (b - a) / n;
      panel(x - 0.012, x + 0.012, y, y + 0.47, silver, 0.054);
    }
  }
}

export function renova({ mass, brick }, { ring }, glass) {
  const front = face(mass, ring[2], ring[3]);
  const { point, length: w, band, rect } = front;
  const x = w / 2, wall = masonry[3];
  const outline = [ring[2], point(x - 2.6), point(x - 1.33, -1.61),
    point(x + 1.33, -1.61), point(x + 2.6), ring[3], ring[0], ring[1]];
  mass.block(outline, { top: 5.99, tone: wall, roof: roofs[1], edges: false });
  around(mass, outline, (f, i) => {
    const l = f.length;
    if (i >= 1 && i <= 3) {
      lights(glass, f, 0, l, i === 2 ? 0.08 : 0.57, 4.16, 2, slate, i);
      f.panel(0, l, 2.88, 2.99, slate, 0.09);
      return;
    }
    brickFace(brick, f.point(0), f.point(l), 5.99, wall);
    f.band(0, l, 0, 0.37, 0.07, precast);
    if (i < 5) return;
    f.band(0, l, 5.98, 6.26, 0.09, lintel, -0.38);
    const n = i === 6 ? 5 : 8;
    for (let j = 0; j < n; j++) {
      const a = j * l / n, b = a + l / n;
      f.band(a, a + 0.43, 0, 5.97, 0.16, wall);
      clerestory(f, a + 0.86, b - 0.41);
      if (j % 3 === 1) {
        f.panel(a + 0.84, b - 0.39, 0.02, 4.06, recess, 0.05);
        f.panel(a + 1, b - 0.55, 0.02, 3.92, paint[1], 0.07);
      }
    }
  });
  band(x - 2.6, x + 2.6, 4.16, 5.99, 0, wall, -1.63);
  brickFace(brick, point(x - 2.6), point(x + 2.6), 5.99, wall, 4.16);
  band(x - 2.89, x + 2.89, 2.92, 3.16, 0.58, lintel, -1.6);
  band(0, w, 5.99, 6.53, 0.04, wall, -0.45);
  band(-0.08, w + 0.08, 6.53, 6.71, 0.18, lintel, -0.56);
  for (let j = 0; j < 10; j++) clerestory(front, j * w / 10 + 0.36, (j + 1) * w / 10 - 0.36);
  for (const u of [x - 4, x + 4]) {
    front.panel(u - 0.69, u + 0.69, 0, 2.43, slate, 0.08);
    front.panel(u - 0.59, u + 0.59, 0, 2.32, paint[5], 0.1);
  }
  // Long raised daylight monitors set back behind the coping.
  for (const a of [5, w - 9]) {
    band(a, a + 4, 5.99, 6.77, -8, slate, -39);
    mass.loft(rect(a, a + 4, -8, -39), rect(a + 1.9, a + 2.1, -8, -39),
      6.77, 7.64, officeGlass[2], { cap: true });
  }
}
