import { FRONTAGE as tones } from '../materials.js';

/** The nave runs parallel to Bank Street. Its belfry marks the south
 * entrance on Freemason Street, visible above the Charlotte Street roofs. */
export function addFreemason(mass, { ring, top }) {
  const { stone, cornice, lintel, slate, lancet } = tones;
  const rect = (x, z, w, d) => [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
  const box = (x, z, w, d, base, height, tone) =>
    mass.block(rect(x, z, w, d), { base, top: base + height, tone, edges: false, soffit: true });
  const octagon = (x, z, r) => Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * Math.PI / 4;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  mass.block(ring, { top, tone: stone, roof: slate });
  const x = 108.6, z = 257.6;
  // Continuous wall behind the projecting bays on the west elevation.
  box(99.65, 240.5, 0.83, 17.5, 0, top - 0.02, stone);
  // Steep slate gable with projecting stone verges.
  mass.loft(rect(x, 240.6, 10.1, 18.3), rect(x, 240.6, 0.09, 18.3), top, top + 8.1, slate, { cap: true });
  for (const pz of [222.3, 258.9]) {
    mass.loft(rect(x, pz, 10.2, 0.21), rect(x, pz, 0.12, 0.21), top, top + 8.24, cornice, { cap: true });
  }
  for (let i = 0; i < 8; i++) {
    const pz = 225.5 + 4.3 * i;
    box(98.69, pz, 0.23, 1.19, 3.1, 6.6, lancet);
    mass.loft(rect(98.69, pz, 0.23, 1.19), rect(98.69, pz, 0.23, 0.04), 9.7, 12.7, lancet);
    box(98.52, pz, 0.12, 0.08, 3.1, 8.1, cornice);
    box(98.7, pz, 0.28, 1.31, 2.91, 0.22, lintel);
    box(98.56, pz + 2.1, 0.45, 0.34, 0, top + 0.6, cornice);
  }
  // The recessed entry and tall pointed lights around the base of the
  // bell tower face south. The parish wing steps down to its east.
  const arch = (cx, cz, width, y, h) => {
    const frame = (w) => rect(cx, cz, w, 0.19);
    box(cx, cz, width, 0.19, y, h, lancet);
    mass.loft(frame(width), frame(0.04), y + h, y + h + 1.8 * width, lancet);
    box(cx, cz + 0.2, 0.08, 0.08, y, h + width, cornice);
    box(cx, cz + 0.2, width, 0.09, y + 0.52 * h, 0.08, cornice);
    box(cx, cz, width + 0.18, 0.27, y - 0.16, 0.19, lintel);
  };
  box(x, 261.7, 3.22, 1.02, 0, top, stone);
  arch(x, 262.8, 1.98, 0.18, 3.9);
  arch(x, 262.8, 1.17, 8.2, 3.8);
  box(x, 263, 3.32, 0.49, top - 0.35, 0.36, cornice);
  for (const dir of [-1, 1]) box(x + dir * 3.22, 262.1, 0.5, 0.84, 0, top + 1.4, cornice);
  for (const cx of [119, 122, 127, 131, 135, 139, 142]) {
    arch(cx, cx < 124 ? 263.35 : 263.16, 0.87, 7.6, 3.64);
    arch(cx, cx < 124 ? 263.35 : 263.16, 0.77, 1.3, 2.55);
  }
  box(130.5, 262.05, 13.6, 1.17, 0, top, stone);
  box(130.5, 263.14, 13.6, 0.39, 6, 0.26, cornice);
  mass.loft(rect(134, 254.4, 10.5, 8.9), rect(134, 254.4, 10.5, 0.11), top, top + 5.9, slate, { cap: true });
  box(x, z, 4.6, 4.6, top, 11, stone);
  for (const y of [top + 2, top + 10.5]) box(x, z, 4.85, 4.85, y, 0.55, cornice);
  for (const side of [-1, 1]) {
    for (const offset of [-1.43, 1.43]) {
      box(x + offset, z + side * 4.61, 0.79, 0.1, top + 4, 5.4, slate);
      box(x + side * 4.61, z + offset, 0.1, 0.79, top + 4, 5.4, slate);
    }
    for (const dir of [-1, 1]) {
      const px = x + side * 4.32, pz = z + dir * 4.32;
      box(px, pz, 0.62, 0.62, top, 12.6, cornice);
      mass.loft(octagon(px, pz, 0.89), octagon(px, pz, 0.06), top + 12.6, top + 17.8, slate);
    }
  }
  mass.loft(octagon(x, z, 4.9), octagon(x, z, 4.15), top + 11, top + 13, slate);
  mass.loft(octagon(x, z, 4.15), octagon(x, z, 0.12), top + 13, top + 40, slate);
  box(x, z, 0.105, 0.105, top + 39.8, 2.25, lintel);
  box(x, z, 0.79, 0.105, top + 41.3, 0.15, lintel);
}
