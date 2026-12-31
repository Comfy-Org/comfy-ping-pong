import { FRONTAGE as t } from '../materials.js';
import { brickPanel } from './parts.js';
import { around, brickFace, face } from './StreetFront.js';
import { dentils, panelDoor } from './FreemasonJoinery.js';

const { cornice, lintel, masonry, precast, roofs, slate, tires } = t;

// Work back from the outside nosing to the landing. Measure the
// balusters from the tread below and the continuous rake above.
export function flight(mass, f, x, half, toe, run, count, rise, [riser, nosing, tread] = [roofs[1], roofs[3], cornice], flare = 0) {
  const { rect, band } = f;
  const width = i => half + flare * (1 - i / count);
  const stone = (d, inset) => {
    const w = width((toe - d) / run) - inset;
    return rect(x - w, x + w, d - inset, toe - count * run);
  };
  for (let i = 0; i < count; i++) {
    const y = i * rise, d = toe - i * run;
    const top = y + rise;
    mass.block(stone(d - 0.036, 0.012), { base: y, top: top - 0.048, tone: riser, edges: false });
    mass.block(stone(d, 0), { base: top - 0.048, top: top - 0.012, tone: nosing, soffit: true, edges: false });
    mass.loft(stone(d, 0), stone(d, 0.012), top - 0.012, top, tread, { cap: true });
  }
  for (const side of [-1, 1]) {
    const post = i => x + side * (width(i) - 0.083);
    const d = i => toe - (i + 0.24) * run;
    const rail = (i, r) => rect(post(i) - r, post(i) + r, d(i) + r, d(i) - r);
    for (let j = 0; j < count * 2; j++) {
      const i = j / 2, u = post(i), y = (Math.floor(i) + 1) * rise;
      const r = j === 0 || j === count * 2 - 1 ? 0.026 : 0.014;
      band(u - r, u + r, y, (i + 1) * rise + 0.86, d(i) + r, tires, d(i) - r);
      if (r > 0.02) band(u - 0.052, u + 0.052, y, y + 0.052, d(i) + 0.052, slate, d(i) - 0.052);
    }
    for (const [h, r] of [[0.22, 0.017], [0.84, 0.032]]) {
      mass.loft(rail(-0.13, r), rail(count - 0.37, r), h + 0.87 * rise,
        h + (count + 0.63) * rise, tires, { cap: true, soffit: true });
    }
  }
}

// The outer ends of the stone treads flare towards the walk.
// Keep the toe behind the brick path and both rails on the stone.
export function whittleSteps(mass, f, x) {
  f.band(x - 1.31, x + 1.31, 0, 0.78, 0.96, roofs[1]);
  f.band(x - 1.34, x + 1.34, 0.78, 0.85, 0.99, cornice);
  flight(mass, f, x, 1.08, 2.18, 0.31, 4, 0.17, undefined, 0.38);
}

// Brick risers across the gallery opening, with ironwork only on
// the outer cheeks. Keep the flight inside the original stepped base.
export function museumSteps(mass, bricks, f, mid) {
  const { band, point, length: w } = f;
  band(0, w, 0, 0.54, 0, masonry[2], -2.41);
  brickFace(bricks, point(0), point(w), 0.54, masonry[2]);
  band(-0.05, w + 0.05, 0.54, 0.67, 0.05, cornice, -2.41);
  flight(mass, f, mid, 1.96, 1.27, 0.305, 4, 0.1675, [masonry[2], t.stationBrick, t.brick[2]]);
  // Cut the landing flags on the stair axis and return the guard
  // at the head of each rake. Leave the whole central bay open.
  const file = w / 10;
  for (let i = 0; i < 10; i++) {
    for (const d of [0.016, -1.19]) {
      band(i * file + 0.009, (i + 1) * file - 0.009, 0.67, 0.682, d, precast, d - 1.188);
    }
  }
  for (const side of [-1, 1]) {
    const start = mid + side * (1.96 - 0.083), end = mid + side * (mid - 0.62);
    for (const y of [0.846, 1.556]) {
      band(Math.min(start, end), Math.max(start, end), y, y + 0.043, -0.057, tires, -0.109);
      band(start - 0.028, start + 0.028, y, y + 0.043, 0.134, tires, -0.098);
    }
    for (let j = 0; j <= 30; j++) {
      const u = start + (end - start) * j / 30, r = j % 10 ? 0.013 : 0.032;
      band(u - r, u + r, 0.67, 1.586, -0.083 + r, tires, -0.083 - r);
    }
  }
}

// Paired Tuscan shafts on each granite cheek. The inner pair
// frames the opening while the outer pair carries the roof returns.
export function baylorSteps(mass, f, x) {
  const { point, band, rect } = f;
  flight(mass, f, x, 1.01, 2.94, 0.27, 6, 0.18);
  band(x - 1.01, x + 1.01, 0, 1.08, 1.32, roofs[1]);
  for (const side of [-1, 1]) {
    const centre = x + side * 1.36;
    const cheek = gap => rect(centre - 0.35 + gap, centre + 0.35 - gap, 1.92 - gap, 0);
    for (let i = 0; i < 3; i++) {
      const y = i * 0.36;
      mass.loft(cheek(0), cheek(0), y, y + 0.344, roofs[i % 2], { cap: true });
      mass.loft(cheek(0), cheek(0.016), y + 0.344, y + 0.36, cornice, { cap: true });
    }
    band(centre - 0.358, centre + 0.358, 1.08, 1.16, 1.946, cornice);
    band(centre - 0.23, centre + 0.23, 1.16, 4.26, 0.24, precast);
    for (const offset of [-0.21, 0.21]) {
      const u = centre + offset, d = 1.4;
      const ring = r => Array.from({ length: 16 }, (_, j) => {
        const a = j * Math.PI / 8;
        return point(u + r * Math.cos(a), d - r * Math.sin(a));
      });
      const profile = [[1.23, 0.197], [1.29, 0.197], [1.33, 0.169], [3.97, 0.137],
        [4, 0.158], [4.07, 0.158], [4.17, 0.201]];
      for (let i = 1; i < profile.length; i++) {
        const [y, a] = profile[i - 1], [h, b] = profile[i];
        mass.loft(ring(a), ring(b), y, h, i === 4 ? cornice : lintel);
      }
      for (const [base, top] of [[1.16, 1.23], [4.17, 4.26]]) {
        band(u - 0.204, u + 0.204, base, top, d + 0.204, lintel, d - 0.204);
      }
    }
  }
  for (const [y, h, w, out, tone] of [[4.26, 4.35, 1.76, 1.68, lintel],
    [4.35, 4.64, 1.73, 1.65, precast], [4.64, 4.75, 1.78, 1.71, cornice],
    [4.75, 4.88, 1.86, 1.83, lintel], [4.88, 4.94, 1.88, 1.86, slate]]) {
    band(x - w, x + w, y, h, out, tone);
  }
  dentils(f, x - 1.74, x + 1.74, 4.62, 1.784, 0.156);
}

// Piers and ironwork run from the porch towards the garden, clear
// of the splayed walk. Return the last panel along the garden side.
export function baylorFence(mass, bricks, f, start) {
  const end = f.length + 0.55, d = 2.32;
  const fence = face(mass, f.point(start, d), f.point(end, d));
  const corner = face(mass, f.point(end, d), f.point(end, -0.54));
  for (const [wall, bays] of [[fence, 3], [corner, 1]]) {
    const { band, rect, length } = wall;
    const span = length / bays;
    for (let i = wall === fence ? 0 : 1; i <= bays; i++) {
      const u = i * span;
      const pier = r => rect(u - r, u + r, r, -r);
      mass.block(pier(0.193), { top: 1.4, tone: masonry[0], edges: false });
      around(mass, pier(0.193), side =>
        brickFace(bricks, side.point(0), side.point(side.length), 1.4, masonry[0], 0, {}));
      mass.loft(pier(0.195), pier(0.25), 1.34, 1.43, masonry[2]);
      mass.loft(pier(0.25), pier(0.25), 1.43, 1.51, masonry[0], { cap: true });
    }
    band(0, length, 0, 0.19, 0.12, masonry[2], -0.12);
    band(0, length, 0.19, 0.236, 0.14, t.brick[2], -0.14);
    for (const y of [0.36, 1.04]) band(0, length, y, y + 0.037, 0.035, tires, -0.035);
    const n = Math.round((span - 0.38) / 0.14);
    for (let i = 0; i < bays; i++) for (let j = 0; j < n; j++) {
      const u = i * span + 0.19 + (j + 0.5) * (span - 0.38) / n;
      band(u - 0.014, u + 0.014, 0.236, 1.19, 0.015, tires, -0.015);
      const tip = r => rect(u - r, u + r, r, -r);
      mass.loft(tip(0.032), tip(0.004), 1.19, 1.275, tires, { soffit: true });
    }
  }
}

// At both Myers entrances the lower treads face the court or the
// street. Turn on the broad third stone, then climb inwards beside
// the column. Keep the feet inside the original stair nosing.
export function myersSteps(mass, bricks, f, x) {
  const { band, point, rect } = f;
  const inside = 1.6, outside = 2.46, toe = 1.265, run = .26;
  const turn = toe - 2 * run, half = (outside - inside) / 2;
  for (const side of [-1, 1]) {
    const at = d => x + side * d;
    const span = (a, b) => side < 0 ? [at(b), at(a)] : [at(a), at(b)];
    flight(mass, f, at(inside + half), half, toe, run, 2, .18, [cornice, precast, lintel]);

    // Close the back of the two lower treads beneath the overhang.
    band(...span(inside, outside), 0, .36, turn, masonry[2], turn - .047);
    // Return the brickwork under the turning slab and the higher
    // side step. Both nosings overhang the exposed riser.
    for (const [l, r, d, top] of [[inside, outside, turn, .54], [1.36, inside, turn + .04, .72]]) {
      const [a, b] = span(l, r);
      band(a, b, 0, top - .066, d - .047, masonry[2]);
      brickFace(bricks, point(a, d - .047), point(b, d - .047), top - .066, masonry[2]);
      band(a, b, top - .066, top - .012, d, precast);
      mass.loft(rect(a, b, d, 0), rect(a + .012, b - .012, d - .012, 0),
        top - .012, top, lintel, { cap: true });
    }

    // The outer guard returns to the wall. On the inside the rail
    // climbs across the short riser and meets the landing at the post,
    // leaving the passage behind the column open.
    const outer = at(outside - .083), inner = at(inside + .083), post = at(1.36);
    const joint = turn - .052;
    band(outer - .03, outer + .03, 1.273, 1.317, turn + .055, tires, .018);
    band(inner - .03, inner + .03, 1.273, 1.317, turn + .055, tires, joint - .025);
    for (let j = 0; j <= 5; j++) {
      const d = .045 + j * (joint - .045) / 5;
      band(outer - .013, outer + .013, .54, 1.29, d + .013, tires, d - .013);
    }
    const rail = u => rect(u - .032, u + .032, joint + .026, joint - .026);
    mass.loft(rail(inner), rail(post), 1.295, 1.76, tires, { cap: true, soffit: true });
    for (let j = 0; j <= 3; j++) {
      const u = inner + j * (post - inner) / 3;
      const foot = j === 0 ? .54 : j === 3 ? .9 : .72;
      band(u - .017, u + .017, foot, 1.317 + j * .155, joint + .017, tires, joint - .017);
      if (j === 0 || j === 3) band(u - .035, u + .035, foot, foot + .04, joint + .035, slate, joint - .035);
    }
    band(post - .026, post + .026, 1.736, 1.783, 1.225, tires, joint - .025);
    for (const d of [.86, 1.2]) {
      band(post - .014, post + .014, 1.097, 1.736, d + .014, tires, d - .014);
    }
  }
}

// The small garden porch at Myers House has a lower roof than the
// vaulted entrances. Keep both railings inside the existing flight.
export function myersGardenPorch(mass, bricks, f) {
  const { band, rect, point, panel } = f, x = 2.59;
  band(1.27, 3.91, 0, 0.76, 1.49, masonry[2]);
  brickFace(bricks, point(1.27, 1.49), point(3.91, 1.49), 0.76, masonry[2], 0, {});
  band(1.21, 3.97, 0.76, 0.86, 1.52, lintel);
  flight(mass, f, x, 1.07, 2.59, 0.275, 4, 0.172);
  // Fit the running bond between the two rows of brick headers.
  // Only the first cut is skewed, following the bottom tread.
  const [cx, z] = point(x, 2.59);
  const end = 311.2 - 1.15;
  const paving = brickPanel(1.1, end - z, t.brick[2], { scale: 1.25 }).rotateX(-Math.PI / 2);
  const { position } = paving.attributes;
  for (let i = 0; i < 2; i++) {
    const [, toe] = point(x - position.getX(i), 2.59);
    position.setZ(i, toe - z - (end - z) / 2);
  }
  bricks.add(paving, cx, 0.014, (z + end) / 2);
  band(1.66, 3.52, 0.86, 4.02, 0.19, lintel);
  panelDoor(mass, f, x, 0.72, 0.86, 3.43, 0.216, slate);
  panel(1.87, 3.31, 3.48, 3.89, t.lancet, 0.225, t.sky);
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.24;
    band(u - 0.015, u + 0.015, 3.48, 3.89, 0.249, lintel, 0.219);
  }
  for (const u of [1.48, 3.7]) {
    for (const [y, h, r] of [[0.86, 1, 0.16], [1, 3.96, 0.104], [3.96, 4.09, 0.136], [4.09, 4.2, 0.176]]) {
      band(u - r, u + r, y, h, 1.24 + r, lintel, 1.24 - r);
    }
    for (const y of [0.99, 1.72]) band(u - 0.04, u + 0.04, y, y + 0.064, 1.18, lintel);
    for (let j = 1; j <= 7; j++) {
      const d = j * 0.148;
      band(u - 0.024, u + 0.024, 1.04, 1.72, d + 0.024, lintel, d - 0.024);
    }
  }
  band(1.12, 4.06, 4.2, 4.45, 1.68, precast);
  dentils(f, 1.13, 4.05, 4.3, 1.759, 0.15);
  band(1.04, 4.14, 4.43, 4.51, 1.8, lintel);
  mass.loft(rect(1.01, 4.17, 1.84, 0), rect(1.75, 3.43, 0.08, 0), 4.51, 4.93, slate, { cap: true });
}
