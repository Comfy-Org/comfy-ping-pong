import { carriageway } from '../../shared/Carriageway.js';
import { FRONTAGE as t } from '../materials.js';
import { tube } from './NauticusSteel.js';
import { banks } from '../props/WalkRuns.js';
import { paintLadder } from '../props/SaintPaulsCrossings.js';
import { edge, edgeFrame } from './Frontage.js';

// Keep both crossing tangents and the quay junction on the survey.
// Each end of the island uses the same stations for turf, road and kerb.
export function museumLoop(pts) {
  const steps = 5;
  const north = carriageway([edgeFrame(pts[3], pts[2]).point(6), ...pts.slice(3, 8),
    edgeFrame(pts[7], pts[8]).point(6)], 0, { steps }).points.slice(steps, -steps);
  const south = carriageway(pts.slice(8), 0, { steps }).points.slice(steps);
  return { north, south, branch: 3 * steps, loop: [...pts.slice(0, 3), ...north, pts[8], ...south] };
}

// Meet both legs of the museum loop squarely at the grass island. At
// an oblique lane the painted span must include the skew of the kerbs.
function dropOffWalk({ pts, width }, { crossingBed, bars }, mass, pave) {
  const z = 818;
  const at = (x, offset) => [x, z + offset];
  function crossing(i) {
    const [x, y] = pts[i], [u, v] = pts[i + 1];
    const slope = (u - x) / (v - y);
    const line = h => [x + (h - y) * slope, h];
    const half = width / 2 * Math.hypot(1, slope);
    const mid = line(z)[0];
    paintLadder(crossingBed, bars, at, 4, mid - half, mid + half);
    return { line, left: at(mid - half, 0), right: at(mid + half, 0) };
  }
  const east = crossing(2), west = crossing(7);
  pave([[-374.6, z], west.left], 4);
  pave([west.right, east.left], 4);
  pave([east.right, [-337, z]], 4);

  // Break the outer kerb at the quay road and the drive mouth. Keep
  // the ends down on both sides of the refuge and the brick fan.
  const curb = (points, sides) => banks(mass, [], points, width, sides);
  const { north, south, branch } = museumLoop(pts);
  const start = east.line(z - 5), end = west.line(z - 5);
  curb([start, ...north, end], [1]);
  // Leave a full lane open at the branch to the ship.
  curb([start, ...north.slice(0, branch - 1)], [-1]);
  curb([...north.slice(branch + 2), end], [-1]);
  curb([east.line(z + 5), pts[2], edgeFrame(pts[2], pts[1]).point(22)], [1]);
  curb(south.slice(0, -2), [-1]);
  curb([west.line(z + 4), pts[8], ...south, pts[2], east.line(z + 5)], [1]);
}

// Paired steel rails on the outside of the two pier legs only. Leave
// both ends and the full turning platform open to the boarding spur.
function pierRails(mass, { pts, width }) {
  for (const i of [0, 2]) {
    const { band, length } = edge(mass, pts[i], pts[i + 1]);
    const d = width / 2;
    const start = i ? 2.3 : 3.4, end = length - (i ? 3.4 : 2.3);
    band(start - .15, end + .15, 0, .095, d + .08, t.slate, d - .22);
    const n = Math.ceil((end - start) / 2.2);
    for (let j = 0; j <= n; j++) {
      const x = start + j * (end - start) / n;
      band(x - .065, x + .065, 0, 1.08, d, t.slate, d - .13);
      band(x - .13, x + .13, 0, .17, d + .015, t.windows[1], d - .17);
    }
    for (const y of [.51, 1.02]) band(start, end, y, y + .075, d, t.silver, d - .12);
  }
}

// The short spur ends at the hull. Start the companionway beyond
// the turning platform, outside the three walkable legs of the pier.
function boardingStair(mass, { pts, width }) {
  const { point, length } = edgeFrame(...pts);
  const toe = 2.1, head = length + .18, top = 8.84, half = width / 2 - .41;
  const step = (a, b, base, y, tone) => mass.block(
    [point(a, half), point(b, half), point(b, -half), point(a, -half)],
    { base, top: y, tone, roof: tone, edges: false, soffit: true });
  for (let j = 1; j <= 36; j++) {
    const x = toe + (head - toe) * j / 36, y = top * j / 36;
    step(x - .24, x + .035, y - .082, y, t.windows[1]);
    step(x - .25, x - .21, y - .065, y + .008, t.precast);
  }
  step(head, head + 1.15, top - .19, top, t.windows[1]);
  for (const d of [-half, half]) {
    const a = point(toe, d), b = point(head, d);
    tube(mass, a, 0, b, top, .164, t.slate);
    for (const y of [.51, 1.06]) {
      tube(mass, a, y, b, top + y, .054, t.silver);
      tube(mass, b, top + y, point(head + 1.1, d), top + y, .054, t.silver);
    }
    const end = point(head + 1.1, d);
    tube(mass, end, top, end, top + 1.08, .051, t.paint[1]);
    for (let j = 0; j <= 6; j++) {
      const p = point(toe + (head - toe) * j / 6, d);
      tube(mass, p, top * j / 6, p, top * j / 6 + 1.08, .051, t.paint[1]);
    }
  }
}

// Weathered rubbing strips and capped dolphins on the outside, with
// dark collars at the waterline. Keep the centre of the slip open.
function pierEdge(mass, { pts, width }, shadows, street) {
  for (let i = 0; i < 3; i++) {
    const { point, band, length } = edge(mass, pts[i], pts[i + 1]);
    const d = width / 2;
    const a = i === 0 ? 2.5 : 0, b = i === 2 ? length - 2.5 : length;
    band(a, b, 0, .12, d, t.masonry[2], d - .18);
    for (let x = a + (i === 1 ? 3.2 : 1.1); x < b; x += 5) {
      const p = point(x, d - .04);
      tube(mass, p, 0, p, 1.34, .205, t.bronze, .196, 10);
      for (const y of [.1, .81, 1.16]) tube(mass, p, y, p, y + .09, .222, t.slate, .222, 10);
      tube(mass, p, 1.34, p, 1.49, .22, t.lintel, .045, 10);
      shadows.disc(p[0], street, p[1], .23, .36, .58);
    }
    // Tie the inner edge of the U together with a kick rail and
    // stainless wires. The spur is on the opposite side of the turn.
    const start = i === 0 ? a : 2.05, end = i === 2 ? b : length - 2.05;
    const rail = x => point(x, .09 - d);
    band(start, end, 0, .11, .19 - d, t.slate, -d);
    for (const h of [.34, .66, 1.06]) {
      tube(mass, rail(start), h, rail(end), h, h === 1.06 ? .062 : .021, t.silver);
    }
    const count = Math.ceil((end - start) / 2.25);
    for (let j = 0; j <= count; j++) {
      const p = rail(start + (end - start) * j / count);
      tube(mass, p, .1, p, 1.08, .053, t.slate);
    }
  }
}

export function museumQuay({ dropOff, pier, boardingSpur }, avenues, { mass, shadows, street }, pave) {
  dropOffWalk(dropOff, avenues, mass, pave);
  pierRails(mass, pier);
  pierEdge(mass, pier, shadows, street);
  boardingStair(mass, boardingSpur);
  // Keep trunks on the grass, off the through path and clear of the
  // entrance sightline across the narrow waist of the island.
  const shade = [[-353, 804], [-357, 812], [-358, 825], [-370, 855], [-376, 866], [-370, 875]];
  shade.forEach(([x, z], i) => {
    avenues.trees.push({ id: -51200 - i, at: [x, z], size: .97 + .09 * (i % 3), spreading: true });
    shadows.disc(x, street, z, 1.04, .78, .48, 16);
  });
}
