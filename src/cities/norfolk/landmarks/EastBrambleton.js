import { WALK } from '../frame.js';
import { STREET } from './Podium.js';
import { murrayCenter } from './MurrayCenter.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';
import { firstBaptist } from './FirstBaptist.js';

const { masonry, windows, slate, lintel, silver, bronze, precast, cornice, sky, roofs, lancet, patina } = FRONTAGE;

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

// The two deep wings share a low roof. Step the front bar up over
// them, cutting back the glazing between the original brick jambs.
function poseyOffices(mass, bricks, { ring }, { glass, decks }) {
  const top = 8.18;
  const front = ring.slice(12);
  const walls = ring.slice(0, 12);
  for (const i of [12, 14, 16]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const lobby = i === 14;
    const { length: w, point, band } = f;
    const inset = lobby ? 0.8 : 0.43;
    const a = point(0.29, -inset), b = point(w - 0.29, -inset);
    walls.push(ring[i], point(0.29), a, b, point(w - 0.29), ring[i + 1]);
    const bay = face(mass, a, b);
    if (lobby) {
      lights(glass, bay, 0, bay.length, 0.04, 3.56, 4, bronze);
      bay.band(0, bay.length, 2.43, 2.54, 0.12, bronze);
      lights(glass, bay, 0, bay.length, 3.6, top, 4, silver, 2);
      band(-0.36, w + 0.36, 3.36, 3.62, 2.87, slate, -inset);
      band(-0.36, w + 0.36, 3.62, 3.77, 2.87, lintel, -inset);
      for (const x of [0, w - 0.29]) band(x, x + 0.29, 0, top, 0.1, precast);
      continue;
    }
    const pitch = bay.length / 4;
    for (let j = 0; j < 4; j++) {
      const l = j * pitch, r = l + pitch;
      for (const y of [0.82, 4.68]) {
        lights(glass, bay, l, r, y, y + 2.61, 3, bronze, i + j);
        bay.band(l, r, y + 1.95, y + 2.04, 0.11, bronze);
        bay.band(l, r, y - 0.14, y, inset + 0.12, precast);
      }
      if (j) {
        bay.band(l - 0.23, l + 0.23, 0, top, inset + 0.12, masonry[2]);
        brickFace(bricks, bay.point(l - 0.23, inset + 0.12), bay.point(l + 0.23, inset + 0.12),
          top, masonry[2], 0, { scale: 1 });
      }
    }
    band(0, w, 3.51, 3.79, 0.63, lintel, -inset);
    band(0, w, 3.79, 3.93, 0.58, slate, -inset);
  }
  brickBlock(mass, bricks, walls, top, masonry[1]);
  roofSheets(decks, ring, top + 0.03, 12);
  for (let i = 0; i < 12; i++) hallFace(face(mass, ring[i], ring[i + 1]), top, false, i);

  // Close the narrow returns with a continuous parapet. The lantern
  // above the vestibule is glazed on three sides, back to the roof.
  const bar = [ring[0], ring[11], ...front];
  mass.block(bar, { base: top, top: 8.92, tone: precast, soffit: true });
  roofSheets(decks, bar, 8.96, 2);
  around(mass, bar, ({ band, length }) => {
    band(-0.34, length + 0.34, 8.34, 8.55, 0.34, lintel, -0.11);
    band(-0.24, length + 0.24, 8.92, 9.13, 0.24, slate, -0.42);
  });
  const door = face(mass, ring[14], ring[15]);
  const crown = door.rect(0, door.length, 0, -7.83);
  mass.block(crown, { base: 8.92, top: 10.94, tone: slate });
  around(mass, crown, (f, i) => {
    const { length: w, band } = f;
    if (i !== 2) lights(glass, f, 0.22, w - 0.22, 9.12, 10.79, i ? 5 : 4, silver, i);
    band(-0.47, w + 0.47, 10.79, 11.06, 0.47, precast, -0.54);
    band(-0.5, w + 0.5, 11.06, 11.19, 0.5, slate, -0.56);
  });
  roofSheets(decks, crown, 10.99, 0);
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

// The eastern service wall crosses the walk limit. Cut that one corner
// back far enough to finish the coping and keep the full Tulip entrance.
export function eastCorner(mass, bricks, { glass, decks }, ring, shadows) {
  const cut = ([x, z]) => {
    const limit = WALK.maxX - 0.7;
    return [limit, z + (ring[0][1] - z) * (limit - x) / (ring[0][0] - x)];
  };
  const walls = [cut(ring[7]), cut(ring[1]), ...ring.slice(1)];
  const top = 4.82;
  mass.block(walls, { top, tone: lintel, roof: roofs[1] });
  roofSheets(decks, walls, top + 0.035, 7);
  around(mass, walls, ({ point, length: w, band }, i) => {
    brickFace(bricks, point(0), point(w), top, lintel, 0, { scale: 1.86 });
    band(0, w, top - 0.17, top + 0.21, 0.13, lintel, -0.38);
    band(-0.14, w + 0.14, top + 0.21, top + 0.31, 0.18, patina, -0.43);
    if (w < 6 || i === 0 || i === 8) return;
    const [x, z] = point(w / 2);
    const [a, b] = point(0);
    shadows.pad(x, STREET, z, w - 0.6, 0.19, Math.atan2(b - z, x - a), 1.8);
  });

  // The loading door is on the long wall left of the recessed shop.
  const dock = face(mass, ring[4], ring[5]);
  const right = dock.length - 0.62, left = right - 3.71;
  dock.band(left - 0.16, right + 0.16, 0, 3.94, 0.08, slate);
  dock.panel(left, right, 0, 3.78, patina, 0.1, FRONTAGE.wilsonSage);
  for (let y = 0.32; y < 3.78; y += 0.32) dock.panel(left, right, y, y + 0.022, patina, 0.12);
  dock.band(left - 0.3, right + 0.3, 3.94, 4.19, 0.23, lintel);
  dock.band(0, left - 0.16, 0, 0.34, 0.08, cornice);

  // A single shallow folded canopy aligned with the step in the plan.
  // Its deep end shades the glass doors without posts in the walk.
  const entry = face(mass, ring[2], ring[3]);
  const { band, length: w } = entry;
  const hood = d => entry.rect(-0.38, w + 0.14, d, -0.22);
  mass.loft(hood(2.64), hood(0.16), 4.43, 4.97, patina, { cap: true, soffit: true });
  band(-0.38, w + 0.14, 4.22, 4.43, 2.64, patina, -0.1);
  band(w - 6.13, w, 0, 4.22, 0.042, slate);
  lights(glass, entry, w - 6, w - 0.14, 0.04, 3.41, 6, silver);
  band(w - 6, w - 0.14, 2.42, 2.54, 0.13, silver);
  band(w - 6.13, w, 3.41, 4.22, 0.25, patina);
  for (const a of [0, 5.86, w - 6.46]) band(a, a + 0.32, 0, 4.22, 0.29, lintel);
  lights(glass, entry, 1.49, 4.39, 0.78, 2.86, 3, patina);
  const [x, z] = entry.point(w / 2, 0.88);
  shadows.pad(x, STREET, z, w - 0.4, 1.88, Math.atan2(ring[2][1] - ring[3][1], ring[3][0] - ring[2][0]), 1.26, 0.42);

  // Turn the higher office bays around the avenue corner, then drop
  // to high industrial lights above the uninterrupted warehouse walls.
  for (const i of [5, 6]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const pitch = f.length / 8;
    for (let j = 0; j < 8; j++) {
      const a = pitch * j, b = a + pitch;
      if (i === 6 && j === 0) {
        lights(glass, f, 0.42, b - 0.32, 0.06, 3.64, 5, silver);
        f.band(0.42, b - 0.32, 2.43, 2.54, 0.12, patina);
        f.band(-0.19, b, 3.64, 3.89, 2.31, patina);
        continue;
      }
      const office = i === 6 ? j < 3 : j >= 6;
      const sill = office ? 0.84 : 2.78, head = office ? 3.64 : 4.06;
      const inset = office ? 0.36 : 0.86;
      lights(glass, f, a + inset, b - inset, sill, head, 4, patina, j);
      f.band(a + inset, b - inset, sill - 0.14, sill, 0.22, precast);
      f.band(a, a + 0.27, 0, top, 0.17, lintel);
      f.band(a, b, 0, 0.37, 0.09, cornice);
      if (office) {
        f.band(a, b, 3.64, 3.89, 1.08, patina);
        f.band(a, b, 2.89, 2.98, 0.12, patina);
      }
    }
  }
  const front = face(mass, ring[6], ring[7]);
  const office = front.rect(0, front.length * 3 / 8, 0, -11.45);
  mass.block(office, { base: top, top: 5.86, tone: lintel });
  roofSheets(decks, office, 5.89, 0);
  around(mass, office, ({ band, length }) => {
    band(-0.24, length + 0.24, 5.74, 6.04, 0.25, patina, -0.38);
  });
  // Parallel low roof lights over the deep, windowless middle of the shed.
  for (const depth of [15, 26]) {
    const roof = front.rect(5, 42, -depth, -depth - 7.4);
    mass.loft(roof, front.rect(5, 42, -depth, -depth - 0.17), top, 6.24, roofs[2], { cap: true });
    const light = face(mass, roof[0], roof[1]);
    lights(glass, light, 0.13, light.length - 0.13, 5.04, 5.9, 22, silver);
    light.band(-0.09, light.length + 0.09, 5.91, 6.24, 0.16, patina, -0.13);
  }
}

export function addEastBrambleton(mass, b, bricks, surfaces) {
  if (b.id === 407247331) murrayCenter(mass, bricks, b.ring, surfaces);
  else if (b.id === 407246527) firstBaptist(mass, bricks, b.ring, surfaces);
  else if (b.id === 407246552) poseyOffices(mass, bricks, b, surfaces);
  else if (halls.has(b.id)) tulipHall(mass, bricks, b, halls.get(b.id));
  else if (b.id === 407246542) poseyShop(mass, bricks, b.ring, surfaces);
  else return false;
  return true;
}
