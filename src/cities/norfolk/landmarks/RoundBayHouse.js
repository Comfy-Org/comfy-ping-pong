import { FRONTAGE as t } from '../materials.js';
import { curvedBands } from './BoulevardShops.js';
import { rainLeader } from './FreemasonJoinery.js';
import { courses, gable, roundLight, stoneEntry } from './FreemasonStone.js';
import { roofSheets } from './parts.js';
import { brickFace, face, lights } from './StreetFront.js';

// West Freemason district inventory, resource 0027. The two-bay
// house on the lane has a semicircular bay, a conical cap and a
// double window with an iron grille over the arched entrance.
const red = t.masonry[0], eave = 8.56;

function bow(mass, brick, glass, arc, base, top) {
  const run = arc.map((p, i) => ({ wall: face(mass, p, arc[(i + 1) % arc.length]) }));
  const sill = base + 1.08, head = top - 0.57;
  for (let i = 0; i < run.length - 1; i++) {
    const f = run[i].wall, w = f.length;
    const band = curvedBands(mass, run, i);
    brickFace(brick, arc[i], arc[i + 1], top, red, base, { offset: -w * (i + 1), rise: base });
    if (i % 2) {
      lights(glass, f, 0.073, w - 0.073, sill, head, 1, t.bronze, i);
      f.panel(0.06, w - 0.06, head - 0.88, head - 0.812, t.bronze, 0.114);
    }
    band(0, w, base, base + 0.173, 0.139, t.masonry[2]);
    band(0, w, sill - 0.195, sill, 0.101, t.stone);
    band(0, w, head, head + 0.218, 0.084, t.stone);
    band(0, w, top - 0.204, top, 0.126, t.masonry[2]);
  }
}

function pair(glass, f) {
  const { length, band, panel } = f;
  const x = length / 2;
  lights(glass, f, x - 1.122, x + 1.122, 5.71, 7.759, 2, t.bronze);
  band(x - 0.081, x + 0.081, 5.68, 7.76, 0.161, t.stone);
  for (const side of [-1, 1]) {
    const u = x + side * 1.19;
    band(u - 0.077, u + 0.077, 5.68, 7.76, 0.168, t.stone);
    const a = x + side * 0.563;
    panel(a - 0.544, a + 0.544, 6.983, 7.052, t.bronze, 0.116);
  }
  courses(f, x - 1.292, x + 1.292, 7.76, 8.092, 1, 0.192);
  for (const h of [5.82, 6.36]) band(x - 1.21, x + 1.21, h, h + 0.045, 0.311, t.tires, 0.264);
  for (let i = -7; i <= 7; i++) {
    const u = x + i * 0.152;
    band(u - 0.017, u + 0.017, 5.69, 6.42, 0.304, t.tires, 0.269);
    band(u - 0.035, u + 0.035, 6.204, 6.274, 0.32, t.tires, 0.246);
  }
}

export function roundBayHouse(mass, brick, glass, decks, ring) {
  const front = face(mass, ring[11], ring[12]);
  const { point, length } = front;
  const mid = (length + 7.92) / 2, radius = mid - length;
  // The survey marks the ends and outer face of the bow. Keep that
  // projection upstairs, setting the base back at the crossing flare.
  const arc = d => Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 7;
    return point(mid - radius * Math.cos(a), d + radius * Math.sin(a));
  });
  const lower = arc(-2.21), upper = arc(-1.073);
  const entry = face(mass, point(0, -0.87), point(length, -0.87));
  const cut = stoneEntry(mass, glass, entry, false);
  const back = [...ring.slice(16), ...ring.slice(0, 6), ring[9], ring[10]];
  const level = 4.53;
  mass.block([...back, entry.point(0), ...cut, entry.point(length), ...lower],
    { top: level, tone: red, edges: false });
  mass.block([...back, entry.point(0), entry.point(length), ...upper],
    { base: level, top: eave, tone: red, roof: t.slate, edges: false, soffit: true });
  bow(mass, brick, glass, lower, 0, level);
  bow(mass, brick, glass, upper, level, eave);
  brickFace(brick, entry.point(0), entry.point(length), eave, red, 5.61);
  pair(glass, entry);
  entry.band(0, length, eave - 0.21, eave, 0.159, t.masonry[2]);
  rainLeader(mass, entry, 0.134, eave, 0.131, t.patina);

  // Keep the long face of the service drive on the retained wall,
  // carrying both window courses round the second, smaller bay.
  for (const [arc, base, top, sill] of [[lower, 0, level, 1.09], [upper, level, eave, 5.25]]) {
    const walls = [arc.at(-1), ...back, entry.point(0)];
    walls.slice(1).forEach((b, i) => {
      const a = walls[i];
      if (a === ring[5]) return;
      const f = face(mass, a, b), w = f.length;
      brickFace(brick, a, b, top, red, base, { scale: 1, rise: base });
      for (const h of base ? [8.31] : [0.78, 4.44]) f.band(0, w, h, h + 0.158, 0.121, t.stone);
      if (w < 1.55) return;
      const n = Math.ceil(w / 4.06), pitch = w / n;
      for (let j = 0; j < n; j++) {
        roundLight(mass, glass, f, (j + 0.5) * pitch, Math.min(0.549, pitch * 0.24), sill, sill + 1.838, 0.145);
      }
    });
  }

  // The parking aisle clips the back corner. Keep the surveyed
  // roof line and recess the ground storey beneath the overhang.
  const rear = face(mass, ring[7], ring[8]);
  const grade = [ring[5], ring[6], rear.point(0, -0.82), rear.point(rear.length, -0.82), ring[9]];
  const ell = ring.slice(5, 10);
  for (const [outline, base, top, y] of [[grade, 0, 3.35, 0.99], [ell, 3.35, 7.12, 4.35]]) {
    mass.block(outline, { base, top, tone: red, roof: t.roofs[1], edges: false, soffit: base > 0 });
    for (let i = 0; i < outline.length - 1; i++) {
      const a = outline[i], b = outline[i + 1], f = face(mass, a, b);
      brickFace(brick, a, b, top, red, base, { rise: base });
      if (base) f.band(0, f.length, 6.98, 7.23, 0.144, t.slate, -0.29);
      if (!i) continue;
      for (const x of [0.24 * f.length, 0.76 * f.length]) {
        lights(glass, f, x - 0.557, x + 0.557, y, y + 1.91, 2, t.bronze, i);
        f.band(x - 0.68, x + 0.68, y - 0.11, y, 0.147, t.stone);
      }
    }
  }
  roofSheets(decks, ell, 7.148, 2, 0.7);

  const rake = face(mass, entry.point(0), point(7.91, -0.87));
  gable(mass, brick, decks, rake, 15.61, eave, 3.78, red, true);
  roundLight(mass, glass, rake, 2.61, 0.425, 8.91, 9.69, 0.14);
  const cone = r => Array.from({ length: 14 }, (_, i) => {
    const a = i * Math.PI / 7;
    return point(mid - r * Math.cos(a), r * Math.sin(a) - 1.073);
  });
  mass.block(cone(radius + 0.197), { base: eave - 0.14, top: eave + 0.09, tone: t.patina, edges: false });
  mass.loft(cone(radius + 0.223), cone(0.048), eave + 0.09, 12.18, t.slate, { cap: true });
  mass.loft(cone(0.23), cone(0.037), 11.944, 12.58, t.patina, { cap: true });
}
