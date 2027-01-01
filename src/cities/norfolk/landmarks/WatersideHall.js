// Inland side of Waterside Drive. The large blind ballroom rises
// behind the open parking deck, with a lower court at the glass roof.
import { strips } from '../plan.js';
import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, doors } from './NorthTrim.js';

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

// Return the meeting wing around the five tall openings on Martins.
// The polished plinth stops at the jambs, clear of the through walk.
export function meetingFront(mass, glass, stone, decks, ring, terrace) {
  const f = face(mass, ring[2], ring[3]);
  const { point, length: w, band, panel } = f;
  const depth = 0.87, head = 9.74, jamb = 0.73, pitch = (w - 2 * jamb) / 5;
  const core = [...ring.slice(0, 3), point(jamb), point(jamb, -depth),
    point(w - jamb, -depth), point(w - jamb), ...ring.slice(3)];
  mass.block(core, { top: head, tone: t.precast, edges: false });
  mass.block(ring, { base: head, top: terrace, tone: t.precast, edges: false, soffit: true });
  roofSheets(decks, ring, terrace + 0.02, 0);
  brickFace(stone, point(0), point(w), terrace, t.exchangeStone, head, { scale: 2 });
  const back = face(mass, point(0, -depth), point(w, -depth));
  band(0, w, 0, 0.88, 0.024, t.paint[2], -depth);
  for (let i = 0; i <= 5; i++) {
    const x = jamb + i * pitch;
    const l = i ? x - 0.52 : 0, r = i === 5 ? w : x + 0.52;
    band(l, r, 1.07, head, 0.008, t.lintel, -depth);
    brickFace(stone, point(l), point(r), head, t.exchangeStone, 1.07, { scale: 1.5, offset: l });
    for (let k = 1; k <= 9; k++) {
      const y = 0.88 + 0.87 * k;
      panel(l, r, y, y + 0.048, t.cornice, 0.04);
    }
    band(l, r, 0.88, 1.07, 0.032, t.slate, -depth);
    if (i === 5) break;
    const end = x + pitch - 0.52;
    for (const [a, b] of [[0.88, 5.08], [5.71, head]]) {
      lights(glass, back, r, end, a, b, 3, t.patina, i);
      back.panel(r, end, b - 0.82, b - 0.74, t.bronze, 0.13);
    }
    band(r, end, 5.08, 5.71, -0.12, t.precast, -depth);
    band(r, end, 5.56, 5.71, 0.04, t.lintel, -0.14);
    const mid = (r + end) / 2;
    panel(mid - 0.24, mid + 0.24, 11.03, 11.51, t.recess, 0.05);
  }
  for (const [lo, hi, out, tone] of [[head, 10.16, 0.29, t.lintel], [12.29, 12.55, 0.31, t.cornice],
    [12.55, 13.13, 0.59, t.lintel], [13.13, terrace, 0.76, t.precast]]) {
    band(0, w, lo, hi, out, tone);
  }
}

// The high end screens return into the lower roof court. Leave daylight
// between the transverse beams over the service strip beside the glass.
function courtScreen(mass, stone, main, court) {
  const { rect, band } = main;
  const low = court + 1.22, high = 22.3;
  for (const [l, r, h] of [[44, 56, high], [56, 61, 20.34], [61, 78, low], [78, 103, high]]) {
    const wall = rect(l, r, -36.65, -37.44);
    limestone(mass, stone, wall, court, h);
    band(l, r, h, h + 0.16, -36.54, t.lintel, -37.55);
    if (l === 78) louvers(face(mass, wall[2], wall[3]), 1.42, 9.74, 19.94);
  }
  limestone(mass, stone, rect(44, 56, -34.42, -36.65), court, high);
  limestone(mass, stone, rect(55.38, 56, -31.4, -34.42), court, high);
  band(60.34, 61, court, 20.34, -32.17, t.precast, -36.65);
  band(61, 78, court, court + 0.18, -31.16, t.roofs[1], -36.65);
  band(60.34, 78, 19.74, 20.23, -31.3, t.precast, -31.96);
  for (let i = 0; i <= 5; i++) {
    const x = 60.67 + i * 3.4;
    band(x - 0.23, x + 0.23, court, 19.74, -31.37, t.cornice, -31.88);
    band(x - 0.23, x + 0.23, low, 19.98, -36.22, t.precast, -36.73);
    band(x - 0.29, x + 0.29, 19.98, 20.42, -31.22, t.lintel, -37.06);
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
  roofSheets(decks, hall, roof + 0.025, 0, 0.76);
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
    [103, 34.6], [103, 37.44], [44, 37.44]].map(([x, d]) => point(x, -d));
  mass.block(deck, { base, top: court, tone: t.cornice, roof: t.roofs[2], edges: false });
  roofSheets(decks, deck, court + 0.02, 0);
  courtScreen(mass, stone, main, court);
  const house = rect(78, 100, -30.96, -36.65);
  mass.block(house, { base: court, top: 21.64, tone: t.cornice, edges: false });
  roofSheets(decks, house, 21.66, 0);
  const screen = face(mass, house[0], house[1]);
  louvers(screen, 1.1, screen.length - 1.1, 18.58);

  // Extend the warm aggregate terrace up to the glazed end. The
  // paving stops at the service strip and the low concrete upstand.
  const terrace = rect(44, 66.52, -13.2, -31.12);
  roofSheets(decks, terrace, court + 0.055, 0, 1.39, 0, t.stone);

  // Glazed doors open under a small gabled hood onto the setback.
  const end = face(mass, hall[1], hall[2]);
  lights(glass, end, 18, 25, court, court + 3.27, 5, t.bronze);
  const spring = court + 3.35, peak = spring + 3.04;
  for (const x of [18.2, 24.8]) {
    end.band(x - 0.2, x + 0.2, court, spring, 3.48, t.bronze, 3.08);
    end.band(x - 0.38, x + 0.38, court, court + 0.62, 3.66, t.precast, 2.9);
  }
  end.band(17.56, 25.44, spring - 0.19, spring, 4.02, t.bronze, 3.08);
  for (const side of [-1, 1]) {
    const edge = 21.5 + 3.94 * side;
    const fold = x => end.rect(x - 0.12, x + 0.12, 4.12, 0);
    mass.loft(fold(edge), fold(21.5), spring, peak, t.paint[1], { cap: true, soffit: true });
    bar(mass, end, edge, spring, 21.5, peak, 0.18, 4.18, t.bronze);
    bar(mass, end, 21.5, spring, (21.5 + edge) / 2, (spring + peak) / 2, 0.12, 3.93, t.bronze);
  }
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

// The paired stair roofs run all the way to the street gables.
// A recessed triangular light sits inside a deep precast rake at each
// landing. Return the pale standing seams to a common ridge.
function stairRoof(mass, glass, front, x, y) {
  const half = stairHalf + 0.37, rise = 2.98, peak = y + rise;
  const section = (r, a, b) => front.rect(x - r, x + r, a, b);
  const eaves = section(half, 0.82, -9.06);
  mass.block(eaves, { base: y - 0.31, top: y, tone: t.slate, edges: false, soffit: true });
  const roof = (a, b, extra, tone) => mass.loft(section(half + extra, a, b),
    section(0.09, a, b), y, peak + extra, tone, { cap: true });
  // Each pitch spans both rakes. The folded sheets have open ends
  // above the glazing, unlike the solid triangular backing behind it.
  roof(0.31, -8.76, 0, t.slate);
  for (const side of [-1, 1]) {
    const sheet = r => front.rect(x + side * r - 0.09, x + side * r + 0.09, 0.87, -9.11);
    mass.loft(sheet(half), sheet(0.09), y, peak, t.paint[1], { cap: true });
  }
  for (let i = 0; i <= 9; i++) {
    const d = 0.29 - i * 9.02 / 9;
    roof(d + 0.037, d - 0.037, 0.14, t.silver);
  }
  for (const i of [0, 2]) {
    const f = face(mass, eaves[i], eaves[i + 1]);
    const pane = r => f.rect(half - r, half + r, -0.22, -0.28);
    glass.loft(pane(half - 0.15), pane(0.08), y, peak - 0.08, t.officeGlass[1]);
    f.band(0, f.length, y - 0.26, y + 0.15, 0.12, t.lintel, -0.69);
    for (const side of [-1, 1]) {
      const edge = half + side * half;
      bar(mass, f, edge, y, half, peak, 0.42, 0.1, t.lintel);
      bar(mass, f, edge, y + 0.16, half, peak + 0.16, 0.11, 0.16, t.silver);
      bar(mass, f, half, y, half + side * half / 2, y + rise / 2, 0.12, -0.06, t.patina);
    }
    bar(mass, f, half, y, half, peak - 0.12, 0.14, -0.04, t.silver);
  }
  mass.block(section(0.17, 0.97, -9.21), { base: peak, top: peak + 0.19, tone: t.silver, edges: false });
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
