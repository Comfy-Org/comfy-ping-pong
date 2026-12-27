import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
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

// An original field of broken ribbons on the court wall. Rotate the
// narrow stripes between runs and let neighbouring panels share edges.
function courtPaint(mass, { length, rect }, top) {
  const tones = [...studioPaint, neonHouse, lintel, FRONTAGE.paint[0], slate];
  const rows = 6, cols = 8, pitch = length / cols;
  const cuts = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, k) => {
      const shift = 0.33 * Math.sin(j * 2.3 + k * 0.91);
      return pitch * (k + (k && k < cols ? shift : 0));
    }));
  for (let j = 0; j < rows; j++) {
    const y = t => 0.18 + (top - 0.18) * (j + t) / rows;
    for (let k = 0; k < cols; k++) {
      const index = 7 * k + j * 3;
      const stripe = (t, a, b) => {
        const at = n => cuts[j][n] * (1 - t) + cuts[j + 1][n] * t;
        const l = at(k), w = at(k + 1) - l;
        return rect(l + w * a, l + w * b, 0.043, 0);
      };
      const n = 3 + (j + k) % 3;
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n;
        const tone = tones[(index + (i % 2 ? 4 + j % 3 : 0)) % tones.length];
        if (index % 3 === 0) mass.loft(stripe(a, 0, 1), stripe(b, 0, 1), y(a), y(b), tone);
        else mass.loft(stripe(0, a, b), stripe(1, a, b), y(0), y(1), tone);
      }
    }
  }
}

// The paired Granby sashes and the groups facing The Plot sit back
// inside the brickwork. Share the sill and lintel across each group.
function showroomBays({ mass, brick }, glass, wall, end, bays, count, top) {
  const { band, point } = wall;
  const pitch = end / bays;
  const stone = FRONTAGE.paint[0];
  function course(l, r, bottom, head) {
    band(l, r, bottom, head, 0, masonry[2], -0.62);
    brickFace(brick, point(l), point(r), head, masonry[2], bottom, { offset: l, rise: bottom });
  }
  course(0, end, 4.43, 5.48);
  course(0, end, 8.01, 9.84);
  course(0, end, 12.37, top);
  for (let j = 0; j < bays; j++) {
    const a = j * pitch, b = a + pitch, mid = (a + b) / 2;
    const l = mid - count * 0.61, r = mid + count * 0.61;
    const back = face(mass, point(l, -0.36), point(r, -0.36));
    for (const y of [5.48, 9.84]) {
      course(a, l, y, y + 2.53);
      course(r, b, y, y + 2.53);
      lights(glass, back, 0, r - l, y, y + 2.53, count, stone, j);
      for (let k = 0; k <= count; k++) {
        const x = l + 1.22 * k;
        band(x - 0.064, x + 0.064, y, y + 2.53, -0.18, stone, -0.38);
        if (k < count) {
          for (const dx of [0.42, 0.8]) back.panel(x - l + dx - 0.019, x - l + dx + 0.019,
            y + 0.05, y + 2.48, stone, 0.092);
        }
      }
      for (const dy of [0.73, 1.48, 1.98]) {
        const h = dy === 1.48 ? 0.095 : 0.044;
        back.panel(0, r - l, y + dy, y + dy + h, stone, 0.1);
      }
      band(l - 0.14, r + 0.14, y - 0.14, y, 0.22, lintel, -0.41);
      band(l - 0.1, r + 0.1, y + 2.53, y + 2.73, 0.08, masonry[0], -0.42);
    }
    // Projecting brick pilasters with a corbelled head and pale keys.
    for (const x of j ? [a] : [0.24, end - 0.24]) {
      band(x - 0.24, x + 0.24, 4.43, top, 0.16, masonry[2]);
      brickFace(brick, point(x - 0.24, 0.16), point(x + 0.24, 0.16), top,
        masonry[2], 4.43, { offset: x - 0.24, rise: 4.43 });
      band(x - 0.3, x + 0.3, top - 0.37, top - 0.18, 0.24, lintel);
      band(x - 0.16, x + 0.16, 8.77, 9.08, 0.2, precast);
    }
    band(l, r, 8.54, 9.26, 0.054, masonry[0]);
    wall.panel(l + 0.11, r - 0.11, 8.65, 9.15, masonry[2], 0.071);
  }
  band(0, end, 4.31, 4.56, 0.25, lintel, -0.65);
  // The front cornice carries across the ends of the returns.
  const overhang = count === 2 ? 0.54 : 0;
  band(-overhang, end + overhang, top, top + 0.18, 0.31, cornice, -0.62);
  mass.loft(wall.rect(-overhang, end + overhang, 0.31, -0.46),
    wall.rect(-overhang, end + overhang, 0.54, -0.46),
    top + 0.18, top + 0.41, lintel, { cap: true });
  band(-overhang, end + overhang, top + 0.41, top + 0.54, 0.58, stone, -0.5);
  band(0, end, top + 0.54, top + 1.09, 0, masonry[2], -0.46);
  band(0, end, top + 1.09, top + 1.2, 0.14, cornice, -0.54);
}

// A high wraparound brick front and a lower service roof behind it.
// Follow the slight skew of the court rather than squaring off the lot.
export function showroom(granby, { ring, top }, glass, decks) {
  const { mass, brick, formwork } = granby;
  const front = face(mass, ring[2], ring[3]);
  const north = face(mass, ring[3], ring[0]);
  const south = face(mass, ring[1], ring[2]);
  const rear = face(mass, ring[0], ring[1]);
  const { length: w, point, rect, band } = front;
  const split = 18.36, crown = top - 1.04, roof = top - 1.46;
  const seam = [south.point(south.length - split), north.point(split)];
  const main = [seam[0], ring[2], ring[3], seam[1]];
  const workshop = [ring[0], ring[1], ...seam];
  const inner = [seam[0], point(0, -0.58), point(w - 0.58, -0.58), north.point(split, -0.58)];
  mass.block(inner, { base: 4.42, top: crown, roof: roofs[1], tone: recess, edges: false });
  mass.block(workshop, { top: roof, tone: masonry[4], roof: roofs[1], edges: false });
  roofSheets(decks, main, crown + 0.018, 1, 0.48);
  roofSheets(decks, workshop, roof + 0.018, 2, 0.48);
  showroomBays(granby, glass, front, w, 4, 2, crown);
  showroomBays(granby, glass, north, split, 3, 3, crown);

  // Twin display cases, splayed returns and a deep central vestibule.
  const mid = w / 2, l = mid - 2.12, r = mid + 2.12;
  const shop = [point(0, -0.67), point(l - 0.48, -0.67), point(l, -1.76),
    point(r, -1.76), point(r + 0.48, -0.67), point(w, -0.67)];
  mass.block([seam[0], ...shop, seam[1]], { top: 4.43, tone: bronze, edges: false });
  for (let j = 1; j < shop.length; j++) {
    const f = face(mass, shop[j - 1], shop[j]);
    display(granby.glass, f, f.length / 2, f.length, j === 3);
    f.band(0, f.length, 3.83, 4.43, 0.11, bronze);
  }
  for (const x of [0.31, l - 0.6, r + 0.6, w - 0.31]) {
    band(x - 0.31, x + 0.31, 0, 4.43, 0, masonry[2], -0.89);
    brickFace(brick, point(x - 0.31), point(x + 0.31), 4.43, masonry[2], 0, { offset: x });
    band(x - 0.31, x + 0.31, 0, 0.48, 0.06, slate);
  }
  band(0, w, 3.91, 4.43, 0.09, masonry[2], -1.82);
  band(l - 0.92, r + 0.92, 3.64, 3.86, 1.22, bronze, -1.79);
  band(l - 0.96, r + 0.96, 3.86, 3.96, 1.26, lintel, -1.81);

  // Pale stucco below the brickwork on the lane side. Keep the high window
  // groups on the street half and drop the coping at the roof joint.
  const plaster = FRONTAGE.exchangeStone;
  north.band(0, split, 0, 4.43, 0.02, plaster, -0.09);
  brickFace(formwork, north.point(0, 0.02), north.point(split, 0.02), 4.43, plaster);
  brickFace(brick, seam[1], ring[0], roof, FRONTAGE.paint[5]);
  north.band(split - 0.12, split + 0.12, 0.32, roof, 0.09, cornice);
  north.band(north.length - 0.41, north.length, 0.32, roof, 0.09, cornice);
  north.band(0, north.length, 0, 0.32, 0.074, slate);
  north.band(split, north.length, roof, roof + 0.34, 0.036, plaster, -0.39);
  north.band(split, north.length, roof + 0.34, roof + 0.46, 0.12, lintel, -0.45);
  brickFace(brick, ring[0], ring[1], roof, masonry[2]);
  rear.band(0, rear.length, roof, roof + 0.44, 0.06, cornice, -0.41);
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * rear.length / 3;
    for (const y of [5.48, 9.84]) windowBay(rear, x, 2.41, y, 2.22, i, 0, 3);
  }
  rear.band(5.5, 9.6, 0, 3.7, 0.1, slate);
  rear.band(5.2, 9.9, 3.67, 3.88, 1.1, bronze);

  // The painted wall is continuous past the change in roof height.
  south.band(0, south.length, 0, crown + 0.62, 0, masonry[2], -0.36);
  south.band(0, south.length, crown + 0.62, crown + 0.74, 0.09, lintel, -0.41);
  south.band(0, south.length, 0, 0.18, 0.11, cornice);
  courtPaint(mass, south, crown + 0.62);

  const stair = rect(1.18, 6.75, -23, -30.3);
  mass.block(stair, { base: roof, top: roof + 2.16, tone: masonry[2], roof: roofs[0] });
  around(mass, stair, ({ length, point, band, panel }) => {
    brickFace(brick, point(0), point(length), roof + 2.16, masonry[2], roof);
    for (let i = 0; i < 6; i++) {
      const y = roof + 0.62 + i * 0.17;
      panel(0.85, length - 0.85, y, y + 0.11, slate, 0.056);
    }
    band(-0.14, length + 0.14, roof + 2.13, roof + 2.32, 0.16, lintel, -0.27);
  });
}
