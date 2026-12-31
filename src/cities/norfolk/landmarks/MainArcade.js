import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { bar, doors } from './NorthTrim.js';
import { deckSurface } from './MacArthurSouth.js';
import { deckRows } from '../props/Parking.js';
import { roofSheets } from './parts.js';

// Selden Arcade. Cut both vestibules out of the street wall before
// building the arch. The two streets meet the passage at different skews.
export const arcadeMouth = { half: 4.2, recess: 3.65 };
const { half, recess } = arcadeMouth;
const spring = 7.96, rise = 0.82;

export function seldenArcade(mass, { ring }, { glass, formwork, decks }) {
  const ends = [0, 10].map(i => face(mass, ring[i], ring[i + 1]));
  const notch = ({ length, point }) => {
    const l = length / 2 - half, r = l + 2 * half;
    return [point(l), point(l, -recess), point(r, -recess), point(r)];
  };
  const walls = [ring[0], ...notch(ends[0]), ...ring.slice(1, 11), ...notch(ends[1]), ...ring.slice(11)];
  mass.block(walls, { top: 8.86, tone: t.cornice, roof: t.roofs[1], edges: false });
  roofSheets(decks, walls, 8.88, 0);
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
      const a = side < 0 ? 0 : x + half + 0.92, b = side < 0 ? x - half - 0.92 : f.length;
      arcadeShops(glass, formwork, face(mass, f.point(a), f.point(b)));
    }
  });
  // Only the exposed return meets the small court to the west.
  // Stop the cornice and the display windows at the party wall.
  arcadeShops(glass, formwork, face(mass, ring[1], ring[2]), 1);

  // Keep the lantern on the axis of the two doors. The pitched cap
  // bears on continuous glazed cheeks above the two flat wings.
  const [main, plume] = ends.map(f => f.point(f.length / 2, -4.4));
  const spine = face(mass, main, plume), w = spine.length;
  spine.band(0, w, 8.86, 9.24, 3.56, t.slate, -3.56);
  spine.band(0, w, 9.24, 10.64, 3.27, t.bronze, -3.27);
  for (const s of [-1, 1]) {
    const side = face(mass, spine.point(s > 0 ? 0 : w, s * 3.27), spine.point(s > 0 ? w : 0, s * 3.27));
    lights(glass, side, 0, w, 9.26, 10.6, 72, t.slate);
  }
  const pitch = (l, r, lift, tone) => mass.loft(spine.rect(l, r, 3.52, -3.52),
    spine.rect(l, r, 0.18, -0.18), 10.6 + lift, 11.53 + lift, tone, { cap: true, soffit: true });
  pitch(0, w, 0, t.windows[3]);
  for (let j = 0; j <= 24; j++) {
    const a = (w - 0.15) * j / 24;
    spine.band(a, a + 0.15, 9.23, 10.68, 3.47, t.slate, -3.47);
    pitch(a, a + 0.15, 0.07, t.silver);
  }
}

function arcadeShops(glass, formwork, f, bays = 3) {
  const { length: w, point, band, panel } = f;
  brickFace(formwork, point(0), point(w), 8.86, t.paint[0], 0, { scale: 2.26 });
  band(0, w, 8.36, 9.15, 0.12, t.paint[0], -0.45);
  band(0, w, 9.15, 9.29, 0.24, t.lintel, -0.52);
  band(0, w, 4, 4.34, 0.23, t.precast);
  band(0, w, 0, 0.38, 0.13, t.cornice);
  // Carry the stone coursing through the heads of the three bays.
  const pitch = (w - 0.92) / bays;
  band(0, w, 7.58, 8.36, 0.14, t.paint[0]);
  panel(0, w, 8.34, 8.36, t.cornice, 0.15);
  for (let j = 0; j < bays; j++) {
    const l = 0.46 + j * pitch, r = l + pitch;
    lights(glass, f, l + 0.12, r - 0.12, 0.36, 4, 3, t.bronze, j);
    band(l, r, 3.22, 3.31, 0.11, t.bronze);
    lights(glass, f, l + 0.34, r - 0.34, 5.02, 7.58, 3, t.bronze, j + 1);
    panel(l + 0.34, r - 0.34, 5.76, 5.84, t.bronze, 0.097);
    band(l + 0.24, r - 0.24, 4.9, 5.02, 0.25, t.lintel);
    for (const u of [l, l + pitch / 2]) panel(u, u + 0.018, 7.58, 9.15, t.cornice, 0.15);
  }
  for (let j = 0; j <= bays; j++) {
    const u = 0.46 + j * pitch;
    band(u - 0.12, u + 0.12, 0.38, 4, 0.17, t.paint[0]);
    band(u - 0.34, u + 0.34, 4.34, 7.58, 0.14, t.paint[0]);
    for (let y = 5.02; y < 7.58; y += 0.82) panel(u - 0.34, u + 0.34, y, y + 0.018, t.cornice, 0.15);
  }
}

// Horizontal sections of the segmental arch widen towards the crown.
// The intrados runs all the way back to the recessed glass doors.
function arcadeArch(mass, f, main) {
  const { band, rect, point } = f;
  const w = 2 * half, crown = spring + rise, top = main ? 10.84 : 11.35;
  const height = x => crown - rise * ((x - half) / half) ** 2;
  for (const side of [-1, 1]) {
    const u = half + side * half;
    const section = x => rect(Math.min(u, x) - (side < 0 ? 0.04 : 0),
      Math.max(u, x) + (side > 0 ? 0.04 : 0), 0.16, -recess);
    for (let i = 0; i < 8; i++) {
      const a = u - side * half * i / 8, b = u - side * half * (i + 1) / 8;
      mass.loft(section(a), section(b), height(a), height(b), t.paint[0]);
    }
    const l = side < 0 ? -0.92 : w;
    band(l, l + 0.92, 0, top, 0.16, t.paint[0], -recess - 0.45);
    for (let y = 0.82; y < spring; y += 0.82) f.panel(l, l + 0.92, y, y + 0.018, t.cornice, 0.17);
  }
  band(0, w, crown, top, 0.16, t.paint[0], -recess - 0.45);
  band(-0.92, w + 0.92, top, top + 0.18, 0.27, t.lintel, -recess - 0.55);
  band(-0.92, w + 0.92, top - 0.88, top - 0.78, 0.22, t.precast);
  for (let i = 0; i <= 6; i++) {
    const a = i * w / 6;
    f.panel(a, a + 0.018, crown + 0.53, top, t.cornice, 0.17);
  }
  f.panel(-0.92, w + 0.92, crown + 0.51, crown + 0.53, t.cornice, 0.17);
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
    bay.panel(0, bay.length, 5.14, 7.94, t.bronze, 0, t.slate);
    for (const y of [5.18, 5.52, 6.52, 7.52, 7.86]) bay.panel(0, bay.length, y, y + 0.058, t.roofs[0], 0.038);
    for (const u of [0, bay.length / 2]) bay.panel(u, u + 0.038, 5.14, 7.94, t.roofs[2], 0.052);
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
  mass.block(inset, { base: podium, top: roof - pitch, tone: t.tires, roof: t.roofs[1], edges: false });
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
    if (i >= 7 && i < 50 || i >= 52 && i < 70) return;
    f.panel(0, f.length, podium, roof, t.cornice, 0.042, stone);
    f.band(0, f.length, roof, roof + 0.85, 0.08, t.precast, -0.27);
    for (let j = 0; j < tiers; j++) {
      const y = podium + pitch * j;
      f.panel(0, f.length, y + 1.32, y + 2.6, t.recess, 0.061);
    }
  });
}
