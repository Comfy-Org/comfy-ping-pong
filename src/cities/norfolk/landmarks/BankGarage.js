import { FRONTAGE } from '../materials.js';
import { garageDeck } from '../props/Parking.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { precast, lintel, cornice, roofs, slate, silver, recess, tires } = FRONTAGE;
const rect = (l, r, a, b) => [[l, a], [r, a], [r, b], [l, b]];

// The construction aerial of 440 Monticello shows a descending centre
// aisle, open on the south end, between two level parking fields.
function upperDeck(mass, ring, top, rise) {
  const opening = rect(5, 24, 176, 242);
  mass.block(ring, { holes: [opening.slice().reverse()], base: top - 0.39, top, tone: cornice, roof: roofs[2], soffit: true });
  // The uphill edge of each horizontal section sits below the
  // driving surface. Stall dividers follow the grade of the ramp.
  mass.loft(rect(5, 24, 237.2, 242), rect(5, 24, 171.2, 176),
    top - rise, top, roofs[1], { cap: true });
  for (const x of [5.52, 18.18]) {
    for (let i = 0; i <= 20; i++) {
      const z = 180 + i * 2.85;
      const y = top - rise * (z - 176) / 66;
      mass.block(rect(x, x + 5.3, z - 0.06, z + 0.06), { base: y - 0.01, top: y + 0.045, tone: lintel, edges: false });
    }
  }
  for (const x of [5, 24]) {
    for (let j = 0; j < 12; j++) {
      const z = 176 + j * 6;
      mass.block(rect(x - 0.27, x + 0.27, z - 0.26, z + 0.26),
        { base: top - rise, top: top + 1, tone: cornice, edges: false });
    }
    mass.block(rect(x - 0.18, x + 0.18, 175.7, 242.3),
      { base: top + 0.61, top: top + 1.09, tone: precast, edges: false });
  }
  garageDeck(mass, top);
}

// A shaded parking aisle behind the precast frame, with a taller
// ground floor. Keep all the slab returns inside the surveyed wall.
function bays(f, count, top, rise) {
  const { length: w, band, panel } = f;
  const pitch = w / count;
  band(0, w, 0, top - 0.39, -4.7, tires, -5);
  // A low crash wall and recessed mesh close the ground-level
  // openings without bringing the frame forward onto the lawn.
  band(0, w, 0, 0.82, -0.22, cornice, -0.85);
  band(0, w, 0.82, 0.94, -0.12, precast, -0.94);
  band(0, w, 3.62, 4.26, -0.19, slate, -0.81);
  for (let k = 1; k <= 7; k++) {
    const y = top - (7 - k) * rise;
    if (k < 7) band(0, w, y - 0.39, y, -0.28, recess, -4.72);
    band(0, w, y - 0.54, y + 0.63, -0.12, cornice, -0.62);
    panel(0, w, y - 0.27, y + 0.63, precast, -0.09);
    band(0, w, y + 0.63, y + 0.75, -0.04, lintel, -0.66);
    if (k < 7) band(0, w, y + 1.01, y + 1.09, -0.23, silver, -0.31);
  }
  for (let i = 0; i <= count; i++) {
    const x = Math.max(0.51, Math.min(w - 0.51, i * pitch));
    band(x - 0.51, x + 0.51, 0, top + 0.77, 0.14, precast, -1.17);
    band(x - 0.34, x + 0.34, 0, top + 0.78, 0.17, lintel, 0.12);
    band(x - 0.63, x + 0.63, top + 0.78, top + 1.12, 0.28, lintel, -1.24);
    if (i < count) {
      const mid = (i + 0.5) * pitch;
      band(mid - 0.24, mid + 0.24, 0, top - 0.4, -2.56, slate, -3.08);
      band(mid - 0.06, mid + 0.06, 4.36, top, -0.39, silver, -0.51);
      const width = pitch - 0.96;
      for (let j = 0; j <= 24; j++) {
        const t = mid + (j / 24 - 0.5) * width;
        panel(t - 0.039, t + 0.039, 0.92, 3.66, slate, -0.58, silver);
      }
      for (const y of [1.03, 2.56, 3.51]) band(mid - width / 2, mid + width / 2, y, y + 0.09, -0.49, silver, -0.61);
    }
  }
}

// Circulation behind a tall strip of glazing. Give the projecting
// shaft a separate headhouse and a lower, stepped landing roof.
function stair(mass, glass, formwork, footprint, top, rise, height) {
  const head = top + height;
  mass.block(footprint, { top: head, tone: precast, roof: roofs[1] });
  around(mass, footprint, (f, i) => {
    const { length: w, band, point } = f;
    if (i === 0 || i === 1) {
      brickFace(formwork, point(0), point(w), head, precast, 0, { scale: 0.52 });
      const left = w * 0.18, right = w * 0.82;
      for (let k = 0; k < 8; k++) {
        const floor = top - (7 - k) * rise;
        lights(glass, f, left, right, k ? floor : 0.16, k === 7 ? head - 0.49 : floor + rise - 0.24, 4, slate, k);
      }
      for (let j = 0; j <= 4; j++) {
        const x = left + j * (right - left) / 4;
        band(x - 0.064, x + 0.064, 0, head - 0.31, 0.16, silver);
      }
    } else {
      band(0.8, w - 0.8, top + 0.3, head - 0.47, 0.05, slate);
    }
    band(-0.18, w + 0.18, head - 0.33, head, 0.2, lintel, -0.33);
    band(-0.42, w + 0.42, head, head + 0.16, 0.45, silver, -0.44);
  });
  const f = face(mass, footprint[0], footprint[1]);
  f.band(0.42, f.length - 0.42, head, head + 0.95, -0.67, cornice, -3.07);
  f.band(0.3, f.length - 0.3, head + 0.95, head + 1.11, -0.55, lintel, -3.19);
}

export function bankGarage(mass, glass, formwork, { ring, top }) {
  const rise = (top - 4.8) / 6;
  const north = face(mass, ring[5], ring[6]);
  const east = face(mass, ring[7], ring[8]);
  const south = face(mass, ring[8], ring[0]);
  // Close the party walls behind Monticello Station, leaving the
  // Charlotte lawn and the Bank Street court open to the decks.
  const core = [...ring.slice(0, 5), north.point(0.23, -4.91),
    north.point(north.length, -4.91), ring[7], east.point(0, -4.91), east.point(east.length, -4.91)];
  mass.block(core, { top: top - rise, tone: cornice, roof: recess });
  const end = north.length - 8.1;
  bays(face(mass, ring[5], north.point(end)), 7, top, rise);
  bays(face(mass, ring[7], east.point(east.length - 8)), 4, top, rise);
  stair(mass, glass, formwork, north.rect(end, north.length, 0, -8.1), top, rise, 3.45);
  stair(mass, glass, formwork, east.rect(east.length - 8, east.length, 0, -7.5), top, rise, 2.92);
  upperDeck(mass, ring, top, rise);

  // Enclosed courtyard walls and the small paired lights visible
  // above the Freemason apartments, under a continuous pale coping.
  around(mass, ring, (f, i) => {
    if (i === 5 || i === 7) return;
    const w = f.length;
    f.band(0, w, top - rise - 0.05, top + 1, 0.01, precast, -0.32);
    f.band(0, w, top + 1, top + 1.17, 0.12, lintel, -0.4);
    brickFace(formwork, f.point(0, 0.01), f.point(w, 0.01), top + 1, precast, top - rise, { scale: 0.52 });
  });
  // Continue the top deck lights over the Bank Street roof terrace.
  // Leave the glazed stair and the lower party wall uninterrupted.
  const court = face(mass, ring[6], ring[7]);
  function deckLights(wall, start, count) {
    const pitch = (wall.length - start) / count;
    for (let j = 0; j < count; j++) {
      const x = start + pitch * (j + 0.5);
      const y = top - 2.82;
      lights(glass, wall, x - 1.26, x + 1.26, y, top - 0.7, 3, slate, j);
      wall.panel(x - 1.26, x + 1.26, y + 1.32, y + 1.4, silver, 0.11);
      wall.band(x - 1.36, x + 1.36, y - 0.12, y, 0.2, lintel);
    }
  }
  deckLights(south, 0, 14);
  deckLights(court, 8.1, 9);
  const west = face(mass, ring[2], ring[3]);
  west.band(8, 19, top, top + 2.58, -0.37, precast, -5.4);
  west.band(7.8, 19.2, top + 2.58, top + 2.81, -0.17, lintel, -5.6);
}
