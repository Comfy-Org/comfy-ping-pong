import { STREET } from './Podium.js';
import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights, sash } from './StreetFront.js';

const { masonry, lintel, precast, cornice, slate, roofs, bronze, recess } = FRONTAGE;

// The fanlight is set back between the stone piers. Follow the curve
// with the underside of the lintel, leaving the glass visible behind it.
function portal(mass, glass, wall, x) {
  const { band, panel, rect } = wall;
  const radius = 2.24, spring = 3.86;
  lights(glass, wall, x - radius, x + radius, 0.1, spring, 6, bronze);
  panel(x - radius, x + radius, 2.91, 3.08, lintel, 0.12);
  panel(x - radius, x + radius, spring, spring + radius, recess, 0.11, FRONTAGE.sky);
  for (const s of [-1, 1]) {
    const t = x + s * 2.69;
    band(t - 0.45, t + 0.45, 0, 6.44, 0.49, precast);
    band(t - 0.36, t + 0.36, 0.51, 6.09, 0.63, lintel, 0.45);
    for (const y of [0, 6.04]) band(t - 0.53, t + 0.53, y, y + 0.51, 0.74, cornice);
    const section = a => {
      const edge = x + s * radius * Math.cos(a), end = x + s * (radius + 0.08);
      return rect(Math.min(edge, end), Math.max(edge, end), 0.44, 0.1);
    };
    const rise = a => spring + radius * Math.sin(a);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      mass.loft(section(a), section(b), rise(a), rise(b), precast);
    }
    for (let i = 1; i <= 4; i++) {
      const angle = i * Math.PI / 10, end = x + s * radius * Math.cos(angle);
      const bar = u => rect(u - 0.03, u + 0.03, 0.21, 0.16);
      mass.loft(bar(x), bar(end), spring, rise(angle), bronze);
    }
  }
  band(x - 0.035, x + 0.035, spring, spring + radius, 0.21, bronze);
  band(x - radius, x + radius, spring - 0.19, spring, 0.61, lintel);
  band(x - 3.27, x + 3.27, spring + radius, 6.85, 0.55, precast);
  band(x - 3.52, x + 3.52, 6.85, 7.11, 0.82, lintel);
  mass.loft(rect(x - 3.42, x + 3.42, 0.56, 0), rect(x - 0.04, x + 0.04, 0.56, 0),
    7.11, 8.78, precast, { cap: true });
  for (const s of [-1, 1]) {
    const rake = u => rect(u - 0.19, u + 0.19, 0.85, -0.1);
    mass.loft(rake(x + s * 3.52), rake(x), 7.02, 8.94, lintel, { cap: true, soffit: true });
  }
}

// Only the northern part of the old department store is inside the
// walkable square. Cut both long walls on the same plane and retain
// the original street axis for the centred entrance and paired sashes.
export function martin(mass, bricks, glass, { ring }, shadows) {
  const cut = (a, b) => {
    const z = WALK.maxZ - 0.1;
    return [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z];
  };
  const plan = [ring[0], cut(ring[0], ring[1]), cut(ring[3], ring[2]), ring[3]];
  const top = 24.56;
  mass.block(plan, { top, tone: masonry[3], roof: roofs[0] });
  for (const i of [0, 2, 3]) {
    const wall = face(mass, plan[i], plan[(i + 1) % plan.length]);
    const { length: w, band, point, panel } = wall;
    const street = i === 2, court = i === 3;
    const [x0, z0] = point(0), [x1, z1] = point(w);
    const [cx, cz] = point(w / 2 + (street ? 1.25 : court ? 0 : -1.25));
    shadows.pad(cx, STREET, cz, court ? w : w - 2.5, 0.16, Math.atan2(z0 - z1, x1 - x0), 2.4);
    brickFace(bricks, point(0), point(w), top, masonry[3], 4.78);
    band(0, w, 0, 4.82, 0.05, precast);
    band(0, w, 4.82, 5.19, 0.29, cornice);
    band(0, w, 8.91, 9.14, 0.27, lintel);
    band(0, w, top - 0.66, top, 0.36, precast, -0.24);
    band(0, w, top, top + 0.31, 0.61, lintel, -0.82);
    band(0, w, top + 0.31, top + 0.43, 0.66, slate, -0.85);
    const centre = w - Math.hypot(ring[3][0] - ring[2][0], ring[3][1] - ring[2][1]) / 2;
    const count = street ? 3 : court ? 6 : 4;
    for (let j = 0; j < count; j++) {
      const x = street ? centre + j * 5.38 : (j + 0.5) * w / count;
      const entrance = street && !j;
      if (!entrance) {
        const width = street ? 4.09 : court ? 4.46 : 3.42;
        const opening = face(mass, point(x - width / 2, 0.061), point(x + width / 2, 0.061));
        lights(glass, opening, 0, width, 0.31, 4.64, 4, bronze, j);
        for (const side of [-1, 1]) {
          const t = x + side * (width / 2 + 0.12);
          band(t - 0.12, t + 0.12, 0, 4.82, 0.26, lintel);
        }
        panel(x - width / 2, x + width / 2, 3.22, 3.39, precast, 0.17);
        band(x - width / 2, x + width / 2, 0, 0.33, 0.13, cornice);
      }
      // The middle bay is tied together by a pale limestone surround.
      if (entrance) band(x - 1.82, x + 1.82, 8.94, 23.99, 0.17, lintel);
      for (let k = entrance ? 1 : 0; k < 5; k++) {
        const y = 5.79 + k * 3.66;
        for (const d of [-0.82, 0.82]) {
          const depth = entrance ? 0.17 : 0;
          sash(glass, wall, x + d, 1.29, y, y + 2.43, 2 * j + k, depth);
          if (street || (court && j < 2)) {
            band(x + d - 0.77, x + d + 0.77, y + 2.43, y + 2.61, depth + 0.18, lintel);
            band(x + d - 0.13, x + d + 0.13, y + 2.36, y + 2.77, depth + 0.24, precast);
          }
        }
        band(x - 1.63, x + 1.63, y - 0.15, y, entrance ? 0.42 : 0.19, lintel);
      }
    }
    if (street) {
      portal(mass, glass, wall, centre);
      const [x, z] = point(centre, 0.38);
      shadows.pad(x, STREET, z, 0.78, 6.42, 0, 0.62);
    }
  }
}
