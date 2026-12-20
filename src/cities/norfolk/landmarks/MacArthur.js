import { northDeck } from '../props/Parking.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows } from './StreetFront.js';

const { slate, brick, masonry, lintel, precast, cornice, recess, windows, roofs, sky, patina, lancet, silver } = FRONTAGE;

// Build the two haunches of a shallow segmental arch. Each course
// narrows the opening up to the crown, leaving a real curved soffit.
function arch(mass, f, x, half, spring, rise, depth) {
  const n = 6;
  for (const side of [-1, 1]) {
    const course = (i) => {
      const t = i / n;
      const opening = half * Math.sqrt(1 - t);
      const edge = x + side * (half + 0.24);
      const inner = x + side * opening;
      return f.rect(Math.min(edge, inner), Math.max(edge, inner), depth, 0);
    };
    for (let i = 0; i < n; i++) {
      mass.loft(course(i), course(i + 1), spring + i * rise / n, spring + (i + 1) * rise / n,
        lintel, { soffit: i === 0 });
    }
  }
  f.band(x - half - 0.24, x + half + 0.24, spring + rise, spring + rise + 0.32, depth, lintel);
}

function glass({ band, panel }, l, r, base, top, columns, rows, depth = 0) {
  const dx = (r - l) / columns, dy = (top - base) / rows;
  panel(l, r, base, top, lancet, depth + 0.051);
  for (let j = 0; j < columns; j++) {
    const a = l + j * dx;
    for (let k = 0; k < rows; k++) {
      const y = base + dy * k;
      panel(a + 0.068, a + dx - 0.068, y + 0.07, y + dy - 0.07, windows[(j + k) % 3],
        depth + 0.081, (j * 3 + k) % 13 ? sky : FRONTAGE.shop);
    }
    if (j % 2 === 0) band(a, a + 0.092, base, top, depth + 0.18, patina, depth);
  }
}

// Repeated brick pavilions, framed by limestone and a raking cornice.
function pediment(mass, f, x, w, y, out, back) {
  const { band, rect } = f;
  const h = w * 0.19;
  band(x - w, x + w, y - 0.48, y, out + 0.31, cornice, back);
  band(x - w - 0.31, x + w + 0.31, y, y + 0.27, out + 0.52, lintel, back);
  const gable = (width, d) => rect(x - width, x + width, d, back);
  mass.loft(gable(w, out), gable(0.035, out), y + 0.27, y + h + 0.27, precast, { cap: true });
  for (const side of [-1, 1]) {
    const strip = (u) => rect(x + side * u - 0.44, x + side * u + 0.44, out + 0.32, back);
    mass.loft(strip(w + 0.06), strip(0), y + 0.27, y + h + 0.49, lintel, { cap: true, soffit: true });
  }
}

function cupola(mass, f, x, base) {
  const plan = (r) => f.rect(x - r, x + r, -4.35 + r, -4.35 - r);
  const drum = plan(2.58);
  mass.block(drum, { base, top: base + 3.25, tone: precast });
  around(mass, drum, (wall) => {
    glass(wall, 0.53, 4.63, base + 0.48, base + 2.8, 5, 1);
    wall.band(-0.26, 5.42, base + 3, base + 3.31, 0.39, lintel, -0.29);
  });
  mass.loft(plan(3.2), plan(0.25), base + 3.31, base + 5.42, patina, { soffit: true, cap: true });
  mass.block(plan(0.082), { base: base + 5.42, top: base + 6.76, tone: slate, edges: false });
}

// The green's radial walk ends at the shared vertex of the two north
// faces. Keep the arcade piers tight to the facade at the walking level.
function gallery(mass, f, bays, entrance, top) {
  const { length: w, band, panel, rect } = f;
  const pitch = w / bays;
  band(0, w, 0, 0.47, 0.056, cornice);
  band(0, w, 5.24, 5.51, 0.94, precast);
  band(0, w, 10.64, 11.16, 0.86, lintel);
  band(0, w, 11.16, 11.38, 1.04, cornice);
  band(0, w, 18.39, 18.83, 0.73, precast);
  band(0, w, top - 0.51, top + 0.48, 0.38, lintel, -0.43);
  band(-0.29, w + 0.29, top + 0.48, top + 0.68, 0.66, slate, -0.53);
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch, x = l + pitch / 2;
    const door = j === entrance || j === entrance - 1;
    shopWindows(f, x, pitch - 0.83, door);
    arch(mass, f, x, pitch / 2 - 0.24, 3.89, 1.03, door ? 3.46 : 0.79);
    if (!door) {
      mass.loft(rect(l + 0.29, r - 0.29, 1.56, 0), rect(l + 0.29, r - 0.29, 0.21, 0),
        3.21, 4.13, patina, { cap: true, soffit: true });
      band(l + 0.29, r - 0.29, 2.98, 3.21, 1.56, lancet);
    }
    // Recessed brick tablets with stepped borders and a diamond in relief.
    for (const y of [6.12, 9.87]) band(l + 0.54, r - 0.54, y, y + 0.14, 0.24, masonry[2]);
    for (const t of [l + 0.54, r - 0.69]) band(t, t + 0.15, 6.26, 9.87, 0.23, masonry[2]);
    const diamond = (d) => rect(x - d, x + d, 0.29, 0);
    mass.loft(diamond(0.04), diamond(1.45), 6.72, 8.06, brick[0], { soffit: true });
    mass.loft(diamond(1.45), diamond(0.04), 8.06, 9.4, brick[0], { cap: true });
    glass(f, l + 0.65, r - 0.65, 11.48, 17.98, 4, 3);
    band(l, l + 0.41, 0, 3.89, 0.2, lintel);
    band(l, l + 0.47, 5.51, 10.64, 0.41, masonry[2]);
    band(l, l + 0.55, 11.38, 18.39, 0.66, lintel);
    band(l - 0.11, l + 0.67, 17.85, 18.39, 0.83, precast);
    panel(l, r, 19.21, 20.32, cornice, 0.062);
  }
  mass.loft(rect(0, w, 1.47, 0), rect(0, w, 0.11, 0), 17.42, 18.41, patina, { cap: true, soffit: true });
  band(0, w, 17.27, 17.43, 1.47, lancet);
}

function greenEntry(mass, bricks, f, x, top) {
  const { band, rect } = f;
  band(x - 7.6, x + 7.6, 11.38, 24.97, 1.82, masonry[0], -12.62);
  band(x - 4.66, x + 4.66, 11.38, 23.91, 2.02, lintel, 1.82);
  glass(f, x - 4.14, x + 4.14, 11.63, 22.58, 6, 5, 2.02);
  arch(mass, face(mass, f.point(x - 4.5, 2.25), f.point(x + 4.5, 2.25)), 4.5, 4.16, 20.89, 1.73, 0.33);
  pediment(mass, f, x, 7.9, 24.9, 2.28, -12.67);
  cupola(mass, f, x, 26.1);

  // Faceted terrace over the doors, with a bronze rail and stone ends.
  const terrace = (d) => [f.point(x - 12 - d), f.point(x - 8.1 - d, 3.56 + d),
    f.point(x + 8.1 + d, 3.56 + d), f.point(x + 12 + d)];
  for (const [base, h, d, tone] of [[5.23, 0.49, 0.12, lintel], [5.72, 4.68, 0, masonry[0]],
    [10.4, 0.42, 0.15, precast], [10.82, 0.56, 0.32, lintel]]) {
    mass.block(terrace(d), { base, top: base + h, tone, edges: false, soffit: true });
  }
  around(mass, terrace(0), (wall, i) => {
    const { length, band, point } = wall;
    if (i === 3) return;
    brickFace(bricks, point(0), point(length), 10.4, masonry[0], 5.72);
    const bays = i === 1 ? 3 : 1;
    for (let j = 0; j < bays; j++) {
      const a = (j + 0.5) * length / bays;
      band(a - 2.06, a + 2.06, 6.52, 9.78, 0.14, precast);
      glass(wall, a - 1.88, a + 1.88, 6.74, 9.59, 4, 2, 0.14);
      band(a - 2.21, a + 2.21, 6.38, 6.56, 0.41, lintel);
    }
    band(0, length, 12.41, 12.52, 0.12, slate, -0.08);
    for (let j = 0; j < Math.ceil(length / 1.2); j++) {
      const t = j * length / Math.ceil(length / 1.2);
      band(t, t + 0.069, 11.38, 12.41, 0.058, slate, -0.055);
    }
    for (const y of [11.73, 12.07]) band(0, length, y, y + 0.04, 0.036, slate, -0.021);
  });

  // Ridged roof lanterns set behind the parapet, visible above the green.
  for (const s of [-1, 1]) {
    const a = x + s * 21;
    const roof = (r) => rect(a - r, a + r, -3, -28);
    mass.loft(roof(6.7), roof(0.15), top, top + 2.94, windows[1], { cap: true });
    for (let j = 0; j <= 8; j++) {
      const z = -3 + j * -3.1;
      const rib = (r) => rect(a - r, a + r, z, z - 0.2);
      mass.loft(rib(6.86), rib(0.21), top, top + 3.05, silver, { cap: true });
    }
  }
}

// Only the three faces on Monticello and the green are entirely within
// the walk boundary. Leave the remainder of the mapped mall alone.
export function greenFront(mass, bricks, { ring, top }) {
  for (let i = 25; i < ring.length; i++) brickFace(bricks, ring[i], ring[(i + 1) % ring.length], top, masonry[0]);
  const west = face(mass, ring[25], ring[26]);
  gallery(mass, west, 6, -1, top);
  const north = face(mass, ring[26], ring[0]);
  gallery(mass, north, 10, 5, top);
  greenEntry(mass, bricks, north, north.length / 2, top);
}

// A tall glass-block bay above each arrival. The plaza-side door lines
// up with the diagonal walk. The vehicular bays face the mapped drives.
function portal(mass, bricks, f, l, r, top, drive) {
  const { point, panel, band } = f;
  const x = (l + r) / 2, w = (r - l) / 2;
  const h = top + 3.4;
  brickFace(bricks, point(l), point(r), h, masonry[0], 5.4);
  band(l, r, 0, 5.4, 0.06, precast);
  if (drive) {
    panel(l + 1.24, r - 1.24, 0, 4.8, slate, 0.099, FRONTAGE.tires);
    band(l + 1.24, r - 1.24, 3.94, 4.22, 0.38, recess);
    for (const t of [x - w * 0.51, x + w * 0.51]) panel(t - 0.83, t + 0.83, 3.34, 3.42, lintel, 0.14);
  } else {
    shopWindows(f, x, 6.42, true);
    band(x - 3.5, x + 3.5, 3.44, 3.68, 1.92, patina);
  }
  for (const s of [-1, 1]) {
    const t = x + s * (w - 0.61);
    band(t - 0.59, t + 0.59, 0, 4.03, 0.2, lintel);
    band(t - 0.68, t + 0.68, 3.67, 4.03, 0.62, cornice);
  }
  arch(mass, f, x, w - 1.15, 4.03, 1.12, 0.65);
  band(l, r, 5.47, 5.83, 0.69, lintel);
  band(l, r, top, h, 0.01, masonry[0], -6.1);
  band(l + 2.32, r - 2.32, 5.83, h - 1.5, 0.26, lintel);
  glass(f, l + 2.65, r - 2.65, 7.33, h - 2.01, 10, 16, 0.26);
  band(l, r, h - 1.5, h - 0.48, 0.48, precast);
  pediment(mass, f, x, w + 0.08, h, 0.54, -6.17);
}

// Long opening shadows under the precast deck edges. Deep piers, pale
// rails and a slotted balustrade keep the levels distinct in raking light.
function deckRun(mass, f, l, r, top) {
  const { band, panel } = f;
  const n = Math.max(1, Math.round((r - l) / 10)), dx = (r - l) / n;
  const dy = top / 5;
  band(l, r, 0, 0.71, 0.14, cornice);
  for (let i = 0; i < 5; i++) {
    const y = dy * i;
    panel(l, r, y + 0.73, y + dy - 0.29, windows[2], 0.061, FRONTAGE.tires);
    band(l, r, y + 0.65, y + 0.87, i ? 0.29 : 0.19, lintel);
    band(l, r, y + dy - 0.32, y + dy, 0.33, precast);
    panel(l, r, y + 1.14, y + 1.23, silver, 0.14);
  }
  for (let j = 0; j <= n; j++) {
    const a = Math.min(r - 0.8, Math.max(l, l + j * dx - 0.4));
    band(a, a + 0.8, 0, 3.26, 0.21, lintel);
    band(a, a + 0.8, 3.26, top + 1.22, 0.57, lintel);
    band(a - 0.13, a + 0.93, top + 1.22, top + 1.51, 0.72, cornice, -0.35);
    if (j === n) break;
    // Hint at the ceiling lights and the receding beams inside the deck.
    for (let k = 0; k < 5; k++) {
      const mid = l + dx * (j + 0.5), y = (k + 1) * dy - (k === 4 ? 1.19 : 0.82);
      panel(mid - 0.84, mid + 0.84, y, y + 0.083, silver, 0.088);
      for (const t of [mid - dx * 0.29, mid + dx * 0.29]) {
        panel(t - 0.12, t + 0.12, y - 1.34, y + 0.32, recess, 0.08);
      }
    }
    const x = l + dx * (j + 0.5);
    arch(mass, f, x, dx / 2 - 0.39, top - 1.08, 0.75, 0.38);
    panel(x - dx / 2 + 0.4, x + dx / 2 - 0.4, top, top + 1.16, recess, 0.06);
    for (let k = 1; k < 20; k++) {
      const t = l + dx * (j + k / 20);
      panel(t - 0.11, t + 0.11, top, top + 1.16, lintel, 0.12);
    }
  }
  band(l, r, top + 1.12, top + 1.35, 0.52, lintel, -0.32);
}

export function northGarage(mass, bricks, { ring, top }) {
  mass.block(ring, { top, tone: masonry[4], roof: roofs[1] });
  northDeck(mass, top);
  const side = (a, b) => face(mass, ring[a], ring[b]);
  const west = side(21, 23), north = side(23, 0);
  const east = side(5, 8);
  const end = side(8, 9);
  deckRun(mass, west, 0, west.length - 19.1, top);
  portal(mass, bricks, west, west.length - 19.1, west.length - 6.4, top, false);
  deckRun(mass, west, west.length - 6.4, west.length, top);
  portal(mass, bricks, north, 0, 18.9, top, true);
  deckRun(mass, north, 18.9, north.length, top);
  const bank = side(1, 3);
  portal(mass, bricks, bank, 0, bank.length, top, false);
  for (const wall of [side(0, 1), side(3, 4)]) {
    wall.band(0, wall.length, 4.6, top + 3.36, 0.14, masonry[0], -0.21);
    wall.band(0, wall.length, top + 2.42, top + 3.36, 0.33, lintel, -0.33);
  }
  const long = side(4, 5);
  deckRun(mass, long, 0, long.length, top);
  portal(mass, bricks, east, 0, east.length, top, true);
  deckRun(mass, end, 0, end.length, top);
  // Keep the exposed edges of the roof legible behind the lower shops.
  for (const i of [9, 11, 13]) {
    const wall = side(i, i + 1);
    deckRun(mass, wall, 0, wall.length, top);
  }
}

// Flush entrance aprons. The mapped paths continue across the brick.
export function greenPaving({ brick, walks }) {
  brick.shape([[-66.4, 371.6], [-66.4, 366], [-47, 366], [-37, 358], [-20, 358],
    [-10, 365.5], [3, 365.5], [3, 341], [-1, 336], [-1, 328], [4, 324], [8.5, 324], [9, 371.3]]);
  walks.ribbon([[-46, 371.4], [-36, 361], [-21, 361], [-11, 371.3]], 0.52, false);
  walks.ribbon([[-66, 367.9], [5.1, 367.4], [4.4, 324]], 0.42, false);
  brick.shape([[78, 319.6], [78, 310], [81.5, 307.5], [92, 307.5], [95.5, 310], [95.5, 319.4]]);
  walks.ribbon([[86.8, 305], [86.8, 314]], 3.85, false);
}

// Market Street side of the anchor store, seen across the Rotunda.
// Carry the tall salmon masonry screens and limestone piers around
// the stepped plan. The unseen southern wing keeps its original mass.
export function marketFront(mass, bricks, { ring, top }) {
  const high = 15.8;
  const roof = [...ring.slice(5, 15), [233.9, 420], [233.9, 371.3]];
  mass.block(roof, { base: top, top: high, tone: brick[0], roof: roofs[1] });
  for (let i = 5; i <= 13; i++) {
    const f = face(mass, ring[i], ring[i + 1]), { length: w, band, panel } = f;
    brickFace(bricks, ring[i], ring[i + 1], high, brick[0]);
    band(0, w, 0, 1.05, 0.13, cornice);
    band(0, w, high - 0.62, high, 0.43, lintel, -0.21);
    band(0, w, high, high + 0.33, 0.65, precast, -0.32);
    if (w < 3) continue;
    const door = i === 10;
    const n = Math.max(1, Math.round(w / 7.7)), dx = w / n;
    for (let j = 0; j <= n; j++) {
      const t = 0.46 + j * (w - 0.92) / n;
      band(t - 0.46, t + 0.46, 0, high - 0.62, 0.22, precast);
      band(t - 0.65, t + 0.65, high - 1.27, high - 0.62, 0.56, lintel);
      if (j === n || door) continue;
      const mid = (j + 0.5) * dx, half = dx * 0.27;
      panel(mid - half, mid + half, 1.1, 7.95, masonry[1], 0.051);
      arch(mass, f, mid, half, 7.12, 0.83, 0.36);
      for (const side of [-1, 1]) {
        const u = mid + side * (half + 0.12);
        band(u - 0.12, u + 0.12, 1.05, 7.12, 0.19, lintel);
      }
      panel(mid - 0.82, mid + 0.82, 11.16, 12.92, masonry[2], 0.05);
      panel(mid - 0.7, mid + 0.7, 11.16, 12.64, masonry[1], 0.083);
    }
    if (door) {
      shopWindows(f, w / 2, 7.18, true);
      glass(f, 1.55, w - 1.55, 4.15, high - 1.42, 6, 9);
      band(0.91, w - 0.91, 3.64, 4.14, 2.51, patina);
      band(-0.14, w + 0.14, high + 0.33, high + 1.68, 0.55, lintel, -8.37);
    }
  }
}
