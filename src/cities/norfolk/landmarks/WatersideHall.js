// Inland side of Waterside Drive. The large blind ballroom rises
// behind the open parking deck, with a lower court at the glass roof.
import { strips } from '../plan.js';
import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';

export const garageId = 407402141;

// Across Atlantic, the driveway takes the middle of three bays.
// Measure the clear opening from the inside faces of the posts.
export const bridgeGarageId = 20199765;
export const bridgeDriveEdge = 13;
export function bridgeDrive(width) {
  const count = 3, post = 0.53, bay = width / count;
  return { count, post, left: bay + post, right: 2 * bay };
}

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

const stairHalf = 3.58;

export function stairCentres(width) {
  return [width / 2 - 6.15, width / 2 + 6.15];
}

export function deckFacades(mass, stone, ring, front, first, rise, top) {
  const [a, b] = stairCentres(front.length);
  for (const [l, r, bays] of [[0, a - stairHalf, 5], [a + stairHalf, b - stairHalf, 1],
    [b + stairHalf, front.length, 5]]) {
    deckFront(mass, stone, face(mass, front.point(l), front.point(r)), first, rise, top, bays);
  }
  for (const west of [false, true]) {
    const drives = deckDrives(ring, west);
    const wall = face(mass, ring[drives.start], ring[drives.end]);
    deckFront(mass, stone, wall, first, rise, top, 3, drives);
    // Follow both sides of the jog where the decks turn inland.
    const start = west ? 7 : 3;
    for (const i of [start, start + 1]) {
      const corner = face(mass, ring[i], ring[i + 1]);
      corner.band(0, corner.length, 0, top + 1.36, 0.04, t.precast, -0.69);
      corner.band(0, corner.length, top + 1.36, top + 1.49, 0.29, t.lintel, -0.69);
    }
  }
}

// Use the surveyed entry and exit axes, including the tighter northern
// lane on Martins. The stones at the street meet these same jambs.
export function deckDrives(ring, west) {
  const [start, end, nodes] = west ? [9, 13, [10, 11, 12]] : [0, 3, [1, 2]];
  const [x, z] = ring[start];
  const axes = nodes.map(i => Math.hypot(ring[i][0] - x, ring[i][1] - z));
  const edges = [axes[0] - 3.16];
  for (let i = 1; i < axes.length; i++) edges.push((axes[i - 1] + axes[i]) / 2);
  edges.push(axes.at(-1) + 3.16);
  return { start, end, axes, edges };
}

// A continuous edge beam carries separate precast guards. The piers
// are circular, set back from the beam and visible through the slots.
function deckFront(mass, stone, f, first, rise, top, bays, drive) {
  const { length: w, point, band } = f;
  const pitch = (w - 0.96) / bays;
  const at = i => 0.48 + pitch * i;
  for (let i = 0; i <= bays; i++) {
    const x = at(i);
    const overDrive = drive && x > drive.edges[0] && x < drive.edges.at(-1);
    const column = Array.from({ length: 12 }, (_, j) => {
      const a = j * Math.PI / 6;
      return point(x + 0.31 * Math.cos(a), -0.38 - 0.31 * Math.sin(a));
    });
    mass.loft(column, column, overDrive ? first : 0, top + 1.29, t.lintel, { cap: true });
    if (i && i < bays) band(x - 0.28, x + 0.28, overDrive ? first : 0, top, -3.53, t.cornice, -4.12);
  }
  for (let k = 0; k < 4; k++) {
    const y = first + k * rise, h = y + (k === 3 ? 1.1 : 0.96);
    const base = y - (k ? 0.56 : 0.8);
    band(0, w, base, y + 0.08, 0.092, t.precast, -0.51);
    brickFace(stone, point(0, 0.092), point(w, 0.092), y + 0.08, t.exchangeStone, base,
      { rise: base, scale: 2.1 });
    band(0, w, base - 0.14, base, -0.35, t.cornice, -1.18);
    band(0, w, y + 0.08, y + 0.16, 0.018, t.cornice, -0.38);
    for (let i = 0; i < bays; i++) {
      const l = i ? at(i) + 0.4 : 0, r = i === bays - 1 ? w : at(i + 1) - 0.4;
      // The end of each precast panel is raked. A broad beam
      // crosses the joint below, with daylight behind the sloping cut.
      const mid = (l + r) / 2, cap = k === 3 ? h + 0.26 : h;
      const reach = k === 3 ? 0.19 : 0.057;
      for (const [a, b, left, right] of [[l, mid - 0.14, l, mid - 0.035],
        [mid + 0.14, r, mid + 0.035, r]]) {
        mass.loft(f.rect(a, b, reach, -0.28), f.rect(left, right, reach, -0.28),
          y + 0.16, cap, t.precast, { cap: true });
        brickFace(stone, point(a, reach), point(b, reach), cap, t.exchangeStone, y + 0.16,
          { offset: a, rise: y + 0.16, scale: 1.83 });
      }
      if (k === 3) {
        // A continuous weathered lip returns above the column heads.
        mass.loft(f.rect(l, r, reach, -0.28), f.rect(l, r, 0.29, -0.38),
          cap, cap + 0.13, t.lintel, { cap: true });
      } else band(l, r, cap, cap + 0.061, 0.086, t.lintel, -0.3);
    }
  }
  // The lower screen turns into the deep transfer beam over the drives.
  const l = drive?.edges[0] ?? w, r = drive?.edges.at(-1) ?? w;
  for (const [a, b] of [[0, l], [r, w]]) {
    if (b - a < 0.8) continue;
    band(a, b, 0, 0.98, -0.1, t.precast, -0.41);
    band(a, b, 0.98, 1.09, -0.075, t.lintel, -0.45);
    for (const h of [1.55, 2.03]) band(a, b, h, h + 0.064, -0.18, t.slate, -0.26);
  }
  if (!drive) return;
  band(l, r, 3.16, first - 0.8, 0.12, t.slate, -1.38);
  band(l, r, 3.68, first - 0.8, 0.16, t.silver, -0.17);
  for (const x of drive.edges) {
    band(x - 0.41, x + 0.41, 0, 0.22, -0.07, t.cornice, -5.4);
    band(x - 0.31, x + 0.31, 0.22, 3.16, -0.24, t.lintel, -1.04);
    band(x - 0.38, x + 0.38, 0.22, 1.06, -1.04, t.precast, -4.5);
    band(x - 0.23, x + 0.23, 1.06, 3.16, -1.04, t.slate, -3.72);
  }
  for (const x of drive.axes) {
    band(x - 1.7, x + 1.7, 2.68, 2.79, -0.69, t.theatreBlock, -0.81);
    for (const a of [x - 1.46, x + 1.46]) band(a, a + 0.046, 2.79, 3.16, -0.72, t.silver, -0.78);
  }
}

// Glazed stair heads with clipped hips. The ridge is shorter than
// the landing, so the end panes fall towards the street as well.
function stairRoof(mass, glass, front, x, y) {
  const hip = (w, a, b) => front.rect(x - w, x + w, a, b);
  const edge = stairHalf + 0.46, half = 0.19, height = 2.12;
  const eaves = hip(edge, 0.86, -9.11), ridge = hip(half, -1.69, -6.56);
  mass.block(eaves, { base: y - 0.33, top: y, tone: t.slate, edges: false, soffit: true });
  mass.loft(hip(edge + 0.08, 0.94, -9.19), eaves, y - 0.13, y, t.silver, { cap: true });
  mass.loft(eaves, ridge, y, y + height, t.patina, { cap: true });
  // The folds land on the same hipped ridge as the side lights.
  const strip = (u, d, w, depth) => front.rect(u - w, u + w, d + depth, d - depth);
  for (const side of [-1, 1]) {
    const a = x + side * edge, b = x + side * half;
    for (const [e, r] of [[0.86, -1.69], [-9.11, -6.56]]) {
      mass.loft(strip(a, e, 0.1, 0.11), strip(b, r, 0.1, 0.11), y, y + height + 0.08, t.silver, { cap: true });
    }
    for (let i = 0; i < 5; i++) {
      const d = -1.69 - i * 4.87 / 4;
      if (i < 4) {
        const pane = u => strip(u, d - 4.87 / 8, 0.032, 4.87 / 8 - 0.046);
        glass.loft(pane(a), pane(b), y + 0.014, y + height + 0.014, t.officeGlass[i % 3]);
      }
      mass.loft(strip(a, d, 0.082, 0.053), strip(b, d, 0.082, 0.053), y, y + height + 0.08, t.silver);
    }
  }
  mass.block(hip(0.26, -1.55, -6.7), { base: y + height, top: y + height + 0.17, tone: t.slate, edges: false });
}

// The two stair cores project past the openings between the floors.
// Leave their glazed landings behind the piers, including at the roof.
export function deckStairs(mass, glass, stone, front, first, rise, top) {
  const w = stairHalf;
  for (const x of stairCentres(front.length)) {
    const eave = top + 3.26;
    const { rect, point, band } = front;
    const l = x - w, r = x + w, a = l + 0.74, b = r - 0.74;
    const shaft = rect(l, r, -0.89, -8.68);
    mass.block(shaft, { top: eave, tone: t.recess, edges: false });
    for (const i of [1, 2, 3]) brickFace(stone, shaft[i], shaft[(i + 1) % 4],
      eave, t.exchangeStone, top + 0.02, { scale: 1.75 });
    for (const [u, v] of [[l, a], [b, r]]) {
      band(u, v, 0, first - 0.69, 0, t.cornice, -1.02);
      const pier = rect(u, v, 0.41, -0.95);
      mass.block(pier, { base: first - 0.69, top: eave, tone: t.precast, edges: false, soffit: true });
      for (const j of [3, 0, 1]) brickFace(stone, pier[j], pier[(j + 1) % 4],
        eave, t.exchangeStone, first - 0.69, { scale: 1.9 });
    }
    const lobby = face(mass, point(a), point(b));
    lights(glass, lobby, 0, b - a, 0.06, first - 0.69, 4, t.slate);
    doors(lobby, (b - a) / 2, 1.44, t.bronze, 2.9);
    band(l + 0.21, r - 0.21, 3.27, 3.58, 2.1, t.slate, -0.89);
    band(l + 0.1, r - 0.1, 3.58, 3.7, 2.2, t.silver, -0.89);
    // Keep the windows on the street side of the floor slabs. The
    // opaque sill wraps both exposed ends of each intermediate landing.
    const width = (b - a) / 4;
    for (let j = 0; j < 4; j++) {
      const y = first + j * rise, head = j === 3 ? eave - 0.42 : y + rise - 0.69;
      band(a, b, y - 0.69, y + 0.16, 0.27, t.lintel, -0.94);
      band(a, b, y + 0.16, y + 0.26, 0.32, t.cornice, -0.94);
      band(a, b, y + 0.26, head, -0.43, t.slate, -0.94);
      for (let k = 0; k < 4; k++) {
        const u = a + k * width;
        glass.panel(point(u + 0.04), point(u + width - 0.04), y + 0.28, head - 0.04,
          t.windows[(j + k) % 3], -0.39, t.sky);
        if (k) band(u - 0.047, u + 0.047, y + 0.26, head, -0.16, t.silver, -0.46);
      }
      band(a, b, head - 0.59, head - 0.51, -0.21, t.slate, -0.45);
    }
    band(l - 0.07, r + 0.07, eave - 0.42, eave - 0.24, 0.56, t.lintel, -8.82);
    stairRoof(mass, glass, front, x, eave);
  }
}
