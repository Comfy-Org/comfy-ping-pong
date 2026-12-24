import { FRONTAGE, TONES } from '../materials.js';
import { STREET } from './Podium.js';
import { around, face } from './StreetFront.js';

const { cornice, lintel, precast, silver, slate, bronze, windows, recess } = FRONTAGE;
const [stone, granite, stucco] = TONES.commercial;
const landing = 1.26, beam = 11.46, eaves = 13.46;

// Recess the pale triangular gable wall behind two sloping roof
// slabs. The same section runs across the hall and over the porch.
function gable(mass, section, half, peak) {
  const lip = 0.95;
  const shoulder = peak - (peak - eaves) * lip / half;
  mass.loft(section(-half + lip, half - lip, 0.32), section(-0.03, 0.03, 0.32),
    eaves, shoulder, stucco, { cap: true });
  for (const side of [-1, 1]) {
    const slab = x => section(x - lip / 2, x + lip / 2, 0);
    mass.loft(slab(side * (half - lip / 2)), slab(side * lip / 2),
      eaves, shoulder, silver, { soffit: true });
  }
  mass.loft(section(-lip, lip, 0), section(-0.03, 0.03, 0), shoulder, peak, silver, { cap: true });
}

// The projecting edge faces Bank Street. Measure along it and back
// into the hall. The full step, column bases and cornices stay within
// the eight retained OSM corners, including the two small returns.
function portico(mass, { length: w, rect, point }) {
  const middle = w / 2;
  for (let i = 1; i < 6; i++) {
    mass.block(rect(0.12, w - 0.12, -i * 0.22, -3.56), {
      base: landing * i / 6, top: landing * (i + 1) / 6, tone: cornice, roof: stone, edges: false,
    });
  }
  for (let i = 0; i < 6; i++) {
    const x = 1.3 + i * (w - 2.6) / 5;
    const shaft = radius => circle(point(x, -2.13), radius, 16);
    const square = rect(x - 1, x + 1, -1.13, -3.13);
    mass.block(square, { base: landing, top: landing + 0.3, tone: stone, edges: false });
    mass.loft(shaft(0.9), shaft(0.76), landing + 0.3, beam - 0.56, precast);
    mass.loft(shaft(0.76), shaft(0.98), beam - 0.56, beam - 0.24, stone, { soffit: true });
    mass.block(square, { base: beam - 0.24, top: beam, tone: lintel, soffit: true, edges: false });
  }

  const span = rect(0.12, w - 0.12, -0.26, -3.64);
  mass.block(span, { base: beam, top: eaves - 0.36, tone: stone, soffit: true });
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
  drum(4.29, 16.6, 20.65, granite);
  for (const p of circle(centre, 4.57, 16)) {
    mass.block(circle(p, 0.26, 8), { base: 16.53, top: 20.65, tone: lintel, edges: false });
  }
  drum(5.02, 20.65, 21.2, lintel);
  drum(4.76, 21.2, 21.76, granite);
  drum(4.84, 21.76, 21.94, stone);
  // Stop the curved shell at the small flat crown.
  const rim = a => circle(centre, 4.66 * Math.cos(a), 32);
  const y = a => 21.94 + 4.34 * Math.sin(a);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.17, b = (i + 1) * 0.17;
    mass.loft(rim(a), rim(b), y(a), y(b), stucco, { cap: i === 7 });
  }
  drum(0.97, y(1.36), 26.68, stone);
}

// The extract's one-level estimate misses the two-storey hall and
// cupola. Proportions follow the Virginia historic register's front
// and oblique photographs of Norfolk City Hall (DHR 122-0019).
export function macArthurMemorial(mass, ring, shadows) {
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
  mass.block(hall, { base: landing, top: beam, tone: stucco });
  around(mass, hall, ({ length, panel }, i) => {
    const frontWall = i === 0;
    const bays = i % 2 ? 5 : 7;
    const pitch = length / bays;
    for (let j = 0; j < bays; j++) {
      const entry = frontWall && j === 3;
      const x = entry ? 3.28 + w / 2 : pitch * (j + 0.5);
      if (entry) panel(x - 1.28, x + 1.28, landing, 5.86, bronze, 0.07);
      else panel(x - 0.81, x + 0.81, 2.25, 6.08, recess, 0.07, windows[1]);
      panel(x - 0.81, x + 0.81, 8.18, 10.76, slate, 0.07, windows[3]);
    }
  });

  const fascia = rect(-3.43, end - 0.13, -3.44, -23.57);
  mass.block(fascia, { base: beam, top: eaves - 0.36, tone: stone, soffit: true });
  const edge = rect(-3.51, end - 0.04, -3.4, -23.67);
  mass.block(edge, { base: eaves - 0.36, top: eaves, tone: lintel, soffit: true });
  gable(mass, (l, r, inset) => rect(-3.51 + inset, end - 0.04 - inset, -13.52 - l, -13.52 - r),
    10.1, 16.5);
  portico(mass, front);
  cupola(mass, point(w / 2, -13.52));
}
