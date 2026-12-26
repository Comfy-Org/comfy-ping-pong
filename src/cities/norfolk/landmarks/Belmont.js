import { FRONTAGE } from '../materials.js';
import { around, balcony, brickFace, face, lights, sash } from './StreetFront.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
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
  around(mass, lower, ({ length, rect }) => {
    for (let i = 0; i < 3; i++) {
      const x = (i + 0.5) * length / 3;
      const box = rect(x - 0.73, x + 0.73, -0.39, -1.93);
      mass.block(box, { base: base + 0.46, top: base + 2.58, tone: lintel, edges: false });
      const dormer = face(mass, box[0], box[1]);
      sash(glass, dormer, 0.73, 1.13, base + 0.65, base + 2.43, i);
      dormer.band(0.03, 1.43, base + 0.55, base + 0.65, 0.18, precast);
      for (const a of [0.06, 1.4]) dormer.band(a - 0.049, a + 0.049, base + 0.62, base + 2.57, 0.13, lintel);
      dormer.band(-0.09, 1.55, base + 2.58, base + 2.76, 0.12, bronze, -1.57);
    }
  });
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
    const count = i === 2 ? 24 : 6;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (let k = 0; k < 3; k++) {
        sash(glass, f, x, 1.65, k * dy + 0.72, (k + 1) * dy - 0.53, j + k, 0.02);
      }
    }
    band(0, w, dy - 0.16, dy, 0.1, cornice);
    band(0, w, base - 0.18, base + 0.1, 0.23, lintel, -0.19);
  });

  // Use the same station list for the actual roof outline and the faces
  // of the loggias. A recessed pair shares one party pier at its centre.
  const profile = [ring[0], ring[1]];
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
      f.band(0, 0.24, base, height, -depth, precast);
      f.band(pitch - 0.24, pitch, base, height, -depth, precast);
      for (let k = 3; k < 7; k++) {
        lights(glass, f, 0.39, pitch - 0.39, k * dy + 0.17, (k + 1) * dy - 0.54, 2, bronze, k);
        balcony(f, pitch / 2, pitch - 0.49, k * dy + 0.14, -depth - 0.09);
      }
    } else {
      f.panel(0, pitch, base, height, tower ? buff : lintel, 0.02);
      f.band(0, pitch, height - dy - 0.13, height - dy + 0.04, 0.13, precast);
      if (tower) f.band(0, pitch, base, base + 0.22, 0.22, lintel);
      for (let k = 3; k < 7; k++) {
        sash(glass, f, pitch / 2, 1.79, k * dy + 0.66, (k + 1) * dy - 0.53, j + k, 0.02);
      }
    }
  }
  profile.push(...ring.slice(4));
  mass.block(profile, { base, top: height, tone: precast, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, profile, height + 0.024, 0);

  // Ochre returns and shorter Juliet rails at the two end pavilions.
  for (const i of [0, 4, 5, 7]) {
    const f = wall(i), pitch = f.length / 6;
    f.panel(0, f.length, base, height, buff, 0.02);
    for (let j = 0; j < 6; j++) {
      const x = (j + 0.5) * pitch;
      for (let k = 3; k < 7; k++) {
        const y = k * dy;
        if (j === 0 || j === 4) {
          lights(glass, f, x - 0.86, x + 0.86, y + 0.17, y + dy - 0.54, 2, bronze, j + k);
          balcony(f, x, 1.88, y + 0.14, 0.27);
        } else sash(glass, f, x, 1.69, y + 0.66, y + dy - 0.53, j + k, 0.02);
      }
    }
    f.band(0, f.length, height - dy - 0.14, height - dy + 0.07, 0.17, lintel);
    f.band(-0.36, f.length + 0.36, height - 0.3, height + 0.12, 0.37, lintel, -0.38);
  }
  // The tall, corbelled ends of the flat roof stand behind the
  // mansards. Return their crown toward the recessed balcony bays.
  for (const i of [0, 4, 5, 7]) {
    const f = wall(i);
    const [l, r] = i === 0 || i === 7 ? [0, f.length - 11.7] : [11.7, f.length];
    f.band(l, r, height + 0.12, height + 1.22, 0.18, buff, -0.68);
    f.band(l - 0.43, r + 0.43, height + 1.22, height + 1.55, 0.68, lintel, -0.8);
    for (let x = l + 0.5; x < r; x += 1.42) {
      f.band(x - 0.13, x + 0.13, height + 0.54, height + 1.22, 0.53, precast);
    }
  }
  // Break the long parapet into paired high caps with a lower link.
  for (const [l, r, depth, rise] of [[0, 8, 0, 0.61], [8, 10, 0.78, 1.59],
    [10, 14, 0, 0.33], [14, 16, 0.78, 1.59], [16, 24, 0, 0.61]]) {
    const a = l * pitch, b = r * pitch, cap = height + rise;
    street.band(a, b, height - 0.25, cap, depth + 0.22, lintel, -1.64);
    street.band(a - 0.24, b + 0.24, cap, cap + 0.2, depth + 0.51, precast, -1.78);
  }
  mansard(mass, glass, wall(4), 0.23, 11.28, height, top);
  mansard(mass, glass, wall(0), 7.61, 18.7, height, top);
  for (const x of [28, 57, 88]) plantScreen(mass, decks, wall(6).rect(x, x + 7, -9.4, -14.6), height, 1.55);
}
