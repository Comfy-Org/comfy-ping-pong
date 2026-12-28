import { roofSheets } from './parts.js';
import { monticelloWing } from './MonticelloWing.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { curtain } from './BoushGateway.js';

const { slate, lintel, cornice, precast, masonry, bronze, brick, roofs, shop, patina, officeGlass, paint, recess, silver, tires } = FRONTAGE;

// The stone store turns the corner in five bays on Granby and six on
// Freemason. The round columns stand inside the original building line.
const HEIGHT = 18.45;
const arcade = 5.16;

function displayBays(mass, glass, f, count, entrance) {
  const { point, band, length } = f;
  const pitch = (length - 0.96) / count;
  for (let j = 0; j <= count; j++) {
    const x = 0.48 + j * pitch;
    if (!j || j === count) {
      band(x - 0.48, x + 0.48, 0, arcade, 0, lintel, -0.97);
      band(x - 0.44, x + 0.44, 0.46, 4.87, 0.065, paint[0]);
    } else {
      const ring = radius => Array.from({ length: 16 }, (_, k) => {
        const a = k * Math.PI / 8;
        return point(x + radius * Math.cos(a), -0.34 - radius * Math.sin(a));
      });
      mass.loft(ring(0.34), ring(0.29), 0.43, 4.78, lintel);
      mass.loft(ring(0.29), ring(0.44), 4.78, 5.02, precast, { cap: true });
    }
    band(x - 0.48, x + 0.48, 0, 0.45, 0.085, cornice, -0.96);
    band(x - 0.49, x + 0.49, 5, arcade, 0.12, lintel, -1.04);
    if (j === count) break;
    const l = x + 0.32, r = x + pitch - 0.32;
    const door = j === entrance;
    const back = door ? 1.94 : 0.72;
    const wall = face(mass, point(l, -back), point(r, -back));
    const w = r - l;
    wall.band(0, w, 0, arcade, 0, recess, back - 2.2);
    lights(glass, wall, 0, w, door ? 0.03 : 0.49, 3.53, door ? 4 : 3, bronze, j);
    lights(glass, wall, 0, w, 3.61, 5.1, 4, bronze, j + 1);
    for (let k = 1; k < 5; k++) wall.panel(0, w, 3.61 + k * 0.29, 3.64 + k * 0.29, slate, 0.09);
    for (let k = 1; k < 12; k++) {
      const a = k * w / 12;
      wall.panel(a - 0.017, a + 0.017, 3.63, 5.1, bronze, 0.107);
    }
    wall.band(0, w, 3.48, 3.66, 0.28, bronze);
    if (!door) {
      wall.band(0, w, 0, 0.51, 0.55, paint[0]);
      wall.band(0, w, 0.51, 0.6, 0.6, cornice);
      continue;
    }
    for (const a of [l, r - 0.16]) band(a, a + 0.16, 0, arcade, -0.48, bronze, -2.21);
    for (const t of [w / 2 - 0.15, w / 2 + 0.15]) wall.band(t - 0.04, t + 0.04, 0.83, 1.69, 0.19, silver);
    band(l, r, 3.43, 3.68, 2.04, tires, -back);
    band(l, r, 3.68, 3.76, 2.11, bronze, -back);
    for (const a of [l + 0.34, r - 0.43]) {
      mass.loft(f.rect(a, a + 0.09, 1.88, 1.79), f.rect(a, a + 0.09, -0.1, -0.19),
        3.76, 5.22, slate);
    }
  }
}

// Build the limestone around the openings. The paired end windows
// sit in projecting, horizontally coursed bays above the corner piers.
function store(mass, bricks, glass, f, count, entrance) {
  displayBays(mass, glass, f, count, entrance);
  const { band, panel, point, length: w } = f;
  const pitch = w / count;
  for (let j = 0; j < count; j++) {
    const l = j * pitch, r = l + pitch, mid = (l + r) / 2;
    const end = !j || j === count - 1;
    const out = end ? 0.19 : 0;
    const stone = (a, b, y, h) => {
      band(a, b, y, h, out, lintel, -0.46);
      if (end) {
        for (let k = 1; k < 29; k++) {
          const line = arcade + k * 0.44;
          if (line > y && line < h - 0.03) panel(a, b, line, line + 0.03, cornice, out + 0.009);
        }
      } else if (b - a > 2.5) {
        brickFace(bricks, point(a), point(b), h, lintel, y, { scale: 4.6 });
      }
    };
    let base = arcade;
    for (const [level, [sill, head]] of [[6.18, 9.34], [10.78, 13.37], [14.5, 17.02]].entries()) {
      stone(l, r, base, sill);
      const panes = end ? 2 : 3, spacing = end ? 1.41 : 1.52;
      const span = panes * spacing, left = mid - span / 2;
      stone(l, left, sill, head);
      stone(left + span, r, sill, head);
      const frame = face(mass, point(left, -0.29), point(left + span, -0.29));
      lights(glass, frame, 0, span, sill, head, panes, bronze, j + level);
      const rail = sill + (level ? 1.27 : 2.28);
      frame.panel(0, span, rail, rail + 0.089, slate, 0.092);
      for (let k = 1; k < panes; k++) {
        const a = left + k * spacing, half = level ? 0.145 : 0.073;
        band(a - half, a + half, sill, head, level ? out : -0.06, level ? lintel : bronze, -0.32);
      }
      band(left - 0.1, left + span + 0.1, sill - 0.11, sill, out + 0.13, precast, -0.35);
      base = head;
    }
    stone(l, r, base, HEIGHT);
    if (end) {
      band(l, r, 9.91, 10.35, 0.48, precast, -0.08);
      band(l, r, 10.35, 10.51, 0.61, lintel, -0.08);
    }
  }
  // The folded dark cornice projects beyond the stone belt courses.
  for (const [y, h, d, tone] of [[arcade, 5.42, 0.33, cornice], [5.42, 5.83, 0.24, lintel],
    [5.83, 6.01, 0.54, lintel], [9.74, 9.94, 0.28, cornice], [9.94, 10.09, 0.41, lintel],
    [17.92, 18.15, 0.36, bronze], [18.15, 18.41, 0.59, slate], [18.41, 18.59, 0.81, tires],
    [18.59, 18.93, 1.03, slate], [18.93, 19.07, 1.14, tires]]) {
    band(-d, w + d, y, h, d, tone, -0.54);
  }
}

// The high brick return faces the parking court. Carry the corner
// pilaster around to a recessed loading bay beneath the upper floors.
function courtWall(mass, bricks, glass, wall) {
  const { length: w, band, point } = wall;
  const pitch = w / 4;
  brickFace(bricks, point(0), point(w), HEIGHT, masonry[0]);
  band(0, 0.96, 0, HEIGHT, 0.06, lintel);
  band(0, w, HEIGHT, HEIGHT + 0.55, 0.1, masonry[2], -0.42);
  band(0, w, HEIGHT + 0.55, HEIGHT + 0.72, 0.22, slate, -0.55);
  for (let i = 0; i < 4; i++) {
    const x = (i + 0.5) * pitch;
    if (i) band(x - pitch / 2 - 0.25, x - pitch / 2 + 0.25, 0, HEIGHT, 0.24, masonry[2]);
    for (const y of [6.14, 10.72, 14.48]) {
      lights(glass, wall, x - 1.67, x + 1.67, y, y + 2.48, 3, bronze, i);
      wall.panel(x - 1.67, x + 1.67, y + 1.56, y + 1.66, bronze, 0.11);
      band(x - 1.78, x + 1.78, y - 0.18, y, 0.25, precast);
      band(x - 1.78, x + 1.78, y + 2.48, y + 2.85, 0.14, masonry[2]);
    }
    if (i === 2) {
      band(x - 2.3, x + 2.3, 0, 4.21, 0.05, recess);
      for (let j = 0; j < 9; j++) {
        const y = 0.04 + j * 0.45;
        wall.panel(x - 2.1, x + 2.1, y, y + 0.41, slate, 0.083, j === 5 ? FRONTAGE.sky : FRONTAGE.windows[0]);
      }
      band(x - 2.45, x + 2.45, 4.21, 4.49, 1.76, slate);
    } else {
      lights(glass, wall, x - 1.53, x + 1.53, 1.71, 4.28, 3, bronze, i);
      band(x - 1.65, x + 1.65, 1.52, 1.71, 0.24, precast);
    }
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

export function assembly(mass, bricks, { ring }, glass, decks, limestone) {
  const south = face(mass, ring[1], ring[2]);
  const west = face(mass, ring[2], ring[3]);
  const split = 28.1, low = 15.48;
  const corner = 16.9, joint = south.point(corner);
  // Carry the high return past the grouped windows on Freemason.
  // Keep its party wall square all the way back to the service court.
  const yard = face(mass, ring[6], ring[5]);
  const backJoint = yard.point(ring[6][0] - joint[0]);
  monticelloWing(mass, bricks, glass, decks, [ring[0], ring[1], joint, backJoint, ...ring.slice(6)], limestone);

  // Split at the party wall all the way back to the jog in the yard.
  // Set the backing walls in from both streets, deeper under the arcade.
  const seam = south.point(split), rear = yard.point(ring[6][0] - seam[0]);
  const main = [south.point(corner, -0.66), south.point(split, -0.66), rear, backJoint];
  mass.block(main, { top: low, tone: recess, roof: roofs[0], edges: false });
  roofSheets(decks, main, low + 0.025, 0);
  const core = d => [south.point(split, -d), west.point(d, -d), west.point(west.length, -d),
    ring[4], ring[5], rear];
  mass.block(core(2.14), { top: arcade, tone: recess, edges: false });
  mass.block(core(0.41), { base: arcade, top: HEIGHT, tone: masonry[0], roof: roofs[2], soffit: true });
  store(mass, bricks, glass, west, 5, 2);
  store(mass, bricks, glass, face(mass, seam, ring[2]), 6, 4);
  const back = face(mass, ring[3], ring[4]);
  courtWall(mass, bricks, glass, back);
  // Close the reveal behind the arcade and face the higher party wall
  // with brick where it rises above the roof of the adjoining store.
  back.band(0, 2.16, 0, arcade, 0, masonry[0], -0.97);
  back.band(0, 0.43, arcade, HEIGHT, 0, masonry[0], -0.52);
  brickFace(bricks, rear, seam, HEIGHT, brick[2], low);
  brickFace(bricks, ring[4], ring[5], HEIGHT, masonry[0], 0, { scale: 1 });
  brickFace(bricks, ring[5], rear, HEIGHT, masonry[0]);
  const jog = face(mass, ring[4], ring[5]);
  jog.band(0, jog.length, HEIGHT, HEIGHT + 0.55, 0.1, masonry[2], -0.42);
  jog.band(-0.22, jog.length, HEIGHT + 0.55, HEIGHT + 0.72, 0.22, slate, -0.55);
  const step = face(mass, ring[5], rear);
  step.band(0, step.length, HEIGHT, HEIGHT + 0.4, 0.04, masonry[2], -0.46);
  step.band(0, step.length, HEIGHT + 0.4, HEIGHT + 0.55, 0.18, cornice, -0.51);
  for (let j = 0; j < 3; j++) {
    const x = (j + 0.5) * step.length / 3;
    for (const y of [1.35, 6.14, 10.72, 14.48]) windowBay(step, x, 2.89, y, 2.48, j, 0, 3);
  }
  terrace(mass, south);
  // Lower painted masonry between the two tall stone returns.
  const { band, point } = south;
  const pitch = (split - corner) / 2;
  const brickwork = (a, b, y, h) => {
    band(a, b, y, h, 0, paint[5], -0.7);
    brickFace(bricks, point(a), point(b), h, paint[5], y, { scale: 1, offset: a, rise: y });
  };
  for (let j = 0; j < 2; j++) {
    const a = corner + j * pitch, b = a + pitch;
    const bay = face(mass, point(a, -0.44), point(b, -0.44));
    lights(glass, bay, 0.35, pitch - 0.35, j ? 0.49 : 0.04, 3.95, 4, bronze, j);
    bay.band(0, pitch, 2.92, 3.08, 0.16, bronze);
    if (j) band(a + 0.38, b - 0.38, 0, 0.49, 0, cornice, -0.68);
    for (const [l, r] of [[a, a + 0.38], [b - 0.38, b]]) brickwork(l, r, 0, low);
    let base = 3.95;
    for (const sill of [4.81, 8.32, 11.83]) {
      brickwork(a + 0.38, b - 0.38, base, sill);
      lights(glass, bay, 0.35, pitch - 0.35, sill, sill + 2.58, 3, slate, j);
      bay.band(0.38, pitch - 0.38, sill + 1.76, sill + 1.86, 0.13, slate);
      band(a + 0.31, b - 0.31, sill - 0.14, sill, 0.14, lintel, -0.47);
      base = sill + 2.58;
    }
    brickwork(a + 0.38, b - 0.38, base, low);
  }
  band(corner, split, 4.1, 4.42, 0.29, lintel);
  band(corner, split, low - 0.26, low, 0.43, cornice);
  band(corner, split, low, 16.13, 0, paint[5], -0.72);
  band(corner, split, 16.13, 16.34, 0.31, slate, -0.79);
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
