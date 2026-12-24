import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, silver, slate, tires, windows, exchangeStone, masonry, roofs } = FRONTAGE;

// 500 Boush. The 1969 Virginia Record perspective from Bute shows the
// addition lifted above a continuous dark lobby. Its narrow west ribs
// turn into much broader, almost closed blades on the two short ends.
const lobby = 4.28;

// The dark plinth steps back behind the concrete frame. Cut the
// double entrance into the Bute end, under the wide eastern pier.
function plinth(mass, glass, base) {
  const ring = [];
  around(mass, base, (f, i) => {
    const { point, band, length: w } = f;
    ring.push(point(0));
    if (i === 1) return;
    const bays = i === 3 ? 10 : 5;
    const pitch = w / bays;
    for (let j = 0; j < bays; j++) {
      const l = j * pitch, r = l + pitch;
      if (i === 2 && j === 1) {
        const a = point(l, -1.48), b = point(r, -1.48);
        ring.push(point(l), a, b, point(r));
        shopWindows(face(mass, a, b), pitch / 2, pitch - 0.18, true);
        band(l, r, 3.91, lobby, 0.13, slate, -1.49);
      } else {
        lights(glass, f, l + 0.08, r - 0.08, 0.48, 3.16, 3, tires, j);
        lights(glass, f, l + 0.08, r - 0.08, 3.18, 3.88, 3, tires, j);
        band(l, r, 0, 0.46, 0.14, slate);
      }
      band(l, l + 0.16, 0, lobby, 0.2, slate);
    }
  });
  mass.block(ring, { top: lobby, tone: tires });
}

// Three folded panels turn each corner on Boush. The exposed
// aggregate continues round the splayed reveals into the dark slot.
function cheek(mass, formwork, f, a, b, n, top) {
  const { point, panel } = f;
  const pitch = (b - a) / n;
  for (let j = 0; j < n; j++) {
    const l = a + j * pitch + (j ? 0.075 : 0);
    const r = a + (j + 1) * pitch - (j < n - 1 ? 0.075 : 0);
    const profile = [point(l), point(l + 0.14, 0.44), point(r - 0.14, 0.44), point(r), point(r, -0.06), point(l, -0.06)];
    mass.block(profile, { base: lobby, top, tone: cornice, soffit: true, edges: false });
    brickFace(formwork, profile[1], profile[2], top, exchangeStone, lobby, { scale: 1.76, offset: l });
    if (j) panel(l - 0.15, l, lobby, top, slate, 0.02);
    // Horizontal casting joints stagger across the vertical flutes.
    for (let k = 1 + j % 2; k < 9; k += 2) {
      const y = lobby + k * (top - lobby) / 9;
      panel(l + 0.14, r - 0.14, y, y + 0.046, cornice, 0.466);
    }
  }
}

function tower(mass, glass, formwork, outline, base, top, decks) {
  plinth(mass, glass, base);
  // Cut real re-entrant slots in the plan. The flared fins stop short
  // of the parapet, exposing a continuous shadowed ventilation gallery.
  const shell = [];
  around(mass, outline, (f, i) => {
    const { length: w, point, panel, band } = f;
    const side = i === 3 || i === 1;
    const l = w * (side ? 0.206 : i === 2 ? 0.405 : 0.245);
    const r = w * (side ? 0.794 : i === 2 ? 0.824 : 0.755);
    const count = side ? 9 : i === 2 ? 3 : 4;
    const pitch = (r - l) / count, head = top - 5.28;
    const back = -2.16;
    shell.push(point(0), point(l), point(l, back), point(r, back), point(r));
    cheek(mass, formwork, f, 0, l, side ? 3 : 2, top);
    cheek(mass, formwork, f, r, w, side ? 3 : 2, top);
    panel(l, r, lobby, top - 0.39, tires, back + 0.02);
    for (let y = head + 0.35; y < top - 0.5; y += 0.39) {
      panel(l, r, y, y + 0.13, slate, back + 0.11);
    }
    band(l, r, top - 0.47, top, 0.22, lintel, back);
    // Splayed noses and dark returns separate the narrow stacks
    // even at grazing angles from the two crosswalks.
    const gap = side ? 0.72 : 0.29;
    const nose = side ? 0.31 : -0.14;
    for (let j = 0; j < count; j++) {
      const a = l + j * pitch, b = a + pitch;
      const left = a + gap, right = b - gap;
      const blade = [point(left, nose), point(right, nose), point(right + 0.17, nose - 0.32),
        point(right + 0.17, back), point(left - 0.17, back), point(left - 0.17, nose - 0.32)];
      mass.block(blade, { base: lobby, top: head, tone: cornice, soffit: true, edges: false });
      brickFace(formwork, blade[0], blade[1], head, exchangeStone, lobby, { scale: 1.42 });
      for (const k of side ? [2, 4] : [1, 2, 4, 5]) mass.panel(blade[k], blade[(k + 1) % blade.length], lobby, head, FRONTAGE.recess, 0.012);
      if (!side || !j) continue;
      const floor = (head - lobby) / 8;
      for (let k = 0; k < 8; k++) {
        const y = lobby + k * floor;
        glass.panel(point(a - 0.53), point(a + 0.53), y + 0.58, y + floor, tires, -0.88, windows[k % 3]);
        band(a - gap + 0.16, a + gap - 0.16, y, y + 0.58, -0.38, cornice, back);
      }
    }
  });
  mass.block(shell, { base: lobby, top: top - 2.1, tone: cornice, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, shell, top - 2.08, 0, 0.84);
  around(mass, shell, ({ length, band }, i) => {
    const opening = i % 5 === 2;
    band(0, length, top - 2.1, opening ? top - 0.4 : top, 0, opening ? tires : lintel, -0.34);
  });
}

// The old exchange has paired steel sashes behind deep brick piers.
// At the party wall only the three floors above the Bute office show.
function industrial(bricks, glass, f, first, roof) {
  const bottom = first * 4.64;
  const { point, length: w, band } = f;
  const bays = Math.round(w / 5.45), pitch = w / bays;
  brickFace(bricks, point(0), point(w), roof, masonry[0], bottom);
  for (let j = 0; j < bays; j++) {
    const l = j * pitch + 0.65, r = (j + 1) * pitch - 0.65;
    const mid = (l + r) / 2;
    for (let k = first; k < 5; k++) {
      const y = k * 4.64, sill = y + 0.84, head = y + 3.96;
      lights(glass, f, l, r, sill, head, 6, tires, j + k);
      band(mid - 0.09, mid + 0.09, sill, head, 0.18, slate);
      for (const h of [sill + 1.03, head - 0.84]) band(l, r, h, h + 0.073, 0.135, tires);
      band(l - 0.12, r + 0.12, sill - 0.17, sill, k ? 0.31 : 0.15, cornice);
      band(l, r, head, head + 0.33, 0.23, masonry[2]);
    }
    if (!j) continue;
    const x = j * pitch;
    // Stop the deep piers above the narrow sidewalk on York.
    const start = Math.max(4.78, bottom);
    band(x - 0.51, x + 0.51, start, roof - 0.7, 0.41, masonry[2]);
    brickFace(bricks, point(x - 0.51, 0.41), point(x + 0.51, 0.41), roof - 0.7, masonry[0], start, { offset: x });
    band(x - 0.64, x + 0.64, roof - 1.31, roof - 0.7, 0.48, masonry[1]);
  }
  if (!bottom) band(0, w, 4.46, 4.78, 0.48, precast);
  band(0, w, roof - 0.73, roof - 0.52, 0.53, cornice);
  band(0, w, roof - 0.52, roof + 0.48, 0.23, masonry[2], -0.37);
  band(-0.12, w + 0.12, roof + 0.48, roof + 0.66, 0.36, lintel, -0.48);
}

// The two equipment floors step down from the tower towards York.
// Set the louvres inside the coping, leaving a walk on the lower roof.
function plant(mass, bricks, decks, ring, screen, base, top) {
  const sill = top - 3.41;
  mass.block(ring, { base, top: sill, tone: masonry[2], roof: slate });
  roofSheets(decks, ring, sill + 0.019, 0, 0.79);
  around(mass, ring, ({ length: w, point, band }) => {
    brickFace(bricks, point(0), point(w), sill, masonry[1], base);
    const n = Math.round(w / 4.8);
    for (let i = 1; i < n; i++) {
      const x = i * w / n;
      band(x - 0.32, x + 0.32, base, sill, 0.23, masonry[2]);
    }
    band(0, w, sill - 0.38, sill, 0.3, lintel);
    band(0, w, sill, sill + 0.22, 0.21, silver, -0.34);
  });
  mass.block(screen, { base: sill, top: top - 0.31, tone: tires });
  roofSheets(decks, screen, top - 0.29, 0);
  around(mass, screen, ({ length: w, band }) => {
    const bays = Math.ceil(w / 3.5);
    for (let i = 0; i <= bays; i++) {
      const x = w * i / bays;
      band(x - 0.11, x + 0.11, sill, top, 0.24, slate);
    }
    for (let j = 0; j < 8; j++) {
      const y = sill + 0.34 + j * 0.35;
      band(0, w, y, y + 0.16, 0.17, windows[2]);
    }
    band(-0.15, w + 0.15, top - 0.36, top, 0.28, slate, -0.22);
    band(-0.18, w + 0.18, top, top + 0.12, 0.31, silver, -0.26);
  });
}

function exchange(mass, { ring, top }, glass, bricks, formwork, decks) {
  // Work in fractions between York and Bute to keep both sloping
  // frontages on the OSM lines. Preserve the two party-wall bends.
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(ring[3], ring[4], u), mix(ring[2], ring[1], u), v);
  const lot = (l, t, r, b) => [at(l, t), at(r, t), at(r, b), at(l, b)];
  tower(mass, glass, formwork, lot(0, 0, 0.4, 1), lot(0.019, 0.018, 0.4, 0.982), top, decks);

  // Screens run lengthwise inside the high rim. Keep the stepped
  // headhouses below the Boush parapet.
  for (const [l, r, a, b] of [[0.053, 0.18, 0.08, 0.79], [0.2, 0.34, 0.31, 0.9]]) {
    const screen = lot(l, a, r, b);
    mass.block(screen, { base: top - 2.1, top: top - 0.18, tone: slate, roof: roofs[0] });
    roofSheets(decks, screen, top - 0.15, 1);
    around(mass, screen, ({ panel, length }) => {
      for (let j = 0; j < 5; j++) panel(0, length, top - 1.83 + j * 0.31, top - 1.7 + j * 0.31, tires, 0.04);
    });
  }

  const roof = 24.2;
  const old = [at(0.4, 0), ring[4], ring[5], ring[0], ring[1], at(0.65, 1), at(0.65, 0.47), at(0.4, 0.47)];
  mass.block(old, { top: roof, tone: masonry[2], roof: roofs[2] });
  roofSheets(decks, old, roof + 0.022, 0);
  around(mass, old, (f, i) => {
    if (i <= 4) industrial(bricks, glass, f, i === 2 || i === 3 ? 2 : 0, roof);
  });

  // Four deep, vertical window stacks on Bute, with a separate
  // equipment floor stepping up on the York side behind them.
  const link = lot(0.4, 0.47, 0.65, 1);
  mass.block(link, { top: 31.5, tone: lintel, roof: roofs[0] });
  roofSheets(decks, link, 31.52, 0);
  // Wrap the exposed upper storey back to the older brickwork.
  for (const i of [0, 1]) {
    const side = face(mass, link[i], link[i + 1]);
    const w = side.length;
    brickFace(formwork, link[i], link[i + 1], 31.5, exchangeStone, roof, { scale: 0.52 });
    for (let j = 0; j < 5; j++) {
      const l = j * w / 5, r = (j + 1) * w / 5;
      if (j) side.band(l - 0.16, l + 0.16, roof, 31.18, 0.31, cornice);
      if (i === 0) continue;
      const a = l + 0.74, b = r - 0.74;
      side.panel(a, b, 26.2, 29.41, tires, 0.06);
      for (let k = 0; k < 9; k++) {
        const y = 26.34 + k * 0.34;
        side.band(a, b, y, y + 0.13, 0.15, slate);
      }
      side.band(a - 0.19, b + 0.19, 26, 26.2, 0.29, lintel);
    }
    side.band(0, w, 31.18, 31.65, 0.21, cornice, -0.3);
  }
  const front = face(mass, link[2], link[3]);
  const w = front.length;
  brickFace(formwork, link[2], link[3], 31.5, exchangeStone, 0, { scale: 0.52 });
  front.band(0, w, 0, 0.68, 0.14, slate);
  for (let i = 0; i < 4; i++) {
    const x = w * (i + 0.5) / 4;
    if (i === 3) shopWindows(front, x, 3.26, true);
    else windowBay(front, x, 2.15, 0.85, 2.9, i);
    front.panel(x - 0.98, x + 0.98, 5.5, 29.18, slate, 0.05);
    for (let j = 0; j < 5; j++) {
      const y = 5.7 + j * 4.72;
      windowBay(front, x, 1.85, y, 3.78, i + j, 0.06);
    }
    for (const dx of [-1.21, 0.98]) front.band(x + dx, x + dx + 0.23, 5.44, 29.46, 0.42, lintel);
  }
  front.band(0, w, 31.18, 31.56, 0.21, cornice);

  plant(mass, bricks, decks, lot(0.406, 0.038, 0.621, 0.467),
    lot(0.415, 0.07, 0.598, 0.41), roof, 36.2);
  plant(mass, bricks, decks, lot(0.623, 0.045, 0.966, 0.405),
    lot(0.657, 0.079, 0.91, 0.349), roof, 32.7);
}

// 118 West Bute shares its long party wall with the exchange. The
// return facing York steps in where the mapped footprint narrows.
function buteOffice(mass, { ring, top }, glass, bricks, formwork, decks) {
  const front = face(mass, ring[5], ring[6]);
  const left = front.length / 2 - 1.86, right = left + 3.72;
  const entry = front.rect(left, right, 0, -0.86);
  const split = face(mass, ring[1], ring[0]).point(9.48);
  const rear = [ring[1], ring[2], ring[3], split];
  const outline = [split, ...ring.slice(3, 6), entry[0], entry[3], entry[2], entry[1], ring[6], ring[0]];
  const deck = top - 0.27, low = deck - 0.95;
  mass.block(outline, { top: deck, tone: precast, roof: slate });
  mass.block(rear, { top: low, tone: precast, roof: slate });
  roofSheets(decks, outline, deck + 0.02, 2);
  roofSheets(decks, rear, low + 0.02, 0, 0.89);

  // Pale facing above a continuous brick water table. Keep all
  // projecting heads above the walk and recess the glass behind it.
  function wall(f, h, bays) {
    const { point, length: w, band } = f;
    brickFace(formwork, point(0), point(w), h + 0.39, lintel, 0.69, { scale: 0.47 });
    brickFace(bricks, point(0, 0.032), point(w, 0.032), 0.7, masonry[1]);
    band(0, w, 0.68, 0.82, 0.078, cornice);
    band(0, w, h, h + 0.42, 0, precast, -0.29);
    band(-0.09, w + 0.09, h + 0.42, h + 0.58, 0.12, silver, -0.39);
    const pitch = w / bays;
    for (let j = 0; j < bays; j++) {
      const a = j * pitch + 0.61, b = (j + 1) * pitch - 0.61;
      for (const y of [1.04, h - 3.13]) {
        lights(glass, f, a, b, y, y + 2.11, 3, tires, j);
        band(a, b, y + 1.55, y + 1.62, 0.106, tires);
        band(a - 0.09, b + 0.09, y + 2.11, y + 2.32, 0.19, cornice);
        band(a - 0.09, b + 0.09, y - 0.15, y, 0.14, lintel);
      }
    }
  }
  wall(face(mass, rear[0], rear[1]), low, 3);
  wall(face(mass, rear[1], rear[2]), low, 2);
  wall(face(mass, ring[4], ring[5]), deck, 5);
  wall(face(mass, ring[5], entry[0]), deck, 1);
  wall(face(mass, entry[1], ring[6]), deck, 1);
  // The glass block stair rises past both roof planes. Leave a
  // narrow slot between the blade walls for the inset metal canopy.
  const high = top + 0.94;
  const stair = front.rect(left, right, -0.17, -5.62);
  mass.block(stair, { base: 3.6, top: high, tone: cornice, roof: slate });
  roofSheets(decks, stair, high + 0.02, 0);
  shopWindows(face(mass, entry[3], entry[2]), 1.86, 3.69, true);
  front.band(left, right, 0, 0.06, 0, slate, -0.86);
  const light = face(mass, stair[0], stair[1]);
  lights(glass, light, 0, 3.72, 3.66, high - 0.38, 12, slate);
  for (let y = 3.98; y < high - 0.38; y += 0.32) light.panel(0, 3.72, y, y + 0.029, lintel, 0.09);
  for (const x of [left, right]) front.band(x - 0.14, x + 0.14, 0, high, 0.06, lintel, -0.9);
  front.band(left - 0.15, right + 0.15, high, high + 0.17, 0.11, silver, -5.66);
  front.band(left - 0.21, right + 0.21, 3.37, 3.66, 1.21, slate, -0.86);
}

export function addExchangeBlock(mass, b, glass, bricks, formwork, decks) {
  if (b.id === 408722029 && b.ring.length === 6) exchange(mass, b, glass, bricks, formwork, decks);
  else if (b.id === 408722026 && b.ring.length === 7) buteOffice(mass, b, glass, bricks, formwork, decks);
  else return false;
  return true;
}
