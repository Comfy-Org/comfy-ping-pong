// The blocks on either side of Boush between Brooke and Plume.
// Surveyed outlines stay at grade. Setbacks, slab edges and projecting
// window walls start above the shopfronts.
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { bronze, hotelGlass, masonry, lintel, silver, recess, slate, roofs, cornice, precast, stone } = FRONTAGE;

function block(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, edges: false, roof: roofs[1], soffit: base > 0 });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// The bronze mirror bands turn vertically at both chamfers and at
// the raised entrance bay. Keep their reflections in the tower batch.
function mirrors(glass, { point }, a, b, y, high, out, row) {
  const count = Math.max(1, Math.round((b - a) / 1.54));
  const pitch = (b - a) / count;
  for (let j = 0; j < count; j++) {
    const x = a + j * pitch;
    glass.panel(point(x + 0.023), point(x + pitch - 0.023), y, high,
      row === 0 ? bronze : FRONTAGE.windows[(row + j) % 4 ? 2 : 0], out, hotelGlass[row < 4 ? 0 : 3]);
  }
}

export function townPoint(mass, formwork, glass, decks, { ring, top }) {
  block(mass, ring.filter((_, i) => ![1, 4, 7].includes(i)), 0, top, bronze, decks);
  const podium = 4.7, pitch = (top - podium - 0.9) / 10;
  // The survey splits the long west elevation at a small change in
  // alignment. Use one centreline for its chamfer-to-chamfer frontage.
  const west = face(mass, ring[6], ring[8]);
  const mid = west.length / 2;
  function wall(f, a, b, corner) {
    const { band, point } = f;
    brickFace(formwork, point(a), point(b), top, hotelGlass[0], 0, { scale: 1.8 });
    const n = Math.ceil((b - a) / 6);
    for (let j = 0; j < n; j++) {
      const l = a + (b - a) * j / n, r = a + (b - a) * (j + 1) / n;
      mirrors(glass, f, l + 0.24, r - 0.24, 0.24, 4.06, 0.065, 0);
      band(l, l + 0.24, 0, podium, 0.18, bronze);
      band(l + 0.24, r - 0.24, 3.1, 3.23, 0.12, bronze);
    }
    for (let k = 0; k < 10; k++) {
      const y = podium + pitch * k;
      const margin = corner ? 0.08 : 0.77;
      mirrors(glass, f, a + margin, b - margin, y, y + pitch - (corner ? 0.11 : 1.54),
        corner ? 0.22 : 0.07, k);
      if (!corner) band(a + margin, b - margin, y - 0.12, y, 0.15, bronze);
    }
    if (!corner) {
      band(a, b, 3.91, 4.13, 0.36, bronze);
      band(a, b, 0, 0.28, 0.19, bronze);
    }
    if (corner) {
      for (const x of [a, b - 0.16]) band(x, x + 0.16, podium, top, 0.32, bronze);
    }
    band(a, b, top - 0.25, top + 0.07, 0.21, bronze);
  }
  wall(west, 0, mid - 2.55, false);
  wall(west, mid + 2.55, west.length, false);
  // One continuous opening across the small survey jogs on Plume.
  for (const [a, b] of [[0, 2], [2, 3], [3, 5], [5, 6], [8, 9], [9, 0]]) {
    const f = face(mass, ring[a], ring[b]);
    wall(f, 0, f.length, a === 5 || a === 8);
  }

  const { band, rect } = west;
  for (const x of [mid - 2.62, mid + 2.41]) band(x, x + 0.21, podium, top, 0.94, bronze);
  band(mid - 2.56, mid + 2.56, podium, top, 0.86, masonry[2]);
  for (let i = 0; i < 10; i++) {
    const y = podium + i * pitch;
    mirrors(glass, west, mid - 1.94, mid + 1.94, y, y + pitch - 0.08, 0.91, i);
  }
  lights(glass, west, mid - 2.46, mid + 2.46, 0, podium, 5, bronze);
  band(mid - 3.3, mid + 3.3, 4.21, podium, 2.04, bronze);
  // The small clipped gable continues back as a red ridge above the
  // centre riser. The flat roof is exposed on both sides of it.
  mass.loft(rect(mid - 2.56, mid + 2.56, 0.86, -13), rect(mid - 1.52, mid + 1.52, 0.86, -13),
    top, top + 1.52, masonry[2], { cap: true });
  const eaves = rect(mid - 8, mid + 8, -5, -11);
  block(mass, eaves, top, top + 1.7, bronze);
  mass.loft(rect(mid - 8.2, mid + 8.2, -4.72, -11.28), rect(mid - 8.2, mid + 8.2, -7.7, -8.3),
    top + 1.7, top + 3.21, masonry[0], { cap: true, soffit: true });
}

// Short return on Plume beside the tower.
export function plumeAnnex(mass, bricks, glass, decks, { ring, top }) {
  block(mass, ring, 0, top, masonry[2], decks);
  around(mass, ring, (f, i) => {
    if (i === 3) return;
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), top, masonry[2]);
    const n = Math.round(w / 3.6);
    for (let j = 0; j < n; j++) {
      const l = j * w / n, r = (j + 1) * w / n;
      lights(glass, f, l + 0.31, r - 0.31, 0.41, 3.88, 2, bronze, j);
      for (const y of [4.64, 7.69]) lights(glass, f, l + 0.51, r - 0.51, y, y + 2.11, 2, bronze, j);
    }
    band(0, w, 4.06, 4.32, 0.23, precast);
    band(0, w, top - 0.57, top, 0.38, cornice);
  });
}

// The two parking buildings share an open section. Span each floor
// between piers, with a deep setback to the dark core. The larger
// structure has a stone shop base and a diagonal glazed stair tower.
export function boushDeck(mass, formwork, glass, decks, { id, ring, top }) {
  const city = id === 407402959;
  const floors = city ? 6 : 3;
  const podium = city ? 5.86 : 3.54;
  const rise = (top - podium) / floors;
  const core = city
    ? [[-270, 616], [-244, 615], [-242, 657], [-267, 659]]
    : [[-336, 628], [-326, 628], [-326, 664], [-337, 664]];
  const wall = city ? lintel : precast;
  block(mass, core, 0, top - 0.3, recess);
  // Dark soffits and a floor just inside the open bays give the
  // leading edges depth even when outside the shadow camera.
  block(mass, ring, 0, 0.075, slate);
  const slab = y => block(mass, ring, y - 0.39, y, recess);
  for (let i = 0; i < floors; i++) slab(podium + i * rise);
  block(mass, ring, top - 0.39, top, recess, decks);
  const side = city ? face(mass, ring[3], ring[4]) : face(mass, ring[9], ring[10]);
  const rows = city ? [1, 12, 17.4, 28.4, 33.8, 44.8] : [1, 12, 17.4];
  const spaces = Math.floor((side.length - 12) / 2.64);
  for (const row of rows) {
    for (let j = 0; j <= spaces; j++) {
      const x = 6 + 2.64 * j;
      const mark = side.rect(x, x + 0.13, -row, -row - 5);
      mass.loft(mark, mark, top, top + 0.043, lintel, { cap: true });
    }
  }

  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    const tower = city ? i < 3 || i === 5 || i === 6 : i === 0 || i === 6 || i === 7 || i === 11 || i === 12;
    const stoneBase = city ? stone : cornice;
    const high = tower ? top + 2.94 : top + 0.92;
    if (tower) {
      // Close the tower faces to the depth of the return walls.
      band(0, w, 0, podium, 0, stoneBase, -0.52);
      band(0, w, podium, top, 0, wall, -0.52);
      brickFace(formwork, point(0), point(w), high, wall, podium);
      const n = Math.max(1, Math.round(w / 4));
      for (let j = 0; j < n; j++) {
        const l = j * w / n, r = (j + 1) * w / n;
        lights(glass, f, l + 0.6, r - 0.6, 0.42, podium - 1.4, 2, bronze);
        for (let k = 0; k < floors; k++) {
          const y = podium + k * rise;
          lights(glass, f, l + 0.52, r - 0.52, y + 0.76, y + rise - 0.39, 3, silver, k);
        }
      }
      band(0, w, top + 0.15, top + 0.45, 0.21, cornice, -0.61);
      band(0, w, high - 0.39, high, 0.21, lintel, -0.64);
      return;
    }
    const n = Math.max(1, Math.round(w / 7.9));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch, r = l + pitch;
      const drive = city ? i === 8 && (j === 3 || j === 4) : i === 3 && j === 1;
      if (!drive && city) {
        band(l, r, 0, podium - 0.39, 0, stoneBase, -0.32);
        brickFace(formwork, point(l), point(r), podium - 0.45, stoneBase);
        lights(glass, f, l + 0.66, r - 0.66, 0.32, 4.06, 4, bronze, j);
      }
      if (drive) band(l, r, podium - 1.6, podium, 0.17, stoneBase);
      if (!city && !drive) {
        band(l, r, 0.07, 0.98, 0.08, precast, -0.26);
        band(l, r, 0.98, 1.12, 0.12, lintel, -0.3);
      }
      band(l, l + 0.62, 0, high, 0.16, wall, -0.7);
      if (city) band(l, l + 0.79, 0, podium, 0.19, stoneBase, -0.74);
      // Narrow supports behind the parapets divide the deep openings.
      band(l + pitch / 2, l + pitch / 2 + 0.3, podium, top, -0.23, cornice, -0.62);
    }
    band(w - 0.56, w, 0, high, 0.16, wall, -0.58);
    for (let k = 0; k <= floors; k++) {
      const y = podium + k * rise;
      band(0, w, y - 0.32, y + 0.87, 0.09, wall, -0.27);
      band(0, w, y + 0.87, y + 0.98, 0.14, silver, -0.33);
    }
    if (city) {
      band(0, w, podium - 0.56, podium, 0.34, stoneBase, -0.42);
      band(0, w, 4.1, 4.36, 0.33, stoneBase, -0.4);
    }
  });
  if (city) {
    block(mass, ring.slice(0, 4), top, top + 2.94, wall, decks);
    block(mass, [ring[5], ring[6], ring[7], [-221.4, 610], [-235.8, 610]], top, top + 2.94, wall, decks);
  } else {
    for (const i of [6, 12]) {
      const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
      block(mass, f.rect(0, f.length, 0, -5.86), top, top + 2.94, wall, decks);
    }
  }
}

// Harbour Place. Keep the stepped faces on the water side. The long
// balcony fronts pivot in pairs towards the channel, with deeper
// shadows under the penthouse eaves than under the typical floors.
export function harbourPlace(mass, bricks, glass, decks, { ring, top }) {
  const cap = top - 3.28, lobby = 4.64, rise = (cap - lobby) / 8;
  block(mass, ring, 0, cap, masonry[2], decks);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    if (w < 2) return;
    brickFace(bricks, point(0), point(w), cap, masonry[2]);
    const bays = Math.max(1, Math.round(w / 5.26));
    for (let j = 0; j < bays; j++) {
      const l = j * w / bays, r = (j + 1) * w / bays;
      lights(glass, f, l + 0.45, r - 0.45, 0.35, lobby - 0.5, 3, bronze, j);
      const balcony = ((i === 2 || i === 4 || i === 6) && j !== 0) ||
        (i === 10 && (j < 3 || j > 5));
      for (let k = 0; k < 8; k++) {
        const y = lobby + k * rise;
        lights(glass, f, l + 0.42, r - 0.42, y + (balcony ? 0.05 : 1.08),
          y + rise - 0.6, 3, bronze, k + j);
        if (!balcony) continue;
        const a = point(l, 1.12), b = point(r, 1.97);
        const slab = [a, b, point(r), point(l)];
        block(mass, slab, y - 0.25, y, cornice);
        const rail = face(mass, a, b);
        rail.band(0, rail.length, y, y + 0.86, 0, masonry[2], -0.19);
        rail.band(0, rail.length, y + 0.86, y + 1.01, 0.05, bronze, -0.23);
        for (const [x, depth] of [[l, 1.12], [r - 0.13, 1.94]]) {
          band(x, x + 0.13, y, y + 1.01, depth, masonry[2]);
        }
      }
    }
    band(0, w, lobby - 0.32, lobby, 0.22, cornice);
    band(0, w, cap - 0.38, cap, 0.42, masonry[0]);
  });
  const water = face(mass, ring[0], ring[9]);
  for (const [l, r, depth, height] of [[2, 18, 2.9, top], [18, 35, 1.6, top + 0.84], [35, 49, 3.5, top]]) {
    const wing = water.rect(l, r, -depth, -23);
    block(mass, wing, cap, height, bronze, decks);
    for (const i of [0, 2]) {
      const f = face(mass, wing[i], wing[i + 1]);
      lights(glass, f, 0, f.length, cap + 0.35, height - 0.33, 9, bronze);
      f.band(0, f.length, height - 0.35, height, 1.85, lintel);
      mass.loft(f.rect(0, f.length, 1.84, -3), f.rect(0, f.length, -1.18, -3),
        height, height + 1.54, cornice, { cap: true });
    }
  }
}

// Compact utility house on the quay. Recess the louvres and roof
// lantern inside the shore outline, including the two clipped corners.
export function quayHouse(mass, bricks, decks, { ring }) {
  const sill = 1.36, eaves = 6.1;
  block(mass, ring, 0, sill, cornice);
  const inset = ring.map(([x, z]) => [x - (x + 324) * 0.06, z - (z - 700) * 0.08]);
  block(mass, inset, sill, eaves, masonry[2], decks);
  around(mass, inset, ({ length: w, point, band, panel }) => {
    if (w < 3) return;
    brickFace(bricks, point(0), point(w), eaves, masonry[2], sill);
    const n = Math.round(w / 3.3);
    for (let j = 0; j < n; j++) {
      const l = j * w / n + 0.42, r = (j + 1) * w / n - 0.42;
      panel(l, r, 2.31, 5.38, recess, 0.04);
      for (let k = 0; k < 8; k++) panel(l, r, 2.45 + 0.36 * k, 2.62 + 0.36 * k, slate, 0.08, silver);
    }
    band(0, w, eaves - 0.33, eaves, 0.12, precast);
  });
  const f = face(mass, ring[0], ring[1]);
  block(mass, f.rect(2, 11, -2.4, -7.4), eaves, 7.1, slate);
  mass.loft(f.rect(1.8, 11.2, -2.2, -7.6), f.rect(2.4, 10.6, -4.6, -5.2), 7.1, 8.45, FRONTAGE.patina, { cap: true, soffit: true });
}
