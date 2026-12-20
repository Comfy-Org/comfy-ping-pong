import { hedge, planting } from './materials.js';
import { medianIsland } from './Median.js';

// The westbound roadway gains two approach lanes at St Paul's. Its
// outside edge follows the north sidewalk, offset from the way centre.
// Use the same cross-section for the turn lanes, gutter and median.
const start = 216, join = 170.78;
export function brambletonSection(id, x) {
  if (id !== 1055331186 && (id !== 690929534 || x > start)) return null;
  const t = Math.min(1, Math.max(0, (start - x) / (start - join)));
  const mix = t * t * (3 - 2 * t);
  const north = 5.1 + 0.003 * (x - 100);
  return [3.75 + (north - 3.75) * mix, 3.75 + 3.35 * mix];
}

// Round the mouths of Voss, the former press drive and Magazine Lane.
// Work in the two street directions so the kerb meets each tangent
// even where the side street hits the avenue at an oblique angle.
function westCorners(roads, kerbs, asphalt) {
  const unit = ([x, z], [u, v]) => {
    const length = Math.hypot(u - x, v - z);
    return [(u - x) / length, (v - z) / length];
  };
  const avenue = roads.find(r => r.id === 1070277178);
  const westbound = [...avenue.pts, ...roads.find(r => r.id === 555942059).pts.slice(1)];
  for (const id of [20608935, 400665824, 20606803]) {
    const drive = roads.find(r => r.id === id);
    const p = drive.pts.at(-1);
    const i = westbound.findIndex(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 0.1);
    if (i < 1 || i === westbound.length - 1) continue;
    const [a, b] = unit(p, drive.pts.at(-2));
    for (const side of [-1, 1]) {
      const [u, v] = unit(p, westbound[i + side]), sine = Math.abs(u * b - v * a);
      const at = (t, d) => [p[0] + u * t + a * d, p[1] + v * t + b * d];
      const t = drive.width / (2 * sine), d = avenue.width / (2 * sine);
      const radius = drive.kind === 'service' ? 1.43 : 2.54;
      for (const [layer, inset] of [[kerbs, 0.35], [asphalt, 0]]) {
        const arc = Array.from({ length: 11 }, (_, j) => {
          const angle = j * Math.PI / 20, r = radius - inset;
          return at(t + radius - r * Math.cos(angle), d + radius - r * Math.sin(angle));
        });
        layer.shape([at(t, d), ...arc]);
      }
    }
  }
}

// Low clipped groups sit entirely on the planted strip. Leave the
// noses clear for crossing sight lines and the longer views down the bend.
function medianBeds(mass, left, right) {
  const shade = planting().color, leaves = hedge().color;
  for (let i = 11; i < left.length - 10; i += 16) {
    for (let j = -2; j <= 2; j++) {
      const [x, z] = left[i + j], span = right[i + j][1] - z;
      const r = Math.min(0.91, (span - 0.8) * 0.38);
      if (r < 0.48) continue;
      const slope = (left[i + j + 1][1] - left[i + j - 1][1]) / 4;
      const loop = scale => Array.from({ length: 9 }, (_, k) => {
        const a = k * Math.PI * 2 / 9 + j;
        const dx = scale * 1.26 * Math.cos(a);
        const dz = scale * r * Math.sin(a) + 0.07 * Math.cos(i + j);
        return [x + dx, z + span / 2 + dz + slope * dx];
      });
      const height = 0.63 - Math.abs(j) * 0.09;
      mass.loft(loop(0.76), loop(1), 0, 0.19, shade);
      mass.loft(loop(1), loop(0.83), 0.19, height * 0.8, leaves);
      mass.loft(loop(0.83), loop(0.36), height * 0.8, height, leaves, { cap: true });
    }
  }
}

export function brambletonStreet(roads, { grass, walks, brick }, kerbs, asphalt, mass) {
  westCorners(roads, kerbs, asphalt);
  // Carry the sidewalk through both stone portals to the recessed doors.
  walks.shape([[-324, -45], [-323.5, -41.5], [-291.2, -56.1], [-292.6, -58.6]]);
  walks.ribbon([[-309.1, -53.94], [-307.45, -50.2]], 4.26, false);
  walks.ribbon([[-262.06, -72.48], [-260.72, -69.62]], 1.61, false);
  const runs = [];
  for (const r of roads) {
    if (!r.oneWay || (r.name !== 'East Brambleton Avenue' && r.name !== 'West Brambleton Avenue')) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [x, z] = r.pts[i - 1], [u, v] = r.pts[i];
      if (Math.max(x, u) < -350 || Math.min(x, u) > 421 || x === u) continue;
      const slope = (v - z) / (u - x), normal = Math.hypot(1, slope);
      const centre = (t) => z + (t - x) * slope;
      const edge = (t) => {
        const half = brambletonSection(r.id, t)?.[1] ?? r.width / 2;
        return centre(t) + Math.sign(x - u) * (half + 0.16) * normal;
      };
      runs.push({ start: Math.min(x, u), end: Math.max(x, u), edge });

      if (r.id !== 690929534 || u >= start) continue;
      // Extend the two-lane ribbon back to the full width at the join.
      for (const [layer, extra] of [[kerbs, 0.28], [asphalt, 0]]) {
        const left = [], right = [];
        for (let j = 0; j <= 30; j++) {
          const t = u + (start - u) * j / 30;
          const [north, south] = brambletonSection(r.id, t);
          const at = (d) => [t - slope * d / normal, centre(t) + d / normal];
          left.push(at(-north - extra));
          right.push(at(south + extra));
        }
        layer.shape([...left, ...right.reverse()]);
      }
    }
  }

  // Leave the Boush, Granby, Monticello and St Paul's crossings open,
  // as well as the mouth of Posey Lane on East Brambleton.
  const islands = [[-347, -221], [-190, -123], [-86, 57], [104, 274], [288, 420]];
  for (const [from, to] of islands) {
    const [left, right] = medianIsland(from, to, (x, scale) => {
      const edges = runs.filter((r) => x >= r.start && x < r.end).map((r) => r.edge(x));
      if (edges.length !== 2) return;
      const mid = (edges[0] + edges[1]) / 2, half = Math.abs(edges[1] - edges[0]) * scale / 2;
      return [[x, mid - half], [x, mid + half]];
    }, grass, kerbs, mass);
    if (from < 0) {
      medianBeds(mass, left, right);
      // Join the two asphalt ribbons at the flat crossing apron. End
      // each pour at the nose so it cannot cover the planted interior.
      for (const [x, z] of [left[0], left.at(-1)]) {
        const dx = x === from ? -12 : 12;
        const dz = x < -210 ? -0.45 * dx : -0.27 * dx;
        asphalt.shape([[x, z - 3], [x + dx, z + dz - 3], [x + dx, z + dz + 3], [x, z + 3]]);
      }
    }
  }

  // A flush paver strip between the narrow carriageway and sidewalk,
  // and a short walk through the lawn to the Murray Center entrance.
  brick.ribbon([[213, -202], [342.8, -236.6], [393.7, -250.3], [420, -257.1]], 2.4, false);
  grass.shape([[246, -178.7], [244.6, -187], [278.5, -196], [282, -172], [268, -172]]);
  walks.ribbon([[258.17, -182.06], [256, -190.06]], 3.15, false);
}
