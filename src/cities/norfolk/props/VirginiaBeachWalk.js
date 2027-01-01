import { IcosahedronGeometry } from 'three';
import { STREET } from '../landmarks/Podium.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { forkPans, gutterPans } from './ChurchVerges.js';
import { inletSeat } from './SaintPaulsCrossings.js';
import { inletApron, lotWalk, shopPaving } from './BoulevardFrontage.js';
import { curbReturn, eastGutter } from './EastCorners.js';
import { salterCorners, salterCourt, salterPans, turfWell } from './SalterCorners.js';
import { banks, panels } from './WalkRuns.js';

// Pair the concrete flags down each long walk. Short returns still use
// the single slab and the same mitred end joints as the corner ramps.
function flags(runs, points, width = 2.4) {
  const start = runs.length;
  panels(runs, points, width);
  for (let i = start; i < runs.length; i++) {
    if (width >= 2 && runs[i].length >= 5) runs[i].promenade = true;
  }
}

// The driveway turns just inside the gutter. Use the outer segment
// for the two rounded returns, but take the sill from the boulevard
// banks so it follows the change in bearing at the mouth.
function driveApron(surfaces, mass, drive, before, after, reverse = false, verge = null) {
  const { borders, landings, crossingBed } = surfaces;
  const a = before.at(-1)(0), b = after[0](0);
  const sill = edgeFrame(a, b);
  const [bend, end] = reverse ? drive.pts.slice(-3, -1).reverse() : drive.pts.slice(1, 3);
  const lane = edgeFrame(bend, end);
  const [x, z] = sill.point(sill.length / 2);
  const depth = 3.64, radius = 1.04, half = drive.width / 2;
  const back = depth + ((x - bend[0]) * (end[0] - bend[0]) + (z - bend[1]) * (end[1] - bend[1])) / lane.length;
  const rear = (t, d) => lane.point(back + d, -t);

  // Two rows of concrete with brick cheeks and a flush granite toe.
  // Flare the back into the first stone of each quarter circle.
  const at = (t, d) => {
    const f = d / sill.length;
    const start = rear(f * (drive.width + 2 * radius), 0);
    const toe = sill.point(d + sill.length / 2);
    return start.map((v, i) => v + (toe[i] - v) * t / depth);
  };
  const apron = { at, length: depth, width: sill.length, files: Math.round(sill.length / 1.5) };
  landings.push(apron);
  crossingBed.ribbon([rear(0, 0), end], drive.width, false);
  for (const side of [-1, 1]) {
    const arc = Array.from({ length: 6 }, (_, i) => {
      const angle = i * Math.PI / 10;
      return rear(side * (half + radius * (1 - Math.sin(angle))), radius * (1 - Math.cos(angle)));
    });
    crossingBed.shape([...arc, rear(side * half, 0)]);
    if (verge) verge(surfaces, rear, side, half, arc);
    else arc.push(rear(side * half, 3.4));
    banks(mass, borders, arc, 0, [-side]);
  }

  driveGutter(surfaces, mass, before, after);
  return apron;
}

// The boulevard changes bearing in each cut. Put a paving joint at
// the intersection of the two curb lines so the lane doesn't clip the toe.
function apronToe(left, right, centre) {
  const a = left(0), b = right(0);
  // Bisect the two curb normals at the shared boulevard node.
  const [u, v] = left(1), [x, z] = right(1);
  const nx = u - a[0], nz = v - a[1], mx = x - b[0], mz = z - b[1];
  const half = (a[0] - centre[0]) * nx + (a[1] - centre[1]) * nz;
  const scale = half / (1 + nx * mx + nz * mz);
  const mitre = [centre[0] + scale * (nx + mx), centre[1] + scale * (nz + mz)];
  const first = edgeFrame(a, mitre), last = edgeFrame(mitre, b);
  const width = first.length + last.length;
  const files = Math.round(width / 1.5);
  const joint = Math.min(files - 1, Math.max(1, Math.round(files * first.length / width))) / files;
  const point = f => f < joint ? first.point(first.length * f / joint)
    : last.point(last.length * (f - joint) / (1 - joint));
  return { width, files, point, mitre };
}

// The three skew drives turn inside the footway. Join the two existing
// sidewalk cuts exactly, then turn the curb behind the last row of flags.
// Use the lane segment beyond the walk, skipping the extra bend at the fork.
function skewApron(surfaces, mass, drive, before, after, bend = 2) {
  const { borders, landings, crossingBed } = surfaces;
  const left = before.at(-1), right = after[0];
  const { width, files, point, mitre } = apronToe(left, right, drive.pts.at(-1));
  const depth = 3.64, a = left(depth), b = right(depth);
  const at = (t, d) => {
    const f = d / width + 0.5, toe = point(f);
    return toe.map((v, i) => v + (a[i] + (b[i] - a[i]) * f - v) * (1 - t / depth));
  };
  landings.push({ at, length: depth, width, files });

  // Intersect the back edge with each side of the lane. The turn is
  // longer on the outside of the bend, with a common tangent at the walk.
  const start = drive.pts.at(-bend), end = drive.pts.at(-bend - 1);
  const lane = edgeFrame(start, end);
  const dx = (end[0] - start[0]) / lane.length, dz = (end[1] - start[1]) / lane.length;
  const across = ([x, z]) => (z - start[1]) * dx - (x - start[0]) * dz;
  const l = across(a), r = across(b);
  const turns = [];
  for (const side of [-1, 1]) {
    const offset = side * drive.width / 2;
    const outer = at(0, side * width / 2);
    const corner = at(0, width * ((offset - l) / (r - l) - 0.5));
    const run = (corner[0] - start[0]) * dx + (corner[1] - start[1]) * dz;
    const arc = Array.from({ length: 6 }, (_, i) => {
      const angle = i * Math.PI / 10;
      const along = lane.point(run + 1.12 * (1 - Math.cos(angle)), -offset);
      return along.map((v, k) => v + (outer[k] - corner[k]) * (1 - Math.sin(angle)));
    });
    arc.push(lane.point(Math.min(run + 3.4, lane.length), -offset));
    banks(mass, borders, arc, 0, [-side]);
    turns.push([...arc.slice(0, -1), lane.point(lane.length, -offset)]);
  }
  crossingBed.shape([...turns[0], ...turns[1].reverse()]);
  driveGutter(surfaces, mass, before, after, mitre);
}

function driveGutter({ crossingBed, drains, shadows }, mass, before, after, mitre) {
  const a = before.at(-1)(0), b = after[0](0);
  // Joint the channel to the standing curb on both sides. Seat the
  // grate on the raised approach, clear of the dropped driveway lip.
  if (mitre) {
    gutterPans(mass, [a, mitre], 1, 0, []);
    gutterPans(mass, [mitre, b], 1, 0, []);
  } else gutterPans(mass, [a, b], 1, 0, []);
  for (const [start, stop, side] of [[a, before.at(-2)(0), -1], [b, after[1](0), 1]]) {
    const edge = edgeFrame(start, stop);
    const count = Math.round(edge.length / 1.55);
    const pitch = edge.length / count;
    const end = edge.point(4 * pitch);
    if (side === 1) {
      // The frame nearly touches the second joint. End the pour at
      // the frame itself instead of leaving a sliver of asphalt there.
      const centre = 2.5 * pitch;
      const turn = Math.atan2(start[1] - stop[1], stop[0] - start[0]);
      const inlet = [...edge.point(centre, -0.47), turn];
      inletSeat(inlet, crossingBed, mass, shadows);
      inletApron(mass, inlet);
      drains.push(inlet);
      gutterPans(mass, [start, edge.point(centre - 0.72)], side, 0, []);
      gutterPans(mass, [edge.point(centre + 0.72), end], side, 0, []);
    } else gutterPans(mass, [start, end], side, 0, []);
  }
}

// At the lot entrance the walk branches towards the crossing behind
// the boulevard. Carry the brick under the branch, leaving a narrow
// grass strip between its flags and the curved edge of the drive.
function lotVerge({ brick, grass, shrubs, shadows }, rear, side, half, arc) {
  const at = (x, d) => rear(side * (half + x), d);
  if (side > 0) {
    brick.shape([at(0, 0), at(5.54, 0), at(5.54, 1.67), at(5.94, 6.73),
      at(5.94, 10.54), at(1.98, 10.57), at(0, 9.31)]);
    // Follow the change of bearing just short of the cross aisle.
    arc.push(at(0, 6.89), at(-0.15, 9.11), at(-0.12, 9.56),
      at(0.03, 9.97), at(0.34, 10.31), at(0.73, 10.54), at(1.16, 10.66), at(1.9, 10.66));
    grass.shape([...arc, at(1.9, 6.44), at(1.75, 0.85), at(1.63, 0.46), at(1.35, 0.19)]);
  } else {
    // Turn the outer bed away from the walk and follow the long
    // grass verge back towards the fork.
    arc.push(at(0, 3.08), at(0.09, 3.55), at(0.35, 3.94), at(0.74, 4.2),
      at(1.21, 4.29), at(11.64, 4.29), at(12.1, 4.2), at(12.49, 3.94),
      at(12.75, 3.55), at(12.84, 3.08), at(12.84, 0.32));
    grass.shape([...arc, at(12.41, -0.15), at(1.47, -0.15)]);
  }

  // Stagger low shrubs behind the curb, keeping both sight lines open.
  const count = side > 0 ? 6 : 9;
  for (let i = 0; i < count; i++) {
    const offset = 0.12 * Math.sin(2.3 * i);
    const [x, z] = side > 0 ? at(1.12 + offset, 2.51 + i * 1.18) : at(2.08 + i * 1.24, 1.14 + offset);
    const h = 0.34 + 0.064 * Math.sin(i * 4.3);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.47, h, 0.43), x, STREET + h * 0.62, z, i);
    shadows.disc(x, STREET, z, 0.36, 0.71, 0.64);
  }
}

// The Llewellyn path ends inside the boulevard flags. Cut its last
// panel on the back edge of the through walk, leaving both files and
// the transverse brick key uninterrupted.
function forkApproach({ downtown, clay, crossingBed, drains, shadows }, mass, stations, path) {
  const through = downtown.at(-1);
  panels(downtown, [[-519.1, -331.87], ...path.slice(2)], 2.4);
  const branch = downtown.at(-1);
  const [x, z] = branch.at(0, 0), [u, v] = through.at(0, -through.half);
  const skew = branch.turn - through.turn;
  branch.length = ((x - u) * Math.sin(through.turn) + (z - v) * Math.cos(through.turn)) / Math.sin(skew);
  branch.endCut = -1 / Math.tan(skew);

  // The mapped footway cuts across both brick margins at the bend.
  // Follow the curb mitres between the two soldier courses. Behind
  // the walk, widen the herringbone from the lawn to the ramp heads.
  clay.shape([...stations.map(s => s(0.5)), ...stations.map(s => s(0.9)).reverse()]);
  const { at, length } = through;
  clay.shape([at(-1.36, -0.8), at(length + 2.3, -0.8), at(length + 2.3, -2.65),
    at(length - 0.6, -4.7), at(6, -3.54), at(-0.19, -3.54),
    at(-0.45, -2.01), at(-1.36, -1.42)]);

  // The drive already has four gutter stones. Continue their joint
  // spacing to the bend, with one inlet on the long middle tangent.
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1](0), b = stations[i](0), inlets = [];
    if (i === 2) {
      const bank = edgeFrame(a, b);
      const inlet = [...bank.point(bank.length / 2, 0.47), Math.atan2(b[1] - a[1], a[0] - b[0])];
      inletSeat(inlet, crossingBed, mass, shadows);
      inletApron(mass, inlet);
      drains.push(inlet);
      inlets.push(inlet);
    }
    gutterPans(mass, [a, b], -1, 0, inlets, i === 1 ? 4 : 0);
  }
}

// The crossings share a ramp head on each side of the boulevard.
// Follow the two skewed lips round each corner, keeping the bevels
// outside the full width of both ramps and the flags level between them.
function forkReturns({ landings, borders, clay, brick, grass, crossingBed }, mass, lotEnd, shopBank) {
  const lips = id => landings.filter(r => r.crossing === id).map(({ at, length, width }) => {
    const lip = (side, clearance = 0.16) => at(length, side * (width / 2 + clearance));
    // Extend the asphalt to the lip where the road and crossing diverge.
    crossingBed.shape([lip(-1), lip(1), at(length + 1.3, width / 2), at(length + 1.3, -width / 2)]);
    return { lip, head: at(0, 0) };
  });
  const [lane] = lips(1304305177), [lot, shop] = lips(1304305178), [side] = lips(1304305179);

  // Cut the paving and the asphalt back to the same line of stones.
  // Pour one gutter panel per tangent, mitred at the joints.
  const corner = ({ lip: first, head }, { lip: last }, tip, count) => {
    const a = first(1, 0.33), b = last(-1, 0.28);
    const arc = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count;
      return a.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * tip[k] + t * t * b[k]);
    });
    banks(mass, borders, arc, 0, [1]);
    const { stations } = borders.at(-1);
    clay.shape([first(1, 0), ...arc, last(-1, 0), head]);
    crossingBed.shape([...arc, ...stations.map(s => s(-2.12)).reverse()]);
    for (let i = 1; i < stations.length; i++) {
      forkPans(mass, stations[i - 1], stations[i], 1, []);
    }
  };
  corner(lane, lot, [-517.74, -312.06], 6);
  corner(shop, side, [-507.64, -301.07], 5);

  // Close the short shoulders between the boulevard curbs and ramps.
  // The service drive already has four gutter stones on the shop side.
  const [start, end] = shopBank.map(s => s(0));
  gutterPans(mass, [start, end], 1, 0, [], 4);
  const west = [-524.37, -326.18], east = [-500.59, -285.76];
  for (const [a, b] of [[west, lane.lip(-1)], [lot.lip(1), lotEnd], [end, shop.lip(-1)], [side.lip(1), east]]) {
    banks(mass, borders, [a, b], 0, [1]);
    gutterPans(mass, [a, b], 1, 0, []);
  }

  // Wrap the existing street trees in lawn behind the ramp heads.
  // Leave a brick margin along the diagonal walks and the new curbs.
  brick.shape([west, lane.lip(-1), lane.lip(-1, 0), lane.head, [-507.84, -323.16], [-514.87, -325.55], [-517.61, -329.43]]);
  grass.shape([[-523.93, -326.49], [-520.39, -318.85], [-519.6, -318.49],
    [-514.76, -320.2], [-514.06, -321.14], [-514.74, -322.15], [-518.54, -329.26], [-521.8, -328.13]]);
  clay.shape([side.lip(1), east, [-497.49, -287.33], side.head, side.lip(1, 0)]);
  grass.shape([[-499.52, -297.66], [-499.39, -296.1], [-495.16, -287.66],
    [-490.74, -290.31], [-490.94, -295.8], [-495.45, -298.33]]);
}

// Continue the lot's planted islands around Granby. Put the cut on
// a full paving bay, opposite the clear aisle beside the parking row.
function granbyLot({ borders, brick, grass, landings, shrubs, shadows }, mass, walk) {
  const { point, length } = walk;
  const cut = length * 4.5 / Math.round(length / 2.1);
  // A 20 cm brick margin on each side of the concrete link.
  const width = 2.4, half = width / 2 + 0.2, depth = 5.7;
  brick.shape([point(length, -1.48), [-334, -476.44], [-343.26, -471.21],
    point(0, depth), point(length, depth)]);
  const link = edgeFrame(point(cut, 1.2), point(cut, depth));
  landings.push({ at: link.point, width, length: link.length });
  for (const [start, end] of [[0.92, cut - half], [cut + half, length - 0.34]]) {
    const turn = (t, side) => {
      const arc = [point(t, 1.58)];
      for (let i = 0; i <= 4; i++) {
        const angle = i * Math.PI / 8;
        arc.push(point(t + side * (1 - Math.cos(angle)), depth - 1 + Math.sin(angle)));
      }
      return arc;
    };
    const rim = [...turn(start, 1), ...turn(end, -1).reverse()];
    grass.shape(rim);
    banks(mass, borders, rim, 0, [-1]);
    for (let i = 0; i < 5; i++) {
      const [x, z] = point(start + 1.53 + i * 0.87, depth - 1.44 + 0.13 * Math.sin(2 * i));
      const h = 0.36 + 0.07 * Math.cos(i * 2.4);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.51, h, 0.49), x, STREET + h * 0.62, z, i);
      shadows.disc(x, STREET, z, 0.39, 0.74, 0.67);
    }
  }
}

// Granby crosses the boulevard obliquely. Both northern corners have
// two independent ramp lips, with a short curved cheek between them.
// Take the openings from the actual flags, including the skew at the lot.
function granbyCorners(surfaces, mass, road, lotEnd) {
  const { landings, borders, grass, brick, clay, crossingBed, drains, shadows, trees, walks } = surfaces;
  const ramps = id => landings.filter(l => l.crossing === id).map(({ at, length, width }) => ({
    head: at(0, 0), toe: at(length, 0), width,
    lip: (side, gap = 0.48, out = 0) => at(length + out, side * (width / 2 + gap)),
  }));
  const [lot] = ramps(1294871613), [west, east] = ramps(1272226387), [shop] = ramps(1294871612);
  const corner = (first, last, tip) => {
    curbReturn(surfaces, mass, first.lip(1), tip, last.lip(-1));
    const { stations } = borders.at(-1);
    salterPans(mass, walks, stations, 1);
    // Cover the square ends of the old road ribbons up to the curb.
    const rim = stations.map(at => at(0));
    crossingBed.shape([...rim, last.lip(-1, 0, 6.6), first.lip(1, 0, 6.6)]);
    clay.shape([first.head, first.lip(1, 0), ...rim, last.lip(-1, 0), last.head]);
  };
  corner(lot, west, [-333.58, -479.76]);
  corner(east, shop, [-327.65, -486.92]);

  // Run the asphalt under both halves of the staggered ladder.
  // Its centre changes heading at the Granby survey node.
  crossingBed.ribbon([west.toe, road.pts[1], east.toe], west.width, false);

  // Keep the short shoulder flush where the lot path clips the curb.
  // The shop drive already has a gutter running up to its crossing.
  banks(mass, borders, [lotEnd, lot.lip(-1)], 0, [1], false);
  salterPans(mass, walks, borders.at(-1).stations, 1);

  // Follow the mapped Granby banks as far as the lot entry. Splay
  // each first stone to its own dropped sill and mitre the channel
  // across the change of bearing. Keep the sockets on straight pours.
  const { point } = edgeFrame(road.pts[1], road.pts[2]);
  const half = road.width / 2;
  for (const side of [1, -1]) {
    const at = (t, d) => point(t, side * (half + d));
    const entry = side > 0 ? west : east;
    const start = side > 0 ? 1.14 : 6.74;
    const end = side > 0 ? 22.35 : 23.42;
    const a = at(start, 0), b = at(end, 0);
    const toe = entry.lip(side), tip = at(start - 1.36, 0);
    const curve = Array.from({ length: 5 }, (_, i) => {
      const t = i / 4;
      return a.map((v, k) => (1 - t) ** 2 * toe[k] + 2 * t * (1 - t) * tip[k] + t * t * v);
    });
    banks(mass, borders, [...curve, b], 0, [side]);
    const { stations } = borders.at(-1);
    const inlets = [];
    eastGutter(surfaces, mass, shadows, inlets, a, b, side, 0);
    drains.push(...inlets);
    for (const [x, z, turn] of inlets) inletApron(mass, [x, z, side > 0 ? turn : turn + Math.PI]);
    for (let i = 1; i < stations.length; i++) {
      forkPans(mass, stations[i - 1], stations[i], side, i === stations.length - 1 ? inlets : []);
    }
    brick.shape([entry.head, entry.lip(side, 0), ...curve, b, at(end, side > 0 ? 6.42 : 4.4)]);
    crossingBed.shape([...curve, at(start, -1), entry.lip(side, 0, 1.6)]);
  }

  // Keep a strip of turf between the lot walk and the gutter. Set
  // the inside edge parallel to the flags as they drift away from Granby.
  grass.shape([point(0.48, 4.76), point(0.86, 4.38), point(21.43, 4.38),
    point(21.85, 4.8), point(21.85, 7.27), point(0.48, 6.63)]);

  // The two existing street trees on the shop approach stand in
  // small grass discs. Finish the soil inside the original cutouts.
  for (const { at: [x, z] } of trees) {
    if (x > -332 && x < -322 && z > -457 && z < -441) turfWell(mass, shadows, [x, z], 0.84);
  }
}

const granbyBend = [-330.38, -500.25];

// Measure along the successive OSM segments. The two ends of a cut
// are independent: several drives approach the kerb on a diagonal.
export function westBoulevard(roads, path, surfaces, mass) {
  const { downtown, brick, grass, borders, landings } = surfaces;
  const { pts, width } = roads.get(20607676);
  const edge = i => edgeFrame(pts[i], pts[i + 1]);
  const offset = (i, t, side, d) => edge(i).point(t, side * (width / 2 + d));
  const pavedBank = (side, i, a, j, b, depth, w, raised = true) => {
    const line = [edge(i).point(a), ...pts.slice(i + 1, j + 1), edge(j).point(b)];
    banks(mass, borders, line, width, [side], raised);
    const { stations } = borders.at(-1);
    const walk = stations.map(at => at(depth));
    flags(downtown, walk, w);
    return walk;
  };

  // Lot side. A grass verge separates the flags from the parking
  // surface. Interrupt the stone and verge at both service lanes.
  brick.ribbon(pts.slice(1, 10), width + 11.4, false);
  const lot = pavedBank(-1, 1, 2.42, 3, 31.45, 2.06, 2.4);
  const lotBank = borders.at(-1).stations;
  lotWalk(surfaces, mass, lotBank, (t, d) => offset(4, t, -1, d));
  pavedBank(-1, 4, 4.96, 5, 15.93, 2.06, 2.4);
  const approach = borders.at(-1).stations, through = downtown.at(-1);
  const fork = pavedBank(-1, 6, 3.19, 8, 14.74, 2.06, 2.4);
  const forkBank = borders.at(-1).stations;
  forkApproach(surfaces, mass, forkBank, path(1304306977));
  // The lot is on the opposite bank. Read both runs back towards
  // the shops so the apron meets the same two lowered curb ends.
  driveApron(surfaces, mass, roads.get(20589853), [...forkBank].reverse(),
    [...approach].reverse(), true, lotVerge);

  // Mitre the branch into the back of the paired flags. Its transverse
  // header follows the through walk instead of crossing the centre score.
  const start = through.at(through.length - 3.94, -through.half);
  const first = downtown.length;
  panels(downtown, [start, ...path(1304306979).slice(1)], 2.4);
  const branch = downtown[first];
  branch.startCut = 1 / Math.tan(through.turn - branch.turn);

  const verge = (side, i, a, b, near, far) => {
    const at = (t, d) => offset(i, t, side, d);
    grass.shape([at(a, near + 0.5), at(a + 0.5, near), at(b - 0.5, near), at(b, near + 0.5),
      at(b, far), at(a, far)]);
  };
  verge(-1, 4, 6, 54.9, 3.44, 5.55);
  verge(-1, 5, 0.5, 10.5, 3.44, 5.55);
  verge(-1, 7, 1.3, 19.4, 3.44, 5.55);

  // Shop side. The two walls on the middle block come right up to
  // the walk. Fit a narrower, continuous course between their doors
  // and the bevel, widening again on the approaches to Llewellyn.
  // Leave the lip flush wherever the mapped path hugs the gutter.
  const shop = pavedBank(1, 1, 3.3, 1, 25, 1.96, 2.4, false);
  pavedBank(1, 1, 25, 1, 45.74, 1.96, 2.4);
  const firstWalk = borders.at(-1).stations;
  pavedBank(1, 2, 2.98, 2, 19.37, 1.96, 2.4);
  const eastWalk = borders.at(-1).stations;
  skewApron(surfaces, mass, roads.get(927060639), firstWalk, eastWalk);
  // The shop has a continuous brick apron. Keep the concrete on
  // either side and the uninterrupted line of stones along the street.
  banks(mass, borders, [edge(3).point(3.43), pts[4], edge(4).point(45)], width, [1]);
  const shopBank = borders.at(-1).stations;
  driveApron(surfaces, mass, roads.get(753861669), eastWalk, shopBank, true);
  // The driveway already has four stones of gutter past its dropped lip.
  const [shopStart, bend, shopEnd] = shopBank;
  gutterPans(mass, [shopStart(0), bend(0)], 1, 0, [], 4);
  const eastCut = d => offset(3, 30.3, 1, d), westCut = d => offset(4, 33.2, 1, d);
  flags(downtown, [shopStart(1.3), eastCut(1.3)], 1.64);
  flags(downtown, [westCut(1.3), shopEnd(1.3)], 1.64);
  shopPaving(mass, surfaces.clay, eastCut, bend, westCut);
  pavedBank(1, 4, 45, 4, 51.68, 1.3, 1.64, false);
  const westWalk = borders.at(-1).stations;
  pavedBank(1, 5, 4.01, 5, 18.72, 1.96, 2.4);
  const middleWalk = borders.at(-1).stations;
  driveApron(surfaces, mass, roads.get(753861668), westWalk, middleWalk);
  pavedBank(1, 6, 7.84, 7, 2.1, 2.04, 2.4);
  skewApron(surfaces, mass, roads.get(649171764), middleWalk, borders.at(-1).stations, 3);
  pavedBank(1, 7, 2.1, 7, 9.6, 2.04, 2.4, false);
  pavedBank(1, 7, 9.6, 7, 17.61, 2.04, 2.4);
  const lastWalk = borders.at(-1).stations;
  const turn = pavedBank(1, 8, 2.2, 8, 15.96, 2.04, 2.4);
  const turnBank = borders.at(-1).stations;
  skewApron(surfaces, mass, roads.get(649171763), lastWalk, turnBank);
  forkReturns(surfaces, mass, forkBank.at(-1)(0), turnBank);
  verge(1, 1, 6.3, 42.9, 3.54, 5.45);
  verge(1, 2, 4.1, 18.12, 3.54, 5.45);
  verge(1, 6, 8.43, 15.34, 3.54, 5.45);
  verge(1, 7, 0.9, 16.11, 3.54, 5.45);

  // Fan out to the shared ramp heads. Stop the raised courses
  // before the turn so the walk and both zebra landings stay level.
  const [corner, west] = path(1272226388);
  flags(downtown, [corner, west, lot[0]]);
  const lotEntry = [-349.67, -505.08];
  flags(downtown, [lotEntry, corner]);
  granbyCorners(surfaces, mass, roads.get(1217201563), lotBank[0](0));
  granbyLot(surfaces, mass, edgeFrame(corner, lotEntry));
  flags(downtown, [path(1294871612).at(-1), granbyBend, [-337.9, -516.33]], 1.88);
  flags(downtown, [[-330.46, -462.05], shop[0]], 1.86);
  flags(downtown, [fork.at(-1), path(1304305178)[0]], 2.16);
  flags(downtown, [turn.at(-1), [-501.43, -299.45], path(1304305179)[0]], 2.1);
  brick.shape([[-513.8, -319.54], [-506.53, -309.65], [-494.29, -321.41],
    [-498.78, -327.59], [-509.7, -323.87]]);
  brick.shape([[-508.03, -305.98], [-497.07, -311.67], [-493.29, -302.45],
    [-499.76, -294.12], [-505.46, -294.56]]);
  // The opposite lot has a separate flared toe and grass islands.
  const { point, length } = edgeFrame(offset(4, -2.6, -1, 3.66), offset(4, -2.6, -1, 0.35));
  landings.push({ at: (t, d) => point(t, d - 4.65), length, width: 9.3, files: 5 });
}

// At the split the workshop drive cuts between a narrow sidewalk and
// the wider shop walk. Keep the turn on the garage side short of the
// loading apron. Opposite, turn the lawn back around the existing tree.
function workshopVerge({ grass, brick, shrubs, shadows }, rear, side, half, arc) {
  const at = (x, d) => rear(side * (half + x), d);
  if (side > 0) {
    arc.push(at(0, 2.46), at(0.12, 2.88), at(0.43, 3.19), at(0.85, 3.31), at(2.28, 3.31));
    brick.shape([...arc, at(2.61, 3.31), at(2.68, 0)]);
    return;
  }
  arc.push(at(0, 5.28), at(0.14, 5.81), at(0.53, 6.2), at(1.06, 6.34),
    at(9.74, 6.34), at(10.27, 6.2), at(10.66, 5.81), at(10.8, 5.28));
  grass.shape([...arc, at(10.8, 1.66)]);
  // Keep the hedge on the back edge, clear of the turning radius.
  for (let i = 0; i < 10; i++) {
    const [x, z] = at(1.74 + i * 0.81, 5.19 + 0.08 * Math.sin(i * 2));
    const h = 0.32 + 0.05 * Math.sin(i * 4.3);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.52, h, 0.47), x, STREET + h * 0.62, z, i);
    shadows.disc(x, STREET, z, 0.36, 0.71, 0.64);
  }
}

export function splitDrive(surfaces, mass, roads, shops) {
  const { borders, downtown } = surfaces;
  // The opposite bank now runs from the slip lane to the Granby ramp.
  banks(mass, borders, [[-318.73, -484.7], [-309.68, -493.23]], roads.get(20599914).width, [-1], false);
  banks(mass, borders, [[-304.06, -498.14], [-297.12, -503.28]], roads.get(1217201562).width, [-1], false);
  const [west, east] = borders.slice(-2).map(bank => bank.stations);
  const { at, length, width } = driveApron(surfaces, mass, roads.get(1456900071),
    [...east].reverse(), [...west].reverse(), false, workshopVerge);
  // The apron includes four stones of gutter on each side.
  gutterPans(mass, [west[1](0), west[0](0)], 1, 0, [], 4);
  gutterPans(mass, [east[0](0), east[1](0)], -1, 0, [], 4);

  // Each side of the flared apron has its own bearing. Cut the last
  // concrete flags to the brick margins without crossing the header.
  const cut = (run, d) => {
    const [x, z] = at(0, d), [u, v] = at(length, d);
    return Math.tan(run.turn - Math.atan2(z - v, u - x) + Math.PI / 2);
  };
  panels(downtown, [[-309.05, -482.13], at(2.21, width / 2)], 1.78);
  downtown.at(-1).endCut = cut(downtown.at(-1), width / 2);
  const first = downtown.length;
  panels(downtown, [at(2.02, -width / 2), ...shops], 2.4);
  downtown[first].startCut = cut(downtown[first], -width / 2);
}

// The walk past the displays is perpendicular to the entrance path.
// Turn both ends back to the main flags, leaving the existing cut
// across the drive and the full door landing in their own paving.
function shopCourt(surfaces, mass, shop, door, through, drive) {
  const { downtown, landings, clay, grass, borders, trees, shrubs, shadows, courtSeat } = surfaces;
  const at = (x, d) => door.at(d, shop.x - x);
  const half = 1.02, returnX = shop.end - 1.52;
  for (const [side, end] of [[-1, 0.78], [1, returnX]]) {
    flags(downtown, [at(shop.x + side * door.half, 1.57), at(end, 1.57), at(end, door.length)], 2 * half);
  }

  // Fan the last two files across to the inside of the Granby walk.
  // Their end joints follow the two different sidewalk bearings.
  const corner = through.at(through.length, 0), bend = edgeFrame(corner, granbyBend);
  const start = d => at(returnX + half, 4.67 + d);
  const finish = d => bend.point(3.38 - d, -0.94);
  const span = edgeFrame(start(0), finish(0)).length;
  landings.push({ length: span, width: 2.18, at(t, d) {
    const a = start(d), b = finish(d);
    return a.map((v, i) => v + (b[i] - v) * t / span);
  } });

  // Clip the corners of the turf, keeping the edging inside each bed.
  // Start midway down the long side so the two dropped stones meet.
  let id = 4074026340;
  const bed = (l, r, near, far, sites) => {
    const mid = (l + r) / 2;
    const rim = [at(mid, near), at(r - 0.63, near), at(r, near + 0.63), at(r, far - 0.63),
      at(r - 0.63, far), at(l + 0.63, far), at(l, far - 0.63), at(l, near + 0.63), at(l + 0.63, near)];
    grass.shape(rim);
    banks(mass, borders, [...rim, rim[0]], 0, [1]);
    for (const x of sites) {
      const site = at(x, (near + far) / 2);
      turfWell(mass, shadows, site, 0.83);
      trees.push({ at: site, id: id++, size: near < door.length ? 0.79 : 0.87, clearance: 4.64, spreading: near < door.length });
    }
    return rim;
  };
  const inner = [bed(3.26, 10.56, 3.38, 6.89, [6.46]), bed(19.62, 24.04, 3.38, 6.89, [21.88])];
  courtSeat(mass, at(shop.end, 7.36), at(0, 7.36), shop.end - 12.46);
  courtSeat(mass, at(0, 10.94), at(shop.end, 10.94), 17.96);

  // Low planting between the trees and seats leaves the street
  // ends of the two beds open to the crossing and driveway.
  for (const [l, depth, count] of [[8.06, 4.57, 3], [25.27, 14.2, 5]]) {
    for (let i = 0; i < count; i++) {
      const [x, z] = at(l + i * 0.74, depth + 0.09 * Math.sin(2 * i));
      const h = 0.31 + 0.05 * Math.cos(i * 2.3);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.46, h, 0.43), x, STREET + h * 0.7, z, i);
      shadows.disc(x, STREET, z, 0.38, 0.68, 0.63);
    }
  }

  // The apron tapers out to the aisle on the east and the projecting
  // end bay on Granby. Keep the seam under the two files of flags.
  clay.shape([...drive, shop.point(0, 0), shop.point(shop.end, 0),
    shop.point(shop.end, 1.06), shop.point(shop.end + 6.36, 1.15),
    granbyBend, corner, through.at(0, 0)], inner);

  // Leave a straight, open approach from the street to the door.
  // The second verge narrows where the slip lane rejoins the boulevard.
  return [bed(0.44, 12.94, 12.02, 16.11, [4.28, 10.35]),
    bed(20.32, 33.12, 11.92, 15.17, [23.14, 30.28])];
}

// The display walk follows the shop while the promenade turns towards
// the parking aisle. Taper each file of concrete to the actual edge of
// the ramp connector, the door branch or the diagonal promenade.
function displayWalk({ landings, clay, borders }, mass, shop, door, ramp, rampLink, diagonal) {
  const { point } = shop, { half } = door;
  const join = (a, b) => {
    const length = edgeFrame(a(0), b(0)).length;
    landings.push({ width: 2 * half, length, at(t, d) {
      const start = a(d), end = b(d);
      return start.map((v, i) => v + (end[i] - v) * t / length);
    } });
  };
  const corner = d => point(1.45 - d, 0.08);
  const link = d => rampLink.at(rampLink.length * (0.5 + d / (2 * half)), rampLink.width / 2);
  join(corner, link);
  const inner = edgeFrame(corner(-half), link(-half));
  join(d => inner.point(half + d), d => door.at(half + d, half));
  join(d => door.at(half + d, -half), d => diagonal.at(2.4 - 1.64 * d, -diagonal.half));

  // Turn the mapped walk behind the ramp. Cut the far end parallel
  // to the survey edge and meet the two sloping sides with one fan.
  const stop = d => point(-5.58 + d, -1.82 - 0.34 * d);
  join(d => ramp.at(0, -d * ramp.width / (2 * half)), stop);
  const outer = edgeFrame(corner(half), link(half));
  const back = edgeFrame(link(half), stop(half));
  join(d => outer.point(half - d), d => back.point(4.47 + d));

  const curb = [ramp.at(ramp.length, ramp.width / 2 + 0.31), point(-6.39, 2.71),
    point(-6.91, 2.24), point(-7.34, 1.66), point(-8.56, -0.84)];
  banks(mass, borders, curb, 0, [1]);
  const { stations } = borders.at(-1);
  for (let i = 1; i < stations.length; i++) forkPans(mass, stations[i - 1], stations[i], 1, []);
  clay.shape([...curb, stop(-half), stop(half), point(-0.04, -2.96), point(-0.04, 0.05),
    point(shop.end, 0.05), point(shop.end, 1.33), point(16, 3.74), point(3, 4.41),
    link(half), ramp.at(0, ramp.width / 2)]);
}

// The curb diverges from the promenade after the bend. Widen the turf
// into that space, with a paved recess for the seat and a break in the
// planting on the entrance axis. Keep both crossing sight lines open.
function slipVerge({ grass, borders, shadows, trees, shrubs, courtSeat }, mass, { point }) {
  const bed = outline => {
    const rim = outline.map(([x, d]) => point(x, d));
    grass.shape(rim);
    banks(mass, borders, [...rim, rim[0]], 0, [1]);
    return rim;
  };
  const short = bed([[7.45, 6.29], [10.18, 6.14], [10.81, 6.77], [10.81, 7.87],
    [10.18, 8.5], [7.61, 8.56], [5.34, 8.02], [4.78, 7.46], [4.78, 6.99], [5.34, 6.4]]);
  const long = bed([[25.82, 3.18], [31.53, 2.79], [32.36, 3.62], [32.36, 6.92],
    [31.38, 7.9], [14.78, 8.38], [14.14, 7.74], [14.14, 6.54], [14.78, 5.9],
    [16.36, 5.81], [19.56, 4.11], [20.51, 5.06], [23.45, 5.06], [25.17, 3.23]]);
  courtSeat(mass, point(0, 2.81), point(33, 2.81), 21.98);
  const sites = [[7.57, 7.42], [16.58, 7.04], [24.42, 6.24], [30.47, 5.29]];
  sites.forEach(([x, d], i) => {
    const at = point(x, d);
    turfWell(mass, shadows, at, i < 2 ? 0.73 : 0.89);
    trees.push({ at, id: 4074027890 + i, size: i < 2 ? 0.74 : 0.86, clearance: 4.64, spreading: true });
  });
  for (const [l, d, count] of [[19.62, 6.22, 5], [26.64, 4.36, 4]]) {
    for (let j = 0; j < count; j++) {
      const [x, z] = point(l + j * 0.73, d + 0.1 * Math.cos(j * 2.1));
      const h = 0.33 + 0.06 * Math.sin(j * 1.7);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.47, h, 0.42), x, STREET + h * 0.7, z, j);
      shadows.disc(x, STREET, z, 0.38, 0.68, 0.63);
    }
  }
  return [short, long];
}

// The parking aisle meets the slip lane just opposite the island.
// Stop the asphalt at both sides of a level, four-file apron and
// cut each approach to the brick course along its own side.
export function slipDrive(surfaces, mass, roads, loop, west, east) {
  const { downtown, borders, landings, clay, crossingBed, drains, shadows } = surfaces;
  const drive = roads.get(398987465);
  const [, start, end] = drive.pts;
  const { point, length } = edgeFrame(start, end);
  const half = drive.width / 2, rear = -1.36, toe = 1.76;
  landings.push({ at: (t, d) => point(rear + t, d), length: toe - rear, width: drive.width, files: 4 });
  const aisle = edgeFrame([-303, -537.23], start);
  crossingBed.shape([aisle.point(0, half), point(rear, half), point(rear, -half), aisle.point(0, -half)]);
  crossingBed.ribbon([point(toe), end], drive.width, false);
  const turn = Math.atan2(start[1] - end[1], end[0] - start[0]);
  const offset = ([x, z]) => ((x - start[0]) * (end[1] - start[1]) - (z - start[1]) * (end[0] - start[0])) / length;

  // The ramp beside the shop is oblique to the walk. Taper the
  // last two rows of flags to its side, clear of the crossing bars.
  const ramp = landings.find(l => l.crossing === 1303746796 && l.at(0, 0)[0] < -260);
  const head = point(2.6, 33.5);
  const link = edgeFrame(head, ramp.at(ramp.length / 2, -ramp.width / 2));
  const rampLink = { width: 2.4, length: link.length, at(t, d) {
    const a = point(2.6 - d, 33.5);
    const b = ramp.at(ramp.length * (0.5 - d / 2.4), -ramp.width / 2);
    return a.map((v, i) => v + (b[i] - v) * t / link.length);
  } };
  landings.push(rampLink);

  // Both shop branches stop at the back of the through flags.
  const branch = (shop, walk) => {
    const door = shop.point(shop.x, 0.08);
    const [u, v] = walk.at(0, 0);
    const along = (door[0] - u) * Math.cos(walk.turn) - (door[1] - v) * Math.sin(walk.turn);
    panels(downtown, [door, walk.at(along, -walk.half)], 2.18);
    const run = downtown.at(-1);
    run.endCut = 1 / Math.tan(walk.turn - run.turn);
    return run;
  };
  const first = downtown.length, mid = (rear + toe) / 2;
  flags(downtown, [head, point(2.6, 20.6), [-282.6, -538.15], point(mid, half)]);
  const approach = downtown.at(-1);
  approach.endCut = Math.tan(approach.turn - turn + Math.PI / 2);
  const shopDoor = branch(east, downtown[first]);
  displayWalk(surfaces, mass, east, shopDoor, ramp, rampLink, downtown[first + 1]);
  const verge = slipVerge(surfaces, mass, east);
  flags(downtown, [point(mid, -half), loop[2]]);
  const through = downtown.at(-1);
  through.startCut = Math.tan(through.turn - turn + Math.PI / 2);
  const door = branch(west, through);
  const beds = shopCourt(surfaces, mass, west, door, through,
    [point(rear, -half), aisle.point(aisle.length - 8.14, -half)]);
  const crossing = landings.find(l => l.crossing === 1294871612);

  for (const side of [1, -1]) {
    // The slip lane changes direction just inside the western turn.
    // Intersect each gutter with its own drive edge, then swing the
    // return between the two tangents, keeping the sill unobstructed.
    const road = roads.get(side > 0 ? 20590475 : 1217201564);
    const [a, b] = side > 0 ? road.pts.slice(-2).reverse() : road.pts.slice(1, 3);
    const edge = edgeFrame(a, b);
    const bank = t => edge.point(t, side * road.width / 2);
    const corner = (side * half - offset(bank(0))) * edge.length / (offset(b) - offset(a));
    const tip = bank(corner), radius = 2.12;
    const arc = Array.from({ length: 9 }, (_, i) => {
      const angle = i * Math.PI / 16;
      const along = bank(corner + radius * (1 - Math.cos(angle)));
      const back = point(-radius * (1 - Math.sin(angle)));
      return along.map((v, k) => v + back[k] - start[k]);
    });
    const tail = bank(edge.length);
    const curb = [point(toe, side * half), ...arc, tail];
    if (side > 0) curb.push(point(5.91, 34.34), ramp.at(ramp.length, -ramp.width / 2 - 0.36));
    else curb.push(point(9.08, -29.02), crossing.at(crossing.length, crossing.width / 2 + 0.48));
    banks(mass, borders, curb, 0, [side]);
    const { stations } = borders.at(-1);
    for (let i = 1; i < stations.length; i++) {
      const inlets = [];
      // Centre the sockets between the return and the crossing. Cut
      // the two adjacent gutter pours to the edges of the iron seat.
      const straight = i === arc.length + 1;
      if (straight || (side < 0 && i === stations.length - 1)) {
        const a = curb[i - 1], b = curb[i], run = edgeFrame(a, b);
        const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
        const centres = side > 0 ? [0.2, 0.8] : [0.5];
        for (const fraction of centres) {
          const inlet = [...run.point(run.length * fraction, -side * 0.47), turn];
          inletSeat(inlet, crossingBed, mass, shadows);
          inletApron(mass, [inlet[0], inlet[1], side > 0 ? turn : turn + Math.PI]);
          drains.push(inlet);
          inlets.push(inlet);
        }
      }
      forkPans(mass, stations[i - 1], stations[i], side, inlets);
    }
    crossingBed.shape([...arc, tip]);
    // Cover the old triangular strip of concrete where the slip lane
    // joins the wider carriageway. Fit the opposite bed to the ramp.
    const shoulder = side > 0
      ? [ramp.at(ramp.length, -ramp.width / 2), ramp.at(0, -ramp.width / 2),
        point(1.35, 33.5), point(1.35, 20.6)]
      : [crossing.at(crossing.length, crossing.width / 2), crossing.at(0, crossing.width / 2), loop[2]];
    clay.shape([...curb, ...shoulder, point(1.34, side * half)], side > 0 ? verge : beds);
  }
  return warningPanel(ramp.at(0, 0), ramp.at(ramp.length, 0), 0.86, 0);
}

// Align the warning panel to the straight lip, even on the skew
// island where the flags fan out from the opposite end.
function warningPanel(start, lip, setback, shift) {
  const { point, length } = edgeFrame(start, lip);
  return [...point(length - setback, shift), Math.atan2(lip[0] - start[0], lip[1] - start[1])];
}

// The footway loops around a triangular lawn between the slip lane
// and the divided boulevard. Both shoulders turn about the same nose.
export function slipIsland(surfaces, mass, corner, crossing) {
  const { downtown, borders, landings, grass, walks, clay, brick, crossingBed } = surfaces;
  const lip = edgeFrame(crossing[0], crossing[1]).point;
  const toe = (d, inset = 0) => lip(1.02 - inset, d);
  // Tangents to the two road edges, with a full stone of clearance
  // inside the radius for the brick edging.
  const nose = Array.from({ length: 13 }, (_, i) => {
    const angle = -2.316 - 2.704 * i / 12;
    return [-281.317 + 1.1 * Math.cos(angle), -521.079 + 1.1 * Math.sin(angle)];
  });
  const bank = [toe(1.78), [-260.6, -543.88], [-264.52, -538.09], ...nose,
    [-269.18, -523.78], [-247.08, -529.12]];
  banks(mass, borders, bank, 0, [1]);
  const { stations } = borders.at(-1);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    walks.shape([a(0), b(0), b(-0.42), a(-0.42)]);
    forkPans(mass, a, b, 1, []);
  }
  // Trim the two projecting tips of the flat road ribbons back to
  // the outer edge of the pan, leaving the walk across the end open.
  const cap = stations.slice(3, 3 + nose.length);
  crossingBed.shape([...cap.map(at => at(-0.42)), [-285, -517], [-293, -512.7],
    [-293, -517.5], [-286, -521.4], [-283, -523.2]]);

  // Centre both runs behind the curb and its brick course. The
  // short transverse flags close the loop before the verge narrows.
  const loop = [corner[0], [-255.95, -546.64], [-257.82, -545.45], stations[1](1.93),
    stations[2](1.93), [-274.66, -526.09], [-274, -524.27], stations.at(-2)(1.93)];
  grass.shape(loop);
  brick.ribbon([...loop, corner[0]], 4.8, false);
  // Turn the herringbone with both shoulders, right up to the
  // brick border around the transverse flags.
  clay.shape([...bank, corner[0], ...loop.slice(1).reverse(), [-254.62, -547.66],
    toe(-2.14, 0.54), toe(-2.14)]);
  const first = downtown.length;
  flags(downtown, [...loop, corner[0]]);

  // Flare the short link from the mitred outer edge of the walk to
  // the full width of the crossing. Keep the sill square to the paint.
  const [before, end, after] = downtown.slice(first, first + 3);
  const cut = turn => Math.tan((end.turn - turn) / 2) * end.half;
  const back = edgeFrame(end.at(-cut(before.turn), -end.half),
    end.at(end.length - cut(after.turn), -end.half));
  const length = edgeFrame(back.point(back.length / 2), toe(0)).length;
  landings.push({ length, width: 3.2, at(t, d) {
    const head = back.point((0.5 + d / 3.2) * back.length);
    if (t >= length - 0.3) return toe(d, length - t);
    const sill = toe(d, 0.3);
    return head.map((v, i) => v + (sill[i] - v) * t / (length - 0.3));
  } });
  // Move the surround towards the wider corner of the fan.
  return warningPanel(crossing[0], toe(0), 1.02, 0.61);
}

// The two crossings meet the triangular refuge at different angles.
// Keep each granite sill square to its ladder and fan the inner flags
// to the narrower walk between them.
export function boulevardRefuge(surfaces, mass, west, east, spur) {
  const { downtown, borders, landings, grass, clay, crossingBed, walks } = surfaces;
  const link = edgeFrame([-199.18, -520.48], [-194.62, -521.64]);
  flags(downtown, [link.point(0), link.point(link.length)]);
  const plates = [];
  const ramp = (lip, lane, side, shift) => {
    const { point } = edgeFrame(lip, lane);
    const head = d => link.point(side < 0 ? 0 : link.length, side * d * 0.75);
    // Two courses and a 30 cm sill. Put the first joint behind the
    // tactile panel before rotating the flags to meet the link.
    landings.push({ width: 3.2, length: 3.3, at(t, d) {
      if (t >= 3) return point(t - 3.3, d);
      const joint = point(-1.5, d + shift);
      const end = t < 1.5 ? head(d) : point(-0.3, d);
      return joint.map((v, i) => v + (end[i] - v) * Math.abs(t - 1.5) / 1.5);
    } });
    plates.push([...point(-0.9, shift / 2), Math.atan2(lane[0] - lip[0], lane[1] - lip[1])]);
    return d => point(0, side * d);
  };
  const left = ramp(west.at(-1), west.at(-2), -1, 0);
  const right = ramp(east[0], east[1], 1, -0.42);

  // Round the two shoulders of the boulevard curb. Each gutter pour
  // follows the stone mitres and ends outside the dropped openings.
  const front = [left(1.86), [-202.28, -522.21], [-201.58, -522.43],
    [-192.24, -524.79], [-191.39, -524.92], [-190.58, -524.81], right(2.04)];
  const flank = [right(-1.6), [-191.65, -520.31], [-192.36, -518.93],
    [-193.17, -514.07], [-193.49, -513.35], [-194.02, -512.98]];
  for (const bank of [front, flank]) {
    banks(mass, borders, bank, 0, [-1]);
    const { stations } = borders.at(-1);
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      walks.shape([a(0), b(0), b(-0.42), a(-0.42)]);
      forkPans(mass, a, b, -1, []);
    }
    crossingBed.shape([...bank, ...stations.slice().reverse().map(at => at(-2))]);
  }

  // Trim the flat sidewalk caps at the sills. The slip lane cuts
  // obliquely through the old boulevard shoulder on the outside.
  const entry = edgeFrame(west.at(-1), west.at(-2));
  const exit = edgeFrame(east[0], east[1]);
  crossingBed.shape([left(1.6), left(-1.6), entry.point(1, 2.62),
    entry.point(3, 2.62), entry.point(3, -1.6)]);
  crossingBed.shape([exit.point(0, -1.6), right(2.04), front.at(-2), exit.point(0, 3.56),
    exit.point(3, 3.56), exit.point(3, -1.6)]);

  // The short diagonal branch has a flush end beside the grass.
  // Keep the brick surround clear of the through walk.
  const branch = edgeFrame([-201.61, -518.55], spur[2]);
  flags(downtown, [branch.point(0), spur[2]], 2.2);
  const tip = d => branch.point(branch.length, d);
  crossingBed.shape([flank.at(-1), tip(1.1), tip(-1.1), branch.point(branch.length + 1.4, -1.52),
    branch.point(branch.length + 1.4, 2.48), tip(2.48)]);
  crossingBed.shape([left(-1.6), branch.point(0, -1.1), tip(-1.1),
    tip(-2.1), branch.point(0, -2.1)]);
  const lawn = [[-199.36, -518.84], [-193.38, -520.33], [-192.94, -519.86],
    [-193.83, -514.74], [-194.44, -514.42]];
  grass.shape(lawn);
  clay.shape([...front, ...flank, tip(1.1), branch.point(0, -1.1), left(-1.6)], [lawn]);
  return plates;
}

// The west fork, shop corners, split carriageways and Salter share
// the same warning panels at the street ends of the crossings.
const ramps = new Set([
  1304305177, 1304305178, 1304305179, 1304306980,
  1272226387, 1294871611, 1294871612, 1294871613,
  1303748458, 1303748460, 1303756587, 1303756589, 1303756592,
]);

export function boulevardRamps({ landings }) {
  const plates = [];
  for (const { crossing, at, length } of landings) {
    if (!ramps.has(crossing)) continue;
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    // Set the seats back on the diagonal approaches. The short
    // inside corner between the two shop crossings stays flush.
    if (crossing === 1294871611 && x < -325) continue;
    let setback = 1.15, shift = 0;
    if (crossing === 1272226387) {
      setback = 1.72;
      if (x < -330) shift = 0.2;
    } else if (crossing === 1294871611) shift = 0.8;
    else if (crossing === 1303756592 && x < -10) shift = -0.22;
    plates.push([...at(length - setback, shift), Math.atan2(u - x, v - z)]);
  }
  return plates;
}

// East of Salter the garden paths meet three different tangents.
// Cut each last flag to the back of the brick edging, leaving the
// boulevard's paired files and centre score intact through the tees.
function courtFlags({ downtown, salterEnds }, runs) {
  for (const [from, toe] of salterEnds.branches) {
    const axis = edgeFrame(from, toe);
    const at = (t, d) => axis.point(axis.length + t, d);
    const turn = Math.atan2(from[1] - toe[1], toe[0] - from[0]);
    for (const run of runs) {
      const [x, z] = run.at(0, -run.half);
      const dx = toe[0] - x, dz = toe[1] - z;
      const skew = turn - run.turn;
      const length = (dx * Math.sin(run.turn) + dz * Math.cos(run.turn)) / Math.sin(skew);
      const along = dx * Math.cos(run.turn) - dz * Math.sin(run.turn) + length * Math.cos(skew);
      if (!(length > 0 && along >= 0 && along <= run.length)) continue;
      downtown.push({ at, length, half: 1.45 / 2, turn, endCut: -1 / Math.tan(skew) });
      break;
    }
  }
}

// The median changes width on either side of Salter. Return the kerbs
// around its two noses, leaving the pedestrian cut level with the road.
export function salterWalk(roads, path, surfaces, mass) {
  const { downtown, grass, brick, borders, landings } = surfaces;
  const east = roads.get(20599949), chapel = roads.get(47972535);
  const westWalk = path(1303756590);
  const frontage = [[-111, -543.14], [-68, -554.23]];
  flags(downtown, [westWalk[2], ...frontage, [-29, -564.42], [-24.96, -565.49], westWalk[0]]);
  const firstRow = downtown.length;
  flags(downtown, [path(1303756592).at(-1), [0.38, -571.98], [24, -578.9],
    path(1304456993)[1], ...path(1304464028).slice(1, 3)]);
  courtFlags(surfaces, downtown.slice(firstRow));
  const westBank = [[-111, -548.88], [-25.11, -571.1]];
  banks(mass, borders, westBank, east.width, [-1]);
  salterCourt(surfaces, mass, edgeFrame(...frontage));
  const bank = edgeFrame(east.pts[2], east.pts[3]);
  const rowBank = [bank.point(9.42, -east.width / 2), bank.point(bank.length, -east.width / 2)];

  // Keep the narrow chapel walk clear of the brick piers, turning
  // the flags in at the last mapped door before the survey edge.
  const firstFlag = downtown.length;
  flags(downtown, [...path(1303756588).slice(0, 2), [26, -606.66], [50, -612.91]], 1.92);
  const run = edgeFrame(chapel.pts.at(-1), chapel.pts.at(-2));
  const far = run.point(78, chapel.width / 2 + 2.72);
  flags(downtown, [[50, -612.91], [57.4, -614.27], far], 1.92);

  grass.shape([[-158, -541.44], [-158, -543.28], [-28.61, -577.76],
    [-26.72, -577.08], [-27.68, -575.14]]);
  grass.shape([[-5.36, -581.12], [-6.59, -582.3], [-6.14, -584.89],
    [-4.91, -585.96], [80, -608.59], [80, -604.81]]);
  grass.shape([[-163, -529.33], [-119, -540.53], [-38, -560.55],
    [-32, -560.18], [-37, -557], [-131, -531.57], [-160, -525.55]]);
  grass.shape([[0, -569.98], [86, -593.46], [96, -594.08],
    [80, -587.63], [7, -567.23]]);
  // A pair of opposing ramps across the median. Align the warning
  // panels with the crossing direction, including the slight skew.
  // Continue the four narrow files across both halves of the refuge.
  for (const landing of landings) if (landing.crossing === 1303756589) landing.files = 4;
  const [, a, b] = path(1303756589);
  const { point } = edgeFrame(a, b);
  const plates = [];
  const ends = [5.53, 9.78];
  salterCorners(surfaces, mass, point, ends, { westBank, width: east.width, rowBank }, downtown.slice(firstFlag));
  for (const end of ends) {
    const f = edgeFrame(point(7.65), point(end));
    landings.push({ at: f.point, length: f.length, width: 3.2, files: 4 });
    const [x, z] = f.point(0), [u, v] = f.point(f.length);
    plates.push([...f.point(f.length - 0.95), Math.atan2(u - x, v - z)]);
  }
  brick.shape([[-31.48, -594.85], [-27.22, -588.25], [-16.3, -592.12], [-18.88, -598.26]]);
  brick.shape([[-15.55, -598.55], [-11.03, -588.04], [1.52, -592.15], [-1.8, -601.36]]);
  return plates;
}
