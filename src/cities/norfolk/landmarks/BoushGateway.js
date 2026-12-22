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

// The long hotel walls have six floors of punched openings below two
// glass levels. Stop the Brambleton elevation just inside the map edge.
export function residenceInn(mass, bricks, { ring, top }) {
  const front = face(mass, ring[0], ring[1]);
  const lobby = 4.8, sill = top - 7.1;
  const brick = masonry[0];
  const wing = (f, from, to, entry) => {
    const { point, band, panel } = f;
    const pitch = (to - from) / 4;
    band(from, to, 0, lobby, 0.035, slate);
    for (let j = 0; j < 4; j++) {
      const l = from + j * pitch, r = l + pitch, bay = l + pitch * 0.34;
      shopWindows(f, l + pitch / 2, pitch - 0.64, j === entry);
      band(l, l + 0.6, 0, lobby, 0.15, brick);
      // Glazing runs continuously behind the projecting masonry bays.
      curtain(f, l, bay, lobby, sill, 3, 12, 0.1);
      band(bay, r, lobby, sill, 0.69, brick, -0.12);
      brickFace(bricks, point(bay, 0.69), point(r, 0.69), sill, brick, lobby);
      for (let k = 0; k < 6; k++) {
        const y = lobby + (sill - lobby) * k / 6 + 0.71;
        for (const t of [0.27, 0.73]) {
          const x = bay + (r - bay) * t, half = (r - bay) * 0.193;
          panel(x - half, x + half, y, y + 1.92, bronze, 0.73);
          for (const side of [-1, 1]) {
            const a = x + side * half * 0.5;
            panel(a - half * 0.44, a + half * 0.44, y + 0.085, y + 1.82,
              recess, 0.751, FRONTAGE.hotelGlass[(j + k + side + 1) % 4]);
          }
          panel(x - half, x + half, y + 0.57, y + 0.66, bronze, 0.77);
        }
      }
      curtain(f, l, r, sill, top - 0.56, 6, 6, 0.74);
      band(l, l + 0.28, sill, top - 0.43, 1.15, slate, 0.64);
    }
    band(from, to, 3.86, 4.31, 0.32, bronze);
    band(from, to, 4.31, lobby, 1.13, silver);
    band(from, to, sill - 0.19, sill, 0.91, bronze);
    band(from, to, top - 0.56, top - 0.38, 1.49, bronze, -0.32);
    band(from, to, top - 0.38, top + 0.16, 1.55, lintel, -0.46);
    band(from, to, top + 0.16, top + 0.29, 1.62, slate, -0.54);
  };
  const w = front.length;
  wing(front, 4.6, w - 6.2, 3);
  const york = face(mass, ring[8], ring[9]);
  wing(york, 0, york.length, 2);

  // The broad brick blade and its narrow glazed slot stand above the
  // main cornice. A curved canopy sweeps back to the lobby on the left.
  front.band(w - 6.2, w, lobby, top + 2.18, 0.95, brick, -1.45);
  front.band(w - 6.2, w, 0, lobby, 0.15, brick);
  brickFace(bricks, front.point(w - 6.2, 0.95), front.point(w, 0.95), top + 2.18, brick, lobby);
  curtain(front, w - 5.64, w - 4.1, lobby, top + 0.31, 2, 16, 1.01);
  front.band(w - 6.32, w + 0.12, top + 2.18, top + 2.39, 1.07, bronze, -1.52);
  const canopy = [[w - 17, 0]];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * i / 20;
    canopy.push([w - 10.8 - 6.2 * Math.cos(a), 0.56 + 3.18 * Math.sin(a)]);
  }
  canopy.push([w - 4.6, 0]);
  for (const [base, high, tone] of [[3.72, 3.86, bronze], [3.86, 4.29, silver]]) {
    mass.block(canopy.map(([x, d]) => front.point(x, d)), { base, top: high, tone, soffit: true });
  }

  // The stair core shields most of the short end. Return the two tall
  // strips of glass around it and carry them up into the roof lantern.
  for (let i = 1; i < 8; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    f.band(0, f.length, 0, top + 0.46, 0.06, i === 1 ? brick : precast, -0.54);
    if (i === 5) {
      f.band(0, f.length, 0, 0.59, 0.13, cornice);
      for (let j = 1; j < 9; j++) {
        const h = j * top / 9;
        f.panel(0, f.length, h, h + 0.045, cornice, 0.083);
      }
    } else if (f.length > 2) {
      curtain(f, 0.1, f.length - 0.1, 0.35, top + 0.32, 4, 18, 0.18);
    }
    f.band(-0.12, f.length + 0.12, top + 0.3, top + 0.59, 0.44, lintel, -0.62);
  }
  const end = face(mass, ring[5], ring[6]);
  const tower = end.rect(-0.27, end.length + 0.27, 0.37, -7.36);
  mass.block(tower, { base: top - 5.62, top: top + 3.25, tone: slate, soffit: true });
  around(mass, tower, (f) => {
    curtain(f, 0.06, f.length - 0.06, top - 5.54, top + 3.23, 6, 7, 0.12);
  });
  for (const [y, h, d, tone] of [[3.23, 3.48, 1.78, bronze], [3.48, 3.89, 2, lintel], [3.89, 4, 2.08, slate]]) {
    end.band(-d, end.length + d, top + y, top + h, d, tone, -7 - d);
  }
  roofHousings(front, top);
  yorkCrown(mass, bricks, ring, top);
}

function roofHousings(front, top) {
  // Shallow white housings repeat over the room bays, either side
  // of the longer, set-back plant screen above the central corridor.
  front.band(12, 43, top, top + 1.23, -6.42, roofs[1], -13.81);
  front.band(11.75, 43.25, top + 1.23, top + 1.43, -6.16, silver, -14.07);
  for (let j = 0; j < 5; j++) {
    const x = 7.14 + j * 9.53;
    front.band(x - 2.46, x + 2.46, top, top + 1.84, -1.2, lintel, -5.63);
    front.band(x - 2.71, x + 2.71, top + 1.84, top + 2.06, -0.97, silver, -5.84);
    for (let i = 0; i < 4; i++) {
      const y = top + 0.5 + i * 0.26;
      front.band(x - 2.14, x + 2.14, y, y + 0.14, -5.52, slate, -5.7);
    }
  }
}

// The mapped bow crosses the York walk. Keep its full extent above
// the lobby and use the same recessed line for the wall and the walker.
const lobbyEnd = [-429.52, 74.41];
export function hotelFootprint(ring) {
  return [...ring.slice(0, 10), lobbyEnd, ...ring.slice(15)];
}

// The west return on York follows four chords of the mapped curve.
// Join the overhanging slabs at shared offsets so no daylight shows
// between facets. Finish at the last complete bay inside the walk.
function yorkCrown(mass, bricks, ring, top) {
  const curve = ring.slice(10, 15);
  const rim = (depth, base, high, tone) => {
    const offset = (i, out) => {
      const a = curve[Math.max(0, i - 1)], b = curve[Math.min(i + 1, curve.length - 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], k = out / Math.hypot(dx, dz);
      return [curve[i][0] + k * dz, curve[i][1] - k * dx];
    };
    mass.block([...curve.map((_, i) => offset(i, depth)), ...curve.map((_, i) => offset(i, -0.48)).reverse()],
      { base, top: high, tone, soffit: true, edges: false });
  };
  const lobby = 4.8, sill = top - 7.1;
  const joint = face(mass, ring[9], ring[10]);
  joint.band(0, joint.length, 4.34, top + 0.44, 0.12, bronze);
  mass.block([ring[9], ...curve, lobbyEnd], { base: 4.34, top: top + 0.46, tone: slate, soffit: true });
  const lobbyWall = face(mass, ring[9], lobbyEnd);
  curtain(lobbyWall, 0, lobbyWall.length, 0.26, 4.34, 12, 2, 0.08);
  lobbyWall.band(0, lobbyWall.length, 0, 0.26, 0.14, cornice);
  for (let i = 0; i <= 4; i++) {
    const t = i * lobbyWall.length / 4;
    lobbyWall.band(t - 0.115, t + 0.115, 0, 4.34, 0.24, bronze);
  }
  for (let j = 0; j < curve.length - 1; j++) {
    const f = face(mass, curve[j], curve[j + 1]);
    const w = f.length;
    if (j === 0 || j === 3) {
      curtain(f, 0, w, lobby, sill, 3, 12, 0.24);
    } else {
      f.band(0, w, lobby, sill, 0.42, masonry[0]);
      brickFace(bricks, f.point(0, 0.42), f.point(w, 0.42), sill, masonry[0], lobby);
      for (let k = 0; k < 6; k++) {
        const y = lobby + k * (sill - lobby) / 6 + 0.71;
        f.panel(0.53, w - 0.53, y, y + 1.92, bronze, 0.47);
        f.panel(0.61, w - 0.61, y + 0.08, y + 1.84, recess, 0.5, FRONTAGE.hotelGlass[(j + k) % 4]);
        f.band(0.53, w - 0.53, y + 0.57, y + 0.66, 0.53, bronze, 0.42);
        f.band(w / 2 - 0.045, w / 2 + 0.045, y, y + 1.92, 0.53, bronze, 0.42);
      }
    }
    curtain(f, 0, w, sill, top + 0.38, 3, 6, 0.4);
    f.band(-0.08, 0.12, lobby, top + 0.41, 0.54, bronze, -0.03);
  }
  rim(1.18, 4.34, lobby, silver);
  rim(0.64, sill - 0.19, sill, bronze);
  rim(1.16, top + 0.36, top + 0.53, bronze);
  rim(1.29, top + 0.53, top + 1.04, lintel);
  rim(1.35, top + 1.04, top + 1.16, slate);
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
