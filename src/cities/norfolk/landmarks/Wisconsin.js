import { FRONTAGE as t } from '../materials.js';
import { tube } from './NauticusSteel.js';
import { edge } from './Frontage.js';

// Thin rails read against the deck and sky. The posts and both runs of
// steel stay in the massing mesh, including the curved ends of the hull.
function lifelines(mass, plan, y, pitch, gate = -1) {
  for (let i = 0; i < plan.length; i++) {
    const { band, length: span } = edge(mass, plan[i], plan[(i + 1) % plan.length]);
    // Open the last bay at the boarding stair on the starboard sheer.
    const length = i === gate ? span - 2.83 : span;
    const n = Math.ceil(length / pitch);
    for (let j = 0; j < n; j++) {
      const x = j * length / n;
      band(x, x + .075, y, y + 1.06, .044, t.slate, -.058);
    }
    band(0, length, y + .48, y + .534, .035, t.windows[1], -.035);
    band(0, length, y + .985, y + 1.07, .05, t.slate, -.05);
  }
}

// Lead each pair of hawsers from an existing fairlead to a capped
// bollard on the water side of the coping. Limit the sag near the foot.
function moorings(mass, hull, shore) {
  for (const [plating, opening, bank, station] of [
    [15, 0, 12, 32], [15, 1, 14, 19], [19, 0, 18, 8], [19, 4, 20, 14],
  ]) {
    const ship = edge(mass, hull[plating], hull[plating + 1]);
    const quay = edge(mass, shore[bank], shore[bank + 1]);
    const head = quay.point(station, -.22);
    tube(mass, head, 0, head, .16, .43, t.slate);
    tube(mass, head, .16, head, .64, .25, t.tires);
    tube(mass, head, .64, head, .78, .36, t.windows[1]);
    const mid = (opening + .5) * ship.length / Math.round(ship.length / 11);
    for (const side of [-1, 1]) {
      const [x, z] = ship.point(mid + side * .22, .04);
      const [u, v] = quay.point(station + side * .22, -.22);
      const p = f => [x + (u - x) * f, z + (v - z) * f];
      const height = f => 7.48 - f * 7.06 - f * (1 - f) * 3.26;
      for (let j = 0; j < 6; j++) {
        const a = j / 6, b = (j + 1) / 6;
        tube(mass, p(a), height(a), p(b), height(b), .068, t.cornice, .068, 6);
      }
    }
  }
}

export function shipFittings(mass, { hull, ring, rect, house, shore }) {
  const box = (p, base, top, tone, roof = tone) =>
    mass.block(p, { base, top, tone, roof, edges: false, soffit: true });
  const pad = (u, v, r) => ring(Array.from({ length: 12 }, (_, i) =>
    [u + r * Math.cos(i * Math.PI / 6), v + r * Math.sin(i * Math.PI / 6)]));
  const post = (u, v, r) => rect(u - r, u + r, v - r, v + r);
  const beam = (a, b, lo, hi, tone) =>
    mass.loft(a, b, lo, hi, tone, { cap: true, soffit: true });

  // Follow the actual flare through the upper strakes, just clear of
  // the plating. Include fairleads under the sheer and a pair of bow
  // hawse openings, leaving the grey hull free of any lettering.
  const strake = y => hull(.94 + .06 * (y - 3.2) / 5.05 + .004);
  for (const y of [4.72, 6.34, 8.06]) {
    mass.loft(strake(y), strake(y + .075), y, y + .075, t.roofs[1]);
  }
  const sheer = hull(1);
  for (const [i, forward] of [[2, false], [22, false], [5, false], [19, false], [9, true], [15, true]]) {
    const { band, length } = edge(mass, sheer[i], sheer[i + 1]);
    const n = Math.max(1, Math.round(length / 11));
    for (let j = 0; j < n; j++) {
      const m = (j + .5) * length / n;
      band(m - .79, m + .79, 7.09, 7.88, .07, t.windows[1], -.28);
      band(m - .62, m + .62, 7.22, 7.75, .085, t.recess, .062);
    }
    if (forward) {
      const m = i === 9 ? length - 2.8 : 2.8;
      band(m - 1.28, m + 1.28, 4.84, 6.97, .16, t.windows[1], -.24);
      band(m - 1, m + 1, 5.05, 6.79, .175, t.recess, .15);
      band(m - .19, m + .19, 4.43, 6.21, .42, t.slate, .16);
      band(m - 1.46, m + 1.46, 4.36, 4.72, .51, t.slate, -.22);
    }
  }

  moorings(mass, sheer, shore);
  lifelines(mass, hull(.99), 8.72, 2.45, 16);
  lifelines(mass, house(67, 195, 10.85, 4.58), 11.75, 2.65);
  lifelines(mass, house(145, 168, 8.92, 2), 23.9, 2.1);
  // Bridge wrap, segmented observation windows and a shallow visor.
  for (const [outline, lo, hi] of [[house(146, 167, 7.4, 3.108), 24.08, 25.85],
    [house(149, 160, 5, 2.1), 37.11, 38.64]]) {
    for (let i = 0; i < outline.length; i++) {
      const { length, point, band } = edge(mass, outline[i], outline[(i + 1) % outline.length]);
      const n = Math.round(length / 1.38);
      for (let j = 0; j < n; j++) {
        mass.panel(point(length * j / n + .08), point(length * (j + 1) / n - .08), lo, hi, t.recess, .052, t.sky);
        band(length * j / n, length * j / n + .08, lo, hi, .085, t.silver);
      }
      band(0, length, hi, hi + .13, .35, t.paint[1]);
    }
  }

  for (const side of [-1, 1]) {
    // Repeating hatches and dark ports on the three stepped levels.
    for (const [a, b, width, y] of [[73, 189, 10.5, 8.84], [85, 170, 9.3, 11.75], [97, 162, 7.2, 15.1]]) {
      const ends = ring([[a, width * side], [b, width * side]]);
      const { point, band } = edge(mass, ...(side > 0 ? ends.reverse() : ends));
      band(0, b - a, y + 2.24, y + 2.4, .28, t.windows[1]);
      for (let x = 1.2; x < b - a - 1; x += 3.2) {
        if (Math.floor(x / 3.2) % 5 === 2) {
          band(x - .58, x + .58, y + .08, y + 2.11, .12, t.windows[1]);
          band(x - .47, x + .47, y + .17, y + 2, .16, t.silver);
        } else {
          mass.panel(point(x - .46), point(x + .46), y + 1.28, y + 1.86, t.recess, .045, t.windows[0]);
        }
      }
    }
    // Outboard tubs and their cantilevered supports break up the deck edge.
    for (const u of [86, 101, 121, 141, 158]) {
      const v = 12.25 * side;
      beam(pad(u, v, 1.78), pad(u, v, 3.18), 8.84, 10.92, t.windows[1]);
      box(pad(u, v, 3.18), 10.92, 11.87, t.paint[1], t.windows[0]);
      // Six twin mounts survived the refit. The two middle positions
      // on each side have low equipment lockers instead of gun houses.
      if (u === 101 || u === 121) {
        for (const d of [-1.16, 1.16]) {
          box(rect(u + d - .94, u + d + .94, v - 1.54, v + 1.54), 11.87, 13.24, t.windows[1]);
          box(rect(u + d - .87, u + d + .87, v - 1.48, v + 1.48), 13.24, 13.38, t.silver);
        }
        continue;
      }
      const base = u === 141 ? 15.1 : 12.51;
      box(pad(u, v, 2.27), 11.87, base, t.windows[1]);
      const shield = w => rect(u - w, u + w, v - w, v + w);
      beam(shield(2.14), shield(1.65), base, base + 2.76, t.paint[1]);
      const dir = u === 86 ? -1 : 1;
      for (const d of [-.58, .58]) {
        const barrel = x => ring([[u + x * dir, v + d]])[0];
        tube(mass, barrel(1.72), base + 1.32, barrel(6.18), base + 1.88, .21, t.slate, .13);
      }
    }
    for (const u of [103, 137]) {
      const v = 3.25 * side;
      beam(post(u - 3, v, .26), post(u - 4, v, .26), 18.8, 30.64, t.slate);
      box(rect(u - 7, u + 3, Math.min(v, 4.3 * side), Math.max(v, 4.3 * side)), 28.84, 29.22, t.windows[1]);
    }
    beam(post(151, 4 * side, .21), post(154.5, 7.8 * side, .21), 37.22, 42.1, t.windows[1]);
    beam(post(154.5, 0, .15), post(154.5, side * 5, .15), 43.2, 47, t.slate);
    box(post(154.5, side * 7.6, .09), 43.2, 46.25, t.recess);
    box(post(121, side * 4.85, .13), 35.4, 42.3, t.recess);
  }

  // Recessed signal galleries and projecting bridge wings. Leave
  // the view through the bridge wrap clear above the narrow catwalks.
  const at = (u, v) => ring([[u, v]])[0];
  for (const side of [-1, 1]) {
    const out = (a, b, l, r) => rect(a, b, side < 0 ? -r : l, side < 0 ? -l : r);
    box(out(147, 165, 6.67, 6.96), 20.48, 22.61, t.slate);
    for (let i = 0; i < 10; i++) {
      const x = 147.14 + i * 1.79;
      box(out(x, x + 1.56, 6.96, 7.02), 20.85, 22.33, t.glass, t.sky);
      box(out(x, x + .13, 6.96, 7.65), 20.48, 23.2, t.silver);
    }
    box(out(146.71, 165.25, 6.4, 8.66), 20.21, 20.48, t.windows[1]);
    for (let x = 147; x <= 165; x += 2) {
      beam(post(x, side * 6.38, .11), post(x, side * 8.24, .11), 18.77, 20.21, t.paint[1]);
      box(post(x, side * 8.58, .055), 20.48, 21.47, t.recess);
    }
    for (const y of [20.96, 21.42]) box(out(147, 165, 8.53, 8.63), y, y + .07, t.slate);

    // Paired angled stays run up the tower to the lookout platform.
    for (const u of [149, 161]) {
      const toe = at(u, side * 6.37), head = at(155, side * 3.44);
      tube(mass, toe, 26.65, head, 36.5, .17, t.windows[1]);
      tube(mass, at(u, side * 5.91), 26.65, at(u, 6.12 * side), 32.4, .076, t.slate);
    }
    for (const h of [28.4, 32.4]) {
      box(out(148.8, 161.2, 3.9, 6.5), h, h + .23, t.windows[1]);
      for (let x = 149; x < 162; x += 3) box(post(x, side * 6.39, .052), h + .23, h + 1.21, t.slate);
      box(out(149, 161, 6.34, 6.45), h + 1.16, h + 1.23, t.slate);
    }
    // Rows of pale life raft canisters in dark cradles on the main deck.
    for (const u of [72, 110, 128, 167]) {
      const v = side * 11.57;
      box(out(u, u + 6.2, 10.49, 12.3), 9.18, 9.42, t.slate);
      for (let j = 0; j < 3; j++) {
        const x = u + .18 + 2.01 * j;
        tube(mass, at(x, v), 9.93, at(x + 1.83, v), 9.93, .51, t.paint[0]);
        for (const d of [.29, 1.46]) box(post(x + d, v, .065), 9.42, 10.49, t.windows[1]);
      }
    }
    // Twin bitts and diagonal handling booms beside the aft stack.
    for (const x of [93, 110]) {
      const v = 9.95 * side;
      box(pad(x, v, .56), 11.75, 13.96, t.windows[1]);
      tube(mass, at(x, v), 13.9, at(x + 5, v), 19.74, .24, t.paint[1], .15);
      tube(mass, at(x + 5, v), 19.74, at(x - 1, v), 16.41, .046, t.slate);
      box(post(x - 1, v, .11), 11.75, 16.51, t.slate);
    }
  }
  // The forward face projects beyond the sloping cheeks above the
  // second turret. Fit a hooded row of ports and paired ventilation banks.
  const front = edge(mass, at(167, -3.76), at(167, 3.76));
  for (let i = 0; i < 5; i++) {
    const x = .77 + 1.49 * i;
    mass.panel(front.point(x - .58), front.point(x + .58), 20.7, 22.27, t.recess, .08, t.sky);
    front.band(x - .67, x + .67, 22.27, 22.42, .5, t.windows[1]);
  }
  for (const side of [-1, 1]) {
    const v = 4.62 * side;
    box(rect(175, 175.16, v - 1.49, v + 1.49), 12.06, 14.64, t.recess);
    for (let j = 0; j < 8; j++) {
      const y = 12.19 + j * .3;
      box(rect(175.16, 175.37, v - 1.42, v + 1.42), y, y + .13, t.paint[1]);
    }
  }
  // Funnel heat shields, steam pipes and the narrow black cap grilles.
  for (const u of [103, 137]) {
    for (const side of [-1, 1]) {
      for (const d of [-2.4, .1, 2.6]) {
        tube(mass, at(u + d, 4.58 * side), 18.8, at(u + d - 2, 4 * side), 30.47, .17, t.silver);
      }
      tube(mass, at(u - 5.1, 3.85 * side), 18.8, at(u - 6, 3.65 * side), 32.5, .24, t.windows[1]);
    }
    for (let j = -3; j <= 3; j++) box(rect(u - 6, u + 2, j * .82, j * .82 + .13), 31.6, 31.76, t.windows[1]);
  }
  // Open after mast lattice and aerial stays between the two yards.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const y = 18.8 + 3.8 * j;
      const foot = (level, sign) => at(121 + sign * (4.8 - .95 * level), side * (3.74 - .56 * level));
      for (const sign of [-1, 1]) {
        tube(mass, foot(j, sign), y, foot(j + 1, -sign), y + 3.8, .12, t.silver);
        tube(mass, foot(j, sign), y, foot(j + 1, sign), y + 3.8, .16, t.slate);
      }
    }
    tube(mass, at(121, 4.85 * side), 42.24, at(154.5, 7.6 * side), 46.12, .033, t.slate, .033, 5);
    tube(mass, at(121, 4.85 * side), 42.24, at(95, 4 * side), 18.8, .039, t.slate, .039, 5);
    tube(mass, at(154.5, 7.6 * side), 46.12, at(167, side * 6), 26.65, .033, t.slate, .033, 5);
  }

  // Open radar frames on the two masts, seen in silhouette from the pier.
  for (const [u, y, half] of [[154.5, 47, 5.5], [121, 39.8, 3.8]]) {
    for (let i = 0; i <= 2; i++) {
      box(rect(u - .19, u + .19, -half, half), y + i * .85, y + i * .85 + .14, t.slate);
    }
    for (let i = -4; i <= 4; i++) box(post(u, half * i / 4, .078), y, y + 1.84, t.slate);
  }
  for (const [u, y, r] of [[112, 18.8, 2.18], [91, 15.1, 2.05]]) {
    box(pad(u, 0, r), y, y + 2.4, t.windows[1]);
    beam(pad(u, 0, r), pad(u, 0, r * .8), y + 2.4, y + 3.7, t.silver);
    beam(pad(u, 0, r * .8), pad(u, 0, r * .22), y + 3.7, y + 4.32, t.paint[0]);
  }
}
