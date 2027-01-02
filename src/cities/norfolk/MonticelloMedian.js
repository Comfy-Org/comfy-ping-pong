import { IcosahedronGeometry } from 'three';
import { building, plan, strips } from './plan.js';
import { macArthurSquare } from './MacArthurSquare.js';
import { cityHallBend, trackLine } from './TideRoute.js';
import { makeTide } from './TideTrains.js';
import { assemblyDrive, at, first, half, last, rise, run, warehouseDrive, websterReturn } from './MonticelloLayout.js';
import { towerEntries } from './landmarks/PlazaTower.js';
import { officeDoor } from './landmarks/MonticelloRow.js';
import { arcadeEnds } from './landmarks/MonticelloArcade.js';
import { lanternEntry, stationEntries } from './landmarks/MonticelloApartments.js';
import { stationWindbreak } from './landmarks/MonticelloWindbreak.js';
import { anchorGardens, courtPlanter } from './props/MonticelloGardens.js';
import { stationLamps } from './props/MonticelloLamps.js';
import { stationSeats } from './props/MonticelloSeats.js';
import { stationAxis, stationTrack, stationGutter } from './landmarks/MonticelloTrack.js';
import { boardingSurface, shelterTrim, stationRoof } from './landmarks/MonticelloStation.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';
import { banks, panels } from './props/WalkRuns.js';
import { sidewalkCurb } from './PlazaApproach.js';
import { Massing } from './geometry.js';
import { FRONTAGE } from './materials.js';
import { medianIsland, tideAlignment, trackBedWidth, carriagewayEdges, stationTree } from './Median.js';
import { STREET } from './landmarks/Podium.js';

const { lintel, cornice, precast, patina, slate, silver } = FRONTAGE;

const rect = (l, r, a, b) => [at(l, a), at(r, a), at(r, b), at(l, b)];
// Keep the rail heads continuous through both Freemason ladders.
const crossingEnd = 281.15;

function boardingIsland(mass) {
  // Longitudinal courses climb the same two ramps as the walking surface.
  // A concrete nosing separates the warning strip from the track bed.
  const strip = (l, r, tone) => mass.loft(rect(l, r, first, last),
    rect(l, r, first + run, last - run), 0, rise, tone, { cap: true });
  strip(-1.54, 1.54, FRONTAGE.roofs[2]);
  for (const [l, r] of [[-half, -1.54], [1.54, half]]) {
    strip(l, l + 0.055, cornice);
    strip(l + 0.055, r - 0.055, FRONTAGE.theatreBlock);
    strip(r - 0.055, r, cornice);
  }
}

const trackEdge = (side, z) => stationAxis(side, z) - side * trackBedWidth / 2;

// The two brick track strips narrow beyond the ramp. Fill between
// their inside edges through the junction, up to the far walk.
function crossingBed(bed) {
  const stops = [last, ...tideAlignment.map(p => p[1]).filter(z => z > last && z < crossingEnd), crossingEnd];
  const line = side => stops.map(z => [trackEdge(side, z) + side * 0.02, z]);
  bed.shape([...line(-1), ...line(1).reverse()]);
}

// Carry the crossing's herringbone into the two framed aprons. Stop
// beyond the paired drains at one end and between the zebras at the other.
export function stationAprons(tables, mass) {
  for (const [near, far] of [[197.84, first - 1.38], [269.45, 276.72]]) {
    const outer = 0.238, inner = outer + 0.078;
    brickFrame(mass, trackEdge, near, far, outer);
    // The inner stone fillet mitres into the headers. Sample the
    // track taper again at each inset, including the bevel cuts.
    const rim = d => {
      const corner = (s, z) => [trackEdge(s, z) - s * d, z];
      return [corner(-1, near + d), corner(1, near + d), corner(1, far - d), corner(-1, far - d)];
    };
    tables.shape(rim(outer));
    const [a, b, c, d] = [outer, outer + 0.006, inner - 0.006, inner].map(rim);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      mass.loft([a[i], a[j], d[j], d[i]], [b[i], b[j], c[j], c[i]], 0, 0.008, precast, { cap: true });
    }
  }
}

function brickFrame(mass, edge, near, far, depth) {
  // Follow the taper with two long soldier courses, then fit the
  // headers between them. Keep each brick square to its own run.
  const course = (length, at) => {
    const count = Math.round(length / 0.123);
    for (let k = 0; k < count; k++) {
      const brick = gap => {
        const a = (k + gap) / count, b = (k + 1 - gap) / count;
        return [at(a, 0), at(b, 0), at(b, depth), at(a, depth)];
      };
      const tone = FRONTAGE.masonry[k % 5 === 2 || k % 7 === 1 ? 2 : 0];
      mass.loft(brick(0.014), brick(0.051), 0, 0.009, tone, { cap: true });
    }
  };
  for (const side of [-1, 1]) {
    course(far - near, (t, d) => {
      const z = (side > 0 ? near : far) + side * t * (far - near);
      return [edge(side, z) - side * d, z];
    });
    const end = side > 0 ? near : far;
    course(edge(1, end) - edge(-1, end) - 2 * depth, (t, d) => {
      const z = end + side * d;
      const a = edge(-side, z) + side * depth, b = edge(side, z) - side * depth;
      return [a + (b - a) * t, z];
    });
  }
}

// The east curb sweeps farther along the cross street than the
// avenue. Keep the landing, asphalt and gutter on the same ellipse.
const lanternBend = { x: -73.43, z: 265.37, across: 4.88, along: 3.74 };

// Keep the track crossing on brick. End each approach with a flush
// sill, cutting the east flags to the radius of the lantern corner.
function stationLandings({ landings, brambleton }) {
  const [crossing] = plan.paths.find(p => p.id === 1454030440).pts;
  const z = crossing[1];
  const { x, z: tangent, across, along } = lanternBend;
  const edge = d => x + across * (1 - Math.sqrt(1 - ((z + d - tangent) / along) ** 2));
  const start = -70.12, length = start - edge(0);
  // The short return fills the space between the through walk and
  // the last straight curb stone, just before the radius starts.
  landings.push({ width: 2.86, length: z - 1.57 - 263.36,
    at: (t, d) => [start - 1.43 + d, 263.36 + t] });
  landings.push({ width: 3.14, length, at: (t, d) => [start + (edge(d) - start) * t / length, z + d] });
  brambleton.plates.push([-71.47, z, -Math.PI / 2], [-93.54, z, Math.PI / 2]);
  // Face the flush sills out from the two ramp toes. The first
  // meets the brick frame, the other stops at the first stripe.
  landings.push({ width: 2 * half, length: 1.38, files: 4,
    at: (t, d) => at(-d, first - t) });
  landings.push({ width: 2 * half, length: z - 1.55 - last, files: 4,
    at: (t, d) => at(d, last + t) });
}

function shelter(mass, shadows, { screens, colliders, overhead }, at, start, end, rise, turn, outside) {
  const rect = (l, r, a, b) => [at(l, a), at(r, a), at(r, b), at(l, b)];
  const box = (l, r, a, b, base, top, tone) =>
    mass.block(rect(l, r, a, b), { base: base + rise, top: top + rise, tone, soffit: true, edges: false });
  const [cx, cz] = at(0, (start + end) / 2);
  shadows.pad(cx, STREET + rise, cz, 2.84, end - start, turn, 0.61, 0.3);
  for (const s of [-1, 1]) {
    const x = 1.36 * s;
    for (let j = 0; j <= 4; j++) {
      const z = start + j * (end - start) / 4;
      const [px, pz] = at(x, z);
      // The centre island has a jointed shoe built with its column jacket.
      if (outside) box(x - 0.22, x + 0.22, z - 0.22, z + 0.22, 0, 0.16, cornice);
      for (const [d, base, top, tone] of [
        [0.186, 0.16, 0.32, lintel], [0.143, 0.32, 3.09, lintel],
        [0.18, 3.09, 3.18, precast], [0.228, 3.18, 3.34, lintel],
      ]) box(x - d, x + d, z - d, z + d, base, top, tone);
      shadows.pad(px, STREET + rise, pz, 0.43, 0.43, turn, 0.43);
      colliders.push({ name: 'post', minX: px - 0.224, maxX: px + 0.224, minZ: pz - 0.22, maxZ: pz + 0.22 });
      if (s === 1) box(-1.38, 1.38, z - 0.094, z + 0.094, 3.24, 3.45, precast);
    }
    box(x - 0.155, x + 0.155, start - 0.36, end + 0.36, 3.32, 3.58, lintel);
    // Side platforms have a clear boarding edge and glass only at the back.
    if (outside && s !== outside) continue;
    // Stagger the windbreaks. Each occupies one bay between posts,
    // leaving both ends open and an uninterrupted route down the middle.
    const pitch = (end - start) / 4;
    const a = start + (s < 0 ? 1 : 2) * pitch, b = a + pitch;
    if (outside) {
      screens.block(rect(x - 0.017, x + 0.017, a, b), { base: rise + 0.31, top: rise + 3.11, tone: silver, edges: false });
      for (const y of [0.27, 1.07, 2.49, 3.08]) box(x - 0.065, x + 0.065, a, b, y, y + 0.09, lintel);
      for (let j = 1; j < 4; j++) {
        const z = a + j * pitch / 4;
        box(x - 0.057, x + 0.057, z - 0.043, z + 0.043, 0.27, 3.16, lintel);
      }
      colliders.push(...strips(rect(x - 0.07, x + 0.07, a, b), { step: 0.3, name: 'screen' }));
    } else {
      stationWindbreak(mass, screens, at, x, a, pitch, rise);
      colliders.push({ name: 'screen', minX: at(x, a)[0] - 0.07, maxX: at(x, b)[0] + 0.07, minZ: a, maxZ: b });
    }
  }
  // The gable ends project beyond both rows of columns. The seams
  // climb the two pitches from the eaves to the capped ridge.
  box(-1.81, 1.81, start - 0.55, end + 0.55, 3.53, 3.69, cornice);
  box(-1.93, 1.93, start - 0.63, end + 0.63, 3.69, 3.81, lintel);
  const gable = (w, a, b, y, tone) => mass.loft(rect(-w, w, a, b), rect(-0.06, 0.06, a, b),
    rise + 3.81, rise + y, tone, { cap: true });
  gable(1.83, start - 0.47, end + 0.47, 4.79, lintel);
  // The centre island has folded metalwork over its projecting gutters.
  if (!outside) {
    overhead.add(stationRoof(mass, at, start, end, rise));
    return;
  }
  for (const s of [-1, 1]) {
    const slope = (a, b, h, tone) => {
      const section = x => rect(s * x - 0.074, s * x + 0.074, a, b);
      mass.loft(section(1.84), section(0.02), rise + h, rise + h + 1.01, tone, { cap: true, soffit: true });
    };
    slope(start - 0.57, end + 0.57, 3.83, patina);
    for (let j = 0; j <= 32; j++) {
      const z = start - 0.56 + j * (end - start + 1.12) / 32;
      slope(z - 0.022, z + 0.022, 3.88, j % 32 ? slate : silver);
    }
  }
  box(-0.12, 0.12, start - 0.64, end + 0.64, 4.82, 4.97, patina);
}

// The mapped parking aisle makes two right angles in the last eight
// metres. A full-width ribbon there crosses the north wall of 401.
// Sweep the single exit between the parking bays and the loading door,
// with a flush crossing of the station walk.
export function assemblyCourt({ pts, width }, { brick, walks, stalls, downtown, borders }, kerbs, roadway, mass) {
  const half = width / 2;
  const turn = (a, b, c) => Array.from({ length: 10 }, (_, i) => {
    const t = i / 9;
    return a.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[j] + t * t * c[j]);
  });
  const [x, z] = pts[3];
  // Follow the back of all seven stalls, then take the curb around
  // the end of the row into the drive. The two tangencies leave the
  // whole long side of the parking bank open to the aisle.
  const north = [];
  for (let i = 0; i <= 7; i++) {
    const u = -120.8 + 2.81 * i;
    north.push([u, 196.12]);
    stalls.ribbon([[u, 196.12], [u, 200.43]], 0.105, false);
  }
  for (let i = 1; i <= 12; i++) {
    const a = i * Math.PI / 24;
    north.push([-101.13 + 2.75 * Math.sin(a), 198.87 - 2.75 * Math.cos(a)]);
  }
  const nose = [...turn([-98.38, 200.18], [-98.38, 201.54], [-97.02, 201.54]),
    ...turn([-97.02, 201.54], [-95.96, 201.54], [-95.12, 200.58]).slice(1)];
  north.push(...nose);
  // Keep the return of the service aisle outside the entire 1.46 m
  // walkway, including the inner edge of its 0.31 m curb.
  const bankX = -109.71;
  const south = [...turn([bankX, 205.45], [-103, 205.45], [-99.17, 206.04]),
    ...turn([-99.17, 206.04], [-96.53, 206.45], [-95.12, 207.02]).slice(1)];
  // The lane draws after the parking paint. Start the asphalt at
  // the stripe ends and let the lot surface run up to the curved curb.
  roadway.shape([[x, z - half], [-128.4, 199.28], [-121.5, 200.5], [-101.03, 200.5],
    ...nose, ...south.slice().reverse(), [x, z + half]]);
  brick.shape([[-121.8, 194.28], ...north, [-95, 194.28]]);

  // Drop both returns before the north-south walk. Trace the gutter
  // on the road side of the same stones, including the flush ends.
  for (const [edge, side] of [[north, -1], [south, 1]]) {
    const stones = edge.map(([u, v], i) => {
      const [a, b] = edge[Math.max(0, i - 1)], [c, e] = edge[Math.min(i + 1, edge.length - 1)];
      const scale = side / Math.hypot(c - a, e - b);
      return d => [u - (e - b) * d * scale, v + (c - a) * d * scale];
    });
    const raised = stones.slice(0, -4), low = stones.slice(-5);
    sidewalkCurb(mass, raised, 0.3);
    if (side < 0) {
      raised.reverse();
      low.reverse();
    }
    stationGutter(raised, mass);
    stationReturn(mass, low.map(at => at(0)), low.map(at => at(0.23)), -1);
    kerbs.ribbon(edge, 0.49, false);
  }
  // Fan the flush crossing from the last stones to the through walk.
  // Both triangular wings stop on the same curves as the asphalt.
  walks.shape([[-95.16, 194.28], [-93.62, 194.28], [-93.57, 212], [-95.08, 212],
    [-95.08, 208.76], [-97.1, 207.32], ...south.slice(-5),
    ...north.slice(-5).reverse(), [-95.15, 199.1]]);
  panels(downtown, [[-94.39, 194.28], [-94.26, 207.55]], 1.54);
  // Wrap the apron behind the stepped warehouse. The two parking
  // aisles stay connected through the open service court.
  brick.shape([[-117.96, 204.95], ...south, [-95.12, 209.3], [-107.3, 209.3],
    [-107.4, 226], [-117.5, 226.1], [-117.48, 233.77], [-140, 233.74], [-140, 227.46],
    [-130.13, 227.42], [-130.18, 219], [-121.37, 210]]);
  // Turn before the second setback. Do not round across the
  // right angle of the building or the strip beside the back doors.
  const inner = turn([-124.9, 222.28], [-116.1, 217.96], [-116.1, 214.6]);
  const outer = turn([bankX, 216.1], [bankX, 223.78], [-119.87, 223.78]);
  const exit = turn([-119.87, 224], [-119.87, 229.6], [-127, 229.6]);
  roadway.shape([[-130.61, 223.63], ...inner, [-116.1, 205.23], [bankX, 205.23],
    ...outer, ...exit, [-130.61, 229.6]]);
  // Sweep the granite round both bends, dropping the ends at the
  // service crossing. Leave the full width of the walk at the doors.
  for (const edge of [[[bankX, 209.31], ...outer], [...exit.slice(3), [-129.6, 229.6]]]) {
    kerbs.ribbon(edge, 0.56, false);
    banks(mass, borders, edge, 0, [1]);
  }
  const courtWalk = [[-95.03, 208.03], [-108.61, 208.03], [-108.61, 224.79],
    [-118.92, 224.79], [-118.92, 232.32], [-138.1, 232.32]];
  walks.ribbon(courtWalk, 1.46);
  panels(downtown, courtWalk, 1.46);
  // Keep the west turn at Freemason clear of both marked crossings.
  const returnEdge = [[-112.34, 270.63], [-98.13, 269.9]];
  kerbs.ribbon(returnEdge, 0.49, false);
  sidewalkCurb(mass, returnEdge.map(([x, z]) => d => [x, z - d]), 0.31);
  brick.shape([[-96.8, 262], [-92.81, 262], [-92.75, 269.86], [-97.42, 270.15]]);
  walks.shape([[-95.06, 260.54], [-93.23, 260.54], [-93.17, 267.71],
    [-93.66, 268.83], [-94.79, 269.42], [-97.43, 269.64], [-97.43, 266.71], [-95.06, 266.71]]);
}

// The two banks of the drive are tangent to the avenue gutter.
// Sample the same arc for asphalt, flush crossing and border stones.
function driveTurn({ pts, width }, side) {
  const radius = 2.42, x = (side < 0 ? -93.74 : -93.54) - radius;
  const z = pts.at(-1)[1] + side * (width / 2 + radius);
  return Array.from({ length: 11 }, (_, i) => {
    const a = i * Math.PI / 20;
    return d => [x + (radius - d) * Math.sin(a), z - side * (radius - d) * Math.cos(a)];
  });
}

// Keep brick across the display windows. Drop the curb on the door
// axis and splay the flags from the skewed shop wall to the granite.
function shopApron(bank, { landings, borders }, mass, drains, front, centre, width, inlets, lowerStart) {
  const reverse = bank.slice().reverse();
  const sill = d => curbAt(reverse, front.point(centre + d)[1]);
  const north = sill(-width / 2), south = sill(width / 2);
  const raised = (stations, lower) => {
    stationGutter(stations, mass, drains, inlets);
    sidewalkCurb(mass, stations, 0.29, lower);
    borders.push({ stations, width: 0.29 });
  };
  raised([...bank.filter(at => at(0)[1] < north(0)[1]), north], lowerStart);
  raised([south, ...bank.filter(at => at(0)[1] > south(0)[1])], true);
  const ramp = [north, sill(0), south];
  stationReturn(mass, ramp.map(at => at(0)), ramp.map(at => at(0.23)), -1);
  const length = sill(0)(0.23)[0] - front.point(centre)[0];
  landings.push({ width, length, at(t, d) {
    const [x, z] = sill(d)(0.23), [u, v] = front.point(centre + d);
    return [x + (u - x) * t / length, z + (v - z) * t / length];
  } });
}

function warehouseCourt({ pts, width }, turns, { brick, walks, borders, landings, downtown }, kerbs, roadway, mass) {
  const [[x, z], [u, v], [end, outlet]] = pts;
  const half = width / 2;
  const bank = side => {
    const edge = side * half;
    const start = side < 0 ? [x, z + edge] : websterReturn(pts[0]);
    const line = [start];
    const ease = (a, b, y, h) => {
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        line.push([a + t * (b - a), y + (h - y) * t * t * (3 - 2 * t) + edge]);
      }
    };
    if (side < 0) line.push([u, v + edge]);
    ease(side < 0 ? u : x, -113.4, side < 0 ? v : start[1] - edge, 175.64);
    line.push([-107.5, 175.64 + edge]);
    const curbStart = side < 0 ? line.length - 1 : 0;
    ease(-107.5, -98.45, 175.64, outlet);
    const turn = side < 0 ? turns.north : turns.south;
    // The last raised unit slopes down before the through walk.
    // Keep the whole radius flush under the crossing.
    const [lip, level] = turn[0](0);
    const curb = [...line.slice(curbStart), [lip - 0.48, level]];
    const stations = curb.map(([a, b], i) => {
      const [x, z] = curb[Math.max(0, i - 1)], [u, v] = curb[Math.min(i + 1, curb.length - 1)];
      const scale = side / Math.hypot(u - x, v - z);
      return d => [a - d * (v - z) * scale, b + d * (u - x) * scale];
    });
    sidewalkCurb(mass, stations, 0.29);
    borders.push({ stations, width: 0.29 });
    stationGutter(side < 0 ? stations.slice().reverse() : stations, mass);
    const flush = [stations.at(-1), ...turn];
    stationReturn(mass, flush.map(at => at(0)), flush.map(at => at(0.23)), -side);
    line.push(...turn.map(at => at(0)));
    kerbs.ribbon(line, 0.59, false);
    return line;
  };
  const north = bank(-1), south = bank(1);
  roadway.shape([...north, [end, north.at(-1)[1]], [end, south.at(-1)[1]], ...south.reverse()]);
  brick.shape([[-112.86, 164.97], [-96.62, 164.97], [-94.62, 170.17],
    [-99, 171.1], [-107.5, 173], [-113.4, 173]]);
  brick.shape([[-126.62, 176.86], [-96.62, 175.38], [-97.19, 182.43], [-126.62, 182.34]]);
  // Sawn aprons at the stair and the service doors, and a continuous
  // through-walk flared at both ends of the granite returns.
  const { ring } = building(407402130);
  const stair = edgeFrame(ring[4], ring[5]);
  landings.push({ width: stair.length - 1.54, length: 2.36,
    at: (t, d) => stair.point(stair.length / 2 + d, 2.36 - t) });
  // Widen the through walk between the tangent points of the two
  // returns. Carry its joint pattern across the full drive opening.
  const [nx, nz] = turns.north.at(-1)(0.32), [sx, sz] = turns.south.at(-1)(0.32);
  // The collision strips extend north of the office brickwork. Keep
  // the full file of paving outside them, even at the rear corner.
  const walk = [[-121.82, 180.43], [sx, 180.43]];
  const start = nz - 1.45, length = walk[1][1] - 0.78 - start, wide = 2.26;
  landings.push({ length, width: wide, at(t, d) {
    const edge = nx + (sx - nx) * Math.min(1, Math.max(0, (start + t - nz) / (sz - nz)));
    const flare = Math.min(1, t / 3.5, (length - t) / 3.5);
    return [edge - (0.5 - d / wide) * (1.56 + (wide - 1.56) * flare), start + t];
  } });
  walks.ribbon(walk, 1.56, false);
  panels(downtown, walk, 1.56);
}

function channelStones(curb) {
  const paving = [];
  for (let i = 1; i < curb.length; i++) {
    const [a, start] = curb[i - 1], [b, end] = curb[i];
    const count = Math.ceil((end - start) / 2.4);
    const bank = t => d => [a + (b - a) * t - d, start + (end - start) * t];
    for (let j = 0; j < count; j++) paving.push(bank(j / count));
    if (i === curb.length - 1) paving.push(bank(1));
  }
  return paving;
}

// Continue the channel around the loading drive between the two
// theatres. Match the radii of the dropped granite at the Green and
// leave a flush, skewed concrete apron between the two tangent points.
function theatreStreet(roadway, mass, start) {
  const curb = [[-91.26, 352.83], [-91.16, 353.4], [-91.02, 355],
    [-90.96, 357.8], [-90.86, 381.47]];
  const bend = ([x, z], radius, side) => Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return d => [x - radius + (radius - d) * Math.cos(a), z + side * (radius - d) * Math.sin(a)];
  });
  const north = bend(start, 0.71, 1);
  const south = bend(curb[0], 0.79, -1).reverse();
  stationGutter(north, mass);
  stationGutter([...south.slice(0, -1), ...channelStones(curb)], mass);

  // Close the lane against the actual rail bed through the change
  // of bearing. Keep the channel clear of the painted edge line.
  const edge = [...north.map(at => at(0)), ...south.slice(0, -1).map(at => at(0)), ...curb];
  const rail = z => [stationAxis(-1, z) - trackBedWidth / 2, z];
  roadway.shape([...edge, rail(curb.at(-1)[1]), rail(start[1])]);

  // Cut the end pours against the outside of the channel. The two
  // radii differ, so interpolate each edge of the apron separately.
  const lip = at => at(-0.16);
  const first = north.slice(3).map(lip), last = south.slice(0, -3).map(lip);
  const inner = edgeFrame(first.at(-1), last[0]);
  const outer = edgeFrame(first[0], last.at(-1));
  const joint = (edge, i, gap) => edge.point(edge.length * i / 5 + gap);
  for (let i = 0; i < 5; i++) {
    const from = i ? [joint(inner, i, 0.008), joint(outer, i, 0.008)] : first.slice().reverse();
    const to = i < 4 ? [joint(outer, i + 1, -0.008), joint(inner, i + 1, -0.008)] : last.slice().reverse();
    mass.block([...from, ...to], { top: 0.012, tone: cornice, edges: false });
  }
}

// Turn the two flush crossing sills around the Walker corner. Start
// on the Freemason gutter and end at the existing granite on the
// avenue. Only the shallow channel continues through the ramps.
function campusStreet(roads, { walks, crossingBed, white, landings }, roadway, mass, drains) {
  const { pts, width } = roads.find(r => r.id === 1585467993);
  const [x, z] = pts[2], lip = z + width / 2;
  // Cut a quarter ellipse between the two mapped tangencies. Offset
  // along its normal to hold the stone width around the whole turn.
  const rx = -93.91 - x, rz = 281 - lip;
  const turn = Array.from({ length: 17 }, (_, i) => {
    const angle = i * Math.PI / 32, s = Math.sin(angle), c = Math.cos(angle);
    const normal = Math.hypot(rz * s, rx * c);
    return d => [x + (rx - d * rz / normal) * s, 281 - (rz - d * rx / normal) * c];
  });
  const fan = [...turn, d => [-93.86 - d, 281.89], d => [-93.71 - d, 282.74],
    d => [-93.42 - d, 283.46], d => [-93.06 - d, 284.12]];
  const edge = fan.map(at => at(0));
  stationReturn(mass, edge, fan.map(at => at(0.23)), -1);
  walks.shape([...edge, [-95.17, 284.12], [-96.44, 280.85], [x, 280.2]]);
  crossingBed.shape([[x, 275.8], ...edge, [-92.74, 285.18], [-91.94, 285.18], [-91.94, 275.8]]);

  // Join the end of the scored walk to the corner on a skew. Keep
  // the flags inside the channel as the bank pulls out into the road.
  const path = plan.paths.find(p => p.id === 625191261);
  const [u, v] = path.pts.at(-2);
  const length = v - 279.97, descending = fan.slice().reverse();
  landings.push({ width: path.width, length, at(t, d) {
    const wall = u - path.width / 2 - 0.96 * t / length;
    const [gutter] = curbAt(descending, v - t)(0.34);
    return [wall + (gutter - wall) * (0.5 - d / path.width), v - t];
  } });

  // Continue the two shutter thresholds into the brick verge. The
  // outside cuts follow the through walk, leaving its flags intact.
  const { ring } = building(408722005);
  const wall = edgeFrame(ring[2], ring[3]), pitch = wall.length / 5;
  const [wx, wz] = path.pts.at(-3);
  const edgeX = z => u + (wx - u) * (z - v) / (wz - v) - path.width / 2;
  for (const bay of [3, 4]) {
    const width = pitch - 2 * 0.53, centre = (bay + 0.5) * pitch;
    const [a, b] = wall.point(centre, -.44);
    const length = edgeX(b) - a;
    const at = (t, d) => {
      const [px, pz] = wall.point(centre - d, -.44);
      return [px + (edgeX(pz) - px) * t / length, pz];
    };
    walks.shape([at(0, -width / 2), at(0, width / 2), at(length, width / 2), at(length, -width / 2)]);
    landings.push({ at, length, width, files: 3 });
  }

  // The tracks converge past Walker. The extra width accommodates
  // a short parking lane between the two Roper entrance aprons.
  const curb = [edge.at(-1), [-92.52, 285.68], [-92.36, 287.51],
    [-92.32, 315.9], [-92.01, 333.44], [-91.88, 342.94]];
  const paving = channelStones(curb);
  // Keep the inlet frames clear of the parking lane's end stripes.
  stationGutter(paving, mass, drains, [297, 315, 337]);
  const track = [342.94, 330, 315, 284.12].map(z => [stationAxis(-1, z) - trackBedWidth / 2, z]);
  roadway.shape([...curb, ...track]);
  stationSpaces(paving.reverse(), white, 316.2, 3, 1.9);
  theatreStreet(roadway, mass, curb.at(-1));
}

// Both runs are ordered south to north. Project the markings out
// from the gutter, clear of the rail bed on the other side.
function stationSpaces(bay, white, start, count, offset) {
  for (let i = 0; i <= count; i++) {
    const z = start + i * 6.4;
    const [x] = curbAt(bay, z)(0), end = x + offset;
    white.ribbon([[x + Math.sign(offset) * 0.26, z], [end, z]], 0.09, false);
    white.ribbon([[end, z - (i ? 0.48 : 0)], [end, z + (i < count ? 0.48 : 0)]], 0.09, false);
  }
}

// Across the tracks from Scope, the walk curls around the parking
// court before narrowing to the old factory frontage. Match the two
// crossing centres and clear the signal base on the inside of the bend.
function plazaCorner(right, { downtown, brick, grass, borders, landings }, kerbs, mass, shrubs, shadows, drains) {
  const walk = plan.paths.find(p => p.id === 1492972453);
  const bend = walk.pts.slice();
  bend[0] = [-118.9, 112.35];
  bend[1] = [-112.59, 112.41];
  bend[2] = [-109.91, 112.47];
  bend[bend.length - 2] = [-101.71, 121.5];
  panels(downtown, bend, walk.width);
  // Pass on the street side of the mature tree at the narrow end.
  panels(downtown, [bend.at(-1), [-98.28, 134.2], [-96.81, 140.15], [-95.91, 146.91]], 1.7);

  // The lane flares out beyond the rail landing. Use its
  // sampled stone line to close the wedge right up to the shop walk.
  const bank = right.filter(at => at(0)[1] > 128.1 && at(0)[1] < 146);
  kerbs.ribbon(bank.map(at => at(0.14)), 0.73, false);
  sidewalkCurb(mass, bank, 0.29, true, false);
  stationGutter(bank, mass, drains, [138]);
  borders.push({ stations: bank, width: 0.29 });
  brick.shape([[-97.71, 124.42], ...bank.map(at => at(0)), [-97.08, 145.64],
    [-101.78, 143.9], [-101.77, 126.69], [-102.3, 125.24]]);
  const landing = edgeFrame([-99.28, 126.31], [-97.46, 126.21]);
  landings.push({ length: landing.length, at: landing.point, width: 3.2 });

  // Round the two noses of the parking verge. The west edge stays
  // parallel to the stalls while the walk side fans out with the road.
  // Take the curb width inwards, leaving the crossing and shop walk flat.
  const rim = [];
  const turn = (x, z, radius, start, end) => {
    for (let i = 0; i <= 5; i++) {
      const angle = start + (end - start) * i / 5;
      rim.push(d => [x + (radius - d) * Math.cos(angle), z + (radius - d) * Math.sin(angle)]);
    }
  };
  const flare = Math.atan2(1.82, 12.4);
  turn(-101.25, 129.18, 0.48, Math.PI, 2 * Math.PI - flare);
  turn(-99.43, 141.58, 0.48, -flare, Math.PI / 2);
  turn(-101.25, 141.58, 0.48, Math.PI / 2, Math.PI);
  grass.shape(rim.map(at => at(0.08)));
  rim.push(rim[0]);
  kerbs.ribbon(rim.map(at => at(0.075)), 0.21, false);
  sidewalkCurb(mass, rim, 0.15, false, false);

  // A clipped hedge fills the taper without extending into the walk.
  // Overlap the crowns along the run and split it at the wider end.
  for (let i = 0; i <= 16; i++) {
    const z = 129.35 + i * 0.75;
    const span = 0.64 + (z - 129.18) * Math.tan(flare);
    const count = span < 1.24 ? 1 : 2;
    const width = span / count;
    for (let j = 0; j < count; j++) {
      const x = -101.57 + (j + 0.5) * width;
      const h = 0.49 + 0.045 * Math.cos(2.28 * i + j);
      const crown = new IcosahedronGeometry(1, 1).scale(width * 0.54, h, 0.57);
      shrubs.add(crown, x, STREET + h * 0.7, z);
      shadows.disc(x, STREET, z, width * 0.47, 0.61, 0.58);
    }
  }
}

// Mitre each stone between the actual inner and outer chords.
// A slender reveal stays visible even where the curb is at grade.
function stationReturn(mass, outer, inner, side) {
  // Continue the stone gutter around the dropped kerb. Reverse the
  // shop bank to keep its street face on the same side as the run.
  const run = outer.map(([x, z], i) => d => [x + (inner[i][0] - x) * d / 0.23,
    z + (inner[i][1] - z) * d / 0.23]);
  stationGutter(side > 0 ? run.reverse() : run, mass);
  for (let i = 1; i < outer.length; i++) {
    const section = (gap, bevel) => {
      const point = (t, d) => outer[i - 1].map((v, k) => {
        const a = v + (outer[i][k] - v) * t;
        const b = inner[i - 1][k] + (inner[i][k] - inner[i - 1][k]) * t;
        return a + (b - a) * d;
      });
      const ring = [point(gap, bevel), point(1 - gap, bevel),
        point(1 - gap, 1 - bevel), point(gap, 1 - bevel)];
      return side > 0 ? ring.reverse() : ring;
    };
    const bed = section(0, 0);
    mass.loft(bed, bed, 0, 0.008, FRONTAGE.roofs[1], { cap: true });
    mass.loft(section(0.007, 0), section(0.022, 0.05), 0.008, 0.018,
      i % 3 ? cornice : FRONTAGE.paint[5], { cap: true });
  }
}

function curbAt(run, z) {
  const i = run.findIndex(at => at(0)[1] <= z);
  const a = run[i - 1], b = run[i];
  const t = (z - a(0)[1]) / (b(0)[1] - a(0)[1]);
  return d => {
    const [x, y] = a(d), [u, v] = b(d);
    return [x + (u - x) * t, y + (v - y) * t];
  };
}

// The last two tree beds frame a short pull-in by the tower. Ease
// the gutter off the through lane, then back onto the same tangent.
// Sample the curb and the asphalt together, keeping the stone normal
// to the curve even where the ends turn most sharply.
function stationPullIn(run, roadway, white) {
  const south = 181.8, north = 171.04;
  const { point, length } = edgeFrame(curbAt(run, south)(0), curbAt(run, north)(0));
  // Two tangent circular returns at either end of a full-width bay.
  // Offset the stone along the radius so the back of the curb cannot
  // fold over itself at the tight inside corner.
  const straight = 6.4, taper = (length - straight) / 2, depth = 2.12;
  const angle = 2 * Math.atan2(depth, taper);
  const radius = taper / (2 * Math.sin(angle));
  const bank = [];
  for (const side of [1, -1]) {
    if (side < 0) {
      for (let i = 1; i < 4; i++) bank.push(d => point(taper + straight * i / 4, -depth - d));
    }
    for (let i = 0; i <= 12; i++) {
      const step = side > 0 ? i : 12 - i;
      const theta = angle * Math.min(step, 12 - step) / 6;
      const sin = Math.sin(theta), cos = Math.cos(theta);
      const along = radius * sin, across = radius * (1 - cos);
      const t = step <= 6 ? along : taper - along;
      const offset = step <= 6 ? across : depth - across;
      bank.push(d => point((side > 0 ? t : length - t) - side * d * sin, -offset - d * cos));
    }
    const end = side > 0 ? taper : length - taper;
    white.ribbon([point(end, -depth + 0.26), point(end, -0.1), point(end + side * 0.48, -0.1)], 0.09, false);
  }
  roadway.shape([point(0, 0.42), ...bank.map(at => at(0)), point(length, 0.42)]);
  return [...run.filter(at => at(0)[1] > south), ...bank, ...run.filter(at => at(0)[1] < north)];
}

// Carry the two clear shop axes between tree beds out to the lane.
// Split the existing asphalt edge at the ramp shoulders so the gutter,
// lowered sill and brick header meet without a raised strip across them.
function stationShopCurb(run, entries, walkAt, avenues, mass, drains) {
  const inlets = [156, 178.8, 209, 223.7, 249.3, 261];
  const raised = stations => {
    stationGutter(stations, mass, drains, inlets);
    sidewalkCurb(mass, stations, 0.29);
    avenues.borders.push({ stations, width: 0.29 });
  };
  // The bank and the door grid both run south to north.
  let remaining = run;
  for (const { at: [, z], width, curbAccess } of entries) {
    if (!curbAccess) continue;
    const half = width / 2, south = curbAt(run, z + half), north = curbAt(run, z - half);
    raised([...remaining.filter(at => at(0)[1] > z + half), south]);
    remaining = [north, ...remaining.filter(at => at(0)[1] < z - half)];
    const sill = [south, curbAt(run, z), north];
    stationReturn(mass, sill.map(at => at(0)), sill.map(at => at(0.23)), -1);
    const [x0, z0] = south(0.23), [x1, z1] = north(0.23);
    const length = walkAt(z) - 1.2 - (x0 + x1) / 2;
    const at = (t, d) => {
      const u = (d + half) / width, f = t / length;
      const x = x0 + u * (x1 - x0), y = z0 + u * (z1 - z0);
      return [x + (walkAt(z - d) - 1.2 - x) * f, y + (z - d - y) * f];
    };
    avenues.landings.push({ width, length, at });
    avenues.walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
  }
  raised(remaining);
}

// Use the same normals as the asphalt and edge paint. Interrupt the
// raised granite at the alleys and before the flush crossing landings.
function shopWalks(roads, avenues, kerbs, roadway, mass, shrubs, shadows, drains) {
  const drive = roads.find(r => r.id === warehouseDrive);
  const turns = { north: driveTurn(drive, -1), south: driveTurn(drive, 1) };
  const { brick, walks, white, downtown, borders } = avenues;
  const verge = [];
  const [crossing, bend, start, corner] = plan.paths.find(p => p.id === 407973514).pts;
  const walkAt = z => start[0] + (bend[0] - start[0]) * Math.max(0, z - start[1]) / (bend[1] - start[1]);
  // The station and Bank Street wing share a relation ID.
  const station = plan.buildings.find(b => b.id === 6108879 && b.box.minX < 0);
  const entries = stationEntries(station.ring);
  for (const [id, runs] of [
    [794634701, [[146, 168], [179, 200], [209, 263]]],
    [1585467994, [[128, 263]]],
  ]) {
    const { right } = carriagewayEdges(roads.find(r => r.id === id));
    // Continue the west walk across the drive opposite the ramp.
    // Use the same bank samples as the raised runs at either end so
    // the dropped granite and gutter pick up their exact end cuts.
    if (id === 794634701) {
      const a = right.findIndex(p => p(0)[1] >= 200) - 1;
      const b = right.findIndex(p => p(0)[1] >= 209);
      const mouth = right.slice(a, b + 1);
      stationReturn(mass, mouth.map(p => p(0)), mouth.map(p => p(0.23)), -1);
      const length = 207.55 - 198.2;
      avenues.landings.push({ length, width: 1.54, files: 1,
        at: (t, d) => [-94.39 + 0.13 * t / length + d, 198.2 + t] });
    }
    if (id === 794634701) plazaCorner(right, avenues, kerbs, mass, shrubs, shadows, drains);
    if (id === 1585467994) stationSpaces(right, white, 220.5, 5, -2.02);
    for (const [start, end] of runs) {
      let run = right.filter(p => p(0)[1] >= start && p(0)[1] <= end);
      if (start === 146) {
        run.unshift(right[right.indexOf(run[0]) - 1]);
        run.push(turns.north.at(-1));
      }
      if (start === 179) run.unshift(turns.south.at(-1));
      if (id === 1585467994) run = stationPullIn(run, roadway, white);
      kerbs.ribbon(run.map(p => p(0)), 0.81, false);
      if (id === 1585467994) {
        // Follow both parking tapers with jointed stone. End the
        // raised lip before the two crossings, tapering it to grade.
        // Match the tangent of the Freemason return at the first sill.
        run.unshift(d => [lanternBend.x + d, lanternBend.z]);
        // Use the wide brick verges between the tree pits. The
        // parking bay pinches out this strip beside the shelter.
        for (const z of [192, 206, 263]) {
          const distance = p => Math.abs(p(0)[1] - z);
          const site = run.reduce((a, b) => distance(a) < distance(b) ? a : b);
          verge.push(site(.95));
        }
        stationShopCurb(run, entries, walkAt, avenues, mass, drains);
        continue;
      }
      if (start === 209) {
        // The bank widens only slightly along the old store. Fit a
        // continuous scored file between the wall and the granite,
        // mitring it onto the mapped Freemason walk at the crossing.
        // Continue the flat throat through the loading bay. Resume
        // the granite after the far jamb and put the inlet beyond it.
        const bank = run.filter(p => p(0)[1] >= 215.56);
        stationGutter(run, mass, drains, [219, 237, 257]);
        sidewalkCurb(mass, bank, 0.29);
        borders.push({ stations: bank, width: 0.29 });
        walks.shape([run[0](0), bank[0](0), bank[0](1.94), run[0](1.94)]);
        const [corner, west] = plan.paths.find(p => p.id === 400685175).pts;
        const turn = [-94, corner[1]];
        panels(downtown, [[-94.26, 207.55], [-94.11, 222], turn, west], 1.54);
        continue;
      }
      if (start === 179) {
        const { ring } = building(407402112);
        const front = edgeFrame(ring[0], ring[1]);
        brick.shape([...run.map(p => p(0.26)), [-97.41, 199.6], [-97.41, 178.6]]);
        shopApron(run, avenues, mass, drains, front, officeDoor(front.length), 1.78, [192], true);
        continue;
      }
      const { ring } = building(407402130);
      const front = edgeFrame(ring[2], ring[3]);
      brick.shape([...run.map(p => p(0)), front.point(front.length, -0.1), front.point(0, -0.1)]);
      shopApron(run, avenues, mass, drains, front, front.length / 2, 2.28, [152, 164], false);
    }
  }
  warehouseCourt(drive, turns, avenues, kerbs, roadway, mass);
  // Ease the two outside turns into Freemason, keeping the returning
  // curb flush at the pedestrian ramps. Inside the bend the rails stay straight.
  const west = { x: -92.76, z: 267.77, across: 2.03, along: 2.03 };
  for (const [side, { x, z, across, along }] of [[-1, west], [1, lanternBend]]) {
    const corner = [x - 0.45 * side, z + along + 0.44];
    const arc = inset => Array.from({ length: 17 }, (_, i) => {
      const t = i * Math.PI / 32, c = Math.cos(t), s = Math.sin(t);
      // Offset along the normal so the stone width stays constant.
      const k = inset / Math.hypot(along * c, across * s);
      return [x + side * (across * (1 - c) + k * along * c), z + (along - k * across) * s];
    });
    kerbs.shape([corner, ...arc(side < 0 ? 0.32 : 0.45)]);
    roadway.shape([corner, ...arc(0)]);
    stationReturn(mass, arc(0), arc(0.23), side);
    if (side === 1) {
      // Splay the door flags out to the diagonal edge of the fan.
      // Stop before the through walk and leave both ramps flush.
      const a = [-66.41, 265.2], b = [-68.24, 263.36];
      walks.shape([...arc(0.32), [-66.41, 268.74], a, b, [-72.91, 263.36]]);
      const door = lanternEntry(station.ring), edge = edgeFrame(a, b);
      const [u, v] = door.point(door.length / 2), [p, q] = edge.point(edge.length / 2);
      const length = Math.hypot(u - p, v - q);
      avenues.landings.push({ width: edge.length, length, at: (t, d) => {
        const fraction = 0.5 + d / edge.length;
        const [x0, z0] = edge.point(fraction * edge.length);
        const [x1, z1] = door.point(fraction * door.length);
        return [x0 + (x1 - x0) * t / length, z0 + (z1 - z0) * t / length];
      } });
    }
  }
  // The west walk narrows against the long warehouse. On the east
  // side the brick apron continues round the corner to the shop doors.
  brick.shape([[-97.5, 143], [-94, 143], [-92, 264.9], [-96, 266.8]]);
  brick.shape([[-76.3, 135], [-63.8, 135], [-63.8, 259.3], [-61, 264.5], [-40, 264], [-40, 269.5], [-74.8, 270]]);
  // Resume the scored sidewalk at the last Charlotte panel. End it
  // at the Freemason landing, leaving both zebra crossings unobstructed.
  const xAt = z => bend[0] + (crossing[0] - bend[0]) * (z - bend[1]) / (crossing[1] - bend[1]);
  panels(downtown, [[xAt(265.42), 265.42], bend, start], 2.4);
  // Bridge the brick strip to the recessed doors. Follow the slight
  // skew in the long station walk rather than using a fixed setback.
  const tower = plan.buildings.find(b => b.id === 833942976);
  for (const { at: [x, z], width } of towerEntries(tower.ring)) {
    const walk = start[0] + (corner[0] - start[0]) * (z - start[1]) / (corner[1] - start[1]);
    panels(downtown, [[walk + 1.2, z], [x, z]], width);
  }
  // Cut each bed square to the avenue, including the short build-out
  // at the crossing. The mitred brick headers stay clear of the scored
  // path and continue around the two ends without a raised edge.
  for (const tree of avenues.trees.filter(stationTree)) {
    const [x, z] = tree.at;
    // The tree batch fits its planting and ironwork to this same opening.
    const centre = x - 0.19, halfWidth = 0.53, halfLength = 1.44, skew = 0.013;
    tree.stationBed = { centre, halfWidth, halfLength, skew };
    const stations = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([u, v]) =>
      d => [centre + (halfWidth + d) * u + skew * v * (halfLength + d), z + (halfLength + d) * v]);
    avenues.grass.shape(stations.slice(0, 4).map(at => at(0)));
    borders.push({ stations, width: 0 });
  }
  for (const { at: [x, z], width, shades } of entries) {
    for (const { at: [u, v], turn, contours } of shades) {
      shadows.patch(u, STREET, v, turn, contours);
    }
    const walk = walkAt(z);
    // Cut threshold flags across the brick, square to each door.
    // Fit the far edge to the skew of the walk without covering it.
    const length = x - walk - 1.2;
    const slope = z < start[1] ? 0 : (bend[0] - start[0]) / (bend[1] - start[1]);
    avenues.landings.push({ width, length, files: width > 3 ? 3 : 2,
      at: (t, d) => [x - length + t - slope * d * (1 - t / length), z - d] });
  }
  return verge;
}

// Carry the north gutter from the last Granby flag to the return on
// Monticello. The court walk diverges slightly from the carriageway.
function marketBank({ brick, downtown, borders, crossingBed }, kerbs, roadway, mass) {
  const path = plan.paths.find(p => p.id === 613609611);
  const walk = edgeFrame(path.pts[1], [-127, 436.59]);
  const bank = edgeFrame([-127, 440.24], [-92.71, 435.05]);
  const run = Array.from({ length: 13 }, (_, i) => bank.point((bank.length - 1.73) * i / 12));
  const end = run.at(-1);
  kerbs.ribbon(run, 0.58, false);
  banks(mass, borders, run, 0, [1]);
  stationGutter(borders.at(-1).stations.slice().reverse(), mass);
  roadway.shape([run[0], end, bank.point(bank.length - 1.73, -1.3), bank.point(0, -1.3)]);
  brick.shape([run[0], end, walk.point(1.4, -1.34), walk.point(walk.length, -1.34)]);
  panels(downtown, [walk.point(1.4), walk.point(walk.length)], path.width);
  downtown.at(-1).promenade = true;
  // Trim the concrete at the toe of the opposite crossing ramp.
  const corner = bank.point(bank.length);
  crossingBed.shape([end, corner, bank.point(bank.length, -1), bank.point(bank.length - 1.73, -1)]);
  return corner;
}

// Two crossing heads share one dropped corner at the theatre walk.
// Take the first cuts parallel to Market, then turn onto the skew of
// the rail crossing. Both ends meet the existing kerbs at grade.
function placeTurn(avenues, kerbs, roadway, mass, at, ramp, crossing, walk) {
  const { walks, bars, crossingBed, landings } = avenues;
  const north = marketBank(avenues, kerbs, roadway, mass);
  const lip = at(ramp), start = at(1.51), tangent = at(0.06);
  // Stay a channel width behind the first rung across the tracks.
  const path = plan.paths.find(p => p.id === 407973510);
  const across = edgeFrame(path.pts[0], path.pts[1]);
  const sill = d => across.point(0.26, d);
  const head = sill(path.width / 2), end = [-91.02, 446.8];
  const turn = [lip, start];
  for (let i = 1; i <= 8; i++) {
    const t = i / 8, u = 1 - t;
    turn.push(start.map((v, j) => v * u * u + 2 * tangent[j] * u * t + head[j] * t * t));
  }
  turn.push(sill(0), sill(-path.width / 2), end);
  banks(mass, avenues.borders, turn, 0, [-1], false);
  const inner = avenues.borders.at(-1).stations.map(p => p(0.23));
  stationReturn(mass, turn, inner, -1);
  kerbs.ribbon(turn, 0.54, false);
  const road = [...turn, [-88.1, end[1]], [-88.24, 438], at(ramp, -2.5)];
  roadway.shape(road);
  crossingBed.shape(road);
  walks.shape([...turn, [-93.74, end[1]], [-94.3, 443.54]]);

  // The survey path has a node in the carriageway. Paint one ladder
  // between the actual gutters, then fan the flags round to the walk.
  const axis = edgeFrame(crossing.pts[0], crossing.pts.at(-1));
  const [x, z] = axis.point(0), [u, v] = axis.point(1);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const near = along(north), far = along(at(0));
  paintLadder(crossingBed, bars, axis.point, crossing.width, near, far);
  landings.push({ length: near, width: crossing.width, at: axis.point });
  // Extend the Market flags to the back of the flush stones. Use
  // the survey bearings at both ends so the last seam follows the lip.
  const heel = d => walk.point(ramp, -d), toe = d => across.point(-0.2, d);
  const length = edgeFrame(heel(0), toe(0)).length;
  landings.push({ length, width: 2.4, at(t, d) {
    const [a, b] = heel(d), [c, e] = toe(d);
    return [a + (c - a) * t / length, b + (e - b) * t / length];
  } });
  walks.shape([heel(-1.2), toe(-1.2), end, [-93.74, end[1]]]);
}

// Bring the curb back to the Monticello crossing alongside the long
// display windows. The walk and the carriageway have different skews.
// Leave room for both the scored flags and the brick behind the stones.
function placeApproach(roads, avenues, kerbs, roadway, mass) {
  const { brick, borders, downtown, white, trees } = avenues;
  const { pts, width } = roads.find(r => r.id === 20612267);
  const path = plan.paths.find(p => p.id === 613609610);
  const corner = path.pts.at(-1);
  const crossing = plan.paths.find(p => p.id === 1492977162);
  const start = pts.findIndex(([x]) => x < corner[0]);
  const road = edgeFrame(pts[start], pts[start + 1]);
  const lane = width / 2;
  const at = (t, d = 0) => road.point(t, lane + d);
  // Two tangent-ended tapers frame a short loading recess. Drop the
  // last stones before the crossing and keep the corner flush.
  const first = 9.6, last = 28.2;
  // The sidewalk and carriageway converge towards Granby. Keep the
  // loading stones parallel to the flags, leaving a full brick border.
  const depth = t => 1.6 - 0.26 * (t - first) / (last - first);
  const shoulder = (t, sign) => Array.from({ length: 9 }, (_, j) => {
    const k = j / 8;
    const x = t + sign * 5 * k;
    return at(x, depth(x) * k * k * (3 - 2 * k));
  });
  // Meet the existing curb and last full flag of the Granby approach.
  const end = [-127, 445.28], join = [-127, 448.3], ramp = crossing.width / 2 + 0.66;
  const walk = edgeFrame(corner, join);
  placeTurn(avenues, kerbs, roadway, mass, at, ramp, crossing, walk);
  const curb = [at(ramp), ...shoulder(first - 5, 1)];
  for (let j = 1; j < 12; j++) {
    const t = first + (last - first) * j / 12;
    curb.push(at(t, depth(t)));
  }
  curb.push(...shoulder(last + 5, -1).reverse(), end);
  roadway.shape([at(ramp, -0.6), ...curb, [end[0], end[1] - 0.6]]);
  kerbs.ribbon(curb, 0.58, false);
  banks(mass, borders, curb, 0, [1]);
  stationGutter(borders.at(-1).stations.slice().reverse(), mass);
  for (let i = 0; i <= 3; i++) {
    const t = first + (last - first) * i / 3;
    white.ribbon([at(t, -0.22), at(t, depth(t) - 0.25)], 0.1, false);
    white.ribbon([at(Math.max(first, t - 0.66), -0.22), at(Math.min(last, t + 0.66), -0.22)], 0.1, false);
  }
  const { ring } = building(408721994);
  brick.shape([...curb, [end[0], join[1] + 4.4], ring[2], corner]);
  panels(downtown, [walk.point(ramp), join], path.width);
  downtown.at(-1).promenade = true;

  // The generated tree falls in the porch approach. Seat its grate
  // on the wide brick shoulder between the crossing and the pull-in.
  const tree = trees.find(({ at: [x, z] }) => x > -94 && x < -91 && z > 449 && z < 455);
  if (tree) {
    tree.at = at(4.08, 1.22);
    tree.granby = { turn: Math.atan2(pts[start][1] - pts[start + 1][1], pts[start + 1][0] - pts[start][0]) };
    tree.clearance = 4.1;
  }
}

// Close the gap between the tracks from Freemason to the City Hall
// turn. The outside lane paint stops before the station crossing.
function approachTracks(bed, yellow) {
  const [, end, spacing] = tideAlignment.at(-1);
  const inset = spacing - trackBedWidth / 2 + .04;
  const cuts = [crossingEnd, ...tideAlignment.map(p => p[1]).filter(z => z > crossingEnd)];
  // Use identical cuts on both sides, including the skewed station end.
  const stop = cityHallBend(0).findIndex(([x]) => x >= -29);
  const corner = side => cityHallBend(side * inset).slice(1, stop);
  const edge = side => cuts.map(z => [trackEdge(side, z) + side * .04, z]);
  const left = [...edge(-1), ...corner(-1)], right = [...edge(1), ...corner(1)];
  for (let i = 1; i < left.length; i++) {
    bed.shape([left[i - 1], left[i], right[i], right[i - 1]]);
  }
  for (const side of [-1, 1]) {
    const out = trackBedWidth / 2 + .15;
    // The avenue already carries edge paint up to the last crossing.
    const line = [517.4, ...cuts.filter(z => z > 517.4)].map(z => [stationAxis(side, z) + side * out, z]);
    const bend = cityHallBend(side * (spacing + out));
    for (const p of bend.slice(1)) {
      if (p[1] > end + 12.5) break;
      line.push(p);
    }
    yellow.ribbon(line, .115, false);
  }
}

// Circular paving inset in the corner apron. Segment the two stone
// rings over the brick so the joints follow the radius.
function cornerPaving(walks) {
  const point = (r, a) => [-60.9 + r * Math.cos(a), 621.8 + r * Math.sin(a)];
  for (const [radius, width, count] of [[4.72, 0.21, 48], [4.18, 0.58, 36], [1.54, 0.23, 20]]) {
    const step = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const a = i * step, b = (i + 1) * step - 0.028 / radius;
      walks.shape([point(radius, a), point(radius, b), point(radius - width, b), point(radius - width, a)]);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4;
    walks.shape([point(0, a), point(0.51, a - 0.393), point(1.24, a), point(0.51, a + 0.393)]);
  }
}

// A shallow curb extension at the entrance, then a tangent return
// along the outside of the brick court. The same edge cuts the road,
// the gutter and the brick field, all the way to the diagonal ramp.
function anchorCurb() {
  const line = [[-73.46, 517.4], [-73.24, 539]];
  const taper = (x, z, shift) => {
    for (let i = 1; i <= 5; i++) {
      const t = i / 5;
      line.push([x + 0.066 * t + shift * t * t * (3 - 2 * t), z + 6.6 * t]);
    }
  };
  taper(-73.24, 539, -0.64);
  line.push([-73.69, 558.4]);
  taper(-73.69, 558.4, 0.64);
  // Hold the outside lane parallel to the verge until the through
  // walk turns. Keep the granite off the inside of the mapped bend.
  const tangent = -73.04;
  line.push([tangent, 613]);
  const radius = 14.6, sweep = Math.acos(1 - (Math.abs(tangent) - 66.94) / radius);
  const start = 632.84 - radius * Math.sin(sweep);
  for (let i = 0; i <= 10; i++) {
    const a = sweep * i / 10;
    line.push([tangent + radius * (1 - Math.cos(a)), start + radius * Math.sin(a)]);
  }
  // Cut the straight runs into pours before fitting the gutter. Inlets
  // then sit near their surveyed stations instead of halfway along a block.
  const bank = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], [u, v] = line[i];
    const count = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 3));
    for (let j = 1; j <= count; j++) bank.push([x + (u - x) * j / count, z + (v - z) * j / count]);
  }
  return bank;
}

// The door sill is slightly skewed to the street. Splay the full
// landing between it and the curbside border instead of overlapping
// the long walk with a second set of slabs under the canopy.
function anchorWalk(avenues, roadway, bend, diagonal, door) {
  const { downtown, landings } = avenues;
  const z = 551.89, half = 5.36;
  const start = downtown.length;
  panels(downtown, [[-68.73, 517.4], [-69.11, z - half]], 3.82);
  panels(downtown, [[-69.11, z + half], [-68.86, 608.5], [-69.18, 613.92]], 3.82);
  for (let i = start; i < downtown.length; i++) downtown[i].promenade = true;
  const length = 5.75;
  landings.push({ length, width: half * 2, files: 6, at(t, d) {
    return [-65.27 - t + 0.018 * d * (1 - t / length), z + d];
  } });
  // Turn the scored walk around the brick court, then split the
  // diagonal walk at the stone apron. Both files meet the door grid.
  panels(downtown, [[-69.18, 613.92], [-70.44, 620.35], [-70.3, 622.82],
    [-69.11, 625.44], [-66.24, 628.10]], 3.45);
  const axis = 7.96, width = 3.08;
  anchorTurn(avenues, roadway, bend, diagonal, width, d => door(axis + d, -half));
  panels(downtown, [door(axis, half), [10, 609.43]], width);
  landings.push({ width: 2 * half, length: axis + width / 2, files: 6, at: door });
}

// Keep the west gutter parallel to the two long track tangents.
// Divide the pan into short slabs and ease the last stones away from
// the rails as the sidewalk turns into the two crossing approaches.
function civicBank() {
  const bank = [[-89.59, 528.76]];
  for (const [x, z] of [[-88.78, 581.2], [-88.05, 631]]) {
    const [a, b] = bank.at(-1);
    const n = Math.round((z - b) / 3);
    for (let j = 1; j <= n; j++) bank.push([a + (x - a) * j / n, b + (z - b) * j / n]);
  }
  for (let j = 1; j <= 5; j++) {
    const t = j / 5;
    bank.push([-88.05 + 0.094 * t + 0.296 * t * t, 631 + 6.4 * t]);
  }
  return bank;
}

// Carry asphalt through the gap between the two one-way roads at
// the Tide bend. Follow each alignment up to the next median apron.
function railJunction(roadway, { walks, borders }, kerbs, mass) {
  const lane = id => plan.roads.find(road => road.id === id).pts;
  const north = lane(1057592544).slice().reverse(), south = lane(690929537);
  const edge = (line, x, offset) => {
    const i = line.findIndex(p => p[0] > x);
    const [l, a] = line[i - 1], [r, b] = line[i];
    return [x, a + (b - a) * (x - l) / (r - l) + offset];
  };
  const cuts = [-71, -64, -57, -49, -42, -36, -33];
  roadway.shape([...cuts.map(x => edge(north, x, 3.26)), ...cuts.map(x => edge(south, x, -3.26)).reverse()]);

  // The two ladders meet a short diagonal footway. Widen the middle
  // of its refuge and take the granite down to grade at either end.
  const { pts, width } = plan.paths.find(p => p.id === 1492977172);
  const { point, length } = edgeFrame(pts[1], pts[0]);
  const bank = side => Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    return d => point(u * length, side * (width / 2 + .34 * Math.sin(Math.PI * u) + d));
  });
  const left = bank(-1), right = bank(1);
  walks.shape([...left.map(at => at(.26)), ...right.map(at => at(.26)).reverse()]);
  for (const row of [left, right]) {
    const stones = row.slice(1, -1).map(at => d => at(.26 - d));
    kerbs.ribbon(row.map(at => at(.13)), .36, false);
    sidewalkCurb(mass, stones, .26);
    borders.push({ stations: stones, width: .26 });
  }
}

// Fit the bend between the two mapped crossings. Each pair of cuts
// spans the walk from the court to the road. The ramps share their
// back edges with the outer file of flags instead of crossing it.
function anchorTurn({ downtown, landings, bars }, roadway, bend, diagonal, walkWidth, door) {
  const { pts, width } = plan.paths.find(p => p.id === 392769160);
  const { length, point } = edgeFrame(pts[0], pts.at(-1));
  const [x, z] = bend.nose.at(-1), [u, v] = diagonal[0];
  const distance = ([a, b]) => b - z - (a - x) * (v - z) / (u - x);
  const cut = d => {
    const h = distance(point(0, d));
    return length * h / (h - distance(point(length, d)));
  };
  const half = width / 2;
  const start = Math.max(cut(-half), cut(half));
  paintLadder(roadway, bars, point, width, start, length - .46);
  const ladder = edgeFrame([-87.18, 641.03], [-65.04, 634.8]);
  paintLadder(roadway, bars, ladder.point, 3.2, 0, ladder.length);

  // Cut the last north-south panel square. Turn its joint in stages,
  // widening at the rail crossing and easing back to the entrance grid.
  const last = downtown.at(-1);
  last.endCut = 0;
  const cuts = [
    [last.at(last.length, last.half), last.at(last.length, -last.half)],
    [[-62.94, 629.46], [-65.88, 631.97]],
    [[-60.85, 630.12], [-60.67, 634.56]],
    [[-57.75, 629.38], point(0, -half)],
    [[-54.32, 628.29], point(2.57, half)],
    [door(-walkWidth / 2), door(walkWidth / 2)],
  ];
  // Positive offsets face the court on the walk, then the far side
  // of each ramp when looking out across the carriageway.
  const course = ([a, b], [c, d], span) => {
    const reach = (Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(d[0] - b[0], d[1] - b[1])) / 2;
    return { length: reach, at(t, offset) {
      const s = t / reach, k = .5 - offset / span;
      return a.map((n, j) => (n + (b[j] - n) * k) * (1 - s) + (c[j] + (d[j] - c[j]) * k) * s);
    } };
  };
  for (let i = 1; i < cuts.length; i++) {
    downtown.push({ ...course(cuts[i - 1], cuts[i], walkWidth), half: walkWidth / 2, startCut: 0, endCut: 0 });
  }
  // Carry the bowed sill through the last row of flags to the asphalt.
  const ramp = course([cuts[2][1], cuts[1][1]], [bend.nose[0], bend.start], width);
  landings.push({ width, files: 4, length: ramp.length, at(t, offset) {
    const [x, z] = ramp.at(t, offset);
    return [x, z + bend.bow(.5 - offset / width) * t / ramp.length];
  } });
  const edge = d => point(cut(d), d);
  landings.push({ width, ...course([cuts[4][1], cuts[3][1]], [edge(half), edge(-half)], width) });
}

// South of the theatre the walk passes the two anchor entrances.
// Carry the brick apron around the clipped corner and drop the curb
// before the diagonal crossing. Leave both cross-street ramps open.
function southWalks(avenues, kerbs, roadway, mass, drains, shrubs, shadows) {
  const { brick, downtown, white, borders, trees, grass, walks } = avenues;
  const { ring } = building(722606830);
  anchorGardens(avenues, mass, shrubs, shadows, ring);
  const east = anchorCurb();
  const west = civicBank();
  // Continue the inside turn to the diagonal carriageway. Split
  // the raised edge at both crossings, keeping the end fans flush.
  const nose = [[-60.54, 635.59], [-59.37, 635.39], [-58.31, 635.15], [-55.47, 634.36]];
  const start = east.at(-1);
  const bow = t => 3.2 * t * (1 - t);
  const curve = [.25, .5, .75].map(t => [
    start[0] + t * (nose[0][0] - start[0]),
    start[1] + t * (nose[0][1] - start[1]) + bow(t),
  ]);
  const portal = edgeFrame(ring[3], ring[4]);
  const door = (t, d) => portal.point(portal.length / 2 - d, t);
  // Ease the skew carriageway into a straight run parallel to the
  // entrance. Carry the same edge through the kerb and shoulder stripe.
  const diagonal = [[-48.87, 632.47], [-42.93, 630.87]];
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    diagonal.push(door(11.46 - 0.43 * (1 - t) ** 2, -22 + t * 15));
  }
  diagonal.push(door(11.46, 7), door(11.5, 13), [-3.18, 617.83]);
  const lip = [...east, ...curve, ...nose, ...diagonal];
  brick.shape([...lip, [2, 616.5],
    [-17.32, 608.2], [-34.78, 616.31], [-49.28, 619.66], [-62.91, 609.1], [-64.24, 517.4]]);
  brick.shape([...west, [-89.6, 642.3], [-110.89, 644.3], [-111.2, 588.53], [-99.6, 588.52],
    [-99.6, 532.4], [-96, 528.76]]);
  // Join the two narrow mapped carriageways under the paved track bed.
  roadway.shape([...lip, [-2, 622.5], [-48.6, 636.54], [-43.6, 647.2],
    [-82.9, 650], ...west.slice().reverse(), [-89.71, 517.4]]);
  for (const [line, side] of [[east, 1], [nose, 1], [diagonal, 1], [west, -1]]) {
    const stations = line.map(([x, z], i) => {
      const [a, b] = line[Math.max(0, i - 1)], [c, d] = line[Math.min(i + 1, line.length - 1)];
      const length = Math.hypot(c - a, d - b);
      return h => [x + side * h * (d - b) / length, z - side * h * (c - a) / length];
    });
    if (line === west) stationGutter(stations, mass);
    if (line === east || line === diagonal) {
      // Use the same winding as the inbound station gutter.
      stationGutter(stations.slice().reverse(), mass, drains, line === east ? [528, 568, 617] : []);
    }
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
    kerbs.ribbon(line, 0.52, false);
    white.ribbon(stations.map(at => at(-0.34)), 0.135, false);
  }
  railJunction(roadway, avenues, kerbs, mass);
  cornerPaving(walks);
  anchorWalk(avenues, roadway, { start, bow, nose }, diagonal, door);
  panels(downtown, [[-90.52, 528.68], [-91.56, 532.44], [-90.85, 581.2],
    [-90.12, 634.12], [-88.49, 641.39]], 2.8);
  // Put the canopy on the verge. Keep the full paved width between
  // the roots and the doors, including the turn into the brick court.
  for (const [x, z, end] of [[-71.98, 521, 539], [-71.72, 565, 605], [-96.17, 537, 581], [-96, 595, 631]]) {
    grass.ribbon([[x, z], [x + 0.35, end]], 1.76, false);
    const n = Math.round((end - z) / 9);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      trees.push({ id: -62000 - z - i, at: [x + 0.35 * t, z + t * (end - z)], size: 1 + i % 3 * 0.09 });
    }
  }
  for (const [i, at] of [[-61.3, 613.77], [-54.14, 619.41], [-43.17, 620.72], [-35.8, 618.02]].entries()) {
    grass.disc(...at, 1.35, 24);
    trees.push({ id: -62680 - i, at, size: 1.12 });
  }
  return west;
}

// The deep portico faces the outside of the Tide turn. Return the
// brick under the columns and connect the garden aisle to the doors.
function civicCourt({ brick, downtown, landings, walks, grass }, mass, shrubs, shadows) {
  brick.shape([[-101.1, 532.4], [-99, 532.4], [-99, 588], [-97, 588],
    [-97, 634], [-112, 634], [-114, 631], [-114, 586.6], [-101.1, 586.6]]);
  brick.shape([[-156, 635], [-137, 635], [-137, 630.9], [-110, 630.9], [-88, 634],
    [-88, 641.9], [-123, 648.8], [-155, 655.8]]);
  // Score the stone beneath the portico on the structural grid.
  landings.push({ width: 3.54, length: 26, at: (t, d) => [-136.91 + t, 633.19 - d] });
  landings.push({ width: 4.14, length: 21.6, at: (t, d) => [-113.62 + t, 610.75 - t * 0.022 - d] });
  shadows.pad(-123.95, STREET, 632.74, 25.88, 3.56, 0, 1.14, 0.59);
  shadows.pad(-112.27, STREET, 609.5, 2.64, 44.1, 0, 0.95, 0.56);
  shadows.pad(-100.03, STREET, 560.45, 1.49, 55.9, 0, 0.73, 0.51);
  // Follow the mapped walk into the two staggered crossing sills.
  const path = plan.paths.find(p => p.id === 1217203288);
  const [east, west] = path.pts;
  const line = x => east[1] + (x - east[0]) * (west[1] - east[1]) / (west[0] - east[0]);
  // Ease the middle panels away from the return at the lane taper.
  const forecourt = x => line(x) - Math.min(0.68, (x - west[0]) * 0.055, (east[0] - x) * 0.055);
  panels(downtown, [east, ...[-101, -146].map(x => [x, forecourt(x)]), west], path.width);
  // Continue the outer piers as flush stone bands across the brick,
  // opening a broad paved approach in the centre bay.
  for (let i = 0; i <= 3; i++) {
    const x = -136.91 + 26 * i / 3;
    walks.ribbon([[x, 634.94], [x, forecourt(x) - 1.16]], 0.38, false);
  }
  const width = 4.24, axis = -123.91, length = forecourt(axis) - 636.21;
  landings.push({ width, length, at(t, d) {
    const x = axis + d * (1 + 0.42 * t / length);
    return [x, 634.95 + (forecourt(x) - 636.21) * t / length];
  } });
  for (const [z, end, direction] of [[591.1, 607.2, -1], [613.9, 631.04, 1]]) {
    const bottom = z + 0.82;
    const bed = [[-109.62, bottom], [-108.8, z], [-99.47, z], [-98.44, bottom],
      [-98.23, end - 1.16], [-99.24, end], [-108.78, end], [-109.62, end - 0.84]];
    grass.shape(bed);
    walks.ribbon([...bed, bed[0]], 0.24, false);
    courtPlanter(mass, shrubs, shadows, bed[0][0], direction > 0 ? z : end, end - z, direction);
  }
}

// The flanking doors are square to the arcade. End each flush
// threshold at the inside edge of its own leg of the skew walk.
function arcadeLandings(landings) {
  const [{ a, b, axes }] = arcadeEnds(building(407403026).ring);
  const { point } = edgeFrame(a, b);
  const { pts, width } = plan.paths.find(p => p.id === 392769159);
  for (const [bay, leg] of [[0, 1], [6, 2]]) {
    const x = (axes[bay] + axes[bay + 1]) / 2;
    const walk = edgeFrame(pts[leg], pts[leg + 1]);
    const [u, v] = walk.point(0, -width / 2);
    const [p, q] = point(x), [r, s] = point(x, 1);
    const nz = (pts[leg][0] - pts[leg + 1][0]) / walk.length;
    const cosine = walk.nx * (r - p) + nz * (s - q);
    const depth = d => {
      const [px, pz] = point(x - d);
      return ((u - px) * walk.nx + (v - pz) * nz) / cosine;
    };
    const length = depth(0);
    landings.push({ length, width: 2.24, files: 2, at: (t, d) => point(x - d, t * depth(d) / length) });
  }
}

// The eastbound road loses a lane opposite the arcade. Carry its
// wide outer edge past the crosswalk, then feather it onto the narrow
// carriageway instead of ending the asphalt in a round cap.
function arcadeApproach(wide, link, narrow, roadway, kerbs, mass, white) {
  const avenue = edgeFrame(link.pts[0], link.pts[1]);
  const west = edgeFrame(wide.pts[0], wide.pts.at(-1));
  const east = edgeFrame(narrow.pts[0], narrow.pts[1]);
  const half = wide.width / 2;
  // Tie into the raised stone runs on either side of the dropped
  // landing. The diagonal fan from the doors spans the whole gap.
  const lip = edgeFrame([-85.01, 662.43], [-91.3, 663.41]);
  const sill = [-2.26, -1.13, 0, 1.13, 2.26].map(d => lip.point(-d));
  stationReturn(mass, sill, sill.map(([x, z]) => [x + 0.035, z + 0.227]), -1);
  for (const [f, start, end] of [[west, -0.83, west.length - 5.6], [avenue, -1.86, avenue.length]]) {
    const count = Math.ceil((end - start) / 1.65);
    const bank = Array.from({ length: count + 1 }, (_, j) =>
      d => f.point(start + (end - start) * j / count, -half - d));
    stationGutter(bank, mass);
    white.ribbon(bank.map(at => at(-0.38)), 0.135, false);
  }

  // The first chord is tangent to the existing curb. Finish flush
  // alongside the mapped sidewalk where the verge narrows.
  const run = Array.from({ length: 13 }, (_, j) => {
    const u = j / 12, taper = u * u * (3 - 2 * u);
    const width = half + (narrow.width / 2 - half) * taper;
    return d => east.point(18 * u, -width - d);
  });
  const line = run.map(at => at(0));
  roadway.shape([...line, east.point(18), east.point(0)]);
  kerbs.ribbon(line, 0.52, false);
  stationReturn(mass, line, run.map(at => at(0.23)), -1);
  white.ribbon(run.map(at => at(-0.38)), 0.135, false);
  // A transverse stop bar comes before the ladder. Resume two lanes
  // beyond the crossing, clear of the turning rail bed.
  const stop = west.length - 8.5;
  white.ribbon([west.point(stop, 4.86), west.point(stop, -4.92)], 0.34, false);
  white.ribbon([avenue.point(0), avenue.point(3.1)], 0.14, false);
  white.ribbon([avenue.point(8.6), east.point(1.25)], 0.14, false);
  white.ribbon([east.point(7.15), east.point(10.25)], 0.14, false);
}

// Short westbound turn pocket at the end of the tracks. Fit the
// taper to the two different carriageway slopes. Stop the nose
// before the continuous north-south crossing.
function civicTurn(roads, { walks, borders, yellow, white, landings }, kerbs, roadway, mass, west) {
  arcadeLandings(landings);
  const way = id => roads.find(r => r.id === id);
  arcadeApproach(way(1492977174), way(1492977183), way(690929537), roadway, kerbs, mass, white);
  const road = id => way(id).pts;
  const near = [...road(1492977180), road(1492977179)[1]].reverse();
  const far = [...road(1492977173), ...road(1492977174).slice(1)];
  const height = (line, x) => {
    const i = line.findIndex(p => p[0] > x);
    const [a, z] = line[i - 1], [b, v] = line[i];
    return z + (v - z) * (x - a) / (b - a);
  };
  const section = (x, scale) => {
    const a = height(near, x) + 3.99, b = height(far, x) - 5.67;
    const mid = (a + b) / 2, half = (b - a) * scale / 2;
    return [[x, mid - half], [x, mid + half]];
  };
  const [north, south] = medianIsland(-124, -91.4, section, walks, kerbs, mass);
  // Fill the triangular pieces between the round ends and the lane
  // ribbons. The island paving is in the later sidewalk layer.
  const cut = [-153, -136, -123, -113.65, -108, -105.76, -91.4, -88];
  const strip = (line, d) => cut.map(x => [x, height(line, x) + d]);
  roadway.shape([...strip(near, 3.55), ...strip(far, -5.22).reverse()]);
  // Curve the yellow edges around the two tips. Continue the pair
  // along the flush taper where there is no room for a raised island.
  for (const [edge, sign] of [[north, -1], [south, 1]]) {
    const stripe = [-152, -136, -127].map(x => [x, section(x, 0)[0][1] + sign * 0.15]);
    for (let i = 0; i < edge.length; i++) {
      const [x, z] = edge[i];
      const [a, b] = edge[Math.max(i - 1, 0)], [c, d] = edge[Math.min(i + 1, edge.length - 1)];
      const k = sign * 0.46 / Math.hypot(c - a, d - b);
      stripe.push([x - k * (d - b), z + k * (c - a)]);
    }
    yellow.ribbon(stripe, 0.12, false);
  }
  // Two lanes beside the colonnade and three across the median.
  for (const [line, offset] of [[near, 0], [far, -1.82], [far, 1.82]]) {
    for (let x = -151; x < -94; x += 9) {
      white.ribbon([x, x + 3.1].map(t => [t, height(line, t) + offset]), 0.14, false);
    }
  }
  // Carry the diagonal channel to the lowered landing. Keep both
  // zebra crossings and the rail bed clear of raised granite.
  const bank = strip(near, -3.84).slice(0, -1);
  const stations = bank.map(([x, z]) => d => [x, z - d]);
  sidewalkCurb(mass, stations, 0.31);
  borders.push({ stations, width: 0.31 });
  stationGutter(stations.slice().reverse(), mass);
  kerbs.ribbon(bank, 0.61, false);

  // Wrap the dropped stones around the outside of both landing fans.
  // The curve is tangent to the diagonal ladder at one end and the
  // arcade crossing at the other. Leave the track bed on the road side.
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, s = 1 - t;
    return [-87.18 * s * s - 2 * 86.7 * s * t - 88.25 * t * t,
      641.03 * s * s + 2 * 642.71 * s * t + 642.97 * t * t];
  });
  const bend = [west.at(-1), [-87.61, 639.49], ...arc, [-90.17, 643.28], bank.at(-1)];
  const inside = bend.map(([x, z], i) => {
    const [l, p] = bend[i - 1] ?? west.at(-2), [r, q] = bend[i + 1] ?? bank.at(-2);
    const k = 0.23 / Math.hypot(r - l, q - p);
    return [x - k * (q - p), z + k * (r - l)];
  });
  stationReturn(mass, bend, inside, -1);
  kerbs.ribbon(bend, 0.56, false);
  walks.shape([...bend, [-91.4, 641.3], [-89.6, 640.9], [-89.6, 637.4]]);
  roadway.shape([...bend, [-91.4, 645.6], [-84, 645.6], [-84, 637.4]]);

  white.ribbon(stations.map(at => at(-0.41)), 0.14, false);
  white.ribbon(strip(far, 5.08).slice(0, 5), 0.14, false);
  // Cap the short divider beyond the crossing where the through
  // lanes converge on the track bed.
  roadway.shape([[-85.4, 649.12], [-73.2, 647.1], [-73, 650.3], [-85, 652.42]]);
}

export function monticelloMedian(roads, avenues, tracks, kerbs, roadway, mass, shadows, shrubs) {
  assemblyCourt(roads.find(r => r.id === assemblyDrive), avenues, kerbs, roadway, mass);
  const drains = [];
  const verge = shopWalks(roads, avenues, kerbs, roadway, mass, shrubs, shadows, drains);
  campusStreet(roads, avenues, roadway, mass, drains);
  placeApproach(roads, avenues, kerbs, roadway, mass);
  boardingIsland(mass);
  stationLandings(avenues);
  const west = southWalks(avenues, kerbs, roadway, mass, drains, shrubs, shadows);
  civicCourt(avenues, mass, shrubs, shadows);
  civicTurn(roads, avenues, kerbs, roadway, mass, west);
  const { bars } = avenues;
  // Fill between the rails up to each end of the island. Stop
  // before the yellow edge strips so the brick cannot bury them.
  const centre = tideAlignment.slice(0, 4).map(([x, z, offset]) => [x, z, offset - 1.44]);
  centre.push([-84.62, 201.98, 2.12]);
  tracks.bed.shape([...centre.map(([x, z, d]) => [x - d, z]),
    ...centre.reverse().map(([x, z, d]) => [x + d, z])]);
  crossingBed(tracks.bed);
  approachTracks(tracks.bed, avenues.yellow);
  for (const side of [-1, 1]) {
    const track = d => trackLine(side, d);
    tracks.bed.ribbon(track(0), trackBedWidth, false);
    for (const gauge of [-0.72, 0.72]) {
      tracks.grooves.ribbon(track(gauge), 0.21, false);
      bars.ribbon(track(gauge), 0.072, false);
    }

  }
  const colliders = [];
  const start = 235.4, end = 248.6;
  const { boarding, lights, joints } = boardingSurface(at, first, last, run, rise, half, colliders, start, end);
  const platform = { makeTide, drains, colliders, screens: new Massing(), boarding, ...stationTrack(joints, crossingEnd) };
  const pendants = shelterTrim(mass, at, start, end, rise);
  stationLamps(platform, shadows, lights, verge, pendants);
  shelter(mass, shadows, platform, at, start, end, rise, 0.0126);
  stationSeats(platform, shadows, at, start, end, rise);
  macArthurSquare(roads, avenues, kerbs, roadway, mass, platform.colliders,
    (...args) => shelter(mass, shadows, platform, ...args));
  return platform;
}
