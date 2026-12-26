import { makeCar } from '../../../vehicles/Cars.js';
import { FRONTAGE as t } from '../materials.js';
import { strips } from '../plan.js';
import { STREET } from './Podium.js';
import { face } from './StreetFront.js';

// Silver slatted seating. Each row has its own direction so the backs
// rake towards the central spine on both sides of the island.
function seat({ mass, colliders, shadows }, a, b) {
  const { point, band, rect, length } = face(mass, a, b);
  for (let i = 0; i < 6; i++) {
    const d = i * .089;
    band(0, length, .412, .457, d + .074, t.silver, d);
    band(0, length, .53 + d, .60 + d, -.24 * d, t.silver, -.24 * d - .044);
  }
  for (const u of [.14, length / 2, length - .14]) {
    const plate = d => rect(u - .034, u + .034, d + .04, d - .04);
    band(u - .118, u + .118, 0, .055, .45, t.slate, .035);
    band(u - .04, u + .04, .055, .427, .31, t.slate, .19);
    band(u - .04, u + .04, .36, .42, .475, t.slate, -.02);
    mass.loft(plate(-.04), plate(-.18), .38, 1.06, t.slate, { cap: true });
    mass.loft(plate(.42), plate(.38), .44, .68, t.silver);
    band(u - .034, u + .034, .68, .738, .41, t.silver, -.13);
  }
  colliders.push(...strips(rect(0, length, .52, -.17), { step: .3, name: 'bench' }));
  const [x, z] = point(length / 2, .2);
  shadows.pad(x, STREET, z, length, .48, Math.atan2(a[1] - b[1], b[0] - a[0]), .38, .67);
}

// A waiting bus at each of two non-crossing berths. The shared bus
// faces +Z with glazed doors on +X, towards the inside of the kerb.
function berth({ group, colliders, mass }, ring, i) {
  const { point, length } = face(mass, ring[i], ring[i + 1]);
  const [x, z] = point(length / 2, 3.36);
  const [a, b] = point(0, 3.36);
  const { obj, len, width } = makeCar(i, { kind: 'bus', color: t.paint[0] });
  obj.rotation.y = Math.atan2(a - x, b - z);
  obj.position.set(x, 0, z);
  group.add(obj);
  const at = (s, d) => point(length / 2 + s * len / 2, 3.36 + d * width / 2);
  colliders.push(...strips([at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], { step: .4 }));
}

export function platformFittings(ctx, ring) {
  const { axis, mass, spans, height, center, shadows, colliders, block, shadow } = ctx;
  const { rect, band, point } = axis;
  const round = (x, z, radius) => Array.from({ length: 10 }, (_, j) => {
    const a = j * Math.PI / 5;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
  const column = (s, d, r, y, tone) => {
    const [x, z] = point(s, d);
    mass.block(round(x, z, r), { top: y, tone, edges: false });
    mass.block(round(x, z, r + .043), { top: .105, tone: t.slate, edges: false });
    shadows.disc(x, STREET, z, r, .43, .56);
    colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, name: 'post' });
  };
  for (const side of [-1, 1]) {
    for (const s of [6.8, ...spans.slice(1, -1), 114]) {
      const d = center(s) + side * 4.81;
      const y = height(s, d);
      column(s, d, .138, y + .07, t.windows[2]);
      // Indirect lights in projecting folded housings. No lettering
      // or route displays on the brackets.
      const plate = (v, w, depth) => rect(s - w, s + w, d + side * v + depth, d + side * v - depth);
      mass.loft(plate(.33, .17, .23), plate(.4, .31, .32), 2.93, 3.15, t.slate, { soffit: true });
      mass.loft(plate(.4, .31, .32), plate(.4, .29, .3), 3.15, 3.2, t.lintel, { cap: true });
      band(s - .19, s + .19, y - .21, y + .01, d + .19, t.silver, d - .19);
    }
    const bench = (s, depth) => {
      const at = u => point(u, center(u) + depth * side);
      seat(ctx, at(s - 1.27 * side), at(s + 1.27 * side));
    };
    for (const s of [9, 22, 33, 47]) bench(s, 4.94);
    for (const s of [79, 85, 98, 104]) bench(s, 1.21);
    for (const s of [113, 115.25]) column(s, center(s) + side * 3.17, .119, 1.06, t.windows[3]);
  }
  // Keep the two western ramps and the aisle at the bowed glass clear.
  for (const [s, d] of [[-.5, -2.8], [-.65, -1.12], [-.5, .54], [3.7, 5.86], [5.42, 6.54]]) {
    column(s, center(s) + d, .119, 1.06, t.windows[3]);
  }
  // Low divider beneath the open slot, beyond both cross-platform
  // routes. Leave a gap in the middle for transfers between berths.
  for (const s of [82, 101]) {
    const d = center(s);
    block(rect(s - 6.2, s + 6.2, d + .79, d - .79), .61, t.cornice);
    band(s - 6.25, s + 6.25, .61, .68, d + .85, t.lintel, d - .85);
    shadow(s, d, 12.4, 1.6);
  }
  berth(ctx, ring, 3);
  berth(ctx, ring, 21);
}
