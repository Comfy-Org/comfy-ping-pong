import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { masonry, precast, lintel, cornice, bronze, slate, silver, officeGlass, recess, sky, roofs, patina } = FRONTAGE;

// Group the lights behind continuous mullions, with blue spandrels
// between floors. Only the upper frame projects over the pavement.
export function curtain({ band, panel }, l, r, base, top, cols, rows, depth) {
  const pitch = (r - l) / cols, rise = (top - base) / rows;
  band(l, r, base, top, depth, slate);
  for (let i = 0; i < cols; i++) {
    const a = l + i * pitch;
    for (let j = 0; j < rows; j++) {
      const y = base + rise * j;
      panel(a + 0.045, a + pitch - 0.045, y + 0.09, y + rise - 0.12,
        officeGlass[(i + j) % 3], depth + 0.026, sky);
    }
    band(a, a + 0.072, base, top, depth + 0.061, bronze, depth);
  }
}

// The hotel extends beyond the western border. Keep its mapped mass
// and work only on the Boush end and the in-bounds lengths of the two
// long walls. The upper glass band runs behind the wide eaves.
export function residenceInn(mass, bricks, { ring, top }) {
  const front = face(mass, ring[0], ring[1]);
  for (const f of [face(mass, front.point(4.6), ring[1]), face(mass, ring[8], ring[9])]) {
    const { length: w, band, point } = f;
    brickFace(bricks, point(0), point(w), top - 7.16, masonry[1]);
    const pitch = w / 6;
    for (let j = 0; j < 6; j++) {
      const l = pitch * j, r = l + pitch;
      const bay = j === 1 || j === 4;
      shopWindows(f, (l + r) / 2, pitch - 0.66, j === 4);
      band(l, l + 0.41, 0, 4.47, 0.2, precast);
      if (bay) {
        curtain(f, l + 0.52, r - 0.52, 4.47, top - 7.16, 4, 12, 0.46);
        for (const x of [l, r - 0.52]) band(x, x + 0.52, 4.47, top - 7.16, 0.7, precast);
      } else {
        for (let k = 0; k < 6; k++) {
          const y = 5.27 + k * 3.52;
          for (const t of [0.25, 0.75]) windowBay(f, l + t * pitch, 2.73, y, 2.23, j + k);
        }
      }
      curtain(f, l, r, top - 7.16, top - 0.47, 5, 5, bay ? 0.48 : 0.16);
      band(l, l + 0.42, top - 7.16, top - 0.33, 0.58, bronze);
    }
    band(0, w, 3.92, 4.47, 0.76, precast);
    band(0, w, top - 0.47, top + 0.12, 1.27, lintel, -0.45);
    band(0, w, top + 0.12, top + 0.31, 1.33, bronze, -0.58);
  }
  // The stepped return carries a tall glazed lantern above the roof.
  for (let i = 1; i < 8; i++) {
    const f = face(mass, ring[i], ring[i + 1]), w = f.length;
    const high = i < 5 ? top + 1.54 : top + 0.5;
    f.band(0, w, 0, high, 0.074, precast, -0.31);
    if (i === 3 || i === 7 || i === 2) curtain(f, 0.18, w - 0.18, 4.42, high - 0.45, 3, 16, 0.34);
    if (w > 3 && i !== 5) {
      curtain(f, 0.21, w - 0.21, 0.53, 3.86, 3, 2, 0.13);
      f.band(0, w, 3.86, 4.41, 0.46, cornice);
    }
    if (i === 5) {
      shopWindows(f, w / 2, w - 0.9, true);
      f.band(-0.28, w + 0.28, 3.75, 4.23, 2.18, bronze);
      brickFace(bricks, f.point(0, 0.08), f.point(w, 0.08), top - 5, masonry[1], 4.23);
      for (let k = 0; k < 6; k++) {
        windowBay(f, w / 2, 4.81, 5.3 + k * 3.65, 2.36, k, 0.13, 4);
      }
    }
    f.band(-0.09, w + 0.09, high - 0.37, high, 0.4, cornice, -0.38);
  }
  const end = face(mass, ring[5], ring[6]);
  const tower = end.rect(0.62, end.length - 0.62, 0.61, -6.82);
  mass.block(tower, { base: top - 5.14, top: top + 4.29, tone: bronze, soffit: true });
  around(mass, tower, (f) => {
    curtain(f, 0.32, f.length - 0.32, top - 4.98, top + 4.25, 4, 7, 0.12);
    f.band(-0.78, f.length + 0.78, top + 4.24, top + 4.6, 0.8, lintel, -0.46);
  });
  end.band(-0.26, end.length + 0.26, top + 4.6, top + 4.79, 1.48, bronze, -7.73);
  front.band(12, 43, top, top + 1.23, -6.42, roofs[1], -13.81);
  front.band(11.75, 43.25, top + 1.23, top + 1.43, -6.16, silver, -14.07);
}

// The white clock tower stands above the hip at the Boush fork.
// Leave the eight bays of the lantern open against the sky.
function clockTower(mass, { point, rect }) {
  const square = r => rect(14 - r, 14 + r, -17 + r, -17 - r);
  const octagon = r => Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * Math.PI / 4;
    return point(14 + r * Math.cos(a), -17 - r * Math.sin(a));
  });
  const tower = square(1.93);
  mass.block(tower, { base: 11, top: 18.67, tone: lintel });
  for (const y of [13.36, 15.72, 18.49]) {
    mass.block(square(2.17), { base: y, top: y + 0.24, tone: precast, soffit: true });
  }
  around(mass, tower, ({ band, panel, rect }) => {
    for (const x of [0.24, 3.62]) band(x - 0.13, x + 0.13, 13.6, 18.49, 0.13, precast);
    // A dark bezel under the pale dial, without lettering.
    for (const [r, out, tone] of [[0.98, 0.07, slate], [0.86, 0.105, silver]]) {
      const strip = y => {
        const w = r * Math.sqrt(1 - y * y);
        return rect(1.93 - w, 1.93 + w, out, 0);
      };
      for (let j = -5; j < 5; j++) {
        mass.loft(strip(j / 5), strip((j + 1) / 5), 17.22 + r * j / 5, 17.22 + r * (j + 1) / 5, tone);
      }
    }
    panel(1.87, 2, 17.16, 17.98, slate, 0.13);
    panel(1.42, 1.87, 17.16, 17.28, slate, 0.13);
  });
  const centre = point(14, -17);
  for (const [x, z] of octagon(1.66)) {
    const post = octagon(0.21).map(([u, v]) => [x + u - centre[0], z + v - centre[1]]);
    mass.block(post, { base: 18.73, top: 21.03, tone: lintel, edges: false });
  }
  mass.block(octagon(2.04), { base: 21.03, top: 21.31, tone: lintel, soffit: true });
  mass.loft(octagon(2.13), octagon(1.44), 21.31, 22.25, roofs[1], { soffit: true });
  mass.loft(octagon(1.44), octagon(0.18), 22.25, 22.87, silver, { cap: true });
  mass.block(square(0.089), { base: 22.87, top: 23.74, tone: bronze });
}

// The law building turns to face the fork, with an angled entrance
// beneath a pale pediment. Pilasters sit inside the wall clearance.
export function lawBuilding(mass, bricks, { ring }) {
  const top = 8.92;
  brickBlock(mass, bricks, ring, top, masonry[2]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, 0, 0.73, 0.14, cornice);
    band(0, w, top - 0.56, top - 0.23, 0.32, precast);
    band(-0.18, w + 0.18, top - 0.23, top, 0.58, lintel, -0.28);
    if (w < 3.2 || i === 3) return;
    const n = Math.round(w / 3.82), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      for (const y of [1.02, 4.97]) {
        windowBay(f, x, 1.98, y, 2.62, i + j);
        band(x - 1.13, x + 1.13, y + 2.62, y + 2.84, 0.17, precast);
      }
    }
  });
  const front = face(mass, ring[3], ring[4]);
  const { band, rect, length: w } = front;
  shopWindows(front, w / 2, 5.14, true);
  windowBay(front, w / 2, 5.18, 4.28, 2.97, 3, 0, 5);
  for (const x of [0.47, 1.62, w - 1.62, w - 0.47]) {
    band(x - 0.23, x + 0.23, 0, 7.66, 0.22, lintel);
    band(x - 0.34, x + 0.34, 7.36, 7.71, 0.36, precast);
  }
  band(-0.23, w + 0.23, 7.71, 8.81, 0.64, lintel);
  band(-0.42, w + 0.42, 8.81, 9.11, 0.91, cornice, -0.66);
  mass.loft(rect(-0.38, w + 0.38, 0.73, -6.73), rect(w / 2 - 0.06, w / 2 + 0.06, 0.73, -6.73),
    9.11, 11.35, lintel, { cap: true });
  const side = face(mass, ring[8], ring[9]);
  // Carry the hip around the clipped south corner up to the ridge.
  const eaves = [8, 9, 10, 0, 2, 5, 6].map(i => ring[i]);
  const ridge = [[13.7, 10], [14.3, 10], [14.3, 23], [14, 23.2], [13.7, 23], [13.7, 19], [13.7, 14]];
  mass.loft(eaves, ridge.map(([x, d]) => side.point(x, -d)), top, 13.4, slate, { cap: true });
  clockTower(mass, side);
}

// Epworth's school wing faces the boulevard across a small forecourt.
// Lower gallery windows, a continuous belt course and a red tiled hip
// pick up the much taller sanctuary next door.
export function schoolWing(mass, bricks, { ring }) {
  const h = 9.14;
  brickBlock(mass, bricks, ring, h, masonry[3]);
  around(mass, ring, (f, i) => {
    const { band, length: w } = f;
    band(0, w, h - 0.36, h, 0.34, lintel, -0.12);
    if (w < 3 || i === 11 || i === 12) return;
    band(0, w, 0, 0.64, 0.15, cornice);
    band(0, w, 4.16, 4.4, 0.31, precast);
    const count = Math.round(w / 4.51), pitch = w / count;
    for (let j = 0; j < count; j++) {
      const x = pitch * (j + 0.5);
      if (i === 2 && j === 1) {
        shopWindows(f, x, pitch - 0.8, true);
        band(x - 2.44, x + 2.44, 3.51, 3.86, 1.81, patina);
      } else windowBay(f, x, pitch * 0.68, 1.09, 2.48, j, 0, 3);
      windowBay(f, x, pitch * 0.68, 5.03, 2.73, j + 7, 0, 3);
      band(j * pitch, j * pitch + 0.35, 0, h, 0.19, precast);
    }
  });
  const { rect, band } = face(mass, ring[2], ring[3]);
  mass.loft(rect(-0.47, 14.44, 0.5, -43.76), rect(6.8, 7.21, -5.8, -38.5),
    h, 12.79, masonry[0], { cap: true, soffit: true });
  band(6.78, 7.23, 12.79, 12.91, -5.81, masonry[2], -38.51);
  mass.loft(rect(-9, 12, -23, -43.78), rect(-1.35, 5.4, -33.12, -33.67),
    h, 12.16, masonry[0], { cap: true, soffit: true });
}

// Tall brick piers tie the upper windows together between stepped end
// pavilions. Both short and long elevations turn the street corners.
function officeFront(mass, f, top, floors, tone) {
  const { length: w, band } = f;
  const n = Math.max(1, Math.round(w / 4.6)), dx = w / n;
  const rise = (top - 4.56) / floors;
  band(0, w, 3.98, 4.33, 0.44, precast);
  band(0, w, top - 0.29, top + 0.11, 0.48, lintel, -0.32);
  for (let j = 0; j < n; j++) {
    const l = dx * j, r = l + dx, x = l + dx / 2;
    const entry = j === Math.floor(n / 2) && w > 6;
    const end = n > 2 && (j === 0 || j === n - 1);
    shopWindows(f, x, dx - 0.56, entry);
    band(l, l + 0.29, 0, 3.98, 0.205, precast);
    if (entry) {
      band(l - 0.05, r + 0.05, 3.06, 3.32, 1.61, slate);
      band(l - 0.12, r + 0.12, 3.32, 3.43, 1.67, silver);
    }
    if (end) {
      band(l, r, 4.33, top + 1.18, 0.45, tone, -3.25);
      band(l - 0.18, r + 0.18, top + 1.18, top + 1.5, 0.68, lintel, -3.46);
    }
    for (let k = 0; k < floors; k++) {
      const y = 4.97 + k * rise;
      windowBay(f, x, dx * 0.74, y, rise - 1.03, k + j, end ? 0.45 : 0, 3);
    }
    band(l, l + 0.29, 4.33, end ? top + 1.14 : top, end ? 0.59 : 0.23, tone);
  }
}

export function yorkOffices(mass, bricks, { ring, top }) {
  brickBlock(mass, bricks, ring, top, masonry[0]);
  around(mass, ring, (f, i) => {
    if (f.length > 3 && i !== 5) officeFront(mass, f, top, 4, masonry[2]);
  });
  const { band } = face(mass, ring[3], ring[4]);
  band(1.34, 11.2, top, top + 2.47, -3.1, bronze, -10.7);
  band(1.1, 11.44, top + 2.47, top + 2.78, -2.86, precast, -10.92);
}

// The back of the long block north of the fork crosses the map border.
// Only the contiguous eastern faces and the street return fit in full.
export function northOffices(mass, bricks, { ring, top }) {
  for (let i = 0; i < 6; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    if (f.length < 3.5) continue;
    brickFace(bricks, ring[i], ring[i + 1], top, masonry[1]);
    officeFront(mass, f, top, 2, masonry[2]);
  }
}
