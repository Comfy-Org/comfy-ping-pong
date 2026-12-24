import { IcosahedronGeometry } from 'three';
import { FRONTAGE as tone } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { lotPlan } from './LotPlan.js';

// Local rectangles run along the rank, then across it into the bay.
function rect(at, w, d, t = 0, v = 0) {
  return [at(t - w, v - d), at(t + w, v - d), at(t + w, v + d), at(t - w, v + d)];
}

function wheelStop({ at, side, yaw }, mass, shadows) {
  const end = side * 1.94;
  const [x, z] = at(0, end);
  const foot = rect(at, 0.84, 0.105, 0, end);
  const shoulder = rect(at, 0.84, 0.098, 0, end);
  mass.loft(foot, shoulder, 0, 0.075, tone.cornice);
  mass.loft(shoulder, rect(at, 0.8, 0.064, 0, end), 0.075, 0.15, tone.precast, { cap: true });
  shadows.pad(x, STREET, z, 1.7, 0.23, yaw, 0.23, 0.55);
}

function light({ x, z, at }, mass, shadows, colliders) {
  // The paired flat heads aim down the aisle. The pedestal occupies
  // the middle of the bed, never the clear pavement alongside it.
  const block = (ring, base, top, color) => mass.loft(ring, ring, base, top, color, { cap: true, soffit: base > 6 });
  block(rect(at, 0.29, 0.29), 0, 0.68, tone.cornice);
  block(rect(at, 0.19, 0.19), 0.68, 0.83, tone.slate);
  mass.loft(rect(at, 0.112, 0.112), rect(at, 0.078, 0.078), 0.83, 7.44, tone.recess, { cap: true });
  block(rect(at, 0.88, 0.07), 7.16, 7.29, tone.slate);
  for (const side of [-1, 1]) {
    block(rect(at, 0.39, 0.25, 0.97 * side), 7.21, 7.42, tone.recess);
    block(rect(at, 0.33, 0.21, 0.97 * side), 7.17, 7.21, tone.lintel);
  }
  shadows.disc(x, STREET, z, 0.35, 1.12, 0.7);
  colliders.push({ minX: x - 0.29, maxX: x + 0.29, minZ: z - 0.29, maxZ: z + 0.29, name: 'lamp' });
}

function island(bay, lamp, turf, shrubs, mass, shadows, colliders, trees) {
  const { at, x, z, seed, yaw } = bay;
  const rim = inset => {
    const w = 1.21 - inset, d = 2.34 - inset, r = 0.53 - inset * 0.56;
    return [at(-w + r, -d), at(w - r, -d), at(w, -d + r), at(w, d - r),
      at(w - r, d), at(-w + r, d), at(-w, d - r), at(-w, -d + r)];
  };
  // The concrete rises around a recessed bed. Build the rim in
  // sections so the turf can share the existing ground layer.
  const outside = rim(0), inside = rim(0.22);
  turf.shape(outside);
  for (let i = 0; i < outside.length; i++) {
    const j = (i + 1) % outside.length;
    const stone = [outside[i], outside[j], inside[j], inside[i]];
    mass.loft(stone, stone, 0, 0.16, i % 2 ? tone.cornice : tone.precast, { cap: true });
  }
  if (lamp) light(bay, mass, shadows, colliders);
  else trees.push({ id: seed, at: [x, z], size: 0.68, clearance: 2.65 });
  for (const side of [-1, 1]) {
    const [a, b] = at(0, side * 1.3);
    shadows.disc(a, STREET, b, 0.51, 1.08, 0.56);
    for (const t of [-0.38, 0.35]) {
      const [px, pz] = at(t, side * (t > 0 ? 1.21 : 1.37));
      const h = 0.34 + (seed % 9) * 0.019 + 0.08 * t;
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.53, h, 0.65), px, STREET + h * 0.72, pz, yaw);
    }
  }
}

// A short centre stripe, an exit bar and paired arrows just inside
// the entrance. The asphalt layer covers everything below this paint.
function entrance({ at, half, cheeks }, { white, yellow }, mass) {
  for (const lip of cheeks) {
    for (const side of [-1, 1]) {
      const base = rect(lip.at, 0.93, 0.16, side * 0.94);
      const bevel = rect(lip.at, 0.69, 0.13, side * 0.7);
      mass.loft(base, bevel, 0, 0.14, tone.precast, { cap: true });
    }
  }
  yellow.ribbon([at(-1.86, 0), at(1.86, 0)], 0.12, false);
  white.ribbon([at(-1.78, -0.24), at(-1.78, -half + 0.36)], 0.19, false);
  for (const side of [-1, 1]) {
    const p = (t, d) => at(side * t, side * (half * 0.5 + d));
    white.ribbon([p(-1.17, 0), p(0.56, 0)], 0.16, false);
    white.shape([p(0.32, -0.49), p(1.33, 0), p(0.32, 0.49), p(0.54, 0)]);
  }
}

export function surfaceLots(plan, avenues, { mass, turf, shrubs, shadows, colliders, kerbs, roadway }) {
  const { rows, entrances } = lotPlan(plan, avenues, [kerbs, roadway, turf, avenues.crossingBed]);
  const { stalls, trees, bays } = avenues;
  for (const gate of entrances) entrance(gate, avenues, mass);

  // Reserve end caps near the entrances and break up the longer
  // ranks. Stagger trees and twin heads between neighbouring rows.
  const beds = [], lamps = [];
  const near = (a, b, d) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < d * d;
  for (const row of rows) {
    let stripe = false;
    for (let i = 0; i < row.length; i++) {
      const bay = row[i];
      const { x, z, yaw, at, side, seed } = bay;
      const end = i === 0 || i === row.length - 1;
      const gateway = end && entrances.some(e => near(bay, e, 10));
      if (row.length >= 4 && (gateway || (end && row.length >= 7) || i % 12 === 11)
          && !beds.some(b => near(bay, b, gateway ? 8 : 16))) {
        const lamp = !lamps.some(b => near(bay, b, 33));
        island(bay, lamp, turf, shrubs, mass, shadows, colliders, trees);
        stripe = false;
        beds.push(bay);
        if (lamp) lamps.push(bay);
        continue;
      }

      // A stripe between two bays is shared. Return it across the
      // head of the stall, leaving the opening clear to the aisle.
      for (const t of [-1.4, 1.4]) {
        if (t < 0 && stripe) continue;
        stalls.ribbon([at(t, -2.37), at(t, 2.37)], 0.105, false);
      }
      stalls.ribbon([at(-1.4, side * 2.32), at(1.4, side * 2.32)], 0.105, false);
      stripe = true;
      wheelStop(bay, mass, shadows);
      const radius = Math.hypot(x, z);
      if (seed % 100 < (radius < 350 ? 45 : radius < 465 ? 25 : 13)) {
        bays.push({ x, z, yaw: yaw + (seed & 256 ? Math.PI : 0), seed });
      }
    }
  }
}
