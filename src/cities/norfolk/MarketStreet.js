import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from './materials.js';
import { sidewalkCurb } from './PlazaApproach.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { face } from './landmarks/StreetFront.js';
import { marketPortal } from './landmarks/MarketPortal.js';
import { marketGate } from './landmarks/MacArthur.js';
import { marketPorch, shopAprons, shopLandings, shopParapet } from './landmarks/MarketShops.js';
import { marketDetails, marketFork, medianEnds, medianHedge, roundedEnd } from './props/MarketCourt.js';
import { eastGutter, sillStones } from './props/EastCorners.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';
import { courtRim, serviceLink } from './MarketLayout.js';

function bend(a, b, c) {
  return Array.from({ length: 11 }, (_, i) => {
    const t = i / 10, s = 1 - t;
    return a.map((v, j) => v * s * s + 2 * s * t * b[j] + t * t * c[j]);
  });
}

// A shallow V along the traffic side of the curb. Use the
// same normals for the two shoulders of the pan and the painted line,
// including the short wedges where the two planting beds turn back.
function gutterPan(mass, stations) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const { length } = edgeFrame(a(0), b(0));
    const count = Math.max(1, Math.round(length / 1.55));
    const at = (u, d) => {
      const [x, z] = a(-d), [p, q] = b(-d);
      return [x + u * (p - x), z + u * (q - z)];
    };
    for (let j = 0; j < count; j++) {
      const gap = Math.min(0.009 / length, 0.032);
      const l = j / count + gap, r = (j + 1) / count - gap;
      const strip = (front, back) => [at(l, front), at(r, front), at(r, back), at(l, back)];
      mass.loft(strip(0.208, 0), strip(0.202, 0), 0, 0.008, FRONTAGE.roofs[1], { cap: true });
      mass.loft(strip(0.105, 0), strip(0.026, 0), 0.008, 0.024, FRONTAGE.roofs[3], { cap: true });
      mass.loft(strip(0.202, 0.125), strip(0.202, 0.19), 0.008, 0.015, FRONTAGE.roofs[0], { cap: true });
    }
  }
}

// Fit a flush granite lip to the unequal flares at the garage.
// Cut the joints along the lane dividers, then ease the exposed edge
// down to the asphalt. The walk arrives on the wide end of the fan.
function gateApron(mass, throat, inner, outer, borders, { shadows, street }) {
  // Pair the two short north chords with four south chords. The
  // previous straight end cuts crossed the inside of the flared curb.
  const along = (bank, t) => {
    const u = (bank.length - 1) * t, i = Math.min(Math.floor(u), bank.length - 2);
    return bank[i].map((v, j) => v + (bank[i + 1][j] - v) * (u - i));
  };
  const mix = (u, t) => {
    const [x, z] = along(inner, t), [p, q] = along(outer, t);
    return [x + (p - x) * u, z + (q - z) * u];
  };
  const slab = (l, r, start, end) => [mix(l, end), mix(r, end), mix(r, start), mix(l, start)];
  const { roofs, slate, cornice } = FRONTAGE;
  // Turn the existing brick border across each lane, with a full
  // soldier course down either side. End a row at every curb vertex
  // so neither edge bridges across the flare.
  const cuts = [0, 0.25, 0.5, 0.75, 0.86];
  const header = 0.22 / throat.length;
  for (const side of [0, 0.5]) {
    const a = side + 0.066, b = side + 0.434;
    for (const u of [a, b - header]) {
      borders.push({ width: 0, stations: cuts.map(t => d => mix(u + d / throat.length, t)) });
    }
    for (let j = 1; j < cuts.length; j++) {
      const start = cuts[j - 1], end = cuts[j];
      const rows = Math.round((end - start) * 24);
      for (let k = 0; k < rows; k++) {
        const across = u => d => mix(u, start + (end - start) * (k + d / 0.22) / rows);
        borders.push({ width: 0, stations: [across(a + header), across(b - header)] });
      }
    }
  }
  for (const u of [0.002, 0.5, 0.998]) {
    for (let j = 0; j < 4; j++) {
      const seam = slab(u - 0.001, u + 0.001, j / 4, Math.min((j + 1) / 4, 0.924));
      mass.block(seam, { top: 0.012, tone: roofs[1], roof: roofs[1], edges: false });
    }
  }
  mass.block(slab(0, 1, 0.924, 1), { top: 0.009, tone: slate, roof: slate, edges: false });
  for (let i = 0; i < 8; i++) {
    const l = i / 8 + 0.001, r = (i + 1) / 8 - 0.001;
    mass.loft(slab(l, r, 0.929, 0.999), slab(l, r, 0.936, 0.981), 0.009, 0.023, cornice, { cap: true });
  }
  const shade = d => throat.rect(-d, throat.length + d, 1.45 + d, -0.04 - d);
  shadows.patch(0, street, 0, 0, [[shade(0), 0.36], [shade(0.66), 0.14], [shade(1.42), 0]], 0.036);
}

// Mitre the two files of flags at a change of direction. Interpolate
// the cut over the whole bay so the inside file never folds back.
function walk(landings, pts, width, start = 0, end = 0, sill = null) {
  const runs = pts.slice(1).map((end, i) => edgeFrame(pts[i], end));
  const cuts = pts.map(([x, z], i) => {
    if (!i) return -start;
    if (i === runs.length) return end;
    const [a, b] = pts[i - 1], [c, d] = pts[i + 1];
    return Math.tan((Math.atan2(d - z, c - x) - Math.atan2(z - b, x - a)) / 2);
  });
  // A cut advances one run by exactly what it takes off the next.
  runs.forEach(({ length, point }, i) => {
    landings.push({ length, width, at(t, d) {
      const u = t / length;
      if (sill && i === runs.length - 1) {
        const a = point(-d * cuts[i], d), b = sill(d / (width / 2));
        return a.map((v, k) => v + u * (b[k] - v));
      }
      return point(t + d * (u * cuts[i + 1] - (1 - u) * cuts[i]), d);
    } });
  });
}

// Three two-file walks meet at each fork. Cut them square at the
// same distance from the centre, keeping the six ends in paving order.
function gardenWalks(landings, sidewalk) {
  const north = [261.38, 367.69], south = [277.47, 383.55];
  const half = 1.12;
  const fork = centre => {
    const corners = [];
    const start = to => {
      const { point } = edgeFrame(centre, to);
      corners.push(point(1.76, half), point(1.76, -half));
      return point(1.76);
    };
    return { centre, corners, start };
  };
  const a = fork(north), b = fork(south);
  // Both outer paths arrive on a mitre. Use the two actual inside
  // edges so the cut follows the turn, including its centre joint.
  const toBend = (from, before, after) => {
    const cut = u => u > 0 ? before.at(before.length - u * half, -before.width / 2)
      : after.at(-u * half, -after.width / 2);
    walk(landings, [from.start(cut(0)), cut(0)], 2 * half, 0, 0, cut);
  };
  const west = [252.07, north[1]];
  walk(landings, [west, a.start(west)], 2 * half, -8.74 / 9.16);
  toBend(a, sidewalk[1], sidewalk[2]);
  walk(landings, [a.start(south), b.start(north)], 2 * half);
  toBend(b, sidewalk[5], sidewalk[6]);
  // End on the north edge of the fan, east of the shop walk.
  const fan = [269.44, 394.8];
  walk(landings, [b.start(fan), fan], 2 * half, 0, (fan[0] - south[0]) / (fan[1] - south[1]));
  return [a, b];
}

// Tangent returns around the lawns. The edging faces into the bed
// so its full width stays outside the path, including at tight turns.
function lawn(ring, mass, borders, turf) {
  const curve = ring.flatMap(([x, z], i) => {
    const cut = end => {
      const { length, point } = edgeFrame([x, z], end);
      return point(Math.min(length * 0.31, 1.76));
    };
    const a = cut(ring[(i + ring.length - 1) % ring.length]);
    const b = cut(ring[(i + 1) % ring.length]);
    return bend(a, [x, z], b).filter((_, j) => j % 2 === 0);
  });
  turf.shape(curve);
  const stations = curve.map(([x, z], i) => {
    const [a, b] = curve[(i + curve.length - 1) % curve.length], [u, v] = curve[(i + 1) % curve.length];
    const frame = edgeFrame([x, z], [x + u - a, z + v - b]);
    return d => frame.point(0, -d);
  });
  stations.push(stations[0]);
  sidewalkCurb(mass, stations, 0.16, false, false);
  borders.push({ stations: stations.map(at => d => at(-d)), width: 0 });
}

function planting({ shrubs, shadows, street }, a, b, width) {
  const { point, length } = edgeFrame(a, b);
  const n = Math.ceil(length / (width * 1.18));
  for (let i = 0; i <= n; i++) {
    const [x, z] = point(i * length / n, 0.11 * Math.sin(i * 2.7));
    const h = (0.52 + 0.12 * Math.cos(i * 1.64 + a[0])) * width;
    const plant = new IcosahedronGeometry(1, 1).scale(width, h, width * 0.84);
    shrubs.add(plant, x, street + h * 0.64, z, x + i);
    shadows.disc(x, street, z, width * 0.63, width * 1.36, 0.54);
  }
}

// The middle survey link runs between carriageway centres. Put the
// waiting area between the actual gutters and carry the paving back
// to the little triangle at the fork. No raised sill across the walk.
function marketCrossing(avenues, path, plates, mass, island) {
  const { bars, crossingBed, landings } = avenues;
  const [a, , , b] = path(1324826984);
  const { point, length } = edgeFrame(a, b);
  const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
  for (const [start, end] of [[0.72, 8.24], [13.34, length - 1.83]]) {
    paintLadder(crossingBed, bars, point, 3.2, start, end);
    plates.push([...point(start - 0.55), turn], [...point(end + 0.55), turn + Math.PI]);
  }
  landings.push({ width: 3.2, length: 5.1, at: (t, d) => point(8.24 + t, d) });
  // Fan the last flags to the angled kerb of the triangular bed.
  const edge = edgeFrame(island.at(-2), island.at(-1));
  landings.push({ width: 5.1, length: 1.26, files: 3, at(t, d) {
    const [x, z] = point(10.79 - d, 1.6);
    const [u, v] = edge.point((0.5 + d / 5.1) * edge.length);
    return [x + (u - x) * t / 1.26, z + (v - z) * t / 1.26];
  } });
  const refuge = (t, d) => point(10.79 + d, -1.6 - t);
  landings.push({ width: 4.6, length: 9.4, files: 3, at: refuge });
  // Lower the first coping stones beside the tactile plates. Return
  // the other ends toward the narrow strip between the carriageways.
  for (const sign of [-1, 1]) {
    const stations = [0, 9.4].map(t => d => refuge(t, sign * (2.55 - d)));
    sidewalkCurb(mass, stations, 0.25);
  }
}

// The two shallow diagonal approaches merge beyond the island. Keep
// the lane arrows on their own tangents, clear of the parking gates.
function arrow(white, from, to) {
  const { point } = edgeFrame(from, to);
  white.shape([[0, -0.13], [2.35, -0.13], [2.12, -0.59], [3.86, 0],
    [2.12, 0.59], [2.35, 0.13], [0, 0.13]].map(([t, d]) => point(t, d)));
}

// Meet each driveway at its actual angle to the diagonal. Intersect
// the gutter with the side of the aisle, then round the lip between
// the two tangents. No curb crosses either driveway.
function driveLip({ pts, width }, a, b, reverse = false) {
  const drive = reverse ? edgeFrame(pts.at(-1), pts.at(-2)) : edgeFrame(pts[0], pts[1]);
  const [x, z] = drive.point(0, width / 2);
  const [u, v] = drive.point(1, width / 2);
  const offset = ([p, q]) => (p - x) * (v - z) - (q - z) * (u - x);
  const t = offset(a) / (offset(a) - offset(b));
  const corner = a.map((value, i) => value + (b[i] - value) * t);
  const along = edgeFrame(corner, a).point(2.1);
  const into = [corner[0] + 2.1 * (u - x), corner[1] + 2.1 * (v - z)];
  return bend(along, corner, into);
}

// The skew crossing interrupts both gutters. A flush granite course
// continues from curb to curb in front of the tactile panels. Set the
// cuts on the plate joints and leave the drainage slots exposed.
function crossingSill(mass, left, right) {
  const { point, length } = edgeFrame(left, right);
  const mid = length / 2;
  const cuts = [0, mid - 1.36, mid - 1.016, mid - 0.339, mid + 0.339, mid + 1.016, mid + 1.36, length];
  const slab = (l, r, front, back) => [point(l, front), point(r, front), point(r, back), point(l, back)];
  mass.block(slab(0, length, 0.188, -0.096), { top: 0.004, tone: FRONTAGE.slate, roof: FRONTAGE.slate, edges: false });
  for (let i = 1; i < cuts.length; i++) {
    const l = cuts[i - 1] + 0.006, r = cuts[i] - 0.006;
    // Drop the street face to the asphalt before the first painted bar.
    mass.loft(slab(l, r, 0.187, -0.095), slab(l, r, 0.11, -0.09),
      0.004, 0.014, FRONTAGE.roofs[2], { cap: true });
    if (i !== 1 && i !== cuts.length - 1) continue;
    // Turn the outside corner at the back of the curb. Clip the
    // diagonal into the brick header instead of projecting a square
    // corner past the narrow end of the landing.
    const wing = inset => {
      const corner = (u, d) => point(i === 1 ? l + u : r - u, -d);
      const w = r - l - inset;
      const ring = [corner(inset, 0.103 + inset), corner(w, 0.103 + inset),
        corner(w, 0.99 - inset), corner(0.73, 0.99 - inset), corner(inset, 0.31 - inset)];
      return i === 1 ? ring : ring.reverse();
    };
    mass.loft(wing(0), wing(0.012), 0, 0.014, FRONTAGE.cornice, { cap: true });
  }
}

// Four walks converge just beyond the eastern ramp. Cut each one
// against a side of the same skew landing. The north and south
// approaches previously met the crossing at only a single corner.
function crossingLanding(landings, through, bottom, opposite, opening) {
  // Intersect the inside edges at the surveyed bend. The two cuts
  // through that point stay square to the incoming files of flags.
  const joint = through.at(-2), half = 1.2;
  const upper = edgeFrame(joint, through.at(-3)), lower = edgeFrame(joint, bottom[0]);
  const [x, z] = upper.point(1), [u, v] = lower.point(1);
  const cosine = (x - joint[0]) * (u - joint[0]) + (z - joint[1]) * (v - joint[1]);
  const cut = half * Math.sqrt((1 + cosine) / (1 - cosine));
  const b = upper.point(cut, half), c = upper.point(cut, -half), d = lower.point(cut, -half);
  const a = [b[0] - 2 * half, b[1] - 0.12];
  const mix = (p, q, t) => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
  const approach = (run, l, r) => walk(landings, [...run, mix(l, r, 0.5)], 2 * half, 0, 0,
    u => mix(l, r, (1 + u) / 2));
  approach([[309.14, 394.04], [297.68, 391.24]], a, b);
  approach([through[0], ...through.slice(2, -2)], b, c);
  approach([[305.29, 405.04], ...bottom.slice().reverse()], c, d);

  const west = u => mix(d, a, (u + 1) / 2);
  const fill = (start, end) => {
    const { length } = edgeFrame(start(0), end(0));
    landings.push({ width: 2 * half, length, at: (t, v) => mix(start(v / half), end(v / half), t / length) });
  };
  fill(u => opposite(u * opening), west);
  fill(west, u => mix(c, b, (u + 1) / 2));
}

// The north wall and the promenade are slightly out of parallel.
// The brick walk widens into two little seating bays in the garden.
// Cut back the lawn before rounding it so the curb and perimeter
// course turn into the recess, leaving the diagonal flags untouched.
function seatBay(mass, { street, shadows }, bed, edge, fraction) {
  const frame = edgeFrame(bed[edge], bed[edge + 1]);
  const mid = frame.length * fraction;
  const at = (t, d) => frame.point(mid + t, d);
  bed.splice(edge + 1, 0, at(-2.08, 0), at(-1.96, -1.86), at(1.96, -1.86), at(2.08, 0));
  const { band, rect } = face(mass, at(-1, 0), at(1, 0));
  const { lintel, precast, cornice, bronze, slate } = FRONTAGE;
  // Recess the joint bed and ease the edges of the three flags
  // into the brick. The two plinths sit squarely on the outer flags.
  band(-0.418, 2.418, 0, 0.008, -0.043, slate, -1.452);
  for (let j = 0; j < 3; j++) {
    const x = j * 0.95 - 0.425;
    const flag = d => rect(x + d, x + 0.95 - d, -0.035 - d, -1.46 + d);
    mass.loft(flag(0.007), flag(0.019), 0.008, 0.018, cornice, { cap: true });
  }
  for (const t of [-0.72, 0.72]) {
    const [x, z] = at(t, -1.08);
    shadows.disc(x, street + 0.018, z, 0.16, 0.45, 0.68);
    const leg = (w, r) => rect(1 + t - w, 1 + t + w, -1.08 + r, -1.08 - r);
    band(1 + t - 0.16, 1 + t + 0.16, 0.018, 0.055, -0.876, slate, -1.284);
    mass.loft(leg(0.16, 0.204), leg(0.12, 0.166), 0.055, 0.094, bronze, { cap: true });
    mass.loft(leg(0.108, 0.15), leg(0.16, 0.226), 0.094, 0.31, precast);
    mass.loft(leg(0.16, 0.226), leg(0.182, 0.244), 0.31, 0.35, lintel, { soffit: true });
  }
  // Return the bronze reveal around the clipped ends. The stone
  // rolls over the front and back in two slopes above the drip.
  const seat = (w, r, cut) => [
    [-w + cut, r], [w - cut, r], [w, r - cut], [w, cut - r],
    [w - cut, -r], [cut - w, -r], [-w, cut - r], [-w, r - cut],
  ].map(([u, v]) => at(u, v - 1.08));
  const rail = seat(1.034, 0.262, 0.046), edgeCut = seat(1.07, 0.307, 0.064);
  const shoulder = seat(1.058, 0.295, 0.057);
  mass.loft(rail, rail, 0.35, 0.386, bronze, { soffit: true });
  mass.loft(rail, edgeCut, 0.386, 0.411, precast);
  mass.loft(edgeCut, edgeCut, 0.411, 0.482, precast);
  mass.loft(edgeCut, shoulder, 0.482, 0.508, lintel);
  mass.loft(shoulder, seat(1.03, 0.267, 0.042), 0.508, 0.522, lintel, { cap: true });
  const [x, z] = at(0, -1.08), [a, b] = at(1, -1.08);
  shadows.pad(x, street + 0.018, z, 2.13, 0.58, Math.atan2(z - b, a - x), 0.42, 0.48);
}

// Square, low path lights seen in the planting by the side door.
// Keep the hood and its shielded light entirely over the soil.
function bedLight(mass, { shadows, street }, [x, z]) {
  const { slate, bronze, cornice, lintel } = FRONTAGE;
  const { band, rect } = face(mass, [x, z], [x, z + 1]);
  const square = r => rect(-r, r, r, -r);
  band(-0.15, 0.15, 0, 0.104, 0.15, cornice, -0.15);
  band(-0.086, 0.086, 0.104, 0.8, 0.086, bronze, -0.086);
  band(-0.131, 0.131, 0.8, 0.857, 0.131, slate, -0.131);
  band(-0.113, 0.113, 0.857, 0.942, 0.113, lintel, -0.113);
  mass.loft(square(0.225), square(0.127), 0.942, 1.061, slate, { cap: true, soffit: true });
  shadows.disc(x, street, z, 0.15, 0.46, 0.67);
}

// Set out the side door from the brick corner, then intersect each
// side of its short path with the inside edge of the through walk.
function porchWalk(mass, ring, { landings, borders, trees }, garden, hedgerows, promenade, width) {
  const door = 4.64;
  marketPorch(mass, ring, door);
  const wall = edgeFrame(ring[8], ring[9]);
  const walk = edgeFrame(...promenade);
  const [x, z] = walk.point(0, -width / 2), [u, v] = walk.point(walk.length, -width / 2);
  const edge = t => x + (u - x) * (t - z) / (v - z);
  const length = edge(wall.point(door)[1]) - wall.point(door)[0];
  landings.push({ length, width: 1.86, files: 1, at(t, d) {
    const [a, b] = wall.point(door - d);
    return [a + (edge(b) - a) * t / length, b];
  } });

  // Fill the notch at the garage with the taller tree behind the
  // low planting. Clip its outer edge parallel to the diagonal walk.
  const corner = edgeFrame(ring[7], ring[8]);
  const at = (t, d) => corner.point(t, d);
  lawn([at(0.39, 0.38), at(0.39, 3.9), at(1.66, 3.9), at(5.84, 0.38)], mass, borders, garden.turf);
  trees.push({ id: -69125, at: at(2.26, 2.18), size: 0.49, clearance: 3.82 });
  planting(garden, at(0.98, 1.04), at(0.98, 3.36), 0.49);
  planting(garden, at(2.87, 0.96), at(4.28, 0.96), 0.44);
  for (const site of [at(1.68, 3.1), wall.point(2.81, 2.08), wall.point(7.04, 2.44),
    wall.point(15.89, 4.68), [260.1, 434.99], [255.76, 443.86]]) bedLight(mass, garden, site);

  // Split the two gardens at the sill. Turn the long bed with the
  // diagonal, well behind the junction with the fan of stone flags.
  const plot = corners => lawn(corners.map(([t, d]) => wall.point(t, d)), mass, borders, garden.turf);
  plot([[0.48, 0.41], [1.74, 2.82], [door - 1.28, 2.82], [door - 1.28, 0.41]]);
  plot([[door + 1.28, 0.41], [door + 1.28, 3.06], [12.16, 3.26],
    [15.76, 5.44], [16.72, 5.44], [16.72, 0.41]]);
  planting(garden, wall.point(1.58, 1.06), wall.point(2.68, 1.06), 0.43);
  hedgerows.push([wall.point(8.31, 1.47), wall.point(7.12, 1.47)],
    [wall.point(15.53, 1.66), wall.point(11.84, 1.66)]);
  planting(garden, wall.point(13.02, 2.81), wall.point(15.56, 3.61), 0.58);
  trees.push({ id: -69122, at: wall.point(10.07, 1.91), size: 0.51, clearance: 3.3 });
  // Turn a low curb inside the existing triangular lawn. The flush
  // brick border belongs to the deck walk. Leave that course intact
  // and tuck the last shrubs into the narrow end behind the tree.
  const bed = [[254.38, 433.24], [260.21, 432.92], [261.3, 434.09],
    [256.22, 447.55], [254.57, 447.55], [253.96, 446.88]];
  const angles = bed.map(([x, z], i) => {
    const [u, v] = bed[(i + 1) % bed.length];
    return Math.atan2(v - z, u - x);
  });
  const inside = bed.map(([x, z], i) => {
    const a = angles.at(i - 1), b = angles[i];
    const scale = 1 / (1 + Math.cos(a - b));
    return d => [x - d * scale * (Math.sin(a) + Math.sin(b)), z + d * scale * (Math.cos(a) + Math.cos(b))];
  });
  sidewalkCurb(mass, [...inside, inside[0]], 0.18, false, false);
  planting(garden, [255.42, 434.36], [255.33, 443.18], 0.73);
  planting(garden, [255.38, 444.05], [255.24, 446.64], 0.5);
  planting(garden, [256.56, 434.25], [259.61, 434.17], 0.67);
  planting(garden, [259.85, 435.02], [259.05, 437.22], 0.48);
  trees.push({ id: -69124, at: [257.68, 436.87], size: 0.86, clearance: 3.1 });
}

// Continue the two files of paving at the end of the garage lane.
// Both the curb and the walk turn onto the sloping Market approach
// before the brick corner. Use the same cross cuts for the paving
// and the edge of the asphalt so neither clips the gutter.
function forkWalk({ pts, width }, lane, crossing, { brick, walks, borders, landings }, asphalt, kerbs, mass) {
  const entry = edgeFrame(pts[0], pts[1]);
  const join = [227.4, 308.2], finish = entry.point(entry.length, -width / 2);
  const line = bend(join, [237.58, 308.0], finish);
  // Match the last stone on the existing side lane and the south
  // edge of its ramp. Only the walk continues past this joint.
  const down = edgeFrame(lane.pts[1], lane.pts[0]);
  const bottom = down.point(down.length - 1.04, -lane.width / 2);
  const ramp = edgeFrame(crossing.pts[2], crossing.pts[4]);
  const lip = d => ramp.point(ramp.length - lane.width / 2 - d, -crossing.width / 2);
  line.push(...bend(finish, entry.point(entry.length - 3.8, -width / 2), bottom).slice(1));
  const stations = courtRim(line, -1, kerbs, mass, borders);
  gutterPan(mass, stations);
  asphalt.shape([...line, ...pts]);
  brick.shape([...line, [234.6, 289.64], [235.79, 300.92], [227.28, 302.23]]);

  // Follow the inner arc in metres along the walk, then run straight
  // past the house. Keep the original sidewalk width through the bend.
  const walk = [...stations, lip], distance = [0];
  for (let i = 1; i < walk.length; i++) {
    distance.push(distance[i - 1] + edgeFrame(walk[i - 1](1.66), walk[i](1.66)).length);
  }
  const at = (t, d) => {
    let i = 1;
    while (i < walk.length - 1 && distance[i] < t) i++;
    const u = (t - distance[i - 1]) / (distance[i] - distance[i - 1]);
    const a = walk[i - 1](1.66 + d), b = walk[i](1.66 + d);
    return a.map((v, j) => v + u * (b[j] - v));
  };
  walks.shape([...walk.map(s => s(0.58)), ...walk.map(s => s(2.74)).reverse()]);
  landings.push({ length: distance.at(-1), width: 2.16, at });
}

// Where the lane behind the deck splits, the three road ribbons left
// a sharp wedge of bare ground. Round the ends inside the lane edges
// and carry the asphalt from each centreline to the new stonework.
function serviceFork(stem, branch, { brick, borders }, asphalt, kerbs, mass) {
  // Keep the inside radius wider than the kerb and brick combined.
  // The shallow fourth corner needs only a short tangent easing.
  const a = [244.12, 301.23], b = [245.29, 310.85], c = [238.76, 309.34], d = [242.52, 304.42];
  const island = [
    ...roundedEnd([243.7, 303.65], 0.71, d, b),
    ...roundedEnd([244.3, 309.75], 0.85, a, c),
    ...roundedEnd([240.17, 308.83], 0.81, b, d),
    ...bend(edgeFrame(d, c).point(1.38), d, edgeFrame(d, a).point(0.86)),
  ];
  asphalt.shape([...stem, ...branch.pts], [island]);
  brick.shape(island);
  gutterPan(mass, courtRim(island, 1, kerbs, mass, borders, true));
}

function forkEntrance(approach, crossing, lane, half, { brick, landings }, asphalt) {
  // The east lane narrows as it leaves the crossing. Match the end
  // of the existing street curb, then ease into the service road at
  // its surveyed angle. Carry the gutter through the former gap.
  const down = edgeFrame(approach.pts[1], approach.pts[0]);
  const join = down.point(down.length - 1.04, approach.width / 2);
  const neck = lane.point(lane.length, -half);
  const start = down.point(down.length + 5.3, approach.width / 2);
  const finish = lane.point(lane.length + 2.65, -half);
  const mid = start.map((v, i) => (v + finish[i]) / 2);
  const east = [...bend(join, start, mid), ...bend(mid, finish, neck).slice(1)];
  asphalt.shape([approach.pts[0], lane.point(lane.length), ...east.slice().reverse()]);
  brick.shape([...east, [251.54, 299.43], [251.41, 288.46]]);

  // A flush ribbon of concrete turns to the service doors, leaving
  // clear brick between the apron and the curved approach gutter.
  const ramp = edgeFrame(crossing.pts[5], crossing.pts[4]);
  const lip = d => ramp.point(ramp.length - approach.width / 2 - 1.54 + d * 0.96, crossing.width / 2);
  walk(landings, [[262.74, 314.46], [262.74, 317.3], [253.98, 317.3], [252.38, 311.28],
    [250.64, 300.54], [248.91, 293.43], [248.34, 289.02], lip(0)], 1.92, 0, 0, lip);
  return east;
}

export function marketStreet({ roads, paths, buildings }, avenues, kerbs, asphalt, mass, garden) {
  const { brick, walks, grass, borders, landings, trees, white, yellow } = avenues;
  const road = id => roads.find(r => r.id === id);
  const rim = (line, side = 1) => courtRim(line, side, kerbs, mass, borders);
  // Fan out from the two recessed lanes. Keep the crossover and the
  // lane behind the garage connected to the north side of the fan.
  const junction = road(20612263).pts.at(-1);
  // Run square out of the opening before turning onto the diagonal.
  // The far controls lie on the tangents of the two straight gutters.
  const garage = buildings.find(b => b.id === 407402259);
  const gate = marketGate(garage.ring);
  marketPortal(mass, gate, garage);
  shopParapet(mass, gate, garage);
  const throat = face(mass, gate.north, gate.south);
  const flare = (start, control, end, next) => {
    const a = throat.point(start, 0), b = throat.point(start, control);
    const c = edgeFrame(end, next).point(-control);
    return Array.from({ length: 11 }, (_, i) => {
      const t = i / 10, s = 1 - t;
      return a.map((v, j) => s ** 3 * v + 3 * s * t * (s * b[j] + t * c[j]) + t ** 3 * end[j]);
    });
  };
  // The diagonal passes the lawns on a broad curve, then runs
  // straight to the tighter turn at the fork. Share the two tangents
  // with the garage flare and the gutter below the inlet.
  const shoulder = [254.86, 340.12], control = [268.6, 349.56];
  const tangent = [273.91, 354.72], elbow = [290.92, 371.26];
  const outer = [
    ...flare(throat.length, 4.4, shoulder, control),
    ...bend(shoulder, control, tangent).slice(1),
    ...bend(elbow, [295.48, 375.74], [291.19, 382.79]),
  ];
  const throatEnd = [269.02, 326.45], fork = [276.54, 331.65];
  const exit = [295.51, 349.91], merge = [301.05, 354.76];
  const inner = flare(0, 8.6, throatEnd, fork);
  const aisle = road(410896382);
  const nearLip = driveLip(aisle, throatEnd, fork);
  // Meet the existing lawn and the parking island at their actual
  // ends. The island projects past the aisle tangent. Turning back
  // there leaves its first curb stone attached to the rounded nose.
  const shoulderCurb = edgeFrame([279.15, 328.54], [290.1, 323.07]);
  // The adjoining curb is centred on its line. Ours is set out
  // from the asphalt face, half a curb width towards the lane.
  nearLip.push(shoulderCurb.point(0, -0.16));
  const nose = [279.15, 335.44];
  const rankEnd = [297.9, 326.06], rank = edgeFrame(nose, rankEnd);
  const controlPoint = [283.26, 338.78];
  // Start exactly at the adjoining parking kerb, with the same tangent.
  const farLip = roundedEnd(rank.point(0, -0.72), 0.72, controlPoint, rankEnd).reverse();
  const transition = bend(farLip.at(-1), controlPoint, edgeFrame(controlPoint, exit).point(3.3));
  const frontage = [...farLip, ...transition.slice(1), exit];
  garden.turf.shape([...frontage, [295.18, 348.23], [287.57, 342.05]]);
  const exitLip = driveLip(road(1071193924), exit, merge, true);
  // Fan the concrete threshold between the two curbs, with a
  // transverse cut where the gate lanes open into the turning court.
  walks.shape([...inner.slice(0, 3), ...outer.slice(0, 5).reverse()]);
  gateApron(mass, throat, inner.slice(0, 3), outer.slice(0, 5), borders, garden);
  // Round the service mouth into the flare. Leave the garage lane
  // open on the west, where its asphalt ends at the short return.
  // The eastern curb runs all the way back to the straight approach.
  const link = road(serviceLink);
  const stem = link.pts.slice(1);
  const entry = edgeFrame(stem[0], stem[1]);
  const half = link.width / 2;
  asphalt.ribbon(stem, link.width, false);
  kerbs.ribbon(stem, link.width + 0.56, false);
  asphalt.disc(...stem.at(-1), half);
  kerbs.disc(...stem.at(-1), half + 0.28);
  const heel = [246.8, 319.9];
  const atGate = edgeFrame(inner[0], inner[1]);
  const shortReturn = bend(inner[1], atGate.point(atGate.length + 1.22), heel);
  const longReturn = bend(entry.point(0, -half), entry.point(-4.76, -half), inner[6]);
  asphalt.shape([...shortReturn, entry.point(0, half), ...longReturn, ...inner.slice(2, 6).reverse()]);
  // Pick up the lane curb behind the garage where it turns into
  // the gate. The stone tapers to grade at the two apron joints.
  const heelTurn = bend(heel, [245.44, 318.32], [243.73, 317.72]);
  const heelRim = rim([inner[0], ...shortReturn, ...heelTurn.slice(1)], -1);
  gutterPan(mass, heelRim.slice(1, -1).reverse());
  asphalt.shape([...heelTurn, [246.85, 316.7]]);
  // Keep the east gutter continuous past the utility apron. Blend
  // the two straight offsets at the change of bearing in the lane.
  const lane = edgeFrame(stem[1], stem[2]);
  const forkRoad = road(407837871), forkCrossing = paths.find(p => p.id === 392769157);
  const eastCurve = forkEntrance(forkRoad, forkCrossing, lane, half, avenues, asphalt);
  const laneEdge = [
    eastCurve.at(-1),
    ...bend(lane.point(1.16, -half), lane.point(0, -half), entry.point(entry.length - 1.16, -half)),
  ];
  const shoulderLine = [...laneEdge, ...longReturn, ...inner.slice(7), ...nearLip];
  asphalt.shape([...stem, ...laneEdge, longReturn[0]]);
  const forkLane = road(1493537485);
  serviceFork(stem, forkLane, avenues, asphalt, kerbs, mass);
  forkWalk(forkLane, forkRoad, forkCrossing, avenues, asphalt, kerbs, mass);
  const firstBank = rim([...eastCurve.slice(0, -1), ...shoulderLine], -1);
  const secondBank = rim([...frontage, ...exitLip], -1);
  // Follow the two curb faces into the aisle. The island side runs
  // in the opposite direction from the lawn side.
  gutterPan(mass, [...firstBank.slice(1), d => shoulderCurb.point(shoulderCurb.length, d - 0.16)]);
  gutterPan(mass, [d => rank.point(rank.length, -d), ...secondBank.slice(0, -1)]);

  brick.shape([[243.21, 317.72], ...heelTurn.slice(1).reverse(), ...shortReturn.slice().reverse(), inner[0]]);
  // Meet the lawn along its two surveyed edges. Stop at the
  // returning brick wall rather than clipping the service yard.
  brick.shape([...shoulderLine, [275, 328], [269, 320], [268.2, 300],
    [262.66, 300.26], [262.47, 296.31], [256.55, 296.38], [256.56, 299.39], [251.54, 299.43]]);
  // Keep the low planting inside the elbow of the service walk,
  // with a brick margin along the wall and the full path to the door.
  lawn([[254.2, 307.4], [259.54, 307.4], [259.54, 315.72], [255.05, 315.72]],
    mass, borders, garden.turf);
  planting(garden, [255.26, 309.05], [255.83, 313.55], 0.68);
  planting(garden, [256.16, 314.55], [258.28, 314.55], 0.65);
  // A continuous brick field wraps the stepped wall. The two walks
  // leave the store on axis, then turn towards the mapped crossing.
  const cumberland = road(403879018);
  const bank = edgeFrame(cumberland.pts[4], cumberland.pts[5]);
  const west = t => bank.point(t, -cumberland.width / 2);
  const path = id => paths.find(p => p.id === id).pts;
  const [east, centre, westEnd] = path(1493526851);
  // The walk meets the carriageway on the skew. Ease the gutter
  // in to the mapped crossing, leaving the warning plate flush.
  const rake = 0.44, opening = 2.06;
  const sill = ([x, z], d) => [x + rake * d, z - d];
  const cut = d => sill(westEnd, d);
  const opposite = d => sill(east, d);
  // Pair two arcs at their common tangent. Both outside ends follow
  // the straight kerb, so the gutter flares without a kink at the ramp.
  const ease = (a, b, c, d) => {
    const mid = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    return [...bend(a, b, mid), ...bend(mid, c, d).slice(1)];
  };
  const startBank = bank.length - 6;
  const approach = ease(west(startBank), west(startBank + 2), cut(opening + 1.9), cut(opening));
  // Bring the return off the forecourt tangent to the straight bank.
  // Carry the paved half of the turn all the way to the new curb.
  const turn = bend(outer.at(-1), west(-1.1), west(6));
  const street = [...outer, ...turn.slice(1), ...approach];
  asphalt.shape([...turn, approach[0], bank.point(startBank),
    ...cumberland.pts.slice(1, 5).reverse(), junction]);
  // Drop the curb across the promenade, with the two sloped ends
  // outside the flush part of the garage apron.
  const driveRim = rim(outer.slice(0, 3));
  gutterPan(mass, driveRim);
  const verge = rim(street.slice(4));
  // Start beyond the lowered sidewalk crossing. End where the
  // Cumberland channel takes over on the far side of the turn.
  gutterPan(mass, verge.slice(1, outer.length - 4));
  // Set the grates off the long straight kerbs. These lines are
  // already on the gutter itself so no road half-width is needed.
  const drain = (a, b, side) => eastGutter(avenues, mass, garden.shadows, garden.drains, a, b, side, 0);
  drain(tangent, elbow, -1);
  drain(west(6), approach[0], -1);
  // Carry the Cumberland gutter out of the lowered crossing and land
  // on the same offset as the south deck walk. Fill to the centreline.
  const south = edgeFrame([273.27, 429.96], cumberland.pts[7]);
  const returnAt = t => south.point(t, -cumberland.width / 2);
  const tail = ease(cut(-opening), cut(-opening - 4), returnAt(-5), returnAt(0));
  asphalt.shape([...approach, ...tail, south.point(0), cumberland.pts[6], centre, bank.point(startBank)]);
  // Taper the pale channel into the straight gutter at each end
  // of the bend. Keep it clear of the lowered crossing.
  const gutter = (line, side, entering) => {
    const edge = line.map((p, i) => {
      const [x, z] = line[i - 1] ?? p, [u, v] = line[i + 1] ?? p;
      const run = Math.hypot(u - x, v - z);
      const width = side * 0.31 * Math.min(1, (entering ? i : line.length - 1 - i) / 3);
      return [p[0] + width * (v - z) / run, p[1] - width * (u - x) / run];
    });
    walks.shape([...line, ...edge.slice().reverse()]);
    const pans = line.map(([x, z], i) => d =>
      [x - d * (edge[i][0] - x) / 0.208, z - d * (edge[i][1] - z) / 0.208]);
    // The paint tapers to a point. Stop one stone short of it so
    // the last gutter joint never collapses into the crossing.
    if (entering) pans.shift();
    else pans.pop();
    if (side < 0) pans.reverse();
    gutterPan(mass, pans);
  };
  gutter([...turn, ...approach], 1, true);
  gutter(tail, 1, false);
  rim(tail);
  brick.shape([...street, ...tail, [260, 428.55],
    [257.9, 404], [251.84, 392.4], [247.32, 375.47], gate.shops[1], gate.shops[0]]);
  // Fan the promenade out to the curved edge of the garage drive.
  // The two halves share a joint on the middle station of the flare.
  const walkStart = 339.1, shopEdge = 247, width = 2.84;
  const centreX = shopEdge + width / 2;
  const flareLength = walkStart - outer[3][1];
  landings.push({ length: flareLength, width, at(t, d) {
    const x = centreX + d;
    const [u, v] = outer[3], [endX, endZ] = outer[d < 0 ? 2 : 4];
    const a = Math.abs(d) / (width / 2), b = 1 - t / flareLength;
    return [x + (u + (endX - u) * a - x) * b, walkStart + (v + (endZ - v) * a - walkStart) * b];
  } });
  const shopWalk = [[257.16, 375.08], [257.72, 387.55]];
  walk(landings, [[centreX, walkStart], [centreX, 365.92], ...shopWalk,
    [266.24, 393.26], [266.24, 394.8]], width);
  shopLandings(mass, face(mass, ...gate.shops), landings, shopEdge, garden);
  // Narrow the south end of the promenade into the two files beside
  // the garage. Share the skew end cut with the first bay of that walk.
  const deck = edgeFrame([264.15, 428.63], [264.19, 435.1]);
  const neck = 421.37, runout = 428.63 - neck;
  walk(landings, [[264.15, 402.12], [264.15, neck], [264.15, 428.63]], 2.82,
    0, 0, d => deck.point(0, 1.2 * d));
  const taper = landings.at(-1);
  // The centre doors sit back from the two projecting porch roofs.
  // Join each sill to the through walk without a raised threshold.
  const axis = 411.74, doorWidth = 6.76, promenade = 265.56;
  landings.push({ length: 3.35, width: doorWidth, files: 4, at: (t, d) => [259.39 + t, axis - d] });
  // Fan the four short courses from the column line to the new taper.
  // The inner edge follows the surveyed porch rather than a square cut.
  const arcade = buildings.find(b => b.id === 722606829);
  const [px, pz] = arcade.ring[10], [qx, qz] = arcade.ring[15];
  const porchX = z => px + (qx - px) * (z - pz) / (qz - pz);
  landings.push({ length: 0.94, width: runout, files: 4, at(t, d) {
    const [x, z] = taper.at(runout / 2 - d, -taper.width / 2);
    const start = porchX(z);
    return [start + (x - start) * t / 0.94, z];
  } });
  landings.push({ length: 10.61, width: 7.32, files: 4, at: (t, d) => [261.92 + t, 398.46 - d] });
  // Carry the full door landing across the promenade and taper it
  // to the skew curb cut. Terminate the north walk on the same seam.
  const length = westEnd[0] - promenade;
  const apron = (t, d) => {
    const [x, z] = cut(d * opening / (doorWidth / 2));
    const u = t / length;
    return [promenade + (x - promenade) * u, (axis - d) * (1 - u) + z * u];
  };
  landings.push({ length, width: doorWidth, files: 4, at: apron });
  const [ax, az] = cut(opening);
  const edge = axis - doorWidth / 2;
  const slope = (az - edge) / (ax - promenade);
  const join = x => edge + slope * (x - promenade);
  const span = 272.53 - promenade, mid = promenade + span / 2;
  const run = join(mid) - 402.12;
  landings.push({ length: run, width: span, files: 4, at(t, d) {
    const x = mid + d;
    return [x, 402.12 + (join(x) - 402.12) * t / run];
  } });

  // Keep the wide central allée and diagonal paths open. Root the
  // shade trees inside the grass, clear of the forecourt crossings.
  // Set the first lawn back from the diagonal so the curved edging
  // and its brick soldier course stay outside both files of flags.
  const gardens = [
    [[251.7, 345.1], [261.1, 351.34], [268.12, 357.79], [261.42, 365.1], [252.13, 365.63]],
    [[272.7, 361.1], [289.4, 377.07], [285.12, 385.56], [278.45, 382.03], [266.47, 368.33]],
    [[261.4, 375.17], [263.61, 371.85], [274.17, 384.15], [268.16, 391.54], [261.4, 386.45]],
    [[278.24, 386.67], [282.64, 389.53], [276.98, 402.38], [274.44, 402.65], [274.44, 398.43]],
    [[267.11, 415.42], [273.53, 415.42], [268.03, 427.48], [267.11, 427.48]],
  ];
  seatBay(mass, garden, gardens[0], 2, 0.5);
  seatBay(mass, garden, gardens[2], 1, 0.61);
  for (const bed of gardens) lawn(bed, mass, borders, garden.turf);
  // Cut the last diagonal course parallel to the landing.
  const dx = 276.02 - 278.23, dz = join(276.02) - 404.68;
  const skew = (dx + slope * dz) / (dz - slope * dx);
  // Butt the diagonal against the straight promenade beyond the flare.
  const branch = shopEdge + width;
  const mitre = (346.69 - 340.72) / (261.12 - branch);
  const sidewalk = [];
  walk(sidewalk, [[branch, 340.72], [261.12, 346.69], [272.16, 355.78],
    [289.26, 372.63], [290.72, 376.2], [289.08, 381.5], [285.49, 388.08],
    [278.23, 404.68], [276.02, join(276.02)]], 2.48, -mitre, skew);
  landings.push(...sidewalk);
  const forks = gardenWalks(landings, sidewalk);
  const shade = [[256, 353.8], [256, 361.4], [273.32, 368.22], [282.02, 376.82],
    [265.81, 380.41], [268.67, 386.2], [277.78, 394.18], [269.52, 419.08]];
  shade.forEach((at, i) => trees.push({ id: -69110 - i, at, size: 0.86 + 0.08 * (i % 3), clearance: 3.28 }));
  // Run each bed with the flowering edge towards the walk. Pull
  // the short return back from the rounded corner by the shop apron.
  const hedgerows = [
    [[253.43, 348.3], [253.7, 363.93]], [[255.22, 364.08], [260.48, 363.72]],
    [[269.18, 368.95], [279.41, 380.58]], [[281, 381.29], [284.19, 382.96]],
    [[263.07, 376.19], [263.08, 385.67]],
    // Leave the stone tree wells exposed on the two narrow lawns.
    [[276.54, 398.53], [277.68, 395.93]], [[279, 392.93], [280.38, 389.8]],
    [[268.5, 420.52], [268.52, 422.61]],
  ];

  // Finish the median before the Rotunda turn. Round both noses
  // in the same plane as the two carriageways.
  const outbound = bend([266.05, 334.58], [270.78, 337.03], [275.9, 342.04]);
  const inbound = bend([278.99, 349.03], [272.41, 342.76], [265.78, 338.54]);
  const island = [
    ...roundedEnd(medianEnds[0], 1.21, inbound.at(-1), outbound[0]),
    ...outbound,
    ...roundedEnd(medianEnds[1], 1.36, outbound.at(-1), inbound[0]),
    ...inbound,
  ];
  // Cut right through the asphalt batch for the centre planting.
  // The paired one-way links merge at Cumberland, leaving no strip
  // of unpaved ground between the nose and the turning lanes.
  asphalt.shape([...outer, junction, [309.1, 370.51], [310.61, 366.38],
    merge, ...exitLip.slice().reverse(), ...frontage.slice().reverse(), ...nearLip.slice().reverse(),
    ...inner.slice().reverse()], [island]);
  garden.turf.shape(island);
  const median = courtRim(island, 1, kerbs, mass, borders, true);
  yellow.ribbon(median.map(at => at(-0.29)), 0.11, false);
  gutterPan(mass, median);
  // Share the bends with the mulch bed. Set the hedge back at each
  // bend for a low drift of flowers, and taper it towards the noses.
  // Each centre carries the half-width clear of the brick edging.
  const hedge = medianHedge;
  for (const [i, radius] of [0.63, 0.69, 0.62].entries()) {
    const { point, length } = edgeFrame(hedge[i], hedge[i + 1]);
    planting(garden, point(i ? 1.12 : 0.54), point(length - (i === 2 ? 0.79 : 1.12)), radius);
  }
  arrow(white, [263.48, 342.06], [270.1, 346.7]);
  arrow(white, [281.32, 356.69], [290.6, 365.7]);
  arrow(white, [291.14, 350.89], [278.17, 338.38]);
  arrow(white, [273.93, 334.42], [266.97, 329.63]);
  // Keep the central fork paved up to the existing pedestrian refuge.
  const refuge = marketFork;
  const [tipB, left, right] = refuge.slice(-3);
  asphalt.shape([junction, [301.31, 370.11], [307.77, 369.63], [315.06, 372.48],
    [319.7, 371.5], [314.2, 384.8], [307.1, 380.7]], [refuge]);
  garden.turf.shape(refuge);
  const rimStations = courtRim(refuge, 1, kerbs, mass, borders, true);
  // Wrap the gutter around the two traffic faces only. Taper each
  // end against the curb before it reaches the mitred paving.
  const stop = (corner, tip, sign) => {
    const { point } = edgeFrame(corner, tip);
    return [d => point(0.15, sign * d * 0.12), d => point(0.86, sign * d)];
  };
  gutterPan(mass, [...stop(right, refuge[0], -1), ...rimStations.slice(0, -3), ...stop(left, tipB, 1).reverse()]);
  // Ease the diagonal into the long side of the crossing. The
  // straight gutter and the lowered lip finish on the same tangent.
  const corner = opposite(19.35), northTurn = [298.52, 385.64];
  const farBank = bend(edgeFrame(corner, northTurn).point(3.4), corner, opposite(opening + 12.9));
  const far = [[309.73, 387.17], ...bend([305.42, 384.18], [301.27, 381.29], northTurn),
    ...farBank, opposite(opening)];
  brick.shape([...far, [285.71, 412.87], [302.04, 421.6], [316.9, 392.08]]);
  const through = path(1334321218);
  // Finish the short arms of the eastern fork. Butt the transverse
  // flags against the through walk and the existing park-side path.
  const [start, joint, end] = path(1324826951);
  const arm = edgeFrame(start, joint);
  walk(landings, [arm.point(1.2), joint, end], 2.4);
  const spur = edgeFrame(joint, path(1324826952)[0]);
  walk(landings, [spur.point(1.2), spur.point(spur.length + 1.2)], 2.4);
  const bottom = [path(1324826949)[1], path(1324826950)[1], path(1324826948)[0], path(1324826947)[0]];
  crossingLanding(landings, through, bottom, opposite, opening);
  // Keep the asphalt and the ladder between matching skew sills.
  // Both tactile strips run parallel to the curb, behind its toe.
  const crossing = edgeFrame(westEnd, east);
  const sillScale = Math.hypot(1, rake);
  const across = (t, d) => sill(crossing.point(t), d / sillScale);
  const strip = (a, b, l, r) => [across(a, l), across(a, r), across(b, r), across(b, l)];
  const last = crossing.length - 0.28;
  avenues.crossingBed.shape(strip(0, crossing.length, -1.68, 1.68));
  for (let i = 0; i <= 7; i++) {
    const t = 0.28 + (last - 0.28 - 0.54) * i / 7;
    avenues.bars.shape(strip(t, t + 0.54, -1.6, 1.6));
  }
  for (const d of [-1.6, 1.47]) avenues.bars.shape(strip(0.28, last, d, d + 0.13));
  const plates = [east, westEnd].map((end, i) => {
    const { point } = edgeFrame(sill(end, -1), sill(end, 1));
    return [...point(sillScale, i ? 0.57 : -0.57), Math.atan2(1, rake)];
  });
  crossingSill(mass, cut(opening), cut(-opening));
  crossingSill(mass, opposite(-opening), opposite(opening));
  sillStones(mass, plates);
  lawn([[300.88, 394.81], [307.18, 396.06], [303.75, 401.96], [297.8, 402.41]], mass, borders, garden.turf);
  planting(garden, [301.16, 396.67], [300, 400.61], 0.62);
  lawn([[294.07, 410.25], [298.38, 406.13], [303.38, 406.18],
    [304.58, 410.47], [303.38, 415.18], [299.28, 415.68], [295.36, 414.1]], mass, borders, garden.turf);
  planting(garden, [296.03, 411.23], [299.61, 407.65], 0.7);
  rim(far, -1);
  drain(corner, far.at(-1), 1);
  // Follow the opposite curb round to the mouth of the parking
  // aisle. The concrete walk across the drive remains flush.
  const driveway = [290.34, 423.58];
  const driveHeel = opposite(-7.08);
  const lip = [opposite(-opening), ...bend(opposite(-4.36), driveHeel, edgeFrame(driveHeel, driveway).point(3.3)), driveway];
  gutter([...farBank, far.at(-1)], -1, true);
  gutter(lip, -1, false);
  // Join both stretches of asphalt along the mapped centreline.
  // The driveway takes over at the end of the curved return.
  const mouth = edgeFrame(cumberland.pts[6], cumberland.pts[7]);
  asphalt.shape([far.at(-2), far.at(-1), ...lip.slice(0, -1),
    mouth.point(0.48, cumberland.width / 2), cumberland.pts[6], centre, bank.point(0)]);
  brick.shape([[285.71, 412.87], ...lip, [304.09, 421.79], [302.04, 417.23]]);
  rim(lip, -1);
  asphalt.shape([junction, [311.54, 383.06], ...far.slice(0, -1), bank.point(0),
    ...cumberland.pts.slice(1, 4).reverse()]);
  brick.shape([[313.15, 389.22], [326.34, 394.58], [321.18, 412.54],
    [304.09, 421.79], [290.8, 417.86]]);
  grass.shape([[319.46, 398.16], [326.16, 401.17], [322.41, 412.87], [315.47, 412.05]]);
  marketCrossing(avenues, path, plates, mass, refuge);
  porchWalk(mass, arcade.ring, avenues, garden, hedgerows, shopWalk, width);
  return { plates, details: marketDetails(mass, shade, shopAprons, garden, arcade, hedge, hedgerows, forks) };
}
