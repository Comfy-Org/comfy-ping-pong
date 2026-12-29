import { FRONTAGE as t } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace } from './StreetFront.js';

// Low screened plant behind the parapets. The roof curbs, louvre
// blades and fan rings share the local axes of the membrane sheets.
export function airBank(mass, face, x, depth, y, count) {
  const { rect, point } = face;
  const left = x - count * 1.19, right = x + count * 1.19;
  const casing = d => rect(left - d, right + d, -depth + 1.13 + d, -depth - 1.13 - d);
  const block = (ring, base, top, tone) => mass.block(ring, { base: y + base, top: y + top,
    tone, roof: tone, edges: false });
  block(casing(0.21), 0, 0.18, t.slate);
  block(casing(0), 0.18, 1.28, t.windows[1]);
  block(casing(0.07), 1.28, 1.4, t.silver);
  around(mass, casing(0), ({ band, length }) => {
    for (let j = 0; j < 6; j++) {
      const h = y + 0.33 + j * 0.166;
      band(0.11, length - 0.11, h, h + 0.064, 0.05, t.silver);
    }
  });
  for (let j = 0; j < count; j++) {
    const u = left + (j + 0.5) * 2.38;
    const ring = r => Array.from({ length: 16 }, (_, i) =>
      point(u + r * Math.cos(i * Math.PI / 8), -depth - r * Math.sin(i * Math.PI / 8)));
    block(ring(0.93), 1.4, 1.51, t.roofs[1]);
    block(ring(0.81), 1.51, 1.53, t.recess);
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.21, w = Math.sqrt(0.82 ** 2 - a * a);
      block(rect(u - w, u + w, -depth + a + 0.024, -depth + a - 0.024), 1.53, 1.57, t.paint[1]);
    }
    block(ring(0.19), 1.57, 1.61, t.silver);
  }
}

// The charcoal frame on Church Street wraps the entire
// entrance bay. Close the open mitre from the canopy to the roof and
// give the taller portion its own recessed deck and perimeter flashing.
export function apartmentCorner(mass, brick, decks, f, street, depth, start) {
  const { length: w, band, rect, point } = f;
  // The two mapped walls meet slightly off square. Join their actual
  // endpoints so the underside and the brick courses turn without a gap.
  const corner = d => [point(w, d), point(w + d, d), street.point(0, d), point(w)];
  const wrap = (d, base, top, tone) => mass.block(corner(d), { base, top, tone, edges: false, soffit: true });
  wrap(2.35, 3.39, 3.47, t.slate);
  wrap(2.367, 3.47, 3.64, t.slate);
  wrap(2.38, 3.64, 3.72, t.lintel);
  const [a, elbow, b] = corner(0.89);
  wrap(0.89, 3.72, 6.89, t.masonry[4]);
  brickFace(brick, a, elbow, 6.89, t.masonry[4], 3.72, { offset: start, rise: 0.13 });
  brickFace(brick, elbow, b, 6.89, t.masonry[4], 3.72, { offset: -0.89, rise: 0.13 });
  wrap(1.05, 6.89, 7.07, t.lintel);
  wrap(0.89, 7.07, 14.82, t.paint[3]);
  for (const y of [7.62, 9.75, 11, 13.13]) wrap(0.92, y, y + 0.028, t.silver);
  wrap(1.45, 14.82, 14.87, t.tires);
  wrap(1.42, 14.87, 15.53, t.slate);
  wrap(1.53, 15.53, 15.79, t.slate);
  const deck = rect(start, w, 0, -depth);
  mass.block(deck, { base: 13.87, top: 15.17, tone: t.masonry[2], roof: t.roofs[1], edges: false });
  roofSheets(decks, deck, 15.19, 0);
  band(start, w, 15.17, 15.62, -depth + 0.29, t.masonry[2], -depth);
  band(start - 0.08, w + 0.08, 15.62, 15.73, -depth + 0.36, t.slate, -depth - 0.08);
  band(start, start + 0.27, 15.17, 15.62, 0, t.masonry[2], -depth);
  band(start - 0.08, start + 0.33, 15.62, 15.73, 0, t.slate, -depth);
}
