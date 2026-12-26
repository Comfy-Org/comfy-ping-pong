import { banks, panels } from './WalkRuns.js';

// The paired service lanes meet beside the east apron. Follow their
// common throat into the paved court, leaving the diagonal sidewalk
// and the quay side of the lot open at grade.
export function marketApproach(roads, { downtown, borders, white, bars, walks }, mass, kerbs, roadway, turf) {
  const mouth = roads.find(r => r.id === 273673629).pts.at(-1);
  const turn = [mouth, [100.9, 986.7], [102.2, 989.8], [102.7, 993], [102.7, 1005]];
  // A brick walk surrounds the court. A planted divider between the
  // two aisles stops short of each end turn and the centre crossing.
  turf.shape([[108, 979], [137, 978], [137, 1072], [102, 1072]]);
  const perimeter = [[97.3, 1000], [97.3, 995], [98, 992], [100.2, 990],
    [126, 990], [129, 991], [131, 994], [131, 1064], [130, 1067],
    [127, 1069], [100.2, 1069], [98, 1067], [97.3, 1064]];
  const islands = [];
  for (const z of [997, 1032]) {
    const ring = [];
    for (const [end, sign] of [[z, -1], [z + 29, 1]]) {
      for (let j = 0; j <= 8; j++) {
        const a = Math.PI * j / 8;
        ring.push([114.2 + sign * 1.25 * Math.cos(a), end + sign * 1.25 * Math.sin(a)]);
      }
    }
    islands.push(ring);
    banks(mass, borders, [...ring, ring[0]], 0, [-1]);
  }
  kerbs.ribbon([...perimeter, perimeter[0]], 0.54);
  roadway.ribbon(turn, 5.1);
  roadway.shape(perimeter, islands);
  banks(mass, borders, perimeter.slice(0, 3), 0, [1]);
  banks(mass, borders, [[107, 990], ...perimeter.slice(4, 7), [131, 1026]], 0, [1]);
  banks(mass, borders, [[131, 1033], ...perimeter.slice(7)], 0, [1]);
  for (const [a, b] of [[1000, 1026], [1033, 1059]]) {
    for (const [l, r] of [[107.4, 112.6], [115.8, 121], [125.5, 130.7]]) {
      for (let i = 0; i <= 10; i++) {
        const z = a + (b - a) * i / 10;
        white.ribbon([[l, z], [r, z]], 0.105, false);
      }
    }
    banks(mass, borders, [[97.3, b], [97.3, a]], 0, [1]);
  }
  bars.stripes([[97.45, 1029.5], [130.8, 1029.5]], 3.1, 0.55, 0.52);
  const link = (pts, width) => {
    walks.ribbon(pts, width, false);
    panels(downtown, pts, width);
  };
  link([[57.7, 970.4], [58, 981.6], [58.3, 985.55]], 2.4);
  link([[78.5, 1029.5], [97.3, 1029.5]], 3.1);
  link([[131, 1029.5], [134.8, 1029.5], [134.8, 1075.5]], 3.1);
}
