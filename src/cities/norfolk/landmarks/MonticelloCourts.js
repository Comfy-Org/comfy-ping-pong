import { FRONTAGE, leafTints } from '../materials.js';
import { face } from './StreetFront.js';

const { lintel, precast, cornice, stone, roofs, slate, recess, neonHouse } = FRONTAGE;

// The long wall of each cutout gives us a local axis running south.
// Span the irregular opening above the podium, all the way to the
// garage. Keep the tile field rectangular inside the skew boundary.
export function stationTerrace(mass, [a, b, c, d], level, eaves, pool) {
  const floor = face(mass, b, c);
  const { length: w, band, rect } = floor;
  mass.block([b, a, d, c], { base: level - 0.52, top: level, tone: precast, roof: cornice, soffit: true });
  const tile = (l, r, front, back, h, tone) =>
    mass.block(rect(l, r, front, back), { base: level, top: level + h, tone, roof: tone, edges: false });
  // Group square paving flags into panels between darker cross bands.
  const files = Math.round((w - 2) / 1.2), pitch = (w - 2) / files;
  for (let i = 0; i < files; i++) {
    const l = 1 + pitch * i;
    tile(l, l + pitch - 0.025, 16.45, 0.54, 0.025, lintel);
  }
  for (let t = 0.54; t < 16.4; t += pitch) tile(1, w - 1, t + 0.027, t, 0.032, cornice);
  for (const x of [1 + 3 * pitch, w - 1 - 3 * pitch]) tile(x - 0.29, x + 0.29, 16.45, 0.54, 0.038, stone);

  // Recess the joints between the large precast panels across the court.
  const screen = face(mass, d, a);
  const bays = Math.round(screen.length / 4.4);
  for (let i = 0; i < bays; i++) {
    const l = i * screen.length / bays, r = (i + 1) * screen.length / bays;
    for (let y = level; y < eaves; y += 3.9) {
      screen.band(l + 0.025, r - 0.025, y, Math.min(eaves, y + 3.83), 0.18, cornice);
    }
    if (i % 2) screen.band(l + 0.23, l + 1.08, level, level + 5.4, 0.31, slate, 0.16);
  }

  const bed = (l, r, front, back) => {
    tile(l, r, front, back, 0.42, stone);
    band(l - 0.06, r + 0.06, level + 0.42, level + 0.48, front + 0.06, precast, back - 0.06);
    tile(l + 0.18, r - 0.18, front - 0.18, back + 0.18, 0.5, recess);
    const hedge = inset => rect(l + inset, r - inset, front - inset, back + inset);
    mass.loft(hedge(0.21), hedge(0.38), level + 0.5, level + 0.97, leafTints[2], { cap: true });
  };
  for (const x of [1.05, w - 3.25]) {
    bed(x, x + 2.2, 7.8, 1.12);
    bed(x, x + 2.2, 16.3, 11.2);
  }
  if (!pool) {
    bed(4.4, w - 4.4, 16.3, 14.1);
    bed(5.85, w - 5.85, 10.4, 6.9);
    return;
  }

  // Approximate the raised basin in the larger court. Return the coping
  // past the stair and step the smaller spill basin down towards the walk.
  const x = w / 2;
  for (const [l, r] of [[3.25, x - 4], [x + 4, w - 3.25]]) bed(l, r, 16.3, 14.9);
  tile(x - 4, x + 4, 16.54, 9.2, 0.91, roofs[2]);
  tile(x - 3.7, x + 3.7, 16.24, 9.5, 0.95, neonHouse);
  tile(x - 2.1, x + 2.1, 9.2, 7.42, 0.49, stone);
  tile(x - 1.82, x + 1.82, 9.21, 7.7, 0.54, slate);
  for (const s of [-4, 3.68]) {
    band(x + s, x + s + 0.32, level + 0.89, level + 1.04, 16.6, precast, 9.14);
  }
  for (const t of [9.14, 16.24]) band(x - 3.68, x + 3.68, level + 0.89, level + 1.04, t + 0.36, precast, t);
  for (let i = 0; i < 5; i++) {
    const l = x + 4 + i * 0.34;
    tile(l, l + 0.34, 11.1, 9.2, (5 - i) * 0.19, cornice);
  }
}
