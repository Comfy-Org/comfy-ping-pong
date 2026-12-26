import { FRONTAGE as t } from '../materials.js';
import { tube } from './NauticusSteel.js';

// Work in the ship's frame, stern to bow. Keep the three barbettes
// at their existing stations, with the second one on the upper deck.
export function wisconsinDeck(mass, { ring, rect, house }) {
  const box = (p, base, top, tone, roof = tone) =>
    mass.block(p, { base, top, tone, roof, edges: false, soffit: true });
  const at = (u, v) => ring([[u, v]])[0];
  const disc = (u, v, r, n = 16) => ring(Array.from({ length: n }, (_, i) =>
    [u + r * Math.cos(i * 2 * Math.PI / n), v + r * Math.sin(i * 2 * Math.PI / n)]));

  for (const [u, y, dir] of [[58, 8.84, -1], [185, 11.75, 1], [210, 8.84, 1]]) {
    box(disc(u, 0, 6.08, 24), y, y + 1.26, t.windows[1]);
    box(disc(u, 0, 6.23, 24), y + 1.26, y + 1.6, t.slate);
    // The face slopes back more sharply than the rear armour plate.
    const shield = (a, b, w) => house(...[u - dir * a, u + dir * b].sort((l, r) => l - r), w, 1.85);
    const crown = shield(7.32, 5.65, 5.64);
    mass.loft(shield(7.9, 8.35, 6.35), crown, y + 1.6, y + 6.1, t.paint[1], { soffit: true });
    box(crown, y + 6.1, y + 6.27, t.windows[1], t.paint[1]);
    for (const v of [-2.54, 0, 2.54]) {
      // Pleated mantlet covers, stepped jackets and dark recessed ends.
      const barrel = (a, b, r, end, color) => tube(mass, at(u + a * dir, v), y + 3.55 + (a - 7) * .075,
        at(u + b * dir, v), y + 3.55 + (b - 7) * .075, r, color, end, 12);
      barrel(6.26, 7.75, 1.22, 1.06, t.tires);
      barrel(7.75, 8.65, 1.09, .64, t.recess);
      barrel(8.65, 12, .61, .5, t.windows[1]);
      barrel(12, 18, .47, .38, t.slate);
      barrel(18, 23.8, .36, .3, t.windows[1]);
      barrel(23.8, 24.2, .33, .33, t.slate);
      barrel(24.2, 24.22, .215, .215, t.tires);
    }
    for (const side of [-1, 1]) {
      const x = u - dir * 3.85, v = 5.93 * side;
      box(rect(x - 1.61, x + 1.61, v - .85, v + .85), y + 3.8, y + 5.76, t.paint[1]);
      box(rect(x - 1.16, x + 1.16, v - .91, v + .91), y + 4.31, y + 5.19, t.recess);
      box(disc(x, side * 3.58, .84), y + 6.27, y + 6.6, t.windows[1]);
      box(disc(x, side * 3.58, .77), y + 6.6, y + 6.74, t.silver);
      // Grab irons follow the rake of the two turret cheeks.
      for (let i = 0; i < 7; i++) {
        const d = .37 + i * .51, v = side * (6.38 - d * .16);
        box(rect(u - .48, u + .48, v - .06, v + .06), y + 1.6 + d, y + 1.68 + d, t.slate);
      }
    }
  }

  // Steel landing area on the otherwise timber fantail. The interrupted
  // white circle and the centre stripe carry no letters or hull digits.
  box(ring([[3, -5.9], [15, -9.8], [34, -12.9], [34, 12.9], [15, 9.8], [3, 5.9]]),
    8.84, 8.88, t.windows[1]);
  const circle = (i, r) => at(19 + r * Math.cos(i * Math.PI / 24), r * Math.sin(i * Math.PI / 24));
  for (let i = 0; i < 48; i++) {
    if ((i + 1) % 12 < 2) continue;
    box([circle(i, 7.42), circle(i, 7.68), circle(i + 1, 7.68), circle(i + 1, 7.42)], 8.88, 8.9, t.lintel);
  }
  box(rect(4, 33, -.12, .12), 8.88, 8.9, t.lintel);
  for (const side of [-1, 1]) {
    // Capstans, paired mooring bitts and chain runs to the bow hawse pipes.
    for (const [x, offset] of [[42, 10], [231, 3.58], [245, 2.55]]) {
      const v = side * offset;
      box(rect(x - 1.2, x + 1.2, v - .62, v + .62), 8.84, 9, t.windows[1]);
      for (const u of [x - .62, x + .62]) {
        box(disc(u, v, .29), 9, 9.75, t.slate);
        box(disc(u, v, .4), 9.75, 9.86, t.windows[1]);
      }
    }
    const v = side * 2.24;
    for (const [a, b, r] of [[8.84, 9.15, 1.33], [9.15, 9.94, .88], [9.94, 10.2, 1.09]]) {
      box(disc(224, v, r), a, b, t.windows[1], t.recess);
    }
    const hawse = at(252, 1.55 * side);
    tube(mass, at(224, v), 9.2, hawse, 9.02, .155, t.tires);
    box(disc(252, side * 1.55, .69), 8.84, 9.04, t.windows[1], t.tires);
  }
  for (let i = 0; i < 4; i++) {
    const x = 234 + i * 2.8;
    box(rect(x, x + .24, -2.41, 2.41), 8.84, 8.94, t.windows[1]);
  }
}
