import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';

const { masonry, bronze, precast, lintel, cornice, slate, roofs, recess } = FRONTAGE;
const terrace = 4.75, upper = 11.95;

// A low, open porte cochere. The edge of the mapped return fixes the
// depth of the entry. Leave the centre of the slab open to the sky.
function entrance(mass, glass, front, back) {
  const { rect, band } = front;
  const canopy = rect(0.44, 11.8, 0, -7.73);
  const light = rect(1.87, 10.37, -1.4, -6.4).reverse();
  mass.block(canopy, { holes: [light], base: 3.55, top: 5.38, tone: lintel, roof: roofs[2], soffit: true });
  around(mass, light, ({ length: w, band }) => {
    band(0, w, 3.59, 3.8, 0.16, precast);
    band(0, w, 5.29, 5.44, 0.09, lintel, -0.12);
  });
  for (let i = 1; i < 9; i++) {
    const x = 1.87 + i * 8.5 / 9;
    band(x - 0.055, x + 0.055, 3.95, 4.17, -1.4, lintel, -6.4);
  }
  around(mass, canopy, ({ length: w, band }, i) => {
    if (i === 2) return;
    band(0, w, 3.61, 3.73, 0.07, cornice);
    band(0, w, 4.4, 4.46, 0.065, precast);
    band(-0.12, w + 0.12, 5.01, 5.22, 0.13, precast);
    band(-0.23, w + 0.23, 5.22, 5.46, 0.23, lintel, -0.21);
  });
  for (const x of [1.17, 11.05]) {
    band(x - 0.38, x + 0.38, 0, 3.55, -0.36, lintel, -1.12);
    band(x - 0.46, x + 0.46, 0, 0.82, -0.28, precast, -1.2);
    band(x - 0.5, x + 0.5, 0.82, 0.91, -0.24, lintel, -1.24);
    band(x - 0.43, x + 0.43, 3.38, 3.55, -0.31, precast, -1.17);
  }
  const w = back.length;
  back.band(0, w, 0, 3.55, 0.04, precast);
  back.band(5.6, w, 0, 0.63, 0.14, cornice);
  back.band(5.6, w, 0.63, 0.73, 0.17, lintel);
  lights(glass, back, 0.42, 5.5, 0, 2.54, 4, bronze);
  lights(glass, back, 0.42, 5.5, 2.54, 3.38, 4, bronze);
  lights(glass, back, 6.48, 8.22, 1.12, 2.94, 2, bronze);
}

// Ground-floor triplets and shorter pairs upstairs share the brick
// pier spacing. Project only the upper piers out over the Duke walk.
function elevation(bricks, glass, wall, base, top, court = false) {
  const { length: w, point, band } = wall;
  const foot = base === 0;
  const tone = masonry[0];
  brickFace(bricks, point(0), point(w), top, tone, base, { rise: base, offset: 0 });
  const projection = foot ? 0.14 : 0.34;
  const bays = Math.round(w / (court ? 4.15 : 5.05));
  if (foot) {
    band(0, w, 0, 0.54, 0.084, cornice);
    band(0, w, 0.54, 0.65, 0.12, precast);
  }
  if (w > 3.4) {
    const pitch = w / bays;
    for (let i = 0; i < bays; i++) {
      const x = pitch * i;
      const inset = pitch * (foot ? 0.18 : 0.22);
      const l = x + inset, r = x + pitch - inset;
      if (i && !court) {
        band(x - 0.36, x + 0.36, base + (foot ? 0.65 : 0), top - 0.48, projection, tone);
        brickFace(bricks, point(x - 0.36, projection), point(x + 0.36, projection),
          top - 0.48, tone, base + (foot ? 0.65 : 0), { offset: x - 0.36, rise: foot ? 0.65 : base });
      }
      for (let j = 0; j < (foot ? 1 : 2); j++) {
        const sill = base + (foot ? 0.77 : 0.67 + j * 3.33);
        const head = sill + (foot ? 2.8 : 2.13);
        const panes = foot ? 3 : 2;
        lights(glass, wall, l, r, sill, head - 0.6, panes, lintel, i + j);
        lights(glass, wall, l, r, head - 0.6, head, panes, lintel, i + j);
        band(l - 0.12, r + 0.12, sill - 0.12, sill, 0.17, precast);
        band(l - 0.14, r + 0.14, head, head + 0.19, 0.13, foot ? lintel : cornice);
      }
    }
  }
  band(0, w, top - 0.48, top - 0.39, projection + 0.02, recess);
  band(0, w, top - 0.39, top - 0.14, projection + 0.04, precast);
  band(-0.05, w + 0.05, top - 0.14, top + 0.09, projection + 0.1, lintel, -0.22);
}

export function brambletonCourt(mass, bricks, { ring, holes }, glass, decks) {
  const front = face(mass, ring[1], ring[2]);
  const { point, rect } = front;
  const low = [ring[0], point(11.8, -7.73), point(11.8), ...ring.slice(2)];
  const high = [point(0.39, -18), point(22, -18), point(22, -1.9),
    point(52.6, -1.9), point(53.72, -3), ...ring.slice(4)];
  for (const [loop, base, top] of [[low, 0, terrace], [high, terrace, upper]]) {
    mass.block(loop, { base, top, holes, tone: masonry[0], roof: roofs[1], edges: false });
    around(mass, loop, (wall, i) => {
      if (loop === low && i === 0) entrance(mass, glass, front, wall);
      else if (loop === low && i === 1) brickFace(bricks, low[1], low[2], terrace, masonry[0]);
      else elevation(bricks, glass, wall, base, top);
    });
    around(mass, holes[0], wall => elevation(bricks, glass, wall, base, top, true));
  }

  // Split the membrane at the two short sides of the surveyed light court.
  const [a, b, c, d] = holes[0];
  roofSheets(decks, [high[0], high[1], high[2], high[3], c, d, a, ring[5], ...ring.slice(6)], upper + 0.015, 0);
  roofSheets(decks, [high[3], high[4], high[5], ring[5], a, b, c], upper + 0.015, 1);
  roofSheets(decks, rect(11.8, 52.58, 0, -1.9), terrace + 0.015, 0);
  roofSheets(decks, rect(11.8, 22, -1.9, -7.73), terrace + 0.015, 0);
  roofSheets(decks, rect(0.4, 22, -7.73, -18), terrace + 0.015, 0);
  plantScreen(mass, decks, rect(12, 26, -28, -35), upper, 1.55);
  const head = rect(41.6, 49.2, -10, -17.4);
  mass.block(head, { base: upper, top: upper + 2.56, tone: masonry[0], roof: slate });
  around(mass, head, ({ point, band, length: w }) => {
    brickFace(bricks, point(0), point(w), upper + 2.56, masonry[0], upper);
    band(-0.16, w + 0.16, upper + 2.32, upper + 2.62, 0.16, precast, -0.24);
  });
}
