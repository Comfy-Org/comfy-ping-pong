import { FRONTAGE as t } from '../materials.js';
import { edge, edgeFrame } from './Frontage.js';
import { curtainWall, museumEnvelope } from './MuseumEnvelope.js';
import { shipFittings } from './Wisconsin.js';

// The waterfront survey owns all footprints. Work along the diagonal
// entrance wall so the brick fan, shaded entrance and glazed gable line up.
export function museumApron({ plan }) {
  const { point } = edgeFrame(plan[2], plan[3]);
  return [[4, 0], [2, 8], [9, 14], [20, 18], [35, 18], [49, 11], [57, 0]]
    .map(([along, out]) => point(along, out));
}

function entrance(mass, plan) {
  const { point } = edgeFrame(plan[2], plan[3]);
  const bay = (a, b, front, back) =>
    [point(a, front), point(b, front), point(b, back), point(a, back)];
  // The public floor keeps its surveyed face. Only the upper lobby and
  // the broad shelter over the brick approach project past that line.
  const front = edge(mass, plan[2], plan[3]);
  curtainWall(mass, front, 9, 36, .44, 4.55, { doors: [3, 4, 5], pitch: 3 });
  for (let i = 0; i <= 10; i++) {
    const x = 7 + 3.1 * i;
    front.band(x - .095, x + .095, 4.28, 4.55, 5.68, t.silver);
  }
  front.band(6.95, 38.05, 4.55, 4.74, 5.82, t.lintel, 5.68);
  mass.block(bay(7, 38, 5.7, -.12), { base: 4.55, top: 5.1, tone: t.awnings[1],
    roof: t.patina, soffit: true, edges: false });

  // The entrance glazing folds out towards the drive. Keep a strip
  // of the green surround visible at the sides and across the ridge.
  mass.loft(bay(7, 38, 3.5, -1), bay(21, 24, 3.5, -1), 5.1, 23.8, t.patina, { cap: true });
  const fold = (half, depth) => [
    point(22.5 - half, 3.55), point(22.5, depth), point(22.5 + half, 3.55),
    point(22.5 + half, 3.45), point(22.5 - half, 3.45),
  ];
  mass.loft(fold(14.5, 5.35), fold(8.5, 4.67), 5.1, 13, t.paint[4]);
  mass.loft(fold(8.5, 4.67), fold(1.1, 3.7), 13, 22.9, t.sky, { cap: true });
  mass.block(bay(13.85, 31.15, 4.73, 3.38), { base: 12.75, top: 13.15,
    tone: t.patina, edges: false, soffit: true });
  // Keep the fan ribs on the two inclined glass faces. The lower and
  // upper courses meet on either side of the projecting transom.
  for (const [lo, hi, a, b, d, e] of [[5.1, 13, 14.5, 8.5, 5.35, 4.67], [13, 22.9, 8.5, 1.1, 4.67, 3.7]]) {
    const station = (f, v) => {
      const u = 22.5 + f * (a + (b - a) * v);
      const out = 3.55 + (d + (e - d) * v - 3.55) * (1 - Math.abs(f));
      return bay(u - .063, u + .063, out + .105, out - .07);
    };
    for (let j = -6; j <= 6; j++) {
      mass.loft(station(j / 6, 0), station(j / 6, 1), lo, hi, j % 3 ? t.silver : t.awnings[1]);
    }
    for (let j = 1; j < 4; j++) {
      const f = j / 4, y = lo + (hi - lo) * f;
      const row = fold(a + (b - a) * f, d + (e - d) * f);
      for (let k = 0; k < 2; k++) {
        const bar = edge(mass, row[k], row[k + 1]);
        bar.band(0, bar.length, y - .06, y + .06, .085, t.slate, -.05);
      }
    }
  }
  curtainWall(mass, front, 39, 52, 8, 14.5, { rows: 3 });
}

export function maritimeMuseum(mass, { plan, ring, rect, terminal, wing }) {
  const block = (p, base, top, tone, roof) => mass.block(p, { base, top, tone, roof, edges: false });

  // The silver exhibition loft is lifted over a shaded glass base.
  // Keep the long gallery and the taller curved theatre legible from the quay.
  block(plan, 0, .44, t.roofs[1]);
  block(plan, .44, 4.7, t.lancet);
  block(plan, 4.7, 5.2, t.slate);
  block(plan, 5.2, 16.6, t.silver, t.roofs[1]);
  block(plan, 16.6, 17, t.paint[0], t.roofs[1]);
  block(rect(4, 101, 1.5, 26), 17, 18, t.windows[0]);
  mass.loft(rect(4, 101, 1.5, 26), rect(8, 97, 6, 21), 18, 20.2, t.paint[1], { cap: true });
  const hall = ring([[96, 2], [153, 2], [153, 7], [127, 59], [117, 58], [106, 51], [97, 37]]);
  block(hall, 17, 21.2, t.silver, t.paint[1]);
  mass.loft(rect(102, 128, 4, 41), rect(108, 126, 9, 35), 21.2, 26, t.paint[0], { cap: true });
  block(rect(108, 126, 9, 35), 26, 28, t.sky, t.silver);
  entrance(mass, plan);

  block(wing, 0, 5.4, t.precast);
  block(wing, 5.4, 11.2, t.windows[0]);
  block(wing, 11.2, 12.5, t.lintel, t.silver);
  mass.loft(terminal.rect(24, 95, -20, 7), terminal.rect(32, 91, -10, -3),
    12.5, 17.5, t.lintel, { cap: true });
  museumEnvelope(mass, { plan, rect, wing, terminal, hall });
}

// Chamfer the ends of each deckhouse in the ship's own longitudinal
// frame. One shared massing batch carries hull, timber, steel and glass.
export function battleship(mass, { hull, ring, rect }) {
  const block = (p, base, top, tone, roof, soffit = false) =>
    mass.block(p, { base, top, tone, roof, soffit, edges: false });
  const house = (a, b, w, cut) => ring([[a, cut - w], [a + cut, -w], [b - cut, -w],
    [b, cut - w], [b, w - cut], [b - cut, w], [a + cut, w], [a, w - cut]]);
  const deck = (a, b, w, base, top, color, roof = t.windows[1]) =>
    block(house(a, b, w, Math.min(w * .42, (b - a) * .2)), base, top, color, roof, true);

  // A dark boot stripe, flared sides and a narrow steel edge around
  // the warm main deck. The top outline is also the unchanged map hull.
  mass.loft(hull(.81), hull(.86), 0, 1.15, t.tires);
  mass.loft(hull(.86), hull(.94), 1.15, 3.2, t.windows[1]);
  mass.loft(hull(.94), hull(1), 3.2, 8.25, t.paint[1]);
  block(hull(1), 8.25, 8.72, t.slate, t.windows[1]);
  block(hull(.952), 8.72, 8.84, t.paint[1], t.stone);

  deck(68, 194, 10.5, 8.84, 11.35, t.paint[1]);
  deck(67, 195, 10.9, 11.35, 11.75, t.windows[1], t.precast);
  deck(80, 175, 9.3, 11.75, 15.1, t.silver);
  deck(93, 166, 7.2, 15.1, 18.8, t.paint[1]);
  for (const u of [103, 137]) {
    const rim = house(u - 7, u + 3, 3.9, 2.1);
    mass.loft(house(u - 6, u + 6, 4.6, 2.4), rim, 18.8, 29.8, t.paint[1]);
    block(rim, 29.8, 31.6, t.slate, t.tires);
  }
  // Broad bridge wings, a tapered tower and the aft range mast.
  deck(147, 167, 6.7, 18.8, 23.2, t.silver);
  block(house(145, 168, 9, 2), 23.2, 23.9, t.windows[1], t.paint[1], true);
  deck(146, 167, 7.4, 23.9, 26, t.lancet);
  deck(145, 168, 7.9, 26, 26.65, t.silver);
  mass.loft(house(148, 162, 5.5, 2), house(151, 159, 3, 1), 26.65, 36.5, t.paint[1]);
  deck(149, 160, 5, 36.5, 39, t.silver);
  deck(152, 157, 2.6, 39, 43, t.slate);
  block(rect(153, 156, -8.5, 8.5), 42, 43.2, t.windows[2], t.paint[1], true);
  deck(154, 155, .5, 43.2, 52, t.recess);
  mass.loft(rect(116, 126, -3.6, 3.6), rect(120, 122, -1.3, 1.3), 18.8, 34, t.windows[1]);
  deck(119, 123, 5.5, 34, 35.4, t.slate);
  deck(120, 122, 1, 35.4, 40, t.slate);

  // A low aft turret and a raised pair forward, on circular bases.
  for (const [u, y, dir] of [[58, 8.84, -1], [185, 11.75, 1], [210, 8.84, 1]]) {
    const base = ring(Array.from({ length: 16 }, (_, i) => {
      const a = i * Math.PI / 8;
      return [u + 6 * Math.cos(a), 6 * Math.sin(a)];
    }));
    block(base, y, y + 1.6, t.windows[1]);
    mass.loft(house(u - 8, u + 8, 6.4, 2.4), house(u - 6.3, u + 6.3, 5.5, 1.6),
      y + 1.6, y + 6.1, t.paint[1], { cap: true, soffit: true });
    for (const v of [-2.4, 0, 2.4]) {
      const end = u + dir * 22;
      const beam = rect(Math.min(u, end), Math.max(u, end), v - .43, v + .43);
      mass.loft(beam, beam, y + 3.1, y + 3.96, t.windows[2], { cap: true, soffit: true });
    }
  }
  shipFittings(mass, { hull, ring, rect, house });
}
