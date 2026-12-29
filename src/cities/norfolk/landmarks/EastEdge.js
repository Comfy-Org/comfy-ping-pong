import { FRONTAGE } from '../materials.js';
import { building } from '../plan.js';
import { buteCorner, buteCourt } from './ButeCourts.js';
import { buteTower, sideEntry } from './ChurchBute.js';
import { lincolnWing, towerPorch } from './ChurchLoggias.js';
import { apartmentBay, streetFinish, woodBay } from './ChurchStreet.js';
import { churchCuts, cornerBeds, panelCount, panelWing, terraceCut, towerFrame, towerWindows } from './ChurchPanels.js';
import { churchTerrace, towerLanding } from './ChurchTerrace.js';
import { airBank, apartmentCorner } from './EastRoofs.js';
import {
  courtWindow, monitorLights, workshopEntry, workshopHead, workshopOutlet, workshopWindow,
} from './EastWorkshop.js';
import { edgeFrame } from './Frontage.js';
import { kindredFootprint, kindredElevation } from './Kindred.js';
import { lincolnRows } from './LincolnRows.js';
import { displayFrame, marinerLight } from './MarinerCorner.js';
import {
  displayBay, marinerBays, marinerEntry, marinerOpening, pairedSills, returnBands, shopCount, woodParapet,
} from './MarinerShops.js';
import {
  clerestory, loadingDoor, postalBays, postalDocks, postalFront, postalPlinth, postalReturn, serviceCourt,
} from './PostalHall.js';
import { roofSheets } from './parts.js';
import { around, balcony, brickFace, face, lights, sash, storefront, windowBay } from './StreetFront.js';
import { woodCorner } from './WoodCorner.js';
import { chapelFront, chapelRoof, chapelWindows } from './WoodChapel.js';
import { eastRow, rowLayout, youngTerrace } from './YoungTerrace.js';

const { masonry, cornice, lintel, roofs, slate, precast, patina, bronze } = FRONTAGE;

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

function shellTrim({ length: w, band }, top, parapet, plinth = true) {
  if (plinth) band(0, w, 0, 0.38, 0.055, cornice);
  if (parapet) {
    band(0, w, top - 0.39, top + 0.18, 0.14, precast, -0.28);
    band(0, w, top + 0.18, top + 0.29, 0.21, slate, -0.35);
  }
}

function shell({ mass, brick }, decks, ring, top, tone, axis, draw, { hasParapet, inset } = {}) {
  // A recessed frontage supplies its own brick piers. The roof and
  // coping still span the original wall, including the openings.
  const walls = inset ? ring.flatMap((p, i) => i === inset.edge ? [p, ...inset.returns] : [p]) : ring;
  mass.block(walls, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.024, axis);
  around(mass, ring, (f, i) => {
    const { length: w, point } = f;
    if (w < 0.5) return;
    if (i === inset?.edge) return shellTrim(f, top, true, false);
    brickFace(brick, point(0), point(w), top, tone);
    shellTrim(f, top, !hasParapet?.(i));
    draw(f, i);
  });
}

// Virginia Housing's Aspire market study, pp. 17 and 22. A continuous
// white fascia shades the dark public glazing. The long brown brick
// return has no shopfronts. Loading doors face the service court.
function postalHall(shops, { glass, decks }, r) {
  const lobby = face(shops.mass, r[18], r[19]);
  const bays = postalBays(lobby.length);
  const { pitch, centre, left, right, inset } = bays;
  // Step the windows back from the colonnade, then step back again
  // for the doors. Keep both landings on their original axes.
  const a = centre - pitch + 0.16, b = centre + pitch - 0.16;
  const { point } = lobby;
  const ring = [...r.slice(10, 19), point(left), point(left, -inset), point(a, -inset),
    point(a, -1), point(b, -1), point(b, -inset), point(right, -inset), point(right),
    r[19], cut(r[19], r[0]), cut(r[10], r[9])];
  lobby.band(a, b, 2.74, 6.51, 0, slate, -1);
  lobby.band(a, b, 6.51, 6.62, -0.45, lintel, -1.02);
  postalFront(shops.mass, glass, lobby, bays);
  const top = 6.28, tone = masonry[2];
  const courtWall = face(shops.mass, ring[1], ring[2]);
  const returns = postalDocks(shops.mass, shops.brick, glass, courtWall, top, tone);
  shell(shops, decks, ring, top, tone, 6, (f, i) => {
    const { length: w } = f;
    if (i === ring.length - 1) {
      const n = Math.round(w / 6.4);
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n;
        loadingDoor(glass, f, x, 1.88);
      }
    } else if (i <= 6) {
      postalReturn(shops.mass, f);
      if (i === 6) postalPlinth(shops.mass, f);
      if (i === 0 || i === 3) serviceCourt(shops.mass, f, i === 3);
    }
  }, { inset: { edge: 1, returns } });
  const front = face(shops.mass, r[16], r[17]);
  const upper = front.rect(6, 57, -8, -36);
  shops.mass.block(upper, { base: 6.28, top: 7.91, tone: cornice, roof: roofs[0] });
  roofSheets(decks, upper, 7.94, 0);
  for (const x of [16, 47]) airBank(shops.mass, front, x, 22, 7.94, 3);
  const court = face(shops.mass, r[18], r[19]);
  for (const x of [14, 45]) airBank(shops.mass, court, x, 17, 6.3, 2);
  around(shops.mass, upper, (f, i) => {
    clerestory(shops.mass, f, i % 2);
    if (i % 2 === 0) lights(glass, f, 1, f.length - 1, 6.53, 7.56, 24, slate);
    f.band(-0.23, f.length + 0.23, 7.71, 8.02, 0.26, precast, -0.33);
  });
}

// The red panel tower marks the corner of the two public elevations.
// The rear court retains the quieter brick and siding behind them.
function apartments({ mass, brick, formwork }, { glass, decks }, ring) {
  const terrace = face(mass, ring[7], ring[8]);
  const street = face(mass, ring[10], ring[0]);
  const towerDepth = 2 * street.length / panelCount(10);
  const towerTop = 15.53, projection = 0.89;
  const towerBay = face(mass, street.point(towerDepth / 2), street.point(towerDepth));
  const recess = towerPorch(mass, brick, glass, towerBay, projection, towerTop);
  const court = lincolnWing(mass, brick, formwork, glass, face(mass, ring[4], ring[5]));
  const outline = [...ring.slice(0, 5), ...court, ...ring.slice(5, 8), ...terraceCut(terrace),
    ...ring.slice(8), ...recess, ...churchCuts(street)];
  mass.block(outline, { top: 13.87, tone: precast, roof: roofs[1], edges: false });
  roofSheets(decks, ring, 13.9, 10);
  churchTerrace(mass, terrace);
  const entry = face(mass, ring[9], ring[10]);
  towerLanding(mass, entry);
  cornerBeds(mass, entry);
  const entryBays = 3;
  apartmentCorner(mass, decks, entry, towerDepth, entry.length / entryBays);
  for (const x of [18, 46, 73, 94]) airBank(mass, street, x, 10, 13.9, 2);
  around(mass, ring, (f, i) => {
    if (i === 4) return;
    const { length: w, point, band } = f;
    const n = i === 9 ? entryBays : [7, 8, 10].includes(i) ? panelCount(i) : Math.round(w / 4.36);
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      if (i === 10 && j === n - 1) continue; // Built with the adjoining Bute bay.
      const a = j * pitch, b = a + pitch, x = (a + b) / 2;
      const grade = face(mass, point(a), point(b));
      if (i === 0 && j === 0) {
        const start = street.point(street.length - towerDepth / 2);
        buteTower(mass, brick, glass, decks, face(mass, start, ring[0]), grade);
        continue;
      }
      if (i === 10 && j === n - 2) {
        sideEntry(glass, grade);
        continue;
      }
      if (i === 7 || i === 8 || (i === 10 && j >= 2)) {
        panelWing(mass, brick, glass, grade, i, j);
        continue;
      }
      brickFace(brick, point(a), point(b), 3.59, masonry[4]);
      const corner = i === 10 || i === 9;
      const inset = i === 10 && j === 1;
      const porch = j % 5 === 2 && i === 0;
      const clay = corner || (!porch && j % 10 >= 8);
      // The single red bay beside the siding steps back and finishes
      // below the charcoal frame around the two corner windows.
      const setback = i === 9 && j === 0;
      const [top, depth, tone] = setback ? [14.06, 0.28, FRONTAGE.paint[3]]
        : corner ? [towerTop, projection, FRONTAGE.paint[3]]
        : porch ? [13.95, 0, slate]
        : clay ? [14.69, 0.62, masonry[0]] : [14.22, 0.39, lintel];
      const wall = face(mass, point(a, depth), point(b, depth));
      if (depth && !inset) band(a, b, 3.59, top, depth, tone, -0.12);
      band(a, b, 13.82, top, 0, tone, -1.19);
      if (corner) {
        towerFrame(grade, i, j, top);
        if (!inset) {
          brickFace(brick, point(a, depth), point(b, depth), 7.02, masonry[4], 3.59);
          towerWindows(glass, wall, setback ? top : top - 0.71, i + j);
        }
      } else brickFace(clay ? brick : formwork, point(a, depth), point(b, depth), top, tone, 3.59);
      if (setback) band(a, b, top, top + 0.105, depth + 0.078, slate, -1.21);
      else band(a, b, top, top + 0.26, depth + (corner ? 0.64 : 0.22), slate, -1.21);
      band(a, b, 3.44, 3.66, corner ? 2.32 : depth + 0.27, lintel);
      const entrance = i === 9 && j === 1;
      apartmentBay(grade, wall, corner, porch, clay, top, entrance, inset);
      if (corner) {
        lights(glass, f, a + 0.24, b - 0.24, 0.09, 3.38, entrance ? 4 : 3, bronze, j);
        continue;
      }
      sash(glass, f, x, 1.83, 0.88, 2.95, j);
      for (const y of [3.64, 7.02, 10.4]) {
        lights(glass, wall, pitch * 0.26, pitch * 0.74, y + (porch ? 0.09 : 0.65), y + 2.68, 2, slate, i + j);
        if (porch) balcony(wall, pitch * 0.5, pitch - 0.28, y, 1.07);
        else if (i === 0) streetFinish(wall, y, clay);
      }
    }
  });
}

// Join the surveyed east wing to the existing cut at the walk square.
// The back of the wing wraps an open court, including its access lane.
function woodCourt(shops, { glass, decks }, wedge) {
  const west = building(1390753080), end = kindredFootprint(west);
  const r = west.ring;
  const outer = [end.at(-1), r[11], r[12], wedge[0], wedge[1], end[0]];
  const court = [wedge[3], r[15], r[16], [430, 25.8], ...r.slice(18)];
  shops.mass.block(outer, { holes: [court], top: 13.9, tone: slate, roof: roofs[1], edges: false });
  // Follow the three runs of the parapet with separate membrane
  // sheets. Join at the two court corners, leaving the lane open.
  roofSheets(decks, [...outer.slice(0, 4), ...court.slice(0, 4)], 13.92, 0);
  roofSheets(decks, [outer[3], outer[4], court.at(-1), court[0]], 13.92, 0);
  roofSheets(decks, [outer[4], outer[5], ...court.slice(3)], 13.92, 0);
  const church = face(shops.mass, outer[3], outer[4]);
  for (const x of [8, 30]) airBank(shops.mass, church, x, 8.5, 13.92, 2);

  const side = (ring, i, groups) => kindredElevation(shops, glass, ring[i],
    ring[(i + 1) % ring.length], false, groups, ring === outer ? woodBay : null);
  side(outer, 0, [[14, 'buff', 3], [20, 'entry'], [33, 'brick', 3], [40, 'panel', 2], [0, 'brick', 3]]);
  woodCorner(shops, glass, outer);
  side(outer, 2, [[0, 'brick', 4]]);
  // Origin Circle, Virginia Housing Kindred study p. 143. Recessed
  // rail stacks separate the projecting brick bays and pale returns.
  side(outer, 3, [[5.3, 'brick'], [9.6, 'porch'], [14, 'panel'], [26, 'brick', 3],
    [32, 'entry'], [36.3, 'porch'], [0, 'buff', 3]]);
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
  const raised = i => wood && i >= 5 && i <= 9;
  if (wood) woodParapet(shops.mass, shops.brick, ring, top);
  else buteCorner(shops.mass, glass, ring);
  const wall = face(shops.mass, ring[wood ? 10 : 13], ring[wood ? 11 : 14]);
  for (const x of wood ? [6, 28] : [7, 15]) airBank(shops.mass, wall, x, wood ? 4.4 : 8, top + 0.024, wood ? 2 : 1);
  shell(shops, decks, ring, top, wood ? masonry[2] : masonry[0], wood ? 10 : 21, (f, i) => {
    const { length: w, band } = f;
    if (!wood && i < 13 && i !== 3) return buteCourt(shops.mass, glass, f, i);
    if (w < 3.6) return;
    const front = wood ? [5, 6, 8, 10, 11].includes(i) : [3, 13, 18, 27].includes(i);
    // Keep the western turn of Bute at its existing detail. The long
    // rear wall and the three Wood returns face the service courts.
    const court = wood ? [0, 2, 4].includes(i) : i === 21;
    const detail = front && (wood || i !== 27);
    const n = shopCount(w), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (front) {
        const frame = [patina, slate, bronze][j % 3];
        storefront(f, x, pitch - 0.68, j % 2 === 0, frame);
        if (detail) displayBay(shops.mass, f, x, pitch - 0.68, j % 2 === 0, frame, glass);
        band(j * pitch, j * pitch + 0.24, 0, 4.21, 0.19, precast);
      } else if (court) courtWindow(glass, f, x, pitch, j, wood);
      else windowBay(f, x, pitch * 0.68, 0.93, 2.21, j, 0, 3);
      for (const y of wood ? [4.73, 7.87] : [4.92]) {
        if (detail || court) pairedSills(f, x, pitch, y, wood);
        for (const s of [-1, 1]) sash(glass, f, x + s * pitch * 0.206, pitch * 0.264, y, y + 1.97, i + j);
      }
    }
    band(0, w, 3.99, 4.21, 0.23, lintel);
    if (front && !raised(i)) band(0, w, top - 0.81, top - 0.55, 0.21, cornice);
  }, { hasParapet: raised });
}

function chapel({ mass, brick }, { decks, glass }, ring) {
  const outline = [], top = 6.02, tone = masonry[0];
  // Only the walls step in. Carry the base, eaves and deck across
  // the window openings on the original building line.
  around(mass, ring, (f, i) => {
    outline.push(ring[i]);
    if (f.length < 0.5) return;
    shellTrim(f, top, true, i !== 5);
    if (i === 5) {
      outline.push(...chapelFront(mass, brick, glass, f, top, tone));
    } else {
      outline.push(...chapelWindows(mass, brick, glass, f, i === 3, top, tone));
    }
  });
  mass.block(outline, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.024, 5);
  chapelRoof(mass, decks, face(mass, ring[5], ring[6]));
}

function works(shops, { glass, decks }, r) {
  const ring = [cut(r[9], r[8]), ...r.slice(9), cut(r[24], r[0])];
  shell(shops, decks, ring, 5.42, masonry[3], 1, (f, i) => {
    if (i === ring.length - 1 || f.length < 4) return;
    const n = Math.max(1, Math.round(f.length / 6.2)), pitch = f.length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (i === 16) {
        storefront(f, x, pitch - 0.64, j === 1, slate);
        displayBay(shops.mass, f, x, pitch - 0.64, j === 1, slate);
        workshopHead(glass, f, x, pitch - 0.64, j === 1);
      } else if (i === 4 || i === 2) {
        // The two paths in EastWalks end at the final bay of each
        // run (three quarters and seven eighths of the wall).
        if (j % 2) workshopOutlet(shops.mass, f, j * pitch);
        if (j === n - 1) workshopEntry(shops.mass, glass, f, x, pitch * 0.35);
        else loadingDoor(glass, f, x, pitch * 0.35);
      } else workshopWindow(shops.mass, glass, f, x, pitch, j);
    }
  });
  const end = face(shops.mass, r[9], r[10]);
  const monitor = end.rect(-9.6, 6.9, -4, -21);
  shops.mass.block(monitor, { base: 5.42, top: 8.58, tone: masonry[2] });
  roofSheets(decks, monitor, 8.6, 0);
  around(shops.mass, monitor, f => monitorLights(glass, f));
}

// The two public fronts are already built by bendFront. Finish just
// the elevations facing the service court and the Mariner approach.
export function marinerReturn(mass, brick, decks, { ring, top }, glass) {
  roofSheets(decks, ring, top + 0.025, 0);
  const side = face(mass, ring[2], ring[3]), court = face(mass, ring[3], ring[0]);
  const entry = marinerOpening(side);
  returnBands(mass, brick, side, court, top, entry);
  for (const f of [side, court]) {
    const w = f.length;
    const pitch = w / 4;
    if (f === side) airBank(mass, f, w * 0.64, 6.4, top + 0.025, 2);
    marinerBays(brick, f, top, pitch);
    for (let j = 0; j < 4; j++) {
      const x = pitch * (j + 0.5);
      if (f === side && j === entry.bay) {
        marinerEntry(mass, glass, f, entry);
      } else {
        displayFrame(f, x, pitch - 0.59, 3, 0.74);
        marinerLight(glass, f, x, pitch - 0.59, 0.74, 3.3, 3, j);
      }
      marinerLight(glass, f, x, pitch - 0.59, 5.12, 7.18, 2, j);
    }
  }
}

export function eastEdge(shops, surfaces, b) {
  const { ring, id } = b;
  switch (id) {
    case 407246556: postalHall(shops, surfaces, ring); break;
    case 407246782: chapel(shops, surfaces, ring); break;
    case 1390753087: apartments(shops, surfaces, ring); break;
    case 1390753081: woodCourt(shops, surfaces, ring); break;
    case 407247329:
    case 893883330: shopsAndFlats(shops, surfaces, ring, id === 893883330); break;
    case 407246897: works(shops, surfaces, ring); break;
    case 407247097:
    case 407247163: {
      const row = { id, ring: eastRow(b) }, layout = rowLayout(row);
      youngTerrace(shops.mass, shops.brick, surfaces.shingles, row, layout);
      lincolnRows(shops.mass, surfaces.glass, layout);
      break;
    }
    default: return false;
  }
  return true;
}
