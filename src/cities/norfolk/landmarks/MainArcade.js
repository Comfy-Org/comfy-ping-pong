import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, storefront } from './StreetFront.js';
import { bar, doors } from './NorthTrim.js';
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

// The garage turns from Atlantic to Main in a continuous glazed arc.
// Pull the backing drum and deck walls in behind the surveyed corners.
// The outer piers and spandrels leave actual openings on both streets.
export function mainGarage(mass, { ring }, { glass, formwork, decks }) {
  const podium = 10.85, pitch = 2.94, tiers = 5, roof = podium + tiers * pitch;
  const arc = ring.slice(54, 67);
  const stone = t.paint[0];
  mass.block(ring, { top: podium, tone: t.precast, edges: false });
  const inset = ring.map(([x, z], i) => {
    if (i < 52) return [x, z];
    return [x - (i <= 66 ? 1.42 : 0.49), z - (i >= 54 ? 1.63 : 0.23)];
  });
  mass.block(inset, { base: podium, top: roof, tone: t.tires, roof: t.roofs[1], edges: false });
  roofSheets(decks, inset, roof + 0.028, 0);

  for (const [start, end, count] of [[52, 54, 5], [66, 70, 10]]) {
    const f = face(mass, ring[start], ring[end]);
    const { length: w, band, point: at } = f;
    const bay = w / count;
    brickFace(formwork, at(0), at(w), podium, stone, 0, { scale: 1.68 });
    band(0, w, 10.41, podium, 0.6, t.cornice, -0.41);
    for (let i = 0; i < count; i++) {
      const a = bay * i, x = a + bay / 2;
      const entry = start === 52 && i < 2;
      if (entry) {
        f.panel(a, a + bay, 0.02, 4.37, t.tires, 0.11);
        band(a, a + bay, 4.37, 4.61, 0.32, t.cornice);
      } else {
        storefront(f, x, bay - 0.68, i % 3 === 1, t.patina);
      }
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
      f.panel(0, w, y + 1.32, y + 2.59, t.tires, -0.42, t.recess);
    }
    for (let i = 0; i <= 2 * count; i++) {
      const x = i * bay / 2, r = i % 2 ? 0.16 : 0.52;
      const l = Math.max(0, x - r), h = Math.min(w, x + r);
      band(l, h, podium, roof, 0.047, t.cornice, -0.55);
      brickFace(formwork, at(l, 0.06), at(h, 0.06), roof, stone, podium, { scale: 1.5, offset: l });
    }
    band(0, w, roof, roof + 0.42, 0.09, stone, -0.39);
    // A stair head at the far end breaks the long parapet line.
    const l = start === 52 ? 1.1 : w - 8;
    band(l, l + 6.9, roof, roof + 3.14, -1.65, t.precast, -7.1);
    band(l - 0.2, l + 7.1, roof + 3.14, roof + 3.41, -1.46, stone, -7.28);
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
    f.band(-0.02, w + 0.02, roof, roof + 0.44, 0.15, t.silver, -0.34);
  }
  // Turn the parapet around the upper ramp landing. Two rows of
  // stalls face a continuous aisle, clear of both stair heads.
  const deck = face(mass, ring[66], ring[70]);
  for (const depth of [2.42, 15.68]) {
    for (let i = 0; i <= 17; i++) {
      const x = 10.18 + 2.62 * i;
      deck.band(x, x + 0.1, roof + 0.03, roof + 0.055, -depth, t.lintel, -depth - 4.94);
    }
    deck.band(10.18, 54.82, roof + 0.03, roof + 0.055, -depth, t.lintel, -depth - 0.1);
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
  const hub = [-48.53, 795.49];
  const circle = radius => Array.from({ length: 40 }, (_, j) => {
    const a = j * Math.PI / 20;
    return [hub[0] + radius * Math.cos(a), hub[1] + radius * Math.sin(a)];
  });
  mass.block(circle(10.97), { base: roof + 0.03, top: roof + 0.07, tone: t.slate, roof: t.slate, edges: false });
  mass.block(circle(4.15), { base: roof + 0.07, top: roof + 1.16, tone: t.precast, roof: t.recess, edges: false });
  around(mass, inset, (f, i) => {
    if (i >= 7 && i < 50 || i >= 52 && i < 70) return;
    f.panel(0, f.length, podium, roof, t.cornice, 0.042, stone);
    for (let j = 0; j < tiers; j++) {
      const y = podium + pitch * j;
      f.panel(0, f.length, y + 1.32, y + 2.6, t.recess, 0.061);
    }
  });
}
