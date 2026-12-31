import { FRONTAGE as t } from '../materials.js';
import { roofSheets } from './parts.js';
import { brickGable } from './SouthShops.js';
import { bar, roundel } from './NorthTrim.js';
import { around, brickFace, face } from './StreetFront.js';
import { bellOpening, greatWindow, lancet, portico, towerRose } from './StJohnsWindows.js';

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

function tower({ mass, brick }, f, ring, west) {
  const top = west ? 21.57 : 15.68;
  const x = west ? 2.49 : f.length - 1.26;
  const centre = f.point(x, -2.49);
  const scale = s => ring.map(p => p.map((v, i) => centre[i] + (v - centre[i]) * s));
  mass.block(ring, { top, tone: red, edges: false });
  around(mass, ring, (side, i) => {
    const { length: w, band, point } = side;
    const front = i === 0;
    const exposed = west ? front || i === 3 : i < 4;
    brickFace(brick, point(0), point(w), top, red, 0, { scale: 1 });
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
    if (west) bellOpening(mass, side, mid);
    const base = west ? 14.87 : 12.7;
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
  mass.loft(scale(1.068), scale(0.028), top, peak, t.slate, { cap: true, soffit: true });
  mass.loft(scale(1.072), scale(1.027), top, top + 0.154, t.patina);
  cross(mass, f, x, -2.49, peak);
}

// Five bays between the tower and the lower service wing. In each
// bay a triplet of short lights sits above the paired tall windows.
function flank(mass, side, west) {
  const pitch = side.length / 5;
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * pitch, u = i * pitch;
    if (i) {
      side.band(u - 0.154, u + 0.154, 0, 11.44, 0.22, red);
      side.band(u - 0.233, u + 0.233, 0, 3.8, 0.39, dark);
      side.band(u - 0.244, u + 0.244, 3.8, 3.91, 0.42, t.stone);
    }
    for (const sign of [-1, 1]) {
      const m = x + sign * 0.611;
      if (!west || i === 4) lancet(mass, side, m, 0.42, 1.38, 3.08, t.windows[2]);
      if (!west || i >= 3) lancet(mass, side, m, 0.463, 4.84, 7.61, t.lancet);
    }
    for (const j of [-1, 0, 1]) {
      lancet(mass, side, x + j * 0.838, 0.363, 8.83, j ? 10.27 : 10.75, t.windows[1]);
    }
  }
  side.band(0, side.length, eave - 0.33, eave, 0.247, dark);
}

function naveRoof(mass, brick, decks, f) {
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
    const pitch = f.rect(Math.min(edge, x), Math.max(edge, x), -0.07, -26.88);
    roofSheets(decks, pitch, eave + 0.084, s < 0 ? 3 : 1, 0.46, rise / x);
    // Three small dormer vents just below the ridge.
    const station = edge - s * x * 0.604;
    const front = f.point(station, -5.2), back = f.point(station, -26.82);
    const side = s < 0 ? face(mass, back, front) : face(mass, front, back);
    for (const u of [4, 10.8, 17.6]) {
      const y = eave + 0.604 * rise;
      side.band(u - 1.12, u + 1.12, y, y + 0.78, 0, t.slate, -1.16);
      side.panel(u - 0.96, u + 0.96, y + 0.16, y + 0.69, t.recess, 0.062);
      for (const h of [0.21, 0.37, 0.53]) side.panel(u - 0.91, u + 0.91, y + h, y + h + 0.05, t.windows[1], 0.08);
      side.band(u - 1.211, u + 1.211, y + 0.76, y + 0.859, 0.124, t.paint[2], -1.29);
    }
  }
  f.band(x - 0.117, x + 0.117, ridge, ridge + 0.127, 0.185, t.slate, -27.04);
  f.band(x - 0.39, x + 0.39, ridge - 0.4, ridge + 0.53, 0.188, dark, -0.36);
  roundel(mass, f, x, ridge + 0.69, 0.5, 0.277, t.bronze);
  roundel(mass, f, x, ridge + 0.69, 0.315, 0.319, dark);
}

export function stJohns({ mass, brick }, decks, ring) {
  const f = face(mass, ring[13], ring[14]);
  const { point } = f, w = f.length;
  const side = face(mass, ring[18], ring[19]);
  const westRear = point(0.82, -26.9);
  const nave = [point(0.83), point(20.7), ring[18], ring[19], westRear, ring[10], ring[11]];
  mass.block(nave, { top: eave, tone: red, edges: false });
  const west = face(mass, westRear, ring[11]);
  for (const wall of [side, west]) {
    brickFace(brick, wall.point(0), wall.point(wall.length), eave, red);
    flank(mass, wall, wall === west);
  }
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
  tower({ mass, brick }, f, [ring[13], point(4.99), point(4.99, -4.94), ring[12]], true);
  tower({ mass, brick }, f, east, false);
  const front = face(mass, point(0.83), point(20.7));
  brickFace(brick, point(4.99), point(w - 2.52), eave, red);
  naveRoof(mass, brick, decks, front);
  greatWindow(mass, front, front.length / 2);
  portico(mass, front, front.length / 2);
  return westRear;
}
