import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, windowBay } from './StreetFront.js';

const { stone, cornice, lintel, precast, slate, lancet, bronze, recess, windows } = FRONTAGE;
const courses = { scale: 4.35 }; // scored stucco in large ashlar courses
const hall = 9.65, eaves = 14.3;
const rect = (x, z, a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
const octagon = (x, z, r) => Array.from({ length: 8 }, (_, i) => {
  const angle = (i + 0.5) * Math.PI / 4;
  return [x + r * Math.cos(angle), z + r * Math.sin(angle)];
});

// Two circular arcs meet at the head. Follow the glass with a
// projecting moulding, leaving the middle of the arch in shade.
function opening(mass, f, x, r, sill, spring, door = false) {
  const { band, panel, rect } = f;
  const rise = 1.54 * r, trim = Math.min(0.18, r * 0.18);
  const span = t => Math.max(0.008, r * (Math.sqrt(4 - 3 * t * t) - 1));
  const light = t => rect(x - span(t), x + span(t), 0.103, 0);
  band(x - r, x + r, sill, spring, 0.088, recess);
  panel(x - r + 0.07, x + r - 0.07, sill + 0.03, spring, door ? bronze : lancet, 0.108, door ? bronze : windows[2]);
  for (let i = 0; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5;
    mass.loft(light(a), light(b), spring + rise * a, spring + rise * b, lancet);
  }
  for (const s of [-1, 1]) {
    const edge = t => {
      const u = x + s * (span(t) + trim / 2);
      return rect(u - trim / 2, u + trim / 2, 0.21, 0);
    };
    mass.block(edge(0), { base: sill, top: spring, tone: precast, edges: false });
    for (let i = 0; i < 5; i++) {
      const a = i / 5, b = (i + 1) / 5;
      mass.loft(edge(a), edge(b), spring + rise * a, spring + rise * b, precast);
    }
  }
  band(x - 0.052, x + 0.052, sill, spring + rise - 0.04, 0.146, door ? recess : cornice);
  band(x - r, x + r, spring - 0.06, spring + 0.04, 0.15, bronze);
  if (!door) band(x - r - 0.23, x + r + 0.23, sill - 0.16, sill, 0.24, lintel);
}

// Slate ridges with masonry gables and a projecting verge at each end.
// The local face points out, so the ridge runs back into the building.
function gable(mass, f, x, half, base, peak, depth) {
  const strip = (r, out, back) => f.rect(x - r, x + r, out, back);
  mass.loft(strip(half, 0.04, -depth), strip(0.07, 0.04, -depth), base, peak, slate, { cap: true });
  mass.loft(strip(half, 0.1, -0.22), strip(0.05, 0.1, -0.22), base, peak, stone);
  for (const s of [-1, 1]) {
    const edge = u => f.rect(x + s * u - 0.14, x + s * u + 0.14, 0.25, -0.29);
    mass.loft(edge(half), edge(0.04), base, peak + 0.16, precast, { cap: true });
  }
}

function diamond(mass, f, x, y, layers) {
  for (const [r, depth, tone] of layers) {
    const cut = a => f.rect(x - a, x + a, depth, 0);
    mass.loft(cut(0.01), cut(r), y - r, y, tone);
    mass.loft(cut(r), cut(0.01), y, y + r, tone);
  }
}

function pinnacle(mass, x, z, base, r) {
  const foot = octagon(x, z, r);
  mass.block(foot, { base, top: base + 1.7 * r, tone: stone, edges: false });
  mass.loft(octagon(x, z, r * 1.16), octagon(x, z, r * 0.83), base + 1.7 * r, base + 2.18 * r, lintel, { cap: true });
  mass.loft(octagon(x, z, r * 0.85), octagon(x, z, 0.04), base + 2.18 * r, base + 6.4 * r, slate, { cap: true });
}

// Freemason Street entrance. Carry the tall corner piers up past
// the bell openings, then change from a square tower to eight facets.
function steeple(mass, bricks, ring) {
  const x = 108.57, z = 257.93, base = 17.9, crown = 28.6;
  const tower = rect(x, z, 4.31, 4.32);
  mass.block(tower, { base: hall, top: crown, tone: stone, roof: slate });
  around(mass, tower, (f, side) => {
    const { length: w, band, point } = f;
    brickFace(bricks, point(0), point(w), crown, stone, hall, courses);
    for (const y of [base, crown - 0.47]) {
      band(0, w, y - 0.21, y + 0.12, 0.35, precast, -0.32);
      band(0, w, y + 0.12, y + 0.28, 0.47, lintel, -0.38);
    }
    opening(mass, f, w / 2, 1.71, base + 1.37, crown - 3.84);
    for (const u of [0.63, w - 0.63]) band(u - 0.51, u + 0.51, eaves, crown + 0.73, 0.41, stone, -0.62);
    if (side !== 2) return;
    const mid = w / 2;
    const door = face(mass, ring[78], ring[79]);
    opening(mass, door, door.length / 2, 1.93, 0.04, 4.28, true);
    opening(mass, f, mid, 1.6, 7.29, 12.58);
    for (const s of [-1, 1]) {
      const u = mid + s * 3.03;
      band(u - 0.58, u + 0.58, 0, 10.15, 1.34, stone, -0.5);
      mass.loft(f.rect(u - 0.64, u + 0.64, 1.4, -0.43), f.rect(u - 0.53, u + 0.53, 0.42, -0.32),
        10.15, 11.24, precast, { cap: true });
      band(u - 0.48, u + 0.48, 10.9, base, 0.38, stone);
    }
    diamond(mass, f, mid, 14, [[1.83, 0.26, cornice], [1.54, 0.29, slate], [0.89, 0.32, lintel]]);
  });
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    pinnacle(mass, x + 3.83 * a, z + 3.83 * b, crown, 0.97);
  }
  const section = r => octagon(x, z, r);
  mass.loft(section(4.68), section(3.91), crown, crown + 2.4, slate);
  mass.loft(section(3.91), section(0.1), crown + 2.4, 54.1, slate, { cap: true });
  mass.block(rect(x, z, 0.1, 0.1), { base: 54, top: 56.15, tone: lintel, edges: false });
  mass.block(rect(x, z, 0.75, 0.1), { base: 55.29, top: 55.47, tone: lintel, edges: false });
}

// The two lower classroom wings flank an open court. Return the
// dormers towards the roof ridge and terminate both gables on the east.
function parish(mass, bricks, ring) {
  for (const [end, outside, peak] of [[50, 49, 15.22], [64, 67, 16.36]]) {
    const g = face(mass, ring[end], ring[end + 1]);
    const mid = g.length / 2;
    gable(mass, g, mid, mid + 0.2, hall, peak, 20.3);
    for (const k of [-1, 0, 1]) {
      const x = mid + k * g.length * 0.31;
      opening(mass, g, x, 0.9, 5.08, 7.4);
      windowBay(g, x, 1.57, 1.3, 2.06, k + 2);
    }
    const f = face(mass, ring[outside], ring[outside + 1]);
    const pitch = f.length / 5;
    // Recessed diamond beneath the coping at the end of each wing.
    diamond(mass, g, mid, 11.47, [[1.26, 0.17, precast], [0.94, 0.2, slate]]);
    for (let j = 0; j < 5; j++) {
      const x = (j + 0.5) * pitch;
      opening(mass, f, x, 0.83, 5.2, 7.26);
      windowBay(f, x, 1.57, 1.24, 2.1, j);
      if (j) {
        const t = j * pitch;
        f.band(t - 0.26, t + 0.26, 0, hall, 0.19, stone);
        f.band(t - 0.31, t + 0.31, hall - 0.36, hall, 0.28, precast);
      }
      if (j === 0 || j === 4) continue;
      f.band(x - 1.33, x + 1.33, hall - 0.08, hall + 1.57, 0.06, stone, -3.2);
      gable(mass, f, x, 1.49, hall + 1.56, hall + 3.49, 4.96);
      opening(mass, f, x, 0.61, hall + 0.18, hall + 1.52);
    }
  }
  const entry = face(mass, ring[47], ring[48]);
  opening(mass, entry, entry.length / 2, 1.28, 0.05, 3.54, true);
  entry.band(0.3, entry.length - 0.3, 4.31, 4.58, 3.56, bronze);
  for (const [a, b] of [[51, 60], [61, 62]]) {
    const wall = face(mass, ring[a], ring[b]);
    for (let j = 0; j < 4; j++) {
      const x = (j + 0.5) * wall.length / 4;
      opening(mass, wall, x, 0.84, 4.93, 7.35);
    }
  }
  const stair = [ring[47], ring[48], [127.32, 227.2], [121.55, 227.2]];
  mass.block(stair, { base: hall, top: 16.2, tone: stone, roof: slate });
  around(mass, stair, (f, i) => {
    const w = f.length;
    brickFace(bricks, f.point(0), f.point(w), 16.2, stone, hall, courses);
    if (i !== 2) opening(mass, f, w / 2, 0.77, 10.74, 13.51);
    f.band(0, w, 15.87, 16.35, 0.21, precast, -0.41);
    for (let j = 0; j <= 4; j++) {
      const x = (w - 0.6) * j / 4;
      f.band(x, x + 0.6, 16.35, 17.05, 0.11, stone, -0.32);
    }
  });
}

// Follow the mapped buttresses along Bank. The rear hall shares the
// base of the sanctuary, but stops well short of the nave roof.
export function addFreemason(mass, bricks, { ring }) {
  mass.block(ring, { top: hall, tone: stone, roof: slate, edges: false });
  const nave = [...ring.slice(0, 42), [116.8, 223.22], ring[70]];
  mass.block(nave, { base: hall, top: eaves, tone: stone, roof: slate, edges: false });
  around(mass, ring, (f, i) => {
    if (f.length < 1.55) return;
    const h = i < 41 ? eaves : hall;
    brickFace(bricks, f.point(0), f.point(f.length), h, stone, 0, courses);
    f.band(0, f.length, 0, 0.42, 0.12, cornice);
    f.band(0, f.length, h - 0.31, h, 0.2, precast);
  });
  // Close both ends of the nave. The short projecting north entrance
  // has its own lower ridge, visible all the way down Bank Street.
  around(mass, nave, (f, i) => {
    if (i >= 41) brickFace(bricks, f.point(0), f.point(f.length), eaves, stone, hall, courses);
  });
  const north = face(mass, [98.14, 222.94], [117.04, 222.94]);
  gable(mass, north, 9.45, 9.45, eaves, 20.34, 35.82);
  const south = face(mass, [117.04, 258.74], [98.14, 258.74]);
  gable(mass, south, 9.45, 9.45, eaves, 20.34, 0.44);
  for (const f of [north, south]) f.band(0, f.length, eaves - 0.32, eaves, 0.14, precast, -0.64);
  const porch = face(mass, [ring[42][0], ring[43][1]], [ring[44][0], ring[43][1]]);
  gable(mass, porch, porch.length / 2, porch.length / 2 + 0.23, hall, 13.15, 6.52);
  // Both halves of the mapped porch rake back slightly from its centre.
  porch.band(2.88, porch.length - 2.88, 0.03, hall, 0.005, stone, -0.32);
  const threshold = face(mass, porch.point(0, -0.092), porch.point(porch.length, -0.092));
  opening(mass, threshold, threshold.length / 2, 1.29, 0.05, 3.27, true);
  opening(mass, porch, porch.length / 2, 0.98, 5.71, 8.66);
  for (const i of [40, 41, 44, 45, 60, 68]) {
    const f = face(mass, ring[i], ring[i + 1]);
    opening(mass, f, f.length / 2, 0.92, 4.85, 7.81);
    windowBay(f, f.length / 2, 1.64, 1.17, 2.23, i);
  }
  for (const i of [40, 45]) {
    const f = face(mass, ring[i], ring[i + 1]);
    opening(mass, f, f.length / 2, 0.78, 10.24, 12.19);
  }
  const aisle = face(mass, ring[68], ring[69]);
  gable(mass, aisle, aisle.length / 2, aisle.length / 2 + 0.17, hall, 13.33, 16.89);
  for (const i of [7, 11, 15, 19, 23, 27, 31, 35]) {
    const f = face(mass, ring[i], ring[i + 1]);
    opening(mass, f, f.length / 2, Math.min(1.05, f.length * 0.34), 3.48, 10.65);
    const [x, z] = ring[i - 1];
    const cx = x + 0.43, cz = z + 0.46;
    mass.loft(rect(cx, cz, 0.55, 0.43), rect(cx + 0.27, cz, 0.32, 0.32), 11.8, 12.87, precast, { cap: true });
    pinnacle(mass, cx + 0.19, cz, eaves, 0.61);
  }
  for (const [u, v] of [[100.31, 258.53], [116.28, 258.07], [98.69, 223.38]]) {
    pinnacle(mass, u, v, eaves, 0.78);
  }
  opening(mass, face(mass, ring[0], ring[1]), 2.87, 0.89, 0.08, 3.17, true);
  parish(mass, bricks, ring);
  steeple(mass, bricks, ring);
}
