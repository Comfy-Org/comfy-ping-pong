import { edgeFrame } from '../landmarks/Frontage.js';
import { curbReturn, sillStones } from './EastCorners.js';
import { courtIsland, courtRefuge, cumberlandFork } from './NorthLandings.js';
import { forkPans, gutterPans } from './ChurchVerges.js';
import { banks } from './WalkRuns.js';

// Herringbone up to the shop thresholds. A darker course follows
// both edges and turns across the brick at the breaks in the row.
export function shopWalk(clay, borders, mass, points, width = 2.4) {
  clay.ribbon(points, width, false);
  banks(mass, borders, points, width - 0.44, [-1, 1], false);
  for (let i = 1; i < points.length; i++) {
    const { point, length } = edgeFrame(points[i - 1], points[i]);
    const bays = Math.max(1, Math.round(length / 6));
    const half = width / 2 - 0.22;
    for (let j = 0; j < bays; j++) {
      const t = j * length / bays;
      banks(mass, borders, [point(t, -half), point(t, half)], 0, [1], false);
    }
  }
}

// Use the same end cuts as the crossing paint. Several of the
// diagonal ramps only have room for stone on their shorter side.
function warning(plates, { at, length }, setback = 1.1, offset = 0) {
  const [x, z] = at(0, 0), [u, v] = at(length, 0);
  plates.push([...at(length - setback, offset), Math.atan2(u - x, v - z)]);
}

// Give each pair of perpendicular ramps a single turning square.
// Both paint ends stay put. Taper the Boush landing from the new
// common seam back to its original alignment before the warning tile.
function tazewellTurn(landings, along, across) {
  const turn = landings.find(r => r.crossing === along);
  const arm = landings.find(r => r.crossing === across && r.at(0, 0)[0] > -300);
  const half = turn.width / 2, axis = turn.at, side = arm.at;
  const sign = axis(1, 0)[1] > axis(0, 0)[1] ? 1 : -1;
  turn.at = (t, d) => axis(t - half, d);
  turn.length += half;
  arm.length -= half;
  arm.at = (t, d) => {
    const p = side(t + half, d);
    if (t >= 0.72) return p;
    const seam = axis(sign * d, -sign * half);
    const old = side(half, d);
    return p.map((v, k) => v + (seam[k] - old[k]) * (1 - t / 0.72));
  };
  return turn;
}

// At the stagger on Granby the southern end of the short zebra is
// less than a metre from the mapped path. Carry both ramps back a
// half-width so the two through walks can meet on whole corner flags.
function theatreCrossing(mass, { landings, borders, crossingBed, clay, path, pave, artsLips }, framed) {
  const near = landings.find(r => r.crossing === 1492977166);
  const across = landings.find(r => r.crossing === 613609609 && r.at(0, 0)[0] > -167);
  const [heel, middle] = path(1492977166);
  const half = near.width / 2;
  const far = { at: edgeFrame(heel, middle).point, length: 0.71, width: near.width };
  landings.push(far);
  for (const ramp of [near, far]) {
    const { at } = ramp;
    ramp.at = (t, d) => at(t - half, d);
    ramp.length += half;
    warning(framed, ramp, ramp === near ? 1.42 : 1.01);
  }
  // Keep the Granby plate on the short arm, clear of the new one.
  const { at } = across;
  across.at = (t, d) => at(t + half, d);
  across.length -= half;
  warning(framed, across, 0.92, 0.27);

  const lip = (r, side) => r.at(r.length, side * half);
  const north = lip(near, 1), south = lip(far, -1);
  // Match the tangents of the two existing Granby returns. The
  // asphalt stops at the ramp lips, beyond the last painted bars.
  const [right, left] = artsLips;
  crossingBed.shape([[-163.41, 521.9], [-162.04, 522.5], lip(near, -1), north, right,
    left, south, lip(far, 1), [-161.96, 528], [-163.41, 527.37]]);
  for (const [a, b, side] of [[north, right, 1], [south, left, -1]]) {
    banks(mass, borders, [a, b], 0, [side], false);
    gutterPans(mass, [a, b], side, 0, []);
  }

  // The east sides meet the theatre flags and the civic brick walk.
  // Cut the ends of the Granby runs on the opposite edges.
  const approach = (a, b, edge) => {
    const [run] = pave([a, b]);
    const [x, z] = a, [u, v] = run.at(1, 0), [p, q] = edge;
    // Intersect the side of each flag with the skew landing joint.
    run.startCut = ((p - x) * (u - x) + (q - z) * (v - z))
      / ((p - x) * (v - z) - (q - z) * (u - x));
  };
  approach(near.at(half, half), [-151.5, 520.62], north);
  shopWalk(clay, borders, mass, [far.at(half, -half), [-151.5, 530.28]]);
  approach(far.at(0, 0), path(1217203290)[1], far.at(0, half));

  // The diagonal Granby ladder lands less than one flag away.
  // Share a single seam with its long side, easing the skew out
  // before the first tactile strip.
  const skew = landings.find(r => r.crossing === 1492977167 && r.at(0, 0)[0] > -167);
  const axis = skew.at, square = near.at;
  skew.at = (t, d) => axis(t - half, d);
  skew.length += half;
  near.at = (t, d) => {
    if (t >= half) return square(t, d);
    const a = axis(-d, half), b = square(half, d);
    return a.map((v, i) => v + (b[i] - v) * t / half);
  };
  approach(axis(0, -half), path(613609610)[2], axis(half, -half));
}

// The Court ladder and the avenue crossing meet at one survey node.
// Lay a single turning pad back to the visitor centre curb, then cut
// the short avenue sill against its long edge. Leave both zebras clear.
export function courtTurn(surfaces, mass, brickEnd, visitorBank, courtBank, sideBank) {
  const { landings, borders, brick, gutter, path, pave } = surfaces;
  const [west, east] = landings.filter(r => r.crossing === 1493526847);
  const avenue = landings.find(r => r.crossing === 1493526848);
  const along = west.at, half = west.width / 2;
  const back = visitorBank.stations.at(-1)(0);
  const [x, z] = along(0, 0), [u, v] = along(1, 0);
  const setback = (x - back[0]) * (u - x) + (z - back[1]) * (v - z);
  west.at = (t, d) => along(t - setback, d);
  west.length += setback;
  pave([brickEnd, west.at(0, 0)]);
  avenue.width = west.length;
  avenue.length -= half;
  avenue.files = 4;
  avenue.at = (t, d) => west.at(west.length / 2 - d, half + t);

  // The western path nearly fills the space beside the road. Continue
  // its flush stone edge to the last full bay inside the retained map.
  const spur = edgeFrame(...path(1324827050));
  const [walk] = pave([along(0, -half), spur.point(10.8)]);
  const edge = [west.at(west.length, -half), walk.at(walk.length, walk.half)];
  banks(mass, borders, edge, 0, [-1], false);
  // The channel runs beyond the flat gutter layer. Use the same
  // shallow stone pans as the visitor frontage for the full run.
  gutterPans(mass, edge, -1, 0, []);
  const [a, b] = sideBank.stations.map(station => station(0));
  const channel = edgeFrame(a, b);
  const inlet = [...channel.point(3.75, -0.47), Math.atan2(a[1] - b[1], b[0] - a[0])];
  gutterPans(mass, [a, channel.point(9)], 1, 0, [inlet]);
  surfaces.drains.push(inlet);

  // Lap the brick shoulders under the two different approach widths.
  const side = edgeFrame(...path(611925122).slice(-2));
  const [opposite] = pave([side.point(half), side.point(11.8)]);
  for (const [run, inner, outer] of [[walk, -3.4, 1.2], [opposite, -4.5, 2.6]]) {
    brick.shape([run.at(-0.6, inner), run.at(-0.6, outer), run.at(run.length, outer), run.at(run.length, inner)]);
  }

  // Round the opposite shoulder into the avenue. The gutter follows
  // the same curve as the asphalt cut, dropping at the crossing lip.
  const toe = east.at(east.length, -half - 0.26);
  curbReturn(surfaces, mass, toe, [142.69, 588.23], courtBank.stations[0](0));
  gutter(borders.at(-1));
}

export function northCorners(surfaces, mass) {
  const { path, pave, northCrossings, landings, borders, brick, grass, crossingBed, courtWalk, clay, gutter } = surfaces;
  const plates = [], framed = [];
  const crossings = new Set([...northCrossings, 611704396, 1493526846, 1493526847, 1493526848]);
  for (const ramp of landings) {
    const id = ramp.crossing;
    if (!crossings.has(id)) continue;
    const [x, z] = ramp.at(0, 0);
    // Two perpendicular sills meet at the deck. Extend the short one
    // across the concrete turn and butt the drive apron against it.
    if (id === 1216905209) {
      const { at } = ramp;
      ramp.at = (t, d) => at(t - 1.48, d);
      ramp.length += 1.48;
    }
    if (id === 1493526850 && ramp.at(ramp.length, 0)[1] > z) {
      const { at } = ramp;
      ramp.at = (t, d) => at(t + 1.6, d);
      ramp.length -= 1.6;
    }
    // At Court, end the north ramp on the actual through walk.
    // The mapped endpoint beyond it runs into the garage wall.
    if (id === 1493526846 && z < 561) {
      const { at } = ramp;
      ramp.at = (t, d) => at(t + 1.52, d);
      ramp.length -= 1.52;
    }
    // The two western ends share a corner. Carry the whole landing
    // behind the avenue gutter, including its warning plate.
    if (id === 611704395 && x < 30) {
      const { at } = ramp;
      ramp.at = (t, d) => at(t, d - 1.39);
    }
    // Set the two warnings on opposite sides of the turning pad.
    if (id === 1493526848) {
      warning(framed, ramp, 0.85, 0.5);
      continue;
    }
    if ((id === 611704396 && z > 620) || ramp.length < 1.4) continue;
    if (id === 1492978541 || id === 1492978543) warning(framed, ramp);
    else if (id === 1216905205) warning(framed, ramp, 1.41);
    else if (id === 1492977165) warning(plates, ramp, 1.1, z < 523 ? -0.62 : 0.62);
    else if (id === 1492977166 || (id === 613609609 && x > -167)) continue;
    else if (id === 1493526847) warning(framed, ramp, x < 140 ? 0.51 : 1.1);
    else if (id === 1216906647 || id === 1216905209 || id === 1493526850) warning(framed, ramp);
    else warning(plates, ramp);
  }

  theatreCrossing(mass, surfaces, framed);
  cumberlandEntrance(mass, surfaces, framed);

  // Set the plate bearings from the straight arms before skewing their heels.
  tazewellTurn(landings, 1492978541, 392769211);
  const gardenTurn = tazewellTurn(landings, 1492978543, 1492978538);

  const lip = (points, side) => banks(mass, borders, points, 0, [side]);
  const landing = (from, to, width) => {
    const { point, length } = edgeFrame(from, to);
    const ramp = { at: point, length, width };
    landings.push(ramp);
    return ramp;
  };

  // College Place, West Tazewell, and Bank Street. The crossings run in
  // opposite directions and meet medians of different widths. Split each
  // refuge at the centre so the granite sills face their respective gutters.
  for (const [id, start, end] of [
    [1492978530, 3.75, 9.49], [392769211, 2.59, 6.97], [1492978538, 2.56, 6.79], [611704396, 5.46, 11.83],
  ]) {
    const [, a, b] = path(id);
    const { point } = edgeFrame(a, b);
    const mid = point((start + end) / 2);
    for (const t of [start, end]) warning(plates, landing(mid, point(t), 3.2), 0.89);
  }
  // Stop short of the garage on the other side of the junction.
  const garage = edgeFrame(...path(1414921524));
  pave([garage.point(1.4), garage.point(6.5)]);
  // Run the two brick-edged sidewalks all the way to College Place.
  for (const id of [1334330471, 1324819961]) {
    const { point, length } = edgeFrame(...path(id));
    pave([point(1.65), point(length - (id === 1324819961 ? 1.6 : 1.4))]);
  }
  const [, along, turn] = path(408624567);
  // Cut the diagonal approach parallel to the back of the turning square.
  const end = gardenTurn.at(0, 0);
  const [, approach] = pave([edgeFrame(turn, along).point(12), turn, end]);
  const [x, z] = gardenTurn.at(1, 0);
  approach.endCut = Math.tan(approach.turn + Math.atan2(z - end[1], x - end[0]));
  brick.shape([[-321.22, 486], [-315.13, 486], [-314.88, 511], [-320.86, 511]]);
  brick.shape([[-297, 488], [-289.11, 488], [-289.17, 514.42], [-296.72, 514.42]]);
  brick.shape([[-295.06, 524.83], [-287.66, 525.28], [-287.54, 543], [-294.27, 543]]);
  lip([[-315.67, 487], [-315.37, 494.73], [-315.17, 506.14], [-314.95, 509]], -1);
  lip([[-297.22, 489], [-297.18, 510.09]], 1);
  lip([[-295.01, 526.7], [-294.71, 530.14], [-294.11, 543]], 1);
  grass.shape([[-306.07, 527.08], [-304.05, 527.04], [-303.38, 528.43],
    [-302.9, 538.24], [-303.56, 538.99], [-304.53, 538.97], [-305.35, 538.25]]);
  lip([[-304.83, 539.52], [-305.94, 538.55], [-306.68, 527.93], [-306.02, 526.52], [-303.72, 526.49],
    [-302.84, 527.89], [-302.29, 538.48], [-303.34, 539.52], [-304.83, 539.52]], -1);

  // The through path turns twice inside the Court Street median.
  // Keep the clear rectangle around each turn and drop the outer
  // granite back to the roadway on both sides of the island.
  const refuge = courtRefuge(landings, path(611704397));
  for (const ramp of refuge) warning(framed, ramp, 0.93);
  courtIsland({ crossingBed, borders, grass, gutter }, mass, refuge);

  const fork = cumberlandFork({ crossingBed, landings, borders }, mass, path(1216905209));
  warning(framed, fork, 1.26);
  // Use the same flush stone seats and slotted ends as Church Street.
  sillStones(mass, framed);
  plates.push(...framed);

  // Fill the setback between the two decks at the Cumberland bend.
  // A flush brick course follows the planted edge back to the walk.
  brick.shape([[261.92, 430.33], [264.72, 428.58], [265.14, 435.84],
    [260.01, 450.11], [258.79, 458.22], [254.58, 458.22], [254.5, 457.1],
    [249.24, 457.22], [248.93, 454.11], [248.85, 448.94], [252.3, 448.92], [252.64, 430.92]]);
  const bed = [[254.38, 433.24], [260.21, 432.92], [261.3, 434.09],
    [256.22, 447.55], [254.57, 447.55], [253.96, 446.88]];
  grass.shape(bed);
  banks(mass, borders, [...bed, bed[0]], 0, [1], false);

  cumberlandCourt(mass, borders, landings, clay, courtWalk);
  grass.shape([[273.76, 502.56], [279.97, 500.5], [280.83, 513.74],
    [282.31, 517.48], [285.41, 520.7], [292.48, 522.35],
    [284.77, 526.91], [276.16, 521.36], [273.4, 514.54]]);
  return plates;
}

// Continue the court walk across the entrance at the dropped end of
// the opposite curb. The approach turns inside the lawn before the
// ramp, leaving both warning strips square to the service aisle.
function cumberlandEntrance(mass, { courtEntry, landings, clay, borders, crossingBed }, plates) {
  const { approach, driveAxis: { point }, walk, half, start, white, yellow } = courtEntry;
  const centre = 14.1, width = 2.96;
  const near = half + 0.18, far = half + 0.32;
  const opening = (a, b) => {
    const length = edgeFrame(a(0), b(0)).length;
    const at = (t, d) => {
      const p = a(d), q = b(d);
      return p.map((v, i) => v + (q[i] - v) * t / length);
    };
    landings.push({ at, width, length });
  };
  const foot = d => approach.at(0, -d * approach.half / (width / 2));
  const turn = d => point(9.13 - d * 0.88, -7.93 + d * 0.49);
  const elbow = d => point(centre - d, -6.24 + d * 0.67);
  const lower = d => point(centre - d, -near);
  const upper = d => point(centre + d, far);
  const head = d => walk.point(3.04 + d, -1.2);
  opening(foot, turn);
  opening(turn, elbow);
  opening(elbow, lower);
  opening(lower, d => upper(-d));
  opening(head, upper);
  clay.shape([upper(-1.65), upper(1.65), head(1.65), head(-1.65)]);

  // The crossing occupies the former parking arrows. Move both lane
  // directions and the exit bar into the straight throat before it.
  const stop = centre - width / 2 - 0.87;
  yellow.ribbon([point(7.43), point(stop)], 0.12, false);
  white.ribbon([point(7.53, 0.24), point(7.53, half - 0.36)], 0.19, false);
  for (const side of [-1, 1]) {
    const lane = (x, d) => point(9.68 + side * x, -side * (half / 2 + d));
    white.ribbon([lane(-1.17, 0), lane(0.56, 0)], 0.16, false);
    white.shape([lane(0.32, -0.49), lane(1.33, 0), lane(0.32, 0.49), lane(0.54, 0)]);
  }

  const [x, z] = point(0), [u, v] = point(1);
  for (const d of [-near - 0.92, far + 0.92]) {
    plates.push([...point(centre, d), Math.atan2(z - v, u - x)]);
  }

  // Return the inner granite bank around the brick shoulder. The
  // opposite return is already part of the Market Street crossing.
  const toe = point(7.37, -near), tip = point(4.89, -near);
  const lip = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return start.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * tip[k] + t * t * toe[k]);
  });
  lip.push(point(centre - width / 2 - 0.23, -near));
  banks(mass, borders, lip, 0, [-1]);
  const { stations } = borders.at(-1);
  for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], -1, []);
  clay.shape([...lip, lower(width / 2), lower(-width / 2), elbow(-width / 2),
    turn(-width / 2), foot(-width / 2), foot(width / 2), [277.42, 429.96]]);
  // Cut the asphalt back to the same curve as the curb and the pans.
  crossingBed.shape([...lip.slice(0, -1), point(7.37, -2.4), point(3.76, -2.4), point(4.69, -5.58)]);
}

// Fit one short link between each pair of Cumberland tree wells.
// Each starts on a complete sidewalk flag and widens to a dropped
// stone sill on the skew parking aisle. Keep the through walk intact.
function cumberlandCourt(mass, borders, landings, clay, walk) {
  const start = [278.16, 466.03], bend = [279.83, 490.99], end = [281.18, 512.17];
  const pitch = walk.length / Math.round(walk.length / 2.1);
  const sill = 2.76, border = 0.22;
  const opening = (index, a, b) => {
    const bank = edgeFrame(a, b);
    const station = (index + 0.5) * pitch;
    const head = d => walk.at(station - d, walk.half);
    const [x, z] = head(0);
    const centre = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / bank.length;
    const reach = edgeFrame([x, z], bank.point(centre)).length;
    const lip = d => bank.point(centre - d);
    const at = (t, d) => {
      const from = head(d), to = lip(d * sill / pitch);
      return from.map((v, i) => v + (to[i] - v) * t / reach);
    };
    landings.push({ at, length: reach, width: pitch });
    const inner = pitch / 2 + border, outer = sill / 2 + border;
    clay.shape([head(inner), lip(outer), lip(-outer), head(-inner)]);
    const gap = [lip(sill / 2), lip(-sill / 2)];
    gutterPans(mass, gap, -1, 0, []);
    return gap;
  };
  const [a, b] = opening(3, start, bend);
  const [c, d] = opening(10, start, bend);
  const [e, f] = opening(17, bend, end);

  // Keep the channel continuous under the three sills and carry its
  // mitres around the return, stopping before the diagonal crossing.
  for (const line of [[start, a], [b, c], [d, bend, e], [f, end, [281.91, 514.94],
    [283.22, 517.41], [285.41, 519.68], [287.83, 520.78], [290.95, 521.37], [294.2, 521.31]]]) {
    banks(mass, borders, line, 0, [-1]);
    const { stations } = borders.at(-1);
    for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], -1, []);
  }
}
