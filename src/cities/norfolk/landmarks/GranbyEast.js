import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { display } from './GranbyRow.js';

const { bronze, cornice, lintel, masonry, neonHouse, precast, recess, roofs, silver, slate, studioPaint, windows } = FRONTAGE;

// The display glass turns back to a deeper pair of doors. Carry the
// same splay through the front edge of the thin cantilevered slab.
export const artsEntry = { width: 4.24, depth: 1.92, splay: 0.58, inset: 1.08 };

function screenFront({ mass, glass, formwork }, f, court, rear, top, decks) {
  const { length: w, point, band } = f;
  const { width, depth, splay, inset } = artsEntry;
  const l = (w - width) / 2, r = l + width;
  const shop = [point(0), point(0.52), point(0.52, -inset), point(l - splay, -inset),
    point(l, -depth), point(r, -depth), point(r + splay, -inset), point(w - 0.52, -inset),
    point(w - 0.52), point(w)];
  mass.block([rear, ...shop, court.point(0.54), court.point(0.54, -0.46),
    court.point(court.length, -0.46)], { top: 3.87, tone: recess, edges: false });
  for (let i = 0; i < shop.length - 1; i++) {
    const a = shop[i], b = shop[i + 1];
    if (i < 2 || i > 6) {
      brickFace(formwork, a, b, 3.87, FRONTAGE.exchangeStone, 0, {});
      continue;
    }
    const pane = face(mass, a, b);
    display(glass, pane, pane.length / 2, pane.length, i === 4);
    pane.band(0, pane.length, 3.74, 3.87, 0.16, bronze);
  }

  // Mount the painted blades between a continuous sill and soffit.
  // Reverse their cant at the doors so the sightlines open to the entry.
  const colours = [studioPaint[5], studioPaint[0], neonHouse, studioPaint[1]];
  for (const side of [-1, 1]) {
    const [a, b] = side < 0 ? [0.52, l - splay] : [r + splay, w - 0.52];
    band(a, b, 0, 0.43, -0.12, slate, -1.09);
    band(a, b, 0.39, 0.49, -0.07, silver, -1.04);
    const pitch = (b - a) / 8;
    for (let j = 0; j < 8; j++) {
      const t = a + (j + 0.5) * pitch;
      const back = t + side * 0.28;
      const fin = [point(t - 0.052, -0.16), point(t + 0.052, -0.16),
        point(back + 0.052, -0.88), point(back - 0.052, -0.88)];
      const k = side < 0 ? j : 7 - j;
      const split = 1.14 + 0.24 * k;
      mass.block(fin, { base: 0.49, top: split, tone: colours[Math.floor(k / 2)], edges: false });
      mass.block(fin, { base: split, top: 3.87, tone: colours[3 - Math.floor(k / 2)], edges: false });
    }
  }
  const slab = [point(0, 0.76), point(l - splay, 0.76), point(l, 1.52), point(r, 1.52),
    point(r + splay, 0.76), point(w, 0.76), point(w, -2.1), point(0, -2.1)];
  mass.block(slab, { base: 3.87, top: 4.13, tone: lintel, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, slab, 4.15, 0);
  band(l - splay, r + splay, 3.73, 3.87, 0.76, bronze, -depth);
  band(0, w, 4.13, top, 0.012, FRONTAGE.exchangeStone, -0.48);
  brickFace(formwork, point(0, 0.012), point(w, 0.012), top, FRONTAGE.exchangeStone, 4.13, { scale: 1.8 });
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

// Each monitor rises from a flashed curb. The two banks of sloping
// glass meet at a capped ridge below the height of the adjoining shops.
function roofLight(mass, { rect, length: w, band }, d, deck) {
  const end = 2.4, pitch = (w - 2 * end) / 8;
  band(end - 0.14, w - end + 0.14, deck, deck + 0.28, -d + 1.96, slate, -d - 1.96);
  const light = (l, r, half) => rect(l, r, -d + half, -d - half);
  for (let i = 0; i < 8; i++) {
    const l = end + i * pitch;
    mass.loft(light(l, l + pitch, 1.86), light(l, l + pitch, 0.09),
      deck + 0.28, deck + 0.97, windows[i % 3], { cap: true });
  }
  for (let i = 0; i <= 8; i++) {
    const t = end + i * pitch;
    const rail = width => light(t - 0.053, t + 0.053, width);
    mass.loft(rail(1.96), rail(0.12), deck + 0.28, deck + 1.04, silver, { cap: true });
  }
  band(end - 0.1, w - end + 0.1, deck + 0.94, deck + 1.08, -d + 0.16, silver, -d - 0.16);
}

// The low modernist block faces Granby behind a folded screen. Recess
// the long court elevation between piers and step down at the rear.
export function telegraph(granby, { ring, top }, glass, decks) {
  const { mass, formwork } = granby;
  const front = face(mass, ring[2], ring[3]);
  const south = face(mass, ring[1], ring[2]);
  const court = face(mass, ring[3], ring[0]);
  const end = face(mass, ring[0], ring[1]);
  screenFront(granby, front, court, ring[1], top, decks);
  folds(mass, south, 3.69, [slate, neonHouse, studioPaint[5], studioPaint[3], precast, studioPaint[0], neonHouse],
    16, [-0.43, 0.48, 0.1]);
  south.band(0, south.length, 0, 0.18, 0.09, slate);
  for (const x of [2.7, 10.7]) {
    end.band(x - 1.43, x + 1.43, 0, 3.2, 0.1, slate);
    end.panel(x - 1.32, x + 1.32, 0.08, 3.05, windows[1], 0.13);
    end.band(x - 1.74, x + 1.74, 3.19, 3.4, 1.15, silver);
  }
  brickFace(formwork, ring[0], ring[1], 3.87, FRONTAGE.exchangeStone);
  const { point, length, band } = court;
  const pitch = (length - 0.54) / 6;
  for (let i = 0; i <= 6; i++) {
    const a = i * pitch;
    band(a, a + 0.54, 0, 3.87, 0, precast, -0.53);
    if (i === 6) break;
    const l = a + 0.54, r = a + pitch;
    band(l, r, 0, 1.86, -0.15, precast, -0.48);
    brickFace(formwork, point(l, -0.15), point(r, -0.15), 1.86, FRONTAGE.exchangeStone, 0, { offset: l });
    band(l, r, 1.86, 2.03, -0.04, silver, -0.48);
    const inset = face(mass, point(l, -0.46), point(r, -0.46));
    lights(glass, inset, 0, inset.length, 2.03, 3.31, 4, bronze, i);
    lights(glass, inset, 0, inset.length, 3.31, 3.87, 4, bronze, i + 1);
  }

  const split = 4 * pitch + 0.27;
  const seam = [south.point(south.length - split), court.point(split)];
  const main = [seam[0], ring[2], ring[3], seam[1]];
  const rear = [ring[0], ring[1], ...seam];
  for (const outline of [main, rear]) {
    const head = outline === main ? top : top - 0.48;
    const deck = head - 0.32;
    mass.block(outline, { base: 3.87, top: deck, tone: slate, roof: roofs[1], soffit: true, edges: false });
    roofSheets(decks, outline, deck + 0.025, 1);
    around(mass, outline, ({ point, length, band }, i) => {
      if (outline === main ? i === 1 : i === 2) return;
      band(0, length, 3.87, head, 0.015, precast, -0.32);
      brickFace(formwork, point(0, 0.015), point(length, 0.015), head, FRONTAGE.exchangeStone, 3.87, { scale: 1.8 });
      band(0, length, head, head + 0.13, 0.14, silver, -0.37);
    });
  }
  front.band(0, front.length, top, top + 0.13, 0.14, silver, -0.48);
  for (const d of [7.3, 14.4]) roofLight(mass, front, d, top - 0.32);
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
