import { edgeFrame } from './landmarks/Frontage.js';
import { banks, panels } from './props/WalkRuns.js';

const plume = 81975320, atlantic = 807445342;

// Both ways approach the library on the same side of their centre
// lines. Hold the opposite gutter fixed while the library side narrows
// around the forecourt. Carry the two original junctions through.
const south = [[-103.34, 741.84], [-96.22, 741.31], [-83.23, 740.4],
  [-78.77, 740.04], [-62.4, 739.01], [-53.2, 737.36], [-44.17, 735.32],
  [-34.96, 734.56], [-12.48, 732.94], [-9.1, 732.74]];
const west = [[-4.52, 734.36], [-3.18, 738.5], [4.27, 761.34], [12.91, 788.01],
  [17.49, 802.06], [23.84, 822.63], [26.76, 831.31], [27.5, 833.96]];

export function libraryRoad(r, kerbs, roadway) {
  if (r.id !== plume && r.id !== atlantic) return false;
  const pts = r.pts, side = r.id === plume ? 1 : -1;
  const run = r.id === plume ? pts.slice(4, 9) : pts.slice(0, 4);
  const gutter = r.id === plume ? south : west.slice().reverse();
  // A half-width ribbon on the far side, with the same centre seam
  // under the asymmetric half. Overlap at each change of bearing.
  for (const [layer, lip] of [[kerbs, 0.28], [roadway, 0]]) {
    if (r.id === plume) {
      layer.ribbon(pts.slice(0, 5), r.width + 2 * lip, false);
      layer.ribbon(pts.slice(8), r.width + 2 * lip, false);
    } else layer.ribbon(pts.slice(3), r.width + 2 * lip);
    for (let i = 1; i < run.length; i++) {
      const { point, length } = edgeFrame(run[i - 1], run[i]);
      layer.shape([point(-0.17, side * (r.width / 2 + lip)), point(length + 0.17, side * (r.width / 2 + lip)),
        point(length + 0.17, -0.13 * side), point(-0.17, -0.13 * side)]);
    }
    layer.shape([...run, ...gutter.slice().reverse()]);
    if (lip) layer.ribbon(gutter, 2 * lip, false);
  }
  return true;
}

export function libraryWalk(plan, { walks, downtown, borders, brick, landings }, mass, kerbs, asphalt) {
  const path = id => plan.paths.find(p => p.id === id).pts;
  const ring = plan.buildings.find(b => b.id === 407402672).ring;
  const pave = (pts, width) => {
    walks.ribbon(pts, width, false);
    const first = downtown.length;
    panels(downtown, pts, width);
    for (let i = first; i < downtown.length; i++) downtown[i].promenade = true;
  };
  const curb = (line, side) => {
    banks(mass, borders, line, 0, [side]);
    kerbs.ribbon(line, 0.58, false);
  };
  // Plume. Leave both the arcade crossing and the Atlantic corner
  // level. A brick fan reaches the inset wall behind the glass forum.
  brick.shape([...south, [-4.35, 733.76], ring[13], ...ring.slice(8, 13).reverse(),
    ...ring.slice(0, 8).reverse(), [-62.86, 743.23], [-97.81, 744.83], [-103.34, 744.9]]);
  curb(south.slice(0, 3), -1);
  curb(south.slice(3), -1);
  const front = path(611709207);
  pave([[-102.75, 743.63], ...front.slice(7, 10), ...front.slice(11)], 2.53);
  const [gate, entrance] = path(611709208);
  const axis = edgeFrame(gate, entrance);
  const at = (s, d) => axis.point(s + 1.28, d * (1 + 0.54 * s / axis.length));
  landings.push({ at, length: axis.length - 1.28, width: 4.16, files: 3 });
  const door = edgeFrame(ring[0], ring[1]);
  pave([[-53.21, 739.22], door.point(door.length / 2)], 3.65);
  pave([[-20.93, 735.33], [-20.82, 740.97]], 3.62);

  // Atlantic. The garage entrance interrupts the raised edge, but
  // its paved apron carries the through walk over the driveway.
  brick.shape([...west.slice(0, 6), [15.2, 829.92], [0.46, 785.84], ring[14], ring[13]]);
  curb(west.slice(1, 4), -1);
  curb(west.slice(4, 6), -1);
  pave(path(611709212), 2.68);
  const throat = [[2.27, 790.95], [13.68, 787.87], [17.84, 801.97], [6.79, 804.02]];
  walks.shape(throat);
  kerbs.ribbon([throat[0], throat[1]], 0.41, false);
  kerbs.ribbon(throat.slice(2), 0.41, false);

  // Return the curb around Main between the two crosswalks,
  // leaving a flush landing at either end of the curve.
  const turn = [west[5], [25.14, 826.76], [25.26, 828.04], [25.03, 829.58],
    [24.46, 830.96], [23.29, 832.28], [22.1, 833.19], [20.89, 833.69], [13.95, 837.56]];
  asphalt.shape([...turn, [19.17, 841.2], [32.13, 836.15], [28.21, 824.35]]);
  walks.shape([...turn, [14, 830], [13, 828], [19, 819]]);
  curb(turn.slice(2, 7), -1);
  const main = [[-97, 857.95], [-76.8, 858.16], [-72.08, 858.15], [-61.24, 858.19],
    [-44.98, 856.12], [-31.98, 853.42], [-20.62, 849.81], [-16, 848.29],
    [-9.91, 845.22], turn.at(-1)];
  brick.shape([...main, [23.84, 822.63], [13, 821], [-52.12, 849.44], [-97, 851.45]]);
  curb(main.slice(0, 2), 1);
  curb(main.slice(2, 7), 1);
  curb(main.slice(7), 1);
  asphalt.shape([...main.slice(5), [19.17, 841.2], [-8.15, 850.24], [-30.99, 857.54]]);
  // Ease the walk out at the west end of the garage where the
  // facade steps across the straight survey chord.
  pave([[15.42, 830.84], [-23.6, 845.63], [-43.23, 853.08], [-52.46, 855.18],
    [-60.48, 855.1], [-74.34, 854.28], [-97, 854.6]], 2.62);
}
