import * as THREE from 'three';
import { indexedCasting } from './Casting.js';
import { FRONTAGE as tones, walkMetal } from '../materials.js';
import { strips } from '../plan.js';
import { STREET } from '../landmarks/Podium.js';

// Ground-level cars and the smaller garage models share this bay frame.
function space(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  return (w, d, offset = 0) => [at(-w, offset - d), at(w, offset - d), at(w, offset + d), at(-w, offset + d)];
}

function car(mass, rect, base, seed) {
  const color = tones.paint[seed % tones.paint.length];
  const wagon = (seed & 4) === 0;
  const belt = base + (wagon ? 1.05 : 0.92);
  const roof = belt + (wagon ? 0.72 : 0.53);
  const slab = (outline, bottom, top, tone) => mass.block(outline, { base: bottom, top, tone, edges: false });
  const body = (w, d) => {
    const [a, b, c, d1] = rect(w, d);
    const blend = (p, q, t) => p.map((v, i) => v + t * (q[i] - v));
    return [blend(a, b, 0.1), blend(b, a, 0.1), blend(b, c, 0.05), blend(c, b, 0.05),
      blend(c, d1, 0.1), blend(d1, c, 0.1), blend(d1, a, 0.05), blend(a, d1, 0.05)];
  };
  for (const v of [-1.39, 1.39]) {
    slab(rect(0.93, 0.32, v), base + 0.08, base + 0.57, tones.tires);
    slab(rect(0.93, 0.2, v), base, base + 0.09, tones.tires);
    slab(rect(0.95, 0.14, v), base + 0.16, base + 0.44, tones.cornice);
  }
  slab(body(0.89, 2.17), base + 0.24, belt - 0.13, color);
  mass.loft(body(0.89, 2.17), body(0.88, 1.94), belt - 0.13, belt, color, { cap: true });
  mass.loft(rect(0.85, wagon ? 1.65 : 1.37, -0.22), rect(0.73, wagon ? 1.2 : 0.81, -0.35), belt, roof, tones.glass);
  slab(rect(0.75, wagon ? 1.23 : 0.84, -0.35), roof, roof + 0.08, color);
  slab(rect(0.77, 0.04, 2.17), belt - 0.36, belt - 0.19, tones.lintel);
  slab(rect(0.77, 0.04, -2.17), belt - 0.38, belt - 0.18, tones.awnings[0]);
  slab(rect(0.44, 0.06, 2.18), belt - 0.42, belt - 0.18, tones.tires);
  slab(rect(0.42, 0.06, -2.18), belt - 0.39, belt - 0.18, color);
}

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

// Turn the rubber shoulder and rim lip around the axle. The recessed
// brake face, spokes and blank centre cap share the same indexed draw.
function wheels(count) {
  const segments = 12;
  const turn = profile => new THREE.LatheGeometry(
    profile.map(([r, x]) => new THREE.Vector2(r, x)), segments,
  ).rotateZ(-Math.PI / 2);
  const face = (r, x, n = segments) => new THREE.CircleGeometry(r, n)
    .rotateY(Math.sign(x) * Math.PI / 2).translate(x, 0, 0);
  const parts = [
    [face(0.32, -0.105), tones.tires],
    [turn([[0.32, -0.105], [0.32, 0.077], [0.293, 0.105], [0.195, 0.105]]), tones.tires],
    [turn([[0.195, 0.105], [0.169, 0.112], [0.159, 0.077]]), tones.silver],
    [face(0.16, 0.078), tones.recess],
  ];
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.PlaneGeometry(0.046, 0.145).rotateY(Math.PI / 2)
      .translate(0.101, 0.096, 0).rotateX(i * Math.PI * 2 / 5);
    parts.push([spoke, tones.silver]);
  }
  parts.push([face(0.057, 0.106, 8), tones.silver], [face(0.035, 0.11, 8), tones.slate]);
  const mesh = new THREE.InstancedMesh(indexedCasting(parts), walkMetal(), count * 4);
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

// Two flat aisles flank the sloping centre span. Break the outside
// rows at the stair cores and leave a turning aisle at each end.
export function garageDeck(mass, top) {
  for (const x of [-24, -10, -4, 29]) {
    const stair = z => x === -24 && z > 200 && z < 217;
    for (let i = 0; i <= 24; i++) {
      const z = 175 + i * 2.85;
      if (stair(z)) continue;
      mass.block(space(x, z, 0)(2.65, 0.06), { base: top, top: top + 0.045, tone: tones.lintel, edges: false });
      if (i === 24 || stair(z + 2.85)) continue;
      const hash = Math.imul(313 * (x + 39) + i * 43, 2654435761);
      const seed = (hash ^ (hash >>> 16)) >>> 0;
      if (seed % 13 < 5) car(mass, space(x, z + 1.42, (seed & 2 ? 1 : -1) * Math.PI / 2), top, seed);
    }
  }
}

// MacArthur's north deck. Break the paired rows for cross aisles
// and leave the turning space at both stair towers open.
export function northDeck(mass, top) {
  // Keep the ramp mouths clear. The north row backs onto the two
  // retaining walls, the south pair share a lighting spine.
  for (const start of [23, 78, 133, 188]) {
    for (const z of [339, 352, 357.8]) {
      for (let i = 0; i <= 15; i++) {
        const x = start + i * 2.85;
        mass.block(space(x, z, 0)(0.06, 2.62), { base: top, top: top + 0.045, tone: tones.lintel, edges: false });
        const seed = Math.imul(Math.round(10 * z) + start * 73 + i * 43, 2654435761) >>> 0;
        if (i < 15 && seed % 13 === 0) car(mass, space(x + 1.425, z, seed & 1 ? 0 : Math.PI), top, seed);
      }
    }
    const bed = space(start + 21.375, 354.9, 0);
    mass.block(bed(21.38, 0.22), { base: top, top: top + 0.17, tone: tones.cornice, edges: false });
    for (const offset of [0, 28.5]) {
      const post = space(start + offset, 354.9, 0);
      mass.loft(post(0.22, 0.22), post(0.16, 0.16), top, top + 1.1, tones.precast, { cap: true });
      mass.loft(post(0.095, 0.095), post(0.066, 0.066), top + 1.1, top + 6.3, tones.silver);
      mass.block(post(0.22, 0.75), { base: top + 6.21, top: top + 6.44, tone: tones.lintel, soffit: true, edges: false });
    }
  }
}

// A pair of banks either side of York's central ramp. The outside
// banks end before the lift towers, the inside ones before each turn.
export function yorkDeck(mass, frame, top) {
  deckRows(mass, frame, top, [[3.75, 2, 20], [18.8, 11, 13], [34.7, 11, 13], [49.6, 8, 15]]);
}

// Metres along the frontage, setback to first stripe, number of stalls.
export function deckRows(mass, { point, rect }, top, rows) {
  const a = point(0), b = point(1);
  const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (const [x, start, n] of rows) {
    for (let i = 0; i <= n; i++) {
      const t = start + 2.8 * i;
      mass.block(rect(x - 2.55, x + 2.55, -t, -t - 0.12),
        { base: top, top: top + 0.027, tone: tones.lintel, edges: false });
      const seed = Math.imul(Math.round(x * 100) + i * 47, 2654435761) >>> 0;
      if (i === n || seed % 11 > 2) continue;
      const [u, v] = point(x, -t - 1.45);
      car(mass, space(u, v, yaw + (seed & 1 ? 1 : -1) * Math.PI / 2), top, seed);
    }
  }
}
