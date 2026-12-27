import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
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
    mass.loft(circle(0.61), circle(0.49), 4.2, 13.18, t.lintel);
    mass.loft(circle(0.49), circle(0.78), 13.18, 13.86, t.cornice, { cap: true });
    f.band(x - 0.81, x + 0.81, 13.86, 14.12, -0.03, t.lintel, -1.65);
  }
}

// One continuous copper pitch above the side galleries, hipped at
// the river end. The stone pediment stands proud of the copper.
function templeRoof(mass, f) {
  const mid = f.length / 2;
  const eave = f.rect(mid - 11.36, mid + 11.36, 0.84, -47.28);
  const ridge = f.rect(mid - 0.09, mid + 0.09, 0.84, -41);
  mass.loft(eave, ridge, 16.27, 19.64, t.patina, { cap: true });
  f.band(mid - 0.15, mid + 0.15, 19.62, 19.76, 0.84, t.slate, -41);
  for (const sign of [-1, 1]) {
    const strip = (r, a, b) => f.rect(mid + r * sign - 0.042, mid + r * sign + 0.042, a, b);
    for (let d = -0.6; d > -41; d -= 1.45) {
      mass.loft(strip(11.36, d, d - 0.06), strip(0.09, d, d - 0.06), 16.32, 19.69, t.patina);
    }
    // The two raking cornices return down either edge of the gable.
    const rake = (r, width, front) => {
      const x = mid + sign * r;
      return f.rect(x - width, x + width, front, 0.93);
    };
    mass.loft(rake(11, 0.34, 1.37), rake(0.04, 0.34, 1.37), 16.36, 19.7, t.lintel, { cap: true });
    mass.loft(rake(10.29, 0.37, 1.19), rake(0.04, 0.37, 1.19), 16.36, 19.48, t.roofs[1]);
  }
  mass.loft(f.rect(mid - 11.34, mid + 11.34, 0.96, 0.79),
    f.rect(mid - 0.04, mid + 0.04, 0.96, 0.79), 16.27, 19.72, t.lintel, { cap: true });
  f.band(mid - 11.4, mid + 11.4, 16.12, 16.41, 1.4, t.lintel, 0.65);
  for (let i = -15; i <= 15; i++) {
    const x = mid + i * 0.7;
    f.band(x - 0.17, x + 0.17, 15.73, 16.11, 1.05, t.lintel, 0.64);
  }
}

export function customHouse(mass, ring, stone, glass) {
  const f = face(mass, ring[13], ring[0]);
  mass.block(ring, { top: 3.6, tone: t.cornice, roof: t.lintel, edges: false });
  around(mass, ring, (wall, i) => {
    const w = wall.length;
    if (w < 1) return;
    brickFace(stone, wall.point(0), wall.point(w), 3.54, t.cornice);
    if (i >= 13) return;
    wall.band(0, w, 3.28, 3.59, 0.19, t.lintel);
    const n = Math.round(w / 4.25);
    for (let j = 0; j < n; j++) {
      const x = w * (j + 0.5) / n;
      lights(glass, wall, x - 0.64, x + 0.64, 0.45, 2.74, 2, t.slate, j);
    }
  });

  const walls = [ring[3], ...ring.slice(5, 12)];
  mass.block(walls, { base: 3.6, top: 14.12, tone: t.cornice });
  around(mass, walls, (wall, i) => {
    const w = wall.length;
    if (w < 2) return;
    const front = i === walls.length - 1;
    const count = w > 30 ? 8 : w > 16 ? 5 : 1;
    brickFace(stone, wall.point(0), wall.point(w), 14.12, t.lintel, 3.6);
    const bay = (w - 1.2) / count;
    for (let j = 0; j <= count; j++) {
      const x = 0.6 + j * bay;
      wall.band(x - 0.49, x + 0.49, 3.6, 13.64, 0.31, t.lintel);
      wall.band(x - 0.6, x + 0.6, 13.64, 14.12, 0.47, t.cornice);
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
        sash(glass, wall, c, 1.52, 5.12, 8.64, j);
        wall.band(c - 0.95, c + 0.95, 4.9, 5.12, 0.27, t.cornice);
      }
      sash(glass, wall, c, 1.52, 10.91, 12.81, j + 2);
    }
  });
  portico(mass, f);
  // Stepped frieze spanning the free columns and recessed entrance.
  for (const [base, top, extra, tone] of [[14.12, 14.53, 0.36, t.lintel], [14.53, 15.63, 0.19, t.cornice],
    [15.63, 15.94, 0.46, t.lintel], [15.94, 16.1, 0.52, t.slate], [16.1, 16.27, 0.76, t.lintel]]) {
    f.band(-2.13 - extra, f.length + 2.13 + extra, base, top, extra, tone, -46.56 - extra);
  }
  templeRoof(mass, f);
  return flight(f);
}
