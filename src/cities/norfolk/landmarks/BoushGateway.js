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

// Recess the lights behind continuous mullions. The darker transoms
// follow the floor slabs, even where the glazing turns a corner.
function hotelGlass(glass, f, l, r, base, top, cols, floors, depth) {
  const pitch = (r - l) / cols, rise = (top - base) / floors;
  f.band(l, r, base, top, depth, slate, -0.06);
  for (let i = 0; i < cols; i++) {
    const a = l + pitch * i;
    for (let j = 0; j < floors; j++) {
      const y = base + j * rise;
      glass.panel(f.point(a + 0.04), f.point(a + pitch - 0.04), y + 0.12, y + rise - 0.12,
        FRONTAGE.lancet, depth + 0.025, officeGlass[(i + j) % 4]);
    }
    f.band(a, a + 0.068, base, top, depth + 0.13, bronze, depth);
  }
  for (let j = 0; j < floors; j++) {
    const y = base + j * rise;
    f.band(l, r, y, y + 0.17, depth + 0.16, slate, depth);
    for (const t of [0.32, 0.76]) f.panel(l, r, y + rise * t, y + rise * t + 0.067, bronze, depth + 0.065);
  }
}

// The paired windows sit between projecting brick piers. Recess the
// vertical glass slots at the two penthouse floors as well as below.
export function residenceInn(mass, bricks, { ring, top }, { glass, formwork }) {
  const front = face(mass, ring[0], ring[1]);
  const lobby = 5.24, sill = top - 7.1;
  const wing = (f, from, to, entry) => {
    const { point, band, panel } = f;
    const pitch = (to - from) / 4;
    band(from, to, 0, lobby, 0.012, slate);
    for (let j = 0; j < 4; j++) {
      const l = from + j * pitch, r = l + pitch, bay = l + pitch * 0.31;
      const brick = masonry[j % 2];
      // The York walk draws tight to the last bay before the bow.
      // Keep the glazing flush all the way to the recessed lobby.
      if (f !== front && j === 3) {
        for (let i = 0; i < 9; i++) {
          const a = l + i * pitch / 9;
          glass.panel(point(a + 0.07), point(a + pitch / 9 - 0.07), 0.45, 3.74, recess, 0.031, sky);
        }
      } else {
        shopWindows(f, l + pitch / 2, pitch - 0.64, j === entry);
        band(l, l + 0.62, 0, lobby, 0.15, stone);
      }
      hotelGlass(glass, f, l, bay, lobby, sill, 3, 6, 0.13);
      band(bay, r, lobby, sill, 0.63, brick, -0.12);
      brickFace(bricks, point(bay, 0.63), point(r, 0.63), sill, brick, lobby);
      for (let k = 0; k < 6; k++) {
        const y = lobby + (sill - lobby) * k / 6 + 0.73;
        for (const t of [0.27, 0.73]) {
          const x = bay + (r - bay) * t, half = (r - bay) * 0.192;
          panel(x - half, x + half, y, y + 1.97, bronze, 0.67);
          for (const side of [-1, 1]) {
            const a = x + side * half * 0.5;
            glass.panel(point(a - half * 0.44), point(a + half * 0.44), y + 0.085, y + 1.88,
              recess, 0.697, (j + k + side) % 3 ? sky : FRONTAGE.hotelGlass[1]);
          }
          panel(x - half, x + half, y + 0.52, y + 0.6, bronze, 0.74);
          band(x - half - 0.08, x + half + 0.08, y - 0.11, y, 0.92, precast, 0.61);
        }
      }
      for (const a of [bay, r - 0.32]) {
        band(a, a + 0.32, lobby, sill, 0.94, brick, 0.61);
      }
      hotelGlass(glass, f, l, bay, sill, top - 0.62, 3, 2, 0.27);
      hotelGlass(glass, f, bay, r, sill, top - 0.62, 6, 2, 1.02);
      band(bay, r, sill - 0.18, sill, 1.22, bronze, 0.55);
    }
    band(from, to, 3.86, lobby, 0.38, bronze);
    band(from, to, lobby - 0.72, lobby - 0.19, 1.26, precast);
    band(from, to, lobby - 0.19, lobby, 1.31, silver);
    band(from, to, top - 0.62, top - 0.38, 1.82, bronze, -0.32);
    band(from, to, top - 0.38, top + 0.26, 1.95, lintel, -0.46);
    band(from, to, top + 0.26, top + 0.41, 2.02, slate, -0.54);
  };
  const w = front.length;
  wing(front, 4.6, w - 8.5, 3);
  const york = face(mass, ring[8], ring[9]);
  wing(york, 0, york.length, 2);

  // The tall, warm stone frame bridges a recessed glazed slot. The
  // thin east return runs down to the lower canopy over the doors.
  const blade = (f, l, r, y, h, depth) => {
    f.band(l, r, y, h, depth - 0.12, bronze, -0.14);
    const joints = [y];
    for (let j = 0; j < 9; j++) {
      const level = lobby + (sill - lobby) * j / 6;
      if (level > y && level < h) joints.push(level);
    }
    joints.push(h);
    for (let i = 1; i < joints.length; i++) {
      const lo = joints[i - 1] + 0.045, hi = joints[i];
      f.band(l, r, lo, hi, depth, stone, depth - 0.14);
      brickFace(formwork, f.point(l, depth), f.point(r, depth), hi, lintel, lo, { scale: 2.4 });
    }
  };
  const cap = top + 2.61;
  blade(front, w - 8.5, w - 7.62, 3.58, cap, 1.47);
  blade(front, w - 5.41, w, 3.58, cap, 1.47);
  blade(front, w - 7.62, w - 5.41, top - 0.46, cap, 1.47);
  hotelGlass(glass, front, w - 7.62, w - 5.41, 3.58, top - 0.46, 2, 9, 0.32);
  front.band(w - 8.64, w + 0.14, cap, cap + 0.16, 1.61, bronze, -0.38);
  front.band(w - 8.5, w, 0, 3.58, 0.13, stone);
  front.band(w - 5.82, w - 0.61, 0.67, 2.94, 0.18, bronze);
  for (let i = 0; i < 4; i++) {
    const a = w - 5.72 + i * 1.25;
    front.panel(a, a + 1.16, 0.78, 2.85, recess, 0.21, FRONTAGE.shop);
  }
  // Set the two door leaves in a deeper portal under the bowed fascia.
  const centre = w - 8.5 - (w - 13.1) / 8;
  for (const side of [-1, 1]) {
    const x = centre + side * 2.45;
    front.band(x - 0.16, x + 0.16, 0, 3.4, 0.22, silver);
    front.band(x - 0.32, x + 0.32, 2.84, 3.4, 0.43, bronze);
  }
  front.band(centre - 2.77, centre + 2.77, 2.82, 3.07, 0.48, silver);
  const canopy = [[w - 18, 0]];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * i / 20;
    canopy.push([w - 11.4 - 6.6 * Math.cos(a), 1.86 + 2.42 * Math.sin(a)]);
  }
  canopy.push([w - 4.8, 0]);
  for (const [base, high, tone] of [[3.4, 3.58, bronze], [3.58, 4.02, lintel], [4.02, 4.14, silver]]) {
    mass.block(canopy.map(([x, d]) => front.point(x, d)), { base, top: high, tone, soffit: true });
  }

  // Boush looks straight down the stair spine. Carry the glass around
  // its folded shoulders, then step the lantern out under a deep cap.
  const end = face(mass, ring[5], ring[6]);
  const base = sill - 1.84;
  for (let i = 1; i < 8; i++) {
    if (i === 5) continue;
    const f = face(mass, ring[i], ring[i + 1]);
    const short = i === 1 || i === 6;
    f.band(0, f.length, 0, top + 0.32, 0.054, stone, -0.54);
    hotelGlass(glass, f, 0, f.length, 0.69, top - 0.46, short ? 1 : 4, 9, 0.14);
    f.band(-0.12, f.length + 0.12, top - 0.46, top + 0.41, 0.48, precast, -0.62);
  }
  end.band(0, end.length, 0, base, 0.12, bronze);
  for (const l of [0.17, end.length / 2 + 0.042]) {
    const r = l + end.length / 2 - 0.212;
    end.band(l, r, 0, lobby, 0.18, stone);
    brickFace(bricks, end.point(l, 0.18), end.point(r, 0.18), lobby, masonry[1], 0.42);
    blade(end, l, r, lobby, base, 0.56);
  }
  end.band(0, end.length, lobby - 0.26, lobby, 0.69, precast);
  end.band(0, end.length, 0, 0.42, 0.22, cornice);
  const tower = end.rect(-0.21, end.length + 0.21, 0.94, -6.42);
  mass.block(tower, { base, top: top + 3.82, tone: slate, soffit: true });
  around(mass, tower, (f) => {
    hotelGlass(glass, f, 0, f.length, base, top + 3.82, 7, 4, 0.11);
    for (let j = 0; j < 7; j += 2) {
      const x = j * f.length / 7;
      f.band(x, x + 0.105, base, top + 3.82, 0.39, bronze, 0.12);
    }
  });
  for (const [y, h, d, tone] of [[3.82, 4.04, 2.04, bronze], [4.04, 4.59, 2.34, lintel], [4.59, 4.74, 2.45, slate]]) {
    end.band(-d, end.length + d, top + y, top + h, d + 0.94, tone, -6.42 - d);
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
