import { edgeFrame } from './Frontage.js';
import { accessLid } from './GranbyArts.js';
import { hallJoints } from './GranbyHall.js';

// The three shopfronts and their sidewalk aprons share two party
// walls. The last storefront turns in to meet the gallery at Wilson.
function shopLine(ring) {
  const [start, corner, end] = ring.slice(-3);
  const { length, point } = edgeFrame(start, corner);
  return [start, point(length * 0.54), point(length * 0.77), edgeFrame(corner, end).point(0, -1.18)];
}

// Continue the shop joints out to both brick margins of the through
// walk. Project its two bends and the curb back onto the frontage.
export function workshopAprons({ buildings, paths, roads }, { landings }, mass) {
  const ring = buildings.find(b => b.id === 407402935).ring;
  const path = paths.find(p => p.id === 1272229002);
  const road = roads.find(r => r.id === 47973198);
  const [, , ne, se] = buildings.find(b => b.id === 407402862).ring;
  shopAprons(path, road, [ne, se], landings, mass);
  shopAprons(path, road, shopLine(ring), landings, mass);
}

function shopAprons(path, road, [start, a, b, end], landings, mass) {
  const { point } = edgeFrame(start, a);
  const [x, z] = start, [u, v] = point(1);
  const station = ([px, pz]) => [(px - x) * (u - x) + (pz - z) * (v - z),
    (px - x) * (v - z) - (pz - z) * (u - x)];
  const line = pts => {
    const nodes = pts.map(station).reverse();
    return s => {
      const i = nodes.findIndex(([t]) => t >= s);
      const [l, p] = nodes[i - 1], [r, q] = nodes[i];
      return p + (s - l) * (q - p) / (r - l);
    };
  };
  const walk = line(path.pts), street = line(road.pts);
  // The hall is straight. The workshops beyond it turn back into
  // the Wilson corner on the far side of the last party wall.
  const [first] = station(a);
  let joints = [...hallJoints, first], wall = () => 0, margin = 0.32, cover;
  if (end) {
    const [second] = station(b), [last, inset] = station(end);
    joints = [first / 3, first * 2 / 3, first, second, last];
    wall = s => (s <= second ? 0 : inset * (s - second) / (last - second)) - 0.04;
    margin = 0.51;
    cover = second;
  }
  for (const outer of [false, true]) {
    // Finish the verge at the curb drop, beyond the corner window
    // but short of the pedestrian crossing at the end of the block.
    const extend = outer && !end;
    let from = extend ? -2.74 : 0;
    for (const to of extend ? [0, ...joints] : joints) {
      const width = to - from, mid = (from + to) / 2;
      const back = outer ? s => walk(s) + path.width / 2 : wall;
      const front = outer ? s => street(s) - road.width / 2 - margin : s => walk(s) - path.width / 2;
      const length = front(mid) - back(mid);
      landings.push({ width, length, files: Math.round(width / 1.56), at(t, d) {
        const s = mid - d;
        return point(s, back(s) + (front(s) - back(s)) * t / length);
      } });
      if (outer && to === cover) {
        const centre = back(mid) + (length - 0.3) / 2;
        accessLid(mass, (u, v) => point(mid + u, centre + v));
      }
      from = to;
    }
  }
}
