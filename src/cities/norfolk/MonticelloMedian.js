import { plan } from './plan.js';
import { towerEntries } from './landmarks/PlazaTower.js';
import { stationEntries } from './landmarks/MonticelloApartments.js';
import { panels } from './props/WalkRuns.js';
import { curb, sidewalkCurb } from './PlazaApproach.js';
import { Massing } from './geometry.js';
import { FRONTAGE } from './materials.js';
import { tideAlignment, trackBedWidth, carriagewayEdges } from './Median.js';
import { STREET } from './landmarks/Podium.js';

const { lintel, cornice, precast, patina, slate, silver } = FRONTAGE;

// One local frame for the white colonnade, standing-seam roof and
// boarding strips. Keep the aisle open all the way to the crossing.
const at = (x, z) => [-84.8 + (z - 187) * 0.98 / 78 + x, z];
const rect = (l, r, a, b) => [at(l, a), at(r, a), at(r, b), at(l, b)];

// Leave two metres of level paving before the Freemason crossing.
const first = 202, last = 264.9, run = 4.7, rise = 0.3, half = 2.04;

export function platformRise(x, z) {
  if (z <= first || z >= last || Math.abs(x - at(0, z)[0]) > half) return 0;
  return rise * Math.min(1, (z - first) / run, (last - z) / run);
}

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

function shelter(mass, shadows) {
  const colliders = [], screens = new Massing();
  const start = 235.4, end = 248.6;
  const box = (l, r, a, b, base, top, tone) =>
    mass.block(rect(l, r, a, b), { base: base + rise, top: top + rise, tone, soffit: true, edges: false });
  const [cx, cz] = at(0, (start + end) / 2);
  shadows.pad(cx, STREET + rise, cz, 2.84, end - start, 0.0126, 0.61, 0.3);
  for (const s of [-1, 1]) {
    const x = 1.36 * s;
    for (let j = 0; j <= 4; j++) {
      const z = start + j * (end - start) / 4;
      const [px, pz] = at(x, z);
      for (const [d, base, top, tone] of [
        [0.22, 0, 0.16, cornice], [0.186, 0.16, 0.32, lintel], [0.143, 0.32, 3.09, lintel],
        [0.18, 3.09, 3.18, precast], [0.228, 3.18, 3.34, lintel],
      ]) box(x - d, x + d, z - d, z + d, base, top, tone);
      shadows.pad(px, STREET + rise, pz, 0.43, 0.43, 0, 0.43);
      colliders.push({ name: 'post', minX: px - 0.224, maxX: px + 0.224, minZ: pz - 0.22, maxZ: pz + 0.22 });
      if (s === 1) box(-1.38, 1.38, z - 0.094, z + 0.094, 3.24, 3.45, precast);
    }
    box(x - 0.155, x + 0.155, start - 0.36, end + 0.36, 3.32, 3.58, lintel);
    // Stagger the windbreaks. Each occupies one bay between posts,
    // leaving both ends open and an uninterrupted route down the middle.
    const pitch = (end - start) / 4;
    const a = start + (s < 0 ? 1 : 2) * pitch, b = a + pitch;
    screens.block(rect(x - 0.017, x + 0.017, a, b), { base: rise + 0.31, top: rise + 3.11, tone: silver, edges: false });
    for (const y of [0.27, 1.07, 2.49, 3.08]) box(x - 0.065, x + 0.065, a, b, y, y + 0.09, lintel);
    for (let j = 1; j < 4; j++) {
      const z = a + j * pitch / 4;
      box(x - 0.057, x + 0.057, z - 0.043, z + 0.043, 0.27, 3.16, lintel);
    }
    colliders.push({ name: 'screen', minX: at(x, a)[0] - 0.07, maxX: at(x, b)[0] + 0.07, minZ: a, maxZ: b });
  }
  // The gable ends project beyond both rows of columns. The seams
  // climb the two pitches from the eaves to the capped ridge.
  box(-1.81, 1.81, start - 0.55, end + 0.55, 3.53, 3.69, cornice);
  box(-1.93, 1.93, start - 0.63, end + 0.63, 3.69, 3.81, lintel);
  const gable = (w, a, b, y, tone) => mass.loft(rect(-w, w, a, b), rect(-0.06, 0.06, a, b),
    rise + 3.81, rise + y, tone, { cap: true });
  gable(1.83, start - 0.47, end + 0.47, 4.79, lintel);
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
  return { colliders, screens };
}

export const assemblyDrive = 408722016;

// The mapped parking aisle makes two right angles in the last eight
// metres. A full-width ribbon there crosses the north wall of 401.
// Sweep the single exit between the parking bays and the loading door,
// with a flush crossing of the station walk.
export function assemblyCourt({ pts, width }, { brick, walks, stalls }, kerbs, roadway, mass) {
  const half = width / 2;
  const turn = (a, b, c) => Array.from({ length: 10 }, (_, i) => {
    const t = i / 9;
    return a.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[j] + t * t * c[j]);
  });
  const [x, z] = pts[3];
  // Narrow the one-way aisle along the south wall of 425. Run the
  // stripe ends up to the turning apron, clear of the station walk.
  const north = [[x, z - half], [-128.4, 199.28], [-121.5, 200.5],
    ...turn([-108, 200.5], [-101, 200.5], [-98.1, 201.48]),
    ...turn([-96.7, 202.31], [-93.43, 204.14], [-93.41, 200.41])];
  const south = [[x, z + half], ...turn([-108, 205.45], [-102, 205.53], [-97.3, 206.29]),
    ...turn([-96.9, 206.36], [-93.31, 206.98], [-93.29, 208.55])];
  roadway.shape([...north, [-92.45, 200.41], pts[0], ...south.slice().reverse()]);
  // Both returns follow the bank up to the scored walk. Drop the
  // last units before the crossing, leaving a flat concrete throat.
  for (const [bank, side] of [[north.slice(3), -1], [south.slice(1), 1]]) {
    kerbs.ribbon(bank, 0.49, false);
    const bend = bank.filter(([u]) => u < -95.4);
    sidewalkCurb(mass, bend.map(([u, v]) => d => [u, v + side * d]), 0.3);
  }
  walks.shape([[-95.16, 198.2], [-93.62, 198.2], [-93.57, 212], [-95.08, 212]]);
  // Seven short bays between the pedestrian return and the aisle.
  // Stop the raised curb at both ends of the brick apron.
  for (let i = 0; i <= 7; i++) {
    const u = -120.8 + 2.81 * i;
    stalls.ribbon([[u, 196.12], [u, 200.43]], 0.105, false);
  }
  const edge = [[-120.8, 195.97], [-101.13, 195.97], [-99.82, 196.19],
    [-98.94, 196.79], [-98.38, 197.72], [-98.23, 198.94]];
  brick.shape([[-121.8, 194.28], ...edge, [-98.23, 201.55], [-95, 203.05], [-95, 194.28]]);
  kerbs.ribbon(edge, 0.44, false);
  sidewalkCurb(mass, edge.map(([u, v], i) => {
    const a = Math.max(0, i - 1) * Math.PI / 8;
    return d => [u + (d - 0.15) * Math.sin(a), v - (d - 0.15) * Math.cos(a)];
  }), 0.3);
  // Wrap the apron behind the stepped warehouse. The two parking
  // aisles stay connected through the open service court.
  brick.shape([[-117.96, 204.95], [-95.1, 205.9], [-95.12, 209.3], [-107.3, 209.3],
    [-107.4, 226], [-117.5, 226.1], [-117.48, 233.77], [-140, 233.74], [-140, 227.46],
    [-130.13, 227.42], [-130.18, 219], [-121.37, 210]]);
  // Turn before the second setback. Do not round across the
  // right angle of the building or the strip beside the back doors.
  const inner = turn([-124.9, 222.28], [-116.1, 217.96], [-116.1, 214.6]);
  const outer = turn([-109.63, 216.1], [-109.63, 223.78], [-119.87, 223.78]);
  const exit = turn([-119.87, 224], [-119.87, 229.6], [-127, 229.6]);
  roadway.shape([[-130.61, 223.63], ...inner, [-116.1, 205.23], [-109.63, 205.23],
    ...outer, ...exit, [-130.61, 229.6]]);
  curb([[-109.63, 209.31], ...outer], kerbs, mass);
  curb([...exit.slice(3), [-129.6, 229.6]], kerbs, mass);
  walks.ribbon([[-94.9, 208.03], [-108.61, 208.03], [-108.61, 224.79],
    [-118.92, 224.79], [-118.92, 232.32], [-138.1, 232.32]], 1.46);
  // Keep the west turn at Freemason clear of both marked crossings.
  const returnEdge = [[-112.34, 270.63], [-98.13, 269.9]];
  kerbs.ribbon(returnEdge, 0.49, false);
  sidewalkCurb(mass, returnEdge.map(([x, z]) => d => [x, z - d]), 0.31);
  brick.shape([[-96.8, 262], [-92.81, 262], [-92.75, 269.86], [-97.42, 270.15]]);
  walks.shape([[-95.06, 260.54], [-93.23, 260.54], [-93.17, 267.71],
    [-93.66, 268.83], [-94.79, 269.42], [-97.43, 269.64], [-97.43, 266.71], [-95.06, 266.71]]);
}

// The straight mapped centreline puts the edge of a full-width
// carriageway inside the south stair of 435. Shift both banks together
// around the projection, then splay the mouth into southbound Monticello.
export const warehouseDrive = 408722013;
// Shared tangent on the far side of Webster's 7.5 m turning head.
export const websterReturn = ([x, z]) => [x, z + 3.96];

function warehouseCourt({ pts, width }, { brick, walks }, kerbs, roadway, mass) {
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
    const lip = line.length;
    const radius = 2.42;
    const tangent = side < 0 ? -93.74 : -93.54;
    for (let i = 0; i <= 10; i++) {
      const a = i * Math.PI / 20;
      line.push([tangent - radius * (1 - Math.sin(a)), outlet + edge + side * radius * (1 - Math.cos(a))]);
    }
    kerbs.ribbon(line, 0.59, false);
    // Keep the curve flush across the pedestrian ribbon. On the
    // north side stop short of the landing below the door canopy.
    curb(line.slice(curbStart, lip + 1), kerbs, mass);
    return line;
  };
  const north = bank(-1), south = bank(1);
  roadway.shape([...north, [end, north.at(-1)[1]], [end, south.at(-1)[1]], ...south.reverse()]);
  brick.shape([[-112.86, 164.97], [-96.62, 164.97], [-94.62, 170.17],
    [-99, 171.1], [-107.5, 173], [-113.4, 173]]);
  brick.shape([[-126.62, 176.86], [-96.62, 175.38], [-97.19, 182.43], [-126.62, 182.34]]);
  // Sawn aprons at the stair and the service doors, and a continuous
  // through-walk flared at both ends of the granite returns.
  walks.shape([[-107.72, 165.24], [-105.84, 165.24], [-105.84, 169.79],
    [-106.5, 170.78], [-107.72, 170.78]]);
  walks.shape([[-95.5, 166.28], [-94.1, 166.28], [-94.04, 169.38], [-93.86, 177.45],
    [-93.93, 180.34], [-95.34, 180.34], [-95.36, 177.62], [-96.18, 176.43],
    [-96.28, 170.61], [-95.43, 169.48]]);
  walks.ribbon([[-121.82, 181.32], [-97.56, 181.18], [-94.61, 181.18]], 1.56, false);
}

// Mark the five kerbside spaces between the two tapers. Project
// their ends off the same carriageway edge that carries the gutter.
function stationSpaces(bay, white) {
  for (let i = 0; i <= 5; i++) {
    const z = 220.5 + i * 6.4;
    const j = bay.findIndex(p => p(0)[1] <= z);
    const [x, a] = bay[j - 1](0), [u, b] = bay[j](0);
    const edge = x + (u - x) * (z - a) / (b - a);
    white.ribbon([[edge - 0.26, z], [edge - 2.13, z]], 0.09, false);
    white.ribbon([[edge - 2.13, z - (i ? 0.48 : 0)], [edge - 2.13, z + (i < 5 ? 0.48 : 0)]], 0.09, false);
  }
}

// Use the same normals as the asphalt and edge paint. Interrupt the
// raised granite at the alleys and before the flush crossing landings.
function shopWalks(roads, { brick, walks, white, downtown, borders }, kerbs, roadway, mass) {
  for (const [id, runs] of [
    [794634701, [[146, 168], [179, 200], [209, 263]]],
    [1585467994, [[128, 263]]],
  ]) {
    const { right } = carriagewayEdges(roads.find(r => r.id === id));
    if (id === 1585467994) stationSpaces(right, white);
    for (const [start, end] of runs) {
      const run = right.filter(p => p(0)[1] >= start && p(0)[1] <= end);
      kerbs.ribbon(run.map(p => p(0)), 0.81, false);
      if (id === 1585467994) {
        // Follow both parking tapers with jointed stone. End the
        // raised lip before the two crossings, tapering it to grade.
        // Match the tangent of the Freemason return at the first sill.
        run.unshift(d => [-73.43 + d, 265.37]);
        sidewalkCurb(mass, run, 0.29);
        borders.push({ stations: run, width: 0.29 });
        continue;
      }
      if (start === 209) {
        // The bank widens only slightly along the old store. Fit a
        // continuous scored file between the wall and the granite,
        // mitring it onto the mapped Freemason walk at the crossing.
        sidewalkCurb(mass, run, 0.29);
        const [corner, west] = plan.paths.find(p => p.id === 400685175).pts;
        const turn = [-94, corner[1]];
        panels(downtown, [[-94.26, 207.55], [-94.11, 222], turn, west], 1.54);
        continue;
      }
      if (start === 179) {
        // The brick walk at 425 runs from the storefront to the gutter.
        // Meet the concrete fans at both drives without a raised lip.
        brick.shape([...run.map(p => p(0.26)), [-97.41, 199.6], [-97.41, 178.6]]);
        sidewalkCurb(mass, run, 0.3);
        continue;
      }
      walks.ribbon(run.map(p => p(1.07)), 1.34, false);
      for (let i = 1; i < run.length; i++) {
        const a = run[i - 1], b = run[i];
        const strip = (l, r) => [a(r), a(l), b(l), b(r)];
        mass.loft(strip(0, 0.265), strip(0.025, 0.25), 0, 0.106, cornice, { cap: true });
      }
    }
  }
  // Ease the two outside turns into Freemason, keeping the returning
  // curb flush at the pedestrian ramps. Inside the bend the rails stay straight.
  for (const [x, z, side, radius] of [[-92.76, 269.8, -1, 2.03], [-73.43, 269.11, 1, 3.74]]) {
    const corner = [x - 0.45 * side, z + 0.44];
    const arc = r => Array.from({ length: 13 }, (_, i) => {
      const t = i * Math.PI / 24;
      return [x + side * (radius - r * Math.cos(t)), z - radius + r * Math.sin(t)];
    });
    kerbs.shape([corner, ...arc(radius - (side === -1 ? 0.32 : 0.45))]);
    roadway.shape([corner, ...arc(radius)]);
    if (side === 1) {
      // Flush fan from the two crossing heads to the lantern entrance.
      walks.shape([...arc(radius - 0.32), [-66.41, 268.74], [-66.41, 265.2],
        [-68.24, 263.36], [-72.91, 263.36]]);
    }
  }
  // The west walk narrows against the long warehouse. On the east
  // side the brick apron continues round the corner to the shop doors.
  brick.shape([[-97.5, 143], [-94, 143], [-92, 264.9], [-96, 266.8]]);
  brick.shape([[-76.3, 135], [-63.8, 135], [-63.8, 259.3], [-61, 264.5], [-40, 264], [-40, 269.5], [-74.8, 270]]);
  // Resume the scored sidewalk at the last Charlotte panel. End it
  // at the Freemason landing, leaving both zebra crossings unobstructed.
  const [crossing, bend, start, corner] = plan.paths.find(p => p.id === 407973514).pts;
  const xAt = z => bend[0] + (crossing[0] - bend[0]) * (z - bend[1]) / (crossing[1] - bend[1]);
  panels(downtown, [[xAt(265.42), 265.42], bend, start], 2.4);
  // Bridge the brick strip to the recessed doors. Follow the slight
  // skew in the long station walk rather than using a fixed setback.
  const tower = plan.buildings.find(b => b.id === 833942976);
  for (const { at: [x, z], width } of towerEntries(tower.ring)) {
    const walk = start[0] + (corner[0] - start[0]) * (z - start[1]) / (corner[1] - start[1]);
    panels(downtown, [[walk + 1.2, z], [x, z]], width);
  }
  // The station and Bank Street wing share a relation ID.
  const station = plan.buildings.find(b => b.id === 6108879 && b.box.minX < 0);
  for (const { at: [x, z], width } of stationEntries(station.ring)) {
    const walk = z < start[1] ? start[0] : start[0] + (bend[0] - start[0]) * (z - start[1]) / (bend[1] - start[1]);
    panels(downtown, [[walk + 1.2, z], [x, z]], width);
  }
}

export function monticelloMedian(roads, avenues, tracks, kerbs, roadway, mass, shadows) {
  assemblyCourt(roads.find(r => r.id === assemblyDrive), avenues, kerbs, roadway, mass);
  shopWalks(roads, avenues, kerbs, roadway, mass);
  warehouseCourt(roads.find(r => r.id === warehouseDrive), avenues, kerbs, roadway, mass);
  boardingIsland(mass);
  const { bars } = avenues;
  // Fill between the rails up to each end of the island. Stop
  // before the yellow edge strips so the brick cannot bury them.
  const centre = tideAlignment.slice(0, 4).map(([x, z, offset]) => [x, z, offset - 1.44]);
  centre.push([-84.62, 201.98, 2.12]);
  tracks.bed.shape([...centre.map(([x, z, d]) => [x - d, z]),
    ...centre.reverse().map(([x, z, d]) => [x + d, z])]);
  tracks.bed.shape(rect(-2.12, 2.12, 264.9, 269.45));
  for (const side of [-1, 1]) {
    const track = d => tideAlignment.map(([x, z, offset]) => [x + side * offset + d, z]);
    tracks.bed.ribbon(track(0), trackBedWidth, false);
    for (const gauge of [-0.72, 0.72]) {
      tracks.grooves.ribbon(track(gauge), 0.21, false);
      bars.ribbon(track(gauge), 0.072, false);
    }

  }
  return shelter(mass, shadows);
}
