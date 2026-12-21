import { FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Stations in metres from the first mapped node, measured along each
// crossing. Kerbs in order, including both edges of the median
// on divided approaches. The narrow divider south of Wood has no waiting area.
export const saintPaulsCuts = new Map([
  [1018874680, [3.69, 14.55, 19.15, 33.37]], // Bute
  [1018874681, [11.5, 19.15]],
  [1324742399, [3.85, 14.91, 20.4, 31.27]], // Hall to Wood
  [1324742398, [5.52, 16.41, 18.5, 32.97]],
  [1324742400, [4.92, 13.51]], // Wood
  [1478676483, [4.8, 21.05]], // Charlotte
  [1477357009, [3, 13.84, 20.28, 31.13]], // Freemason
  [1477357008, [3.38, 14.24, 19.48, 33.03]],
  [1477357006, [7.43, 15.05]],
]);

// Two ramps share each of the tight corners flanking the south
// boulevard crossing. Both run from the kerb towards the shared joint.
// Intersect their axes, then cut both brick borders on the bisector.
function joinRamps(a, b) {
  if (!a || !b) return;
  const [x, z] = a.at(0, 0), [u, v] = b.at(0, 0);
  const angle = b.turn - a.turn;
  const project = turn => ((u - x) * Math.sin(turn) + (v - z) * Math.cos(turn)) / Math.sin(angle);
  a.length = project(b.turn);
  b.length = project(a.turn);
  a.endCut = 1 / Math.tan(angle / 2);
  b.endCut = -a.endCut;
}

export function saintPaulsCrossings(paths, { walks, bars }, roadway, mass, shadows) {
  const plates = [], drains = [], aprons = [];
  const ramps = new Map();
  for (const { id, pts, width } of paths) {
    const cuts = saintPaulsCuts.get(id);
    if (!cuts) continue;
    const start = cuts[0], end = cuts.at(-1);
    const [x, z] = pts[0], [u, v] = pts.at(-1);
    const length = Math.hypot(u - x, v - z);
    const dx = (u - x) / length, dz = (v - z) / length;
    const turn = Math.atan2(dx, dz);
    const at = (t, side = 0) => [x + dx * t - dz * side, z + dz * t + dx * side];
    const span = (a, b, side) => [at(a, side), at(b, side)];

    // Terminate both rails at the outer faces of the first and last
    // bars. Vary the pitch a little to make up the exact lane width.
    function ladder(a, b) {
      // Cut back the skew gutter at the sill so no pale triangles
      // show through the first rung or between the bars at the last.
      roadway.ribbon(span(a, b), width + 0.16, false);
      const left = a + 0.28, right = b - 0.28, bar = 0.54;
      const intervals = Math.max(1, Math.round((right - left - bar) / 1.18));
      for (let i = 0; i <= intervals; i++) {
        const t = left + bar / 2 + (right - left - bar) * i / intervals;
        bars.ribbon([at(t, -width / 2), at(t, width / 2)], bar, false);
      }
      for (const s of [-1, 1]) {
        bars.ribbon(span(left, right, s * (width / 2 - 0.065)), 0.13, false);
      }
    }

    // Follow the crossing instead of cutting the slabs on the world
    // grid. AvenueSlabs measures its transverse offset to the left.
    function apron(a, b) {
      const direction = Math.sign(b - a);
      const run = { at: (d, left) => at(a + direction * d, -direction * left),
        half: width / 2, length: Math.abs(b - a), turn: Math.atan2(-direction * dz, direction * dx) };
      aprons.push(run);
      return run;
    }

    // A lowered sill and a bronze seat surround the existing three
    // tactile panels. Keep the lip below the 9 mm plate, including at
    // the refuge where the two thresholds face away from one another.
    function landing(t, sign, inside = 0) {
      const inset = (d, side) => at(t - sign * d, side);
      const frame = (a, b, half) => {
        const loop = [inset(a, -half), inset(b, -half), inset(b, half), inset(a, half)];
        return sign > 0 ? loop.reverse() : loop;
      };
      plates.push([...inset(0.44, 0), turn]);
      mass.block(frame(0.093, 0.787, 1.059), { holes: [frame(0.13, 0.75, 1.02).reverse()],
        top: 0.008, tone: FRONTAGE.bronze, roof: FRONTAGE.recess, edges: false });
      mass.block(frame(0, 0.092, 1.06), { top: 0.007, tone: FRONTAGE.cornice, roof: FRONTAGE.lintel, edges: false });

      // Splay the two end stones back into the brick borders. Where
      // the cross street walk meets the sill at Bute, Freemason and
      // Wood, set them flush with the sill instead of raising a lip.
      const flush = Math.min(t, length - t) < 2.2;
      for (const s of [-1, 1]) {
        const tail = s === inside ? 0.73 : 1.21;
        const cheek = d => {
          const loop = [[0.025 + d, 1.064 + d], [tail * 0.65 - d, 1.064 + d],
            [tail - d, 1.39 + d], [tail - d, 1.58 - d], [0.13 + d, 1.58 - d],
            [0.025 + d, 1.475 - d]].map(([along, across]) => inset(along, s * across));
          return sign === s ? loop.reverse() : loop;
        };
        mass.loft(cheek(0), cheek(flush ? 0.012 : 0.036), 0, flush ? 0.007 : 0.048,
          FRONTAGE.cornice, { cap: true });
        const [px, pz] = inset(0.44, s * 1.325);
        shadows.pad(px, STREET, pz, 0.53, 0.78, turn, flush ? 0.053 : 0.14, flush ? 0.16 : 0.49);
      }
    }

    // Jointed granite edges enclose the waiting area without taking
    // any width from the through-walk. Clip the exposed corners of
    // the two end blocks, keeping them back from the traffic lanes.
    function refuge(a, b) {
      apron(a, b);
      const start = a + 0.27, end = b - 0.27;
      const n = Math.round((end - start) / 1.12), step = (end - start) / n;
      for (const s of [-1, 1]) {
        const edge = width / 2 + 0.24;
        const [px, pz] = at((a + b) / 2, s * edge);
        shadows.pad(px, STREET, pz, 0.39, end - start, turn, 0.32, 0.62);
        for (let j = 0; j < n; j++) {
          const l = start + step * j + 0.009, r = l + step - 0.018;
          const block = d => {
            const inner = edge - 0.19 + d, outer = edge + 0.19 - d;
            const cutA = j === 0 ? 0.17 : 0.02, cutB = j === n - 1 ? 0.17 : 0.02;
            const ring = [[l + d, inner], [r - d, inner], [r - d, outer - cutB],
              [r - d - cutB, outer], [l + d + cutA, outer], [l + d, outer - cutA]]
              .map(([t, side]) => at(t, s * side));
            return s < 0 ? ring.reverse() : ring;
          };
          mass.loft(block(0), block(0.006), 0, 0.081, FRONTAGE.cornice);
          mass.loft(block(0.006), block(0.031), 0.081, 0.106, FRONTAGE.lintel, { cap: true });
        }
      }
    }
    // Keep a full slab under each plate, even where the mapped
    // crossing ends just behind the gutter at Bute.
    const depth = d => Math.max(1.72, Math.min(2.68, d - 0.75));
    const first = apron(start, start - depth(start));
    const last = apron(end, end + depth(length - end));
    ramps.set(id, { first, last, landing, start, end });
    walks.ribbon(span(0, start), width, false);
    walks.ribbon(span(end, length), width, false);
    if (cuts.length === 2) {
      ladder(start, end);
      continue;
    }
    const [, near, far] = cuts;
    if (far - near >= 3) {
      ladder(start, near);
      walks.ribbon(span(near, far), width, false);
      refuge(near, far);
      landing(near, -1);
      landing(far, 1);
      ladder(far, end);
    } else {
      roadway.ribbon(span(near - 1, far + 1), width + 0.54, false);
      ladder(start, end);
    }

    // Inlets and setback stop bars only on the approaching lanes.
    // The south Freemason crossing was surveyed in reverse.
    const wood = id === 1324742398;
    const side = wood ? 1 : -1;
    const a = wood ? far : start, b = wood ? end : near;
    bars.ribbon(span(a + 0.88, b - 0.88, side * 3.35), 0.38, false);
    drains.push([...at(wood ? end - 0.42 : start + 0.42, side * 2.38), turn]);
  }
  const south = ramps.get(1324742398);
  joinRamps(ramps.get(1478676483)?.last, south?.first);
  joinRamps(ramps.get(1324742400)?.last, south?.last);
  for (const { first, last, landing, start, end } of ramps.values()) {
    landing(start, 1, -Math.sign(first.endCut || 0));
    landing(end, -1, Math.sign(last.endCut || 0));
  }
  return { plates, drains, aprons };
}
