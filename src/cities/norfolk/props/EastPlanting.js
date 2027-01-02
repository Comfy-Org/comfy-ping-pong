import { IcosahedronGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { sideDoorStation } from '../landmarks/ChurchPanels.js';
import { postalBays } from '../landmarks/PostalHall.js';
import { seat } from './DukeWalk.js';
import { edgeFrame } from '../landmarks/Frontage.js';

// Short hedges separated by the doors, tree wells and drive cuts. Offsets
// are to the centre of the bed, measured from the same faces as the walks.
export function eastPlanting(plan, mass, shrubs, shadows, lobby, chapel, gable, church, [worksWall, worksWing],
  { reunion, reunionPaths, garden, postalWall, trees, aisleWalk, courts, landings }) {
  const row = (frame, start, end, offset, edging = true) => {
    const { point } = frame;
    const rim = (l, r, d) => [point(l, offset + d), point(r, offset + d),
      point(r, offset - d), point(l, offset - d)];
    if (edging) {
      mass.block(rim(start, end, 0.71), { top: 0.18, tone: t.cornice, edges: false });
      mass.block(rim(start - 0.03, end + 0.03, 0.74), { base: 0.18, top: 0.24, tone: t.precast, edges: false });
    }
    const base = edging ? 0.24 : 0;
    mass.block(rim(start + 0.12, end - 0.12, 0.59), { base, top: base + 0.03, tone: t.bronze, edges: false });
    const n = Math.max(2, Math.ceil((end - start) / 0.81));
    for (let j = 0; j < n; j++) {
      const [x, z] = point(start + 0.54 + (end - start - 1.08) * j / (n - 1), offset + 0.064 * Math.sin(j * 2));
      const h = 0.39 + Math.sin(2.4 * x + z) * 0.072;
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.59, h, 0.53), x, STREET + base + h * 0.64, z, x);
      shadows.disc(x, STREET, z, 0.35, 0.91, 0.72);
    }
  };
  // Break the low foundation beds at the works piers. Keep the
  // loading side open and stop short of the turn onto Church.
  row(worksWall, 1.42, worksWall.length - 1.06, -1.37, false);
  for (const [l, r] of [[1.03, 8.42], [10.14, 17.54], [19.26, 25.2]]) {
    row(worksWing, l, r, -1.37, false);
  }

  // St John's has two clipped beds flanking the pale entrance,
  // then a deeper planted strip along the nave, inside the drive.
  const bute = plan.buildings.find(b => b.id === 407247329).ring;
  const porch = edgeFrame(bute[13], bute[14]);
  row(porch, 2.67, 6.14, 0.83, false);
  row(porch, 15.36, 18.96, 0.83, false);
  // Two clipped beds on the curb side of the brick walk. Leave
  // the centre open opposite the steps and both ends at the drives.
  row(porch, 3.68, 7.64, 5.15, false);
  row(porch, 13.78, 17.74, 5.15, false);
  const nave = edgeFrame(bute[18], bute[19]);
  row(nave, 0.72, 14.38, 1.26, false);
  row(nave, 14.96, 17.69, 1.26, false);

  // The long rear lawn at Reunion has low beds under the windows.
  // Break them either side of the entrance and the recessed porches.
  const rear = edgeFrame(reunion[4], reunion[5]);
  for (const [a, b] of [[1, 7.8], [11.7, 18.4], [25.3, 31.7], [35.8, 43.2]]) {
    row(rear, a, b, 1.54, false);
  }

  // Break the low beds opposite the entry and before each lantern.
  // Infer the seating bays from the space behind the transit flags.
  const { bank, transit } = reunionPaths;
  for (const [a, b] of [[3.1, 8.4], [10.6, 14.83], [27.1, 34.6], [36.8, 40.8]]) {
    row(bank, a, b, -5.61, false);
  }
  const { point } = transit;
  const [x0, z0] = point(0), [x1, z1] = point(1);
  const turn = Math.atan2(z0 - z1, x1 - x0);
  for (const t of [4.2, 23.1]) {
    landings.push({ width: 3.66, length: 2.14, files: 3, at: (s, d) => point(t - d, 1.2 + s) });
    seat(mass, point, t, 2.63);
    const [x, z] = point(t, 2.63);
    shadows.pad(x, STREET, z, 1.88, 0.64, turn, 0.28, 0.55);
  }

  // Carry the foundation planting round the court, leaving breaks
  // beneath the projecting balconies. The short garden terraces sit
  // square to their own door bays and stop inside the lawn.
  const court = i => edgeFrame(reunion[i], reunion[i + 1]);
  const inner = court(8), side = court(1);
  const terrace = (wall, x, width, length) => {
    landings.push({ length, width, files: 3, at: (t, d) => wall.point(x - d, t + 0.08) });
  };
  terrace(inner, 11, 4.52, 3.52);
  terrace(side, 14.3, 3.64, 2.63);
  terrace(side, 27.3, 3.64, 2.63);
  for (const [wall, intervals] of [
    [court(6), [[0.91, 8.92], [10.08, 13.51]]],
    [court(7), [[2.39, 7.85], [9.06, 17.77]]],
    [inner, [[2.39, 8.23], [13.78, 20.58]]],
    [side, [[5.31, 11.95], [16.65, 25.01], [29.6, 32.85]]],
    [court(3), [[0.98, 8.12], [13.15, 20.86]]],
  ]) {
    for (const [l, r] of intervals) row(wall, l, r, 1.32, false);
  }
  trees.push({ id: 13907530820, at: inner.point(15.4, 8.06), size: 0.81, clearance: 3.7 });

  // Recess the seats under the two eastern trees at Origin Circle.
  // Keep both files of the garden walk clear in front of the pads.
  const { link, west } = garden;
  for (const x of [6.4, link.length - 9.4]) {
    landings.push({ width: 3.8, length: 2.32, files: 3, at: (s, d) => link.at(x - d, link.half + s) });
    seat(mass, link.at, x, link.half + 1.61);
    const [u, v] = link.at(x, link.half + 1.61);
    shadows.pad(u, STREET, v, 1.88, 0.64, link.turn, 0.28, 0.55);
    row({ point: link.at }, x - 2.42, x + 2.42, link.half + 3.17, false);
  }
  // Follow the straight arcade past the bend in the access lane.
  row(west, 15.82, 19.67, 3.58, false);
  row(west, 20.98, 26.12, 3.58, false);

  // Set the beds between porch pairs on the two Lincoln courts.
  // Leave the rain shoes clear and shorten the beds on the Olney row.
  for (const { court, pairs, green } of courts) {
    const half = pairs.length === 2 ? 1.36 : 2.54;
    for (let j = 1; j < pairs.length; j++) {
      const mid = (pairs[j - 1] + pairs[j]) / 2;
      row(court, mid - half, mid + half, 1.62, false);
    }
    if (!green) continue;
    // Two seats face the long court from the tree side of the walk.
    // The first slips past the nearer trunk, the second sits in front.
    for (const t of [17.1, 35.6]) {
      landings.push({ width: 3.12, length: 2.04, files: 3, at: (s, d) => green.at(t - d, green.half + s) });
      const depth = green.half + 1.43;
      seat(mass, green.at, t, depth);
      const [x, z] = green.at(t, depth);
      shadows.pad(x, STREET, z, 1.88, 0.64, green.turn, 0.28, 0.55);
    }
  }

  // Two low, unedged hedges on the Lincoln lawn, clear of both
  // the court turns and the full width of the end walk.
  row(gable, 0.5, gable.length / 2 - 1.55, 4.36, false);
  row(gable, gable.length / 2 + 1.55, gable.length - 0.5, 4.36, false);

  // Low planting on the loading side of the service walk. Leave
  // the centre of the pocket clear for the staked tree.
  row(postalWall, -9.08, -5.76, -0.91, false);
  row(postalWall, -8.62, -5.52, 1.98, false);

  // Return the hedge into the half-bay and along the brick end wall.
  // Stop short of the column bases and keep both landings clear.
  const { left, start, right, projection } = postalBays(lobby.length);
  for (const [a, b] of [[left + 0.22, start - 0.37], [3.6, 14.7], [15.3, 27],
    [42.4, right - 0.6]]) row(lobby, a, b, 1.21);
  row(lobby, right + 0.6, right + 4.53, projection + 0.91, false);
  // Keep the beds on either side of the main landing and beneath
  // the window beside the shorter wing's new path.
  const portal = edgeFrame(chapel[5], chapel[6]);
  const wing = edgeFrame(chapel[3], chapel[4]);
  row(wing, 3.46, wing.length - 0.58, 1.06, false);
  row(edgeFrame(chapel[4], chapel[5]), 2.05, 7.6, 0.98, false);
  for (const a of [0.56, 8.19]) row(portal, a, a + 3.58, 1.03, false);
  const block = plan.buildings.find(b => b.id === 1390753087).ring;
  const entry = edgeFrame(block[9], block[10]);
  for (const x of [1.91, entry.length - 1.91]) row(entry, x - 0.93, x + 0.93, 4.16, false);
  // Short mulched beds beneath the Bute windows. Set these back from
  // the corner so the last Church bed has a clear return to the door.
  const end = edgeFrame(block[0], block[1]);
  for (const [a, b] of [[0.76, 5.95], [6.64, 12.72], [13.49, 20.8], [21.52, end.length - 0.61]]) {
    row(end, a, b, 1.03, false);
  }
  const avenue = edgeFrame(block[10], block[0]);
  const door = sideDoorStation(avenue.length);
  for (const [a, b] of [[11, 19], [26, 36], [49, 57], [68, 79], [89, door - 1.83]]) row(avenue, a, b, 1.23);
  row(avenue, door + 2.28, avenue.length - 0.26, 1.01, false);

  // Break the foundation planting at the Church doors and below
  // each balcony stack. Leave the splayed stone approach clear.
  for (const [a, b] of [[10, 13.64], [14.38, 20], [20.67, 25.32], [36.8, 41], [41.68, 46.18]]) {
    row(church, a, b, 1.22, false);
  }

  // Short low beds face the lights across the Fenchurch aisle walk.
  // Leave the noses open for drivers and stop before the mulch rings.
  for (const i of [1, 2]) {
    const run = aisleWalk[i];
    const centre = run.length / 2 + (i === 1 ? 2.1 : -2.1);
    row(run, centre - 1.59, centre + 1.59, i === 1 ? -2.23 : 2.23, false);
  }

  // Low planting around the Fenchurch bend. Split at the path from
  // the parking aisles, and leave the Mariner sight triangle clear.
  for (const [a, b] of [
    [[471, 204], [470, 213]], [[467, 224], [466, 230]],
    [[464, 260], [463, 268]], [[481, 327], [478, 335]], [[471, 349], [468, 355]],
  ]) {
    const verge = edgeFrame(a, b);
    row(verge, 0, verge.length, 0, false);
  }
}
