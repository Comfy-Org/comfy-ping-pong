import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

const { masonry, stone, precast, lintel, cornice, bronze, slate, silver, officeGlass, recess, sky, roofs, patina } = FRONTAGE;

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

// A hip built in overlapping courses. Each course follows all four
// slopes so the shadows carry round the ends without open mitres.
function tiledHip(mass, eaves, ridge, base, rise) {
  const rows = Math.ceil(rise / 0.18);
  const section = t => eaves.map(([x, z], i) => [
    x + t * (ridge[i][0] - x), z + t * (ridge[i][1] - z),
  ]);
  for (let j = 0; j < rows; j++) {
    const y = base + rise * j / rows;
    const next = base + rise * (j + 1) / rows;
    const l = section(j / rows), h = section((j + 1) / rows);
    mass.loft(l, l, y, y + 0.046, masonry[2], { soffit: j === 0 });
    mass.loft(l, h, y + 0.046, next + 0.023, masonry[0], { cap: j === rows - 1 });
  }
  mass.loft(ridge, ridge, base + rise, base + rise + 0.14, masonry[2], { cap: true });
}

const schoolPier = 0.68;

// Tall classroom windows grouped behind projecting brick jambs.
// The middle bay on Boush is folded back under the stair landing.
function classrooms(mass, bricks, glass, a, b, count, height, entrance = -1) {
  const f = face(mass, a, b);
  const { point, band, length: w } = f;
  const pier = schoolPier, pitch = (w - pier) / count;
  const wall = (l, r, base, head, depth, tone) => {
    band(l, r, base, head, depth, tone, -0.12);
    brickFace(bricks, point(l, depth), point(r, depth), head, tone, base, { offset: l, rise: base });
  };
  for (let j = 0; j <= count; j++) {
    const x = j * pitch;
    wall(x, x + pier, 0, height, 0.31, masonry[4]);
    band(x - 0.04, x + pier + 0.04, 0, 0.69, 0.36, cornice);
    if (j === count) break;
    const l = x + pier, r = x + pitch;
    if (j === entrance) {
      const deep = face(mass, point(l, -1.24), point(r, -1.24));
      for (const t of [l, r]) band(t - 0.085, t + 0.085, 0, 4.28, 0.35, precast, -1.3);
      lights(glass, deep, 0, r - l, 0.04, 3.8, 4, bronze, 2);
      deep.band(0, r - l, 2.69, 2.83, 0.14, bronze);
      band(l, r, 3.8, 4.39, 0.24, stone, -1.27);
      band(l - 0.54, r + 0.54, 3.39, 3.61, 2.31, bronze, -1.25);
      band(l - 0.62, r + 0.62, 3.61, 3.75, 2.39, patina, -1.25);
    } else {
      band(l, r, 0, 0.63, 0.11, cornice);
      wall(l, r, 0.63, 1.2, 0.14, masonry[3]);
      wall(l, r, 3.79, 4.29, 0.14, masonry[3]);
    }
    wall(l, r, 4.29, 4.91, 0.14, masonry[3]);
    wall(l, r, height - 1.09, height - 0.24, 0.14, masonry[3]);
    for (const [sill, head] of [[1.2, 3.79], [4.91, height - 1.09]]) {
      if (j === entrance && sill < 4) continue;
      const panes = r - l > 3.6 ? 4 : 3;
      lights(glass, f, l, r, sill, head, panes, bronze, j);
      band(l, r, head - 0.82, head - 0.73, 0.14, bronze);
      band(l - 0.09, r + 0.09, sill - 0.16, sill, 0.29, lintel);
      band(l, r, head, head + 0.18, 0.22, precast);
    }
  }
  band(-0.1, w + 0.1, 4.17, 4.37, 0.39, precast);
  band(-0.38, w + 0.38, height - 0.28, height, 0.52, lintel, -0.48);
}

// Epworth's classroom addition. The low range on Boush ends at
// the wider cross wing. Keep the two shallow offsets on the lane as
// separate flat roofs, clear of the apartments and the sanctuary.
export function schoolWing(mass, bricks, glass, decks, { ring }) {
  const front = face(mass, ring[2], ring[3]);
  const { rect, length: w } = front;
  const low = 8.78, high = 10.28;
  const cut = [ring[1][0], ring[5][1] + (ring[6][1] - ring[5][1]) *
    (ring[1][0] - ring[5][0]) / (ring[6][0] - ring[5][0])];
  const lane = face(mass, ring[8], ring[9]);
  const fold = ({ point, length }, count) => {
    const side = Math.floor(count / 2) * (length - schoolPier) / count + schoolPier / 2;
    return [point(side), point(side, -1.32), point(length - side, -1.32), point(length - side)];
  };
  const west = [ring[1], ring[2], ...fold(front, 3), ...ring.slice(3, 6), cut];
  const east = [cut, ...ring.slice(6), ring[0], ring[1]];
  const recessed = [...east.slice(0, 4), ...fold(lane, 5), ...east.slice(4)];
  mass.block(west, { top: low, tone: recess, roof: roofs[1], edges: false });
  mass.block(recessed, { top: high, tone: recess, roof: roofs[1], edges: false });
  classrooms(mass, bricks, glass, ring[2], ring[3], 3, low, 1);
  classrooms(mass, bricks, glass, ring[1], ring[2], 5, low);
  classrooms(mass, bricks, glass, ring[3], ring[4], 4, low);
  classrooms(mass, bricks, glass, ring[8], ring[9], 5, high, 2);
  classrooms(mass, bricks, glass, ring[9], ring[10], 2, high);
  for (const [a, b] of [[ring[4], ring[5]], [ring[5], cut]]) brickFace(bricks, a, b, low, masonry[2]);
  around(mass, east, (f, i) => {
    const { point, length, band } = f;
    if (i === 3 || i === 4) return;
    brickFace(bricks, point(0), point(length), high, masonry[3]);
    band(0, length, high - 0.28, high + 0.16, 0.19, precast, -0.28);
    if (i === 2 || i === 8) {
      for (const x of [length / 4, length * 0.75]) {
        for (const sill of [1.12, 5.42]) windowBay(f, x, length * 0.31, sill, 3.03, 3, 0, 3);
      }
      band(0, length, 4.17, 4.37, 0.27, precast);
    }
  });
  roofSheets(decks, east, high + 0.02, 3);
  roofSheets(decks, west, low + 0.02, 0);
  tiledHip(mass, rect(-0.64, w + 0.64, 0.71, -23.08), rect(6.85, 7.13, -5.97, -22.94), low, 3.73);
  tiledHip(mass, lane.rect(-0.52, lane.length + 0.55, 0.69, -21.32),
    lane.rect(5.18, lane.length - 5.18, -10.07, -10.43), high, 4.18);
}
