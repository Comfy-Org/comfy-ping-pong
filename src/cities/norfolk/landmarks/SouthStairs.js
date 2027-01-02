import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { bar } from './NorthTrim.js';
import { rowRoof } from './SouthRows.js';
import { brickGable } from './SouthShops.js';
import { face } from './StreetFront.js';

// Reserve the whole flight inside the mapped ends. Measure along
// each side separately so the original court walks still line up.
export const setback = 1.45;
// Both end flights ascend in the same local direction. The garden
// walk uses the opposite corner for the approach to the first tread.
export const stairDirection = id => id % 2 ? 1 : -1;

export function stairWalls(ring) {
  return ring.map((p, i) => edgeFrame(p, ring[3 - i]).point(setback));
}

// Young Terrace street photographs show a solid pale stair cheek,
// a dark picket rail and a single screened door under a short hood.
export function stairEntry(mass, glass, f, back, direction) {
  const { length: w, rect, band, panel } = f;
  const x = w / 2, landing = 2.94, steps = 17, rise = landing / steps;
  const edge = x + direction * 0.72, toe = x - direction * 0.72;
  const pitch = (x - 1.02) / (steps - 1);
  const at = i => toe - direction * pitch * (steps - 1 - i);
  const span = (a, b) => [Math.min(a, b), Math.max(a, b)];
  // Carry a low concrete apron along the foundation, under the
  // flight and back to the brickwork below the single lower sash.
  band(0.04, w - 0.04, 0, 0.05, 1.36, t.cornice);
  for (let i = 1; i < 6; i++) {
    const u = w * i / 6;
    band(u - 0.012, u + 0.012, 0.048, 0.053, 1.36, t.stone);
  }
  for (let i = 0; i < steps; i++) {
    const a = at(i), b = i === steps - 1 ? edge : at(i + 1);
    const y = rise * (i + 1);
    band(...span(a, b), 0.048, y, 1.248, t.precast);
    band(...span(a - direction * 0.023, b), y - 0.046, y, 1.286, t.lintel, 0.04);
    if (i && i % 4 === 0) panel(a - 0.014, a + 0.014, 0.05, y - rise - 0.046, t.cornice, 1.255);
  }

  // Return the guard to the wall at the level landing. Each inclined
  // picket starts on a tread and ends on the sloped handrail.
  for (const h of [0.14, 1.02]) {
    bar(mass, f, at(0), rise + h, toe, landing + h, 0.054, 1.211, t.slate);
    band(...span(toe, edge), landing + h - 0.027, landing + h + 0.027, 1.211, t.slate, 1.157);
    band(edge - 0.027, edge + 0.027, landing + h - 0.027, landing + h + 0.027, 1.19, t.slate);
  }
  const post = (u, y, depth, r) => band(u - r, u + r, y, y + 1.04, depth + r, t.slate, depth - r);
  for (let i = 0; i < steps; i++) post(at(i), (i + 1) * rise, 1.184, i % 8 ? 0.019 : 0.039);
  for (let i = 1; i <= 8; i++) post(toe + (edge - toe) * i / 8, landing, 1.184, i === 8 ? 0.039 : 0.019);
  for (let i = 1; i < 7; i++) post(edge, landing, 1.184 * i / 7, 0.019);

  // The screen sits inside the brick jambs. Leave the hood and
  // its knee braces on the outer wall above the original landing.
  const { band: rail, panel: leaf, point } = back;
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.567;
    rail(u - 0.066, u + 0.066, landing, 5.36, 0.169, t.lintel);
  }
  rail(x - 0.554, x + 0.554, landing, 5.35, 0.096, t.lintel);
  rail(x - 0.634, x + 0.634, 5.279, 5.37, 0.192, t.precast);
  leaf(x - 0.501, x + 0.501, landing + 0.09, 5.279, t.slate, 0.113);
  leaf(x - 0.425, x + 0.425, landing + 0.19, 3.85, t.tires, 0.124, t.windows[2]);
  glass.panel(point(x - 0.455), point(x + 0.455), 4.04, 5.235, t.windows[2], 0.124, t.sky);
  rail(x - 0.51, x + 0.51, 3.936, 4.04, 0.144, t.lintel, 0.096);
  rail(x - 0.46, x + 0.46, 4.61, 4.655, 0.148, t.slate, 0.115);
  const pull = x - direction * 0.403;
  rail(pull - 0.047, pull + 0.047, 3.86, 4.096, 0.172, t.bronze, 0.109);

  band(x - 1.06, x + 1.06, 5.4, 5.495, 1.328, t.bronze);
  const hip = (half, d) => rect(x - half, x + half, d, 0);
  mass.loft(hip(1.096, 1.36), hip(0.31, 0.13), 5.495, 5.991, t.slate, { cap: true });
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.845;
    const brace = d => rect(u - 0.035, u + 0.035, d, d - 0.086);
    mass.loft(brace(0.103), brace(1.12), 5.012, 5.42, t.bronze);
  }
  return { l: x - 0.64, r: x + 0.64, sill: landing, head: 5.37 };
}

// Shingles project past the brick to the gutter. The short plumbing
// vents in the courtyard photographs sit just below the folded ridge.
export function stairRoof(mass, bricks, shingles, ring, top, rise, tone, interval) {
  const ends = [face(mass, ring[0], ring[1]), face(mass, ring[2], ring[3])];
  const cover = ends.flatMap(f => [f.point(-0.37, 0.19), f.point(f.length + 0.37, 0.19)]);
  rowRoof(shingles, cover, top - 0.076, interval, rise + 0.076);
  const ridge = face(mass, ...ends.map(f => f.point(f.length / 2)));
  const y = top + rise;
  ridge.band(-0.21, ridge.length + 0.21, y - 0.044, y + 0.074, 0.148, t.slate, -0.148);
  for (const f of ends) {
    // Lap the projecting brick skin over the wall by half a course
    // so the top of the backing block stays hidden from below.
    brickGable(mass, bricks, f, top - 0.04, rise + 0.04, 0, f.length, tone, [[0, 0.152, 0.19, t.bronze]]);
    // Close the ends of both soffits where the shingle verge meets
    // the gutter, including the small return past the brick corner.
    for (const u of [0, f.length]) {
      f.band(u - 0.31, u + 0.31, top - 0.259, top - 0.127, 0.129, t.lintel, -0.092);
      f.band(u - 0.386, u + 0.386, top - 0.134, top - 0.05, 0.182, t.bronze, -0.094);
    }
  }
  for (const sign of [-1, 1]) {
    for (const fraction of [0.23, 0.77]) {
      const u = ridge.length * fraction, d = sign * 1.08;
      const base = y - rise * Math.abs(d) * 2 / ends[0].length;
      const collar = r => ridge.rect(u - r, u + r, d + r, d - r);
      mass.loft(collar(0.19), collar(0.096), base - 0.046, base + 0.09, t.slate, { cap: true });
      ridge.band(u - 0.068, u + 0.068, base + 0.09, base + 0.41, d + 0.068, t.silver, d - 0.068);
    }
  }
}
