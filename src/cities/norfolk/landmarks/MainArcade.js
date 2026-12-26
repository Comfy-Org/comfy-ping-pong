import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash, storefront } from './StreetFront.js';
import { bar, doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Both ends of the arcade meet the walk at grade. The stepped stone
// surrounds frame a tall glazed opening above the paired shop doors.
export function seldenArcade(mass, { ring }, { glass, formwork, decks }) {
  mass.block(ring, { top: 8.86, tone: t.cornice, roof: t.roofs[1], edges: false });
  roofSheets(decks, ring, 8.88, 0);
  for (const i of [0, 10]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const { length: w, point, band } = f, x = w / 2;
    brickFace(formwork, point(0), point(w), 8.86, t.lintel, 0, { scale: 2.26 });
    band(0, w, 8.46, 8.95, 0.37, t.precast, -0.72);
    for (const side of [-1, 1]) {
      const width = (x - 4.41) / 3;
      for (let j = 0; j < 3; j++) {
        const a = x + side * (4.41 + width * (j + 0.5));
        storefront(f, a, width - 0.52, j === 1, t.patina);
        sash(glass, f, a, width - 0.9, 4.92, 7.34, j, 0.03);
        band(a - 0.5 * width, a + 0.5 * width, 4.26, 4.55, 0.32, t.lintel);
      }
      for (let k = 0; k < 3; k++) {
        const u = x + side * (3.24 + 0.43 * k);
        band(u - 0.23, u + 0.23, 0, 11.18 - 0.79 * k, 0.29 - 0.062 * k, t.precast, -2.4);
        band(u - 0.088, u + 0.088, 1.16, 10.68 - 0.79 * k, 0.32 - 0.062 * k, t.lintel);
      }
    }
    band(x - 3.24, x + 3.24, 8.31, 10.8, 0.13, t.precast, -3.1);
    band(x - 3.24, x + 3.24, 10.8, 11, 0.33, t.lintel, -3.22);
    lights(glass, f, x - 3, x + 3, 0.08, 8.24, 6, t.bronze);
    doors(f, x, 1, t.bronze);
    for (const y of [3.36, 4.44, 7.29]) band(x - 3, x + 3, y, y + 0.13, 0.17, t.bronze);
    band(x - 3, x + 3, 3.36, 3.53, 1.62, t.patina);
  }
  // Clerestory along the length of the covered street, well below
  // the two flanking roofs and set in behind the entrance parapets.
  const f = face(mass, ring[10], ring[11]);
  const x = f.length / 2;
  for (let j = 0; j < 7; j++) {
    const d = -6 - j * 13.82;
    mass.loft(f.rect(x - 4.1, x + 4.1, d, d - 12.9), f.rect(x - 1.3, x + 1.3, d - 1, d - 11.9),
      8.89, 10.46, t.windows[3], { cap: true });
    f.band(x - 1.41, x + 1.41, 10.46, 10.56, d - 0.95, t.silver, d - 11.96);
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
