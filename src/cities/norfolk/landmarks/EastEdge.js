import { FRONTAGE } from '../materials.js';
import { building } from '../plan.js';
import { buteAnnex } from './ButeCourts.js';
import { buteTower, sideEntry } from './ChurchBute.js';
import { courtWing, towerPorch } from './ChurchLoggias.js';
import { towerStorefront, woodBay } from './ChurchStreet.js';
import { churchCuts, cornerBeds, panelCount, panelWing, terraceCut, towerFrame, towerWindows } from './ChurchPanels.js';
import { churchTerrace, towerLanding } from './ChurchTerrace.js';
import { airBank, apartmentCorner } from './EastRoofs.js';
import {
  courtWindow, workshopCourt, workshopFront, workshopMonitor, workshopWindow,
} from './EastWorkshop.js';
import { edgeFrame } from './Frontage.js';
import { kindredFootprint, kindredElevation, originDeck } from './Kindred.js';
import { lincolnRows } from './LincolnRows.js';
import { displayFrame, marinerLight } from './MarinerCorner.js';
import {
  displayBay, marinerBays, marinerEntry, marinerLayout, pairedSills, returnBands, shopCount, woodParapet,
} from './MarinerShops.js';
import { originCourt, originPlant } from './OriginCourt.js';
import {
  clerestory, postalBays, postalDocks, postalEnd, postalFront, postalPlinth, postalReturn, serviceCourt,
} from './PostalHall.js';
import { roofSheets } from './parts.js';
import { around, brickFace, canopy, face, lights, sash, storefront } from './StreetFront.js';
import { stJohns } from './StJohns.js';
import { originStair, woodCorner } from './WoodCorner.js';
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

function shell({ mass, brick }, decks, ring, top, tone, axis, draw, { hasParapet, insets = {}, finished } = {}) {
  // A recessed frontage supplies its own brick piers. The roof and
  // coping still span the original wall, including the openings.
  // Finished runs include their own cap and start at the supplied vertices.
  const walls = ring.flatMap((p, i) => insets[i] ? [p, ...insets[i]] : [p]);
  mass.block(walls, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.024, axis);
  around(mass, ring, (f, i) => {
    const { length: w, point } = f;
    if (w < 0.5 || finished?.includes(ring[i])) return;
    shellTrim(f, top, !hasParapet?.(i), !insets[i]);
    if (insets[i]) return;
    brickFace(brick, point(0), point(w), top, tone);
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
  const top = 6.28, tone = masonry[2], end = cut(r[19], r[0]);
  const wing = postalEnd(shops.mass, shops.brick, lobby, bays, end, top);
  const ring = [...r.slice(10, 19), point(left), point(left, -inset), point(a, -inset),
    point(a, -1), point(b, -1), point(b, -inset), point(right, -inset), point(right),
    ...wing, end, cut(r[10], r[9])];
  lobby.band(a, b, 2.74, 6.51, 0, slate, -1);
  lobby.band(a, b, 6.51, 6.62, -0.45, lintel, -1.02);
  postalFront(shops.mass, glass, lobby, bays);
  const insets = {};
  for (const [i, sheltered] of [[1, false], [ring.length - 1, true]]) {
    const wall = face(shops.mass, ring[i], ring[(i + 1) % ring.length]);
    insets[i] = postalDocks(shops.mass, shops.brick, glass, wall, top, tone, sheltered);
  }
  shell(shops, decks, ring, top, tone, 6, (f, i) => {
    if (i <= 6) {
      postalReturn(shops.mass, f);
      if (i === 6) postalPlinth(shops.mass, f);
      if (i === 0 || i === 3) serviceCourt(shops.mass, f, i === 3);
    }
  }, { insets, finished: wing });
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
  const balconyBay = towerPorch(mass, brick, glass, towerBay, projection, towerTop);
  const entry = face(mass, ring[9], ring[10]);
  const front = towerStorefront(mass, brick, glass, entry);
  const side = towerStorefront(mass, brick, glass, face(mass, ring[10], street.point(towerDepth)), balconyBay);
  const towerEnd = street.point(street.length - towerDepth / 2);
  const buteEntry = sideEntry(mass, glass, face(mass, street.point(street.length - towerDepth), towerEnd));
  const bute = face(mass, ring[0], ring[1]);
  const towerReturn = bute.point(bute.length / Math.round(bute.length / 4.36));
  buteTower(mass, brick, glass, decks, face(mass, towerEnd, ring[0]), face(mass, ring[0], towerReturn));
  const outline = courtWing(mass, brick, formwork, glass, ring, towerReturn);
  outline.push(ring[7], ...terraceCut(terrace, 7),
    ring[8], ...terraceCut(face(mass, ring[8], ring[9]), 8),
    ring[9], ...front, ring[10], ...side, ...churchCuts(street), ...buteEntry);
  mass.block(outline, { top: 13.87, tone: precast, roof: roofs[1], edges: false });
  roofSheets(decks, ring, 13.9, 10);
  churchTerrace(mass, terrace);
  towerLanding(mass, entry);
  cornerBeds(mass, entry);
  const entryBays = 3;
  apartmentCorner(mass, brick, decks, entry, street, towerDepth, entry.length / entryBays);
  for (const x of [18, 46, 73, 94]) airBank(mass, street, x, 10, 13.9, 2);
  around(mass, ring, (f, i) => {
    if (i < 7) return;
    const { length: w, point, band } = f;
    const n = i === 9 ? entryBays : panelCount(i);
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      if (i === 10 && j >= n - 2) continue; // Side entry and adjoining Bute tower.
      const a = j * pitch, b = a + pitch;
      const grade = face(mass, point(a), point(b));
      if (i === 7 || i === 8 || (i === 10 && j >= 2)) {
        panelWing(mass, brick, glass, grade, i, j);
        continue;
      }
      // The single red bay beside the siding steps back and finishes
      // below the charcoal frame around the two corner windows.
      const setback = i === 9 && j === 0;
      const top = setback ? 14.06 : towerTop, depth = setback ? 0.28 : projection;
      band(a, b, 13.82, top, 0, FRONTAGE.paint[3], -1.19);
      towerFrame(grade, i, j, top);
      if (i !== 10 || j !== 1) {
        const wall = face(mass, point(a, depth), point(b, depth));
        towerWindows(mass, brick, glass, wall, depth, setback ? top : top - 0.71, i, j);
      }
      if (setback) band(a, b, top, top + 0.105, depth + 0.078, slate, -1.21);
      else band(a, b, top, top + 0.26, depth + 0.64, slate, -1.21);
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
  originCourt(shops, glass, outer, court);
  // Follow the three runs of the parapet with separate membrane
  // sheets. Join at the two court corners, leaving the lane open.
  const joint = [outer[0][0], court[3][1]];
  originDeck(decks, [...outer.slice(0, 4), ...court.slice(0, 4), joint]);
  originDeck(decks, [outer[3], outer[4], court.at(-1), court[0]]);
  originDeck(decks, [outer[4], outer[5], joint, ...court.slice(3)]);
  const church = face(shops.mass, outer[3], outer[4]);
  const south = face(shops.mass, outer[4], outer[5]);
  originPlant(shops.mass, face(shops.mass, outer[0], outer[1]), church, south);
  const { eastEnd, southStart, width } = originStair(shops, glass, church, south);
  const side = (start, end, groups) => kindredElevation(shops, glass, start, end, false, groups, woodBay);
  side(outer[0], outer[1], [[14, 'buff', 3], [20, 'entry'], [33, 'brick', 3], [40, 'panel', 2], [0, 'brick', 3]]);
  woodCorner(shops, glass, outer);
  side(outer[2], outer[3], [[0, 'brick', 4]]);
  // Keep the entrance on the existing walk. Stop the two flanking
  // brick runs at the white returns of the glazed stair.
  side(outer[3], eastEnd, [[5.3, 'brick'], [9.6, 'porch'], [14, 'panel'], [26, 'brick', 3],
    [32, 'entry'], [36.3, 'porch'], [0, 'brick', 2]]);
  side(southStart, outer[5], [[8.6, 'brick', 2], [13, 'porch'], [17.6, 'panel'],
    [25.6, 'buff', 2], [30, 'porch'], [39, 'buff', 2], [0, 'brick', 3]]);
  // Short folded awnings cast individual shadows over the windows.
  for (const [wall, start, end, count] of [[church, 14, 26, 3], [church, 36.3, church.length - width, 2],
    [face(shops.mass, southStart, outer[5]), 0, 8.6, 2]]) {
    const pitch = (end - start) / count;
    for (let j = 0; j < count; j++) {
      const x = start + (j + 0.5) * pitch;
      canopy(shops.mass, wall, x - 1.31, x + 1.31, 2.89, 3.42, 1.04, slate);
    }
  }
}

// The exterior photos around Wood show brick steps at the coping, with
// a shallow peak above a pale guard. The survey gives the plan only.
// Keep the existing storeys and use the long wall's door axes for the steps.
function woodCrown({ mass, brick }, { band, rect, point }, x, top, peaked, tone) {
  const l = x - 2.14, r = x + 2.14, shoulder = top + (peaked ? 0.74 : 1.03);
  band(l, r, top - 0.81, shoulder, 0.28, tone, -0.44);
  brickFace(brick, point(l, 0.28), point(r, 0.28), shoulder, tone, top - 0.81);
  band(l - 0.09, r + 0.09, top - 0.44, top - 0.29, 0.37, precast, 0.25);
  band(l - 0.08, r + 0.08, shoulder, shoulder + 0.11, 0.36, lintel, -0.51);
  // Tie the step back to the shop piers with two projecting brick
  // strips. The cream course continues around their flared caps.
  for (const u of [l - 0.28, r + 0.28]) {
    const cap = shoulder - 0.41;
    band(u - 0.2, u + 0.2, 0.43, cap, 0.14, tone, -0.32);
    brickFace(brick, point(u - 0.2, 0.14), point(u + 0.2, 0.14), cap, tone, 0.43, { rise: 0.43 });
    band(u - 0.24, u + 0.24, 0, 0.47, 0.23, cornice);
    band(u - 0.25, u + 0.25, 3.87, 4.13, 0.24, precast);
    band(u - 0.26, u + 0.26, top - 0.44, top - 0.29, 0.29, precast, -0.32);
    band(u - 0.29, u + 0.29, cap, cap + 0.12, 0.27, lintel, -0.38);
  }
  if (!peaked) return;
  const rise = shoulder + 0.11, half = 1.71;
  mass.loft(rect(x - half, x + half, 0.28, -0.44), rect(x - 0.04, x + 0.04, 0.28, -0.44),
    rise, rise + 0.75, tone, { cap: true });
  for (const sign of [-1, 1]) {
    const end = x + sign * half;
    mass.loft(rect(end - 0.14, end + 0.14, 0.36, -0.51), rect(x - 0.14, x + 0.14, 0.36, -0.51),
      rise, rise + 0.8, precast, { cap: true });
  }
}

// A shallow Juliet rail fits between the two brick jambs. Return
// the top rail to the wall, leaving the divided transom unobstructed.
function woodGuard({ band, panel }, l, r, y) {
  band(l - 0.09, r + 0.09, y - 0.15, y, 0.39, precast, -0.24);
  for (const h of [y + 0.11, y + 1.04]) band(l, r, h, h + 0.068, 0.34, lintel, 0.269);
  for (const u of [l, r]) {
    band(u - 0.034, u + 0.034, y, y + 1.108, 0.34, lintel, 0.269);
    band(u - 0.034, u + 0.034, y + 1.04, y + 1.108, 0.269, lintel);
  }
  for (let u = l + 0.15; u < r - 0.08; u += 0.15) panel(u - 0.016, u + 0.016, y + 0.17, y + 1.05, lintel, 0.31);
}

function woodFront(shops, glass, f, i, top) {
  const { mass, brick } = shops, { length: w, point, band } = f;
  const cuts = [], n = shopCount(w), pitch = w / n;
  const inset = d => face(mass, point(0, -d), point(w, -d));
  const upper = inset(0.24);
  for (let j = 0; j < n; j++) {
    // Use the same alternating centres as woodShopWalk, including the
    // two short, offset faces at the bend. No curb crosses a landing.
    const door = j % 2 === 0, depth = door ? 0.79 : 0.32;
    const a = j * pitch, b = a + pitch, x = (a + b) / 2;
    const width = Math.min(4.28, pitch - 1.25), l = x - width / 2, r = x + width / 2;
    const guard = i === 8 || (i === 10 && door);
    const tone = guard ? masonry[j === 2 ? 1 : 0] : masonry[2];
    const wall = (u, v, low, high) => {
      band(u, v, low, high, 0, tone, -depth);
      brickFace(brick, point(u), point(v), high, tone, low, { offset: -v, rise: low });
    };
    cuts.push(point(l), point(l, -depth), point(r, -depth), point(r));
    for (const [u, v] of [[a, l], [r, b]]) {
      brickFace(brick, point(u), point(v), top, tone, 0, { offset: -v });
      band(u, v, 0, 0.34, 0.14, cornice);
      band(u, v, 0.34, 0.43, 0.18, precast);
    }
    const shop = inset(depth), frame = door ? bronze : patina;
    storefront(shop, x, width - 0.24, door, frame);
    displayBay(mass, shop, x, width - 0.24, door, frame, glass);
    if (door) {
      band(l, r, 0, 0.016, 0.09, precast, -depth);
      band(l + 0.16, r - 0.16, 0.016, 0.02, -0.05, slate, -depth + 0.24);
    } else {
      band(l, r, 0, 0.31, 0.22, cornice, -depth);
      band(l, r, 0.31, 0.39, 0.27, precast, -depth);
    }

    // Bring the upper wall forward from the deep shop reveal, then
    // close the spandrels and side cheeks around each recessed light.
    band(l, r, 3.92, top, -0.24, tone, -depth);
    band(a, b, 3.91, 4.09, 0.16, precast, -depth);
    const half = guard ? 1.4 : width * 0.38;
    wall(l, x - half, 4.09, top);
    wall(x + half, r, 4.09, top);
    let base = 4.09;
    for (const head of [6.7, 9.84]) {
      const y = head - (guard ? 2.39 : 1.96);
      wall(x - half, x + half, base, y);
      lights(glass, upper, x - half, x + half, y, head, guard ? 2 : 3, lintel, i + j);
      upper.band(x - half, x + half, head - 0.54, head - 0.47, 0.106, lintel);
      band(x - half - 0.12, x + half + 0.12, head, head + 0.18, 0.09, guard ? precast : masonry[0], -0.24);
      if (guard) woodGuard(f, x - half, x + half, y);
      else band(x - half - 0.09, x + half + 0.09, y - 0.12, y, 0.16, precast, -0.24);
      base = head + 0.18;
    }
    wall(x - half, x + half, base, top);
    if (guard && i === 10 && j > 0) woodCrown(shops, f, x, top, j === 4, tone);
  }
  if (i >= 10) band(0, w, top - 0.81, top - 0.65, 0.19, cornice);
  return cuts;
}

// Follow the two shallow returns on the service court. Mitre the
// concrete splash strip and its low curb together, clear of the path.
function woodCourtEdge(mass, ring) {
  const runs = ring.slice(0, 5).map(([x, z], i) => {
    const [u, v] = ring[i + 1];
    return { ...edgeFrame(ring[i], ring[i + 1]), angle: Math.atan2(v - z, u - x) };
  });
  const joints = [0, ...runs.slice(1).map(({ angle }, i) => Math.tan((angle - runs[i].angle) / 2)), 0];
  runs.forEach(({ length, point }, i) => {
    const left = d => point(-joints[i] * d, d);
    const right = d => point(length + joints[i + 1] * d, d);
    const strip = (a, b, top, tone) => mass.block([left(b), right(b), right(a), left(a)],
      { top, tone, edges: false });
    strip(0, 0.36, 0.075, cornice);
    strip(0.36, 0.51, 0.15, precast);
  });
}

function woodShops(shops, { glass, decks }, ring) {
  const top = 10.87, insets = {};
  woodParapet(shops.mass, shops.brick, ring, top);
  woodCourtEdge(shops.mass, ring);
  const wall = face(shops.mass, ring[10], ring[11]);
  for (const x of [6, 28]) airBank(shops.mass, wall, x, 4.4, top + 0.024, 2);
  for (const i of [5, 6, 8, 10, 11]) {
    const f = face(shops.mass, ring[i], ring[(i + 1) % ring.length]);
    insets[i] = woodFront(shops, glass, f, i, top);
  }
  shell(shops, decks, ring, top, masonry[2], 10, (f, i) => {
    const { length: w, band } = f;
    if (w < 3.6) return;
    const n = shopCount(w), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      courtWindow(glass, f, x, pitch, j, true);
      for (const y of [4.73, 7.87]) {
        pairedSills(f, x, pitch, y, true);
        for (const s of [-1, 1]) sash(glass, f, x + s * pitch * 0.206, pitch * 0.264, y, y + 1.97, i + j);
      }
    }
    band(0, w, 3.99, 4.21, 0.23, lintel);
  }, { insets, hasParapet: i => i >= 5 && i <= 9 });
}

function chapel({ mass, brick }, { decks, glass }, ring) {
  const outline = [], top = 6.02, tone = masonry[0];
  // Only the walls step in. Carry the base, eaves and deck across
  // the window openings on the original building line.
  around(mass, ring, (f, i) => {
    outline.push(ring[i]);
    if (f.length < 0.5) return;
    shellTrim(f, top, true, i !== 5 && i !== 3);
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
  const top = 5.42, tone = masonry[3], insets = {};
  for (const i of [2, 4]) {
    const wall = face(shops.mass, ring[i], ring[i + 1]);
    insets[i] = workshopCourt(shops, glass, wall, top, tone);
  }
  const olney = face(shops.mass, ring[16], ring[17]);
  insets[16] = workshopFront(shops, glass, olney, top, tone);
  shell(shops, decks, ring, top, tone, 1, (f, i) => {
    if (i === ring.length - 1 || f.length < 4) return;
    const n = Math.max(1, Math.round(f.length / 6.2)), pitch = f.length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      workshopWindow(shops.mass, glass, f, x, pitch, j);
    }
  }, { insets });
  const end = face(shops.mass, r[9], r[10]);
  // Leave a strip of roof and flashing inside the diagonal survey cut.
  const monitor = end.rect(-8.5, 8, -4, -18.5);
  workshopMonitor(shops, glass, monitor, top);
  roofSheets(decks, monitor, 8.6, 0);
}

// The two public fronts are already built by bendFront. Finish just
// the elevations facing the service court and the Mariner approach.
export function marinerReturn(mass, brick, decks, { ring, top }, glass) {
  roofSheets(decks, ring, top + 0.025, 0);
  const side = face(mass, ring[2], ring[3]), court = face(mass, ring[3], ring[0]);
  const frontage = marinerLayout(side, true);
  returnBands(mass, side, court, top, frontage);
  airBank(mass, side, side.length * 0.64, 6.4, top + 0.025, 2);
  for (const [f, layout] of [[side, frontage], [court, marinerLayout(court)]]) {
    const inset = marinerBays(mass, brick, f, top, layout);
    const { width, bays } = layout;
    for (const [i, { x, entry }] of bays.entries()) {
      if (entry) {
        marinerEntry(mass, glass, f, entry);
      } else {
        displayFrame(f, x, width, 3, 0.74, inset);
        marinerLight(glass, inset, x, width, 0.74, 3.3, 3, i);
      }
      marinerLight(glass, inset, x, width, 5.12, 7.18, 2, i);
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
    case 407247329: {
      const rear = stJohns(shops, surfaces.decks, ring);
      buteAnnex(shops, surfaces, ring, rear);
      break;
    }
    case 893883330: woodShops(shops, surfaces, ring); break;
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
