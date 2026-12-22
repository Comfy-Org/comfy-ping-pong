import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, roofs, slate, bronze, lintel, cornice, tires, windows, sky, paint } = FRONTAGE;

// Keep both the courses and the larger whitewash pattern in register
// across separate strips of wall, including the heads above the shops.
function wash(batch, f, a, b, bottom, top, depth = 0) {
  brickFace(batch, f.point(a, depth), f.point(b, depth), top, paint[0], bottom, { offset: a, rise: bottom });
}

// The steel lights sit behind the brick reveals. The top-hung vents
// lean out from the same head rail as the fixed panes on each side.
function factoryLight(mass, glass, f, l, r, y, h, seed, rows, vent) {
  const { point, panel, band } = f;
  const n = Math.round((r - l) / 0.51), dx = (r - l) / n;
  panel(l, r, y, y + h, tires, -0.245);
  glass.panel(point(l + 0.06), point(r - 0.06), y + 0.06, y + h - 0.06,
    windows[seed % 3], -0.21, seed % 4 ? windows[3] : sky);
  for (let j = 1; j < n; j++) {
    const x = l + j * dx, half = j % 4 ? 0.021 : 0.043;
    panel(x - half, x + half, y, y + h, tires, -0.17);
  }
  for (let j = 1; j < rows; j++) {
    const t = y + h * j / rows;
    panel(l, r, t - 0.025, t + 0.025, tires, -0.152);
  }
  band(l - 0.08, r + 0.08, y - 0.105, y, 0.07, bronze, -0.32);
  if (vent) {
    const a = l + (seed % 2 ? 2 : n - 4) * dx;
    const head = y + h * (rows - 1) / rows;
    const sill = head - h / rows;
    const sash = (u, v, bottom, top, tone, depth) => {
      const project = t => -0.13 + (head - t) * 0.51 + depth;
      // The tilt is in the plane normal to this wall.
      const section = t => f.rect(u, v, project(t), project(t) - 0.046);
      mass.loft(section(bottom), section(top), bottom, top, tone, { cap: true, soffit: true });
    };
    sash(a, a + dx * 2, sill, head, tires, 0);
    for (let j = 0; j < 2; j++) sash(a + dx * j + 0.047, a + dx * (j + 1) - 0.047, sill + 0.07, head - 0.06, windows[1], 0.022);
  }
}

function warehouseWall(mass, glass, washed, f, top, front) {
  const { band, point, length: w } = f;
  const pitch = (w - 1.36) / 3;
  const pier = front ? 0.61 : 1.46;
  const skin = (a, b, y, h, depth = 0) => {
    band(a, b, y, h, depth, masonry[1], -0.58);
    wash(washed, f, a, b, y, h, depth);
  };
  const parapet = top + 0.56;
  for (let i = 0; i <= 3; i++) {
    const x = 0.68 + i * pitch;
    skin(i ? x - pier / 2 : 0, i === 3 ? w : x + pier / 2, 0, parapet, front ? 0.085 : 0);
    if (i === 3) break;
    const l = x + pier / 2, r = x + pitch - pier / 2;
    const door = !front && i === 1;
    if (front || door || i === 0) {
      // Three deep shopfronts face the tracks. On the lot side the
      // entrance cuts only the lower half of a solid centre bay.
      const a = door ? l + 1.37 : l, b = door ? r - 1.37 : r;
      const head = door ? 2.84 : 4.92;
      if (door) {
        skin(l, a, 0, head);
        skin(b, r, 0, head);
      }
      band(a, b, 0, head, -0.28, tires, -0.56);
      const count = door ? 3 : 6;
      for (let k = 0; k < count; k++) {
        const u = a + (b - a) * k / count, v = u + (b - a) / count;
        glass.panel(point(u + 0.05), point(v - 0.05), 0.12, 2.71, tires, -0.24, windows[2]);
        if (!door) glass.panel(point(u + 0.05), point(v - 0.05), 2.79, 3.29, slate, -0.24, windows[1]);
      }
      if (!door) band(a, b, 3.34, head, -0.12, slate, -0.31);
      skin(l, r, head, 5.57);
    } else {
      skin(l, r, 0, 1.22);
      factoryLight(mass, glass, f, l, r, 1.22, 2.57, 2, 3, true);
      skin(l, r, 3.79, 5.57);
    }
    let base = 5.57;
    for (let k = 0; k < 4; k++) {
      const y = 5.57 + k * 3.52 + (front ? 0.1 : k ? 0.46 : 0.13);
      const h = front || !k ? 2.68 : 1.83;
      skin(l, r, base, y);
      factoryLight(mass, glass, f, l, r, y, h, 3 * i + k, h > 2 ? 4 : 3, (i + 2 * k) % 5 === 0);
      base = y + h;
    }
    skin(l, r, base, parapet);
  }
}

// 435 Monticello. Recess the core behind the two glazed elevations.
// The service side is a continuous party wall with a taller, unpainted
// stair shaft projecting into the aisle on the surveyed south return.
export function warehouse(mass, bricks, { ring, top }, glass, washed, decks) {
  const front = face(mass, ring[2], ring[3]), north = face(mass, ring[1], ring[2]);
  const core = [ring[0], north.point(0, -0.52), front.point(0.52, -0.52),
    front.point(front.length, -0.52), ...ring.slice(4)];
  mass.block(core, { top, tone: masonry[0], roof: lintel });
  warehouseWall(mass, glass, washed, north, top, false);
  warehouseWall(mass, glass, washed, front, top, true);
  roofSheets(decks, ring, top + 0.035, 1, 2.6);
  // Low paired banks of condensers leave the outer roof clear.
  for (const [start, end, depth] of [[7.1, 15.3, -9.6], [10.2, 16.5, -13.1]]) {
    north.band(start, end, top + 0.04, top + 0.23, depth, slate, depth - 1.25);
    for (let a = start + 0.15; a < end - 1; a += 1.63) {
      north.band(a, a + 1.17, top + 0.23, top + 0.93, depth - 0.08, cornice, depth - 1.17);
      north.band(a + 0.1, a + 1.07, top + 0.93, top + 1, depth - 0.18, slate, depth - 1.07);
    }
  }

  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i !== 1 && i !== 2) {
      band(0, w, top, top + 0.56, 0, masonry[0], -0.39);
      if (i === 3) {
        band(0, w, 0, 3.46, 0.025, lintel, -0.27);
        brickFace(bricks, f.point(0, 0.025), f.point(w, 0.025), 3.46, paint[0]);
        wash(washed, f, 0, w, 3.46, top + 0.56);
      } else {
        brickFace(bricks, ring[i], ring[(i + 1) % ring.length], top + 0.56, masonry[0]);
      }
    }
    band(0, w, top + 0.56, top + 0.69, 0.1, cornice, -0.48);
  });

  // A low pair of pediments above the outside bays, with sloped
  // stone coping following the rake rather than one tall centre gable.
  const w = front.length;
  for (const x of [w / 6, 5 * w / 6]) {
    const section = d => front.rect(x - d, x + d, 0.08, -0.42);
    mass.loft(section(3.15), section(0.42), top + 0.63, top + 1.25, masonry[1], { cap: true });
    for (const side of [-1, 1]) {
      const strip = d => front.rect(x + side * d - 0.23, x + side * d + 0.23, 0.15, -0.51);
      mass.loft(strip(3.15), strip(0.08), top + 0.68, top + 1.41, cornice, { cap: true });
    }
  }
  const stair = face(mass, ring[4], ring[5]);
  const shaft = stair.rect(-0.56, stair.length, -0.04, -5.28);
  mass.block(shaft, { base: top, top: top + 1.52, tone: masonry[0], roof: lintel });
  around(mass, shaft, wall => {
    brickFace(bricks, wall.point(0), wall.point(wall.length), top + 1.52, masonry[0], top + 0.7);
    wall.band(0, wall.length, top + 1.52, top + 1.68, 0.13, cornice, -0.27);
  });
  for (const x of [1.62, 4.17]) {
    for (let j = 0; j < 4; j++) {
      const y = 5.57 + j * 3.52;
      stair.panel(x - 0.46, x + 0.46, y, y + 2.47, tires, 0.046);
      glass.panel(stair.point(x - 0.38), stair.point(x + 0.38), y + 0.08, y + 2.39, slate, 0.07, windows[1]);
    }
  }
  stair.band(1.13, 4.79, 0, 3.04, 0.06, tires);
  for (let i = 0; i < 4; i++) {
    const x = 1.2 + 0.9 * i;
    glass.panel(stair.point(x), stair.point(x + 0.82), 0.16, 2.38, slate, 0.091, windows[1]);
    stair.panel(x, x + 0.82, 2.46, 2.95, windows[2], 0.091, sky);
  }
  stair.band(0.84, 5.08, 3.04, 3.27, 1.49, bronze);
  // The taller lift overrun stands at the opposite corner of the deck.
  const lift = north.rect(0.05, 5.19, -0.04, -5.27);
  mass.block(lift, { base: top + 0.04, top: top + 3.06, tone: masonry[1], roof: lintel });
  around(mass, lift, f => {
    wash(washed, f, 0, f.length, top + 0.04, top + 3.06);
    f.band(-0.1, f.length + 0.1, top + 3.06, top + 3.21, 0.14, cornice, -0.34);
  });
}

// The smaller white brick office at 425 has six upright sashes,
// shallow arched heads and one folded awning across the shop floor.
export function officeRow(mass, bricks, { ring, top }) {
  brickBlock(mass, bricks, ring, top, lintel);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel, rect } = f;
    const n = i === 0 ? 6 : Math.round(w / 3.6), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      for (const y of [5.27, 9.22]) {
        windowBay(f, x, 1.04, y, 2.29, i + j, 0, 1);
        mass.loft(rect(x - 0.71, x + 0.71, 0.14, 0), rect(x - 0.29, x + 0.29, 0.14, 0),
          y + 2.43, y + 2.65, lintel, { cap: true, soffit: true });
      }
      if (i === 0 && j === 3) {
        band(x - 0.66, x + 0.66, 0, 2.98, 0.12, bronze);
        panel(x - 0.52, x + 0.52, 0.18, 2.53, slate, 0.16, windows[1]);
      } else windowBay(f, x, 1.02, 0.73, 2.04, j, 0, 1);
    }
    for (const y of [4.18, 8.27, top - 0.17]) {
      band(-0.11, w + 0.11, y, y + 0.21, 0.29, cornice, -0.37);
      band(-0.2, w + 0.2, y + 0.21, y + 0.34, 0.46, lintel, -0.55);
    }
    if (i === 0) {
      mass.loft(rect(0.08, w - 0.08, 1.42, 0), rect(0.08, w - 0.08, 0.12, 0),
        3.04, 4.14, roofs[1], { cap: true, soffit: true });
      band(0.08, w - 0.08, 2.83, 3.04, 1.42, slate, 1.28);
    }
  });
}
