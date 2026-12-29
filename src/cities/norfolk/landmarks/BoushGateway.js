import { shingleHip } from './FreemasonJoinery.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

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

// On Brambleton the two lights of each room sit behind the face brick.
// Return the masonry into the reveals and line up the six floors with
// the dark glazed strips between stacks.
function roomStack(glass, bricks, f, l, r, base, sill, tone) {
  const { point, band, panel } = f;
  const lay = (a, b, y, h) => {
    band(a, b, y, h, 0.69, tone, 0.18);
    brickFace(bricks, point(a, 0.69), point(b, 0.69), h, tone, y, { offset: -b, rise: y - base });
  };
  const mid = (l + r) / 2, rise = (sill - base) / 6;
  band(l, r, base, sill, 0.24, bronze, -0.2);
  for (const [a, b] of [[l, l + 0.84], [mid - 0.26, mid + 0.26], [r - 0.84, r]]) lay(a, b, base, sill);
  for (const [a, b] of [[l + 0.84, mid - 0.26], [mid + 0.26, r - 0.84]]) {
    const x = (a + b) / 2;
    for (let j = 0; j < 6; j++) {
      const floor = base + j * rise, y = floor + 0.72, head = y + 1.93;
      lay(a, b, floor, y);
      lay(a, b, head, floor + rise);
      for (const u of [a, x]) {
        glass.panel(point(u + 0.055), point(u + (b - a) / 2 - 0.055),
          y + 0.065, head - 0.065, recess, 0.31, j % 3 ? sky : FRONTAGE.hotelGlass[1]);
      }
      panel(a, b, y + 0.51, y + 0.59, bronze, 0.37);
      band(a - 0.05, b + 0.05, y - 0.095, y, 0.78, cornice, 0.23);
    }
  }
}

// The stepped end on Duke has a projecting stair core between two
// glazed returns. Keep the wall tight to the survey at the narrow walk.
function dukeEnd(mass, glass, bricks, formwork, ring, lobby, sill, top) {
  for (let i = 14; i < 23; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    const { length: w, point, band } = f;
    const stair = i >= 19 && i <= 21;
    const solid = stair || w < 3;
    const shoulder = stair ? top + 1.52 : top;
    band(0, w, 0, lobby, 0.04, bronze, -0.08);
    band(-0.046, 0.045, 0, 4.12, 0.064, bronze, -0.09);
    if (i === 21) {
      lights(glass, f, 0.28, w - 0.28, 0.03, 3.48, 2, bronze);
      band(0.28, w - 0.28, 2.46, 2.58, 0.12, silver);
    } else if (i === 20) {
      lights(glass, f, 0.59, w - 0.59, 0.19, 3.78, 6, bronze);
      band(0.59, w - 0.59, 2.65, 2.8, 0.11, silver);
    } else if (!solid) lights(glass, f, 0.28, w - 0.28, 0.47, 3.91, Math.ceil(w / 1.4), bronze);
    band(0, w, 4.12, lobby, 0.48, precast, -0.14);
    if (solid) {
      const high = i === 20 ? sill : shoulder;
      band(0, w, lobby, high, 0.24, stone, -0.13);
      brickFace(formwork, point(0, 0.24), point(w, 0.24), high, lintel, lobby, { scale: 2.4 });
      if (high < shoulder) hotelGlass(glass, f, 0, w, high, shoulder, 6, 2, 0.32);
    } else {
      const strip = i === 15 ? 2.67 : w;
      hotelGlass(glass, f, 0, strip, lobby, sill, Math.ceil(strip / 1.41), 6, 0.14);
      if (strip < w) roomStack(glass, bricks, f, strip, w, lobby, sill, masonry[0]);
      hotelGlass(glass, f, 0, w, sill, top, Math.ceil(w / 1.33), 2, 0.56);
    }
    const overhang = stair ? 1.14 : 0.85;
    band(-overhang, w + overhang, shoulder - 0.52, shoulder, overhang, lintel, -0.47);
    if (!stair) band(-overhang, w + overhang, shoulder, shoulder + 0.14, overhang, slate, -0.47);
  }
  const core = face(mass, ring[20], ring[21]);
  core.band(0, core.length, top, top + 1.43, 0, roofs[1], -3.32);
  core.band(-1.14, core.length + 1.14, top + 1.43, top + 1.66, 1.14, slate, -3.54);
}

// A tall screened enclosure rises above the low roof housings at the
// west end. Stagger the two banks and turn the louvres around the sides.
function plantRoom(mass, decks, formwork, front, top) {
  const high = top + 4.96;
  const shell = front.rect(-15.6, 5.8, -6.9, -17.1);
  mass.block(shell, { base: top, top: high, tone: slate, roof: roofs[1] });
  roofSheets(decks, shell, high + 0.035, 0);
  around(mass, shell, ({ point, band, length: w }, i) => {
    const a = i % 2 ? 1.48 : 5.46;
    const b = w - (i % 2 ? 2.18 : 3.23);
    for (const [l, r] of [[0, a], [b, w]]) {
      band(l, r, top, high, 0.41, lintel);
      brickFace(formwork, point(l, 0.41), point(r, 0.41), high, lintel, top, { scale: 1.84 });
    }
    band(a, b, top, top + 2.39, 0.22, precast);
    for (let j = 0; j < 8; j++) {
      const y = top + 2.39 + j * 0.31;
      band(a, b, y, y + 0.14, 0.24, bronze);
    }
    band(-0.49, w + 0.49, high, high + 0.15, 0.49, silver, -0.45);
  });
  front.band(-13.4, 2.6, high, high + 1.14, -8.28, slate, -15.5);
}

// The paired windows sit between projecting brick piers. Recess the
// vertical glass slots at the two penthouse floors as well as below.
export function residenceInn(mass, bricks, { ring, top }, { glass, formwork, decks }) {
  const front = face(mass, ring[0], ring[1]);
  const lobby = 5.24, sill = top - 7.1;
  const wing = (f, from, to, count, entry) => {
    const { point, band, panel } = f;
    const pitch = (to - from) / count;
    band(from, to, 0, lobby, 0.012, slate, -0.2);
    for (let j = 0; j < count; j++) {
      const l = from + j * pitch, r = l + pitch, bay = l + pitch * 0.31;
      const brick = f === front ? masonry[0] : masonry[j % 2];
      if (f === front && j !== entry) {
        lights(glass, f, l + 0.18, r - 0.18, 0.31, 3.86, 6, bronze, j);
        band(l + 0.18, r - 0.18, 2.35, 2.48, 0.11, silver);
        band(l, l + 0.36, 0, lobby, 0.16, stone);
      } else if (f !== front && j === 3) {
        // Keep the glazing flush where the York walk draws tight to the bow.
        for (let i = 0; i < 9; i++) {
          const a = l + i * pitch / 9;
          glass.panel(point(a + 0.07), point(a + pitch / 9 - 0.07), 0.45, 3.74, recess, 0.031, sky);
        }
      } else {
        shopWindows(f, l + pitch / 2, pitch - 0.64, j === entry);
        band(l, l + 0.62, 0, lobby, 0.15, stone);
      }
      if (f === front) {
        // Pale lintels across the narrow paired lights end at the
        // continuous dark glass of the two upper floors.
        const rise = (sill - lobby) / 6;
        band(l, bay, lobby, sill, 0.12, bronze, -0.22);
        for (let k = 0; k < 6; k++) {
          const y = lobby + k * rise;
          band(l, bay, y, y + 0.51, 0.33, precast, 0.09);
          for (let i = 0; i < 2; i++) {
            const half = (bay - l) / 2, a = l + i * half;
            glass.panel(point(a + 0.064), point(a + half - 0.064), y + 0.59, y + rise - 0.08,
              recess, 0.18, officeGlass[(k + i) % 4]);
          }
          band(l, bay, y + 1.43, y + 1.52, 0.26, silver, 0.11);
        }
        band((l + bay) / 2 - 0.08, (l + bay) / 2 + 0.08, lobby, sill, 0.36, lintel, 0.1);
        roomStack(glass, bricks, f, bay, r, lobby, sill, brick);
      } else {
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
  // The last surveyed edge continues the long front to Duke,
  // falling back just thirteen centimetres at the corner.
  const west = -face(mass, ring[23], ring[0]).length;
  const rooms = 5, east = w - 8.5;
  wing(front, west, east, rooms, rooms - 1);
  dukeEnd(mass, glass, bricks, formwork, ring, lobby, sill, top);
  roofSheets(decks, hotelFootprint(ring), top + 0.035, 0);
  plantRoom(mass, decks, formwork, front, top);
  const york = face(mass, ring[8], ring[9]);
  wing(york, 0, york.length, 4, 2);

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
  const centre = east - (east - west) / (2 * rooms);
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
  // Seat the clock on a broad plinth straddling both roof pitches.
  mass.block(square(2.49), { base: 10.4, top: 11.96, tone: slate });
  mass.loft(square(2.58), square(2.12), 11.96, 12.37, roofs[1], { soffit: true });
  mass.block(square(2.12), { base: 12.37, top: 13.36, tone: precast });
  mass.block(tower, { base: 13.36, top: 18.67, tone: lintel });
  for (const y of [13.36, 15.72, 18.49]) {
    mass.block(square(2.17), { base: y, top: y + 0.24, tone: precast, soffit: true });
  }
  around(mass, tower, ({ band, panel, rect }) => {
    for (const x of [0.24, 3.62]) band(x - 0.13, x + 0.13, 13.6, 18.49, 0.13, precast);
    band(0.59, 3.27, 13.83, 15.51, 0.022, recess);
    for (let i = 0; i < 8; i++) {
      const y = 13.83 + i * 0.21;
      mass.loft(rect(0.59, 3.27, 0.14, 0), rect(0.59, 3.27, 0.04, 0), y, y + 0.145, precast);
    }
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
  mass.loft(square(2.26), square(1.83), 18.73, 19.05, slate, { cap: true, soffit: true });
  const centre = point(14, -17);
  for (const [x, z] of octagon(1.66)) {
    const post = octagon(0.21).map(([u, v]) => [x + u - centre[0], z + v - centre[1]]);
    mass.block(post, { base: 19.05, top: 21.03, tone: lintel, edges: false });
  }
  mass.block(octagon(2.04), { base: 21.03, top: 21.31, tone: lintel, soffit: true });
  const cap = [[2.13, 21.31], [1.79, 21.53], [1.62, 22.04], [1.29, 22.42], [0.76, 22.68], [0.18, 22.87]];
  for (let i = 1; i < cap.length; i++) {
    const [r, y] = cap[i - 1], [s, h] = cap[i];
    mass.loft(octagon(r), octagon(s), y, h, slate, { soffit: i === 1, cap: i === cap.length - 1 });
  }
  mass.block(square(0.089), { base: 22.87, top: 23.74, tone: bronze });
}

// At the fork the old bank has one tall order of lights around the
// bowed front. Only the long straight returns have two rows of sashes.
function bankLight(glass, f, x, width, sill, head, door = false) {
  const { band, point, panel } = f;
  const l = x - width / 2, r = x + width / 2;
  band(l - 0.1, r + 0.1, sill, head, 0.105, precast);
  glass.panel(point(l), point(r), sill + 0.07, head - 0.07, recess, 0.12, officeGlass[2]);
  for (const t of [l, r]) band(t - 0.046, t + 0.046, sill, head, 0.18, lintel);
  if (!door) band(l - 0.13, r + 0.13, sill - 0.12, sill, 0.22, lintel);
  const rows = Math.round((head - sill) / 0.44);
  for (let j = 1; j < rows; j++) {
    const y = sill + j * (head - sill) / rows;
    const h = j === Math.ceil(rows / 2) ? 0.045 : 0.016;
    panel(l, r, y - h, y + h, lintel, 0.14);
  }
  for (let j = 1; j < 4; j++) {
    const t = l + j * width / 4, d = door && j === 2 ? 0.046 : 0.016;
    panel(t - d, t + d, sill, head, lintel, 0.146);
  }
}

// Four freestanding shafts carry the flat canopy. The landing, column
// bases and stair all fit between the recessed doors and the mapped lip.
function portico(mass, glass, front, back) {
  const { point, band, length: w } = front;
  const end = 0.57, pitch = (w - 2 * end) / 3;
  for (let i = 0; i < 3; i++) {
    const d = i * 0.31;
    // Clip the toe where the diagonal walk grazes the first tread.
    const inset = 0.04 + d * 0.25;
    const tread = front.rect(inset, w - inset, -0.04 - d, -3.24);
    if (i === 0) tread.splice(0, 1, point(inset, -0.41), point(0.46, -0.04));
    mass.block(tread, { base: i * 0.16, top: (i + 1) * 0.16, tone: precast, edges: false });
    const x = end + (i + 0.5) * pitch;
    bankLight(glass, back, x, 1.48, 0.48, 3.05, true);
    bankLight(glass, back, x, 1.48, 3.32, 5.74);
    back.band(x - 0.84, x + 0.84, 3.05, 3.32, 0.135, lintel);
    back.band(x - 0.74, x + 0.74, 0.48, 0.76, 0.16, lintel);
    for (const t of [x - 0.13, x + 0.13]) back.band(t - 0.027, t + 0.027, 1.26, 1.78, 0.21, bronze);
  }
  const circle = (x, d, r, n) => Array.from({ length: n }, (_, j) => {
    const a = j * 2 * Math.PI / n;
    return point(x + r * Math.cos(a), d - r * Math.sin(a));
  });
  for (let j = 0; j <= 3; j++) {
    const x = end + pitch * j;
    const shaft = r => circle(x, -1.05, r, 16);
    band(x - 0.36, x + 0.36, 0.48, 0.71, -0.69, lintel, -1.41);
    mass.loft(shaft(0.345), shaft(0.26), 0.71, 0.89, precast, { cap: true });
    mass.loft(shaft(0.26), shaft(0.19), 0.89, 6.22, lintel);
    mass.loft(shaft(0.195), shaft(0.32), 6.22, 6.57, lintel);
    band(x - 0.35, x + 0.35, 6.57, 6.72, -0.7, lintel, -1.4);
    back.band(x - 0.16, x + 0.16, 0.48, 6.72, 0.22, lintel);
  }

  band(0, w, 6.72, 6.91, -0.54, lintel, -3.79);
  band(0.08, w - 0.08, 6.91, 7.64, -0.64, precast, -4.15);
  band(-0.22, w + 0.22, 7.64, 7.88, -0.28, lintel, -4.25);
  // Open groups of turned balusters between the solid parapet sections.
  band(0, w, 7.88, 8.07, -0.49, lintel, -0.98);
  for (let j = 0; j <= 3; j++) {
    const x = end + pitch * j;
    band(Math.max(0, x - 0.78), Math.min(w, x + 0.78), 8.07, 8.59, -0.53, lintel, -0.94);
    if (j === 3) break;
    for (let k = 1; k <= 4; k++) {
      const turn = r => circle(x + 0.78 + (pitch - 1.56) * k / 5, -0.73, r, 8);
      mass.loft(turn(0.095), turn(0.054), 8.07, 8.41, lintel);
      mass.loft(turn(0.054), turn(0.103), 8.41, 8.59, lintel);
    }
  }
  band(-0.05, w + 0.05, 8.59, 8.73, -0.46, lintel, -1.02);
}

// The centre of each bay is a chord wide enough for a flat sash.
// Turn the brick on either side of it, keeping the mapped end points.
function bankBow(a, control, b) {
  const arc = [];
  for (let i = 0; i < 3; i++) {
    for (const fraction of [0, 0.13, 0.87]) {
      const t = (i + fraction) / 3;
      arc.push(a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * control[k] + t * t * b[k]));
    }
  }
  return [...arc, b];
}

function bankWall(mass, bricks, glass, f, curved, pier) {
  const { length: w, point, band } = f;
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0, masonry[2], -0.48);
    brickFace(bricks, point(l), point(r), h, masonry[0], y, { offset: l, rise: y });
  };
  if (pier) {
    wall(0, w, 0.48, 6.32);
    return;
  }
  const inset = face(mass, point(0, -0.34), point(w, -0.34));
  const count = curved ? 1 : Math.round(w / 3.72);
  const width = curved ? 1.43 : 1.49;
  const rows = curved ? [[0.87, 5.74]] : [[0.94, 2.98], [3.93, 5.95]];
  let last = 0;
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * w / count;
    const l = x - width / 2 - 0.1, r = x + width / 2 + 0.1;
    wall(last, l, 0.48, 6.32);
    let base = 0.48;
    for (const [sill, head] of rows) {
      wall(l, r, base, sill);
      bankLight(glass, inset, x, width, sill, head);
      band(l - 0.04, r + 0.04, sill - 0.12, sill, 0.09, lintel, -0.35);
      mass.loft(f.rect(l, r, 0.04, -0.36), f.rect(l - 0.11, r + 0.11, 0.04, -0.36),
        head, head + 0.24, precast, { soffit: true });
      base = head;
    }
    wall(l, r, base, 6.32);
    last = r;
  }
  wall(last, w, 0.48, 6.32);
}

export function lawBuilding(mass, bricks, glass, { ring }, shingles) {
  const front = face(mass, ring[3], ring[4]);
  const back = face(mass, ring[2], ring[5]);
  const east = bankBow(ring[0], front.point(-4.12, -4.14), ring[2]);
  const west = bankBow(ring[5], front.point(13.73, -4.01), ring[7]);
  const shell = [...east, ...west, ...ring.slice(8)];
  const eave = 7.34;
  // Miter the planks of the cornice at each change of direction.
  const outline = d => shell.map(([x, z], i) => {
    const normal = ([a, b]) => {
      const len = Math.hypot(a - x, b - z);
      return [(b - z) / len, (x - a) / len];
    };
    const [u, v] = normal(shell.at(i - 1)), [a, b] = normal(shell[(i + 1) % shell.length]);
    const scale = d / (1 - u * a - v * b);
    return [x + (a - u) * scale, z + (b - v) * scale];
  });
  mass.block(outline(-0.44), { top: 6.32, tone: recess });
  mass.block(outline(0.09), { top: 0.48, tone: cornice });
  around(mass, shell, (f, i) => {
    if (i === east.length - 1) {
      brickFace(bricks, ring[2], ring[5], 6.32, masonry[0], 0.48);
      f.band(0, f.length, 0.48, 6.32, 0, masonry[2], -0.48);
      return;
    }
    const curved = i < east.length + west.length - 1;
    const bay = i < east.length ? i : i - east.length;
    bankWall(mass, bricks, glass, f, curved, curved && bay % 3 !== 1);
    if (curved && bay % 3 === 0 && bay > 0) {
      f.band(-0.13, 0.13, 0.48, 6.34, 0.18, lintel, -0.05);
      f.band(-0.18, 0.18, 6.02, 6.34, 0.24, precast, -0.05);
    }
  });
  for (const [y, top, d, tone] of [[6.32, 6.51, 0.27, lintel], [6.51, 7.01, 0.18, precast],
    [7.01, 7.18, 0.34, cornice], [7.18, eave, 0.54, lintel]]) {
    mass.block(outline(d), { base: y, top, tone, soffit: true, edges: false });
  }
  portico(mass, glass, front, back);

  const side = face(mass, ring[8], ring[9]);
  // Fan the front hips into a rounded ridge under the clock base.
  const crest = shell.slice(0, -3).map((_, i) => {
    const a = Math.PI * i / (shell.length - 4);
    return side.point(14 + 0.4 * Math.cos(a), -22 - 0.4 * Math.sin(a));
  });
  crest.push(side.point(13.6, -11), side.point(14.4, -11), side.point(14.4, -20));
  const foot = outline(0.47);
  const breakLine = foot.map(([x, z], i) => [x + (crest[i][0] - x) * 0.12, z + (crest[i][1] - z) * 0.12]);
  mass.loft(foot, breakLine, eave, 7.67, slate);
  mass.loft(breakLine, crest, 7.67, 11.68, slate, { cap: true });
  shingleHip(shingles, foot, breakLine, eave, 7.67);
  shingleHip(shingles, breakLine, crest, 7.67, 11.68);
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

// The two recesses have different widths. Keep the bronze door pair
// the same size and take up the difference in the fixed sidelights.
function schoolEntry(mass, bricks, glass, f, l, r) {
  const { band, point, rect } = f;
  const x = (l + r) / 2;
  const back = -1.24;
  const pane = (a, b, y, top, tone) => glass.panel(point(a), point(b), y, top, recess, back + 0.034, tone);
  band(l, r, 0, 3.8, back, bronze, -1.32);
  band(l, r, 3.8, 4.39, 0.24, stone, -1.27);
  for (const side of [-1, 1]) {
    const jamb = side < 0 ? l : r;
    const u = jamb - side * 0.085;
    const ends = [point(u, 0.31), point(u, back)];
    if (side > 0) ends.reverse();
    band(jamb - 0.085, jamb + 0.085, 0, 4.28, 0.35, precast, -1.3);
    brickFace(bricks, ...ends, 3.37, masonry[4], 0.42, { rise: 0.42 });
    const mid = x + side * 0.51;
    const left = side < 0 ? l + 0.14 : x + 1.09;
    const right = side < 0 ? x - 1.09 : r - 0.14;
    pane(left, right, 0.45, 2.56, sky);
    pane(left, right, 2.7, 3.32, officeGlass[2]);
    band(left - 0.04, right + 0.04, 0, 0.4, back + 0.16, precast, back);
    pane(mid - 0.42, mid + 0.42, 0.29, 2.43, officeGlass[1]);
    pane(mid - 0.46, mid + 0.46, 2.7, 3.32, sky);
    band(mid - 0.46, mid + 0.46, 0.05, 0.24, back + 0.06, silver, back);
    band(mid - 0.46, mid + 0.46, 0.94, 1.05, back + 0.081, bronze, back);
    const pull = x + side * 0.16;
    for (const y of [0.87, 1.34]) band(pull - 0.02, pull + 0.02, y, y + 0.04, back + 0.17, silver, back);
    band(pull - 0.02, pull + 0.02, 0.85, 1.4, back + 0.18, silver, back + 0.14);
  }
  band(l, r, 2.56, 2.7, back + 0.11, bronze, back);
  band(x - 1.04, x + 1.04, 0, 0.036, back + 0.23, silver, back);

  // Fold the green metal over a shallow hip. Suspend the outer
  // corners from the brick piers, leaving the walk open below.
  const a = l - 0.62, b = r + 0.62;
  band(a, b, 3.39, 3.56, 2.35, bronze, -1.25);
  band(l + 0.09, r - 0.09, 3.36, 3.4, 2.23, cornice, back);
  for (let i = 1; i < 6; i++) {
    const u = l + i * (r - l) / 6;
    band(u - 0.023, u + 0.023, 3.34, 3.37, 2.23, bronze, back);
  }
  band(a - 0.05, b + 0.05, 3.56, 3.67, 2.43, patina, -0.14);
  mass.loft(rect(a, b, 2.39, -0.1), rect(l + 0.36, r - 0.36, 0.17, -0.1),
    3.67, 4.12, patina, { cap: true });
  for (let i = 0; i <= 8; i++) {
    const seam = (u, d) => rect(u - 0.017, u + 0.017, d + 0.04, d - 0.14);
    mass.loft(seam(a + (b - a) * i / 8, 2.39), seam(l + 0.36 + (r - l - 0.72) * i / 8, 0.17),
      3.68, 4.15, patina, { cap: true, soffit: true });
  }
  for (const u of [l - 0.35, r + 0.35]) {
    band(u - 0.103, u + 0.103, 4.52, 4.84, 0.43, bronze, 0.28);
    const tie = d => rect(u - 0.037, u + 0.037, d + 0.075, d - 0.075);
    mass.loft(tie(2.28), tie(0.38), 3.64, 4.69, bronze);
  }
}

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
      schoolEntry(mass, bricks, glass, f, l, r);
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
