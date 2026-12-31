import { IcosahedronGeometry } from 'three';
import { packedTriangleRanges } from '../../shared/StaticRange.js';
import { Flat } from '../geometry.js';
import { FRONTAGE as tone } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { lotPlan } from './LotPlan.js';
import { LotPaving, accessPairs } from './LotPaving.js';
import { lotFittings, courtIsland, plantedIsland, stopBase, lampCrown } from './LotFittings.js';

// The Market Street court keeps its own approach and original bays.
const marketCourt = 1195338300;

// Local rectangles run along the rank, then across it into the bay.
function rect(at, w, d, t = 0, v = 0) {
  return [at(t - w, v - d), at(t + w, v - d), at(t + w, v + d), at(t - w, v + d)];
}

function wheelStop({ at, side, yaw }, mass, shadows) {
  const end = side * 1.94;
  const [x, z] = at(0, end);
  stopBase(mass, (w, d) => rect(at, w, d, 0, end));
  shadows.pad(x, STREET, z, 1.7, 0.23, yaw, 0.23, 0.55);
}

function light({ x, z, at, lot }, mass, shadows, colliders) {
  // The paired flat heads aim down the aisle. The pedestal occupies
  // the middle of the bed, never the clear pavement alongside it.
  if (lot === marketCourt) {
    const block = (ring, base, top, color) => mass.loft(ring, ring, base, top, color, { cap: true, soffit: base > 6 });
    block(rect(at, 0.29, 0.29), 0, 0.68, tone.cornice);
    block(rect(at, 0.19, 0.19), 0.68, 0.83, tone.slate);
    block(rect(at, 0.88, 0.07), 7.16, 7.29, tone.slate);
    for (const side of [-1, 1]) {
      block(rect(at, 0.39, 0.25, 0.97 * side), 7.21, 7.42, tone.recess);
      block(rect(at, 0.33, 0.21, 0.97 * side), 7.17, 7.21, tone.lintel);
    }
  } else {
    // Chamfered precast pedestal. The anchor plate in lampTrim seats
    // on the bevel, within the original square guard around the pole.
    const plinth = r => [
      at(-r + 0.05, -r), at(r - 0.05, -r), at(r, -r + 0.05), at(r, r - 0.05),
      at(r - 0.05, r), at(-r + 0.05, r), at(-r, r - 0.05), at(-r, -r + 0.05),
    ];
    const base = plinth(0.29);
    mass.loft(base, base, 0, 0.11, tone.roofs[1]);
    mass.loft(base, base, 0.11, 0.65, tone.cornice);
    mass.loft(base, plinth(0.264), 0.65, 0.68, tone.precast, { cap: true });
    lampCrown(mass, at);
  }
  mass.loft(rect(at, 0.112, 0.112), rect(at, 0.078, 0.078), 0.83, 7.44, tone.recess, { cap: true });
  shadows.disc(x, STREET, z, 0.35, 1.12, 0.7);
  colliders.push({ minX: x - 0.29, maxX: x + 0.29, minZ: z - 0.29, maxZ: z + 0.29, name: 'lamp' });
}

// Stagger the crowns and pull their lower branches back from the curb.
// Keep the same eighty triangles per plant as the street planting batch.
function islandShrub(shrubs, bay, side, direction) {
  const phase = bay.seed * 0.17 + side * 2.3 + direction;
  const [x, z] = bay.at(direction * 0.336, side * (1.17 + direction * 0.14 + 0.07 * Math.sin(phase)));
  const height = 0.36 + 0.105 * Math.cos(phase);
  const bush = new IcosahedronGeometry(1, 1);
  const p = bush.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
    const spread = 0.93 + 0.12 * v + 0.08 * Math.sin(6 * u + 4 * w + phase);
    const tip = 0.11 * Math.sin(5 * w - 4 * u + phase);
    p.setXYZ(i, u * spread, v + tip + 0.85, w * spread);
  }
  shrubs.add(bush.scale(0.52, height, 0.58), x, STREET + 0.055, z, bay.yaw);
}

function island(bay, lamp, turf, shrubs, mass, shadows, colliders, trees) {
  const { at, x, z, seed, yaw } = bay;
  const place = ([u, v]) => at(u, v);
  const { rim, kerbs } = bay.lot === marketCourt ? courtIsland : plantedIsland;
  turf.shape(rim.map(place));
  for (const [i, block] of kerbs.entries()) {
    const stone = block.map(place);
    if (bay.lot === marketCourt) mass.loft(stone, stone, 0, 0.16, i % 2 ? tone.cornice : tone.precast, { cap: true });
    else {
      // One open-topped wall per side, closed across the inlet jambs.
      for (let j = 0; j < stone.length; j++) {
        mass.panel(stone[j], stone[(j + 1) % stone.length], 0, 0.128, tone.cornice, 0);
      }
    }
  }
  if (bay.lot !== marketCourt) shadows.pad(x, STREET, z, 2.25, 4.37, yaw, 0.38, 0.45);
  if (lamp) light(bay, mass, shadows, colliders);
  else trees.push({ id: seed, at: [x, z], size: 0.68, clearance: 2.65 });
  for (const side of [-1, 1]) {
    const [a, b] = at(0, side * 1.3);
    shadows.disc(a, STREET, b, 0.51, 1.08, 0.56);
    if (bay.lot !== marketCourt) {
      for (const direction of [-1, 1]) islandShrub(shrubs, bay, side, direction);
      continue;
    }
    for (const t of [-0.38, 0.35]) {
      const [px, pz] = at(t, side * (t > 0 ? 1.21 : 1.37));
      const h = 0.34 + (seed % 9) * 0.019 + 0.08 * t;
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.53, h, 0.65), px, STREET + h * 0.72, pz, yaw);
    }
  }
}

// Each curb is one casting with two sloping ends. Clip the corners
// inside the reserved strip and tilt the amber inserts with the ramp.
function entranceCurb(mass, at) {
  const reach = 1.87, shoulder = 1.39, rise = 0.112;
  const section = (end, w, cut) => [
    at(-end + cut, -w), at(end - cut, -w), at(end, -w + cut), at(end, w - cut),
    at(end - cut, w), at(-end + cut, w), at(-end, w - cut), at(-end, -w + cut),
  ];
  mass.loft(section(reach, 0.16, 0.073), section(shoulder, 0.13, 0.034),
    0, rise, tone.cornice, { cap: true });
  for (const side of [-1, 1]) {
    // Turn both local axes to keep the winding at the opposite end.
    const atEnd = (t, d) => at(side * t, side * d);
    const mark = (y, w, out) => rect(atEnd, out, w, reach - (reach - shoulder) * y / rise);
    mass.loft(mark(0.032, 0.101, 0.012), mark(0.103, 0.101, 0.012),
      0.032, 0.103, tone.roofs[1], { cap: true });
    mass.loft(mark(0.037, 0.088, 0.02), mark(0.098, 0.088, 0.02),
      0.037, 0.098, tone.theatreBlock, { cap: true });
    for (const offset of [0.35, 1.05]) {
      const cap = (w, d, cut) => [
        atEnd(offset - w, -d), atEnd(offset + w - cut, -d), atEnd(offset + w, -d + cut),
        atEnd(offset + w, d - cut), atEnd(offset + w - cut, d), atEnd(offset - w, d),
      ];
      const cut = offset > 1 ? 0.034 : 0.004;
      mass.loft(cap(0.339, 0.13, cut), cap(0.323, 0.115, cut), rise, 0.14, tone.precast, { cap: true });
    }
    const tab = rect(atEnd, 0.085, 0.11, 1.24);
    mass.loft(tab, tab, 0.14, 0.145, tone.theatreBlock, { cap: true });
  }
}

// A short centre stripe, an exit bar and paired arrows just inside
// the entrance. The asphalt layer covers everything below this paint.
function entrance({ at, half, cheeks, lot }, { white, yellow }, mass, shadows) {
  for (const lip of cheeks) {
    if (lot === marketCourt) {
      for (const side of [-1, 1]) {
        const base = rect(lip.at, 0.93, 0.16, side * 0.94);
        const bevel = rect(lip.at, 0.69, 0.13, side * 0.7);
        mass.loft(base, bevel, 0, 0.14, tone.precast, { cap: true });
      }
    } else {
      entranceCurb(mass, lip.at);
      shadows.pad(lip.x, STREET, lip.z, 3.72, 0.31, lip.yaw, 0.17, 0.35);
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

// The base includes mapped lots beyond the fitted bays. Keep each
// triangulated footprint together, including its holes, in survey order.
export function parkingAreas(areas) {
  const flat = new Flat();
  const ranges = packedTriangleRanges(flat.at);
  for (const area of areas) {
    if (area.kind !== 'parking') continue;
    flat.shape(area.ring, area.holes);
    ranges.finish();
  }
  return { flat, sizes: ranges.sizes };
}

export function surfaceLots(plan, avenues, { mass, turf, shrubs, shadows, colliders, kerbs, roadway }) {
  const { rows, entrances } = lotPlan(plan, avenues, [kerbs, roadway, turf, avenues.crossingBed]);
  const { stalls, trees, bays } = avenues;
  for (const gate of entrances) entrance(gate, avenues, mass, shadows);

  // Reserve end caps near the entrances and break up the longer
  // ranks. Stagger trees and twin heads between neighbouring rows.
  const beds = [], lamps = [], ranks = [];
  const near = (a, b, d) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < d * d;
  for (const row of rows) {
    let rank;
    for (let i = 0; i < row.length; i++) {
      const bay = row[i];
      const { x, z, yaw, at, side, seed } = bay;
      const end = i === 0 || i === row.length - 1;
      const gateway = end && entrances.some(e => near(bay, e, 10));
      if (row.length >= 4 && (gateway || (end && row.length >= 7) || i % 12 === 11)
          && !beds.some(b => near(bay, b, gateway ? 8 : 16))) {
        const lamp = !lamps.some(b => near(bay, b, 33));
        island(bay, lamp, turf, shrubs, mass, shadows, colliders, trees);
        rank = null;
        beds.push(bay);
        if (lamp) lamps.push(bay);
        continue;
      }

      // A stripe between two bays is shared. Return it across the
      // head of the stall, leaving the opening clear to the aisle.
      for (const t of [-1.4, 1.4]) {
        if (t < 0 && rank) continue;
        stalls.ribbon([at(t, -2.37), at(t, 2.37)], 0.105, false);
      }
      stalls.ribbon([at(-1.4, side * 2.32), at(1.4, side * 2.32)], 0.105, false);
      if (!rank) {
        rank = [];
        if (bay.lot !== marketCourt) ranks.push(rank);
      }
      const radius = Math.hypot(x, z);
      const parked = seed % 100 < (radius < 350 ? 45 : radius < 465 ? 25 : 13);
      rank.push({ ...bay, parked });
      if (bay.lot === marketCourt) wheelStop(bay, mass, shadows);
      if (parked) {
        bays.push({ x, z, yaw: yaw + (seed & 256 ? Math.PI : 0), seed });
      }
    }
  }

  const paint = accessPairs(ranks, avenues.lotSegments.paths);
  const paving = new LotPaving(), stops = [];
  for (const rank of ranks) {
    for (const bay of rank) {
      if (paving.bay(bay, paint.get(bay))) stops.push(bay);
    }
  }
  const detailed = sites => sites.filter(e => e.lot !== marketCourt);
  return { paving, fittings: lotFittings(stops, detailed(entrances), detailed(beds), detailed(lamps), shadows) };
}
