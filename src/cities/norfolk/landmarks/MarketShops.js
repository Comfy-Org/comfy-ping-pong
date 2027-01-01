import { Color } from 'three';
import { FRONTAGE, flagColors } from '../materials.js';
import { face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, patina, precast, recess, silver, slate, tires } = FRONTAGE;

// The four short walks arrive off centre, especially beside the turn
// into the forecourt. Set the doors and trench grates out together.
export const shopAprons = [342.1, 349.3, 357.56, 364.19];

// The display fronts sit just inside the mapped wall, with an angled
// pane returning to each door. Shorten the splay where a walk lands
// close to a pier. Keep the plinth, sill and transom on the same mitre.
function display(mass, panes, f, pier, jamb, seed) {
  const side = Math.sign(jamb - pier);
  const run = Math.min(0.57, Math.abs(jamb - pier) * 0.57);
  const corner = jamb - side * run;
  const front = 0.518, back = 0.082;
  const breaks = [[pier, front], [corner, front], [jamb, back]];
  if (side < 0) breaks.reverse();
  const outline = d => {
    const edge = breaks.map(([x, y]) => f.point(x, y + d));
    return [...edge, f.point(breaks[2][0]), f.point(breaks[0][0])];
  };
  // Back the glass with a solid dark case, including at the mitre.
  mass.block(outline(0), { top: 3.72, tone: tires, edges: false });
  mass.block(outline(0.091), { top: 0.416, tone: cornice, edges: false });
  mass.block(outline(0.106), { top: 0.088, tone: recess, edges: false });
  for (let i = 0; i < 2; i++) {
    const a = breaks[i], b = breaks[i + 1];
    const wall = face(mass, f.point(...a), f.point(...b));
    const { band, length: w } = wall;
    const count = Math.max(1, Math.round(w / 1.36));
    lights(panes, wall, 0, w, 0.44, 3.2, count, tires, seed + i);
    lights(panes, wall, 0, w, 3.2, 3.72, count, slate, seed + i);
    for (let j = 1; j < count; j++) {
      const x = w * j / count;
      band(x - 0.031, x + 0.031, 0.48, 3.72, 0.109, slate, 0.034);
    }
    band(0, w, 3.164, 3.251, 0.116, silver, 0.03);
    band(0, w, 0.481, 0.529, 0.108, tires, 0.03);
  }
  f.band(corner - 0.057, corner + 0.057, 0.48, 3.72, front + 0.116, slate, front - 0.062);
  // A single sloping stone turns the corner. Keep its arris parallel
  // to the glass instead of extending a square lip into the doorway.
  for (let i = 0; i < 2; i++) {
    const [x, y] = breaks[i], [u, v] = breaks[i + 1];
    const slab = d => [f.point(x, y + d), f.point(u, v + d), f.point(u, v), f.point(x, y)];
    mass.loft(slab(0.158), slab(0.128), 0.416, 0.481, precast, { cap: true, soffit: true });
  }
}

// Paired leaves sit behind the display glass. Fold the dark frame
// back to the transom, keeping the stone sill below the jambs.
function shopDoors(mass, panes, f, mid, seed) {
  const { band, rect } = f;
  const l = mid - 1.04, r = mid + 1.04;
  lights(panes, f, l, r, 0.041, 2.48, 2, tires, seed);
  lights(panes, f, l, r, 2.48, 3.19, 2, bronze, seed);
  lights(panes, f, l, r, 3.19, 3.72, 2, slate, seed);
  for (const x of [l, r]) {
    band(x - 0.058, x + 0.058, 0, 3.72, 0.261, slate);
    band(x - 0.025, x + 0.025, 0, 3.72, 0.27, recess, 0.26);
  }
  band(l, r, 3.164, 3.251, 0.163, silver);
  band(l, r, 2.405, 2.534, 0.241, tires);
  band(mid - 0.038, mid + 0.038, 2.534, 3.72, 0.13, slate);
  for (const side of [-1, 1]) {
    const x = mid + side * 0.52, pull = mid + side * 0.16;
    band(x - 0.468, x + 0.468, 0.042, 0.247, 0.11, slate);
    band(x - 0.446, x + 0.446, 0.068, 0.199, 0.117, silver, 0.109);
    const stile = mid + side * 0.031;
    band(stile - 0.027, stile + 0.027, 0.044, 2.405, 0.131, tires);
    band(pull - 0.054, pull + 0.054, 0.881, 1.51, 0.107, bronze, 0.061);
    for (const y of [0.932, 1.413]) band(pull - 0.022, pull + 0.022, y, y + 0.038, 0.191, bronze, 0.106);
    band(pull - 0.019, pull + 0.019, 0.915, 1.469, 0.218, flagColors[4], 0.181);
    const sill = mid + side * 0.491;
    const tread = d => rect(sill - 0.487, sill + 0.487, d, 0);
    mass.loft(tread(0.42), tread(0.263), 0, 0.042, cornice, { cap: true });
    band(sill - 0.481, sill + 0.481, 0.042, 0.05, 0.244, silver, 0.11);
  }
}

// The three shared piers carry half-round lanterns between the hoods.
// Turn the copper caps over the lens and seat the cage on a bronze plate.
function pierLantern(mass, { point, band }, x) {
  const back = 0.752;
  const shell = r => Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 12;
    return point(x - r * Math.cos(a), back + r * Math.sin(a));
  });
  band(x - 0.188, x + 0.188, 2.17, 3.19, back, bronze, 0.684);
  const rim = shell(0.171), lens = shell(0.135), neck = shell(0.083);
  mass.loft(neck, rim, 2.21, 2.32, patina, { soffit: true });
  mass.loft(rim, rim, 2.32, 2.363, bronze, { cap: true });
  mass.loft(lens, lens, 2.363, 2.997, lintel);
  for (const y of [2.389, 2.953]) {
    const collar = shell(0.145);
    mass.loft(collar, collar, y, y + 0.018, FRONTAGE.shop, { cap: true, soffit: true });
  }
  mass.loft(rim, rim, 2.997, 3.04, bronze, { soffit: true });
  mass.loft(rim, neck, 3.04, 3.15, patina, { cap: true });
  for (const u of [x - 0.102, x + 0.102]) {
    band(u - 0.012, u + 0.012, 2.363, 2.997, back + 0.117, bronze, back);
  }
}

// Pick up the width of the existing stone piers from the clear gap
// between shops. Let the backing show through the narrow bed joints.
function shopPier(mass, f, a, b, lamp) {
  const { band, point, rect } = f;
  const base = d => rect(a, b, d, 0.28);
  band(a, b, 0, 0.67, 0.709, cornice, 0.28);
  band(a, b, 0, 0.115, 0.723, slate, 0.68);
  mass.loft(base(0.732), base(0.698), 0.67, 0.745, precast, { cap: true, soffit: true });
  const course = [point(a + 0.026, 0.698), point(b - 0.026, 0.698),
    point(b, 0.672), point(b, 0.284), point(a, 0.284), point(a, 0.672)];
  band(a, b, 0.745, 5.94, 0.669, cornice, 0.28);
  for (let j = 0; j < 7; j++) {
    const y = 0.745 + j * 0.74;
    mass.loft(course, course, y, y + 0.724, lintel, { cap: true, soffit: true });
  }
  if (lamp) pierLantern(mass, f, (a + b) / 2);
  mass.loft(base(0.697), base(0.808), 5.925, 6.078, precast);
  band(a, b, 6.078, 6.18, 0.808, lintel, 0.28);
}

// Close both ends of the soffit trays. The braces bear on the pier
// edges, above the display heads and clear of the glazed door leaves.
function hoodReturns(mass, { band, rect }, l, r, outer) {
  for (const side of [-1, 1]) {
    const end = side < 0 ? l : r;
    const x = end + side * 0.028, foot = end + side * 0.104;
    // Fold the roof down over the side fascia. The upstand dies
    // into the pier where the sloping edge crosses the stone face.
    const rake = d => rect(x - 0.039, x + 0.039, d + 0.014, d - 0.114);
    const rise = (4.74 - 3.79) / (1.75 - 0.16);
    mass.loft(rake(1.75), rake(0.31), 3.79, 3.79 + (1.75 - 0.31) * rise, patina, { cap: true });
    band(x - 0.041, x + 0.041, 3.558, 3.79, 1.751, patina, 0.29);
    band(x - 0.046, x + 0.046, 3.546, 3.594, 1.78, slate, 0.29);
    if (side !== outer) continue;
    band(foot - 0.068, foot + 0.068, 2.81, 3.546, 0.759, bronze, 0.684);
    for (const y of [2.841, 3.413]) band(foot - 0.021, foot + 0.021, y, y + 0.042, 0.778, silver, 0.759);
    const brace = (u, d) => rect(u - 0.032, u + 0.032, d + 0.066, d - 0.066);
    mass.loft(brace(foot, 0.755), brace(x, 1.389), 2.933, 3.534, patina, { soffit: true });
    band(x - 0.043, x + 0.043, 3.497, 3.546, 1.504, bronze, 1.231);
  }
  // Flash the top of the standing seams into the panelled spandrel.
  band(l, r, 4.736, 4.834, 0.227, patina, 0.087);
  band(l, r, 4.834, 4.867, 0.244, slate, 0.087);
  const pitch = (r - l) / 4;
  for (let i = 0; i < 4; i++) {
    const a = l + i * pitch;
    band(a + 0.012, a + pitch - 0.012, 4.867, 5.912, 0.129, lintel, 0.085);
  }
}

// Keep the original pitch and projection. Turn the standing seams
// over the folded eave and line the underside with inset panels.
function copperHood(mass, { rect, band }, l, r) {
  mass.loft(rect(l, r, 1.75, 0), rect(l, r, 0.16, 0), 3.79, 4.74, patina, { soffit: true });
  band(l, r, 3.56, 3.8, 1.75, patina, 1.64);
  band(l, r, 3.546, 3.594, 1.784, slate, 1.618);
  band(l, r, 3.737, 3.788, 1.787, patina, 1.718);
  const pitch = (r - l - 0.056) / 6;
  for (let j = 0; j <= 6; j++) {
    const a = l + 0.028 + j * pitch;
    const rib = d => rect(a - 0.018, a + 0.018, d + 0.055, d - 0.008);
    mass.loft(rib(1.75), rib(0.16), 3.79, 4.74, patina, { cap: true });
    band(a - 0.018, a + 0.018, 3.595, 3.79, 1.786, patina, 1.743);
    if (j % 2) {
      const half = pitch - 0.012;
      band(a - half, a + half, 3.678, 3.79, 1.64, cornice, 0.182);
      if (j === 3) {
        band(a - 0.143, a + 0.143, 3.651, 3.678, 1.047, bronze, 0.761);
        band(a - 0.104, a + 0.104, 3.644, 3.651, 1.008, lintel, 0.8);
      }
    }
  }
}

// Project both the glazing and the paving joint onto the same door axis.
function doorAxis({ point, nx }, z) {
  return (z - point(0)[1]) / nx;
}

// Fan the brick-edged flags from the skewed sills to the promenade.
// Keep the last granite course square and full width under the grates.
export function shopLandings(mass, wall, landings, edge, { street, shadows }) {
  const { point, rect } = wall;
  for (const z of shopAprons) {
    const mid = doorAxis(wall, z);
    const end = edge - 0.3, run = end - point(mid, 0.32)[0];
    landings.push({ length: run + 0.3, width: 3.16, at(t, d) {
      if (t >= run) return [end + t - run, z - d];
      const [x, v] = point(mid - d * 1.28 / 1.58, 0.32);
      return [x + (end - x) * t / run, v + (z - d - v) * t / run];
    } });

    // Two ribbed inserts meet below the door stiles. Bevel the bronze
    // frame down to the flags and let a thin shadow fall beyond it.
    const rim = d => rect(mid - 0.98 - d, mid + 0.98 + d, 1.25 + d, 0.39 - d);
    shadows.patch(0, street, 0, 0, [[rim(0), 0.46], [rim(0.065), 0]], 0.002);
    mass.loft(rim(0), rim(-0.018), 0, 0.016, bronze, { cap: true });
    for (const side of [-1, 1]) {
      const x = mid + side * 0.48;
      const strip = (a, b) => rect(x - 0.462, x + 0.462, b, a);
      const bed = strip(0.44, 1.2);
      mass.loft(bed, bed, 0.016, 0.018, tires, { cap: true });
      for (let j = 0; j < 10; j++) {
        const a = 0.45 + j * 0.076;
        mass.loft(strip(a, a + 0.056), strip(a + 0.006, a + 0.05), 0.018, 0.023, slate, { cap: true });
      }
    }
  }
}

export function marketShop(mass, panes, f, l, r, i) {
  const mid = doorAxis(f, shopAprons[i]);
  display(mass, panes, f, l, mid - 1.04, i);
  display(mass, panes, f, r, mid + 1.04, i + 1);
  shopDoors(mass, panes, f, mid, i);
  // On the first bay l is the pier width and r is the bay pitch.
  // Draw the shared piers just once on that grid.
  if (i === 0) {
    for (let j = 0; j <= shopAprons.length; j++) {
      shopPier(mass, f, j * r, j * r + l, j > 0 && j < shopAprons.length);
    }
  }
  // Pair the green hoods on the architectural grid, independently
  // of the offset doors. Suspend the centre joint above the transom.
  const centre = (l + r) / 2;
  f.band(l, r, 3.58, 3.78, 0.72, slate);
  f.band(centre - 0.131, centre + 0.131, 3.58, 6.18, 0.692, precast);
  for (const [a, b, side] of [[l, centre - 0.133, -1], [centre + 0.133, r, 1]]) {
    copperHood(mass, f, a, b);
    hoodReturns(mass, f, a, b, side);
  }
}

// The long brick returns beside the Market porch are blind except for
// a single leaf near the north corner. A course of upright brick caps
// the rustication. The pale base course stops against the door jambs.
function wingCourses(mass, { length: w, band, panel, rect, point }, start, end, door) {
  const { brick, masonry } = FRONTAGE;
  const soldiers = (l, r, y, h, out) => {
    const count = Math.round((r - l) / 0.105), pitch = (r - l) / count;
    band(l, r, y, y + h, out, masonry[0]);
    for (let j = 0; j < count; j++) {
      const u = l + j * pitch;
      panel(u + 0.005, u + pitch - 0.005, y + 0.009, y + h - 0.008, brick[j % 3], out + 0.005);
    }
  };
  soldiers(0, w, 6.82, 0.28, 0.08);
  band(0, w, 6.77, 6.82, 0.066, masonry[2]);
  band(0, w, 17.41, 17.55, 0.092, masonry[0]);
  const runs = door == null ? [[0, w]] : [[0, door - 0.91], [door + 0.91, w]];
  for (const [a, b] of runs) {
    const n = Math.ceil((b - a) / 1.55);
    for (let i = 0; i < n; i++) {
      const l = a + i * (b - a) / n, r = a + (i + 1) * (b - a) / n - 0.012;
      // Take the end stones to the true bisector of each turn,
      // leaving the same mortar joint as on the straight run.
      const block = d => {
        const left = t => i === 0 && a === 0 ? start(t) : point(l, t);
        const right = t => i === n - 1 && b === w ? end(t) : point(r, t);
        return [left(d), right(d), right(0.044), left(0.044)];
      };
      mass.loft(block(0.108), block(0.108), 0.702, 0.762, cornice, { soffit: true });
      mass.loft(block(0.137), block(0.137), 0.762, 0.964, lintel, { soffit: true });
      mass.loft(block(0.144), block(0.082), 0.964, 1.04, precast, { cap: true });
    }
  }
  if (door == null) return;
  const l = door - 0.67, r = door + 0.67;
  band(l, r, 0.018, 2.45, 0.112, recess);
  band(l + 0.058, r - 0.058, 0.053, 2.38, 0.127, bronze, 0.108);
  for (const x of [l - 0.24, r]) {
    band(x, x + 0.24, 0, 2.45, 0.15, masonry[2]);
    for (let i = 0; i < 28; i++) {
      const y = i * 0.0875;
      band(x, x + 0.24, y, y + 0.08, 0.232, brick[i % 3], 0.137);
    }
  }
  soldiers(l - 0.24, r + 0.24, 2.45, 0.25, 0.232);
  band(l, r, 2.41, 2.45, 0.207, slate);
  for (const y of [0.29, 1.12, 2.03]) band(l + 0.04, l + 0.076, y, y + 0.13, 0.155, silver, 0.12);
  band(r - 0.26, r - 0.12, 0.93, 1.04, 0.156, slate, 0.12);
  band(r - 0.31, r - 0.16, 0.97, 1.006, 0.2, silver, 0.151);
  mass.loft(rect(l, r, 0.39, 0.09), rect(l, r, 0.21, 0.09), 0, 0.053, cornice, { cap: true });
}

// Run the folds perpendicular to each eave. The short returns by the
// porch have offset ends, so clip both ends of each fold to the hips.
function standingSeams(mass, [a, b], [c, d], run, eave, peak) {
  const { rect, length } = face(mass, a, b);
  const along = ([x, z]) => ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / length;
  const left = along(c), right = along(d) - length;
  const start = Math.min(0, left), end = length + Math.max(0, right);
  const count = Math.ceil((end - start) / 0.62);
  for (let j = 0; j < count; j++) {
    const x = start + (j + 0.5) * (end - start) / count;
    let lo = 0, hi = 1;
    if (left > 0) hi = Math.min(hi, x / left);
    if (left < 0) lo = Math.max(lo, x / left);
    if (right < 0) hi = Math.min(hi, (x - length) / right);
    if (right > 0) lo = Math.max(lo, (x - length) / right);
    if (hi - lo < 0.04) continue;
    const fold = t => rect(x - 0.021, x + 0.021, 0.076 - run * t, -0.014 - run * t);
    mass.loft(fold(lo), fold(hi), eave + (peak - eave) * lo, eave + (peak - eave) * hi,
      FRONTAGE.roofs[1], { cap: true });
  }
}

// Use the same angle bisectors for the stone base and the roof.
function mitres(line) {
  const normals = line.slice(1).map(([x, z], i) => {
    const dx = x - line[i][0], dz = z - line[i][1], length = Math.hypot(dx, dz);
    return [dz / length, -dx / length];
  });
  return line.map(([x, z], i) => {
    const [a, b] = normals[i - 1] ?? normals[i], [u, v] = normals[i] ?? normals[i - 1];
    const scale = 1 / (1 + a * u + b * v);
    return d => [x + d * (a + u) * scale, z + d * (b + v) * scale];
  });
}

// One mitre through the stone cornice and the pitched metal apron.
// Return the inside edge so the membrane stops behind the ridge.
export function marketRoofEdge(mass, line, eave, peak) {
  const joints = mitres(line);
  const nose = 0.59, crest = -2.94, heel = -3.16;
  for (let i = 1; i < line.length; i++) {
    const left = joints[i - 1], right = joints[i];
    const strip = (outer, inner) => [left(outer), right(outer), right(inner), left(inner)];
    const bottom = strip(nose, heel), top = strip(crest, heel);
    mass.loft(bottom, top, eave, peak, FRONTAGE.roofs[2], { cap: true, soffit: true });
    standingSeams(mass, bottom, top, nose - crest, eave, peak);
    if (i > 1) {
      const hip = face(mass, bottom[0], top[0]);
      const flashing = t => hip.rect(t - 0.14, t + 0.06, 0.086, -0.086);
      mass.loft(flashing(0), flashing(hip.length), eave, peak, FRONTAGE.roofs[0], { cap: true });
    }
    mass.block(strip(crest + 0.05, heel - 0.04), {
      base: peak - 0.015, top: peak + 0.085, tone: lintel, roof: FRONTAGE.roofs[2], edges: false,
    });
    const section = d => strip(d, 0);
    const course = (y, h, a, b, tone) =>
      mass.loft(section(a), section(b), y, h, tone, { cap: true, soffit: true });
    // Return the bevel of the clerestory belt through the same
    // mitres as the roof. The lower lip shades the brick underneath.
    course(15.71, 15.78, 0.055, 0.14, cornice);
    course(15.78, 16.04, 0.158, 0.158, lintel);
    course(16.04, 16.13, 0.158, 0.058, precast);
    // Two projecting courses below the broad canted stone face.
    course(18.55, 18.69, 0.085, 0.24, precast);
    course(18.69, 18.82, 0.26, 0.26, lintel);
    course(18.82, 18.93, 0.213, 0.264, cornice);
    course(18.93, 19.87, 0.27, 0.537, precast);
    const { length, panel, band, rect } = face(mass, line[i - 1], line[i]);
    // A folded metal drip projects beyond the first standing seam.
    mass.loft(strip(0.702, 0.6), strip(0.735, 0.55), eave - 0.053, eave,
      FRONTAGE.roofs[1], { soffit: true });
    mass.loft(strip(0.735, 0.55), strip(0.592, 0.46), eave, eave + 0.061,
      FRONTAGE.roofs[2], { cap: true });
    const slabs = Math.ceil(length / 2.4);
    for (let j = 1; j < slabs; j++) {
      const x = j * length / slabs;
      panel(x - 0.012, x + 0.012, 15.78, 16.04, cornice, 0.163);
      const joint = d => rect(x - 0.014, x + 0.014, d + 0.008, d - 0.012);
      mass.loft(joint(0.27), joint(0.537), 18.93, 19.87, cornice);
    }
    course(19.87, 19.96, 0.556, 0.584, cornice);
    course(19.96, 20.14, 0.653, 0.653, lintel);
    course(20.14, 20.215, 0.682, 0.615, silver);

    // A shallow row of upright brick beneath the stone shadow line.
    const count = Math.round(length / 0.135);
    band(0, length, 18.19, 18.55, 0.043, FRONTAGE.masonry[2]);
    for (let j = 0; j < count; j++) {
      panel(j * length / count + 0.006, (j + 1) * length / count - 0.006,
        18.204, 18.544, FRONTAGE.masonry[j % 3 ? 0 : 1], 0.054);
    }
  }
  return joints.map(at => at(heel));
}

// The upper triplet shares a deep, pitched stone sill. Slim meeting
// stiles continue above the transoms into the three pairs of high lights.
function highWindows(mass, { band, rect }, mid) {
  const sill = 12.5, head = 15.78, wall = -6.6;
  const course = (half, d) => rect(mid - half, mid + half, wall + d, wall - 0.14);
  mass.loft(course(4.66, 0.18), course(4.79, 0.34), sill - 0.65, sill - 0.48, cornice, { soffit: true });
  mass.loft(course(4.79, 0.34), course(4.79, 0.34), sill - 0.48, sill - 0.16, precast);
  mass.loft(course(4.85, 0.44), course(4.8, 0.135), sill - 0.16, sill + 0.026, lintel,
    { cap: true, soffit: true });
  for (const x of [mid - 3.14, mid, mid + 3.14]) {
    for (const u of [x - 1.09, x, x + 1.09]) {
      band(u - 0.043, u + 0.043, sill, head - 0.16, wall - 0.146, lintel, wall - 0.36);
    }
    band(x - 1.16, x + 1.16, head - 1, head - 0.88, wall - 0.104, lintel, wall - 0.36);
    band(x - 1.39, x + 1.39, head - 0.21, head + 0.095, wall + 0.24, precast, wall - 0.37);
    band(x - 1.44, x + 1.44, head + 0.095, head + 0.158, wall + 0.31, lintel, wall - 0.08);
  }
}

// The middle roof dies into the two hips, then steps back between
// the brick wings. Intersect the pitches so the last short pans run
// all the way to each valley instead of ending on a vertical cheek.
function connectingRoof(mass, { length, rect, band, point }, l, r) {
  const low = 7.46, high = 10.54, nose = -2.105, back = -6.6, shoulder = -5.1;
  const pitch = (high - low) / (nose - back);
  const height = d => low + (nose - d) * pitch;
  const rise = height(shoulder) - low;
  const left = l + 0.24, right = r - 0.24;
  // From the inner eave to the square lantern, in plan per metre of rise.
  const north = (l / 2 + 0.24 - 0.62) / 2.48;
  const south = ((length - r) / 2 + 0.24 - 0.62) / 2.48;
  const pan = (a, b, d) => rect(a, b, d, d - 0.12);
  mass.loft(pan(left - 0.09, right + 0.09, nose),
    pan(left - rise * north, right + rise * south, shoulder),
    low, height(shoulder), silver);
  mass.loft(pan(l - 0.04, r + 0.04, shoulder), pan(l - 0.04, r + 0.04, back),
    height(shoulder), high, silver, { cap: true });

  const count = Math.round((right - left) / 0.61), spacing = (right - left) / count;
  const seam = (x, d, end) => {
    const fold = t => rect(x - 0.025, x + 0.025, t + 0.083, t - 0.021);
    mass.loft(fold(d), fold(end), height(d), height(end), FRONTAGE.roofs[1], { cap: true });
  };
  for (let i = 0; i <= count; i++) seam(left + i * spacing, nose, back);
  for (const [x, slope, mid] of [[left, -north, l / 2], [right, south, (length + r) / 2]]) {
    // Behind the diagonal hip the roof falls away again. Fold a
    // triangular pan down to that rear pitch to close the open cheek.
    const end = x + rise * slope;
    const fold = (u, v, d) => {
      const a = point(u, d), b = point(v, shoulder - 0.04);
      const c = point(v, shoulder - 0.16), e = point(u, d - 0.12);
      return slope < 0 ? [b, a, e, c] : [a, b, c, e];
    };
    mass.loft(fold(x, mid, nose), fold(end, end + 0.01 * slope, shoulder),
      low, height(shoulder), silver);
    const valley = (t, d) => pan(t - 0.085, t + 0.085, d + 0.12);
    mass.loft(valley(x, nose), valley(end, shoulder), low, height(shoulder), FRONTAGE.roofs[0], { cap: true });
    for (let i = 1; i * spacing < rise * Math.abs(slope) - 0.1; i++) {
      const h = i * spacing / Math.abs(slope);
      seam(x + h * slope, nose - h / pitch, shoulder);
    }
  }
  band(l, r, high, high + 0.22, back + 0.084, FRONTAGE.roofs[1], back - 0.06);
  band(l, r, high + 0.19, high + 0.27, back + 0.145, silver, back - 0.06);
}

// The two hips finish in small, square blocks with faceted stone
// panels. Fold the corner flashing up from each eave to its block.
function porchHip(mass, f, l, r) {
  const mid = (l + r) / 2, depth = -2.485;
  const square = (t, d, w) => f.rect(t - w, t + w, d + w, d - w);
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const toe = square(s < 0 ? l - 0.24 : r + 0.24, depth + side * 2.855, 0.068);
      const head = square(mid + s * 0.62, depth + side * 0.62, 0.068);
      mass.loft(toe, head, 7.46, 9.94, FRONTAGE.roofs[0], { cap: true });
    }
  }
  const block = square(mid, depth, 0.59);
  mass.loft(square(mid, depth, 0.71), block, 9.93, 10.044, lintel, { soffit: true });
  for (let i = 0; i < 4; i++) {
    const { band, rect } = face(mass, block[i], block[(i + 1) % 4]);
    band(0.12, 1.06, 10.052, 10.99, 0.052, FRONTAGE.roofs[2]);
    for (const x of [0.155, 0.612]) {
      for (const y of [10.087, 10.544]) {
        const rim = rect(x, x + 0.413, 0.071, 0.045);
        const crease = rect(x + 0.196, x + 0.217, 0.208, 0.045);
        mass.loft(rim, crease, y, y + 0.206, precast);
        mass.loft(crease, rim, y + 0.206, y + 0.413, lintel, { cap: true });
      }
    }
  }
  mass.loft(square(mid, depth, 0.67), square(mid, depth, 0.55), 11.22, 11.3, precast, { cap: true });
}

// Turn the front courses around the exposed ends of the pavilions.
// The inner returns stop over the recessed colonnade. On the outer
// ends the whole side of the fascia is visible from the street.
function porchReturns(mass, arcade, l, r) {
  for (const [x, sign] of [[l, -1], [r, 1]]) {
    const inner = x > 0 && x < arcade.length;
    const end = inner ? -2.46 : -5.1;
    const a = arcade.point(x, end), b = arcade.point(x);
    const { length, band } = sign < 0 ? face(mass, a, b) : face(mass, b, a);
    const count = inner ? 1 : 2;
    for (let j = 0; j < count; j++) {
      band(j * length / count + 0.008, (j + 1) * length / count - 0.008,
        5.82, 6.56, 0.062, lintel, -0.05);
    }
    band(-0.04, length + 0.04, 5.68, 5.81, 0.085, precast, -0.08);
    band(-0.09, length + 0.09, 6.57, 6.69, 0.125, lintel, -0.08);
    if (!inner) continue;
    // Close the plain backing at the two recessed corners with
    // running bond. The half bricks turn alternately at each arris.
    const corner = face(mass, arcade.point(x, sign < 0 ? -6.6 : -5.1),
      arcade.point(x, sign < 0 ? -5.1 : -6.6));
    const brick = [0.91, 1, 1.07, 0.96, 1.03].map(k => new Color(FRONTAGE.brick[0]).multiplyScalar(k));
    for (let row = 0; row < 49; row++) {
      const y = row * 4.3 / 49;
      for (let i = 0; i < 8; i++) {
        const u = (i - 0.5 * (row % 2)) * 0.22;
        if (u >= corner.length) break;
        corner.panel(Math.max(0, u) + 0.004, Math.min(corner.length, u + 0.22) - 0.004,
          y, y + 0.08, brick[(i * 7 + row * 3 + i * row) % brick.length], 0.018);
      }
    }
  }
}

// Continue the folded cornice around both projecting porches.
// The soffit panels and capital mouldings share the column axes.
function porchBays(mass, f, lEdge, rEdge, axes, front, back) {
  const { rect, band } = f;
  for (const x of axes) {
    const box = w => rect(x - w, x + w, front - 0.52 + w, front - 0.52 - w);
    // Slender corner fillets and a stepped neck turn the light along
    // the shafts. All four faces stay within the original square foot.
    const shaft = box(0.38);
    for (let i = 0; i < 4; i++) {
      const side = face(mass, shaft[i], shaft[(i + 1) % 4]);
      side.band(0.043, 0.717, 0.68, 5.21, 0.008, lintel, -0.05);
    }
    mass.loft(box(0.394), box(0.394), 5.21, 5.26, cornice, { soffit: true });
    mass.loft(box(0.409), box(0.409), 5.26, 5.32, precast, { cap: true, soffit: true });
    mass.loft(box(0.39), box(0.46), 5.32, 5.49, lintel, { soffit: true });
    mass.loft(box(0.47), box(0.387), 0.55, 0.68, precast, { soffit: true, cap: true });
    band(x - 0.415, x + 0.415, 0.14, 0.51, front - 0.041, FRONTAGE.roofs[2], front - 0.09);
  }
  for (let i = 1; i < axes.length; i++) {
    const a = axes[i - 1], b = axes[i];
    const left = i === 1 ? lEdge : a, right = i === axes.length - 1 ? rEdge : b;
    band(left + 0.008, right - 0.008, 5.82, 6.56, front + 0.061, lintel, front);
    // Wrap the pale trim into the display reveals. The doors occupy
    // the wider central opening and carry their own frame.
    if (front === 0 || i !== 2) {
      const start = a + 0.68, end = b - 0.68;
      for (let j = 0; j <= 3; j++) {
        const u = start + (end - start) * j / 3;
        band(u - 0.054, u + 0.054, 0.54, 4.3, back - 0.275, lintel, back - 0.44);
      }
      // Recess the glass behind a continuous stone lining and rake
      // the sill out over the brick base, including both end horns.
      for (const x of [start, end]) {
        band(x - 0.071, x + 0.071, 0.54, 4.3, back + 0.064, precast, back - 0.36);
      }
      const sill = d => rect(start - 0.14, end + 0.14, back + d, back - 0.42);
      mass.loft(sill(0.21), sill(0.21), 0.41, 0.53, cornice, { soffit: true });
      mass.loft(sill(0.21), sill(0.058), 0.53, 0.61, lintel, { cap: true });
      band(start - 0.21, end + 0.21, 4.59, 4.68, back + 0.29, precast, back - 0.04);
      mass.loft(rect(start - 0.24, end + 0.24, back + 0.325, back - 0.04),
        rect(start - 0.24, end + 0.24, back + 0.14, back - 0.04), 4.68, 4.77, lintel, { cap: true });
    }
    const l = a + 0.42, r = b - 0.42;
    band(l, r, 5.588, 5.66, front - 0.81, cornice, back);
    band(l + 0.09, r - 0.09, 5.574, 5.6, front - 0.91, lintel, back + 0.11);
    const d = (front + back - 0.82) / 2;
    for (const x of [l + 0.27 * (r - l), r - 0.27 * (r - l)]) {
      band(x - 0.147, x + 0.147, 5.542, 5.59, d + 0.147, slate, d - 0.147);
      band(x - 0.113, x + 0.113, 5.533, 5.55, d + 0.113, FRONTAGE.shop, d - 0.113);
    }
  }
}

export function marketPorch(mass, ring, door) {
  const arcade = face(mass, ring[10], ring[15]);
  const w = arcade.length, a = 10.7, b = w - 10.6, mid = (a + b) / 2;
  highWindows(mass, arcade, mid);
  connectingRoof(mass, arcade, a, b);
  for (const [l, r, front, back, axes] of [
    [0, a, 0, -5.1, [0.58, a / 2, a - 0.58]],
    [a, b, -2.52, -6.6, [a + 0.55, mid - 3.38, mid + 3.38, b - 0.55]],
    [b, w, 0, -5.1, [b + 0.58, (b + w) / 2, w - 0.58]],
  ]) {
    porchBays(mass, arcade, l, r, axes, front, back);
    if (front === 0) {
      porchHip(mass, arcade, l, r);
      porchReturns(mass, arcade, l, r);
    }
    const eave = (over, depth) => arcade.rect(l - over, r + over, front + depth, back - over);
    mass.loft(eave(0.052, 0.062), eave(0.25, 0.36), 6.69, 7.23, cornice, { soffit: true });
    arcade.band(l - 0.28, r + 0.28, 7.34, 7.41, front + 0.408, silver, back - 0.25);
  }
  const wings = [
    [...ring.slice(6, 10), arcade.point(0, -5.1)],
    [arcade.point(w, -5.1), ...ring.slice(16, 20)],
  ];
  for (const line of wings) {
    const cuts = mitres(line);
    for (let i = 1; i < line.length; i++) {
      const wall = face(mass, line[i - 1], line[i]);
      wingCourses(mass, wall, cuts[i - 1], cuts[i], line[i - 1] === ring[8] ? door : null);
    }
  }
}

// The deck steps up over the paired arches. Pick up the same grid as
// the shops below and return the stone cap at both changes of height.
export function shopParapet(mass, gate, garage) {
  const wall = face(mass, gate.turn, garage.ring[9]);
  const { length: w, band, rect } = wall;
  const pier = 1.12, pitch = (w - pier) / shopAprons.length;
  const low = garage.top + 0.84, high = garage.top + 1.66, foot = 8.16;
  for (const [l, r, cap] of [[0, pitch, low], [pitch, w - pitch, high], [w - pitch, w, low]]) {
    const start = cap === high ? l - 0.1 : l, end = cap === high ? r + 0.1 : r;
    band(l, r, cap - 1.32, cap - 1.19, 0.51, cornice, 0.38);
    const cuts = Math.round((r - l) / 1.48);
    for (let j = 0; j < cuts; j++) {
      const a = l + j * (r - l) / cuts, b = l + (j + 1) * (r - l) / cuts;
      band(a + 0.01, b - 0.01, cap - 1.18, cap - 0.59, 0.461, precast, 0.4);
    }
    band(start, end, cap - 0.59, cap - 0.48, 0.58, lintel, 0.37);
    mass.loft(rect(start, end, 0.58, 0.35), rect(start, end, 0.81, 0.35),
      cap - 0.48, cap - 0.2, cornice, { soffit: true });
    band(start, end, cap - 0.2, cap + 0.06, 0.86, lintel, -1.29);
    band(start, end, cap + 0.06, cap + 0.12, 0.88, silver, -1.31);
  }
  for (let i = 0; i <= shopAprons.length; i++) {
    const x = i * pitch, mid = x + pier / 2;
    const inner = i > 0 && i < shopAprons.length;
    const head = (inner ? high : low) - 1.32;
    // The shafts stand proud of the panel edges. The smaller square
    // recesses in the capitals hold round, unlettered stone bosses.
    const plinth = d => rect(x - d, x + pier + d, 0.37 + d, 0.26);
    mass.loft(plinth(0.01), plinth(0.105), 6.85, 7.16, precast, { soffit: true });
    band(x - 0.105, x + pier + 0.105, 7.16, foot - 0.28, 0.475, lintel, 0.26);
    band(x - 0.15, x + pier + 0.15, foot - 0.28, foot, 0.52, cornice, 0.24);
    band(x, x + pier, foot, head - 1.32, 0.32, cornice, 0.27);
    const lift = (head - 1.32 - foot) / 6;
    for (let j = 0; j < 6; j++) {
      const y = foot + j * lift;
      // Leave two shadowed channels in the face of each shaft.
      for (const [a, b] of [[-0.52, -0.326], [-0.244, 0.244], [0.326, 0.52]]) {
        band(mid + a, mid + b, y + 0.01, y + lift - 0.01, 0.396, lintel, 0.3);
      }
    }
    mass.loft(rect(x, x + pier, 0.4, 0.28), rect(x - 0.09, x + pier + 0.09, 0.56, 0.28),
      head - 1.32, head - 1.08, precast, { soffit: true });
    band(x - 0.09, x + pier + 0.09, head - 1.08, head, 0.57, lintel, 0.23);
    band(mid - 0.43, mid + 0.43, head - 0.97, head - 0.11, 0.58, cornice, 0.56);
    const slice = k => {
      const d = 0.36 * Math.sqrt(1 - (k / 5.02) ** 2);
      return rect(mid - d, mid + d, 0.66 + d * 0.22, 0.57);
    };
    for (let j = -5; j < 5; j++) {
      const y = head - 0.54 + j * 0.072;
      mass.loft(slice(j), slice(j + 1), y, y + 0.072, precast, { cap: j === 4, soffit: j === -5 });
    }
    if (i === shopAprons.length) break;
    const l = x + pier, r = x + pitch;
    // The open screen above each canopy has four rows of lights.
    // Recess the bars behind both lips of the projecting water table.
    for (const y of [6.6, 7.46]) band(l, r, y - 0.062, y + 0.062, -0.18, lintel, -0.46);
    // The two vent panels share a stone mullion above the canopy split.
    const centre = (l + r) / 2;
    band(centre - 0.21, centre + 0.21, 6.18, foot, 0.19, precast, -0.49);
    band(centre - 0.29, centre + 0.29, foot - 0.27, foot, 0.358, lintel, -0.22);
    band(l, r, 6.18, 6.29, 0.29, precast, -0.51);
    mass.loft(rect(l, r, 0.44, -0.51), rect(l, r, 0.31, -0.51), 6.29, 6.38, lintel, { cap: true });
    band(l, r, foot - 0.1, foot, 0.37, lintel, 0.24);
    if (i === 1 || i === 2) archTrim(mass, wall, (l + r) / 2, (r - l) / 2 - 0.95, garage.top - 2.72);
    else panelField(mass, wall, l, r, foot, low - 1.67);
  }
}

// Each square of green glass sits at the back of a splayed stone
// surround. Use the six joints of the existing precast backing.
function panelField(mass, { band, rect, panel }, l, r, sill, head) {
  const rise = (head - sill) / 6;
  const mid = (l + r) / 2;
  // A narrow projecting panel divides the two files of green insets.
  band(mid - 0.44, mid + 0.44, sill, head, -0.29, cornice, -0.56);
  for (let j = 0; j < 6; j++) {
    const y = sill + j * rise;
    band(mid - 0.385, mid + 0.385, y + 0.014, y + rise - 0.014, -0.154, lintel, -0.31);
  }
  band(mid - 0.55, mid + 0.55, sill, sill + 0.21, 0.21, precast, -0.41);
  for (const x of [l, r - 0.32]) {
    band(x, x + 0.32, sill, head, -0.16, cornice, -0.55);
    band(x + 0.055, x + 0.265, sill, head, -0.09, lintel, -0.18);
  }
  for (const x of [l + 1.94, r - 1.94]) {
    for (let j = 0; j < 6; j++) {
      const y = sill + (j + 0.5) * rise;
      const cut = d => rect(x - d, x + d, -0.385, -0.53);
      for (const sign of [-1, 1]) {
        const u = x + sign * 0.256;
        band(u - 0.058, u + 0.058, y - 0.2, y + 0.2, -0.385, lintel, -0.53);
      }
      mass.loft(cut(0.314), cut(0.198), y - 0.31, y - 0.2, precast, { cap: true });
      mass.loft(cut(0.198), cut(0.314), y + 0.2, y + 0.31, lintel, { soffit: true });
      panel(x - 0.152, x + 0.152, y - 0.152, y + 0.152, slate, -0.47, patina);
    }
  }
}

// Trace the parabola of the glass-block openings. At the crown the
// two halves meet beneath the projecting trapezoidal keystone.
function archTrim(mass, { band, rect }, x, half, spring) {
  const rise = 2.02, innerRise = rise - 0.09;
  for (const side of [-1, 1]) {
    const jamb = x + side * (half + 0.08);
    // Turn the dressed blocks back to the glass, leaving a continuous
    // backing behind the narrow horizontal mortar joints.
    band(jamb - 0.17, jamb + 0.17, 8.47, spring - 0.32, 0.17, cornice, -0.81);
    const course = (spring - 0.39 - 8.53) / 9;
    for (let j = 0; j < 9; j++) {
      const y = 8.53 + j * course;
      band(jamb - 0.183, jamb + 0.183, y + 0.012, y + course - 0.012, 0.253, lintel, -0.795);
    }
    // Upright bricks finish the red spandrels at the sill and impost.
    const brick = x + side * (half + 0.62);
    for (const y of [8.54, spring - 0.28]) {
      for (let j = -2; j <= 2; j++) {
        const u = brick + j * 0.111;
        band(u - 0.05, u + 0.05, y, y + 0.265, -0.021, FRONTAGE.masonry[j % 2 ? 0 : 2], -0.09);
      }
    }
    band(jamb - 0.32, jamb + 0.32, spring - 0.39, spring - 0.25, 0.35, cornice, 0.11);
    band(jamb - 0.36, jamb + 0.36, spring - 0.25, spring, 0.398, lintel, 0.11);
    const section = y => {
      const inner = (half - 0.09) * Math.sqrt(Math.max(0, 1 - y / innerRise));
      const outer = (half + 0.25) * Math.sqrt(1 - y / (rise + 0.25));
      return side > 0 ? rect(x + inner, x + outer, 0.238, 0.12)
        : rect(x - outer, x - inner, 0.238, 0.12);
    };
    const height = i => i <= 16 ? innerRise * (1 - (1 - i / 16) ** 2)
      : innerRise + (i - 16) * 0.04;
    for (let i = 0; i < 24; i++) {
      const a = height(i), b = height(i + 1);
      mass.loft(section(a), section(b), spring + a, spring + b, precast);
    }
  }
  const key = d => rect(x - d, x + d, 0.425, 0.104);
  mass.loft(key(0.21), key(0.38), spring + rise - 0.24, spring + rise + 0.32, lintel,
    { cap: true, soffit: true });
  mass.loft(rect(x - half - 0.34, x + half + 0.34, 0.42, -0.74),
    rect(x - half - 0.34, x + half + 0.34, 0.25, -0.74), 8.38, 8.53, lintel, { cap: true });
}
