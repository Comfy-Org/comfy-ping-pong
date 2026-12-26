import { strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE, TONES } from '../materials.js';
import { circle, cupola } from './MemorialDome.js';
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
  }
  for (const t of [x - 0.38, x, x + 0.38]) panel(t - 0.021, t + 0.021, y, top, lintel, 0.092);
  for (let i = 1; i < rows; i++) {
    const a = y + height * i / rows;
    const half = i === rows / 2 ? 0.053 : 0.023;
    panel(l, r, a - half, a + half, lintel, 0.102);
  }
  band(l - 0.24, r + 0.24, y - 0.16, y, 0.21, granite);
  band(l - 0.18, r + 0.18, top, top + 0.13, 0.17, lintel);
}

// Recess the double doors behind the two middle columns. The return
// walls and threshold are part of the cut in the hall, above the steps.
function portal(glass, { band, panel, point }, x) {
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
  band(l - 0.26, r + 0.26, 6.06, 6.33, 0.18, stone);
  for (let i = -7; i <= 7; i++) {
    const t = x + i * 0.2;
    band(t - 0.056, t + 0.056, 6.17, 6.33, 0.265, lintel, 0.17);
  }
  band(l - 0.36, r + 0.36, 6.33, 6.48, 0.28, lintel);
}

// The red door on the garden return starts at grade, a course
// forward of the upper wall to clear the projecting granite plinth.
function gardenDoor(glass, { point, band, panel }, x) {
  band(x - 1.05, x + 1.05, 0, 4.02, 0.4, recess);
  for (const side of [-1, 1]) {
    const t = x + side * 0.44;
    panel(t - 0.42, t + 0.42, 0.09, 3.11, stationBrick, 0.42);
    for (const y of [0.27, 0.96]) {
      panel(t - 0.31, t + 0.31, y, y + 0.54, bronze, 0.439);
      panel(t - 0.26, t + 0.26, y + 0.05, y + 0.49, stationBrick, 0.46);
    }
    glass.panel(point(t - 0.31), point(t + 0.31), 1.62, 2.97, recess, 0.45, windows[2]);
    glass.panel(point(t - 0.4), point(t + 0.4), 3.25, 3.85, slate, 0.45, windows[3]);
    const jamb = x + side * 1.01;
    band(jamb - 0.095, jamb + 0.095, 0, 4.01, 0.51, stone);
  }
  band(x - 1.2, x + 1.2, 4.01, 4.24, 0.65, lintel);
  band(x - 1.04, x + 1.04, 4.24, 6.12, 0.12, granite);
  panel(x - 0.87, x + 0.87, 4.45, 5.98, stone, 0.15);
}

function tablet({ panel, band }, x, bottom, top) {
  panel(x - 0.9, x + 0.9, bottom, top, cornice, 0.034);
  panel(x - 0.8, x + 0.8, bottom + 0.045, top - 0.093, granite, 0.055);
  band(x - 0.94, x + 0.94, top, top + 0.053, 0.113, stone);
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
    band(0, w, landing, landing + 0.08, 0.25, stone);
  });
}

// Wrap each course around the corners of both the hall and the porch.
// The porch has a shallower projection against the mapped step line.
function corniceCourses(mass, outline) {
  const course = (base, top, depth, tone) =>
    mass.block(outline(depth), { base, top, tone, soffit: true, edges: false });
  course(beam, 11.94, 0, stone);
  course(11.94, 12.03, 0.05, cornice);
  course(12.03, 12.17, 0.08, lintel);
  course(12.17, 12.92, 0, stone);
  course(12.92, 13.01, 0.05, cornice);
  course(13.01, eaves - 0.36, 0.12, stone);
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
    rake(0.47, 0.32, -0.028, roofs[1]);
    rake(0.77, 0.47, 0.065, lintel);
    rake(1.24, 0.36, 0.17, cornice);
  }
  mass.loft(section(-lip, lip, 0), section(-0.03, 0.03, 0), shoulder, peak, silver, { cap: true });
}

// The projecting edge faces Bank Street. Measure along it and back
// into the hall. The full step, column bases and cornices stay within
// the eight retained OSM corners, including the two small returns.
function portico(mass, { length: w, rect, point, band, panel }, columnPitch) {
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
  // Paired handrails rise with the flight, then turn level on the
  // landing. Keep both feet inside the mapped edge of the first step.
  for (const x of [middle - 0.65, middle + 0.65]) {
    const post = d => rect(x - 0.031, x + 0.031, d + 0.04, d - 0.04);
    for (const [d, base] of [[-0.1, 0.21], [-1.49, landing]]) {
      mass.block(post(d), { base, top: base + 0.94, tone: bronze, edges: false });
      band(x - 0.074, x + 0.074, base, base + 0.054, d + 0.075, shop, d - 0.075);
    }
    mass.loft(post(-0.1), post(-1.2), 1.15, 2.2, bronze, { cap: true });
    band(x - 0.032, x + 0.032, 2.14, 2.21, -1.15, bronze, -1.6);
  }
  for (let i = 0; i < 6; i++) {
    const x = 1.3 + i * columnPitch;
    const shaft = radius => circle(point(x, -2.13), radius, 16);
    const square = rect(x - 1, x + 1, -1.13, -3.13);
    mass.block(square, { base: landing, top: landing + 0.3, tone: stone, edges: false });
    const collar = (radius, base, top) =>
      mass.block(shaft(radius), { base, top, tone: lintel, soffit: true, edges: false });
    collar(0.98, landing + 0.3, landing + 0.44);
    collar(0.91, landing + 0.55, landing + 0.62);
    mass.loft(shaft(0.98), shaft(0.88), landing + 0.44, landing + 0.56, stone);
    mass.loft(shaft(0.88), shaft(0.76), landing + 0.56, beam - 0.56, precast);
    collar(0.8, beam - 0.81, beam - 0.765);
    collar(0.83, beam - 0.74, beam - 0.61);
    collar(0.97, beam - 0.32, beam - 0.24);
    mass.loft(shaft(0.76), shaft(0.98), beam - 0.56, beam - 0.24, stone, { soffit: true });
    mass.block(square, { base: beam - 0.24, top: beam, tone: lintel, soffit: true, edges: false });
    band(x - 0.88, x + 0.88, beam - 0.17, beam, -0.29, stone, -1.13);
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
  mass.block(outline, { top: landing / 6, tone: cornice, roof: granite });
  mass.block([ring[0], ring[1], ring[2], ring[5], outline[6], outline[7]], {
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
