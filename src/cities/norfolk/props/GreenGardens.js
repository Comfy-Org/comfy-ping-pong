import { Color } from 'three';
import { FRONTAGE, flagColors, leafTints } from '../materials.js';
import { strips } from '../plan.js';
import { STREET } from '../landmarks/PodiumLevels.js';

const { bronze, cornice, masonry, precast, slate } = FRONTAGE;
const leaves = leafTints.map(c => new Color(c));
const flowers = flagColors.slice(2).map(c => new Color(c));

// Follow the two lawn corners facing the cinema. The outer face of
// each seat looks onto the gallery. Leave breaks by the lift and the
// porch and keep the entire paved strip outside the seats.
function beds() {
  const result = [];
  for (const side of [-1, 1]) {
    const x = side < 0 ? -46.56 : 1.68, z = 364.58, radius = 2.6;
    const run = (a, b, count) => Array.from({ length: count }, (_, i) => a + (b - a) * i / count);
    const corner = [
      ...run(354.58, z, 10).map(v => d => [x + side * (radius - d), v]),
      ...run(0, Math.PI / 2, 6).map(a => d =>
        [x + side * (radius - d) * Math.cos(a), z + (radius - d) * Math.sin(a)]),
      ...run(0, 6, 6).map(t => d => [x - side * t, z + radius - d]),
      d => [x - side * 6, z + radius - d],
    ];
    result.push({ side, cuts: corner });
    if (side > 0) {
      // Shorter returns either side of the two lawn entrances.
      result.push({ side, cuts: Array.from({ length: 9 }, (_, i) => d => [x - 9 - i, z + radius - d]) });
      result.push({ side, cuts: Array.from({ length: 9 }, (_, i) => d => [x + radius - d, 343.58 + i]) });
    }
  }
  return result;
}

const depth = 1.46;
// Crosscuts read from the seat edge into the lawn. Reverse the west
// return so the outside normals and the shadow contours agree.
function footprint({ side, cuts }, front, back) {
  const outline = [...cuts.map(c => c(front)), ...cuts.map(c => c(back)).reverse()];
  return side < 0 ? outline.reverse() : outline;
}

export function gardenFootprints(brick, shadows) {
  const colliders = [];
  for (const bed of beds()) {
    // Carry the existing brick apron under the overhanging caps.
    brick.shape(footprint(bed, -0.8, 0.18));
    colliders.push(...strips(footprint(bed, 0, depth), { step: 0.18, name: 'seat wall' }));
    // Use a separate convex patch at each joint so shade follows
    // the curved seat without filling the lawn inside its bend.
    for (let i = 1; i < bed.cuts.length; i++) {
      const pair = { side: bed.side, cuts: bed.cuts.slice(i - 1, i + 1) };
      const contour = d => footprint(pair, 0.04 - d, depth + d);
      shadows.patch(0, STREET, 0, 0, [[contour(0), 0.62], [contour(0.12), 0.22], [contour(0.45), 0]], 0.004);
    }
  }
  return colliders;
}

// Fold the leaves along their midribs. Outer blades spill towards
// the lawn, with shorter upright fans behind the stone seat.
function borderPlant(mass, x, z, size, seed, bloom) {
  const shade = leaves[4], soil = 0.255;
  const root = [x, soil, z, 0, 1, 0, shade];
  for (let j = 0; j < 13; j++) {
    const angle = seed + j * 2.4, u = Math.cos(angle), v = Math.sin(angle);
    const reach = size * (0.44 + 0.064 * j);
    const height = size * (1.35 - 0.056 * j + 0.2 * Math.sin(3 * angle));
    const at = (r, w, h, color) => [x + u * reach * r - v * size * w, soil + height * h,
      z + v * reach * r + u * size * w, u * 0.6, 0.8, v * 0.6, color];
    const blade = leaves[(seed + j) % leaves.length];
    const l = at(0.53, -0.24, 0.65, blade), r = at(0.53, 0.24, 0.65, shade);
    const ridge = at(0.55, 0, 0.91, leaves[3]), tip = at(1, 0, 1.3 - 0.08 * j, blade);
    for (const p of [root, ridge, l, root, r, ridge, l, ridge, tip, ridge, r, tip]) mass._corner(...p);
  }
  if (!bloom) return;
  // Open cups on the upper leaves, with alternating petal tips.
  for (let k = 0; k < 3; k++) {
    const a = seed + k * 2.1, height = soil + (1.25 + k * 0.13) * size;
    const cx = x + 0.095 * Math.cos(a), cz = z + 0.095 * Math.sin(a);
    const heart = [cx, height, cz, 0, 1, 0, flowers[0]];
    const foot = [cx, height - size, cz, 0, 1, 0, shade];
    const lip = i => {
      const t = a + i * Math.PI / 5, r = i % 2 ? 0.039 : 0.082;
      return [cx + r * Math.cos(t), height + 0.6 * r, cz + r * Math.sin(t), 0, 1, 0, bloom];
    };
    let last = lip(0);
    for (let i = 1; i <= 10; i++) {
      const next = lip(i);
      for (const p of [heart, next, last, foot, last, next]) mass._corner(...p);
      last = next;
    }
  }
}

export function gardenSeats(mass) {
  for (const bed of beds()) {
    const { cuts, side } = bed;
    const layer = (front, back, base, top, tone, roof = tone) =>
      mass.block(footprint(bed, front, back), { base, top, tone, roof, edges: false });
    layer(0.07, depth, 0, 0.24, bronze, cornice);
    layer(0.045, 0.52, 0.24, 0.34, masonry[0]);
    layer(0.07, 0.49, 0.34, 0.374, slate);
    layer(0.52, depth - 0.1, 0.24, 0.256, bronze);
    for (let i = 1; i < cuts.length; i++) {
      const at = (t, d) => {
        const [x, z] = cuts[i - 1](d), [u, v] = cuts[i](d);
        return [x + (u - x) * t, z + (v - z) * t];
      };
      // Three courses of running bond under the seat. Fit full
      // stretchers around the curve and turn the top row as headers.
      for (let row = 0; row < 4; row++) {
        const header = row === 3, count = header ? 8 : 4;
        const d = header ? 0.045 : 0.07, y = header ? 0.24 : 0.08 * row;
        for (let j = row % 2 && !header ? -0.5 : 0; j < count; j++) {
          const l = at(Math.max(j / count, 0) + 0.004, d);
          const r = at(Math.min((j + 1) / count, 1) - 0.004, d);
          const color = masonry[(i + Math.floor(j) + row) % 3 ? 2 : 0];
          mass.panel(side < 0 ? r : l, side < 0 ? l : r, y + 0.004, y + (header ? 0.096 : 0.076), color, 0.004);
        }
      }
      // Cut full seats and radial wedges from the same profile. A
      // slight wash on the pale cap leaves a dark V at each joint.
      const block = inset => {
        const l = 0.005 + inset, r = 1 - l;
        const ring = [at(l, inset), at(r, inset), at(r, 0.54 - inset), at(l, 0.54 - inset)];
        return side < 0 ? ring.reverse() : ring;
      };
      const seat = block(0);
      mass.loft(seat, seat, 0.374, 0.441, cornice, { soffit: true });
      mass.loft(seat, block(0.016), 0.441, 0.457, precast, { cap: true });

      // Stagger the two rows so planting closes over the soil in
      // the straight runs, tightening the spacing round each corner.
      for (let j = 0; j < 4; j++) {
        const seed = 4 * i + j;
        const [x, z] = at(0.17 + j * 0.22, j % 2 ? 1.13 : 0.79);
        const size = 0.32 + 0.065 * Math.sin(seed * 2.7);
        borderPlant(mass, x, z, size, seed, (i + j) % 4 ? null : flowers[i % flowers.length]);
      }
    }
  }
}
