// Only the shore and boarding pier are needed to place the walking
// floor before the district and map data are requested.
import { appendWalkableRows } from '../shared/Polygon.js';
import { CORE, toGame } from './frame.js';

// Plan view, north up. Keep the survey in metres east and south of
// Scope and apply the scene rotation once, including each pier axis.
const project = ([east, south]) => toGame([east, -south]);
export const outline = points => points.map(project);

// The working quay doubles back under the museum, leaving water on
// both sides. Follow the Elizabeth River edge (OSM 48791898, 870842635)
// through the ship basin, cruise pier, festival lawn and marina.
const bank = [
  [-944, 314], [-930, 363], [-770, 397], [-771, 405], [-694, 423], [-686, 485],
  [-563, 509], [-560, 518], [-573, 516], [-575, 526], [-570, 528], [-589, 561],
  [-605, 596], [-647, 578], [-650, 583], [-707, 559], [-708, 552], [-729, 543],
  [-732, 547], [-768, 532], [-771, 526], [-797, 515], [-793, 504], [-826, 489],
  [-834, 505], [-830, 511], [-840, 522], [-864, 532], [-894, 462], [-899, 459],
  [-904, 462], [-905, 466], [-819, 669], [-810, 665], [-819, 643], [-795, 632],
  [-784, 609], [-775, 586], [-751, 596], [-749, 593], [-691, 617], [-675, 582],
  [-653, 591], [-662, 609], [-675, 627], [-694, 640], [-711, 646], [-732, 647],
  [-748, 683], [-772, 697], [-768, 704], [-773, 708], [-777, 701], [-799, 713],
  [-786, 733], [-779, 729], [-775, 735], [-782, 739], [-746, 791], [-703, 840],
  [-670, 868], [-635, 893], [-585, 919], [-557, 865], [-520, 885], [-546, 940],
  [-546, 944], [-470, 984], [-462, 980], [-439, 991], [-436, 1002], [-368, 1036],
  [-361, 1033], [-179, 1100], [-145, 1083], [-129, 1089], [-115, 1121], [-34, 1137],
];

export const shore = outline(bank);
export const pier = { pts: outline([[-696, 565], [-690, 547], [-675, 551], [-682, 570]]), width: 3.8 };

export function waterfrontFloor() {
  const rects = [{ ...CORE }];
  // Join inside the old floor. Bypass the freight dock and breakwater,
  // keeping the museum quay, park wall and both banks of the marina.
  const join = CORE.maxZ - 2;
  appendWalkableRows(rects, [
    [-425, join], [-425, 697], ...shore.slice(5, 24),
    [-566, 809], [-550, 829], [-491, 836], ...shore.slice(37, 73),
    [140, 1089], [140, 952], [88, 901], [88, join],
  ], join + 1, 1098, 0.35);

  // Follow the three legs of the boarding pier, leaving the open
  // centre water. Overlap the ends at the two elbows and quay.
  const { pts, width } = pier;
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [a, b] = pts[i];
    const length = Math.hypot(a - x, b - z);
    const u = (a - x) / length, v = (b - z) / length;
    const corner = (t, d) => [x + u * t - v * d, z + v * t + u * d];
    const h = width / 2, overlap = 1.1;
    const ring = [corner(-overlap, h), corner(-overlap, -h), corner(length + overlap, -h), corner(length + overlap, h)];
    appendWalkableRows(rects, ring, Math.floor(Math.min(z, b)) - 2, Math.max(z, b) + 2, 0.35, 0.5);
  }
  return rects;
}

export function waterfrontZone(x, z) {
  if (x < -332 && z >= 765 && z < 796) return { id: 'battleship-pier', name: 'Battleship Pier' };
  if (x < -325 && z >= 796 && z < 875) return { id: 'nauticus', name: 'Nauticus' };
  if (z > 986 && x >= -144) return { id: 'waterside', name: 'Waterside District' };
  if (z >= 875 && x < -144 && z > 995 + Math.min(0, x + 225))
    return { id: 'town-point-park', name: 'Town Point Park' };
}
