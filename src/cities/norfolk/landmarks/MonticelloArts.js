import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { brickFace, face, lights, sash } from './StreetFront.js';

export const artsEdge = id => id === 408721990 ? 1 : id === 408721994 ? 2 : -1;

// The two narrow ends of the Granby lots face the tracks. Keep
// Granby's street line and cut only the Monticello storefronts back.
export function artsFront(mass, bricks, glass, ring, edge, top, tone) {
  const f = face(mass, ring[edge], ring[edge + 1]);
  const { point, band, length: w } = f;
  const narrow = w < 15, bays = narrow ? 3 : 5, pitch = w / bays;
  const centre = w / 2, floor = 4.08;
  const start = centre - pitch / 2, end = centre + pitch / 2;
  const core = ring.slice();
  core.splice(edge + 1, 0, point(0.27), point(0.27, -0.3),
    point(start, -0.3), point(start + 0.64, -1.36), point(end - 0.64, -1.36),
    point(end, -0.3), point(w - 0.27, -0.3), point(w - 0.27));
  mass.block(core, { top: floor, tone: t.bronze, edges: false });
  mass.block(ring, { base: floor, top, tone, roof: t.roofs[1], soffit: true });
  brickFace(bricks, point(0), point(w), top, tone, floor, { rise: floor });
  const trim = narrow ? t.lintel : t.precast;
  const frame = narrow ? t.bronze : t.slate;
  const bay = (l, r, depth) => face(mass, point(l, depth), point(r, depth));
  const door = bay(start + 0.64, end - 0.64, -1.36);
  lights(glass, door, 0, door.length, 0.04, 3.61, 2, frame);
  doors(door, door.length / 2, door.length / 2 - 0.08, frame, 2.78);
  for (const [l, r] of [[point(start, -0.3), point(start + 0.64, -1.36)],
    [point(end - 0.64, -1.36), point(end, -0.3)]]) {
    const side = face(mass, l, r);
    lights(glass, side, 0, side.length, 0.45, 3.61, 1, frame);
  }
  band(start - 0.26, end + 0.26, 3.18, 3.42, 1.26, frame, -1.37);
  band(start - 0.31, end + 0.31, 3.42, 3.49, 1.31, trim, -1.37);
  const rows = narrow ? 2 : 3, rise = (top - floor - 0.91) / rows;
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch, x = l + pitch / 2;
    if (j !== (bays - 1) / 2) {
      const shop = bay(l, r, -0.3);
      lights(glass, shop, 0.26, pitch - 0.26, 0.42, 2.86, 3, frame, j);
      lights(glass, shop, 0.26, pitch - 0.26, 2.86, 3.67, 6, frame, j);
      band(l, r, 0, 0.45, 0.06, t.stone, -0.31);
      band(l, r, 2.78, 2.94, -0.09, frame, -0.3);
    }
    for (let k = 0; k < rows; k++) {
      const y = floor + k * rise;
      const width = pitch - (narrow ? 1.24 : 1.67);
      if (narrow) {
        lights(glass, f, x - width / 2, x + width / 2, y + 0.64, y + rise - 0.34, 3, frame, j);
        band(x - width / 2, x + width / 2, y + rise - 1, y + rise - 0.93, 0.13, frame);
      } else {
        for (const side of [-1, 1]) sash(glass, f, x + side * width * 0.25,
          width / 2 - 0.18, y + 0.64, y + rise - 0.44, 2 * j + k);
      }
      band(x - width / 2 - 0.14, x + width / 2 + 0.14, y + 0.46, y + 0.64, 0.26, trim);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const l = Math.max(0, i * pitch - 0.3), r = Math.min(w, i * pitch + 0.3);
    band(l, r, 0, floor, 0.11, trim, -0.32);
    const head = top + (!i || i === bays ? 0.73 : 0.22);
    band(l, r, floor, head, 0.19, tone, -0.36);
    brickFace(bricks, point(l, 0.19), point(r, 0.19), head, tone, floor, { offset: l, rise: floor });
    band(l - 0.06, r + 0.06, head, head + 0.14, 0.27, trim, -0.43);
  }
  band(0, w, 3.67, floor + 0.19, 0.29, trim, -0.34);
  band(0, w, top - 0.78, top - 0.52, 0.37, trim);
  band(0, w, top - 0.52, top - 0.42, 0.44, frame);
  band(0, w, top, top + 0.31, 0.09, tone, -0.41);
  band(0, w, top + 0.31, top + 0.45, 0.16, trim, -0.49);
}
