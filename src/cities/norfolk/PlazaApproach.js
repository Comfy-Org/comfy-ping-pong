import { plan, PLAZA } from './plan.js';
import { Flat } from './geometry.js';
import { FRONTAGE } from './materials.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { medianIsland, tideAlignment, trackBedWidth } from './Median.js';

// At the south end of Scope, the five-lane avenue divides into
// one-way streets. Pave the four overlapping ways as one junction.
export const plazaFork = new Set([159589309, 1492972450, 1037142320, 690831571]);

// Stop the lane edges before the track crossing and the two Charlotte turns.
export function plazaJunction(id, x, z) {
  return plazaFork.has(id) || (id === 48778211 && x > -107) ||
    ((id === 794634701 || id === 1585467994) && z < 125) ||
    ((id === 1078758125 || id === 20613336) && x < -73);
}

// Stripes continue through the gaps between the mapped carriageways
// and across the street-running track bed, up to the actual kerbs.
export function crossesFork(id, x, z) {
  if (id === 1478676485) return x >= -101.8 && z < 99;
  if (id === 1492972451) return x <= -81.65;
  if (id === 1492972452) return x >= -97.5 && x <= -75.8;
  return false;
}

// A low bevel on the street edge. Stop the raised parts either side
// of the flush crossings, leaving the flat gutter continuous.
export function curb(pts, kerbs, mass) {
  kerbs.ribbon(pts, 0.68, false);
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [u, v] = pts[i];
    const length = Math.hypot(u - x, v - z);
    const dx = (v - z) / length, dz = (x - u) / length;
    const strip = w => [[x + w * dx, z + w * dz], [u + w * dx, v + w * dz],
      [u - w * dx, v - w * dz], [x - w * dx, z - w * dz]];
    mass.loft(strip(0.16), strip(0.134), 0, 0.105, FRONTAGE.cornice, { cap: true });
  }
}

// Each station maps a distance from the asphalt to the back of the
// kerb. Sample the same banks as the road, including on tapered lanes.
// Lower the end units to the walking surface at the two open ends.
export function sidewalkCurb(mass, stations, width, lowerStart = true, lowerEnd = true) {
  for (let i = 1; i < stations.length; i++) {
    const start = stations[i - 1], end = stations[i];
    const [x, z] = start(0), [u, v] = end(0), [sx, sz] = start(width);
    const length = Math.hypot(x - u, z - v);
    if (length < 0.04) continue;
    const reverse = (u - x) * (sz - z) < (v - z) * (sx - x);
    const count = Math.max(1, Math.round(length / 1.55)), pitch = length / count;
    const point = (t, d) => {
      const [a, b] = start(d), [c, e] = end(d);
      return [a + t * (c - a) / length, b + t * (e - b) / length];
    };
    for (let j = 0; j < count; j++) {
      const drop = Math.min(0.96, pitch * 0.41);
      const left = lowerStart && i === 1 && j === 0 ? drop : 0;
      const right = lowerEnd && i === stations.length - 1 && j === count - 1 ? drop : 0;
      const section = (rise, bevel) => {
        const a = j * pitch + 0.006 + left * rise;
        const b = (j + 1) * pitch - 0.006 - right * rise;
        const ring = [point(a, bevel), point(b, bevel), point(b, width - bevel), point(a, width - bevel)];
        return reverse ? ring.reverse() : ring;
      };
      const shoulder = section(0.75, 0);
      mass.loft(section(0, 0), shoulder, 0, 0.081, FRONTAGE.cornice);
      mass.loft(shoulder, section(1, 0.026), 0.081, 0.108, FRONTAGE.lintel, { cap: true });
    }
  }
}

// Monticello side of the plaza, in order from the arena to Charlotte.
export function terraceCurb(edge) {
  return edge.map(([x, z], i) => {
    const [a, b] = edge[Math.max(0, i - 1)], [u, v] = edge[Math.min(i + 1, edge.length - 1)];
    const length = Math.hypot(u - a, v - b);
    return d => [x + (b - v) * (0.15 - d) / length, z + (u - a) * (0.15 - d) / length];
  });
}

// Round the turf away from the diagonal walk at the foot of the stair.
// The long side follows the stair cheek, the short return opens onto
// Charlotte. Use the same rim for the lawn and its sawn stone border.
export const stairLawn = [];
for (const [a, b, c] of [
  [[-79.45, 82.1], [-80.26, 78.5], [-76.8, 77.71]],
  [[-68.43, 75.79], [-65.06, 75.02], [-64.28, 78.62]],
  [[-61.37, 91.95], [-60.61, 95.47], [-64.33, 95.5]],
  [[-70.46, 95.54], [-74.86, 94.5], [-76.75, 89.53]],
]) {
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    stairLawn.push(a.map((v, j) => v * (1 - t) ** 2 + 2 * t * (1 - t) * b[j] + t * t * c[j]));
  }
}

// Fan the corner apron around the lawn. Spread both ends along the
// inside edges of the mapped walks so the diagonal courses meet the
// straight sidewalk joints, leaving the tree by the stairs in clay.
function gardenWalk(landings) {
  const walk = plan.paths.find(p => p.id === 400696218);
  const tie = (i, t, d) => {
    const { point } = edgeFrame(walk.pts[i], walk.pts[i + 1]);
    return point(t + d, walk.width / 2);
  };
  const length = 16;
  landings.push({ length, width: 2.28, at(t, d) {
    const u = t / length, v = 1 - u;
    const [x, z] = tie(9, 3.5, -2.1 * d);
    const [a, b] = tie(14, 5, 2.1 * d);
    return [x * v * v + 2 * u * v * (-73.65 + 0.24 * d) + u * u * a,
      z * v * v + 2 * u * v * (97.4 - 0.24 * d) + u * u * b];
  } });
}

function shoulder(a, b, c, d, count) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count, s = 1 - t;
    return a.map((v, j) => s ** 3 * v + 3 * s * t * (s * b[j] + t * c[j]) + t ** 3 * d[j]);
  });
}

// Carry the tangent at the south end of the crossing into the turn
// towards Charlotte. The first six stones run past the stair apron.
const westLip = d => [-81.22 + (d - 1.6) * 1.32 / 4.6, 96.8 + d];
const stairBend = [...shoulder([-91.02, 65.86], [-89.18, 73.86], [-84.85, 85.8], [-82.54, 93.8], 17),
  westLip(-1.6)];

// Fold a shallow concrete channel against the curb face. Taper the
// channel to a narrow end before each granite sill, leaving the ladder flush.
function stairGutter(mass, bank, { joinCourt = false, landing } = {}) {
  const taper = j => {
    const remaining = bank.length - 1 - j;
    // The avenue gutter runs full width into the Bute approach.
    // Ease down to the narrower plaza pan over the first four stones.
    if (landing && j < 4) return 1 + (0.46 / 0.26 - 1) * (1 - j / 4) ** 2;
    if (joinCourt && remaining === 0) return (0.46 / 0.26) * (0.3 / 0.32);
    return Math.max(0.05, Math.min(1, j / 2, joinCourt ? 1 : remaining / 2));
  };
  for (let i = 1; i < bank.length; i++) {
    const a = d => bank[i - 1](-d * taper(i - 1)), b = d => bank[i](-d * taper(i));
    const channel = (inner, outer) => [a(inner), b(inner), b(outer), a(outer)];
    const bed = channel(0, 0.26);
    mass.loft(bed, bed, 0, 0.008, FRONTAGE.roofs[1], { cap: true });
    if (i === landing) continue; // Flat across the full width of the dropped sill.
    mass.loft(channel(0, 0.16), channel(0, 0.04), 0.008, 0.026, FRONTAGE.cornice, { cap: true });
    mass.loft(channel(0.17, 0.26), channel(0.24, 0.26), 0.008, 0.016, FRONTAGE.roofs[0], { cap: true });
  }
}

// Lay the flags between two cuts. Each end can take the bearing
// of a different sidewalk or dropped kerb.
function landingFlags(landings, start, end, width) {
  const [a, b] = start, [c, e] = end;
  const length = Math.hypot(c[0] - a[0], c[1] - a[1]);
  landings.push({ length, width, at(t, d) {
    const u = t / length, v = 0.5 + d / width;
    return a.map((x, j) => (x + (c[j] - x) * u) * (1 - v) + (b[j] + (e[j] - b[j]) * u) * v);
  } });
}

function monticello({ brick, white, yellow, borders, walks, landings, bars }, kerbs, road, mass) {
  // The west corner sits north of both tracks. Turn the gutter
  // between the two dropped sills, leaving the whole track bed flush.
  const approach = shoulder([-107.86, 69.42], [-104.8, 79.3], [-102.86, 87.8], [-101.95, 95.6], 14);
  const radius = shoulder([-101.48, 99.92], [-101.38, 100.86], [-103.12, 100.98], [-104.7, 100.98], 10);
  const west = [...approach, ...radius, [-108.32, 100.98], [-110.22, 101.01]];
  // End the straight on the actual ramp edge. The short arc between
  // the crossings leaves on the Monticello tangent and comes out
  // square to Charlotte before the second dropped sill.
  const southLip = d => [-74.56 + d, 104.32];
  const bend = shoulder(westLip(1.6), [-80.17, 102.06], [-78.94, 104.32], southLip(-1.6), 16);
  const exit = Array.from({ length: 5 }, (_, i) => southLip(1.6 + 2.96 * i / 4));
  const east = [...stairBend, ...bend, ...exit];
  // The inside of the Tide bend opens onto two separate crossings.
  // Swing the lane out from Charlotte on a tangent and meet the
  // surveyed west bank of Monticello before the second landing.
  const inside = shoulder([-109.63, 110.38], [-102.86, 110.5], [-99.07, 113.87], [-98.2, 120.52], 20);
  const turn = [[-117.8, 110.28], [-112.6, 110.34], ...inside, [-97.97, 122.33], [-97.71, 124.42]];
  const gutter = terraceCurb(turn.slice().reverse());
  road.shape([...west, [-110.22, 108.6], [-117.8, 108.6], ...turn, [-97.47, 126.37],
    [-76, 125.25], [-75.6, 123.31],
    [-74.2, 121.42], [-71.1, 120.02], [-68, 120], [-68, 104.32], ...east.slice().reverse()]);
  kerbs.ribbon(turn, 0.7, false);
  brick.shape([...turn, [-99.9, 128.2], [-101.77, 126.69], [-105.26, 117.2],
    [-116.35, 115.52], [-120.14, 117.26], [-120.14, 113.02]]);
  // A single pitch across both pairs of rails. The skewed end
  // cuts keep the bars clear of the granite at both landings.
  const north = [-106.49, 100.98], south = [-107.04, 110.94];
  const track = edgeFrame(north, south);
  bars.stripes([track.point(0.28), track.point(track.length - 0.44)], 3.2, 0.56, 0.61);
  // Flare into the curved walk laid by MonticelloMedian. Keep its
  // scored through panels intact behind the splayed apron.
  const apron = edgeFrame([-107.14, 112.15], south);
  landingFlags(landings, [apron.point(0, -1.6), apron.point(0, 1.6)],
    [apron.point(apron.length + .5, -1.6), apron.point(apron.length - .12, 1.6)], 3.2);
  // Close the break in the mapped walk at the turn. The two
  // perpendicular ramps share one level landing at the survey node.
  const walk = plan.paths.find(p => p.id === 1324738438);
  const [, previous, joint, next, last] = walk.pts;
  const near = edgeFrame(previous, joint), across = edgeFrame(next, last);
  const half = walk.width / 2;
  const left = near.point(near.length, -half), right = near.point(near.length, half);
  const westSill = track.point(0, -1.6), eastSill = track.point(0, 1.6);
  landingFlags(landings, [across.point(0, half), across.point(0, -half)], [westSill, left], walk.width);
  landingFlags(landings, [left, right], [westSill, eastSill], 3.2);
  const dropped = edgeFrame(approach.at(-1), radius[0]);
  const end = d => dropped.point(dropped.length / 2 + d);
  landingFlags(landings, [right, near.point(near.length - walk.width, half)], [end(1.6), end(-1.6)], 3.2);
  brick.shape([next, [-105, 93], ...west.slice(approach.length - 1)]);
  for (const bank of [gutter.filter(at => at(0)[0] > -105.22), gutter.filter(at => at(0)[0] < -108.8)]) {
    sidewalkCurb(mass, bank, .3);
    stairGutter(mass, bank);
  }
  borders.push({ stations: gutter, width: 0.3 });
  kerbs.ribbon(west, 0.66, false);
  kerbs.ribbon(east, 0.66, false);
  // Reverse the west bank so its clay margin faces the through walk.
  const outside = terraceCurb([[-109.53, 62.1], ...west].reverse());
  const rounded = outside.slice(2, 2 + radius.length);
  const straight = outside.slice(2 + radius.length);
  sidewalkCurb(mass, rounded, 0.3);
  sidewalkCurb(mass, straight, 0.3, true, false);
  stairGutter(mass, rounded);
  stairGutter(mass, straight);
  borders.push({ stations: outside, width: 0.3 });
  const bank = terraceCurb(east);
  const cornerStart = stairBend.length;
  sidewalkCurb(mass, bank.slice(0, cornerStart), 0.3, false, true);
  // Feed the gutter down to the two crossings without running a
  // raised strip across either landing. Continue past the second
  // sill to meet the straight terrace curb at the same height.
  const arc = bank.slice(cornerStart, cornerStart + bend.length);
  const tail = bank.slice(cornerStart + bend.length);
  sidewalkCurb(mass, arc, 0.3);
  sidewalkCurb(mass, tail, 0.3, true, false);
  stairGutter(mass, arc);
  stairGutter(mass, tail);
  borders.push({ stations: bank, width: 0.3 });
  // Start on the outside mitres of the mapped walk. The west apron
  // straddles a turn, the south one fills a single diagonal panel.
  const westRun = 2.5, southRun = 2;
  landings.push({ length: westRun, width: 3.2, at(t, d) {
    const u = t / westRun;
    const walk = -79.173 + (d < 0 ? 0.414 : 0.624) * d;
    const [x, z] = westLip(d);
    return [walk + (x - walk) * u, z + 0.288 * (1 - u)];
  } });
  landings.push({ length: southRun, width: 3.2, at(t, d) {
    const u = t / southRun;
    const x = -74.861 + 0.761 * d, z = 102.286 + 0.221 * d;
    const [a, b] = southLip(d);
    return [x + (a - x) * u, z + (b - z) * u];
  } });
  brick.shape([[-94.39, 45.44], [-88.7, 42], [-83.2, 68], [-64.23, 73.92],
    [-59.25, 96], [-50.57, 96], [-50.57, 102.3], [-70, 102.3], ...east.slice().reverse()]);
  gardenWalk(landings);
  // Follow the lane flare and the Charlotte gutter at the two
  // tangencies. Keep the bend outside the tree well between them.
  const corner = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, s = 1 - t;
    const x = -75.44 * s ** 3 - 3 * 76.48 * s * s * t - 3 * 76.35 * s * t * t - 67.38 * t ** 3;
    const z = 128.09 * s ** 3 + 3 * 121.8 * s * s * t + 3 * 120.05 * s * t * t + 120.13 * t ** 3;
    const dx = -1.04 * s * s + 0.26 * s * t + 8.97 * t * t;
    const dz = -6.29 * s * s - 3.5 * s * t + 0.08 * t * t;
    const scale = 1 / Math.hypot(dx, dz);
    return d => [x - dz * scale * d, z + dx * scale * d];
  });
  brick.shape([...corner.map(p => p(0.26)), [12, 120.6], [12, 125],
    [-67.04, 125.07], [-67.5, 163.91], [-74.12, 164], [-74.7, 133]]);
  road.shape([[-78.4, 128.09], ...corner.map(p => p(0)), [-67.38, 118.74], [-78.4, 118.74]]);
  kerbs.ribbon(corner.map(p => p(0)), 0.72, false);
  // The two crossings share a rounded curb around the tree. Cut both
  // ramps all the way to its road face and stop the brick header at
  // each shoulder so it never runs through the flush granite sills.
  const bow = corner.slice(7, 19);
  sidewalkCurb(mass, corner.slice(0, 2), 0.29, false, true);
  sidewalkCurb(mass, bow, 0.29);
  stairGutter(mass, bow.slice().reverse());
  for (const stations of [corner.slice(0, 2), bow]) borders.push({ stations, width: 0.29 });
  const apronCorner = (lip, length, back) => {
    const at = (t, d) => {
      const k = Math.max(0, 0.5 + d / 3.2) * (lip.length - 1);
      const i = Math.min(Math.floor(k), lip.length - 2);
      const depth = Math.min(0.3, length - t);
      const a = lip[i](depth), b = lip[i + 1](depth);
      const u = Math.min(1, t / (length - 0.3));
      return back(d).map((v, j) => v + (a[j] + (b[j] - a[j]) * (k - i) - v) * u);
    };
    walks.shape([...lip.map(p => p(0)), back(1.6), back(-1.6)]);
    landings.push({ length, width: 3.2, files: 3, at });
  };
  // Meet the western edge of the station walk and the north edge
  // of the Charlotte sidewalk on either side of their mapped mitre.
  const sidewalk = plan.paths.find(p => p.id === 407973514);
  const [, , , station, mitre, eastEnd] = sidewalk.pts;
  const through = edgeFrame(mitre, eastEnd);
  apronCorner(corner.slice(1, 8).reverse(), 4.7,
    d => [station[0] - sidewalk.width / 2, station[1] + 0.34 + d]);
  apronCorner(corner.slice(18, 24).reverse(), 1.1,
    d => through.point(-d - 0.46, sidewalk.width / 2));

  // The turning pocket tapers out before the zebra crossing.
  white.ribbon(straight.slice(0, -1).map(at => at(-0.36)), 0.14, false);
  white.ribbon(bank.slice(0, cornerStart).map(at => at(-0.36)), 0.14, false);
  for (const [x, z, end] of [[-104.42, 68.71, -98.44], [-94.11, 66.57, -86.58]]) {
    for (let t = 1; t < 26; t += 9) {
      const at = d => [x + (end - x) * d / 27, z + d];
      white.ribbon([at(t), at(t + 3)], 0.16, false);
    }
  }
  // Continue both painted pairs from the last five-lane section.
  // Close the turning pocket on a tangent before the splitter nose.
  const avenue = plan.roads.find(r => r.id === 1368404382);
  const approachAxis = edgeFrame(...avenue.pts.slice(-2));
  for (const side of [-1, 1]) {
    for (const offset of [-0.135, 0.135]) {
      const d = side * avenue.width / 10 + offset;
      const line = shoulder(approachAxis.point(approachAxis.length, d),
        approachAxis.point(approachAxis.length + 5, d),
        [-97.47 + side * 0.52 + offset, 78.6], [-96.14 + side * 0.44 + offset, 83.4], 14);
      yellow.ribbon(line, 0.115, false);
    }
    yellow.ribbon([[-96.14 + side * 0.575, 83.4],
      side < 0 ? [-94.62, 95] : [-90.48, 94.68]], 0.115, false);
  }
  white.ribbon([[-101.28, 95.6], [-94.69, 95.08]], 0.37, false);
  white.ribbon([[-82.65, 128.19], [-75.94, 127.78]], 0.37, false);
  white.ribbon([[-69.95, 104.96], [-68.38, 111.34]], 0.37, false);
  // Follow the two lane tapers with a bevel of constant width.
  // Turn the broad end of the island short of the zebra crossing.
  const taper = (z, inset) => {
    const t = (z - 83.4) / 10.36;
    return [[-96.12 + 4.83 * t - inset, z], [-96.12 + 2.06 * t + inset, z]];
  };
  const courses = [85.6, 87.44, 89.28, 91.12, 92.44, 93.76];
  const nose = (north, inset) => {
    if (north) {
      const z = courses[0], [[r], [l]] = taper(z, inset);
      return Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * i / 12;
        return [(l + r) / 2 - (r - l) / 2 * Math.cos(a), z - (0.52 - inset) * Math.sin(a)];
      });
    }
    const r = 0.54 - inset;
    const arc = (x, start) => Array.from({ length: 9 }, (_, i) => {
      const a = (start + i / 8) * Math.PI / 2;
      return [x + r * Math.cos(a), 93.76 + r * Math.sin(a)];
    });
    return [...arc(-91.83, 0), ...arc(-93.52, 1)];
  };
  for (let i = 0; i <= courses.length; i++) {
    const section = (d, gap) => {
      if (i === 0 || i === courses.length) return nose(i === 0, d);
      return [...taper(courses[i - 1] + gap, d).reverse(), ...taper(courses[i] - gap, d)];
    };
    mass.loft(section(-0.14, 0), section(-0.13, 0.005), 0, 0.016, FRONTAGE.roofs[3], { cap: true });
    mass.loft(section(0, 0), section(0.033, 0.008), 0.016, 0.132, FRONTAGE.cornice, { cap: true });
    mass.loft(section(0.18, 0.014), section(0.2, 0.02), 0.132, 0.15, FRONTAGE.precast, { cap: true });
  }
  return corner.slice(23);
}

// Bute meets the grand stair obliquely. Follow the fan of the
// five-lane road, leaving both ends of the marked crossing flush.
function buteLanding({ brick, walks, borders, landings, crossingBed, bars }, kerbs, road, mass) {
  // The crossing enters the north aisle of the grand stair. Project
  // the cheek and the first divider to the road, keeping the full
  // sill flush between the two eased shoulders.
  const [toe, head] = plan.paths.find(p => p.id === 400696224).pts;
  const stair = edgeFrame(head, toe);
  const rake = (head[1] - toe[1]) / (head[0] - toe[0]);
  const stairLine = (x, offset) => {
    const [a, b] = stair.point(0, offset);
    return [x, b + (x - a) * rake];
  };
  // Meet the last cut of the flared avenue curb at its road face.
  // Pull the shoulders back into the brick margin as they approach
  // the crossing, keeping both landing edges on the stair bearings.
  const avenue = plan.roads.find(r => r.id === 1379124914);
  const [x, z] = avenue.pts.at(-1);
  const lipX = x + avenue.width / 2 + 1.675;
  const start = edgeFrame([lipX, z], [-93.93, 48.72]);
  const entry = shoulder(start.point(0, 0.15), start.point(start.length, 0.15),
    [-93.48, 53.2], stairLine(-92.76, -10.44), 8);
  const exit = shoulder(stairLine(-91.87, -5), [-91.61, 62.21], [-91.46, 63.95], stairBend[0], 5);
  const approach = [...entry, ...exit];
  const bank = terraceCurb(approach);
  bank[0] = d => start.point(0, d);
  // Finish on the same normal as the next length of gutter.
  const turn = terraceCurb(stairBend);
  bank[bank.length - 1] = turn[0];
  road.shape([[-96, z], ...approach, [-96, 65.86]]);
  kerbs.ribbon(approach, 0.66, false);
  const north = bank.slice(0, entry.length), south = bank.slice(entry.length);
  sidewalkCurb(mass, north, 0.3, false, true);
  sidewalkCurb(mass, south, 0.3, true, false);
  for (const stations of [north, south]) borders.push({ stations, width: 0.3 });

  // Run the drainage pan through the dropped curb. The flush sill
  // meets its inner edge on the same two normals as the shoulders.
  stairGutter(mass, [...bank, ...turn.slice(1)], { landing: entry.length });

  // Cut a full-width stone forecourt between the mapped sidewalk
  // and the clay margin. The bays splay independently around the
  // bend. Only the crossing reaches over the lowered kerb.
  const walk = plan.paths.find(p => p.id === 400696218);
  const back = walk.pts.slice(5, 10);
  // Project each sidewalk segment onto the same axis as the forecourt
  // joints. Intersect at the outer edge, including the normal offset.
  const verge = back.slice(1).map(([c, e], i) => {
    const [a, b] = back[i], slope = (c - a) / (e - b);
    const intercept = a - slope * b - walk.width / 2 * Math.hypot(1, slope);
    return { slope, intercept, end: e - rake * (intercept + slope * e) };
  });
  function apron(stations, files, crossing = false) {
    const edge = stations.map(at => at(0.52));
    const width = edge.at(-1)[1] - edge[0][1], length = 3.4;
    landings.push({ length, width, files, at(t, d) {
      const target = edge[0][1] + width / 2 + d;
      let i = 1;
      while (i < edge.length - 1 && edge[i][1] < target) i++;
      const [l, m] = edge[i - 1], [r, n] = edge[i];
      const lip = l + (r - l) * (target - m) / (n - m);
      // Rake the joints back from the gutter on the same bearing as
      // the stair cheeks. Fit the inner cut to each sidewalk segment.
      const line = target - rake * lip;
      const { slope, intercept } = verge.find(segment => segment.end >= line);
      const x = (intercept + slope * line) / (1 - slope * rake);
      const z = line + rake * x;
      // Extend the last granite course through the missing curb.
      if (crossing && t > length - 0.3) {
        const u = (t - length + 0.3) / 0.3, v = (target - m) / (n - m);
        const [p, q] = stations[0](0), [r, s] = stations[1](0);
        return [lip + (p + v * (r - p) - lip) * u, target + (q + v * (s - q) - target) * u];
      }
      const u = t / (crossing ? length - 0.3 : length);
      return [x + (lip - x) * u, z + (target - z) * u];
    } });
  }
  // Open the north fan to the planting wing. On the south stop
  // short of the tree well and let the brick continue around it.
  apron(north.slice(-6), 3);
  apron([north.at(-1), south[0]], 2, true);
  // Cut the long southern fan on the line of the second divider.
  // Both bays meet the same station, including the soldier courses.
  const fan = [...south, ...turn.slice(1, 7)];
  const distance = at => {
    const [x, z] = at(0.52);
    return z - stairLine(x, 5)[1];
  };
  const split = fan.findIndex(at => distance(at) >= 0);
  const a = fan[split - 1], b = fan[split];
  const fraction = -distance(a) / (distance(b) - distance(a));
  const joint = d => a(d).map((v, k) => v + fraction * (b(d)[k] - v));
  apron([...fan.slice(0, split), joint], 4);
  apron([joint, ...fan.slice(split)], 2);
  // The mapped link splits mid-lane. Run a single ladder between
  // the Bute gutters with flags cut to the two sidewalk tangents.
  const axis = edgeFrame([-120.74, 43.91], [-119.06, 51.32]);
  const ends = [axis.point(0), axis.point(axis.length)];
  crossingBed.ribbon(ends, 3.34, false);
  bars.stripes(ends, 3.2, 0.55, 0.64);
  const courtPath = plan.paths.find(p => p.id === 392769146);
  const courtWalk = edgeFrame(...courtPath.pts.slice(-3, -1));
  // Flare from the last full sidewalk joint. Square the final course
  // to the ladder so both ends of the granite meet the dropped curb.
  const northRamp = (t, d) => {
    if (t >= 5.85) return axis.point(t - 6.15, d);
    const a = courtWalk.point(courtWalk.length, d * courtPath.width / 3.2);
    const b = axis.point(-0.3, d);
    return a.map((x, j) => x + (b[j] - x) * t / 5.85);
  };
  landings.push({ length: 6.15, width: 3.2, at: northRamp });
  landings.push({ length: 4.1, width: 3.2, at: (t, d) => axis.point(axis.length + 4.1 - t, -d) });
  // Return the west gutter from the corner to the turning pocket.
  // Fan the ramp to the dropped sill, keeping the through walk square.
  const west = [[-109.53, 62.1], [-109.72, 61.22], [-110.62, 55.94], [-110.85, 54.38]];
  const lip = terraceCurb(west);
  road.shape([[-107.86, 69.42], ...west, [-106, 54.38], [-106, 69.42]]);
  kerbs.ribbon([[-107.86, 69.42], ...west], 0.66, false);
  sidewalkCurb(mass, lip.slice(0, 2), 0.3, false, true);
  sidewalkCurb(mass, lip.slice(2), 0.3, true, false);
  for (const stations of [lip.slice(0, 2), lip.slice(2)]) borders.push({ stations, width: 0.3 });
  const westSill = edgeFrame(west[1], west[2]);
  const ramp = (t, d) => {
    const [x, z] = westSill.point(westSill.length * (0.5 + d / 3.6));
    const u = t / 4.1;
    return [-114.23 + (x + 114.23) * u, (58.58 - d) * (1 - u) + z * u];
  };
  // Turn the paving across the brick corner. The first and last
  // rows share their cuts with the two perpendicular ramp heads.
  landings.push({ length: 4.8, width: 3.6, files: 3, at(t, d) {
    const a = axis.point(axis.length + 4.1, d * 3.2 / 3.6);
    const b = ramp(0, d);
    return a.map((v, i) => v + t / 4.8 * (b[i] - v));
  } });
  landings.push({ length: 4.1, width: 3.6, files: 3, at: ramp });
  walks.shape([ramp(0, -1.8), ramp(0, 1.8), west[2], west[1]]);

  // The survey splits the crossing in the road. Give the full span
  // one rhythm and skew the end bars to the two different kerb angles.
  // Stop the asphalt and paint at the outside of the channel so
  // neither cuts across the granite sill at the oblique east end.
  const eastSill = edgeFrame(south[0](-0.26), north.at(-1)(-0.26));
  const stripe = (t, d) => {
    const a = westSill.point(westSill.length / 2 + d);
    const b = eastSill.point(eastSill.length / 2 + d);
    return a.map((v, i) => v + t * (b[i] - v));
  };
  crossingBed.shape([stripe(0, -1.98), stripe(0, 1.98), stripe(1, 1.98), stripe(1, -1.98)]);
  const count = 15;
  for (let i = 0; i < count; i++) {
    const a = (i + 0.26) / count, b = (i + 0.74) / count;
    bars.shape([stripe(a, -1.6), stripe(a, 1.6), stripe(b, 1.6), stripe(b, -1.6)]);
  }
  // Stop the northbound lanes short of the walk and leave the
  // turning pocket on the far side of the double yellow lines.
  bars.ribbon([[-98.73, 62.04], [-92.98, 61.66]], 0.38, false);
  // Carry the Bute gutters all the way to the two crossing heads.
  // The curb drops on the straight beside each ramp. Keep the arc
  // at full height through the joins with the avenue.
  const mouth = [];
  const court = edgeFrame([-111.77824, 37.05211], [-112.44, 38.77]);
  const westBank = edgeFrame(west.at(-2), west.at(-1));
  for (const south of [false, true]) {
    const sill = d => axis.point(south ? axis.length : 0, d);
    const side = south ? westBank : court;
    // Ease out of the straight on Bute and meet the tangent of each
    // avenue curb. Stop at the edges of the 3.2 m landing.
    const bend = shoulder(sill(4.6), sill(7.08), side.point(side.length + 2.38), side.point(side.length), 10);
    const edge = [sill(1.6), ...bend];
    kerbs.ribbon(edge, 0.68, false);
    if (south) edge.reverse();
    mouth.push(edge);
    const stations = terraceCurb(edge);
    if (south) stations[0] = lip.at(-1);
    else {
      // Meet the courthouse curb at its road face, then match the
      // wider granite there before the first curved stone.
      stations[stations.length - 1] = d => court.point(court.length, -d * 0.32 / 0.3);
      // Fan the apron from the slanting walk to the back of the
      // soldier course. Pick up the ramp joints and end the last
      // course 37 cm back from the curb centreline.
      const cuts = [11, 8, 5, 3, 1].map(i => stations[i](0.52));
      const joints = [0, 1.95, 3.9, 5.36, 5.78];
      landings.push({ length: 5.4, width: 4.2, files: 3, at(t, d) {
        const row = t < 5.1 ? t / 1.7 : 3 + (t - 5.1) / 0.3;
        const i = Math.min(3, Math.floor(row));
        const a = northRamp(joints[i] + (joints[i + 1] - joints[i]) * (row - i), 1.6);
        return a.map((x, j) => {
          const b = cuts[i][j] + (cuts[i + 1][j] - cuts[i][j]) * (row - i);
          return x + (b - x) * (0.5 + d / 4.2);
        });
      } });
    }
    sidewalkCurb(mass, stations, 0.3, !south, south);
    // The south gutter runs from ramp to ramp. At the courthouse
    // carry the last section through to the wider existing channel.
    if (south) stairGutter(mass, [...lip.slice(2, -1), ...stations]);
    else stairGutter(mass, stations, { joinCourt: true });
    borders.push({ stations, width: 0.3 });
  }
  // Close the whole mouth against the surveyed through lane, including
  // the short strip from the painted ladder to the granite shoulders.
  road.shape([...mouth[0], [-103.68, 40.02], [-103.16, 45.44], [-101.98, 54.04], ...mouth[1]]);
  brick.shape([[-126.8, 56], [-128.2, 51.6], [-111.1, 48.72], [-105, 80.8],
    [-112.8, 82.7], [-118.2, 59], [-123.95, 60.1], [-122.2, 75.4], [-125.95, 76.2]]);
  brick.shape([[-125.85, 79.54], [-126.94, 60.15], [-124.1, 59.1], [-120.32, 77.66]]);
  brick.shape([[-114.6, 75.4], [-107.8, 69.34], [-101.6, 97.1], [-108.5, 98.7]]);
  walks.ribbon([[-158.84, 65.65], [-129, 57.7], [-125.76, 58.52], [-125.49, 63.77]], 2.16);
  arcadeWalk({ brick, walks, borders, landings }, kerbs, road, mass);
}

// The parking row sits at an angle to the Charlotte walk. Turn its
// southern end back onto the service lane and flare the opposite lip
// from the end of the Bute curb. Leave both aisles open at the walk.
function arcadeExit({ brick, walks, borders, landings }, kerbs, mass, west, heel) {
  const lane = plan.roads.find(r => r.id === 408722022);
  const walk = plan.paths.find(p => p.id === 1324738438);
  const { point, length } = edgeFrame(lane.pts.at(-2), lane.pts.at(-3));
  const half = lane.width / 2;
  const [a, b] = walk.pts.slice(3, 5);
  const back = x => [x, a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]) - walk.width / 2];
  const inner = shoulder([-122.18, west[1]], [-120.57, west[1]],
    point(length - 1.03, -half), point(length - 2.02, -half), 10);
  const outer = shoulder(point(length, half), point(length + 0.92, half),
    [-112.79, 97.51], [-111.88, 97.51], 9);
  // Continue the raised granite only around the parked end. Ease
  // the outside turn down before the diagonal pedestrian connection.
  for (const edge of [[heel, ...inner], outer]) {
    const stations = terraceCurb(edge);
    kerbs.ribbon(edge, 0.62, false);
    sidewalkCurb(mass, stations, 0.3);
    stairGutter(mass, stations);
    borders.push({ stations, width: 0.3 });
  }
  // Fill the two curved margins right to the gutter. The scored
  // flags splay from the lane normal to the straight sidewalk joint.
  const left = inner[0][0], right = outer.at(-1)[0];
  brick.shape([heel, inner[0], back(left), back(heel[0])]);
  // Continue the brick under the mitre where the two mapped walks
  // turn. Ending it on the straight joint leaves a wedge of bare ground.
  brick.shape([...outer, back(right), [right, a[1]], a, walk.pts[2], [-108.54, 95.6]]);
  walks.shape([...inner, ...outer, back(right), back(left)]);
  const apron = (start, end, spread, files) => {
    const width = end[0] - start[0], depth = back(start[0])[1] - start[1];
    landings.push({ width, length: depth, files, at(t, d) {
      const u = 0.5 + d / width, v = t / depth;
      const x = start[0] + width * u + spread * (2 * u - 1) * v;
      const z = start[1] + (end[1] - start[1]) * u;
      return [x, z + (back(x)[1] - z) * v];
    } });
  };
  apron(west, heel, 0, 6);
  apron(inner.at(-1), outer[0], 0.74, 5);
}

// The walk opposite the grand stair wraps around the brick wing,
// then doubles back into the arcade. Cut the pavement, gutter and
// dropped end stones to one line, keeping the drive open to Charlotte.
function arcadeWalk(avenues, kerbs, road, mass) {
  const { brick, borders, landings } = avenues;
  const bend = (a, b, c) => Array.from({ length: 11 }, (_, i) => {
    const t = i / 10;
    return b.map((v, j) => v + (a[j] - v) * (1 - t) ** 2 + (c[j] - v) * t ** 2);
  });
  const nose = bend([-122.63, 79.04], [-122.52, 81.49], [-124.98, 81.54]);
  const elbow = bend([-135.1, 81.73], [-137.02, 81.77], [-136.95, 83.68]);
  const lane = [[-124.3, 60.84], [-123.14, 70.8], [-122.64, 77.02]];
  const edge = [...lane, ...nose, ...elbow, [-136.48, 96.88]];
  const stations = terraceCurb(edge.slice().reverse());
  sidewalkCurb(mass, stations, 0.3);
  stairGutter(mass, stations);
  borders.push({ stations, width: 0.3 });
  kerbs.ribbon(edge, 0.68, false);
  brick.shape([...edge, [-136.44, 98.9], [-139.54, 98.9], [-140.95, 77.4],
    [-126.4, 77.07], [-126.94, 60.15]]);
  // Meet the existing Bute carriageway along the taper. Only pave
  // the aisle around the parked row so the marked bays remain visible.
  road.shape([...lane, [-120.18, 77.02], [-121.15, 72.05], [-123.9, 60.84]]);
  const heel = [-127.17, edge.at(-1)[1]];
  road.shape([...edge.slice(2), heel, [-130.76, 82.15], [-120.04, 81.98], [-120.18, 77.02]]);
  arcadeExit(avenues, kerbs, mass, edge.at(-1), heel);

  // Mitre the joints into the inside corner and leave clay around the outer arc.
  const flags = (start, end, width) => landingFlags(landings, start, end, width);
  const joint = [[-126.41, 70.8], [-123.61, 70.8]];
  flags([[-126.8, 63.77], [-124.53, 63.77]], joint, 2.5);
  flags(joint, [[-125.93, 79.42], [-123.09, 79.42]], 2.72);
  const corner = [[-139.11, 79.61], [-137.41, 81.32]];
  flags([[-125.93, 79.42], [-125.9, 81.08]], corner, 1.68);
  flags(corner, [[-138.46, 98.89], [-136.88, 98.89]], 1.68);
}

// Sweep both track beds on common radial cuts. Meet the first station
// on Monticello at full separation, closing up on the Charlotte tangent.
function tide(avenues, mass) {
  const bed = new Flat(), grooves = new Flat();
  const [x, z, gap] = tideAlignment[0], radius = 23.4, cx = x - radius;
  const half = trackBedWidth / 2;
  // The generated boulevard row follows the old straight curb. Omit
  // any tree in the swept track reserve, including at the south ladder.
  avenues.trees = avenues.trees.filter(({ at: [a, b] }) =>
    a < cx || b > z || Math.abs(Math.hypot(a - cx, b - z) - radius) > gap + half + .35);

  const cuts = Array.from({ length: 49 }, (_, i) => {
    const angle = i * Math.PI / 96, c = Math.cos(angle), s = Math.sin(angle);
    return (side, d) => {
      const r = radius + side * (gap - (gap - 1.56) * s * s) + d;
      return [cx + r * c, z - r * s];
    };
  });
  cuts.push((side, d) => [-160.5, z - radius - side * 1.56 - d]);
  // Keep the triangles local to each cut. Adjacent spans share both
  // corners so the distance tiers can reuse them around the bend.
  const strip = (layer, left, right) => {
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      layer.shape([right(b), right(a), left(a), left(b)]);
    }
  };
  const centre = at => at(0, 0);
  strip(bed, at => at(-1, -half), centre);
  strip(bed, centre, at => at(1, half));

  // Cast the retaining keys and the steel heads between the two zebra
  // crossings. Keep only the flush inlay across the pedestrian routes.
  for (const side of [-1, 1]) {
    const key = side * (half - .095);
    strip(grooves, at => at(side, key - .095), at => at(side, key + .095));
    for (const gauge of [-.72, .72]) {
      strip(grooves, at => at(side, gauge - .105), at => at(side, gauge + .105));
      strip(avenues.bars, at => at(side, gauge - .036), at => at(side, gauge + .036));
    }
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      if (a(side, -half)[1] > 123.5 || b(side, -half)[0] < -104.84) continue;
      const section = (d, w) => [a(side, d - w), b(side, d - w), b(side, d + w), a(side, d + w)];
      mass.loft(section(key, .095), section(key, .074), 0, .009, FRONTAGE.roofs[3], { cap: true });
      for (const gauge of [-.72, .72]) {
        const head = section(gauge, .036);
        mass.loft(section(gauge, .061), head, 0, .009, FRONTAGE.bronze);
        mass.loft(head, section(gauge, .025), .009, .014, FRONTAGE.silver, { cap: true });
      }
    }
  }
  return { bed, grooves };
}

// Keep the same width through the dropped sills and the shoulders.
// Only the sides of the channel flatten on the approach to a landing.
// Joint the channel on the curb cuts, including along the long tangent.
function terracePan(mass, stations, flush = false) {
  const first = stations[0](0)[0], last = stations.at(-1)(0)[0];
  const rise = x => flush ? 0 : Math.min(1, (x - first) / 1.8, (last - x) / 1.8);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const [x, z] = a(0), [u, v] = b(0);
    const length = Math.hypot(u - x, v - z);
    if (length < .04) continue;
    const count = Math.max(1, Math.round(length / 1.55));
    const point = (t, depth) => [x + t * (u - x), z + t * (v - z) + depth];
    for (let j = 0; j < count; j++) {
      const l = j / count + .005 / length, r = (j + 1) / count - .005 / length;
      const strip = (inner, outer) => [point(l, inner), point(r, inner), point(r, outer), point(l, outer)];
      const bed = strip(0, .26);
      mass.loft(bed, bed, 0, .007, FRONTAGE.roofs[1], { cap: true });
      const h = rise((bed[0][0] + bed[1][0]) / 2);
      if (!h) continue;
      mass.loft(strip(0, .15), strip(0, .036), .007, .007 + .019 * h, FRONTAGE.cornice, { cap: true });
      mass.loft(strip(.16, .26), strip(.235, .26), .007, .007 + .01 * h, FRONTAGE.roofs[0], { cap: true });
    }
  }
}

// The two broad stair approaches on Charlotte meet the same through
// sidewalk. Flare a flush strip of granite from each stair axis to the
// gutter, leaving the full width of the scored walk behind the ramp.
function terraceLandings(avenues, kerbs, road, mass, north, level) {
  const walk = plan.paths.find(p => p.id === 400696218);
  const frontage = walk.pts.slice(14, 20);
  const curbLine = x => level(north, x) - 3.9;
  const back = x => level(frontage, x) + walk.width / 2;
  const asphalt = x => [x, curbLine(x) + 0.55];
  let bank = [[-70, 104.32], [-69.25, curbLine(-69.25)]];
  function finish(lowerStart) {
    kerbs.ribbon(bank, 0.72, false);
    // On each shoulder the heel of the granite turns back into the
    // brick verge. Carry the same cut out to the back of the border,
    // but leave the road face and gutter on their common tangent.
    const stations = bank.map(([x, z, slope = 0, reach = 0]) => d => {
      const heel = reach * Math.max(0, Math.min(1, d / 0.3));
      return [x + slope * (heel + Math.max(0, d - 0.3)), z + 0.15 - d - heel];
    });
    sidewalkCurb(mass, stations, 0.3, lowerStart, true);
    terracePan(mass, stations);
    avenues.borders.push({ stations, width: 0.3 });
    // Continue the flush pan below the profile where it runs out
    // at each apron. Fit the asphalt to its outer edge on both bends.
    const pan = stations.map(at => at(-0.26));
    avenues.walks.shape([...stations.map(at => at(0)), ...pan.slice().reverse()]);
    road.shape([...pan, ...bank.map(([x]) => asphalt(x)).reverse()]);
  }

  const beds = terraceVerge(avenues, mass, frontage, level, walk.width / 2);
  // Between the two stair fans the carriageway eases back along
  // the garden front. Keep the breaks in the granite opposite the
  // bed returns, with a common edge for asphalt and channel.
  const gardenBank = (end, setback = 0) => {
    const start = bank.at(-1)[0];
    const cuts = north.map(([x]) => x);
    for (const [left, right] of beds) cuts.push(left, right);
    if (setback) {
      for (const d of [1.5, 3, 4.5, 6]) cuts.push(start + d, end - d);
    }
    for (const x of cuts.sort((a, b) => a - b)) {
      if (x < bank.at(-1)[0] + 0.45 || x > end - 0.45) continue;
      const t = Math.min(1, (x - start) / 6, (end - x) / 6);
      const recess = setback * t * t * (3 - 2 * t);
      bank.push([x, curbLine(x) - recess]);
    }
  };

  // Fit the three aisles to the stair cheeks and bronze dividers.
  // Keep the central approach broad and take most of the splay in
  // the two side bays. All three end on the same flush gutter line.
  const flare = 7.5 + 0.44, divider = 5.18;
  // Carry the paired side aisles further down the apron. Ease the two
  // curb returns back to the lane before the next planted stretch.
  const half = 6.7, middle = 4.62, shoulderRun = 5.8;
  for (const index of [25, 24]) {
    const [head, z] = PLAZA.ring[index];
    const axis = head + (99.72 - z) * 0.006;
    const setback = 0.32;
    const lip = x => curbLine(x) + 0.15 - setback;
    // Split the end block on the diagonal of the outer aisle. The
    // splay dies out over three stones, short of the through walk.
    const shoulder = sign => {
      const toe = axis + sign * half;
      const length = lip(toe) - 0.3 - back(axis + sign * flare);
      return [0, 1.12, 1.86, 2.48, 3.19, 4.03, 4.92, shoulderRun].map(run => {
        const t = run / shoulderRun, x = toe + sign * run;
        const weight = Math.max(0, 1 - run / 2.48) ** 2;
        const slope = sign * (flare - half) * weight / length;
        return [x, curbLine(x) - setback * (1 - t * t * (3 - 2 * t)), slope, 0.56 * weight];
      });
    };
    const west = shoulder(-1).reverse();
    gardenBank(west[0][0], index === 24 ? 0.28 : 0);
    bank.push(...west);
    finish(index !== 25);
    bank = shoulder(1);
    // Join the ends of the two channels with a flush spillway. The
    // granite fan meets it without a raised lip across the stair axis.
    kerbs.ribbon([west.at(-1).slice(0, 2), bank[0].slice(0, 2)], 0.72, false);
    const sill = d => [axis - half, axis + half].map(x => [x, lip(x) + d]);
    avenues.walks.shape([...sill(0), ...sill(0.26).reverse()]);
    road.shape([...sill(0.26), asphalt(axis + half), asphalt(axis - half)]);

    const length = lip(axis) - back(axis), fan = length - 0.3;
    const cuts = [[-flare, -half], [-divider, -middle], [divider, middle], [flare, half]];
    const sillCuts = [axis - half, axis - (half + middle) / 2,
      ...Array.from({ length: 9 }, (_, i) => axis - middle + i * middle / 4),
      axis + (half + middle) / 2, axis + half];
    terracePan(mass, sillCuts.map(x => d => [x, lip(x) - d]), true);
    for (let i = 1; i < cuts.length; i++) {
      const [a, l] = cuts[i - 1], [b, r] = cuts[i], width = r - l;
      const at = (t, d) => {
        const u = 0.5 + d / width, v = Math.min(1, t / fan);
        const outer = axis + l + width * u;
        const x = (axis + a + (b - a) * u) * (1 - v) + outer * v;
        return [x, back(x) * (1 - v) + (lip(outer) - 0.3) * v + Math.max(0, t - fan)];
      };
      const h = width / 2;
      avenues.walks.shape([at(0, -h), at(0, h), at(fan, h),
        at(length, h), at(length, -h), at(fan, -h)]);
      avenues.landings.push({ at, width, length, files: i === 2 ? 8 : 2 });
    }
  }
  gardenBank(69.5);
  for (const x of [69.5, 70.25, 71]) bank.push([x, curbLine(x)]);
  finish(true);
}

// Continue the planted verge west from the Hall. Size the five
// lawns to the available brick bays, leaving passages between them
// and keeping the full sidewalk width past both stair landings.
function terraceVerge({ grass, trees }, mass, frontage, level, halfWalk) {
  const rim = PLAZA.ring.slice(23, 26).reverse(), beds = [];
  const edge = x => level(frontage, x) - halfWalk - 0.04;
  const stair = PLAZA.ring[24][0], setback = 7.94 + 1.8;
  for (const tree of trees) {
    const [x, z] = tree.at;
    if (x < -40 || x > 51 || z < 97 || z > 100) continue;
    const left = x > stair ? Math.max(stair + setback, x - 5.65) : x - 5.65;
    const right = Math.min(x + 5.65, 50.6);
    beds.push([left, right]);
    // Broad diagonal cuts beside the exposed concrete ends, short
    // returns at the walk. Measure the two long edges independently
    // so the lawn takes up the skew between terrace and sidewalk.
    const corner = (side, front, along) => d => {
      const cut = (front ? 0.53 : 1.08) - (2 - Math.SQRT2) * d;
      const u = (side > 0 ? left : right) + side * (d + (along ? cut : 0));
      const v = d + (along ? 0 : cut);
      return [u, front ? edge(u) - v : level(rim, u) + 1.31 + v];
    };
    const stations = [corner(1, false, true), corner(-1, false, true),
      corner(-1, false, false), corner(-1, true, false),
      corner(-1, true, true), corner(1, true, true),
      corner(1, true, false), corner(1, false, false)];
    grass.shape(stations.map(at => at(0)));
    sidewalkCurb(mass, stations.slice(2), 0.22, false, false);
    // A taller, battered stone course faces the podium. Return it
    // over the two splays, leaving the low street side open to view.
    const rear = [stations[7], stations[0], stations[1], stations[2]];
    for (let i = 1; i < rear.length; i++) {
      const start = rear[i - 1], end = rear[i];
      const n = i === 2 ? Math.round((right - left - 2.16) / 1.45) : 1;
      for (let j = 0; j < n; j++) {
        const stone = (a, b) => {
          const at = (t, d) => {
            const [x, z] = start(d), [u, v] = end(d);
            return [x + (u - x) * t, z + (v - z) * t];
          };
          const l = (j + 0.006) / n, r = (j + 0.994) / n;
          return [at(l, a), at(r, a), at(r, b), at(l, b)];
        };
        mass.loft(stone(0, 0.36), stone(0.045, 0.31), 0, 0.255, FRONTAGE.cornice);
        mass.loft(stone(0, 0.35), stone(0.015, 0.335), 0.255, 0.325, FRONTAGE.precast, { cap: true, soffit: true });
      }
    }
    tree.boulevard = { verge: true, radius: 0.58, turn: 0 };
  }
  return beds;
}

// Sweep the gutter around the islands on the same radial cuts as
// the curb. Stop the shallow pan inside the yellow lane stripe.
function islandPan(mass, a, b) {
  const strip = (near, far) => [a(far), b(far), b(near), a(near)];
  mass.loft(strip(0.1, 0.24), strip(0.1, 0.235), 0, 0.012, FRONTAGE.roofs[1], { cap: true });
  mass.loft(strip(0.11, 0.21), strip(0.1, 0.145), 0.012, 0.05, FRONTAGE.cornice, { cap: true });
}

// Along the tower the gap between carriageways is too narrow for
// twin raised curbs and a grass strip. Fit one crowned concrete island
// between the mapped lanes, with a half-round end at each crossover.
function towerIsland(mass, road, start, end, section) {
  const ends = [start, end].map((x, i) => {
    const sign = i ? 1 : -1;
    const [[, a], [, b]] = section(x, 1);
    const radius = (b - a) / 2;
    const centre = x - sign * radius;
    const arc = Array.from({ length: 13 }, (_, j) => {
      const angle = Math.PI * j / 12;
      return d => [centre + sign * (radius + d) * Math.sin(angle),
        (a + b) / 2 - sign * (radius + d) * Math.cos(angle)];
    });
    const nose = d => arc.map(at => at(d));
    for (let j = 1; j < arc.length; j++) islandPan(mass, arc[j - 1], arc[j]);
    mass.loft(nose(0.12), nose(0), 0, 0.063, FRONTAGE.cornice);
    mass.loft(nose(0), nose(-0.055), 0.063, 0.117, FRONTAGE.precast, { cap: true });
    return { centre, radius, z: (a + b) / 2 };
  });
  const [l, r] = ends;
  const length = r.centre - l.centre, count = Math.ceil(length / 2.25);
  const point = (t, sign, inset) => {
    const radius = l.radius + (r.radius - l.radius) * t;
    return [l.centre + length * t, l.z + (r.z - l.z) * t + sign * (radius - inset)];
  };
  for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count;
    islandPan(mass, d => point(a, -1, -d), d => point(b, -1, -d));
    islandPan(mass, d => point(b, 1, -d), d => point(a, 1, -d));
    const strip = (inset, gap = 0) => [point(a + gap, -1, inset), point(b - gap, -1, inset),
      point(b - gap, 1, inset), point(a + gap, 1, inset)];
    mass.loft(strip(-0.12), strip(0), 0, 0.063, FRONTAGE.cornice, { cap: true });
    mass.loft(strip(0), strip(0.055, 0.008 / length), 0.063, 0.117, FRONTAGE.precast, { cap: true });
  }
  road.ribbon([[start, l.z], [end, r.z]], 2.4, false);
}

export function plazaApproach(avenues, kerbs, road, mass) {
  const charlotteTurn = monticello(avenues, kerbs, road, mass);
  buteLanding(avenues, kerbs, road, mass);
  // Follow the two carriageways independently. The varying gap
  // between them opens up for two short crossovers by the lobby.
  const north = [[-73.37, 108.22], [-68.53, 108.16], [-31.98, 108.06], [-11.72, 108.11], [6.13, 108.08], [74.62, 108.29]];
  const south = [[-71.31, 116.34], [-11.89, 116.84], [5.49, 117], [18.62, 117.09], [74.69, 116.81]];
  // Beyond the plaza crossing the two lanes converge slightly. Stop
  // the narrow island short of the drive opposite the Academy.
  north.push([83.14, 108.22], [145.86, 108.33]);
  south.push([83.34, 116.8], [151.27, 116.69]);
  function level(line, x) {
    const i = line.findIndex(([u]) => u > x);
    const [l, a] = line[i - 1], [r, b] = line[i];
    return a + (x - l) * (b - a) / (r - l);
  }
  const section = (x, scale) => {
    const a = level(north, x), b = level(south, x);
    const mid = (a + b) / 2, half = (b - a - 7.5) / 2 * scale;
    return [[x, mid - half], [x, mid + half]];
  };
  towerIsland(mass, road, -68, -15.6, section);
  towerIsland(mass, road, -8, 2.25, section);
  for (const [l, r] of [[9.5, 71], [89.8, 142.8]]) {
    const banks = medianIsland(l, r, section, avenues.grass, kerbs, mass, islandPan);
    // The street surface stops at the straight gutter. Carry asphalt
    // into the wedges outside each rounded end. Stop at the tangents
    // on the Hall side too, leaving the full island inside the kerb.
    for (const [i, bank] of banks.entries()) {
      for (const arc of [bank.slice(0, 7), bank.slice(-7)]) {
        const outer = arc.map(([x]) => [x, level(i ? south : north, x)]).reverse();
        road.shape([...arc, ...outer]);
      }
    }
  }
  for (const [l, r] of [[-77, -68], [-15.6, -8], [2.25, 9.5], [71, 89.8], [142.8, 150.4]]) {
    road.ribbon([[l, 112.5], [r, 112.5]], 3.4, false);
  }
  terraceLandings(avenues, kerbs, road, mass, north, level);
  // Continue from the last ramp to the loading apron. Match the pan
  // joints to the curb stones and ease both ends down to street level.
  const bank = [...charlotteTurn];
  for (const end of [-32, -14.7]) {
    const [x, z] = bank.at(-1)(0);
    const count = Math.round((end - x) / 1.55);
    for (let j = 1; j <= count; j++) {
      const t = j / count;
      const u = x + (end - x) * t, v = z + (level(south, end) + 3.75 - z) * t;
      bank.push(d => [u, v + d]);
    }
  }
  kerbs.ribbon(bank.map(at => at(0.15)), 0.7, false);
  sidewalkCurb(mass, bank, 0.3);
  stairGutter(mass, bank.slice().reverse());
  avenues.borders.push({ stations: bank, width: 0.3 });
  // The brick crossing follows the slight skew between the two
  // surveyed carriageway nodes. Carry the same flush paving as the
  // track bed over the gap in the median, framed by two white lines.
  const tracks = tide(avenues, mass);
  const crossing = [[74.58, 104.47], [74.62, 108.29], [74.69, 116.81], [74.76, 120.54]];
  tracks.bed.ribbon(crossing, 4.28, false);
  for (const side of [-1, 1]) {
    const line = crossing.map(([x, z]) => [x + side * 2.12, z]);
    avenues.bars.ribbon(line, 0.21, false);
  }
  return tracks;
}
