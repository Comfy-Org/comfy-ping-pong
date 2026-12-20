import { curtain } from './BoushGateway.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, masonry, brick, roofs, slate, recess, silver } = FRONTAGE;

// The low campus wings run through to Monticello. The Roper marquee
// facing Granby stays with the other historic theatre entrances.
export function collegeFront(mass, bricks, { ring, id, top }, i) {
  const roper = id === 408722003 && i === 3;
  const walker = id === 408722005 && i <= 2;
  if (!roper && !walker) return false;
  const f = face(mass, ring[i], ring[i + 1]);
  const { length: w, band, panel, rect } = f;
  const tone = roper ? brick[1] : masonry[1];
  brickFace(bricks, ring[i], ring[i + 1], top, tone);
  band(0, w, 0, 0.54, 0.09, cornice);
  if (roper) {
    // Five grouped window bays above the glass doors. The light upper
    // storey turns the corner behind a much taller, set-back fly tower.
    const pitch = w / 5;
    band(0, w, 0, 5.05, 0.035, precast);
    band(0, w, 5.05, 5.42, 0.42, lintel);
    band(0, w, 9.51, 9.85, 0.34, cornice);
    band(0, w, 9.85, top + 0.4, 0.12, lintel, -1);
    for (let j = 0; j < 5; j++) {
      const x = (j + 0.5) * pitch;
      shopWindows(f, x, pitch - 1.27, j === 0 || j === 4);
      band(x - pitch / 2, x - pitch / 2 + 0.38, 0, 5.05, 0.2, lintel);
      windowBay(f, x, pitch - 1.21, 6.29, 2.42, j, 0, 5);
      windowBay(f, x, pitch - 2.13, 10.94, 2.55, j + 7, 0.12, 4);
    }
    const tower = rect(2.3, w - 2.3, -6.7, -22.5);
    mass.block(tower, { base: top, top: 22.6, tone: lintel, roof: roofs[2] });
    around(mass, tower, ({ length, band }) => {
      const n = Math.round(length / 3.6);
      for (let j = 1; j < n; j++) {
        const t = length * j / n;
        band(t - 0.08, t + 0.08, top, 22.2, 0.15, precast);
      }
      band(-0.24, length + 0.24, 22.2, 22.72, 0.29, cornice, -0.35);
    });
    mass.loft(rect(3, w - 3, -7.1, -22.1), rect(4, w - 4, -14.4, -14.8),
      22.6, 24.08, roofs[1], { cap: true });
    band(0, w, top + 0.4, top + 0.64, 0.37, cornice, -1.25);
  } else if (i < 2) {
    // The four-storey Granby corner and the low eastern wing share a
    // limestone belt above the storefronts, below the paired sashes.
    const n = i ? 12 : 5, dx = w / n;
    band(0, w, 4.81, 5.25, 0.29, lintel);
    band(0, w, top - 0.22, top, 0.18, masonry[2]);
    if (i) band(31.2, w, top, top + 0.26, 0.29, cornice, -0.35);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      if (!i || j < 2) {
        shopWindows(f, x, dx - 0.52, j === 1 || j === 4);
        panel(x - dx / 2 + 0.26, x + dx / 2 - 0.26, 3.9, 4.63, recess, 0.09, silver);
      } else {
        windowBay(f, x, 2.47, 1.78, 2.08, j, 0, 3);
      }
      for (const d of [-0.83, 0.83]) windowBay(f, x + d, 1.31, 6.67, 2.91, j);
      band(j * dx, j * dx + 0.24, 5.25, top - 0.22, 0.16, masonry[1]);
    }
  } else {
    // Lower, warmer service wing at Freemason with paired punched
    // openings and a recessed loading bay below a stepped parapet.
    band(0, w, 4.26, 4.55, 0.23, masonry[2]);
    band(0, w, top - 0.5, top, 0.32, cornice);
    band(0, w, top, top + 0.91, 0.08, tone, -1.3);
    band(0, w, top + 0.91, top + 1.12, 0.26, lintel, -1.41);
    for (let j = 0; j < 5; j++) {
      const x = w * (j + 0.5) / 5;
      for (const d of [-0.85, 0.85]) windowBay(f, x + d, 1.34, 6.25, 2.47, j);
      if (j < 3) shopWindows(f, x, 4.34, j === 1);
      else {
        panel(x - 2.04, x + 2.04, 0, 3.76, recess, 0.11);
        panel(x - 1.91, x + 1.91, 0, 3.57, slate, 0.14, silver);
        band(x - 2.24, x + 2.24, 3.76, 3.99, 0.41, lintel);
      }
    }
    walkerRoof(mass, bricks, ring, top);
  }
  return true;
}

// Walker's Granby end rises two floors above the long Freemason wing.
// Keep the department store's close pairs of lights in the tall brick bays.
function walkerRoof(mass, bricks, ring, base) {
  const west = face(mass, ring[0], ring[1]);
  const upper = west.rect(0.18, west.length - 0.13, -0.09, -31.2);
  const top = 19.52;
  mass.block(upper, { base, top, tone: masonry[1], roof: roofs[1] });
  around(mass, upper, (wall, i) => {
    const { length, band, point } = wall;
    brickFace(bricks, point(0), point(length), top, masonry[1], base);
    const n = i % 2 ? 6 : 5, pitch = length / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch;
      band(l, l + 0.32, base, top - 0.33, 0.21, masonry[1]);
      for (const d of [-0.79, 0.79]) {
        for (const y of [12.16, 15.87]) windowBay(wall, l + pitch / 2 + d, 1.31, y, 2.56, j);
      }
    }
    band(0, length, top - 0.64, top - 0.34, 0.26, masonry[2]);
    band(-0.36, length + 0.36, top - 0.34, top + 0.12, 0.39, cornice, -0.48);
  });
}

// The student centre wraps the pedestrian court. Its lower glass follows
// each facet of the surveyed curve. The upper curtain wall steps forward
// above the entrances, with a continuous silver head and sill.
export function studentCenter(mass, bricks, { ring }) {
  const top = 22.1, low = 12.27, tone = masonry[1];
  const upper = [...ring.slice(0, 10), [-148.83, 380.1], ...ring.slice(13)];
  mass.block(ring, { top: low, tone, roof: roofs[1] });
  mass.block(upper, { base: low, top, tone, roof: roofs[0] });
  around(mass, ring, (wall, i) => {
    const { length: w, point, band } = wall;
    if (w < 1.2) return;
    const h = i <= 8 || i >= 13 ? top : low;
    const arc = i >= 2 && i <= 6;
    const entry = i === 8;
    if (arc || entry) {
      const cols = Math.round(w / 1.32);
      if (entry) {
        // Pair of door banks on the straight bay. The upper lobby projects
        // above the bronze canopy, inside a taller silver portal.
        const mid = w / 2;
        for (const side of [-1, 1]) shopWindows(wall, mid + side * 2.74, 5.42, true);
        curtain(wall, 0, mid - 5.56, 0.08, 4.57, 5, 2, 0.08);
        curtain(wall, mid + 5.56, w, 0.08, 4.57, 5, 2, 0.08);
        for (const x of [mid - 5.64, mid, mid + 5.64]) {
          band(x - 0.12, x + 0.12, 0, 4.44, 0.21, silver);
          band(x - 0.16, x + 0.16, 4.44, 12.96, 1.51, silver);
        }
        curtain(wall, mid - 5.51, mid + 5.51, 4.58, 12.67, 8, 4, 1.27);
        band(mid - 5.93, mid + 5.93, 12.67, 12.98, 1.62, silver);
      } else curtain(wall, 0, w, 0.08, 4.57, cols, 2, 0.08);
      const out = arc ? 1.07 : 0.53;
      curtain(wall, 0, w, 4.57, 17.33, cols, 6, out);
      for (let j = 0; j <= 6; j++) {
        const y = 4.57 + j * 12.76 / 6;
        band(-0.05, w + 0.05, y, y + 0.105, out + 0.12, silver, out - 0.08);
      }
      for (let j = 0; j <= cols; j++) {
        const t = j * w / cols;
        band(t - 0.042, t + 0.042, 4.55, 17.68, out + 0.17, silver, out);
      }
      for (const y of [8.63, 12.91]) {
        band(-0.03, w + 0.03, y, y + 0.26, out + 0.09, FRONTAGE.lancet, out);
      }
      band(-0.07, w + 0.07, 4.36, 4.59, out + 0.15, slate);
      band(-0.09, w + 0.09, 17.32, 17.65, out + 0.24, silver);
      if (entry) {
        band(3.4, w - 2, 3.96, 4.27, 2.92, slate);
        band(3.27, w - 1.87, 4.27, 4.42, 3.06, silver);
      }
    } else {
      band(0, w, 0, 4.51, 0.045, precast);
      band(0, w, 4.51, 4.78, 0.24, lintel);
    }
    brickFace(bricks, point(0), point(w), h, tone, arc || entry ? 17.6 : 4.72);
    const n = Math.max(1, Math.round(w / 4.17)), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (!arc && !entry && dx > 2.3) {
        shopWindows(wall, x, dx - 0.65, i === 0 && (j === 2 || j === 3));
        for (let k = 0; k < (h === top ? 3 : 2); k++) {
          windowBay(wall, x, Math.min(2.28, dx - 0.6), 5.52 + k * 4.08, 2.6, k + j);
        }
      }
      if (h === top) windowBay(wall, x, Math.min(2.29, dx - 0.52), 18.42, 2.39, j);
    }
    band(0, w, h - 0.58, h - 0.15, 0.28, lintel);
    band(-0.25, w + 0.25, h - 0.15, h + 0.21, 0.49, silver, -0.5);
    if (!i) band(7, w - 7, 3.82, 4.17, 2.6, slate);
  });
  // The end wall looks over the lower Granby roof.
  for (const i of [9, 10]) {
    const wall = face(mass, upper[i], upper[i + 1]);
    const { length, point, band } = wall;
    brickFace(bricks, point(0), point(length), top, tone, low);
    band(0, length, top - 0.31, top + 0.21, 0.49, silver, -0.52);
    for (let j = 0; j < 3; j++) {
      for (const y of [13.68, 18.42]) windowBay(wall, (j + 0.5) * length / 3, 2.24, y, 2.39, j);
    }
  }
  const east = face(mass, ring[0], ring[1]);
  east.band(2.1, 11.8, top, top + 2.21, -8.9, cornice, -25);
  east.band(1.9, 12, top + 2.21, top + 2.46, -8.7, slate, -25.2);
}

// Four lab floors behind broad window grids. The raised stair tower
// and its projecting pale cap mark the corner above the Granby entry.
export function andrews(mass, bricks, { ring }) {
  const top = 17.47;
  brickBlock(mass, bricks, ring, top, brick[0]);
  around(mass, ring, (wall, i) => {
    const { length: w, band } = wall;
    if (w < 1.65) return;
    const street = i === 1 || i >= 7;
    if (i === 12 || i === 9 || i === 10) {
      if (i === 12) {
        for (const side of [-1, 1]) shopWindows(wall, w / 2 + side * w / 4, w / 2 - 0.28, true);
        curtain(wall, 0.03, w - 0.03, 4.56, 16.94, Math.ceil(w), 9, 0.12);
      } else curtain(wall, 0.03, w - 0.03, 0.12, 16.94, Math.ceil(w), 12, 0.12);
      for (const y of [4.3, 8.49, 12.65, 16.9]) band(-0.17, w + 0.17, y, y + 0.4, 0.36, lintel);
      for (const x of [0, w - 0.21]) band(x, x + 0.21, 0, top, 0.21, lintel);
      return;
    }
    const n = Math.max(1, Math.round(w / 6.4)), dx = w / n;
    band(0, w, 0, 0.67, 0.11, cornice);
    for (const y of [4.33, 8.49, 12.65, 16.81]) band(0, w, y, y + 0.31, 0.23, lintel);
    for (let j = 0; j < n; j++) {
      const l = dx * j + 0.53, r = dx * (j + 1) - 0.53;
      if (street) curtain(wall, l, r, 0.14, 4.31, Math.ceil(r - l), 3, 0.11);
      else windowBay(wall, (l + r) / 2, r - l, 1.06, 2.66, j, 0, 4);
      for (let k = 0; k < 3; k++) {
        const y = 5.08 + k * 4.16;
        curtain(wall, l, r, y, y + 2.95, Math.ceil(r - l), 3, 0.08);
      }
    }
    band(-0.19, w + 0.19, top - 0.05, top + 0.21, 0.4, lintel, -0.32);
    if (street) band(0, w, 16.48, 16.78, 1.12, slate);
  });
  const front = face(mass, ring[7], ring[8]);
  const entry = face(mass, ring[12], ring[0]);
  const tower = entry.rect(0.04, entry.length - 0.04, 0.11, -9.53);
  mass.block(tower, { base: top, top: 22.51, tone: lintel, roof: roofs[2] });
  around(mass, tower, ({ length: w, band, panel }) => {
    for (const d of [-0.99, 0, 0.99]) panel(w / 2 + d - 0.21, w / 2 + d + 0.21, 18.02, 21.16, slate, 0.036);
    band(-0.38, w + 0.38, 21.97, 22.33, 0.39, cornice, -0.31);
    band(-1.13, w + 1.13, 22.33, 22.66, 1.14, lintel, -0.51);
  });
  entry.band(-0.45, entry.length + 0.45, 4.12, 4.45, 2.54, slate);
  entry.band(-0.55, entry.length + 0.55, 4.45, 4.61, 2.66, lintel);
  front.band(3.21, 12.17, top, top + 1.94, -17, roofs[1], -33.41);
  front.band(2.89, 12.49, top + 1.94, top + 2.17, -16.78, silver, -33.63);
}
