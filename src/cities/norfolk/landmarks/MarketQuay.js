// Waterside's river-facing seating and open stage. Both banks turn
// through the same angle as the stepped stone in the marina views.
// https://www.virginia.org/blog/post/wanderlove-williamsburg-norfolk/
import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';

function seating(mass, shadows, { seats, tiers, tread }) {
  for (const { line, strip } of seats) {
    // Each nosing follows both legs through the mitre. A dark inset
    // under the lip separates the large warm aggregate treads.
    for (let i = 0; i < tiers; i++) {
      const a = i * tread, b = a + tread, y = (i + 1) * 0.32;
      mass.block(strip(a + 0.035, b), { top: y - 0.09, tone: t.cornice, edges: false });
      mass.block(strip(a + 0.05, b), { base: y - 0.09, top: y - 0.065, tone: t.roofs[1], edges: false });
      mass.block(strip(a, b), { base: y - 0.065, top: y, tone: t.precast, roof: t.lintel, soffit: true, edges: false });
      const front = line(a), back = line(b);
      for (let j = 0; j < 2; j++) {
        const lip = face(mass, front[j], front[j + 1]);
        const seat = face(mass, back[j], back[j + 1]);
        for (let k = 1; k < 5; k++) {
          const joint = face(mass, lip.point(k * lip.length / 5), seat.point(k * seat.length / 5));
          joint.band(0, joint.length, y - 0.01, y + 0.005, 0.012, t.cornice, -0.012);
        }
      }
    }
    // The shadow fan needs convex contours. Split it at the mitre.
    for (let i = 0; i < 2; i++) {
      const pad = d => {
        const ring = strip(-d, tiers * tread + d);
        return [ring[i], ring[i + 1], ring[4 - i], ring[5 - i]];
      };
      shadows.patch(0, STREET, 0, 0, [[pad(0), 0.46], [pad(0.23), 0.18], [pad(0.72), 0]]);
    }
  }
}

// A low white canopy over a flush paved apron. The four bearings
// leave a clear path through the middle all the way to the quay.
export function marketStage(mass, shadows, quay) {
  seating(mass, shadows, quay);
  const { at, rect, feet, bases } = quay;
  const eave = 4.21, peak = 5.62;
  const canopy = rect(-4.68, 4.68, 10.88, 4.12);
  const ridge = rect(-1.38, 1.38, 7.6, 7.4);
  mass.loft(canopy, ridge, eave, peak, t.lintel, { cap: true });
  mass.block(canopy, { base: eave - 0.2, top: eave, tone: t.paint[0], soffit: true, edges: false });
  for (let j = 0; j < feet.length; j++) {
    const [x, d] = feet[j], [u, v] = feet[(j + 1) % feet.length];
    const post = at(x, d), next = at(u, v);
    mass.block(bases[j], { top: 0.27, tone: t.slate, edges: false });
    tube(mass, post, 0.26, post, eave, 0.094, t.silver);
    tube(mass, post, 3.83, next, 3.83, 0.062, t.slate);
    tube(mass, canopy[j], eave, ridge[j], peak, 0.051, t.silver);
    for (const [a, b] of [[x * 0.63, d], [x, d + (7.5 - d) * 0.52]]) {
      tube(mass, post, 2.91, at(a, b), 3.83, 0.055, t.silver);
    }
  }
  const pad = d => rect(-4.7 - d, 4.7 + d, 10.88 + d, 4.12 - d);
  shadows.patch(0, STREET, 0, 0, [[pad(-0.65), 0.36], [pad(0), 0.27], [pad(1.5), 0]]);
}

// Cut the paving around the flanks, with a continuous brick aisle
// through the seating. Keep all the stone bands flush with the walk.
export function stageCourt({ rect, seats, tiers, tread, at }, flags) {
  flags.shape(rect(-4.78, 4.78, 11.13, 3.86));
  for (const { line } of seats) {
    flags.ribbon(line(-0.38), 0.43, false);
    flags.ribbon(line(tiers * tread + 0.33), 0.42, false);
  }
  flags.shape([at(-4.38, 22.72), at(4.38, 22.72), at(3.74, 21.03), at(-3.74, 21.03)]);
  for (const side of [-1, 1]) {
    flags.ribbon([at(side * 2.21, 11.1), at(side * 2.21, 16.93), at(side * 4.38, 22.72)], 0.31, false);
  }
}
