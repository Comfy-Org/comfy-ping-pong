import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

export const fountainId = 407403023;

// Metres south on Bank and east on Plume from the corner pier.
export function fountainFrame({ ring }) {
  const bank = edgeFrame(ring[6], ring[5]);
  return bank.point;
}

// Only the northwest corner is on the walk. Cut back the opaque shell
// behind the last eight Bank bays and first three Plume bays. Leave the
// distant wall, its bay spacing and the surveyed collision ring intact.
export function fountainPark(mass, { ring, top }, { formwork, decks, glass }) {
  const at = fountainFrame({ ring });
  const end = edgeFrame(ring[6], ring[5]).length * 8 / 15;
  const north = edgeFrame(ring[8], ring[9]);
  const turn = north.point(3 * north.length / 7);
  const width = 0.58 + 3 * north.length / 7;
  const cut = [at(end, 0), at(end, 2.1), at(30.6, 2.1), at(30.6, 6.9), at(5, 6.9), at(5, width), turn];
  const outline = [...ring.slice(0, 6), ...cut, ...ring.slice(9)];
  const covered = (edge, bay) => (edge === 5 && bay >= 7) || (edge === 8 && bay < 3);
  const box = (a, b, l, r) => [at(b, l), at(a, l), at(a, r), at(b, r)];
  const block = (shape, base, high, tone) => mass.block(shape, { base, top: high, tone, soffit: true, edges: false });

  // Shadow at the back of the openings, carried round the jog in the
  // ramp wall. The visible slab undersides run all the way to this line.
  for (let i = 1; i < cut.length; i++) mass.panel(cut[i - 1], cut[i], 0, top, t.recess, 0.034, t.tires);
  const slab = [...cut.slice().reverse(), at(0, 0), at(0, 0.56), at(-0.72, 0.56)];
  const bank = face(mass, at(end, 0), at(0, 0));
  const plume = face(mass, at(-0.72, 0.56), turn);
  // Return the end piers past the outside edge of each horizontal beam.
  for (const post of [box(-0.69, 0.45, 0.59, 1.12), box(-0.71, 0.49, width - 0.72, width),
    box(end - 0.8, end, -0.14, 0.89)]) {
    block(post, 0, top + 1.19, t.precast);
    block(post, top + 1.19, top + 1.31, t.lintel);
  }
  const first = 4.45, rise = (top - first) / 8;
  for (let k = 0; k <= 8; k++) {
    const y = first + k * rise;
    block(slab, y - 0.4, y, k === 8 ? t.roofs[1] : t.slate);
    for (const f of [bank, plume]) {
      const w = f === bank ? end - (k < 3 ? 17.2 : 6.1) : f.length;
      f.band(0, w, y - 0.55, y + 0.83, 0.1, t.cornice, -0.34);
      brickFace(formwork, f.point(0, 0.1), f.point(w, 0.1), y + 0.83, t.paint[0], y - 0.55, { scale: 1.45 });
      f.band(0, w, y + 0.83, y + 0.92, 0.12, t.lintel, -0.36);
      f.band(0, w, y + 1.09, y + 1.15, -0.04, t.slate, -0.11);
      const n = Math.ceil(w / 3);
      for (let j = 0; j <= n; j++) {
        const x = (w - 0.12) * j / n;
        f.panel(x, x + 0.08, y + 0.92, y + 1.1, t.slate, -0.06);
      }
    }
  }
  // Deep bearings sit behind the parapets. The Plume return has
  // a solid base under its first continuous slot.
  for (const a of [0.65, 6.1, 11.6, 17.2, 23.9, 30.6, 37.6, end - 0.56]) {
    block(box(a - 0.52, a + 0.52, 0.39, 1.4), 0, top + 1.16, t.precast);
    block(box(a - 0.15, a + 0.15, 0.09, 0.44), first + 0.94, top + 1.18, t.slate);
  }
  for (const b of [0.98, 6.2, 11.6, width - 0.4]) {
    block(box(-0.26, 0.86, b - 0.39, b + 0.39), 0, top + 1.16, t.cornice);
  }
  plume.band(0, plume.length, 0, first - 0.55, -0.56, t.silver, -0.88);
  brickFace(formwork, plume.point(0, -0.56), plume.point(plume.length, -0.56), first - 0.55, t.lintel);
  roofSheets(decks, slab, top + 0.025, 0);

  // Blank precast shear wall above the paired blue portals. Step the
  // stair enclosure through the roof and set its cap back from Plume.
  const stair = box(0, 6.1, -0.1, 5.9);
  block(stair, first - 0.6, top + 3.15, t.lintel);
  block(box(6.1, 17.2, -0.1, 0.34), first - 0.6, first + 2 * rise + 0.92, t.lintel);
  const wall = (a, b, lo, hi) => brickFace(formwork, at(b, -0.1), at(a, -0.1), hi, t.paint[0], lo, { scale: 2 });
  wall(0, 6.1, first - 0.6, top + 3.15);
  wall(6.1, 17.2, first - 0.6, first + 2 * rise + 0.92);
  for (let k = 1; k <= 8; k++) {
    const y = first + k * rise;
    bank.panel(end - (k <= 2 ? 17.2 : 6.1), end, y, y + 0.048, t.cornice, 0.123);
  }
  block(box(-0.17, 6.27, -0.27, 6.07), top + 3.15, top + 3.42, t.cornice);
  roofSheets(decks, stair, top + 3.44, 0);
  const blue = t.studioPaint[0];
  block(box(0, 17.2, -0.18, 1.62), first - 1.29, first - 0.6, blue);
  for (const a of [0.65, 6.1, 11.6, 17.2]) {
    block(box(a - 0.54, a + 0.54, 0.02, 2.14), 0, first - 1.29, blue);
  }
  block(box(0, 17.2, 0, 6.9), 0, 0.034, t.roofs[1]);
  block(box(0, 17.2, 1.62, 6.9), first - 1.22, first - 0.56, t.recess);
  for (const a of [1.41, 5.36, 6.84, 10.86]) {
    block(box(a, a + 0.13, 0.12, 6.86), 0.035, 0.049, t.paint[0]);
  }
  const exit = face(mass, at(16.8, 1.44), at(12.1, 1.44));
  exit.band(0, exit.length, 0, 3.18, 0, t.recess, -1);
  for (let j = 0; j < 4; j++) {
    glass.panel(exit.point(j * 1.17 + 0.06), exit.point(j * 1.17 + 1.11), 0.16, 3, t.windows[2], 0.05, t.sky);
  }
  block(box(17.2, end, 1.6, 1.96), 0, first - 0.4, t.precast);
  brickFace(formwork, at(end, 1.6), at(17.2, 1.6), first - 0.4, t.lintel);
  return { outline, covered };
}
