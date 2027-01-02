import { galleryInset } from './landmarks/StPauls.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { courtCurb, courtEdge } from './landmarks/RotundaBase.js';
import { gableBed } from './landmarks/FreemasonBend.js';
import { banks, panels } from './props/WalkRuns.js';
import { inletPanels } from './props/BoulevardWalk.js';
import { saintPaulsCuts } from './props/SaintPaulsCrossings.js';
import { STREET } from './landmarks/Podium.js';
import { garageBays, garageMouth, garageRamp } from './landmarks/ScopeGarage.js';
import { cornerStair, garageStair, exhibition } from './landmarks/ExhibitionCanopy.js';
import { sidewalkCurb, terraceCurb } from './PlazaApproach.js';
import { FRONTAGE, flagColors, leafTints } from './materials.js';
import { building, within } from './plan.js';
import { arenaGutter, medianIsland, medianSection, carriagewayEdges } from './Median.js';

// Stop the stone either side of the inlet. A bevelled bridge spans
// the recessed throat, with three narrow iron webs over the opening.
function inletKerb(a, b, half, mass) {
  const [x, z] = a(0, 0), [u, v] = b(0, 0);
  const length = Math.hypot(u - x, v - z);
  const at = (t, r) => [(x + u) / 2 + ((u - x) * t + (v - z) * r) / length,
    (z + v) / 2 + ((v - z) * t - (u - x) * r) / length];
  const throat = 0.39;
  const strip = (left, right, face, back) =>
    [at(left, face), at(right, face), at(right, back), at(left, back)];
  const jamb = (end, side, gap) => {
    const r = half - gap, t = side * throat;
    const pts = [end(-side * gap, r), at(t, r), at(t, -r), end(-side * gap, -r)];
    return side < 0 ? pts : pts.reverse();
  };
  for (const side of [-1, 1]) {
    const end = side < 0 ? a : b;
    mass.loft(jamb(end, side, 0.008), jamb(end, side, 0.014), 0, 0.072, FRONTAGE.cornice);
  }
  const recess = strip(-throat, throat, half - 0.095, 0.014 - half);
  mass.loft(recess, recess, 0, 0.072, FRONTAGE.tires);
  for (const t of [-0.2, 0, 0.2]) {
    const web = strip(t - 0.014, t + 0.014, half - 0.021, half - 0.096);
    mass.loft(web, web, 0, 0.072, FRONTAGE.slate);
  }
  const cap = d => [a(d, half - d), b(-d, half - d), b(-d, d - half), a(d, d - half)];
  mass.loft(cap(0.014), cap(0.026), 0.072, 0.106, FRONTAGE.precast, { cap: true, soffit: true });
}

// The northbound gutter is cast in the same lengths as the kerb.
// A narrow channel follows the stone, with a wider apron tapering
// back to the asphalt. Leave the grating and its seat in a full bay.
function gutterPan(a, b, half, mass, shadows) {
  const pan = (lo, hi, gap) => [a(gap, hi), b(-gap, hi), b(-gap, lo), a(gap, lo)];
  // Leave the painted shoulder continuous past the grates.
  const low = half + 0.062, edge = half + 0.18;
  mass.loft(pan(half - 0.01, low, 0.004), pan(half, low, 0.01),
    0, 0.009, FRONTAGE.roofs[1], { cap: true });
  mass.loft(pan(low, edge, 0.005), pan(low, edge - 0.022, 0.014),
    0, 0.016, FRONTAGE.cornice, { cap: true });
  // Let the contact line fade across the lip of the pour. The
  // underside shadow on the walk stays down at paving level.
  const band = w => pan(half - w, half + w, 0);
  shadows.patch(0, STREET, 0, 0, [[band(0.004), 0.62], [band(0.052), 0.23],
    [band(0.14), 0]], 0.017);
}

// Joint the existing curb line at its sampled stations. Use the
// bisector at each turn for both end faces so the 16 mm seams stay
// parallel, even along the flares. Leave the ramps entirely flush.
function sidewalkKerb(points, kerbs, mass, shadows, half = 0.16, gutter = 0.68, inlets = [], channel = false) {
  kerbs.ribbon(points, gutter, false);
  const ends = points.map(([x, z], i) => {
    const [a, b] = points[Math.max(0, i - 1)], [u, v] = points[Math.min(points.length - 1, i + 1)];
    const d = Math.hypot(u - a, v - b), dx = (u - a) / d, dz = (v - b) / d;
    return (t, r) => [x + dx * t + dz * r, z + dz * t - dx * r];
  });
  for (let i = 1; i < points.length; i++) {
    const a = ends[i - 1], b = ends[i];
    if (inlets.includes(i)) {
      inletKerb(a, b, half, mass);
    } else {
      // Drop the two terminal stones towards the crossing wings.
      // Keep the foot continuous through the sloping end faces.
      const strip = (r, gap, drop = 0) => {
        const l = gap + (channel && i === 1 ? drop : 0);
        const t = gap + (channel && i === points.length - 1 ? drop : 0);
        return [a(l, r), b(-t, r), b(-t, -r), a(l, -r)];
      };
      if (channel) gutterPan(a, b, half, mass, shadows);
      mass.loft(strip(half, 0), strip(half - 0.01, 0, 0.19), 0, 0.037, FRONTAGE.roofs[1], { cap: true });
      mass.loft(strip(half - 0.01, 0.008, 0.19), strip(half - 0.024, 0.018, 0.62), 0.037, 0.106,
        i % 4 ? FRONTAGE.cornice : FRONTAGE.precast, { cap: true });
    }
    const [x, z] = points[i - 1], [u, v] = points[i];
    // Keep the contact strip at the foot of the stone. Feather it
    // across the gutter without doubling the shade at every joint.
    const w = Math.hypot(u - x, v - z) / 2;
    const band = (r, gap) => [[gap - w, -r], [w - gap, -r], [w - gap, r], [gap - w, r]];
    shadows.patch((x + u) / 2, STREET, (z + v) / 2, Math.atan2(z - v, u - x),
      [[band(half - 0.01, 0.018), 0.67], [band(half + 0.034, 0.006), 0.29],
        [band(half + 0.16, 0), 0]], 0.002);
  }
}

// The straight retaining wall and the curved road leave a variable
// strip. Follow the actual outside lane to keep a continuous gutter
// and stop the raised edge before the Bute crossing and corner ramps.
function exhibitionWalk(bank, { brick, walks, grass, saintPauls, landings }, kerbs, mass, shadows) {
  const { point, along, stairs, start, end, run } = exhibition;
  const curb = bank.filter(at => {
    const [, z] = at(0.15);
    return z > -117 && z < -21;
  });
  // Carry the gutter from the far side of the crossing apron to
  // the exhibition frontage. Keep the short stair fan free of stands.
  const corner = bank.filter(at => at(0)[1] > -129 && at(0)[1] < -117);
  // Turn the kerb into the south flare of the Brambleton crossing.
  // Stop at the wing stone, clear of the full lowered threshold.
  const returnEdge = [...corner, curb[0]].map(at => at(0.15));
  returnEdge.unshift([72.31, -128.90], [72.52, -128.61]);
  sidewalkKerb(returnEdge, kerbs, mass, shadows, 0.16, 0.88, []);
  brick.shape([[69.7, -129.2], ...returnEdge, [71.48, -122.19]]);
  const rim = curb.map(at => at(0.15));
  const inlets = inletPanels(curb);
  sidewalkKerb(rim, kerbs, mass, shadows, 0.16, 0.88, inlets);
  // Dish the channel along the entire exhibition frontage. Keep
  // the curb edge continuous and taper the outside pour back to
  // the regular gutter at the two corners. Leave inlet pans open.
  for (let i = 1; i < curb.length; i++) {
    if (inlets.includes(i)) continue;
    const joint = (j, k, inset) => {
      const depth = Math.min(1, j / 4, (curb.length - 1 - j) / 4);
      const d = -0.26 - 0.21 * depth + inset;
      const p = curb[j](d), q = curb[k](d);
      return p.map((v, axis) => v + (q[axis] - v) * 0.006);
    };
    const pour = inset => [joint(i - 1, i, inset), joint(i, i - 1, inset), curb[i](0), curb[i - 1](0)];
    mass.loft(pour(0), pour(0.035), 0, 0.014, FRONTAGE.cornice, { cap: true });
  }
  // One-based panel numbers in traffic order. Pair the stands on
  // either side of the entrance and leave the stair and door fans clear.
  saintPauls.margins.push({ bank: curb, start: 0.31, end: 1.28, bins: [4, 19, 34, 49], racks: [11, 12, 41, 42] });
  // Continue the gutter to the garage curve, breaking the raised
  // stones at the Bute ramp and its inlet. The brick bed runs behind
  // the whole bend, under both approaches to the crossing.
  const tail = bank.map(at => at(0.15)).filter(([, z]) => z >= -21 && z < 3.8);
  sidewalkKerb([rim.at(-1), ...tail.filter(([, z]) => z < -6)], kerbs, mass, shadows);
  sidewalkKerb([...tail.filter(([, z]) => z > -1.1), [125.1, 3.8]], kerbs, mass, shadows);
  brick.shape([point(0, 0), point(1, 14.9), ...rim, ...tail, [125.1, 3.8],
    [124.21, 6.96], [117.4, 7.57], [112.6, 6.64], [109.4, 5.12], [105.88, -4.85],
    point(121.5, 0)]);
  // Roll the two lawn corners away from the stairs. Stay inside the
  // verge between the retaining wall and the through sidewalk.
  const curve = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, u = 1 - t;
    return point(...a.map((v, j) => v * u * u + 2 * b[j] * t * u + c[j] * t * t));
  });
  const lawnStart = cornerStair.t + cornerStair.width / 2 + 0.88;
  // The boulevard bows inwards here. Pull the verge behind the four
  // tree grates, including the wider stone surrounds by the stairs.
  for (const [l, r, a, b] of [[lawnStart, 41.1, 5.72, 3.52], [78.25, 111.1, 2.65, 3.84]]) {
    const lawn = [point(l, 0.74), point(r, 0.74),
      ...curve([r, b - 1.3], [r, b], [r - 2.4, b]),
      ...curve([l + 2.4, a], [l, a], [l, a - 1.3])];
    grass.shape(lawn);
    // Bend the curb around the lawns below the terrace. The open
    // ends drop away at the garden walls, short of the stair fans.
    const edge = lawn.slice(2);
    kerbs.ribbon([...lawn, lawn[0]], 0.32, false);
    sidewalkCurb(mass, terraceCurb(edge), 0.3);
  }
  // Project the inner edge of the boulevard walk onto the podium.
  // Splay the courses to follow it, without laying flags over the
  // through walk where the setback narrows at the southern stair.
  const westWalk = saintPauls.runs.filter(r => r.side === 1);
  const inner = westWalk.map(({ at, length, half }) => {
    const a = at(0, -half), b = at(length, -half);
    return { a, b, left: along(a), right: along(b) };
  });
  const mix = (a, b, u) => a.map((x, i) => x + u * (b[i] - x));
  const join = t => {
    // Extend the nearer segment through small gaps at the bends.
    const distance = s => Math.max(s.left - t, t - s.right, 0);
    const { a, b, left, right } = inner.reduce((p, q) => distance(p) <= distance(q) ? p : q);
    const f = (t - left) / (right - left);
    return mix(a, b, f);
  };
  const approach = (axis, width, base, flare = 0, edge = join, files = 2) => {
    const [x, z] = point(axis, base), [u, v] = edge(axis);
    const length = Math.hypot(u - x, v - z);
    const at = (t, d) => {
      // Start square to the last tread. Fan both halves to the walk,
      // sharing the centre joint all the way to the granite sill.
      const a = point(axis - d, base), b = edge(axis - d * (1 + 2 * flare / width));
      return mix(a, b, t / length);
    };
    landings.push({ at, width, length, files });
  };
  const splay = 1.1;
  for (const { t, width } of stairs) {
    approach(t, width, run, splay);
  }
  // Fan the last slab clear of the tree grate. The inner sidewalk
  // changes bearing here, so fit the two ends to their own segments.
  approach(garageStair.t, garageStair.width, garageStair.run, 0.26, join, 3);

  // Return the landing along the inside of the walk to the Bute
  // crossing. Make the outer corners follow the sidewalk bank
  // and ease the inner border around the grove, one slab at a time.
  const wing = garageStair.width / 2 + 0.52;
  const stop = inner.find(s => s.left < garageStair.t && s.right > garageStair.t);
  const finish = stop.right - garageStair.t;
  const margin = t => 3.24 + 1.62 * (1 - t / finish) ** 2;
  const returnWalk = (t, d) => {
    const station = garageStair.t + wing + t;
    const next = point(station, margin(wing + t));
    return mix(next, join(station), 0.5 + d / 3.6);
  };
  landings.push({ at: returnWalk, width: 3.6, length: finish - wing });

  // Carry the stair landing around the last planted corner. Narrow
  // the flags towards the driveway and leave a brick margin along
  // the gutter. The first row shares both corners with the return.
  const fanLength = 9.2;
  const driveWalk = (t, d) => {
    const u = t / fanLength, v = d / 3.6 + 0.5;
    const from = returnWalk(finish - wing, d);
    const to = [115.63 + 4.42 * v, 6.62 + 0.32 * v];
    return mix(from, to, u);
  };
  landings.push({ at: driveWalk, width: 3.6, length: fanLength, files: 3 });
  walks.shape([driveWalk(0, -1.8), driveWalk(0, 1.8),
    driveWalk(fanLength, 1.8), driveWalk(fanLength, -1.8)]);

  // Cut a separate pair of flags to each aisle of the corner stair.
  // The far sill follows the skew sidewalk, leaving the signal and
  // first tree in the brick margin on opposite sides of the apron.
  const aisle = cornerStair.width / 2;
  approach(cornerStair.t + aisle / 2, aisle, cornerStair.run);

  // Sweep the Brambleton walk around the signal. The last full slab
  // and its granite band share a straight edge with the north aisle.
  const span = 8.3, width = 3.2, bend = (span - 0.3) * 4 / 5;
  const fan = (t, d) => {
    const u = Math.min(t, bend) / span, v = d / width + 0.5;
    const x = 66.55 + 3.15 * v, z = -129.79 + 0.59 * v;
    const end = westWalk[0].at(0, (2 * v - 1) * westWalk[0].half);
    const sway = (1.92 - 0.31 * v) * Math.sin(Math.PI * u) ** 2;
    const pos = [x + (end[0] - x) * u + sway, z + (end[1] - z) * u];
    return t > bend ? mix(pos, end, (t - bend) / (span - bend)) : pos;
  };
  landings.push({ at: fan, width, length: span });
  const side = d => [...Array.from({ length: 5 }, (_, i) => fan(i * bend / 4, d)), fan(span, d)];
  walks.shape([...side(-width / 2), ...side(width / 2).reverse()]);
  const turn = fan(bend, -width / 2), joint = fan(span, -width / 2);
  const northEdge = t => {
    const u = (cornerStair.t - t) / (aisle / 2);
    return u < 1 ? mix(join(cornerStair.t), joint, u) : mix(joint, turn, u - 1);
  };
  approach(cornerStair.t - aisle / 2, aisle, cornerStair.run, 0, northEdge);

  // A continuous scored forecourt between the stair fans. Keep a
  // square clay bed around each pier and run the door aisle through
  // to the walk. Align the two cross aisles with the plinth faces.
  const mid = (start + end) / 2, pitch = (end - start) / 4;
  const bed = 1.18, behind = 2.58, front = behind + 2 * bed;
  approach(mid, 2 * (pitch - bed), .18, 0, join, 6);
  for (const side of [-1, 1]) {
    const axis = mid + side * pitch;
    approach(axis, 2 * bed, .18, 0, t => point(t, behind));
    approach(axis, 2 * bed, front);

    // Follow the inner cheek up to the toe, then share the actual
    // diagonal edge of the adjoining stair ramp out to the sidewalk.
    const inside = axis + side * bed;
    const stair = stairs[side < 0 ? 0 : 1];
    const cheek = stair.t - side * stair.width / 2;
    const lip = cheek - side * splay;
    const width = Math.abs(inside - cheek);
    const from = point(inside, run), to = join(inside);
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const across = d => .5 - side * d / width;
    const wall = side < 0 ? start : end;
    approach((inside + wall) / 2, Math.abs(wall - inside), .18, 0, t => point(t, run), 3);
    landings.push({ width, length, files: 3, at(t, d) {
      const u = across(d);
      return mix(point(inside + (cheek - inside) * u, run), join(inside + (lip - inside) * u), t / length);
    } });
  }
}

// Split long straights without moving the sampled bends. Run with
// asphalt on the right so the gutter always falls into the road.
function approachKerb(points, kerbs, mass, shadows) {
  const stones = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const { length, point } = edgeFrame(points[i - 1], points[i]);
    const count = Math.ceil(length / 1.85);
    for (let j = 1; j <= count; j++) stones.push(point(length * j / count));
  }
  sidewalkKerb(stones, kerbs, mass, shadows, 0.16, 0.68, [], true);
}

// The angled front walk and the court path stop just shy of the
// jambs. Set the last pour square to each opening, leaving the side
// approach flush. Pick up the two door stiles in the paving joints.
function clubhouseAprons(mass, shadows) {
  const { ring } = building(893883329);
  const front = edgeFrame(ring[5], ring[6]), court = edgeFrame(ring[1], ring[2]);
  const apron = ({ point }, x, width, depth) => {
    const half = width / 2;
    const slab = (l, r, a, b, inset) => [
      point(x + l + inset, b - inset), point(x + r - inset, b - inset),
      point(x + r - inset, a + inset), point(x + l + inset, a + inset),
    ];
    const bed = slab(-half, half, 0, depth, 0);
    mass.loft(bed, bed, 0, 0.013, FRONTAGE.roofs[1], { cap: true });
    for (const [l, r] of [[-half, -1], [-1, 1], [1, half]]) {
      for (const [a, b] of [[0, depth - 0.28], [depth - 0.28, depth]]) {
        const flag = d => slab(l, r, a, b, d);
        mass.loft(flag(0.004), flag(0.012), 0.013, 0.022, FRONTAGE.precast, { cap: true });
      }
    }
    const shade = d => slab(-half, half, -0.2, 0.055, -d);
    shadows.patch(0, STREET, 0, 0, [[shade(0), 0.56], [shade(0.12), 0.21], [shade(0.46), 0]], 0.025);
  };
  apron(front, front.length / 2, 4.46, 1.69);
  apron(court, court.length - 2.25, 3.68, 1.82);

  // Tuck low planting between the existing hedge ends and the walk.
  for (const x of [-0.11, front.length + 0.11]) {
    vergePlanting(mass, shadows, (t, d) => front.point(x + t, 0.54 + d), 0.64, 0.36, x);
  }
  gableBed(mass, shadows, court.point, 0.28, 3.43);
  const turn = edgeFrame(ring[2], ring[3]);
  gableBed(mass, shadows, turn.point, 0.38, turn.length - 0.37);
}

// Close the aisle between the three boulevard wings. The next pair
// of kerbs starts at the fifth bend. At the blind end turn the gutter
// back on itself before it reaches the diagonal footway.
function apartmentCourt({ pts, width }, { brick, walks, borders, downtown, lotSegments }, kerbs, mass, shadows, turf) {
  const { point } = edgeFrame(pts[0], pts[1]);
  const r = width / 2 + 0.16, centre = r + 0.28;
  const arc = Array.from({ length: 13 }, (_, j) => {
    const angle = j * Math.PI / 12;
    return point(centre - r * Math.sin(angle), r * Math.cos(angle));
  });
  const sides = [];
  banks(mass, sides, [point(centre), ...pts.slice(1, 6)], width, [1, -1], false);
  const [north, south] = sides.map(b => b.stations.slice(1).map(at => at(0.16)));
  const rim = [...north.reverse(), ...arc, ...south];
  approachKerb(rim, kerbs, mass, shadows);
  banks(mass, borders, rim, 0.32, [-1], false);
  // Cover the end of the stock asphalt ribbon with a level apron.
  // The two long strips of lawn finish at the original building line.
  walks.shape([...arc, point(-3.1, -r), point(-3.1, r)]);
  const path = id => lotSegments.paths.find(s => s.road.id === id).road;
  const spine = path(1324742407), bute = path(1324742408), wood = path(1324742404);
  const [southEnd, northEnd] = spine.pts;
  turf.shape([northEnd, [240.6, -14.1], [251.4, -12.1], [253, 11], [214.4, 34.8], southEnd]);
  // Terminate the brick at the walk instead of leaving a wedge of
  // bare ground behind it where the clubhouse is set farther back.
  brick.shape([northEnd, southEnd, wood.pts.at(-1), [200, 39], [186, 15], [190, 8]]);
  panels(downtown, spine.pts, spine.width);
  const junction = edgeFrame(bute.pts[0], bute.pts[1]);
  panels(downtown, [junction.point(spine.width / 2), ...bute.pts.slice(1, 3)], bute.width);
  panels(downtown, wood.pts.slice(5), wood.width);
  clubhouseAprons(mass, shadows);
}

// The apartment walk bends around both ends of the block. The
// northbound gutter follows the tapered lane through to Wood Street.
// Leave the two diagonal crossings and the clubhouse ramp at grade.
function apartmentWalk(bank, { brick, walks, grass, saintPauls, borders, downtown, lotSegments }, kerbs, mass, shadows, asphalt) {
  const run = bank.filter(at => {
    const [, z] = at(0.15);
    return z > 20 && z < 59;
  });
  saintPauls.margins.push({ bank: run, start: 0.29, end: 2.15 });

  // The sidewalk separates from the lane at Bute. Follow the taper
  // back to the crossing, stopping beside the flat landing rather than
  // carrying a raised stone across it.
  const taper = bank.filter(at => at(0.15)[1] <= 20 && at(0.15)[1] > 6);
  const gutter = [run.at(-1), ...taper].map(at => at(0.15));
  // Close the gap from the last lane sample to the Bute ramp. Keep
  // the back of the stone outside the full width of the tactile sill.
  const path = id => lotSegments.paths.find(s => s.road.id === id).road;
  const crossing = path(1018874681);
  const sill = edgeFrame(crossing.pts[0], crossing.pts.at(-1)).point;
  const cut = saintPaulsCuts.get(crossing.id).at(-1);
  const foot = sill(cut + 0.16, -crossing.width / 2 - 0.17);
  const bendAt = sill(cut + 3.24, -crossing.width / 2 - 0.2);
  const last = gutter.at(-1);
  for (let i = 1; i <= 4; i++) {
    const t = i / 4, u = 1 - t;
    gutter.push(last.map((v, k) => u * u * v + 2 * t * u * bendAt[k] + t * t * foot[k]));
  }
  walks.shape([...gutter, sill(cut, crossing.width / 2), sill(cut + 2.68, crossing.width / 2), run.at(-1)(2.15)]);

  // Ease the change in lane width into the Wood crossing. The stone,
  // asphalt and paving follow the same curve between the last pair
  // of lane samples and the dropped corner.
  const start = run[0](0.15), end = [200.25, 69.15];
  const tangent = edgeFrame(run[1](0.15), start);
  const control = tangent.point(tangent.length + 3.8), approach = [197.24, 64.91];
  const lip = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, u = 1 - t;
    return start.map((v, k) => u * u * u * v + 3 * u * u * t * control[k]
      + 3 * u * t * t * approach[k] + t * t * t * end[k]);
  });
  // Run one continuous set of mitres from the Wood sill to Bute.
  // The drains were measured from the start of the straight bank.
  const approachBays = lip.length - 1;
  const stones = [...lip.slice(1).reverse(), ...run.map(at => at(0.15)), ...gutter.slice(1)];
  sidewalkKerb(stones, kerbs, mass, shadows, 0.16, 0.68,
    inletPanels(run).map(i => i + approachBays), true);
  // Score both turning margins from the back of the clay border.
  // Use the curb joints for each flag and let the diagonal through
  // slabs trim the widening margin. Only the straight run has drains.
  for (const [edge, side, reach] of [[gutter, -1, 0.74], [lip, 1, 1.62]]) {
    banks(mass, borders, edge, 0.32, [side], false);
    const { stations } = borders.at(-1);
    const bank = side === 1 ? stations.slice().reverse() : stations;
    saintPauls.margins.push({ bank, start: 0.22, end: reach, inlets: [] });
  }
  walks.shape([...lip, [202.2, 67.76], [196.9, 59.18], run[0](2.15)]);

  // South edge of Bute and north edge of Wood. Roll the kerb back
  // from the narrow part of the sidewalk beside the eastern porches.
  const buteRoad = lotSegments.roads.find(s => s.road.id === 20599141).road;
  const bute = [[164.5, -3.14], [189.2, -19.0], [201.4, -26.99], [209.96, -31.65],
    [215.38, -34.59], [223.8, -38.44], [230.4, -40.49], [240.2, -43.26],
    edgeFrame(buteRoad.pts[7], buteRoad.pts[8]).point(0, -buteRoad.width / 2 + 0.16)];
  // Carry the Wood turn from the crossing into the mapped road.
  // Use the lane normals on the bend so the gutter follows the arc.
  const woodRoad = lotSegments.roads.find(s => s.road.id === 20608391).road;
  const bend = woodRoad.pts.slice(4, 11).reverse();
  const offset = (line, d) => line.map(([x, z], i) => {
    const [a, b] = line[Math.max(0, i - 1)], [u, v] = line[Math.min(line.length - 1, i + 1)];
    const scale = d / Math.hypot(u - a, v - b);
    return [x + (v - b) * scale, z - (u - a) * scale];
  });
  asphalt.shape([...offset(lip, -0.34), [196.32, 73.36], [190.46, 64.96], [188.55, 62.18]]);
  const wood = [[209.96, 70.87], [210.83, 69.72], [212.32, 68.46], [213.6, 67.4],
    ...offset(bend, woodRoad.width / 2).slice(1, -1),
    edgeFrame(woodRoad.pts[4], woodRoad.pts[3]).point(0, 4.11)];
  const returnBute = [[160.08, -0.51], [161.5, -1.28], ...bute];
  for (const edge of [returnBute, wood]) {
    const sign = edge === wood ? -1 : 1;
    approachKerb(edge === wood ? edge.slice().reverse() : edge, kerbs, mass, shadows);
    banks(mass, borders, edge, 0.32, [-sign], false);
    // Close the lane against the stone channel. Both streets run
    // west to east here, with the gardens on opposite sides.
    const centre = edge === wood ? bend : buteRoad.pts.slice(2, 8);
    asphalt.shape([...offset(edge, sign * 0.36), ...centre.slice().reverse()]);
    if (edge === wood) walks.shape([...offset(wood, 0.16), ...offset(wood, 2.36).reverse()]);
  }

  // The Bute walk peels away from the street at the boulevard.
  // Follow the mapped turn around the lawn and meet the five porches.
  const { pts, width } = path(400696246);
  panels(downtown, pts.slice(8, 22), width);
  for (const id of [1324742411, 1324742412, 1324742413, 1324742414, 1324742415]) {
    const spur = path(id);
    const { point, length } = edgeFrame(...spur.pts);
    panels(downtown, [point(width / 2), point(length)], spur.width);
  }
  // The Wood links stop in the lawn. Finish them at the door centres,
  // leaving Posey Lane's through slabs uninterrupted at each junction.
  for (const [id, end] of [[1324742418, [227.21, 43.35]], [1324742419, [236.78, 38.51]],
    [1324742420, [246.13, 32.57]], [1324742421, [253.01, 29.11]]]) {
    const spur = path(id);
    const { point } = edgeFrame(spur.pts[0], end);
    walks.ribbon([spur.pts[0], end], spur.width, false);
    panels(downtown, [point(width / 2), end], spur.width);
  }
  walks.shape([...bute.slice(1), ...pts.slice(6, 15), [189.9, -17.1]]);

  // Keep the direct walk off the crossing as well. Start the scored
  // flags beyond the tactile landing and run parallel to the gutter.
  const { point, length } = edgeFrame(bute[0], bute[1]);
  const shortcut = [point(-6.4, -1.43), point(length + 0.35, -1.43)];
  walks.ribbon(shortcut, width, false);
  panels(downtown, shortcut, width);
  grass.shape([bute[0], bute[1], [189.9, -17.1], pts[14], pts[17], pts[18], [163.1, 0.4]]);

  // Brick aprons under the walks, with open lawn strips between the
  // walls and the road. The existing paths cut through to every door.
  brick.shape([...bute, [259, -29], [214, 6], [175, 25], [166, 18], [159.3, 3]]);
  brick.shape([[166.6, 13], [181.7, 8.9], [211, 47], [253, 18], [265, 31.6],
    ...wood.slice().reverse(), [204, 71.93], [198, 65.1]]);
  grass.shape([[163.1, 0.4], [180.9, -11.1], [189, -15.35], [195.1, -17.25],
    [210, -26.8], [225.1, -36.2], [237, -39.4], [240.3, -38.8],
    [240.1, -32.1], [225, -17], [197.2, -1.1], [190.6, 4.9], [185, 12.6],
    [171.05, 15.35], [169.9, 12.1], [167.9, 10.1]]);
  grass.shape([[169.3, 15.24], [172.2, 12.7], [205, 52], [201.92, 64.18],
    [200.28, 63.36], [169.92, 19.31]]);
  grass.shape([[205.28, 56.7], [219, 45], [249, 24.8], [257, 28.6],
    [242.57, 38.6], [221.2, 55.4], [208.9, 65.08], [205.63, 65.71]]);
  // Bring the two porch walks up to the inner edge of the through
  // panels. Their final flags sit between the white porch supports.
  for (const [a, b] of [[[183.34, 40.45], [187.1, 37.8]], [[170.99, 22.89], [174.75, 20.24]]]) {
    const { point, length } = edgeFrame(a, b);
    const path = [point(1.2), point(length + 0.35)];
    walks.ribbon([a, path[1]], 2.26, false);
    panels(downtown, path, 2.26);
  }
  // Tuck the concrete bed beneath the entry flags. Leave the clay
  // edge exposed right up to the mitre behind the Wood ramps.
  const entry = edgeFrame(...path(1324742416).pts).point;
  walks.shape([[201.98, 65.29], [202.04, 55.43], entry(9.1, -1.7),
    entry(4.08, -1.7), [205.8, 66.2]]);
}

// Use the curb mitres for both ends of each planted median. The
// first straight joint on each bank closes the fan short of the turf.
function medianFan(mass, walks, joints, tip) {
  const { roofs, cornice, masonry, precast } = FRONTAGE;
  const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const joint = offset => joints[(tip + offset + joints.length) % joints.length];
  const rim = Array.from({ length: 15 }, (_, i) => joint(7 - i));
  const bed = rim.map(at => at(0.15));
  // Round the turf into the last two metres of paving. Follow the
  // straight curb joints on both sides, even where the lanes diverge.
  const back = t => mix(bed.at(-1), bed[0], t);
  const curve = (inset, rise) => Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI * i / 12, t = (1 - Math.cos(angle)) / 2;
    const edge = mix(joint(-8)(inset), joint(8)(inset), t);
    return mix(edge, back(t), rise * Math.sin(angle));
  });
  const lawn = curve(0.15, 0.74);
  // Turn a second clay course round the turf. Narrow the chord at
  // the shoulders and draw the crown back one brick into the lawn.
  const edging = curve(0.36, 0.64);
  const outline = [...bed, lawn[0], ...edging, lawn.at(-1)];
  walks.shape(outline);
  mass.block(outline, { top: 0.043, tone: roofs[1], roof: roofs[1], edges: false });

  // Fit the clay soldiers to each chord, leaving the joint over
  // the curb cut. Each stone draws back again at its top arris.
  const course = (a, b, c, d, count, color) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const depth = Math.hypot(d[0] - a[0], d[1] - a[1]);
    const at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v);
    for (let j = 0; j < count; j++) {
      const tile = gap => {
        const l = j / count + gap / length, r = (j + 1) / count - gap / length;
        const s = gap / depth;
        return [at(l, s), at(r, s), at(r, 1 - s), at(l, 1 - s)];
      };
      mass.loft(tile(0.004), tile(0.01), 0.043, 0.061, color(j), { cap: true });
    }
  };
  const field = rim.map(at => at(0.36));
  // Square off the last two soldiers against the back course. A
  // normal offset here would leave a wedge of exposed bedding.
  const inset = 0.21 / Math.hypot(bed[0][0] - bed.at(-1)[0], bed[0][1] - bed.at(-1)[1]);
  field[0] = back(1 - inset);
  field[field.length - 1] = back(inset);
  const soldiers = (outer, inner) => {
    for (let i = 1; i < outer.length; i++) {
      const [x, z] = mix(outer[i - 1], inner[i - 1], 0.5);
      const [u, v] = mix(outer[i], inner[i], 0.5);
      const n = Math.round(Math.hypot(u - x, v - z) / 0.116);
      course(outer[i - 1], outer[i], inner[i], inner[i - 1], n, j => masonry[(i + j) % 3]);
    }
  };
  soldiers(bed, field);
  soldiers(edging, lawn);

  // Carry the radial joints into a single half-round centre stone.
  // The four straight flags behind it follow the skew of the drive.
  const arc = field.slice(1, -1);
  const centre = mix(arc[0], arc.at(-1), 0.5);
  const key = arc.map(p => mix(centre, p, 0.36));
  for (let i = 1; i < arc.length; i++) {
    course(arc[i - 1], arc[i], key[i], key[i - 1], 1, () => i % 3 ? cornice : roofs[2]);
  }
  mass.block(key.map(p => mix(centre, p, 0.984)), {
    base: 0.043, top: 0.061, tone: cornice, roof: precast, edges: false,
  });
  course(field.at(-1), field[0], arc[0], arc.at(-1), 4, j => j % 2 ? roofs[2] : cornice);
  for (let i = 1; i < lawn.length; i++) {
    course(lawn[i - 1], lawn[i], back(i / 12), back((i - 1) / 12), 1, () => roofs[2]);
  }
}

// Match the channel on Brambleton, reversing the normals because
// this island runs north to south along its west edge. Carry the
// asphalt around the noses to close the gap between carriageways.
function plantedMedian(from, to, section, turf, walks, kerbs, mass, asphalt) {
  const joints = [];
  const channel = (batch, a, b) => {
    joints.push(a);
    arenaGutter(batch, d => b(-d), d => a(-d));
  };
  const [west, east] = medianIsland(from, to, section, turf, kerbs, mass, channel);
  for (const south of [false, true]) {
    const cut = bank => south ? bank.slice(-9) : bank.slice(0, 9).reverse();
    const left = cut(west), right = cut(east);
    const [x, z] = left.at(-1);
    for (const [edge, sign] of [[left, -1], [right, 1]]) {
      const [u, v] = edge[0];
      asphalt.shape([...edge, [x + sign * 3, z], [u + sign * 3, v]]);
    }
    medianFan(mass, walks, joints, south ? west.length - 1 : 0);
  }
}

// Low drifts of strap leaves. The same local frame places the mulch,
// folded blades and shade, whether the bed follows a curb or a walk.
function vergePlanting(mass, shadows, point, half, radius, seed) {
  const rim = d => Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12;
    return point((half + d) * Math.cos(a), -(radius + d) * Math.sin(a));
  });
  mass.loft(rim(0), rim(-0.036), 0, 0.022, FRONTAGE.hotelGlass[0], { cap: true });
  shadows.patch(0, STREET, 0, 0, [[rim(-0.08), 0.42], [rim(-0.01), 0.29], [rim(0.09), 0]], 0.024);

  const size = Math.min(0.36, radius * 0.77);
  const count = Math.ceil(half / (size * 0.64));
  for (let i = 0; i < count; i++) {
    const t = 2 * i / (count - 1) - 1;
    const phase = seed + i * 2.4;
    const x = (half - size) * t;
    const z = (i % 2 ? 1 : -1) * (radius - size) * 0.62 * Math.sqrt(1 - t * t);
    const r = size * (0.88 + 0.12 * Math.sin(phase));
    const [u, v] = point(x, z);
    const spread = Math.min(radius * 0.82, r * 1.38);
    shadows.disc(u, STREET, v, spread * 0.48, spread * 0.82, 0.68, 10, 0.026);
    for (let j = 0; j < 14; j++) {
      const a = phase + j * 2.4, c = Math.cos(a), s = Math.sin(a);
      // Broad outer leaves arch back down over the mulch. Alternate
      // their lengths to break the edge where two tufts meet.
      const low = j >= 8;
      const reach = low ? spread * (0.93 + 0.15 * c) : r * (0.42 + 0.09 * j);
      const height = r * ((low ? 0.74 : 1.49 - 0.085 * j) + 0.16 * Math.cos(3 * a));
      const blade = (along, w) => {
        const at = (d, side) => point(x + d * c - side * s, z + d * s + side * c);
        return [at(along, w), at(along, -w), at(along - w * 0.59, 0)];
      };
      const fold = blade(reach * (low ? 0.58 : 0.45), r * (low ? 0.23 : 0.11));
      const bend = height * (low ? 1 : 0.75);
      const tip = blade(reach, 0.002);
      mass.loft(blade(0.012, r * 0.048), fold, 0.018, bend, leafTints[4]);
      if (low) mass.loft(tip, fold, height * 0.43, bend, leafTints[i % 3]);
      else mass.loft(fold, tip, bend, height, leafTints[(i + j) % 4]);
      // A few pale seed spikes stand just proud of the darker leaves.
      if (j < 3 && Math.cos(phase) > 0) {
        const stem = r * (1.3 + 0.27 * Math.sin(a));
        mass.loft(blade(0, 0.006), blade(reach, 0.004), 0.018, stem, leafTints[3]);
        mass.loft(blade(reach, r * 0.065), blade(reach * 1.19, 0.003),
          stem, stem + r * 0.22, flagColors[4], { cap: true, soffit: true });
      }
    }
  }
}

// The carriageways run diagonally past the brick courts. Set out the
// two half-rounds normal to the local tangent, returning each side to
// its own surveyed bank. The narrow end has a shorter, blunter nose.
function courtMedian(section, turf, walks, kerbs, mass, asphalt, shadows) {
  const centre = z => section(z, 0)[0][0];
  const across = (station, scale) => {
    const z = station < 108 ? 108 + (station - 108) * 0.48 : station;
    const slope = (centre(z + 1) - centre(z - 1)) / 2;
    const mid = centre(z);
    return section(z, scale).map(([x], i) => {
      const v = z - slope * (x - mid) / (1 + slope * slope);
      return section(v, scale)[i];
    });
  };
  const joints = [];
  const channel = (batch, a, b) => {
    joints.push(a);
    arenaGutter(batch, d => b(-d), d => a(-d));
    // Fade the contact line along both lips without covering the
    // painted shoulder. The mitres are shared through the tight turns.
    const strip = d => [a(-0.16 + d), b(-0.16 + d), b(-0.16 - d), a(-0.16 - d)];
    shadows.patch(0, STREET, 0, 0, [[strip(0.012), 0.6], [strip(0.089), 0.2], [strip(0.18), 0]], 0.014);
  };
  const [west, east] = medianIsland(106, 216, across, turf, kerbs, mass, channel);
  // Keep both paved noses open. Stagger the beds about the centre
  // line as the grass widens, holding the outer leaves off the kerb.
  for (const [i, z] of [124, 139, 153, 165, 178, 191, 202].entries()) {
    const { point, length } = edgeFrame(...across(z, 1));
    const radius = Math.min(0.84, length * 0.21);
    const mid = length * (i % 2 ? 0.59 : 0.41);
    vergePlanting(mass, shadows, (t, d) => point(mid - d, t), 2.4 + radius * 1.7, radius, i);
  }
  for (const south of [false, true]) {
    const tip = south ? west.length - 1 : 0;
    medianFan(mass, walks, joints, tip);
    // Close the entire crescent up to the flush junction. Carry the
    // asphalt past the outer gutter on both sides of the curve.
    const cut = bank => south ? bank.slice(-8) : bank.slice(0, 8).reverse();
    const l = cut(west), r = cut(east);
    const join = south ? 217.5 : 105.5;
    const shoulder = (z, side) => [section(z, 1)[side][0] + (side ? 0.6 : -0.6), z];
    asphalt.shape([...l, ...r.slice(0, -1).reverse(), shoulder(r[0][1], 1),
      shoulder(join, 1), shoulder(join, 0), shoulder(l[0][1], 0)]);
  }
}

// The parking landing meets the boulevard at an angle. Fan two files
// of flags out to the walk, then return a narrower path behind the
// seat. Share the mitre at the fork so neither run covers the other.
function buteLanding(run, { landings, borders }, mass, turf, shadows) {
  // North from the bend, then east from the sidewalk's brick edge.
  const point = (t, d) => run.at(run.length - t, run.half + d);
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const link = (a, b, c, d, width) => {
    const length = edgeFrame(mix(a, b, 0.5), mix(c, d, 0.5)).length;
    const at = (t, offset) => {
      const f = offset / width + 0.5;
      return mix(mix(a, b, f), mix(c, d, f), t / length);
    };
    landings.push({ at, width, length });
  };
  // Ends of the flared parking apron on the property line.
  const left = [120.962, -102.571], right = [120.203, -104.593];
  const start = point(0.46, 0), end = point(3.64, 0);
  link(start, end, left, right, 2.64);
  const join = mix(end, right, 0.7);
  link(point(26.4, 3.26), point(26.4, 4.98), join, right, 1.72);

  // Sweep the grass around the existing iron well. The inset along
  // the back follows the bench paving and leaves the seat open to
  // the boulevard. Keep all the edging flush with the walk.
  const arc = (t, d, r, start, sweep) => Array.from({ length: 9 }, (_, i) => {
    const a = (start + sweep * i / 8) * Math.PI / 2;
    return point(t + r * Math.cos(a), d + r * Math.sin(a));
  });
  const rim = [point(9.42, 0), ...arc(10.16, 1.94, 0.74, 2, -1),
    ...arc(18.08, 3.08, 0.4, -1, 2),
    ...arc(2.4, 3.22, 0.86, 1, 1.46), point(4.06, 0)];
  turf.shape(rim);
  banks(mass, borders, rim, 0, [-1], false);
  for (const [t, d, half, radius] of [[3.43, 3.06, 0.92, 0.49], [6.98, 3.06, 1.9, 0.51],
    [11.36, 3.16, 1.18, 0.23], [15.93, 3.11, 1.59, 0.19]]) {
    vergePlanting(mass, shadows, (u, v) => point(t + u, d - v), half, radius, t);
  }
}

// A green strip separates the public walk from the parking bays.
// Follow the brick course around the bend, narrow the bed past the
// last bay and curl the tip behind the small grate at the crossing.
function buteVerge(avenues, mass, turf, shadows) {
  const { saintPauls, borders, trees } = avenues;
  const runs = saintPauls.runs.filter(r => r.side === -1 && r.at(0, 0)[1] < -19);
  const inner = runs.map(r => r.at(r.length, r.half));
  buteLanding(runs[0], avenues, mass, turf, shadows);
  const edge = [[149.47, -17.63], [154.19, -16.81],
    [156.65, -17.44], [157.13, -17.76], [157.22, -18.29], [156.92, -18.74],
    [150.05, -22.55], [149.22, -23.46], [148.73, -24.47],
    [147.93, -28.77], [147.78, -30.56], [147.46, -31.67], [146.23, -33.58],
    [139.42, -49.02], [129.33, -75.98], [119.54, -101.97],
    [119.32, -102.31], [118.97, -102.57], [118.5, -102.72], inner[0]];
  const lawn = [...inner.slice(1), ...edge];
  turf.shape(lawn);
  // Open the wells in the grass strip. Keep the narrow iron guard
  // where the path closes in on the last tree at the crossing.
  for (const tree of trees) {
    if (tree.boulevard?.radius > 0.6 && within(lawn, ...tree.at)) {
      tree.boulevard.verge = true;
      tree.boulevard.gratedEdge = true;
    }
  }
  banks(mass, borders, edge, 0, [1], false);
}

export function boulevardIslands(roads, avenues, kerbs, mass, shadows, asphalt, turf) {
  const { grass } = avenues;
  buteVerge(avenues, mass, turf, shadows);
  const west = [], east = [];
  for (const road of roads) {
    if (road.name !== 'Saint Pauls Boulevard' || !road.oneWay) continue;
    const { left, right, sign } = carriagewayEdges(road);
    if (road.id === 47973203) {
      const bank = right.filter(at => at(0)[1] > -126 && at(0)[1] < -45);
      // The east curb stops short of the Brambleton corner and the
      // Bute approach. Keep the stands and baskets on the wider end.
      sidewalkKerb(bank.map(at => at(0.15)), kerbs, mass, shadows, 0.15, 0.68, inletPanels(bank));
      avenues.saintPauls.margins.push({ bank, start: 0.30, end: 2.04, bins: [26, 37], racks: [32, 33] });
      const tail = right.filter(at => at(0)[1] >= -45 && at(0)[1] < -17.6);
      tail.push(bank[0]);
      sidewalkKerb(tail.map(at => at(0.15)), kerbs, mass, shadows, 0.15, 0.68, inletPanels(tail));
      avenues.saintPauls.margins.push({ bank: tail, start: 0.30, end: 1.25 });
    }
    if (road.id === 1062816105) apartmentWalk(right, avenues, kerbs, mass, shadows, asphalt);
    if (road.id === 47973225) exhibitionWalk(right, avenues, kerbs, mass, shadows);
    const bank = sign > 0 ? west : east;
    for (const at of left) bank.push(at(0.17));
  }
  apartmentCourt(roads.find(r => r.id === 776894241), avenues, kerbs, mass, shadows, turf);
  const section = medianSection(west, east);
  // Carry asphalt between the carriageways at Bute, Wood and Freemason.
  // At Wood the eastern carriageway loses a lane on the diagonal.
  // Overlap the narrower link by half a lane plus the normal margin
  // so the square end of the wider approach leaves no exposed wedge.
  for (const [from, to, overlap = 0.5] of [[-19, 14], [66, 87, 2.6], [217, 264]]) {
    const left = [], right = [];
    for (let z = from; z <= to; z++) {
      const pair = section(z, 1);
      if (!pair) continue;
      left.push([pair[0][0] - 0.5, z]);
      right.push([pair[1][0] + overlap, z]);
    }
    asphalt.shape([...left, ...right.reverse()]);
  }
  // Leave the crossings, the garage turn and the mouths of Bute,
  // Charlotte, Freemason and Market flush with the roadway.
  for (const [from, to] of [[-124, -19], [14, 66]]) {
    plantedMedian(from, to, section, turf, avenues.walks, kerbs, mass, asphalt);
  }
  courtMedian(section, turf, avenues.walks, kerbs, mass, asphalt, shadows);
  for (const [from, to] of [[-263, -180], [264, 375]]) {
    medianIsland(from, to, section, grass, kerbs, mass);
  }
}

export const hallDrive = 1246283647, garageDrive = 400696229;

// Both edges of the service drive stop before the footways. Keep the
// Charlotte crossing and the access to the south steps flush as well.
export function hallApproach(roads, { brick, walks, grass, white, saintPauls, borders, landings }, asphalt, kerbs, mass, shadows, turf) {
  // The north walk meets the plinth all the way from the garage
  // to the bend at the boulevard. Keep it continuous across the dock.
  brick.shape([[55, 17], [106, -4], [125, 31], [55, 33]]);
  walks.shape([[57, 28.7], [120, 28.7], [134.7, 25.32], [135.5, 28.68],
    [121, 32.78], [57, 32.78]]);

  // Frame the Little Hall forecourt with grass behind the mapped walks.
  // Keep a broad landing for the ticket windows and an open route from
  // the doors across the brick apron to the boulevard crossing.
  brick.shape([[123, 32], [134, 32], [151, 58], [173, 87], [165, 92], [124, 92]]);
  // Cut the concrete bed and both panel fields to the same flare.
  // Leave a continuous brick margin between the fan and the grass.
  const spread = t => {
    const u = Math.max(0, Math.min(1, (t - 2.4) / 11.9));
    return 12.5 - 6.06 * u * u * (3 - 2 * u);
  };
  const fan = side => Array.from({ length: 17 }, (_, i) => {
    const t = i * 14.6 / 16;
    return [125 + t, 62 + side * spread(t)];
  });
  walks.shape([...fan(-1), ...fan(1).reverse()]);
  // Cut both links against the inside of the diagonal boulevard walk.
  // Make the skew over the last few flags so the rest stay square to
  // the doors. Keep the granite end course parallel with the footway.
  function boulevardLink(x, z, width, slope) {
    const run = 164.43 + (z - 72.17) * 0.68 - 1.47 - x;
    const length = run / (1 - 0.68 * slope);
    const at = (t, d) => {
      const along = t - 0.68 * d * Math.min(1, t / (length - 0.3)) / (1 - 0.68 * slope);
      return [x + along, z + slope * along - d];
    };
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    landings.push({ at, width, length, files: Math.round(width / 1.4) });
  }
  walks.ribbon([[141.2, 40], [141.2, 101.5]], 3.2, false);
  // Flush brick-edged flags keep the door axis legible across the
  // wide paving. End the bands before the boulevard's tree strip.
  landings.push({ at: (t, d) => [125 + t, 62 - d], width: 5.4, length: 17.8, files: 4 });
  boulevardLink(142.8, 62, 5.4, 0);
  // Joint the two side fields to the door axis. Follow the splay
  // of the lawns with cut flags, leaving the centre run uninterrupted.
  for (const side of [-1, 1]) {
    // Two narrower fields per wing. Carry the joint from each
    // window bank to the through walk without cutting the door axis.
    for (const centre of [0.25, 0.75]) {
      const apron = (t, d) => {
        const span = spread(t) - 2.7;
        return [125 + t, 62 + side * (2.7 + span * centre) - d * span / 9.8];
      };
      landings.push({ at: apron, width: 4.9, length: 14.6 });
    }
  }
  // Continue the sidewalk across the drop-off, breaking the scoring
  // at the two brick borders on the entrance axis.
  for (const [from, to] of [[40, 59.3], [64.7, 100.75]]) {
    landings.push({ at: (t, d) => [141.2 + d, from + t], width: 3.2, length: to - from });
  }
  // Wrap the two lawns around the fan of paving at Little Hall.
  // The long edges stay behind the boulevard walk and the taxi bay.
  function lawn(outline) {
    grass.shape(outline);
    kerbs.ribbon([...outline, outline[0]], 0.24, false);
  }
  // The granite returns follow the flare of the forecourt, then
  // sweep parallel to the boulevard footway. Both ends drop flush
  // before the transverse walks at the loading court and Charlotte.
  for (const side of [-1, 1]) {
    const end = side < 0 ? 34 : 91.4;
    const lip = t => [125 + t, 62 + side * (spread(t) + 1.35)];
    const turn = bend(lip(11.4), [138.86, 62 + side * 7.26], [138.86, 62 + side * 9.54]);
    const rim = [...Array.from({ length: 10 }, (_, i) => lip(1 + 1.04 * i)), ...turn,
      [138.86, 62 + side * 16.5]];
    // Turn the lawn in early to clear the square tree-well apron.
    const tail = side < 0
      ? bend([138.86, 44.55], [138.86, 40.8], [133.7, end])
      : bend([138.86, 87.9], [138.86, end], [135.4, end]);
    rim.push(...tail);
    lawn([...rim, [126, end]]);
    const stations = rim.map(([x, z], i) => {
      const [a, b] = rim[Math.max(0, i - 1)], [u, v] = rim[Math.min(i + 1, rim.length - 1)];
      const k = side / Math.hypot(u - a, v - b);
      return d => [x + (v - b) * k * (d - 0.13), z - (u - a) * k * (d - 0.13)];
    });
    sidewalkCurb(mass, stations, 0.26);
    borders.push({ stations, width: 0.26 });
  }
  // Clear the curved drop-off, with a continuous stone link from
  // the east doors to the broad sidewalk at the Charlotte crossing.
  brick.shape([[125, 91], [153, 91], [153, 102.7], [125, 102.7]]);
  // Carry the south arcade walk to the near edge of the through
  // flags. Splay the last two courses around the last planting bed.
  const startX = 126.5, linkLength = 139.6 - startX, linkHalf = 1.73;
  const pitch = (linkLength - 0.3) / 8;
  const link = (t, d) => {
    const f = Math.max(0, Math.min(1, (t / pitch - 6) / 2));
    return [startX + t, 94.62 - d - f * f * (0.31 + 0.34 * d / linkHalf)];
  };
  const joints = [0, 6 * pitch, 7 * pitch, 8 * pitch, linkLength];
  walks.shape([...joints.map(t => link(t, linkHalf)), ...joints.reverse().map(t => link(t, -linkHalf))]);
  landings.push({ at: link, length: linkLength, width: 2 * linkHalf });
  // Wrap the waiting island with a bevelled stone curb inside its
  // perimeter. Keep the full width of both connecting paths at grade.
  const island = [...bend([155.9, 77.4], [155.9, 75.3], [158.1, 75.3]),
    // Pull the corner inside the tree grate on the diagonal walk.
    ...bend([160.8, 75.3], [162.3, 75.3], [163.3, 76.86]),
    ...bend([169.8, 85.1], [170.6, 86.7], [168.3, 88.28]),
    ...bend([165.1, 90.15], [163.8, 91.05], [161.95, 91.05]),
    ...bend([157.95, 91.05], [155.9, 91.05], [155.9, 88.9])];
  lawn(island);
  function lawnCurb(outline) {
    const n = outline.length;
    const rim = outline.map(([x, z], i) => {
      const [a, b] = outline[(i + n - 1) % n], [c, e] = outline[(i + 1) % n];
      const length = Math.hypot(c - a, e - b);
      return d => [x - (e - b) * d / length, z + (c - a) * d / length];
    });
    sidewalkCurb(mass, [...rim, rim[0]], 0.24, false, false);
  }
  lawnCurb(island);

  // Follow the curve of St Paul's from the loading entrance to
  // the Charlotte crossing. End the raised lip before either ramp.
  const boulevard = roads.find(r => r.id === 1126859465);
  const bank = carriagewayEdges(boulevard).right.filter(at => {
    const [, z] = at(0.15);
    return z > 16 && z < 82;
  });
  const strip = (outer, inner) => [
    ...bank.map(at => at(outer)), ...bank.map(at => at(inner)).reverse(),
  ];
  asphalt.shape(strip(0.01, -0.52));
  sidewalkKerb(bank.map(at => at(0.15)), kerbs, mass, shadows, 0.14, 0.88, inletPanels(bank));
  brick.shape(strip(0.26, 4.56));
  saintPauls.margins.push({ bank, start: 0.28, end: 1.96, bins: [26, 38], racks: [31, 32] });
  // Turn the granite around the two narrow lawns east of the ticket
  // court. Scoop the boulevard side in behind the tree wells and
  // follow the angled crossing rather than clipping its brick border.
  function plantedVerge(outline) {
    lawn(outline);
    lawnCurb(outline);
  }
  plantedVerge([
    ...bend([143.26, 47.32], [143.26, 44.58], [144.49, 47.24]),
    ...bend([145.03, 48.48], [145.49, 49.52], [145.48, 51.03]),
    ...bend([145.48, 51.56], [145.48, 53.49], [147.59, 53.68]),
    ...bend([148.28, 53.76], [149.57, 53.9], [149.57, 56.16]),
    ...bend([149.57, 56.54], [149.57, 58.32], [147.79, 58.32]),
    ...bend([145.04, 58.32], [143.26, 58.32], [143.26, 56.54]),
  ]);
  plantedVerge([
    ...bend([143.26, 67.24], [143.26, 65.72], [144.78, 65.72]),
    ...bend([152.72, 65.72], [154.14, 65.72], [154.96, 66.95]),
    ...bend([155.76, 68.18], [157.32, 70.42], [154.74, 70.54]),
    ...bend([144.84, 70.97], [143.26, 71.04], [143.26, 69.39]),
  ]);

  // Sweep the north service drive into the turning court. The kerbs
  // terminate on either side of the apron and before the boulevard walk.
  const north = roads.find(r => r.id === garageDrive);
  const [, , [tx, tz], [cx, cz]] = north.pts;
  const throat = north.width / 2 + 0.95;
  function bend([ax, az], [bx, bz], [dx, dz]) {
    return Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, u = 1 - t;
      return [ax * u * u + 2 * bx * t * u + dx * t * t, az * u * u + 2 * bz * t * u + dz * t * t];
    });
  }
  const [northJamb, southJamb] = garageMouth;
  garageBays(mass, STREET);
  // Roll the two curb returns into the walk. The fan of concrete
  // tapers from the gutter to the dock without a lip across its mouth.
  const dockAxis = 96.15, halfDock = 6.5;
  const throatLeft = dockAxis - halfDock, throatRight = dockAxis + halfDock;
  const southLip = [
    ...bend([throatLeft, 28.7], [throatLeft, 26.9], [85.7, 26.9]),
    ...bend([80.5, 26.9], [76.2, 26.9], [72.1, 27.25]), southJamb,
  ];
  const grove = [
    ...bend([66.2, 14.41], [78.6, 12.14], [87.2, 9.64]),
    ...bend([99.7, 5.78], [105.9, 3.86], [109.4, 5.12]),
  ];
  const entryLip = [
    ...bend([112.6, 6.64], [114.6, 7.59], [117.4, 7.57]),
    [cx - 1, cz - throat],
  ];
  const dock = [
    ...bend([throatRight, 28.7], [throatRight, 26.9], [105.45, 26.9]),
    ...bend([105.68, 26.9], [108.6, 26.9], [110.6, 22.5]),
  ];
  const exitLip = bend([112.6, 18.1], [114.7, 13.5], [cx, cz + throat]);
  // Carry the concrete into each curb return. The seam crosses the
  // drive at its narrow throat, clear of the boulevard sidewalk.
  const west = [northJamb, ...grove, ...entryLip], east = [...dock, ...exitLip];
  const ramp = garageRamp([northJamb, ...grove, entryLip[0]],
    [...southLip.slice().reverse(), ...dock, exitLip[0]], entryLip, exitLip);
  // Fan the last course of the drive out to the diagonal footway.
  // The two kerbs end on opposite corners of this flush crossing.
  const mouth = [tx, tz - throat], heel = [tx + 3.84, tz + throat];
  const apronWidth = 5.5;
  const apronEdge = (t, d) => {
    const f = t / (2 * throat), u = d / apronWidth + 0.5;
    const inner = cx - 1 + f, outer = tx + (heel[0] - tx) * f;
    return [inner + (outer - inner) * u, cz - throat + t + (tz - cz) * u];
  };
  walks.shape([entryLip.at(-1), mouth, heel, exitLip.at(-1)]);
  landings.push({ at: apronEdge, width: apronWidth, length: 2 * throat, files: 4 });
  // Keep the turf behind the whole sweeping curb. The grove sits in
  // the widening wedge between the ramp and the diagonal plaza wall.
  // Sweep the planted corner out from the return wall towards the
  // approach flags, then turn it back inside the garage gutter.
  const verge = (t, d) => exhibition.point(garageStair.t + t, d);
  const shoulder = [
    ...bend(verge(4.56, -0.16), verge(4.56, 2.6), verge(8.6, 2.6)),
    ...bend(verge(13.9, 2.6), verge(16.42, 2.6), verge(16.42, 0.62)),
    [112.44, 6.34],
  ];
  turf.shape([[57, 15.56], ...shoulder,
    ...grove.slice().reverse().map(([x, z]) => [x, z - 0.19]), [60.1, 15.31]]);
  kerbs.ribbon(shoulder, 0.42, false);
  sidewalkCurb(mass, terraceCurb(shoulder), 0.3);
  // Fan the dock paving all the way to the curved lane gutter. Use
  // its actual segments so the short west courses and the long east
  // courses meet the same edge. Keep the sill square to the footway.
  const width = 15.6, length = 8.5;
  const apron = (t, d) => {
    const u = t / length;
    const spread = 2 * d / width;
    const x = dockAxis + spread * 9.05;
    const i = ramp.gutter.findIndex(p => p[0] >= x);
    const [a, b] = ramp.gutter[i - 1], [c, e] = ramp.gutter[i];
    const edge = b + (e - b) * (x - a) / (c - a);
    // Arrive square to the through walk between the two radii.
    const ease = u * u * (3 - 2 * u);
    const sill = dockAxis + spread * (halfDock - 0.26);
    return [x + ease * (sill - x), edge + u * (28.7 - edge)];
  };
  landings.push({ at: apron, width, length, files: 7 });
  // Continue the apron courses across the public walk. The two
  // flanks keep the through joints level with the adjoining flags.
  const halfSill = halfDock - 0.26;
  landings.push({ width: halfSill * 2, length: 4.06, files: 7,
    at: (t, d) => [dockAxis + d, 28.7 + t] });
  for (const side of [-1, 1]) {
    landings.push({ width: 3.4, length: 7.55 - halfSill,
      at: (t, d) => [dockAxis + side * (halfSill + t), 30.74 - side * d] });
  }
  // Carry the gutters through the bends and let the last stone
  // slope to grade on each side of the service opening.
  function dockKerb(edge, side, lowerEnd = true) {
    kerbs.ribbon(edge, 0.68, false);
    const stations = edge.map(([x, z], i) => {
      const [a, b] = edge[Math.max(0, i - 1)], [u, v] = edge[Math.min(i + 1, edge.length - 1)];
      const scale = side / Math.hypot(u - a, v - b);
      return d => [x + (b - v) * scale * (d - 0.16), z + (u - a) * scale * (d - 0.16)];
    });
    sidewalkCurb(mass, stations, 0.32, true, lowerEnd);
    borders.push({ stations, width: 0.32 });
  }
  dockKerb(southLip, -1);
  dockKerb(east, 1);
  // Lower the final stone on both sides of the drive. The shared
  // crossing plane starts at the same station as the last joint.
  dockKerb(west, -1);
  // Turn a continuous granite edge around the opposite lawn, set
  // inside the grass so the diagonal walk keeps its full width.
  const vergeEdge = [
    ...bend([111.1, 26.95], [109.8, 26.95], [110.55, 25.45]),
    ...bend([113.6, 19.1], [115.95, 14.78], [118.84, 14.71]),
    ...bend([118.84, 14.71], [120.5, 14.67], [121.31, 16.58]).slice(1),
    ...bend([123.7, 21.42], [125.6, 24.55], [122.8, 26.06]),
    [119.2, 26.95],
  ];
  turf.shape(vergeEdge);
  kerbs.ribbon([...vergeEdge, vergeEdge[0]], 0.24, false);
  lawnCurb(vergeEdge);
  // Start on the entire last course of the crossing. The old narrow
  // strip missed the diagonal footway and left the south half of the
  // drive opening onto brick. Cut the far end along the north walk.
  const run = 15.6, widthAtWalk = 7.6;
  const throatWalk = (t, d) => {
    const u = d / widthAtWalk + 0.5;
    const [x, z] = apronEdge(2 * throat, (u - 0.5) * apronWidth);
    const endX = 127.1 + u * widthAtWalk;
    const endZ = 28.7 - (endX - 120) * (28.7 - 25.32) / 14.7;
    return [x + (endX - x) * t / run, z + (endZ - z) * t / run];
  };
  walks.shape([exitLip.at(-1), heel, throatWalk(run, widthAtWalk / 2), throatWalk(run, -widthAtWalk / 2)]);
  landings.push({ at: throatWalk, width: widthAtWalk, length: run, files: 4 });

  // Intersect the two tangents at each return. Share the last point
  // with the boulevard kerb so the gutter follows the full flare.
  const [mx, mz] = north.pts[0];
  const flare = ([a, b], [x, z], [u, v], slope) => {
    const grade = (z - b) / (x - a);
    const dx = (u - x + slope * (z - v)) / (1 - slope * grade);
    return bend([x, z], [x + dx, z + dx * grade], [u, v]);
  };
  const [ex, ez] = bank[0](0.15), [nextX, nextZ] = bank[1](0.15);
  const entry = flare(entryLip.at(-1), mouth, [125.1, 3.8], 0.53);
  const exit = flare(exitLip.at(-1), heel, [ex, ez], (nextX - ex) / (nextZ - ez));
  asphalt.shape([...entry, [mx, mz], ...exit.slice().reverse()]);
  dockKerb(entry.slice(1), -1, false);
  dockKerb(exit.slice(1), 1, false);

  const drive = roads.find(r => r.id === hallDrive);
  // The last leg turns just before the drive crosses the sidewalk.
  // Locate the curb and the pickup apron on the same mapped centreline.
  const [mouthNode, bendNode, tip] = drive.pts.slice(-3);
  const centre = z => {
    const [px, pz] = z > bendNode[1] ? mouthNode : tip;
    return bendNode[0] + (px - bendNode[0]) * (z - bendNode[1]) / (pz - bendNode[1]);
  };
  const half = drive.width / 2;
  // Build the entire drop-off from one outline. The standard round
  // service-road cap used to protrude through the kerb at its head.
  // Meet the Charlotte kerb at each end of the opening. Keep the
  // crossing flat and carry the turned granite below it to the road.
  const street = roads.find(r => r.id === 20613338);
  const edges = [], rims = [], shoulders = [];
  // The through walk crosses the mouth on a skew. Leave room for
  // its two brick borders and the dropped ends of the granite.
  const crossing = x => 101.95 - 0.0446 * (x - 140.62);
  const bayStart = 81.95, bayEnd = 86.45;
  // Centre the entire turning head between the two gutters. The
  // mapped endpoint fixes its nose, leaving room for the crosswalk.
  const walkSide = 0.04, pickupSide = 2.05, spring = 79.25;
  const radius = half + (pickupSide + walkSide) / 2;
  const reach = spring - tip[1], shift = (pickupSide - walkSide) / 2;
  // Round the corners of the turning head, keeping a wider shoulder
  // beside the pickup. Offset every course along the curve normal.
  const nose = (side, lip, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    const dx = radius * s * (1 + 0.2 * c * c);
    const dz = reach * c * (1 + 0.2 * s * s);
    const tx = radius * c * (1.2 - 0.6 * s * s);
    const tz = reach * s * (1.2 - 0.6 * c * c);
    const offset = lip / Math.hypot(tx, tz);
    return [centre(spring - dz) + shift + side * (dx + tz * offset), spring - dz - tx * offset];
  };
  for (const side of [-1, 1]) {
    const edge = (t, out) => [centre(t) + side * (half + out), t];
    // Keep the inner walk straight and ease the opposite gutter
    // out into a wider waiting bay. Stop the upright kerb on both
    // sides of the Charlotte walk and continue the flare at grade.
    // Allow for both the curb and its brick header beside the
    // through walk. Keep the full mapped lane between the gutters.
    const out = side < 0 ? walkSide : pickupSide;
    const axis = crossing(edge(101.7, 0)[0]);
    const start = axis - 1.56;
    // Ease the full-width bay back to the mapped lane. Offset the
    // gutter, kerb and brick along the normal of the same S-curve.
    const taper = (t, lip) => {
      const run = bendNode[1] - 89.1;
      const z = 89.1 + run * t;
      const width = out * (1 - t * t * (3 - 2 * t));
      const slope = -6 * out * t * (1 - t) / run;
      const offset = lip / Math.hypot(1, slope);
      return edge(z - slope * offset, width + offset);
    };
    const rim = lip => [
      ...Array.from({ length: 13 }, (_, j) => nose(side, lip, j * Math.PI / 24)),
      ...(side > 0 ? [edge(bayStart, out + lip), edge(bayEnd, out + lip)] : []),
      ...Array.from({ length: 17 }, (_, j) => taper(j / 16, lip)),
      edge(start, lip),
    ];
    const end = side < 0 ? [139.99, 104.58] : [151.7, 104.46];
    // Begin the flare at the last full-width stone. Carry the gutter
    // through the level table, then raise only the street-side arc.
    // Offset along the normal so the brick edging stays concentric.
    const rx = Math.abs(end[0] - edge(start, 0)[0]), rz = end[1] - start;
    const station = angle => {
      const c = Math.cos(angle), s = Math.sin(angle);
      const k = Math.hypot(rz * c, rx * s);
      return d => [end[0] - side * c * (rx - d * rz / k), start + s * (rz - d * rx / k)];
    };
    // Fit the flat part of each return to the skew of the crossing.
    // Both ends of the table then have the same clear stone margin.
    let split = Math.asin((axis + 1.76 - start) / rz);
    for (let i = 0; i < 3; i++) {
      const [x] = station(split)(0);
      split = Math.asin((crossing(x) + 1.76 - start) / rz);
    }
    const flush = Array.from({ length: 8 }, (_, i) => station(split * i / 8));
    const returns = Array.from({ length: 9 }, (_, i) => station(split + (Math.PI / 2 - split) * i / 8));
    const turn = [...flush, ...returns].map(at => at(0));
    sidewalkCurb(mass, returns, 0.3, true, false);
    borders.push({ stations: returns, width: 0.3 });
    const inner = rim(0);
    edges.push([...inner, ...turn.slice(1)]);
    shoulders.push([inner.at(-2), ...turn]);
    // Keep the inner and outer arcs concentric. Join the two halves
    // across the head of the bay before lowering the Charlotte ends.
    const outer = rim(0.3);
    rims.push(inner.map(([a, b], i) => d => [
      a + (outer[i][0] - a) * d / 0.3, b + (outer[i][1] - b) * d / 0.3,
    ]));
    // Keep a narrow gutter on the asphalt side of the stone.
    kerbs.ribbon(turn, 0.67, false);
    // A continuous brick header follows the turn back to the
    // transverse flags. Keep its outside edge off the through walk.
    const margin = side < 0 ? 0.62 : 0.64;
    brick.shape([...rim(0.26), ...rim(margin).reverse()]);
    if (side > 0) {
      // Split the verge at the pickup bay. The flags fan out to
      // meet the diagonal path, flush across the full lowered kerb.
      const path = t => 153.46 + 0.332 * (t - 72.6) / 28.76 - 1.2;
      const width = bayEnd - bayStart, length = path(bayStart) - edge(bayStart, out)[0];
      const at = (t, d) => {
        const z = (bayStart + bayEnd) / 2 - d;
        const [x] = edge(z, out);
        return [x + (path(z) - x) * t / length, z];
      };
      landings.push({ at, length, width, files: 3 });
      walks.shape([at(0, width / 2), at(length, width / 2), at(length, -width / 2), at(0, -width / 2)]);
      // Keep the long verge behind the mapped sidewalk edge. Round
      // both planting strips back from the flush boarding platform.
      const cap = (z, dir) => [
        ...bend(edge(z + dir * 0.62, 3.89), edge(z, 3.89), edge(z, 3.29)),
        ...bend(edge(z, 3.29), edge(z, 2.69), edge(z + dir * 0.62, 2.69)).slice(1),
      ];
      plantedVerge([...cap(77.04, 1).reverse(), ...cap(bayStart - 0.32, -1)]);
      plantedVerge([...cap(bayEnd + 0.32, 1).reverse(),
        ...bend(edge(97.02, 3.89), edge(98.76, 3.89), edge(98.76, 2.15)),
        ...bend(edge(98.76, 2.01), edge(98.76, 0.88), edge(97.63, 0.88)),
        ...Array.from({ length: 14 }, (_, j) => taper((13 - j) / 16, margin)),
        edge(88.92, 2.69)]);
      // Follow the inside of the bay round its nose, with angled
      // end strokes stopping just short of the granite gutter.
      const mark = [
        ...bend(nose(side, -0.48, Math.PI / 3), edge(76.93, 0.12), edge(spring, 0.12)),
        ...bend(edge(88.5, 0.12), edge(89.62, 0.12), edge(89.62, 0.79)),
        edge(88.5, 1.68)];
      white.ribbon(mark, 0.105, false);
    }
  }
  // Both arcs start on the drive axis with a shared tangent.
  asphalt.shape([...edges[0], ...edges[1].slice(1).reverse()]);
  const lip = [...rims[0].reverse(), ...rims[1].slice(1)];
  const cut = lip.findIndex(at => at(0)[1] === bayStart);
  for (const stations of [lip.slice(0, cut + 1), lip.slice(cut + 1)]) {
    kerbs.ribbon(stations.map(at => at(0.15)), 0.72, false);
    sidewalkCurb(mass, stations, 0.3);
    borders.push({ stations, width: 0.3 });
  }
  // Return a flush gutter across the lowered opening. The raised
  // stones on both sides finish on the edges of the boarding flags.
  kerbs.ribbon([lip[cut](0), lip[cut + 1](0)], 0.34, false);
  // Flare the stone walk into the two side paths. Fit the south
  // edge to the curved brick header, leaving the turning head clear.
  const front = (side, f) => nose(side, 0.78, f * Math.PI / 3);
  const arc = side => Array.from({ length: 9 }, (_, i) => front(side, i / 8));
  walks.shape([...bend([142.8, 69.8], [142.8, 71.39], [144.45, 71.39]),
    [153.46, 71.39], [153.46, 73.93], [152.28, 73.93],
    ...bend([152.28, 76.46], [151.52, 75.78], front(1, 1)),
    ...arc(1).reverse().slice(1), ...arc(-1).slice(1), [142.8, 76.48]]);
  // Split the fan at its crown. Limit the sweep to the shoulders
  // so the cut flags stay clear of the brick gutter on both sides.
  const fanWidth = radius + 0.64;
  for (const side of [-1, 1]) {
    const length = front(side, 0.5)[1] - 73.93;
    const at = (t, d) => {
      const [x, z] = front(side, 0.5 + side * d / fanWidth);
      const edge = tip[0] + shift + side * fanWidth / 2 + d;
      return [edge + (x - edge) * t / length, 73.93 + (z - 73.93) * t / length];
    };
    landings.push({ at, width: fanWidth, length, files: 4 });
  }
  landings.push({ at: (t, d) => [142.8 + t, 72.66 - d], width: 2.54, length: 10.66 });
  boulevardLink(153.46, 72.66, 2.54, -0.044);
  // A continuous concrete table spans the driveway. Cut the clay
  // shoulders around the scored crossing rather than ending the
  // pavement at either edge of the asphalt.
  const table = (x, side) => [x, crossing(x) + side * 1.23];
  walks.shape([table(139.6, -1), table(155, -1), table(155, 1), table(139.6, 1)]);
  const [left, right] = shoulders;
  brick.shape([[137.8, left[0][1]], ...left, [137.8, left.at(-1)[1]]]);
  brick.shape([...right, [157.4, 101.61], [167.6, 97.91], [171.2, 94.2], [174.1, 92.04],
    [170.2, 87.32], [164.2, 90.68], [155.5, 90], [153, 99.4]]);
  // The flight is wider than the crossing and sits to its west.
  // Join the full stone foot course to the through walk, keeping
  // the clay verge and both gutter returns on the road side of it.
  walks.shape([[64.78, 99.58], [80.74, 99.58], [81.1, 100.25], [64.42, 100.25]]);
  // Set the five planting islands back from the stair cheeks. Cut
  // concentric stones around the ends so the kerb stays entirely
  // inside the grass outline, including at the short brick passages.
  for (const [l, r] of [[52.4, 64.38], [81.14, 97.45], [99.55, 112.45], [114.55, 124.35], [127.15, 138.35]]) {
    const stations = [];
    for (const [i, [x, z]] of [[l + 1, 97.52], [r - 1, 97.52], [r - 1, 98.76], [l + 1, 98.76]].entries()) {
      for (let j = 0; j <= 5; j++) {
        const angle = (i - 2 + j / 5) * Math.PI / 2;
        stations.push(d => [x + (1 - d) * Math.cos(angle), z + (1 - d) * Math.sin(angle)]);
      }
    }
    lawn(stations.map(at => at(0)));
    sidewalkCurb(mass, [...stations, stations[0]], 0.2, false, false);
  }
  // PlazaApproach and Charlotte already build the north kerb up to
  // the west flare. Resume on the east side and follow the road bend.
  const eastKerb = [];
  for (let i = street.pts.length - 1; i > 0; i--) {
    const [a, b] = street.pts[i], [c, d] = street.pts[i - 1];
    const edge = px => [px, b + (d - b) * (px - a) / (c - a) - street.width / 2];
    const from = Math.max(151.7, a), to = Math.min(173.1, c);
    if (from >= to) continue;
    if (!eastKerb.length) eastKerb.push(edge(from));
    eastKerb.push(edge(to));
  }
  kerbs.ribbon(eastKerb, 0.68, false);
  const stations = eastKerb.map(([x, z], i) => {
    const [a, b] = eastKerb[Math.max(0, i - 1)], [c, e] = eastKerb[Math.min(i + 1, eastKerb.length - 1)];
    const angle = i ? Math.atan2(e - b, c - a) : 0;
    return d => [x + d * Math.sin(angle), z - d * Math.cos(angle)];
  });
  sidewalkCurb(mass, stations, 0.3, false, true);
  borders.push({ stations, width: 0.3 });
  brick.shape([...eastKerb, [171.2, 94.2], [165.8, 96.6], [158.6, 99.74], [151.7, 101.12]]);
  return ramp;
}

// Pair each kerb joint with a point on the walk. Share the cut between
// adjacent flags, even where the brick course turns across the ramp.
// Both the stone and the slotted iron finish below the tactile panels.
function crossingFlags({ paving: mass, shadows }, sections, drains) {
  const { masonry, precast, roofs, slate, tires, windows } = FRONTAGE;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const distance = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
  for (let i = 1; i < sections.length; i++) {
    const [a, b] = sections[i - 1], [c, e] = sections[i];
    const span = distance(a, c), depth = (distance(a, b) + distance(c, e)) / 2;
    const point = (t, d) => mix(mix(a, c, t / span), mix(b, e, t / span), d / depth);
    const box = (l, r, top, bottom) => [
      point(l, top), point(r, top), point(r, bottom), point(l, bottom),
    ];
    const bed = d => box(-d, span + d, -d, depth + d);
    mass.block(bed(0), { top: 0.002, tone: slate, roof: roofs[1], edges: false });
    const bevel = (l, r, top, bottom, tone, gap) => {
      const face = d => box(l + d, r - d, top + d, bottom - d);
      mass.loft(face(0.003), face(gap), 0.002, 0.007, tone, { cap: true });
    };

    // Soldiers follow the chord, with a continuous narrow granite
    // margin on the walk side. Replace one course with each inlet.
    const lip = Math.min(0.225, depth * 0.36);
    if (drains.includes(i)) {
      const rim = d => box(d, span - d, d, lip - d);
      mass.block(rim(0.006), { base: 0.002, top: 0.004, tone: slate, roof: tires, edges: false });
      mass.block(rim(0.012), { holes: [rim(0.039).reverse()], base: 0.004,
        top: 0.008, tone: tires, roof: slate, edges: false });
      const n = Math.round((span - 0.078) / 0.056), step = (span - 0.078) / n;
      for (let j = 1; j < n; j++) {
        const x = 0.039 + j * step;
        const web = w => box(x - w, x + w, 0.039, lip - 0.039);
        mass.loft(web(0.017), web(0.012), 0.004, 0.008, windows[2], { cap: true });
      }
      shadows.patch(0, STREET, 0, 0, [[rim(0.041), 0.64], [rim(-0.034), 0]], 0.005);
    } else {
      const n = Math.round(span / 0.123);
      for (let j = 0; j < n; j++) {
        bevel(j * span / n, (j + 1) * span / n, 0, lip, masonry[(i + j) % 3], 0.008);
      }
    }
    bevel(0, span, lip, depth - 0.128, i % 3 ? roofs[2] : masonry[4], 0.012);
    bevel(0, span, depth - 0.128, depth, precast, 0.009);
    // Fade from the granite toe across the brick. Stop at the joints
    // so neighbouring shadows don't double up around the tight bend.
    const shade = d => box(0, span, 0, d);
    shadows.patch(0, STREET, 0, 0, [[shade(0.012), 0.64], [shade(0.045), 0.29],
      [shade(0.135), 0]], 0.009);
  }
}

// Freemason curves past two courts before the crossing at the Rotunda.
// Lay both gutters normal to the road, with brick shoulders behind the
// granite. Stop short of the two splayed pedestrian landings.
function freemasonTurn({ roads, paths, buildings }, brick, grass, walks, asphalt, kerbs, mass, corners) {
  const way = roads.find(r => r.id === 1477357013);
  const line = way.pts.slice(0, 9);
  for (const side of [-1, 1]) {
    const bank = line.map(([x, z], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      return d => {
        const k = side * (way.width / 2 + d) / Math.hypot(dx, dz);
        return [x + k * dz, z - k * dx];
      };
    });
    const run = bank.slice(2);
    // Interpolate the first and last stones back from the crossings.
    const between = (a, b, t) => d => {
      const [x, z] = a(d), [u, v] = b(d);
      return [x + t * (u - x), z + t * (v - z)];
    };
    run[0] = between(bank[2], bank[3], 0.14);
    run[6] = between(bank[7], bank[8], 0.9);
    const edge = run.map(p => p(0));
    asphalt.shape([...edge, ...run.map(p => p(-1.2)).reverse()]);
    kerbs.ribbon(edge, 0.67, false);
    sidewalkCurb(mass, run, 0.31);
    brick.shape([...edge, ...run.map(p => p(7.2)).reverse()]);
    grass.shape([...run.map(p => p(0.43)), ...run.map(p => p(2.16)).reverse()]);
  }

  // A tangent return joins the two flush ramps. Keep the granite
  // clear of the tactile panels at both sides of the corner.
  const turn = [315.72, 251.72];
  // Offset normal to the bend so the kerb keeps its width where
  // the curve straightens out alongside the crossing.
  const arc = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10, s = 1 - t;
    const a = s * s * 2.63, b = t * t * 3.42;
    const x = turn[0] - a + b * 0.79, z = turn[1] + a * 0.8 + b;
    const dx = s * 2.63 + t * 3.42 * 0.79, dz = t * 3.42 - s * 2.63 * 0.8;
    const length = Math.hypot(dx, dz);
    return d => [x - dz * d / length, z + dx * d / length];
  });
  // Cover the old square gutter on both sides of the curve.
  asphalt.shape([[311.93, 253.09], [315.85, 250.01], [319.46, 254.77], ...arc.map(p => p(0)).reverse()]);
  kerbs.ribbon(arc.map(p => p(0.12)), 0.52, false);
  // Continue to the next ramp with the same setback from the paint.
  const crossing = paths.find(p => p.id === 1477357006);
  const { point } = edgeFrame(crossing.pts[0], crossing.pts.at(-1));
  const lip = [...arc.slice(4), ...[20.35, 21.25, 22.18].map(t => d => point(t, 3.33 - d))];
  sidewalkCurb(mass, lip, 0.29);
  const joints = [[15.92, 1.62], [16.54, 1.63], [17.04, 1.63], [17.62, 1.63],
    [18.17, 1.34], [18.78, 1.08], [19.47, 0.95], [20.35, 0.87], [21.25, 0.78], [22.11, 0.68]];
  crossingFlags(corners, lip.map((at, i) => [at(0.29), point(...joints[i])]), [7, 8]);

  // Set the paths perpendicular to the paired doors and flare the ends
  // into the continuous public walk, leaving the porch steps clear.
  const footway = paths.find(p => p.id === 1477357005);
  brick.ribbon(footway.pts, 6.08, false);
  for (const [id, i, depth] of [[407402217, 0, 5.96], [407403147, 4, 7.21]]) {
    const { ring } = buildings.find(b => b.id === id);
    const { point: p, length: w } = edgeFrame(ring[i], ring[i + 1]);
    const x = i === 0 ? w / 2 : w - 2;
    const apron = depth - 1.7;
    brick.shape([p(-3.8, -1.9), p(w + 1.3, -1.9), p(w + 1.3, depth), p(-3.8, depth)]);
    grass.shape([p(-3.4, 0.48), p(w + 0.62, 0.48), p(w + 0.62, apron), p(-3.4, apron)]);
    walks.shape([p(x - 1.84, 0), p(x + 1.84, 0), p(x + 1.84, 2.1),
      p(x + 1.03, 2.86), p(x + 1.03, depth), p(x - 1.03, depth),
      p(x - 1.03, 2.86), p(x - 1.84, 2.1)]);

    // Keep the Freemason garden beds aligned with the entry paths.
    for (const [l, r] of [[0.25, x - 2], [x + 2, w - 0.25]]) {
      if (r - l >= 1.06) gableBed(mass, corners.shadows, p, l, r);
    }
  }
}

// The rear doors sit nearly on the edge of the mapped service aisle.
// Keep its centreline open, trading the oversized shoulder for a walk
// that follows the skew of the two rows right up to the turning head.
function courtLane(roads, { walks, grass, brick, downtown, borders, trees, landings }, asphalt, kerbs, mass, shadows) {
  const drive = roads.find(r => r.id === 407837877).pts;
  const spur = roads.find(r => r.id === 1477357004).pts;
  const { point: p, length } = edgeFrame(drive[4], spur.at(-1));
  const rim = line => {
    banks(mass, borders, line, 0, [1]);
    kerbs.ribbon(line, 0.56, false);
  };
  const path = (line, width) => {
    walks.ribbon(line, width, false);
    panels(downtown, line, width);
  };
  // The two drive mouths face one another across the court. Curve
  // the stone into each throat and leave both pedestrian sills level.
  const turn = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, s = 1 - t;
    return a.map((v, j) => s * s * v + 2 * t * s * b[j] + t * t * c[j]);
  });
  const west = [[191.9, 203.99], [211, 203.68], [216.3, 203.52],
    ...turn([223.22, 202.74], [226.88, 202.32], [226.44, 198.7])];
  const gutter = 0.16, footway = 1.23;
  const east = [...turn([234.04, 198.76], [234.39, 201.86], [237.46, 201.96]),
    ...turn([239.19, 202.04], [241.18, 202.13], p(1.26, gutter))];
  for (const line of [west, east]) {
    asphalt.shape([...line, [line.at(-1)[0], 205.22], [line[0][0], 205.22]]);
    rim(line);
  }
  // The diagonal lane diverges from the through drive at the head
  // of the court. Fill the two square gaps between the road ribbons
  // and turn the gutter back around the ends of the parking ranks.
  const noses = [
    [...turn([223.84, 208.26], [228.81, 208.01], [229.33, 211.01]),
      ...turn([229.51, 212.04], [229.78, 213.56], [227.96, 213.82]),
      ...turn([225.39, 214.18], [224.24, 214.34], [224.14, 213.04])],
    [...turn([237.88, 214.8], [236.53, 207.98], [239.51, 208.21]),
      ...turn([240.6, 208.29], [241.17, 208.33], [242.16, 209.55]),
      ...turn([245.47, 213.62], [246.32, 214.66], [245.12, 215.61]),
      ...turn([240.96, 218.91], [238.87, 220.56], [238.34, 217.26])],
  ];
  asphalt.shape([[222.9, 206], [243, 206], [249.3, 213.5], [241.8, 219.4],
    [236.12, 221.34], [234.5, 216.4], [224.1, 214.2]]);
  const beds = [edgeFrame([224.74, 212.39], [228.61, 212.02]),
    edgeFrame([238.28, 211.05], [240.16, 216.93])];
  for (const [i, nose] of noses.entries()) {
    // Close the kerb without a dropped end. The bed sits above the
    // road ribbons but below the bevel, including at the narrow tip.
    const joints = nose.map(([x, z], i) => {
      const [a, b] = nose.at(i - 1), [u, v] = nose[(i + 1) % nose.length];
      const length = Math.hypot(u - a, v - b);
      return d => [x - (v - b) * d / length, z + (u - a) * d / length];
    });
    const loop = [...joints, joints[0]];
    sidewalkCurb(mass, loop, 0.29, false, false);
    kerbs.ribbon([...nose, nose[0]], 0.48, false);
    borders.push({ stations: loop, width: 0.29 });
    const { point, length } = beds[i];
    const soil = [point(0, 1.54), point(length, 1.54), point(length, 0.39), point(0, 0.39)];
    mass.block(joints.map(at => at(0.15)), { top: 0.073, tone: FRONTAGE.bronze,
      roof: leafTints[1], holes: [soil.reverse()], edges: false });
    gableBed(mass, shadows, point, 0, length);
  }

  // Wrap the blind end of the drive with a planted verge, leaving
  // the whole south side open to the parking bays.
  const cap = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 12;
    return [191.9 - 3.02 * Math.sin(a), 207.01 + 3.02 * Math.cos(a)];
  });
  rim(cap);
  grass.shape([[175.6, 186], [181, 186], [181, 204.33], cap.at(-1),
    ...cap.slice(0, -1).reverse(), [187.7, 211.18], [175.6, 211.18]]);
  grass.shape([[181, 198], [218.32, 198], [218.32, 203.24], [181, 204.33]]);
  brick.ribbon([[181, 201.84], [217.18, 201.84], [221, 200.98]], 3.3, false);
  path([[181.36, 202.24], [198.97, 202.22], [217.98, 202.08], [222.86, 201.32]], 1.86);
  walks.ribbon([[198.97, 199.44], [198.97, 202.22]], 3.68, false);

  const end = length + 0.6;
  const head = turn(p(end, gutter), p(end + 3.12, gutter), p(end + 3.12, -2.96));
  // A continuous flush apron takes the place of the round asphalt
  // caps against the walls. Break the kerb for the transverse paths.
  asphalt.shape([p(1.26, gutter), ...head, p(end, -2.96), p(43.59, -2.5), p(1.26, -2.5)]);
  walks.shape([p(1.26, gutter), p(end, gutter), p(end, 3.1), p(1.26, 3.1)]);
  // Carry the lowered granite across all three gaps in the kerb.
  // The apron runs from the asphalt to the first full sidewalk flag.
  let start = 1.26;
  for (const [a, b] of [[4.16, 7.5], [24.36, 27.64], [45.29, 48.6]]) {
    rim([p(start, gutter), p(a, gutter)]);
    const at = (t, d) => p(a + t, gutter - 0.12 + d);
    brick.shape([at(0, -0.42), at(b - a, -0.42), at(b - a, 0.42), at(0, 0.42)]);
    landings.push({ at, length: b - a, width: 0.84, files: 1 });
    start = b;
  }
  rim([p(start, gutter), ...head]);
  path([[236.16, 200.59], [240, 200.88], p(2.08, footway),
    p(end + 3.86, footway), [284.18, 256.25]], 1.54);
  for (const t of [5.83, 46.95]) {
    walks.ribbon([p(t, footway), p(t, 4.18)], 3.78, false);
  }

  // The two aisles converge beside the last parking bay. Round off
  // the triangular verge so there is room to turn either way.
  const island = [...turn([256.18, 231.44], [257.1, 229.17], [258.51, 230.91]),
    ...turn([261.18, 234.26], [262.45, 235.86], [260.31, 236.14]),
    ...turn([255.94, 236.89], [253.77, 237.21], [254.7, 235.02])];
  grass.shape(island);
  rim([island[0], ...island.slice(1).reverse(), island[0]]);
  [[177.5, 191], [182.5, 206.8], [257.46, 234.6]].forEach((at, i) => {
    // Open mulch in the wider islands. Keep the first crown narrow
    // against the brick end wall, retaining all three trunk centres.
    trees.push({ id: -78130 - i, at, size: i ? 1.09 : 0.8, clearance: 4.28,
      boulevard: { verge: true, court: true, gratedEdge: true, radius: 0.93, turn: 0 } });
  });

  // Keep a clear passage between the two brick ends. The strips of
  // planting stop inside the returns at both ends of the passage.
  const centre = 26;
  for (const side of [-1, 1]) {
    const lawn = (d, t) => p(centre + d * side, t);
    grass.shape([lawn(1.32, 3.12), lawn(2.93, 4.6), lawn(1.88, 6.32), lawn(1.88, 19.5),
      lawn(2.25, 21.81), lawn(1.32, 22.38)]);
  }
  brick.ribbon([p(centre, 2.9), p(centre, 23.14)], 3.06, false);
  path([p(centre, 2.86), p(centre, 23.14)], 1.96);
}

// Fit a short paved strip between a sidewalk header and the curb.
// The two ends have different bearings. Measure along the walk and
// shear the outer course to the actual brick border behind the stone.
function vergePanel({ paving, shadows }, point, mid, half, left, right, grate) {
  const { roofs, masonry, precast, slate, tires } = FRONTAGE;
  const field = half - 0.22, depth = (left + right) / 2;
  const at = (t, d) => point(mid + t, 1.2 + d * (1 + t * (right - left) / (2 * half * depth)));
  const box = (a, b, lo, hi, gap = 0) => [
    at(a + gap, hi - gap), at(b - gap, hi - gap), at(b - gap, lo + gap), at(a + gap, lo + gap),
  ];
  const bed = gap => box(-half, half, 0, depth, gap);
  paving.block(bed(0), { top: 0.004, tone: slate, roof: roofs[1], edges: false });
  const tile = (a, b, lo, hi, tone, bevel = 0.012) => {
    paving.loft(box(a, b, lo, hi, 0.003), box(a, b, lo, hi, bevel),
      0.004, 0.013, tone, { cap: true });
  };
  // Turn the brick soldiers along the two cheeks. The centre stone
  // picks up the light key between the two dark bands of the walk.
  const count = Math.round(depth / 0.108);
  for (let i = 0; i < count; i++) {
    const a = i * depth / count, b = (i + 1) * depth / count;
    tile(-half, -field, a, b, masonry[i % 3], 0.008);
    tile(field, half, a, b, masonry[(i + 1) % 3], 0.008);
  }
  const stop = depth - (grate ? 0.285 : 0.14);
  tile(-field, -0.108, 0, stop, roofs[2]);
  tile(-0.108, 0.108, 0, stop, precast);
  tile(0.108, field, 0, stop, roofs[2]);
  shadows.patch(0, STREET, 0, 0, [[bed(0.009), 0.52], [bed(-0.021), 0.21], [bed(-0.082), 0]], 0.005);
  if (!grate) {
    tile(-field, field, stop, depth, roofs[0]);
    return;
  }

  // Leave the dark throat visible between the iron ribs. The bars
  // taper up to the rim and meet a pair of flush cross ties.
  const rim = inset => box(-field, field, stop, depth, inset);
  paving.block(rim(0.006), { base: 0.004, top: 0.006, tone: tires, roof: tires, edges: false });
  paving.block(rim(0.009), { holes: [rim(0.044).reverse()], base: 0.006,
    top: 0.016, tone: slate, roof: slate, edges: false });
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.055;
    const bar = w => box(x - w, x + w, stop + 0.042, depth - 0.042);
    paving.loft(bar(0.017), bar(0.011), 0.006, 0.015, roofs[1], { cap: true });
  }
  for (const d of [stop + 0.099, depth - 0.099]) {
    const tie = box(-field + 0.043, field - 0.043, d - 0.012, d + 0.012);
    paving.loft(tie, tie, 0.006, 0.016, slate, { cap: true });
  }
  shadows.patch(0, STREET, 0, 0, [[rim(0.021), 0.52], [rim(-0.046), 0]], 0.014);
}

const courtTreeStations = [[], [14, 35], [8.6, 30]];

function courtVerge(walk, bank, corners, crossing, mass) {
  // Follow the mitres at the back of the curb with a continuous
  // contact line. End it before both dropped crossing stones.
  for (let i = 2; i < bank.length - 1; i++) {
    const a = bank[i - 1], b = bank[i];
    const foot = d => [a(0.285), b(0.285), b(0.3 + d), a(0.3 + d)];
    corners.shadows.patch(0, STREET, 0, 0, [[foot(0.006), 0.58], [foot(0.037), 0.24], [foot(0.12), 0]], 0.002);
  }
  // Match the 2.1 m promenade pours. Use alternate fourth joints
  // and skip the two occupied by the tree beds on the last stretch.
  const half = 0.84;
  for (const [j, headers] of [[0, [4, 12, 20, 28]], [1, [4, 12]], [2, [8]]]) {
    const { point, length } = edgeFrame(walk[j], walk[j + 1]);
    const step = length / Math.round(length / 2.1);
    const [x, z] = point(0, 1.2), [u, v] = point(1, 1.2);
    const border = bank.map(at => {
      const [a, b] = at(0.52);
      return [(a - x) * (u - x) + (b - z) * (v - z), (a - x) * (v - z) - (b - z) * (u - x)];
    });
    const depth = t => {
      const i = border.findIndex(([a]) => a >= t);
      const [a, b] = border[i - 1], [c, d] = border[i];
      return b + (d - b) * (t - a) / (c - a);
    };
    // Flank the elliptical wells with short planting strips. Leave
    // the stone headers and the last stretch by the ramp unobstructed.
    for (const station of courtTreeStations[j]) {
      for (const side of [-1, 1]) {
        const t = station + side * 2.48;
        const reach = 1.14;
        if (t + reach > length - 3.62) continue;
        if (headers.some(k => Math.abs(t - (k * step + 0.18)) < reach + half)) continue;
        const width = Math.min(depth(t - reach), depth(t + reach)) - 0.1;
        vergePlanting(mass, corners.shadows, (s, d) => point(t + s, 1.3 + width / 2 + d),
          reach, Math.min(0.34, width / 2 - 0.05), t);
      }
    }
    // A narrow stone edge retains the brick against the grass. Stop
    // it at each panel cheek and leave the corner flares at grade.
    const edging = (start, end) => {
      const count = Math.round((end - start) / step);
      for (let i = 0; i < count; i++) {
        const a = start + i * (end - start) / count, b = start + (i + 1) * (end - start) / count;
        const strip = (gap, d) => [point(a + gap, d), point(b - gap, d),
          point(b - gap, 1.2), point(a + gap, 1.2)];
        corners.paving.loft(strip(0.003, 1.298), strip(0.012, 1.286), 0, 0.018,
          i % 3 ? FRONTAGE.roofs[0] : FRONTAGE.roofs[2], { cap: true });
        corners.shadows.patch(0, STREET, 0, 0, [[strip(0.008, 1.301), 0.48],
          [strip(0, 1.334), 0.18], [strip(0, 1.405), 0]], 0.002);
      }
    };
    let start = j === 0 ? step : 0;
    headers.forEach((index, i) => {
      const mid = index * step + 0.18;
      edging(start, mid - half);
      vergePanel(corners, point, mid, half, depth(mid - half), depth(mid + half), i % 2 === 0);
      start = mid + half;
    });
    if (j !== walk.length - 2) {
      edging(start, length);
      continue;
    }
    // The last tree leaves a short strip between its roots and the
    // crossing. Fit the two flags to the grate and the skew ramp cheek.
    const ramp = edgeFrame(crossing.pts[0], crossing.pts.at(-1));
    const lip = crossing.width / 2 + 0.012;
    const a = bank.at(-2)(0.52), b = ramp.point(2.44, lip);
    const cut = (a[0] - x) * (u - x) + (a[1] - z) * (v - z);
    edging(start, cut);
    const midPoint = (a, b) => a.map((p, k) => (p + b[k]) / 2);
    const c = point(cut, 1.2), d = ramp.point(1.178, lip);
    crossingFlags(corners, [[a, c], [midPoint(a, b), midPoint(c, d)], [b, d]], [2]);
  }
}

// The concrete walk follows a different line from the gutter. Keep
// the joints square to the footway through both changes of bearing,
// and cut back the grass and kerb before the Freemason landing.
function courtWalk({ roads, paths, buildings }, { walks, brick, grass, downtown, landings, borders, crossingBed, trees }, asphalt, kerbs, mass, corners) {
  const street = roads.find(r => r.id === 1064331019);
  const bank = carriagewayEdges(street).right.filter(at => at(0)[1] > 119 && at(0)[1] < 234.5);
  sidewalkCurb(mass, bank, 0.3);
  borders.push({ stations: bank, width: 0.3 });
  kerbs.ribbon(bank.map(at => at(0.1)), 0.62, false);
  grass.shape([...bank.map(at => at(0.48)), ...bank.map(at => at(2.31)).reverse()]);

  // Join the boulevard to the first Freemason return. The square
  // road bed previously ran straight through the corner. Fit the
  // asphalt and the header course to the same tangent curve between
  // the two tactile sills, leaving both landing widths open.
  const bend = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16, s = 1 - t;
    const x = 303.79 * s * s + 2 * 311.65 * s * t + 310.04 * t * t;
    const z = 237.28 * s * s + 2 * 245.24 * s * t + 246.52 * t * t;
    const dx = 7.86 * s - 1.61 * t, dz = 7.96 * s + 1.28 * t;
    const length = Math.hypot(dx, dz);
    return d => [x - dz * d / length, z + dx * d / length];
  });
  crossingBed.shape([...bend.map(at => at(0)), [313, 244.4], [306.6, 235.12]]);

  function pave(pts, promenadeEnds = 0) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const { point, length } = edgeFrame(a, b);
      const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
      downtown.push({ at: point, length, turn, half: 1.2, promenade: i <= promenadeEnds });
    }
  }
  const walk = paths.find(p => p.id === 407837870).pts.slice(9, 13);
  const branch = paths.find(p => p.id === 407837872).pts.slice(0, 5);
  // Continue the scored flags around the end wing. Sharing the
  // mapped corner gives adjacent courses the same mitred cuts.
  const curve = paths.find(p => p.id === 1477357007).pts;
  pave([...walk, ...curve], walk.length - 1);
  courtVerge(walk, bank, corners, paths.find(p => p.id === 1477357009), mass);
  brick.ribbon(curve, 3.78, false);
  // Join the flared end of the crossing to the bend. The last
  // 2.68 metres already belong to the dropped pedestrian apron.
  const crossing = paths.find(p => p.id === 1477357006);
  const ramp = edgeFrame(curve[0], crossing.pts.at(-1));
  const returnWalk = edgeFrame(curve[0], curve[1]);
  const linkLength = 3.35;
  const fan = (t, d) => {
    // Start on the outer mitre and cut the far end square with the sill.
    const a = returnWalk.point(0.88 - d * 0.96, 1.2);
    const b = ramp.point(7.43 - 2.68, d);
    return a.map((u, i) => u + (b[i] - u) * t / linkLength);
  };
  landings.push({ at: fan, length: linkLength, width: crossing.width });

  // Fit the other end to the skewed fan. Gather the short chords
  // at the tight turn into wider flags before the dropped sill.
  const p = ramp.point;
  const returnEnd = d => p(-4.32, 2.94 - d);
  sidewalkCurb(mass, [returnEnd, ...bend], 0.29);
  const joints = [[returnEnd(0.29), p(-4.32, 1.23)]];
  for (let i = 0; i <= 11; i++) {
    const toe = bend[i](0.29);
    const foot = i < 4 ? p([-3.59, -2.26, -1.02, 0.67][i], 1.23) :
      i < 9 ? fan((i - 3) * linkLength / 5, 1.62) : p([5.29, 5.83, 6.26][i - 9], 1.62);
    joints.push([toe, foot]);
  }
  joints.push([bend[13](0.29), p(6.7, 1.62)], [bend[16](0.29), p(7.14, 1.62)]);
  crossingFlags(corners, joints, [6, 7]);

  // End the branch against the brick border of the through path.
  const start = edgeFrame(branch[0], branch[1]);
  const [x, z] = start.point(1);
  const [dx, dz] = edgeFrame(walk[1], walk[2]).point(1, 0);
  const [u, v] = walk[1];
  branch[0] = start.point(1.2 / ((dx - u) * (z - v) - (dz - v) * (x - u)));
  pave(branch);
  brick.ribbon(walk, 4.28, false);
  brick.ribbon(branch, 3.72, false);

  // Plant the two corners around the junction, leaving the drive
  // to the court and the diagonal sidewalk clear.
  grass.shape([[203.4, 124], [244.5, 173.4], [211.1, 175.2], [203.8, 172.8],
    [195.8, 167.5], [192.3, 162.5], [179, 140]]);
  grass.shape([[211.1, 178.5], [245.4, 176.9], [247.5, 180.4],
    [237.2, 189.3], [236, 181.5], [219.4, 181.5], [218, 182.9], [211.1, 182.9]]);

  // The shorter court faces the fork. Carry its flags along the
  // facade, then turn the entry walk into the diagonal path.
  brick.shape([[178, 166], [194, 166], [211, 176], [220, 177], [220, 198], [178, 198]]);
  grass.shape([[179.4, 167.3], [190.56, 167.3], [194.1, 170.52], [197.3, 172.74],
    [197.3, 180.06], [179.4, 179.85]]);
  grass.shape([[201.35, 175.34], [202.7, 176.16], [210, 178.54], [217.64, 178.16],
    [217.64, 180.3], [201.35, 180.09]]);
  const court = buildings.find(b => b.id === 407402136);
  const front = edgeFrame(court.ring[5], court.ring[6]);
  const entry = (t, d) => front.point(front.length / 2 - d, t);
  const row = edgeFrame([178.7, 181.48], [218.67, 181.94]);
  landings.push({ at: row.point, width: 2.16, length: row.length });
  walks.shape([entry(0, -2.08), entry(0, 2.08), entry(2.3, 2.08), entry(2.3, -2.08)]);
  walks.ribbon([entry(2, 0), [199.33, 176.1], [201.45, 173.52]], 2.52, false);
  landings.push({ at: (t, d) => entry(t + 3.18, d), width: 2.52, length: 4.29 });

  // Round the shoulders of the parking head back into the narrow
  // drive. The curb drops on both sides of the transverse walk.
  const head = roads.find(r => r.id === 407837871).pts.at(-1);
  const arc = (cx, cz, start, radius) => Array.from({ length: 9 }, (_, i) => d => {
    const a = start + i * Math.PI / 16;
    return [cx + (radius + d) * Math.cos(a), cz + (radius + d) * Math.sin(a)];
  });
  const north = head[1] - 3.75;
  const stations = [d => [225.96, 195.7 + d],
    ...arc(223.04, 193.6, Math.PI / 2, 2.1),
    ...arc(223.04, north + 2.1, Math.PI, 2.1),
    ...arc(234.27, north + 2.1, 1.5 * Math.PI, 2.1),
    ...arc(234.77, 194.1, 0, 1.6), d => [233.96, 195.7 + d]];
  const lip = stations.map(at => at(0));
  asphalt.shape([...lip, [234.04, 198.76], [226.44, 198.7]]);
  kerbs.ribbon(lip, 0.54, false);
  sidewalkCurb(mass, stations, 0.29);
  borders.push({ stations, width: 0.29 });

  // Link the branch walk to the rear court and the angled row.
  // Run the paving straight through the dropped portion of the drive.
  const passage = [[219.6, 177.67], [219.6, 197.25], [236.16, 197.25], [236.16, 200.59]];
  brick.ribbon(passage, 2.52, false);
  walks.ribbon(passage, 1.86, false);
  panels(downtown, passage, 1.86);

  // Shear the end of each landing to the actual edge of the walk.
  function link(origin, width, edge, offset) {
    const [ax, az] = edge.point(0, offset), [bx, bz] = edge.point(1, offset);
    const distance = ([x, z]) => (x - ax) * (bz - az) - (z - az) * (bx - ax);
    const lengthAt = d => {
      const base = distance(origin(0, d));
      return base / (base - distance(origin(1, d)));
    };
    const length = lengthAt(0);
    const shear = lengthAt(1) - length;
    landings.push({ at: (t, d) => origin(t + t / length * d * shear, d), width, length });
    return length;
  }

  // Carry each patio up to the recessed doors. The shorter court
  // meets the continuous walk along the frontage instead of the lawn.
  function patio(ring, i, edge) {
    const wall = edgeFrame(ring[i], ring[i + 1]);
    const at = (t, d) => wall.point(wall.length / 2 - d, t - galleryInset);
    const width = wall.length - 0.16;
    if (!edge) {
      link(at, width, row, -1.08);
      return;
    }
    const length = 2.16 + galleryInset;
    landings.push({ at, width, length });
    link((t, d) => at(t + length, d), 1.74, edge, -1.2);
  }
  for (const i of [3, 7]) patio(court.ring, i);

  // Recessed front doors between the pairs of balcony stacks. Draw
  // each landing perpendicular to its own facade. Only the paving
  // continues through the lawn and out to the shared footway.
  for (const id of [407402128, 407402105]) {
    const { ring } = buildings.find(b => b.id === id);
    const { point, length } = edgeFrame(ring[5], ring[6]);
    const x = length / 2;
    const at = (t, d) => point(x - d, t);
    const j = id === 407402128 ? 1 : 2;
    const edge = edgeFrame(walk[j], walk[j + 1]);
    // Plant in the curb strip, clear of the full sidewalk and the
    // crossing flare at Freemason. Stagger the crowns off the entries.
    const sites = courtTreeStations[j];
    // At the tightest site the trunk centre is 36 cm from the kerb
    // and 61 cm from the flags. Align the beds to the walk and turn
    // the two longest roots down the strip, clear of the metal edge.
    const [a, b] = walk[j], [c, d] = walk[j + 1];
    sites.forEach((t, i) => {
      const turn = Math.atan2(b - d, c - a) + i * Math.PI;
      trees.push({
        id: -78100 - j * 10 - i, at: edge.point(t, 1.81), size: i ? 1.04 : 0.97,
        clearance: i ? 5.15 : 4.65, branchTurn: turn + Math.PI / 8,
        boulevard: { verge: true, court: true, narrow: true, turn },
      });
    });
    const span = link(at, 4.16, edge, -1.2);
    // Stone courts below the cantilevered decks with a narrower
    // central link to the public walk.
    for (const i of [3, 7]) patio(ring, i, edge);
    brick.shape([point(-11.5, -0.13), point(length + 11.5, -0.13),
      point(length + 11.5, 4.07), point(-11.5, 4.07)]);
    for (const side of [-1, 1]) {
      const p = (u, t) => at(t, side * u);
      grass.shape([p(2.14, 0.16), p(18.01, 0.16), p(18.01, 2.16), p(17.43, 2.75),
        p(2.56, 2.75), p(2.14, 2.33)]);

      // In front of the paired end windows, the foundation planting
      // steps up to a single upright evergreen at the brick corner.
      // Keep the bed between the splayed lawn edge and the patio flags.
      const plot = (u, v) => point(x - side * 15.89 + u, 0.84 + v);
      const bed = d => {
        const a = 1.99 + d, b = 0.55 + d;
        return [plot(-a, b - 0.22), plot(-a + 0.22, b), plot(a - 0.22, b), plot(a, b - 0.22),
          plot(a, -b + 0.22), plot(a - 0.22, -b), plot(-a + 0.22, -b), plot(-a, -b + 0.22)];
      };
      mass.loft(bed(0), bed(-0.034), 0, 0.024, FRONTAGE.hotelGlass[0], { cap: true });
      corners.shadows.patch(0, STREET, 0, 0, [[bed(-0.06), 0.44], [bed(0), 0.18], [bed(0.07), 0]], 0.026);
      for (let k = 0; k < 5; k++) {
        const upright = k === 4;
        const u = side * (1.49 - k * 0.77), v = 0.085 * Math.cos(k * 2.6 + side);
        const height = upright ? 1.31 : 0.51 + 0.09 * Math.sin(k * 2.2 + j);
        const radius = upright ? 0.32 : 0.414;
        const crown = scale => Array.from({ length: 9 }, (_, n) => {
          const angle = n * Math.PI * 2 / 9 + k;
          const r = radius * scale * (1 + 0.073 * Math.sin(3 * angle));
          return plot(u + r * Math.cos(angle), v - r * Math.sin(angle));
        });
        const [cx, cz] = plot(u, v);
        corners.shadows.disc(cx, STREET, cz, radius * 0.46, radius * 0.82, 0.58, 10, 0.028);
        const waist = height * (upright ? 0.27 : 0.46), shoulder = height * 0.78;
        const lower = crown(1), upper = crown(upright ? 0.68 : 0.88);
        mass.loft(crown(0.58), lower, 0.024, waist, leafTints[4]);
        mass.loft(lower, upper, waist, shoulder, leafTints[k % 2 ? 2 : 4]);
        mass.loft(upper, crown(upright ? 0.21 : 0.52), shoulder, height,
          leafTints[upright ? 2 : k % 2], { cap: true });
      }
    }
    walks.shape([at(0, -2.08), at(0, 2.08), at(span + 0.38, 2.08), at(span + 0.38, -2.08)]);
    // Low foundation hedges stay beneath the sills. Break at each
    // patio and leave the entire entry landing clear on both sides.
    for (const [l, r] of [[0.26, x - 2.36], [x + 2.36, length - 0.26]]) {
      // Keep the low ironwork within the old planting strip. Break
      // the clipped hedge into rounded crowns behind the pickets.
      const mulch = d => [point(l + d, 1.03 - d), point(r - d, 1.03 - d),
        point(r - d, 0.085 + d), point(l + d, 0.085 + d)];
      mass.loft(mulch(0), mulch(0.024), 0, 0.021, FRONTAGE.hotelGlass[0], { cap: true });
      corners.shadows.patch(0, STREET, 0, 0, [[mulch(0.12), 0.58], [mulch(0), 0.16], [mulch(-0.06), 0]], 0.023);
      const count = Math.ceil((r - l) / 0.87), step = (r - l) / count;
      for (let i = 0; i < count; i++) {
        const t = l + (i + 0.5) * step, top = 0.48 + 0.064 * Math.cos(t * 3);
        const crown = scale => Array.from({ length: 10 }, (_, k) => {
          const a = k * Math.PI / 5;
          return point(t + step * 0.5 * scale * Math.cos(a), 0.53 - 0.33 * scale * Math.sin(a));
        });
        mass.loft(crown(0.76), crown(1), 0, top - 0.15, leafTints[4]);
        mass.loft(crown(1), crown(0.7), top - 0.15, top, leafTints[i % 2 ? 2 : 3], { cap: true });
      }
      const bar = (a, b, y, h, size) => {
        const ring = [point(a, 0.92 + size), point(b, 0.92 + size),
          point(b, 0.92 - size), point(a, 0.92 - size)];
        mass.block(ring, { base: y, top: h, tone: FRONTAGE.tires, edges: false });
      };
      for (const y of [0.09, 0.87]) bar(l, r, y, y + 0.048, 0.026);
      const bays = Math.ceil((r - l) / 1.85);
      for (let i = 0; i <= bays; i++) {
        const t = l + 0.05 + (r - l - 0.1) * i / bays;
        bar(t - 0.037, t + 0.037, 0, 0.98, 0.037);
        bar(t - 0.049, t + 0.049, 0.98, 1.015, 0.049);
        // Small ball finials above the square caps on the entry fence.
        const finial = radius => Array.from({ length: 8 }, (_, k) =>
          point(t + radius * Math.cos(k * Math.PI / 4), 0.92 - radius * Math.sin(k * Math.PI / 4)));
        const rim = finial(0.046);
        mass.loft(finial(0.023), rim, 1.015, 1.059, FRONTAGE.tires);
        mass.loft(rim, finial(0.017), 1.059, 1.099, FRONTAGE.slate, { cap: true });
      }
      for (let i = 1; i < bays * 12; i++) {
        if (i % 12 === 0) continue;
        const t = l + 0.05 + (r - l - 0.1) * i / (bays * 12);
        bar(t - 0.012, t + 0.012, 0.13, 0.87, 0.012);
      }
    }
  }
}

// Opposite the drum the service drive cuts diagonally through the
// walk. Flare the asphalt at the boulevard and round both shoulders
// into the back lane. Keep the entire crossing between dropped ends.
function rotundaDrive({ roads, paths }, { walks, borders, landings }, asphalt, kerbs, mass, turf) {
  const drive = roads.find(r => r.id === 20593724);
  const [north, middle, south] = paths.find(p => p.id === 1324830718).pts;
  const axis = edgeFrame(drive.pts[1], drive.pts[2]);
  const corner = (start, control, end) => Array.from({ length: 7 }, (_, i) => {
    const t = i / 6, u = 1 - t;
    return start.map((v, j) => v * u * u + 2 * control[j] * u * t + end[j] * t * t);
  });
  const left = corner([379.79, 300.81], [381.42, 304.42], axis.point(0, 2.58));
  const right = corner([384.79, 311.88], [383.54, 308.98], axis.point(1.96, -2.58));
  asphalt.shape([...left, [389, 302.21], [402.5, 300.21], [406.4, 300.2],
    [406.4, 304.81], [402.8, 305.34], [389.27, 307.42], ...right.slice().reverse(), drive.pts[0]]);
  kerbs.ribbon(left, 0.54, false);
  kerbs.ribbon(right, 0.54, false);

  // The two triangular lawns taper between the footway and the
  // service lane. Use the road-side contour for both concrete and turf.
  const verge = (edge, back, turn) => {
    asphalt.shape([...edge, ...turn]);
    turf.shape([...edge, ...back]);
    kerbs.ribbon(edge, 0.58, false);
    banks(mass, borders, edge, 0, [1]);
  };
  verge([[386.42, 302.71], [388.31, 302.21],
    ...corner([400.3, 300.41], [404.22, 299.86], [404.57, 295.94]), [405.71, 283.54]],
    [[385.46, 282.1], [380.68, 283.84], [378.74, 287.8]],
    [[408.03, 283.68], [406.4, 302.5], [389, 304.8]]);
  verge([[403.09, 319.12], [402.99, 315.9], ...corner([403.14, 309.13], [403.26, 305.18], [399.44, 305.78]),
    [389.26, 307.45]], [[393.83, 318.12], [394.61, 319.39], [395.87, 319.81]],
    [[389, 304.8], [406.4, 302.5], [406.02, 315.97], [406.25, 319.12]]);
  for (const start of [north, south]) {
    const { point, length } = edgeFrame(start, middle);
    const depth = length - 2.62;
    const at = (t, d) => point(t, d * (1 + 0.29 * t / depth));
    walks.shape([at(0, 1.2), at(depth, 1.2), at(depth, -1.2), at(0, -1.2)]);
    landings.push({ length: depth, width: 2.4, at });
  }
}

// The boulevard curves tightly past the Rotunda. Follow the same
// sampled edge as the asphalt, leaving the crosswalk and slip lane open.
export function rotundaApproach(plan, avenues, asphalt, kerbs, mass, turf, corners) {
  const { roads, paths, buildings } = plan;
  const { brick, walks, grass } = avenues;
  courtWalk(plan, avenues, asphalt, kerbs, mass, corners);
  courtLane(roads, avenues, asphalt, kerbs, mass, corners.shadows);
  // Fit both gutters to the changing lane widths. The outside edge
  // of the slip lane takes over as it separates from the boulevard.
  const edge = id => carriagewayEdges(roads.find(r => r.id === id)).right;
  const west = [...edge(1477357012), ...edge(690929588).slice(1), ...edge(1064331020).slice(1)];
  const east = edge(690905440);
  function verge(bank, start, end, width) {
    const run = bank.filter(at => at(0)[1] > start && at(0)[1] < end);
    sidewalkCurb(mass, run, 0.3);
    kerbs.ribbon(run.map(at => at(0.1)), 0.62, false);
    grass.shape([...run.map(at => at(0.27)), ...run.map(at => at(width)).reverse()]);
  }
  // Switch to the slip lane at the common tangent. Keep the curb
  // clear of the diagonal crossing through the Market Street island.
  const outer = [...west.filter(at => at(0)[1] < 360.1),
    ...edge(20592954).filter(at => at(0)[1] > 361)];
  verge(outer, 261, 364, 1.08);
  rotundaDrive(plan, avenues, asphalt, kerbs, mass, turf);
  verge(east, 247, 302, 1.24);
  verge(east, 311, 373, 1.24);
  freemasonTurn({ roads, paths, buildings }, brick, grass, walks, asphalt, kerbs, mass, corners);
  const walk = paths.find(p => p.id === 392769158);
  brick.ribbon(walk.pts.slice(1, 9), 4.35, false);
  brick.ribbon(walk.pts.slice(8), 3.65, false);

  // Return the concrete walk around the Market Street turn. Stop the
  // stone short of the crossing at both ends of the planting strip.
  const market = [[326.1, 368.86], [329.83, 370.39], [335.98, 372.69],
    [340.91, 373.96], [346.92, 375.19], [352.48, 376.02], [355.96, 376.04],
    [358.81, 375.84], [361.27, 374.42], [363.1, 372.98]];
  const returnEdge = market.slice(0, 8);
  kerbs.ribbon(returnEdge, 0.6, false);
  sidewalkCurb(mass, returnEdge.map(([x, z]) => d => [x, z + 0.15 - d]), 0.3);
  walks.shape([...market.map(([x, z]) => [x, z - 0.14]), [362.18, 371.12],
    [358.64, 373.31], [348.1, 373.07], [336.32, 370.23], [326.1, 365.92]]);
  asphalt.shape([...market, [361.74, 376.72], [353.27, 381.38], [344, 379.6], [326, 373.72]]);
  walks.shape([[358.4, 374.77], [361.22, 373.68], [364.9, 371.45], [367.18, 366.52],
    [367.58, 361.18], [364.81, 360.73], [362.36, 369.04], [357.7, 372.96]]);

  // Round the lawn where the service spur meets the turning court.
  // Join the straight gutter to the two lane tangents, keeping the
  // verge and asphalt on opposite sides of the same quarter turn.
  const turn = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 9 * 0.5 - 0.15) * Math.PI;
    return [298.12 + 1.92 * Math.cos(a), 316.45 + 1.92 * Math.sin(a)];
  });
  const gutter = points => sidewalkKerb(points, kerbs, mass, corners.shadows, 0.16, 0.68, [], true);
  const shoulder = courtEdge([[298.12, 294.46], [297.57, 297.16, 1.2], [297.3, 305.38, 2.1],
    [297.96, 309.03], [298.96, 313.9, 0.81], ...turn, [290.1, 323.07], [279.15, 328.54]]);
  turf.shape([[268, 295], [284, 291], [287, 297], ...shoulder, [275, 328], [269, 320]]);
  asphalt.shape([...shoulder, [281, 331], [304.28, 319.37], [302.09, 313.56],
    [300.34, 305.41], [300.59, 297.41], [302.06, 295.32]]);
  gutter(shoulder);
  turf.shape([[328, 279], [335, 290], [328, 288], [317, 290], [314, 289]]);

  // The two parking ranks meet at different angles. Taper the planted
  // median between them, leaving both inside corners free for turning.
  const seam = [333.435, 336.285];
  const island = courtEdge([seam, [340.15, 334.88, 1.98], [342.25, 338.06, 1.56],
    [339.66, 340.1, 1.18], [337.51, 344.2, 1.88], [327.49, 341.32, 1.72],
    [326.72, 337.69, 1.84], seam]);
  turf.shape(island.slice(1));
  sidewalkKerb(island, kerbs, mass, corners.shadows);
  // Keep the open wells on the grass side of the gutter, away from
  // the circular walk, the west landing and the south crossing.
  [[329.52, 339.54], [339.18, 337.53], [350.33, 367.55], [294.83, 310.5]].forEach((at, i) => {
    avenues.trees.push({ id: -78240 - i, at, size: i < 2 ? 0.86 : 1.04, clearance: 4.28,
      boulevard: { verge: true, court: true, gratedEdge: true, radius: 0.87, turn: 0 } });
  });
  // The two ends of the lot narrow into planted shoulders. Follow the
  // parking loop back to the public walk without crossing either aisle.
  const south = courtEdge([[319.8, 356.18], [327.34, 359.26], [344.27, 365.17, 2.75],
    [349.92, 365.36, 1.92], [353.62, 363.51, 1.87], [356.86, 359.75, 1.82],
    [357.59, 355.96, 1.86], [357.06, 350.15, 2.6], [351.2, 329.42]]);
  turf.shape([...south, [355.62, 329.18], [360.38, 339.4], [364.64, 365.38],
    [361, 371.06], [358.7, 372.41], [347.5, 372.03], [336.61, 369.25], [321.84, 362.93]]);

  // Follow the diagonal rank back out to the avenue. One edge sets
  // the lawn, the curb and the paving so no bare triangle shows
  // between the mapped parking polygon and either access lane.
  const bank = [[279.15, 335.44], [297.9, 326.06], [299.24, 325.73], [300.44, 326.01],
    [301.3, 326.97], [301.4, 328.15], [295.76, 347.06], [295.18, 348.23], [294.33, 348.89]];
  turf.shape([...bank, [287.57, 342.05]]);
  kerbs.ribbon(bank, 0.62, false);
  banks(mass, avenues.borders, bank, 0, [-1]);
  const lot = plan.areas.find(a => a.id === 1195338300).ring;
  // Stop at the surveyed perimeter. Asphalt across the boundary
  // would suppress the diagonal spaces along both parking ranks.
  asphalt.shape([bank[0], [279, 332], [303.67, 319.48], lot[1], lot[0], lot.at(-1),
    [298.56, 357.56], [292.95, 352.64], ...bank.slice(1).reverse()]);

  // A flush concrete apron joins the crossing to the outer row.
  // Sweep the road up to it and turn the curb down beside the path.
  const crossing = walk.pts.at(-1);
  const approach = edgeFrame([313.42, 360.25], crossing);
  walks.ribbon([approach.point(0), crossing], 2.4, false);
  avenues.landings.push({ width: 2.4, length: approach.length, at: approach.point });
  const lip = [approach.point(2.7, 1.2), [316.31, 359.48], [316.73, 358.18],
    [317.55, 356.78], [318.56, 356.17], south[0]];
  turf.shape([...lip, [327.34, 359.26], [327.4, 366.3], crossing]);
  kerbs.ribbon(lip, 0.62, false);
  banks(mass, avenues.borders, lip, 0, [-1]);
  asphalt.shape([lot.at(-1), lot.at(-2), approach.point(0, -1.2), crossing,
    [319.72, 371.53], [310.57, 366.44], [298.56, 357.56]]);

  // The masonry drum sits on a concentric concrete walk. The low
  // parking curb stops either side of the west entry and its forecourt.
  const { box } = buildings.find(b => b.id === 407402081);
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const radius = (box.maxX - box.minX) / 2;
  const at = a => d => [x + Math.cos(a) * (radius + d), z + Math.sin(a) * (radius + d)];
  const rim = Array.from({ length: 97 }, (_, i) => at(i * Math.PI / 48));
  brick.disc(x, z, radius + 2.2, 96);
  walks.ribbon(rim.map(p => p(0.67)), 1.98, false);
  // Use the same radial stations for the scored sidewalk, dropped
  // curb and court. Leave the street side to the boulevard paving
  // where the two paths converge in front of the glass doors.
  const angle = Math.PI / 48;
  const arcWalk = (a, b) => {
    const mid = radius + 0.79;
    const point = (t, d) => at(a * angle + t / mid)(0.79 + d);
    avenues.downtown.push({ at: point, half: 0.84, length: (b - a) * angle * mid,
      turn: -Math.PI / 2 - a * angle, startCut: 0, endCut: 0, promenade: true });
  };
  arcWalk(-3, 39);
  arcWalk(45, 87);
  // Each landing replaces exactly six stations of the circular walk.
  // Intersect each joint with the inside edge of the boulevard sidewalk
  // so the outer row meets the straight run without a wedge of brick.
  const apron = (i, files, reach) => {
    const width = 6 * angle * radius, length = reach(i * angle) + 0.05;
    const station = (t, d) => {
      const a = i * angle - d / radius;
      return at(a)((reach(a) + 0.05) * t / length - 0.05);
    };
    const ends = [-width / 2, 0, width / 2];
    walks.shape([...ends.map(d => station(0, d)), ...ends.reverse().map(d => station(length, d))]);
    avenues.landings.push({ length, width, files, at: station });
  };
  // One file per glazed bay or door, plus one beyond each jamb.
  apron(42, 5, () => 1.65);
  const [ax, az] = walk.pts[3], [bx, bz] = walk.pts[4];
  const span = Math.hypot(bx - ax, bz - az);
  const nx = (bz - az) / span, nz = (ax - bx) / span;
  const setback = (ax - x) * nx + (az - z) * nz - walk.width / 2;
  apron(90, 6, a => setback / (nx * Math.cos(a) + nz * Math.sin(a)) - radius);
  // Curl the parking shoulder into the walk at a shared radial
  // station. Use the same curve to close the asphalt on the inside.
  const turnIn = [south.at(-1), [350.43, 326.62], [349.74, 325.42],
    [348.55, 324.7], [347.08, 324.55], [345.65, 324.91], [338.6, 327.48],
    [337.54, 327.44], [336.92, 326.88], [336.88, 326.13], rim[15](1.79)];
  turf.shape([...turnIn.slice().reverse(), south.at(-2), [358.54, 350.8],
    [359.39, 349.37], [359.05, 337.8], [352.21, 321.89], [347.13, 312.07],
    ...rim.slice(2, 15).map(p => p(1.63))]);
  gutter([...south, ...courtEdge(turnIn).slice(1)]);
  asphalt.shape([...turnIn, ...rim.slice(16, 20).map(p => p(1.79)),
    [333, 331.6], [335.6, 331.2], [345.2, 327.8], [347.1, 334.55]]);
  // Join the two service-road tangents with an annular lane. The
  // planting islands and open parking bays remain outside its sweep.
  const bend = rim.slice(16, 62);
  // At the back of the drum the lane straightens out. Carry the
  // asphalt to its centreline so no wedges remain between ribbons.
  asphalt.shape([...bend.map(p => p(1.91)), [310.64, 289.02], [303.48, 293.4],
    [300.59, 297.41], [300.34, 305.41], [302.09, 313.56], [304.28, 319.37],
    ...rim.slice(16, 41).map(p => p(6.44)).reverse()]);
  kerbs.ribbon(rim.slice(15, 60).map(p => p(1.79)), 0.54, false);
  courtCurb(mass, rim, avenues.yellow);
  // Widen the service spur to a squared paved court behind the houses.
  asphalt.shape([[301, 297], [304, 292], [323, 279.4], [326.5, 284.8],
    [324.4, 287], [314, 290], [305, 298]]);
}
