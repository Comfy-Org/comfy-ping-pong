import { murrayCenter } from './MurrayCenter.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';
import { firstBaptist } from './FirstBaptist.js';

const { masonry, windows, slate, lintel, silver, bronze, precast, cornice, sky, roofs, lancet, patina } = FRONTAGE;

// Paired top lights on the aluminium ribbon windows. Mullions run
// through the turn at the same spacing as the short facets.
function ribbon({ panel, band }, l, r, sill, head, n, depth = 0) {
  band(l, r, sill - 0.09, head + 0.09, depth + 0.065, silver);
  for (let j = 0; j < n; j++) {
    const a = l + j * (r - l) / n, b = a + (r - l) / n;
    panel(a + 0.041, b - 0.041, sill, head, lancet, depth + 0.09, sky);
  }
  panel(l, r, head - 0.42, head - 0.36, silver, depth + 0.116);
}

// Long industrial footprints off Tulip Lane. Give the occupied ends
// taller, divided windows and the service walls a raised loading lintel.
function hallFace(f, top, street, seed) {
  const { length: w, band, panel } = f;
  band(0, w, top - 0.42, top + 0.18, 0.38, precast, -0.22);
  band(0, w, top + 0.18, top + 0.33, 0.42, slate, -0.25);
  if (w < 3.5) return;
  const n = Math.max(1, Math.round(w / 6.28)), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch, half = pitch * 0.39;
    const door = street && j === Math.floor(n / 2);
    band(j * pitch, j * pitch + 0.38, 0, top - 0.42, 0.2, masonry[2]);
    band(j * pitch, (j + 1) * pitch, 0, 0.59, 0.08, cornice);
    if (door) {
      shopWindows(f, x, 2 * half, true);
      band(x - half - 0.29, x + half + 0.29, 3.35, 3.62, 1.83, patina);
    } else if (!street && (j + seed) % 4 === 1 && pitch > 5.1) {
      panel(x - half, x + half, 0, 4.12, slate, 0.14, windows[3]);
      for (let k = 1; k < 8; k++) panel(x - half, x + half, k * 0.52, k * 0.52 + 0.051, silver, 0.17);
      band(x - half - 0.24, x + half + 0.24, 4.12, 4.42, 0.43, lintel);
    } else windowBay(f, x, half * 1.84, 0.99, 2.94, seed + j, 0, 4);
    windowBay(f, x, half * 1.84, 5.13, top - 6.27, j, 0, 4);
    band(x - half, x + half, top - 1.14, top - 0.89, 0.26, lintel);
  }
}

const halls = new Map([
  // Edge facing Bute or Brambleton, depth of the roof monitor, eaves, brick.
  [407246539, [0, 39, 9.42, 1]],
  [407246546, [3, 37, 8.74, 3]],
  [407246550, [1, 21, 8.22, 0]],
  [407246564, [0, 33, 9.2, 2]],
]);

function tulipHall(mass, bricks, { ring }, [front, depth, top, tint]) {
  brickBlock(mass, bricks, ring, top, masonry[tint]);
  around(mass, ring, (f, i) => hallFace(f, top, i === front, i));
  const { rect, length: w, band } = face(mass, ring[front], ring[front + 1]);
  // The two broad ends rise above the adjacent sheds in steps.
  if (w > 22) {
    for (let i = 0; i < 3; i++) {
      const y = top + 0.33 + i * 0.58, a = w * (0.12 + i * 0.12);
      band(a, w - a, y, y + 0.46, 0.18, masonry[tint], -0.52);
      band(a - 0.12, w - a + 0.12, y + 0.46, y + 0.58, 0.31, precast, -0.65);
    }
  }
  const roof = rect(w * 0.24, w * 0.76, -3, -depth);
  mass.block(roof, { base: top, top: top + 1.18, tone: slate });
  around(mass, roof, ({ length, panel }) => {
    const n = Math.round(length / 2.3);
    for (let j = 0; j < n; j++) panel(j * length / n + 0.065, (j + 1) * length / n - 0.065,
      top + 0.14, top + 1.05, lancet, 0.05, sky);
  });
  mass.loft(roof, rect(w * 0.5 - 0.05, w * 0.5 + 0.05, -3, -depth), top + 1.18, top + 2.62, roofs[1], { cap: true });
  band(w * 0.5 - 0.14, w * 0.5 + 0.14, top + 2.62, top + 2.73, -2.83, slate, -depth - 0.17);
}

// Two deep rear wings behind the stepped street facade. Fold the
// canopy around the raised central bay instead of bridging the court.
function poseyOffices(mass, bricks, { ring }) {
  brickBlock(mass, bricks, ring, 8.18, masonry[1]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i < 12) {
      hallFace(f, 8.18, false, i);
      return;
    }
    // The raised bay itself closes both narrow returns. Extruding
    // those faces separately would run their coping through the glass.
    if (i === 13 || i === 15) return;
    const entry = i === 14, h = entry ? 11.16 : 8.97;
    band(0, w, 8.18, h, 0.09, precast, -4.52);
    band(-0.12, w + 0.12, h, h + 0.22, 0.46, slate, -4.75);
    if (w < 4) return;
    if (entry) {
      shopWindows(f, w / 2, w - 0.54, true);
      ribbon(f, 0.4, w - 0.4, 4.26, 10.33, 4, 0.09);
      band(-0.16, w + 0.16, 3.48, 3.84, 2.21, slate);
      for (const a of [0, w - 0.29]) band(a, a + 0.29, 0, h, 0.21, precast);
    } else {
      for (const y of [1.06, 4.99]) ribbon(f, 0.62, w - 0.62, y, y + 2.36, Math.round(w / 1.42));
      band(0, w, 3.66, 4.06, 0.79, lintel);
      for (let j = 1; j < 4; j++) {
        const x = j * w / 4;
        band(x - 0.18, x + 0.18, 0, 8.21, 0.2, masonry[2]);
        band(x - 0.18, x + 0.18, 4.07, 8.21, 0.56, masonry[2]);
      }
    }
  });
}

// The small commercial lot opposite the hall has a narrow dogleg
// at each end. Line the higher bay up with the path on Brambleton
// and keep the low loading wing behind the stepped street parapet.
function poseyShop(mass, bricks, ring, { glass, decks }) {
  const top = 7.56;
  brickBlock(mass, bricks, ring, top, masonry[1]);
  roofSheets(decks, ring, top + 0.032, 6);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i < 4 || i === 7) {
      hallFace(f, top, i === 0, i);
      return;
    }
    if (i === 5) return;
    if (i === 4) {
      const tower = f.rect(0, w, 0, -4.57);
      mass.block(tower, { base: top, top: 9.28, tone: masonry[2], roof: roofs[0] });
      around(mass, tower, ({ length, band, point }) => {
        brickFace(bricks, point(0), point(length), 9.28, masonry[1], top, { scale: 1 });
        band(-0.13, length + 0.13, 8.98, 9.24, 0.17, precast, -0.32);
        band(-0.19, length + 0.19, 9.24, 9.38, 0.21, slate, -0.32);
      });
      shopWindows(f, w / 2, w - 0.51, true);
      lights(glass, f, 0.3, w - 0.3, 4.21, 8.36, 2, bronze);
      for (const y of [5.97, 7.4]) band(0.29, w - 0.29, y, y + 0.12, 0.154, bronze);
      return;
    }
    brickFace(bricks, ring[5], ring[6], top, masonry[2], 0, { scale: 1 });
    for (const y of [0.63, 4.46]) {
      band(0.24, w - 0.24, y - 0.14, y, 0.26, precast);
      lights(glass, f, 0.31, w - 0.31, y, y + 2.52, 4, silver);
      band(0.31, w - 0.31, y + 1.97, y + 2.06, 0.14, silver);
    }
    band(0, w, top - 0.35, top + 0.24, 0.24, precast, -0.42);
    band(-0.14, w + 0.32, top + 0.24, top + 0.37, 0.34, slate, -0.47);
    const canopy = d => f.rect(-2.68, w + 0.1, d, 0);
    mass.loft(canopy(1.78), canopy(0.12), 3.54, 4.11, patina, { cap: true });
    band(-2.68, w + 0.1, 3.38, 3.54, 1.78, bronze, 1.63);
  });
}

// The last footprint straddles the border. Only replace its two
// complete street elevations, keeping the underlying mass intact.
export function eastCorner(mass, bricks, { ring, top }) {
  for (const i of [5, 6]) {
    const f = face(mass, ring[i], ring[i + 1]), { length: w, band } = f;
    brickFace(bricks, ring[i], ring[i + 1], top, masonry[0]);
    const n = Math.round(w / 7.8), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      const tower = j === 0 && i === 6 || j === n - 1 && i === 5;
      const h = tower ? top + 2.88 : top;
      if (tower) {
        band(x - pitch / 2, x + pitch / 2, 3.66, h, 0.42, precast, -6.78);
        shopWindows(f, x, pitch - 0.76, true);
        band(x - pitch / 2, x + pitch / 2, 3.37, 3.66, 1.91, bronze);
        ribbon(f, x - pitch * 0.37, x + pitch * 0.37, 4.13, h - 0.74, 5, 0.43);
      } else {
        for (let k = 0; k < 3; k++) {
          const y = 0.83 + k * 4.19;
          windowBay(f, x, pitch * 0.78, y, 2.85, j + k, 0, 4);
        }
        band(j * pitch, j * pitch + 0.49, 0, top, 0.21, precast);
      }
      band(j * pitch, (j + 1) * pitch, h - 0.42, h, 0.77, lintel, -0.6);
    }
  }
}

export function addEastBrambleton(mass, b, bricks, surfaces) {
  if (b.id === 407247331) murrayCenter(mass, bricks, b.ring, surfaces);
  else if (b.id === 407246527) firstBaptist(mass, bricks, b.ring);
  else if (b.id === 407246552) poseyOffices(mass, bricks, b);
  else if (halls.has(b.id)) tulipHall(mass, bricks, b, halls.get(b.id));
  else if (b.id === 407246542) poseyShop(mass, bricks, b.ring, surfaces);
  else return false;
  return true;
}
