import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';

// Keep the fixtures within the square of the existing pier cap.
// The park side and the walk side both see the lantern and brickwork.
function gatePier(mass, { band, rect, panel }, x) {
  const square = r => rect(x - r, x + r, r, -r);
  const pier = (base, top, r, tone) => band(x - r, x + r, base, top, r, tone, -r);
  pier(0, 1.31, 0.16, t.masonry[2]);
  for (let i = 1; i < 15; i++) {
    const y = i * 0.084;
    panel(x - 0.16, x + 0.16, y, y + 0.009, t.stone, 0.165);
    panel(x + 0.16, x - 0.16, y, y + 0.009, t.stone, 0.165);
  }
  pier(0, 0.13, 0.18, t.cornice);
  pier(1.24, 1.31, 0.177, t.stationBrick);
  pier(1.31, 1.39, 0.21, t.precast);
  mass.loft(square(0.21), square(0.14), 1.39, 1.45, t.lintel, { cap: true });
  pier(1.45, 1.53, 0.107, t.tires);
  pier(1.53, 1.81, 0.083, t.shop);
  for (const u of [x - 0.085, x + 0.085]) {
    for (const d of [-0.085, 0.085]) band(u - 0.012, u + 0.012, 1.53, 1.81, d + 0.012, t.tires, d - 0.012);
  }
  pier(1.81, 1.84, 0.136, t.tires);
  mass.loft(square(0.136), square(0.032), 1.84, 1.95, t.slate, { cap: true });
  pier(1.95, 2, 0.027, t.tires);
}

// The small lawn and dog run at York and Duke. The park outline and
// the curved sidewalk are mapped separately. Fit the garden furniture
// to an inset of the lawn, leaving the entire public walk outside it.
export function farragutPark(plan, mass, trees, clay) {
  const { ring } = plan.areas.find(a => a.id === 1055968671);
  const inset = ring.map(([x, z]) => [-469 + (x + 469) * 0.92, 132 + (z - 132) * 0.92]);
  const side = i => face(mass, inset[i], inset[(i + 1) % inset.length]);
  const iron = t.paint[6];
  function fence(f, l, r) {
    const { band, panel } = f;
    const n = Math.ceil((r - l) / 2.65);
    for (let i = 0; i < n; i++) {
      const a = l + i * (r - l) / n, b = l + (i + 1) * (r - l) / n;
      band(a - 0.055, a + 0.055, 0, 1.19, 0.055, iron, -0.055);
      band(a - 0.08, a + 0.08, 1.19, 1.24, 0.08, t.slate, -0.08);
      for (const y of [0.16, 1.02]) band(a, b, y, y + 0.057, 0.036, iron, -0.036);
      // Both sides of the park are visible from the street.
      const bars = Math.ceil((b - a) / 0.17);
      for (let j = 1; j < bars; j++) {
        const x = a + j * (b - a) / bars;
        panel(x - 0.019, x + 0.019, 0.11, 1.13, iron, 0.012);
        panel(x + 0.019, x - 0.019, 0.11, 1.13, iron, 0.012);
      }
    }
  }

  // Brick thresholds at the corner crossing and the Bute end. A
  // return either side of each gate leaves the approach open.
  inset.forEach((_, i) => {
    const f = side(i), w = f.length;
    if (i !== 2 && i !== 7) return fence(f, 0, w);
    const mid = w / 2;
    clay.ribbon([f.point(mid, 2.25), f.point(mid, -2.7)], 2.35, false);
    fence(f, 0, mid - 1.05);
    fence(f, mid + 1.05, w);
    for (const s of [-1, 1]) {
      const x = mid + s * 1.05;
      const p = d => f.point(x, d);
      fence(face(mass, p(0), p(-1.8)), 0, 1.8);
      gatePier(mass, f, x);
      f.band(x - 0.06, x + 0.06, 0, 1.19, -1.74, iron, -1.86);
    }
  });

  // Face the slatted benches into the lawn. Keep the middle free
  // for play and place the trunks clear of the seating aprons.
  for (const [i, d] of [[8, 9], [8, 20], [9, 12], [9, 22]]) {
    const { band, point, rect } = side(i);
    clay.ribbon([point(d - 1.57, -1.33), point(d + 1.57, -1.33)], 1.82, false);
    for (const x of [d - 0.86, d + 0.86]) {
      // Splayed cast feet, a rounded arm and a raked back upright.
      const strap = z => rect(x - 0.039, x + 0.039, z + 0.035, z - 0.035);
      for (const s of [-1, 1]) {
        const z = -1.23 + s * 0.201;
        band(x - 0.086, x + 0.086, 0, 0.043, z + 0.068, iron, z - 0.068);
        mass.loft(strap(z), strap(-1.23 + s * 0.133), 0.043, 0.39, iron);
      }
      band(x - 0.051, x + 0.051, 0.38, 0.425, -0.94, iron, -1.46);
      mass.loft(strap(-1.07), strap(-0.932), 0.41, 0.94, iron, { cap: true });
      mass.loft(strap(-1.38), strap(-1.446), 0.48, 0.634, iron);
      mass.loft(strap(-1.446), strap(-1.395), 0.634, 0.706, iron, { soffit: true });
      band(x - 0.039, x + 0.039, 0.681, 0.729, -0.98, iron, -1.414);
    }
    for (let j = 0; j < 5; j++) {
      const z = -0.98 - 0.11 * j;
      band(d - 1.05, d + 1.05, 0.42, 0.48, z, t.bronze, z - 0.092);
    }
    for (const y of [0.56, 0.69, 0.82]) {
      const slat = h => {
        const z = -1.095 + (h - 0.41) * 0.26;
        return rect(d - 1.05, d + 1.05, z, z - 0.057);
      };
      mass.loft(slat(y), slat(y + 0.106), y, y + 0.106, t.masonry[2], { cap: true, soffit: true });
    }
  }
  const grove = [[-481.3, 124], [-463, 122.8], [-455.5, 129.7], [-468.4, 142.6], [-475.7, 138.9]];
  grove.forEach((at, i) => {
    trees.push({ at, id: -1055968671 - i, size: 1.04 + (i % 3) * 0.1, spreading: true });
    const bed = Array.from({ length: 16 }, (_, j) => {
      const a = j * Math.PI / 8;
      return [at[0] + 1.24 * Math.cos(a), at[1] + 1.24 * Math.sin(a)];
    });
    mass.block(bed, { top: 0.025, tone: t.bronze, roof: t.bronze, edges: false });
  });
}
