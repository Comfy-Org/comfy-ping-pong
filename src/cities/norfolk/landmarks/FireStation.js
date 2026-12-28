import { IcosahedronGeometry } from 'three';
import { FRONTAGE, hedge, leafTints, planting } from '../materials.js';
import { building } from '../plan.js';
import { curb } from '../PlazaApproach.js';
import { engineApron } from '../props/SaintPaulsApron.js';
import { edgeFrame } from './Frontage.js';
import { STREET } from './Podium.js';
import { around, brickFace, face } from './StreetFront.js';

export const stationId = 407402677;
const { masonry, lintel, slate, silver, exchangeStone, cornice, windows, officeGlass, recess } = FRONTAGE;
const brick = masonry[0], base = 2.56;

// Distances along the boulevard from the Wood Street corner, then
// back towards the parking court. The apron is at negative depth.
function axes(ring) {
  return edgeFrame(ring[7], ring[2]).point;
}

// Standing seams run up each slope and stop at the hips. The lower
// roof runs back from the engines, the steeper one over the offices.
function hip(mass, p, l, r, front, back, y, rise) {
  const outline = d => [p(l + d, back - d), p(r - d, back - d), p(r - d, front + d), p(l + d, front + d)];
  const run = Math.min(r - l, back - front) / 2 - 0.12;
  const eaves = outline(0);
  mass.block(eaves, { base: y - 0.26, top: y, tone: silver, soffit: true, edges: false });
  mass.loft(eaves, outline(run), y, y + rise, windows[3], { cap: true });
  mass.block(outline(run - 0.07), { base: y + rise, top: y + rise + 0.13, tone: silver, edges: false });
  around(mass, eaves, ({ length, rect, band }) => {
    band(0, length, y - 0.09, y + 0.07, 0.045, lintel, -0.05);
    const n = Math.ceil(length / 0.78);
    for (let j = 1; j < n; j++) {
      const x = length * j / n, d = Math.min(x, length - x, run);
      const seam = at => rect(x - 0.025, x + 0.025, 0.055 - at, -0.07 - at);
      mass.loft(seam(0), seam(d), y + 0.045, y + 0.045 + rise * d / run, silver, { cap: true });
    }
  });
}

// Reflect the same surroundings as the downtown glass. The garage
// doors have silver sections, with a dark reveal behind each frame.
function glazing(glass, { point, band }, l, r, low, high, cols, rows, d) {
  const dx = (r - l) / cols, dy = (high - low) / rows;
  band(l, r, low, high, d, silver, d - 0.13);
  for (let j = 0; j < cols; j++) {
    const x = l + j * dx;
    const a = point(x + 0.035), b = point(x + dx - 0.035);
    for (let k = 0; k < rows; k++) {
      const y = low + k * dy;
      glass.panel(a, b, y + 0.04, y + dy - 0.04, k ? windows[2] : recess,
        d + 0.024, officeGlass[(j + 2 * k) % 4]);
    }
  }
}

function masonryPanel(bricks, f, l, r, y, h, d = 0, back = -0.83) {
  f.band(l, r, y, h, d, brick, back);
  brickFace(bricks, f.point(l, d), f.point(r, d), h, brick, y,
    { scale: 0.96, offset: f.length - r, rise: y - base });
}

// Panel joints in the pale plinth carry through from the door piers
// onto the longer walls. Keep the reveals behind the brick insets.
function plinth(f, l, r, back) {
  f.band(l, r, 0, base, 0.06, exchangeStone, back);
  const n = Math.max(1, Math.round((r - l) / 1.36));
  for (let i = 1; i < n; i++) {
    const x = l + i * (r - l) / n;
    f.panel(x - 0.012, x + 0.012, 0, base, silver, 0.069);
  }
  f.panel(l, r, 1.26, 1.285, silver, 0.069);
}

// The aluminium rails cast narrow shadows into the glazed sections.
// Return the white head flashing around the guides at the jambs.
function apronDoor({ band, panel }, l, r) {
  for (const x of [l + 0.065, r - 0.065]) {
    band(x - 0.065, x + 0.065, 0.07, 4.93, -0.22, slate, -0.46);
    band(x - 0.046, x + 0.046, 0.07, 4.93, -0.18, silver, -0.23);
  }
  for (let i = 1; i < 7; i++) {
    const y = 0.09 + i * 0.68;
    band(l + 0.12, r - 0.12, y - 0.053, y + 0.047, -0.339, silver, -0.416);
    panel(l + 0.12, r - 0.12, y - 0.048, y - 0.023, slate, -0.332);
  }
  band(l + 0.12, r - 0.12, 0.07, 0.144, -0.31, recess, -0.416);
  band(l + 0.12, r - 0.12, 0.144, 0.225, -0.318, silver, -0.418);
  band(l - 0.22, r + 0.22, 4.935, 5.28, 0.51, silver, 0.46);
  band(l - 0.23, r + 0.23, 5.242, 5.304, 0.553, lintel, -0.1);
  band(l, r, 4.895, 4.937, 0.495, slate, 0.421);
}

function bays(bricks, glass, f, count, eave, boulevard) {
  const { length: w, band } = f;
  const span = w / count, half = Math.min(2.33, span / 2 - 0.74);
  masonryPanel(bricks, f, 0, w, 4.93, eave);
  let last = 0;
  for (let i = 0; i <= count; i++) {
    const x = span * (i + 0.5), l = x - half, r = x + half;
    const end = i === count ? w : l;
    plinth(f, last, end, -0.85);
    masonryPanel(bricks, f, last, end, base, 4.93);
    const mid = (last + end) / 2;
    masonryPanel(bricks, f, mid - 0.28, mid + 0.28, 1.78, 2.34, 0.078, 0.04);
    if (i === count) break;
    band(l, r, 0, 4.93, -0.47, recess, -0.84);
    glazing(glass, f, l + 0.09, r - 0.09, 0.09, 4.85, 5, 7, -0.41);
    band(l, r, 0, 0.07, 0.05, cornice, -0.55);
    band(l - 0.21, r + 0.21, 4.93, 5.27, 0.49, lintel, -0.48);
    if (boulevard) apronDoor(f, l, r);
    last = r;
  }
}

// On the Wood lawn the pale wall panels turn into a deep aluminium
// surround. Keep the glazed transom above the two opening leaves.
function lawnEntry(glass, f, a, b) {
  const { band, panel } = f;
  const l = 14.06, r = 16.72, mid = (l + r) / 2;
  plinth(f, a, l, 0);
  plinth(f, r, b, 0);
  band(l, r, 0, 2.44, 0.023, recess);
  glazing(glass, f, l + 0.08, r - 0.08, 0.13, 2.09, 2, 1, 0.04);
  glazing(glass, f, l + 0.08, r - 0.08, 2.11, 2.42, 2, 1, 0.04);
  band(l, r, 0, 0.038, 0.29, cornice);
  band(l, r, 0.038, 0.18, 0.093, silver);
  band(l, r, 2.06, 2.145, 0.13, silver);
  band(l, r, 2.41, 2.47, 0.16, slate);
  for (const s of [-1, 1]) {
    const jamb = mid + s * 1.29, stile = mid + s * 0.032;
    band(jamb - 0.05, jamb + 0.05, 0.038, 2.41, 0.16, silver);
    band(stile - 0.026, stile + 0.026, 0.18, 2.06, 0.095, silver);
    const x = mid + s * 0.15;
    for (const y of [0.82, 1.32]) band(x - 0.018, x + 0.018, y, y + 0.035, 0.17, silver, 0.044);
    band(x - 0.018, x + 0.018, 0.82, 1.355, 0.204, lintel, 0.17);
  }
  // Fold the canopy edge over a shadow gap and return the two ribs
  // under the soffit above the jambs.
  band(l - 0.42, r + 0.42, 2.59, 2.8, 1.87, silver);
  panel(l - 0.42, r + 0.42, 2.61, 2.66, slate, 1.877);
  band(l - 0.46, r + 0.46, 2.77, 2.83, 1.91, lintel);
  for (const t of [l, r]) band(t - 0.06, t + 0.06, 2.48, 2.59, 1.74, slate);
}

// Break the long Wood Street elevation at the actual side drive.
// Paired lights sit between broad masonry piers on the two wings.
function sideWall(bricks, glass, f, end, door, entrance) {
  const { length: w, band } = f;
  const a = door === 'first' ? 3.1 : 0;
  const b = door === 'last' ? w - 3.1 : w;
  if (door) {
    const l = door === 'first' ? 0 : b;
    glazing(glass, f, l, l + 3.1, 0.04, 4.63, 3, 6, 0.035);
    band(l, l + 3.1, 4.63, 4.92, 0.72, lintel);
  }
  if (entrance) lawnEntry(glass, f, a, b);
  else plinth(f, a, b, 0);
  brickFace(bricks, f.point(0), f.point(w), end, brick, base);
  band(a, b, base - 0.12, base, 0.14, lintel);
  const n = Math.round((b - a) / 7);
  for (let j = 0; j < n; j++) {
    const x = a + (b - a) * (j + 0.5) / n;
    const half = Math.min(2.21, (b - a) / (2 * n) - 0.74);
    if (!entrance || Math.abs(x - 15.4) > 4) {
      for (const s of [-1, 1]) {
        const t = x + s * 0.48;
        masonryPanel(bricks, f, t - 0.34, t + 0.34, 1.36, 2.06, 0.074, 0.04);
      }
    }
    glazing(glass, f, x - half, x + half, 3.04, 5.12, 5, 2, 0.057);
    if (entrance) {
      for (let i = 1; i < 5; i++) {
        const t = x - half + i * 2 * half / 5;
        band(t - 0.034, t + 0.034, 3.04, 5.12, 0.146, lintel, 0.05);
      }
      band(x - half, x + half, 4.045, 4.115, 0.121, silver, 0.05);
      band(x - half, x + half, 5.075, 5.12, 0.32, slate, 0.05);
    }
    for (const s of [-1, 1]) {
      const t = x + s * half;
      masonryPanel(bricks, f, t - 0.18, t + 0.18, base, end, 0.31, 0);
    }
    band(x - half, x + half, 2.9, 3.04, 0.28, lintel);
    band(x - half, x + half, 5.12, 5.29, 0.47, silver);
  }
}

function offices(mass, bricks, glass, p) {
  // Keep the base on the mapped return. The upper lobby projects over
  // a shaded entrance, with tall stair windows in the corner towers.
  const walls = [p(27.22, 20.43), p(39.87, 20.43), p(39.87, 0), p(31.85, 0), p(31.85, 1.06), p(27.22, 1.06)];
  const upper = [p(27.08, 20.65), p(40.02, 20.65), p(40.02, -0.26), p(31.81, -0.26),
    p(31.81, 1.02), p(27.08, 1.02)];
  // Close the reveals at the recessed vestibule and the back of the
  // office wing without putting a wall across the entry.
  mass.block([p(31.77, 20.43), p(38.37, 20.43), p(38.37, 0), p(31.77, 0)],
    { top: 3.25, tone: exchangeStone });
  mass.block(upper, { base: 5.94, top: 8.53, tone: brick, soffit: true });
  mass.block([p(31.81, 20.65), ...upper.slice(1, 4)], { base: 3.25, top: 5.94, tone: brick, soffit: true });
  around(mass, walls, (f, i) => {
    if (i > 2) return;
    const { band, length: w } = f;
    if (i === 1) {
      band(0, 4.15, 0, 3.25, 0.08, exchangeStone, -1.65);
      band(w - 4.15, w, 0, 3.25, 0.08, exchangeStone, -1.65);
      band(4.15, w - 4.15, 0, 3.25, -1.28, recess, -1.67);
      glazing(glass, f, 4.23, w - 4.23, 0.07, 3.1, 10, 1, -1.18);
      for (const x of [4, w / 2, w - 4]) band(x - 0.28, x + 0.28, 0, 3.25, 0.12, exchangeStone, -1.37);
      band(3.57, w - 3.57, 3.01, 3.25, 1.42, lintel, -1.32);
    } else {
      band(0, w, 0, 3.25, 0.045, exchangeStone, -0.38);
      glazing(glass, f, 0.83, w - 0.83, 1, 2.82, i ? 5 : 8, 2, 0.06);
    }
  });
  around(mass, upper, (f, i) => {
    if (i === 4) {
      brickFace(bricks, f.point(0), f.point(f.length), 8.53, brick, 5.94);
      glazing(glass, f, 0.47, f.length - 0.47, 6.42, 7.99, 4, 2, 0.08);
    }
    if (i > 2) return;
    const { length: w, band } = f;
    brickFace(bricks, f.point(0), f.point(w), 8.53, brick, 3.25);
    const jamb = i === 1 ? 3.92 : 1.98;
    glazing(glass, f, jamb, w - jamb, 5.17, 7.99, Math.round((w - 2 * jamb) / 1.14), 3, 0.08);
    band(jamb, w - jamb, 5.04, 5.17, 0.27, lintel);
    for (const x of [0, w - jamb]) {
      masonryPanel(bricks, f, x, x + jamb, 3.25, 8.53, 0.33, 0);
      const t = x + jamb / 2;
      glazing(glass, f, t - 0.36, t + 0.36, 3.31, 8.45, 1, 6, 0.38);
    }
  });
  hip(mass, p, 26.28, 41.14, -1.49, 21.74, 8.79, 2.72);
}

export function fireStation(mass, bricks, glass, { ring }) {
  const p = axes(ring);
  // Inset the door backing, leaving solid returns between the five
  // openings on St Pauls and the four facing the parking court.
  const wood = edgeFrame(ring[7], ring[8]), rear = edgeFrame(ring[8], ring[9]);
  const east = edgeFrame(ring[10], ring[11]);
  const core = [wood.point(0.77), ring[8], rear.point(rear.length - 0.77), east.point(0.77), ring[11], ring[0],
    p(31.86, 20.31), p(31.86, 1.75), p(8, 2.02), p(8, 0.69)];
  mass.block(core, { top: 5.94, tone: brick });
  for (const [i, n] of [[6, 1], [4, 4], [9, 4]]) {
    bays(bricks, glass, face(mass, ring[i], ring[i + 1]), n, 5.94, i !== 9);
  }
  for (const i of [3, 5]) {
    const f = face(mass, ring[i], ring[i + 1]);
    f.band(0, f.length, 0, base, 0.04, exchangeStone, -0.32);
    masonryPanel(bricks, f, 0, f.length, base, 5.94, 0.04, -0.32);
  }
  for (const i of [7, 8, 10, 11]) {
    const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
    sideWall(bricks, glass, f, 5.94, i === 8 || i === 11 ? 'first' : 'last', i === 7);
  }
  hip(mass, p, -0.72, 28.46, -0.98, 52.22, 6.2, 3.08);
  offices(mass, bricks, glass, p);
}

// The two public walks and their diagonal shortcut are painted over
// the lawns. Keep the service driveway, fire apron and crossings flush.
export function stationGround(avenues, kerbs, asphalt, mass, shadows) {
  const { walks, grass, brick: paving } = avenues;
  const { ring } = building(stationId);
  const p = axes(ring);
  const shape = (layer, pts) => layer.shape(pts.map(([x, d]) => p(x, d)));
  const rim = pts => curb(pts.map(([x, d]) => p(x, d)), kerbs, mass);

  // Keep the five exits free of generated boulevard trees. Filter after
  // placement so the seed sequence on the rest of the street is stable.
  const [x, z] = ring[7], [u, v] = p(1, 0);
  avenues.trees = avenues.trees.filter(({ at: [a, b], boulevard }) => {
    if (!boulevard) return true;
    const along = (a - x) * (u - x) + (b - z) * (v - z);
    const depth = (a - x) * (v - z) - (b - z) * (u - x);
    return along < -1 || along > 32 || depth < -12 || depth > 0;
  });

  shape(grass, [[-26, -12.3], [-3, -11.91], [-0.85, -7.1], [-0.84, 12.1], [-2.36, 13.95],
    [-2.28, 16.64], [-0.68, 18.2], [-0.45, 28.18], [-3.42, 30.94], [-27.25, 30.1]]);
  shape(grass, [[-27.2, 34.3], [-2.7, 35.06], [-0.51, 37.32], [-0.32, 50.6],
    [-3.1, 53.7], [-24, 54.05], [-25.65, 48.68]]);
  shape(paving, [[-2.96, -10.4], [33.21, -10.5], [32.44, 2.3], [-0.64, 1.2]]);
  shape(walks, [[-2.96, -10.4], [33.21, -10.5], [31.8, -7.43], [31.8, 2.26],
    [0, 1], [0, -7.34]]);
  shape(walks, [[-3.67, 14.14], [-1.78, 13.1], [0.4, 13.1], [0.4, 17.7], [-1.78, 17.7], [-3.67, 16.6]]);
  engineApron(avenues, p, ring, mass, kerbs, shadows);
  // Wood Street's splayed drive returns to a narrower service lane at
  // the side bay. Lift the stone only beyond the crossing sidewalk.
  rim([[-27.05, 36.53], [-26.62, 41.29], [-26.14, 44.68]]);
  for (const sign of [-1, 1]) {
    const lip = [[-27.35, 4.82], [-26.89, 3.41], [-25.76, 2.46], [-24.29, 2.2],
      [-4.5, 2.77], [-3.31, 2.91], [-1.5, 3.89], [0.51, 4.03]];
    const edge = lip.map(([a, d]) => [a, 32.21 + sign * d]);
    shape(asphalt, [[-28.2, 32.21], ...edge, [0.51, 32.21]]);
    rim([[-22.64, 32.21 + sign * 2.26], ...edge.slice(4)]);
  }

  // Set the public entrance into a lawn, with a paved return to the
  // transit path and a direct link back out to the boulevard.
  shape(grass, [[32.1, -7.91], [34.6, -11.58], [52.1, -11.78], [53.7, 5.61],
    [58.48, 10.01], [52.37, 18.22], [51.6, 30.83], [41.92, 31.65], [40.46, 19.86],
    [40.41, -0.48], [32.1, -0.48]]);
  shape(paving, [[39.56, 2.1], [44.72, 2.1], [47.15, 7.71], [54.68, 8.33],
    [54.18, 12.27], [46.36, 12.5], [44.51, 18.2], [39.56, 18.2]]);
  walks.ribbon([p(43.56, -9.54), p(43.56, 10.18), p(60.45, 10.18)], 2.55);
  shape(walks, [[39.5, 3.87], [42.55, 3.87], [45.28, 8.94], [45.28, 11.38], [42.79, 16.56], [39.5, 16.56]]);
  shape(walks, [[0.28, 51], [27.86, 50.64], [30.16, 54.58], [1.01, 55.07]]);

  // Return the grass along Wood to the parking aisle. Continue the
  // gutter around the bend without cutting across the mapped walk.
  shape(grass, [[-24, 53.67], [-2.25, 50.74], [2.34, 54.86], [2.34, 69.66],
    [4.4, 71.94], [9.88, 72.42], [10.33, 80.44], [7.66, 84.1], [-8.1, 90.8]]);
  kerbs.ribbon([p(-26.14, 44.68), p(-25.5, 48.2), p(-24.03, 53.27),
    p(-21.95, 59.04), p(-12.56, 82.2)], 0.58, false);
  shape(grass, [[28.45, 36.26], [34.58, 36.26], [36.51, 37.91], [48.1, 64.77],
    [47.26, 66.57], [19.71, 79.25], [17.52, 77.99], [17.4, 71.83],
    [26.16, 71.83], [29.34, 69.54], [29.34, 54.52], [28.47, 52]]);
  rim([[28.65, 35.95], [34.71, 36.13], [36.18, 36.89], [37.14, 38.45],
    [48.41, 64.62], [48.32, 65.94], [47.25, 66.89], [19.81, 79.57]]);
  shape(grass, [[40.22, 36.27], [40.85, 33.29], [43.17, 32.05], [51.19, 32.05],
    [53.42, 34.65], [57.36, 49.93], [55.73, 58.33], [52.33, 61.32]]);
  rim([[28.51, 31.77], [37.15, 32], [38.45, 32.29], [39.44, 33.26], [51.89, 62.13]]);
  // Widen the throat where the return meets the rear drive.
  shape(asphalt, [[35.32, 32.44], [39.32, 32.52], [41.41, 37.91], [37.17, 39.56],
    [36.18, 36.89], [34.71, 36.13]]);
  shape(asphalt, [[47.38, 65.31], [51.84, 63.02], [52.26, 67.11], [48.32, 70.56], [46.39, 67.29]]);
  shape(paving, [[27.69, 20.24], [40.02, 20.19], [42.35, 31.35], [28.03, 32.49]]);

  const dark = planting().color, leaves = hedge().color;
  for (const [a, d, count] of [[33.4, -3.4, 5], [46.9, -4, 3],
    [46.8, 5, 3], [43, 20.66, 5]]) {
    for (let j = 0; j < count; j++) {
      const t = a + j * 1.55, h = 0.78 + 0.15 * Math.cos(t * 3);
      const crown = r => Array.from({ length: 10 }, (_, k) => {
        const angle = k * Math.PI / 5 + j;
        return p(t + 1.08 * r * Math.cos(angle), d - 0.93 * r * Math.sin(angle));
      });
      const [cx, cz] = p(t, d);
      shadows.pad(cx, STREET, cz, 1.19, 1.18, 0, 0.61, 0.55);
      if (a > 32 && d < 0) {
        // Stagger the clipped crowns on both sides of the public walk.
        // Keep the low outer shoots inside the existing lawn beds.
        const mound = (dx, dz, r, height, tint) => {
          const row = scale => Array.from({ length: 9 }, (_, i) => {
            const angle = i * 2 * Math.PI / 9 + t;
            const w = r * scale * (1 + 0.07 * Math.sin(i * 4 + t));
            return p(t + dx + w * Math.cos(angle), d + dz - w * Math.sin(angle));
          });
          mass.loft(row(0.76), row(1), 0.035, height * 0.44, leafTints[4]);
          mass.loft(row(1), row(0.75), height * 0.44, height * 0.84, tint);
          mass.loft(row(0.75), row(0.31), height * 0.84, height, tint, { cap: true });
        };
        mound(0, 0.16, 0.96, h + 0.22, leafTints[j % 3]);
        for (const s of [-1, 1]) mound(s * 0.38, -0.59, 0.51, h * (0.64 + 0.09 * s), leafTints[(j + s + 2) % 3]);
        continue;
      }
      mass.loft(crown(0.89), crown(1), 0, h * 0.39, dark);
      mass.loft(crown(1), crown(0.8), h * 0.39, h * 0.79, leaves);
      mass.loft(crown(0.8), crown(0.43), h * 0.79, h, leaves, { cap: true });
    }
  }
}

// Two beds on the Wood lawn. Overlap clipped crowns above a lower
// fringe, turning the last group away from the boulevard tree guard.
export function stationPlanting(shrubs, shadows) {
  const p = axes(building(stationId).ring);
  const crown = (t, d, r, h) => {
    const [x, z] = p(t, d);
    const foliage = new IcosahedronGeometry(1, 1).rotateY(t).scale(r, h, r * 0.93);
    shrubs.add(foliage, x, STREET + 0.43 * h, z);
    shadows.disc(x, STREET, z, r * 0.82, 0.5, 0.52);
  };
  for (const [start, depth, count] of [[-19, -5, 7], [-18, 19.8, 8]]) {
    for (let i = 0; i < count; i++) {
      const t = start + i * 1.55, d = depth + 0.14 * Math.sin(i * 1.8);
      const h = 0.71 + 0.12 * Math.cos(t * 3);
      crown(t, d + 0.17, 1.04, h);
      const atTree = depth < 0 && i === count - 1;
      for (const s of [-1, 1]) {
        crown(t + s * 0.42, d - (atTree ? 0.16 : 0.61), 0.53, h * (0.54 + s * 0.11));
      }
    }
  }
}
