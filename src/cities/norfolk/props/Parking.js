import { FRONTAGE as tones } from '../materials.js';

// Ground-level cars and the smaller garage models share this bay frame.
export function space(x, z, yaw) {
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
