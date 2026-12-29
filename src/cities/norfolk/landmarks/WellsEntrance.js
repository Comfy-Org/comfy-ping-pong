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

// Each pair sits behind a divided transom. Keep the pulls on the
// meeting stiles and the kick plates below the first row of glass.
function theatreDoors(glass, { band, panel, point, length: w }) {
  const x = w / 2;
  panel(0, w, 0.03, 3.31, t.bronze, 0.036);
  band(0, w, 0.03, 0.096, 0.18, t.silver);
  band(0, w, 2.5, 2.66, 0.152, t.masonry[2]);
  band(0, w, 2.64, 2.69, 0.174, t.shop);
  for (const s of [-1, 1]) {
    const u = x + s * 0.466, pull = x + s * 0.098;
    panel(u - 0.446, u + 0.446, 0.096, 2.47, t.masonry[2], 0.067);
    panel(u - 0.391, u + 0.391, 0.14, 0.32, t.bronze, 0.083, t.shop);
    glass.panel(point(u - 0.33), point(u + 0.33), 0.44, 2.29, t.recess, 0.084, t.windows[2]);
    panel(u - 0.021, u + 0.021, 0.44, 2.29, t.bronze, 0.106);
    for (let k = 1; k <= 4; k++) {
      const y = 0.42 + k * 0.37;
      panel(u - 0.33, u + 0.33, y, y + 0.035, t.bronze, 0.108);
    }
    for (const y of [0.89, 1.48]) band(pull - 0.033, pull + 0.033, y, y + 0.045, 0.18, t.bronze);
    band(pull - 0.022, pull + 0.022, 0.86, 1.55, 0.196, t.shop, 0.151);
    glass.panel(point(u - 0.439), point(u + 0.439), 2.69, 3.25, t.windows[0], 0.059, t.sky);
    panel(u - 0.023, u + 0.023, 2.69, 3.25, t.bronze, 0.086);
  }
}

// Return the transom around the splayed jambs. The recessed cases
// have blank opal faces and a narrow bronze surround.
function doorReturn(glass, { length: w, band, panel, point }) {
  const x = w / 2;
  panel(0, w, 0.03, 3.31, t.bronze, 0.024);
  band(0, w, 0.03, 0.28, 0.079, t.slate);
  band(0, w, 2.5, 2.66, 0.095, t.masonry[2]);
  band(0, w, 2.64, 2.69, 0.116, t.shop);
  glass.panel(point(0.061), point(w - 0.061), 2.69, 3.25, t.windows[0], 0.051, t.sky);
  panel(x - 0.022, x + 0.022, 2.69, 3.25, t.bronze, 0.071);
  band(0.126, w - 0.126, 0.61, 2.25, 0.092, t.slate);
  panel(0.19, w - 0.19, 0.69, 2.16, t.cornice, 0.103, t.lintel);
  for (const y of [0.6, 2.23]) band(0.104, w - 0.104, y, y + 0.055, 0.141, t.shop);
}

// The same cuts set the wall, angled cases and stone landing. Stop
// the new paving at the original Tazewell brick walk.
export function theatreEntrance(mass, glass, f, left) {
  const { point, band, length } = f;
  const pitch = (length - left) / 3, cuts = [];
  for (let i = 0; i <= 3; i++) {
    const pier = left + i * pitch;
    band(pier - 0.19, pier + 0.19, 0.35, 3.12, 0.288, t.lintel);
    band(pier - 0.19, pier + 0.19, 0, 0.35, 0.32, t.stone, -0.08);
    band(pier - 0.236, pier + 0.236, 3.12, 3.31, 0.39, t.precast, -0.14);
  }
  for (let i = 0; i < 3; i++) {
    const pier = left + i * pitch, x = pier + pitch / 2;
    const a = point(pier + 0.19), b = point(x - 1.04, -0.96);
    const c = point(x + 1.04, -0.96), d = point(pier + pitch - 0.19);
    cuts.push(a, b, c, d);
    mass.block([a, d, c, b], { top: 0.034, tone: t.precast, edges: false });
    band(x - 0.936, x + 0.936, 0.034, 0.042, -0.09, t.slate, -0.73);
    doorReturn(glass, face(mass, a, b));
    theatreDoors(glass, face(mass, b, c));
    doorReturn(glass, face(mass, c, d));
    band(x - 0.42, x + 0.42, 3.243, 3.31, -0.31, t.bronze, -0.57);
    band(x - 0.37, x + 0.37, 3.226, 3.243, -0.35, t.lintel, -0.53);
  }
  return cuts;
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
