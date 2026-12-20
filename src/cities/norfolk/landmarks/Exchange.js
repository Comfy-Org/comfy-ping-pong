import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, silver, slate, tires, windows, exchangeStone, masonry, roofs } = FRONTAGE;

// 500 Boush. The 1969 Virginia Record perspective from Bute shows the
// addition lifted above a continuous dark lobby. Its narrow west ribs
// turn into much broader, almost closed blades on the two short ends.
const lobby = 4.28;

function tower(mass, glass, formwork, outline, base, top) {
  mass.block(base, { top: lobby, tone: tires });
  around(mass, base, (f, i) => {
    if (i === 1) return;
    const bays = i === 3 ? 10 : 5;
    const pitch = f.length / bays;
    for (let j = 0; j < bays; j++) {
      const l = j * pitch, r = l + pitch;
      if (i === 2 && j === 2) shopWindows(f, l + pitch / 2, pitch - 0.18, true);
      else {
        for (let n = 0; n < 3; n++) {
          const a = l + pitch * n / 3;
          glass.panel(f.point(a + 0.06), f.point(a + pitch / 3 - 0.06), 0.55, 3.76, tires, 0.04, windows[0]);
        }
      }
      f.band(l, l + 0.18, 0, lobby, 0.15, slate);
    }
  });

  // Cut real re-entrant slots in the plan. The flared fins stop short
  // of the parapet, exposing a continuous shadowed ventilation gallery.
  const shell = [];
  around(mass, outline, (f, i) => {
    const { length: w, point, panel, band } = f;
    const side = i === 3 || i === 1;
    const l = w * (side ? 0.227 : 0.245), r = w - l;
    const count = side ? 9 : i === 2 ? 3 : 4;
    const pitch = (r - l) / count, head = top - 5.28;
    const back = -1.65;
    shell.push(point(0), point(l), point(l, back), point(r, back), point(r));
    // Narrow open joints divide the blind corner piers into cast slabs.
    for (const [a, b] of [[0, l], [r, w]]) {
      const n = side ? 3 : 2;
      for (let j = 0; j < n; j++) {
        const x = a + (b - a) * j / n + (j ? 0.07 : 0);
        const end = a + (b - a) * (j + 1) / n - (j === n - 1 ? 0 : 0.07);
        band(x, end, lobby, top, 0.18, cornice);
        brickFace(formwork, point(x, 0.18), point(end, 0.18), top, exchangeStone, lobby, { scale: 0.52 });
        if (j) panel(x - 0.14, x, lobby, top, slate, 0.02);
      }
    }
    panel(l, r, lobby, top - 0.39, tires, back + 0.02);
    for (let y = head + 0.35; y < top - 0.5; y += 0.39) {
      panel(l, r, y, y + 0.13, slate, back + 0.11);
    }
    band(l, r, top - 0.4, top, 0, lintel, back);
    for (let j = 0; j < count; j++) {
      const a = l + j * pitch, b = a + pitch;
      const gap = side ? 0.71 : 0.29;
      const blade = [point(a + gap), point(b - gap), point(b - gap + 0.14, back), point(a + gap - 0.14, back)];
      mass.block(blade, { base: lobby, top: head, tone: cornice, soffit: true, edges: false });
      brickFace(formwork, blade[0], blade[1], head, exchangeStone, lobby, { scale: 0.52 });
      if (!side || !j) continue;
      const floor = (head - lobby) / 8;
      for (let k = 0; k < 8; k++) {
        const y = lobby + k * floor;
        glass.panel(point(a - 0.52), point(a + 0.52), y + 0.46, y + floor, slate, -0.58, windows[k % 3]);
        band(a - gap, a + gap, y, y + 0.46, -0.29, silver, back);
      }
    }
  });
  mass.block(shell, { base: lobby, top: top - 2.1, tone: cornice, roof: roofs[1], soffit: true, edges: false });
  around(mass, shell, ({ length, band }, i) => {
    const opening = i % 5 === 2;
    band(0, length, top - 2.1, opening ? top - 0.4 : top, 0, opening ? tires : lintel, -0.34);
  });
}

// Multi-light steel windows on the older exchange. The upper rows
// face the service court above the low shared wall on the east.
function industrial(f, bottom, floors, bays) {
  const pitch = f.length / bays;
  for (let j = 0; j < bays; j++) {
    const x = pitch * (j + 0.5);
    for (let k = 0; k < floors; k++) {
      const y = bottom + k * 4.64;
      windowBay(f, x, pitch - 1.48, y + 0.92, 2.98, k + j, 0, 4);
      f.panel(x - pitch / 2 + 0.74, x + pitch / 2 - 0.74, y + 1.89, y + 1.97, slate, 0.1);
    }
    if (j) f.band(x - pitch / 2 - 0.34, x - pitch / 2 + 0.34, bottom, bottom + floors * 4.64, 0.17, masonry[2]);
  }
}

export function exchange(mass, { ring, top }, glass, bricks, formwork) {
  // Work in fractions between York and Bute to keep both sloping
  // frontages on the OSM lines. Preserve the two party-wall bends.
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(ring[3], ring[4], u), mix(ring[2], ring[1], u), v);
  const lot = (l, t, r, b) => [at(l, t), at(r, t), at(r, b), at(l, b)];
  tower(mass, glass, formwork, lot(0, 0, 0.4, 1), lot(0.009, 0.012, 0.4, 0.988), top);

  // Screens run lengthwise inside the high rim. Keep the stepped
  // headhouses below the Boush parapet.
  for (const [l, r, a, b] of [[0.053, 0.18, 0.08, 0.79], [0.2, 0.34, 0.31, 0.9]]) {
    const screen = lot(l, a, r, b);
    mass.block(screen, { base: top - 2.1, top: top - 0.18, tone: slate, roof: roofs[0] });
    around(mass, screen, ({ panel, length }) => {
      for (let j = 0; j < 5; j++) panel(0, length, top - 1.83 + j * 0.31, top - 1.7 + j * 0.31, tires, 0.04);
    });
  }

  const roof = 24.2;
  const old = [at(0.4, 0), ring[4], ring[5], ring[0], ring[1], at(0.65, 1), at(0.65, 0.47), at(0.4, 0.47)];
  mass.block(old, { top: roof, tone: masonry[2], roof: roofs[2] });
  around(mass, old, (f, i) => {
    if (i > 4) return;
    const w = f.length;
    const bottom = i === 2 || i === 3 ? 9.28 : 0;
    brickFace(bricks, f.point(0), f.point(w), roof, masonry[0], bottom);
    industrial(f, bottom, bottom ? 3 : 5, Math.round(w / 5.45));
    f.band(0, w, roof - 0.56, roof - 0.32, 0.28, cornice);
    f.band(0, w, roof, roof + 0.37, 0.18, lintel, -0.4);
    if (!bottom) f.band(0, w, 4.46, 4.78, 0.23, precast);
  });

  // Four deep, vertical window stacks on Bute, with a separate
  // equipment floor stepping up on the York side behind them.
  const link = lot(0.4, 0.47, 0.65, 1);
  mass.block(link, { top: 31.5, tone: lintel, roof: roofs[0] });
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

  for (const [l, r, high] of [[0.4, 0.63, 36.2], [0.63, 0.987, 32.7]]) {
    const bay = lot(l, 0.012, r, 0.47);
    mass.block(bay, { base: roof, top: high, tone: masonry[2], roof: roofs[1] });
    around(mass, bay, (f, i) => {
      const w = f.length;
      if (i === 3) return;
      brickFace(bricks, f.point(0), f.point(w), high - 4.66, masonry[2], roof);
      f.band(0, w, high - 4.66, high, 0.13, roofs[0]);
      for (let x = 1.3; x + 3 < w; x += 4.75) {
        f.panel(x, x + 3, high - 3.25, high - 1.51, tires, 0.16);
        for (let j = 1; j < 6; j++) f.panel(x, x + 3, high - 3.25 + j * 0.28, high - 3.16 + j * 0.28, slate, 0.19);
      }
      f.band(0, w, high - 0.25, high + 0.12, 0.3, silver, -0.29);
    });
  }
}
