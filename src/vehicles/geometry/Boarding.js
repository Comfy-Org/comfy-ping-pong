// Only the near detail level has working doors. The fixed vestibules join its
// ordinary trim, with one rigid mesh per pivoting leaf and no new materials.
import * as THREE from 'three';
import { block, flip, inset, merge } from './Parts.js';
import { deform } from './Shell.js';

// Replace just the kerb-side cap. Cutting the entire extrusion would
// put the openings through the opposite side of the bus as well.
export function openSide(shell, profile, bevel, x, doors, floor, head) {
  const p = shell.attributes.position, keep = [];
  for (let i = 0; i < p.count; i += 3) {
    if (Math.min(p.getX(i), p.getX(i + 1), p.getX(i + 2)) < x - .0001) keep.push(i, i + 1, i + 2);
  }
  shell.setIndex(keep);
  const points = ring => ring.map(([z, y]) => new THREE.Vector2(z, y));
  // Match the bevel offset of extrudeProfile, including the wheel arches.
  const side = new THREE.Shape(points(inset(profile, bevel * .8)));
  for (const [a, b] of doors) {
    side.holes.push(new THREE.Path(points([[a, floor], [a, head], [b, head], [b, floor]])));
  }
  const panel = new THREE.ShapeGeometry(side).rotateY(-Math.PI / 2).translate(x, 0, 0);
  flip(panel);
  return panel;
}

export function vestibule(k, trim, leaves, a, b, floor, head, band) {
  const x = k.W / 2, mid = (a + b) / 2, h = head - floor, y = floor + h / 2;
  const rubber = '#17181a', edge = '#2a2d30', rail = '#ffb347';
  // Low floor, ribbed nosing, dark aisle and the handrails just
  // beyond the sweep of the two inward-turning leaves.
  const lamps = [
    block(.14, .024, b - a - .16, x - .32, head - .01, mid, edge),
    block(.018, .032, b - a - .18, x + .035, floor - .03, mid, edge),
  ];
  trim.push(block(1.8, .075, b - a, x - .87, floor - .036, mid, edge),
    block(.073, .024, b - a, x - .01, floor + .01, mid, rail),
    block(.04, h, b - a, x - 1.75, y, mid, rubber),
    block(.06, 1.05, b - a - .08, x - 1.72, y + .25, mid, '#304553'),
    block(.052, .05, b - a, x - 1.59, floor + 1.04, mid, rail),
    block(1.8, .1, b - a + .1, x - .87, head + .045, mid, rubber),
    block(.11, .085, b - a + .12, x, head + .048, mid, edge));
  for (let i = 0; i < 4; i++) trim.push(block(.022, .01, b - a - .1, x - .09 - i * .045, floor + .005, mid, rubber));
  for (const sign of [1, -1]) {
    const z = sign === 1 ? a : b;
    lamps.push(block(.024, .14, .03, x + .032, floor + .19, z, edge));
    trim.push(block(1.8, h, .065, x - .87, y, z, rubber),
      block(.046, h, .046, x - 1.59, y, z + sign * .12, rail),
      block(.058, .05, .058, x - .76, floor + 1.68, z + sign * .115, edge),
      block(.048, h, .048, x - .76, y, z + sign * .115, rail),
      block(.44, .047, .05, x - .97, floor + .97, z + sign * .115, rail),
      block(.075, .22, .074, x - .76, floor + .115, z + sign * .115, edge));
    const pivot = z + sign * .042, span = Math.abs(mid - pivot);
    const center = (pivot + mid) / 2;
    const parts = [
      block(.052, h - .04, span - .006, x, y, center, rubber),
      block(.064, h - .48, span - .095, x, y + .137, center, '#304553'),
      block(.061, .29, span - .058, x, floor + .176, center, band),
      block(.068, .045, span - .04, x, floor + 1.05, center, edge),
      block(.044, .52, .032, x + .047, floor + .9, mid - sign * .085, '#c9ccce'),
    ];
    if (sign === 1) parts.push(block(.057, h - .04, .022, x, y, mid, rubber));
    const geometry = deform(merge(parts), k).translate(-x, 0, -pivot);
    leaves.push({ x, z: pivot, sign, geometry });
  }
  return lamps;
}
