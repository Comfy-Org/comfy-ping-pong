import { FRONTAGE } from '../materials.js';
import { addFrontage, distantFront, edgeFrame } from './Frontage.js';
import { brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, brick, slate, roofs, cornice, lintel, bronze, stone, precast } = FRONTAGE;
const [red, clay, brown, buff] = masonry;

// The two-storey rows beyond the finished Olney frontages. Keep the
// short walk-to-walk blocks and the long courts at the same eave line.
export const southRows = new Set([
  407246944, 407246980, 407246928, 407247150, 407247006, 407247434, 407247145, 407247203,
  407247186, 407246969, 407246884, 407247095, 407246864, 407247416, 407247134, 407247012,
  407246889, 407246949, 407247165, 407247041, 407247078, 407247131, 407247126, 407247194,
  407247181, 407247199, 407247113, 407247082, 407247157, 407247167, 407247154, 407247163,
]);

// Untagged eaves estimated by use. The rounded shop, staggered
// workshops and two large halls each keep their original returns.
const blocks = new Map([
  [407401841, [8.24, clay]], [407401734, [5.14, buff]], [407402634, [5.38, red]],
  [407402631, [4.82, brown]], [407402789, [5.82, clay]], [407403164, [3.2, brown]],
  [407401767, [5.16, red]], [407403058, [3.82, buff]], [407402639, [7.68, brick[0]]],
  [407403049, [4.96, brown]], [407247287, [4.1, clay]], [407246516, [4.68, buff]],
  [407246519, [5.36, red]], [407246854, [4.76, brick[2]]], [407246897, [5.42, buff]],
]);

// Put a short end first. Interpolate across the two actual end walls
// so neither plane of the gable projects beyond a skew footprint.
export function rowPlan(ring) {
  const [a, b, c, d] = ring;
  return edgeFrame(a, b).length < edgeFrame(b, c).length ? ring : [b, c, d, a];
}

function gable(mass, ring, base, rise, tone) {
  const [a, b, c, d] = ring;
  const ridge = (p, q) => p.map((v, i) => v * 0.506 + q[i] * 0.494);
  const top = [ridge(a, b), ridge(b, a), ridge(c, d), ridge(d, c)];
  mass.loft(ring, top, base, base + rise, slate, { cap: true });
  // Brick triangles close the end walls just in front of the slate.
  for (const [p, q] of [[a, b], [c, d]]) {
    const { length, rect } = face(mass, p, q);
    mass.loft(rect(0, length, 0.017, -0.04), rect(length / 2 - 0.04, length / 2 + 0.04, 0.017, -0.04),
      base, base + rise - 0.06, tone);
  }
}

export function southEdge(mass, bricks, decks, b, shops) {
  const { id, ring } = b;
  const row = southRows.has(id);
  const spec = blocks.get(id);
  if (!row && !spec) return false;
  const [top, tone] = row ? [6.7, [red, brick[2], red, brown][id % 4]] : spec;
  mass.block(ring, { top, tone, roof: row ? slate : roofs[1] });
  ring.forEach((a, i) => {
    const end = ring[(i + 1) % ring.length];
    brickFace(bricks, a, end, top, tone);
    mass.panel(a, end, 0, 0.38, bronze, 0.034, stone);
    mass.panel(a, end, top - (row ? 0.19 : 0.34), top, cornice, 0.034, row ? bronze : lintel);
  });
  // Keep the existing street frontage where the workshop straddles
  // the detailed zone. Elsewhere retain the city's distant openings.
  if (id === 407401841) addFrontage(mass, { ...b, top }, shops, ring.length);
  else if (b.area > 75) distantFront(mass, { ring, id, top });
  if (row) {
    gable(mass, rowPlan(ring), top, 1.78, tone);
    return true;
  }
  if (b.area > 180) roofSheets(decks, ring, top + 0.024, 0, 0.94);

  // Dimensions along a mapped wall and back into its footprint.
  const bay = (i, left, right, near, far) =>
    face(mass, ring[i], ring[(i + 1) % ring.length]).rect(left, right, -near, -far);
  const step = (outline, high, finish) => {
    mass.block(outline, { base: top, top: high, tone: finish, roof: roofs[0] });
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length];
      if (finish !== precast) brickFace(bricks, p, q, high, finish, top);
      mass.panel(p, q, high - 0.24, high, cornice, 0.035, lintel);
      if (id === 407246854 && high > 9 && i % 2 === 0) {
        const { point, length } = edgeFrame(p, q);
        mass.panel(point(2), point(length - 2), high - 2.4, high - 1.12, slate, 0.06, FRONTAGE.windows[1]);
      }
    });
    roofSheets(decks, outline, high + 0.024, 0);
  };
  switch (id) {
    case 407401841: step(bay(10, 3, 39, 2, 10), 10.26, brown); break;
    case 407401734: step(bay(16, 2, 17.7, 1.1, 11), 7.58, red); break;
    case 407402634: step(bay(4, 1, 17, 0.9, 6.5), 7.86, clay); break;
    case 407402631: // The three bays step down to the shallow end.
      step(bay(11, 10.8, 18.2, 0.5, 12.6), 6.14, clay);
      step(bay(11, 21.1, 28.5, 0.5, 15.7), 7.44, precast);
      break;
    case 407402789: step(bay(6, 0.4, 18.8, 0.6, 8.6), 8.2, red); break;
    case 407401767: step(bay(7, 1.2, 16.4, 0.8, 19.6), 8.48, buff); break;
    case 407402639: step(bay(3, 1.4, 14.7, 1.2, 8.3), 9.46, brown); break;
    case 407403049: gable(mass, rowPlan(ring), top, 1.21, brown); break;
    case 407247287: gable(mass, rowPlan(ring), top, 1.92, clay); break;
    case 407246519: // A long lower wing behind the sanctuary.
      gable(mass, rowPlan(bay(11, 0.2, 26.5, 0.2, 17.35)), top, 4.34, red);
      step(bay(11, 27.1, 39.7, 1.7, 15), 7.41, buff);
      break;
    case 407246854: // The low link leaves the two courts open.
      step(bay(17, 1.6, 55.4, 0.5, 22.35), 10.16, red);
      step(bay(17, 10.1, 41.3, 41.8, 59.6), 7.26, buff);
      break;
    case 407246897:
      step(bay(7, -17.4, 21.2, 5, 29.3), 9.48, brown);
      step(bay(24, 8.6, 34.2, 1, 10.7), 7.04, clay);
      break;
  }
  return true;
}
