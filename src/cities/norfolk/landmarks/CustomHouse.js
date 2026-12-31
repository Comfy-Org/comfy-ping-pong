import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { STREET } from './Podium.js';

export const customHouseId = 407401715;

// The mapped projection is the raised portico. The two mapped stair
// lines climb a single flight, stopping short of the through sidewalk.
function flight(f) {
  const steps = 20, tread = 0.32, rise = 3.6 / steps;
  const left = f.length / 2 - 4.6, right = left + 9.2;
  for (let i = 0; i < steps; i++) {
    const front = (steps - i) * tread;
    const top = (i + 1) * rise;
    f.band(left, right, i * rise, top - 0.052, front - 0.035, t.cornice, -0.06);
    f.band(left, right, top - 0.052, top, front, t.lintel, -0.06);
  }
  const [x0, z0] = f.point(0), [x1, z1] = f.point(1);
  const u = x1 - x0, v = z1 - z0;
  return {
    groundAt(x, z) {
      const along = (x - x0) * u + (z - z0) * v;
      const out = (x - x0) * v - (z - z0) * u;
      if (along < left || along > right || out < -0.06 || out >= steps * tread) return;
      return STREET + (steps - Math.max(0, Math.floor(out / tread))) * rise;
    },
  };
}

function portico(mass, f) {
  for (let i = 0; i < 6; i++) {
    const x = 0.76 + (f.length - 1.52) * i / 5;
    const circle = r => Array.from({ length: 16 }, (_, j) => {
      const angle = Math.PI * j / 8;
      return f.point(x + r * Math.cos(angle), -0.84 - r * Math.sin(angle));
    });
    f.band(x - 0.76, x + 0.76, 3.6, 3.91, -0.08, t.lintel, -1.6);
    mass.loft(circle(0.75), circle(0.61), 3.91, 4.2, t.cornice);
    mass.loft(circle(0.61), circle(0.49), 4.2, 13.02, t.lintel);
    mass.loft(circle(0.53), circle(0.69), 13.02, 13.68, t.cornice, { soffit: true });
    mass.loft(circle(0.69), circle(0.84), 13.68, 13.93, t.precast, { cap: true });
    f.band(x - 0.83, x + 0.83, 13.93, 14.12, 0, t.lintel, -1.68);
  }
}

// The narrower portico dies into the shoulders of the main roof.
// The river end of the hip stops above the last pair of pilasters.
function templeRoof(mass, f) {
  const mid = f.length / 2;
  const tier = (half, front, back, hip, height) => {
    const eave = f.rect(mid - half, mid + half, front, back);
    const ridge = f.rect(mid - 0.09, mid + 0.09, front, back + hip);
    mass.loft(eave, ridge, 16.27, height, t.patina, { cap: true });
    f.band(mid - 0.15, mid + 0.15, height - 0.03, height + 0.1, front, t.slate, back + hip);
    for (const sign of [-1, 1]) {
      const seam = (r, d) => f.rect(mid + r * sign - 0.04, mid + r * sign + 0.04, d, d - 0.06);
      for (let d = front - 0.52; d > back + hip; d -= 1.45) {
        mass.loft(seam(half, d), seam(0.09, d), 16.31, height + 0.04, t.patina);
      }
    }
  };
  tier(11.64, -4.85, -40.69, 7.4, 19.79);
  tier(mid + 0.94, 0.84, -4.86, 0, 19.24);

  // The chimney is carried by the river wall, clear of the low annex.
  const stack = d => f.rect(3.28 - d, 4.72 + d, -35.9 + d, -37.03 - d);
  mass.block(stack(0), { base: 16.28, top: 20.12, tone: t.cornice, edges: false });
  mass.loft(stack(0), stack(0.13), 20.12, 20.38, t.lintel);
  mass.block(stack(0.13), { base: 20.38, top: 20.62, tone: t.precast, roof: t.slate, edges: false });
  for (const sign of [-1, 1]) {
    // The two raking cornices return down either edge of the gable.
    const rake = (r, width, front) => {
      const x = mid + sign * r;
      return f.rect(x - width, x + width, front, 0.93);
    };
    mass.loft(rake(mid + 0.6, 0.34, 1.37), rake(0.04, 0.34, 1.37), 16.36, 19.3, t.lintel, { cap: true });
    mass.loft(rake(mid - 0.11, 0.37, 1.19), rake(0.04, 0.37, 1.19), 16.36, 19.08, t.roofs[1]);
  }
  mass.loft(f.rect(-0.94, f.length + 0.94, 0.96, 0.79),
    f.rect(mid - 0.04, mid + 0.04, 0.96, 0.79), 16.27, 19.32, t.lintel, { cap: true });
  f.band(-1.01, f.length + 1.01, 16.12, 16.41, 1.4, t.lintel, 0.65);
  for (let i = -13; i <= 13; i++) {
    const x = mid + i * 0.7;
    f.band(x - 0.17, x + 0.17, 15.73, 16.11, 1.05, t.lintel, 0.64);
  }
}

// The rusticated basement carries on around the one-storey river
// addition. The upper ashlar and the roof both stop at its inner edge.
function podium(mass, ring, stone, glass) {
  mass.block(ring, { top: 3.6, tone: t.cornice, roof: t.lintel, edges: false });
  mass.block([ring[6], ring[7], ring[8], ring[9]], { base: 3.6, top: 3.65, tone: t.roofs[1], edges: false });
  around(mass, ring, (wall, i) => {
    if (i >= 13 || wall.length < 1) return;
    const { length: w, point, band } = wall;
    brickFace(stone, point(0), point(w), 3.54, t.precast, 0, { scale: 4 });
    for (let k = 1; k < 8; k++) wall.panel(0, w, k * 0.44 - 0.024, k * 0.44, t.roofs[1], 0.031);
    band(0, w, 0, 0.32, 0.09, t.cornice);
    band(0, w, 3.28, 3.59, 0.19, t.lintel);
    const n = Math.round(w / 4.25);
    for (let j = 0; j < n; j++) {
      const x = w * (j + 0.5) / n;
      lights(glass, wall, x - 0.64, x + 0.64, 0.45, 2.74, 2, t.slate, j);
      band(x - 0.82, x + 0.82, 2.74, 3.13, 0.1, t.precast);
    }
    if (i >= 6 && i <= 8) {
      band(0, w, 3.59, 4.09, 0, t.cornice, -0.36);
      band(-0.08, w + 0.08, 4.09, 4.23, 0.09, t.lintel, -0.44);
    }
  });
}

function bayWindow(wall, glass, x, sill, head, seed, upper) {
  const { band, panel } = wall;
  lights(glass, wall, x - 0.76, x + 0.76, sill, head, 2, t.slate, seed);
  const rail = (sill + head) / 2;
  panel(x - 0.76, x + 0.76, rail - 0.04, rail + 0.04, t.lintel, 0.1);
  for (const a of [x - 0.92, x + 0.76]) band(a, a + 0.16, sill, head, 0.16, t.lintel);
  band(x - 1.01, x + 1.01, sill - 0.17, sill, 0.32, t.precast);
  band(x - 0.94, x + 0.94, head, head + 0.21, 0.19, t.lintel);
  if (!upper) band(x - 1.07, x + 1.07, head + 0.21, head + 0.38, 0.36, t.precast);
}

export function customHouse(mass, ring, stone, glass) {
  const f = face(mass, ring[13], ring[0]);
  podium(mass, ring, stone, glass);
  const walls = [ring[3], ring[5], ring[10], ring[11]];
  mass.block(walls, { base: 3.6, top: 14.12, tone: t.cornice });
  around(mass, walls, (wall, i) => {
    const w = wall.length;
    if (w < 2) return;
    const front = i === walls.length - 1;
    const count = w > 30 ? 8 : w > 16 ? 5 : 1;
    brickFace(stone, wall.point(0), wall.point(w), 14.12, t.lintel, 3.6, { scale: 3.88 });
    const bay = (w - 1.2) / count;
    for (let j = 0; j <= count; j++) {
      const x = 0.6 + j * bay;
      wall.band(x - 0.58, x + 0.58, 3.6, 4.01, 0.46, t.precast);
      wall.band(x - 0.49, x + 0.49, 4.01, 13.17, 0.31, t.lintel);
      const cap = (r, d) => wall.rect(x - r, x + r, d, 0);
      mass.loft(cap(0.49, 0.31), cap(0.71, 0.56), 13.17, 13.94, t.cornice);
      wall.band(x - 0.73, x + 0.73, 13.94, 14.12, 0.58, t.lintel);
      if (j === count) break;
      const c = x + bay / 2;
      if (front && j === 2) {
        lights(glass, wall, c - 1.31, c + 1.31, 3.6, 8.8, 4, t.bronze);
        for (const sign of [-1, 1]) {
          const post = c + sign * 1.28;
          wall.band(post - 0.16, post + 0.16, 3.6, 8.8, 0.33, t.lintel);
        }
        wall.band(c - 1.22, c + 1.22, 6.61, 6.86, 0.22, t.bronze);
        wall.band(c - 1.42, c + 1.42, 8.8, 9.12, 0.51, t.lintel);
      } else {
        bayWindow(wall, glass, c, 4.88, 8.95, j, false);
      }
      bayWindow(wall, glass, c, 10.78, 13.02, j + 2, true);
    }
  });
  portico(mass, f);
  // Stepped frieze spanning the free columns and recessed entrance.
  for (const [base, top, extra, tone] of [[14.12, 14.53, 0.36, t.lintel], [14.53, 15.63, 0.19, t.cornice],
    [15.63, 15.94, 0.46, t.lintel], [15.94, 16.1, 0.52, t.slate], [16.1, 16.27, 0.76, t.lintel]]) {
    f.band(-2.42 - extra, f.length + 1.99 + extra, base, top, -5.62 + extra, tone, -39.88 - extra);
    f.band(-0.19 - extra, f.length + 0.19 + extra, base, top, extra, tone, -5.68);
  }
  templeRoof(mass, f);
  return flight(f);
}
