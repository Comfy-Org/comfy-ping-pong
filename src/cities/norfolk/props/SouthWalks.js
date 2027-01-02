import { crossingFrame, nearestOnPath } from '../../shared/StreetFrame.js';
import { FRONTAGE } from '../materials.js';
import { boulevardRamps, boulevardRefuge, salterWalk, slipDrive, slipIsland, splitDrive, westBoulevard } from './VirginiaBeachWalk.js';
import { rowDoors } from '../landmarks/YoungTerrace.js';
import { boulevardFrontage } from './BoulevardFrontage.js';
import { addisonWalk, bank as gutterBank, hallLane, moseleyLane, nicholsonWalk, saintPaulReturn, saintPaulWalk, smithLane, terraceLane } from './NicholsonWalk.js';
import { salterPans, turfWell } from './SalterCorners.js';
import { southCourts } from './SouthCourts.js';
import { sillStones } from './EastCorners.js';
import { boulevardCutThrough, moseleyWalk, shopApron, southCorners } from './SouthCorners.js';
import { banks, panels } from './WalkRuns.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { rowPlan, southRows } from '../landmarks/SouthEdge.js';
import {
  gardenWalls, longRows, monticelloRows, nicholsonPlan, nicholsonRows, saintPaulRows, salterPorches, salterRows, whitakerRows,
} from '../landmarks/NicholsonRows.js';
import { setback, stairDirection } from '../landmarks/SouthStairs.js';
import { boulevardRows } from '../landmarks/SouthRows.js';

// On Nicholson intersect both edges with the back of the sidewalk.
function courtEdge(at, offset, turn, street) {
  if (!street) return at(turn, offset);
  const [x, z] = at(0, offset), [a, b] = at(1, offset);
  const dx = a - x, dz = b - z;
  for (let j = 1; j < street.length; j++) {
    const run = edgeFrame(street[j - 1], street[j]);
    const [u, v] = run.point(0, -1.2), [c, d] = run.point(run.length, -1.2);
    const cross = (c - u) * dz - (d - v) * dx;
    if (Math.abs(cross) < 1e-6) continue;
    const t = ((x - u) * dz - (z - v) * dx) / cross;
    if (t < 0 || t > 1) continue;
    const hit = run.point(t * run.length, -1.2);
    if ((hit[0] - x) * dx + (hit[1] - z) * dz >= turn) return hit;
  }
  // If the street trace changes, stop at the crosswalk in the court.
  return at(turn, offset);
}

// West of Whitaker both side walks continue to Nicholson. East of
// the lane one approach per row runs straight out from the stairs.
// This keeps the outermost return inside the survey at the bend.
function longCourt(walks, mass, ring, id, street) {
  const { walls, direction } = nicholsonPlan(ring, id);
  const court = [], ends = [];
  const rank = longRows.get(id);
  const viaStair = rank === whitakerRows, nicholson = rank === nicholsonRows;
  const turn = setback + 3;
  for (const i of [1, 3]) {
    const { point, length } = edgeFrame(walls[i], walls[(i + 1) % 4]);
    const streetward = i === 1 ? 1 : -1;
    const end = i === 1 ? length : 0;
    const at = (t, offset) => point(end + streetward * t, 4.6 + offset);
    const join = offset => courtEdge(at, offset, turn, viaStair ? null : street);
    const back = -length - 3;
    const left = join(-0.675), right = join(0.675);
    walks.shape([at(back, -0.675), at(back, 0.675), right, left]);
    if (nicholson) {
      // Keep the long files square to the porch pads. Only the
      // section past the stair walk fans out to the street line.
      const approach = (t, d) => at(t, -streetward * d);
      const lips = streetward > 0 ? [right, left] : [left, right];
      approachFlags(mass, approach, turn + 0.675, ...lips);
    }
    court.push(at(back, 0));
    ends.push(at(turn, 0));
    // Match the split entrances and scored porch pads in courtTrim.
    const pairs = rowDoors(length), split = length / pairs.length * 0.18;
    doorBranches(walks, point, pairs, split);
  }
  const porch = edgeFrame(walls[0], walls[1]);
  const entry = [porch.point(porch.length / 2), porch.point(porch.length / 2, 3)];
  walks.ribbon(entry, 1.64, false);
  if (nicholson) courtFlags(mass, ...entry, 1.64, 0.16, 0.77);
  // Return the path around the foot of the cast stair and out to
  // both side walks, keeping the lawn open between it and the street.
  const stair = edgeFrame(walls[2], walls[3]);
  const foot = direction > 0 ? 0.82 : stair.length - 0.82;
  // Close both outside corners where the Whitaker side walks end.
  // On Nicholson the same transverse flags span both through paths.
  if (viaStair) {
    const across = edgeFrame(...ends);
    walks.ribbon([across.point(-0.675), across.point(across.length + 0.675)], 1.35, false);
  } else walks.ribbon(ends, 1.35, false);
  const at = (t, d) => stair.point(foot + d, t);
  if (street) {
    courtFlags(mass, ...ends, 1.35, -0.675, -0.675);
    courtFlags(mass, at(viaStair ? 1.32 : 1.36, 0), at(turn, 0), 1.35, 0, 0.675);
  }
  if (viaStair) {
    const join = d => courtEdge(at, d, turn, street);
    const left = join(-0.675), right = join(0.675);
    walks.shape([at(1.32, -0.675), at(1.32, 0.675), right, left]);
    approachFlags(mass, at, turn + 0.675, left, right);
  } else walks.ribbon([at(1.32, 0), at(turn, 0)], 1.35, false);
  return { court, ends, porch };
}

// Splay the joints from a square court flag to the skew edge of
// the sidewalk. The offsets here run from left to right.
function approachFlags(mass, at, start, left, right) {
  const l = edgeFrame(at(start, -0.675), left).length;
  const r = edgeFrame(at(start, 0.675), right).length;
  const span = (l + r) / 2;
  const skew = (l - r) / 1.35;
  const point = (t, d) => at(start + t + skew * d * t / span, -d);
  scoredFlags(mass, point, 1.35, 0, span);
}

// Use the same plain concrete and shallow joints as the paired door
// pads in LincolnRows. End each run on the edge of its cross path.
function courtFlags(mass, a, b, width, start, end) {
  const { point, length } = edgeFrame(a, b);
  scoredFlags(mass, point, width, start, length - start - end);
}

function scoredFlags(mass, point, width, start, span) {
  const count = Math.max(1, Math.round(span / 1.62));
  for (let i = 0; i < count; i++) {
    const l = start + span * i / count, r = start + span * (i + 1) / count;
    const rim = d => {
      const w = width / 2 - d;
      return [point(l + d, w), point(r - d, w), point(r - d, -w), point(l + d, -w)];
    };
    mass.loft(rim(0.005), rim(0.017), 0, 0.014, FRONTAGE.precast, { cap: true });
  }
}

// The Nicholson and Saint Paul courts each share one walk behind
// the gable porches. Mitre the links as the rows turn and stop the
// last pour at the inside edge of the street flags.
function porchWalk(mass, courts, branches, street) {
  const runs = [];
  panels(runs, [...courts, street.at(-1)], 1.54);
  const [bend, landing] = street.slice(-2);
  const lane = Math.atan2(bend[1] - landing[1], landing[0] - bend[0]);
  for (const [i, { length, at, turn }] of runs.entries()) {
    const first = i === 0, last = i === runs.length - 1;
    const previous = first ? turn : runs[i - 1].turn;
    const { target, join } = branches.get(courts[i]);
    const overhang = join ? 0.77 : 0.675;
    const start = first ? -overhang : 0;
    const a = Math.tan((turn - previous) / 2);
    const end = last ? length - 1.2 / Math.sin(turn - lane) : length;
    const b = last ? -1 / Math.tan(turn - lane) : Math.tan((turn - runs[i + 1].turn) / 2);
    // At Saint Paul the whole last flag lies between two skew cuts.
    const pitch = Math.min(1.5, end - start);
    const point = (t, d) => {
      const cut = a * Math.max(0, 1 - (t - start) / pitch) + b * Math.max(0, 1 - (end - t) / pitch);
      return at(t + d * cut, d);
    };
    scoredFlags(mass, point, 1.54, start, end - start);

    // Split the first slab at the mitre so each half meets its own
    // edge of the porch walk. Resume square joints past the tee.
    const porch = courts[i], side = edgeFrame(porch, target);
    const heading = Math.atan2(porch[1] - target[1], target[0] - porch[0]);
    const joint = 0.77 + 1.5;
    const span = join ? 3 : 1.5;
    const split = 0.77 * (Math.cos(heading - turn) - a * Math.sin(heading - turn));
    // At the last garden the street cuts the outside corner off
    // the tee. Project that corner onto the branch's width.
    const corner = 0.77 * Math.cos(heading - turn) - (end + 0.77 * b) * Math.sin(heading - turn);
    const outer = last && join ? Math.max(-0.675, corner) : -0.675;
    for (const [l, r, angle] of [[outer, split, heading - turn], [split, 0.675, heading - previous]]) {
      const tee = (t, offset) => {
        const d = (l + r) / 2 + offset;
        const cut = (0.77 - d * Math.cos(angle)) / Math.sin(angle);
        if (!join) return side.point(cut + t * (joint - cut) / span, d);
        // The Saint Paul paths turn again at the gable. Fan two
        // pours from the mitre to a square joint along the wall.
        const lip = side.point(cut, d), square = join((d - outer) / (0.675 - outer));
        return lip.map((v, k) => v + (square[k] - v) * t / span);
      };
      scoredFlags(mass, tee, r - l, 0, span);
    }
    if (!join) scoredFlags(mass, side.point, 1.35, joint, side.length - joint - 0.675);
  }
}

// The short rows have an outside stair at both ends. Meet the foot
// of one flight on each side, then split the wider paired door pads
// on their centreline. Stop the flags at the edge of the garden walk.
function boulevardApproaches(walks, mass, point, length, id) {
  const at = x => (t, d) => point(x - d, t);
  const toe = setback - 0.68;
  const x = stairDirection(id) < 0 ? toe : length - toe;
  const edge = 4.3 - 1.45 / 2;
  walks.ribbon([point(x, -0.06), point(x, 4.3)], 1.34, false);
  scoredFlags(mass, at(x), 1.34, -0.06, edge + 0.06);
  for (const door of rowDoors(length)) {
    for (const sign of [-1, 1]) scoredFlags(mass, at(door + sign * 0.76), 1.52, 0.44, 1.1);
    scoredFlags(mass, at(door), 1.4, 1.54, edge - 1.54);
  }
}

// The four short rows share a transverse walk behind their gables.
// Carry the last bay straight across the mapped cut-through, stopping
// at the west edge of the first Saint Paul garden path.
function boulevardGardens(walks, mass, ends, buildings, through) {
  const cross = boulevardRows.flatMap(id => ends.get(id));
  const first = edgeFrame(cross[0], cross[1]);
  cross[0] = first.point(-0.77);
  const last = cross.at(-1), approach = edgeFrame(cross.at(-2), last);
  const { ring } = buildings.find(b => b.id === saintPaulRows[0]);
  const garden = edgeFrame(ring[1], ring[2]);
  const edge = [garden.point(0, 4.6 + 0.675), garden.point(garden.length, 4.6 + 0.675)];
  const join = crossingFrame([last, approach.point(2 * approach.length)], edge)(0);
  walks.ribbon([...cross, join], 1.54, false);
  for (let i = 1; i < cross.length; i++) courtFlags(mass, cross[i - 1], cross[i], 1.54, 0, 0);
  const { point } = edgeFrame(last, join);
  courtFlags(mass, last, courtEdge(point, 0, 0, through), 1.54, 0, 0);
  courtFlags(mass, courtEdge(point, 0, 0, through.slice().reverse()), join, 1.54, 0, 0);
  return cross;
}

// In the Salter gardens the original end walks serve the ramps and
// the two lane crossings. Keep those stations, widening the lawn to
// the same depth as the individual door pads between the corners.
function salterSide(walks, mass, { point, length }, run, id, side) {
  const pairs = rowDoors(length), split = length / pairs.length * 0.18;
  const a = point(0, 4.6), b = point(length, 4.6);
  // The boulevard and the front walk converge at the eastern end.
  // Stop the scored flags before they meet the promenade's brick edge.
  const boulevard = id === 407246944 && side === 1;
  // The poured lane crossing already supplies the surface at this tee.
  const lane = id === 407247186 && side === 3;
  walks.ribbon([run[0], a, b, run[1]], 1.35);
  if (!lane) courtFlags(mass, a, b, 1.35, 0, boulevard ? 8 : 0);
  doorBranches(walks, point, pairs, split);
}

function doorBranches(walks, point, pairs, split) {
  for (const x of pairs) for (const t of [x - split, x + split]) {
    walks.ribbon([point(t), point(t, 4.6)], 1.35, false);
    walks.ribbon([point(t), point(t, 1.52)], 2.24, false);
  }
}

// Retain the original tees on the skew walk from Nicholson. Bring
// each side path out to the centre of the separate porch branches,
// stopping at the outside edge of the last one near the survey rim.
function saintPaulCourt(walks, mass, walls, ring, boulevard, branches, row) {
  const ends = [];
  // Measure back from the gable beside the existing shade trees.
  // The last row faces the narrow street verge.
  const seat = [9.8, 8.1, 11.35][row];
  for (const i of [1, 3]) {
    const mapped = edgeFrame(ring[i], ring[(i + 1) % 4]);
    const tee = mapped.point(i === 1 ? -3 : mapped.length + 3, 4.3);
    ends.push(tee);
    const { point, length } = edgeFrame(walls[i], walls[(i + 1) % 4]);
    const pairs = rowDoors(length), split = length / pairs.length * 0.18;
    const inset = pairs[0] - split - 0.675;
    const start = point(i === 1 ? 0 : length, 4.6);
    // Only the western path of the first row reaches the boulevard.
    // Cut both corners of its last flag against the mapped walk.
    const through = boulevard && i === 1;
    const lip = d => courtEdge((t, u) => point(t, 4.6 + u), d, length - inset, boulevard);
    const end = through ? lip(0) : point(i === 1 ? length - inset : inset, 4.6);
    walks.ribbon([tee, start, end], 1.35, false);
    const side = edgeFrame(start, end);
    const joint = 1.25;
    // The final side path runs almost parallel to Saint Paul. Keep
    // its porch edge fixed and taper the pours to the brick margin.
    const flags = i === 3 && row === saintPaulRows.length - 1 ? (t, d) => {
      const width = nearestOnPath(saintPaulReturn, ...side.point(t, 0.675)).distance - 1.2;
      return side.point(t, 0.675 - (0.675 - d) * width / 1.35);
    } : side.point;
    branches.set(tee, { target: start, join: fraction => flags(joint, fraction * 1.35 - 0.675) });
    if (i === 3 && seat) courtSeat(mass, end, start, side.length - seat);
    if (through) {
      approachFlags(mass, (t, d) => side.point(t, -d), joint, lip(0.675), lip(-0.675));
    } else scoredFlags(mass, flags, 1.35, joint, side.length - joint);
    doorBranches(walks, point, pairs, split);
  }
  const front = edgeFrame(walls[0], walls[1]);
  const porch = d => front.point(front.length / 2, d);
  walks.ribbon([porch(0), porch(3)], 1.64, false);
  courtFlags(mass, porch(0), porch(3), 1.64, 0.16, 0.77);
  return ends;
}

// Broad grass courts and shade along the pale concrete paths in
// the NRHA photograph. Follow the rim behind the staggered gables.
function saintPaulGardens({ walks, grass, borders, trees, shadows, clay }, mass, avenue) {
  const rim = x => [x, -Math.sqrt(619 ** 2 - x ** 2)];
  grass.shape([[122, -552], [177, -551], [214, -551], [223, -558], [221, -577],
    rim(215), rim(195), rim(175), rim(155), rim(135), [121.4, -604.79], [108.38, -601.46]]);
  const shade = [[120.4, -565], [115, -586], [144.1, -571.7], [140.1, -587.3],
    [169.6, -576.7], [165.4, -590.4], [198.9, -569.8], [197.6, -580.1]];
  for (const [i, at] of shade.entries()) {
    turfWell(mass, shadows, at, 0.93);
    trees.push({ at, id: 4072469490 + i, size: i % 3 ? 1.12 : 1.06, spreading: i % 3 !== 0, clearance: 4.1 });
  }

  // Turn the Salter curb at the change in bearing and continue
  // the two gutter courses to the last full flag inside the circle.
  const [a, b, c] = avenue.pts.slice(2, 5);
  const bank = edgeFrame(a, b), bend = edgeFrame(b, c);
  const start = bank.point(bank.length, -avenue.width / 2 - 0.01);
  const end = bend.point(14.2, -avenue.width / 2);
  banks(mass, borders, [start, end], 0, [-1]);
  const { stations } = borders.at(-1);
  salterPans(mass, walks, stations, -1);
  clay.shape([start, end, stations[1](1.52), stations[0](1.55)]);
}

// Along Smith the footways terminate at the outer edge of the final
// door pad. The street ends turn across the lawn to the recessed porch.
// Keep the flags continuous to the crossing and the Olney corner.
function smithCourt(walks, mass, walls, path, neighbour) {
  const link = (a, b, width, start = 0, end = 0) => {
    walks.ribbon([a, b], width, false);
    courtFlags(mass, a, b, width, start, end);
  };
  const front = edgeFrame(walls[0], walls[1]);
  const left = front.point(front.length + 4.6, 3), right = front.point(-4.6, 3);
  for (const i of [1, 3]) {
    const { point, length } = edgeFrame(walls[i], walls[(i + 1) % 4]);
    const pairs = rowDoors(length), split = length / pairs.length * 0.18;
    const trim = pairs[0] - split - 0.675;
    const end = point(i === 1 ? length - trim : trim, 4.6);
    link(i === 1 ? left : right, end, 1.35, 0.77);
    doorBranches(walks, point, pairs, split);
  }
  const porch = d => front.point(front.length / 2, d);
  // One skew flag at each tee joins the two different bearings.
  // The branch off the long wall stops at the edge of that flag.
  const tee = (a, b, c) => {
    const incoming = edgeFrame(b, a), outgoing = edgeFrame(b, c);
    const rim = d => {
      const h = 0.77 - d;
      return [incoming.point(h, -h), outgoing.point(h, h), outgoing.point(h, -h), incoming.point(h, h)];
    };
    mass.loft(rim(0.005), rim(0.017), 0, 0.014, FRONTAGE.precast, { cap: true });
  };
  const start = neighbour ?? path(1272271749)[0];
  const finish = neighbour ? [343.44, -477.68] : path(1304480170).at(-1);
  link(start, left, 1.54, neighbour ? 0 : 1.2, 0.77);
  tee(start, left, right);
  link(left, right, 1.54, 0.77, 0.77);
  tee(left, right, finish);
  link(right, finish, 1.54, 0.77, neighbour ? 1.2 : 1.65);
  link(porch(0), porch(3), 1.64, 0.16, 0.77);
  if (!neighbour) {
    const olney = courtEdge(porch, 0, 3, path(1272271750).slice().reverse());
    link(porch(3), olney, 1.64, 0.77);
  }
}

// The shade trees in the housing authority's Young Terrace photograph
// stand in grass outside the branch paths. Taper both lawns at the
// survey edge instead of ending them on the last full-width pour.
function smithGardens({ walks, grass, borders, trees, shadows }, mass, olney) {
  const rim = x => [x, -Math.sqrt(619 ** 2 - x ** 2)];
  grass.shape([[304, -470.32], [342.52, -472.4], [343.11, -482.26],
    rim(335.15), rim(324.9), rim(312), [303, -530]]);
  grass.shape([[360.9, -436.32], [369.17, -430.98], [398.8, -431.22],
    [395, -459], rim(388), rim(377), rim(365), [351.26, -490]]);
  const shade = [[315, -482], [310, -503], [338.35, -494.5, 0.72],
    [358.88, -460, 0.72], [355.44, -479, 0.72], [386.8, -452], [383, -472]];
  for (const [i, [x, z, radius = 0.94]] of shade.entries()) {
    const at = [x, z];
    turfWell(mass, shadows, at, radius);
    trees.push({ at, id: 4072471670 + i, size: 0.93, clearance: 3.45, spreading: true });
  }

  // Wrap the gutter around the service lane, keeping the granite
  // dropped across the entire crossing at the foot of the courts.
  const bank = (points, raised = true) => {
    banks(mass, borders, points, 0, [1], raised);
    salterPans(mass, walks, borders.at(-1).stations, 1);
  };
  bank([[346.55, -472.57], [346.83, -472.87], [346.94, -473.32],
    [346.96, -473.88], [346.577, -475.779], [340.947, -507.949]]);
  bank([[345.403, -511.55], [351.503, -476.64], [352.62, -470.66]]);
  // The mapped sidewalk grazes the road through the Olney bend.
  // Keep the channel flush until there is room for a raised return.
  const bend = [];
  banks(mass, bend, [...olney.pts.slice(0, 7), [380.95, -425.53]], olney.width, [1], false);
  const edge = bend[0].stations.map(at => at(0));
  bank([[352.62, -470.66], [354.565, -465.636], [356.105, -455.736], ...edge.slice(0, 7)], false);
  bank(edge.slice(6));
}

// Meet the short gable porches at the centre of the cross walk. The
// two western rows share one continuous path between the street walks.
function salterLinks(walks, mass, ends, buildings, path, diagonal) {
  const ring = id => rowPlan(buildings.find(b => b.id === id).ring);
  for (const id of salterPorches) {
    const [a, b] = ring(id);
    const porch = edgeFrame(a, b), mid = porch.length / 2;
    const start = porch.point(mid), end = porch.point(mid, 3);
    walks.ribbon([start, end], 1.64, false);
    courtFlags(mass, start, end, 1.64, 0.16, 0.77);
  }
  const [north, garden] = ends.get(407246944);
  const [court, south] = ends.get(407246980);
  const link = (a, b, trim = 0) => {
    walks.ribbon([a, b], 1.54, trim === 0);
    courtFlags(mass, a, b, 1.54, 0, trim);
  };
  link(north, garden);
  link(garden, court);
  link(court, south);
  // End the last two flags at the back of the street walks.
  const avenue = edgeFrame(...path(1304313778));
  link(north, path(1303748461).at(-1), 1.2);
  link(south, avenue.point(27), 1.2);

  // Return around the short row and meet the first diagonal walk
  // between its doors. Leave the projecting service curb inside.
  const [a, b, c, d] = ring(407246980);
  const side = edgeFrame(b, c);
  const left = side.point(side.length + 3, 4.3), right = edgeFrame(d, a).point(-3, 4.3);
  link(left, right);
  const { court: back, ends: front } = diagonal.get(monticelloRows[0]);
  const { point } = edgeFrame(back[0], front[0]);
  const [x, z] = point(0), [u, v] = point(1);
  const reach = (right[0] - x) * (u - x) + (right[1] - z) * (v - z);
  const target = point(reach);
  walks.ribbon([right, target], 1.35, false);
  courtFlags(mass, right, target, 1.35, 0, 0.675);
}

// The avenue loses a lane beside the western gables. Carry the
// concrete around the bend and across the taper, standing the curb
// up only after the shoulder clears the surveyed sidewalk.
function salterVerge({ path, road, pave, curb, borders, grass, walks, mass }) {
  const bend = path(1303748469), link = path(1303748462);
  const { length, point } = edgeFrame(...path(1304313778));
  const along = [point(0, 1.1), point(18.9, 1.1), point(25), point(length)];
  const turn = [link[1], ...bend.slice(1).reverse(), ...along];
  pave(turn);
  // Continue the turf between the two skew rows and out to the
  // avenue. The independent strips along the eaves leave a wedge.
  grass.shape([...turn, [-127, -477], [-111, -495], [-105, -531], [-155, -521], path(1303748461).at(-1)]);
  const slip = road(555927470);
  curb(555927470, [slip[1], slip[2], edgeFrame(slip[2], slip[3]).point(4.6)], -1);
  salterPans(mass, walks, borders.at(-1).stations, -1);
  const shoulder = [point(0, -0.21), point(19, -0.27), point(24, -1.93)];
  banks(mass, borders, shoulder, 0, [-1], false);
  salterPans(mass, walks, borders.at(-1).stations, -1);
  banks(mass, borders, [shoulder[2], point(length - 2, -2.04)], 0, [-1]);
  salterPans(mass, walks, borders.at(-1).stations, -1);
}

// A short slatted bench in the shade beside the walk. Keep both
// steel frames on the extra pad and the full path open in front.
function courtSeat(mass, from, to, station) {
  const { point } = edgeFrame(from, to);
  const at = (t, d) => point(station + t, d);
  const part = (l, r, a, b, base, top, tone) => {
    const ring = [at(l, b), at(r, b), at(r, a), at(l, a)];
    mass.block(ring, { base, top, tone, edges: false, soffit: base > 0 });
  };
  for (const u of [-1.35, 0]) part(u + 0.008, u + 1.342, 0.675, 2.08, 0, 0.014, FRONTAGE.precast);
  for (const u of [-0.79, 0.79]) {
    const iron = (a, b, base, top) => part(u - 0.046, u + 0.046, a, b, base, top, FRONTAGE.tires);
    iron(1.12, 1.75, 0.014, 0.067);
    iron(1.18, 1.25, 0.067, 0.395);
    iron(1.62, 1.69, 0.067, 0.92);
    iron(1.11, 1.62, 0.355, 0.395);
  }
  for (let i = 0; i < 5; i++) {
    const d = 1.1 + i * 0.103;
    part(-1.05, 1.05, d, d + 0.09, 0.395, 0.45, FRONTAGE.masonry[i % 2]);
  }
  for (const y of [0.6, 0.72, 0.84]) part(-1.05, 1.05, 1.56, 1.62, y, y + 0.102, FRONTAGE.masonry[1]);
}

// The public walk between Salter and Olney follows two bearings.
// Carry the paired files to the existing brick return at Olney.
// Between the walk and the road the turf narrows towards the ladder.
function avenueVerge({ downtown, borders, walks, grass, landings, path, mass, trees, shadows }, avenue, bend) {
  const first = downtown.length;
  panels(downtown, avenue, 2.4);
  for (const run of downtown.slice(first)) run.promenade = true;
  const { point, length } = edgeFrame(...avenue);
  const ramp = landings.find(l => l.crossing === 1304458827);
  const { at, length: depth, width } = ramp;
  // Extend the toe into the flush gutter so the clipped warning
  // surround fits even at the narrow end of the skew landing.
  const reach = depth + 0.15;
  const toe = d => at(reach, d);
  const shoulder = edgeFrame(...path(1304313778));
  const join = shoulder.point(shoulder.length - 2, -2.04);
  const end = edgeFrame(...bend).point(0, -1.51);
  // Follow the change in carriageway bearing at the slip lane.
  // Drop the granite on both sides of the full crossing width.
  const west = [join, point(0, -2.04), point(61.33, -2.43), toe(-width / 2)];
  const east = [toe(width / 2), end];
  grass.shape([...west, point(length - width / 2), avenue[0], shoulder.point(shoulder.length - 2)]);
  walks.shape([...east, avenue[2], point(length + width / 2)]);
  for (const line of [west, east]) {
    banks(mass, borders, line, 0, [1]);
    salterPans(mass, walks, borders.at(-1).stations, 1);
  }

  // The mapped ladder runs to the middle of the walk. Trim the
  // landing to the brick edge and centre the plate between the cuts.
  ramp.length = reach - 1.2;
  ramp.at = (t, d) => {
    const head = point(length + d, -1.2), foot = toe(d);
    return head.map((v, k) => v + (foot[k] - v) * t / ramp.length);
  };
  const [x, z] = ramp.at(ramp.length / 2, 0), [u, v] = ramp.at(ramp.length / 2, 1);

  // The street trees stand just behind the double file. Keep the
  // mulch clear of the paths to the gables, including the last bend.
  for (const { at } of trees) {
    if (at[0] < avenue[0][0] || at[0] > avenue[2][0] + 2) continue;
    const { distance } = nearestOnPath(avenue, ...at);
    if (distance > 2.3 && distance < 3.6) turfWell(mass, shadows, at, 0.86);
  }
  return [x, z, Math.atan2(z - v, u - x)];
}

// Project each porch onto the sidewalk on its side of the bend. The
// two short offsets land between the existing trees along the avenue.
function avenueLinks(courts, surfaces) {
  const { walks, grass, path, lane, mass } = surfaces;
  const avenue = path(1304456978), bend = path(1272229022);
  const street = [edgeFrame(avenue[0], avenue[1]), edgeFrame(bend[0], bend[1])];
  // Carry the lawn from the two sidewalk bearings to the bend of
  // the service lane. The outer concrete strips sit on top of it.
  grass.shape([[-137, -469], [-76, -511], ...lane.pts.slice(8, 12),
    [-10, -429], street[1].point(26), ...avenue.slice().reverse()]);

  // The four gables fan out. Keep the cross walk square to each
  // row and splay only the connecting flags between those ends.
  const pour = (from, to, width) => {
    const { length } = edgeFrame(from(0), to(0));
    const at = (t, d) => {
      const a = from(d), b = to(d);
      return a.map((v, k) => v + (b[k] - v) * t / length);
    };
    scoredFlags(mass, at, width, 0, length);
  };
  const rear = [];
  let previous;
  const offsets = [0, 2.1, 0, 2.8];
  for (const [i, id] of monticelloRows.entries()) {
    const { porch, ends, court } = courts.get(id);
    // The first three rows have a shared lawn on the right. Stations
    // are measured back from the stairs, beside the existing trees.
    if (i < 3) courtSeat(mass, ends[1], court[1], [33.8, 26.6, 12.45][i]);
    const start = porch.point(porch.length / 2, 3);
    const walk = i === 3 ? street[1] : street[0];
    const [a, b] = walk.point(0), [u, v] = walk.point(1);
    const along = (start[0] - a) * (u - a) + (start[1] - b) * (v - b);
    const station = along + offsets[i];
    walks.ribbon([start, walk.point(station, 0.93)], 1.54, false);
    const cross = edgeFrame(...court), mid = cross.length / 2;
    courtFlags(mass, ...court, 1.54, -0.675, -0.675);
    pour(d => porch.point(porch.length / 2 - d, 0.16), d => cross.point(mid + d, 0.77), 1.64);
    pour(d => cross.point(mid + d, -0.77), d => walk.point(station + d, 1.2), 1.54);
    if (previous) pour(previous, d => cross.point(-0.675, d), 1.54);
    previous = d => cross.point(cross.length + 0.675, d);
    if (rear.length) walks.ribbon([rear.at(-1), ends[0]], 1.35, false);
    rear.push(...ends);
  }

  return { rear, plate: avenueVerge(surfaces, avenue, bend) };
}

// Keep the courts green up to the brickwork. At the far edge of the
// extract stop the lawn and the footpath together, inside the map.
function courts(buildings, grass, walks, mass, nicholson, eastWalk, path) {
  const ends = new Map(), diagonal = new Map(), opposite = {};
  const salterEnds = { branches: [] }, porchBranches = new Map();
  let whitaker, eastGarden, smithWest;
  for (const b of buildings) {
    if (!southRows.has(b.id)) continue;
    const garden = gardenWalls(b.id, b.ring);
    if (garden) {
      const row = saintPaulRows.indexOf(b.id);
      if (row >= 0) {
        const boulevard = row === 0 ? path(1304464028).slice(1, 3) : null;
        ends.set(b.id, saintPaulCourt(walks, mass, garden, b.ring, boulevard, porchBranches, row));
      } else if (b.id === 407247167) smithWest = garden;
      else smithCourt(walks, mass, garden, path);
      continue;
    }
    const ring = rowPlan(b.ring);
    const entry = [];
    const rank = longRows.get(b.id);
    for (const i of [1, 3]) {
      const { point, length } = edgeFrame(ring[i], ring[(i + 1) % 4]);
      let a = -4.5, z = length + 4.5;
      const inside = t => [0, 8].every(d => Math.hypot(...point(t, d)) < 619);
      while (a < z && !inside(a)) a += 0.5;
      while (z > a && !inside(z)) z -= 0.5;
      if (z - a < 2) continue;
      grass.shape([point(a), point(z), point(z, 8), point(a, 8)]);
      if (rank) continue;
      // At the survey rim the narrower walk can reach one more door
      // than the full lawn. Check its outer edge independently.
      // Turn the walk a half metre sooner inside the tight lane bend.
      let start = b.id === 407247203 && i === 3 ? -2.45 : -3;
      let end = length + 3;
      while (start < end && Math.hypot(...point(start, 5.1)) > 619) start += 0.5;
      while (end > start && Math.hypot(...point(end, 5.1)) > 619) end -= 0.5;
      const front = i === 1 ? start : end;
      if (front < 0 || front > length) entry.push(point(front, 4.3));
      if (end - start < 4) continue;
      const run = [point(start, 4.3), point(end, 4.3)];
      if (salterRows.has(b.id)) salterSide(walks, mass, { point, length }, run, b.id, i);
      else walks.ribbon(run, 1.45, false);
      // The walks opposite the stair courts wrap the short ends.
      if (b.id === 407247203) {
        if (i === 1) opposite.turn = run[1];
        else opposite.bend = run;
      }
      if (b.id === 407247186 && i === 3) opposite.row = run;
      if (b.id === 407247199 && i === 1) eastGarden = run[0];
      // The two garden walks end opposite each other west of Salter.
      if (i === 3 && b.id === 407246944) salterEnds.west = { end: run[0], corner: point(0), lawn: point(a, 8) };
      if (i === 3 && b.id === 407247434) salterEnds.east = { end: run[1], corner: point(length), lawn: point(z, 8) };
      // Keep the bearing of each garden walk. The last pour ends
      // on the skew face of the boulevard flags in salterWalk.
      if (boulevardRows.includes(b.id)) {
        const branch = i === 1 ? run : run.slice().reverse();
        salterEnds.branches.push(branch);
        courtFlags(mass, ...branch, 1.45, 0.77, 0);
        boulevardApproaches(walks, mass, point, length, b.id);
      }
      if (salterRows.has(b.id)) continue;
      for (const t of rowDoors(length)) {
        if (t <= start + 1 || t >= end - 1) continue;
        walks.ribbon([point(t, 0.03), point(t, 4.3)], 1.4, false);
        walks.shape([point(t - 1.52), point(t + 1.52), point(t + 1.52, 1.54), point(t - 1.52, 1.54)]);
      }
    }
    if (rank) {
      const street = rank === whitakerRows ? eastWalk : nicholson;
      const layout = longCourt(walks, mass, ring, b.id, rank === monticelloRows ? null : street);
      if (rank !== nicholsonRows) {
        const { court, ends: stairs } = layout;
        if (b.id === whitakerRows[0]) whitaker = [court[0], stairs[0]];
        for (const side of [0, 1]) courtFlags(mass, court[side], stairs[side], 1.35, 0.77, 0.675);
        if (rank === whitakerRows) courtFlags(mass, ...court, 1.54, 0, 0);
        else courtFlags(mass, ...stairs, 1.35, 0, 0);
      } else {
        const row = rank.indexOf(b.id);
        layout.court.forEach((p, i) => porchBranches.set(p, { target: layout.ends[i] }));
        // Recess one bench in each shared lawn beside an existing
        // shade tree. Measure from the stair end toward the porches.
        const station = [15.6, 23.1, 36.7][row];
        if (station) courtSeat(mass, layout.ends[1], layout.court[1], station);
      }
      if (rank === monticelloRows) diagonal.set(b.id, layout);
      ends.set(b.id, layout.court);
    } else if (entry.length === 2) ends.set(b.id, entry);
  }

  // Connect each pair of side walks on the open side of the courts.
  // At the central access lane, turn out to the crossing on Whitaker.
  function link(ids, landing) {
    const pts = ids.flatMap(id => ends.get(id) ?? []);
    const path = landing ? [...pts, landing] : pts;
    if (path.length > 1) walks.ribbon(path, 1.54);
    return pts;
  }
  link(monticelloRows);
  link([407247203]);
  link([407247186]);
  const porches = link(nicholsonRows, [121.43, -470.92]);
  porchWalk(mass, porches, porchBranches, nicholson);
  const boulevard = boulevardGardens(walks, mass, ends, buildings, path(1304464032));
  const south = link(saintPaulRows, saintPaulReturn.at(-1));
  porchWalk(mass, south, porchBranches, saintPaulReturn);
  const crossWalk = link(whitakerRows);
  smithCourt(walks, mass, smithWest, path, crossWalk.at(-1));
  const gardens = { boulevard, west: south, east: eastGarden, hall: crossWalk.slice(3, 5) };
  grass.shape([[-9, -434], [9, -376], [123, -394], [118, -457], [69, -452], [14, -441]]);
  grass.shape([[1, -453], [-1, -522], [105, -536], [121, -469]]);
  grass.shape([[131, -469], [121, -537], [287, -539], [340, -480], [338, -473],
    [306, -470], [227, -466], [167, -467]]);
  grass.shape([[2, -572], ...path(1304464032), [12, -537]]);
  salterLinks(walks, mass, ends, buildings, path, diagonal);
  return { salterEnds, whitaker, diagonal, opposite, gardens };
}

// All three ladders used to restart at each surveyed road centre.
// Set the sills first so the paint clears both corners and the refuge.
// The shop and lot landings also locate the returns in westBoulevard.
function llewellyn(mass, roads, path, surfaces) {
  const { borders, crossingBed, landings, bars, walks, grass, clay, downtown, trunk, shadows } = surfaces;
  const plates = [];
  const ramp = (head, lip, crossing) => {
    const { point, length } = edgeFrame(head, lip);
    landings.push({ at: point, length, width: 3.2, crossing });
    walks.ribbon([head, lip], 3.2, false);
    if (!crossing) {
      const d = Math.min(0.91, length / 2);
      plates.push([...point(length - d), Math.atan2(lip[0] - head[0], lip[1] - head[1])]);
    }
  };
  const ladder = (a, b) => {
    const { point, length } = edgeFrame(a, b);
    crossingBed.ribbon([a, b], 3.2, false);
    bars.stripes([point(0.24), point(length - 0.24)], 3.2);
  };
  const [, start, end] = path(1304305175);
  const { point: at } = edgeFrame(start, end);
  const [shop, bend] = path(1304305179), lane = path(1304305177);
  const { point: east } = edgeFrame(shop, bend);
  const { point: west } = edgeFrame(lane[0], lane[1]);
  const { point: lot } = edgeFrame(lane.at(-1), lane.at(-2));
  ramp(shop, east(4.71), 1304305179);
  ramp(lane.at(-1), lot(9.54), 1304305177);
  ramp(east(15.97), east(13.5));
  ramp(west(1.72), west(4.1));
  ramp(at(-6.62), at(-3.46));
  ramp(at(19.08), at(16.5));
  ramp(at(7), at(5.88));
  ramp(at(7), at(8.12));
  ladder(east(4.71), east(13.5));
  ladder(west(4.1), lot(9.54));
  ladder(at(-3.46), at(5.88));
  ladder(at(8.12), at(16.5));

  // Keep a full-width, level turning space between the two ramps.
  // A short curved granite nose closes each fan towards the junction.
  function fan(a, tip, b, back) {
    const arc = Array.from({ length: 6 }, (_, i) => {
      const t = i / 5;
      return a.map((v, k) => v * (1 - t) ** 2 + 2 * tip[k] * t * (1 - t) + b[k] * t * t);
    });
    const { stations } = gutterBank(surfaces, mass, arc);
    crossingBed.shape([...arc, ...stations.map(s => s(-1.26)).reverse()]);
    clay.shape([...arc, ...back]);
  }
  fan(east(13.5, -2.27), [-516.3, -295.48], at(-3.46, -2.17),
    [at(-3.46, 1.82), [-521.8, -288.93], [-517.64, -285.18], east(13.5, 1.82)]);
  fan(at(16.5, -1.82), [-528.61, -310.48], west(4.1, -1.82),
    [west(4.1, 1.82), [-534.49, -312.88], [-534.75, -309.42], at(16.5, 1.82)]);

  // Trace the fork back to the survey limit. Taper the inbound asphalt
  // at the change of width and terminate both gutters inside the map.
  const fork = roads.get(1107313689), island = roads.get(690905428);
  const { point: f } = edgeFrame(fork.pts[0], start), kerb = fork.width / 2;
  const { point: outer } = edgeFrame(end, island.pts[2]), half = island.width / 2;
  const nose = [at(5.88, -1.85), at(6.41, -2.45), at(7.6, -2.45), at(8.12, -1.85)];
  const turn = edgeFrame(start, fork.pts[2]);
  const verge = [f(-0.9, kerb), f(17, kerb), at(5.88, 1.87)];
  const opposite = [at(8.12, 1.87), outer(4.2, half), outer(19.72, half)];
  const bank = [at(-3.46, 1.82), f(22, -kerb), f(0, -kerb), f(-12.45, -3.75)];
  crossingBed.shape([...bank, f(-3.55, 3.75), ...verge, nose[0],
    turn.point(turn.length, kerb), turn.point(turn.length, -kerb), at(-3.46, -2.17)]);
  const remote = [outer(9.4, -half), outer(2.7, -half), at(16.5, 1.82)];
  crossingBed.shape([...remote, at(16.5, -1.82), island.pts[0],
    nose.at(-1), ...opposite]);
  grass.shape([...verge, ...opposite]);
  gutterBank(surfaces, mass, verge);
  gutterBank(surfaces, mass, opposite);
  gutterBank(surfaces, mass, remote, 0, false);
  gutterBank(surfaces, mass, bank, 0, false);
  // Continue the paving across the whole refuge behind its tactile strips.
  clay.shape([at(5.88, 1.87), at(8.12, 1.87), at(8.12, -1.6), at(5.88, -1.6)]);
  const cap = [at(5.88, -1.6), ...nose, at(8.12, -1.6)];
  mass.block(cap.reverse(), { top: 0.055, tone: FRONTAGE.cornice, roof: FRONTAGE.precast, edges: false });
  banks(mass, borders, nose, 0, [1]);
  banks(mass, borders, [at(6.26, 1.67), at(8.02, 1.67)], 0, [1]);

  // Sweep the inner walk behind the mapped trunk and continue
  // the paired concrete flags past the shop lawn.
  const flags = (line, width) => {
    const first = downtown.length;
    panels(downtown, line, width);
    for (const run of downtown.slice(first)) run.promenade = true;
    clay.ribbon(line, width + 0.68, false);
  };
  const corner = [-517.23, -288.33];
  const walk = [[-553.92, -274.64], f(0, -7.29), f(18.22, -7.29), [-520.48, -286.42], corner];
  clay.shape([...bank, ...walk, at(-6.62, -1.6)]);
  flags(walk, 2.34);
  grass.shape([...walk, [-513, -280], [-516, -271], [-554, -268]]);
  const street = roads.get(690905435);
  const { point: side } = edgeFrame(street.pts.at(-2), street.pts.at(-3));
  const line = [east(13.5, 1.82), side(4, -street.width / 2), side(22.6, -street.width / 2)];
  gutterBank(surfaces, mass, line.slice().reverse());
  clay.shape([...line, [-506.31, -271.55], corner, east(15.97, 1.82)]);
  flags([corner, side(4.2, -6.67), side(16, -6.67), [-505.13, -271.82]], 1.94);
  // Across the fork the two paths part in a triangle of lawn. The
  // last few metres of the park are clipped by the circular boundary.
  const park = [west(4.1, 1.82), [-531.32, -316.97]];
  gutterBank(surfaces, mass, park, 0, false);
  const lawn = [-533.43, -314.97];
  grass.shape([lawn, [-537.05, -308.53], remote[1], lane[0]]);
  clay.shape([...park, lawn, lane[0], west(1.72, 1.82)]);
  clay.shape([remote[0], remote[1], remote[2], lane[0], [-536.16, -309.01]]);
  flags([lane[0], [-535.92, -309.24]], 1.82);
  // Keep the mapped corner tree in a small mulch well. The
  // seat faces the boulevard from the lawn, clear of the shop hedge.
  if (trunk) turfWell(mass, shadows, trunk.at, 0.6);
  clay.shape([f(1.58, -8.4), f(4.46, -8.4), f(4.46, -10.73), f(1.58, -10.73)]);
  courtSeat(mass, f(18.22, -8.55), f(0, -8.55), 15.2);
  return plates;
}

// Keep the lawn open at all seven stair approaches. Set the soil
// rings and the occasional seat back from the inside brick course.
function nicholsonShade(mass, shadows, trees, street, boulevard) {
  // On the opposite lawn face the seats towards the gables. Keep
  // the pads flush with the narrower walk, between the four links.
  const shade = [
    [143, 3.4], [154, 3.9, true], [179, 3.55], [197, 4.6],
    [209, 3.6, true], [229, 4.2], [249, 3.9, true], [264, 4.35], [281, 3.5],
    [22, 3.1], [48, 3.25, true], [74, 4.1], [102, 3.6, true],
  ];
  for (const [i, [x, depth, seat]] of shade.entries()) {
    const court = x < street[0][0];
    const walk = court ? boulevard : street;
    const j = walk.findIndex(p => p[0] > x);
    const a = walk[j], b = walk[j - 1];
    const { point, length } = edgeFrame(a, b);
    const t = length * (a[0] - x) / (a[0] - b[0]);
    const at = point(t, depth);
    turfWell(mass, shadows, at, 0.94);
    trees.push({ at, id: 2061303500 + i, size: i % 3 ? 1.04 : 0.89, spreading: true, clearance: 3.8 });
    const inset = (court ? 0.77 : 1.2) - 0.675;
    if (seat) courtSeat(mass, point(0, inset), point(length, inset), t + 2.55);
  }
}

export function southWalks(plan, { downtown, borders, landings, trees, walks, brick, grass, crossingBed, bars }, mass, shrubs, shadows, clay, drains) {
  const roads = new Map(plan.roads.map(r => [r.id, r]));
  const paths = new Map(plan.paths.map(p => [p.id, p.pts]));
  const path = id => paths.get(id);
  const road = id => roads.get(id).pts;
  const pave = (pts, width = 2.4) => panels(downtown, pts, width);
  // Keep a flat stone course where the mapped walk meets the gutter.
  // Only raise banks that clear the full walk and all crossing ramps.
  const curb = (id, pts, side, raised = true) =>
    banks(mass, borders, pts, roads.get(id).width, [side], raised);
  const apron = (id, pts, depth) => brick.ribbon(pts, roads.get(id).width + 2 * depth, false);
  const drive = (id, pts) => crossingBed.ribbon(pts, roads.get(id).width, false);
  // The mapped centreline grazes the curb along Whitaker. Pull
  // the flags into the lawn and taper back to the service landing.
  const laneFlags = [...path(1304464024).slice(2), path(1304456996)[1]];
  const nicholson = [path(1304464020)[0], [-1.36, -526.86], [5, -524.85], [10.38, -524.32],
    [98.99, -537.52], [104, -537.69], ...laneFlags.map(([x, z]) => [x - 0.41, z]), path(1304456996)[0]];
  const court = path(1304464015);
  // Ease the centreline into the lawn to keep both paving files
  // behind the stone course as the road narrows at Saint Paul.
  const eastWalk = [court[3], [133.14, -539.25], [court[5][0], court[5][1] + 0.28],
    [227, -539.05], court[6], [294, -542.72]];
  const { salterEnds, whitaker, diagonal, opposite, gardens } = courts(plan.buildings, grass, walks, mass, nicholson, eastWalk, path);
  const lane = roads.get(20594983);
  const { rear, plate: avenuePlate } = avenueLinks(diagonal, {
    walks, grass, path, lane, mass, downtown, borders, landings, trees, shadows,
  });
  const lanePlates = terraceLane({ walks, grass, landings, borders, shadows, crossingBed, drains }, mass,
    lane, rear, opposite);

  const west = road(20607676);
  const forkPlates = llewellyn(mass, roads, path,
    { downtown, borders, landings, bars, grass, clay, walks, crossingBed, drains, shadows,
      trunk: plan.trees.find(tree => tree.id === 3370715173) });
  westBoulevard(roads, path, { downtown, brick, clay, grass, trees, walks, borders, landings, crossingBed, drains, shadows, shrubs }, mass);
  drive(20607676, west.slice(1, 10));
  boulevardFrontage(roads.get(20607676), roads.get(649171767), plan.buildings.find(b => b.id === 407402956),
    { mass, shrubs, trees, shadows, borders, clay, grass, crossingBed, drains });

  // The Llewellyn return meets the boulevard walk at the fork.
  curb(1079398005, [[-524.9, -320.8], [-526.18, -323.55]], 1);
  grass.shape([[-522, -331], [-518, -326], [-510.7, -324], [-511, -333], [-518, -338]]);
  const flats = path(400665801), duke = path(400661300);
  apron(20609649, road(20609649).slice(2, 8), 5.46);
  pave([...path(400665800).slice(0, 3).reverse(), flats[1], [-535.62, -115.04], [-554.46, -153.53], [-571.98, -189.8]]);
  pave([...duke.slice(3, 5), [-495.02, -121.12]]);
  pave([[-488.62, -124.42], [-477.86, -130.37]]);
  pave([[-471.87, -133.65], [-456.74, -141.52]]);
  curb(20609649, [[-514.24, -117.24], [-529.9, -108.99]], 1);
  // The near bank at the grille is split around its apron in SouthCourts.
  curb(20609649, [[-497.53, -126.02], [-529.9, -108.99]], -1);
  curb(120335190, [[-546.05, -115.39], ...road(120335190).slice(2, 5)], -1, false);
  drive(120335190, road(120335190).slice(1, 5));
  for (const id of [400661306, 400661307]) drive(id, road(id).slice(0, 3));

  // The boulevard splits into two carriageways. Resolve the service
  // crossings separately so the paving stops on either side of each.
  const split = path(1303746786), loop = path(1303746792);
  apron(20599914, [road(20599914)[1], ...road(1217201562)], 4.6);
  apron(47972534, road(47972534), 5.3);
  apron(690905438, [[-290, -504.7], ...road(1064295009).slice(1), ...road(690905438).slice(1)], 4.3);
  const shopWalk = [[-263.4, -502.4], [-249.1, -505.84]];
  splitDrive({ downtown, borders, landings, crossingBed, drains, shadows, grass, brick, shrubs }, mass, roads,
    [[-290.08, -497.02], [-280.7, -499.8], ...shopWalk, [-231.7, -510.62], split[8], [-207.22, -492.28]]);
  const shopPlate = slipDrive({
    downtown, borders, landings, clay, crossingBed, grass, trees, shrubs, shadows, drains, courtSeat,
  }, mass, roads, loop,
    shopApron(plan, brick, 407402634), shopApron(plan, brick, 407402789));
  // Follow the loop behind the slip lane. Keep the tip of the
  // triangular verge open for the two diagonal crossing approaches.
  const turn = path(1303746797);
  brick.ribbon([[-282.6, -538.15], loop[1], loop[2]], 6.2, false);
  brick.ribbon(turn.slice(0, 4), 6.4, false);
  const slipPlate = slipIsland({ downtown, borders, landings, grass, walks, clay, brick, crossingBed }, mass,
    path(1303746795), path(1303746796));
  pave([turn[3], turn[2], [-228.4, -551.14], [-225.6, -547.16], [-222.89, -543.29]]);
  curb(1064295009, [[-285.52, -505.25], road(1064295009)[1], [-267.3, -508.64]], -1, false);
  curb(47972534, [[-245.1, -525.74], road(47972534)[3], [-280.94, -516.11]], 1);
  curb(1064295009, [[-288.9, -504.85], [-285.52, -505.25]], -1);
  curb(690905438, [[-262, -510.03], [-237.82, -516.32]], -1);

  // Salter and the long Virginia Beach frontages. Keep the far ends
  // inside the retained map even where the highway continues beyond it.
  const east = road(20599949), divided = road(36816453);
  apron(1057880852, road(1057880852), 5.4);
  apron(36816453, divided.slice(1), 5.5);
  apron(20599949, [east[0], east[1]], 5.4);
  apron(20599949, [east[2], [88, -602.39]], 5.4);
  brick.shape([[85, -611], [101, -611], [112, -599.4], [90, -593]]);
  apron(47972535, [[59, -607.68], road(47972535).at(-1)], 5.4);
  const islandPlates = boulevardRefuge({ downtown, borders, landings, grass, clay, crossingBed, walks },
    mass, path(1303748458), path(1303748460), path(1303748470));
  pave([[-222.89, -543.29], [-179.2, -554.75], path(1303756586)[1]]);
  pave(path(1303748461));
  salterVerge({ path, road, pave, curb, borders, grass, walks, mass });
  curb(1057880852, [road(1057880852)[0], [-219.2, -533.35]], -1, false);
  curb(20599949, [[-171.44, -533.23], [-111, -548.88]], -1);

  // Both edges of the median drop before the Salter crossing.
  // Resume the stone on the far side, short of the next turn lane.
  const medianBank = (id, line) => {
    curb(id, line, 1);
    salterPans(mass, walks, borders.at(-1).stations, 1);
  };
  const dividedBank = [[-27.16, -584.54], [-173, -545.66]];
  curb(36816453, dividedBank, -1);
  medianBank(36816453, dividedBank);
  medianBank(20599949, [[-171.44, -533.23], [-25.11, -571.1]]);
  medianBank(20599949, [[-6, -576.28], [101, -606]]);
  medianBank(47972535, [[84, -614.38], [-9, -589.48]]);
  const salter = path(1304464019);
  pave([salter[0], [-18.36, -562.32], [-16.8, -557.77], salter[3]]);
  pave(path(1303756591).slice(0, 3));
  boulevardCutThrough(downtown, path);
  brick.ribbon([salter[0], salter[3]], 5.6, false);
  const approach = [...road(20611325).slice(2, 4), [-12.05, -564.4]];
  curb(20611325, approach, 1, false);
  curb(36816452, [[-16.92, -598.74], road(36816452)[2]], 1);
  drive(20611325, approach);

  // The central spine serves both ranks of brick rows and the
  // community hall. Match the lowered ends to the Whitaker crossings.
  const courtPlates = nicholsonWalk({ downtown, grass, walks, borders, landings, crossingBed, bars, drains, shadows },
    mass, roads, path, nicholson, salterEnds.branches, whitaker, eastWalk);
  saintPaulGardens({ walks, grass, borders, trees, shadows, clay }, mass, roads.get(20599949));
  const saintPaulPlates = saintPaulWalk({ downtown, grass, walks, borders, landings, trees, crossingBed, drains, shadows },
    mass, roads.get(20602766), path, gardens);
  grass.shape([...eastWalk, [306, -535.9], [304, -525], [124, -525]]);
  nicholsonShade(mass, shadows, trees, eastWalk, gardens.boulevard);
  hallLane({ downtown, grass, walks, borders, landings, trees, crossingBed, drains, shadows, courtFlags, courtSeat }, mass,
    roads, path, plan.buildings, gardens.hall);
  drive(670454622, road(670454622).slice(0, 3));
  drive(20613035, [road(20613035)[1], [125.58, -545.39]]);
  drive(20612226, road(20612226).slice(1, 3));
  pave(path(1304456994));
  pave(path(407836641));
  grass.shape([[143, -394], [146, -435], [169, -458], [217, -460], [227, -405]]);
  brick.shape([[140, -393], [146, -389], [220, -401], [224, -416], [156, -407]]);
  smithGardens({ walks, grass, borders, trees, shadows }, mass, roads.get(20613450));
  const smithPlates = smithLane({ downtown, grass, walks, borders, landings, trees, crossingBed, drains, shadows, courtSeat },
    mass, roads, path);
  const treeStart = trees.length;
  southCorners(plan, { trees, grass, brick, roads, path, pave, curb, drive });
  // The housing authority photograph shows bare soil tapering out
  // into grass around the established shade trees in the courts.
  for (const { at } of trees.slice(treeStart)) {
    const [x, z] = at;
    const diagonalCourt = x > -140 && x < -30 && z >= -510 && z < -430;
    const nicholsonCourt = x > 20 && x < 90 && z >= -530 && z <= -475;
    const eastCourt = x > 145 && x < 315 && z > -530 && z < -475;
    const rearCourt = x > 20 && x < 90 && z < -548 - 0.27 * x && z > -554 - 0.27 * x;
    const forkLawn = x < -510 && z > -285 && z < -275;
    if (diagonalCourt || nicholsonCourt || eastCourt || rearCourt || forkLawn) turfWell(mass, shadows, at, 0.94);
  }
  southCourts(plan, { mass, shrubs, shadows, pave, brick, grass, borders, landings, shopWalk });
  const refugePlates = salterWalk(roads, path, {
    downtown, grass, brick, borders, landings, clay, crossingBed, drains, shadows, salterEnds, walks,
    trees: trees.slice(treeStart),
  }, mass);
  const shops = { downtown, walks, grass, brick, borders, landings, trees, crossingBed, drains, shadows, courtSeat };
  const moseley = moseleyWalk(plan, { ...shops, roads, path, pave, shrubs }, mass);
  const moseleyPlates = moseleyLane(shops, mass, moseley);
  const addisonPlates = addisonWalk(shops, mass, roads, path, moseley);
  const plates = [...forkPlates, ...islandPlates, ...courtPlates, ...saintPaulPlates, ...lanePlates, ...smithPlates,
    ...refugePlates, ...moseleyPlates, ...addisonPlates, avenuePlate, ...boulevardRamps({ landings }), shopPlate, slipPlate];
  sillStones(mass, plates);
  return plates;
}
