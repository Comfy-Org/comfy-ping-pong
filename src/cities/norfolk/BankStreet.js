import { Color, IcosahedronGeometry } from 'three';
import { FRONTAGE } from './materials.js';
import { courtRim } from './MarketLayout.js';
import { banks, panels } from './props/WalkRuns.js';
import { freemasonCourts } from './props/FreemasonCourts.js';
import { facingFronts, museumFronts } from './landmarks/FreemasonBend.js';
import { bankFrontId } from './landmarks/BankFront.js';
import { bankCourtDoors } from './landmarks/BankCourt.js';
import { bankShopFront, greenShopEntries } from './landmarks/MonticelloApartments.js';
import { gutter, inletGrates } from './landmarks/NorfolkAcademy.js';
import { tube } from './landmarks/NauticusSteel.js';
import { face } from './landmarks/StreetFront.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { curb, sidewalkCurb } from './PlazaApproach.js';

export const bankGarageDrive = 407973493;

// Interpolate only on the short downtown reaches where the way is
// monotone. Offsets are across Bank and along the fall of Freemason.
function section(pts, axis) {
  return (t, offset = 0) => {
    const i = pts.findIndex((p, j) => j && p[axis] >= t);
    const a = pts[i - 1], b = pts[i];
    const u = (t - a[axis]) / (b[axis] - a[axis]);
    const s = a[1 - axis] * (1 - u) + b[1 - axis] * u + offset;
    return axis ? [s, t] : [t, s];
  };
}

// The Bank footway crosses the deck entrance and service aisle at
// different angles. Stop the scored stone at the painted ladder and
// aim each warning plate along its own half of the surveyed crossing.
function garageWalks(roads, paths, { landings, downtown, brambleton, borders }, station) {
  const path = id => paths.find(p => p.id === id);
  for (const [id, drive] of [[1215394584, bankGarageDrive], [1215394585, 20593380]]) {
    const { pts: [a, centre, b], width } = path(id);
    const half = roads.find(r => r.id === drive).width / 2;
    for (const end of [a, b]) {
      const { point, length } = edgeFrame(end, centre);
      const run = length - half;
      landings.push({ at: point, length: run, width });
      const yaw = Math.atan2(centre[0] - end[0], centre[1] - end[1]);
      brambleton.plates.push([...point(run - 0.86), yaw]);
    }
  }
  // Follow the two driveway kinks on Freemason without extending
  // the concrete into either carriageway. Keep both drives at grade.
  const frontage = [...path(1454030442).pts.slice().reverse(),
    ...path(625191250).pts.slice(0, -1).reverse(), ...path(407973512).pts.slice(1),
    ...path(625191249).pts.slice(1)];
  const { pts: [, bend, end], width: walkWidth } = path(407973506);
  frontage.push(bend);
  panels(downtown, [...frontage, end], walkWidth);
  // Fit the doorstep to the near side of the through walk, including
  // the change of bearing between the two garage entrances.
  const near = section(frontage, 0);
  for (const { at: [x, z], width } of greenShopEntries(station.ring)) {
    const depth = d => near(x + d, -walkWidth / 2)[1] - z;
    const length = depth(0);
    landings.push({ width, length, at: (t, d) => [x + d, z + t * depth(d) / length] });
  }

  // Run a flush file of stone below each display window. Turn the
  // brick headers on the pier axes and stop at the skew Bank footway.
  const shop = bankShopFront(station.ring);
  const { length, point } = edgeFrame(shop.start, shop.end);
  const walk = section([end, bend], 1);
  const pitch = length / shop.count, apron = 1.76;
  for (let i = 0; i <= shop.count; i++) {
    const t = i * pitch, start = point(t, apron);
    borders.push({ width: 0, stations: [
      d => point(t + 0.11 - d, apron),
      d => walk(start[1] + 0.11 - d, -walkWidth / 2),
    ] });
    if (i === shop.count) break;
    landings.push({ width: apron - 0.45, length: pitch, files: 1,
      at: (u, d) => point(t + u, (apron + 0.45) / 2 + d) });
    borders.push({ width: 0, stations: [t + 0.11, t + pitch - 0.11].map(u => d => point(u, apron + d)) });
  }
}

// The north side of the service aisle runs at a slight angle to the
// plinth. Keep the flags square to the windows and let the brick
// margin widen towards the crossing. Drop both ends of the granite.
function garageReturn(mass, kerbs, { borders, landings }, drive, crossing) {
  const { pts: [, bend, end], width } = drive;
  const { point, length } = edgeFrame(bend, end);
  const at = section(crossing.pts.slice().reverse(), 1);
  const west = 39.52, z = 215.84;
  const east = d => at(z - d, -crossing.width / 2)[0];
  const run = east(0) - west;
  landings.push({ length: run, width: 1.56, files: 1,
    at: (t, d) => [west + (east(d) - west) * t / run, z - d] });

  // End the curve short of the planted nose of the first stall.
  const stations = [];
  for (let i = 6; i >= 0; i--) {
    const angle = i * Math.PI / 18;
    stations.push(d => point(-(width / 2 + d) * Math.sin(angle), (width / 2 + d) * Math.cos(angle)));
  }
  stations.push(d => point(length - 4.15, width / 2 + d));
  kerbs.ribbon(stations.map(at => at(0.15)), 0.56, false);
  sidewalkCurb(mass, stations, 0.29);
  for (let i = 1; i < stations.length; i++) gutter(mass, stations[i], stations[i - 1], true);
  borders.push({ stations, width: 0.29 });
}

// Align the landing with the projected doorway. The lawns step back
// with the brick wings, clear of both the drive and the through flags.
function bankFrontWalk(mass, ring, edge, { grass, landings, borders }, { shrubs, shadows, street }) {
  const { length, point, band } = face(mass, ring[2], ring[3]);
  const mid = length / 2, half = 1.75;
  const [x, z] = point(mid), run = edge(z) - x;
  // Splay the two files of stone from the hood out to the through
  // walk. Cut the brick edging to the same splay.
  const landing = (t, d) => {
    const [a, b] = point(mid - d * (0.74 + 0.26 * t / run));
    return [a + t * (edge(b) - a) / run, b];
  };
  landings.push({ width: 2 * half, length: run, files: 2, at: landing });
  // A flush, two-piece scraper mat inside the first pair of flags.
  const { slate, tires, roofs } = FRONTAGE;
  band(mid - 0.78, mid + 0.78, 0, 0.014, 0.81, tires, 0.17);
  for (const d of [0.17, 0.774]) band(mid - 0.78, mid + 0.78, 0.014, 0.022, d + 0.036, slate, d);
  for (const u of [mid - 0.76, mid, mid + 0.76]) {
    band(u - 0.02, u + 0.02, 0.014, 0.022, 0.774, slate, 0.206);
  }
  for (let j = 0; j < 9; j++) {
    const d = 0.221 + j * 0.063;
    for (const u of [mid - 0.74, mid + 0.02]) band(u, u + 0.72, 0.014, 0.021, d + 0.035, roofs[1], d);
  }
  shadows.pad(x + 0.12, street, z, 0.52, 1.88, 0, 0.26, 0.42);
  for (const side of [-1, 1]) {
    borders.push({ width: 0, stations: [0, run].map(t => d => landing(t, side * (half + d))) });
    const at = (u, d) => [u, z + side * d];
    const end = side < 0 ? 8.31 : 10.98;
    const lawn = [at(71.39, half + 0.45), at(74.73, half + 0.45), at(75.17, half + 0.89),
      at(75.17, end - 0.62), at(74.55, end), at(69.42, end), at(69.42, 6.49),
      at(70.45, 6.49), at(70.45, 3.66), at(71.39, 3.66)];
    grass.shape(lawn);
    banks(mass, borders, [...lawn, lawn[0]], 0, [side], false);
    for (let i = 0; i < 8; i++) {
      const d = 2.94 + i * 0.682;
      const [u, v] = at(d < 4.1 ? 71.97 : d < 6.98 ? 71.06 : 70.04, d);
      const h = 0.43 + 0.068 * Math.sin(i * 2.7);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.49, h, 0.52), u, street + h * 0.66, v, d);
      shadows.disc(u, street, v, 0.38, 0.65, 0.5);
    }
  }
}

// Turn the curb around the two planted ends of the parking strip.
// The surveyed asphalt narrows against the garage walk, so take the
// full curb width from the lot and ease both ends down to the brick.
function parkingEdge(mass, a, b) {
  const { length, point } = edgeFrame(a, b);
  const width = 0.29, radius = 0.87;
  const station = t => d => point(t, width - d);
  const turn = (end, sign) => {
    const stations = [d => point(end + sign * (width - d), 5.86)];
    for (let i = 0; i <= 8; i++) {
      const angle = i * Math.PI / 16;
      stations.push(d => point(end + sign * (width + radius - (radius + d) * Math.cos(angle)),
        width + radius - (radius + d) * Math.sin(angle)));
    }
    return stations;
  };
  const first = turn(0, 1), last = turn(length, -1).reverse();
  sidewalkCurb(mass, [...first, ...last], width);
  for (const curve of [first, last]) {
    for (let i = 1; i < curve.length; i++) gutter(mass, curve[i - 1], curve[i], true);
  }
  // Lower the centre of each catch basin between dished pours.
  let start = radius + width;
  for (const centre of [start + 4.65, length - start - 4.65]) {
    const left = centre - 0.87, right = centre + 0.87;
    gutter(mass, station(start), station(left), true);
    const inlet = face(mass, station(left)(0), station(right)(0));
    inlet.band(0, 1.74, 0, 0.018, 0.465, FRONTAGE.roofs[1]);
    inletGrates(mass, inlet);
    for (const [l, r] of [[0, 0.205], [0.815, 0.925], [1.535, 1.74]]) {
      mass.loft(inlet.rect(l, r, 0.43, 0), inlet.rect(l + 0.017, r - 0.017, 0.39, 0.026),
        0.018, 0.033, FRONTAGE.cornice, { cap: true });
    }
    start = right;
  }
  gutter(mass, station(start), last[0], true);
}

// Fold the flags around the brick bay at the end of the service lane.
// The two runs share a diagonal cut, with the granite following the
// tighter inside radius. Both ends of the kerb drop to the apron.
function garageCourt(mass, kerbs, avenues, through, front, garden) {
  const { brick, landings, borders } = avenues;
  const corner = [54.79, 225.21], stair = [37.84, 250.02];
  const join = section(through.pts.slice().reverse(), 1);
  const edge = z => join(z, -through.width / 2)[0];
  const width = 2.82, half = width / 2;
  // Return the brick around the parking strip. The narrow row of
  // flags at the deck wall follows the skew of the precast piers.
  // Brick reserves space in the parking planner. Cut out the bay
  // row and its drive, right up to the inside edge of the kerb.
  const row = [[40.15, 217.92], [39.89, 243.68], [52.45, 243.85], [52.38, 218.08]];
  brick.shape([[37.3, 214.74], [54.4, 214.74], [54.4, 254.2], [37.6, 254.2]], [row]);
  parkingEdge(mass, row[0], row[1]);
  const [x, z] = stair, span = edge(z) - x;
  // Open the first two courses to the canopy. Cut the last flag on
  // the long wall to the same diagonal as the landing's north edge.
  const flare = t => 0.86 * Math.max(0, 1 - t / 3.44);
  landings.push({ width, length: span, at(t, d) {
    const u = t * (edge(z - d) - x) / span;
    return [x + u, z - d * (1 + flare(u) / half)];
  } });
  bankFrontWalk(mass, front.ring, edge, avenues, garden);
  const start = stair[1] - half, run = start - corner[1];
  const lengthToApron = start - 214.82;
  landings.push({ width: 1.87, length: lengthToApron, files: 1, at(t, d) {
    const u = 38.52 + t * 0.0145 + d;
    return [u, 214.82 + t * (1 - flare(u - x) / lengthToApron)];
  } });
  landings.push({ width: 2.16, length: run, files: 1, at: (t, d) => [
    corner[0] + 0.21 * (1 - t / run) - d, start - t - d * t / run,
  ] });
  const end = 225.47, length = edge(end) - corner[0];
  landings.push({ width: 2.16, length, files: 1, at: (t, d) => [
    corner[0] + t - d * (1 - t / length), corner[1] + (end - corner[1]) * t / length - d,
  ] });
  const stations = [d => [52.45 + d, 240.8]];
  for (let i = 0; i <= 10; i++) {
    const a = i * Math.PI / 20;
    stations.push(d => [54.42 - (2.04 - d) * Math.cos(a), 225.08 - (2.04 - d) * Math.sin(a)]);
  }
  stations.push(d => [72.65, 223.39 + d]);
  kerbs.ribbon(stations.map(at => at(0.16)), 0.68, false);
  sidewalkCurb(mass, stations, 0.32);
  for (let i = 1; i < stations.length; i++) gutter(mass, stations[i - 1], stations[i]);
  borders.push({ stations, width: 0.32 });
}

// Small clipped beds on either side of the court. Each paving joint
// bisects the corner so the return stones meet along a single mitre.
function stationBed(mass, plot, sign, garden) {
  const { shrubs, shadows, street } = garden;
  const stations = plot.map(([x, z], i) => {
    const [a, b] = plot[(i + plot.length - 1) % plot.length], [c, d] = plot[(i + 1) % plot.length];
    const start = Math.atan2(z - b, x - a), end = Math.atan2(d - z, c - x);
    const scale = sign / (1 + Math.cos(end - start));
    const dx = (Math.sin(start) + Math.sin(end)) * scale, dz = -(Math.cos(start) + Math.cos(end)) * scale;
    return t => [x + dx * (0.09 - t), z + dz * (0.09 - t)];
  });
  sidewalkCurb(mass, [...stations, stations[0]], 0.18, false, false);
  // A pair of low iron screens frames the court. Stop both runs
  // inside the planting so the full width of the walk stays open.
  const at = d => [68.95, 196 + sign * d];
  const { band, length } = face(mass, at(2.59), at(4.66));
  const iron = FRONTAGE.tires;
  for (const x of [0, length]) {
    band(x - 0.088, x + 0.088, 0, 0.18, 0.088, iron, -0.088);
    band(x - 0.054, x + 0.054, 0.18, 1.98, 0.054, iron, -0.054);
    band(x - 0.077, x + 0.077, 1.98, 2.04, 0.077, FRONTAGE.slate, -0.077);
    const [u, v] = at(2.59 + x);
    shadows.disc(u, street, v, 0.08, 0.2, 0.49);
  }
  for (const y of [0.21, 1.63, 1.77]) band(0, length, y, y + 0.052, 0.035, iron, -0.035);
  for (let i = 1; i < 15; i++) {
    const x = i * length / 15;
    band(x - 0.017, x + 0.017, 0.16, 1.93, 0.017, iron, -0.017);
  }

  const tree = sign > 0 ? 65.53 : 64.34;
  islandTree(mass, garden, tree, 196 + sign * 3.62, sign * 1.27);
  for (let i = 0; i < 13; i++) {
    const x = 62.12 + i * 0.782;
    if (Math.abs(x - tree) < 0.88 || Math.abs(x - 68.95) < 0.56) continue;
    const z = 196 + sign * (3.65 + 0.13 * Math.cos(i * 2.3));
    const h = 0.39 + 0.067 * Math.sin(3.7 * i + sign);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.654, h, 0.591), x, street + h * 0.52, z, x);
    shadows.disc(x, street, z, 0.41, 0.69, 0.53);
  }
}

// The sidewalk cuts across the radius before the driveway straightens.
// Continue the jointed granite flush through this part of the turn.
function apronStones(mass, arc, sign, height = 0.008) {
  for (let i = 0; i < 8; i++) {
    const piece = bevel => {
      const a = i + 0.014 + bevel, b = i + 0.986 - bevel;
      const plan = [arc(a, bevel), arc(b, bevel), arc(b, 0.34 - bevel), arc(a, 0.34 - bevel)];
      return sign < 0 ? plan : plan.reverse();
    };
    mass.loft(piece(0), piece(0.019), 0, height, i % 3 ? FRONTAGE.precast : FRONTAGE.cornice, { cap: true });
  }
}

// A low planting pocket beneath the narrow shop window, set back
// against the plinth and clear of the curved granite and through walk.
function shopBed(mass, { shrubs, shadows, street }, x, z) {
  const bed = face(mass, [x, z - 5.71], [x, z - 3.13]);
  const rim = d => bed.rect(d, bed.length - d, .54 - d, .024);
  mass.loft(rim(0), rim(.019), 0, .036, FRONTAGE.cornice, { cap: true });
  mass.block(rim(.064), { base: .036, top: .039, tone: FRONTAGE.bronze, roof: FRONTAGE.bronze, edges: false });
  for (let i = 0; i < 4; i++) {
    const [u, v] = bed.point(.4 + i * .59, .29);
    const h = .27 + .044 * Math.sin(i * 2.3);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(.27, h, .41), u, street + .04 + h * .64, v);
    shadows.disc(u, street + .04, v, .24, .38, .6);
  }
}

// A shallow pan ends the brick apron just short of the painted
// crossing. Cut the two outer stones against the unequal flares.
function apronPan(mass, nose, returns) {
  const [north, south] = returns;
  const at = (d, t) => {
    const x = nose - d;
    const a = north(x), b = south(x);
    return [x, a + (b - a) * t];
  };
  const course = (a, b, l, r) => [at(b, l), at(a, l), at(a, r), at(b, r)];
  const bed = course(0, .34, 0, 1);
  mass.loft(bed, bed, 0, .005, FRONTAGE.slate, { cap: true });
  const count = 6;
  for (let i = 0; i < count; i++) {
    const l = i / count + .0015, r = (i + 1) / count - .0015;
    // Fall from the brick header to the channel, then ease the
    // narrow lip back down to the asphalt on the crossing side.
    mass.loft(course(.104, .34, l, r), course(.306, .332, l, r),
      .005, .021, FRONTAGE.roofs[3], { cap: true });
    mass.loft(course(0, .08, l, r), course(.014, .052, l, r),
      .005, .012, FRONTAGE.cornice, { cap: true });
  }
}

// Flush iron casting in the brick apron. Clip both sets of raised
// ribs to the inner disc, leaving a smooth bearing ring.
function apronCover(mass, x, z) {
  const ring = r => Array.from({ length: 24 }, (_, i) =>
    [x + r * Math.cos(i * Math.PI / 12), z + r * Math.sin(i * Math.PI / 12)]);
  for (const [r, y, tone] of [[0.343, 0.006, FRONTAGE.tires], [0.324, 0.009, FRONTAGE.slate],
    [0.287, 0.012, FRONTAGE.tires]]) {
    mass.block(ring(r), { top: y, tone, roof: tone, edges: false });
  }
  for (const sign of [-1, 1]) {
    const { band } = face(mass, [x, z], [x + 1, z + sign]);
    for (let i = -4; i <= 4; i++) {
      const d = i * 0.055, w = Math.sqrt(0.27 ** 2 - d ** 2);
      band(-w, w, 0.012, 0.016, d + 0.007, FRONTAGE.slate, d - 0.007);
    }
  }
}

// Follow the curb joints around both garage returns. Pull the
// last pan in towards the curb before the striped pedestrian route.
function garageGutter(mass, stations, south) {
  const arc = stations.slice(1);
  const last = arc.pop();
  arc.push(d => last(d * 0.48));
  if (south) arc.reverse();
  for (let i = 1; i < arc.length; i++) gutter(mass, arc[i - 1], arc[i], true);
  const [end, corner] = stations;
  if (!south) {
    gutter(mass, end, corner, true);
    return;
  }

  // Replace one pan with two cast grates. Use the same stone
  // pitch as sidewalkCurb so the joints line up across the gutter.
  const { length, point } = edgeFrame(corner(0), end(0));
  const pitch = length / Math.round(length / 1.55);
  const a = 3 * pitch, b = a + pitch;
  gutter(mass, corner, d => point(a, -d), true);
  gutter(mass, d => point(b, -d), end, true);
  const mid = (a + b) / 2;
  const drain = face(mass, point(mid - 0.87), point(mid + 0.87));
  drain.band(0.87 - pitch / 2, 0.87 + pitch / 2, 0, 0.018, 0.465, FRONTAGE.cornice);
  inletGrates(mass, drain);
}

function courtWalks(buildings, paths, landings) {
  // Work from the edge of each through walk to the actual jambs.
  // The granite end course belongs at the door on all three runs.
  const wing = buildings.find(b => b.id === 6108879 && b.box.minX > 0);
  const [north, south, street] = bankCourtDoors(wing.ring);
  const fan = ({ cut }, width, flare, start) => {
    const door = edgeFrame(cut[0], cut[3]);
    const [x, z] = start(0), [cx, cz] = door.point(door.length / 2);
    const length = Math.hypot(cx - x, cz - z);
    landings.push({ width, length, at(t, d) {
      const [a, b] = start(d);
      const [endX, endZ] = door.point(door.length / 2 + d * flare);
      return [a + (endX - a) * t / length, b + (endZ - b) * t / length];
    } });
  };
  // Keep the brick borders inside the two clipped flower beds.
  fan(north, 2.95, 1.31, d => [59.17 - d, 196 - 1.825]);
  fan(south, 2.95, 1.31, d => [59.17 + d, 196 + 1.825]);
  const approach = paths.find(p => p.id === 407973518);
  const join = section(approach.pts, 1);
  // Splay the last court flags to the surveyed sidewalk. Its slight
  // skew would otherwise leave a strip of brick between the two runs.
  const end = z => join(z, -approach.width / 2)[0];
  const start = 50.11, length = end(196) - start;
  landings.push({ length, width: 3.65, at: (t, d) =>
    [start + t * (end(196 - d) - start) / length, 196 - d] });
  const z = (street.cut[0][1] + street.cut[3][1]) / 2;
  const width = 2 * (approach.pts[1][1] - z);
  fan(street, width, (street.half + 0.24) * 2 / width, d => join(z + d, -approach.width / 2));
}

// Carry the skew of the festival driveway into the mapped parking
// court. A single row of bays leaves the southern half for access.
function rearLane(roads, areas, { brick, grass, landings, white, borders }, asphalt, mass) {
  const { pts: [, bend, crossing], width } = roads.find(r => r.id === 407837887);
  const lane = edgeFrame(crossing, bend);
  const [nw, ne, se, sw] = areas.find(a => a.id === 407837888).ring;
  const edge = edgeFrame(nw, ne);
  const near = lane.point(lane.length - 0.94, width / 2);
  const far = lane.point(lane.length - 0.94, -width / 2);
  const north = [near, [104.18, 170.85], [105.04, 169.87], nw, ne];
  const south = [far, [103.63, 178.06], sw, se];
  asphalt.shape([...north, ...south.slice().reverse()]);
  banks(mass, borders, north, 0, [1]);
  banks(mass, borders, south, 0, [-1]);
  const pitch = 2.78;
  for (let j = 0; j <= 12; j++) {
    const x = (edge.length - 12 * pitch) / 2 + j * pitch;
    white.ribbon([edge.point(x, -0.18), edge.point(x, -4.84)], 0.095, false);
  }

  // Leave a clear path between the rear wing and screened yard.
  brick.shape([[103.8, 178.5], [131.2, 178.1], [131.18, 210.1], [103.95, 209.7]]);
  grass.shape([sw, se, [143.89, 182.69], [121.46, 182.25],
    [119.05, 184.76], [117.6, 184.76], [117.59, 180.25], [105, 180.52]]);
  landings.push({ length: 25, width: 1.82, files: 1, at: (t, d) => [124.82 + d, 184.64 + t] });
}

// The joints of the stone landing line up with the two leaves. Cut
// the outer flags back to the brick walk, then drain across its width.
function hallLanding(mass, { length, band, point }) {
  const { tires, slate, cornice, precast, roofs } = FRONTAGE;
  const mid = length / 2;
  const rows = [0.025, 0.7, 1.38, 1.93];
  const half = 1.29, pitch = 0.92;
  const chamfer = pitch * 2 - half;
  for (let j = 1; j < rows.length; j++) {
    const back = rows[j - 1], front = rows[j];
    for (let i = -2; i < 2; i++) {
      const left = mid + i * pitch, right = left + pitch;
      const flag = gap => {
        const cut = j === rows.length - 1 ? chamfer - 2 * gap : 0;
        const a = left + gap, b = right - gap;
        return [point(i === -2 ? a + cut : a, front - gap), point(i === 1 ? b - cut : b, front - gap),
          point(b, back + gap), point(a, back + gap)];
      };
      mass.loft(flag(0.004), flag(0.011), 0, 0.016, (i + j) % 3 ? precast : cornice, { cap: true });
    }
  }
  const panel = half / 2;
  band(mid - half, mid + half, 0, 0.008, 2.08, tires, 1.93);
  for (let i = -2; i <= 2; i++) {
    const x = mid + i * panel;
    band(x - 0.015, x + 0.015, 0.008, 0.016, 2.08, slate, 1.93);
    if (i === 2) break;
    for (let k = 0; k < 6; k++) {
      const d = 1.93 + k * 0.027;
      band(x + 0.015, x + panel - 0.015, 0.008, 0.016, d + 0.015, k === 0 || k === 5 ? roofs[1] : slate, d);
    }
  }
}

// The two beds stop inside the end walls. Cut the stone joints on
// the bisectors of the chamfers and keep the returns off the landing.
function hallBed(mass, { point, length, band }, side, { shrubs, shadows, street }) {
  const at = (u, d) => point(length / 2 + side * u, d);
  const end = length / 2 - 0.24;
  const cut = 0.42, depth = 1.86, start = 1.86;
  const bevel = Math.SQRT2 - 1;
  const rim = [
    d => at(start + d, 0.02),
    d => at(start + d, depth - cut - bevel * d),
    d => at(start + cut + bevel * d, depth - d),
    d => at(end - cut - bevel * d, depth - d),
    d => at(end - d, depth - cut - bevel * d),
    d => at(end - d, 0.02),
  ];
  sidewalkCurb(mass, rim, 0.16, false, false);
  const bed = rim.map(p => p(0.12));
  if (side < 0) bed.reverse();
  mass.loft(bed, bed, 0, 0.056, FRONTAGE.bronze, { cap: true });
  const [x, z] = at((start + end) / 2, depth / 2);
  shadows.pad(x, street, z, depth - 0.1, end - start - 0.18, 0, 0.39, 0.39);
  // Sleeve the downpipe at the first bay joint, behind the hedge.
  const pipe = length * (0.5 + side * 0.1);
  band(pipe - 0.077, pipe + 0.077, 0.056, 0.245, 0.184, FRONTAGE.tires);
  band(pipe - 0.089, pipe + 0.089, 0.245, 0.283, 0.198, FRONTAGE.slate);

  const pitch = (end - start - 0.38) / 10;
  for (let j = 0; j < 10; j++) {
    const u = start + 0.19 + (j + 0.5) * pitch;
    const [a, b] = at(u, 0.87 + 0.1 * Math.sin(j * 2.1 + side));
    const h = 0.35 + 0.095 * Math.cos(j * 2.7 + side);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.55, h, 0.64), a, street + 0.056 + h * 0.73, b, b);
    shadows.disc(a, street + 0.056, b, 0.34, 0.61, 0.52);
    // Lower sprays in the gaps between the clipped shrubs.
    if (j === 9 || j % 3 === 1) continue;
    const [c, d] = at(u + pitch / 2, 1.35);
    shrubs.add(new IcosahedronGeometry(1, 0).scale(0.29, h * 0.53, 0.33), c, street + 0.056 + h * 0.32, d, u);
    shadows.disc(c, street + 0.056, d, 0.18, 0.35, 0.49);
  }
}

// The low hall faces Bank across two lawns. Keep the clay approach
// centred on the door and terminate its headers at the public walk.
function hallWalk(mass, hall, drive, { brick, grass, landings, borders, trees }, garden) {
  const front = face(mass, hall.ring[7], hall.ring[0]);
  hallLanding(mass, front);
  const walk = section([[90.65, 184.34], [91.5, 204], [91.72, 221]], 1);
  const near = z => walk(z, 1.23);
  const line = section(drive.pts.slice(-2).reverse(), 0);
  const lip = line(91.61)[1], half = drive.width / 2;
  // Follow the bend at the lawn and make a flush cut at each side
  // of the parish drive. Keep the scoring aligned across the mouth.
  const cuts = [184.34, 204, lip - half, lip + half, 221];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    landings.push({ length: b - a, width: 2.46, at: (t, d) => walk(a + t, d) });
  }
  const centre = front.length / 2;
  const [door, z] = front.point(centre);
  // Both shade trees stand well inside the lawn. Keep the smaller
  // crown beside the festival drive and the larger one by the church.
  const shade = [{ id: -70210, at: [97.38, 184.7], size: 0.73, clearance: 2.96, spreading: true },
    { id: -70211, at: [99.06, 204.17], size: 1.04, clearance: 3.35, spreading: true }];
  for (const tree of shade) {
    trees.push(tree);
    const { at: [x, z], size } = tree;
    const ring = treeRings(x, z);
    mass.loft(ring(1.19 * size, 0, 0, 24), ring(1.06 * size, 0, 0, 24), 0, 0.074, FRONTAGE.bronze, { cap: true });
    // Taper the root flare into the existing instanced trunk.
    mass.loft(ring(0.38 * size, 0, 0, 9), ring(0.18 * size, 0, 0, 9), 0.074, 0.37, FRONTAGE.bronze);
    garden.shadows.disc(x, garden.street + 0.074, z, 0.33 * size, 0.94 * size, 0.68);
  }
  brick.shape([[92, 178.43], [104.34, 178.43], [104.34, 207.12], [117.47, 207.12],
    line(117.47, -half), line(92, -half)]);
  for (const side of [-1, 1]) {
    const edge = z + side * 1.29, end = side < 0 ? 179.21 : lip - half - 0.67;
    const x = door - 0.5;
    grass.shape([near(edge), [x, edge], [x, end - side * 0.59], [x - 0.59, end],
      near(end), near(side > 0 ? 204 : 184.34)]);
    const start = near(edge);
    borders.push({ stations: [start[0], door - 2.08].map(u => d => [u, edge - d * side]), width: 0 });
    hallBed(mass, front, -side, garden);
  }
}

// Turn the granite and concrete trough together. Flatten the last
// few radial stones before the footway crosses either service drive.
function serviceCurb(mass, kerbs, borders, street, bank, side, dir, station, width) {
  const half = bank.width / 2;
  const radius = 2.78;
  const centre = station + dir * (width / 2 + radius);
  const end = dir > 0 ? 265.5 : side > 0 ? 178 : 214;
  const run = z => d => street(z, side * (half + d));
  const arc = Array.from({ length: 11 }, (_, i) => {
    const a = i * Math.PI / 20;
    return d => street(centre - dir * (radius - d) * Math.sin(a),
      side * (half + radius - (radius - d) * Math.cos(a)));
  });
  const bends = bank.pts.filter(([, z]) => (end - z) * (centre - z) < 0).map(([, z]) => run(z));
  if (end > centre) bends.reverse();
  const straight = [run(end), ...bends];
  const stations = [...straight, ...arc];
  const raised = stations.slice(0, straight.length + (side > 0 ? 9 : 6));
  sidewalkCurb(mass, raised, 0.32, side < 0, true);
  kerbs.ribbon([...straight, arc[0]].map(at => at(0.16)), 0.65, false);
  borders.push({ stations: raised, width: 0.32 });
  const pans = stations.map((at, i) => d => at(d * Math.min(1, (stations.length - i) / 4)));
  if (dir !== side) pans.reverse();
  for (let i = 1; i < pans.length; i++) gutter(mass, pans[i - 1], pans[i], true);
}

// Bank and Freemason cross at a slight skew. Carry the two straight
// curb tangents into a single flush quadrant between the crossings.
// The cut through the middle stone follows the mitre of the two walks.
function bankCorner(mass, asphalt, { landings }, through, west, north) {
  const [a, bend, b] = through.pts, half = through.width / 2;
  const along = edgeFrame(a, bend), up = edgeFrame(bend, b);
  const turn = Math.atan2(b[1] - bend[1], b[0] - bend[0]) - Math.atan2(bend[1] - a[1], bend[0] - a[0]);
  const joint = along.point(along.length - half * Math.tan(turn / 2), -half);
  const start = [west[0], joint[1] + (west[0] - joint[0]) * (bend[1] - a[1]) / (bend[0] - a[0])];
  const end = up.point((north[1] - up.point(0, -half)[1]) / up.nx, -half);
  // Keep a straight sill across each ladder. Only the four stones
  // between them turn, leaving room behind the radius for the pole.
  const radius = 2.04, cx = north[0] - radius, cz = west[1] - radius;
  const arc = (i, d) => {
    if (i < 2) return [west[0] + (cx - west[0]) * i / 2, west[1] - d];
    if (i > 6) return [north[0] - d, cz + (north[1] - cz) * (i - 6) / 2];
    const t = (i - 2) * Math.PI / 8;
    return [cx + (radius - d) * Math.sin(t), cz + (radius - d) * Math.cos(t)];
  };
  asphalt.shape([...Array.from({ length: 9 }, (_, i) => arc(i, 0)),
    [north[0] + 0.7, north[1]], [north[0] + 0.7, west[1] + 0.7], [west[0], west[1] + 0.7]]);
  apronStones(mass, arc, 1, 0.016);
  // Extend a narrow gutter to the first painted bars. Keep both
  // cuts of the paving fan on one seam, right through the header.
  const pan = i => d => arc(i, d * 0.47);
  for (let i = 8; i > 0; i--) gutter(mass, pan(i), pan(i - 1));
  const length = edgeFrame(joint, arc(4, 0.34)).length;
  for (const [i, left, right] of [[0, start, joint], [4, joint, end]]) {
    const width = edgeFrame(left, right).length;
    landings.push({ width, length, files: 3, at(t, d) {
      const k = 0.5 + d / width, sill = arc(i + 4 * k, 0.34);
      return left.map((p, j) => {
        const edge = p + (right[j] - p) * k;
        return edge + (sill[j] - edge) * t / length;
      });
    } });
  }
}

export function bankStreet({ roads, paths, buildings, areas }, avenues, kerbs, asphalt, mass, garden) {
  const { brick, grass, walks, yellow, white, landings, borders, downtown } = avenues;
  baylorCorner(roads, paths, avenues, kerbs, asphalt, mass);
  freemasonCourts(buildings, paths, avenues, garden);
  facingWalks(buildings, paths, landings, garden);
  const westCurb = stationAprons(roads, avenues, kerbs, asphalt, mass);
  garageWalks(roads, paths, avenues, buildings.find(b => b.id === 6108879 && b.box.minX < 0));
  const bank = roads.find(r => r.id === 20587031);
  const east = roads.find(r => r.id === 1492972459);
  const street = section(bank.pts, 1);
  const cross = section(east.pts.slice().reverse(), 0);
  const half = bank.width / 2, lane = east.width / 2;

  // Lay brick to the building line under the concrete through walks.
  // Keep the paving continuous across the entrances to both courts.
  brick.shape([[68, 163], [91, 163], [99, 176], [99, 221], [102, 259],
    [149, 262], [149, 278], [34, 276], [34, 263], [68, 263]]);
  brick.shape([[54, 214], [73, 214], [73, 256], [54, 256]]);
  // Brick plaza in the notch between the two apartment wings. The
  // flags meet the doorways without carrying across the through walk.
  brick.shape([[50, 189.9], [68.7, 189.9], [68.7, 202.2], [50, 202.2]]);
  landings.push({ at: (t, d) => [66.25 + t, 175.87 - d], length: 7.6, width: 3.62 });
  courtWalks(buildings, paths, landings);
  courtFurnishings(mass, garden, borders, z => street(z, -half - 1.69));
  for (const sign of [-1, 1]) {
    const plot = [[62, 2.29], [71.6, 2.29], [72.4, 3.09], [72.4, 4.16],
      [71.6, 4.96], [62, 4.96], [61.26, 4.22], [61.26, 3.03]].map(([x, d]) => [x, 196 + sign * d]);
    grass.shape(plot);
    kerbs.ribbon([...plot, plot[0]], 0.22, false);
    stationBed(mass, plot, sign, garden);
  }
  brick.shape([[77, 279], [159, 279], [160, 291], [105, 292], [86, 308], [77, 305]]);
  const parish = roads.find(r => r.id === 20587469);
  rearLane(roads, areas, avenues, asphalt, mass);
  hallWalk(mass, buildings.find(b => b.id === 407402071), parish, avenues, garden);
  walks.ribbon([[91.72, 221], [92.19, 269.24]], 2.46, false);
  walks.shape([[102.5, 261.8], [114.6, 261.8], [114.6, 266.7], [118.7, 272.94],
    [98.4, 272.5], [102.5, 266.7]]);
  walks.ribbon([[92.1, 260.4], [103, 265.8]], 2.08, false);
  grass.shape([[93, 218.1], [96.4, 218.1], [98.4, 220.1], [98.3, 255.5],
    [96.6, 257.2], [93.5, 257.2]]);
  grass.shape([[116.2, 264.3], [143.6, 264.3], [146.6, 267.2], [146.6, 271.13], [120.5, 271.03]]);
  // Wrap the paved court behind the projecting brick bay. Turn the
  // inside of the parking aisle without raising the through walk.
  const through = paths.find(p => p.id === 407973506);
  garageCourt(mass, kerbs, avenues, through, buildings.find(b => b.id === bankFrontId), garden);
  garageReturn(mass, kerbs, avenues, roads.find(r => r.id === 20593380), paths.find(p => p.id === 1215394585));
  turn((u, v) => [52.38 + u, 223.04 + v], 2.04);
  parishCourt(parish, { brick, grass, walks }, kerbs, asphalt, mass, cross, lane, garden);

  // Flare the garage drive at both ends. The outer returns stop in
  // the brick margin, leaving the crossing and portal apron level.
  const garage = roads.find(r => r.id === bankGarageDrive);
  const [streetEnd, [walkX, walkZ], [gateX, gateZ]] = garage.pts;
  const radius = 2.53, throat = garage.width / 2;
  const walk = paths.find(p => p.id === 1215394584);
  const nose = walkX - walk.width / 2 - 0.08;
  asphalt.ribbon([streetEnd, [walkX, walkZ], [nose, walkZ]], garage.width, false);
  // The brick paving runs through to the sill. The return beside the
  // shop window bends more sharply than the one at the lobby doors.
  brick.shape([[gateX - 0.02, gateZ - 2.55], [68, gateZ - 2.55],
    [68, gateZ + 2.55], [gateX - 0.02, gateZ + 2.55]]);
  shopBed(mass, garden, gateX, gateZ);
  apronCover(mass, nose - 1.55, walkZ + 0.7);
  const returns = [];
  for (const side of [-1, 1]) {
    // Meet the skew edge of the actual walk at each corner.
    const { point } = edgeFrame(walk.pts[1], walk.pts[side < 0 ? 2 : 0]);
    const flare = side < 0 ? 0.83 : 0.32;
    const arc = (i, d) => {
      const t = i / 8;
      const [x, z] = point(throat + flare + d, -side * walk.width / 2);
      const start = gateZ + side * (2.16 + d);
      return [gateX + (x - gateX) * t, start + (z - start) * t + side * flare * (t ** 4 - t)];
    };
    apronStones(mass, arc, -side, 0.029);
    const [walkEdge] = arc(8, 0);
    returns.push(x => arc(8 * (x - gateX) / (walkEdge - gateX), 0)[1]);
    const z = streetEnd[1] + side * throat;
    const local = (u, v) => street(z + side * v, -half - u);
    turn(local, radius);
    const curve = Array.from({ length: 9 }, (_, i) => {
      const angle = i * Math.PI / 16;
      return d => local(radius - (radius - d) * Math.cos(angle), radius - (radius - d) * Math.sin(angle));
    });
    const end = side < 0 ? 163.7 : 214;
    const stations = [d => street(end, -half - d), ...curve];
    kerbs.shape([...stations.map(at => at(0)), ...stations.map(at => at(0.39)).reverse()]);
    sidewalkCurb(mass, stations, 0.29);
    garageGutter(mass, stations, side > 0);
    borders.push({ stations, width: 0.29 });
  }

  apronPan(mass, nose, returns);

  // The two service mouths are staggered. Round the asphalt into each
  // opening and stop the raised kerb before the pedestrian crossing.
  for (const side of [-1, 1]) {
    const drive = side < 0 ? roads.find(r => r.id === 20593380) : parish;
    const station = drive.pts.at(-1)[1];
    for (const dir of [-1, 1]) {
      serviceCurb(mass, kerbs, borders, street, bank, side, dir, station, drive.width);
      const z = station + dir * drive.width / 2;
      turn((u, v) => street(z + dir * v, side * (half + u)), 2.78);
    }
    if (side < 0) {
      bankCorner(mass, asphalt, avenues, through, westCurb, street(265.5, -half));
      continue;
    }
    const z = cross(bank.pts.at(-1)[0] + side * half, -lane)[1];
    turn((u, v) => street(z - v, side * (half + u)), 4.83);
  }

  // The northern footway hugs the road east of the church. Use a
  // flush stone gutter here and a raised edge on the opposite side.
  museumWalk(roads, { brick, grass: garden.turf, walks, borders }, kerbs, asphalt, mass, cross, lane);
  // Through flags along the museum and the two diagonal walks that
  // meet at the lift tower. End the courses at the crossing apron.
  const frontage = paths.find(p => p.id === 625191247);
  const court = paths.find(p => p.id === 625191246);
  panels(downtown, frontage.pts.slice().reverse(), frontage.width);
  panels(downtown, court.pts.slice(0, -1), court.width);
  const eastWalk = edgeFrame(court.pts[4], court.pts[5]);
  panels(downtown, [court.pts[4], eastWalk.point(eastWalk.length - 1.2)], court.width);
  // Fan the central paving to the width of the recessed doors.
  const [x, z] = court.pts[3];
  const apex = z - Math.SQRT2 * court.width / 2;
  const length = apex - 286.84;
  landings.push({ length, width: 3.84, at: (t, d) => {
    const flare = Math.max(0, 1 - (length - t) / 6);
    return [x + d * (1 + 0.55 * flare), apex - length + t - Math.abs(d) * 1.55 * flare];
  } });
  kerbs.ribbon([cross(94, -lane), cross(150.33, -lane)], 0.86, false);
  museumRowWalk(buildings, paths, { brick, landings, borders }, kerbs, asphalt, mass, cross, lane, garden);
  const bend = [151, 155.18, 160.18, 175.04, 226.4];
  const north = (x, d) => cross(x, -lane - d);
  brick.shape([...bend.map(x => north(x, 0)), ...bend.map(x => north(x, 5.06)).reverse()]);
  const stations = bend.slice(2).map(x => d => north(x, d));
  kerbs.ribbon(stations.map(at => at(0.12)), 0.6, false);
  sidewalkCurb(mass, stations, 0.28, false);
  borders.push({ stations, width: 0.28 });
  // Follow the existing curb joints to the crossing beside the twin gables.
  gutter(mass, stations[2], stations[1], true);
  for (const d of [-0.13, 0.13]) {
    for (const [a, b] of [[178, 205.5], [228, 265]]) yellow.ribbon([street(a, d), street(b, d)], 0.12, false);
    yellow.ribbon([95, 155.2, 175.04, 226.4].map(x => cross(x, d)), 0.12, false);
  }
  white.ribbon([street(265.6, -half + 0.27), street(265.6, -0.28)], 0.4, false);

  function turn(at, radius) {
    for (const [layer, lip] of [[kerbs, 0.38], [asphalt, 0]]) {
      const arc = Array.from({ length: 11 }, (_, i) => {
        const angle = i * Math.PI / 20;
        return at(radius - (radius - lip) * Math.cos(angle), radius - (radius - lip) * Math.sin(angle));
      });
      layer.shape([at(-0.3, -0.3), ...arc]);
    }
  }
}

// Four square openings follow the curb, which drifts away from
// the surveyed through walk. Keep the gap opposite the court open.
// The seats face the garden from the same strip of brick.
function courtFurnishings(mass, garden, borders, at) {
  const { shadows, street } = garden;
  const { bronze } = FRONTAGE;
  for (const z of [180.4, 188.5, 200.7, 208.8]) {
    const [x, v] = at(z);
    const { band, point } = face(mass, at(z + 1), at(z - 1));
    // Mitre the brick edging inside the continuous curb course.
    const stations = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
      d => point(1 + u * (0.93 + d), v * (0.93 + d)));
    borders.push({ stations: [...stations, stations[0]], width: 0 });
    const ring = treeRings(x, v);
    courtGrate(mass, point, band, ring);
    shadows.pad(x, street, v, 1.8, 1.8, 0, 0.24, 0.4);
    shadows.disc(x, street, v, 0.145, 0.145, 0.67, 16, 0.052);
    mass.loft(ring(0.16), ring(0.104), 0.044, 0.32, bronze);
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5 + z;
      const knee = ring(0.049, 0.142, a);
      mass.loft(ring(0.059, 0.206, a), knee, 0.046, 0.103, bronze);
      mass.loft(knee, ring(0.023, 0.068, a), 0.103, 0.235 + 0.052 * Math.sin(a), bronze);
    }
    mass.loft(ring(0.104), ring(0.057), 0.32, 3.51, bronze);
    treeCrown(mass, garden, x, v, z * 1.27, ring, 0.92, 1.32);
  }

  for (const z of [184.45, 204.75]) {
    const [x, v] = at(z);
    shadows.pad(x, street, v, 0.6, 1.87, 0, 0.44, 0.54);
    courtSeat(mass, face(mass, at(z + 1), at(z - 1)), shadows, street);
  }
}

// Four fan castings meet at the mitres in the brick. Sample at equal
// intervals along the square edge so the slots stay narrow at the corners.
function courtGrate(mass, point, band, ring) {
  const { tires, slate, cornice, bronze, roofs } = FRONTAGE;
  band(0.07, 1.93, 0, 0.033, 0.93, tires, -0.93);
  mass.loft(ring(0.314, 0, 0, 32), ring(0.31, 0, 0, 32), 0.033, 0.049, bronze, { cap: true });
  // A single collar covers the ends of all four sets of ribs.
  mass.block(ring(0.346, 0, 0, 32), { holes: [ring(0.292, 0, 0, 32).reverse()],
    base: 0.033, top: 0.068, tone: slate, roof: slate, edges: false });
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const edge = (d, t) => point(1 + d * (s + t * c), d * (c - t * s));
    const rim = (outer, inner, gap) => [edge(outer, gap - 1), edge(outer, 1 - gap),
      edge(inner, 1 - gap), edge(inner, gap - 1)];
    mass.loft(rim(0.93, 0.816, 0.004), rim(0.921, 0.823, 0.011), 0.033, 0.066, cornice, { cap: true });
    const frame = rim(0.814, 0.762, 0.005);
    mass.loft(frame, frame, 0.033, 0.068, slate, { cap: true });
    for (const t of [-0.84, 0.84]) {
      const pin = edge(0.788, t);
      tube(mass, pin, 0.068, pin, 0.072, 0.017, roofs[1], 0.014, 6);
    }
    const hub = t => edge(0.342 / Math.hypot(1, t), t);
    for (let i = 0; i < 16; i++) {
      const l = i / 8 - 1, r = l + 0.125;
      const rib = [edge(0.762, l + 0.014), edge(0.762, r - 0.014),
        hub(r - 0.022), hub(l + 0.022)];
      mass.loft(rib, rib, 0.033, 0.064, slate, { cap: true });
    }
  }
}

// The two benches face the court. Run the arm bows outside the timber
// ends, with the tilted back boards bearing on the inside pair of stays.
function courtSeat(mass, { point, rect, band }, shadows, street) {
  const { tires, slate, bronze, masonry, roofs } = FRONTAGE;
  const back = y => -0.184 - (y - 0.41) * 0.245;
  for (const side of [-1, 1]) {
    const u = 1 + side * 0.76, arm = 1 + side * 0.868;
    const [x, z] = point(u);
    shadows.disc(x, street, z, 0.12, 0.34, 0.65);
    const foot = d => rect(u - d, u + d, 0.27, -0.25);
    mass.loft(foot(0.075), foot(0.068), 0, 0.042, tires, { cap: true });
    for (const d of [-0.204, 0.224]) {
      const pin = point(u, d);
      tube(mass, pin, 0.042, pin, 0.061, 0.022, roofs[1], 0.019, 6);
    }
    // Open up the cast pedestal between its two splayed legs.
    for (const sign of [-1, 1]) {
      const leg = (offset, half) => {
        const d = 0.01 + sign * offset;
        return rect(u - 0.035, u + 0.035, d + half, d - half);
      };
      mass.loft(leg(0.082, 0.043), leg(0.127, 0.032), 0.042, 0.35, tires);
    }
    band(Math.min(u, arm) - 0.037, Math.max(u, arm) + 0.037, 0.35, 0.41, 0.28, slate, -0.23);
    const stay = y => rect(u - 0.036, u + 0.036, back(y), back(y) - 0.06);
    mass.loft(stay(0.41), stay(0.911), 0.41, 0.911, tires, { cap: true });
    const bow = (front, rear, half) => rect(arm - half, arm + half, front, rear);
    mass.loft(bow(0.211, 0.162, 0.03), bow(0.248, 0.199, 0.03), 0.41, 0.619, tires);
    mass.loft(bow(-0.17, -0.222, 0.03), bow(-0.226, -0.278, 0.03), 0.41, 0.619, tires);
    // Roll the ends of the hand rests over the two uprights.
    const rest = (half, d) => [
      point(arm - half / 2, d), point(arm + half / 2, d),
      point(arm + half, d - 0.018), point(arm + half, -d - 0.012),
      point(arm + half / 2, -d - 0.03), point(arm - half / 2, -d - 0.03),
      point(arm - half, -d - 0.012), point(arm - half, d - 0.018),
    ];
    const grip = rest(0.04, 0.273);
    mass.loft(rest(0.034, 0.265), grip, 0.619, 0.645, tires, { soffit: true });
    mass.loft(grip, rest(0.035, 0.258), 0.645, 0.671, slate);
    mass.loft(rest(0.035, 0.258), rest(0.024, 0.228), 0.671, 0.682, slate, { cap: true });
  }
  const wood = new Color(bronze), warm = new Color(masonry[2]);
  for (let i = 0; i < 5; i++) {
    const d = 0.31 - i * 0.101;
    const seat = t => rect(0.18 + t, 1.82 - t, d - t, d - 0.088 + t);
    const tone = wood.clone().lerp(warm, [0.62, 0.4, 0.54, 0.46, 0.58][i]);
    mass.loft(seat(0), seat(0), 0.41, 0.453, tone, { soffit: true });
    mass.loft(seat(0), seat(0.009), 0.453, 0.462, tone, { cap: true });
    const low = 0.48 + i * 0.09, high = low + 0.077;
    const board = (y, t) => rect(0.18 + t, 1.82 - t, back(y) + 0.052 - t, back(y));
    mass.loft(board(low, 0), board(high - 0.009, 0), low, high - 0.009, tone, { soffit: true });
    mass.loft(board(high - 0.009, 0), board(high, 0.009), high - 0.009, high, tone, { cap: true });
    for (const u of [0.24, 1.76]) {
      const head = point(u, d - 0.044), y = low + 0.038;
      tube(mass, head, 0.461, head, 0.465, 0.009, slate, 0.007, 6);
      tube(mass, point(u, back(y) + 0.048), y, point(u, back(y) + 0.055), y + 0.002, 0.009, slate, 0.007, 6);
    }
  }
}

function treeRings(x, z) {
  return (r, d = 0, angle = 0, n = 7) => Array.from({ length: n }, (_, i) => {
    const a = i * 2 * Math.PI / n;
    return [x + d * Math.cos(angle) + r * Math.cos(a), z + d * Math.sin(angle) + r * Math.sin(a)];
  });
}

// The narrow island between the Bank drive and the parish walk has
// three young trees in separate mulch circles. Keep stakes and ties
// inside each circle and let the crown branch above the walk.
function islandTree(mass, garden, x, z, phase) {
  const { shadows, street } = garden;
  const ring = treeRings(x, z);
  const wood = FRONTAGE.bronze;
  mass.loft(ring(0.92, 0, 0, 24), ring(0.78, 0, 0, 24), 0, 0.092, wood, { cap: true });
  mass.loft(ring(0.14), ring(0.072), 0.04, 0.28, wood);
  mass.loft(ring(0.072), ring(0.04), 0.28, 2.59, wood);
  shadows.disc(x, street + 0.092, z, 0.13, 0.63, 0.6);
  shadows.disc(x, street, z, 0.81, 1.13, 0.26);
  for (let i = 0; i < 3; i++) {
    const a = phase + i * 2 * Math.PI / 3;
    mass.loft(ring(0.036, 0.72, a), ring(0.032, 0.62, a), 0.04, 1.18, FRONTAGE.brick[2], { cap: true });
    mass.loft(ring(0.014, 0.63, a, 4), ring(0.014, 0.04, a, 4), 1.08, 1.39, FRONTAGE.tires);
  }
  mass.loft(ring(0.077), ring(0.077), 1.34, 1.43, FRONTAGE.tires, { cap: true });
  treeCrown(mass, garden, x, z, phase, ring, 0, 1);
}

// Raise the curbside branches above head height while keeping the
// smaller, staked trees inside the planted islands.
function treeCrown(mass, { shrubs, street }, x, z, phase, ring, lift, spread) {
  for (let j = 0; j < 7; j++) {
    const a = phase + j * 2.4, h = lift + 2.24 + j * 0.21 + 0.12 * Math.sin(a);
    const reach = (0.89 - 0.107 * j) * spread;
    mass.loft(ring(0.041), ring(0.019, reach, a), lift + 1.43 + 0.16 * j, h, FRONTAGE.bronze);
    // Keep daylight between lower branches. Break up each outline
    // with a smaller spray above and to the side of its main cluster.
    const u = x + reach * Math.cos(a), v = z + reach * Math.sin(a);
    const crown = new IcosahedronGeometry(1, 1)
      .scale(0.56 * spread, 0.51 * spread + 0.12 * Math.cos(a), 0.45 * spread);
    const tip = new IcosahedronGeometry(1, 0).scale(0.38, 0.47, 0.34);
    shrubs.add(crown, u, street + h + 0.17, v, a);
    shrubs.add(tip, u + 0.21 * Math.sin(a), street + h + 0.53, v + 0.21 * Math.cos(a), a);
  }
}

// The iron lantern stands on a short concrete drum. Its four tapered
// corner bars meet under the folded cap, with the glass set back.
function islandLantern(mass, { shadows, street }, x, z) {
  const iron = FRONTAGE.tires;
  const section = (r, n = 10) => Array.from({ length: n }, (_, i) => {
    const a = (i + 0.5) * 2 * Math.PI / n;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  const turn = (a, b, low, high, tone = iron, sides = 10) =>
    mass.loft(section(a, sides), section(b, sides), low, high, tone, { cap: true, soffit: true });
  turn(0.33, 0.31, 0, 0.36, FRONTAGE.precast, 16);
  turn(0.23, 0.23, 0.36, 0.43);
  turn(0.19, 0.12, 0.43, 0.64);
  turn(0.12, 0.095, 0.64, 1.36);
  turn(0.136, 0.081, 1.36, 1.48);
  turn(0.081, 0.055, 1.48, 4.84);
  turn(0.13, 0.098, 4.79, 4.95);
  turn(0.096, 0.26, 4.95, 5.06, iron, 4);
  turn(0.183, 0.291, 5.06, 5.68, FRONTAGE.precast, 4);
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const bar = d => section(0.031, 4).map(([u, v]) => [u + d * s, v + d * t]);
    mass.loft(bar(0.142), bar(0.216), 5.06, 5.68, iron);
  }
  turn(0.39, 0.39, 5.68, 5.75, iron, 4);
  turn(0.39, 0.074, 5.75, 5.94, iron, 4);
  turn(0.076, 0.017, 5.94, 6.09);
  shadows.disc(x, street, z, 0.3, 0.47, 0.62);
}

function parishPlanting(mass, garden, lip) {
  const { shadows, shrubs, street } = garden;
  for (const [x, d, phase] of [[130.83, 1.58, 0.2], [136.86, 1.62, 2.4], [143.64, 2.11, 1.3]]) {
    islandTree(mass, garden, x, lip(x) + d, phase);
  }
  islandLantern(mass, garden, 133.72, lip(133.72) + 1.44);

  // Clip the planting strip to the two bends in the path. Leave
  // the pale bases of the buttresses visible behind the shrubs.
  const bed = [[128.27, 222.12], [129.31, 221.72], [141.45, 221.87],
    [143.32, 223.74], [128.27, 223.69]];
  mass.loft(bed, bed.map(([x, z]) => [x, z + (z < 223 ? 0.11 : -0.11)]),
    0, 0.09, FRONTAGE.bronze, { cap: true });
  for (let i = 0; i < 19; i++) {
    const x = 128.91 + i * 0.713, z = 222.85 + 0.19 * Math.sin(i * 2.41);
    const h = i % 5 === 0 ? 0.46 : 0.246 + 0.05 * Math.cos(i * 4.25);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.43, h, 0.39), x, street + 0.06 + h * 0.69, z, i);
    shadows.disc(x, street + 0.09, z, 0.26, 0.4, 0.61);
  }
}

// Follow the service loop from Bank, past the covered entrance and
// around the two parking rows to Freemason. Round each planting bed
// on the same centres as the kerb so the grass meets the stone.
function parishCourt(drive, { brick, grass, walks }, kerbs, asphalt, mass, cross, lane, planting) {
  const [mouth, foot, corner] = drive.pts;
  const radius = drive.width / 2;
  const along = section(drive.pts.slice(2).reverse(), 0);
  const aisle = section([corner, foot, mouth], 1);
  const lip = x => along(x, radius)[1];
  const line = (x, z, dx, dz) => d => [x + dx * d, z + dz * d];
  const arc = (x, z, r, start, sweep) => Array.from({ length: 9 }, (_, i) => {
    const a = (start + sweep * i / 8) * Math.PI / 2;
    return d => [x + (r - d) * Math.cos(a), z + (r - d) * Math.sin(a)];
  });
  function edge(stations) {
    kerbs.ribbon(stations.map(p => p(0.12)), 0.52, false);
    sidewalkCurb(mass, stations, 0.28);
  }

  brick.shape([[97.6, 215.6], [147.2, 216], [147.2, 265.3], [144, 266], [144, 226], [97.6, 225]]);
  walks.ribbon([[91.6, 217.53], [108.3, 217.64], [124.6, 217.78], [130, 219.86],
    [141.45, 220.05], [146.25, 224.85], [146.29, 262.9], [148, 266.3], [148.16, 273]], 1.86, false);
  walks.shape([[120.56, 215.7], [127.74, 215.74], [127.58, 221.4], [121.4, 221.4]]);
  edge([97.3, 105.9].map(x => line(x, lip(x), 0, 1)));
  edge([110.7, 120.44].map(x => line(x, lip(x), 0, 1)));
  const garden = [...arc(130.45, lip(130.45) + 2.32, 2.32, 2, 1),
    ...arc(143.74, lip(143.74) + 3.25, 3.25, -1, 1), line(146.99, 223.04, -1, 0)];
  edge(garden);
  grass.shape([...garden.map(p => p(0.24)), [142.1, 220.33], [130.4, 220.29]]);
  grass.shape([[128.24, 220.2], [141.52, 220.24], [145.2, 223.94], [128.24, 223.94]]);

  parishPlanting(mass, planting, lip);

  // Leave a break opposite the open court. The two short returns
  // bound a paved landing, clear of both neighbouring parked cars.
  for (const [a, b] of [[224.13, 240.47], [243.27, 262.69]]) {
    edge([a, b].map(z => line(147.22, z, -1, 0)));
  }
  brick.shape([[126, 236], [145.6, 236], [145.6, 246.73], [126, 246.73]]);
  walks.shape([[126, 240.14], [143.1, 240.32], [147.54, 240.47], [151.93, 240.47],
    [151.93, 243.27], [147.54, 243.27], [143.1, 242.5], [126, 242.45]]);
  for (const [a, b] of [[236.3, 239.83], [242.83, 246.46]]) {
    grass.shape([[127.24, a], [140.5, a], [142.18, (a + b) / 2], [140.5, b], [127.24, b]]);
  }

  // Return the planted corners along the ends of the parking rows.
  // Stop before the through walk and flare only the apron beyond it.
  for (const side of [-1, 1]) {
    const x = aisle(266, side * radius)[0];
    const end = x + side * 2.4;
    const turn = [...arc(end, 267.2, 2.4, -1, -side), line(x, 270.64, side, 0)];
    const outer = side < 0 ? 144 : 176.7;
    brick.shape([[x, 264.78], [outer, 264.78], [outer, 276], [x, 276]]);
    const strip = side < 0 ? turn : [...arc(174.3, 267.2, 2.4, 0, -1), ...turn];
    edge(strip);
    const bed = strip.map(p => p(0.24));
    if (side < 0) bed.push([outer, 270.64], [outer, 265.04]);
    else bed.push([176.46, 268.58]);
    grass.shape(bed);
    const flare = (u, v) => cross(x + side * u, -lane - v);
    // Turn the stone around the flare, dropping it to grade before
    // the through walk. Leave the driveway itself open all the way.
    const r = side < 0 ? 0.72 : 1.08;
    const rim = arc(r, r, r, 2, 1).map(p => d => flare(...p(d)));
    rim.push(d => cross(side < 0 ? 150.33 : 160.18, -lane - d));
    sidewalkCurb(mass, rim, 0.28, true, side < 0);
    for (const [layer, offset] of [[kerbs, 0.37], [asphalt, 0]]) {
      const curve = rim.slice(0, -1).map(at => at(offset));
      layer.shape([flare(-0.2, -0.2), flare(-0.2, r), ...curve, flare(r, -0.2)]);
    }
  }
  walks.ribbon([[144.6, 273], foot, [169.1, 271]], 2.42, false);
}

// At the north side of Freemason the two driveways meet the road
// at different angles. Follow the bend in the centreline, flaring
// the asphalt only between the through walk and the gutter.
function stationAprons(roads, { brick, borders }, kerbs, asphalt, mass) {
  const street = roads.find(r => r.id === 834860205);
  const line = street.pts.slice().reverse();
  const at = section(line, 0);
  const lip = (x, offset = 0) => at(x, offset - street.width / 2);
  // Take the brick into the window reveals. Carry the gutter past
  // the west corner, dropping the last stone before the crossing.
  const frontage = line.filter(([x]) => x > -66.4 && x < 69.2).reverse().map(([x]) => lip(x));
  brick.shape([[-66.4, 262.24], [69.2, 262.24], lip(69.2), ...frontage, lip(-66.4)]);
  let start = -66.4;
  for (const id of [407973502, 407973504]) {
    const { pts, width } = roads.find(r => r.id === id);
    const [[x], [u, z], [end, back]] = pts;
    const half = width / 2, radius = 1.66;
    const centre = x + (u - x) * street.width / (2 * (pts[0][1] - z));
    const turn = half + radius;
    edge(start, centre - turn);
    start = centre + turn;
    kerbs.ribbon([[end, back], [u, z]], 6.43, false);
    asphalt.shape([[end - 2.75, back - 0.15], [end + 2.75, back - 0.15],
      [u + half, z], [u - half, z]]);
    for (const sign of [-1, 1]) {
      const corner = (i, inset) => {
        const a = i * Math.PI / 16;
        return lip(centre + sign * (turn - (radius - inset) * Math.cos(a)), (radius - inset) * Math.sin(a) - radius);
      };
      apronStones(mass, corner, sign);
      for (const [layer, inset] of [[kerbs, 0.34], [asphalt, 0]]) {
        const arc = Array.from({ length: 9 }, (_, i) => corner(i, inset));
        layer.shape([lip(centre, 0.42), lip(centre, -radius), ...arc, lip(centre + sign * turn, 0.42)]);
      }
    }
  }
  edge(start, 74.6);
  return lip(74.6);

  function edge(l, r) {
    const xs = [l, ...line.map(([x]) => x).filter(x => x > l && x < r), r];
    const stations = xs.map(x => d => lip(x, -d));
    kerbs.ribbon(stations.map(at => at(0.14)), 0.56, false);
    sidewalkCurb(mass, stations, 0.25);
    borders.push({ stations, width: 0.25 });
  }
}

// South side of Freemason. The concrete walk almost touches the
// gutter at the west end. Leave the Bank crossings flush on both sides.
function museumWalk(roads, { brick, grass, walks, borders }, kerbs, asphalt, mass, cross, lane) {
  const west = roads.find(r => r.id === 834860205);
  const left = section(west.pts.slice().reverse(), 0);
  const edge = (x, d) => cross(x, lane + d);
  const lip = x => left(x, west.width / 2 + 0.16);
  kerbs.ribbon([lip(27), lip(31.21), lip(75.22)], 0.66, false);
  const stations = [33.2, 48, 75.22].map(x => d => left(x, west.width / 2 + d));
  sidewalkCurb(mass, stations, 0.31);
  borders.push({ stations, width: 0.31 });
  kerbs.ribbon([lip(75.22), lip(77.94), lip(84.17), edge(91.19, 0.16), edge(95, 0.16)], 0.68, false);

  // Ease out to the wider shoulder opposite the museum and back
  // into the existing east curb, following the fall of the street.
  const points = [[95, 0], [97, 0], [98.5, 0.19], [102, 1.19], [103.5, 1.38],
    [138, 1.38], [139.5, 1.19], [143, 0.19], [144.5, 0], [151, 0]];
  asphalt.shape([...points.map(([x, d]) => edge(x, d)), edge(151, -0.38), edge(95, -0.38)]);
  curb(points.map(([x, d]) => edge(x, d + 0.16)), kerbs, mass);

  // Brick forecourts with clipped lawn panels and direct stone
  // approaches to the twin side stairs. Brick continues up to the gallery.
  brick.shape([[94, 285], [129, 285], [129, 306], [94, 309]]);
  grass.shape([[72.64, 283.46], [75.8, 283.56], [76.72, 284.51], [76.58, 286.44], [72.55, 286.32]]);
  grass.shape([[72.24, 294.01], [76.64, 294.18], [76.94, 302.71], [75.6, 304.12], [75.2, 304.1],
    [75.12, 299.48], [72.03, 299.27]]);
  walks.ribbon([[72.49, 287.98], [78.6, 288.22]], 1.59, false);
  walks.ribbon([[72.35, 292.28], [78.78, 292.54]], 1.59, false);
  grass.shape([[96.27, 288.97], [97.94, 287.33], [105.29, 287.43], [105.26, 292.57],
    [101.54, 292.56], [101.54, 302.68], [100.12, 304.13], [96.03, 304.1]]);
  grass.shape([[123.03, 287.54], [126.67, 287.58], [127.72, 288.69], [127.7, 302.56],
    [126.51, 303.83], [123.03, 303.81]]);
}

// The road bends before the walk does. Taper a shallow parking
// shoulder into the tangent at each end, leaving the through flags
// level. Follow the mapped walk independently along the house side.
function museumRowWalk(buildings, paths, { brick, landings, borders }, kerbs, asphalt, mass, cross, lane, garden) {
  const { turf, shrubs, street, shadows } = garden;
  const { pts, width } = paths.find(p => p.id === 625191245);
  const walk = section(pts.slice(2, 6).reverse(), 0);
  const edge = (x, d) => cross(x, lane + d);
  const shoulder = [[151, 0], [155.18, 0], [158, 0], [159.5, 0.18], [163, 1.02],
    [164.5, 1.2], [175.03, 1.2], [190, 1.14], [207, 0.87], [211, 0.84],
    [212.5, 0.7], [216, 0.12], [217.5, 0], [226.4, 0]];
  const stations = shoulder.map(([x, offset]) => d => edge(x, d + offset));
  const line = d => stations.map(at => at(d));
  asphalt.shape([...line(0), ...line(-1.43).reverse()]);
  kerbs.ribbon(line(0.14), 0.62, false);
  sidewalkCurb(mass, stations, 0.29, false);
  borders.push({ stations, width: 0.29 });

  brick.shape([edge(128, -0.1), edge(155.18, -0.1), edge(175.03, -0.1),
    edge(226.4, -0.1), [226.4, 294], [218, 294], [218, 305], [128, 305]]);
  // Set each path square to the porch and trim its foot to the
  // sloping edge of the public walk, including at the canted bays.
  for (const { id, ring } of buildings) {
    if (!museumFronts.has(id)) continue;
    const [, entry] = museumFronts.get(id);
    const { point, length: w } = edgeFrame(ring[entry], ring[entry + 1]);
    const door = d => point(w / 2 + d, 1.79);
    const foot = d => walk(door(d)[0], width / 2);
    const length = door(0)[1] - foot(0)[1];
    landings.push({ width: 1.63, length, at(t, d) {
      const [x, z] = foot(d);
      return [x, z + (door(d)[1] - z) * t / length];
    } });
    for (const side of [-1, 1]) {
      const a = door(side * 1.29)[0], b = door(side * 11.91)[0];
      const ends = [a, b].sort((x, y) => x - y);
      const xs = [ends[0] + 0.47, ...[153.08, 177.67].filter(x => x > ends[0] + 0.47 && x < ends[1] - 0.47), ends[1] - 0.47];
      const near = x => walk(x, width / 2 + 0.46);
      const back = x => [x, ring[entry][1] - (id === 407402129 ? 2.42 : 1.36)];
      turf.shape([...xs.map(near), walk(ends[1], width / 2 + 0.93), back(ends[1]),
        back(ends[0]), walk(ends[0], width / 2 + 0.93)]);

      // Low foundation planting stops short of the stairs and the
      // open galleries. Step it out below the projecting windows.
      for (let j = 0; j < 8; j++) {
        const t = 2.54 + j * 0.74;
        const [x, z] = point(w / 2 + side * t, (id === 407402129 ? 1.94 : 0.77) + 0.11 * Math.sin(j * 4));
        const h = 0.41 + 0.09 * Math.cos(x);
        shrubs.add(new IcosahedronGeometry(1, 1).scale(0.62, h, 0.51), x, street + h * 0.51, z, x);
        shadows.disc(x, street, z, 0.38, 0.83, 0.53);
      }
    }
  }
}

// The two stoops opposite the museum row are skewed to their walks.
// Keep the flags square at the steps and cut the outer ends against
// the inner brick course of each existing through walk.
function facingWalks(buildings, paths, landings, { shrubs, shadows, street }) {
  for (const [id, [, entry]] of facingFronts) {
    const { ring } = buildings.find(b => b.id === id);
    const { length, point } = edgeFrame(ring[entry], ring[entry + 1]);
    const paired = id === 407402137;
    const path = paths.find(p => p.id === (paired ? 625191244 : 1477357007));
    const walk = edgeFrame(...path.pts.slice(-2));
    const offset = (paired ? 1 : -1) * path.width / 2;
    const edge = section([walk.point(0, offset), walk.point(walk.length, offset)].sort((a, b) => a[0] - b[0]), 0);
    const at = (t, d) => point(length / 2 + t, d);
    const [x, z] = at(0, 1.84), run = edge(x)[1] - z;
    landings.push({ width: 1.56, length: run, at(t, side) {
      const [a, b] = at(side, 1.84), start = edge(a)[1];
      return [a, start + (b - start) * t / run];
    } });

    // Low clipped planting beneath the sills. Pull the outer bushes
    // around the bay ends, clear of the gallery and front steps.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const t = 2.36 + i * 0.81;
        const d = paired ? 1.31 : i === 0 || i === 7 ? 1.2 : 1.81;
        const [a, b] = at(sign * t, d + 0.09 * Math.sin(i * 2.51));
        const h = i === 7 ? 0.82 : 0.36 + 0.09 * Math.cos(t * 3);
        const crown = new IcosahedronGeometry(1, 1).rotateY(t).scale(0.52, h, 0.45);
        shrubs.add(crown, a, street + h * 0.57, b);
        shadows.disc(a, street, b, 0.39, 0.54, 0.62);
      }
    }
  }
}

// The survey traces a closed loop, with a short extra node inside
// the southern crossing. Cut each side at the actual carriageway
// instead of alternating stripes and concrete at every survey node.
function baylorCorner(roads, paths, { brick, grass, walks, downtown, landings, borders, bars }, kerbs, asphalt, mass) {
  const path = id => paths.find(p => p.id === id);
  const { pts, width } = path(392769157);
  const half = width / 2;
  const lane = roads.find(r => r.id === 407837871);
  const east = roads.find(r => r.id === 1477357013);
  const centre = lane.pts[2];
  const nodes = [0, 2, 5, 7];
  const sides = nodes.map((start, i) => {
    const middle = pts[[1, 4, 6, 8][i]];
    const road = i % 2 ? lane : east;
    const ramp = (corner, sign) => {
      const { point, length } = edgeFrame(pts[corner], middle);
      const end = length - road.width / 2;
      const lip = d => point(end, sign * d);
      landings.push({ width, length: end - half, at: (t, d) => point(t + half, d) });
      return lip;
    };
    const a = ramp(start, 1), b = ramp(nodes[(i + 1) % 4], -1);
    bars.stripes([a(0), b(0)], width, 0.55, 0.67);
    return { a, b };
  });
  // Join the two inner ramp corners with a tangent arc. The asphalt,
  // beveled curb and brick margin all end on the same curve.
  for (const [i, corner] of nodes.entries()) {
    const a = sides[(i + 3) % 4].b, b = sides[i].a;
    const start = a(half), end = b(half);
    const control = a(0).map((v, k) => v + b(0)[k] - pts[corner][k]);
    const arc = Array.from({ length: 11 }, (_, j) => {
      const t = j / 10, s = 1 - t;
      return start.map((v, k) => v * s * s + 2 * s * t * control[k] + t * t * end[k]);
    });
    asphalt.shape([centre, ...arc]);
    courtRim(arc, 1, kerbs, mass, borders);
    brick.shape([pts[corner], a(-half), ...arc, b(-half)]);
    const pad = edgeFrame(pts[corner], b(0));
    walks.shape([pad.point(-half, half), pad.point(half, half),
      pad.point(half, -half), pad.point(-half, -half)]);
  }

  // Continue the stone lips up the side lane, stopping at the drive
  // to the rear court and at the fork behind the house.
  const up = edgeFrame(lane.pts[3], lane.pts[4]);
  const down = edgeFrame(lane.pts[1], lane.pts[0]);
  for (const sign of [-1, 1]) {
    const top = up.point(up.length - 4.45, -sign * lane.width / 2);
    const bottom = down.point(down.length - 1.04, sign * lane.width / 2);
    const north = sides[3][sign > 0 ? 'a' : 'b'](-half);
    const south = sides[1][sign > 0 ? 'b' : 'a'](-half);
    courtRim([top, north], -sign, kerbs, mass, borders);
    courtRim([south, bottom], -sign, kerbs, mass, borders);
    const mid = up.point(9, -sign * 5.69);
    const foot = edgeFrame(pts[sign < 0 ? 0 : 7], mid);
    const through = [up.point(up.length - 3.17, -sign * 5.69), mid, foot.point(half)];
    panels(downtown, through, 2.38);
    brick.ribbon(through, 4.48, false);
    brick.ribbon([[south[0] + sign * 2, south[1]], [bottom[0] + sign * 2, bottom[1]]], 4.62, false);
  }
  // Fit the north walk to the church court, paired entrances and
  // the two annex drives. Leave a clear paved apron at each door.
  const frontage = path(625191244);
  const approach = edgeFrame(pts[0], frontage.pts.at(-2));
  panels(downtown, [...frontage.pts.slice(0, -1), approach.point(half)], frontage.width);
  const bend = path(1477357005);
  const exit = edgeFrame(pts[5], bend.pts[1]);
  panels(downtown, [exit.point(half), ...bend.pts.slice(1)], bend.width);
  brick.shape([[161, 267], [182, 261], [202, 258], [229.4, 253], [238, 255],
    [239, 269], [175, 276], [161, 276]]);
  brick.shape([[245, 255], [272, 250], [275, 264], [245, 268]]);
  brick.shape([[224, 276], [264, 271], [268, 296], [251, 296], [248, 288], [222, 292]]);
  grass.shape([[206, 261.55], [217, 260.32], [217.64, 264.42], [207, 265.48]]);
  grass.shape([[220.1, 260], [230.7, 258.49], [231.15, 262.89], [220.83, 264.11]]);
  grass.shape([[247.3, 257.4], [257.02, 256.17], [257.51, 259.41], [248.14, 260.46]]);
  grass.shape([[260.1, 255.77], [270.7, 254.38], [271.22, 257.54], [260.56, 258.97]]);
  grass.shape([[252, 268.34], [277, 265.34], [277, 266.7], [252, 269.88]]);
  // Return the brick along the house and the public side walk.
  brick.shape([[245, 282], [256, 282], [256, 301], [246, 301]]);
  grass.shape([[262.38, 279.34], [280.4, 277.43], [284, 297.76], [262.66, 300.26]]);
  grass.shape([[248.28, 283.14], [250.86, 283.14], [250.98, 298.61], [250.38, 298.61], [248.28, 290.7]]);
  const west = edgeFrame(pts[1], roads.find(r => r.id === 1492972459).pts[2]);
  for (const sign of [-1, 1]) {
    courtRim([west.point(5.48, sign * east.width / 2), sides[0][sign < 0 ? 'a' : 'b'](-half)],
      sign, kerbs, mass, borders);
  }
}
