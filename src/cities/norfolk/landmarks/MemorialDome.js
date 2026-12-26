import { FRONTAGE, TONES } from '../materials.js';
import { around } from './StreetFront.js';

const { lintel, silver, cornice, roofs, paint, slate } = FRONTAGE;
const [stone, granite, stucco] = TONES.commercial;

export function circle([x, z], radius, count) {
  return Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * i / count;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

// A folded flag seen from either street. Both faces follow the same
// creases, with the hoist held against the pole.
function flag(mass, [x, z], top) {
  const fold = t => [x + 0.72 * t + 0.12 * Math.sin(3 * t), z + 0.32 * t - 0.22 * Math.sin(3 * t)];
  const width = 3.5, stripe = 1.84 / 13;
  for (let i = 0; i < 15; i++) {
    const a = fold(i * width / 15), b = fold((i + 1) * width / 15);
    const cloth = (y, h, color) => {
      mass.panel(a, b, y, h, color, 0);
      mass.panel(b, a, y, h, color, 0);
    };
    for (let j = i < 6 ? 7 : 0; j < 13; j++) {
      cloth(top - (j + 1) * stripe, top - j * stripe, j % 2 ? lintel : paint[3]);
    }
    if (i >= 6) continue;
    cloth(top - 7 * stripe, top, slate);
    for (let j = 0; j < 9; j++) {
      if (i === 5 && j % 2) continue;
      const t = (i + (j % 2 ? 1 : 0.5)) * width / 15;
      const p = fold(t - 0.031), q = fold(t + 0.031);
      const y = top - (j + 1) * 0.099;
      mass.panel(p, q, y - 0.025, y + 0.025, lintel, 0.016);
      mass.panel(q, p, y - 0.025, y + 0.025, lintel, 0.016);
    }
  }
}

// The register's oblique views show a deep colonnade, with paired
// shutter leaves below blind panels. Separate the shafts from the
// screens so that the sun can reach between them.
export function cupola(mass, centre, eaves) {
  const drum = (radius, base, top, tone, sides = 16) => mass.block(circle(centre, radius, sides), {
    base, top, tone, roof: tone, soffit: true, edges: false,
  });
  drum(4.92, eaves, 16.6, stone);
  drum(5.06, 16.6, 16.85, granite);
  drum(5.13, 16.85, 17.02, lintel);
  drum(4.87, 17.02, 17.23, stone);
  const lantern = circle(centre, 4.13, 16);
  mass.block(lantern, { base: 17.23, top: 21.59, tone: granite, edges: false });
  around(mass, lantern, ({ length: w, band, panel }) => {
    panel(0.08, w - 0.08, 17.44, 20.24, roofs[1], 0.025);
    for (let j = 0; j < 18; j++) {
      const y = 17.48 + j * 0.15;
      panel(0.1, w - 0.1, y, y + 0.13, granite, 0.052, silver);
    }
    band(w / 2 - 0.04, w / 2 + 0.04, 17.4, 20.26, 0.11, lintel);
    for (const y of [17.36, 18.78, 20.18]) band(0, w, y, y + 0.105, 0.13, lintel);
    panel(0.13, w - 0.13, 20.47, 21.31, cornice, 0.033);
    panel(0.19, w - 0.19, 20.5, 21.23, stone, 0.049);
  });
  for (const p of circle(centre, 4.64, 16)) {
    const rim = r => circle(p, r, 10);
    mass.block(rim(0.33), { base: 17.18, top: 17.39, tone: lintel, edges: false });
    mass.loft(rim(0.265), rim(0.223), 17.39, 21.32, stucco);
    mass.loft(rim(0.24), rim(0.34), 21.32, 21.48, granite, { soffit: true });
    mass.block(rim(0.35), { base: 21.48, top: 21.59, tone: lintel, edges: false });
  }
  drum(4.99, 21.59, 21.88, stone);
  drum(5.09, 21.88, 22.01, cornice);
  drum(5.19, 22.01, 22.17, lintel);
  drum(4.91, 22.17, 22.77, granite);
  around(mass, circle(centre, 4.91, 16), ({ length, panel }) => {
    panel(0.13, length - 0.13, 22.23, 22.7, cornice, 0.026);
    panel(0.18, length - 0.18, 22.26, 22.64, stucco, 0.043);
  });
  drum(5, 22.77, 22.89, lintel);
  drum(4.78, 22.89, 23.04, silver, 48);

  // The seams and their shell use identical latitudes and meet at
  // the round cap. Ease each raised seam into a wider foot at the skirt.
  const radius = a => 4.72 * Math.cos(a);
  const y = a => 23.04 + 4.48 * Math.sin(a);
  const rim = a => circle(centre, radius(a), 48);
  const crown = Math.acos(1 / 4.72);
  const course = (section, tone) => {
    for (let i = 0; i < 10; i++) {
      const a = i * crown / 10, b = (i + 1) * crown / 10;
      mass.loft(section(a), section(b), y(a), y(b), tone, { cap: i === 9 });
    }
  };
  course(rim, stucco);
  for (let i = 0; i < 16; i++) {
    const u = Math.cos(i * Math.PI / 8), v = Math.sin(i * Math.PI / 8);
    const at = (r, d) => [centre[0] + u * r - v * d, centre[1] + v * r + u * d];
    course(a => {
      const r = radius(a), half = 0.032 + 0.043 * Math.cos(a);
      return [at(r + 0.09, -half), at(r + 0.09, half), at(r - 0.04, half), at(r - 0.04, -half)];
    }, silver);
  }
  const cap = y(crown);
  drum(1.11, cap, cap + 0.12, granite);
  drum(0.99, cap + 0.12, cap + 0.56, stucco);
  drum(1.13, cap + 0.56, cap + 0.7, lintel);
  mass.loft(circle(centre, 1.12, 16), circle(centre, 0.18, 16), cap + 0.7, cap + 0.88, silver, { cap: true });
  drum(0.062, cap + 0.88, cap + 6.86, lintel, 8);
  drum(0.106, cap + 6.86, cap + 7.02, cornice, 8);
  flag(mass, centre, cap + 6.65);
}
