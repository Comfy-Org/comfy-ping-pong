import { edgeFrame } from '../landmarks/Frontage.js';
import { FRONTAGE } from '../materials.js';
import { inletApron } from './BoulevardFrontage.js';
import { gutterPans } from './ChurchVerges.js';
import { curbReturn, eastGutter } from './EastCorners.js';
import { banks, panels } from './WalkRuns.js';

// Follow the two garden walks across the lawn. A single narrower run
// opens onto the back of the boulevard flags, clear of the street tree.
export function salterCourt({ grass, walks, salterEnds }, mass, { point }) {
  const { west, east } = salterEnds;
  if (!west || !east) return;
  grass.shape([point(5, -4.95), point(32, -4.95), east.corner, east.lawn, west.lawn, west.corner]);
  const cross = edgeFrame(west.end, east.end);
  const mid = cross.length / 2, half = 1.45 / 2;
  const foot = d => point(18.32 + d, -1.2);
  const head = d => cross.point(mid + d, half);
  const { length } = edgeFrame(foot(0), head(0));
  walks.ribbon([west.end, east.end], 2 * half);
  walks.ribbon([foot(0), cross.point(mid)], 2 * half, false);

  // Strike the control joints through both pale trowelled margins.
  // Leave the near margin open at the tee and flare the last flag
  // to the promenade. Cut the other end to meet the angled garden walk.
  function pour(at, start, end, open = false) {
    const count = Math.max(1, Math.round((end - start) / 1.6));
    const pitch = (end - start) / count;
    for (let i = 0; i < count; i++) {
      const l = start + i * pitch, r = l + pitch;
      function strip(near, far, tone) {
        const rim = d => [at(l + d, near), at(r - d, near), at(r - d, far), at(l + d, far)];
        mass.loft(rim(0.005), rim(0.012), 0, 0.016, tone, { cap: true });
      }
      const field = half - 0.14;
      if (!open) strip(half, field, FRONTAGE.lintel);
      strip(open ? half : field, -field, FRONTAGE.precast);
      strip(-field, -half, FRONTAGE.lintel);
    }
  }
  pour(cross.point, 0, mid - half);
  pour(cross.point, mid - half, mid + half, true);
  pour(cross.point, mid + half, cross.length);
  pour((t, d) => {
    const flare = Math.sign(d) * Math.max(0, 1 - t / 1.6) * 0.48;
    const far = head(d);
    return foot(d + flare).map((v, i) => v + (far[i] - v) * t / length);
  }, 0, length);
}

// Cap the exposed ends of the two medians. Strike the granite and
// the asphalt cut from the same arc to hide the square road shoulders.
function medianEnd({ borders, clay, crossingBed }, mass, a, b, reach) {
  const { point, length } = edgeFrame(a, b);
  const side = Math.sign(reach);
  const rim = Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI * i / 12;
    return point(length / 2 * (1 - Math.cos(angle)), reach * Math.sin(angle));
  });
  clay.shape(rim);
  banks(mass, borders, rim, 0, [-side]);
  // The street kerb beneath the paving is skew to the cut. Flare
  // the mask past both tangents to catch the ends of that strip.
  crossingBed.shape([...rim, point(length + 1.32), point(length + 1.32, side * 5),
    point(-1.32, side * 5), point(-1.32)]);
}

// Run the chapel curb through the tangent in one piece. Only the
// crossing and the far end drop to grade. The outer gutter fans out
// along the same mitres, stopping short of the tactile landing.
function chapelReturn(surfaces, mass, start, flags) {
  const { borders, clay, crossingBed, downtown, drains, shadows, walks } = surfaces;
  const bank = [[-7.97, -593.63], [62.03, -612.37]];
  const { point, length } = edgeFrame(...bank);
  const tip = point(-4.21);
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return start.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * tip[j] + t * t * bank[0][j]);
  });
  banks(mass, borders, [...arc, bank[1]], 0, [1]);
  const { stations } = borders.at(-1);
  const bend = stations.slice(0, -1);
  // Cover the square ends of both road ribbons beyond the curved toe.
  crossingBed.shape([...arc, point(0, -1.2), [-13.48, -590.96], bend[0](-1.2)]);
  // Keep the concrete under the shallow pans at grazing angles.
  walks.shape([point(0), point(length), point(length, -0.42), point(0, -0.42)]);
  for (let i = 1; i < bend.length; i++) {
    const a = bend[i - 1], b = bend[i];
    const rim = d => [a(-d), b(-d), b(d - 0.42), a(d - 0.42)];
    mass.loft(rim(0.004), rim(0.014), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  }
  const first = drains.length;
  eastGutter(surfaces, mass, shadows, drains, ...bank, 1, 0);
  const inlets = drains.slice(first);
  gutterPans(mass, bank, 1, 0, inlets);
  for (const inlet of inlets) inletApron(mass, inlet);

  // Keep the ramp head in herringbone. Beyond the first bend, fit
  // the outer file of concrete between the two existing brick courses.
  // The footway converges on the curb, so project each joint separately.
  const along = ([x, z]) => ((x - bank[0][0]) * (bank[1][0] - bank[0][0]) +
    (z - bank[0][1]) * (bank[1][1] - bank[0][1])) / length;
  const edge = (i, end) => {
    const { at, turn, half, length } = flags[i];
    const next = flags[end ? i + 1 : i - 1];
    const cut = next ? Math.tan((turn - next.turn) / 2) : 0;
    return at((end ? length : 0) - half * cut, -half);
  };
  const corner = flags[0];
  const head = corner.at(0, 0), toe = corner.at(corner.length, 0);
  clay.shape([...arc, point(along(edge(0, true))), toe, head]);
  clay.shape([[-12.94, -598.9], [-13.36, -602.18], [-7.36, -603.94],
    [-1.02, -605.86], [0.03, -604.86], toe, head]);
  for (let i = 1; i < flags.length; i++) {
    const { length, half, turn } = flags[i];
    const a = edge(i, false), b = edge(i, true);
    const back = edgeFrame(a, b);
    const at = (t, d) => {
      const inner = back.point(t * back.length / length);
      const outer = point(along(inner), 0.31);
      return inner.map((v, k) => v + (outer[k] - v) * (half - d) / (2 * half));
    };
    // Both ends already follow the bisectors of the inner walk.
    downtown.push({ at, length, turn, half, startCut: 0, endCut: i + 1 < flags.length ? 0 : undefined });
  }
}

// Use the road bearing through the survey join. The footway bows
// toward the gutter here, so drop the stones flush from the first
// joint until the path clears the curb again, about 75 m along.
function rowCurb({ borders, clay, crossingBed }, mass, bank) {
  const { point, length } = edgeFrame(...bank);
  clay.shape([...bank, point(length, -1.55), point(0, -1.05)]);
  crossingBed.shape([...bank, point(length, 1.55), point(0, 1.55)]);

  // Carry the pan joints across the bevelled granite and keep the
  // brick border on the same line behind all three sections.
  const pitch = length / Math.round(length / 1.55);
  const last = Math.ceil(75 / pitch);
  const station = i => d => point(i * pitch, -d);
  banks(mass, borders, [bank[0], point(pitch)], 0, [-1]);
  borders.push({ stations: [station(1), station(last)], width: 0.31 });
  for (let i = 1; i < last; i++) {
    const l = i * pitch, r = l + pitch;
    const rim = d => [point(l + d, -d), point(r - d, -d), point(r - d, d - 0.31), point(l + d, d - 0.31)];
    mass.loft(rim(0.006), rim(0.016), 0, 0.018, FRONTAGE.lintel, { cap: true });
  }
  banks(mass, borders, [point(last * pitch), bank[1]], 0, [-1]);
}

export function salterCorners(surfaces, mass, across, [start, end], { westBank, width, rowBank }, chapelFlags) {
  const { borders, clay, crossingBed, downtown, drains, grass, landings, shadows } = surfaces;
  const curb = (line, side) => banks(mass, borders, line, 0, [side]);

  // The western island has a through ramp. Keep the two shoulders
  // outside its full width, including the flare at the last stripe.
  const left = [-25.76, -579.3], right = [-26.05, -574.73];
  const half = 1.74;
  curb([left, across(start, -half)], -1);
  curb([right, across(end, -half)], 1);
  clay.shape([left, across(start, half), across(end, half), right]);
  medianEnd(surfaces, mass, across(start, half), across(end, half), 2.14);
  const a = [-8.03, -585.86], b = [-7, -579.89];
  medianEnd(surfaces, mass, a, b, -2.78);
  clay.shape([a, [-4.91, -585.96], [-6.14, -584.89], [-6.59, -582.3], [-5.36, -581.12], b]);

  // The skewed crossings share two ramp heads. Take the ends of
  // the kerbs from the actual landing corners, clear of the paint.
  const lips = id => landings.filter(r => r.crossing === id).map(({ at, length, width }) =>
    (side, clearance = 0.15) => at(length, side * (width / 2 + clearance)));
  const [shop, chapel] = lips(1303756587);
  const [south, north] = lips(1303756589);
  const [court, row] = lips(1303756592);
  curb([[-28.56, -589.78], south(-1)], 1);
  curbReturn(surfaces, mass, south(1), [-19.46, -592.13], shop(-1));
  curb([shop(1), [-20.63, -598.17]], 1);
  curb([chapel(-1), [-13.32, -600.75]], -1);
  chapelReturn(surfaces, mass, chapel(1), chapelFlags);
  curb([[-24.17, -567.47], north(1)], -1);
  // The two transverse ramps run alongside the boulevard. Set
  // the full curb outside the long edge of each ramp, then taper
  // back to the existing bank after the last flag.
  const west = [[-19.46, -569.43], court(1, 0.46)];
  const east = [row(-1, 0.44), [-4.76, -573.12], [-3, -573.23]];
  clay.shape([...west, court(1, 0), north(-1, 0)]);
  crossingBed.shape([north(-1, 0), ...west, [-17, -571], [-20.14, -570.9]]);
  clay.shape([...east, [-3.24, -572.65], row(-1, 0)]);
  curb(west, -1);
  curb([court(-1), [-15.77, -563.95]], -1);
  curb(east, -1);
  curb([row(1), [-7.24, -555.82]], 1);

  // Carry the brick behind the dropped kerbs, across the wedges
  // left by the different bearings of the mapped footway and road.
  clay.shape([[-21.12, -565.4], [-16.55, -566.76], [-15.78, -563.94],
    [-14.83, -555.91], [-18.74, -555.75], [-20.44, -561.28]]);
  clay.shape([row(1, 0), [-3.08, -569.4], [-2.38, -560.95],
    [-3.53, -560.74], [-5.46, -559.14], [-7.24, -555.82]]);
  grass.shape([[-13.6, -601.97], [-7.36, -603.94], [-9.15, -610.57], [-15.1, -611.45]]);
  grass.shape([[-7.84, -568.32], [8.18, -571.86], [13.02, -554.25],
    [15.83, -545.43], [2.98, -543.01], [-4.06, -541.32], [-7.24, -555.82]]);

  // Pick up both existing paths from the row houses before the
  // ramps. The west link meets the path behind the street tree.
  panels(downtown, [[-23.14, -558.44], [-17.19, -559.36]], 1.52);
  panels(downtown, [[-3.57, -570.76], [-2.61, -561.02], [5.82, -561.87]], 1.92);

  rowCurb(surfaces, mass, rowBank);

  // Seat the remaining inlets in the outer gutters, on the long straight
  // sections where the grates stay out of the ramps and zebra bars.
  for (const [bank, span] of [[westBank, width], [rowBank, 0]]) {
    const inlets = [];
    eastGutter(surfaces, mass, shadows, inlets, ...bank, -1, span);
    gutterPans(mass, bank, -1, span, inlets);
    // The flared side of the casting faces the traffic on this bank.
    for (const [x, z, turn] of inlets) inletApron(mass, [x, z, turn + Math.PI]);
    drains.push(...inlets);
  }
  eastGutter(surfaces, mass, shadows, drains, [-28.56, -589.78], [-91.23, -573.07], -1, 0);
}
