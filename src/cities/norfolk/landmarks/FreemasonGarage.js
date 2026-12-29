import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { deckRows } from '../props/Parking.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';

const { bronze, cornice, lintel, masonry, precast, recess, roofs, silver, slate, tires } = FRONTAGE;
const pitch = 3.18, deck = 5 * pitch;

// The uppermost ramp climbs south between two turning aisles. Cut the
// actual slab away so the lower floor is visible from the hotel.
function ramp(mass, { band, rect }) {
  const left = 10.7, right = 18.2, start = 21, end = 72;
  const strip = d => rect(left, right, -d, -d - 0.24);
  mass.loft(strip(start), strip(end - 0.24), deck - pitch, deck, roofs[1], { cap: true });
  for (const x of [left - 0.36, right]) {
    band(x, x + 0.36, deck - pitch, deck + 0.84, -start, cornice, -end);
    band(x - 0.05, x + 0.41, deck + 0.84, deck + 1, -start, lintel, -end);
  }
  band(left - 0.36, right + 0.36, deck, deck + 1, -start + 0.34, precast, -start);
  return rect(left, right, -start, -end).reverse();
}

// The concrete frame steps in at the loading court. A second row of
// piers stands behind the open bays, with brick infill only at grade.
function bays(bricks, { band, point, length }, start) {
  const count = Math.max(1, Math.round((length - start) / 8.1));
  const span = (length - start) / count;
  for (let j = 0; j < count; j++) {
    const l = start + span * j, r = l + span;
    band(l, l + 0.57, 0, deck + 1.12, 0.13, precast, -0.89);
    if (span < 4) continue;
    band(l + 0.57, r, 0, pitch - 0.32, -0.13, masonry[1], -0.52);
    brickFace(bricks, point(l + 0.57, -0.13), point(r, -0.13), pitch - 0.32, masonry[1], 0);
    if (j) band(l, l + 0.56, pitch, deck - 0.36, -4.2, roofs[1], -4.88);
  }
  for (let k = 0; k <= 5; k++) {
    const y = k * pitch;
    band(start, length, y - (k ? 0.38 : 0), y + 0.66, 0.055, precast, -0.26);
    band(start, length, y + 0.66, y + 0.8, 0.1, lintel, -0.31);
    if (!k) continue;
    band(start, length, y + 1.015, y + 1.08, 0.04, slate, -0.05);
    for (let j = 0; j < count; j++) {
      const x = start + (j + 0.5) * span;
      band(x - 0.05, x + 0.05, y + 0.79, y + 1.02, 0.02, slate, -0.04);
    }
  }
}

export function freemasonDeck(mass, bricks, f, ring) {
  // Stop at the rear of the shops. A full slab through the street
  // wing would slice across the two dormers and the entrance arch.
  const slab = [...ring.slice(0, 9), f.point(0, -6.85), f.point(39.22, -6.85),
    f.point(39.22, -16), f.point(41.57, -16)];
  const well = ramp(mass, f);
  mass.block(f.rect(4, 33, -6.91, -87), { top: deck - pitch - 0.4, tone: tires });
  for (let k = 1; k <= 5; k++) {
    const y = pitch * k;
    mass.block(slab, { base: y - 0.36, top: y, tone: recess, roof: k === 5 ? roofs[0] : slate,
      holes: k === 5 ? [well] : [], soffit: true, edges: false });
  }
  around(mass, ring, (wall, i) => {
    if (i >= 8 && i < 15) return;
    bays(bricks, wall, i === 15 ? 7.64 : 0);
  });
  // The upper landing and the offset stair leave three banks of bays.
  deckRows(mass, f, deck, [[2.05, 13, 26], [21.83, 21, 18], [33.62, 27, 20]]);
}

// On Madison Mews the stair stands one bay behind the apartments.
// Carry three tall lights up between brick blades to a pale lantern.
export function mewsTower(mass, bricks, glass, ring, decks) {
  const link = face(mass, ring[13], ring[14]);
  link.band(0, link.length, 0, deck + 0.66, 0, cornice, -4.6);
  brickFace(bricks, ring[13], ring[14], deck + 0.66, masonry[0]);
  for (let k = 0; k < 3; k++) windowBay(link, 3.2, 2.82, 5.16 + k * 3.62, 2.56, k, 0, 3);
  const f = face(mass, ring[15], ring[0]);
  const { band, point, rect } = f;
  const w = 7.64, depth = 7.85, shoulder = 19.42, crown = 22.35;
  const outline = rect(0, w, 0, -depth);
  mass.block(outline, { top: shoulder, tone: masonry[2] });
  around(mass, outline, (side, i) => {
    const { length, band, point } = side;
    if (i === 0) return;
    const base = i === 3 ? deck + 0.66 : deck;
    band(0, length, base, shoulder, 0.09, masonry[1], -0.2);
    brickFace(bricks, point(0, 0.09), point(length, 0.09), shoulder, masonry[1], i === 3 ? 0 : base);
    if (i === 2) side.panel(2.1, 4.3, deck, deck + 2.62, bronze, 0.14);
  });
  for (const x of [0, w - 0.79]) {
    band(x, x + 0.79, 0, shoulder, 0.12, masonry[2], -0.67);
    brickFace(bricks, point(x, 0.12), point(x + 0.79, 0.12), shoulder, masonry[2], 0, { scale: 1 });
  }
  brickFace(bricks, point(0.79), point(w - 0.79), 5.87, masonry[1]);
  lights(glass, f, 2.36, 5.28, 0.08, 2.94, 2, bronze);
  band(2, 5.64, 2.98, 3.21, 1.07, lintel);
  lights(glass, f, 1.09, w - 1.09, 3.55, 5.38, 3, bronze);
  for (let k = 0; k < 9; k++) {
    const y = 5.87 + k * (shoulder - 5.87) / 9;
    lights(glass, f, 0.79, w - 0.79, y, y + (shoulder - 5.87) / 9, 3, silver, k);
  }
  for (let i = 0; i <= 3; i++) {
    const x = 0.79 + (w - 1.58) * i / 3;
    band(x - 0.066, x + 0.066, 5.84, shoulder, 0.24, lintel, 0.09);
  }
  // The lantern stands on a flared sill. Set the four banks of
  // glass behind the corner posts and carry the brackets out from
  // the intervening piers to the underside of the projecting roof.
  const rim = d => rect(-d, w + d, d, -depth - d);
  mass.loft(rim(0.12), rim(0.42), shoulder, shoulder + 0.23, precast, { soffit: true });
  mass.block(rim(0.42), { base: shoulder + 0.23, top: shoulder + 0.46, tone: lintel });
  mass.block(rim(-0.46), { base: shoulder + 0.46, top: crown, tone: recess });
  around(mass, outline, (side, i) => {
    const n = i % 2 ? 3 : 4, step = (side.length - 0.58) / n;
    const inset = face(mass, side.point(0, -0.39), side.point(side.length, -0.39));
    for (let j = 0; j <= n; j++) {
      const x = 0.29 + j * step;
      const half = j === 0 || j === n ? 0.29 : 0.17;
      side.band(x - half, x + half, shoulder + 0.46, crown, 0.08, precast, -0.49);
      const brace = d => side.rect(x - 0.11, x + 0.11, d, 0.05);
      mass.loft(brace(0.16), brace(0.88), crown - 0.82, crown, lintel, { soffit: true });
      if (j === n) continue;
      lights(glass, inset, x, x + step, shoulder + 0.46, crown - 0.23, 1, lintel, j);
      inset.band(x, x + step, crown - 1.08, crown - 1, 0.14, silver, 0);
    }
    side.band(0, side.length, crown - 0.23, crown, 0.19, lintel, -0.48);
  });
  mass.block(rim(0.94), { base: crown, top: crown + 0.19, tone: lintel, soffit: true });
  mass.block(rim(0.99), { base: crown + 0.19, top: crown + 0.36, tone: slate,
    holes: [rim(0.67).reverse()], soffit: true, edges: false });
  roofSheets(decks, rim(0.68), crown + 0.21, 0, 0.81);
}
