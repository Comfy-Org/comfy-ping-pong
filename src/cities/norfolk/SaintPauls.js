import { FRONTAGE } from './materials.js';
import { medianIsland, medianSection, carriagewayEdges } from './Median.js';

export function boulevardIslands(roads, { grass, brick }, kerbs, mass) {
  const west = [], east = [];
  for (const road of roads) {
    if (road.name !== 'Saint Pauls Boulevard' || !road.oneWay) continue;
    const { left, sign } = carriagewayEdges(road);
    const bank = sign > 0 ? west : east;
    for (const at of left) bank.push(at(0.17));
  }
  const section = medianSection(west, east);
  // Leave the crossings, the garage turn and the mouths of Bute,
  // Charlotte, Freemason and Market flush with the roadway.
  for (const [from, to] of [[-263, -180], [-124, -19], [14, 66], [106, 217], [264, 375]]) {
    medianIsland(from, to, section, grass, kerbs, mass);
  }
  brick.shape([[78.3, -73], [84.6, -81.2], [94.4, -55.2], [87.2, -51.8]]);
}

// Both edges of the service drive stop before the footways. Keep the
// Charlotte crossing and the access to the south steps flush as well.
export function hallApproach(roads, { brick, walks, grass }, asphalt, kerbs, mass) {
  // A flush loading apron at the inner end of the north drive.
  brick.shape([[55, 17], [106, -4], [125, 31], [55, 33]]);
  walks.ribbon([[57, 30.4], [120, 30.4], [135.1, 27]], 3.42, false);
  walks.shape([[88, 26], [91.7, 22.3], [100.6, 22.3], [104.3, 26], [104.3, 32.8], [88, 32.8]]);

  // Frame the Little Hall forecourt with grass behind the mapped walks.
  // Keep a broad landing for the ticket windows and an open route from
  // the doors across the brick apron to the boulevard crossing.
  brick.shape([[123, 32], [134, 32], [151, 58], [173, 87], [165, 92], [124, 92]]);
  walks.shape([[124, 49.5], [129, 49.5], [138.5, 57], [138.5, 67], [129, 74.5], [124, 74.5]]);
  walks.ribbon([[124, 62], [155.4, 62]], 5.4, false);
  walks.ribbon([[128, 62], [141, 72.8]], 2.55, false);
  grass.shape([[126, 34], [135.7, 34], [139.3, 40], [139.3, 55.2], [130, 48], [126, 48]]);
  grass.shape([[126, 76.1], [130, 76.1], [138.9, 69.1], [138.4, 91.4], [126, 91.4]]);
  grass.shape([[150, 75.5], [151.5, 75.5], [151.7, 98.6], [150, 98.6]]);
  grass.shape([[156, 75.5], [163.3, 75.5], [170.3, 85.6], [164.5, 90], [156, 90]]);


  function curb(a, b) {
    const [x, z] = a, [u, v] = b, length = Math.hypot(u - x, v - z);
    const dx = (z - v) / length, dz = (u - x) / length;
    const strip = (r) => [[x - dx * r, z - dz * r], [u - dx * r, v - dz * r],
      [u + dx * r, v + dz * r], [x + dx * r, z + dz * r]];
    kerbs.shape(strip(0.44));
    mass.loft(strip(0.14), strip(0.115), 0, 0.11, FRONTAGE.cornice, { cap: true });
  }
  // Flare the mapped service lane into a turning area facing the
  // loading door. Leave both ends open at the continuous paving.
  const north = roads.find(r => r.id === 400696229);
  const [cx, cz] = north.pts.at(-1);
  const court = [[cx - 23, cz - 4], [cx + 10, cz - 16.9], [cx + 18.4, cz - 8.4],
    [cx + 13, cz + 6.1], [cx + 7, cz + 9.7], [cx - 25, cz + 9.7],
    [cx - 29, cz + 6.2], [cx - 29, cz + 0.7]];
  asphalt.shape(court);
  kerbs.ribbon([...court, court[0]], 0.54, false);
  curb(court[0], court[1]);
  curb(court[5], court[6]);
  curb(court[6], court[7]);
  curb(court[7], court[0]);

  const drive = roads.find(r => r.id === 1246283647);
  const [[x, z], [u, v]] = drive.pts.slice(-2);
  const centre = t => x + (u - x) * (t - z) / (v - z);
  const half = drive.width / 2;
  for (const side of [-1, 1]) {
    const edge = (t, out) => [centre(t) + side * (half + out), t];
    curb(edge(77.7, 0.14), edge(99.1, 0.14));
    // Widen the head below the crossing and round the turn into Charlotte.
    asphalt.shape([edge(74, -half), edge(74, 0.48), edge(77.7, 0), edge(77.7, -half)]);
    const turn = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return edge(102 + 2.56 * (2 * t - t * t), 3.16 * t * t);
    });
    asphalt.shape([edge(102, -0.35), ...turn, edge(104.56, -0.35)]);
  }
  // Follow the north edge of the mapped roadway up to the driveway flare.
  const street = roads.find(r => r.id === 20613338);
  for (let i = 1; i < street.pts.length; i++) {
    const [a, b] = street.pts[i - 1], [c, d] = street.pts[i];
    const edge = px => [px, b + (d - b) * (px - a) / (c - a) - street.width / 2 - 0.14];
    for (const [lo, hi] of [[52, 67], [80, 139.6]]) {
      const from = Math.max(lo, Math.min(a, c)), to = Math.min(hi, Math.max(a, c));
      if (from < to) curb(edge(from), edge(to));
    }
  }
}

// The boulevard curves tightly past the Rotunda. Follow the same
// sampled edge as the asphalt, leaving the crosswalk and slip lane open.
export function rotundaApproach({ roads, paths, buildings }, { brick, walks, grass }, asphalt, kerbs, mass) {
  const stations = [];
  for (const id of [1477357012, 690929588, 1064331020]) {
    const { right } = carriagewayEdges(roads.find(r => r.id === id));
    for (const at of right.slice(stations.length ? 1 : 0)) {
      const z = at(0)[1];
      if (z > 264 && z < 358) stations.push(at);
    }
  }
  function curb(edges) {
    for (let i = 1; i < edges.length; i++) {
      const a = edges[i - 1], b = edges[i];
      const strip = (l, r) => [a(r), a(l), b(l), b(r)];
      mass.loft(strip(0, 0.235), strip(0.024, 0.211), 0, 0.105, FRONTAGE.cornice, { cap: true });
    }
  }
  curb(stations);
  kerbs.ribbon(stations.map(at => at(0)), 0.74, false);
  const walk = paths.find(p => p.id === 392769158);
  brick.ribbon(walk.pts.slice(1, 9), 4.35, false);

  // Low planted returns between the two apartment blocks and the
  // turning court. Leave the middle of the drive open to Market Street.
  grass.shape([[268, 295], [284, 291], [287, 297], [297, 294], [296, 310],
    [298, 317], [275, 328], [269, 320]]);
  grass.shape([[328, 279], [335, 290], [328, 288], [317, 290], [314, 289]]);
  grass.shape([[349, 318], [351, 320], [358, 336], [361, 356], [357, 354], [349, 327]]);
  // Round off the inner ends of the parking rows at the access aisle.
  const island = [[330, 336], [339, 334], [342, 334.5], [343, 337], [342, 339],
    [331, 341], [328, 340], [327, 338]];
  grass.shape(island);
  kerbs.ribbon([...island, island[0]], 0.42, false);

  // The masonry drum sits on a concentric concrete walk. The low
  // parking curb stops either side of the west entry and its forecourt.
  const { box } = buildings.find(b => b.id === 407402081);
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const radius = (box.maxX - box.minX) / 2;
  const at = a => d => [x + Math.cos(a) * (radius + d), z + Math.sin(a) * (radius + d)];
  const rim = Array.from({ length: 97 }, (_, i) => at(i * Math.PI / 48));
  brick.disc(x, z, radius + 2.2, 96);
  walks.ribbon(rim.map(p => p(0.67)), 1.98, false);
  for (const [a, b] of [[9, 37], [47, 55]]) {
    const arc = rim.slice(a, b + 1);
    kerbs.ribbon(arc.map(p => p(1.79)), 0.54, false);
    curb(arc.reverse().map(p => d => p(1.65 + d)));
  }
  // Widen the service spur to a squared paved court behind the houses.
  asphalt.shape([[301, 297], [304, 292], [323, 279.4], [326.5, 284.8],
    [324.4, 287], [314, 290], [305, 298]]);
}
