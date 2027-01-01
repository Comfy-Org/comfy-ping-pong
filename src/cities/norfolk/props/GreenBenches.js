import * as THREE from 'three';
import { STREET } from '../landmarks/Podium.js';
import { strips } from '../plan.js';
import { gardenFootprints } from './GreenGardens.js';
import { buildBenches, indexedSection } from './BenchFittings.js';
import { HALF_WALK, seatOffsets } from './GreenPaving.js';

const LENGTH = 2.04, LEG = 0.87, FEET = [-0.21, 0.224];

// Set the seats back from the mapped walk edge, leaving room for knees
// and feet on the brick. Each local +Z points back across the path.
function sites(paths) {
  const out = [];
  function beside(id, segment, distance, side) {
    const path = paths.find((p) => p.id === id);
    if (!path?.pts[segment + 1]) return;
    const [x, z] = path.pts[segment], [a, b] = path.pts[segment + 1];
    const length = Math.hypot(a - x, b - z);
    const u = (a - x) / length, v = (b - z) / length;
    const offset = side * (path.width / 2 + 1.08);
    out.push({ x: x + u * distance + v * offset, y: STREET,
      z: z + v * distance - u * offset, turn: Math.atan2(-v * side, u * side),
      reach: Math.abs(offset) - HALF_WALK });
  }
  // Alternate sides on the two approaches from Freemason Street.
  beside(407973523, 0, 20, 1);
  beside(407973523, 1, 8, -1);
  beside(407973525, 1, 7, -1);
  beside(407973525, 0, 13, 1);
  // Inward-facing seats in the gaps between the five spokes of the circle.
  const radius = 7;
  for (const angle of [0, 90, 174]) {
    const turn = angle * Math.PI / 180;
    out.push({ x: -33.1 - radius * Math.sin(turn), y: STREET, z: 326.17 - radius * Math.cos(turn), turn, radius });
  }
  // Leave both branches to the event floor open.
  beside(1055784497, 0, 11, 1);
  beside(407973530, 1, 11, 1);
  beside(407973530, 2, 22, 1);
  // Match the two bays between paired lanterns on the mall axis.
  for (const side of [-1, 1]) {
    for (const distance of seatOffsets) beside(407973528, 1, distance, side);
  }
  return out;
}

// Cast ends with a swept arch below the seat and a rolled hand rest.
// A brass boss sits in each scroll, echoed by the smaller back pins.
function castings() {
  const iron = [], brass = [];
  const end = new THREE.Shape();
  end.moveTo(-0.25, 0.03);
  end.quadraticCurveTo(-0.14, 0.26, -0.259, 0.39);
  end.lineTo(-0.35, 0.9);
  end.lineTo(-0.289, 0.9);
  end.lineTo(-0.199, 0.392);
  end.lineTo(0.271, 0.413);
  end.lineTo(0.271, 0.36);
  end.bezierCurveTo(0.182, 0.31, 0.172, 0.21, 0.264, 0.03);
  end.lineTo(0.19, 0.03);
  end.bezierCurveTo(0.105, 0.43, -0.09, 0.43, -0.176, 0.03);
  end.closePath();

  const arm = new THREE.Shape();
  arm.moveTo(-0.232, 0.71);
  arm.bezierCurveTo(-0.094, 0.638, 0.154, 0.756, 0.23, 0.663);
  arm.quadraticCurveTo(0.271, 0.598, 0.202, 0.56);
  arm.quadraticCurveTo(0.15, 0.524, 0.139, 0.442);
  arm.lineTo(0.08, 0.442);
  arm.quadraticCurveTo(0.11, 0.575, 0.166, 0.594);
  arm.lineTo(0.163, 0.64);
  arm.bezierCurveTo(0.08, 0.681, -0.105, 0.589, -0.232, 0.661);
  arm.closePath();

  const support = indexedSection(end, 0.087);
  const armrest = indexedSection(arm, 0.073);
  for (const x of [-LEG, LEG]) {
    iron.push(support.clone().translate(x, 0, 0), armrest.clone().translate(x, 0, 0));
    const roll = (r, w) => new THREE.CylinderGeometry(r, r, w, 16)
      .rotateZ(Math.PI / 2).translate(x, 0.62, 0.193);
    iron.push(roll(0.061, 0.091));
    brass.push(roll(0.032, 0.101));
    brass.push(new THREE.SphereGeometry(0.047, 10, 6).translate(x, 0.9, -0.32));
  }
  iron.push(new THREE.CylinderGeometry(0.033, 0.033, 2 * LEG, 10)
    .rotateZ(Math.PI / 2).translate(0, 0.349, 0.024));
  return { iron, brass };
}

export function buildGreenBenches(paths, { brick, walks }, shadows, paving) {
  const seats = sites(paths), colliders = gardenFootprints(brick, shadows);
  for (const { x, z, turn, radius, reach } of seats) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const point = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    // Clip the rear corners of each flush bay and finish with a stone
    // border. The front edge tucks under the walk, even on the circle.
    const rim = [point(-1.47, 1.64), point(-1.47, -0.43), point(-1.18, -0.72),
      point(1.18, -0.72), point(1.47, -0.43), point(1.47, 1.64)];
    brick.shape(rim);
    walks.ribbon(rim, 0.12, false);
    paving.seatBay(point, shadows, { leg: LEG, feet: FEET, radius, reach });
    // Narrow strips hug the rotated seat instead of blocking the corners
    // of a diagonal bench's bounding box.
    const half = LENGTH / 2;
    colliders.push(...strips([point(-half, -0.35), point(half, -0.35), point(half, 0.29), point(-half, 0.29)],
      { step: 0.16, name: 'bench' }));
  }
  const group = buildBenches('MacArthur Green benches', seats, shadows, { length: LENGTH, leg: LEG, feet: FEET }, castings());
  return { group, colliders };
}
