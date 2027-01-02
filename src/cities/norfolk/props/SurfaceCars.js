import * as THREE from 'three';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';
import { casting } from './Casting.js';
import { FRONTAGE as tones, walkMetal } from '../materials.js';
import { strips } from '../plan.js';
import { STREET } from '../landmarks/Podium.js';
import { space } from './Parking.js';

// Half width and length, belt and roof heights, then the rear
// and front stations of the glass at the belt and at the roof.
const profiles = [
  [0.89, 2.18, 0.93, 1.43, -1.65, 1.23, -1.02, 0.56], // saloon
  [0.83, 1.88, 0.9, 1.47, -1.68, 1.06, -1.41, 0.48], // hatchback
  [0.92, 2.24, 1.06, 1.72, -1.94, 1.32, -1.71, 0.65], // crossover
  [0.91, 2.26, 0.97, 1.84, -2.04, 1.62, -1.96, 0.88], // van
  [0.92, 2.28, 1.1, 1.73, -0.59, 1.27, -0.48, 0.72], // pickup
  [0.88, 2.11, 0.85, 1.32, -1.75, 1.17, -0.94, 0.51], // fastback
];

// The wheel openings follow the two axles. The end pieces retain the
// bumper chamfers and the sill changes length with the parked profile.
function wheelWells(mass, rect, base, w, axle, shoulder, paint) {
  const liner = rect(w - 0.24, axle + 0.36);
  mass.loft(liner, liner, 0.24, 0.68, tones.tires, { soffit: true });
  const sill = rect(w - 0.025, axle - 0.37);
  mass.loft(sill, sill, 0.207, 0.26, tones.recess, { soffit: true });

  // Each horizontal cut gives the half opening at that height.
  // Even the lowest fastback has room for the crown below its belt.
  const cut = gap => {
    const [a, b, c, d] = rect(w, axle + gap);
    return [
      [base[0], base[1], base[2], b, a, base[7]],
      rect(w, axle - gap),
      [d, c, base[3], base[4], base[5], base[6]],
    ];
  };
  let low = 0.26, lower = cut(0.37);
  for (const [high, gap] of [[0.46, 0.342], [0.605, 0.235], [0.68, 0.107]]) {
    const upper = cut(gap);
    for (let i = 0; i < lower.length; i++) {
      mass.loft(lower[i], upper[i], low, high, paint, { soffit: low === 0.26 });
    }
    lower = upper;
    low = high;
  }
  mass.loft(base, base, low, shoulder, paint, { soffit: true });
}

// One instanced wheel casting for all the ground-level cars.
function wheels(count) {
  const tire = new THREE.CylinderGeometry(0.32, 0.32, 0.21, 12).rotateZ(-Math.PI / 2);
  const face = (r, x) => new THREE.CircleGeometry(r, 12).rotateY(Math.PI / 2).translate(x, 0, 0);
  const geometry = casting([
    [tire, tones.tires], [face(0.188, 0.107), tones.silver], [face(0.093, 0.109), tones.slate],
  ]);
  const mesh = new THREE.InstancedMesh(indexStaticTriangles(geometry, { wide: true }), walkMetal(), count * 4);
  mesh.name = 'Surface lot wheels';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function parkInLots(mass, bays, shadows, colliders) {
  const tires = wheels(bays.length);
  const matrix = new THREE.Matrix4();
  let wheel = 0;
  for (const { x, z, yaw, seed } of bays) {
    const kind = (seed >>> 9) % profiles.length;
    const [w, d, belt, roof, rear, front, back, nose] = profiles[kind];
    const paint = tones.paint[seed % tones.paint.length];
    const rect = space(x, z, yaw);
    const body = (width, depth) => {
      const [a, b, c, e] = rect(width - 0.15, depth);
      const [f, g, h, i] = rect(width, depth - 0.16);
      return [a, b, g, h, c, e, i, f];
    };
    const base = body(w, d), axle = d * 0.64;
    wheelWells(mass, rect, base, w, axle, belt - 0.16, paint);
    mass.loft(base, body(w - 0.04, d - 0.12), belt - 0.16, belt, paint, { cap: true });
    const cabin = rect(w - 0.065, (front - rear) / 2, (rear + front) / 2);
    const lid = rect(w - 0.17, (nose - back) / 2, (back + nose) / 2);
    mass.loft(cabin, lid, belt, roof, tones.glass);
    mass.loft(lid, lid, roof, roof + 0.066, paint, { cap: true });
    const pillar = (back + nose) / 2;
    const posts = rect(w - 0.057, 0.049, pillar);
    mass.loft(posts, rect(w - 0.162, 0.049, pillar), belt, roof, tones.recess);
    if (kind === 4) {
      const bed = rect(w - 0.16, 0.64, -1.38);
      mass.loft(bed, bed, belt, belt + 0.029, tones.recess, { cap: true });
    }
    // Separate headlamps, tail lights and an unmarked grille.
    const lights = (a, b, color) => {
      const p = t => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      for (const t of [0, 0.76]) mass.panel(p(t), p(t + 0.24), belt - 0.34, belt - 0.18, color, 0.008);
    };
    lights(base[0], base[1], tones.awnings[0]);
    lights(base[4], base[5], tones.lintel);
    const grille = rect(w * 0.4, d);
    mass.panel(grille[2], grille[3], belt - 0.46, belt - 0.2, tones.tires, 0.009);
    const hubs = rect(w - 0.115, axle);
    for (const side of [-1, 1]) {
      matrix.makeRotationY(yaw + (side < 0 ? Math.PI : 0));
      for (const i of side < 0 ? [0, 3] : [1, 2]) {
        const [px, pz] = hubs[i];
        tires.setMatrixAt(wheel++, matrix.setPosition(px, STREET + 0.32, pz));
      }
    }
    shadows.pad(x, STREET, z, w * 2, d * 2, yaw, 1.06, 0.8);
    colliders.push(...strips(rect(w + 0.035, d), { step: 0.85, name: 'parked' }));
  }
  return tires;
}
