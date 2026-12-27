import { FRONTAGE as t } from '../materials.js';
import { bar, roundel } from './NorthTrim.js';
import { face } from './StreetFront.js';

// The transom bows over the marquee. Follow the curve with the
// panelled lower lights, crossed upper grilles and fluted uprights.
export function bronzeScreen(mass, f, centre) {
  const { band, panel, rect } = f;
  const spring = 6.02, radius = 4.22;
  const height = u => spring + 0.59 * (1 - (u / radius) ** 2);
  const bays = 12, pitch = 2 * radius / bays;
  panel(centre - radius, centre + radius, 3.83, spring, t.recess, 0.074);
  // Horizontal cuts keep the curved border continuous even where
  // the slope flattens out above the central pair of panels.
  for (const [extra, out, tone] of [[0.136, 0.085, t.masonry[1]], [0, 0.112, t.recess]]) {
    const cut = r => rect(centre - r, centre + r, out, 0.024);
    for (let j = 0; j < bays; j++) {
      const a = radius * (1 - j / bays), b = Math.max(0.002, a - radius / bays);
      mass.loft(cut(a), cut(b), height(a) + extra, height(b) + extra, tone);
    }
  }
  const bow = u => f.point(centre + u, 0.117 + 0.61 * (1 - (u / radius) ** 2));
  for (let i = 0; i < bays; i++) {
    const a = -radius + i * pitch, b = a + pitch;
    const bay = face(mass, bow(a), bow(b)), w = bay.length;
    const lo = Math.min(height(a), height(b));
    bay.band(0, w, 3.83, lo, 0, t.recess, -0.68);
    bay.panel(0.04, w - 0.04, 3.94, 5.48, t.windows[2], 0.016, t.silver);
    for (const y of [4.02, 4.76]) {
      bay.panel(0.078, w - 0.078, y, y + 0.652, t.recess, 0.03, t.windows[0]);
    }
    bay.band(0, w, 5.43, 5.55, 0.096, t.bronze);
    bar(mass, bay, 0, height(a), w, height(b), 0.082, 0.087, t.slate);
    const x = w / 2;
    for (const s of [-1, 1]) {
      bar(mass, bay, x + s * 0.3, 5.57, x - s * 0.3, lo - 0.044, 0.039, 0.07, t.roofs[1]);
    }
    bay.panel(0, w, 5.772, 5.806, t.roofs[1], 0.078);
    bay.band(-0.035, 0.035, 3.85, height(a), 0.082, t.bronze);
    if (i === 4 || i === 8) {
      bay.band(-0.126, 0.126, 3.86, height(a), 0.134, t.slate);
      for (const u of [-0.072, 0, 0.072]) {
        bay.panel(u - 0.019, u + 0.019, 4.04, height(a) - 0.12, t.roofs[1], 0.144);
      }
      bay.band(-0.157, 0.157, 5.39, 5.55, 0.172, t.precast);
    }
  }
  for (const s of [-1, 1]) {
    const x = centre + s * radius;
    band(x - 0.08, x + 0.08, 3.84, spring, 0.235, t.masonry[1]);
    // The brickwork around the opening changes direction at the
    // jambs. Keep the raised tile bosses proud of the diagonal bond.
    const pier = centre + s * 4.72;
    for (let j = 0; j < 10; j++) {
      const y = 3.94 + j * 0.263;
      bar(mass, f, pier - 0.363, y, pier, y + 0.228, 0.022, 0.066, t.stone);
      bar(mass, f, pier + 0.363, y, pier, y + 0.228, 0.022, 0.066, t.stone);
    }
    for (const [dx, y] of [[4.77, 4.55], [4.77, 5.72], [4.37, 6.53], [1.43, 7.12]]) {
      const u = centre + s * dx;
      const tile = r => rect(u - r, u + r, 0.219, 0.032);
      mass.loft(tile(0.002), tile(0.317), y - 0.317, y, t.precast);
      mass.loft(tile(0.317), tile(0.002), y, y + 0.317, t.lintel);
      roundel(mass, f, u, y, 0.116, 0.247, t.stone, 8);
    }
  }
  // Drop a dark swag from the two inner tiles to the cartouche.
  for (const s of [-1, 1]) {
    const at = i => centre + s * (0.52 + i * 0.15);
    const dip = i => 7.13 - 0.17 * Math.sin(i * Math.PI / 6);
    for (let i = 0; i < 6; i++) {
      bar(mass, f, at(i), dip(i), at(i + 1), dip(i + 1), 0.071, 0.281, t.slate);
      roundel(mass, f, at(i), dip(i) - 0.055, 0.074, 0.301, t.cornice, 6);
    }
  }
  // A blank inset with a scalloped stone surround replaces the crest.
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    roundel(mass, f, centre + 0.54 * Math.cos(a), 7.18 + 0.56 * Math.sin(a), 0.164, 0.284, t.lintel, 8);
  }
  roundel(mass, f, centre, 7.18, 0.53, 0.326, t.precast);
  roundel(mass, f, centre, 7.18, 0.414, 0.366, t.masonry[0]);
}

// Narrow timber lights in each of the three double doors. Keep
// the centre stile and brass pulls clear of the glazing bars.
export function theatreDoors({ band, panel }, x) {
  for (const s of [-1, 1]) {
    const u = x + s * 0.466;
    panel(u - 0.405, u + 0.405, 0.18, 2.38, t.masonry[2], 0.125);
    panel(u - 0.33, u + 0.33, 0.44, 2.29, t.recess, 0.144, t.windows[2]);
    panel(u - 0.021, u + 0.021, 0.44, 2.29, t.bronze, 0.161);
    for (let k = 1; k <= 4; k++) {
      const y = 0.42 + k * 0.37;
      panel(u - 0.33, u + 0.33, y, y + 0.035, t.bronze, 0.166);
    }
    const a = x + s * 1.193;
    band(a - 0.173, a + 0.173, 0.03, 3.28, 0.169, t.bronze);
    panel(a - 0.116, a + 0.116, 0.35, 2.77, t.tires, 0.185);
  }
  band(x - 1.39, x + 1.39, 2.52, 2.69, 0.21, t.masonry[2]);
}

// Globe standards rise behind the iron loggia rail.
export function loggiaLamp(mass, { band, point }, x) {
  band(x - 0.071, x + 0.071, 8.1, 9.62, 0.38, t.tires, 0.24);
  for (const h of [8.89, 9.42, 9.55]) band(x - 0.101, x + 0.101, h, h + 0.064, 0.411, t.slate, 0.21);
  const globe = r => Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5;
    return point(x + r * Math.cos(a), 0.31 - r * Math.sin(a));
  });
  const cuts = [[9.59, 0.085], [9.67, 0.191], [9.8, 0.227], [9.93, 0.191], [10.02, 0.058]];
  for (let i = 1; i < cuts.length; i++) {
    const [y, a] = cuts[i - 1], [h, b] = cuts[i];
    mass.loft(globe(a), globe(b), y, h, t.lintel, { cap: i === cuts.length - 1 });
  }
}
