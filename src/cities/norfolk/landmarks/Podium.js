import * as THREE from 'three';
import { within, strips } from '../plan.js';
import { coping, concreteDeep, ribbed, bronze } from '../materials.js';
import { Parts } from './parts.js';

// The fixed cameras, arena and start are relative to the plaza (y = 0).
// Street level is below it. Use the same risers for the mesh and the feet.
const RISERS = 11, RISE = 0.15;
export const STREET = -RISERS * RISE;

/** Each mapped flight runs from the sidewalk to a vertex of the plaza.
 * The broad Monticello approach has two landings between its three runs. */
function flight(bottom, top, width) {
  const dx = bottom[0] - top[0], dz = bottom[1] - top[1];
  const length = Math.hypot(dx, dz);
  const u = dx / length, v = dz / length;
  const at = (along, across = 0) => [top[0] + along * u + across * v, top[1] + along * v - across * u];
  const wide = length > 14;
  const weights = Array.from({ length: RISERS }, (_, i) => wide && (i === 3 || i === 7) ? 5 : 1);
  const tread = (length - 0.9) / weights.reduce((a, b) => a + b, 0);
  let end = 0;
  const steps = weights.map((weight, i) => {
    const start = end;
    end += weight * tread;
    return { start, end, y: -i * RISE };
  });
  return { top, u, v, at, steps, width, end, turn: Math.atan2(u, v) };
}

export function buildPodium(plaza, paths, hall, shadows) {
  const group = new THREE.Group();
  group.name = 'Scope podium';
  const flights = [], colliders = [];
  const rails = new Parts(), walls = new Parts(), cap = new Parts(), stair = new Parts();
  const onRim = (p) => plaza.ring.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 0.2);
  for (const path of paths) {
    if (path.kind !== 'steps') continue;
    let [bottom, top] = [path.pts[0], path.pts.at(-1)];
    if (onRim(bottom)) [bottom, top] = [top, bottom];
    if (!onRim(top)) continue;
    const width = top[1] > 90 ? 10 : top[0] < -60 && top[1] > 0 ? 20 : 4;
    const f = flight(bottom, top, width);
    flights.push(f);
    const [bx, bz] = f.at(f.end);
    shadows.pad(bx, STREET, bz, width, 0.08, f.turn, 0.9, 0.48);
    for (const { start, end, y } of f.steps) {
      const [x, z] = f.at((start + end) / 2);
      const [rx, rz] = f.at(start);
      if (start) shadows.pad(rx, y, rz, width, 0.06, f.turn, 0.35, 0.44);
      stair.box(width, y - STREET, end - start, x, STREET, z, f.turn);
      cap.box(width, 0.043, 0.07, ...stepEdge(f, end, y), f.turn);
    }
    // Solid edges to the stairs keep the walker from stepping sideways
    // off an upper landing straight down onto the lower pavement.
    for (const side of [-1, 1]) {
      const offset = side * (width / 2 + 0.22);
      for (const { start, end, y } of f.steps) {
        const [x, z] = f.at((start + end) / 2, offset);
        walls.box(0.44, y - STREET + 0.28, end - start, x, STREET, z, f.turn);
      }
      // Follow the actual landings with a continuous bronze handrail.
      let previous;
      for (let j = 0; j < f.steps.length; j++) {
        const { start, end, y } = f.steps[j];
        const t = (start + end) / 2;
        const [x, z] = f.at(t, offset);
        if (j % 2 === 0) rails.box(0.085, 0.78, 0.085, x, y + 0.24, z, f.turn);
        if (previous !== undefined) {
          const run = t - previous;
          const [cx, cz] = f.at(t - run / 2, offset);
          const segment = new THREE.BoxGeometry(0.1, 0.09, Math.hypot(run, RISE) + 0.02);
          rails.add(segment.rotateX(Math.atan2(RISE, run)), cx, y + 1.01 + RISE / 2, cz, f.turn);
        }
        previous = t;
      }
      const sideWall = [f.at(0, offset - 0.22), f.at(f.end, offset - 0.22), f.at(f.end, offset + 0.22), f.at(0, offset + 0.22)];
      colliders.push(...strips(sideWall, { step: 0.55 }));
    }
  }

  // Leave an opening at the head of each flight. The slab itself runs
  // uninterrupted behind the openings to meet the uppermost tread.
  for (let i = 0; i < plaza.ring.length; i++) {
    const a = plaza.ring[i], b = plaza.ring[(i + 1) % plaza.ring.length];
    // The hall foundation closes the recessed sides of the plaza.
    if (hall && [a, b].every(([x, z]) => x >= hall.minX - 0.1 && x <= hall.maxX + 0.1 &&
      z >= hall.minZ - 0.1 && z <= hall.maxZ + 0.1)) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const turn = Math.atan2(-dz, dx);
    const point = (s, out = 0) => [a[0] + (dx * s + dz * out) / len, a[1] + (dz * s - dx * out) / len];
    // A wide landing can extend past the next vertex along the rim.
    const opening = (p) => {
      let gap = 0;
      for (const f of flights) {
        const distance = Math.hypot(f.top[0] - p[0], f.top[1] - p[1]);
        gap = Math.max(gap, f.width / 2 - distance);
      }
      return gap;
    };
    const [x, z] = point(len / 2, -0.1);
    shadows.pad(x, STREET, z, len, 0.23, turn, 2.4, 0.57);
    walls.box(len + 0.06, -STREET, 0.23, x, STREET, z, turn);
    const first = opening(a), last = len - opening(b);
    if (last <= first) continue;
    const [px, pz] = point((last + first) / 2);
    walls.box(last - first, 0.45, 0.45, px, 0, pz, turn);
    cap.box(last - first, 0.12, 0.57, px, 0.45, pz, turn);
    const edge = [point(first, -0.24), point(last, -0.24), point(last, 0.24), point(first, 0.24)];
    colliders.push(...strips(edge, { step: 0.8 }));
  }
  group.add(rails.mesh(bronze(), 'Podium handrails'), walls.mesh(ribbed(), 'Plaza retaining walls'), cap.mesh(coping(), 'Podium coping'), stair.mesh(concreteDeep(), 'Plaza stairs'));

  const { minX, maxX, minZ, maxZ } = plaza.box;
  function groundAt(x, z) {
    if (x < minX - 21 || x > maxX + 21 || z < minZ - 21 || z > maxZ + 21) return STREET;
    if (within(plaza.ring, x, z)) return 0;
    for (const f of flights) {
      const dx = x - f.top[0], dz = z - f.top[1];
      const t = dx * f.u + dz * f.v;
      if (t < -0.25 || t > f.end || Math.abs(dx * f.v - dz * f.u) > f.width / 2) continue;
      return f.steps.find((s) => t <= s.end).y;
    }
    return STREET;
  }
  return { group, colliders, groundAt, flights };
}

function stepEdge(f, end, y) {
  const [x, z] = f.at(end - 0.03);
  return [x, y - 0.04, z];
}
