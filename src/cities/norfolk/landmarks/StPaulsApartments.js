import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';

const { masonry, lintel, cornice, precast, slate, silver, roofs, windows, sky, recess } = FRONTAGE;
const pitch = 3.26;

// Low paired service banks on the centre line, set well back from
// the street so the gables still define the skyline from below.
function serviceBank({ band }, x, y) {
  band(x - 2.68, x + 2.68, y, y + 0.14, -5.7, slate, -8.44);
  for (const t of [x - 1.23, x + 1.23]) {
    band(t - 1.08, t + 1.08, y + 0.14, y + 0.84, -5.98, roofs[2], -8.16);
    band(t - 1, t + 1, y + 0.84, y + 0.98, -6.06, recess, -8.08);
    band(t - 1.06, t + 1.06, y + 0.98, y + 1.08, -6, silver, -8.14);
  }
}

// Paired sashes with white frames, a line of small upper lights and
// a deep brick head. Reuse the downtown reflective glass batch.
function opening(glass, { panel, point, band }, x, w, y, h, panes, seed, out = 0) {
  const l = x - w / 2, r = x + w / 2, head = y + h;
  panel(l - 0.045, r + 0.045, y - 0.04, head + 0.05, recess, out + 0.032);
  panel(l, r, y, head, lintel, out + 0.054);
  // Leave gaps for the white rails in the backing panel. Thin strips
  // over the glass disappear where the street bends away from view.
  const rail = y + (y < 0.15 ? 0.58 : h * 0.51);
  const rows = h > 1.5
    ? [[y + 0.075, rail], [rail + 0.055, head - 0.47], [head - 0.41, head - 0.075]]
    : [[y + 0.075, head - 0.47], [head - 0.41, head - 0.075]];
  for (let i = 0; i < panes; i++) {
    const a = point(l + i * w / panes + 0.052), b = point(l + (i + 1) * w / panes - 0.052);
    const tint = windows[(seed + i) % 3], light = (seed + i) % 13 ? sky : silver;
    for (const [bottom, top] of rows) {
      glass.panel(a, b, bottom, top, tint, out + 0.078, top === head - 0.075 ? light : windows[(seed + i + 1) % 4]);
    }
  }
  band(l - 0.06, r + 0.06, head, head + 0.21, out + 0.118, precast, out);
  if (y > 0.15) band(l - 0.09, r + 0.09, y - 0.105, y, out + 0.124, cornice, out);
}

// The chamfer belongs to the low community building. Its two long
// canopies stop at the taller wings on either side of the glazed entry.
function clubhouse(mass, bricks, glass, { ring, top }) {
  mass.block(ring, { top: top - 0.36, tone: masonry[0], roof: roofs[1] });
  around(mass, ring, (f, i) => {
    if (i === 3 || i === 7) return;
    const { length: w, band, point } = f;
    band(0, w, top - 0.46, top - 0.11, 0.018, masonry[0], -0.34);
    brickFace(bricks, point(0, 0.02), point(w, 0.02), top - 0.11, masonry[0]);
    band(-0.06, w + 0.06, top - 0.11, top, 0.145, cornice, -0.4);
    if (w < 3) return;
    const front = i === 5, count = Math.max(1, Math.round(w / 3.82)), dx = w / count;
    if (front) {
      opening(glass, f, w / 2, 3.88, 0.04, 3.49, 4, i, 0.04);
      opening(glass, f, w / 2, 3.88, 5.02, 0.99, 8, i, 0.04);
    } else {
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5) * dx;
        opening(glass, f, u, dx * 0.7, i === 1 ? 0.06 : 0.86, i === 1 ? 3.26 : 2.46, 3, i + j, 0.04);
        opening(glass, f, u, dx * 0.7, 5, 1.01, 4, i + j, 0.04);
      }
    }
    if (i < 4) return;
    const reach = front ? 2.16 : 1.53;
    band(0.38, w - 0.38, 3.62, 3.77, reach, slate);
    band(0.36, w - 0.36, 3.77, 3.87, reach + 0.03, silver);
    for (const side of [0, w - 0.51]) {
      for (let j = 0; j < 11; j++) band(side, side + 0.51, 0.42 + j * 0.57, 0.67 + j * 0.57, 0.089, masonry[3]);
    }
  });
}

// Brick parapets rise over the paired doors. The stone coping follows
// both rakes and turns back along the shoulders of the raised bay.
function crown(mass, { band, rect, point }, x, half, top, tone, gable, bricks) {
  const y = top + (gable ? 0.44 : 0.67);
  band(x - half, x + half, top - 0.18, y, 0.27, tone, -0.51);
  if (bricks) brickFace(bricks, point(x - half, 0.27), point(x + half, 0.27), y, tone,
    top - 0.18, { scale: 0.98, rise: top - 0.18 });
  band(x - half - 0.045, x + half + 0.045, y, y + 0.12, 0.34, lintel, -0.58);
  if (!gable) return;
  const span = half * 0.84;
  mass.loft(rect(x - span, x + span, 0.26, -0.49), rect(x - 0.055, x + 0.055, 0.26, -0.49),
    y + 0.12, y + 1.01, tone, { cap: true });
  for (const sign of [-1, 1]) {
    const at = u => rect(u - 0.14, u + 0.14, 0.34, -0.58);
    mass.loft(at(x + sign * span), at(x), y + 0.1, y + 1.1, lintel, { cap: true, soffit: true });
  }
}

function porch({ band, panel }, x, w, y, supported) {
  const a = x - w / 2, b = x + w / 2;
  band(a - 0.08, b + 0.08, y - 0.19, y, 1.23, lintel);
  for (const t of [a, b]) {
    if (supported) band(t - 0.066, t + 0.066, Math.max(0, y - pitch - 0.12), y - 0.18, 1.13, lintel, 0.988);
    for (const h of [0.07, 0.91]) band(t - 0.038, t + 0.038, y + h, y + h + 0.08, 1.14, lintel);
    for (let i = 1; i <= 5; i++) {
      const d = 0.18 + i * 0.157;
      band(t - 0.022, t + 0.022, y, y + 0.93, d + 0.04, lintel, d);
    }
  }
  for (const h of [0.07, 0.91]) band(a, b, y + h, y + h + 0.08, 1.15, lintel, 1.07);
  const n = Math.ceil(w / 0.165);
  for (let i = 0; i <= n; i++) {
    const t = a + w * i / n;
    panel(t - 0.022, t + 0.022, y, y + 0.98, lintel, 1.11);
  }
}

// Distances along the surveyed walls at the ends of the short walks
// off Bute and Wood. Keep the walks level right through the porches.
const doors = {
  893883326: { 9: [2.1], 13: [2.24], 17: [2.4], 19: [8.4], 21: [3.1] },
  893883327: { 19: [6.43, 27.9] },
  893883328: { 25: [2.9, 10.6], 27: [6.6, 17.32] },
};

export function stPaulsApartments(mass, bricks, glass, b, decks) {
  const { ring, id, top } = b;
  const axis = id === 893883329 ? 6 : id === 893883328 ? 27 : 19;
  roofSheets(decks, ring, top - (id === 893883329 ? 0.31 : 0.46), axis);
  if (id === 893883329) return clubhouse(mass, bricks, glass, b);
  mass.block(ring, { top: top - 0.51, tone: masonry[2], roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    const shared = (id === 893883327 && i === 17) || (id === 893883328 && i === 1);
    const boulevard = id === 893883327 && i === 19;
    if (i === axis) {
      serviceBank(f, w / 2, top - 0.46);
      if (boulevard) serviceBank(f, 6.43, top - 0.46);
    }
    const entries = doors[id][i] || [];
    const buff = (id === 893883326 && [13, 19, 33].includes(i)) || (id === 893883328 && i === 25);
    const wall = masonry[buff ? 3 : 0];
    band(0, w, top - 0.61, top - 0.13, 0.016, wall, -0.42);
    band(-0.04, w + 0.04, top - 0.13, top, 0.15, cornice, -0.49);
    brickFace(bricks, point(0, 0.02), point(w, 0.02), top - 0.13, wall, shared ? 6.91 : 0, { scale: 0.98 });
    if (w < 2.69 || shared) return;
    band(0, w, 0, 0.42, 0.089, masonry[2]);
    band(0, w, top - 0.73, top - 0.58, 0.086, precast);
    const count = Math.max(1, Math.round(w / 4.05)), dx = w / count;
    for (let j = 0; j < count; j++) {
      const door = entries.find(t => t >= j * dx && t < (j + 1) * dx);
      // Shift the neighbouring windows away from off-centre doors.
      const left = entries.find(t => t >= (j - 1) * dx && t < j * dx);
      const right = entries.find(t => t >= (j + 1) * dx && t < (j + 2) * dx);
      const lo = left === undefined ? j * dx : left + dx * 0.46;
      const hi = right === undefined ? (j + 1) * dx : right - dx * 0.46;
      const x = door ?? (lo + hi) / 2;
      const bay = boulevard && (j === 3 || j === 4);
      const accent = door !== undefined || bay;
      const half = Math.min(door ? dx * 0.445 : (hi - lo) * 0.49, x - 0.03, w - x - 0.03);
      const depth = accent ? 0.11 : 0.02;
      if (accent) {
        const tone = bay || i === 17 ? masonry[1] : wall;
        band(x - half, x + half, 0, top - 0.13, depth, tone);
        brickFace(bricks, point(x - half, depth), point(x + half, depth), top - 0.13, tone, 0, { scale: 0.98 });
        crown(mass, f, x, half, top, tone, !!door && half > 1.36);
        band(x - half, x + half, top - 0.73, top - 0.58, depth + 0.061, precast, depth);
      }
      const width = Math.min(door ? 1.74 : 2.62, half * 1.47);
      if (bay) band(x - width / 2 - 0.09, x + width / 2 + 0.09, 0.64, top - 1.06, 0.145, lintel);
      for (let k = 0; k < 3; k++) {
        const y = k * pitch;
        opening(glass, f, x, width, y + (door ? 0.11 : 0.86), door ? 2.52 : 1.77,
          door || width < 2.3 ? 2 : 3, i + j + k, bay ? 0.148 : depth);
        if (door && k) porch(f, x, Math.min(2.6, half * 1.8), y + 0.11, boulevard || k > 1);
      }
    }
  });
}

// The deep Bute wing has stacked porches. Across the lane the two
// shallower Wood rows step down to townhouses. Stations are measured
// along each mapped wall, at the ends of the paths through the lawns.
const courts = new Map([
  [893883325, {
    floors: 3, axis: 27, buff: [5, 17, 25, 33, 41],
    entries: { 3: [2.13], 27: [1.32, 11.63], 31: [1.74], 35: [1.82] },
  }],
  [893883334, {
    floors: 2, axis: 6, buff: [2],
    entries: { 0: [10.55], 4: [1.46], 6: [10, 17.2, 28.48, 36] },
  }],
  [893883333, {
    floors: 2, axis: 0, buff: [4, 6, 12, 18],
    entries: { 0: [6.9, 34], 4: [1.75], 8: [1.96], 14: [1.71], 18: [1.74] },
  }],
]);

// Pull the wall behind the porch line on the long straight fronts.
// Keep the projecting bays on the surveyed perimeter. The roof follows
// the returns, including the reveals either side of each pair of doors.
function courtOutline(ring, { axis, floors, entries, buff }) {
  const walls = ring.map((at, edge) => ({ at, doors: entries[edge] || [], gold: buff.includes(edge) }));
  if (floors === 2) {
    const { point, length } = edgeFrame(ring[axis], ring[axis + 1]);
    const front = [{ at: point(0, -0.66) }];
    entries[axis].forEach((x, i) => {
      const l = x - 1.67, r = x + 1.67;
      front.push({ at: point(l, -0.66) }, { at: point(l), doors: [1.67], gold: i === 1 },
        { at: point(r) }, { at: point(r, -0.66) });
    });
    walls[axis + 1].at = point(length, -0.66);
    walls.splice(axis, 1, ...front);
  }
  return walls;
}

export function courtHomes(mass, bricks, glass, decks, { id, ring }) {
  const court = courts.get(id);
  if (!court) return false;
  const { floors, axis } = court;
  const top = pitch * floors + 0.88;
  const walls = courtOutline(ring, court);
  const outline = walls.map(w => w.at);
  mass.block(outline, { top: top - 0.51, tone: masonry[0], roof: roofs[1] });
  roofSheets(decks, outline, top - 0.46, axis);
  around(mass, outline, (f, i) => {
    const { length: w, band, point } = f;
    const { doors = [], gold } = walls[i];
    const tone = masonry[gold ? 3 : 0];
    band(0, w, top - 0.6, top - 0.12, 0.008, tone, -0.34);
    brickFace(bricks, point(0), point(w), top - 0.12, tone, 0, { scale: 0.98 });
    band(-0.03, w + 0.03, top - 0.12, top, 0.105, cornice, -0.39);
    band(0, w, top - 0.74, top - 0.6, 0.084, precast);
    band(0, w, 0, 0.38, 0.072, masonry[2]);
    if (w < 2.5) return;
    if (i === axis && floors === 3) serviceBank(f, w / 2, top - 0.46);

    // Subdivide only the brick between entrances. No regular window
    // grid crossing a door, even on the short, offset Bute returns.
    const windowRun = (a, b) => {
      if (b - a < 2.3) return;
      const count = Math.max(1, Math.round((b - a) / 3.84)), dx = (b - a) / count;
      for (let j = 0; j < count; j++) {
        const x = a + (j + 0.5) * dx;
        const width = Math.min(dx * 0.68, 2.82);
        for (let k = 0; k < floors; k++) {
          opening(glass, f, x, width, k * pitch + 0.84, 1.81, width > 2.24 ? 3 : 2, i + j + k);
        }
      }
    };
    let start = 0;
    for (const x of doors) {
      const half = Math.min(1.64, x - 0.05, w - x - 0.05);
      windowRun(start, x - half);
      start = x + half;
      const l = x - half, r = x + half;
      const color = gold ? masonry[3] : masonry[2];
      band(l, r, 0, top - 0.12, 0.086, color);
      brickFace(bricks, point(l, 0.086), point(r, 0.086), top - 0.12, color, 0, { scale: 0.98 });
      crown(mass, f, x, half, top, color, !gold, bricks);
      band(l, r, top - 0.74, top - 0.6, 0.17, lintel);
      const width = Math.min(1.81, half * 1.38);
      // Full-height paired leaves behind the balcony. Keep the
      // threshold flush and the jambs inside the wall clearance.
      for (const t of [x - width / 2, x, x + width / 2]) {
        band(t - 0.052, t + 0.052, 0, 2.62, 0.19, lintel, 0.11);
      }
      band(x - width / 2, x + width / 2, 0, 0.22, 0.18, lintel);
      for (let k = 0; k < floors; k++) {
        const y = k * pitch + 0.1;
        opening(glass, f, x, width, y, 2.53, 2, i + k, 0.09);
        if (k) porch(f, x, Math.min(half * 1.78, 2.61), y, k > 1);
      }
    }
    windowRun(start, w);
  });
  return true;
}
