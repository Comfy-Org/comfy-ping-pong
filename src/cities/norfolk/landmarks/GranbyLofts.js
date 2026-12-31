import * as THREE from 'three';
import { roofSheets } from './parts.js';
import { display } from './GranbyRow.js';
import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';

const { lintel, cornice, precast, slate, masonry, bronze, roofs, silver, recess, tires } = FRONTAGE;

// Set out the angled cases and the flush paving from the same jambs.
// The two doors sit behind the display line, below a continuous transom.
export function loftEntry({ point, length }, j) {
  const mid = length * (j + 0.5) / 2;
  return [point(mid - 1.46, -0.13), point(mid - 0.98, -1.52),
    point(mid + 0.98, -1.52), point(mid + 1.46, -0.13)];
}

function loftShop({ mass, brick }, glass, front, j, sill) {
  const { length, point, band } = front;
  const l = j * length / 2, r = l + length / 2;
  const [a, b, c, d] = loftEntry(front, j);
  for (const [x, y] of [[l, l + 0.43], [r - 0.43, r]]) {
    band(x, y, 0, sill, 0.052, masonry[1], -1.52);
    brickFace(brick, point(x, 0.052), point(y, 0.052), sill, FRONTAGE.brick[1], 0, { offset: x });
  }
  const left = point(l + 0.43, -0.13), right = point(r - 0.43, -0.13);
  for (const [start, end] of [[left, a], [a, b], [c, d], [d, right]]) {
    const frame = face(mass, start, end);
    frame.band(0, frame.length, 0, 0.48, 0.09, tires, -0.1);
    frame.band(0, frame.length, 0.48, 0.54, 0.117, silver, -0.1);
    lights(glass, frame, 0, frame.length, 0.54, 2.81, 1, silver, j);
  }
  const door = face(mass, b, c);
  lights(glass, door, 0, door.length, 0.04, 2.81, 2, tires, j);
  for (const x of [0, door.length / 2, door.length]) {
    door.band(x - 0.05, x + 0.05, 0.18, 2.81, 0.111, silver);
  }
  for (const side of [-1, 1]) {
    const x = door.length / 2 + 0.19 * side;
    door.band(x - 0.026, x + 0.026, 0.84, 1.45, 0.185, silver, 0.068);
  }
  door.band(0, door.length, 0, 0.18, 0.104, slate);
  door.band(0, door.length, 2.28, 2.36, 0.104, silver);
  band(l + 0.43, r - 0.43, 2.81, 3.15, 0.067, tires, -1.52);
  const transom = face(mass, left, right);
  lights(glass, transom, 0, transom.length, 3.15, 4.18, 4, tires, j);
  band(l + 0.43, r - 0.43, 4.18, sill, 0.055, masonry[1], -1.52);
  brickFace(brick, point(l + 0.43, 0.055), point(r - 0.43, 0.055), sill,
    FRONTAGE.brick[1], 4.18, { offset: l + 0.43, rise: 4.18 });
}

// Vary the wash through the running bond without reproducing painted
// signs. Local +X on the brick plane points back towards Granby.
function washedBrick(brick, { length, point }, top, tone, finish) {
  const skin = new THREE.PlaneGeometry(length, top, 32, 16);
  const { uv } = skin.attributes, colors = [];
  const clay = new THREE.Color(tone), lime = new THREE.Color(finish);
  for (let i = 0; i < uv.count; i++) {
    const t = (1 - uv.getX(i)) * length, y = uv.getY(i) * top;
    const wash = 0.12 + 0.39 * Math.exp(-t / 6) + 0.11 * Math.cos(y * 0.8 + t * 0.3)
      + 0.075 * Math.sin(t * 1.9 - y * 3.7);
    const color = clay.clone().lerp(lime, Math.max(0, wash));
    colors.push(color.r, color.g, color.b);
    uv.setXY(i, (length - t) / 1.76, y / 0.88);
  }
  skin.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const [x, z] = point(length / 2, 0.029), [u, v] = point(0, 0.029);
  brick.add(skin, x, top / 2, z, Math.atan2(z - v, u - x));
}

// The exposed north wall has pale brick at Granby and a broad
// repaired area at the rear (Norfolk ARB 26-00392).
function partyWall({ brick, formwork }, wall, top) {
  const { length, point, band } = wall;
  washedBrick(brick, wall, top, masonry[0], lintel);
  band(0, length, 0, 0.32, 0.07, masonry[2], -0.13);
  const joint = length - 14.4;
  band(joint, length, 0.32, 9.12, 0.1, masonry[4]);
  brickFace(formwork, point(joint, 0.1), point(length, 0.1), 9.12, masonry[4], 0.32, { scale: 1.3 });
  band(joint, length, 9.12, 9.22, 0.14, precast);
  band(0, length, top, top + 0.38, 0.04, roofs[0], -0.39);
  band(0, length, top + 0.38, top + 0.51, 0.11, cornice, -0.45);
}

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
    course(a, b, sill, top, 0.09, false);
    if (!hofflin) {
      const centre = (a + b) / 2, half = (b - a) * 0.29;
      band(centre - half, centre + half, sill, top - 0.54, 0.15, lintel, 0.09);
      band(a, b, top - 0.54, top - 0.36, 0.22, cornice);
    }
    if (j === bays) continue;
    const l = b, r = (j + 1) * pitch - pier;
    const cols = hofflin ? 4 : 3;
    let low = sill;
    for (let floor = 0; floor < 2; floor++) {
      const y = sill + (hofflin ? 0.72 : 0.59) + 3.57 * floor;
      const head = y + (hofflin ? 2.54 : 2.68);
      course(l, r, low, y, 0, false);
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
    course(l, r, low, top, 0, false);
    if (!hofflin) {
      course(l + 0.38, r - 0.38, low + 0.16, top - 0.16, 0.065, true);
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
  const { mass, brick } = granby;
  const hofflin = id === 407403143;
  const i = hofflin ? 0 : 1;
  const front = face(mass, ring[i], ring[i + 1]);
  const { length: w, point, band, rect } = front;
  const tone = hofflin ? FRONTAGE.brick[1] : masonry[1];
  const sill = hofflin ? 4.87 : 4.51, top = hofflin ? 13.26 : 12.78;
  const inset = hofflin ? 0.52 : 0.41;
  const shell = d => {
    const outline = ring.slice();
    outline[i] = point(0, -d);
    outline[i + 1] = point(w, -d);
    return outline;
  };
  mass.block(shell(hofflin ? 1.52 : 1.14), { top: sill, tone, roof: recess });
  mass.block(shell(inset), { base: sill, top, tone, roof: roofs[2], soffit: true });
  const bays = hofflin ? 2 : 4, pitch = w / bays;
  upperBays(granby, glass, front, sill, top, bays, tone, inset);
  for (let j = 0; j < bays; j++) {
    if (hofflin) {
      loftShop(granby, glass, front, j, sill);
      continue;
    }
    const l = j * pitch, r = l + pitch;
    const arch = j === 2;
    const finish = j === 3 ? slate : arch ? tires : cornice;
    band(l, l + 0.53, 0, sill, 0.06, finish, -1.14);
    band(r - 0.53, r, 0, sill, 0.06, finish, -1.14);
    band(l + 0.53, r - 0.53, arch ? 4.19 : 3.69, sill, 0.06, finish, -1.14);
    const shop = face(mass, point(l + 0.53, -1.14), point(r - 0.53, -1.14));
    if (arch) {
      // Steel transoms and fully glazed leaves below the arch.
      const mid = shop.length / 2;
      lights(glass, shop, 0, shop.length, 0.05, 4.19, 4, tires, j);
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
    } else if (j < 2) {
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
    const shopDepth = hofflin ? 1.52 : 1.14;
    if (hofflin && north) {
      partyWall(granby, wall, top);
      continue;
    }
    if (north) {
      // The tall party wall backs the low Charlotte roof. Only the
      // Granby end carries the pale stone crown around the corner.
      washedBrick(brick, wall, top, roofs[1], masonry[4]);
      band(0, length, 0, 0.54, 0.06, masonry[2]);
      for (const [l, r, rise] of [[0, 3.65, 0.69], [3.65, 21.46, 0.27], [21.46, length, 0.59]]) {
        band(l, r, top, top + rise, 0.03, roofs[1], -0.39);
        band(l, r, top + rise, top + rise + 0.14, 0.13, l ? slate : cornice, -0.46);
      }
      for (const middle of [7.9, 15.3, 22.7]) {
        band(middle - 1.14, middle + 1.14, 6.7, 6.84, 0.18, precast);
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
    // Deep reveals on the two exposed elevations. Keep the base on
    // the lot line and return the brickwork to the recessed steel sash.
    const b = rear ? length : length - shopDepth;
    const clay = hofflin ? masonry[0] : masonry[4];
    brickFace(brick, point(0), point(b), sill, clay);
    if (!rear) brickFace(brick, point(b), point(length), sill, tone, 0, { offset: b });
    band(0, b, 0, 0.54, 0.09, masonry[2]);
    const skin = (l, r, low, high) => {
      band(l, r, low, high, 0.26, clay);
      brickFace(brick, point(l, 0.26), point(r, 0.26), high, clay, low, { offset: l, rise: low });
    };
    const count = Math.round(b / 5.1), step = b / count;
    const half = rear ? 1.08 : 1.29;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * step, l = x - half, r = x + half;
      skin(j ? x - step + half : 0, l, sill, top);
      if (j === count - 1) skin(r, length, sill, top);
      let bottom = sill;
      for (const y of [sill + 0.78, sill + 4.36]) {
        skin(l, r, bottom, y - 0.14);
        band(l - 0.1, r + 0.1, y - 0.14, y, 0.39, precast);
        lights(glass, wall, l, r, y, y + 2.46, 2, slate, j);
        band(x - 0.054, x + 0.054, y, y + 2.46, 0.15, slate);
        panel(l, r, y + 1.47, y + 1.55, slate, 0.092);
        band(l, r, y + 2.46, y + 2.64, 0.28, masonry[2]);
        bottom = y + 2.64;
      }
      skin(l, r, bottom, top);
      if (rear || j === 0) {
        panel(x - 1.53, x + 1.53, 0.03, 3.37, recess, 0.06);
        panel(x - 1.39, x + 1.39, 0.04, 3.23, slate, 0.083, silver);
        band(x - 1.67, x + 1.67, 3.36, 3.54, 0.51, cornice);
      } else lights(glass, wall, x - 1.13, x + 1.13, 1.83, 3.54, 3, bronze, j);
    }
    // Step up around the headhouse and again at the Granby cornice.
    const stops = rear ? [[0, length, 0.31]] :
      [[0, 6.08, 0.59], [6.08, length - 3.65, 0.31], [length - 3.65, length, 0.62]];
    for (const [l, r, rise] of stops) {
      skin(l, r, top, top + rise);
      band(l, r, top, top + rise, 0, clay, -0.29);
      band(l, r, top + rise, top + rise + 0.12, 0.35, cornice, -0.38);
    }
  }

  // The pale northern roof is split along the party walls. A single
  // raised stair tower meets the exposed brick return at Hofflin.
  if (hofflin) {
    roofSheets(decks, ring, top + 0.025, i);
    // The street cornice is uninterrupted. Set the stair overrun
    // against the rear of the blind wall, below a folded metal cap.
    const left = w - 4.84, right = w - 0.35;
    const tower = rect(left, right, -22.8, -28.68);
    mass.block(tower, { base: top, top: top + 2.22, tone, roof: roofs[1] });
    tower.forEach((a, j) => brickFace(brick, a, tower[(j + 1) % 4], top + 2.22, masonry[4], top));
    band(left - 0.16, right + 0.16, top + 2.22, top + 2.39, -22.64, cornice, -28.84);
    mass.loft(rect(left - 0.11, right + 0.11, -22.69, -28.79),
      rect(left + 0.62, right - 0.62, -24.1, -27.38), top + 2.39, top + 2.72, slate, { cap: true });
    band(right - 0.73, right, top, top + 1.13, -17.2, masonry[2], -18.4);
    band(right - 0.82, right + 0.09, top + 1.13, top + 1.26, -17.11, precast, -18.49);
  } else {
    for (const [a, b, light] of [[0, 2, 0.91], [2, 3, 1.34], [3, 4, 0.79]]) {
      roofSheets(decks, rect(a * pitch, b * pitch, -0.24, -30.28), top + 0.025, 0, light);
    }
    for (const x of [pitch * 2, pitch * 3]) {
      band(x - 0.16, x + 0.16, top, top + 0.39, -0.42, tone, -30.14);
      band(x - 0.22, x + 0.22, top + 0.39, top + 0.48, -0.42, lintel, -30.14);
    }
    // Set the roof plant into the narrow middle lot. Step the screen
    // back behind the intake and return the flashing to the rear wall.
    const left = 2 * pitch + 0.4, right = 3 * pitch - 0.4;
    const screen = rect(left, right, -25.31, -29.92);
    mass.block(screen, { base: top, top: top + 1.73, tone, roof: roofs[1] });
    screen.forEach((a, j) => brickFace(brick, a, screen[(j + 1) % 4], top + 1.73, tone, top));
    band(left - 0.13, right + 0.13, top + 1.73, top + 1.88, -25.18, cornice, -30.05);
    band(left + 0.47, right - 0.47, top, top + 1.14, -23.98, slate, -25.32);
    for (let k = 0; k < 6; k++) {
      const y = top + 0.18 + k * 0.15;
      band(left + 0.54, right - 0.54, y, y + 0.064, -23.89, silver, -23.98);
    }
  }
  for (const [x, d] of hofflin ? [[2, -12], [5.7, -12], [2, -21]] : [[3, -8], [7, -19], [19, -12]]) {
    band(x, x + 3.4, top, top + 0.17, d, slate, d - 3.13);
    band(x + 0.18, x + 3.22, top + 0.17, top + 0.91, d - 0.19, roofs[1], d - 2.99);
    for (let k = 0; k < 4; k++) {
      const y = top + 0.23 + k * 0.16;
      band(x + 0.2, x + 3.2, y, y + 0.073, d - 0.11, silver, d - 0.19);
    }
    band(x + 0.09, x + 3.31, top + 0.91, top + 1.02, d - 0.1, roofs[2], d - 3.07);
  }
}
