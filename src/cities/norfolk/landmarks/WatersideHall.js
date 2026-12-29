// Inland side of Waterside Drive. The large blind ballroom rises
// behind the open parking deck, with a lower court at the glass roof.
import { strips } from '../plan.js';
import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';

export const garageId = 407402141;

// The drive cuts obliquely across the grid. A full wall strip can
// cover the first metre of the door aprons. Subdivide only the rows
// facing Waterside, keeping the other three sides on the usual grid.
export function garageWalls(ring) {
  const split = Math.ceil(ring[5][1] / 1.25) * 1.25;
  const body = strips(ring).filter(b => b.maxZ <= split);
  const front = strips(ring, { step: 0.25 }).filter(b => b.maxZ > split);
  return body.concat(front);
}

// Large, aligned stone panels on the ballroom and terrace screens.
// Carry the bed joints around corners at the same levels.
function limestone(mass, stone, ring, base, head) {
  mass.block(ring, { base, top: head, tone: t.precast, roof: t.roofs[1], edges: false });
  around(mass, ring, ({ length: w, point, panel, band }) => {
    if (w < 1) return;
    brickFace(stone, point(0), point(w), head, t.exchangeStone, base, { scale: 2.6, rise: base });
    const n = Math.round(w / 3.12);
    for (let i = 1; i < n; i++) {
      const x = i * w / n;
      panel(x - 0.028, x + 0.028, base, head, t.cornice, 0.034);
    }
    for (let y = 15.44; y < head - 0.2; y += 2.16) {
      if (y > base) panel(0, w, y, y + 0.058, t.cornice, 0.044);
    }
    band(0, w, head - 0.2, head, 0.16, t.lintel, -0.28);
  });
}

function louvers(f, l, r, y) {
  f.panel(l, r, y, y + 1.66, t.recess, 0.07);
  for (let j = 0; j < 7; j++) {
    const h = y + 0.15 + j * 0.21;
    f.band(l, r, h, h + 0.09, 0.17, t.windows[1], 0.04);
  }
  const bays = Math.round((r - l) / 1.52);
  for (let i = 0; i <= bays; i++) {
    const x = l + (r - l) * i / bays;
    f.band(x - 0.05, x + 0.05, y, y + 1.66, 0.18, t.cornice);
  }
}

export function ballroom(mass, glass, stone, decks, main, base) {
  const { rect, point } = main;
  const roof = 24.68, court = base + 3.12;
  // Follow the jog in the Martins Lane wall. The east side stops
  // short of the tower, enclosing the terrace under the existing ridge.
  const hall = [[0.5, 0.5], [44, 0.5], [44, 37.33], [6.95, 37.33],
    [6.95, 32.88], [-3.4, 32.88], [-3.4, 8.24], [0.5, 8.24]]
    .map(([x, d]) => point(x, -d));
  limestone(mass, stone, hall, base, roof);
  roofSheets(decks, hall, roof + 0.025, 0);
  around(mass, hall, (f, i) => {
    f.band(0, f.length, roof, roof + 0.45, 0, t.precast, -0.36);
    // Set a second cornice over the tall street elevations, with
    // deep returns framing a recessed strip of paired vents.
    if (i === 0 || i === 5) {
      f.band(0, f.length, roof - 1.06, roof - 0.84, 0.32, t.cornice);
      f.band(0, f.length, roof - 0.84, roof - 0.52, 0.48, t.lintel);
      for (const x of [0, f.length - 1.08]) {
        f.band(x, x + 1.08, base, roof - 1.06, 0.27, t.precast);
      }
    }
    if (i === 0) {
      for (const x of [4, 31]) louvers(f, x, x + 8.5, 21.34);
    }
    if (i === 2 || i === 5) louvers(f, f.length - 10.72, f.length - 2.3, 21.34);
  });

  const deck = [[44, 10], [73, 10], [73, 14.8], [94, 10], [100, 34.6],
    [100, 37.35], [44, 37.35]].map(([x, d]) => point(x, -d));
  mass.block(deck, { base, top: court, tone: t.cornice, roof: t.roofs[2], edges: false });
  roofSheets(decks, deck, court + 0.02, 0);
  // The service screen steps above the roof walk at either end.
  // A low parapet keeps the terrace visible from across the drive.
  for (const [l, r, height] of [[44, 56, 22.3], [56, 78, 18.46], [78, 103, 22.3]]) {
    const wall = rect(l, r, -34.76, -37.44);
    limestone(mass, stone, wall, base, height);
    if (l === 78) louvers(face(mass, wall[2], wall[3]), 1.42, 9.74, 19.94);
  }
  const house = rect(78, 100, -30.96, -34.76);
  mass.block(house, { base: court, top: 21.64, tone: t.cornice, edges: false });
  roofSheets(decks, house, 21.66, 0);
  const screen = face(mass, house[0], house[1]);
  louvers(screen, 1.1, screen.length - 1.1, 18.58);

  // Glazed doors open under a small gabled hood onto the setback.
  const end = face(mass, hall[1], hall[2]);
  lights(glass, end, 18, 25, court, court + 3.27, 5, t.bronze);
  for (const x of [18.2, 24.8]) end.band(x - 0.15, x + 0.15, court, court + 3.38, 3.42, t.bronze, 3.12);
  mass.loft(end.rect(17.56, 25.44, 3.95, 0), end.rect(21.42, 21.58, 3.95, 0),
    court + 3.35, court + 5.24, t.silver, { cap: true, soffit: true });
  // Low banks of grilles on the flat roof, behind the coping.
  for (const d of [5, 12.6, 20.2]) {
    const plant = rect(2.2, 7.7, -d, -d - 5.6);
    mass.block(plant, { base: roof, top: roof + 2.25, tone: t.slate, edges: false });
    around(mass, plant, f => louvers(f, 0.28, f.length - 0.28, roof + 0.32));
    main.band(2, 7.9, roof + 2.25, roof + 2.48, -d + 0.17, t.silver, -d - 5.77);
  }
}

export function stairCentres(width) {
  return [width / 2 - 6.15, width / 2 + 6.15];
}

// Paired gabled stair towers interrupt the long horizontal decks at
// the centre. The glazed landings face the drive, inside the piers.
export function deckStairs(mass, glass, stone, front, first, rise, top) {
  const w = 3.58;
  for (const x of stairCentres(front.length)) {
    const ring = front.rect(x - w, x + w, 0.15, -8.68);
    const eave = top + 2.56;
    const entry = front.rect(x - w, x + w, 0, -8.68);
    mass.block(entry, { top: first - 0.69, tone: t.cornice, edges: false });
    mass.block(ring, { base: first - 0.69, top: eave, tone: t.precast, edges: false, soffit: true });
    const f = face(mass, ring[0], ring[1]);
    const lobby = face(mass, entry[0], entry[1]);
    for (const i of [1, 3]) brickFace(stone, ring[i], ring[(i + 1) % 4],
      eave, t.exchangeStone, top + 0.02, { scale: 1.75 });
    for (let j = 0; j < 5; j++) {
      const y = j ? first + (j - 1) * rise : 0;
      const head = j === 4 ? eave : first + j * rise;
      lights(glass, j ? f : lobby, 0.69, 2 * w - 0.69, y + 0.02, head - 0.38, 4, t.slate, j);
      f.band(0.6, 2 * w - 0.6, head - 0.38, head, 0.11, t.lintel);
    }
    doors(lobby, w, 1.44, t.bronze, 2.9);
    f.band(0.21, 2 * w - 0.21, 3.27, 3.58, 2.1, t.slate);
    f.band(0.1, 2 * w - 0.1, 3.58, 3.7, 2.2, t.silver);
    const pitch = (a, b, d, tone) => mass.loft(front.rect(x - w - d, x + w + d, a, b),
      front.rect(x - 0.08, x + 0.08, a, b), eave, eave + 2.32 + d * 0.5, tone,
      { cap: true, soffit: true });
    pitch(0.52, -9, 0.26, t.silver);
    for (let j = 0; j <= 12; j++) {
      const a = 0.52 - 9.52 * j / 12;
      pitch(a + 0.043, a - 0.043, 0.35, t.lintel);
    }
  }
}
