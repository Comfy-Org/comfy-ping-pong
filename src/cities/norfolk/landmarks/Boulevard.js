import { FRONTAGE } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { around, brickBlock, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { masonry, lintel, cornice, slate, recess, bronze, roofs, sky, patina } = FRONTAGE;

// Complete footprints along Olney and east of the school, clear of the map boundary.
// The short end of each row is first in the retained plan.
const terrace = new Set([407246908, 407247073, 407247039, 407247014, 407247111, 407246951,
  407246926, 407246953]);

// Only the Olney ends of the next five blocks are in the walk. Carry
// the brick and roof back over the distant windows past the last bay.
// Counts follow the original ten equal bays along each long elevation.
const olney = new Map([[407247216, 8], [407247192, 7], [407247132, 7], [407247116, 6], [407247174, 5]]);

function olneyEnd({ ring, id }) {
  const [a, b, c, d] = ring;
  const end = (p, q) => p.map((x, i) => x + (q[i] - x) * olney.get(id) / 10);
  return [a, b, end(b, c), end(a, d)];
}

export function olneyFront(mass, bricks, b) {
  if (!olney.has(b.id)) return;
  youngTerrace(mass, bricks, olneyEnd(b), b.id, b.top, b.ring);
  const n = olney.get(b.id);
  return (i, j) => i === 0 || (i === 1 && j < n) || (i === 3 && j >= 10 - n);
}

function entrances(w) {
  const n = Math.max(2, Math.round(w / 9.2));
  return Array.from({ length: n }, (_, j) => (j + 0.5) * w / n);
}

function hood(mass, { rect, band, panel }, x, y) {
  band(x - 0.61, x + 0.61, y, y + 2.29, 0.08, lintel);
  panel(x - 0.51, x + 0.51, y, y + 2.19, bronze, 0.114);
  panel(x - 0.39, x + 0.39, y + 1.16, y + 2.06, recess, 0.13, sky);
  mass.loft(rect(x - 1.23, x + 1.23, 1.24, -0.09), rect(x - 0.68, x + 0.68, 0.11, -0.09),
    y + 2.69, y + 3.08, slate, { cap: true, soffit: true });
  band(x - 1.23, x + 1.23, y + 2.61, y + 2.69, 1.24, bronze);
}

// Two-storey red brick, paired metal sashes and low continuous gables.
// The projecting hoods follow the same spacing as the front walks.
function youngTerrace(mass, bricks, ring, id, eaves = 6.41, full = ring) {
  const tone = masonry[id % 2 ? 0 : 2], partial = olney.has(id);
  if (!partial) brickBlock(mass, bricks, ring, eaves, tone);
  around(mass, ring, (f, i) => {
    if (partial) brickFace(bricks, full[i], full[(i + 1) % 4], eaves, tone);
    if (partial && i === 2) return;
    const { band, panel, length: w, rect } = f;
    const sash = (x, y, half) => {
      panel(x - half, x + half, y, y + 1.33, lintel, 0.053);
      for (const side of [-1, 1]) {
        const a = x + side * half / 2, d = half / 2 - 0.054;
        panel(a - d, a + d, y + 0.07, y + 1.26, recess, 0.08, sky);
      }
      for (const dy of [0.45, 0.86]) panel(x - half, x + half, y + dy, y + dy + 0.045, lintel, 0.115);
      band(x - half - 0.09, x + half + 0.09, y - 0.12, y, 0.19, cornice);
    };
    band(0, w, 0, 0.32, 0.08, cornice);
    if (i % 2) {
      band(0, w, eaves - 0.22, eaves, 0.32, bronze);
      if (partial) band(0, w, 3.59, 3.79, 0.15, cornice);
      const doors = entrances(w);
      for (const x of doors) {
        hood(mass, f, x, 0.13);
        sash(x, eaves - 2.11, 0.52);
        for (const side of [-1, 1]) {
          const t = x + side * w / doors.length * 0.29;
          sash(t, 0.99, 0.92);
          sash(t, eaves - 2.29, 0.92);
        }
      }
    } else {
      mass.loft(rect(0, w, 0, -0.21), rect(w / 2 - 0.04, w / 2 + 0.04, 0, -0.21),
        eaves, eaves + 1.65, tone);
      for (const t of [0.24, 0.76]) {
        sash(w * t, 1.01, 0.81);
        sash(w * t, eaves - 2.29, 0.81);
      }
      panel(w / 2 - 0.35, w / 2 + 0.35, eaves - 0.14, eaves + 0.43, bronze, 0.07);
    }
  });
  const [a, b, c, d] = full;
  const { rect, length: w } = face(mass, a, b);
  const length = (edgeFrame(a, d).length + edgeFrame(b, c).length) / 2;
  if (partial) {
    mass.loft(rect(-0.38, w + 0.38, 0.36, -length), rect(w / 2 - 0.12, w / 2 + 0.12, 0.36, 4 - length),
      eaves, eaves + 1.75, slate, { cap: true, soffit: true });
    return;
  }
  const slope = (l, r) => rect(l, r, 0.37, -length - 0.37);
  for (const side of [-1, 1]) {
    const end = w / 2 + side * (w / 2 + 0.39);
    mass.loft(slope(end - 0.31, end + 0.31), slope(w / 2 - 0.31, w / 2 + 0.31),
      eaves - 0.14, eaves + 1.82, id % 2 ? slate : roofs[1], { soffit: true, cap: true });
  }
}

// The small detached service core opposite the Rotunda used to stand
// taller than the nearby houses. Keep the offset return in its footprint.
function serviceCore(mass, bricks, { ring }) {
  brickBlock(mass, bricks, ring, 4.58, masonry[2]);
  around(mass, ring, ({ length: w, band, panel }, i) => {
    band(0, w, 0, 0.47, 0.13, cornice);
    band(0, w, 4.34, 4.69, 0.27, lintel, -0.23);
    band(0, w, 4.69, 4.87, 0.31, patina, -0.33);
    if (w < 3) return;
    const l = w / 2 - 1.23, r = w / 2 + 1.23;
    panel(l, r, i === 2 ? 0 : 1.61, 3.59, slate, 0.15);
    if (i === 2) panel(w / 2 - 0.03, w / 2 + 0.03, 0, 3.59, recess, 0.18);
    else for (let y = 1.77; y < 3.59; y += 0.25) band(l, r, y, y + 0.06, 0.21, bronze);
  });
}

export function addBoulevard(mass, b, bricks) {
  if (terrace.has(b.id)) youngTerrace(mass, bricks, b.ring, b.id);
  else if (b.id === 407402759) serviceCore(mass, bricks, b);
  else return false;
  return true;
}

export function terraceLawns(buildings, { grass, walks }) {
  for (const b of buildings) {
    const partial = olney.has(b.id);
    if (!terrace.has(b.id) && !partial) continue;
    const ring = partial ? olneyEnd(b) : b.ring;
    ring.forEach((a, i) => {
      if (partial && i === 2) return;
      const { point, length: w } = edgeFrame(a, ring[(i + 1) % 4]);
      const d = i % 2 ? 6.1 : 4.8;
      const start = partial && i === 3 ? 0 : -d, end = partial && i === 1 ? w : w + d;
      grass.shape([point(start), point(end), point(end, d), point(start, d)]);
      if (!(i % 2)) return;
      walks.ribbon([point(0, 5.1), point(w, 5.1)], 1.42);
      for (const x of entrances(w)) walks.ribbon([point(x), point(x, 5.1)], 1.34, false);
    });
  }
}

// The restaurant at the south bend crosses the eastern map limit.
// Build only the two complete elevations that face the public walk.
export function bendFront(mass, bricks, { ring, top }) {
  for (const i of [0, 1]) {
    const f = face(mass, ring[i], ring[i + 1]), { length: w, band } = f;
    brickFace(bricks, ring[i], ring[i + 1], top, masonry[0]);
    const x = i === 0 ? w - 3.13 : 3.13;
    const l = i === 0 ? 0 : 6.26, r = i === 0 ? w - 6.26 : w;
    shopWindows(f, x, 5.36, true);
    band(x - 3.13, x + 3.13, 3.23, 3.64, 1.62, bronze);
    band(x - 3.13, x + 3.13, 3.64, top + 1.46, 0.33, cornice, -6.26);
    band(x - 3.13, x + 3.13, top + 1.46, top + 1.88, 0.52, lintel, -6.27);
    windowBay(f, x, 4.78, 4.39, 5.25, i, 0.34, 4);
    const n = Math.round((r - l) / 3.15), dx = (r - l) / n;
    for (let j = 0; j < n; j++) {
      const t = l + dx * (j + 0.5);
      windowBay(f, t, dx - 0.37, 0.69, 2.73, j, 0, 2);
      windowBay(f, t, dx - 0.37, 5.12, 2.06, j, 0, 2);
    }
    band(l, r, 3.68, 4.02, 0.78, slate);
    band(l, r, top - 0.63, top + 0.12, 0.26, lintel, -0.29);
    band(l, r, top + 0.12, top + 0.29, 0.36, slate, -0.36);
  }
}
