import { FRONTAGE } from '../materials.js';
import { around, balcony, brickFace, face, lights, sash } from './StreetFront.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
import { baseWindow, brickHead, dormerHead, endBay, endPortal, mansardSeams, towerWindow } from './BelmontTrim.js';
import { westWall } from './WestFront.js';

const { masonry, stationBrick, bronze, cornice, slate, recess, roofs, lintel, precast } = FRONTAGE;
const buff = masonry[3];

// Dark mansards cap the two end pavilions towards Brambleton. Stand the dormers
// on the slope, short of the ridge and behind the eave line.
function mansard(mass, glass, wall, start, end, base, top) {
  const lower = wall.rect(start, end, -0.28, -11.3);
  const upper = wall.rect(start + 2.35, end - 2.35, -2.63, -8.95);
  mass.loft(lower, upper, base, top, slate, { cap: true });
  around(mass, upper, ({ length, band }) => {
    band(-0.09, length + 0.09, top - 0.08, top + 0.16, 0.13, bronze, -0.15);
  });
  around(mass, lower, (f, side) => {
    mansardSeams(mass, f, base, top);
    // Keep a full cheek depth clear of the neighbouring slope.
    const centres = side % 2 ? [0.29, 0.71] : [0.25, 0.5, 0.75];
    for (const centre of centres) {
      const x = centre * f.length;
      const box = f.rect(x - 0.73, x + 0.73, -0.39, -1.93);
      mass.block(box, { base: base + 0.46, top: base + 2.55, tone: lintel, edges: false });
      dormerHead(mass, glass, face(mass, box[0], box[1]), base);
    }
  });
}

// On each end pavilion the dark rails sit flush with the ochre
// façade. Return the actual wall behind them, including around the
// mansard corner, with a solid spandrel between successive openings.
function pavilion(mass, glass, f, dy, cornerAtStart) {
  const { length, point, band, panel } = f;
  const pitch = length / 6, base = 3 * dy, height = 7 * dy;
  const outline = [point(0)];
  const finish = (a, b) => {
    panel(a, b, base, height, buff, 0.02);
    for (const y of [4 * dy, 5 * dy]) panel(a, b, y, y + 0.042, masonry[1], 0.045);
  };
  let start = 0;
  for (let j = 0; j < 6; j++) {
    const bay = cornerAtStart ? j : 5 - j;
    const side = (cornerAtStart ? 1 : -1) * (bay === 0 ? 1 : bay === 4 ? -1 : 0);
    // Leave a shared masonry pier between the perpendicular corner bays.
    const x = (j + 0.5) * pitch + (bay === 0 ? side * 0.18 : 0);
    const l = x - 1, r = x + 1, depth = 0.61;
    if (side) {
      finish(start, l);
      outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
      start = r;
    }
    const inset = side && face(mass, point(l, -depth), point(r, -depth));
    for (let k = 3; k < 7; k++) {
      // Keep the upper lights below the continuous cornice bed.
      const y = k * dy, head = y + dy - (k === 6 ? 0.85 : 0.53);
      endBay(f, x, y, head, side);
      if (!side) {
        sash(glass, f, x, 1.69, y + 0.66, head, j + k, 0.02);
        continue;
      }
      lights(glass, inset, 0.09, 1.91, y + 0.17, head, 2, bronze, j + k);
      inset.band(0.09, 1.91, y + 2.17, y + 2.25, 0.112, bronze);
      balcony(inset, 1, 1.88, y + 0.14, depth + 0.044);
      band(l, r, head, y + dy - 0.05, 0.02, buff, -depth);
    }
  }
  finish(start, length);
  const l = cornerAtStart ? -0.17 : 0, r = cornerAtStart ? length : length + 0.17;
  band(l, r, height - dy - 0.33, height - dy + 0.082, 0.17, lintel);
  band(-0.36, length + 0.36, height - 0.3, height + 0.12, 0.37, lintel, -0.38);
  return outline;
}

// The long Brambleton elevation has seven occupied levels. The first
// three form a continuous plinth. Above it the balconies cut back into
// the wall, with paired projecting bays either side of the centre.
export function belmont(mass, bricks, { ring, top, id }, glass, decks) {
  const height = top - 3.6, dy = height / 7, base = 3 * dy;
  const street = face(mass, ring[2], ring[3]);
  const pitch = street.length / 24;
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  mass.block(ring, { top: base, tone: precast, edges: false });

  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    brickFace(bricks, point(0), point(w), base, stationBrick, dy);
    if (i === 6) {
      westWall(mass, glass, f, id, i, height, true, false);
      return;
    }
    if (w < 3) return;
    const end = i === 5 || i === 7;
    if (end) endPortal(glass, f);
    const count = i === 2 ? 24 : 6;
    for (let j = 0; j < count; j++) {
      const centre = (j + 0.5) * w / count;
      for (let k = 0; k < 3; k++) {
        const shift = end && !k && (j === 2 || j === 3) ? 0.53 : 0;
        const x = centre + (j < 3 ? -shift : shift);
        const sill = k * dy + 0.72, head = (k + 1) * dy - 0.53;
        sash(glass, f, x, 1.65, sill, head, j + k, 0.02);
        band(x - 0.925, x + 0.925, sill - 0.09, sill, 0.144, precast);
        if (k) brickHead(mass, f, x, head);
        else baseWindow(f, x, sill, head);
      }
    }
    // Rusticated base below the two storeys of dark brick.
    if (end) {
      band(0, w / 2 - 0.81, 0, 0.32, 0.105, cornice);
      band(w / 2 + 0.81, w, 0, 0.32, 0.105, cornice);
    } else band(0, w, 0, 0.32, 0.105, cornice);
    for (let k = 1; k < 6; k++) {
      const y = k * dy / 6;
      f.panel(0, w, y, y + 0.029, cornice, 0.035);
    }
    band(0, w, dy - 0.16, dy, 0.1, cornice);
    band(0, w, base - 0.18, base + 0.1, 0.23, lintel, -0.19);
  });

  // Use the same station list for the actual roof outline and the faces
  // of the loggias. A recessed pair shares one party pier at its centre.
  const end = i => pavilion(mass, glass, wall(i), dy, i === 0 || i === 5);
  const profile = [...end(0), ring[1]];
  let previousDepth;
  for (let j = 0; j < 24; j++) {
    const bay = Math.min(j, 23 - j);
    const well = bay === 2 || bay === 3 || bay === 7 || bay === 10;
    const tower = bay === 8 || bay === 9;
    const depth = well ? -1.57 : tower ? 0.78 : 0;
    const a = street.point(j * pitch, depth), b = street.point((j + 1) * pitch, depth);
    if (previousDepth !== depth) profile.push(a);
    previousDepth = depth;
    profile.push(b);
    const f = face(mass, a, b);
    if (well) {
      f.panel(0, pitch, base, height, recess, 0.02);
      f.band(0, pitch, height - 0.51, height - 0.22, -depth + 0.09, lintel);
      f.band(0, 0.24, base, height, -depth, precast);
      f.band(pitch - 0.24, pitch, base, height, -depth, precast);
      for (let k = 3; k < 7; k++) {
        const y = k * dy;
        lights(glass, f, 0.39, pitch - 0.39, y + 0.17, y + dy - 0.54, 2, bronze, k);
        // Glazed transoms and deep jambs sit behind the existing rail.
        f.band(0.36, pitch - 0.36, y + 2.18, y + 2.26, 0.116, bronze);
        for (const u of [0.362, pitch - 0.362]) {
          f.band(u - 0.051, u + 0.051, y + 0.14, y + dy - 0.51, 0.153, bronze);
        }
        balcony(f, pitch / 2, pitch - 0.49, y + 0.14, -depth - 0.09);
        f.band(0.24, pitch - 0.24, y - 0.12, y + 0.08, -depth + 0.07, lintel, -depth - 0.16);
        f.band(0.36, pitch - 0.36, y + dy - 0.54, y + dy - 0.45, 0.21, precast);
      }
    } else {
      f.panel(0, pitch, base, height, tower ? buff : lintel, 0.02);
      f.band(0, pitch, height - dy - 0.13, height - dy + 0.04, 0.13, precast);
      if (tower) f.band(0, pitch, base, base + 0.22, 0.22, lintel);
      for (let k = 3; k < 7; k++) {
        const x = pitch / 2, sill = k * dy + 0.66;
        sash(glass, f, x, 1.79, sill, (k + 1) * dy - 0.53, j + k, 0.02);
        f.band(x - 0.99, x + 0.99, sill - 0.1, sill, 0.158, precast);
        if (tower) towerWindow(f, x, sill, (k + 1) * dy - 0.53, k === 3);
      }
    }
  }
  profile.push(...end(4), ...end(5), ring[6], ...end(7));
  mass.block(profile, { base, top: height, tone: precast, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, profile, height + 0.024, 0);

  // The tall, corbelled ends of the flat roof stand behind the
  // mansards. Return their crown toward the recessed balcony bays.
  for (const i of [0, 4, 5, 7]) {
    const f = wall(i);
    const atStart = i === 0 || i === 5;
    const [l, r] = atStart ? [11.7, f.length] : [0, f.length - 11.7];
    const a = atStart ? 0 : r, b = atStart ? l : f.length;
    f.band(a - 0.27, b + 0.27, height - 0.74, height - 0.58, 0.27, lintel);
    for (let x = a + 0.61; x < b; x += 1.19) {
      const bracket = (w, d) => f.rect(x - w, x + w, d, 0);
      mass.loft(bracket(0.089, 0.14), bracket(0.12, 0.36), height - 0.58, height - 0.3, lintel);
    }
    f.band(a, b, height + 0.12, height + 0.22, 0.43, precast, -0.42);
    f.band(l, r, height + 0.12, height + 1.22, 0.18, buff, -0.68);
    f.band(l, r, height + 0.38, height + 0.53, 0.33, lintel);
    f.band(l - 0.43, r + 0.43, height + 1.22, height + 1.55, 0.68, lintel, -0.8);
    for (let x = l + 0.5; x < r; x += 1.42) {
      const corbel = d => f.rect(x - 0.14, x + 0.14, d, 0.16);
      mass.loft(corbel(0.29), corbel(0.56), height + 0.53, height + 1.08, lintel);
      f.band(x - 0.18, x + 0.18, height + 1.08, height + 1.22, 0.61, precast, 0.16);
    }
  }
  // Break the long parapet into paired high caps with a lower link.
  for (const [l, r, depth, rise] of [[0, 8, 0, 0.61], [8, 10, 0.78, 1.59],
    [10, 14, 0, 0.33], [14, 16, 0.78, 1.59], [16, 24, 0, 0.61]]) {
    const a = l * pitch, b = r * pitch, cap = height + rise;
    street.band(a, b, height - 0.25, cap, depth + 0.22, lintel, -1.64);
    street.band(a - 0.24, b + 0.24, cap, cap + 0.2, depth + 0.51, precast, -1.78);
  }
  const east = wall(4);
  mansard(mass, glass, east, east.length - 11.28, east.length - 0.23, height, top);
  mansard(mass, glass, wall(0), 0.23, 11.28, height, top);
  for (const x of [28, 57, 88]) plantScreen(mass, decks, wall(6).rect(x, x + 7, -9.4, -14.6), height, 1.55);
}
