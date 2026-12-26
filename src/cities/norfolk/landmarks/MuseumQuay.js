import { FRONTAGE as t } from '../materials.js';
import { banks } from '../props/WalkRuns.js';
import { paintLadder } from '../props/SaintPaulsCrossings.js';
import { edge, edgeFrame } from './Frontage.js';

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
  const north = [east.line(z - 5), ...pts.slice(3, 8), west.line(z - 5)];
  curb(north, [1]);
  curb(north.slice(0, 4), [-1]);
  curb([east.line(z + 5), pts[2], edgeFrame(pts[2], pts[1]).point(19)], [-1]);
  curb([east.line(z + 5), pts[2], pts[1], ...pts.slice(9, 14).reverse()], [-1]);
  curb([west.line(z + 4), ...pts.slice(8, 10)], [1]);
  curb(pts.slice(9, 14), [-1]);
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

export function museumQuay({ dropOff, pier }, avenues, { mass, shadows, street }, pave) {
  dropOffWalk(dropOff, avenues, mass, pave);
  pierRails(mass, pier);
  // Keep trunks on the grass, off the through path and clear of the
  // entrance sightline across the narrow waist of the island.
  const shade = [[-353, 804], [-357, 812], [-358, 825], [-370, 855], [-376, 866], [-370, 875]];
  shade.forEach(([x, z], i) => {
    avenues.trees.push({ id: -51200 - i, at: [x, z], size: .97 + .09 * (i % 3), spreading: true });
    shadows.disc(x, street, z, 1.04, .78, .48, 16);
  });
}
