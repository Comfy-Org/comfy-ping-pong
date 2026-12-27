import { strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE, TONES } from '../materials.js';
import { cupola } from './MemorialDome.js';
import { doorTrim, porticoColumn, stairRail } from './MemorialTrim.js';
import { STREET } from './Podium.js';
import { around, face } from './StreetFront.js';

const { cornice, lintel, precast, silver, slate, bronze, windows, recess, stationBrick, shop, roofs } = FRONTAGE;
const [stone, granite, stucco] = TONES.commercial;
const landing = 1.26, beam = 11.46, eaves = 13.46;
const end = 21.7;

// The mapped eave reaches over the avenue sidewalk. Use the same
// setback for the granite foot, the contact shadow and the walker.
function foundation(ring, point) {
  return [...ring.slice(0, 6), point(end, -3.4), point(end, -23.69)];
}

export function memorialWalls(ring) {
  const { point } = edgeFrame(ring[3], ring[4]);
  const [rear, , , ...steps] = foundation(ring, point);
  return strips([rear, point(-3.61, -11.7), point(-5.8, -11.7),
    point(-5.8, -1.14), point(0, -1.14), ...steps], { step: 0.38 });
}

// The tall lower sashes have three rows of lights in each half.
// The upper windows have two. Keep the stone surround proud of both.
function sash(glass, f, x, y, height, rows, seed) {
  const { point, band, panel } = f;
  const l = x - 0.76, r = x + 0.76, top = y + height;
  panel(l - 0.08, r + 0.08, y, top, recess, 0.024);
  glass.panel(point(l), point(r), y + 0.07, top - 0.07, windows[seed % 3], 0.047, windows[3]);
  for (const side of [-1, 1]) {
    const t = x + side * 0.85;
    band(t - 0.075, t + 0.075, y, top, 0.136, stone);
    const stop = x + side * 0.738;
    panel(stop - 0.036, stop + 0.036, y, top, lintel, 0.113);
  }
  for (const t of [x - 0.38, x, x + 0.38]) panel(t - 0.021, t + 0.021, y, top, lintel, 0.092);
  for (let i = 1; i < rows; i++) {
    const a = y + height * i / rows;
    const half = i === rows / 2 ? 0.053 : 0.023;
    panel(l, r, a - half, a + half, lintel, 0.102);
  }
  band(l - 0.24, r + 0.24, y - 0.16, y, 0.21, granite);
  band(l - 0.18, r + 0.18, y - 0.205, y - 0.16, 0.149, cornice);
  band(l - 0.16, r + 0.16, y - 0.044, y, 0.235, lintel, 0.199);
  panel(l, r, top - 0.07, top, lintel, 0.113);
  band(l - 0.18, r + 0.18, top, top + 0.13, 0.17, lintel);
}

// Recess the double doors behind the two middle columns. The return
// walls and threshold are part of the cut in the hall, above the steps.
function portal(glass, f, x) {
  const { band, panel, point } = f;
  doorTrim(f, x, false);
  const l = x - 1.26, r = x + 1.26;
  band(l, r, 6.06, beam, 0, stucco, -0.47);
  band(l, r, landing, landing + 0.06, 0.15, stone, -0.47);
  panel(l, r, landing + 0.06, 6.06, bronze, -0.44);
  for (const side of [-1, 1]) {
    const t = x + side * 0.54;
    panel(t - 0.51, t + 0.51, 1.36, 4.76, stationBrick, -0.39);
    panel(t - 0.38, t + 0.38, 1.51, 2.24, bronze, -0.34);
    glass.panel(point(t - 0.38), point(t + 0.38), 2.39, 4.59, recess, -0.33, windows[1]);
    panel(t - 0.32, t + 0.32, 1.57, 2.18, stationBrick, -0.31);
    band(t - 0.51, t + 0.51, 1.34, 1.46, -0.29, shop, -0.4);
    const pull = x + side * 0.116;
    for (const y of [2.28, 2.87]) band(pull - 0.04, pull + 0.04, y, y + 0.06, -0.18, shop, -0.4);
    band(pull - 0.026, pull + 0.026, 2.28, 2.93, -0.15, shop, -0.21);
    const jamb = x + side * 1.38;
    band(jamb - 0.12, jamb + 0.12, landing, 6.06, 0.18, stone);
    band(jamb - 0.17, jamb + 0.17, 5.86, 6.06, 0.23, lintel);
  }
  for (let i = 0; i < 4; i++) {
    const t = x - 1.08 + i * 0.54;
    glass.panel(point(t + 0.03), point(t + 0.51), 4.93, 5.9, slate, -0.34, windows[3]);
  }
  band(l, r, 4.77, 4.9, -0.26, stationBrick, -0.44);
  band(l - 0.21, r + 0.21, 5.99, 6.06, 0.221, cornice, -0.39);
  band(l - 0.26, r + 0.26, 6.06, 6.33, 0.18, stone);
  for (let i = -7; i <= 7; i++) {
    const t = x + i * 0.2;
    band(t - 0.056, t + 0.056, 6.17, 6.33, 0.265, lintel, 0.17);
  }
  band(l - 0.36, r + 0.36, 6.33, 6.48, 0.28, lintel);
}

// The red doors sit back between stone jambs. The plinth and its
// upper moulding stop at the jambs, leaving the threshold at grade.
function gardenDoor(glass, f, x) {
  const { point, band, panel } = f;
  doorTrim(f, x, true);
  band(x - 1.05, x + 1.05, 0, 4.02, 0.045, recess);
  for (const side of [-1, 1]) {
    const t = x + side * 0.44;
    panel(t - 0.42, t + 0.42, 0.09, 3.11, stationBrick, 0.066);
    for (const y of [0.27, 0.96]) {
      panel(t - 0.31, t + 0.31, y, y + 0.54, bronze, 0.085);
      panel(t - 0.26, t + 0.26, y + 0.05, y + 0.49, stationBrick, 0.105);
    }
    glass.panel(point(t - 0.31), point(t + 0.31), 1.62, 2.97, recess, 0.097, windows[2]);
    glass.panel(point(t - 0.4), point(t + 0.4), 3.25, 3.85, slate, 0.097, windows[3]);
    const jamb = x + side * 1.01;
    band(jamb - 0.095, jamb + 0.095, 0, 4.01, 0.28, stone);
    band(jamb - 0.12, jamb + 0.12, 3.84, 4.01, 0.335, lintel);
    band(jamb - 0.104, jamb + 0.104, 0, 0.32, 0.299, granite);
  }
  band(x - 0.91, x + 0.91, 0, 0.086, 0.305, granite);
  band(x - 1.2, x + 1.2, 4.01, 4.18, 0.414, stone);
  band(x - 1.24, x + 1.24, 4.18, 4.24, 0.452, lintel);
  band(x - 1.04, x + 1.04, 4.24, 6.12, 0.12, granite);
  panel(x - 0.87, x + 0.87, 4.45, 5.98, stone, 0.15);
}

function tablet({ panel, band }, x, bottom, top) {
  // Plain recessed fields between the windows. Keep the dark top
  // reveal wider than the two vertical joints, as on the side wall.
  panel(x - 0.9, x + 0.9, bottom, top, cornice, 0.034);
  panel(x - 0.81, x + 0.81, bottom + 0.045, top - 0.093, granite, 0.055);
  panel(x - 0.845, x + 0.845, top - 0.081, top, roofs[1], 0.061);
  band(x - 0.94, x + 0.94, top, top + 0.053, 0.139, stone);
  band(x - 0.9, x + 0.9, bottom - 0.042, bottom + 0.01, 0.091, granite);
}

function elevations(mass, glass, hall, center, columnPitch) {
  const front = face(mass, hall[0], hall[1]);
  const cut = front.rect(center - 1.26, center + 1.26, 0, -0.47);
  mass.block([hall[0], cut[0], cut[3], cut[2], cut[1], ...hall.slice(1)], {
    base: landing, top: beam, tone: stucco, edges: false,
  });
  around(mass, hall, (f, i) => {
    const { length: w, band, panel } = f;
    // Set the inner five bays on the portico openings. The City Hall
    // Avenue return is narrower where the sidewalk cuts across the site.
    const bays = i % 2 ? 5 : 7;
    const pitch = w / bays;
    // Fine bed joints continue behind the sashes and stop at the reveals.
    for (let j = 1; j < 16; j++) {
      const y = landing + j * 0.63;
      const joint = (l, r) => panel(l, r, y, y + 0.016, granite, 0.012);
      if (!i && y < 6.06) {
        joint(0, center - 1.26);
        joint(center + 1.26, w);
      } else joint(0, w);
    }
    for (let j = 0; j < bays; j++) {
      const x = i === 0 && j > 0 && j < 6 ? center + (j - 3) * columnPitch : pitch * (j + 0.5);
      if (i === 0 && j === 3) portal(glass, f, center);
      else if (i === 3 && j === 2) gardenDoor(glass, f, x);
      else {
        sash(glass, f, x, 2.08, 4.02, 6, i + j);
        tablet(f, x, 1.4, 1.78);
      }
      sash(glass, f, x, 8.11, 2.75, 4, i + j + 1);
      tablet(f, x, 6.81, 7.56);
    }
    // Broad pilasters divide the end walls. The front ones are behind
    // the outer columns, clear of the open portico and its entrance.
    const piers = i === 0 ? [3.28, w - 3.07] :
      Array.from({ length: bays - 1 }, (_, j) => (j + 1) * pitch);
    for (const x of [0.32, ...piers, w - 0.32]) {
      band(x - 0.32, x + 0.32, landing, 11.08, 0.145, stone);
      band(x - 0.39, x + 0.39, landing, 1.59, 0.19, granite);
      band(x - 0.36, x + 0.36, 10.92, 11.02, 0.186, cornice);
      band(x - 0.41, x + 0.41, 11.08, beam, 0.24, lintel);
    }
    band(0, w, 11.23, beam, 0.19, stone);
    if (i === 3) {
      band(0, w / 2 - 1.01, landing, landing + 0.08, 0.25, stone);
      band(w / 2 + 1.01, w, landing, landing + 0.08, 0.25, stone);
    } else band(0, w, landing, landing + 0.08, 0.25, stone);
  });
}

// Wrap each course around the corners of both the hall and the porch.
// The porch has a shallower projection against the mapped step line.
function corniceCourses(mass, outline) {
  const course = (base, top, depth, tone) =>
    mass.block(outline(depth), { base, top, tone, soffit: true, edges: false });
  course(beam, 11.53, 0.042, lintel);
  course(11.53, 11.94, 0, stone);
  course(11.94, 12.03, 0.05, cornice);
  course(12.03, 12.17, 0.08, lintel);
  course(12.17, 12.92, 0, stone);
  course(12.92, 12.987, 0.035, roofs[1]);
  course(12.987, 13.048, 0.075, cornice);
  course(13.048, eaves - 0.36, 0.12, stone);
}

// Recess the pale triangular gable wall behind two sloping roof
// slabs. The same section runs across the hall and over the porch.
function gable(mass, section, half, peak) {
  const lip = 0.95;
  const shoulder = peak - (peak - eaves) * lip / half;
  mass.loft(section(-half + lip, half - lip, 0.32), section(-0.03, 0.03, 0.32),
    eaves, shoulder, stucco, { cap: true });
  for (const side of [-1, 1]) {
    // Parallel rakes under the metal roof edge cast two narrow
    // shadows across each pediment. Step them back into the gable.
    const rake = (inset, width, depth, tone) => {
      const strip = x => section(x - width / 2, x + width / 2, depth);
      const rise = (peak - eaves) / half;
      mass.loft(strip(side * (half - inset - width / 2)), strip(side * width / 2),
        eaves, peak - (inset + width) * rise, tone, { cap: true, soffit: true });
    };
    rake(0, lip, 0, silver);
    rake(0.43, 0.34, -0.028, roofs[1]);
    rake(0.77, 0.47, 0.065, lintel);
    rake(1.24, 0.27, 0.13, cornice);
    rake(1.51, 0.41, 0.205, stone);
  }
  mass.loft(section(-lip, lip, 0), section(-0.03, 0.03, 0), shoulder, peak, silver, { cap: true });
}

// The projecting edge faces Bank Street. Measure along it and back
// into the hall. The full step, column bases and cornices stay within
// the eight retained OSM corners, including the two small returns.
function portico(mass, f, columnPitch) {
  const { length: w, rect, band, panel } = f;
  const middle = w / 2;
  for (let i = 1; i < 6; i++) {
    const top = landing * (i + 1) / 6, edge = -i * 0.22;
    mass.block(rect(0.12, w - 0.12, edge, -3.56), {
      base: landing * i / 6, top, tone: granite, roof: stone, edges: false,
    });
    band(0.12, w - 0.12, top - 0.052, top, edge + 0.03, lintel, edge);
    for (let j = 1; j < 12; j++) {
      const x = w * j / 12;
      panel(x - 0.009, x + 0.009, top - landing / 6, top - 0.052, cornice, edge + 0.006);
    }
  }
  for (const x of [middle - 0.65, middle + 0.65]) stairRail(mass, f, x, landing);
  for (let i = 0; i < 6; i++) {
    const x = 1.3 + i * columnPitch;
    porticoColumn(mass, f, x, landing, beam);
  }

  corniceCourses(mass, d => rect(0.14 - d, w - 0.14 + d, -0.26 + d, -3.64));
  mass.block(rect(0.08, w - 0.08, -0.06, -3.64), {
    base: eaves - 0.36, top: eaves, tone: lintel, soffit: true,
  });
  // Cross gable above the open porch. Its ridge dies into the drum.
  gable(mass, (l, r, inset) => rect(middle + l, middle + r, -0.08 - inset, -13.4),
    middle - 0.08, 16.55);
}

// A pale retaining wall turns around the garden end of the steps.
// The return drops to grade just short of the red door. Measure both
// iron rails and their pickets from the slope of that same wedge.
function gardenRamp(mass, { rect, band }) {
  const start = -11.7, turn = -3.29;
  mass.block(rect(-5.8, 0.12, -1.14, turn), { top: landing, tone: stone, roof: granite });
  band(-5.84, 0, landing - 0.12, landing, -1.09, lintel, -1.21);
  const section = d => rect(-5.8, -3.62, turn, d);
  mass.loft(section(start), section(turn - 0.01), 0, landing, stone, { cap: true });
  const post = (x, d, base, width) => {
    const r = width / 2;
    band(x - r, x + r, base, base + 0.98, d + r, slate, d - r);
  };
  for (let i = 0; i <= 35; i++) post(-5.7 + i * 0.16, -1.24, landing, i % 7 ? 0.025 : 0.056);
  for (const y of [0.11, 0.95]) band(-5.73, -0.07, landing + y, landing + y + 0.054, -1.2, slate, -1.28);
  for (let i = 1; i < 13; i++) post(-5.7, -1.24 - i * 0.16, landing, 0.025);
  for (const x of [-5.7, -3.73]) {
    for (let i = 0; i <= 54; i++) {
      const t = i / 54;
      post(x, start + t * (turn - start), landing * t, i % 9 ? 0.025 : 0.056);
    }
    for (const y of [0.11, 0.95]) {
      const rail = d => rect(x - 0.033, x + 0.033, d + 0.19, d - 0.19);
      mass.loft(rail(start), rail(turn), y, landing + y, slate, { cap: true, soffit: true });
      if (x === -5.7) band(x - 0.033, x + 0.033, landing + y, landing + y + 0.054, -1.24, slate, turn);
    }
  }
}

// The extract's one-level estimate misses the two-storey hall and
// cupola. Proportions follow the Virginia historic register's front
// and oblique photographs of Norfolk City Hall (DHR 122-0019).
export function macArthurMemorial(mass, ring, shadows, glass) {
  const front = face(mass, ring[3], ring[4]);
  const { rect, point, length: w } = front;
  const outline = foundation(ring, point);
  const hall = rect(-3.28, end - 0.3, -3.61, -23.46);
  outline.forEach(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    shadows.pad((x + u) / 2, STREET, (z + v) / 2, Math.hypot(u - x, v - z), 0.16, Math.atan2(z - v, u - x), 1.4);
  });
  const garden = face(mass, hall[3], hall[0]);
  const mid = garden.length / 2;
  const [a, b, c, d] = garden.rect(mid - 1.01, mid + 1.01, 0.298, -0.04);
  const plinth = [ring[0], a, d, c, b, ring[1], ring[2]];
  mass.block([...plinth, ...outline.slice(3)], { top: landing / 6, tone: cornice, roof: granite });
  mass.block([...plinth, ring[5], outline[6], outline[7]], {
    base: landing / 6, top: landing, tone: granite, roof: stone,
  });
  const columnPitch = (w - 2.6) / 5;
  elevations(mass, glass, hall, 3.28 + w / 2, columnPitch);
  corniceCourses(mass, d => rect(-3.43 - d, end - 0.13 + d, -3.44 + d, -23.57 - d));
  const edge = rect(-3.51, end - 0.04, -3.4, -23.67);
  mass.block(edge, { base: eaves - 0.36, top: eaves, tone: lintel, soffit: true });
  gable(mass, (l, r, inset) => rect(-3.51 + inset, end - 0.04 - inset, -13.52 - l, -13.52 - r),
    10.1, 16.5);
  portico(mass, front, columnPitch);
  gardenRamp(mass, front);
  cupola(mass, point(w / 2, -13.52), eaves);
}
