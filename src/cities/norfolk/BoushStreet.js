import { charlottePoint, charlotteShopCurb } from './landmarks/Charlotte.js';
import { abbeyVerge } from './props/BoushGardens.js';
import { banks, panels } from './props/WalkRuns.js';
import { plumeBays, plumePortals } from './landmarks/BoushMain.js';
import { cityHallBays, galleryBays, galleryDoors, harbourEntry, plumeReturn } from './landmarks/BoushPlume.js';
import { courtBays, courtInset, greensEntry } from './landmarks/GreensCourt.js';
import { boushBays } from './landmarks/BoushBays.js';
import { courtEntries } from './landmarks/BoushCourt.js';
import { charlotteDoors } from './landmarks/CharlotteApartments.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { paintLadder } from './props/SaintPaulsCrossings.js';
import { building, MEWS, plan } from './plan.js';
import { curb as roundedCurb, sidewalkCurb } from './PlazaApproach.js';
import { STREET } from './landmarks/Podium.js';
import { FRONTAGE, leafTints } from './materials.js';
import { medianIsland, medianSection, carriagewayEdges } from './Median.js';

// One-lane links narrow gradually at the three turn pockets between
// Bute and College Place. Share the taper between asphalt and paint.
const transitions = new Map([
  // OSM way, wide end (z), direction towards the single lane
  [1492961073, [230, -1]],
  [1061019847, [160.36, 1]],
  [1061019845, [318.34, 1]],
]);

export function flare(id, z) {
  const end = transitions.get(id);
  if (!end) return 0;
  const t = Math.max(0, Math.min(1, 1 - (z - end[0]) * end[1] / 19));
  return 1.25 * t * t * (3 - 2 * t);
}

// The existing centre lines are monotone along the divided blocks.
// Sample both sides at the same station so the median follows the bend.
export function boushStreet(roads, avenues, kerbs, asphalt, mass, shadows, turf = avenues.grass) {
  const { grass, brick, trees, walks } = avenues;
  const runs = [];
  for (const r of roads) {
    if (r.name !== 'Boush Street' || !r.oneWay) continue;
    for (let j = 1; j < r.pts.length; j++) {
      const [x, z] = r.pts[j - 1], [u, v] = r.pts[j];
      const southBlock = r.id === 690929581 || r.id === 1059794172;
      if (z === v || (!southBlock && (Math.max(z, v) < 125 || Math.min(z, v) > 420))) continue;
      const centre = (t) => x + (u - x) * (t - z) / (v - z);
      const half = (t) => r.width / 2 + flare(r.id, t);
      runs.push({ start: Math.min(z, v), end: Math.max(z, v), centre, half });
      if (!transitions.has(r.id)) continue;
      const n = Math.ceil(Math.abs(v - z) / 1.4);
      for (let i = 0; i < n; i++) {
        const a = z + i * (v - z) / n, b = z + (i + 1) * (v - z) / n;
        if (!flare(r.id, a) && !flare(r.id, b)) continue;
        const edge = (t, side, extra) => [centre(t) + side * (half(t) + extra), t];
        for (const [layer, extra] of [[kerbs, 0.28], [asphalt, 0]]) {
          layer.shape([edge(a, -1, extra), edge(a, 1, extra), edge(b, 1, extra), edge(b, -1, extra)]);
        }
      }
    }
  }

  // A low chamfered stone rim encloses the planted ground. A second
  // contour leaves room for the gutter. Both turn back at each crossing.
  function island(start, end) {
    const [west, east] = medianIsland(start, end, (z, scale) => {
      const pair = runs.filter((r) => z >= r.start && z < r.end).sort((a, b) => a.centre(z) - b.centre(z));
      if (pair.length !== 2) return;
      const [a, b] = pair;
      const l = a.centre(z) + a.half(z) + 0.14, r = b.centre(z) - b.half(z) - 0.14;
      const mid = (l + r) / 2, half = (r - l) * scale / 2;
      return [[mid - half, z], [mid + half, z]];
    }, grass, kerbs, mass);
    // Wrap the pavement around the median noses at Madison Mews
    // and College Place, following the same profile as the stone.
    if (start === 282 || start === 385) {
      for (const [line, curbX] of [[west, -311], [east, -301]]) {
        const tips = [line.slice(-7)];
        if (start === 385) tips.push(line.slice(0, 7));
        for (const arc of tips) {
          asphalt.shape([...arc, [curbX, arc.at(-1)[1]], [curbX, arc[0][1]]]);
        }
      }
    }
    // Close the gap between the carriageways at both ends of the
    // wider Main island. The two arcs meet at the tip of the gutter.
    if (start === 766) {
      for (const first of [true, false]) {
        const tip = line => first ? line.slice(0, 7).reverse() : line.slice(-7);
        const arc = [...tip(west), ...tip(east).reverse().slice(1)];
        const z = first ? start - 1.5 : end + 1.5;
        asphalt.shape([[-313, z], [-313, arc[0][1]], ...arc, [-300, arc.at(-1)[1]], [-300, z]]);
      }
    }
    // Keep the crossings and turn pockets open. Stagger the crowns
    // away from the view down Freemason and the Epworth entrance.
    for (let i = 9; i < west.length - 8; i += 9) {
      const [x, z] = west[i];
      const at = [(x + east[i][0]) / 2, z];
      trees.push({ id: -1000 - trees.length, at, clearance: 4.1, size: 0.94 });
    }
  }
  clockCorner(roads, avenues, kerbs, asphalt, mass);
  studioStreet(avenues, kerbs, asphalt, mass, shadows);
  hotelApproach(avenues, kerbs, asphalt, mass, shadows);
  const garageBank = yorkBend(roads, { brick, grass, kerbs, asphalt, mass, borders: avenues.borders });
  garageAprons(avenues, kerbs, asphalt, mass, garageBank);
  buteFrontage(avenues, kerbs, asphalt, mass, turf);
  buteWalk(roads.find(r => r.id === 1061019849), avenues, kerbs, asphalt, mass, turf, shadows);
  exchangeGround(roads, avenues, kerbs, asphalt, mass);
  yorkCourt(roads, avenues, kerbs, asphalt, mass);
  yorkBlock(avenues, kerbs, asphalt, mass);
  harbourCourt(avenues, kerbs, asphalt);
  harbourWalk(roads, avenues, kerbs, asphalt, mass);
  loftWalk(runs, avenues, kerbs, asphalt, mass, turf, shadows);
  greensCourt(kerbs, asphalt, mass, avenues);
  mewsApproach(roads, runs, avenues, kerbs, asphalt, mass);
  island(129, 155);
  island(166, 264);
  island(282, 375);
  island(385, 417);
  island(766, 845);
  collegeBlock(avenues, kerbs, asphalt, mass, turf, shadows);
  collegeApproach(roads, avenues, kerbs, asphalt, mass);
  plumeApproach(avenues, kerbs, asphalt, mass, turf, shadows);
  harbourArrival(avenues, kerbs, asphalt, mass, turf, shadows);
  mainBlock(avenues, kerbs, asphalt, mass, shadows);
  watersideBend(roads, avenues, kerbs, asphalt, mass, turf, shadows);
  tradeCourt(roads, avenues, kerbs, asphalt, mass, turf, shadows);
  for (const [a, b] of [[375, 385], [417, 427.6]]) {
    asphalt.shape([[-311, a], [-301, a], [-301, b], [-311, b]]);
  }
  bankCourt(roads.find(r => r.id === 1061019846), avenues, kerbs, asphalt, mass, shadows);
  freemasonAprons(avenues, kerbs, mass);
  epworthWalk(runs, avenues, turf, kerbs, asphalt, mass);
  abbeyFrontage(runs, avenues, kerbs, asphalt, mass, turf);
  freemasonCrossing(runs, avenues, kerbs, asphalt, mass);
  wainwrightCourt(roads, avenues, kerbs, asphalt, mass, turf, shadows);

  brick.shape([[-276.4, 278.7], [-235.7, 278.4], [-235.4, 281.3], [-276.4, 282.1]]);
}

// Between the studio drive and Brambleton the eastern walk cuts
// across the nominal road width. Use its edge for the granite lip,
// then swing away from the last slab before the diagonal landing.
export const clockApproach = 1378300055;
function clockCorner(roads, { brick, borders, white, walks, landings }, kerbs, asphalt, mass) {
  const { pts, width } = plan.paths.find(path => path.id === 400665837);
  const { point, length } = edgeFrame(pts[0], pts[1]);
  const rim = (stations) => {
    kerbs.ribbon(stations.map(at => at(0.16)), 0.58, false);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  };
  const edge = (t, d) => point(t, d - width / 2 - 0.52);
  // Stop the raised gutter a shoulder short of the diagonal crossing.
  // The paint and the asphalt flare follow the very same curve.
  const corner = pts.at(-1);
  const cross = plan.paths.find(path => path.id === 1493522575);
  const across = edgeFrame(corner, cross.pts.at(-2)).point;
  const apron = 2.54;
  const turn = curve(edge(length - 2, 0), edge(length + 2, 0), across(apron, -cross.width / 2 - 0.21));
  const east = [d => edge(3.12, d), ...turn.map(([x, z]) => d => {
    const [u, v] = point(0, d);
    return [x + u - pts[0][0], z + v - pts[0][1]];
  })];
  rim(east);
  white.ribbon(east.map(at => at(-0.31)), 0.14, false);
  asphalt.shape([...east.map(at => at(0)), ...east.map(at => at(-2.1)).reverse()]);
  walks.shape([...east.map(at => at(0.31)), pts[2], pts[1], point(3.12)]);
  landings.push({ length: apron, width: cross.width, files: 3, at: across });
  const lip = [turn.at(-1), across(apron, cross.width / 2)];
  kerbs.ribbon(lip, 0.52, false);
  asphalt.shape([...lip, across(apron + 2.1, cross.width / 2), east.at(-1)(-2.1)]);

  clockApron(pts, width, brick, walks, landings);

  // The opposing edge opens out towards the crossing. Round out
  // the asphalt with the same stations, leaving the landing flush.
  const road = roads.find(r => r.id === clockApproach);
  const { left } = carriagewayEdges(road);
  const start = left.findIndex(at => at(0)[1] < -21.8);
  const end = left.findIndex(at => at(0)[1] < -48.6);
  const west = left.slice(start, end).map(at => {
    const widening = 0.18 + 0.72 * Math.max(0, (at(0)[1] + 33) / 12) ** 2;
    return d => at(widening + d);
  });
  const shoulder = [left[start - 1](-0.08), ...west.map(at => at(0)), left[end](-0.08)];
  asphalt.shape([...shoulder, ...west.map(at => at(-1.35)).reverse()]);
  rim(west);
  white.ribbon(west.map(at => at(-0.31)), 0.14, false);
}

function clockApron(pts, width, brick, walks, landings) {
  // Follow the actual step face, including the projection in front of
  // the bowed brickwork. Cut two fans of flags to the inside edges of
  // the paths so neither overlaps the bend in the through sidewalk.
  const { point } = edgeFrame(pts[0], pts[1]);
  const corner = pts.at(-1);
  const { ring } = building(407403093);
  brick.shape([point(2.52), ...pts.slice(1), [-330.4, -38.2], ring[10],
    ring[0], ring[2], ring[3], ring[4], ring[5], ring[7], ring[8], point(2.52, 4.84)]);
  const step = edgeFrame(ring[3], ring[4]);
  const [x0, z0] = ring[3], [x1, z1] = ring[4];
  const u = (x1 - x0) / step.length, v = (z1 - z0) / step.length;
  const local = ([x, z]) => [(x - x0) * u + (z - z0) * v, (x - x0) * v - (z - z0) * u];
  const side = plan.paths.find(path => path.id === 400665836);
  const cut = (end, offset) => {
    const frame = edgeFrame(corner, end);
    const [a, b] = local(frame.point(0, offset)), [c, d] = local(frame.point(frame.length, offset));
    const slope = (d - b) / (c - a);
    return { slope, depth: x => b + slope * (x - a) };
  };
  const leftCut = cut(side.pts[1], side.width / 2), rightCut = cut(pts[2], -width / 2);
  const split = (rightCut.depth(0) - leftCut.depth(0)) / (leftCut.slope - rightCut.slope);
  const reach = leftCut.depth(split);
  for (const [a, b, cut] of [[1.72, split, leftCut], [split, step.length, rightCut]]) {
    const at = (t, d) => {
      const x = (a + b) / 2 - d;
      return step.point(x, t * cut.depth(x) / reach);
    };
    landings.push({ at, length: reach, width: b - a, files: Math.round((b - a) / 1.3) });
    walks.shape([step.point(a), step.point(b), step.point(b, cut.depth(b)), step.point(a, cut.depth(a))]);
  }
}

// Boush loses a lane in front of the broadcast studios. The default
// round road ends would leave a step in both gutters and two pairs of
// centre stripes. Use the same transition for the carriageway and paint.
export const studioApproach = 1378300056;
export const studioFront = 47972937;

function studioStreet(avenues, kerbs, asphalt, mass, shadows) {
  const { brick, walks, grass, white, yellow, landings } = avenues;
  const { ring } = building(407403094);
  const { point: p } = edgeFrame(ring[5], ring[6]);
  const section = t => {
    const a = Math.min(1, Math.max(0, (t + 7.63) / 23.49));
    const f = a * a * (3 - 2 * a);
    const centre = 8.64 - 0.003 * (t + 7.63);
    const east = centre - 7.1 + 1.675 * f, west = centre + 7.1 - 1.675 * f;
    return { east, west, line: centre - 1.81 * f };
  };
  const run = (start, stop, offset) => {
    const n = Math.ceil((stop - start) / 1.4);
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = start + i * (stop - start) / n;
      return p(t, offset(section(t)));
    });
  };
  const east = s => s.east, west = s => s.west;
  const left = run(-7.65, 16.2, east), right = run(-7.65, 16.2, west);
  asphalt.shape([...left, ...right.slice().reverse()]);
  for (const pts of [left, right]) kerbs.ribbon(pts, 0.56, false);
  for (const side of [-1, 1]) yellow.ribbon(run(-7.63, 60, s => s.line + side * 0.135), 0.115, false);
  for (let x = -5; x < 57; x += 8) {
    white.ribbon(run(x, x + 3, s => (s.west + s.line) / 2), 0.16, false);
    if (x < 5) white.ribbon(run(x, x + 3, s => (s.east + s.line) / 2), 0.16, false);
  }

  // At the south end the walk runs right up to the lane, then a
  // narrow granite edge appears as the taper clears the paving.
  walks.shape([p(-3.1, -2.3), p(11.8, -2.3), p(11.8, 1.7), p(-3.1, 1.7)]);
  brick.shape([p(-5.8, -0.69), p(76, -1.66), p(76, 3.08), p(-4.18, 2.41)]);
  const lip = t => section(t).east + 0.004 * (t - 13) + 0.14 * Math.max(0, (t - 16) / 56);
  roundedCurb([13, 16, 72].map(t => p(t, lip(t) + 0.16)), kerbs, mass);
  studioPaving(p, lip, landings, shadows);
  graceStreet(p, avenues, kerbs, asphalt, mass);
  walks.shape([p(3.1, 16.36), p(19.52, 16.36), p(19.52, 20.33), p(3.1, 20.33)]);
  brick.shape([p(-31, 15.24), p(11, 14.6), p(42, 13.6), p(42, 19.84), p(-31, 19.12)]);
  for (const [a, b] of [[0.24, 16.64], [25.88, 31.83], [41.08, 58.84]]) {
    roundedCurb(run(a, b, west), kerbs, mass);
  }

  // Opposite the studio doors the parking aisles interrupt the
  // gutter. Flare the asphalt out to the street, leaving the public
  // walk flush across the full width of each driveway.
  for (const [t, side, half] of [[-7.63, 1, 3], [-7.63, -1, 2.3], [21.27, 1, 3], [36.44, 1, 3]]) {
    const at = (u, v) => {
      const s = section(t + u);
      return p(t + u, (side > 0 ? s.west : s.east) + v * side);
    };
    for (const dir of [-1, 1]) {
      const turn = r => Array.from({ length: 11 }, (_, i) => {
        const a = i * Math.PI / 20;
        return at(dir * (half + 1.65 - r * Math.sin(a)), 1.65 - r * Math.cos(a));
      });
      const origin = at(dir * (half - 0.32), -0.35);
      kerbs.shape([origin, ...turn(1.28)]);
      asphalt.shape([origin, ...turn(1.65)]);
    }
  }

  // Complete the service spur alongside the blank studio wall.
  // Return the brick border behind the sidewalk at the drive.
  const bay = [p(-11.15, -4.21), p(-1.82, -4.21), p(-1.82, -27.72), p(-11.15, -27.72)];
  asphalt.shape(bay);
  brick.shape([p(-11.95, -28.61), p(0, -28.61), p(0, -2.89), p(-11.95, -2.89)]);
  roundedCurb(bay.slice(1), kerbs, mass);
  for (let j = 0; j < 8; j++) {
    const t = -7.12 - j * 2.81;
    white.ribbon([p(-6.4, t), p(-2.03, t)], 0.105, false);
  }
  grass.shape([p(-24.36, -4.08), p(-12, -4.08), p(-12, -28.61), p(-25.41, -28.61)]);
  walks.ribbon([p(-27.4, -3.03), p(-3.13, -3.03)], 1.74, false);
}

// North of the studio taper the east walk angles in toward the
// parking drive. The opposite walk turns into Grace at the zebra.
// Carry three lanes through the bend, clear of both crossing beds.
function graceStreet(p, avenues, kerbs, asphalt, mass) {
  const { borders, brick, landings, white, yellow, downtown, walks, crossingBed, bars } = avenues;
  const drive = 125.42, grace = 88.44;
  const axis = t => t < grace ? 8.25 + (grace - t) * 0.004 : 8.25 + (t - grace) * 0.005;
  const stripe = (layer, a, b, offset, width) => {
    const at = t => p(t, axis(t) + offset);
    layer.ribbon(a < grace && b > grace ? [at(a), at(grace), at(b)] : [at(a), at(b)], width, false);
  };
  for (const [a, b] of [[60, 77.94], [82.34, 140.12]]) {
    for (const d of [-0.135, 0.135]) stripe(yellow, a, b, -1.81 + d, 0.115);
    for (let t = a + 1; t < b - 1; t += 8) stripe(white, t, Math.min(t + 3, b), 1.81, 0.16);
  }

  // Use the same bank for the granite, asphalt shoulder and scored
  // paving. The return at the drive ends before the through walk.
  const lip = (pts, sign) => {
    kerbs.ribbon(pts, 0.66, false);
    banks(mass, borders, pts, 0, [sign]);
  };
  const east = [[72, 3.36], [77.94, 3.36], [82.34, 3.36], [98.71, 3.09], [120.72, 3.01]];
  const eastBank = east.map(([t, d]) => p(t, d));
  lip(eastBank.slice(0, 2), -1);
  lip(eastBank.slice(2), -1);
  for (const [l, r] of [[72, 77.94], [82.34, 120.72], [130.12, 140.12]]) {
    stripe(white, l, r, -4.72, 0.13);
  }
  const shoulder = (a, b, d) => [p(a, d), p(b, d)];
  lip(shoulder(130.12, 140.12, 3.1), -1);
  for (const dir of [-1, 1]) {
    const t = drive + dir * 4.7, d = dir < 0 ? 3.01 : 3.1;
    const turn = curve(p(t, d), p(t - dir * 1.7, d), p(t - dir * 1.7, d - 1.7));
    kerbs.ribbon(turn, 0.62, false);
    asphalt.shape([p(t - dir * 2.1, d + 0.45), ...turn]);
  }
  const west = [[58.84, 13.96], [76.16, 13.73], [78, 13.53]];
  lip(west.map(([t, d]) => p(t, d)), 1);
  lip(shoulder(100, 140.1, 13.49), 1);
  stripe(white, 58.84, 78, 4.87, 0.13);
  stripe(white, 100, 140.1, 4.87, 0.13);
  for (const dir of [-1, 1]) {
    const x = grace + dir * 3.75;
    const turn = curve(p(x + dir * 3.9, 13.51), p(x, 13.51), p(x, 17.38));
    kerbs.ribbon(turn, 0.64, false);
    asphalt.shape([p(x - dir * 0.42, 13.08), ...turn]);
  }

  // The retained walk crosses the entire mouth of Grace. Its north
  // half was paved as sidewalk beyond the old street grid. Continue
  // the existing 60 cm bars from the central node to the opposite lip.
  const { pts, width } = plan.paths.find(path => path.id === 1140671176);
  const cross = edgeFrame(pts[1], pts[0]).point;
  // Flare the bed into both street edges so the bars never end on
  // a separate strip of asphalt in the middle of the walking surface.
  crossingBed.shape([
    ...curve(p(81.7, 13.51), p(82.54, 13.54), p(82.54, 14.3)),
    p(82.54, 16.44), ...curve(p(82.54, 17.2), p(84.62, 17.2), p(84.62, 18.41)),
    ...curve(p(92.05, 18.41), p(92.05, 17.17), p(93.28, 17.03)),
    ...curve(p(93.28, 14.79), p(93.28, 13.51), p(96.1, 13.51)),
  ]);
  for (let t = 0.79; t < 4.94; t += 1.2) {
    bars.ribbon([cross(t, -width / 2), cross(t, width / 2)], 0.6, false);
  }
  // Keep both ends of the Boush zebra clear of the scored panels.
  crossingBed.shape([
    ...curve(p(77.94, 3.36), p(78.28, 3.36), p(78.28, 2.23)),
    ...curve(p(81.75, 2.23), p(81.75, 3.36), p(82.34, 3.36)),
    p(82.34, 13.51), p(81.92, 15.28), p(78.4, 15.28), p(78, 13.53),
  ]);

  // Through flags continue from the existing studio frontage. Widen
  // the paving back to the glass under the projecting brick volume.
  brick.shape([p(71.9, -4.48), p(113.76, -4.48), p(121, -0.8), p(121, 3.11), p(71.9, 3.36)]);
  const sill = -0.26;
  for (let i = 1; i < east.length; i++) {
    const [a, start] = east[i - 1], [b, end] = east[i];
    const left = i === 2 ? 2.25 : start, right = i === 2 ? 2.25 : end;
    const width = (left + right) / 2 - sill;
    landings.push({ length: b - a, width, files: 2, at(t, d) {
      const edge = left + (right - left) * t / (b - a);
      return p(a + t, sill + (edge - sill) * (0.5 + d / width));
    } });
  }
  for (const [a, b, back] of [[68.09, 83.2, -2.96], [83.2, 108.6, -4.46]]) {
    const width = sill - back;
    landings.push({ length: b - a, width, files: 2, at: (t, d) => p(a + t, back + width / 2 + d) });
  }
  const westWalk = plan.paths.find(path => path.id === 400661301);
  const flags = westWalk.pts.slice(0, 4).reverse();
  brick.shape([p(41.08, 13.7), p(78, 13.53), p(82.69, 15.52), p(82.69, 18.84), p(41.08, 18.84)]);
  walks.ribbon(flags, westWalk.width, false);
  panels(downtown, flags, westWalk.width);
  const north = plan.paths.find(path => path.id === 400665800);
  panels(downtown, north.pts.slice(2, 4), north.width);
}

// Fit the two files of flags to the changing width of the Boush walk.
// Break the transverse headers at the door jambs and the curb bends.
function studioPaving(p, lip, landings, shadows) {
  const back = -0.26;
  const cuts = [-3.1, 0, 8.18, 13, 16, 23, 30, 36.95, 43.5, 52.4, 59, 65.54, 72];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], length = b - a;
    const start = lip(a), end = lip(b), width = (start + end) / 2 - back;
    // Follow the straight granite units between stations.
    landings.push({ length, width, at(t, d) {
      const edge = start + (end - start) * t / length;
      return p(a + t, back + (edge - back) * (0.5 + d / width));
    } });

    // Shade the trailing joint of each header. A wider falloff sits
    // against the raised stone only, leaving the drive end flush.
    const joint = r => [p(b - r, end), p(b + r, end), p(b + r, back), p(b - r, back)];
    shadows.patch(0, STREET, 0, 0, [[joint(0.004), 0.26], [joint(0.038), 0]], 0.001);
    if (a >= 13) {
      const strip = r => [p(a, start + r), p(b, end + r), p(b, end - r), p(a, start - r)];
      shadows.patch(0, STREET, 0, 0, [[strip(0.012), 0.38], [strip(0.066), 0.17], [strip(0.19), 0]], 0.001);
    }
  }

  // Return the paving into both recesses without crossing the through flags.
  for (const [a, b, sill] of [[0, 8.18, -2.13], [65.54, 68.09, -1.35]]) {
    const width = back - sill;
    landings.push({ length: b - a, width, files: 1, at: (t, d) => p(a + t, sill + width / 2 + d) });
  }
}

// Follow the covered drive on Boush. Two short ways stop at opposite
// edges of the canopy, where a standard round end would touch the bank.
export const bankLanes = new Set([400685152, 1180052142]);

const curve = (a, b, c) => Array.from({ length: 9 }, (_, j) => {
  const t = j / 8;
  return a.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[i] + t * t * c[i]);
});

// The low stone bed stops partway across the centre window. A
// splayed landing opens the rest of that bay to the covered doors.
function bankGarden(mass, shadows, grass, walks, landings) {
  const left = -332.84, right = -323.64;
  const bed = d => [[left + d, 260.42 + d], [right - d, 260.42 + d],
    [right - d, 263.86 - d], [left + 0.72 + d, 263.86 - d], [left + d, 263.14 - d]];
  grass.shape(bed(-0.21));
  mass.block(bed(0), { top: 0.31, tone: FRONTAGE.roofs[1], roof: FRONTAGE.cornice, edges: false });
  mass.loft(bed(0.14), bed(0.17), 0.31, 0.34, FRONTAGE.bronze, { cap: true });
  shadows.pad((left + right) / 2, STREET, 262.14, right - left - 0.32, 3.39, 0, 0.49, 0.61);
  const start = -336.94, width = left - 0.22 - start, length = 5.37;
  const at = (t, d) => {
    const flare = Math.max(0, t - 3.1) * 0.42;
    return [start + (width + flare) * (0.5 + d / width), 260.06 + t];
  };
  walks.shape([at(0, -width / 2), at(0, width / 2), at(3.1, width / 2),
    at(length, width / 2), at(length, -width / 2)]);
  landings.push({ at, width, length, files: 3 });

  // The clipped crown follows the angled end of the bed and turns
  // back against the corner pier, leaving both paths clear.
  for (let j = 0; j <= 6; j++) {
    const end = j === 6;
    const x = end ? -324.88 : left + 1.26 + 1.34 * j;
    const z = end ? 261.34 : 262.46 + 0.045 * Math.sin(j * 2.4);
    const h = end ? 2.71 : 1.18 + 0.044 * Math.cos(j * 1.7);
    const crown = r => Array.from({ length: 12 }, (_, k) => {
      const angle = (k + 0.5) * Math.PI / 6;
      return [x + r * 1.12 * Math.cos(angle), z + r * 0.81 * Math.sin(angle)];
    });
    mass.loft(crown(0.85), crown(1), 0.34, 0.66, leafTints[4]);
    mass.loft(crown(1), crown(end ? 0.58 : 0.94), 0.66, h - 0.17, leafTints[2]);
    mass.loft(crown(end ? 0.58 : 0.94), crown(end ? 0.31 : 0.72), h - 0.17, h, leafTints[0], { cap: true });
  }
}

function bankCourt(road, { brick, walks, grass, bars, yellow, borders, landings }, kerbs, asphalt, mass, shadows) {
  // Follow the offset in West Freemason, stopping clear of the zebra.
  const bend = road.pts.filter(([x]) => x < -322 && x > -395);
  for (const d of [-0.125, 0.125]) yellow.ribbon(bend.map(([x, z]) => [x, z + d]), 0.105, false);

  // Turn the rear aisle into the covered drive. Fit the two kerbs to
  // its taper, ending both before the full width of the crossing.
  const { pts: [landing, centre, westWalk], width: crossingWidth } = plan.paths.find(p => p.id === 1215394591);
  const crossing = centre[1], stop = Math.min(crossing, westWalk[1]) - crossingWidth / 2 - 0.08;
  const elbow = d => curve([-340.6, 220.61 + d], [-344.36 + d, 220.61 + d], [-344.36 + d, 225.6]);
  const east = [elbow(0).at(-1), [-344.02, 255.79], [-343.86, 260.68],
    ...curve([-343.78, 262.33], [-343.54, 263.87], [-343.54, stop])];
  const west = [[-348.26, 225.6], [-347.46, 255.79], [-347.24, 260.68],
    ...curve([-347.22, 262.33], [-347.26, 263.87], [-347.26, stop])];
  const mouths = [];
  for (const [line, sign] of [[west, -1], [east, 1]]) {
    const stations = line.map(([x, z]) => d => [x + sign * d, z]);
    if (line === east) {
      const inner = elbow(1);
      const turn = elbow(0).slice(0, -1).map(([x, z], i) => {
        const [u, v] = inner[i];
        return d => [x + d * (u - x), z + d * (v - z)];
      });
      stations.unshift(...turn);
    }
    sidewalkCurb(mass, stations, 0.3, false);
    borders.push({ stations, width: 0.3 });
    kerbs.shape([...stations.map(p => p(0)), ...stations.map(p => p(0.44)).reverse()]);

    // Return each gutter flush into the main carriageway. The road
    // follows the mapped bend, so the two ends meet at different heights.
    const x = line.at(-1)[0], end = x + sign * 2.42;
    const i = bend.findIndex(([u], j) => j && (u - end) * (bend[j - 1][0] - end) <= 0);
    const [ax, az] = bend[i - 1], [bx, bz] = bend[i];
    const lip = az + (bz - az) * (end - ax) / (bx - ax) - road.width / 2;
    const arc = curve([x, crossing], [x, lip], [end, lip]);
    kerbs.ribbon(arc, 0.54, false);
    mouths.push([...arc, [end, lip + 0.45]]);
  }
  const [left, right] = mouths;
  asphalt.shape([[-348.68, 217.3], [-344, 217.3], ...elbow(0).slice(0, -1), ...east,
    ...right, ...left.slice().reverse(), ...west.slice().reverse()]);
  bars.stripes([left[0], right[0]], 2.4);
  walks.ribbon([westWalk, left[0]], 2.4, false);
  walks.ribbon([right[0], landing], 2.4, false);
  const length = left[0][0] - westWalk[0];
  landings.push({ length, width: 2.4, files: 2, at(t, d) {
    return [westWalk[0] + t, westWalk[1] + (crossing - westWalk[1]) * t / length - d];
  } });
  brick.shape([[-344.5, 220.58], [-323.4, 220.64], [-323, 227.6], [-344.5, 227.6]]);
  grass.shape([[-343.44, 226.73], ...curve([-343.44, 225.4], [-343.44, 222.93], [-340, 222.93]),
    [-325, 222.93], [-323.49, 224.38], [-323.49, 226.73]]);
  // Continue the inside of the elbow along the aisle, easing the
  // last stones back to grade before the skewed crossing on Boush.
  const bank = [[-340.6, 220.61], [-333.09, 220.86], [-323.19, 220.97]];
  const stations = bank.map(([x, z]) => d => [x, z + d]);
  sidewalkCurb(mass, stations, 0.3, false);
  borders.push({ stations, width: 0.3 });
  kerbs.ribbon(bank, 0.76, false);

  // Follow the bend between the drive apron and the corner ramp.
  // Where the road pinches, hold the kerb outside the full walk.
  const { pts: [a, b], width } = plan.paths.find(p => p.id === 400685153);
  const edge = bend.filter(([x]) => x >= b[0] && x <= a[0]);
  const lip = edge.map(([x, z]) => {
    const walk = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    return [x, Math.max(z - road.width / 2, walk + width / 2 + 0.38)];
  });
  lip.push([b[0], b[1] + crossingWidth / 2 + 0.38]);
  banks(mass, borders, lip, 0, [-1]);
  kerbs.ribbon(lip, 0.78, false);
  walks.shape([...lip, b, a]);

  // Fan the two entrances into the continuous sidewalk. Leave the
  // forecourt level all the way under the canopy to the inset doors.
  walks.shape([[-343.54, 258.39], [-336.94, 258.39], [-336.94, 266.69], [-343.54, 266.7]]);
  bankGarden(mass, shadows, grass, walks, landings);
}

function freemasonAprons({ brick, walks, grass, white }, kerbs, mass) {
  // The shallow garden extends from Epworth's south wall to the walk.
  // Clip its corners to keep both arched entries open to the crossings.
  brick.shape([[-292.7, 257.89], [-254, 257.84], [-252.66, 265.81],
    [-252.66, 269.25], [-293.2, 269.25]]);
  grass.shape([[-284.64, 259.27], [-264.19, 259.21], [-264.19, 262.93],
    ...curve([-264.19, 263.02], [-264.19, 265.24], [-266.36, 265.24]),
    [-282.91, 265.39], [-284.64, 263.66]]);
  walks.shape([[-289.76, 253.61], [-284.18, 253.61], [-284.18, 259.19], [-289.76, 259.19]]);
  walks.ribbon([[-286.96, 259.15], [-286.96, 263.86], [-289.76, 266.71]], 3.08);
  walks.ribbon([[-261.92, 259.16], [-261.92, 267.23]], 3.28, false);
  roundedCurb([[-288.58, 269.03], [-250.34, 269.2]], kerbs, mass);
  white.ribbon([[-288.58, 269.56], [-250.34, 269.73]], 0.13, false);
  // Continue the paved verge around the double entrance to the lot.
  // Keep the kerbs well behind the two flush pedestrian crossings.
  brick.shape([[-253.89, 262.88], [-221.2, 262.88], [-221.2, 269.94], [-253.89, 269.4]]);
  const loop = [[-252.36, 244.64], [-252.36, 261.32],
    ...curve([-252.36, 261.49], [-252.36, 263.04], [-251.56, 263.04]), [-248.86, 263.04]];
  roundedCurb(loop, kerbs, mass);
  roundedCurb([[-225.68, 263.19], [-221.06, 263.19]], kerbs, mass);
  const island = [...curve([-240.98, 261.86], [-240.97, 264.64], [-238.32, 264.64]),
    ...curve([-236.08, 264.64], [-233.55, 264.64], [-233.55, 261.86])];
  grass.shape(island);
  roundedCurb(island, kerbs, mass);
  walks.ribbon([[-253.22, 236.9], [-253.22, 262.98], [-251.38, 265.08], [-249.84, 267.23]], 1.14, false);
}

// Join the two mapped approaches through the covered way. Taper to a
// single carriageway between the two walks under the apartments.
export const mewsLanes = new Set([408624604, MEWS.way, 1166312086]);

function mewsApproach(roads, runs, { brick, grass, borders, landings, white }, kerbs, asphalt, mass) {
  const [[west, z], [east, v]] = roads.find(r => r.id === MEWS.way).pts;
  const [end, t] = roads.find(r => r.id === 1166312086).pts.at(-1);
  const middle = (MEWS.north + MEWS.south) / 2;
  brick.shape([[-297.8, 281], [-285, 281], [-285, 421.6], [-297.8, 421.6]]);
  brick.shape([[west, MEWS.north], [end, t - 5.2], [end, t + 5.2], [west, MEWS.south]]);

  // Use the same lane taper as the median. Fit the lawns between
  // the granite header and the surveyed, slightly skewed through walk.
  const shoulder = s => {
    const run = runs.find(r => r.start <= s && s < r.end && r.centre(s) > -306);
    return run.centre(s) + run.half(s);
  };
  // Recess the parking behind the through stripe. At the corner the
  // striped lead-in starts beyond the crosswalk, and the last stall
  // gives way to the taper from the second lane.
  const taper = 3.5;
  const bays = [
    { start: 281, first: 298.5, last: 318.25, end: 325.5, count: 3, depth: 1.82 },
    { start: 333, first: 336.5, last: 368.5, end: 372, count: 5, depth: 2.04 },
    { start: 388, first: 391.5, last: 413.5, end: 417, count: 3, depth: 2.04 },
  ];
  const gutter = s => {
    const bay = bays.find(({ start, end }) => s >= start && s <= end);
    if (!bay) return shoulder(s);
    const u = Math.min(1, (s - bay.start) / taper, (bay.end - s) / (bay.end - bay.last));
    return shoulder(s) + bay.depth * u * u * (3 - 2 * u);
  };
  const apron = bays[0];
  const overlap = Math.max(...bays.map(b => b.depth)) + 0.15;
  for (let s = apron.first - 2.4; s >= apron.start + taper; s -= 2.8) {
    white.ribbon([[shoulder(s) - 0.32, s], [gutter(s + 1.92) - 0.19, s + 1.92]], 0.13, false);
  }
  for (const { first, last, count } of bays) {
    const pitch = (last - first) / count;
    for (let i = 0; i <= count; i++) {
      const s = first + i * pitch;
      const skew = i === 0 && first !== apron.first ? -1.48 : i === count ? 1.48 : 0;
      white.ribbon([[shoulder(s) - 0.32, s + skew], [gutter(s) - 0.19, s]], 0.1, false);
    }
  }
  const path = plan.paths.find(p => p.id === 625191252);
  const walk = (s, d) => {
    const i = path.pts.findIndex((p, j) => j > 5 && p[1] >= s);
    const [x, a] = path.pts[i - 1], [u, b] = path.pts[i];
    return x + (s - a) * (u - x) / (b - a) + d * path.width / 2;
  };
  for (const [a, b] of [[323, 331], [336, 346],
    [352, 361], [365, 372], [388, 398], [404, 415]]) {
    const lawn = [];
    for (const side of [-1, 1]) {
      const start = side < 0 ? a : b;
      for (let j = 0; j <= 8; j++) {
        const s = start - side * j * (b - a) / 8;
        const x = side < 0 ? gutter(s) + 0.78 : walk(s, -1) - 0.27;
        lawn.push([x - (j === 0 || j === 8 ? side * 0.26 : 0), s]);
      }
    }
    grass.shape(lawn);
  }

  // Continue the cut stone through the radius, dropping it to grade
  // before the walk crosses the covered drive. The asphalt follows
  // these same stations as it narrows to the width under the arch.
  const lastStone = 419.8;
  const edges = [-1, 1].map(side => {
    const corner = middle + side * 5.2, start = side < 0 ? 281 : lastStone;
    // Pin the granite joints to each change of slope. Use finer
    // stations on the returns so the asphalt and fascia stay tangent.
    const bank = [];
    const breaks = [start, corner, ...bays.flatMap(b => [b.start, b.start + taper, b.last, b.end])]
      .filter(s => (s - start) * (s - corner) <= 0);
    const cuts = [...new Set(breaks)].sort((a, b) => side * (b - a));
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], span = cuts[i] - a;
      const n = Math.ceil(Math.abs(span) / (Math.abs(span) <= 7.25 ? 0.65 : 1.5));
      for (let j = 0; j < n; j++) {
        const s = a + span * j / n;
        bank.push(d => [gutter(s) + d, s]);
      }
    }
    // Use the actual kerb stations for the asphalt too so that the
    // pavement and stone meet throughout the curved returns.
    asphalt.shape([...bank.map(at => at(0)), ...bank.map(at => at(-overlap)).reverse()]);
    const radius = 1.88, cx = gutter(corner) + radius;
    const bend = Array.from({ length: 13 }, (_, i) => {
      const a = i * Math.PI / 24;
      return d => [cx - (radius - d) * Math.cos(a), corner - side * (radius - d) * Math.sin(a)];
    });
    bend.push(d => [walk(middle, -1) - 0.34, middle + side * (3.08 + d)]);
    const stations = [...bank, ...bend];
    const line = d => stations.map(at => at(d));
    kerbs.shape([...line(-0.12), ...line(0.56).reverse()]);
    sidewalkCurb(mass, stations, 0.34);
    borders.push({ stations, width: 0.34 });
    const lane = [[west, z + side * MEWS.width / 2], [east, v + side * MEWS.width / 2],
      [-269, v + side * 3.75], [end, t + side * 3.75]];
    roundedCurb(lane.slice(0, 3), kerbs, mass);
    kerbs.ribbon(lane.slice(2), 0.64, false);
    return [[-300.08, corner], ...bend.map(at => at(0)), ...lane];
  });
  asphalt.shape([...edges[0], ...edges[1].reverse()]);

  // Wrap the last parking taper into the College Place gutter.
  // Meet the north bank at its first joint. Both crossing heads
  // share a flush turn, with raised stone only above the ladder.
  const joint = [-290.6, 424.27];
  const turn = curve([gutter(lastStone), lastStone], [gutter(420), 424.08], [-294.54, 424.14]);
  const lipLine = [...turn, joint];
  asphalt.shape([[-298, 424.42], [-298, lastStone], ...lipLine, [joint[0], 424.42]]);
  kerbs.ribbon(lipLine, 0.64, false);
  brick.shape([...lipLine, [joint[0], 421.5], [-289.7, 421.5], [-289.7, lastStone]]);
  banks(mass, borders, lipLine, 0, [1], false);

  // Swing from the start of the parking taper onto the surveyed
  // cross street. Keep the entire radius flush with the crossing.
  const toe = gutter(apron.start), radius = 4.84, lip = 276.74;
  const corner = Array.from({ length: 17 }, (_, i) => {
    const angle = i * Math.PI / 32;
    return d => [toe + radius - (radius - d) * Math.cos(angle),
      apron.start - (apron.start - lip - d) * Math.sin(angle)];
  });
  const endX = -260.3;
  const channel = [...corner, d => [endX, lip + d]];
  kerbs.shape([...channel.map(at => at(0.45)), ...channel.map(at => at(-0.21)).reverse()]);
  asphalt.shape([[toe - 0.52, lip - 0.34], [toe - 0.52, apron.start],
    ...corner.map(at => at(0)), [endX, lip], [endX, lip - 0.34]]);
  // Raise the granite beyond the diagonal link and lower it before
  // the drive. The narrow strip behind it stays paved to the walk.
  const edge = [toe + radius + 1.88, endX].map(x => d => [x, lip + d]);
  sidewalkCurb(mass, edge, 0.32);
  brick.shape([[toe + radius, lip], [endX, lip], [endX, 279.32], [toe + radius, 279.32]]);

  // Splay the two shop thresholds from the recessed glazing onto
  // the through walk. The wing runs at a slight angle to the paving.
  const { ring } = building(408624601);
  const wing = edgeFrame(ring[10], ring[11]);
  const footway = edgeFrame(path.pts[2], path.pts[1]);
  for (const [x, width] of [[4.5, 4.38], [13.55, 5.72]]) {
    const door = d => wing.point(x + d, -0.62);
    const tie = d => footway.point(door(d)[0] - path.pts[2][0], -path.width / 2);
    const length = door(0)[1] - tie(0)[1];
    landings.push({ length, width, files: 3, at(t, d) {
      const u = t / length, [x, z] = tie(d * 1.18), [a, b] = door(d);
      return [x + u * (a - x), z + u * (b - z)];
    } });
  }

  // Stone fans across the two legs of the recessed lobby, stopping
  // at the entrance arch and the glass beside the lantern.
  for (const [centre, x, width] of [[295.3, -286.45, 3.48], [299.91, -290.56, 2.84]]) {
    const length = x - walk(centre, 1);
    landings.push({ length, width, at(t, d) {
      const u = t / length, s = centre - d * (1.22 - 0.22 * u);
      return [walk(s, 1) * (1 - u) + x * u, s];
    } });
  }
}

// The two narrow branches of Bute and Charlotte share a wider throat
// at Boush. Carry a single gutter past the change of road width, with
// a rounded return on the green between the branches.
function buteFrontage({ brick, walks, downtown, borders, landings, white }, kerbs, asphalt, mass, turf) {
  const shops = [[-293.4, 109.63], [-289.49, 108.32], [-285.16, 107.38],
    [-280.46, 106.66], [-275.01, 106.08], [-270.49, 105.76],
    ...curve([-265.88, 105.73], [-260.84, 105.68], [-255.34, 106.67]),
    ...curve([-244.45, 108.94], [-240.64, 109.53], [-238.02, 109.53]), [-226, 109.65]];
  const opposite = [[-295.67, 102.11], [-291.58, 100.73], [-286.67, 99.62],
    [-281.48, 98.83], [-275.72, 98.21], [-270.73, 97.88],
    ...curve([-266.23, 97.84], [-262.48, 97.81], [-259.2, 94.43]), [-257.49, 92.7]];
  // Continue the back of the Charlotte island to the tangent of
  // the adjoining kerb, closing the unpaved wedge at the path.
  const tip = [...curve([-253.92, 96.45], [-257.37, 100.12], [-253.39, 100.92]),
    [-238.23, 104.45], [-226, 104.51]];
  const point = [[-244.47, 90.33], [-248.15, 92.27], [-251.01, 94.07], [-252.57, 95.2], ...tip];
  roundedCurb(opposite, kerbs, mass);
  charlottePoint(mass, point, kerbs, borders);
  // Keep each section square to the gutter. Meet the first stone of
  // the Granby run on the same transverse cut at the service lane.
  const stations = shops.map(([x, z], i) => {
    const [a, b] = shops[Math.max(0, i - 1)], [u, v] = shops[Math.min(i + 1, shops.length - 1)];
    const slope = i === shops.length - 1 ? 0 : (v - b) / (u - a);
    return d => [x - slope * d, z + d];
  });
  borders.push({ stations, width: 0.29 });
  kerbs.ribbon(stations.map(at => at(0.14)), 0.68, false);
  const shoulder = stations.filter(at => at(0)[0] >= -260.81).slice(0, -1);
  charlotteShopCurb(mass, stations, shoulder);
  white.ribbon(shoulder.map(at => at(-0.32)), 0.14, false);
  asphalt.shape([...shops, [-226, 107.25], [-238, 107.16], [-260.8, 101.75],
    [-275.38, 102.15], [-285.96, 103.51], [-294.24, 105.75]]);
  asphalt.shape([...opposite, [-255.55, 94.59], [-260.81, 101.75],
    [-275.38, 102.15], [-285.96, 103.51], [-294.24, 105.75]]);
  asphalt.shape([...tip, [-226, 107.25], [-238, 107.16], [-260.81, 101.75], [-255.55, 94.59]]);
  brick.shape([...point, [-226, 86.32], [-242.62, 90.12]]);
  // Turn a flush brick header around the turf. Meet the grass on
  // both sides of the path without carrying it over the inner verge.
  const lawn = [[-244.91, 92.53], ...curve([-249.28, 95.34], [-254.81, 99.48], [-250.89, 100.36]),
    [-237.6, 103.71], [-226, 103.79]];
  banks(mass, borders, lawn, 0, [-1], false);
  turf.shape([...lawn, [-226, 86.53], [-242.42, 92.53]]);

  // Flush landings link the inset shop doors to the walk. Wrap the
  // larger corner entrance around the clipped face below the tower.
  walks.shape([[-294.72, 116.06], [-284.36, 111.93], [-281.56, 111.48],
    [-281.21, 115.86], [-289.41, 121.04], [-294.01, 121.16]]);
  // Turn the through-walk around the bend, then taper the final
  // section to match the narrower flags on the way to Granby.
  const walk = plan.paths.find(p => p.id === 400685160);
  const axis = [...walk.pts.slice(0, 8), [-253.84, 111.04], [-244.46, 111.21],
    [-238.02, 111.33], [-226, 111.51]];
  const start = downtown.length;
  panels(downtown, axis, walk.width);
  for (const run of downtown.slice(start)) {
    run.promenade = true;
    const at = run.at;
    run.at = (t, d) => {
      const x = at(t, 0)[0];
      const taper = Math.max(0, (x + 253.84) / 27.84);
      return at(t, d * (1 - 0.17 * taper / run.half));
    };
  }
  // Fan the flags from the back of the walk into the two recessed
  // doorways. Nothing stands on the public side of the piers.
  const { ring } = building(408624623);
  for (const { edge, left, right, files } of charlotteDoors) {
    const { point } = edgeFrame(ring[edge], ring[edge + 1]);
    const width = right - left - 0.54;
    const l = point(left + 0.27, -1.31), r = point(right - 0.27, -1.31);
    const front = edge === 4 ? [-272.91, 112.32] : [-247.99, 112.32];
    const back = edge === 4 ? [-269.07, 112.15] : [-241, 112.39];
    const span = Math.hypot(l[0] - front[0], l[1] - front[1]);
    walks.shape([front, back, r, l]);
    landings.push({ length: span, width, files, at(t, d) {
      const a = 0.5 + d / width, b = t / span;
      return front.map((x, i) => (x + a * (back[i] - x)) * (1 - b) + b * (l[i] + a * (r[i] - l[i])));
    } });
  }
}

// The northbound gutter swings out past the two shops and meets
// the tangent of the Greens Court return. Set the crossing, verge
// breaks and entrance flags off the same pair of sidewalk edges.
function buteWalk(road, { borders, walks, landings, trees }, kerbs, asphalt, mass, turf, shadows) {
  const samples = carriagewayEdges(road).right.map(at => at(0)).reverse();
  const { pts, width } = plan.paths.find(p => p.id === 400685159);
  const first = 120.3, last = 154.89;
  const lip = z => {
    const i = samples.findIndex(p => p[1] >= z);
    const [x, a] = samples[i - 1], [u, b] = samples[i];
    const t = Math.min(1, (z - first) / 9, (last - z) / 9);
    return x + (u - x) * (z - a) / (b - a) + 0.24 * (1 - Math.cos(Math.PI * t));
  };
  const walk = (z, side) => {
    const i = z < pts[1][1] ? 2 : 1;
    const [x, a] = pts[i], [u, b] = pts[i - 1];
    const slope = (u - x) / (b - a);
    return x + slope * (z - a) + side * width / 2 * Math.hypot(1, slope);
  };
  const runs = (a, b) => {
    const n = Math.ceil((b - a) / 1.5);
    return Array.from({ length: n + 1 }, (_, i) => {
      const z = a + (b - a) * i / n, x = lip(z);
      return d => [x + d, z];
    });
  };

  // The first end is flush with the diagonal Bute crossing. Each
  // break in the raised stone flares to a full width landing.
  const { ring } = building(408624623);
  const doors = [2, 1].map(edge => {
    const wall = edgeFrame(ring[edge], ring[edge + 1]);
    const { l, r, depth } = boushBays(edge, wall.length).find(bay => bay.entry);
    const sill = d => wall.point((l + r) / 2 + d, depth);
    const [x, z] = sill(0);
    shadows.pad(x + depth / 2, STREET, z, -depth, r - l, 0, 0.74, 0.48);
    return { z, sill, span: r - l };
  });
  const [north, south] = doors;
  const parts = [[first, north.z - 2], [north.z + 2, south.z - 2], [south.z + 2, last]];
  const line = [];
  for (const [a, b] of parts) {
    const bank = runs(a, b);
    if (line.length) line.push(...runs(line.at(-1)(0)[1], a).slice(1, -1));
    line.push(...bank);
    sidewalkCurb(mass, bank, 0.34);
    borders.push({ stations: bank, width: 0.34 });

    // Rounded beds taper with the walk. Leave a strip of brick
    // between the grass and the outer file of through paving.
    const start = a + 0.56, end = b - 0.56;
    const lawn = runs(start + 0.38, end - 0.38);
    const inner = z => Math.min(lip(z) + 2.66, walk(z, -1) - 0.48);
    const turn = (z, d) => [
      ...curve([lip(z + d) + 0.72, z + d], [lip(z) + 0.72, z], [lip(z) + 1.1, z]),
      ...curve([inner(z) - 0.38, z], [inner(z), z], [inner(z + d), z + d]),
    ];
    const rim = [...turn(start, 0.38), ...lawn.slice(1, -1).map(at => {
      const z = at(0)[1];
      return [inner(z), z];
    }), ...turn(end, -0.38).reverse(), ...lawn.slice(1, -1).reverse().map(at => at(0.72))];
    turf.shape(rim);
    banks(mass, borders, [...rim, rim[0]], 0, [1], false);
    // Leave the sightline at the crosswalk open. Centre a young
    // street tree in each of the two longer beds.
    if (end - start > 6) {
      const z = (start + end) / 2, at = [(lip(z) + 0.72 + inner(z)) / 2, z];
      trees.push({ id: -1000 - trees.length, at, clearance: 2.92, size: 0.46 });
    }
  }
  const strip = (a, b) => [...line.map(at => at(a)), ...line.map(at => at(b)).reverse()];
  asphalt.shape(strip(-0.85, 0));
  kerbs.shape(strip(-0.12, 0.34));

  // Split each approach at the public walk so no two sets of joints
  // overlap. The street flags spread towards the lowered curb stones.
  for (const { z, sill, span } of doors) {
    for (const side of [-1, 1]) {
      const inner = side > 0, w = inner ? span : 3.1;
      const end = d => inner ? sill(d) : [lip(z + 4 * d / w), z + 4 * d / w];
      const length = Math.abs(end(0)[0] - walk(z, side));
      const at = (t, d) => {
        const v = z - side * d, u = walk(v, side), [x, y] = end(d);
        return [u + (x - u) * t / length, v + (y - v) * t / length];
      };
      const half = w / 2;
      walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
      landings.push({ at, length, width: w, files: 3 });
    }
  }
}

// Greens Court and its southbound service return meet in a single
// tight bend. The default round road ends run under both buildings.
export const greensLanes = new Set([408624615, 408624621]);

// Ease the lip out of Greens Court, following the taper of the turn
// lane. The loft entrance breaks both the verge and the raised stone.
// The shop apron sits just beyond the curve, clear of the service lane.
function loftWalk(runs, { brick, downtown, borders, walks, landings }, kerbs, asphalt, mass, turf, shadows) {
  const at = z => {
    const lane = runs.find(r => z >= r.start && z < r.end && r.centre(z) > -306);
    const t = Math.min(1, (z - 165.18) / 10, (198 - z) / 8);
    const lip = lane.centre(z) + lane.half(z) + 0.39 * (1 - Math.cos(Math.PI * t));
    return d => [lip + d, z];
  };
  const segment = (a, b) => {
    const n = Math.ceil((b - a) / 1.5);
    return Array.from({ length: n + 1 }, (_, i) => at(a + i * (b - a) / n));
  };
  const north = segment(168.89, 186.42), south = segment(190.46, 198);
  const all = [...segment(165.18, 168.89).slice(0, -1), ...north, ...south];
  asphalt.shape([[-299, 165.18], ...all.map(p => p(0)), [-299, 198]]);
  kerbs.shape([...all.map(p => p(0)), ...all.map(p => p(0.34)).reverse()]);
  for (const stations of [north, south]) {
    sidewalkCurb(mass, stations, 0.34);
    borders.push({ stations, width: 0.34 });
  }

  brick.shape([[-298, 154], [-287.78, 154], [-287.78, 205], [-298.2, 205]]);
  for (const [a, b] of [[169.24, 176.49], [179.32, 186.11], [190.79, 197.62]]) {
    const inner = segment(a + 0.46, b - 0.46);
    const p = at(a), q = at(b);
    turf.shape([...curve(p(1.01), p(0.57), inner[0](0.57)),
      ...inner.slice(1, -1).map(s => s(0.57)), ...curve(inner.at(-1)(0.57), q(0.57), q(1.01)),
      ...curve(q(1.97), q(2.41), inner.at(-1)(2.41)), ...inner.slice(1, -1).reverse().map(s => s(2.41)),
      ...curve(inner[0](2.41), p(2.41), p(1.97))]);
  }
  // Meet the two edges of the through walk without crossing its joints.
  const [x0, z0] = plan.paths.find(p => p.id === 400685159).pts[0];
  const [x1, z1] = plan.paths.find(p => p.id === 400685158).pts[2];
  const walk = z => x0 + (x1 - x0) * (z - z0) / (z1 - z0);
  const { ring } = building(408624612);
  const shop = edgeFrame(ring[3], ring[0]);
  const { depth, half } = greensEntry;
  const [sx, sz] = shop.point(shop.length / 2, -depth);
  // Stop the apron at each edge of the through walk. The sill follows
  // the skew of the shop, the street end follows the turning lane.
  for (const door of [false, true]) {
    const span = door ? half - 0.08 : 1.21;
    const length = door ? sx - walk(sz) - 1.2 : walk(sz) - 1.2 - at(sz)(0.34)[0];
    const apron = (t, d) => {
      const [x, z] = shop.point(shop.length / 2 + d, -depth);
      const edge = walk(z) + (door ? 1.2 : -1.2);
      const end = door ? x : at(z)(0.34)[0];
      return [edge + (end - edge) * t / length, z];
    };
    landings.push({ at: apron, width: span * 2, length, files: 2 });
    walks.shape([apron(0, span), apron(length, span), apron(length, -span), apron(0, -span)]);
  }
  shadows.pad(sx - depth / 2, STREET, sz, depth, half * 2, 0, 0.78, 0.48);
  const z = 188.44, width = 3.28;
  panels(downtown, [at(z)(0.34), [walk(z) - 1.2, z]], width);
  panels(downtown, [[walk(z) + 1.2, z], [-287.78, z]], width);
  shadows.pad(-288.79, STREET, z, 1.38, width, 0, 0.78, 0.48);
}

function greensCourt(kerbs, asphalt, mass, { walks, landings }) {
  // Return the inner gutter around the surveyed brick corner. Use
  // the two wall normals so the last segment follows the rear lane.
  const { ring } = building(408624612);
  const wall = edgeFrame(ring[0], ring[1]), rear = edgeFrame(ring[1], ring[2]);
  const radius = 0.36;
  const north = [[-293.7, 157.86], [-289.4, 157.87],
    ...curve([-239.58, 158.76], [-233.06, 158.88], [-233.08, 164.42]), [-233.12, 183.18],
    [-234.74, 190.95], [-234.79, 197.94], [-234.63, 198.44], [-232.97, 201.01], [-232.59, 226.93]];
  const corner = Array.from({ length: 9 }, (_, i) => {
    const angle = Math.PI * i / 16;
    const u = wall.point(wall.length, radius * Math.cos(angle));
    const v = rear.point(0, radius * Math.sin(angle));
    return [u[0] + v[0] - ring[1][0], u[1] + v[1] - ring[1][1]];
  });
  const south = [[-293.7, 162.04], wall.point(0, radius), ...corner,
    rear.point(rear.length, radius), [-238.73, 183.18], [-238.68, 205],
    [-238.04, 207.74], [-238.07, 226.93]];
  // Flare the loading aprons across the flush gutter. The doorway
  // recess and the start of the asphalt use the same wall datum.
  for (const { l, r, loading } of courtBays(wall.length)) {
    if (!loading) continue;
    const length = courtInset + radius, half = (r - l) / 2;
    const at = (t, d) => wall.point(l + half + d * (1 + 0.28 * t / length), t - courtInset);
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    landings.push({ at, width: half * 2, length, files: 3 });
  }
  for (const [points, sign, x, z] of [[north, -1, -296.67, 154.89], [south, 1, -296.84, 165.18]]) {
    const turn = radius => Array.from({ length: 11 }, (_, i) => {
      const a = i * Math.PI / 20;
      return [-293.7 - radius * Math.cos(a), z - sign * radius * Math.sin(a)];
    });
    const radius = -293.7 - x;
    // Keep the stone on the sidewalk side of the asphalt arc. Lower
    // the ends where the returns meet the paved thresholds.
    const stations = turn(radius).map(([u, v]) =>
      d => [u + (-293.7 - u) * d / radius, v + (z - v) * d / radius]);
    sidewalkCurb(mass, stations, 0.34);
    kerbs.ribbon(turn(radius - 0.17), 0.34, false);
    kerbs.ribbon(points, 0.58, false);
    points.unshift(...turn(radius).slice(0, -1));
  }
  asphalt.shape([[-298, 154.89], ...north, ...south.reverse(), [-298, 165.18]]);
}

// Between College Place and Tazewell the extra lane switches sides.
// Interpolate the two gutters independently. The wider approach starts
// before its mapped node, avoiding a square shoulder across the lane.
function collegeBlock({ brick, white, walks, borders, trees, downtown, landings }, kerbs, asphalt, mass, turf, shadows) {
  const ease = t => {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  };
  const west = z => -314.38 - 1.29 * ease((z - 451) / 20);
  // Ease the gutter in at the market landing, then open it back
  // out before the lane tapers. Leave the through walk on its line.
  const east = z => -296.14 - 1.08 * ease((z - 479) / 10)
    + 0.61 * ease((5.5 - Math.abs(z - 465.5)) / 4);
  const [left, right] = medianIsland(436.55, 509.12, (z, scale) => {
    const l = -309.19 + 1.88 * ease((z - 451) / 23);
    const r = -303.83 + 1.27 * ease((z - 475) / 20);
    const centre = (l + r) / 2, half = (r - l) * scale / 2;
    return [[centre - half, z], [centre + half, z]];
  }, turf, kerbs, mass);
  // Follow the median's changing centre with low planting. Break
  // the bed opposite the cross paths and keep both refuges clear.
  for (let i = 9; i < left.length - 9; i++) {
    const [u, z] = left[i], v = right[i][0];
    if (Math.abs(z - 465.5) < 3) continue;
    const x = (u + v) / 2, width = (v - u) * 0.29;
    for (const side of [-1, 1]) {
      const cx = x + side * width * 0.48, cz = z + side * 0.32;
      const h = 0.42 + 0.1 * Math.sin(i * 4 + side);
      const row = r => Array.from({ length: 9 }, (_, j) => {
        const a = j * Math.PI * 2 / 9 + i;
        return [cx + r * width * 0.75 * Math.cos(a), cz + r * 1.21 * Math.sin(a)];
      });
      mass.loft(row(0.78), row(1), 0, h * 0.54, leafTints[4]);
      mass.loft(row(1), row(0.66), h * 0.54, h, leafTints[i % 3], { cap: true });
    }
    shadows.pad(x, STREET, z, width * 2, 1.8, 0, 0.63, 0.44);
  }
  const lip = (line, side) => {
    const stations = line.map(([x, z]) => d => [x + side * d, z]);
    kerbs.ribbon(line, 0.56, false);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  };
  for (const side of [-1, 1]) {
    const outer = side < 0 ? west : east;
    const bank = side < 0 ? left : right;
    const stations = bank.map(([, z]) => z);
    stations.push(464, 467);
    if (side > 0) stations.push(460, 461, 462, 463, 468, 469, 470, 471);
    const edge = stations.sort((a, b) => a - b).map(z => [outer(z), z]);
    asphalt.shape([...edge, ...bank.slice().reverse()]);
    const stop = side < 0 ? 487 : 489;
    const start = [outer(stop), stop];
    const curb = [...edge.filter(([, z]) => z < stop), start];
    // Drop the granite at both ends of the public link. The scored
    // apron meets the asphalt between the two lowered stones.
    lip(curb.filter(([, z]) => z <= 464), side);
    lip(curb.filter(([, z]) => z >= 467), side);
    const wall = side < 0 ? -323.1 : -288.97;
    brick.shape([[wall, 431.75], [outer(436), 431.75], ...curb, [wall, stop]]);
    // The narrow planted verge leaves the corner landings and the
    // recessed entrances clear. Break it for a flush mid-block walk.
    for (const [a, b] of [[441, 464], [467, stop - 1]]) {
      const row = [a, ...curb.map(p => p[1]).filter(z => z > a && z < b), b];
      const line = d => row.map(z => [outer(z) + side * d, z]);
      turf.shape([...line(0.62), ...line(1.68).reverse()]);
    }
    const landing = [outer(465.5), 465.5];
    walks.ribbon([[wall, 465.5], landing], 2.6, false);
    kerbs.shape([[outer(464), 464], [outer(467), 467],
      [outer(467) + side * 0.34, 467], [outer(464) + side * 0.34, 464]]);
    if (side > 0) panels(downtown, [landing, [-293.65, 465.5]], 2.6);
    // Carry the white skips up to the pockets on the wider ends.
    for (let z = side < 0 ? 476 : 441; z < (side < 0 ? 505 : 472); z += 7.2) {
      const x = outer(z) - side * 3.74;
      white.ribbon([[x, z], [x, z + 3.3]], 0.13, false);
    }
  }
  // Centre the market row on the grass between the kerb and the
  // flags. Keep both corner fans and the mid-block link open.
  for (const z of [444, 452, 460, 471, 478, 485]) {
    trees.push({ id: -1000 - trees.length, at: [east(z) + 1.15, z], clearance: 4.2, size: 0.88 });
  }
  // Join the median noses through the open intersections. The two
  // granite refuges and the ladder paint sit above this asphalt.
  for (const [a, b] of [[427.4, 436.55], [509.12, 518.5]]) {
    asphalt.shape([[-312, a], [-300, a], [-300, b], [-312, b]]);
  }
  const bend = curve([-296.14, 435.59], [-296.14, 431.79], [-292.34, 431.79]);
  kerbs.ribbon(bend, 0.56, false);
  asphalt.shape([[-296.46, 431.54], ...bend]);

  // Fit the return between the two Tazewell landings.
  // The granite turns only in the gap between the crossing axes.
  const turn = curve([-297.18, 514.39], [-297.17, 516.39], [-294.96, 516.5]);
  turn.push([-293.56, 516.57]);
  walks.shape([...turn, [-293.56, 514.22], [-297.18, 513.92]]);
  kerbs.ribbon(turn, 0.65, false);
  asphalt.shape([[-298.12, 514.39], ...turn, [-293.56, 517.36], [-298.12, 517.36]]);
  banks(mass, borders, turn, 0, [1]);

  // Spread the diagonal threshold into both sidewalks. Each half of
  // the last course meets a different walk, with a joint on the fold.
  const { ring } = building(408624593);
  const door = edgeFrame(ring[6], ring[7]);
  const width = door.length - 0.6;
  const along = edgeFrame(...plan.paths.find(p => p.id === 1324819961).pts);
  const cross = edgeFrame(...plan.paths.find(p => p.id === 1492978539).pts);
  const corner = along.point(along.length - 1.18, 1.2);
  const alongEdge = edgeFrame(corner, along.point(0, 1.2));
  const crossEdge = edgeFrame(corner, cross.point(cross.length, 1.2));
  const length = edgeFrame(door.point(door.length / 2, -0.79), corner).length;
  const at = (t, d) => {
    const [x, z] = door.point(door.length / 2 - d, -0.79);
    const [u, v] = (d <= 0 ? alongEdge : crossEdge).point(Math.abs(d) * 1.56);
    return [x + (u - x) * t / length, z + (v - z) * t / length];
  };
  landings.push({ width, length, at, files: 4 });
  walks.shape([at(0, -width / 2), at(0, width / 2), at(length, width / 2), corner, at(length, -width / 2)]);
}

// The two runs of the public walk meet at Duke. The gutter follows
// College Place independently of the skew in the shopfront.
function collegeApproach(roads, avenues, kerbs, asphalt, mass) {
  const { brick, walks, downtown, landings, borders, crossingBed, grass } = avenues;
  const { pts, width } = plan.paths.find(p => p.id === 1324819960);
  const duke = edgeFrame(pts[3], pts[4]), college = edgeFrame(pts[4], pts[5]);
  for (const side of [duke, college]) {
    walks.ribbon([side.point(0), side.point(side.length)], width, false);
    panels(downtown, [side.point(1.6), side.point(side.length - 1.65)], width);
  }
  const road = roads.find(r => r.id === 1114824587);
  const axis = edgeFrame(road.pts[3], road.pts[2]);
  const edge = (t, extra = 0) => axis.point(t, -road.width / 2 - extra);
  const taper = (t, sign) => Array.from({ length: 9 }, (_, i) =>
    edge(t + i * 0.75, 0.21 * (1 - sign * Math.cos(i * Math.PI / 8))));
  const gutter = [edge(2.4), ...taper(12, 1), ...taper(59, -1), edge(axis.length), [-321.04, 430.76]];
  asphalt.shape([axis.point(2.4), ...gutter, road.pts[1]]);
  kerbs.ribbon(gutter, 0.64, false);
  banks(mass, borders, gutter, 0, [-1]);

  // Turn only between the two lowered sills. Cut the paving back
  // to the crossing so the ladder runs on asphalt all the way across.
  const arc = curve([-317.22, 430.86], [-314.38, 430.94], [-314.38, 431.8]);
  kerbs.ribbon(arc, 0.62, false);
  banks(mass, borders, arc, 0, [-1]);
  crossingBed.shape([[-322.35, 423.21], [-318.52, 423.25], [-312, 424.1],
    [-312, 431.8], ...arc.slice().reverse(), gutter.at(-1), edge(axis.length)]);
  const { ring } = building(407401873);
  brick.shape([[-400.24, 432.54], ...gutter, ...arc, [-314.38, 438.45],
    ring[14], ring[13], ring[12], ring[11], [-394, 512.46], duke.point(0, 1.42)]);
  grass.shape([duke.point(6, -1.74), duke.point(62, -1.74), [-390.26, 450], [-389.83, 503.5]]);
  const shop = edgeFrame(ring[14], ring[15]);
  const slope = (pts[5][1] - pts[4][1]) / (pts[5][0] - pts[4][0]);
  const meet = x => pts[4][1] + (x - pts[4][0]) * slope + width / 2;
  for (const fraction of [0.45, 0.55]) {
    const [x, z] = shop.point(shop.length * fraction, -1.46);
    const length = z - meet(x);
    const at = (t, d) => [x + d, z + (meet(x + d) - z) * t / length];
    landings.push({ at, length, width: 3.48, files: 3 });
    walks.shape([at(0, -1.74), at(0, 1.74), at(length, 1.74), at(length, -1.74)]);
  }

  heritageDrive(ring, avenues, kerbs, asphalt, mass);
}

// The mapped service lane opens into the court behind the shops.
// Leave a drive aisle around both ends of the planted divider.
function heritageDrive(ring, { brick, walks, grass, white }, kerbs, asphalt, mass) {
  const lot = [[-371.12, 510.98], [-373.08, 460.2], [-370.66, 457.38],
    [-344.22, 457.23], [-341.81, 459.72], [-341.52, 484.38], [-344.12, 486.98],
    [-361.28, 487.1], [-363.18, 489.12], [-363.04, 501.8], [-366.6, 510.96]];
  const island = [[-357.35, 464.33], [-356.74, 463.69], [-355.23, 463.69],
    [-354.62, 464.33], [-354.62, 479.49], [-355.23, 480.13], [-356.74, 480.13], [-357.35, 479.49]];
  brick.shape([...ring.slice(5, 11), [-374.4, 511.4], [-356.3, 511.4]]);
  brick.shape([ring[5], ring[4], ring[3], ring[2], [-322.66, 512.43], [-356.3, 512.43]]);
  brick.shape([ring[11], ring[10], [-374.4, 512.44], [-389.52, 512.44]]);
  grass.shape(island);
  asphalt.shape(lot, [island]);
  kerbs.ribbon(lot, 0.58, false);
  roundedCurb([...island, island[0]], kerbs, mass);
  walks.ribbon([[-373.65, 506.74], [-373.98, 455.1], [-339.74, 454.96],
    [-339.45, 488.42], [-358.08, 488.48], [-357.98, 505.61]], 1.54, false);
  for (const [x, side] of [[-357.6, -1], [-354.37, 1]]) {
    for (let i = 0; i <= 6; i++) {
      const z = 463.69 + i * 2.74;
      white.ribbon([[x, z], [x + side * 5.1, z]], 0.09, false);
    }
  }
}

// Service lanes on both sides of the apartment court end in a common
// paved apron. Keep the walk along the galleries and both drives open.
function harbourCourt({ brick, grass, walks, white }, kerbs, asphalt) {
  const lot = [[-375.24, 346.3], [-347.8, 346.2], [-342.05, 350], [-341.66, 392.12],
    [-345.21, 395.72], [-370.61, 395.94], [-374.91, 391.6]];
  kerbs.ribbon([...lot, lot[0]], 0.63, false);
  const bed = [[-362, 348.8], [-354.1, 348.8], [-352.16, 350.78], [-351.76, 386],
    [-353.81, 388.12], [-361.85, 388.2], [-363.85, 386.2], [-364.17, 350.9]];
  grass.shape(bed);
  kerbs.ribbon([...bed, bed[0]], 0.44, false);
  asphalt.shape(lot, [bed]);
  brick.shape([[-376, 346], [-339.6, 346], [-339, 402], [-376, 402]]);
  walks.ribbon([[-341.5, 350], [-341.05, 395], [-345.8, 399.68], [-373.9, 399.86]], 1.55, false);
  for (const [x, side] of [[-370, 1], [-346.2, -1]]) {
    const stripe = i => [x + i * 0.023, 351.8 + i * 2.77];
    for (let i = 0; i <= 13; i++) {
      const [u, z] = stripe(i);
      white.ribbon([[u, z], [u + side * 5.1, z - 0.05]], 0.09, false);
    }
    white.ribbon([stripe(0), stripe(13)], 0.1, false);
  }
  walks.ribbon([[-365, 372.06], [-351, 371.93]], 2.24, false);
}

// The service lane below the Abbey opens into the parking court on
// the west. Stop both raised returns before the through sidewalk.
export const harbourDrive = 20593313;
function harbourWalk(roads, { brick, walks, grass, white, borders }, kerbs, asphalt, mass) {
  const { pts: [court, walk, [x, z]], width } = roads.find(r => r.id === harbourDrive);
  const half = width / 2, radius = 2.64;
  const avenue = roads.find(r => r.id === 1492961064);
  const lip = x - avenue.width / 2;
  const stone = (stations, start = true, end = true) => {
    sidewalkCurb(mass, stations, 0.31, start, end);
    borders.push({ stations, width: 0.31 });
  };
  const sides = [-1, 1].map(sign => {
    const turn = Array.from({ length: 11 }, (_, j) => {
      const a = j * Math.PI / 20;
      return d => [lip - radius + (radius - d) * Math.cos(a),
        z + sign * (half + radius - (radius - d) * Math.sin(a))];
    });
    const lane = [d => [walk[0] - 1.56, walk[1] + sign * (half + d)],
      d => [court[0] + 3.2, court[1] + sign * (half + d)]];
    stone(turn, false, true);
    stone(lane);
    const line = [...turn, ...lane].map(at => at(0));
    line.push(...curve(line.at(-1), [court[0], court[1] + sign * half],
      [court[0], court[1] + sign * (half + 2.84)]).slice(1));
    kerbs.ribbon(line, 0.7, false);
    return [[x, line[0][1]], ...line];
  });
  asphalt.shape([...sides[0], ...sides[1].reverse()]);
  // Single-loaded parking aisle behind the Abbey. Round the turning
  // head and keep a brick path between the aisle and the rear doors.
  const [u, v] = court;
  const rim = [
    [u, v - half - 2.84], ...curve([u, 286], [u, 283.4], [u - 2.6, 283.4]),
    ...curve([-353.16, 283.4], [-355.46, 283.4], [-355.46, 285.7]),
    ...curve([-355.46, 332.6], [-355.46, 335.4], [-352.66, 335.4]),
    ...curve([u - 2.6, 335.4], [u, 335.4], [u, 332.8]), [u, v + half + 2.84],
  ];
  kerbs.ribbon(rim, 0.68, false);
  asphalt.shape(rim);
  brick.shape([[-355.57, 280.98], [-329, 280.98], [-329, 321.1], [u + 0.3, 321.1],
    [u + 0.3, 337.88], [-355.57, 337.88]]);
  for (let i = 0; i <= 16; i++) {
    const t = 286.6 + i * 2.84;
    white.ribbon([[-355.09, t], [-350.1, t]], 0.09, false);
  }
  white.ribbon([[-350.1, 286.6], [-350.1, 332.04]], 0.09, false);
  walks.ribbon([[-342.65, 280], [-342.65, 313.47], [-331.27, 313.47]], 1.42, false);
  brick.shape([[-344, 319], [-314.5, 318], [-314.4, 423.8], [-375.5, 425],
    [-375.5, 416], [-326.2, 416], [-326.2, 340], [-344, 340]]);
  grass.shape([...curve([-341.6, 328.3], [-341.6, 325.96], [-339.27, 325.96]),
    ...curve([-323.8, 325.65], [-321.28, 325.65], [-321.28, 328.17]),
    ...curve([-321.28, 335.64], [-321.28, 337.77], [-323.44, 337.77]),
    [-339.8, 338.1], [-341.6, 336.3]]);

  // Two recessed parking bays share one tapered gutter. Leave the
  // brick forecourt at full width between the two door canopies.
  const [a, b] = avenue.pts.slice(2, 4);
  const edge = t => a[0] + (b[0] - a[0]) * (t - a[1]) / (b[1] - a[1]) - avenue.width / 2;
  const stations = [];
  const section = (t, out) => stations.push(d => [edge(t) - out - d, t]);
  section(z + half + radius, 0);
  for (const [first, count] of [[342, 3], [377, 4]]) {
    const last = first + count * 6.3;
    for (let i = 0; i <= 10; i++) section(first - 4 + 0.4 * i, 1.14 * (1 - Math.cos(Math.PI * i / 10)));
    for (let i = 0; i <= 10; i++) section(last + 0.4 * i, 1.14 * (1 + Math.cos(Math.PI * i / 10)));
    for (let i = 0; i <= count; i++) {
      const t = first + i * 6.3, u = edge(t);
      white.ribbon([[u - 2.09, t], [u - 0.12, t]], 0.09, false);
    }
  }
  section(416.5, 0);
  const line = stations.map(at => at(0));
  asphalt.shape([[x, line[0][1]], ...line, [-312, 416.5]]);
  kerbs.ribbon(line, 0.72, false);
  stone(stations, false);
  // Paired concrete aprons across the brick, flush with the lobby.
  for (const t of [365.22, 370.83]) {
    walks.shape([[-325.82, t - 1.6], [-320.13, t - 1.93], [-320.13, t + 1.93], [-325.82, t + 1.6]]);
  }
  // Arc into College Place between the two marked crossing heads.
  const arc = curve([-314.49, 419.22], [-314.49, 423.25], [-318.52, 423.25]);
  kerbs.shape([[-314.04, 423.8], ...arc.map(([u, v]) => [u - 0.29, v - 0.29])]);
  asphalt.shape([[-314.04, 423.8], ...arc]);
  stone([-321.3, -322.35, -374.75].map(u => d => [u, 423.21 - (u + 322.35) * 0.0238 - d]));
}

// Ease the east gutter out through the school frontage. The painted
// line still follows the through lane. Allow the edge of the verge to
// turn into each landing, leaving the walk across the mouth flush.
function schoolCourt(runs, { brick, grass, walks, kerbs, asphalt, mass, landings }) {
  const at = z => {
    const r = runs.find(run => z >= run.start && z < run.end && run.centre(z) > -306);
    const t = Math.min(1, (z - 198) / 9, (236 - z) / 9);
    const width = 0.56 * (1 - Math.cos(Math.PI * t));
    return [r.centre(z) + r.half(z) + width + 0.17, z];
  };
  const edge = Array.from({ length: 39 }, (_, i) => at(198 + i));
  asphalt.shape([[-299, 198], ...edge.map(([x, z]) => [x - 0.15, z]), [-299, 236]]);
  kerbs.ribbon(edge.slice(13, 20), 0.68, false);
  // Lower the curb ahead of the north doorway. The gutter continues
  // to the apron where the two street profiles meet.
  kerbs.ribbon(edge.slice(36), 0.68, false);
  for (const [first, last] of [[0, 13], [19, 36]]) {
    const line = edge.slice(first, last + 1);
    kerbs.ribbon(line, 0.68, false);
    sidewalkCurb(mass, line.map(([x, z]) => d => [x - 0.17 + d, z]), 0.34, first !== 0);
    const verge = line.map(([x, z]) => [x + 0.37, z]);
    const [x, z] = line[0], [u, v] = line.at(-1);
    const street = -295.55;
    const close = first ? [[street, v]] : curve([u + 0.51, v], [street, v], [street, v - 0.47]);
    const open = first ? curve([street, z + 0.47], [street, z], [x + 0.51, z]) : [[street, z]];
    grass.shape([...verge, ...close, ...open]);
  }

  // The school entrance, transept and church link open onto the same
  // brick court. Keep every transition across the forecourt level.
  brick.shape([[-297.68, 198], [-289.55, 198], [-289.55, 205], [-282, 205],
    [-282, 221], [-259.27, 221], [-259.27, 232.1], [-273.85, 232.17],
    [-273.85, 234.34], [-289.8, 234.34], [-289.8, 236], [-297.68, 236]]);
  // Stop the two runs of stone flags at opposite sides of the
  // through walk. Flare one to the lowered curb, one to the doors.
  const { pts, width } = plan.paths.find(p => p.id === 400685158);
  const [[x, z], [u, v]] = pts.slice(1);
  const walk = t => x + (u - x) * (t - z) / (v - z);
  const axis = 214.115, span = 3.61;
  // Use the same flare for the distant concrete and the jointed
  // paving. Tuck the concrete under the brick border at the turns.
  const flags = (length, point) => {
    const cut = span / 2 - 0.19;
    const side = d => Array.from({ length: 9 }, (_, i) => point(length * i / 8, d));
    walks.shape([...side(cut), ...side(-cut).reverse()]);
    landings.push({ length, width: span, files: 3, at: point });
  };
  const lip = at(214)[0] - 0.17, outer = walk(axis) - width / 2 - lip;
  flags(outer, (t, d) => {
    const start = walk(axis + d) - width / 2;
    const along = start + t * (lip - start) / outer;
    const flare = Math.max(0, (along + 293.47) / (lip + 293.47));
    const end = 214 + d * 6 / span;
    return [along, axis + d + (end - axis - d) * flare * flare];
  });
  const sill = -281.05, inner = sill - walk(axis) - width / 2;
  flags(inner, (t, d) => {
    const start = walk(axis - d) + width / 2;
    const along = start + t * (sill - start) / inner;
    const flare = Math.max(0, Math.min(1, (along + 286.02) / 2.26));
    return [along, axis - d * (1 + 0.38 * flare)];
  });
  walks.ribbon([[-282.18, 221.58], [-259.22, 221.58]], 1.06, false);
  walks.ribbon([[-289.8, 233.68], [-274.55, 233.68], [-274.55, 231.52], [-259.28, 231.52]], 1.2, false);
}

// A shallow widening along the Abbey tapers out between the Freemason
// crossing and the service lane. Keep the stone flush at both ends and
// leave the through walk on its surveyed line behind the turf panels.
function abbeyFrontage(runs, { brick, walks, landings }, kerbs, asphalt, mass, turf) {
  const road = runs.find(r => r.start <= 281 && r.end >= 317.55 && r.centre(300) < -306);
  const edge = z => {
    const u = Math.min(1, (z - 281) / 7, (317.55 - z) / 7);
    return road.centre(z) - road.half(z) - 0.47 * (1 - Math.cos(Math.PI * u));
  };
  const stations = Array.from({ length: 39 }, (_, i) => {
    const z = 281 + i * 36.55 / 38;
    return d => [edge(z) - d, z];
  });
  const line = d => stations.map(at => at(d));
  asphalt.shape([...line(0), ...line(-1.32).reverse()]);
  kerbs.shape([...line(0), ...line(0.49).reverse()]);
  // Drop the stone through the side path. Both flares finish on
  // the same kerb line, leaving a level opening between the lawns.
  const centre = 303.5, half = 1.4;
  for (const [start, end] of [[281, centre - half], [centre + half, 317.55]]) {
    const n = Math.ceil((end - start) / 1.5);
    sidewalkCurb(mass, Array.from({ length: n + 1 }, (_, i) => {
      const z = start + (end - start) * i / n;
      return d => [edge(z) - d, z];
    }), 0.34);
  }
  abbeyVerge(mass, turf, edge, 282.6, 301.96);
  abbeyVerge(mass, turf, edge, 305.04, 315.8);
  const [, [x, z], [u, v]] = plan.paths.find(p => p.id === 1492978531).pts;
  const back = s => x + (s - z) * (u - x) / (v - z) + 1.2;
  const length = edge(centre) - back(centre);
  const at = (t, d) => {
    const k = t / length, a = centre - d * 1.15 / half, b = centre - d;
    return [back(a) * (1 - k) + edge(b) * k, a * (1 - k) + b * k];
  };
  landings.push({ length, width: 2 * half, at });
  walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
  // Carry the paving up to the tower and across the rear landing.
  brick.shape([[-323, 310], [-320, 310], [-320, 320.3], [-330, 320.3], [-330, 317], [-323, 317]]);
  walks.shape([[-326.1, 282.32], [-326.6, 279.2], [-321.26, 278.78], [-321.25, 280.2], [-322.76, 282.36]]);
  walks.shape([[-331.93, 313.18], [-330.34, 313.12], [-330.26, 317.94], [-327.1, 317.92],
    [-327.1, 317.16], [-323.21, 317.16], [-321.73, 317.99], [-319.59, 317.97],
    [-319.58, 319.71], [-331.83, 319.86]]);
}

// At the tower the two mapped crossings share one corner. Cut the
// ramps to a common diagonal and carry the flush granite sill around
// the same radius as the asphalt. Leave the passage and both walks open.
function epworthCorner({ walks, landings, crossingBed }, kerbs, asphalt, mass, start) {
  const west = landings.find(r => r.crossing === 1492978519 && r.at(0, 0)[0] > -300);
  const south = landings.find(r => r.crossing === 1492978520 && r.at(0, 0)[1] < 270);
  const [x, z] = start, radius = 269.19 - z;
  const turn = angle => [x + radius * (1 - Math.cos(angle)), z + radius * Math.sin(angle)];
  const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const north = west.at(west.length, -west.width / 2);
  const toe = south.at(south.length, -south.width / 2), southToe = south.at(south.length, south.width / 2);
  const first = Math.asin((north[1] - z) / radius);
  const last = Math.acos((x + radius - toe[0]) / radius);
  const end = [-288.58, 269.19], arc = Array.from({ length: 17 }, (_, i) => turn(i * Math.PI / 32));
  const road = [[x - 0.4, z], ...arc, end, [end[0], 269.57], [x - 0.4, 269.57]];
  asphalt.shape(road);
  // Mask the square ends of the distant walk ribbons outside the arc.
  crossingBed.shape(road);
  kerbs.ribbon([...arc, end], 0.54, false);
  const joint = [-293.47, 267.82], east = south.at(0, south.width / 2);
  const fan = (ramp, a, b, lip) => {
    const length = edgeFrame(mix(a, b, 0.5), lip(0.5)).length;
    ramp.length = length;
    ramp.files = 4;
    ramp.at = (t, d) => {
      const k = d / ramp.width + 0.5;
      return mix(mix(a, b, k), lip(k), t / length);
    };
  };
  fan(west, west.at(0, -west.width / 2), joint, k => turn(first + (last - first) * k));
  fan(south, joint, east, k => mix(turn(last), southToe, k));
  walks.shape([...arc, end, [-288.58, 266.06], [x + 0.34, 266.01]]);
  // Carry the curb to the end of the last flag on Freemason.
  sidewalkCurb(mass, [southToe, end].map(([u, v]) => d => [u, v - d]), 0.32, true, false);
}

// The church has two Boush entrances. Continue the school gutter to
// the corner and ease the carriageway out between the two landings.
// The curb stones stop on either side of each flush apron.
function epworthWalk(runs, avenues, turf, kerbs, asphalt, mass) {
  const { brick, walks, downtown, borders, landings } = avenues;
  const at = z => {
    const lane = runs.find(r => z >= r.start && z < r.end && r.centre(z) > -306);
    const t = Math.max(0, Math.min(1, (z - 238) / 5, (254 - z) / 5));
    const x = lane.centre(z) + lane.half(z) + 0.31 * (1 - Math.cos(Math.PI * t));
    return d => [x + d, z];
  };
  const line = (start, end) => {
    const n = Math.ceil(end - start);
    return Array.from({ length: n + 1 }, (_, i) => at(start + (end - start) * i / n));
  };
  const bank = line(236, 264.85);
  epworthCorner(avenues, kerbs, asphalt, mass, bank.at(-1)(0));
  asphalt.shape([[-299, 236], ...bank.map(p => p(0)), [-299, 264.85]]);
  kerbs.shape([...bank.map(p => p(0)), ...bank.map(p => p(0.34)).reverse()]);
  brick.shape([...bank.map(p => p(0.34)), [-289.7, 264.85], [-289.7, 236]]);
  for (const [a, b] of [[237.72, 254.46], [258.34, 264.85]]) {
    const stations = line(a, b);
    sidewalkCurb(mass, stations, 0.34);
    // Follow each granite cut with a shallow concrete pan. Keep its
    // outer edge inside the paint and break it at the two flush sills.
    for (let i = 1; i < stations.length; i++) {
      const start = stations[i - 1], end = stations[i];
      const joint = (p, inset, d) => [p(d)[0], p(d)[1] + inset];
      const pan = (gap, d) => [joint(start, gap, d), joint(start, gap, 0),
        joint(end, -gap, 0), joint(end, -gap, d)];
      mass.loft(pan(0, -0.23), pan(0.009, -0.217), 0, 0.012, FRONTAGE.roofs[1], { cap: true });
      mass.loft(pan(0.009, -0.17), pan(0.009, -0.035), 0.012, 0.028, FRONTAGE.roofs[3], { cap: true });
    }
    borders.push({ stations, width: 0.34 });
    const first = at(a + 0.18), last = at(b - 0.18);
    const inner = line(a + 0.76, b - 0.76);
    turf.shape([...curve(first(1.16), first(0.58), inner[0](0.58)),
      ...inner.slice(1, -1).map(p => p(0.58)), ...curve(inner.at(-1)(0.58), last(0.58), last(1.16)),
      ...curve(last(2.01), last(2.59), inner.at(-1)(2.59)), ...inner.slice(1, -1).reverse().map(p => p(2.59)),
      ...curve(inner[0](2.59), first(2.59), first(2.01))]);
  }

  // Cut the entrance flags to both sides of the mapped concrete walk.
  // Carry the corner pavement through the tower to the other opening.
  const { pts, width } = plan.paths.find(p => p.id === 400685158);
  const [[x, z], [u, v]] = pts.slice(1);
  const centre = t => x + (u - x) * (t - z) / (v - z);
  for (const [axis, span, end] of [[236.32, 2.8, -288.54], [256.4, 3.88, -284.18]]) {
    const start = at(axis)(0)[0];
    walks.ribbon([[start, axis], [end, axis]], span, false);
    const length = centre(axis) - width / 2 - start;
    // Cut the outer files to the curb and the inner ones to the
    // surveyed walk. The last course is the flush lip at the road.
    landings.push({ width: span, length, files: 3, at: (t, d) => {
      const walk = centre(axis + d) - width / 2;
      return [walk + (at(axis + d)(0)[0] - walk) * t / length, axis + d];
    } });
    panels(downtown, [[centre(axis) + width / 2, axis], [end, axis]], 2.66);
  }
  // Meet the cross aisle at the two jambs, without overlapping
  // the centre flags or carrying an edge course across a doorway.
  for (const [a, b] of [[253.61, 255.07], [257.73, 263.86]]) {
    panels(downtown, [[-286.97, a], [-286.97, b]], 2.66);
  }
}

// Follow the outside lane through the turn pockets. Interrupt the raised
// stone at every crosswalk and driveway, including the Abbey's rear lot.
function freemasonCrossing(runs, { brick, grass, walks, borders, landings }, kerbs, asphalt, mass) {
  // Sweep both sides of the court mouth into the widening lane.
  // Use the same curve for the asphalt, granite channel and raised
  // stones, stopping on the road side of the through crossing.
  const drive = plan.roads.find(r => r.id === 400685150);
  const [[x, z], [u, v]] = drive.pts;
  const shoulder = t => {
    const run = runs.find(r => t >= r.start && t < r.end && r.centre(t) < -306);
    return run.centre(t) - run.half(t);
  };
  for (const sign of [-1, 1]) {
    const near = z + sign * (drive.width / 2 + 3), far = sign < 0 ? 162 : 264.9;
    const count = Math.ceil(Math.abs(far - near) / 1.5);
    const edge = Array.from({ length: count + 1 }, (_, i) => {
      const t = near + (far - near) * i / count;
      return [shoulder(t), t];
    });
    const lip = z + sign * drive.width / 2;
    const mouth = curve([u + 2.2, v + sign * drive.width / 2], [shoulder(lip), lip], edge[0]);
    const line = [...mouth.slice(0, -1), ...edge];
    asphalt.shape([...mouth, [x, near], [x, z], [mouth[0][0], v]]);
    kerbs.ribbon(line, 0.82, false);
    banks(mass, borders, line, 0, [-sign]);
    if (sign < 0) {
      grass.shape([...edge.map(([a, b]) => [a - 0.54, b]),
        ...edge.map(([a, b]) => [a - 3.75, b]).reverse()]);
    }
  }
  schoolCourt(runs, { brick, grass, walks, kerbs, asphalt, mass, landings });

  // Fill the aprons between the mapped walks and the four corner buildings.
  // Carry the two walks around the bend and into the striped crossings.
  brick.shape([[-347.2, 260], [-323, 259.9], [-323, 226.8], [-315, 226.8],
    [-315, 268.8], [-344.2, 268.1], [-344.2, 261], [-347.2, 261]]);
  brick.shape([[-342, 275.6], [-314, 276.1], [-314, 319], [-323, 319], [-323, 282.6], [-342, 282.6]]);
  brick.shape([[-298, 262.2], [-290, 262.1], [-290, 268.6], [-298, 268.6]]);
  brick.shape([[-297, 276.4], [-271, 276.4], [-271, 281.8], [-290.7, 283.2], [-290.7, 288], [-297, 288]]);
  walks.ribbon([[-319.8, 278.5], [-319.9, 276.6]], 2.4, false);
  walks.ribbon([[-320.7, 265.5], [-320.1, 267.6], [-318, 267.6]], 2.4, false);

  // The east returns follow the fitted ramps at the Mews and Epworth.
  for (const [x, z, sx, sz] of [[-316.1, 269.2, -1, -1], [-314.7, 276.7, -1, 1]]) {
    const r = 4.35, corner = [x - sx * 0.35, z - sz * 0.35];
    const arc = d => Array.from({ length: 13 }, (_, i) => {
      const a = i * Math.PI / 24;
      return [x + sx * (r - d * Math.cos(a)), z + sz * (r - d * Math.sin(a))];
    });
    kerbs.shape([corner, ...arc(r - 0.46)]);
    asphalt.shape([corner, ...arc(r)]);
  }
  // Frame the walk down West Freemason and break up the unpaved
  // through-block areas on either side of the two service lanes.
  brick.shape([[-398.7, 276.1], [-341.8, 275.2], [-341.8, 282], [-398.7, 282.2]]);
  brick.shape([[-398, 263], [-346.5, 262.9], [-346.5, 268.3], [-398, 269.4]]);
  grass.shape([[-393, 308.3], [-382, 307.9], [-379, 296], [-367, 295],
    [-365, 318], [-389, 318], [-393, 314]]);
  grass.shape([[-396.5, 282.1], [-366, 281.2], [-366, 294], [-381.7, 294], [-381.7, 282.6]]);
  grass.shape([[-394.9, 348.1], [-377, 348.1], [-376.3, 400], [-394.9, 400]]);
}

// The two mapped halves of the crossing change direction in the open
// lane. Join their landings on one slope before the median starts.
const westSill = [-366.73, 14.37], eastSill = [-348.67, 2.79];
const crossing = edgeFrame(westSill, eastSill);

export function hotelSetback(id, x, z) {
  if (id !== 277422288 && id !== 555199920) return false;
  // Allow for the last sample of a lane marking before the first bar.
  const [u, v] = westSill, [a, b] = eastSill;
  return ((a - u) * (z - v) - (b - v) * (x - u)) / crossing.length < 3.6;
}

// The plaza in front of the hotel narrows towards Boush. The two
// crossings at Duke each have their own flush landing. Turn the short
// length of granite between them on the same curve as the asphalt.
function brambletonReturn(p, { brick, grass, walks, downtown, borders, landings }, kerbs, asphalt, mass) {
  const curveBank = curve(p(-23.69, 14.86), p(-23.67, 16.64), p(-21.37, 16.53));
  const duke = [p(-24.04, -17.6), p(-23.82, 8.93), p(-23.77, 11.23)];
  const avenue = [p(-17.76, 16.35), p(-6.5, 15.87), [-428, 34.78]];
  const bank = [...duke, ...curveBank, ...avenue];
  asphalt.shape([...bank, p(12.34, 21), p(-28.84, 23.69), p(-29.54, -17.6)]);
  kerbs.ribbon(bank, 0.74, false);
  for (const line of [duke, curveBank, avenue]) banks(mass, borders, line, 0, [-1]);

  const path = id => plan.paths.find(w => w.id === id).pts;
  const [corner, bend, end] = path(400685107);
  const walk = [corner, bend, edgeFrame(bend, end).point(16.5)];
  // The survey path ends against the projecting stair. Fan the paving
  // out towards Duke so a full slab width passes the wall.
  const side = [p(-22.02, -4.1), p(-21.47, 1.52), corner];
  // Square the end of the walk to the recessed stair door. The level
  // landing spans the offset between the door and the through slabs.
  landings.push({ length: 1.52, width: 3.44, files: 3, at: (t, d) => p(-21.5 + d, -4.1 - t) });
  brick.shape([...bank, p(12.4, 0), p(-18.93, -0.24), p(-18.9, -17.6)]);
  for (const line of [walk, side]) {
    panels(downtown, line, 2.4);
    walks.ribbon(line, 2.4, false);
  }

  // Lawn on both sides of the diagonal walk. Follow the change in
  // direction at the middle tree, keeping the corner apron open.
  grass.shape([p(-17.74, 1.28), p(9.4, 1.28), p(9.4, 7.31),
    p(-6.61, 8.37), ...curve(p(-15.85, 10.12), p(-17.74, 10.45), p(-17.74, 8.36))]);
  grass.shape([p(-17.32, 13.86), p(-6.48, 11.78), p(12.21, 10.84),
    p(12.21, 14.25), p(-6.51, 15.18), p(-17.32, 15.65)]);
}

function hotelApproach(avenues, kerbs, asphalt, mass, shadows) {
  const { brick, grass, walks, bars } = avenues;
  asphalt.shape([[-365, 5], [-354, 1], [-350, 13], [-358, 16.47], [-364.7, 14.6]]);
  paintLadder(asphalt, bars, crossing.point, 3.2, 0, crossing.length);
  const landing = (t, edge) => walks.shape([crossing.point(t, -1.6), crossing.point(t, 1.6), ...edge]);
  landing(0, [[-372.7, 15.19], [-371.32, 18.29]]);
  landing(crossing.length, [[-347.43, -0.1], [-345.57, 2.5]]);

  // Ease the wider carriageway into the narrow approach. Use the same
  // stations for the apron and the granite edge, dropping at the zebra.
  const curb = line => {
    const stations = line.map(([x, z], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], k = 1 / Math.hypot(dx, dz);
      return d => [x - k * dz * d, z + k * dx * d];
    });
    kerbs.ribbon(line, 0.72, false);
    sidewalkCurb(mass, stations, 0.34);
  };
  const south = [...curve([-428, 34.78], [-416.73, 31.36], [-408, 27.72]), [-375.61, 14.03]];
  asphalt.shape([...south, [-378, 6], [-428, 27]]);
  curb(south);
  // Keep both mouths of the turn flush across the pedestrian fans.
  const bend = curve([-370.62, 11.91], [-366.94, 10.36], [-366.92, 12.52]);
  // Cover the square kerb from the underlying road right up to
  // the tangent points, including the outside of the old gutter.
  asphalt.shape([[-367.42, 9.83], ...bend, [-366.36, 12.52], [-366.36, 9.83]]);
  curb(bend);

  // A flared, level entrance court connects the doors to the diagonal
  // Brambleton walk. Carry the lawn around the folding glass corner
  // and ease both ends back from the through walks.
  const { ring } = building(407402930);
  const { point: p } = edgeFrame(ring[0], ring[1]);
  brambletonReturn(p, avenues, kerbs, asphalt, mass);
  brick.shape([[-428, 34], [-367, 10], [-350, 47.8], [-414, 76], [-419, 67], [-369, 42],
    [-386, 30.6], [-428, 52.2]]);
  walks.shape([p(38.36, 0), p(44.76, 0),
    ...curve(p(44.76, 3.94), p(44.76, 6.23), p(47.78, 7.6)),
    ...curve(p(35.6, 8.27), p(38.36, 6.26), p(38.36, 3.72))]);
  grass.shape([p(9.4, 1.28), p(9.4, 7.31),
    ...curve(p(34.9, 6.14), p(37.1, 6.08), p(37.1, 3.53)), p(37.1, 1.28)]);
  grass.shape([p(46.06, 1.3), ...curve(p(46.06, 3.12), p(46.06, 5.32), p(48.32, 5.2)),
    ...curve(p(63.3, 4.42), p(66.8, 4.31), p(66.8, 0.91)),
    ...curve(p(66.04, -17.7), p(66, -19.16), p(64.6, -19.16)),
    p(63.22, -19.16), p(63.22, -5.41), p(58, -5.41), p(58, 1.3)]);

  // Low clipped masses sit against the high blank returns of the stair.
  // Leave the whole apron open from the canopy to the crosswalk.
  for (const [a, b] of [[p(-16, 2.9), p(35, 2.9)], [p(47.6, 2.78), p(56, 2.78)],
    [p(64.72, -6.84), p(64.72, -17.66)]]) {
    const { length, point } = edgeFrame(a, b);
    const n = Math.ceil(length / 1.88);
    for (let i = 0; i <= n; i++) {
      const t = i * length / n, h = 0.94 + 0.14 * Math.cos(i * 2.7);
      const crown = r => Array.from({ length: 10 }, (_, j) =>
        point(t + 1.26 * r * Math.cos(j * Math.PI / 5), -r * Math.sin(j * Math.PI / 5)));
      mass.loft(crown(0.78), crown(1), 0, h * 0.6, leafTints[4]);
      mass.loft(crown(1), crown(0.66), h * 0.6, h, leafTints[2], { cap: true });
      const [x, z] = point(t);
      shadows.disc(x, STREET, z, 0.92, 0.65, 0.56);
    }
  }
}

// Two different lane transitions share the curve between York and Bute.
// Sample the gutter and the asphalt on the same normals through both.
function yorkBend(roads, { brick, grass, kerbs, asphalt, mass, borders }) {
  const banks = [[], []], exchange = [], garage = [];
  for (const road of roads) {
    if (![277422288, 555199920, 1061019852, 1366371721, 1061019849, 1492961073].includes(road.id)) continue;
    const { left, right, sign } = carriagewayEdges(road);
    const bank = banks[sign > 0 ? 0 : 1];
    for (const at of left) bank.push(at(0.16));
    // Collect the two halves of the exchange frontage in travel
    // order. The pavement widens as the turn lanes taper away.
    if (road.id === 277422288 || road.id === 1061019852) {
      for (const at of right) {
        const z = at(0)[1];
        if (z >= 51.8 && z <= 100.5) exchange.push(at);
      }
    }
    if (road.id === 555199920 || road.id === 1366371721) {
      garage.push(...right.filter(at => at(0)[1] >= 54.8 && at(0)[1] <= 109.4));
    }
    if (road.id === 1061019849) continue; // buteWalk fits the two shop landings.
    // Keep the outer lip below the walk at both sets of crossings.
    const spans = sign > 0
      ? [[21, 41], [135, 161]]
      : [[7, 12]];
    for (const [start, end] of spans) {
      const run = right.filter(at => at(0)[1] >= start && at(0)[1] <= end);
      if (run.length < 2) continue;
      const strip = (a, b) => [...run.map(at => at(a)), ...run.map(at => at(b)).reverse()];
      kerbs.shape(strip(-0.14, 0.57));
      if (sign > 0 && end < 45) grass.shape(strip(0.52, 3.76));
      sidewalkCurb(mass, run, 0.34);
    }
  }
  exchange.sort((a, b) => b(0)[1] - a(0)[1]);
  // One shared normal at the way split. The two surveyed end
  // normals lie a few centimetres apart.
  const lip = exchange.filter((at, i) => !i || exchange[i - 1](0)[1] - at(0)[1] > 0.2);
  sidewalkCurb(mass, lip, 0.34);
  borders.push({ stations: lip, width: 0.34 });
  const section = medianSection(...banks);
  const dividers = [[16.6, 43.6], [55, 103.9]].map(([a, b]) =>
    medianIsland(a, b, section, grass, kerbs, mass));
  // Carry the asphalt around the rounded ends of the narrow divider.
  // Fill only the space outside the gutter so the grass stays visible.
  for (const divider of dividers) for (const [i, bank] of divider.entries()) {
    const side = i ? 1 : -1;
    for (const tip of [bank.slice(0, 7), bank.slice(-7)]) {
      const outside = tip.map(([, z]) => [section(z, 1)[i][0] + side * 0.45, z]);
      asphalt.shape([...tip, ...outside.reverse()]);
    }
  }
  // Pave the ends between the two carriageways through the crossings.
  for (const [start, end] of [[9, 16.6], [43.6, 55], [103.9, 129]]) {
    const a = [], b = [];
    for (let i = 0; i <= 16; i++) {
      const z = start + (end - start) * i / 16;
      const pair = section(z, 1);
      if (!pair) continue;
      a.push([pair[0][0] - 0.52, z]);
      b.push([pair[1][0] + 0.52, z]);
    }
    asphalt.shape([...a, ...b.reverse()]);
  }

  // Tangent returns on York, Bute and College Place. Keep the gutter
  // flush where it meets a sidewalk or a diagonal crossing.
  for (const [a, corner, b] of [
    [[-314.49, 416], [-314.49, 423.23], [-322.35, 423.21]],
    [[-314.56, 318.5], [-314.56, 320.2], [-317.02, 320.23]],
    [[-314.55, 327], [-314.55, 324.8], [-317.01, 324.82]],
    [[-346.8, 7.2], [-348.97, 2.63], [-344.2, 0.55]],
    [[-353.9, 40.7], [-350.66, 47.41], [-357.3, 47.94]],
    [[-327.65, 48.3], [-329.12, 44.6], [-325.58, 43.48]],
    [[-323.4, 109.3], [-321.55, 114.53], [-326.5, 116.9]],
    [[-306.04, 102.06], [-304.49, 106.31], [-300.72, 104.46]],
    [[-317, 127.1], [-318.1, 121.1], [-323.3, 123.7]],
    [[-299.5, 120.3], [-301.23, 112.99], [-294.6, 110]],
  ]) {
    for (const [layer, inset] of [[kerbs, 0.23], [asphalt, 0]]) {
      const bend = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return corner.map((v, k) => v + (a[k] - v) * (1 - t) ** 2 + (b[k] - v) * t ** 2
          + inset * t * (1 - t) * (a[k] + b[k] - 2 * v));
      });
      layer.shape([corner, ...bend]);
    }
  }

  // Brick shoulders frame the walk along the York shop windows.
  // Leave the service lane behind it open.
  brick.shape([[-349.1, 1.9], [-341, -1.7], [-335.2, 10.7], [-342.7, 14.1]]);
  brick.shape([[-342.7, 19.2], [-337.2, 16.5], [-329.1, 31.2],
    [-286.4, 14.5], [-284.3, 20.3], [-331.3, 39.6]]);

  // The exchange and the projecting corner of the apartments.
  brick.shape([[-328.9, 43.8], [-257, 15.8], [-257, 23.6], [-323.2, 48],
    [-298.7, 98.4], [-250, 78.4], [-250, 98.9], [-304.49, 106.31],
    ...lip.map(at => at(-0.1))]);
  brick.shape([[-298, 110], [-275, 105.8], [-237, 105.4], [-237, 114.4], [-263, 113.8],
    [-283.5, 115.6], [-290.1, 119.5], [-289.5, 158.5], [-297.1, 158.5], [-297.5, 136], [-300.2, 115.8]]);
  brick.shape([[-335.8, 129], [-319.7, 121.6], [-314, 157], [-324.3, 157], [-325.5, 136.5], [-334.9, 141]]);
  garage.sort((a, b) => a(0)[1] - b(0)[1]);
  return garage.filter((at, i) => !i || at(0)[1] - garage[i - 1](0)[1] > 0.2);
}

// Three sides of the garage meet the diagonal streets at different
// setbacks. Measure the aprons from the walls, ending the granite at
// the crosswalks and keeping both drive crossings flush.
function garageAprons({ brick, walks, white, borders, landings }, kerbs, asphalt, mass, bank) {
  const { ring } = building(335844961);
  const { point: front, length } = edgeFrame(ring[1], ring[2]);
  // Round the York corner into a single granite run all the way to
  // Bute. Only the crossing ends drop, even at the split in the road.
  const arc = curve(front(-4.23, 3.1), front(-3.28, 5.46), bank[0](0));
  const turn = arc.slice(0, -1).map(([x, z], i) => {
    const [u, v] = arc[Math.max(0, i - 1)], [a, b] = arc[i + 1];
    const scale = 1 / Math.hypot(a - u, b - v);
    return d => [x + (v - b) * scale * d, z + (a - u) * scale * d];
  });
  const stations = [...turn, ...bank];
  const lip = stations.map(at => at(0));
  asphalt.shape([...lip, ...stations.map(at => at(-1.45)).reverse()]);
  asphalt.shape([front(-7.22, 3.1), ...lip.slice(0, turn.length + 1), front(1.1, 10), front(-7.22, 10)]);
  brick.shape([front(-4.23), ...stations.map(at => at(0.18)), front(length + 5.38, 4.96),
    front(length + 5.38), front(length)]);
  kerbs.ribbon(stations.map(at => at(0.14)), 0.68, false);
  sidewalkCurb(mass, stations, 0.34);
  borders.push({ stations, width: 0.34 });

  // Split the wide brick verge with a scored concrete walk. Interpolate
  // across the taper so the curbside brick border stays the same width.
  const [x, z] = front(0), [u, v] = front(length);
  const edge = bank.map(at => {
    const [a, b] = at(0.94);
    return { s: ((a - x) * (u - x) + (b - z) * (v - z)) / length,
      depth: ((a - x) * (v - z) - (b - z) * (u - x)) / length };
  });
  const width = 2.8;
  landings.push({ length: edge.at(-1).s - edge[0].s, width, at(t, d) {
    const s = edge[0].s + t;
    let i = 1;
    while (i < edge.length - 1 && edge[i].s < s) i++;
    const a = edge[i - 1], b = edge[i];
    const outer = a.depth + (b.depth - a.depth) * (s - a.s) / (b.s - a.s);
    return front(s, 3.28 + (outer - 3.28) * (0.5 + d / width));
  } });

  // Carry each flared apron into the sloping street edge. Keep the
  // gutter, brick header and stripe parallel through the lane change.
  function apron(at, centre, depth, sides, road) {
    const edges = sides.map((run, i) => {
      const sign = i ? 1 : -1;
      const p = (x, d) => at(centre + sign * x, d);
      const turns = Array.from({ length: 9 }, (_, j) => {
        const angle = Math.PI * j / 16;
        return d => p(4.48 - (1.38 - d) * Math.cos(angle), depth - 1.38 + (1.38 - d) * Math.sin(angle));
      });
      const curb = [turns.at(-1), ...run.map(([x, h]) => d => at(x, h - d))];
      const stations = [...turns.slice(0, -1), ...curb];
      kerbs.ribbon(stations.map(at => at(0.16)), 0.64, false);
      sidewalkCurb(mass, stations, 0.32);
      borders.push({ stations, width: 0.32 });
      white.ribbon(curb.map(at => at(-0.46)), 0.12, false);
      return [p(3.1, -0.2), ...stations.map(at => at(0))];
    });
    const left = sides[0].at(-1)[0], right = sides[1].at(-1)[0];
    asphalt.shape([...edges[0], at(left, road), at(right, road), ...edges[1].reverse()]);
    walks.shape([at(centre - 3.1), at(centre + 3.1), at(centre + 3.1, depth - 1.38), at(centre - 3.1, depth - 1.38)]);
  }

  const { point: bute, length: w } = edgeFrame(ring[2], ring[3]);
  brick.shape([bute(0), bute(w), bute(w, 5.28), bute(0, 5.28)]);
  apron(bute, 44.05, 5.23, [[[23.37, 5.16], [7.63, 5.14], [3.46, 5.23]], [[w - 0.7, 5.23]]], 8.98);

  // The York carriageway narrows before the crossing. Keep a full
  // width walk across the drive and bend it out to the Boush landing.
  const { point: york } = edgeFrame(ring[0], ring[1]);
  brick.shape([york(0), york(0, 5.36), york(w + 1.8, 5.36), york(w + 1.8)]);
  apron(york, 12.19, 5.06, [[[0.32, 5.18]],
    [[35.5, 4.82], [38.78, 4.79], [41, 4.88], [45, 5.2], [47, 5.26], [w - 1.35, 5.16]]], 8.54);
  walks.ribbon([york(0, 2.42), york(38.78, 2.42), york(47, 2.99), york(w - 0.16, 3.42)], 2.4, false);
}

// Use the alley between York and Brambleton as the local axis. The
// parking aisle ends behind the low wing, short of the through lane.
export const yorkAisle = 400685089;
function yorkCourt(roads, { brick, grass, walks, borders, landings }, kerbs, asphalt, mass) {
  const alley = roads.find(r => r.id === 400685091);
  const { point: p } = edgeFrame(alley.pts[0], alley.pts[2]);
  const half = alley.width / 2 + 0.16;

  // Splay the mouth into York. Stop the stone returns on both sides
  // of the level sidewalk crossing, then run up to the avenue walk.
  for (const side of [-1, 1]) {
    const at = (s, d) => p(s, d * side);
    // The west return is part of the continuous York curb below.
    if (side < 0) {
      const lip = curve(at(3.6, 4.6), at(3.6, half), at(5.86, half));
      asphalt.shape([at(2.9, 4.6), ...lip, at(5.86, 2), at(2.9, 2)]);
      roundedCurb([...lip, at(6.6, half)], kerbs, mass);
    }
    roundedCurb([at(10.6, half), at(38.9, half),
      ...curve(at(42, half), at(45, half), at(45, 4.5))], kerbs, mass);
  }
  walks.shape([p(10.34, 2.57), p(10.34, 4.43), p(34.95, 4.43), p(34.95, 2.57)]);
  brick.shape([p(9, -2.5), p(9, -4.8), p(44.5, -4.8), p(44.5, -2.5)]);
  // Continue the open lawn to the east side of the alley, inside
  // the diagonal walks at both ends of the block.
  grass.shape([p(10.4, -4.8), p(10, -31.5), p(47.2, -31.5), p(45.7, -6.7), p(43.6, -4.8)]);
  grass.shape([p(36.1, 2.5), p(42, 2.5), p(44.8, 4.8), p(44.5, 7.85), p(36.1, 7.85)]);

  // Follow the diagonal parking row. Keep the west sidewalk flush
  // across the driveway, narrowing the throat beside the tower corner.
  const southMouth = curve(p(25.35, 59.1), p(27.65, 59.1), p(27.65, 56.8));
  const south = [
    ...curve(p(27.65, 50.5), p(27.65, 48.5), p(28.32, 46.4)),
    ...curve(p(34.74, 24.65), p(35.55, 22), p(35.55, 19.6)),
    ...curve(p(35.55, 9.8), p(35.55, 8.25), p(37.1, 8.25)),
  ];
  const north = [
    ...curve(p(34.7, 59.5), p(32.9, 59.5), p(32.9, 57.6)),
    ...curve(p(32.9, 50.7), p(32.9, 49.3), p(33.46, 47.6)),
    ...curve(p(40.56, 23.55), p(41.15, 21.55), p(41.15, 19.6)),
  ];
  const end = curve(p(39.6, 8.25), p(41.15, 8.25), p(41.15, 9.8));
  asphalt.shape([p(25.35, 64), ...southMouth, ...south, ...end, ...north.slice().reverse(), p(34.7, 64)]);
  roundedCurb([...south, ...end], kerbs, mass);
  brick.shape([...south, p(34.36, 8.25), p(33.94, 16), p(25.76, 17.78), p(26.6, 50.5)]);

  // Use the surveyed York edge as the baseline. The stone turns
  // into the service lane and drops before the path across its mouth.
  const bank = id => carriagewayEdges(roads.find(r => r.id === id)).right.reverse();
  const boush = bank(277422288).filter(at => at(0)[1] > 18 && at(0)[1] < 33);
  const york = bank(westYork).filter(at => at(0)[0] > -327 && at(0)[0] < -282);
  const { point: street, length } = edgeFrame(york[0](0), york.at(-1)(0));
  const ramp = landings.find(l => l.crossing === 1304309778 && l.at(0, 0)[1] < 36);
  const west = ramp.at(ramp.length, -ramp.width / 2);
  const east = ramp.at(ramp.length, ramp.width / 2);
  const corner = street(-6.02);
  const bend = curve(boush.at(-1)(0), corner, west);
  const mouth = curve(street(length + 1.29), p(3.72, half), p(5.86, half));
  const line = [east, ...york.map(at => at(0)), ...mouth, p(6.6, half)];
  asphalt.shape([corner, ...bend]);
  asphalt.shape([street(length, -1), street(length), ...mouth, p(5.86, 2), p(2.9, 2)]);
  kerbs.ribbon([...boush.map(at => at(0.14)), ...bend.slice(1), ...line], 0.68, false);
  sidewalkCurb(mass, boush, 0.34);
  borders.push({ stations: boush, width: 0.34 });
  banks(mass, borders, line, 0, [1]);

  // Keep the full crossing flush and the Boush walk in its own bed.
  const tower = building(408722027).ring, wing = building(408722031).ring;
  const { point: shop, length: run } = edgeFrame(wing[6], wing[5]);
  // Cut the last course on the wing joint, just inside the jog
  // in the tower outline. Both runs share the same outer edge.
  const { point: front, length: span } = edgeFrame(tower[3], shop(0, -1.1));
  walks.shape([tower[4], tower[3], tower[2], wing[6], wing[5], p(10.34, half),
    p(6.6, half), front(47.5, -3.72), front(3, -3.72), front(1.6, -5.42), east, west,
    ...bend.slice(1, -1).reverse(), boush.at(-1)(0.36), p(13.28, 56.96), p(24.1, 57.63)]);

  // Three files of concrete between the shopfronts and the brick
  // verge. Widen at the suspended entrance and at the setback wing.
  landings.push({ length: span + 1, width: 3.72, files: 3, at: (t, d) => front(t - 1, d - 1.86) });
  landings.push({ length: run, width: 4.82, files: 4, at: (t, d) => shop(t, d - 2.41) });
  for (const [centre, width] of [[span / 2, 4.92], [span + run - 4.92, 3.14]]) {
    const at = (t, d) => front(centre + d, -3.72 - t);
    const depth = 1.64, halfWidth = width / 2;
    landings.push({ at, length: depth, width, files: 3 });
    walks.shape([at(0, -halfWidth), at(depth, -halfWidth), at(depth, halfWidth), at(0, halfWidth)]);
  }
  grass.shape([p(13.28, 58.1), p(13.28, 56.96), p(24.1, 57.63), p(24.1, 58.76)]);
}

const westYork = 400685088, exchangeDrive = 400685098;
export const exchangeLanes = new Set([westYork, exchangeDrive]);

// York stops at the service court. Only the walk continues across
// the open green to Granby, between the two long strips of lawn.
function exchangeGround(roads, { brick, grass, walks, white }, kerbs, asphalt, mass) {
  grass.shape([[-251.6, 1.3], [-267.1, -35.9], [-212.2, -61.1], [-205.3, -57], [-194.8, -12.2]]);
  grass.shape([[-252, 1.4], [-194.8, -12.2], [-178.8, 53], [-178.7, 60.3],
    [-223.6, 73.7], [-226.1, 69.9], [-236.9, 37.4], [-244.7, 14.4], [-250.8, 15.8]]);
  walks.ribbon([[-251.2, 18.3], [-244.9, 16.2], [-191.2, 3.1]], 2.65);
  walks.ribbon([[-194.8, -12.2], [-178.8, 53], [-177.1, 61.2]], 2.4);
  walks.ribbon([[-244.9, 16.2], [-237.7, 37.8], [-234.7, 46.4], [-226.1, 70.1], [-223.4, 74.9]], 2.2);
  brick.shape([[-258.8, 78.7], [-228.4, 70.4], [-223.8, 73.4], [-181, 60.5],
    [-180, 66.8], [-240.5, 88], [-257.1, 98.7], [-261, 102], [-264, 100]]);
  brick.shape([[-324.7, 35.9], [-325.3, 30], [-285, 13.7], [-278.3, 18.4]]);
  brick.shape([[-274.2, 17.2], [-275.9, 10.4], [-251.4, 0.2], [-249.6, 10.8]]);
  // The aisle bends off York into the narrow wedge between the
  // exchange and the green. Follow the surveyed corners of the lot.
  const [ne, se, sw, nw] = plan.areas.find(area => area.id === 400685099).ring;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const p = (u, v) => mix(mix(nw, sw, v), mix(ne, se, v), u);
  // Replace the two overlapping round road ends with tangent
  // gutters, tapering from York's width to the six-metre aisle.
  const york = roads.find(r => r.id === westYork);
  const drive = roads.find(r => r.id === exchangeDrive);
  const lead = edgeFrame(york.pts[0], york.pts[1]);
  const tail = edgeFrame(drive.pts[2], drive.pts[1]);
  const neck = tail.length;
  const bend = (dir, extra) => {
    const half = york.width / 2 + extra, narrow = drive.width / 2 + extra;
    return curve(lead.point(7.2, dir * half),
      lead.point(dir * narrow, dir * half), tail.point(neck, -dir * narrow));
  };
  for (const [layer, extra] of [[kerbs, 0.28], [asphalt, 0]]) {
    const half = york.width / 2 + extra;
    layer.ribbon([lead.point(7.2), ...york.pts.slice(1)], 2 * half, false);
    layer.disc(...york.pts.at(-1), half);
    layer.shape([...bend(1, extra), ...bend(-1, extra).reverse()]);
  }
  brick.shape([lead.point(8, -3), lead.point(8, -6.1), [-249.6, 7.7], [-245.1, 17.9], tail.point(neck, 0)]);
  for (const dir of [-1, 1]) roundedCurb(bend(dir, 0.17).slice(0, 6), kerbs, mass);
  // Flare to the parallel bays after the through walk.
  const left = curve(tail.point(neck, -drive.width / 2), p(0.236, 0.11), p(0.025, 0.11));
  const right = curve(tail.point(neck, drive.width / 2), p(0.727, 0.11), p(0.961, 0.11));
  asphalt.shape([...left, p(0.025, 0.87), p(0.961, 0.87), ...right.slice().reverse()]);
  for (const [side, u, v] of [[left, 0.025, 0.232], [right, 0.961, 0.752]]) {
    roundedCurb([...side.slice(6), p(u, 0.85)], kerbs, mass);
    for (const t of [0.32, 0.61]) white.ribbon([p(u, t), p(v, t)], 0.095, false);
  }
  const { ring } = building(408722026);
  walks.shape([p(0, 0.87), p(1, 0.87), ring[2], ring[1]]);
  brick.shape([p(0.96, 0.12), ne, [-245, 16.3], [-237.1, 38.4], ring[2], p(0.96, 0.88)]);
  // A stone edge over the flat gutter. Use the same normal for
  // successive sections so the bevel follows the tightening Bute bend.
  function rim(id, side, start, end) {
    const road = roads.find(r => r.id === id);
    const run = carriagewayEdges(road)[side].filter(at => {
      const x = at(0)[0];
      return x >= start && x <= end;
    });
    for (let j = 1; j < run.length; j++) {
      const a = run[j - 1], b = run[j];
      const strip = inset => {
        const l = 0.015 + inset, r = 0.335 - inset;
        const ring = [a(l), b(l), b(r), a(r)];
        return side === 'left' ? ring.reverse() : ring;
      };
      mass.loft(strip(0), strip(0.038), 0, 0.114, FRONTAGE.cornice, { cap: true });
    }
  }
  // On the hotel side the sidewalk turns in to the kerb west of
  // the garage. Keep the raised section east of that bend.
  rim(20600544, 'right', -409, -373);
  rim(westYork, 'left', -323, -258.55);
  rim(westYork, 'right', -274, -261.1);
  rim(20597704, 'right', -258, -234);
  rim(20597704, 'left', -254, -239);
}

// The two legs are only twelve metres apart. One shared row of
// spaces fits inside the loop, with a planted nose at each turn.
export const wainwrightLoop = 400685145;

function wainwrightCourt(roads, avenues, kerbs, asphalt, mass, turf, shadows) {
  const { grass, walks, brick, stalls, downtown, bars, borders, landings, trees } = avenues;
  const plant = (at, size) => {
    trees.push({ id: -1000 - trees.length, at, clearance: 3.2, size });
    shadows.disc(at[0], STREET, at[1], 0.8, 1.9, 0.56);
  };
  const loop = roads.find(r => r.id === wainwrightLoop);
  const { point: p, length } = edgeFrame(loop.pts[1], loop.pts[2]);
  const left = loop.width / 2, right = length - left;
  const row = i => 6.15 + 2.62 * i;
  for (let i = 0; i <= 5; i++) stalls.ribbon([p(left, row(i)), p(right, row(i))], 0.12, false);
  for (const [z, dir] of [[row(0), -1], [row(5), 1]]) {
    const at = (x, t) => p(x, z + dir * t);
    const turn = (x, sign) => curve(at(x, 0), at(x, 2.88), at(x + sign * 2.88, 2.88));
    const nose = [...turn(left, 1), ...turn(right, -1).reverse()];
    turf.shape(nose);
    plant(at(length / 2, 1.31), 0.78);
    roundedCurb([...nose, nose[0]], kerbs, mass);
    asphalt.shape([at(left, 3.53), ...nose, at(right, 3.53)]);
  }

  // Cross the parking aisle beside the Boush drive. Keep the paint
  // between the dropped kerbs and turn onto the long verge walk.
  const zCross = 209.35;
  const crossing = [[-323.96, zCross], [-341.85, zCross]];
  asphalt.ribbon(crossing, 3.08, false);
  bars.stripes(crossing, 2.24, 0.51, 0.57);
  const streetWalk = [[-322.27, zCross], crossing[0]];
  const path = [crossing[1], [-344.62, zCross], [-346.31, zCross - 1.69],
    [-346.31, 179.55], [-348.82, 176.86], [-358.52, 176.86], [-362, 178.6]];
  const runs = downtown.length;
  for (const walk of [streetWalk, path]) {
    walks.ribbon(walk, 2.24, false);
    panels(downtown, walk, 2.24);
  }

  // Continue the drive out of the bank court to the loop instead of
  // ending both ribbons in round caps on the bare ground.
  const inside = curve([-344.86, 214.03], [-347.68, 214.03], [-347.68, 211.24]);
  // A swept turn carries the loop past the entrance. Fill the wedge
  // between the two service ribbons and the curved edge of the apron.
  const bend = curve([-347.68, 187.2], [-347.68, 178.48], [-356.4, 178.48]);
  roundedCurb([...inside, ...bend, [-358.5, 178.48]], kerbs, mass);
  asphalt.shape([[-351, 211.24], [-347.68, 211.24], ...bend, [-358.5, 178.48],
    [-363.5, 181.56], [-363.5, 182.7], [-351.1, 182.5]]);
  brick.shape([[-347.5, 187.2], ...bend, [-358.5, 178.48], [-358.5, 174], [-347.5, 174]]);
  asphalt.shape([[-339.41, 214.94], ...inside, [-347.68, 207.4], [-353.5, 207.4],
    [-353.5, 211.1], ...curve([-353.5, 215.9], [-353.5, 220.58], [-348.26, 220.58]),
    [-339.41, 220.78]]);
  brick.shape([[-348, 214.4], [-348, 178.6], [-344.73, 178.6], [-344.5, 214.4]]);

  // Fit a continuous brick apron against the folded back of the
  // building. The canopy and its approach share one perpendicular.
  const { ring } = building(407403020);
  const { point: porch, length: span } = edgeFrame(ring[6], ring[7]);
  const mid = (span - 2.6) / 2;
  // Split the walk at the two ends of the entrance paving so its
  // scoring stops at the border rather than running under the flags.
  const half = 6.3, depth = 4.64;
  const approach = [[-379.6, 201], [-379.6, 187.43], porch(mid + half, 1.4)];
  const returnWalk = [porch(mid - half, 1.4), [-362, 178.6], [-360.4, 176],
    [-360.6, 168.68], [-345.57, 161.22], [-352.8, 146.36]];
  const lip = [...curve([-377.5, 199], [-377.5, 197.2], [-376.1, 195.8]),
    ...curve([-373.5, 193.2], [-371.9, 191.6], [-371.9, 188.9])];
  brick.shape([[-382, 201], [-382, 185], [-362, 175], [-360.5, 178.6],
    [-366.85, 182.06], ...lip.slice().reverse(), [-377.5, 201]]);
  for (const leg of [approach, returnWalk]) {
    walks.ribbon(leg, 2.14, false);
    panels(downtown, leg, 2.14);
  }
  for (let i = runs; i < downtown.length; i++) downtown[i].promenade = true;
  const landing = (t, d) => porch(mid - half + t, d + depth / 2);
  walks.shape([landing(0, -depth / 2), landing(2 * half, -depth / 2),
    landing(2 * half, depth / 2), landing(0, depth / 2)]);
  landings.push({ length: 2 * half, width: depth, files: 3, at: landing });
  const [x, z] = porch(mid, 2.22);
  shadows.pad(x, STREET, z, 11.6, 4.46, Math.atan2(ring[7][1] - ring[6][1], ring[6][0] - ring[7][0]), 1.24, 0.7);
  asphalt.shape([[-363.5, 182.7], porch(mid - half, depth), porch(mid + half, depth),
    [-371.9, 188.9], [-367, 190.05], [-363.6, 190.05]]);
  roundedCurb(lip, kerbs, mass);
  turf.shape([...lip, [-374.17, 187.99], [-378.3, 190.05], [-378.3, 195.8]]);
  plant([-375.76, 190.89], 0.94);
  // Pair the outer bays with the short row between the loop's arms.
  for (let i = 0; i <= 5; i++) {
    const z = 190.05 + 2.56 * i;
    stalls.ribbon([[-371.68, z], [-367, z]], 0.11, false);
  }
  // A double bank fits between the two return aisles behind the
  // court. Sweep each asphalt corner tangent to the service road.
  const rear = roads.find(r => r.id === 400685144);
  const { point: bay, length: spanRear } = edgeFrame(rear.pts[2], rear.pts[3]);
  const far = spanRear - 3.38, near = 3.38;
  const centre = 8.7;
  for (const [u, sign, outer] of [[near, 1, -6], [far, -1, spanRear]]) {
    const tip = u + sign * 2.1;
    const corner = d => {
      const v = centre + d * 5.38;
      const arc = curve(bay(u, v - d * 2.1), bay(u, v), bay(tip, v));
      kerbs.ribbon(arc, 0.38, false);
      return arc;
    };
    // Reach the skewed aisle beyond the end of the row on the east.
    asphalt.shape([bay(outer, 2), bay(tip, 2), ...corner(-1).reverse(),
      ...corner(1), bay(tip, 15), bay(outer, 15)]);
  }
  for (const d of [-1, 1]) {
    const v = centre + d * 5.38;
    asphalt.shape([bay(near + 2.1, v), bay(far - 2.1, v),
      bay(far - 2.1, v + d), bay(near + 2.1, v + d)]);
  }
  const spine = [bay(near + 0.2, centre), bay(far - 0.2, centre)];
  roundedCurb(spine, kerbs, mass);
  for (let j = 0; j <= 5; j++) {
    const t = near + 1.79 + j * (far - near - 3.58) / 5;
    for (const d of [-1, 1]) stalls.ribbon([bay(t, centre + d * 0.35), bay(t, centre + d * 5.12)], 0.12, false);
  }

  const garden = [...curve([-345.1, 170.5], [-345.1, 173], [-347.7, 173]),
    [-357.1, 173], [-357.1, 169.4], [-345.1, 163.48]];
  turf.shape(garden);
  roundedCurb([...garden, garden[0]], kerbs, mass);
  plant([-354.6, 170.88], 0.93);
  plant([-347.96, 168.85], 1.02);
  // The Bute arcade and the filled arches around the Duke corner.
  brick.shape([[-401.4, 168.4], [-354.1, 144.1], [-351.2, 149.4],
    [-392.7, 170.8], [-393.4, 200.2], [-399.1, 200.2]]);
  const { point: bute } = edgeFrame(ring[10], ring[11]);
  brick.shape([bute(0, 0), bute(0, 7.36), bute(47, 7.48), bute(47, 0)]);
  roundedCurb([bute(2, 7.36), bute(43, 7.46)], kerbs, mass);
  walks.shape([bute(26.45, -0.2), bute(32.7, -0.2), bute(32.7, 3.9), bute(26.45, 3.9)]);

  // Fit the long curved parking aisle to the edge of the boulevard.
  // Stop the raised stone short of the Bute and Boush through walks.
  const drive = roads.find(r => r.id === 400685150);
  const east = [[-325.3, 145.4], [-324.4, 158.5], [-323.96, zCross - 1.35],
    ...curve([-323.96, 211.6], [-324, 214.58], [-327, 214.58])];
  grass.shape([...east, [-323.4, 214.58], [-323.08, 212], [-323.6, 145.4]]);
  const west = [[-345.13, 150.54], [-342.84, 156.81], [-341.85, zCross - 1.35],
    ...curve([-341.85, 210.95], [-341.85, 214.03], [-344.86, 214.03])];
  grass.shape([...west, [-345.03, 213.83], [-345.03, 188.47], [-345.75, 177.1]]);
  // Align the second row to the long bank, leaving the pedestrian
  // crossing and the turning fans at both ends completely clear.
  const aisle = edgeFrame(west[1], west[2]);
  for (let j = 0; j <= 17; j++) {
    const t = 1.86 + j * 2.74;
    stalls.ribbon([aisle.point(t, 0.52), aisle.point(t, 5.32)], 0.12, false);
  }
  for (const [line, sign] of [[east, 1], [west, -1]]) {
    const stations = line.slice(0, 3).map(([x, z]) => d => [x + sign * (d - 0.15), z]);
    sidewalkCurb(mass, stations, 0.3, false, true);
    borders.push({ stations, width: 0.3 });
    kerbs.ribbon(line.slice(0, 3), 0.66, false);
    roundedCurb(line.slice(3), kerbs, mass);
    kerbs.ribbon(line.slice(2, 4), 0.68, false);
  }
  for (const sign of [-1, 1]) {
    const a = [-333.2 + sign * 3, 211.7], b = [-333.16 + sign * 3, 214.94];
    const turn = curve(a, b, [-333.16 + sign * 6.25, 214.94]);
    asphalt.shape([[-333.1, 217.9], ...turn]);
    kerbs.ribbon(turn, 0.53, false);
  }
  // The outside lane widens between the two curb returns.
  const { point: driveAt } = edgeFrame(drive.pts[0], drive.pts[2]);
  for (const [sign, offset] of [[-1, 2.62], [1, 3.84]]) {
    const at = (x, z) => driveAt(offset + x, sign * (3 + z));
    const turn = curve(at(0, 2.28), at(0, 0), at(2.28, 0));
    asphalt.shape([at(-0.44, -0.4), ...turn]);
    roundedCurb(turn, kerbs, mass);
  }
  walks.ribbon([[-321, 211.9], [-321.2, 224.1]], 2.4, false);
}

// West York to Bute, in metres across and back from the Duke corner.
// The walk follows the survey through the forecourts and across the lane.
export const yorkLoadingLane = 408753400;

function yorkBlock({ brick, walks, white }, kerbs, asphalt, mass) {
  const { ring } = building(407402900);
  const { point } = edgeFrame(ring[8], ring[9]);
  const p = (u, v) => point(-v, -u);
  const bend = (x, z, radius, sign) => Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * i / 16;
    return p(x + sign * radius * (1 - Math.cos(a)), z + radius * Math.sin(a));
  });

  // Duke curves into Bute. End the stone on either side of the marked
  // crossing and turn both ends of the north curb into the loading lane.
  const corner = [p(-6.26, -29.93), p(-5.96, -15), p(-5.41, -6.12), ...bend(-5.51, 0.63, 4.32, 1)];
  const left = bend(25.12, 3.62, 1.33, -1);
  const right = bend(30.88, 3.62, 1.33, 1);
  brick.shape([...corner, ...left.slice().reverse(), p(25.12, -27.85), p(0, -30.51)]);
  brick.shape([...right, p(42, 4.95), p(42, -0.5), p(34.18, -0.5), p(34.18, -28), p(31.18, -28)]);
  roundedCurb([...corner, p(0.55, 4.95)], kerbs, mass);
  roundedCurb([p(4.84, 4.95), ...left.slice().reverse()], kerbs, mass);
  roundedCurb([...right, p(41.85, 4.95)], kerbs, mass);
  asphalt.shape([p(-9.65, -29.93), ...corner, p(41.85, 4.95), p(41.85, 8.7), p(-9.7, 8.9)]);
  walks.shape([p(5.7, -1.92), p(17.08, -1.92), p(17.08, 1.46), p(5.7, 1.46)]);
  white.ribbon([p(5.37, 5.44), p(22.94, 5.44)], 0.13, false);

  // A broad head at the loading doors narrows gently between the two
  // buildings. Keep the sidewalk flush across its mouth.
  const west = [p(24.12, -28.73), p(24.94, -21.25), p(25.12, -0.24)];
  const east = [p(31.04, -28.73), p(31.11, -21.25), p(30.88, -0.24)];
  asphalt.shape([...west, ...left, ...right.slice().reverse(), ...east.slice().reverse()]);
  roundedCurb(west, kerbs, mass);
  roundedCurb(east, kerbs, mass);

  // Leave the York garage entrance open beyond the two brick shops.
  brick.shape([p(7.55, -65.86), p(37.5, -65.76), p(37.5, -59.25), p(7.55, -59.25)]);
  roundedCurb([p(7.72, -65.86), p(37.34, -65.76)], kerbs, mass);
  white.ribbon([p(8.15, -66.33), p(34, -66.24)], 0.13, false);
}

// Plume to Main. The two carriageways taper independently. Carry
// the approaches around the planted island to flush crossing beds.
function mainBlock({ brick, walks, downtown, borders, landings, white, yellow, crossingBed, bars }, kerbs, asphalt, mass, shadows) {
  // Fill the turn pockets between the two approaches up to the noses.
  asphalt.shape([[-315, 753], [-297, 753], [-297, 764], [-315, 764]]);
  // Ease the gutter out beside the tower. Use the same taper for the
  // asphalt, edge line and stone so the old straight shoulder disappears.
  const flare = curve([-295.72, 763.58], [-296.69, 763.58], [-296.72, 764.84]);
  const east = [flare.at(-1), [-297.62, 801], [-297.71, 808], [-297.6, 820],
    [-297.65, 827], [-298.04, 845]];
  const west = [[-315.65, 764], [-316.8, 848.2]];
  asphalt.shape([...flare, ...east.slice(1), [-301.3, 845], [-299.2, 763.58]]);
  white.ribbon(east.map(([x, z]) => [x - 0.32, z]), 0.13, false);

  // The through walk on Main ends at x = -296. Bring the granite
  // around its outside corner between the two flush ramp mouths.
  const westSill = -298.16, southSill = 854.1;
  const across = [westSill, 848.2], along = [-290.8, southSill];
  // The first mitred stone fans back slightly at its foot. Leave
  // a joint beyond each ramp so the bevel stays outside the flags.
  const nose = curve([westSill, 851.85], [westSill, southSill], [-294.45, southSill]);
  const main = [along, [-249, 853.6]];
  const turn = [across, ...nose, along];
  asphalt.shape([...turn, [-290.8, 858], [-302, 858], [-302, 845], east.at(-1)]);
  brick.shape([...east, ...turn, [-247, 853.6], [-247, 844.4],
    [-286, 842], [-286, 761], [-293, 761]]);
  for (const run of [[...flare, ...east.slice(1), across], nose, main]) {
    banks(mass, borders, run, 0, [1]);
    kerbs.ribbon(run, 0.68, false);
  }
  // Fit the crossing flags between the two pedestrian routes without
  // laying a second strip of paving across the existing Main walk.
  const apron = (x, z, width, length, west = false) => {
    const at = west ? (t, d) => [x - t, z + d] : (t, d) => [x + d, z + t];
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    landings.push({ at, width, length, files: 3 });
  };
  apron(-296, 850, 3.6, -296 - westSill, true);
  apron(-293.4, 848.2, 5.2, 2.3);
  apron(-292.6, 853.5, 3.6, southSill - 853.5);
  const bend = curve([-294.45, 840.2], [-294.65, 847.3], [-287.2, 847.4]);
  const spine = [[-292.5, 764.1], [-293.4, 794.2], ...bend.filter((_, i) => i % 2 === 0), [-248, 848]];
  walks.ribbon(spine, 3.8);
  panels(downtown, spine, 3.8);
  walks.ribbon([[-292.6, 848.2], [-292.6, 845.4]], 3.6, false);
  // Broad flush thresholds across the brick field under the two canopies.
  for (const [a, b] of [[[-293.9, 827.9], [-288.7, 828]], [[-269.2, 847.6], [-269.1, 844]]]) {
    walks.ribbon([a, b], 9.12, false);
    panels(downtown, [a, b], 9.12);
  }
  // Round the island of paving between the two ladder landings.
  const corner = curve([-296.63, 759.56], [-296.55, 758.03], [-294.55, 757.86]);
  const { ring } = building(408473924);
  // Fit the flags to the different bearings of the two window walls.
  // Keep their outer joints on the same continuous pedestrian line.
  const walkEdge = (a, b, half) => {
    const [x, z] = edgeFrame(a, b).point(0, half);
    return station => x + (station - z) * (b[0] - a[0]) / (b[1] - a[1]);
  };
  const edgeX = walkEdge(spine[0], spine[1], 1.9);
  for (const { panes } of plumeBays(ring)) {
    const sill = edgeFrame(panes[1], panes[2]);
    const width = sill.length, mid = sill.point(width / 2);
    const length = mid[0] - edgeX(mid[1]);
    const at = (t, d) => {
      const [x, z] = sill.point(width / 2 - d);
      return [x + (edgeX(z) - x) * t / length, z];
    };
    walks.shape([panes[1], panes[2], at(length, -width / 2), at(length, width / 2)]);
    landings.push({ width, length, files: 4, at });
  }
  const portal = edgeFrame(ring[6], ring[9]);
  const gutter = edgeFrame([-290.65, 757.51], [-249.1, 753.42]);
  const bank = line => {
    banks(mass, borders, line, 0, [-1]);
    kerbs.ribbon(line, 0.68, false);
  };
  bank(corner);
  // Cut the driveways square to the facade. Project each jamb onto
  // the skew gutter and turn the curb back before the through walk.
  // Both flares and the asphalt use the same curve at each corner.
  const dx = (ring[9][0] - ring[6][0]) / portal.length;
  const dz = (ring[9][1] - ring[6][1]) / portal.length;
  const station = ([x, z]) => (x - ring[6][0]) * dx + (z - ring[6][1]) * dz;
  const start = station(gutter.point(0)), end = station(gutter.point(gutter.length));
  const splay = (u, side) => {
    const along = gutter.length * (u - start) / (end - start);
    const mouth = gutter.point(along);
    const reach = edgeFrame(portal.point(u), mouth).length;
    return curve(gutter.point(along + side * 1.34), mouth, portal.point(u, reach - 0.86));
  };
  let edge = [gutter.point(0)];
  for (const [a, b] of plumePortals) {
    const l = a + 0.36, r = b - 0.36;
    const left = splay(l, -1), right = splay(r, 1).reverse();
    bank([...edge, ...left]);
    edge = right;
    const apron = [...left, portal.point(l, -0.32), portal.point(r, -0.32), ...right];
    walks.shape(apron);
    asphalt.shape([...left, portal.point(l, -7.2), portal.point(r, -7.2), ...right]);
    const [x, z] = portal.point((l + r) / 2, -3.75);
    shadows.pad(x, STREET, z, r - l, 6.9, Math.atan2(-dz, dx), 1.2, 0.73);
  }
  bank([...edge, gutter.point(gutter.length)]);
  const lip = [...corner, gutter.point(0), gutter.point(gutter.length)];
  brick.shape([...flare.slice().reverse(), ...lip, [-249.1, 767], [-289.12, 767], [-289.12, 764]]);
  asphalt.shape([...lip, [-249.1, 749.46], [-301, 754], [-301, 759.56]]);
  // Carry the crossing through to the bend, leaving the full ladder
  // width flush between the granite nose and the curved south return.
  const path = [spine[0], [-292, 762], [-291, 760.38], [-288.9, 759.97], [-278.3, 759.41],
    [-263.39, 758.52], [-251.9, 757.42]];
  const south = walkEdge(path[0], path[1], 1.32);
  const north = walkEdge(path[1], path[2], 1.32);
  const reach = z => Math.max(south(z), north(z)) + 296.6;
  const length = reach(761.6);
  landings.push({ length, width: 3.6, files: 4,
    at: (t, d) => [-296.6 + t * reach(761.6 - d) / length, 761.6 - d] });
  walks.ribbon(path, 2.64, false);
  panels(downtown, path, 2.64);
  panels(downtown, [[-291, 865.4], [-240, 865.1]], 3.3);
  banks(mass, borders, west, 0, [-1]);
  kerbs.ribbon(west, 0.68, false);
  const farBank = [[-290.8, 862.9], [-240, 862.6]];
  banks(mass, borders, farBank, 0, [-1]);
  kerbs.ribbon(farBank, 0.68, false);
  white.ribbon([[-315.24, 765], [-316.44, 847.8]], 0.13, false);
  yellow.ribbon([[-310.75, 768], [-311.6, 843]], 0.14, false);
  yellow.ribbon([[-301.4, 768], [-303.26, 843]], 0.14, false);

  for (const [z, l, r] of [[761.6, -315.65, -296.6], [850, -316.8, westSill]]) {
    asphalt.shape([[l, z - 4.4], [r, z - 4.4], [r, z + 4.4], [l, z + 4.4]]);
    walks.ribbon([[l - 3, z], [r + 5, z]], 3.6, false);
    paintLadder(crossingBed, bars, (x, d) => [x, z + d], 3.6, l, r);
  }
  paintLadder(crossingBed, bars, (z, d) => [-292.6 + d, z], 3.6, 749.2, 757.8);
  paintLadder(crossingBed, bars, (z, d) => [-292.6 + d, z], 3.6, southSill, 862.9);
}

// The arrival loop behind the Boush crescent. Leave the two mouths
// and Main's through walk intact. Ease each change of bearing between
// the midpoints of the surveyed legs, with common cuts for both curbs.
function tradeCourt(roads, { brick, walks, borders, downtown }, kerbs, asphalt, mass, turf, shadows) {
  const { pts, width } = roads.find(r => r.id === 408473922);
  const mid = i => pts[i].map((v, j) => (v + pts[i + 1][j]) / 2);
  const drive = [];
  for (let i = 2; i < pts.length - 2; i++) {
    const arc = curve(mid(i - 1), pts[i], mid(i));
    drive.push(arc[0], arc[2], arc[4], arc[6]);
  }
  drive.push(mid(pts.length - 3));
  const edges = [];
  // Allow for the chord cut by the eased bend and a gutter at each side.
  banks(mass, edges, drive, width + 1.2, [-1, 1], false);
  const [{ stations: apron }, { stations: lawn }] = edges;
  asphalt.shape([...apron.map(at => at(0)), ...lawn.map(at => at(0)).reverse()]);

  // Carry a stone landing along the building side. Lower it at the
  // glazed doors and fan the joints back towards the concave wall.
  const landing = apron.map(at => at(1.08));
  brick.shape([...apron.map(at => at(0)), ...apron.map(at => at(2.36)).reverse()]);
  walks.ribbon(landing, 1.62, false);
  panels(downtown, landing, 1.62);
  kerbs.ribbon(apron.map(at => at(0)), 0.57, false);
  for (const stations of [apron.slice(0, 9), apron.slice(17)]) {
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
  }

  // The inside curb returns towards the public walk well short of
  // the crossings. The canopy posts sit in the western planting bed.
  const island = [
    ...curve([-226, 873.36], lawn[0](0), lawn[2](0)),
    ...lawn.slice(3, -5).map(at => at(0)),
    ...curve(lawn.at(-5)(0), lawn.at(-1)(0), [-188, 874.65]),
  ];
  turf.shape(island);
  roundedCurb([...island, island[0]], kerbs, mass);
  for (let j = 4; j < lawn.length - 6; j++) {
    const [x, z] = lawn[j](1.46);
    const h = 0.56 + 0.13 * Math.cos(j * 2.4);
    const crown = r => Array.from({ length: 8 }, (_, k) => {
      const a = k * Math.PI / 4;
      return [x + r * Math.cos(a), z + r * Math.sin(a)];
    });
    mass.loft(crown(0.78), crown(1.12), 0, h * 0.58, leafTints[4]);
    mass.loft(crown(1.12), crown(0.73), h * 0.58, h, leafTints[j % 3], { cap: true });
    shadows.disc(x, STREET, z, 1.16, 0.65, 0.56);
  }
}

// At the foot of Boush both lanes turn through nearly a right angle.
// Sample across the bend on a diagonal so stations stay monotone all
// the way to the Granby approach. The west lane widens at the split.
function watersideBend(roads, { grass, brick, downtown, walks, borders, landings, yellow, white, bars, crossingBed }, kerbs, asphalt, mass, turf, shadows) {
  const edges = id => carriagewayEdges(roads.find(r => r.id === id));
  const outer = [...edges(20613136).left, ...edges(1066854383).left];
  // End the inner bank at the tangent. Beyond it the carriageway
  // turns north again, reversing the side of the sampled normal.
  const approach = roads.find(r => r.id === 1059800046);
  const inner = carriagewayEdges({ ...approach, pts: approach.pts.slice(2) });
  const k = Math.SQRT1_2;
  const diagonal = bank => bank.map(at => {
    const [x, z] = at(0.17);
    return [(x - z) * k, (x + z) * k];
  });
  const slice = medianSection(diagonal(outer), diagonal(inner.left));
  const [left, right] = medianIsland(401, 546, (s, scale) =>
    slice(s, scale)?.map(([u, v]) => [(u + v) * k, (v - u) * k]), grass, kerbs, mass);
  for (const bank of [left, right]) {
    const start = bank.slice(0, 7), end = bank.slice(-7);
    asphalt.shape([...start, [start.at(-1)[0], 870], [start[0][0], 870]]);
    asphalt.shape([...end, [-181, end.at(-1)[1]], [-181, end[0][1]]]);
  }
  for (const bank of [outer, inner.left]) {
    const stripe = bank.map(at => at(-0.26)).filter(([x, z]) => (x + z) * k > 403 && (x + z) * k < 544);
    yellow.ribbon(stripe, 0.13, false);
  }
  const outside = inner.right.filter(at => at(0)[1] > 870);
  // Keep the curb and gutter on the same normals as the two
  // turning lanes. Drop the last stone just before the ladder.
  const bank = [...outside, d => [-297.43 + d, 868.08]];
  kerbs.ribbon(bank.map(at => at(0.06)), 0.77, false);
  sidewalkCurb(mass, bank, 0.31);
  const corner = curve([-297.56, 864.03], [-297.6, 862.9], [-294.4, 862.9]);
  banks(mass, borders, corner, 0, [-1]);
  kerbs.ribbon(corner, 0.68, false);
  landings.push({ width: 3.6, length: 1.3, files: 3, at: (t, d) => [-292.6 - d, 864.2 - t] });
  asphalt.shape([...corner, [-290.8, 862.9], [-290.8, 861], [-299, 861], [-299, 864.03]]);
  white.ribbon(outside.map(at => at(-0.53)), 0.14, false);
  const bend = outside.filter((_, i) => i % 3 === 0).reverse();
  const path = [[-292.6, 865.4], ...bend.map(at => at(4.6)), [-174, 960]];
  brick.ribbon(path, 7.5);
  walks.ribbon(path, 4.1);
  panels(downtown, path, 4.1);
  banks(mass, borders, path, 4.1, [-1, 1], false);

  // The curved lawn lies between the stone crescent and the brick
  // margin. Leave the apron to Main and the passage at the notch open.
  const wall = building(407401717).ring.slice(19, 33);
  const verge = bend.filter(at => at(0)[1] > 874 && at(0)[0] < -221);
  const lip = verge.map(at => at(8.26));
  turf.shape([...lip, ...wall]);
  kerbs.ribbon(lip, 0.26, false);
  for (let j = 1; j < wall.length; j++) {
    const a = wall[j - 1], b = wall[j];
    const { point, length } = edgeFrame(a, b);
    const [x, z] = point(length / 2, 0.16);
    shadows.pad(x, STREET, z, length, 0.68, Math.atan2(b[1] - a[1], a[0] - b[0]), 0.96, 0.53);
  }

  // A level passage between the two carriageways to the park walk.
  asphalt.shape([[-314, 862], [-301, 862], [-301, 872], [-314, 872]]);
  walks.ribbon([[-321, 866], [-292, 866]], 3.6, false);
  paintLadder(crossingBed, bars, (x, d) => [x, 866 + d], 3.6, -318, -297.3);
}

// Run jointed aprons between the recessed shops and the surveyed
// walk. The gallery and sidewalk have different bearings on either
// side of the bend, so meet the paving edge at each joint.
function garageWalk({ downtown, walks, landings, brick }, ring) {
  const line = plan.paths.find(p => p.id === 613609607).pts.slice().reverse();
  panels(downtown, line, 3.4);
  walks.ribbon(line, 3.4, false);
  const apron = (width, length, at) => {
    landings.push({ width, length, at, files: 3 });
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
  };
  const f = edgeFrame(ring[3], ring[4]);
  const pitch = f.length / galleryBays;
  for (const j of galleryDoors) {
    const mid = (j + 0.5) * pitch;
    const [x, z] = f.point(mid);
    const i = z < line[1][1] ? 0 : 1;
    const [a, b] = line[i], [u, v] = line[i + 1];
    const margin = h => a + (u - a) * (h - b) / (v - b) + 1.7;
    const length = x - margin(z);
    apron(3.6, length, (t, d) => {
      const p = t / length;
      const [x, z] = f.point(mid - d * (1 + 0.42 * p));
      return [x + (margin(z) - x) * p, z];
    });
  }
  // Wrap the clay paving around the diagonal stair entrance. Stop
  // the splayed stone fan short of the two crossing landings.
  const stair = edgeFrame(ring[1], ring[2]);
  brick.shape([line[1], ring[3], ring[2], ring[1], [-280.9, 677.4], line[2]]);
  const outside = edgeFrame(line[1], line[2]);
  const end = edgeFrame(outside.point(outside.length - 5.18, 1.7), outside.point(outside.length - 1.26, 1.7));
  const length = edgeFrame(stair.point(stair.length / 2), end.point(end.length / 2)).length;
  apron(3.2, length, (t, d) => {
    const [x, z] = stair.point(stair.length / 2 - d);
    const [u, v] = end.point(end.length * (0.5 + d / 3.2));
    return [x + (u - x) * t / length, z + (v - z) * t / length];
  });
}

function garageMouth(garage, west, east, walks, fan) {
  // Keep the through sidewalk on the surveyed line. Project the
  // jambs onto both sides of it so the two aprons finish square to
  // the portals even though the street and walk run at a skew.
  const front = edgeFrame(garage[8], garage[0]);
  const portal = cityHallBays(front.length);
  const { pts, width } = plan.paths.find(p => p.id === 1217203294);
  const walkLine = edgeFrame(pts[1], pts[2]);
  const cut = (station, d) => {
    const [x, z] = front.point(station);
    const [a, b] = walkLine.point(0, d), [u, v] = walkLine.point(1, d);
    const distance = (x - a) * (u - a) + (z - b) * (v - b);
    return walkLine.point(distance, d);
  };
  for (const [a, b] of [[portal.left, portal.middle], [portal.middle, portal.right]]) {
    fan([front.point(a), front.point(b)], [cut(a, -width / 2), cut(b, -width / 2)], 4);
  }
  // Take the flush gutter round the flare. The lane on the west
  // pinches the verge out entirely, so lay the lip above the road
  // paint. Both edges meet the end cuts of the raised stones.
  const lip = 0.31;
  const westTurn = [-256.31, 676.34], eastTurn = [-240.46, 675.27];
  const bank = d => [
    ...curve(edgeFrame(west, westTurn).point(0, d), [westTurn[0], westTurn[1] - d],
      cut(portal.right, width / 2 + lip - d)),
    ...curve(cut(portal.left, width / 2 + lip - d), [eastTurn[0], eastTurn[1] - d],
      edgeFrame(east, eastTurn).point(0, -d)),
  ];
  const mouth = bank(0);
  walks.shape([...mouth, ...bank(lip).reverse()]);
  return mouth;
}

// Join the two retained one-way centrelines from Brooke to the
// Plume crossing. The through lanes bend along the harbour. Run the
// turn pocket out on the tower side, where the footway pinches.
export const townPointLane = 1059794169;

// The Brooke approach opens into the brick court between Harbour Place
// and the quay deck. The surveyed service lanes remain the through aisles.
function harbourArrival({ brick, walks, white, borders, trees }, kerbs, asphalt, mass, turf, shadows) {
  const { ring } = building(407401890);
  const { point: p } = edgeFrame(ring[10], ring[11]);
  const { centre: x, nose } = harbourEntry;
  const angle = Math.atan2(ring[10][1] - ring[11][1], ring[11][0] - ring[10][0]);
  const lip = (line, side) => {
    kerbs.ribbon(line, .62, false);
    banks(mass, borders, line, 0, [side]);
  };
  brick.shape([p(1, 0), p(1, 10), p(7, 25.6), p(43, 25.6), p(69, 18.7),
    p(69, 0), ...ring.slice(11, 16).reverse()]);
  const [cx, cz] = p(x, 3.56);
  shadows.pad(cx, STREET, cz, 4.16, 8.64, angle, 1.23, .59);
  // Cut the head of the entrance apron back at the two parking runs.
  // Leave a flush opening at the centre, in line with the doors.
  const apron = [p(x - 3.59, 3.2), p(x - 3.59, nose - .43), p(x - 2.77, nose + .39),
    p(x + 2.77, nose + .39), p(x + 3.59, nose - .43), p(x + 3.59, 3.2)];
  asphalt.shape([p(3, 11.8), p(3, 4.6), ...curve(p(3, 4.6), p(3, 3.2), p(4.4, 3.2)).slice(1),
    ...apron, p(56, 3.2), ...curve(p(56, 3.2), p(58, 3.2), p(58, 5.2)).slice(1), p(58, 12.5)]);
  lip([p(4.4, 3.2), ...apron.slice(0, 3), p(x - 1.62, nose + .39)], [-1]);
  lip([p(x + 1.62, nose + .39), ...apron.slice(3), p(56, 3.2)], [-1]);
  // Two parking pockets opposite the doors. Ease the stone noses
  // away from the cross aisle and end them before the Brooke walk.
  for (const sign of [-1, 1]) {
    const at = (a, d) => p(x + sign * a, d);
    const inner = [at(3.26, 24.65), ...curve(at(3.26, 22.68), at(3.26, 20.94), at(5, 20.94)),
      at(16.7, 20.94), ...curve(at(16.7, 20.94), at(18.36, 20.94), at(18.36, 19.28)).slice(1),
      at(18.36, 17.04), ...curve(at(18.36, 17.04), at(18.36, 15.6), at(19.8, 15.6)).slice(1)];
    lip(inner, sign);
    asphalt.shape([at(0, 12), at(0, 24.65), ...inner, at(19.8, 12)]);
    // The west verge tapers back inside the river edge.
    turf.shape([...inner, at(sign < 0 ? 16 : 19.8, 24.65)]);
    // Leave room for the full crown inside the tapered western bed.
    for (const t of [7.1, sign < 0 ? 13.5 : 15.7]) {
      trees.push({ at: at(t, 23), id: -41800 - trees.length, size: .83 });
    }
    for (let j = 0; j <= 5; j++) {
      const u = 4.04 + j * 2.72;
      white.ribbon([at(u, 3.59), at(u, 8.33)], .082, false);
      white.ribbon([at(u, 15.7), at(u, 20.54)], .082, false);
    }
  }

  // Return the inner gutter around the east end of the parking
  // court. The opposite radius stops short of the skew footway.
  const lower = [...curve(p(58, 7.2), p(58, 9.55), p(60.35, 9.6)),
    ...curve(p(63.16, 9.64), p(65.18, 9.67), p(64.87, 7.42))];
  const upper = [p(43.56, 15.6), ...curve(p(63.86, 15.65), p(65.89, 15.69), p(66.16, 17.77))];
  lip(lower, -1);
  lip(upper, 1);
  asphalt.shape([p(43.56, 11.8), p(57.7, 11.8), ...lower, p(68.55, 12.7),
    p(68.7, 17.77), ...upper.slice().reverse()]);
  turf.shape([p(44.15, 16.1), p(62.4, 16.21), p(62.1, 19.41), p(44.15, 24.32)]);
  for (const t of [48, 56]) trees.push({ at: p(t, 18.3), id: -41800 - trees.length, size: .88 });

  // Flare the apron into the diagonal opening at the last bend.
  const quay = building(407401872).ring;
  const gate = edgeFrame(quay[2], quay[3]);
  const drive = plan.roads.find(r => r.id === 400596300);
  const [mouth, bend, turn, neck, broad, fork, crossing] = drive.pts;
  const spur = edgeFrame(bend, mouth);
  const approach = [spur.point(0, -3), gate.point(1.1), gate.point(gate.length - 1.1), spur.point(0, 3)];
  asphalt.shape(approach);
  brick.shape([quay[6], ...quay.slice(1, 6).reverse(), [-351.5, 670.5],
    [-357.3, 666], ...ring.slice(15, 21).reverse(), p(57, 9), p(64, 19.3), [-347.6, 617.2]]);
  // The public walk continues over the driveway at grade.
  const aisle = edgeFrame(fork, crossing);
  const eastBank = [bend, turn, neck, broad, fork, aisle.point(aisle.length - 2.05)];
  banks(mass, borders, eastBank, drive.width, [-1]);
  banks(mass, borders, [bend, turn, neck, broad, edgeFrame(broad, fork).point(14.5)], drive.width, [1]);
  walks.ribbon([[-347.5, 657.3], [-347.72, 625.1], [-350.1, 622.9], [-350.14, 616]], 1.82, false);
}

function plumeApproach({ brick, walks, downtown, borders, trees, landings, white, yellow, bars, crossingBed }, kerbs, asphalt, mass, turf, shadows) {
  // Ease the west lane out below the pump station. Take the curb
  // ends and the two dropped crossings from the same asphalt edge.
  const northRamp = [-308.95, 679.45], southRamp = [-309.8, 700.41];
  const between = curve([-309.02, 681.45], [-309.17, 692.4], [-309.67, 698.22]);
  const widening = [...curve([-309.96, 702.6], [-310.51, 710.66], [-311.47, 718.73]), [-314.63, 747.6]];
  const west = [[-308.46, 603], [-308.24, 627.6], [-308.9, 677], northRamp,
    ...between, southRamp, ...widening, [-314.98, 751.2]];
  // The eastern carriageway straightens beside the tower, then
  // rolls into Plume. Keep the full brick walk behind the tree pits.
  const frontage = edgeFrame([-293.49, 699.4], [-300.01, 743.93]);
  const tangent = frontage.length - 2.72;
  const bow = t => 0.38 * Math.sin(Math.PI * t / tangent) ** 2;
  const towerEdge = Array.from({ length: 25 }, (_, i) => {
    const t = tangent * i / 24;
    return frontage.point(t, bow(t));
  });
  // Meet the sloping crossing sill on its own bearing. Both arcs
  // share the same tangent at the join, clear of the diagonal walk.
  const shoulder = frontage.point(tangent + 4.38);
  const landing = [-294.65, 749.34], exit = [-298.22, 749.64];
  const plumeBend = shoulder.map((v, i) => (v + exit[i]) / 2);
  const curbTurn = [...curve(towerEdge.at(-1), shoulder, plumeBend),
    ...curve(plumeBend, exit, landing).slice(1)];
  // Ease away from the Brooke ramp into a single bow. The gutter,
  // brick verge and asphalt share the same stations up to City Hall.
  const gallery = [...curve([-292.15, 606.6], [-290.69, 623.4], [-291.25, 639.2]),
    ...curve([-291.25, 639.2], [-291.88, 657], [-292.86, 675.5]).slice(1)];
  const stone = [...towerEdge.slice(0, -1), ...curbTurn];
  const east = [[-292.4, 603], ...gallery, [-292.98, 678], [-293.25, 696.4],
    ...stone, [-294.65, 751.2]];
  asphalt.shape([...west, ...east.slice().reverse()]);
  // Carry the asphalt up to the tip of the Tazewell median. The
  // east lane drops in width as it approaches the Brooke turning.
  const approach = [[-294.11, 543], [-293.48, 559.5], [-293.12, 579], [-292.34, 597]];
  // Follow the taper past the two entrance aprons, easing parallel
  // to the crossing at Brooke. The asphalt and the curb share the arc.
  const court = [...curve([-312.04, 526.65], [-311.34, 532.38], [-310.89, 540.21]),
    ...curve([-310.89, 540.21], [-308.92, 574.49], [-308.57, 601.9]).slice(1)];
  asphalt.shape([...court, west[0], east[0], ...approach.slice().reverse(), [-294.27, 539.52],
    [-306.03, 539.52], [-307, 526.65]]);
  // Turn the east gutter into Brooke on both sides of the crossing.
  // The mapped path meets the two kerbs at a slight angle. Break both
  // runs around that line and carry the brick all the way to the arch.
  const north = [...approach.slice(0, 3), ...curve([-292.63, 590.86], [-292.48, 594.35], [-290.03, 594.18])];
  const south = curve(east[0], [-292.42, 599.34], [-289.84, 599.17]);
  const near = [[-286.08, 593.9], [-251.06, 591.47]];
  const far = [[-285.9, 598.9], [-251.06, 596.48]];
  const hall = building(408624578).ring;
  brick.shape([...north, ...near, hall[8], hall[9], hall[10], hall[11], hall[12], [-284, 543]]);
  brick.shape([...south, ...far, [-251.06, 601.8], [-282, 608], [-292.14, 606.6]]);
  asphalt.shape([...north.slice(3), ...near, ...far.slice().reverse(), ...south.slice().reverse(),
    [-294, 603], [-294, 590.86]]);
  for (const [line, side] of [[north, 1], [near, 1], [south, -1], [far, -1]]) {
    banks(mass, borders, line, 0, [side]);
    kerbs.ribbon(line, 0.68, false);
  }
  const cross = edgeFrame([-288.07, 594.04], [-287.9, 599.04]);
  paintLadder(crossingBed, bars, cross.point, 3.16, 0, cross.length);
  panels(downtown, [[-289.49, 543], [-288.4, 588.89]], 2.4);
  flags([[-289.48, 590.43], [-269.08, 587.51], [-251.14, 586.19]], 2.34);
  flags([[-287.88, 599.09], [-287.8, 603.1]], 3.4);
  flags([[-286.12, 602.84], [-251.21, 598.14]], 2.5);

  // Match the tangent of West Tazewell, then roll into Boush.
  // Keep the full width of both crossing fans at road level.
  const corner = curve([-315.47, 521.87], [-312.56, 521.98], [-312.3, 524.15]);
  const ramp = [...corner, court[0]];
  asphalt.shape([...ramp, [-307, 526.65], [-307, 520.76], [-315.47, 520.76]]);
  kerbs.ribbon(ramp, 0.68, false);
  banks(mass, borders, corner.slice(0, 5), 0, [-1]);

  const acrossBoush = [[-308.47, 604.59], [-292.32, 603.4]];
  const acrossBrooke = [[-312.94, 608.1], [-312.83, 613.1]];
  const eastRamp = edgeFrame(...acrossBoush).point, southRampEdge = edgeFrame(...acrossBrooke).point;
  const turn = curve(eastRamp(0, -1.6), [-308.58, 608.12], southRampEdge(0, 1.6));
  const brooke = [[-380, 608.46], [-364.47, 608.38], [-315.04, 608.15]];
  const nose = [court.at(-1), ...turn, brooke.at(-1)];
  asphalt.shape([...nose, [-315.04, 610.6], [-306, 610.6], [-306, 601.9]]);
  brick.shape([[-358, 522.02], [-320.63, 521.63], ...corner, ...court, ...turn, ...brooke.slice().reverse(),
    [-380, 596], [-321, 596], [-321, 527.8], [-358, 531.2]]);
  for (const [line, side] of [[court, -1], [brooke, 1]]) {
    banks(mass, borders, line, 0, [side]);
    kerbs.ribbon(line, 0.72, false);
  }
  banks(mass, borders, turn, 0, [-1]);
  kerbs.ribbon(nose, 0.72, false);
  const walkStart = [-317.24, 526], walkEnd = [-311.95, 603.15];
  const westStart = [-369.82, 602.92], westEnd = [-313.45, 604.68];
  flags([[-377.8, 602.1], westStart, westEnd], 2.86);
  flags([walkStart, walkEnd], 3);
  // Share each edge of the turning square with its approach. Fan
  // the last two rows to the exact ends of the two skew ladders.
  const northJoint = edgeFrame(walkEnd, walkStart), westJoint = edgeFrame(westEnd, westStart);
  const ne = northJoint.point(0, -1.5), se = [-310.24, 606.27], sw = westJoint.point(0, 1.43);
  walks.shape([northJoint.point(0, 1.5), ne, se, sw, westJoint.point(0, -1.43)]);
  for (const [left, right, lip] of [[ne, se, eastRamp], [se, sw, southRampEdge]]) {
    const length = edgeFrame(left, lip(0, 1.6)).length;
    const at = (t, d) => lip(0, d).map((v, i) => {
      const start = left[i] + (right[i] - left[i]) * (0.5 - d / 3.2);
      return start + (v - start) * t / length;
    });
    landings.push({ length, width: 3.2, files: 2, at });
    walks.shape([left, right, lip(0, -1.6), lip(0, 1.6)]);
  }
  // Planting runs along the wall, on the far side of both clear walks.
  // Leave full brick aprons at the entrance, breaks in the bays and corners.
  const { ring } = building(407401877);
  const { point: p } = edgeFrame(ring[18], ring[19]);
  const angle = Math.atan2(ring[19][0] - ring[18][0], ring[19][1] - ring[18][1]);
  const { centres, doorHalf, doorDepth } = courtEntries(ring);
  const [first, second] = centres;
  // Cut the ends of the flags on the skew of the through walk.
  const [x0, z0] = edgeFrame(walkStart, walkEnd).point(0, -1.5);
  const slope = (walkEnd[0] - walkStart[0]) / (walkEnd[1] - walkStart[1]);
  const distance = station => {
    const [x, z] = p(station), [u, v] = p(station, 1);
    return (x0 + slope * (z - z0) - x) / (u - x - slope * (v - z));
  };
  for (const centre of centres) {
    const length = distance(centre) + doorDepth;
    const skew = distance(centre - 1) - distance(centre);
    const at = (t, d) => p(centre - d, t * (1 + d * skew / length) - doorDepth);
    landings.push({ length, width: 2 * doorHalf, at });
    walks.shape([at(0, doorHalf), at(length, doorHalf), at(length, -doorHalf), at(0, -doorHalf)]);
  }
  for (const [a, b] of [[0.6, 7.9], [10.1, 17.2], [19.6, first - 1.65],
    [first + 1.65, second - 1.65], [second + 1.65, 54.6]]) {
    turf.shape([p(a, 0), p(a, 1.5), p(a + 0.47, 1.97), p(b - 0.47, 1.97), p(b, 1.5), p(b, 0)]);
    const [x, z] = p((a + b) / 2, 0.16);
    shadows.pad(x, STREET, z, 0.42, b - a, angle, 0.78, 0.55);
  }
  // Connect the return to the south walk without painting over the ladder.
  flags([[-312.76, 614.1], [-310.19, 617.2]], 2.46);
  // The brick field extends to the walls. The scored slabs on the
  // west side continue to the museum quay.
  const pump = building(407401867).ring;
  brick.shape([...west, [-323, 751.2], [-319, 707.8], [-321.5, 706.4], [-321.5, 705],
    pump[0], pump[7], pump[6], pump[5], pump[4], pump[3], [-316, 676], [-325, 676], [-325, 617], [-312, 617]]);
  brick.shape([...east, [-254, 748], [-254, 744], [-289, 742], [-281, 694],
    [-258, 687], [-258, 669], [-276, 655], [-278, 602]]);
  asphalt.shape([...curbTurn, [-290.65, 749], [-290.65, 753.8], [-302.1, 753.8], [-302.1, 743.93]]);
  brick.shape([...curbTurn, [-290.65, 749], [-281, 744], [-289, 740], [-296, 738]]);
  for (const bank of [between, widening]) {
    banks(mass, borders, bank, 0, [-1]);
    kerbs.ribbon(bank, 0.72, false);
  }
  // Follow the skew of the Harbour Place drive until the edge of
  // the through walk. Flare the kerbs away from the full drive width
  // and leave a separate ramp at the ladder on the Boush end.
  const bank = [[-380, 613.45], ...curve([-369.12, 613.39], [-367.14, 613.37], [-366.84, 614.74])];
  const returnBank = [...curve([-360.15, 614.74], [-360.47, 613.33], [-358.28, 613.32]), [-314.65, 613.1]];
  const bend = curve([-311.01, 613.1], [-308.37, 613.1], [-308.32, 617.81]);
  asphalt.shape([...bank, ...returnBank, ...bend, [-305, 617.81], [-305, 610.55],
    [-315.04, 610.55], ...brooke.slice().reverse()]);
  brick.shape([...bank, ...returnBank, ...bend, west[1], [-317.84, 622.84], [-323.8, 622.82],
    [-323.85, 617.22], [-359.67, 617.17], [-380, 619.21]]);
  for (const run of [bank, returnBank, [...bend, west[1], west[2]]]) {
    banks(mass, borders, run, 0, [-1]);
    kerbs.ribbon(run, 0.72, false);
  }
  const westWalk = [-367.84, 616.73], eastWalk = [-358.72, 615.91];
  flags([[-380, 617.94], westWalk], 2.4);
  const apron = edgeFrame(westWalk, eastWalk);
  landings.push({ length: apron.length, width: 2.4, files: 2, at: apron.point });
  walks.ribbon([westWalk, eastWalk], 2.4, false);
  flags([eastWalk, [-314.23, 614.94]], 2.4);
  banks(mass, borders, gallery, 0, [1]);
  kerbs.ribbon(gallery, 0.72, false);
  banks(mass, borders, stone, 0, [1]);
  kerbs.ribbon(stone, 0.68, false);
  // Dish the gutter toward the lip. Take its offsets from the
  // mitred curb so the pan cannot cut across the brick at the bend.
  // Run the shoulders down to asphalt before either crossing.
  const gutter = borders.at(-1).stations;
  for (let i = 2; i < gutter.length - 1; i++) {
    const a = gutter[i - 1], b = gutter[i];
    const section = (near, far) => [a(-near), b(-near), b(-far), a(-far)];
    const bed = section(0, 0.49);
    mass.loft(bed, bed, 0, 0.008, FRONTAGE.roofs[1], { cap: true });
    mass.loft(section(0, 0.26), section(0, 0.04), 0.008, 0.044, FRONTAGE.cornice, { cap: true });
    mass.loft(section(0.32, 0.49), section(0.46, 0.49), 0.008, 0.021, FRONTAGE.roofs[0], { cap: true });
  }
  // Turn the gutter around the clipped end of the low wing. The
  // surveyed route crosses the radius, so bed the granite flush from
  // the end of the straight run up to the City Hall landing.
  const plume = [[-290.65, 749], [-278.3, 747.96], [-263.25, 747.12], [-256.2, 746.62]];
  const turnIn = curve(plume.at(-1), [-251.28, 746.26], [-251.37, 741.38]);
  const channel = [...turnIn, [-251.79, 716.91], [-252.5, 686.82]];
  const annex = building(613609602).ring;
  const side = edgeFrame(annex[1], annex[2]);
  const { chamfer, left, right, recess } = plumeReturn;
  brick.shape([...plume, ...channel.slice(1), [-264, 689.02], [-264.62, 694.1],
    annex[0], annex[1], side.point(side.length - chamfer), side.point(side.length, -chamfer),
    annex[3], [-290.65, 743.6]]);
  banks(mass, borders, plume, 0, [1]);
  kerbs.ribbon([...plume, ...channel.slice(1)], 0.68, false);
  asphalt.shape([...channel, [-247.8, 685.9], [-246.88, 744.77], [-247.12, 749.26], [-256.2, 749.92]]);

  // Split the paving at every landing and leave the garage apron flush.
  function flags(points, width) {
    panels(downtown, points, width);
    walks.ribbon(points, width, false);
  }
  // Stop the paving just short of the water. A continuous length
  // of flags ties the river side of the utility house to Plume.
  flags([[-321.5, 708], [-325.4, 742], [-325.5, 751]], 2.8);
  brick.shape([[-317, 706.4], [-321.8, 751.2], [-328.6, 751.2], [-328.4, 744], [-323.8, 706.4]]);
  const garage = building(407402959).ring;
  garageWalk({ downtown, walks, landings, brick }, garage);
  // The red brick field runs right up to the display bays. Set
  // the tree wells outside the mapped walk in two pairs, leaving
  // room for the full width of the entrance and both crossings.
  for (const t of [5.5, 13.8, 30.3, 38.6]) {
    const p = frontage.point;
    const at = p(t, 1.16);
    turf.shape([p(t - 1.49, 0.51 + bow(t - 1.49)), p(t + 1.49, 0.51 + bow(t + 1.49)),
      p(t + 1.49, 1.61), p(t + 1.23, 1.87), p(t - 1.23, 1.87), p(t - 1.49, 1.61)]);
    trees.push({ id: -1000 - trees.length, at, clearance: 3.14, size: 0.78 });
  }
  const tower = building(407402905).ring;
  const shops = edgeFrame(tower[6], tower[8]);
  const door = shops.length / 2;
  // Cut each apron between two actual edges. In particular the
  // crossings approach the walk on different bearings at City Hall.
  function fan([a, b], [c, e], files = 2) {
    const mix = (p, q, u) => p.map((v, i) => v + u * (q[i] - v));
    const length = edgeFrame(mix(a, b, 0.5), mix(c, e, 0.5)).length;
    const width = (edgeFrame(a, b).length + edgeFrame(c, e).length) / 2;
    walks.shape([a, b, e, c]);
    landings.push({ length, width, files, at(t, d) {
      return mix(mix(a, c, t / length), mix(b, e, t / length), 0.5 + d / width);
    } });
  }
  const paver = frontage.point;
  const cut = t => [paver(t, 2.23), paver(t, 4.76)];
  // Centre the two end cuts on the projecting stone shoulders.
  const start = 18.46, end = 25.74;
  fan([shops.point(door + 3.64), shops.point(door - 3.64)],
    [paver(start, 4.76), paver(end, 4.76)], 5);
  const [x, z] = shops.point(door, 0.12);
  shadows.pad(x, STREET, z, 7.28, 1.62, Math.atan2(tower[8][1] - tower[6][1], tower[6][0] - tower[8][0]), 1.2, 0.61);
  const last = [paver(39, 1.86), paver(39, 4.76)];
  walks.ribbon([paver(0, 2.23), paver(37, 2.23), last[0]], 0.12, false);
  walks.ribbon([paver(0, 4.76), last[1]], 0.12, false);
  for (const t of [start, end]) walks.ribbon(cut(t), 0.12, false);

  // Wrap the walk round the glass chamfer, sharing the entire last
  // course with the dropped landing at the Plume ladder.
  const head = [[-294.4, 745.48], [-290.8, 745.67]];
  const sill = [[-294.4, 749.2], [-290.8, 749.2]];
  const splay = [paver(41.48, 1.57), [-293.65, 741.12]];
  fan(last, splay);
  fan(splay, head, 3);
  fan(head, sill, 3);
  const along = ({ point }, w, t = 0) => [point(t, -w / 2), point(t, w / 2)];
  const lane = [[-288.3, 746.96], [-258, 745.4], [-255.36, 744.8],
    [-253.74, 742.84], [-253.96, 717], [-254.57, 691.1], [-253, 689.5]];
  fan([sill[1], head[1]], along(edgeFrame(lane[0], lane[1]), 2.5));
  flags(lane, 2.5);
  walks.shape([side.point(left, -recess), side.point(right, -recess),
    side.point(right, 2.2), side.point(left, 2.2)]);

  const crosswalk = edgeFrame([-287.04, 682.35], [-289.02, 693.84]);
  const across = [-293.34, 695.7];
  const cityEnd = along(crosswalk, 3.2, crosswalk.length);
  const boushWalk = edgeFrame(southRamp, across);
  const boushEnd = along(boushWalk, 3.2, boushWalk.length);
  const fork = [[-291.46, 697.93], [-287.78, 697.26]];
  const cityWalk = [[-285.6, 695.93], [-253, 689.5]];
  fan(cityEnd, fork);
  fan(boushEnd, [fork[0], cityEnd[0]]);
  fan([fork[1], cityEnd[1]], along(edgeFrame(...cityWalk), 2.85));
  fan(fork, cut(0));
  flags(cityWalk, 2.85);
  // Complete the two returns at City Hall. Keep the skew crossing on
  // its mapped centreline and lower both banks at the garage entrance.
  const bendIn = curve([-292.86, 675.5], [-293.24, 683.74], [-289.61, 682.78]);
  const bendOut = [...curve(cityEnd[0], [-293.1, 693.6], boushEnd[1]),
    boushEnd[0], frontage.point(0)];
  const northBank = [[-285.24, 682], [-274.8, 679.99], [-268.4, 678.76], [-261.4, 677.36]];
  const eastBank = [[-239.48, 675.12], [-226.3, 673.08], [-213.74, 671.25]];
  const southBank = [[-286.61, 693.36], [-264, 689.02], [-252.5, 686.82]];
  const edge = (points, side, raised = true) => {
    kerbs.ribbon(points, 0.66, false);
    if (raised) banks(mass, borders, points, 0, [side]);
  };
  edge(bendIn, 1, false);
  // The two ladders leave one short arc of raised granite between
  // them. Taper both ends back to grade before the pedestrian fans.
  banks(mass, borders, bendIn.slice(4), 0, [1]);
  edge(bendOut, 1, false);
  banks(mass, borders, bendOut, 0, [1], false);
  edge(northBank, 1);
  edge(eastBank, 1);
  edge(southBank, -1);
  const mouth = garageMouth(garage, northBank.at(-1), eastBank[0], walks, fan);
  edge(mouth, 1, false);
  brick.shape([...northBank, ...eastBank, [-214, 666], garage[8], garage[0], [-276, 675]]);
  asphalt.shape([...bendIn, ...northBank.slice(0, -1), ...mouth, ...eastBank.slice(1), [-214, 675],
    [-248, 680.4], ...southBank.slice().reverse(), ...bendOut, [-296, 699.4], [-296, 675.5]]);
  // Join each ladder to the through walk on both sides of the road.
  // The service doors face the walk at a skew. Fan the flags out
  // from the recessed threshold to the inside edge of the through slabs.
  const walkNorth = [-311.8, 679.7], walkSouth = [-312.7, 701.3];
  const walk = edgeFrame(walkNorth, walkSouth), doorFrame = edgeFrame(pump[5], pump[6]);
  const middle = doorFrame.length / 2;
  const [cx, cz] = doorFrame.point(middle);
  const [ux, uz] = walk.point(1);
  const station = (cx - walkNorth[0]) * (ux - walkNorth[0]) + (cz - walkNorth[1]) * (uz - walkNorth[1]);
  const span = edgeFrame(doorFrame.point(middle, -0.44), walk.point(station, -1.43)).length;
  const at = (t, d) => {
    const [x, z] = doorFrame.point(middle - d, -0.44);
    const [u, v] = walk.point(station - d, -1.43);
    return [x + (u - x) * t / span, z + (v - z) * t / span];
  };
  landings.push({ length: span, width: 2.56, at });
  walks.shape([at(0, 1.28), at(span, 1.28), at(span, -1.28), at(0, -1.28)]);
  shadows.pad(cx, STREET, cz, 4.06, 0.88, Math.atan2(pump[6][1] - pump[5][1], pump[5][0] - pump[6][0]), 0.77, 0.54);
  for (const landing of [
    [walkNorth, northRamp], [walkSouth, southRamp],
    [[-293, 677.98], [-286.3, 677.4], [-287.04, 682.35]],
  ]) walks.ribbon(landing, 3.2, false);
  paintLadder(crossingBed, bars, crosswalk.point, 3.2, 0, crosswalk.length);
  // Carry the opposite walk around the full length of the smaller
  // deck. The top and bottom of this run meet the two ladder landings.
  flags([[-312.8, 614.9], [-312.19, 623], [-312.31, 669.92], walkNorth,
    walkSouth, [-314.42, 706.35], [-318.8, 707.8], [-321.5, 708]], 2.86);
  // Turn off the through walk into the two inset stair courts.
  const quay = building(407401872).ring;
  for (const i of [7, 11]) {
    const { point, length } = edgeFrame(quay[i], quay[i + 1]);
    const [x, z] = point(length / 2);
    const end = i === 7 ? -313.84 : -313.59;
    flags([[x, z], [end, z]], 2.96);
    shadows.pad(x + 0.74, STREET, z, 2.84, length - 0.35, 0, 0.9, 0.57);
  }
  const deck = edgeFrame(quay[9], quay[10]);
  for (let j = 0; j < 6; j++) {
    const a = deck.length * j / 6 + 0.43, b = deck.length * (j + 1) / 6 - 0.43;
    const p = deck.point;
    turf.shape([p(a), p(a, 1.37), p(a + 0.58, 1.95), p(b - 0.58, 1.95), p(b, 1.37), p(b)]);
    const [x, z] = p((a + b) / 2, 0.15);
    shadows.pad(x, STREET, z, 0.78, b - a, 0, 0.72, 0.56);
  }
  for (const [a, b] of [acrossBoush, acrossBrooke,
    [northRamp, [-293, 677.98]], [southRamp, across]]) {
    const { point, length } = edgeFrame(a, b);
    paintLadder(crossingBed, bars, point, 3.2, 0, length);
  }

  // Curve the lane separator into the turn bay instead of drawing
  // two dead ends at the former gap between the asphalt ribbons.
  for (const line of [
    [[-304.1, 540], [-303.25, 558], [-300.47, 593], [-300.49, 601]],
    [[-300.6, 607], [-300.2, 621], [-300.5, 649], [-301.9, 675]],
    curve([-301.95, 700.5], [-305.14, 723.75], [-307.15, 747]),
  ]) {
    for (const d of [-0.12, 0.12]) yellow.ribbon(line.map(([x, z]) => [x + d, z]), 0.1, false);
    // Carry the paint spacing through the bends. A dash straddling
    // two segments ends on the next tangent.
    let next = 1;
    for (let i = 1; i < line.length; i++) {
      const { point, length } = edgeFrame(line[i - 1], line[i]);
      while (next < length) {
        const end = next + 2.44;
        if (end > length && i === line.length - 1) break;
        for (const d of [-3.54, 3.54])
          white.ribbon([point(Math.max(0, next), d), point(Math.min(length, end), d)], 0.13, false);
        if (end > length) break;
        next += 6;
      }
      next -= length;
    }
  }
}
