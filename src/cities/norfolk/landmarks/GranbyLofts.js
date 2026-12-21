import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';

const { lintel, cornice, precast, slate, masonry, bronze, roofs, silver, recess, tires } = FRONTAGE;

// The two surviving east-side blocks between the open courts. The
// Granby faces run south to north. Set back only the ground-floor
// glazing, keeping the original corners and the full sidewalk width.
export function granbyLofts({ mass, brick, formwork }, { id, ring }, glass) {
  const hofflin = id === 407403143;
  const i = hofflin ? 0 : 1;
  const front = face(mass, ring[i], ring[i + 1]);
  const { length: w, point, band, rect } = front;
  const tone = hofflin ? masonry[0] : masonry[4];
  const sill = hofflin ? 4.87 : 4.51, top = hofflin ? 13.26 : 12.78;
  const base = ring.slice();
  base[i] = point(0, -1.14);
  base[i + 1] = point(w, -1.14);
  mass.block(base, { top: sill, tone, roof: recess });
  mass.block(ring, { base: sill, top, tone, roof: roofs[2], soffit: true });
  brickFace(brick, point(0), point(w), top, tone, sill);
  const bays = hofflin ? 2 : 4, pitch = w / bays;
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch;
    const arch = !hofflin && j === 2;
    const finish = hofflin ? masonry[0] : j === 3 ? slate : j === 2 ? tires : cornice;
    // Deep stone returns and a dark transom over the recessed doors.
    band(l, l + 0.53, 0, sill, 0.06, finish, -1.14);
    band(r - 0.53, r, 0, sill, 0.06, finish, -1.14);
    band(l + 0.53, r - 0.53, arch ? 4.19 : 3.69, sill, 0.06, finish, -1.14);
    const shop = face(mass, point(l + 0.53, -1.14), point(r - 0.53, -1.14));
    const centre = shop.length / 2;
    lights(glass, shop, 0, shop.length, 0.09, 3.64, 6, bronze, j);
    shop.panel(0, shop.length, 2.74, 2.87, slate, 0.11);
    for (const side of [-1, 1]) {
      const a = centre + side * 0.96;
      shop.band(a - 0.07, a + 0.07, 0, 2.87, 0.21, bronze);
      shop.band(Math.min(a, centre + side * centre), Math.max(a, centre + side * centre), 0, 0.41, 0.16, finish);
    }
    if (arch) {
      // One arched opening between the two square shop portals.
      const mid = (l + r) / 2;
      lights(glass, shop, 0, shop.length, 3.64, 4.25, 6, bronze, j);
      shop.band(0, shop.length, 3.56, 3.69, 0.12, bronze);
      for (const side of [-1, 1]) {
        const course = t => {
          const inner = mid + side * 1.92 * Math.cos(t), outer = mid + side * (pitch / 2 - 0.51);
          return rect(Math.min(inner, outer), Math.max(inner, outer), 0.074, -1.14);
        };
        const y = t => 2.55 + 1.64 * Math.sin(t);
        band(mid + side * 2.19 - 0.27, mid + side * 2.19 + 0.27, 0, 2.55, 0.074, finish, -1.14);
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 24, b = (k + 1) * Math.PI / 24;
          mass.loft(course(a), course(b), y(a), y(b), finish);
        }
      }
    } else {
      band(l + 0.38, r - 0.38, 3.38, 3.55, hofflin ? 0.59 : 0.94, slate, -1.13);
      band(l + 0.38, r - 0.38, 3.55, 3.6, hofflin ? 0.61 : 0.96, bronze);
    }

    // Three tall steel sashes per bay. Limit the cast trim to the
    // lighter northern block, leaving the Hofflin brick piers exposed.
    const depth = hofflin ? 0.08 : 0.22;
    for (const y of [sill + 0.65, sill + 4.22]) {
      const left = l + 0.69, right = r - 0.69;
      const height = hofflin ? 2.82 : 2.67;
      const frame = face(mass, point(left, 0.03), point(right, 0.03));
      lights(glass, frame, 0, frame.length, y, y + height, 3, hofflin ? bronze : slate, j);
      frame.panel(0, frame.length, y + 1.86, y + 1.95, slate, 0.1);
      band(left - 0.13, right + 0.13, y - 0.17, y, depth + 0.14, lintel);
      band(left - 0.06, right + 0.06, y + height, y + height + 0.15, depth + 0.08, precast);
      if (!hofflin) for (let k = 0; k <= 3; k++) {
        const x = left + frame.length * k / 3;
        band(x - 0.091, x + 0.091, y, y + height, depth, cornice);
      }
    }
    if (!hofflin) {
      band(l + 0.6, r - 0.6, sill + 3.49, sill + 3.94, 0.12, precast);
      band(l + 0.6, r - 0.6, sill + 7.16, top - 0.31, 0.12, precast);
    }
  }
  band(0, w, sill - 0.08, sill + 0.13, 0.24, hofflin ? masonry[2] : lintel, -0.18);
  band(0, w, top - 0.31, top, 0.32, cornice, -0.22);
  band(0, w, top, top + 0.45, 0.12, tone, -0.46);
  band(-0.14, w + 0.14, top + 0.45, top + 0.63, 0.39, hofflin ? slate : lintel, -0.52);

  for (const side of [1, 2, 3]) {
    const k = (i + side) % ring.length;
    const wall = face(mass, ring[k], ring[(k + 1) % ring.length]);
    const { length, point, band, panel } = wall;
    const rear = side === 2, north = side === 1;
    const a = north ? 1.15 : 0, b = side === 3 ? length - 1.15 : length;
    brickFace(brick, point(a), point(b), top, tone);
    // The upper brick shell returns across the full shop recess.
    if (!rear) {
      const left = north ? 0 : b;
      brickFace(brick, point(left), point(left + 1.15), top, tone, sill, { scale: 1 });
    }
    band(a, b, 0, 0.54, 0.09, masonry[2]);
    band(0, length, top, top + 0.36, 0.03, tone, -0.39);
    band(0, length, top + 0.36, top + 0.49, 0.14, cornice, -0.46);
    if (hofflin && north) {
      // Former party wall facing the open court. A remnant of grey
      // render covers part of the red brick beneath the chimney.
      band(1.17, 16.32, 0.54, 9.31, 0.086, cornice);
      brickFace(formwork, point(1.17, 0.086), point(16.32, 0.086), 9.31, cornice, 0.54, { scale: 1.3 });
      band(14.2, 15.06, top, top + 1.1, -0.19, masonry[0], -1.19);
      band(14.08, 15.18, top + 1.1, top + 1.24, -0.07, precast, -1.31);
      continue;
    }
    // The secondary elevations face parking and Webster. Keep the
    // masonry above the service doors and pair the residential windows.
    const count = Math.round((b - a) / 5.1), step = (b - a) / count;
    for (let j = 0; j < count; j++) {
      const x = a + (j + 0.5) * step;
      for (const y of [sill + 0.78, sill + 4.36]) {
        lights(glass, wall, x - 1.25, x + 1.25, y, y + 2.46, 2, slate, j);
        panel(x - 1.25, x + 1.25, y + 1.47, y + 1.55, slate, 0.092);
        band(x - 1.34, x + 1.34, y - 0.13, y, 0.19, precast);
      }
      if (rear || j === (north ? count - 1 : 0)) {
        panel(x - 1.53, x + 1.53, 0.03, 3.37, recess, 0.06);
        panel(x - 1.39, x + 1.39, 0.04, 3.23, slate, 0.083, silver);
        band(x - 1.67, x + 1.67, 3.36, 3.54, 0.51, cornice);
      } else lights(glass, wall, x - 1.13, x + 1.13, 1.83, 3.54, 3, bronze, j);
    }
  }

  // Flat roofs behind the parapets. The stair heads face the alley
  // with a lower, offset bank of screened air handlers on each deck.
  const end = hofflin ? w : w * 0.66;
  band(end - 4.46, end - 0.14, top, top + 2.42, -1.24, tone, -6.22);
  brickFace(brick, point(end - 4.46, -1.24), point(end - 0.14, -1.24), top + 2.42, tone, top);
  band(end - 4.62, end, top + 2.42, top + 2.59, -1.08, roofs[1], -6.38);
  for (const d of [-11, -20.4]) {
    band(w * 0.26, w * 0.68, top, top + 0.23, d, slate, d - 4.1);
    for (let j = 0; j < (hofflin ? 2 : 4); j++) {
      const l = w * 0.26 + j * 2.52;
      band(l + 0.12, l + 2.25, top + 0.23, top + 1.32, d - 0.26, silver, d - 3.81);
      band(l + 0.29, l + 2.08, top + 1.32, top + 1.4, d - 0.76, roofs[1], d - 3.3);
    }
  }
}
