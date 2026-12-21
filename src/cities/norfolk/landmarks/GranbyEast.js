import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, windowBay } from './StreetFront.js';
import { display } from './GranbyRow.js';

const { bronze, cornice, lintel, masonry, neonHouse, precast, recess, roofs, silver, slate, studioPaint, windows } = FRONTAGE;

// Both lots run back from the east walk. Set the display wall behind
// the piers and return the masonry at both ends of the recess.
function frontage({ mass, brick, glass }, ring, top, inset, tone) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, point } = f;
  const l = 0.46, r = w - l;
  const a = point(l, -inset), b = point(r, -inset);
  const lower = [...ring.slice(0, 3), point(l), a, b, point(r), ring[3]];
  mass.block(lower, { top: 3.87, tone, edges: false });
  mass.block(ring, { base: 3.87, top, tone, roof: roofs[1], soffit: true });
  for (const [p, q] of [[ring[2], point(l)], [point(l), a], [b, point(r)], [point(r), ring[3]]]) {
    brickFace(brick, p, q, 3.87, tone, 0, { scale: 1 });
  }
  const back = face(mass, a, b);
  const width = back.length, door = width * 0.5;
  for (const [from, to] of [[0, door - 2.12], [door + 2.12, width]]) {
    display(glass, back, (from + to) / 2, to - from, false);
  }
  display(glass, back, door, 4.24, true);
  for (const t of [w / 2 - 2.12, w / 2 + 2.12]) {
    f.band(t - 0.14, t + 0.14, 0, 3.87, -0.08, tone, -inset);
  }
  return f;
}

// Original painted folds on the blank party walls. All colours share
// the massing batch. Keep the ends fixed as the stripes change slope.
function folds(mass, { length: w, rect }, height, colours, cells, sweep) {
  const pitch = w / cells;
  const cuts = shift => Array.from({ length: cells + 1 }, (_, j) =>
    pitch * (j + (j === 0 || j === cells ? 0 : shift + 0.28 * Math.sin(j * 1.7 + shift))));
  const rows = sweep.map(cuts);
  const dy = height / (rows.length - 1);
  for (let i = 1; i < rows.length; i++) {
    for (let j = 0; j < cells; j++) {
      const span = row => rect(row[j], row[j + 1], 0.082, -0.01);
      const k = (j * 3 + Math.floor(j / 4) * 2 + i * 3) % colours.length;
      mass.loft(span(rows[i - 1]), span(rows[i]), 0.18 + (i - 1) * dy, 0.18 + i * dy, colours[k]);
    }
  }
}

// 724–726 Granby. A single low modernist office under a thin slab.
// Shade the recessed shopfront with a screen of canted metal blades.
export function telegraph(granby, { ring, top }) {
  const { mass, formwork } = granby;
  const f = frontage(granby, ring, top, 1.12, masonry[3]);
  const { length: w, band, rect } = f;
  around(mass, ring, (wall, i) => {
    const { point, length, band, panel } = wall;
    if (i !== 1) brickFace(formwork, point(0), point(length), top, FRONTAGE.exchangeStone, i === 2 ? 3.87 : 0);
    band(0, length, top - 0.16, top + 0.17, 0.17, silver, -0.3);
    if (i === 2) return;
    band(0, length, 0, 0.18, 0.09, slate);
    if (i === 1) {
      const colours = [slate, neonHouse, studioPaint[5], studioPaint[3], precast, studioPaint[0], neonHouse];
      folds(mass, wall, top - 0.34, colours, 16, [-0.43, 0.48, 0.1]);
    } else if (i === 3) {
      for (let j = 0; j < 6; j++) {
        const x = 1.45 + j * 4.63;
        windowBay(wall, x + 1.81, 3.62, 2.35, 1.43, j, 0, 4);
        band(x - 0.37, x - 0.12, 0, top - 0.16, 0.21, precast);
      }
    } else {
      for (const x of [2.7, 10.7]) {
        band(x - 1.43, x + 1.43, 0, 3.2, 0.1, slate);
        panel(x - 1.32, x + 1.32, 0.08, 3.05, windows[1], 0.13);
        band(x - 1.74, x + 1.74, 3.19, 3.4, 1.15, silver);
      }
    }
  });
  band(-0.17, w + 0.17, 3.86, 4.03, 1.47, slate, -1.15);
  band(-0.21, w + 0.21, 4.03, 4.23, 1.52, lintel, -1.16);
  for (let i = 0; i < 22; i++) {
    const x = 0.46 + (w - 0.92) * i / 21;
    if (Math.abs(x - w / 2) < 2) continue;
    const fin = [f.point(x, -0.33), f.point(x + 0.09, -0.33), f.point(x - 0.17, -0.94), f.point(x - 0.26, -0.94)];
    mass.block(fin, { base: 0.43, top: 3.86, tone: neonHouse, edges: false });
  }
  band(0.31, w - 0.31, top, top + 0.35, -0.04, precast, -0.41);
  // Low roof monitors behind the fascia, set below the main sightline.
  for (const d of [10, 16.8]) {
    mass.block(rect(2.3, w - 2.3, -d, -d - 4.35), { base: top, top: top + 0.38, tone: slate });
    mass.loft(rect(2.12, w - 2.12, -d + 0.11, -d - 4.47), rect(2.48, w - 2.48, -d - 1, -d - 3.32),
      top + 0.38, top + 0.83, roofs[0], { cap: true, soffit: true });
  }
}

// The 1923 showroom at 746 has four bays of paired upper windows.
// The deep cornice returns only a short way along the rendered sides.
export function showroom(granby, { ring, top }) {
  const { mass, brick, formwork } = granby;
  const f = frontage(granby, ring, top, 0.72, masonry[2]);
  const { length: w, band, point, rect } = f;
  const head = top - 0.59;
  brickFace(brick, point(0), point(w), head, masonry[2], 3.87);
  const pitch = (w - 0.86) / 4;
  for (let j = 0; j <= 4; j++) {
    const t = 0.43 + j * pitch;
    band(t - 0.23, t + 0.23, 4.09, head, 0.21, masonry[2]);
    band(t - 0.17, t + 0.17, head - 0.31, head, 0.29, lintel);
    if (j === 4) break;
    const x = t + pitch / 2;
    const l = t + 0.29, r = t + pitch - 0.29;
    for (const y of [5.42, 10.04]) {
      brickFace(brick, point(l, 0.04), point(r, 0.04), y + 2.98, masonry[0], y - 0.29);
      for (const dx of [-0.69, 0.69]) {
        const a = x + dx;
        f.panel(a - 0.59, a + 0.59, y, y + 2.51, bronze, 0.09);
        f.panel(a - 0.52, a + 0.52, y + 0.08, y + 2.43, recess, 0.12, windows[(j + (dx > 0 ? 1 : 0)) % 4]);
        band(a - 0.59, a + 0.59, y - 0.12, y, 0.22, cornice);
      }
    }
    f.panel(l + 0.11, r - 0.11, 8.85, 9.39, precast, 0.09);
    f.panel(l + 0.18, r - 0.18, 8.92, 9.32, masonry[2], 0.12);
  }
  band(0, w, 3.86, 4.1, 1.78, cornice, -0.82);
  band(0, w, 4.1, 4.25, 1.81, silver);
  band(0, w, head, top, 0.39, bronze);
  band(-0.19, w + 0.19, head + 0.09, head + 0.26, 0.63, precast);
  band(-0.26, w + 0.26, top - 0.16, top + 0.13, 0.78, lintel, -0.45);
  around(mass, ring, (wall, i) => {
    if (i === 2) return;
    const { length, point, band } = wall;
    band(0, length, 0, 0.18, 0.11, cornice);
    band(0, length, top - 0.16, top + 0.27, 0.06, cornice, -0.34);
    band(0, length, top + 0.27, top + 0.36, 0.12, lintel, -0.42);
    if (i === 1) {
      folds(mass, wall, top - 0.34, [...studioPaint, lintel, slate, neonHouse, lintel], 17, [-0.42, 0.56, -0.23, 0.64, -0.37]);
      return;
    }
    brickFace(formwork, point(0), point(length), top - 0.16, FRONTAGE.exchangeStone);
    for (const y of [5.44, 10.06]) {
      for (let j = 0; j < (i ? 6 : 3); j++) windowBay(wall, 2.6 + j * 4.6, 1.95, y, 1.92, j);
    }
    if (!i) {
      band(5.5, 9.6, 0, 3.7, 0.1, slate);
      band(5.2, 9.9, 3.67, 3.88, 1.1, bronze);
    }
  });
  const stair = rect(1.18, 6.75, -23, -30.3);
  mass.block(stair, { base: top, top: top + 2.16, tone: masonry[2], roof: roofs[0] });
  around(mass, stair, ({ length, point, band, panel }) => {
    brickFace(brick, point(0), point(length), top + 2.16, masonry[2], top);
    for (let i = 0; i < 6; i++) {
      const y = top + 0.62 + i * 0.17;
      panel(0.85, length - 0.85, y, y + 0.11, slate, 0.056);
    }
    band(-0.14, length + 0.14, top + 2.13, top + 2.32, 0.16, lintel, -0.27);
  });
  band(0, w, top, top + 0.36, 0, masonry[2], -0.47);
  band(0, w, top + 0.36, top + 0.48, 0.06, lintel, -0.53);
}
