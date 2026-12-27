import { roofSheets } from './parts.js';
import { display } from './GranbyRow.js';
import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';

const { lintel, cornice, precast, slate, masonry, bronze, roofs, silver, recess, tires } = FRONTAGE;

// The brick piers and stone spandrels stand on the original street
// line. Carry them back to the steel window wall on both upper floors.
function upperBays({ mass, brick, formwork }, glass, f, sill, top, bays, tone, inset) {
  const { length: w, band, point } = f;
  const hofflin = bays === 2, pitch = w / bays;
  const frame = hofflin ? tires : slate;
  const pier = hofflin ? 0.48 : 0.57;
  const course = (a, b, low, high, out, stone) => {
    band(a, b, low, high, out, stone ? precast : tone, -inset);
    brickFace(stone ? formwork : brick, point(a, out), point(b, out), high,
      stone ? lintel : tone, low, { scale: stone ? 1.45 : 1 });
  };
  for (let j = 0; j <= bays; j++) {
    const a = Math.max(0, pitch * j - pier), b = Math.min(w, pitch * j + pier);
    course(a, b, sill, top, 0.09, !hofflin);
    if (!hofflin) {
      band(a + 0.08, b - 0.08, sill, top - 0.54, 0.15, lintel, 0.09);
      band(a, b, top - 0.54, top - 0.36, 0.22, cornice);
    }
    if (j === bays) continue;
    const l = b, r = (j + 1) * pitch - pier;
    const cols = hofflin ? 4 : 3;
    let low = sill;
    for (let floor = 0; floor < 2; floor++) {
      const y = sill + (hofflin ? 0.72 : 0.59) + 3.57 * floor;
      const head = y + (hofflin ? 2.54 : 2.68);
      course(l, r, low, y, 0, hofflin);
      band(l - 0.05, r + 0.05, y - 0.16, y, 0.24, lintel, -inset);
      const window = face(mass, point(l, -inset), point(r, -inset));
      lights(glass, window, 0, r - l, y, head, cols, frame, floor + j);
      band(l, r, head - 0.77, head - 0.67, 0.18 - inset, frame, -inset);
      for (let k = 0; k <= cols; k++) {
        const x = l + k * (r - l) / cols;
        band(x - 0.064, x + 0.064, y, head, 0.21 - inset, frame, -inset);
      }
      band(l, r, head, head + 0.16, 0.11, hofflin ? precast : lintel, -inset);
      low = head + 0.16;
    }
    course(l, r, low, top, 0, hofflin);
    if (!hofflin) {
      // A band of pale recessed panels runs under the cornice.
      for (let k = 0; k < 7; k++) {
        const x = l + (k + 0.5) * (r - l) / 7;
        band(x - 0.22, x + 0.22, low + 0.07, top - 0.12, 0.061, lintel);
      }
    }
  }
  band(0, w, sill - 0.11, sill + 0.09, 0.26, lintel, -inset);
  band(0, w, top, top + 0.42, 0.13, hofflin ? lintel : precast, -inset);
  band(-0.14, w + 0.14, top + 0.42, top + 0.59, 0.43, hofflin ? silver : lintel, -inset);
  band(-0.18, w + 0.18, top + 0.59, top + 0.72, 0.51, hofflin ? slate : cornice, -inset);
}

// The two surviving east-side blocks between the open courts. Move
// the glazing inwards independently of the mapped collision footprint.
export function granbyLofts(granby, { id, ring }, glass, decks) {
  const { mass, brick, formwork } = granby;
  const hofflin = id === 407403143;
  const i = hofflin ? 0 : 1;
  const front = face(mass, ring[i], ring[i + 1]);
  const { length: w, point, band, rect } = front;
  const tone = hofflin ? masonry[0] : masonry[4];
  const sill = hofflin ? 4.87 : 4.51, top = hofflin ? 13.26 : 12.78;
  const inset = hofflin ? 0.52 : 0.41;
  const shell = d => {
    const outline = ring.slice();
    outline[i] = point(0, -d);
    outline[i + 1] = point(w, -d);
    return outline;
  };
  mass.block(shell(1.14), { top: sill, tone, roof: recess });
  mass.block(shell(inset), { base: sill, top, tone, roof: roofs[2], soffit: true });
  const bays = hofflin ? 2 : 4, pitch = w / bays;
  upperBays(granby, glass, front, sill, top, bays, tone, inset);
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch;
    const arch = !hofflin && j === 2;
    const finish = hofflin ? masonry[0] : j === 3 ? slate : arch ? tires : cornice;
    band(l, l + 0.53, 0, sill, 0.06, finish, -1.14);
    band(r - 0.53, r, 0, sill, 0.06, finish, -1.14);
    band(l + 0.53, r - 0.53, arch ? 4.19 : 3.69, sill, 0.06, finish, -1.14);
    const shop = face(mass, point(l + 0.53, -1.14), point(r - 0.53, -1.14));
    if (hofflin || arch) {
      // Steel transoms and fully glazed leaves below the arch and
      // along the two plate-glass fronts under the brick lofts.
      const mid = shop.length / 2;
      lights(glass, shop, 0, shop.length, 0.05, arch ? 4.19 : 3.69, 4, tires, j);
      shop.band(0, shop.length, 2.67, 2.81, 0.15, tires);
      for (const side of [-1, 1]) {
        const jamb = mid + side * shop.length / 4;
        shop.band(jamb - 0.06, jamb + 0.06, 0, 2.71, 0.16, tires);
        shop.band(Math.min(jamb, mid + side * mid), Math.max(jamb, mid + side * mid), 0, 0.34, 0.16, slate);
        const pull = mid + side * 0.16;
        shop.band(pull - 0.03, pull + 0.03, 0.88, 1.62, 0.2, silver, 0.07);
      }
    } else {
      display(granby.glass, shop, shop.length / 2, shop.length, true);
    }
    if (arch) {
      // One arched opening between the two square shop portals.
      const mid = (l + r) / 2;
      shop.band(0, shop.length, 3.41, 3.54, 0.12, bronze);
      for (const side of [-1, 1]) {
        const course = t => {
          const inner = mid + side * 1.92 * Math.cos(t), outer = mid + side * (pitch / 2 - 0.51);
          return rect(Math.min(inner, outer), Math.max(inner, outer), 0.074, -1.14);
        };
        const y = t => 2.55 + 1.64 * Math.sin(t);
        band(mid + side * 2.19 - 0.27, mid + side * 2.19 + 0.27, 0, 2.55, 0.074, finish, -1.14);
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 24, b = (k + 1) * Math.PI / 24;
          mass.loft(course(a), course(b), y(a), y(b), finish);
        }
      }
    } else if (!hofflin && j < 2) {
      // Both southern bays open under one deep, folded metal hood.
      if (j === 0) {
        const end = 2 * pitch;
        band(0, end, 3.15, 3.33, 1.64, FRONTAGE.theatreBlock, -1.14);
        mass.loft(rect(0, end, 1.58, -0.08), rect(0, end, 0.18, -0.08),
          3.33, 3.91, slate, { cap: true, soffit: true });
      }
    } else {
      band(l + 0.38, r - 0.38, 3.62, 3.78, 0.68, slate, -1.14);
    }
  }

  for (const side of [1, 2, 3]) {
    const k = (i + side) % ring.length;
    const wall = face(mass, ring[k], ring[(k + 1) % ring.length]);
    const { length, point, band, panel } = wall;
    const rear = side === 2, north = side === 1;
    const a = north ? 1.15 : 0, b = side === 3 ? length - 1.15 : length;
    if (!hofflin && north) {
      // The tall party wall backs the low Charlotte roof. Only the
      // Granby end carries the pale stone crown around the corner.
      band(a, b, 0, 0.54, 0.06, masonry[2]);
      brickFace(brick, point(a), point(b), top, roofs[1], 0.54, { offset: a, rise: 0.54 });
      brickFace(brick, point(0), point(a), top, roofs[1], sill, { rise: sill });
      for (const [l, r, rise] of [[0, 3.65, 0.69], [3.65, b, 0.27]]) {
        band(l, r, top, top + rise, 0.03, roofs[1], -0.39);
        band(l, r, top + rise, top + rise + 0.14, 0.13, l ? slate : cornice, -0.46);
      }
      for (const middle of [7.9, 15.3, 22.7]) {
        for (const x of [middle - 0.58, middle + 0.58]) {
          panel(x - 0.38, x + 0.38, 6.84, 7.65, recess, 0.04);
          for (let j = 0; j < 5; j++) {
            const y = 6.91 + 0.14 * j;
            panel(x - 0.34, x + 0.34, y, y + 0.062, slate, 0.064);
          }
          band(x - 0.43, x + 0.43, 7.65, 7.76, 0.29, slate);
        }
      }
      continue;
    }
    brickFace(brick, point(a), point(b), top, tone);
    // The upper brick shell returns across the full shop recess.
    if (!rear) {
      const left = north ? 0 : b;
      brickFace(brick, point(left), point(left + 1.15), top, tone, sill, { scale: 1 });
    }
    band(a, b, 0, 0.54, 0.09, masonry[2]);
    band(0, length, top, top + 0.36, 0.03, tone, -0.39);
    band(0, length, top + 0.36, top + 0.49, 0.14, cornice, -0.46);
    if (hofflin && north) {
      // Former party wall facing the open court. A remnant of grey
      // render covers part of the red brick beneath the chimney.
      band(1.17, 16.32, 0.54, 9.31, 0.086, silver);
      brickFace(formwork, point(1.17, 0.086), point(16.32, 0.086), 9.31, silver, 0.54, { scale: 1.3 });
      band(14.2, 15.06, top, top + 1.1, -0.19, masonry[0], -1.19);
      band(14.08, 15.18, top + 1.1, top + 1.24, -0.07, precast, -1.31);
      continue;
    }
    // The secondary elevations face parking and Webster. Keep the
    // masonry above the service doors and pair the residential windows.
    const count = Math.round((b - a) / 5.1), step = (b - a) / count;
    for (let j = 0; j < count; j++) {
      const x = a + (j + 0.5) * step;
      for (const y of [sill + 0.78, sill + 4.36]) {
        lights(glass, wall, x - 1.25, x + 1.25, y, y + 2.46, 2, slate, j);
        panel(x - 1.25, x + 1.25, y + 1.47, y + 1.55, slate, 0.092);
        band(x - 1.34, x + 1.34, y - 0.13, y, 0.19, precast);
      }
      if (rear || j === (north ? count - 1 : 0)) {
        panel(x - 1.53, x + 1.53, 0.03, 3.37, recess, 0.06);
        panel(x - 1.39, x + 1.39, 0.04, 3.23, slate, 0.083, silver);
        band(x - 1.67, x + 1.67, 3.36, 3.54, 0.51, cornice);
      } else lights(glass, wall, x - 1.13, x + 1.13, 1.83, 3.54, 3, bronze, j);
    }
  }

  // The pale northern roof is split along the party walls. A single
  // raised stair tower meets the exposed brick return at Hofflin.
  if (hofflin) {
    roofSheets(decks, ring, top + 0.025, i);
    const left = w - 4.48;
    const tower = rect(left, w, 0, -5.3);
    mass.block(tower, { base: top, top: top + 2.74, tone, roof: roofs[1] });
    tower.forEach((a, j) => brickFace(brick, a, tower[(j + 1) % 4], top + 2.74, tone, top));
    band(left - 0.17, w + 0.17, top + 2.74, top + 2.93, 0.18, cornice, -5.48);
    for (const x of [left, w - 0.08]) {
      band(x, x + 0.08, top + 3.88, top + 3.96, -0.44, slate, -5);
      band(x, x + 0.08, top + 2.93, top + 3.88, -2.68, slate, -2.76);
    }
    for (const d of [-0.35, -5]) {
      band(left, w, top + 3.88, top + 3.96, d, slate, d - 0.09);
      for (let j = 0; j <= 4; j++) {
        const x = left + 0.04 + (w - left - 0.08) * j / 4;
        band(x - 0.04, x + 0.04, top + 2.93, top + 3.88, d, slate, d - 0.09);
      }
    }
  } else {
    for (const [a, b, light] of [[0, 2, 0.91], [2, 3, 1.34], [3, 4, 0.79]]) {
      roofSheets(decks, rect(a * pitch, b * pitch, -0.24, -30.28), top + 0.025, 0, light);
    }
    for (const x of [pitch * 2, pitch * 3]) {
      band(x - 0.16, x + 0.16, top, top + 0.39, -0.42, tone, -30.14);
      band(x - 0.22, x + 0.22, top + 0.39, top + 0.48, -0.42, lintel, -30.14);
    }
    band(2 * pitch + 0.4, 3 * pitch - 0.4, top, top + 1.47, -24, precast, -29.92);
    band(2 * pitch + 0.26, 3 * pitch - 0.26, top + 1.47, top + 1.64, -23.86, silver, -30.06);
  }
  for (const [x, d] of hofflin ? [[2, -7], [6, -14], [2, -21]] : [[3, -8], [7, -19], [19, -12]]) {
    band(x, x + 3.4, top, top + 0.17, d, slate, d - 3.13);
    band(x + 0.18, x + 3.22, top + 0.17, top + 1.04, d - 0.14, silver, d - 2.99);
    band(x + 0.39, x + 3, top + 1.04, top + 1.12, d - 0.37, roofs[1], d - 2.76);
  }
}
