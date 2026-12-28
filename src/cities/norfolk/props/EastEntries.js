import { edgeFrame } from '../landmarks/Frontage.js';
import { postalBays } from '../landmarks/PostalHall.js';
import { gutterPans } from './ChurchVerges.js';
import { eastGutter } from './EastCorners.js';
import { banks } from './WalkRuns.js';

// Continue the two existing walks across the postal parking aisle.
// Measure from the lobby wall so both dropped ends face the same
// opening, clear of the parking stops and the tree island.
export function postalWalk(mass, avenues, lobby, wall, pave, shadows, drains) {
  const { bars, borders, crossingBed } = avenues;
  const { point, length } = lobby;
  const aisle = [point(34.82, 12.68), point(34.68, 19.32)];
  // Turn the two landings across the approach under the hood. Run
  // from the shared pier out to the jambs so the clearance around
  // each end stays inside the brick apron, clear of the parking aisle.
  const { pitch, centre } = postalBays(length);
  for (const side of [-1, 1]) {
    const run = edgeFrame(point(centre, 2.59), point(centre + side * pitch, 2.59));
    avenues.landings.push({ at: run.point, length: run.length, width: 4.52, files: 3 });
  }
  crossingBed.ribbon(aisle, 2.7, false);
  bars.stripes(aisle, 2.7, 0.54, 0.61);
  const [a, b] = aisle;
  const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);

  // Roll the curb around both ends of the brick apron. Keep a
  // straight, flush route from the two sets of doors to the crossing.
  for (const side of [-1, 1]) {
    const at = (x, d) => point(34.8 + x * side, d);
    banks(mass, borders, [point(side < 0 ? 0.5 : length - 0.5, 6), at(2.94, 6),
      at(2.52, 6.11), at(2.18, 6.43), at(2.05, 6.85), at(2.05, 11.83),
      at(1.78, 12.48), at(1.43, 12.68)], 0, [side]);
  }
  // Turn the lawn edge back towards Church without crossing the
  // through sidewalk or the narrow drive beside the approach.
  banks(mass, borders, [point(35.79, 34.97), point(36.15, 21.24), point(36.32, 20.39),
    point(36.81, 19.65), point(37.54, 19.18), point(38.39, 19.01), point(66, 18.8)], 0, [1]);

  // A single file of flags behind the service stalls, with both
  // ends open to the existing apron.
  pave([wall.point(0, 1.72), wall.point(wall.length + 2.1, 1.72)], 2.1);
  const bank = [wall.point(0.48, 3.14), wall.point(wall.length - 0.48, 3.14)];
  banks(mass, borders, bank, 0, [-1]);
  const first = drains.length;
  eastGutter(avenues, mass, shadows, drains, bank[0], bank[1], -1, 0);
  gutterPans(mass, bank, -1, 0, drains.slice(first));
  return [[...point(34.8, 11.78), turn], [...point(34.65, 20.19), turn]];
}

// The entry faces the short side of the corner tower. Carry a full
// width of flags from its centre doors to the angled public walk.
export function apartmentWalk(mass, { brick, grass, borders }, ring, pave) {
  const { point, length } = edgeFrame(ring[9], ring[10]);
  const x = length / 2;
  brick.shape([point(0), point(length), point(14.7, 1.2), point(14.7, 6.3),
    point(10.1, 10.9), point(0, 9.8)]);
  pave([point(x, 0.08), point(x, 10.3)], 3.44);
  for (const s of [-1, 1]) {
    const at = (t, d) => point(x + s * t, d);
    const bed = [at(5.27, 2.84), at(2.57, 2.84), at(2.17, 3.24),
      at(2.17, 6.62), at(2.81, 7.26), at(5.27, 7.26)];
    grass.shape(bed);
    // Meet the lowered end cuts at the middle of the outside edge.
    const joint = at(5.27, 5.05);
    banks(mass, borders, [joint, ...bed, joint], 0, [s]);
  }
}

// A single walk turns the two public faces of the corner building.
// Both door branches end at the centre of the glazed pair. The longer
// leg ties into the service court behind the shops, clear of the drive.
export function marinerWalk(mass, { borders, brick }, ring, pave) {
  const front = edgeFrame(ring[0], ring[1]), side = edgeFrame(ring[1], ring[2]);
  const bend = [front.point(front.length, 2.28), side.point(0, 2.28)];
  pave([[432.22, 320.72], [431.26, 330.58], [429.28, 332.42], bend[0],
    [411.74, 329.87], bend[1], [413.66, 310.79], [415.71, 307.34], [425.82, 308.52]], 2.04);
  for (const [wall, x] of [[front, front.length - 3.13], [side, 3.13]]) {
    pave([wall.point(x, 0.1), wall.point(x, 1.47)], 2.65);
  }
  // Return the curb towards the service lane. Stop before the flush
  // apron on Mariner and leave the southern tip of the loop open.
  const bank = [[409.27, 308.14], [409.05, 315.89], [409.99, 328.61], [411.82, 336.49]];
  banks(mass, borders, bank, 0, [1]);
  // Carry the brick to the back of the curved curb along the entire
  // bend, including the wedge where the sidewalk turns away from it.
  brick.shape([[410, 307], [444, 310], [434, 343], [414, 347], ...bank.slice().reverse()]);
}
