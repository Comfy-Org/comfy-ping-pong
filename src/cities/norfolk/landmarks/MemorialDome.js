import { Color } from 'three';
import { FRONTAGE, TONES } from '../materials.js';
import { around } from './StreetFront.js';

const { lintel, silver, cornice, roofs, paint, slate } = FRONTAGE;
const [stone, granite] = TONES.commercial;

export function circle([x, z], radius, count, phase = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = phase + 2 * Math.PI * i / count;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

// Smooth a turned surface without smoothing across its mouldings.
// Each section gives the radius, height and slope dr/dy. Neighbouring
// courses share their edge normals even where the finish changes.
export function turned(mass, centre, count, phase, sections, finish) {
  const radial = circle([0, 0], 1, count, phase);
  const courses = sections.map(([r, y, slope]) => {
    const k = 1 / Math.hypot(1, slope);
    return radial.map(([u, v]) => [centre[0] + r * u, y, centre[1] + r * v, u * k, -slope * k, v * k]);
  });
  for (let i = 1; i < courses.length; i++) {
    const lower = courses[i - 1], upper = courses[i], tone = finish(i);
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      for (const v of [lower[j], upper[k], lower[k], lower[j], upper[j], upper[k]]) mass._corner(...v, tone);
    }
  }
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

// Keep the mouldings sharp against the taper. The shaft swells
// slightly below mid-height, like the larger portico columns.
function lanternColumn(mass, p, angle, enamel, shade) {
  const square = r => circle(p, r * Math.SQRT2, 4, angle + Math.PI / 4);
  const ring = r => circle(p, r, 16, angle);
  const profile = (sections, tone) => turned(mass, p, 16, angle, sections, () => tone);
  const base = ring(0.345);
  mass.loft(base, base, 17.22, 17.31, stone, { cap: true });
  profile([[0.326, 17.31, 0.9], [0.342, 17.35, 0], [0.318, 17.4, -1]], enamel);
  mass.loft(ring(0.318), ring(0.299), 17.4, 17.49, granite);
  profile([[0.299, 17.49, 0], [0.294, 18.77, -0.008], [0.257, 21.22, -0.02]], enamel);

  // The thin neck band sits below the flared capital. Keep the
  // square abacus aligned to the rib above, including at the corners.
  mass.loft(ring(0.278), ring(0.278), 21.22, 21.273, shade, { cap: true, soffit: true });
  profile([[0.26, 21.273, 0], [0.26, 21.33, 0], [0.281, 21.399, 0.66],
    [0.328, 21.46, 0.9]], enamel);
  mass.loft(square(0.335), square(0.36), 21.46, 21.51, stone, { soffit: true });
  mass.block(square(0.36), { base: 21.51, top: 21.59, tone: lintel, edges: false });
}

// The register's oblique views show a deep colonnade, with narrow
// shutter leaves below blind panels. Separate the shafts from the
// screens so that the sun can reach between them.
export function cupola(mass, centre, deck, phase = 0) {
  // Centre a column over the pediment. Each rib, column head and
  // shutter jamb follows the same radial line on the sixteen faces.
  const ring = (r, n = 16) => circle(centre, r, n, phase);
  const drum = (radius, base, top, tone, sides = 16) => mass.block(ring(radius, sides), {
    base, top, tone, roof: tone, soffit: true, edges: false,
  });
  // The white peristyle stands clear of a cooler, shaded cylinder.
  // Keep the louvre backs dark even when this side faces the sun.
  const enamel = new Color(FRONTAGE.exchangeStone).lerp(new Color(lintel), 0.3);
  const shade = new Color(silver).lerp(new Color(slate), 0.45);
  const shutters = shade.clone().lerp(new Color(roofs[1]), 0.38);
  // The skirt meets the apron inside the roof well.
  drum(4.92, deck, 16.55, silver);
  drum(4.99, 16.55, 16.66, shade);
  mass.loft(ring(4.99), ring(5.13), 16.66, 16.85, silver);
  drum(5.13, 16.85, 17.02, enamel);
  mass.loft(ring(5.13), ring(4.98), 17.02, 17.12, silver);
  drum(4.98, 17.12, 17.23, enamel);
  const lantern = ring(4.02);
  mass.block(lantern, { base: 17.23, top: 21.59, tone: shade, edges: false });
  around(mass, lantern, ({ length: w, band, panel, point, rect }) => {
    // Fit the two banks separately so no blade passes through the
    // meeting rail. The folded nose catches light even from above.
    const cut = d => [point(0.09, d), point(w - 0.09, d)];
    const lip = cut(0.123), back = cut(0.038);
    for (const [sill, head] of [[17.465, 18.78], [18.885, 20.18]]) {
      panel(0.08, w - 0.08, sill, head, slate, 0.018);
      const pitch = (head - sill) / 12;
      for (let j = 0; j < 12; j++) {
        const y = sill + j * pitch;
        panel(0.09, w - 0.09, y + 0.009, y + 0.029, shade, 0.123, silver);
        mass.loft(lip, back, y + 0.029, y + pitch - 0.007, shutters);
      }
    }
    for (let j = 0; j <= 3; j++) {
      const x = 0.08 + j * (w - 0.16) / 3;
      band(x - 0.035, x + 0.035, 17.4, 20.26, 0.147, enamel);
    }
    for (const y of [17.36, 18.78, 20.18]) band(0, w, y, y + 0.105, 0.161, enamel);
    const sill = d => rect(0.04, w - 0.04, d, 0);
    mass.loft(sill(0.219), sill(0.147), 17.325, 17.371, silver, { soffit: true });
    band(0, w, 20.285, 20.42, 0.191, enamel);
    // Return the frame around a recessed field under the eaves.
    for (const x of [0.06, w - 0.17]) band(x, x + 0.11, 20.42, 21.34, 0.122, silver);
    for (const y of [20.42, 21.22]) band(0.17, w - 0.17, y, y + 0.12, 0.122, silver);
    panel(0.17, w - 0.17, 20.54, 21.22, silver, 0.037, shade);
    // Splay the four inner edges from the recessed field to the frame.
    const edge = [point(0.17, 0.122), point(w - 0.17, 0.122)];
    const inset = [point(0.224, 0.037), point(w - 0.224, 0.037)];
    mass.loft(edge, inset, 20.54, 20.594, enamel);
    mass.loft(inset, edge, 21.166, 21.22, shade);
    for (const i of [0, 1]) {
      const jamb = [edge[i], inset[i]];
      mass.loft(jamb, jamb, 20.54, 21.22, silver);
    }
    band(0, w, 21.34, 21.46, 0.168, enamel);
  });
  for (const [i, p] of ring(4.61).entries()) {
    lanternColumn(mass, p, phase + i * Math.PI / 8, enamel, shade);
  }
  // Fold the metal continuously around the sixteen faces.
  // The deep projecting cornice casts a shadow across the column
  // heads. The two narrower steps above it rake back to the skirt.
  drum(4.99, 21.59, 21.76, enamel);
  drum(5.06, 21.76, 21.83, silver);
  drum(4.96, 21.83, 21.96, shade);
  mass.loft(ring(4.96), ring(5.19), 21.96, 22.11, silver);
  drum(5.27, 22.11, 22.22, enamel);
  mass.loft(ring(5.27), ring(5.03), 22.22, 22.32, silver);
  // One long raised panel per facet, with a shadow line behind the
  // folded ends. Keep the corners clear for the feet of the ribs.
  drum(4.95, 22.32, 22.43, shade);
  drum(5.09, 22.43, 22.52, enamel);
  mass.loft(ring(5.09), ring(4.92), 22.52, 22.59, silver);
  drum(4.92, 22.59, 22.99, silver);
  around(mass, ring(4.92), ({ length: w, rect }) => {
    const fold = (inset, projection) => rect(inset, w - inset, projection, -0.01);
    const field = fold(0.23, 0.108), edge = fold(0.17, 0.044);
    mass.loft(edge, field, 22.61, 22.67, silver, { soffit: true });
    mass.loft(field, field, 22.67, 22.91, enamel);
    mass.loft(field, edge, 22.91, 22.97, enamel, { cap: true });
  });
  drum(5.04, 22.99, 23.07, enamel);
  drum(4.92, 23.07, 23.13, shade);
  mass.loft(ring(4.98), ring(4.85), 23.13, 23.29, enamel, { cap: true, soffit: true });

  // The seams and their shell use identical latitudes and meet at
  // the round cap. Ease each raised seam into a wider foot at the skirt.
  const radius = a => 4.72 * Math.cos(a);
  const y = a => 23.29 + 4.37 * Math.sin(a);
  const crown = Math.acos(1 / 4.72);
  const course = (section, tone) => {
    for (let i = 0; i < 10; i++) {
      const a = i * crown / 10, b = (i + 1) * crown / 10;
      mass.loft(section(a), section(b), y(a), y(b), tone, { cap: i === 9 });
    }
  };
  // Warm white sheets with silver laps. Keep each lap on the shell's
  // facets and run the standing seams over them up to the collar.
  const shell = Array.from({ length: 11 }, (_, i) => {
    const a = i * crown / 10;
    return [radius(a), y(a), -4.72 / 4.37 * Math.tan(a)];
  });
  turned(mass, centre, 64, phase, shell, () => enamel);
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
      const foot = a === 0 ? 1 : 0;
      const r = radius(a), half = 0.027 + 0.047 * Math.cos(a) + 0.078 * foot;
      const fold = r + 0.104 + 0.016 * foot;
      return [at(fold, -half * 0.48), at(fold, half * 0.48),
        at(r - 0.018, half), at(r - 0.018, -half)];
    }, silver);
  }
  const cap = y(crown);
  // A raised neck and a rolled, overhanging lip under the staff.
  drum(1.11, cap, cap + 0.1, silver, 32);
  mass.loft(ring(1.11, 32), ring(0.94, 32), cap + 0.1, cap + 0.21, enamel);
  drum(0.94, cap + 0.21, cap + 0.62, enamel, 32);
  drum(0.99, cap + 0.62, cap + 0.71, roofs[1], 32);
  mass.loft(ring(0.99, 32), ring(1.14, 32), cap + 0.71, cap + 0.81, silver);
  drum(1.14, cap + 0.81, cap + 0.92, enamel, 32);
  mass.loft(ring(1.14, 32), ring(0.18, 32), cap + 0.92, cap + 1.08, silver, { cap: true });
  drum(0.062, cap + 1.08, cap + 6.86, lintel, 8);
  drum(0.106, cap + 6.86, cap + 7.02, cornice, 8);
  flag(mass, centre, cap + 6.65);
}
