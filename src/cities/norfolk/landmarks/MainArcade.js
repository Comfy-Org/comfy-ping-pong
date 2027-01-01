import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { bar, doors } from './NorthTrim.js';
import { deckSurface } from './MacArthurSouth.js';
import { deckRows } from '../props/Parking.js';
import { roofSheets } from './parts.js';

// Selden Arcade. Both street walls sit on the survey, but the display
// cases and the doors are set back by different amounts.
export const arcadeMouth = { half: 3.76, recess: 3.65 };
const { half, recess } = arcadeMouth;
const spring = 8.46, rise = 0.76, jambWidth = 1.02, inset = 0.54;
const wingRoof = 9.42;

export function seldenArcade(mass, { ring }, { glass, formwork, decks }) {
  const ends = [0, 10].map(i => face(mass, ring[i], ring[i + 1]));
  const notch = ({ length, point }, main) => {
    const l = length / 2 - half, r = length / 2 + half;
    return [point(0, -inset), point(l - 0.08, -inset), point(l - 0.08, -recess),
      point(r + 0.08, -recess), point(r + 0.08, -inset), point(main ? length - inset : length, -inset)];
  };
  const court = face(mass, ring[1], ring[2]);
  const walls = [...notch(ends[0], true), court.point(court.length, -inset), ...ring.slice(2, 10),
    ...notch(ends[1], false), ...ring.slice(12)];
  mass.block(walls, { top: wingRoof, tone: t.cornice, roof: t.roofs[1], edges: false });
  roofSheets(decks, walls, wingRoof + 0.02, 0);
  ends.forEach((f, i) => {
    const x = f.length / 2;
    const portal = face(mass, f.point(x - half), f.point(x + half));
    arcadeArch(mass, portal, i === 0);
    const rear = face(mass, portal.point(0, -recess), portal.point(2 * half, -recess));
    const head = i ? 6.24 : 4.82;
    lights(glass, rear, 0, 2 * half, 0, head, 8, t.bronze);
    for (const s of [-1, 1]) doors(rear, half + s * half / 4, half / 4, t.bronze, 2.66);
    rear.band(0, 2 * half, 2.66, 2.78, 0.16, t.bronze);
    rear.band(0, 2 * half, head, head + 0.24, 0.18, t.precast);
    for (const side of [-1, 1]) {
      const u = half + side * half;
      const jamb = face(mass, portal.point(u, side < 0 ? 0 : -recess), portal.point(u, side < 0 ? -recess : 0));
      lights(glass, jamb, 0.44, recess - 0.12, 0.38, 3.25, 3, t.bronze, i);
      jamb.band(0, recess, head, head + 0.24, 0.1, t.precast);
      const a = side < 0 ? 0 : x + half + jambWidth, b = side < 0 ? x - half - jambWidth : f.length;
      arcadeShops(mass, glass, formwork, face(mass, f.point(a), f.point(b)));
    }
  });
  arcadeShops(mass, glass, formwork, court, 1);

  // Return the end walls around the library court and follow the
  // jogs of both party walls with a low coping above the roof sheets.
  for (let i = 2; i < ring.length; i++) {
    if (i === 10) continue;
    const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const high = i === 11 || i === 2 || i === 9 || i === 16;
    const top = high ? 10.37 : 9.89;
    if (i >= 11) brickFace(formwork, f.point(0), f.point(f.length), wingRoof, t.paint[0], 0, { scale: 2.26 });
    f.band(0, f.length, wingRoof, top, 0.02, t.paint[0], -0.31);
    f.band(0, f.length, top, top + 0.13, 0.09, t.lintel, -0.38);
  }
  const [main, plume] = ends.map(f => f.point(f.length / 2, -4.36));
  lantern(mass, glass, face(mass, main, plume));
}

// Give the glazed ridge real slopes in the reflective batch. The
// raised curb, continuous eaves and ridge tie the two end blocks together.
function lantern(mass, glass, spine) {
  const { length: w, band, rect, point } = spine;
  const sill = wingRoof + 0.38, eave = 11.02, peak = 12.24;
  band(0, w, wingRoof, sill, 3.64, t.roofs[0], -3.64);
  band(0, w, sill, eave, 3.28, t.slate, -3.28);
  for (const s of [-1, 1]) {
    const side = face(mass, point(s > 0 ? 0 : w, s * 3.28), point(s > 0 ? w : 0, s * 3.28));
    lights(glass, side, 0, w, sill, eave, 72, t.slate);
  }
  band(0, w, eave - 0.16, eave, 3.55, t.silver, -3.55);
  const pitch = (batch, a, b, lift, tone) => batch.loft(rect(a, b, 3.48, -3.48),
    rect(a, b, 0.11, -0.11), eave + lift, peak + lift, tone);
  pitch(glass, 0, w, 0, t.windows[3]);
  band(0, w, peak - 0.08, peak + 0.13, 0.24, t.silver, -0.24);
  for (let j = 0; j <= 24; j++) {
    const a = (w - 0.15) * j / 24;
    band(a, a + 0.15, sill, eave, 3.44, t.slate, -3.44);
    pitch(mass, a, a + 0.15, 0.064, t.silver);
  }
}

// Broad shop lights below smaller punched triplets. Build the piers
// and spandrels solid so the sills and reveals shade the recessed glass.
function arcadeShops(mass, glass, formwork, f, bays = 3) {
  const { length: w, point, band, panel } = f;
  const stone = (a, b, y, h) => {
    band(a, b, y, h, 0, t.paint[0], -inset - 0.06);
    brickFace(formwork, point(a), point(b), h, t.exchangeStone, y, { scale: 1.68, offset: a, rise: y });
    for (let line = Math.ceil((y + 0.12) / 0.82) * 0.82; line < h - 0.12; line += 0.82) {
      panel(a, b, line, line + 0.022, t.cornice, 0.034);
    }
  };
  const rear = face(mass, point(0, -0.39), point(w, -0.39));
  const pitch = (w - 0.84) / bays;
  stone(0, w, 0, 0.57);
  stone(0, w, 4.04, 6.09);
  stone(0, w, 8.31, 10.37);
  band(0, w, 0.51, 0.61, 0.09, t.lintel, -0.42);
  band(0, w, 4.04, 4.31, 0.11, t.precast, -0.44);
  band(0, w, 4.31, 4.39, 0.16, t.lintel);
  band(0, w, 9.46, 9.55, 0.12, t.lintel);
  band(0, w, 10.37, 10.5, 0.09, t.lintel, -0.6);
  for (let j = 0; j <= bays; j++) {
    const u = 0.42 + j * pitch;
    const pier = (r, y, h) => stone(j ? u - r : 0, j === bays ? w : u + r, y, h);
    pier(0.19, 0.57, 4.04);
    pier(0.58, 6.09, 8.31);
    if (j === bays) break;
    const a = u + 0.58, b = u + pitch - 0.58;
    lights(glass, rear, u + 0.19, u + pitch - 0.19, 0.61, 4.04, bays === 1 ? 4 : 3, t.bronze, j);
    rear.band(u + 0.19, u + pitch - 0.19, 3.21, 3.32, 0.14, t.bronze);
    lights(glass, rear, a, b, 6.09, 8.31, 3, t.bronze, j + 1);
    rear.panel(a, b, 7.39, 7.47, t.bronze, 0.095);
    band(a - 0.09, b + 0.09, 5.97, 6.09, 0.12, t.lintel, -0.45);
    band(a - 0.13, b + 0.13, 8.31, 8.49, 0.08, t.precast, -0.46);
    for (const x of [a, b]) {
      panel(x, x + 0.022, 4.39, 5.97, t.cornice, 0.033);
      panel(x, x + 0.022, 8.49, 10.37, t.cornice, 0.033);
    }
  }
}

// Horizontal sections of the segmental arch widen towards the crown.
// The intrados runs all the way back to the recessed glass doors.
function arcadeArch(mass, f, main) {
  const { band, rect, point } = f;
  const w = 2 * half, crown = spring + rise, top = main ? 11.56 : 11.84;
  const height = x => crown - rise * ((x - half) / half) ** 2;
  for (const side of [-1, 1]) {
    const u = half + side * half;
    const section = x => rect(Math.min(u, x) - (side < 0 ? 0.04 : 0),
      Math.max(u, x) + (side > 0 ? 0.04 : 0), 0.16, -recess);
    for (let i = 0; i < 8; i++) {
      const a = u - side * half * i / 8, b = u - side * half * (i + 1) / 8;
      mass.loft(section(a), section(b), height(a), height(b), t.paint[0]);
    }
    const l = side < 0 ? -jambWidth : w;
    band(l, l + jambWidth, 0, top, 0.16, t.paint[0], -recess - 0.45);
    // Tall fluted jambs terminate in a shallow capital below the attic.
    for (let j = 0; j < 8; j++) {
      const x = l + 0.093 + j * 0.114;
      f.panel(x, x + 0.036, 0.31, 10.28, t.cornice, 0.178);
    }
    band(l, l + jambWidth, 0, 0.31, 0.21, t.precast);
    band(l - 0.06, l + jambWidth + 0.06, 10.28, 10.49, 0.28, t.lintel);
  }
  band(0, w, crown, top, 0.16, t.paint[0], -recess - 0.45);
  const edge = w + jambWidth;
  band(-jambWidth, edge, 10.49, 10.62, 0.23, t.precast);
  band(-jambWidth, edge, top, top + 0.14, 0.24, t.lintel, -recess - 0.55);
  band(-0.52, w + 0.52, top + 0.14, top + 0.48, 0.15, t.paint[0], -recess - 0.43);
  band(-0.54, w + 0.54, top + 0.48, top + 0.57, 0.2, t.lintel, -recess - 0.48);
  for (let i = 0; i <= 6; i++) {
    const a = i * w / 6;
    f.panel(a, a + 0.018, crown + 0.53, top, t.cornice, 0.17);
  }
  f.panel(0, w, crown + 0.51, crown + 0.53, t.cornice, 0.17);
  // A folded stone band follows the curve over both openings.
  for (let j = 0; j < 14; j++) {
    const x = w * (j + 0.5) / 14;
    for (const end of [x - w / 28, x + w / 28]) {
      bar(mass, f, end, height(end) + 0.44, x, height(x) + 0.12, 0.056, 0.21, t.precast);
    }
  }
  if (!main) return;
  // The bronze screen bows out from the gallery beam on Main.
  band(0, w, 4.88, 5.14, -0.26, t.bronze, -recess);
  const bow = j => point(w * j / 12, -1.1 + 0.78 * (1 - ((j - 6) / 6) ** 2));
  for (let j = 0; j < 12; j++) {
    const bay = face(mass, bow(j), bow(j + 1));
    bay.panel(0, bay.length, 5.14, 8.29, t.bronze, 0, t.slate);
    for (const y of [5.18, 5.52, 6.52, 7.52, 8.19]) bay.panel(0, bay.length, y, y + 0.058, t.roofs[0], 0.038);
    for (const u of [0, bay.length / 2]) bay.panel(u, u + 0.038, 5.14, 8.29, t.roofs[2], 0.052);
  }
}

// Measure the drive and its flared apron on Atlantic from the same
// two jambs. All three lanes, including the islands, sit behind the walk.
export const garageDrive = { left: 1.36, right: 15.72, depth: 9.2 };

function driveBays(mass, formwork, f) {
  const { band, rect, point } = f;
  const { left: l, right: r, depth } = garageDrive;
  band(l, r, 0, 0.024, 0, t.roofs[1], -depth);
  band(l, r, 0, 3.64, -depth + 0.08, t.tires, -depth);
  band(l, r, 3.56, 4.32, 0.13, t.cornice, -depth);
  brickFace(formwork, point(l, 0.13), point(r, 0.13), 4.32, t.paint[0], 3.56, { scale: 1.68 });
  for (const [a, b] of [[0, l], [r, 2 * f.length / 5]]) {
    band(a, b, 0, 4.32, 0.06, t.precast, -depth);
    brickFace(formwork, point(a, 0.06), point(b, 0.06), 4.32, t.paint[0], 0, { scale: 1.68 });
  }
  for (const y of [0.38, 1.46, 2.54]) {
    band(l, l + 0.042, y, y + 0.044, -0.14, t.slate, -depth);
    band(r - 0.042, r, y, y + 0.044, -0.14, t.slate, -depth);
  }
  for (const d of [-0.22, -3.58, -6.94]) {
    band(l, r, 3.18, 3.56, d, t.slate, d - 0.45);
    for (let i = 0; i < 3; i++) {
      const x = l + (i + 0.5) * (r - l) / 3;
      band(x - 0.82, x + 0.82, 3.08, 3.18, d, t.lintel, d - 0.26);
    }
  }
  for (let i = 1; i < 3; i++) {
    const x = l + (r - l) * i / 3;
    const bed = inset => {
      const radius = 0.56 - inset;
      return Array.from({ length: 9 }, (_, j) => point(x - radius * Math.cos(j * Math.PI / 8),
        -1.21 + radius * Math.sin(j * Math.PI / 8))).concat([point(x + radius, -depth), point(x - radius, -depth)]);
    };
    mass.loft(bed(0), bed(0.04), 0.024, 0.155, t.precast);
    mass.loft(bed(0.04), bed(0.046), 0.155, 0.212, t.churchGold, { cap: true });
    mass.loft(bed(0.13), bed(0.14), 0.212, 0.22, t.precast, { cap: true });
    band(x - 0.32, x + 0.32, 0.21, 3.56, -4.24, t.cornice, -5.14);
    for (const d of [-1.14, -3.58]) {
      const post = radius => rect(x - radius, x + radius, d + radius, d - radius);
      mass.loft(post(0.11), post(0.09), 0.21, 1.31, t.churchGold, { cap: true });
    }
    band(x - 0.29, x + 0.29, 0.21, 1.44, -2.1, t.slate, -2.82);
  }
}

// The link across Main ends at the survey vertex between two bays.
// Span both bays under one canopy and centre the doors on that link.
export function shopEntries(ring, wall) {
  const [x, z] = ring[66], [u, v] = wall.point(1);
  const [a, b] = ring[68];
  return [0.15 * wall.length, (a - x) * (u - x) + (b - z) * (v - z), 0.75 * wall.length];
}

// The shop glass turns in under the green brow. Recess the doors
// a second time, leaving the whole limestone sill behind the jambs.
function shopBay(mass, glass, formwork, f, a, b, mid, seed) {
  const { band, point } = f;
  const entry = mid !== undefined;
  const l = a + 0.42, r = b - 0.42;
  const pane = (x, y, d) => face(mass, point(x, d), point(y, d));
  for (const x of [a, r]) {
    band(x, x + 0.42, 0, 4.34, 0.086, t.cornice, -1.54);
    brickFace(formwork, point(x, 0.086), point(x + 0.42, 0.086), 4.34, t.paint[0], 0, { scale: 1.68 });
    band(x, x + 0.42, 0, 0.42, 0.14, t.slate, -0.59);
  }
  const display = (x, y, n) => {
    const window = pane(x, y, -0.48);
    band(x, y, 0, 4.12, -0.49, t.tires, -1.53);
    lights(glass, window, 0, y - x, 0.39, 3.08, n, t.bronze, seed);
    band(x, y, 0, 0.36, 0.036, t.slate, -0.51);
    band(x, y, 0.36, 0.42, 0.092, t.cornice, -0.55);
  };
  if (entry) {
    const left = mid - 1.26, right = mid + 1.26;
    display(l, left, Math.ceil((left - l) / 1.32));
    display(right, r, Math.ceil((r - right) / 1.32));
    const door = pane(left, right, -1.32);
    lights(glass, door, 0, door.length, 0.035, 3.06, 2, t.bronze, seed);
    doors(door, 1.26, 1.22, t.bronze, 2.56);
    for (const x of [left, right]) {
      const outer = point(x, -0.48), inner = point(x, -1.32);
      const jamb = x === left ? face(mass, outer, inner) : face(mass, inner, outer);
      lights(glass, jamb, 0, jamb.length, 0.39, 3.06, 1, t.bronze, seed);
      jamb.band(0, jamb.length, 0, 0.39, 0.07, t.slate);
    }
    band(left, right, 0, 0.027, 0, t.roofs[2], -1.42);
  } else display(l, r, 5);
  band(l, r, 3.04, 3.31, 0.06, t.patina, -1.52);
  canopy(mass, f, l, r, 3.13, entry ? 4.28 : 4.01, entry ? 1.5 : 1.04, t.patina);
  lights(glass, pane(l, r, -0.34), 0, r - l, 3.33, 4.13, Math.ceil((r - l) / 1.31), t.slate, seed);
  band(l, r, 4.11, 4.33, 0.13, t.precast, -1.55);
}

// Cut the circular well out of both the concrete and its wearing
// surface. The last turn rises one storey to a level landing facing
// the main deck, with the lower end tucked beneath it.
function garageRoof(mass, formwork, ring, deck, roof, pitch) {
  const radial = (i, radius) => {
    const a = (i + 2) * Math.PI / 24;
    return [-48.53 + radius * Math.cos(a), 795.49 + radius * Math.sin(a)];
  };
  const circle = r => Array.from({ length: 48 }, (_, i) => radial(i, r));
  const holes = [circle(10.78).reverse()];
  mass.block(ring, { base: roof - 0.34, top: roof, holes, tone: t.slate, edges: false, soffit: true });
  deckSurface(formwork, ring, holes, deck, roof);
  const hub = circle(4.18);
  mass.block(hub, { base: roof - pitch, top: roof + 0.81, tone: t.cornice, roof: t.recess, edges: false });
  mass.block(circle(4.23), { base: roof + 0.81, top: roof + 0.91, holes: [circle(3.88).reverse()], tone: t.lintel, edges: false });
  const section = (i, a, b) => [radial(i, a), radial(i, b), radial(i + 0.2, b), radial(i + 0.2, a)];
  const level = i => roof + 0.016 - pitch * (48 - i) / 48;
  for (let i = 0; i < 48; i++) {
    const strip = (a, b) => [radial(i, a), radial(i, b), radial(i + 1, b), radial(i + 1, a)];
    for (const [a, b, lift, color] of [[4.15, 10.78, 0, t.roofs[1]], [4.17, 4.44, 0.12, t.lintel],
      [7.42, 7.54, 0.016, t.lintel], [10.49, 10.78, 0.12, t.cornice]]) {
      mass.loft(section(i, a, b), section(i + 1, a, b), level(i) + lift, level(i + 1) + lift, color);
    }
    if (i < 6) {
      mass.block(strip(4.16, 10.78), { base: roof - 0.3, top: roof + 0.016, tone: t.slate, roof: t.roofs[1], edges: false, soffit: true });
    } else {
      mass.block(strip(10.72, 11), { base: roof - pitch, top: roof + 0.78, tone: t.precast, edges: false });
    }
  }
  // Guard the exposed end of the level slab above the descending lane.
  face(mass, radial(6, 4.15), radial(6, 10.87)).band(0, 6.72, roof, roof + 0.78, 0.2, t.precast);
  const aisle = face(mass, deck.point(0, -40), deck.point(0));
  deckRows(mass, aisle, roof + 0.019, [[35.25, 9, 16], [23, 4, 19], [17.6, 4, 19], [4.2, 9, 14]]);
}

// The west face rises directly behind the arcade. Cut back the dark
// deck core so the paired openings have deep returns at oblique angles.
function westDeck(formwork, wall, podium, pitch, tiers) {
  const { length: w, point, band } = wall;
  const bays = 6, bay = w / bays, roof = podium + pitch * tiers;
  const stone = (l, r, y, h) => {
    band(l, r, y, h, 0.06, t.precast, -0.63);
    brickFace(formwork, point(l, 0.06), point(r, 0.06), h, t.paint[0], y,
      { scale: 1.5, rise: y, offset: l });
  };
  for (let j = 0; j < tiers; j++) {
    const y = podium + j * pitch;
    stone(0, w, y, y + 1.32);
    band(0, w, y + 1.32, y + 1.41, 0.12, t.lintel, -1.76);
    band(0, w, y + 2.6, y + pitch, -0.08, t.recess, -1.76);
    band(0, w, y + 2.6, y + pitch, 0.06, t.paint[0], -0.12);
    wall.panel(0, w, y + 1.41, y + 2.6, t.tires, -1.54, t.slate);
  }
  for (let j = 0; j <= 2 * bays; j++) {
    const x = j * bay / 2, r = j % 2 ? 0.17 : 0.48;
    const a = Math.max(0, x - r), b = Math.min(w, x + r);
    band(a, b, podium, roof, 0.105, t.paint[0], -1.77);
  }
  // The stair enclosure on Main steps above the corner of the deck.
  stone(0, w, roof, roof + 0.77);
  band(0, w, roof + 0.77, roof + 0.9, 0.15, t.lintel, -0.56);
  band(1.12, 7.9, roof, roof + 2.88, -0.67, t.precast, -5.2);
  brickFace(formwork, point(1.12, -0.67), point(7.9, -0.67), roof + 2.88, t.paint[0], roof + 0.77);
  band(1, 8.02, roof + 2.88, roof + 3.07, -0.54, t.lintel, -5.31);
}

// The garage turns from Atlantic to Main in a continuous glazed arc.
// Pull the backing drum and deck walls in behind the surveyed corners.
// The outer piers and spandrels leave actual openings on both streets.
export function mainGarage(mass, { ring }, { glass, formwork, decks }) {
  const podium = 10.85, pitch = 2.94, tiers = 5, roof = podium + tiers * pitch;
  const arc = ring.slice(54, 67);
  const stone = t.paint[0];
  const street = face(mass, ring[66], ring[70]), drive = face(mass, ring[52], ring[54]);
  const { left, right, depth } = garageDrive;
  const podiumWall = [...ring.slice(0, 52), drive.point(0, -1.46), drive.point(left - 0.08, -1.46),
    drive.point(left - 0.08, -depth), drive.point(right + 0.08, -depth), drive.point(right + 0.08, -1.46),
    drive.point(drive.length, -1.46), ...arc, street.point(0, -1.46), street.point(street.length, -1.46)];
  mass.block(podiumWall, { top: 4.32, tone: t.recess, edges: false });
  mass.block(ring, { base: 4.32, top: podium, tone: t.precast, soffit: true, edges: false });
  driveBays(mass, formwork, drive);
  const inset = ring.map(([x, z], i) => {
    if (i < 52) return [x, z];
    return [x - (i <= 66 ? 1.42 : 0.49), z - (i >= 54 ? 1.63 : 0.23)];
  });
  const west = face(mass, ring[1], ring[5]);
  const core = [inset[0], west.point(0, -1.78), west.point(west.length, -1.78), ...inset.slice(6)];
  westDeck(formwork, west, podium, pitch, tiers);
  mass.block(core, { base: podium, top: roof - pitch, tone: t.tires, roof: t.roofs[1], edges: false });
  garageRoof(mass, formwork, inset, street, roof, pitch);

  for (const [start, end, count] of [[52, 54, 5], [66, 70, 10]]) {
    const f = face(mass, ring[start], ring[end]);
    const { length: w, band, point: at } = f;
    const bay = w / count;
    const entries = start === 52 ? { 4: 4.5 * bay } : Object.fromEntries(
      shopEntries(ring, f).map((centre, i) => [1 + 3 * i, centre]));
    brickFace(formwork, at(0), at(w), podium, stone, 4.32, { scale: 1.68 });
    // The Atlantic elevation opens onto two intermediate decks
    // above the drive. The bridge bears between the paired slots.
    if (start === 52) {
      for (const y of [4.42, 7.48]) {
        band(0, 2 * bay, y, y + 0.76, 0.46, t.cornice, -0.04);
        for (let k = 0; k < 4; k++) {
          const l = k * bay / 2, r = l + bay / 2;
          band(l, l + 0.42, y + 0.76, y + 2.46, 0.46, stone, -0.05);
          f.panel(l + 0.42, r, y + 0.76, y + 2.46, t.tires, 0.06, t.recess);
          band(l, r, y + 2.46, y + 3.06, 0.46, stone, -0.05);
        }
      }
    }
    band(0, w, 10.41, podium, 0.6, t.cornice, -0.41);
    for (let i = 0; i < count; i++) {
      const a = bay * i, x = a + bay / 2;
      if (start === 52 && i < 2) continue;
      if (start !== 66 || i !== 5) {
        const span = start === 66 && i === 4 ? 2 * bay : bay;
        shopBay(mass, glass, formwork, f, a, a + span, entries[i], i);
      }
      band(a, a + 0.37, 4.32, 7.38, 0.28, t.precast);
      band(a + bay - 0.37, a + bay, 4.32, 7.38, 0.28, t.precast);
      band(a, a + bay, 7.03, 7.31, 0.31, t.cornice);
      lights(glass, f, a + 0.71, a + bay - 0.71, 4.65, 7.03, 4, t.slate, i);
      for (const s of [-1, 1]) {
        bar(mass, f, x, 9.77, x + s * 0.8, 8.91, 0.13, 0.21, t.cornice);
        bar(mass, f, x, 8.05, x + s * 0.8, 8.91, 0.13, 0.21, t.cornice);
      }
      const diamond = r => f.rect(x - r, x + r, 0.12, 0);
      mass.loft(diamond(0.01), diamond(0.8), 8.05, 8.91, t.lancet);
      mass.loft(diamond(0.8), diamond(0.01), 8.91, 9.77, t.lancet);
    }

    // Paired slot openings between deep concrete returns.
    for (let j = 0; j < tiers; j++) {
      const y = podium + j * pitch;
      band(0, w, y, y + 1.32, 0.04, t.precast, -2.26);
      brickFace(formwork, at(0, 0.04), at(w, 0.04), y + 1.32, stone, y, { scale: 1.5, rise: y });
      // Dark soffit and reveal behind the shallow limestone lintel.
      // Otherwise the bright underside fills the slots from below.
      band(0, w, y + 2.58, y + pitch, -0.054, t.tires, -2.26);
      band(0, w, y + 2.6, y + pitch, 0.038, stone, -0.06);
      // Leave the outer openings clear. The offset inner posts and
      // guard rail stay visible against the shaded back of the deck.
      f.panel(0, w, y + 1.32, y + 2.59, t.tires, -1.83, t.recess);
      band(0, w, y + 1.58, y + 1.65, -0.26, t.slate, -0.34);
      for (let k = 0; k < count; k++) {
        const u = (k + 0.34) * bay;
        band(u, u + 0.46, y + 1.32, y + 2.58, -0.98, t.roofs[1], -1.58);
      }
    }
    for (let i = 0; i <= 2 * count; i++) {
      const x = i * bay / 2, r = i % 2 ? 0.16 : 0.52;
      const l = Math.max(0, x - r), h = Math.min(w, x + r);
      band(l, h, podium, roof, 0.047, t.cornice, -0.55);
      brickFace(formwork, at(l, 0.06), at(h, 0.06), roof, stone, podium, { scale: 1.5, offset: l });
    }
    band(0, w, roof, roof + 0.73, 0.09, stone, -0.39);
    band(0, w, roof + 0.73, roof + 0.85, 0.16, t.lintel, -0.46);
    // A stair head at the far end breaks the long parapet line.
    const l = start === 52 ? 1.1 : w - 8;
    band(l, l + 6.9, roof, roof + 3.14, -1.65, t.precast, -7.1);
    brickFace(formwork, at(l, -1.65), at(l + 6.9, -1.65), roof + 3.14, stone, roof, { scale: 1.68 });
    lights(glass, face(mass, at(l, -1.65), at(l + 6.9, -1.65)), 1.02, 5.88, roof + 1.24, roof + 2.62, 4, t.slate);
    band(l - 0.2, l + 7.1, roof + 3.14, roof + 3.41, -1.46, stone, -7.28);
    const vent = f.rect(l + 1.08, l + 5.82, -2.94, -6.37);
    mass.block(vent, { base: roof + 3.41, top: roof + 4.22, tone: t.roofs[1], edges: false });
    roofSheets(decks, vent, roof + 4.23, 0);
  }

  for (let i = 1; i < arc.length; i++) {
    const f = face(mass, arc[i - 1], arc[i]);
    const w = f.length;
    for (const [y, h] of [[0, 4], [4, 7.3], [7.3, podium],
      ...Array.from({ length: tiers }, (_, j) => [podium + j * pitch, podium + (j + 1) * pitch])]) {
      f.band(0, w, y, h, 0, t.windows[1], -2.37);
      lights(glass, f, 0, w, y, h - 0.61, 1, t.slate, i);
      f.band(-0.02, w + 0.02, h - 0.61, h, 0.13, t.rotundaGreen, -0.12);
    }
    f.band(-0.09, w + 0.09, 3.39, 3.61, 1.2, t.patina);
    f.band(-0.02, w + 0.02, roof, roof + 0.85, 0.15, t.silver, -0.34);
  }
  // The circular ramp occupies the shared arc behind the library.
  // Carry horizontal reveals around the drum to the open roof deck.
  for (let i = 7; i < 50; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    f.panel(0, f.length, podium, roof, t.cornice, 0.04, stone);
    for (let j = 0; j < tiers; j++) {
      const y = podium + pitch * j;
      f.panel(0, f.length, y + 1.44, y + 2.47, t.recess, 0.064);
    }
    f.band(0, f.length, roof, roof + 0.88, 0.08, t.precast, -0.27);
  }
  around(mass, inset, (f, i) => {
    if (i >= 1 && i < 5 || i >= 7 && i < 50 || i >= 52 && i < 70) return;
    f.panel(0, f.length, podium, roof, t.cornice, 0.042, stone);
    f.band(0, f.length, roof, roof + 0.85, 0.08, t.precast, -0.27);
    for (let j = 0; j < tiers; j++) {
      const y = podium + pitch * j;
      f.panel(0, f.length, y + 1.32, y + 2.6, t.recess, 0.061);
    }
  });
}
