import { IcosahedronGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { within } from '../plan.js';
import { AvenueSlabs } from '../props/BrambletonWalk.js';
import { banks, panels } from '../props/WalkRuns.js';
import { parkFurniture } from '../props/TownPointFurniture.js';
import { edge, edgeFrame } from './Frontage.js';
import { bandShell } from './TownPointStage.js';
import { fountains, parkCircles } from './TownPointFountains.js';

export function townPointFestival(park, waterfront) {
  parkFurniture(park, waterfront);
  bandShell(park);
  return fountains(park);
}

// The slab includes its own brick soldiers. Leave a narrow margin of the
// underlying herringbone and mitre only along the same path at forks.
export function parkWalks(paths) {
  const runs = [];
  for (const { pts, width } of paths) {
    const pieces = [];
    panels(pieces, pts, width - 0.24);
    const loop = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.01;
    pieces.forEach((run, i) => {
      const prev = pieces[i - 1] ?? (loop && pieces.at(-1));
      const next = pieces[i + 1] ?? (loop && pieces[0]);
      run.promenade = true;
      run.startCut = prev ? Math.tan((run.turn - prev.turn) / 2) : 0;
      run.endCut = next ? Math.tan((run.turn - next.turn) / 2) : 0;
      runs.push(run);
    });
  }
  // Short, flush link from the oval to the riverside brick roundel.
  panels(runs, [[-352.6, 1007.4], [-350.5, 1017.9]], 3.6);
  return parkCircles(new AvenueSlabs(runs));
}

// A pair of service houses, a larger lawn hall and the octagonal kiosk.
// Recess the glazing behind the surveyed wall line. Only the overhanging
// cornices and roofs reach out over the aprons.
export function parkPavilion(mass, ring, top) {
  const count = ring.length, kiosk = count === 8, service = count === 4;
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / count;
  const cz = ring.reduce((sum, p) => sum + p[1], 0) / count;
  const scale = k => ring.map(([x, z]) => [cx + k * (x - cx), cz + k * (z - cz)]);
  const trim = (plan, base, height, tone) =>
    mass.block(plan, { base, top: height, tone, roof: tone, edges: false, soffit: base > 0 });
  const eave = kiosk ? 2.83 : service ? 3.18 : 3.85;
  const wall = scale(service ? 0.94 : 0.965);
  trim(wall, 0, eave, kiosk ? t.patina : t.brick[0]);
  const sides = wall.map((a, i) => edge(mass, a, wall[(i + 1) % count]));
  for (const [i, { point, length, band }] of sides.entries()) {
    const bays = Math.max(1, Math.round(length / 3.35));
    const pitch = (length - 0.32) / bays;
    const head = eave - 0.42;
    const pane = (a, b, y, h, color, upper = color, depth = 0.022) =>
      mass.panel(point(a), point(b), y, h, color, depth, upper);
    for (let j = 0; j <= bays; j++) {
      const x = 0.16 + j * pitch;
      band(x - 0.15, x + 0.15, 0, eave, 0.13, t.lintel);
      band(x - 0.16, x + 0.16, 0, 0.34, 0.16, t.stone);
      band(x - 0.16, x + 0.16, head, head + 0.15, 0.16, t.precast);
      if (j === bays) break;
      const a = x + 0.21, b = x + pitch - 0.21, mid = (a + b) / 2;
      const door = kiosk ? i % 4 === 0 : j === Math.floor(bays / 2) && (!service || bays < 3);
      const sill = door ? 0.04 : kiosk ? 0.55 : 1.04;
      pane(a, b, sill, head, t.recess);
      pane(a + 0.08, b - 0.08, sill + 0.09, 2.22, t.windows[2], t.sky, 0.048);
      pane(a + 0.08, b - 0.08, 2.33, head - 0.07, t.lancet, t.windows[1], 0.048);
      band(mid - 0.046, mid + 0.046, sill, head, 0.079, t.slate);
      if (door) {
        band(a, b, 0.15, 0.32, 0.078, t.slate);
        band(a, b, 0.94, 1.02, 0.082, t.bronze);
      } else {
        band(a, b, 0, 0.27, 0.08, t.stone);
        band(a, b, sill - 0.115, sill, 0.17, t.precast);
        if (service) {
          // Rolled service shutters beneath the shaded transoms.
          for (let k = 0; k < 4; k++) pane(a + 0.05, b - 0.05, 1.79 + k * 0.11, 1.89 + k * 0.11, t.silver, t.windows[3], 0.09);
        }
      }
    }
  }

  const skirt = scale(service ? 1.14 : 1.09);
  trim(scale(1.018), eave - 0.28, eave - 0.085, t.lintel);
  trim(skirt, eave - 0.085, eave + 0.055, t.slate);
  // Raised seams run to the corresponding point on the folded ridge
  // or lantern. Keep the seam ends just proud of the green roof.
  function seams(upper, height) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      const lower = edgeFrame(skirt[i], skirt[j]), high = edgeFrame(upper[i], upper[j]);
      const n = Math.ceil(lower.length / 0.86);
      for (let k = 0; k < n; k++) {
        const strip = frame => {
          const d = frame.length * k / n;
          return [frame.point(d - 0.025, 0.045), frame.point(d + 0.025, 0.045),
            frame.point(d + 0.025, -0.06), frame.point(d - 0.025, -0.06)];
        };
        mass.loft(strip(lower), strip(high), eave + 0.081, height + 0.028, t.lancet, { cap: true });
      }
    }
  }
  if (service) {
    // Fold the long sides towards a narrow ridge, following the actual
    // orientation of each house rather than the world axes.
    const { point, length } = sides.reduce((a, b) => a.length > b.length ? a : b);
    const [ax, az] = point(0), [bx, bz] = point(length);
    const u = (bx - ax) / length, v = (bz - az) / length;
    const ridge = scale(0.038).map(([x, z], i) => {
      const along = ((ring[i][0] - cx) * u + (ring[i][1] - cz) * v) * 0.51;
      return [x + u * along, z + v * along];
    });
    mass.loft(skirt, ridge, eave + 0.055, top, t.patina, { cap: true });
    seams(ridge, top);
    trim(ridge, top, top + 0.085, t.slate);
  } else {
    const lantern = scale(kiosk ? 0.23 : 0.38);
    mass.loft(skirt, lantern, eave + 0.055, top - 0.42, t.patina);
    seams(lantern, top - 0.42);
    trim(lantern, top - 0.42, top, t.lancet);
    lantern.forEach((a, i) => {
      const { band, length } = edge(mass, a, lantern[(i + 1) % count]);
      const n = Math.ceil(length / 0.95);
      for (let k = 0; k < n; k++) {
        const d = length * k / n;
        band(d, d + 0.074, top - 0.42, top, 0.05, t.silver);
      }
    });
    const hood = scale(kiosk ? 0.29 : 0.44);
    trim(hood, top, top + 0.1, t.lintel);
    mass.loft(hood, scale(0.06), top + 0.1, top + (kiosk ? 0.68 : 1.04), t.patina, { cap: true });
  }
}

// Drop both kerbs at the festival path and give each service apron a
// level opening. Distances are along the straight entry to the bulb.
function serviceCurbs(mass, { pts, width }) {
  const entry = edgeFrame(pts[0], pts[1]);
  const at = d => entry.point(d);
  const curb = (points, sides) => banks(mass, [], points, width, sides);
  curb([at(26), at(33)], [-1]);
  const between = (i, d) => edgeFrame(pts[i], pts[i + 1]).point(d);
  curb([at(46), ...pts.slice(1, 7), between(6, 7)], [-1]);
  curb([at(26), pts[1], between(1, 6)], [1]);
  curb([between(2, 3.5), pts[3], between(3, 1)], [1]);
  curb([between(3, 8.5), ...pts.slice(4, 7), between(6, 7)], [1]);
}

// Short planting drifts, low enough to see across. The end cuts stop
// short of the garden's axial walk and both inlet-side connections.
function plantingBed({ mass, shrubs, shadows, street }, a, b) {
  const { point, length } = edgeFrame(a, b);
  const outline = (d) => {
    const w = 0.82 + d, end = length + d;
    return [point(-d, 0.46), point(0.36, w), point(length - 0.36, w), point(end, 0.46),
      point(end, -0.46), point(length - 0.36, -w), point(0.36, -w), point(-d, -0.46)];
  };
  const rim = outline(0);
  mass.loft(rim, outline(-0.035), 0, 0.105, t.cornice, { cap: true });
  mass.block(outline(-0.15), { base: 0.105, top: 0.118, tone: t.bronze, roof: t.bronze, edges: false });
  shadows.patch(0, street, 0, 0, [[rim, 0.48], [outline(0.42), 0]], 0.012);
  const n = Math.floor(length / 0.83);
  for (let j = 0; j < n; j++) {
    const [x, z] = point(0.64 + j * (length - 1.28) / (n - 1), 0.21 * Math.sin(j * 2.5));
    const h = 0.32 + 0.105 * Math.cos(j * 1.27);
    shrubs.add(new IcosahedronGeometry(1, 1).scale(0.58, h, 0.54), x, street + h * 0.76 + 0.1, z, j * 2.4);
  }
}

export function parkGardens({ park, lawns, terraces }, shade, garden) {
  const { mass, shadows, street } = garden;
  serviceCurbs(mass, park.service);
  for (const [path, side] of [[park.upper, 1], [park.lower, -1]]) {
    const { point } = edgeFrame(...path.pts);
    const at = x => point(x, side * (path.width / 2 + 1.35));
    plantingBed(garden, at(7), at(24));
    plantingBed(garden, at(34), at(54));
  }

  // Back the shaded seating bays with low evergreen drifts. Stop
  // either side of the route from the north garden to the big lawn.
  const chord = park.paths[1].pts;
  for (const i of [1, 2, 4, 5]) {
    const { point, length } = edgeFrame(chord[i], chord[i + 1]);
    plantingBed(garden, point(2, 5.45), point(length - 2, 5.45));
  }
  plantingBed(garden, [-361, 1013], [-360, 1018]);
  plantingBed(garden, [-341, 1015], [-341, 1023]);

  // Follow the inside of the turning loop, back from the two ramps.
  const island = park.service.pts;
  const shoulder = edgeFrame(island[4], island[5]);
  plantingBed(garden, shoulder.point(0.8, -4.6), shoulder.point(9, -4.6));
  const bend = edgeFrame(island[2], island[3]);
  plantingBed(garden, bend.point(0.8, -4.6), bend.point(7, -4.6));

  // Mulched tree wells along the shaded outer verge. Leave the
  // festival field open and the stone aprons flush to their edges.
  for (const [i, [x, z]] of shade.entries()) {
    if (!lawns.some(r => within(r, x, z))) continue;
    const radius = 1.12 + 0.07 * (i % 4);
    const ring = Array.from({ length: 14 }, (_, k) => {
      const angle = k * Math.PI / 7;
      return [x + radius * Math.cos(angle), z + radius * Math.sin(angle)];
    });
    if (terraces.some(r => ring.some(p => within(r, ...p)))) continue;
    mass.block(ring, { top: 0.018, tone: t.bronze, roof: t.bronze, edges: false });
    shadows.disc(x, street, z, radius - 0.14, 0.54, 0.43, 14);
  }
}
