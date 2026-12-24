import { FRONTAGE, TONES } from '../materials.js';
import { STREET } from './Podium.js';
import { around, face } from './StreetFront.js';

const { cornice, lintel, precast, silver, slate, bronze, windows, recess, stationBrick } = FRONTAGE;
const [stone, granite, stucco] = TONES.commercial;
const landing = 1.26, beam = 11.46, eaves = 13.46;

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
    const jamb = x + side * 1.38;
    band(jamb - 0.12, jamb + 0.12, landing, 6.06, 0.18, stone);
    band(jamb - 0.17, jamb + 0.17, 5.86, 6.06, 0.23, lintel);
  }
  for (let i = 0; i < 4; i++) {
    const t = x - 1.08 + i * 0.54;
    glass.panel(point(t + 0.03), point(t + 0.51), 4.93, 5.9, slate, -0.34, windows[3]);
  }
  band(l - 0.26, r + 0.26, 6.06, 6.33, 0.18, stone);
  band(l - 0.36, r + 0.36, 6.33, 6.48, 0.28, lintel);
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
    for (let j = 0; j < bays; j++) {
      const x = i === 0 && j > 0 && j < 6 ? center + (j - 3) * columnPitch : pitch * (j + 0.5);
      if (i === 0 && j === 3) portal(glass, f, center);
      else sash(glass, f, x, 2.08, 4.02, 6, i + j);
      sash(glass, f, x, 8.11, 2.75, 4, i + j + 1);
      panel(x - 0.86, x + 0.86, 6.81, 7.56, cornice, 0.034);
      panel(x - 0.78, x + 0.78, 6.9, 7.47, granite, 0.061);
    }
    // Broad pilasters divide the end walls. The front ones are behind
    // the outer columns, clear of the open portico and its entrance.
    const piers = i === 0 ? [3.28, w - 3.07] :
      Array.from({ length: bays - 1 }, (_, j) => (j + 1) * pitch);
    for (const x of piers) {
      band(x - 0.32, x + 0.32, landing, 11.08, 0.145, stone);
      band(x - 0.39, x + 0.39, landing, 1.59, 0.19, granite);
      band(x - 0.41, x + 0.41, 11.08, beam, 0.2, lintel);
    }
    band(0, w, 11.23, beam, 0.19, stone);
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
  course(12.92, eaves - 0.36, 0.06, granite);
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
    rake(0.77, 0.47, 0.065, lintel);
    rake(1.24, 0.36, 0.17, cornice);
  }
  mass.loft(section(-lip, lip, 0), section(-0.03, 0.03, 0), shoulder, peak, silver, { cap: true });
}

// The projecting edge faces Bank Street. Measure along it and back
// into the hall. The full step, column bases and cornices stay within
// the eight retained OSM corners, including the two small returns.
function portico(mass, { length: w, rect, point }, columnPitch) {
  const middle = w / 2;
  for (let i = 1; i < 6; i++) {
    mass.block(rect(0.12, w - 0.12, -i * 0.22, -3.56), {
      base: landing * i / 6, top: landing * (i + 1) / 6, tone: cornice, roof: stone, edges: false,
    });
  }
  for (let i = 0; i < 6; i++) {
    const x = 1.3 + i * columnPitch;
    const shaft = radius => circle(point(x, -2.13), radius, 16);
    const square = rect(x - 1, x + 1, -1.13, -3.13);
    mass.block(square, { base: landing, top: landing + 0.3, tone: stone, edges: false });
    const collar = (radius, base, top) =>
      mass.block(shaft(radius), { base, top, tone: lintel, soffit: true, edges: false });
    collar(0.98, landing + 0.3, landing + 0.44);
    mass.loft(shaft(0.98), shaft(0.88), landing + 0.44, landing + 0.56, stone);
    mass.loft(shaft(0.88), shaft(0.76), landing + 0.56, beam - 0.56, precast);
    collar(0.83, beam - 0.74, beam - 0.61);
    mass.loft(shaft(0.76), shaft(0.98), beam - 0.56, beam - 0.24, stone, { soffit: true });
    mass.block(square, { base: beam - 0.24, top: beam, tone: lintel, soffit: true, edges: false });
  }

  corniceCourses(mass, d => rect(0.14 - d, w - 0.14 + d, -0.26 + d, -3.64));
  mass.block(rect(0.08, w - 0.08, -0.06, -3.64), {
    base: eaves - 0.36, top: eaves, tone: lintel, soffit: true,
  });
  // Cross gable above the open porch. Its ridge dies into the drum.
  gable(mass, (l, r, inset) => rect(middle + l, middle + r, -0.08 - inset, -13.4),
    middle - 0.08, 16.55);
}

function circle([x, z], radius, count) {
  return Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * i / count;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

function cupola(mass, centre) {
  const drum = (radius, base, top, tone) => mass.block(circle(centre, radius, 16), {
    base, top, tone, soffit: true, edges: false,
  });
  drum(4.88, eaves, 16.6, stone);
  const lantern = circle(centre, 4.29, 16);
  mass.block(lantern, { base: 16.6, top: 20.65, tone: granite, edges: false });
  around(mass, lantern, ({ length: w, band, panel }) => {
    panel(0.14, w - 0.14, 16.85, 19.61, cornice, 0.03);
    for (let j = 0; j < 12; j++) {
      const y = 16.93 + j * 0.22;
      panel(0.17, w - 0.17, y, y + 0.17, silver, 0.059);
    }
    band(w / 2 - 0.045, w / 2 + 0.045, 16.85, 19.61, 0.08, lintel);
    band(0, w, 19.61, 19.8, 0.12, lintel);
  });
  for (const p of circle(centre, 4.57, 16)) {
    mass.block(circle(p, 0.24, 8), { base: 16.53, top: 20.52, tone: lintel, edges: false });
    mass.loft(circle(p, 0.24, 8), circle(p, 0.34, 8), 20.46, 20.65, stone);
  }
  drum(4.93, 16.56, 16.79, lintel);
  drum(4.92, 20.56, 20.79, granite);
  drum(5.02, 20.79, 21.2, lintel);
  drum(4.76, 21.2, 21.76, granite);
  drum(4.84, 21.76, 21.94, stone);
  // Stop the curved shell at the small flat crown.
  const rim = a => circle(centre, 4.66 * Math.cos(a), 32);
  const y = a => 21.94 + 4.34 * Math.sin(a);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.17, b = (i + 1) * 0.17;
    mass.loft(rim(a), rim(b), y(a), y(b), stucco, { cap: i === 7 });
  }
  // Standing ribs follow the shell and converge at the crown.
  for (let i = 0; i < 16; i++) {
    const azimuth = i * Math.PI / 8;
    const u = Math.cos(azimuth), v = Math.sin(azimuth);
    const rib = a => {
      const radius = 4.66 * Math.cos(a);
      const at = (r, d) => [centre[0] + u * r - v * d, centre[1] + v * r + u * d];
      return [at(radius + 0.068, -0.065), at(radius + 0.068, 0.065),
        at(radius - 0.05, 0.065), at(radius - 0.05, -0.065)];
    };
    for (let j = 0; j < 8; j++) {
      const a = j * 0.17, b = (j + 1) * 0.17;
      mass.loft(rib(a), rib(b), y(a), y(b), silver);
    }
  }
  drum(1.05, y(1.36), 26.3, granite);
  drum(0.97, 26.3, 26.63, stone);
  drum(1.08, 26.63, 26.75, lintel);
}

// The extract's one-level estimate misses the two-storey hall and
// cupola. Proportions follow the Virginia historic register's front
// and oblique photographs of Norfolk City Hall (DHR 122-0019).
export function macArthurMemorial(mass, ring, shadows, glass) {
  const front = face(mass, ring[3], ring[4]);
  const { rect, point, length: w } = front;
  // The City Hall Avenue sidewalk centreline grazes corner 6. Pull
  // this end of the hall in to leave the full 2.4 m of paving clear.
  const end = 21.7;
  const outline = [...ring.slice(0, 6), point(end, -3.4), point(end, -23.69)];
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
  cupola(mass, point(w / 2, -13.52));
}
