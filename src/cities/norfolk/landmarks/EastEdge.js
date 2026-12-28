import { FRONTAGE } from '../materials.js';
import { building } from '../plan.js';
import { apartmentBay, chapelFront, streetFinish, towerPorch, woodBay } from './ChurchStreet.js';
import { cornerBeds, panelCount, panelJoints, panelWing, towerFrame } from './ChurchPanels.js';
import { airBank, apartmentCorner } from './EastRoofs.js';
import { edgeFrame } from './Frontage.js';
import { kindredFootprint, kindredElevation } from './Kindred.js';
import { lincolnRows } from './LincolnRows.js';
import { displayFrame } from './MarinerCorner.js';
import { displayBay, marinerBays, marinerEntry, pairedSills } from './MarinerShops.js';
import { clerestory, postalFront, postalReturn, shutter } from './PostalHall.js';
import { roofSheets } from './parts.js';
import { around, balcony, brickFace, face, lights, sash, storefront, windowBay } from './StreetFront.js';
import { eastRow, rowLayout, youngTerrace } from './YoungTerrace.js';

const { masonry, cornice, lintel, roofs, slate, silver, precast, patina, recess, bronze, windows } = FRONTAGE;

// The survey keeps whole outlines when only the street side is in the
// extract. End the two deep halls on a chord, leaving room for copings.
function cut(a, b) {
  const { length, point } = edgeFrame(a, b);
  let lo = 0, hi = length;
  for (let i = 0; i < 16; i++) {
    const t = (lo + hi) / 2;
    if (Math.hypot(...point(t)) < 616) lo = t;
    else hi = t;
  }
  return point(lo);
}

function shell({ mass, brick }, decks, ring, top, tone, axis, draw) {
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.024, axis);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 0.5) return;
    brickFace(brick, point(0), point(w), top, tone);
    band(0, w, 0, 0.38, 0.055, cornice);
    band(0, w, top - 0.39, top + 0.18, 0.14, precast, -0.28);
    band(0, w, top + 0.18, top + 0.29, 0.21, slate, -0.35);
    draw(f, i);
  });
}

function loadingDoor(f, x, half) {
  const { panel, band } = f;
  panel(x - half, x + half, 0.05, 3.96, recess, 0.084);
  panel(x - half + 0.21, x + half - 0.21, 0.17, 3.78, cornice, 0.097, silver);
  panel(x - half + 0.31, x + half - 0.31, 2.22, 2.67, windows[2], 0.12);
  band(x - half - 0.18, x + half + 0.18, 3.97, 4.23, 0.58, lintel);
  shutter(f, x, half);
}

// Virginia Housing's Aspire market study, pp. 17 and 22. A continuous
// white fascia shades the dark public glazing. The long brown brick
// return has no shopfronts. Loading doors face the service court.
function postalHall(shops, { glass, decks }, r) {
  const ring = [...r.slice(10), cut(r[19], r[0]), cut(r[10], r[9])];
  shell(shops, decks, ring, 6.28, masonry[2], 6, (f, i) => {
    const { band, length: w } = f;
    if (i === 8) {
      const pitch = (w - 14) / 8;
      for (let j = 0; j < 8; j++) {
        const l = 3 + j * pitch, h = l + pitch;
        const door = j === 4 || j === 5;
        lights(glass, f, l, h, door ? 0.07 : 0.69, 4.23, 4, slate, j);
        if (!door) band(l, h, 0.47, 0.69, 0.26, precast);
      }
      band(3 + pitch * 4, 3 + pitch * 6, 3.38, 3.61, 3.24, silver);
      postalFront(shops.mass, f, pitch);
    } else if (i === 11 || i === 1) {
      const n = Math.round(w / 6.4);
      for (let j = 0; j < n; j++) loadingDoor(f, (j + 0.5) * w / n, 1.88);
    } else if (i === 6) {
      postalReturn(shops.mass, f);
      for (let x = 8; x < w; x += 8) band(x, x + 0.16, 0.38, 5.89, 0.1, bronze);
    }
  });
  const front = face(shops.mass, r[16], r[17]);
  const upper = front.rect(6, 57, -8, -36);
  shops.mass.block(upper, { base: 6.28, top: 7.91, tone: cornice, roof: roofs[0] });
  roofSheets(decks, upper, 7.94, 0);
  for (const x of [16, 47]) airBank(shops.mass, front, x, 22, 7.94, 3);
  const court = face(shops.mass, r[18], r[19]);
  for (const x of [14, 45]) airBank(shops.mass, court, x, 17, 6.3, 2);
  around(shops.mass, upper, (f, i) => {
    clerestory(f, i % 2);
    if (i % 2 === 0) lights(glass, f, 1, f.length - 1, 6.53, 7.56, 24, slate);
    f.band(-0.23, f.length + 0.23, 7.71, 8.02, 0.26, precast, -0.33);
  });
}

// The red panel tower marks the corner of the two public elevations.
// The rear court retains the quieter brick and siding behind them.
function apartments({ mass, brick, formwork }, { glass, decks }, ring) {
  mass.block(ring, { top: 13.87, tone: precast, roof: roofs[1], edges: false });
  roofSheets(decks, ring, 13.9, 10);
  const street = face(mass, ring[10], ring[0]);
  const towerDepth = 2 * street.length / panelCount(10);
  cornerBeds(mass, face(mass, ring[9], ring[10]));
  apartmentCorner(mass, decks, face(mass, ring[9], ring[10]), towerDepth);
  for (const x of [18, 46, 73, 94]) airBank(mass, street, x, 10, 13.9, 2);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    const n = i === 7 || i === 8 || i === 10 ? panelCount(i) : Math.round(w / 4.36), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const a = j * pitch, b = a + pitch, x = (a + b) / 2;
      const grade = face(mass, point(a), point(b));
      brickFace(brick, point(a), point(b), 3.59, masonry[4]);
      if (i === 7 || i === 8 || (i === 10 && j >= 2)) {
        panelWing(mass, glass, grade, i, j);
        continue;
      }
      const corner = i === 10 || i === 9;
      const inset = i === 10 && j === 1;
      const porch = j % 5 === 2 && (i === 4 || i === 0);
      const clay = corner || (!porch && j % 10 >= 8);
      const top = corner ? 15.53 : porch ? 13.95 : clay ? 14.69 : 14.22;
      const depth = corner ? 0.89 : porch ? 0 : clay ? 0.62 : 0.39;
      const tone = corner ? FRONTAGE.paint[3] : clay ? masonry[0] : porch ? slate : lintel;
      const wall = face(mass, point(a, depth), point(b, depth));
      if (depth && !inset) band(a, b, 3.59, top, depth, tone, -0.12);
      band(a, b, 13.82, top, 0, tone, -1.19);
      if (corner) {
        towerFrame(grade, i, j, top);
        if (!inset) {
          brickFace(brick, point(a, depth), point(b, depth), 7.02, masonry[4], 3.59);
          panelJoints(wall, 7.02, top - 0.71);
        }
      } else brickFace(clay ? brick : formwork, point(a, depth), point(b, depth), top, tone, 3.59);
      band(a, b, top, top + 0.26, depth + (corner ? 0.64 : 0.22), slate, -1.21);
      band(a, b, 3.44, 3.66, corner ? 2.32 : depth + 0.27, lintel);
      const entrance = i === 9 && j === 1;
      apartmentBay(grade, wall, corner, porch, clay, top, entrance, inset);
      if (corner) lights(glass, f, a + 0.24, b - 0.24, 0.09, 3.38, entrance ? 4 : 3, bronze, j);
      else sash(glass, f, x, 1.83, 0.88, 2.95, j);
      if (inset) {
        towerPorch(brick, glass, grade, depth, top);
        continue;
      }
      for (const y of [3.64, 7.02, 10.4]) {
        lights(glass, wall, pitch * 0.26, pitch * 0.74, y + (porch ? 0.09 : 0.65), y + 2.68, 2, slate, i + j);
        if (porch) balcony(wall, pitch * 0.5, pitch - 0.28, y, 1.07);
        else if (i === 0 || (corner && y < 7)) streetFinish(wall, y, clay, corner);
      }
    }
  });
}

// Join the surveyed east wing to the existing cut at the walk square.
// The back of the wing wraps an open court, including its access lane.
function woodCourt(shops, glass, wedge) {
  const west = building(1390753080), end = kindredFootprint(west);
  const r = west.ring;
  const outer = [end.at(-1), r[11], r[12], wedge[0], wedge[1], end[0]];
  const court = [wedge[3], r[15], r[16], [430, 25.8], ...r.slice(18)];
  shops.mass.block(outer, { holes: [court], top: 13.9, tone: slate, roof: roofs[1], edges: false });
  const side = (ring, i, groups) => kindredElevation(shops, glass, ring[i],
    ring[(i + 1) % ring.length], false, groups, ring === outer ? woodBay : null);
  side(outer, 0, [[14, 'buff', 3], [20, 'entry'], [33, 'brick', 3], [40, 'panel', 2], [0, 'brick', 3]]);
  side(outer, 1, [[0, 'corner', 3]]);
  side(outer, 2, [[0, 'brick', 4]]);
  side(outer, 3, [[11, 'panel', 3], [26, 'brick', 4], [32, 'entry'], [0, 'buff', 4]]);
  side(outer, 4, [[14, 'brick', 3], [23, 'panel', 2], [37, 'buff', 3], [0, 'brick', 4]]);
  around(shops.mass, court, (f, i) => {
    const n = Math.max(1, Math.round(f.length / 4.4));
    side(court, i, [[0, i % 2 ? 'brick' : 'panel', n]]);
  });
}

// The narrow block on Wood has two short wings behind a continuous
// street elevation. The deeper Bute shops turn into the service court.
function shopsAndFlats(shops, { glass, decks }, ring, wood) {
  const top = wood ? 10.87 : 8.14;
  const wall = face(shops.mass, ring[wood ? 10 : 13], ring[wood ? 11 : 14]);
  for (const x of wood ? [6, 28] : [7, 15]) airBank(shops.mass, wall, x, wood ? 4.4 : 8, top + 0.024, wood ? 2 : 1);
  shell(shops, decks, ring, top, wood ? masonry[2] : masonry[0], wood ? 10 : 21, (f, i) => {
    const { length: w, band } = f;
    if (w < 3.6) return;
    const front = wood ? [5, 6, 8, 10, 11].includes(i) : [3, 13, 18, 27].includes(i);
    // The last Bute bay turns west past the east-edge boundary.
    const detail = front && (wood || i !== 27);
    const n = Math.max(1, Math.round(w / 5.9)), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (front) {
        const frame = [patina, slate, bronze][j % 3];
        storefront(f, x, pitch - 0.68, j % 2 === 0, frame);
        if (detail) displayBay(shops.mass, f, x, pitch - 0.68, j % 2 === 0, frame);
        band(j * pitch, j * pitch + 0.24, 0, 4.21, 0.19, precast);
      } else windowBay(f, x, pitch * 0.68, 0.93, 2.21, j, 0, 3);
      for (const y of wood ? [4.73, 7.87] : [4.92]) {
        if (detail) pairedSills(f, x, pitch, y, wood);
        for (const s of [-1, 1]) sash(glass, f, x + s * pitch * 0.206, pitch * 0.264, y, y + 1.97, i + j);
      }
    }
    band(0, w, 3.99, 4.21, 0.23, lintel);
    if (front) band(0, w, top - 0.81, top - 0.55, 0.21, cornice);
  });
}

function chapel(shops, { decks, glass }, ring) {
  const { mass } = shops;
  shell(shops, decks, ring, 6.02, masonry[0], 5, (f, i) => {
    if (i === 5) {
      chapelFront(mass, f);
      lights(glass, f, 4, 8.3, 0.1, 3.87, 4, bronze);
      f.band(3.6, 8.7, 3.32, 3.6, 1.54, precast);
    } else if (f.length > 4) {
      const n = Math.round(f.length / 3.3);
      for (let j = 0; j < n; j++) {
        const x = f.length * (j + 0.5) / n;
        windowBay(f, x, 1.33, 1.27, 3.48, j);
        f.band(x - 0.78, x + 0.78, 4.76, 4.94, 0.183, precast);
        for (const y of [1.84, 2.45, 3.05, 4.21]) f.panel(x - 0.65, x + 0.65, y, y + 0.05, bronze, 0.112);
      }
    }
  });
  const front = face(mass, ring[5], ring[6]), x = front.length / 2;
  const gable = (width, d) => front.rect(x - width, x + width, d, -23.4);
  mass.loft(gable(x + 0.32, 0.43), gable(0.08, 0.43), 6.27, 10.13, slate, { cap: true, soffit: true });
  mass.loft(front.rect(0, 2 * x, 0.48, -0.1), front.rect(x - 0.08, x + 0.08, 0.48, -0.1),
    6.27, 9.99, precast);
}

function works(shops, decks, r) {
  const ring = [cut(r[9], r[8]), ...r.slice(9), cut(r[24], r[0])];
  shell(shops, decks, ring, 5.42, masonry[3], 1, (f, i) => {
    if (i === ring.length - 1 || f.length < 4) return;
    const n = Math.max(1, Math.round(f.length / 6.2)), pitch = f.length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (i === 16) {
        storefront(f, x, pitch - 0.64, j === 1, slate);
        displayBay(shops.mass, f, x, pitch - 0.64, j === 1, slate);
      } else if (i === 4 || i === 2) loadingDoor(f, x, pitch * 0.35);
      else windowBay(f, x, pitch * 0.7, 1.18, 2.62, j, 0, 3);
    }
  });
  const end = face(shops.mass, r[9], r[10]);
  const monitor = end.rect(-9.6, 6.9, -4, -21);
  shops.mass.block(monitor, { base: 5.42, top: 8.58, tone: masonry[2] });
  roofSheets(decks, monitor, 8.6, 0);
  around(shops.mass, monitor, f => {
    windowBay(f, f.length / 2, f.length - 2, 6.11, 1.54, 0, 0, 8);
    for (let j = 1; j < 8; j++) {
      const a = 1 + j * (f.length - 2) / 8;
      f.band(a - 0.056, a + 0.056, 5.61, 8.22, 0.209, bronze);
    }
    f.band(0, f.length, 8.21, 8.69, 0.22, lintel, -0.29);
  });
}

// The two public fronts are already built by bendFront. Finish just
// the elevations facing the service court and the Mariner approach.
export function marinerReturn(mass, brick, decks, { ring, top }, glass) {
  roofSheets(decks, ring, top + 0.025, 0);
  for (const i of [2, 3]) {
    const next = ring[(i + 1) % 4], f = face(mass, ring[i], next);
    const { band, length: w } = f;
    brickFace(brick, ring[i], next, top, masonry[0]);
    band(0, w, 0, 0.44, 0.1, cornice);
    const pitch = w / 4;
    if (i === 2) airBank(mass, f, w * 0.64, 6.4, top + 0.025, 2);
    marinerBays(f, top, pitch);
    // Reflect the street in the existing display and sash openings.
    // Keep the horizontal rails aligned with the front elevation.
    const bay = (x, sill, head, panes, seed) => {
      const half = (pitch - 0.59) / 2;
      const rail = sill + (head - sill) * 0.66;
      lights(glass, f, x - half, x + half, sill, head, panes, slate, seed);
      band(x - half, x + half, rail, rail + 0.09, 0.128, slate);
      band(x - half - 0.11, x + half + 0.11, sill - 0.13, sill, 0.18, lintel);
      for (let k = 0; k < panes; k++) {
        const u = x - half + (k + 0.5) * 2 * half / panes;
        f.panel(u - 0.022, u + 0.022, rail + 0.09, head, slate, 0.124);
      }
    };
    for (let j = 0; j < 4; j++) {
      const x = pitch * (j + 0.5);
      if (i === 2 && j === 2) {
        storefront(f, x, pitch - 0.51, true, slate);
        displayBay(mass, f, x, pitch - 0.51, true, slate);
        marinerEntry(glass, f, x, pitch - 0.51);
      } else {
        displayFrame(f, x, pitch - 0.59, 3, 0.74);
        bay(x, 0.74, 3.3, 3, j);
      }
      bay(x, 5.12, 7.18, 2, j);
    }
    band(0, w, 3.68, 4.02, 0.55, slate);
    band(0, w, top - 0.63, top + 0.12, 0.26, lintel, -0.29);
    band(0, w, top + 0.12, top + 0.29, 0.36, slate, -0.36);
  }
}

export function eastEdge(shops, surfaces, b) {
  const { ring, id } = b;
  switch (id) {
    case 407246556: postalHall(shops, surfaces, ring); break;
    case 407246782: chapel(shops, surfaces, ring); break;
    case 1390753087: apartments(shops, surfaces, ring); break;
    case 1390753081: woodCourt(shops, surfaces.glass, ring); break;
    case 407247329:
    case 893883330: shopsAndFlats(shops, surfaces, ring, id === 893883330); break;
    case 407246897: works(shops, surfaces.decks, ring); break;
    case 407247097:
    case 407247163: {
      const row = { id, ring: eastRow(b) }, layout = rowLayout(row);
      youngTerrace(shops.mass, shops.brick, surfaces.shingles, row, layout);
      lincolnRows(shops.mass, layout);
      break;
    }
    default: return false;
  }
  return true;
}
