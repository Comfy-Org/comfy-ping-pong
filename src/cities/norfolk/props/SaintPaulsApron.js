import { FRONTAGE } from '../materials.js';
import { carriagewayEdges } from '../Median.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { plan } from '../plan.js';
import { STREET } from '../landmarks/Podium.js';

// The boarding loop takes over at the first full-height joint.
export const pastEngineApron = at => at(0)[1] > 128;

// Work along the station wall. The walk changes direction beside
// the last engine bay and the road flares out towards the median.
// Intersect each transverse cut with both lines independently.
export function engineApron({ landings, walks }, p, ring, mass, kerbs, shadows) {
  const [x, z] = p(0, 0), [u, v] = p(1, 0);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const depth = ([a, b]) => (a - x) * (v - z) - (b - z) * (u - x);
  const profile = points => {
    const cuts = points.map(pt => [along(pt), depth(pt)]);
    return t => {
      let i = 1;
      while (i + 1 < cuts.length && t > cuts[i][0]) i++;
      const [a, lo] = cuts[i - 1], [b, hi] = cuts[i];
      return lo + (hi - lo) * (t - a) / (b - a);
    };
  };
  const path = id => plan.paths.find(w => w.id === id);
  const wood = path(1324742401), lawn = path(1324830691);
  const walk = profile([...wood.pts, lawn.pts[1]]);
  const inside = t => walk(t) + wood.width / 2;
  const outside = t => walk(t) - wood.width / 2;
  const edge = id => carriagewayEdges(plan.roads.find(r => r.id === id)).right;
  const north = edge(1055886016), south = edge(1477357010);
  const gutter = profile([...north.slice(1).reverse(), ...south.slice().reverse()].map(at => at(0)));

  // Wood's inlet and the boarding loop supply the adjoining stones.
  // Drop both ends into the drive and keep just one kerb along the lawn.
  const start = -3.04, end = 34.3;
  const station = t => d => p(t, gutter(t) + d);
  const first = [-19.98, -14.4, -8.46, start].map(station);
  const last = [station(end), south.findLast(pastEngineApron)];
  kerbs.ribbon(first.map(at => at(0.16)), 0.68, false);
  sidewalkCurb(mass, first, 0.32, false, true);
  sidewalkCurb(mass, last, 0.32, true, false);

  // Flush granite at the traffic edge. Match the sidewalk breaks
  // rather than running a diagonal pavement texture through the lip.
  const breaks = [start, along(wood.pts[1]), along(wood.pts[2]), end];
  for (let i = 1; i < breaks.length; i++) {
    const a = breaks[i - 1], b = breaks[i], n = Math.ceil((b - a) / 2.14);
    for (let j = 0; j < n; j++) {
      const l = a + j * (b - a) / n, r = a + (j + 1) * (b - a) / n;
      const strip = (front, back, gap) => {
        const at = (t, d) => p(t, gutter(t) + d);
        return [at(l + gap, back(l + gap) - gap), at(r - gap, back(r - gap) - gap),
          at(r - gap, front + gap), at(l + gap, front + gap)];
      };
      const heel = t => outside(t) - gutter(t);
      const sill = () => 0.28;
      // Continue the concrete beneath the bevels at distant views.
      walks.shape(strip(0, heel, 0));
      mass.block(strip(0, heel, 0), { top: 0.004, tone: FRONTAGE.recess, roof: FRONTAGE.roofs[1], edges: false });
      mass.loft(strip(0, sill, 0.004), strip(0, sill, 0.012), 0.004, 0.014, FRONTAGE.cornice, { cap: true });
      mass.loft(strip(0.28, heel, 0.004), strip(0.28, heel, 0.012), 0.004, 0.012,
        j % 3 ? FRONTAGE.masonry[4] : FRONTAGE.roofs[2], { cap: true });
    }
  }

  // Split at the jog in the station wall. The outer files follow
  // the jambs, with a threshold course across each group of bays.
  const jog = along(ring[5]);
  for (const [left, right, files, wall] of [
    [0, jog, 3, profile([ring[7], ring[6]])],
    [jog, along(ring[4]), 8, profile([ring[5], ring[4]])],
  ]) {
    const mid = (left + right) / 2, length = wall(mid) - inside(mid);
    const at = (run, side) => {
      const t = mid - side;
      const d = inside(t);
      return p(t, d + (wall(t) - d) * run / length);
    };
    landings.push({ at, length, width: right - left, files });
    const line = d => [at(length - d, (right - left) / 2), at(length - d, (left - right) / 2)];
    const shade = d => [...line(0), ...line(d).reverse()];
    shadows.patch(0, STREET, 0, 0, [[shade(0.022), 0.49], [shade(0.21), 0.17], [shade(0.65), 0]], 0.003);
  }

  // Cut the diagonal across the Wood lawn off at the inside of
  // both walks. Each side hits the boulevard at a different station.
  const shortcut = path(1324742432), cross = path(1324742402), branch = path(1324742433);
  const [a, b] = shortcut.pts;
  const dx = along(b) - along(a), dy = depth(b) - depth(a);
  const span = Math.hypot(dx, dy), length = span - 3.6;
  const slope = (along(b) - along(cross.pts[0])) / (depth(b) - depth(cross.pts[0]));
  const edgeAt = d => along(b) + cross.width / 2 + (d - depth(b)) * slope;
  const branchAt = profile(branch.pts);
  landings.push({ width: shortcut.width, length, at: (run, side) => {
    const t = along(a) - side * dy / span, d = depth(a) + side * dx / span;
    const hit = (inside(t) - d) / (dy - (inside(t + dx) - inside(t)));
    const finish = Math.min((edgeAt(d) - t) / (dx - slope * dy),
      (branchAt(t) - branch.width / 2 - d) / (dy - (branchAt(t + dx) - branchAt(t))));
    const fraction = hit + (finish - hit) * run / length;
    return p(t + dx * fraction, d + dy * fraction);
  } });

  // The path to the entrance meets the back of the through walk
  // at a slight angle. Terminate it at the first court flag.
  landings.push({ width: 2.55, length: 12, at: (run, side) => {
    const t = 43.56 - side, d = inside(t);
    return p(t, d + (3.87 - d) * run / 12);
  } });
}
