import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, doors, fanlight } from './NorthTrim.js';

const { masonry, precast, lintel, cornice, roofs, slate, recess, silver, bronze, officeGlass } = FRONTAGE;

// The central three bays of the Granby entrance rise uninterrupted through
// the mezzanine. Keep the piers close to the mapped wall below the canopy.
function portico(mass, glass, f, pitch) {
  const { band, length: w } = f;
  const l = (w - 3 * pitch) / 2, r = w - l;
  for (let i = 0; i < 3; i++) {
    const a = l + i * pitch, x = a + pitch / 2;
    lights(glass, f, a + 0.36, a + pitch - 0.36, 0.04, 8.3, 4, slate, i);
    doors(f, x, 1.14, silver);
    for (const y of [3.1, 4.8, 6.4]) band(a, a + pitch, y, y + 0.075, 0.115, silver);
    for (const s of [-1, 1]) {
      bar(mass, f, x, 7.72, x + s * 1.12, 6.46, 0.09, 0.15, lintel);
      bar(mass, f, x, 5.2, x + s * 1.12, 6.46, 0.09, 0.15, lintel);
    }
  }
  for (let i = 0; i <= 3; i++) {
    const x = l + i * pitch;
    band(x - 0.51, x + 0.51, 0, 1.13, 0.21, slate);
    band(x - 0.45, x + 0.45, 1.13, 3.47, 0.19, precast);
    band(x - 0.45, x + 0.45, 3.47, 8.3, 0.61, lintel);
  }
  band(l - 0.48, r + 0.48, 3.47, 3.8, 2.46, slate);
  band(l - 0.48, r + 0.48, 3.8, 3.89, 2.51, silver);
  band(l - 0.57, r + 0.57, 8.3, 9.48, 0.68, precast);
  band(l - 0.72, r + 0.72, 9.48, 9.78, 0.84, lintel);
}

// Pale stone shoulders either side of the longer vertical lights. On
// the short elevations the centre carries right up into the attic.
function towerFace(glass, formwork, f, base, top, bays, attic = false) {
  const { length: w, band, point, panel } = f;
  const pitch = w / bays, rows = attic ? 2 : 13, rise = (top - base - 0.84) / rows;
  brickFace(formwork, point(0), point(w), top, lintel, base, { scale: 1.8 });
  for (let j = 0; j < bays; j++) {
    const a = j * pitch, b = a + pitch;
    const tall = bays > 1 && Math.abs(j - (bays - 1) / 2) <= 1;
    const inset = tall ? 0.52 : 0.63;
    if (tall) panel(a, b, base, top - 0.49, slate, 0.03, officeGlass[0]);
    for (let k = 0; k < rows; k++) {
      const y = base + k * rise;
      const through = tall && k !== 0;
      const sill = y + (through ? 0.07 : 0.68);
      const head = y + rise - (tall ? 0.055 : 0.77);
      lights(glass, f, a + inset, b - inset, sill, head, 2, silver, j + k);
      if (through && (k === 5 || k === 10)) panel(a, b, y - 0.25, y + 0.28, cornice, 0.09);
    }
    if (tall || j === (bays + 3) / 2 || j === 1 || j === bays - 1) {
      const half = tall ? 0.49 : 0.38;
      band(a - half, a + half, base, top - 0.26, tall ? 0.42 : 0.26, lintel);
    }
  }
  if (!attic && bays > 1) {
    const l = (w - 3 * pitch) / 2;
    for (const k of [5, 10]) {
      const y = base + k * rise;
      for (const a of [0, w - l]) band(a, a + l, y - 0.24, y + 0.14, 0.34, precast);
    }
  }
  band(0, w, top - 0.84, top - 0.59, 0.27, cornice);
  band(-0.18, w + 0.18, top - 0.59, top, 0.56, lintel);
}

function granbyTower(mass, glass, decks, formwork, { ring, top }) {
  const lobby = 9.1, shoulder = top - 13, attic = top - 5.4;
  mass.block(ring, { top: lobby, tone: precast, edges: false });
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i === 2) {
      band(0, w / 3, 0, 1.13, 0.123, slate);
      band(2 * w / 3, w, 0, 1.13, 0.123, slate);
    } else band(0, w, 0, 1.13, 0.123, slate);
    band(0, w, 8.58, lobby, 0.38, lintel);
    if (w < 3) return;
    const bays = i === 2 ? 9 : Math.round(w / 5);
    const pitch = w / bays;
    for (let j = 0; j < bays; j++) {
      if (i === 2 && j >= 3 && j <= 5) continue;
      const a = j * pitch, b = a + pitch;
      lights(glass, f, a + 0.44, b - 0.44, 1.13, 5.16, 3, silver, j);
      lights(glass, f, a + 0.44, b - 0.44, 5.54, 8.33, 3, silver, j + 1);
      band(a, b, 5.16, 5.54, 0.17, lintel);
      band(a, a + 0.41, 1.13, 8.58, 0.19, lintel);
      band(b - 0.41, b, 1.13, 8.58, 0.19, lintel);
    }
    if (i === 2) portico(mass, glass, f, pitch);
  });

  // Straighten the shallow jogs above the City Hall storefronts. The
  // narrow returns on Granby still run all the way up to the shoulders.
  const shaft = [...ring.slice(0, 6), ring[9], ring[10]];
  mass.block(shaft, { base: lobby, top: shoulder, tone: lintel, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, shaft, shoulder + 0.02, 2);
  around(mass, shaft, (f, i) => {
    if (f.length < 3) return;
    const bays = f.length < 5 ? 1 : i === 6 ? 11 : 9;
    towerFace(glass, formwork, f, lobby, shoulder, bays);
  });

  const front = face(mass, ring[2], ring[3]);
  const box = (a, b, near, far) => front.rect(a, b, -near, -far);
  const upper = box(0, front.length, 2.1, 42);
  mass.block(upper, { base: shoulder, top: attic, tone: lintel, roof: roofs[1], edges: false });
  around(mass, upper, f => towerFace(glass, formwork, f, shoulder, attic, 9, true));
  roofSheets(decks, upper, attic + 0.02, 0);
  // Low metal slopes flanking the clipped stone gables.
  mass.loft(box(1, 43, 3, 41), box(1, 43, 19, 25), attic, top - 1.1, slate, { cap: true });
  for (const a of [0.6, 41.7]) {
    mass.loft(box(a, a + 2.1, 11, 33), box(a, a + 2.1, 17.5, 26.5), attic, top, precast, { cap: true });
  }
}

// West of Granby, keep the open light courts between the three Plume
// wings. The street elevations have a taller first storey than the courts.
const row = new Map([
  // upper storeys, brick, bay counts on public faces
  [613609601, [6, masonry[1], { 4: 9, 5: 6, 9: 6, 13: 6 }]],
  [613609604, [7, masonry[0], { 0: 9 }]],
  [613609605, [8, masonry[4], { 0: 12, 1: 6 }]],
  [613609606, [2, precast, { 6: 6 }]],
]);

function historicFront(mass, glass, formwork, f, bays, base, top, floors, arches) {
  const { length: w, band, point } = f;
  const pitch = (w - 1.12) / bays, rise = (top - 0.9 - base) / floors;
  brickFace(formwork, point(0), point(w), base, precast, 0, { scale: 1.2 });
  const shops = Math.ceil(bays / 1.5), span = (w - 1.12) / shops;
  for (let j = 0; j < shops; j++) {
    const x = 0.56 + (j + 0.5) * span, r = span * 0.36;
    const door = j === Math.floor(shops / 2);
    const head = base - 0.53 - (arches ? r : 0);
    if (arches) {
      // Stop the semicircles at the spring line to leave the glazing clear.
      for (const [radius, depth, tone] of [[r + 0.13, 0.09, lintel], [r, 0.12, FRONTAGE.windows[0]]]) {
        let cut = f.rect(x - radius, x + radius, depth, 0), y = head;
        for (let k = 1; k <= 8; k++) {
          const theta = k * Math.PI / 16, half = Math.max(0.005, radius * Math.cos(theta));
          const next = f.rect(x - half, x + half, depth, 0), h = head + radius * Math.sin(theta);
          mass.loft(cut, next, y, h, tone);
          cut = next;
          y = h;
        }
      }
      fanlight(mass, f, x, head, r, bronze, 0.16);
    }
    lights(glass, f, x - r, x + r, door ? 0.04 : 0.69, head, 2, bronze, j);
    band(x - r, x + r, 2.48, 2.61, 0.132, bronze);
    if (door) doors(f, x, r, bronze);
    else band(x - r - 0.1, x + r + 0.1, 0.53, 0.69, 0.17, cornice);
  }
  band(0, w, base - 0.33, base, 0.39, lintel);
  for (let j = 0; j < bays; j++) {
    const x = 0.56 + (j + 0.5) * pitch;
    const width = Math.min(1.36, pitch * 0.56);
    for (let k = 0; k < floors; k++) {
      const y = base + k * rise + 0.55;
      sash(glass, f, x, width, y, y + rise - 1, j + 3 * k);
      band(x - width * 0.61, x + width * 0.61, y - 0.16, y, 0.21, lintel);
    }
  }
  const quoins = [0, w - 0.56];
  if (arches && bays === 9) quoins.push(0.28 + 3 * pitch, 0.28 + 6 * pitch);
  for (const x of quoins) {
    band(x, x + 0.56, base, top - 0.7, 0.18, cornice);
    for (let k = 0; k < floors * 3; k++) {
      const y = base + k * rise / 3;
      band(x, x + 0.56, y, y + rise * 0.19, 0.24, precast);
    }
  }
  if (floors > 2) band(0, w, top - rise - 1, top - rise - 0.74, 0.35, precast);
  band(0, w, top - 0.86, top - 0.57, 0.28, cornice);
  band(-0.25, w + 0.25, top - 0.57, top - 0.21, 0.68, lintel);
  band(-0.12, w + 0.12, top - 0.21, top + 0.34, 0.38, precast, -0.2);
}

function historicBlock(mass, bricks, glass, decks, formwork, { ring, id, top }) {
  const [floors, tone, fronts] = row.get(id);
  const arches = id === 613609601;
  const base = arches ? 5.6 : floors === 2 ? 4.1 : 4.8;
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.02, 0);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), top, tone, fronts[i] ? base : 0);
    if (fronts[i]) {
      historicFront(mass, glass, formwork, f, fronts[i], base, top, floors, arches && i !== 5);
      return;
    }
    band(0, w, top - 0.18, top + 0.21, 0.12, cornice, -0.24);
    if (w < 5) return;
    const count = Math.floor(w / 3.4), dy = (top - base - 0.9) / floors;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (let k = 0; k < floors; k++) {
        const y = base + k * dy;
        lights(glass, f, x - 0.53, x + 0.53, y + 0.62, y + dy - 0.51, 1, bronze, k + j);
      }
    }
  });
  // Stair heads behind the street cornices, clear of each open court.
  if (floors > 2) {
    const e = arches ? 5 : 0;
    const f = face(mass, ring[e], ring[e + 1]);
    mass.block(f.rect(3, 9, -3, -7), { base: top, top: top + 2.63, tone: cornice, roof: roofs[1] });
    mass.block(f.rect(2.8, 9.2, -2.8, -7.2), { base: top + 2.63, top: top + 2.97, tone: lintel });
  }
}

// The lower commercial ranges east of the tower. Turn the brick piers
// down the side streets and step the roof back behind the corner parapets.
function plumeRange(mass, bricks, glass, decks, { ring, id, top }) {
  const west = id === 407403026;
  const tone = west ? masonry[3] : masonry[0];
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.02, 0);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (i === (west ? 3 : 6)) return;
    brickFace(bricks, point(0), point(w), top, tone);
    const n = Math.max(1, Math.round(w / 5.4)), pitch = w / n;
    const street = west ? i === 0 || i === 2 : i === 5 || i === 8;
    for (let j = 0; j < n; j++) {
      const a = j * pitch, b = a + pitch;
      const end = j === 0 || j === n - 1;
      const cap = top + (end && street ? 1.08 : 0.32);
      const entry = street && j === Math.floor(n / 2);
      lights(glass, f, a + 0.48, b - 0.48, entry ? 0.03 : 0.64, 3.98, 4, bronze, j);
      if (entry) {
        doors(f, (a + b) / 2, 1.12, bronze);
        band(a, b, 3.05, 3.38, 1.82, slate);
      }
      for (let k = 0; k < 2; k++) {
        const rise = (top - 5.2) / 2, y = 4.88 + k * rise;
        lights(glass, f, a + 0.64, b - 0.64, y, y + rise - 0.95, 3, slate, j + k);
        band(a + 0.51, b - 0.51, y - 0.22, y, 0.19, precast);
      }
      if (end && street) band(a, b, top, cap - 0.32, 0.11, tone, -0.56);
      band(a, b, cap - 0.32, cap, 0.33, lintel, -0.61);
      band(a, a + 0.41, 0, cap - 0.28, 0.18, tone);
    }
    band(0, w, 3.98, 4.36, 0.36, precast);
  });
  const f = face(mass, ring[west ? 2 : 8], ring[west ? 3 : 9]);
  mass.block(f.rect(7, 24, -6, -16), { base: top, top: top + 2.64, tone: cornice, roof: roofs[1] });
  mass.block(f.rect(6.8, 24.2, -5.8, -16.2), { base: top + 2.64, top: top + 2.9, tone: slate });
}

export function cityHallApproach(mass, b, bricks, glass, decks, formwork) {
  if (b.id === 407401854) granbyTower(mass, glass, decks, formwork, b);
  else if (row.has(b.id)) historicBlock(mass, bricks, glass, decks, formwork, b);
  else if (b.id === 407403026 || b.id === 1417436128) plumeRange(mass, bricks, glass, decks, b);
  else return false;
  return true;
}
