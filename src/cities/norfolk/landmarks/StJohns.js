import { FRONTAGE as t } from '../materials.js';
import { shingleSlope } from './ButeCourts.js';
import { brickGable } from './SouthShops.js';
import { bar, roundel } from './NorthTrim.js';
import { around, brickFace, face } from './StreetFront.js';
import { bellOpening, greatWindow, lancet, naveWindow, portico, towerRose } from './StJohnsWindows.js';

// Virginia DHR 122-0211, north and oblique elevations. The two
// towers share the street line but only the square one has a belfry.
// Heights are scaled from the photograph against the surveyed width.
const red = t.paint[3], dark = t.masonry[2];
const eave = 11.68, ridge = 19.48;

function cross(mass, f, x, z, y) {
  const wall = face(mass, f.point(x - 0.42, z), f.point(x + 0.42, z));
  wall.band(0.384, 0.456, y - 0.06, y + 1.12, 0.042, t.patina, -0.042);
  wall.band(0.06, 0.78, y + 0.73, y + 0.806, 0.043, t.patina, -0.043);
}

function tower({ mass, brick }, shingles, f, ring, west) {
  const top = west ? 21.57 : 15.68;
  const x = west ? 2.49 : f.length - 1.26;
  const centre = f.point(x, -2.49);
  const scale = s => ring.map(p => p.map((v, i) => centre[i] + (v - centre[i]) * s));
  const base = west ? 14.87 : 12.7;
  mass.block(ring, { top: west ? base : top, tone: red, edges: false });
  if (west) mass.block(scale(0.78), { base, top, tone: dark, edges: false });
  around(mass, ring, (side, i) => {
    const { length: w, band, point } = side;
    const front = i === 0;
    const exposed = west ? front || i === 3 : i < 4;
    brickFace(brick, point(0), point(w), west ? base : top, red, 0, { scale: 1 });
    const mid = w / 2;
    if (exposed) {
      lancet(mass, side, mid, 0.424, 2.06, 3.85, t.windows[2]);
      for (const u of west ? [mid - 0.516, mid + 0.516] : [mid]) {
        lancet(mass, side, u, 0.381, 6.15, 7.87, t.windows[1]);
      }
      if (front || west) towerRose(mass, side, mid, 10.64);
      for (const y of [1.22, 5.82, 12.29]) band(0, w, y, y + 0.141, 0.124, dark);
      if (west) for (const u of [mid - 0.597, mid + 0.597]) lancet(mass, side, u, 0.196, 13.05, 13.9, t.recess);
      if (!west && front) {
        lancet(mass, side, mid, 0.319, 13.31, 14.08, t.windows[1]);
        for (const s of [-1, 1]) bar(mass, side, mid, 14.99, mid + s * 1.12, 14.12, 0.113, 0.205, dark);
      }
    }
    if (west) bellOpening(mass, brick, side, base, top);
    band(0, w, base - 0.19, base, 0.168, dark);
    const count = Math.floor(w / 0.32);
    for (let j = 0; j < count; j++) {
      const u = mid + (j - (count - 1) / 2) * 0.32;
      side.panel(u - 0.065, u + 0.065, top - 0.62, top - 0.15, dark, 0.071);
    }
    band(0, w, top - 0.21, top, 0.152, dark);
    // Shafts continue above the cornice to small copper caps.
    const a = west ? 0.19 : 0, b = west ? 0.19 : 0.04;
    const post = r => side.rect(a - r, a + r, r - b, -r - b);
    const r = west ? 0.37 : 0.154;
    const high = top + (west ? 0.74 : 0.26);
    mass.block(post(r), { base, top: high, tone: red, edges: false });
    mass.block(post(r + 0.056), { base: high - 0.19, top: high, tone: dark, edges: false });
    mass.loft(post(r + 0.095), post(0.023), high, high + r * 1.62, t.patina, { cap: true });
  });
  const peak = west ? 24.97 : 19.35;
  const foot = scale(1.068), tip = scale(0.028);
  mass.loft(foot, tip, top, peak, t.slate, { cap: true, soffit: true });
  for (let i = 0; i < foot.length; i++) {
    const j = (i + 1) % foot.length;
    shingleSlope(shingles, foot[i], foot[j], tip[i], tip[j], top + 0.04, peak + 0.04);
  }
  mass.loft(scale(1.072), scale(1.027), top, top + 0.154, t.patina);
  cross(mass, f, x, -2.49, peak);
}

// The brick buttresses step back at the lower sill and rake into the
// eaves. The outside toe stops short of the existing planting beds.
function buttress(mass, brick, f, x) {
  const { point, rect, band } = f;
  for (const [y, h, d, end] of [[0, 3.84, 0.63, 0.46], [4.22, 10.21, 0.46, 0.045]]) {
    const section = out => rect(x - 0.245, x + 0.245, out, 0);
    const cap = y ? 11.32 : 4.22;
    band(x - 0.245, x + 0.245, y, h, d, red);
    brickFace(brick, point(x - 0.245, d), point(x + 0.245, d), h, red, y, { rise: y });
    mass.loft(section(d), section(end), h, cap, red, { cap: true });
    const coping = out => rect(x - 0.26, x + 0.26, out + 0.041, out - 0.02);
    mass.loft(coping(d), coping(end), h, cap, dark, { cap: true });
  }
}

// The east gallery has a fire escape in the last bay. The survey
// shows its upper landing and iron rails. Fold the return flight
// over the lawn and finish at the paved end, clear of the drive.
function galleryStair(mass, f) {
  const { band, point } = f;
  const iron = t.tires, top = 8.55, turn = top / 2;
  const end = f.length - 1.04, start = end - 1.92, toe = start - 5.48;
  const rail = (a, b, z, y, h) => {
    for (const rise of [0.48, 1.03]) bar(mass, f, a, y + rise, b, h + rise, 0.052, z, iron);
    const count = Math.ceil((b - a) / 1.42);
    for (let j = 0; j <= count; j++) {
      const x = a + j * (b - a) / count, level = y + j * (h - y) / count;
      band(x - 0.03, x + 0.03, Math.max(0, level - 0.11), level + 1.064, z, iron, z - 0.06);
    }
  };
  const across = (u, a, b, y) => {
    for (const h of [0.48, 1.03]) band(u - 0.029, u + 0.029, y + h - 0.026, y + h + 0.026, b, iron, a);
  };
  band(start, end, top - 0.16, top, 2.28, iron);
  rail(start, end, 2.28, top, top);
  across(end, 0.05, 2.28, top);
  across(start, 0.05, 1.09, top);
  band(toe - 1.23, toe, turn - 0.16, turn, 3.46, iron, 1.09);
  across(toe - 1.23, 1.09, 3.46, turn);
  for (const d of [1.09, 3.46]) {
    rail(toe - 1.23, toe, d, turn, turn);
    for (const u of [toe - 1.23, toe]) {
      band(u - 0.055, u + 0.055, 0, turn, d, iron, d - 0.11);
    }
  }
  for (const u of [start - 0.33, end + 0.23]) {
    const edge = face(mass, point(u, 0), point(u, 2.23));
    bar(mass, edge, 0, top - 1.49, 2.13, top - 0.18, 0.12, 0.06, iron);
    band(u - 0.36, u + 0.36, top - 0.23, top - 0.14, 2.23, iron, 2.07);
  }
  for (const upper of [true, false]) {
    const a = upper ? 1.09 : 2.275, b = a + 1.185;
    const h = upper ? top : 0.046;
    const step = (start - toe) / 23;
    for (let j = 0; j < 23; j++) {
      const y = turn + (h - turn) * (j + (upper ? 1 : 0)) / 23;
      band(toe + j * step, toe + (j + 1) * step, y - 0.05, y, b, iron, a);
    }
    for (const d of [a, b]) {
      const beam = u => f.rect(u - 0.11, u + 0.11, d, d - 0.09);
      mass.loft(beam(upper ? toe : start), beam(upper ? start : toe),
        upper ? turn - 0.04 : 0.02, upper ? top - 0.04 : turn - 0.04, iron, { cap: true });
      rail(toe, start, d, turn, h);
    }
  }
  band(start - 0.15, end + 0.56, 0, 0.047, 3.84, t.cornice, 2.04);
  band(start + 0.19, end - 0.19, 0.047, 0.052, 3.79, t.precast, 2.1);
}

const gallery = 8.34;
function flank(mass, brick, side, west) {
  const pitch = side.length / 5;
  brickFace(brick, side.point(0), side.point(side.length), gallery, red);
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * pitch;
    if (i) buttress(mass, brick, side, i * pitch);
    for (const sign of [-1, 1]) {
      const m = x + sign * 0.71;
      if (!west || i === 4) lancet(mass, side, m, 0.42, 1.38, 3.08, t.windows[2]);
      if (!west || i >= 3) lancet(mass, side, m, 0.463, 4.84, 7.61, t.lancet);
    }
    naveWindow(mass, brick, side, x, pitch / 2, gallery, eave, !west && i === 4);
  }
  side.band(0, side.length, eave - 0.33, eave, 0.247, dark);
  // Square hopper heads catch the eaves between the buttresses.
  for (const x of [pitch + 0.44, 4 * pitch - 0.44]) {
    side.band(x - 0.071, x + 0.071, 0.13, eave, 0.197, dark, 0.043);
    const hopper = r => side.rect(x - r, x + r, r + 0.09, 0);
    mass.loft(hopper(0.087), hopper(0.18), 9.96, 10.34, red, { cap: true });
    side.band(x - 0.2, x + 0.2, 10.31, 10.4, 0.294, dark);
  }
  if (!west) galleryStair(mass, side);
}

function naveRoof(mass, brick, shingles, f) {
  const w = f.length, x = w / 2, rise = ridge - eave;
  const section = r => f.rect(x - r, x + r, 0, -26.92);
  mass.loft(section(x), section(0.036), eave, ridge, red, { cap: true });
  const rear = face(mass, f.point(w, -26.92), f.point(0, -26.92));
  // On Bute the raking trim dies into the towers. Across the
  // back the entire triangular brick wall is exposed.
  const courses = [[0, 0.208, 0.178, dark], [0.19, 0.074, 0.142, t.stone]];
  brickGable(mass, brick, f, eave, rise, 4.16, w - 1.98, red, courses);
  brickGable(mass, brick, rear, eave, rise, 0, w, red, courses);
  for (const s of [-1, 1]) {
    const edge = x + s * x;
    const [a, b] = s < 0 ? [-26.88, -0.07] : [-0.07, -26.88];
    shingleSlope(shingles, f.point(edge, a), f.point(edge, b),
      f.point(x, a), f.point(x, b), eave + 0.084, ridge + 0.084);
    // Three small dormer vents just below the ridge.
    const station = edge - s * x * 0.604;
    const front = f.point(station, -5.2), back = f.point(station, -26.82);
    const side = s < 0 ? face(mass, back, front) : face(mass, front, back);
    for (const u of [4, 10.8, 17.6]) {
      const y = eave + 0.604 * rise;
      side.band(u - 1.12, u + 1.12, y, y + 0.78, 0, t.slate, -1.16);
      side.panel(u - 0.96, u + 0.96, y + 0.16, y + 0.69, t.recess, 0.062);
      for (const h of [0.21, 0.37, 0.53]) side.panel(u - 0.91, u + 0.91, y + h, y + h + 0.05, t.windows[1], 0.08);
      for (const x of [u - 1, u + 1]) side.band(x - 0.052, x + 0.052, y, y + 0.78, 0.109, t.silver);
      side.band(u - 1.12, u + 1.12, y + 0.09, y + 0.17, 0.119, t.silver);
      const cap = d => side.rect(u - 1.21, u + 1.21, d, d - 0.09);
      mass.loft(cap(0.16), cap(-1.31), y + 0.76, y + 1.11, t.silver, { cap: true, soffit: true });
    }
  }
  f.band(x - 0.117, x + 0.117, ridge, ridge + 0.127, 0.185, t.slate, -27.04);
  f.band(x - 0.39, x + 0.39, ridge - 0.4, ridge + 0.53, 0.188, dark, -0.36);
  roundel(mass, f, x, ridge + 0.69, 0.5, 0.277, t.bronze);
  roundel(mass, f, x, ridge + 0.69, 0.315, 0.319, dark);
}

export function stJohns({ mass, brick }, shingles, ring) {
  const f = face(mass, ring[13], ring[14]);
  const { point } = f, w = f.length;
  const side = face(mass, ring[18], ring[19]);
  const westRear = point(0.82, -26.9);
  const nave = [point(0.83), point(20.7), ring[18], ring[19], westRear, ring[10], ring[11]];
  mass.block(nave, { top: gallery, tone: red, edges: false });
  const west = face(mass, westRear, ring[11]);
  const inset = wall => [wall.point(0, -0.36), wall.point(wall.length, -0.36)];
  mass.block([nave[0], nave[1], ...inset(side), ...inset(west)], { base: gallery, top: eave, tone: red, edges: false });
  for (const wall of [side, west]) flank(mass, brick, wall, wall === west);
  brickFace(brick, ring[19], westRear, eave, red, 8.14);
  // Low brick return at the front of the planted strip. End at
  // the lawn, well inside the drive along the east elevation.
  const garden = face(mass, ring[17], side.point(0, 4.63));
  garden.band(0, garden.length, 0, 0.82, 0.064, red, -0.24);
  brickFace(brick, garden.point(0, 0.064), garden.point(garden.length, 0.064), 0.82, red);
  garden.band(0, garden.length, 0.82, 0.91, 0.11, dark, -0.28);
  garden.band(garden.length - 0.41, garden.length, 0, 1.22, 0.138, red, -0.33);
  garden.band(garden.length - 0.45, garden.length + 0.04, 1.22, 1.31, 0.176, dark, -0.37);

  // The east corner is clipped on three sides in the retained outline.
  // Complete the octagon behind those facets, inside the nave roof.
  const east = [point(w - 2.52), ...ring.slice(14, 18), point(w - 2.52, -5.01),
    point(w - 3.78, -3.67), point(w - 3.78, -1.24)];
  tower({ mass, brick }, shingles, f, [ring[13], point(4.99), point(4.99, -4.94), ring[12]], true);
  tower({ mass, brick }, shingles, f, east, false);
  const front = face(mass, point(0.83), point(20.7));
  brickFace(brick, point(4.99), point(w - 2.52), eave, red);
  naveRoof(mass, brick, shingles, front);
  greatWindow(mass, front, front.length / 2);
  portico(mass, front, front.length / 2);
  return westRear;
}
