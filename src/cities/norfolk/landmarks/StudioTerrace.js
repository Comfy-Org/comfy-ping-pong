import { FRONTAGE as t } from '../materials.js';
import { gardenPlanting, studioTable } from './StudioGarden.js';
import { guard } from './FusionTerraces.js';
import { brickFace, face, lights } from './StreetFront.js';

// Two Duke bays and one garden bay turn in below the cream bands.
// The garden face passed to the window grid stops at the tower jamb.
export function studioSpan(w, i) {
  return [i === 3 ? w / 8 : 0, i === 2 ? w * 7 / 9 : w];
}

export function studioTerrace(mass, glass, bricks, ring, top) {
  const duke = face(mass, ring[2], ring[3]), garden = face(mass, ring[3], ring[4]);
  const a = duke.point(studioSpan(duke.length, 2)[1]), c = garden.point(garden.length / 10);
  const b = a.map((v, i) => v + c[i] - ring[3][i]);
  const deck = [a, ring[3], c, b];
  const front = face(mass, a, ring[3]), side = face(mass, ring[3], c);
  const back = face(mass, b, c), end = face(mass, a, b);
  const x = front.length / 4, floor = 0.78;
  // Keep the entrance opposite the same break in the planting.
  for (const f of [back, end]) {
    brickFace(bricks, f.point(0), f.point(f.length), 3.21, t.windows[3]);
    const width = f === back ? 4.56 : f.length - 0.44;
    lights(glass, f, 0.18, width, floor, 3.21, 4, t.tires);
    for (let j = 1; j < 4; j++) {
      const u = 0.18 + (width - 0.18) * j / 4;
      f.band(u - 0.032, u + 0.032, floor, 3.21, 0.134, t.slate);
    }
  }
  lights(glass, back, back.length - 1.32, back.length - 0.69, floor, 3.21, 1, t.tires);
  back.band(x - 1.13, x + 1.13, 3.06, 3.17, 0.19, t.slate);
  back.band(x - 1.13, x + 1.13, floor, floor + 0.18, 0.19, t.slate);
  for (const sign of [-1, 1]) {
    const handle = x + sign * 0.13;
    back.band(handle - 0.024, handle + 0.024, floor + 0.86, floor + 1.54, 0.229, t.silver, 0.087);
  }

  // Return the slab and soffit into the cut. A charcoal brick pier
  // carries the free corner, with clear views through on both sides.
  for (const [base, high, tone] of [[0, floor - 0.12, t.recess], [floor - 0.12, floor, t.precast],
    [3.21, top, t.slate]]) {
    mass.block(deck, { base, top: high, tone, edges: false, soffit: true });
  }
  const pier = front.rect(front.length - 1.18, front.length, 0.052, -1.04);
  mass.block(pier, { top, tone: t.slate, edges: false });
  pier.forEach((p, i) => brickFace(bricks, p, pier[(i + 1) % 4], top, t.windows[3], 0, { offset: 0 }));
  for (const f of [front, side]) {
    const l = f === front ? 0 : 1.04, r = f === front ? f.length - 1.18 : f.length;
    brickFace(bricks, f.point(l), f.point(r), floor - 0.12, t.windows[3]);
    f.band(l, r, floor - 0.12, floor, 0.086, t.precast);
    for (let j = 0; j < 3; j++) {
      const u = l + (r - l) * (j + 0.5) / 3;
      f.band(u - 0.087, u + 0.087, 3.186, 3.21, -0.61, t.lintel, -0.78);
    }
    // The upper wall spans the full recess. The slit beside the
    // corner pier separates the brickwork from the window ribbon.
    brickFace(bricks, f.point(l), f.point(r), 6.64, t.windows[3], 3.89);
    if (f === front) {
      lights(glass, f, 0.08, 3.39, 3.89, 6.64, 3, t.tires);
      lights(glass, f, r - 0.72, r - 0.16, 3.89, 6.64, 1, t.tires);
    } else lights(glass, f, l + 0.25, r - 0.04, 3.89, 6.64, 3, t.tires);
  }

  // Four risers in front of the fifth, the terrace lip. The handrails
  // finish within the verge. Leave the whole through walk open.
  const { band, rect } = front;
  const half = 1.13, run = 0.29, rise = floor / 5;
  for (let j = 1; j <= 4; j++) {
    const d = j * run, y = floor - j * rise;
    band(x - half, x + half, 0, y, d, t.cornice, d - run);
    band(x - half, x + half, y - 0.042, y, d + 0.022, t.precast, d);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.066);
    const rail = d => rect(u - 0.032, u + 0.032, d + 0.047, d - 0.047);
    mass.loft(rail(4 * run), rail(0), rise + 0.92, floor + 0.92, t.slate, { cap: true });
    band(u - 0.029, u + 0.029, rise, rise + 0.98, 4 * run - 0.06, t.slate, 4 * run - 0.12);
    band(u - 0.032, u + 0.032, floor, floor + 0.95, -0.034, t.slate, -0.098);
  }
  guard(front, x + half, front.length - 1.2, floor, floor + 0.96, -0.074, 3, t.slate);
  guard(front, 0.03, x - half, floor, floor + 0.96, -0.074, 1, t.slate);
  guard(side, 1.1, side.length - 0.05, floor, floor + 0.96, -0.084, 2, t.slate);
  // Break the planting at the stair and carry the approach paving
  // up to the first tread without extending the rail over the walk.
  band(x - 1.29, x + 1.29, 0, 0.016, 1.76, t.cornice, 1.16);
  for (let i = 0; i < 3; i++) {
    const u = x - 1.28 + i * 0.86;
    band(u, u + 0.84, 0.016, 0.024, 1.75, t.precast, 1.18);
  }
  for (const [l, r] of [[-4.18, x - 1.36], [x + 1.36, front.length - 0.13]]) {
    band(l, r, 0, 0.097, 0.94, t.bronze, 0.11);
    band(l, r, 0.013, 0.124, 1.02, t.cornice, 0.94);
    gardenPlanting(mass, front.point, l + 0.08, r - 0.08, 0.19, 0.86, 0.097, 0.65);
  }
  const seating = face(mass, front.point(0, -2.52), front.point(front.length, -2.52));
  studioTable(mass, seating, 5.72, floor);
  return [...ring.slice(0, 3), a, b, c, ...ring.slice(4)];
}
