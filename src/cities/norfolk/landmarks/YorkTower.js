import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, precast, cornice, lintel, bronze, slate, roofs, windows, officeGlass, recess } = FRONTAGE;
const arcade = 5.22;

// 142 West York. The end elevation has a broad middle sash flanked by
// narrow lights, with a pair either side. Singles and pairs alternate
// along the two longer walls. Measure both from the masonry corners.
function openings(width, end) {
  if (end) return [0.126, 0.224, 0.389, 0.5, 0.611, 0.776, 0.874].map((t, j) => {
    const half = j === 3 ? 0.72 : j === 2 || j === 4 ? 0.43 : 0.57;
    return [width * t - half, width * t + half];
  });
  const bays = [];
  for (let j = 0; j < 9; j++) {
    const x = (j + 0.5) * width / 9;
    if (j % 2) bays.push([x - 1.38, x - 0.2], [x + 0.2, x + 1.38]);
    else bays.push([x - 0.64, x + 0.64]);
  }
  return bays;
}

// Continuous running bond across the piers and spandrels. Set the
// glazing back inside the openings so the reveals shade it on the walk.
function shaft(glass, bricks, { length: w, point, band }, head, pitch) {
  const bays = openings(w, w < 20);
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0.18, masonry[1], -0.05);
    brickFace(bricks, point(l, 0.18), point(r, 0.18), h, masonry[3], y,
      { scale: 0.94, offset: w - r, rise: y - arcade });
  };
  let start = -0.18;
  for (const [l, r] of bays) {
    wall(start, l, arcade, head);
    start = r;
  }
  wall(start, w + 0.18, arcade, head);
  for (let k = 0; k < 8; k++) {
    const y = arcade + k * pitch;
    const sill = y + 0.36, transom = sill + 1.21, high = y + pitch - 0.67;
    for (const [j, [l, r]] of bays.entries()) {
      wall(l, r, y, sill);
      wall(l, r, high, y + pitch);
      const a = point(l + 0.065), b = point(r - 0.065);
      const tint = officeGlass[(j * 3 + k) % 4];
      glass.panel(a, b, sill + 0.06, transom, recess, 0.045, windows[j % 3]);
      glass.panel(a, b, transom + 0.065, high - 0.06, windows[2], 0.045, tint);
      band(l - 0.05, r + 0.05, sill - 0.105, sill, 0.29, lintel, 0.16);
    }
  }
}

function shops(mass, glass, { length: w, point, rect, band }, york) {
  const bays = w < 20 ? 3 : 9, span = (w - 0.48) / bays;
  for (let j = 0; j <= bays; j++) {
    const x = 0.24 + j * span;
    band(x - 0.34, x + 0.34, 0, 4.31, 0.19, precast, -0.82);
    band(x - 0.36, x + 0.36, 0, 0.44, 0.22, cornice, -0.3);
    if (j === bays) break;
    const l = x + 0.34, r = x + span - 0.34;
    const entry = york && j === 4;
    const d = entry ? -0.72 : -0.19;
    band(l, r, 0, 4.31, d, bronze, -1.04);
    band(l, r, 3.18, 3.38, 0.07, cornice, d);
    glass.panel(point(l + 0.08), point(r - 0.08), 3.45, 4.21, slate, d + 0.04, windows[1]);
    const columns = entry || bays === 3 ? 4 : 3;
    for (let i = 0; i < columns; i++) {
      const a = l + i * (r - l) / columns, b = a + (r - l) / columns;
      const door = entry && (i === 1 || i === 2);
      glass.panel(point(a + 0.05), point(b - 0.05), door ? 0.09 : 0.54, 3.1, recess, d + 0.04, officeGlass[0]);
    }
    if (!entry) {
      band(l, r, 0, 0.47, 0.08, precast, d);
      continue;
    }
    // The suspended canopy spans the centre doors without footings.
    band(l, r, 0, 0.06, 0.1, cornice, d);
    band(l - 0.61, r + 0.61, 3.01, 3.19, 2.58, slate, d);
    band(l - 0.65, r + 0.65, 3.19, 3.32, 2.62, lintel, d);
    for (const t of [l - 0.36, r + 0.36]) {
      const strap = z => rect(t - 0.033, t + 0.033, z + 0.055, z - 0.055);
      mass.loft(strap(2.45), strap(0.14), 3.32, 4.89, bronze);
    }
  }
}

export function yorkTower(mass, bricks, glass, decks, { ring, top }) {
  const head = top - 1.02, pitch = (head - arcade) / 8;
  // Carry the upper shaft across the small jog beside the shop wing.
  const outline = [ring[0], ring[2], ring[3], ring[4]];
  const front = face(mass, ring[2], ring[3]);
  mass.block(front.rect(1, front.length - 0.9, -0.86, -16), { top: 4.31, tone: recess });
  mass.block(outline, { base: 4.31, top: arcade, tone: precast, soffit: true });
  mass.block(outline, { base: arcade, top: head, tone: bronze, roof: roofs[1] });
  roofSheets(decks, outline, head + 0.025, 1);
  around(mass, outline, (f, i) => {
    const { band, length: w } = f;
    if (i !== 0) shops(mass, glass, f, i === 1);
    else band(0, w, 0, 4.31, 0, precast, -1.35);
    shaft(glass, bricks, f, head, pitch);
    const course = (a, b, d, tone) => band(-d, w + d, a, b, d, tone, -0.36);
    course(4.31, 4.89, 0.24, precast);
    course(4.89, arcade, 0.4, cornice);
    const belt = arcade + 6 * pitch;
    course(belt - 0.12, belt + 0.08, 0.29, precast);
    course(belt + 0.08, belt + 0.18, 0.41, lintel);
    course(head, top - 0.48, 0.26, precast);
    course(top - 0.48, top - 0.35, 0.43, cornice);
    const n = Math.round(w / 0.64);
    for (let j = 0; j < n; j++) {
      const t = w * (j + 0.5) / n;
      band(t - 0.13, t + 0.13, top - 0.35, top - 0.09, 0.58, lintel, -0.1);
    }
    course(top - 0.35, top - 0.09, 0.36, cornice);
    course(top - 0.09, top + 0.07, 0.64, precast);
    course(top + 0.07, top + 0.15, 0.67, slate);
  });
  // A setback lift overrun and lower service roof behind the parapet.
  const core = front.rect(5.3, 11.5, -8.7, -14.3);
  mass.block(core, { base: head, top: top + 1.74, tone: masonry[3] });
  around(mass, core, ({ point, length }) =>
    brickFace(bricks, point(0), point(length), top + 1.74, masonry[3], head));
  front.band(5.12, 11.68, top + 1.74, top + 1.96, -8.52, slate, -14.48);
  front.band(11.5, 18.6, head, top + 0.46, -9.4, cornice, -13.9);
  front.band(11.5, 18.72, top + 0.46, top + 0.59, -9.28, slate, -14.02);
}

// The York exterior view shows a single-storey buff wing under a pale
// membrane, well below the first sashes. Retain its surveyed notched plan.
export function yorkWing(mass, bricks, glass, decks, { ring }) {
  const roof = 4.77;
  mass.block(ring, { top: roof, tone: masonry[3], roof: roofs[2] });
  roofSheets(decks, ring, roof + 0.025, 4, 1.24);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (i !== 6) brickFace(bricks, point(0), point(w), arcade, masonry[3], 0, { scale: 0.92 });
    band(0, w, roof, arcade, 0, masonry[3], -0.3);
    band(-0.07, w + 0.07, arcade, arcade + 0.12, 0.07, cornice, -0.37);
    if (i < 2 || i === 6) return;
    if (i === 2) {
      // Paired service doors facing the tapered court behind the tower.
      band(1.08, 4.84, 0, 3.48, 0.08, bronze);
      for (const x of [1.2, 2.97]) {
        band(x, x + 1.74, 0.04, 3.32, 0.11, slate);
        f.panel(x + 0.12, x + 1.62, 2.44, 3.2, recess, 0.14, windows[1]);
      }
      band(0.85, 5.07, 3.48, 3.7, 0.94, cornice);
      return;
    }
    band(i === 5 ? w / 2 + 0.55 : 0, w, 0, 0.31, 0.09, cornice);
    const bays = i === 4 ? 5 : 2;
    const span = (w - 1.1) / bays;
    for (let j = 0; j < bays; j++) {
      const l = 1 + j * span, r = l + span - 0.9;
      const door = i === 5 && j === 0;
      lights(glass, f, l, r, door ? 0.05 : 1.02, 3.16, door ? 4 : 3, bronze, j);
      if (!door) band(l - 0.09, r + 0.09, 0.91, 1.02, 0.17, precast);
      band(l - 0.09, r + 0.09, 3.16, 3.3, 0.14, precast);
    }
  });
}
