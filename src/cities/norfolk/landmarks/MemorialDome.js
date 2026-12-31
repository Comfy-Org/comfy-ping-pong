import { Color } from 'three';
import { FRONTAGE, TONES } from '../materials.js';
import { around } from './StreetFront.js';

const { lintel, silver, cornice, roofs, paint, slate } = FRONTAGE;
const [stone, granite, stucco] = TONES.commercial;

export function circle([x, z], radius, count, phase = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = phase + 2 * Math.PI * i / count;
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
export function cupola(mass, centre, eaves, phase = 0) {
  // Centre a column over the pediment. Each rib, column head and
  // shutter jamb follows the same radial line on the sixteen faces.
  const ring = (r, n = 16) => circle(centre, r, n, phase);
  const drum = (radius, base, top, tone, sides = 16) => mass.block(ring(radius, sides), {
    base, top, tone, roof: tone, soffit: true, edges: false,
  });
  drum(4.92, eaves, 16.6, stone);
  drum(5.06, 16.6, 16.85, granite);
  drum(5.13, 16.85, 17.02, lintel);
  drum(4.87, 17.02, 17.23, stone);
  const lantern = ring(4.13);
  mass.block(lantern, { base: 17.23, top: 21.59, tone: granite, edges: false });
  around(mass, lantern, ({ length: w, band, panel, point }) => {
    // Recess the blades between the stiles. A two-point section gives
    // each sloping louvre an underside visible from the steps.
    panel(0.08, w - 0.08, 17.44, 20.24, roofs[1], 0.025);
    const cut = d => [point(0.1, d), point(w - 0.1, d)];
    const lip = cut(0.107), back = cut(0.046);
    for (let j = 0; j < 24; j++) {
      const y = 17.455 + j * 0.114;
      mass.loft(lip, back, y, y + 0.108, granite);
    }
    for (const x of [0.08, w / 2, w - 0.08]) band(x - 0.041, x + 0.041, 17.4, 20.26, 0.147, lintel);
    for (const y of [17.36, 18.78, 20.18]) band(0, w, y, y + 0.105, 0.161, lintel);
    band(0, w, 20.285, 20.39, 0.191, stone);
    panel(0.13, w - 0.13, 20.47, 21.31, roofs[1], 0.033);
    band(0.18, w - 0.18, 20.5, 21.25, 0.091, stone);
    band(0, w, 21.34, 21.46, 0.168, lintel);
  });
  for (const [i, p] of ring(4.64).entries()) {
    const rim = r => circle(p, r, 16);
    const square = r => circle(p, r * Math.SQRT2, 4, phase + i * Math.PI / 8 + Math.PI / 4);
    mass.block(rim(0.33), { base: 17.18, top: 17.39, tone: lintel, edges: false });
    mass.loft(rim(0.314), rim(0.265), 17.39, 17.49, granite);
    mass.loft(rim(0.265), rim(0.223), 17.49, 21.22, stucco);
    mass.block(rim(0.254), { base: 21.22, top: 21.32, tone: stone, soffit: true, edges: false });
    mass.loft(rim(0.254), rim(0.29), 21.32, 21.39, granite, { soffit: true });
    mass.loft(rim(0.29), rim(0.325), 21.39, 21.46, lintel);
    mass.loft(square(0.335), square(0.36), 21.46, 21.51, stone, { soffit: true });
    mass.block(square(0.36), { base: 21.51, top: 21.59, tone: lintel, edges: false });
  }
  // A deep shadow line separates the column heads from the attic.
  drum(4.99, 21.59, 21.77, stone);
  drum(5.03, 21.77, 21.84, lintel);
  drum(4.96, 21.84, 21.98, roofs[1]);
  mass.loft(ring(5.03), ring(5.16), 21.98, 22.07, granite, { soffit: true });
  drum(5.23, 22.07, 22.17, lintel);
  drum(4.91, 22.17, 22.77, granite);
  around(mass, ring(4.91), ({ length, panel }) => {
    panel(0.13, length - 0.13, 22.23, 22.7, roofs[1], 0.026);
    panel(0.18, length - 0.18, 22.26, 22.65, stucco, 0.043);
  });
  // The flashing is polygonal below the round skirt. Keep the
  // rolled lip proud of the dark drip line on each of the flats.
  drum(5, 22.77, 22.86, lintel);
  drum(4.91, 22.86, 22.96, roofs[1]);
  drum(4.98, 22.96, 23.04, silver);
  mass.loft(ring(4.89), ring(4.82), 23.04, 23.24, stone, { cap: true });

  // The seams and their shell use identical latitudes and meet at
  // the round cap. Ease each raised seam into a wider foot at the skirt.
  const radius = a => 4.72 * Math.cos(a);
  const y = a => 23.04 + 4.48 * Math.sin(a);
  const rim = a => ring(radius(a), 64);
  const crown = Math.acos(1 / 4.72);
  const course = (section, tone) => {
    for (let i = 0; i < 10; i++) {
      const a = i * crown / 10, b = (i + 1) * crown / 10;
      mass.loft(section(a), section(b), y(a), y(b), tone, { cap: i === 9 });
    }
  };
  // Warm white sheets with silver laps. Keep each lap on the shell's
  // facets and run the standing seams over them up to the collar.
  const enamel = new Color(FRONTAGE.exchangeStone).lerp(new Color(lintel), 0.59);
  course(rim, enamel);
  for (let j = 1; j < 10; j += 2) {
    const a = j * crown / 10, b = (j + 1) * crown / 10;
    const joint = t => ring(radius(a) + 0.009 + t * (radius(b) - radius(a)), 64);
    mass.loft(joint(0), joint(0.045), y(a), y(a) + 0.045 * (y(b) - y(a)), silver);
  }
  for (let i = 0; i < 16; i++) {
    const angle = phase + i * Math.PI / 8;
    const u = Math.cos(angle), v = Math.sin(angle);
    const at = (r, d) => [centre[0] + u * r - v * d, centre[1] + v * r + u * d];
    course(a => {
      const r = radius(a), half = 0.027 + 0.047 * Math.cos(a);
      return [at(r + 0.104, -half * 0.48), at(r + 0.104, half * 0.48),
        at(r - 0.018, half), at(r - 0.018, -half)];
    }, stone);
  }
  const cap = y(crown);
  drum(1.11, cap, cap + 0.12, granite, 32);
  drum(0.99, cap + 0.12, cap + 0.48, stucco, 32);
  drum(1.04, cap + 0.48, cap + 0.56, roofs[1], 32);
  drum(1.13, cap + 0.56, cap + 0.7, lintel, 32);
  mass.loft(ring(1.12, 32), ring(0.18, 32), cap + 0.7, cap + 0.88, silver, { cap: true });
  drum(0.062, cap + 0.88, cap + 6.86, lintel, 8);
  drum(0.106, cap + 6.86, cap + 7.02, cornice, 8);
  flag(mass, centre, cap + 6.65);
}
