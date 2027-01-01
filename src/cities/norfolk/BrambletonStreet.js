import { face } from './landmarks/StreetFront.js';
import { gutter } from './landmarks/NorfolkAcademy.js';
import { westMedianEnd } from './props/BrambletonCrossings.js';
import { olneyCrossing, olneyReturn } from './props/SaintPaulsCrossings.js';
import { Color, IcosahedronGeometry } from 'three';
import { FRONTAGE, flagColors, leafTints } from './materials.js';
import { Flat } from './geometry.js';
import { building, plan, PLAZA } from './plan.js';
import { curb, sidewalkCurb, stairLawn } from './PlazaApproach.js';
import { annexEntry, pressCanopy, pressEntry } from './landmarks/PilotPlace.js';
import { hagueId } from './landmarks/HagueCenter.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { northAxis, northStair } from './landmarks/NorthPlaza.js';
import { westRim } from './landmarks/PlazaStone.js';
import { serviceFront, terminalBend, terminalEntry } from './landmarks/BusTerminal.js';
import { banks, panels } from './props/WalkRuns.js';
import { arenaGutter, medianIsland } from './Median.js';

// Fit both carriageways to the jointed kerbs opposite Scope. Offsets
// are from the mapped road centre to the outside of the 2.4 m walk.
export const scopeAvenue = 1070277181, hotelAvenue = 20599529;
function flare(a, b, from, to) {
  return Array.from({ length: 5 }, (_, i) => {
    const t = i / 4;
    return [a + (b - a) * t, from + (to - from) * t * t * (3 - 2 * t)];
  });
}
const arenaEdge = [...flare(-90.68, -84.45, 5.425, 4.28), [-24.05, 4.60], ...flare(54.83, 60.93, 4.34, 5.425)];

// The kerb on the hotel side bends in at the two drive crossings.
const hotelEdge = [...flare(-89.66, -83.65, 5.425, 4.86), [-21.6, 3.98], [-8.1, 3.85],
  ...flare(53.14, 60.4, 4.76, 5.425)];

// The westbound roadway gains two approach lanes at St Paul's.
// Use the same cross-section for the turn lanes, gutter and median.
export const westboundApproach = 1055331186;
const start = 216, join = 170.78;
export function brambletonSection(id, x) {
  if (id === scopeAvenue || id === hotelAvenue) {
    const edge = id === scopeAvenue ? arenaEdge : hotelEdge;
    for (let i = 1; i < edge.length; i++) {
      const [a, from] = edge[i - 1], [b, to] = edge[i];
      if (x < a || x > b) continue;
      const t = (x - a) / (b - a);
      return [from + (to - from) * t, 5.425];
    }
    return [5.425, 5.425];
  }
  if (id !== westboundApproach && (id !== 690929534 || x > start)) return null;
  const t = Math.min(1, Math.max(0, (start - x) / (start - join)));
  const mix = t * t * (3 - 2 * t);
  const north = 5.1 + 0.003 * (x - 100);
  // The two centre lines converge at the church drives. Pull the
  // inside lane back gradually to keep a full-width concrete divider.
  const taper = Math.max(0, Math.min(1, (x - 105) / 68));
  const inner = 6.84 - 0.99 * taper * taper * (3 - 2 * taper);
  return [3.75 + (north - 3.75) * mix, 3.75 + (inner - 3.75) * mix];
}

// Carry all three lanes along the arena without burying the edge
// stripe under the sidewalk. The median continues on its old line.
export function arenaRoad({ id, pts }, kerbs, asphalt, mass) {
  const profile = id === hotelAvenue ? hotelEdge.slice().reverse() : arenaEdge;
  const outer = [], inner = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const { point, length } = edgeFrame(a, b);
    // Insert section changes in travel order on each side of the median.
    const stations = i === 1 ? [a[0]] : [];
    const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
    for (const [x] of profile) if (x > lo + 0.01 && x < hi - 0.01) stations.push(x);
    for (const x of [...stations, b[0]]) {
      const t = (x - a[0]) / (b[0] - a[0]);
      const [outside, inside] = brambletonSection(id, x);
      outer.push(point(t * length, -outside));
      if (x === a[0] || x === b[0]) inner.push(point(t * length, inside));
    }
  }
  asphalt.shape([...outer, ...inner.reverse()]);
  kerbs.ribbon(outer, 0.58, false);
  kerbs.ribbon(inner, 0.56, false);
  if (id === hotelAvenue) return;

  // The service lane opens immediately beside the junction. Round
  // the narrow splitter back into the drive, then flare the other
  // bank into St Paul's before the pedestrian crossing.
  const { point } = edgeFrame(pts.at(-1), pts.at(-2));
  // The two sides of the splitter and its elliptical end share
  // one set of sections, from the gutter to the inset concrete.
  const half = 0.7, axis = 6.125;
  const end = Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 12;
    return d => point(7.8 - (1.18 - d) * Math.sin(a), axis - (half - d) * Math.cos(a));
  });
  const island = [d => point(12.9, axis - half + d), ...end, d => point(12.9, axis + half - d)];
  const edge = island.map(p => p(0));
  asphalt.shape([point(5.28, 5.25), ...edge.slice(1, -1), point(5.28, 7.04)]);
  kerbs.shape(edge);
  sidewalkCurb(mass, island, 0.27);
  // End the raised centre before the through walk. Keep the curved
  // pour concentric with the kerbstones all the way around the nose.
  const inset = end.map(p => p(0.27)), innerHalf = half - 0.27;
  mass.block([...inset, point(12.14, axis + innerHalf), point(12.14, axis - innerHalf)],
    { top: 0.074, tone: FRONTAGE.cornice, roof: FRONTAGE.precast, edges: false });

  // Carry the pitched gutter around the outside turn. Ease down
  // to the tactile sill before the crossing on Saint Pauls.
  const turn = Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 24;
    return d => point(8.21 - (2.68 - d) * Math.sin(a), 13.38 - (2.68 - d) * Math.cos(a));
  });
  const bank = [d => point(11.25, 10.7 + d), d => point(10.26, 10.7 + d), ...turn];
  asphalt.shape([point(5.2, 10.18), point(11.25, 10.18), ...bank.map(p => p(0))]);
  kerbs.ribbon(bank.map(p => p(0)), 0.55, false);
  sidewalkCurb(mass, bank.slice(1, -6), 0.29);
  for (let i = 1; i < bank.length; i++) {
    const a = bank[i - 1], b = bank[i];
    const strip = d => [a(-d), b(-d), b(0), a(0)];
    mass.loft(strip(0.35), strip(0.32), 0, 0.018, FRONTAGE.roofs[0], { cap: true });
  }
}

// The four-lane portion of Monticello between the arena and Bute
// widens into both junctions. Blend the extra half lane
// on each side into the adjoining sections, including the paint.
export function arenaHalfWidth(road, z) {
  const end = Math.min(z - road.pts[0][1], road.pts.at(-1)[1] - z);
  const t = Math.min(1, Math.max(0, 1 - end / 17));
  return road.width / 2 + 1.675 * t * t * (3 - 2 * t);
}

// Along the north wall of Scope the two service drives share their
// mouths with the public walk. Measure inward from each crossing, with
// positive offsets towards the podium on both sides of the tree row.
const westDrive = 1018874673;
export const scopeDrives = new Set([westDrive, 1018874672]);

export function podiumDrive(road, { brick, walks, landings, borders }, kerbs, asphalt, mass) {
  const west = road.id === westDrive;
  const points = west ? road.pts.slice().reverse() : road.pts;
  const [x, z] = points.at(-2), [u, v] = points.at(-1);
  const length = Math.hypot(u - x, v - z), half = road.width / 2;
  const c = (u - x) / length, s = (v - z) / length, sign = Math.sign(c);
  const at = (t, d) => [x + c * t - sign * s * d, z + s * t + sign * c * d];
  // Ease away from the sidewalk before the raised kerbs begin. Leave
  // the approach and the entire concrete apron flush for pedestrians.
  // On the west side only 4.3 m separate the retaining wall and
  // the through walk. Narrow both banks beyond the crossing fan.
  const shift = west ? 0.75 : 0.82;
  const pinch = west ? 0.15 : 0;
  // Ease the blacktop into a round end inside the two loading
  // aprons. Keep the short flat between the returns square to
  // the direction of travel, with a full flag on either side.
  const end = length - 7.12, taperWidth = 0.12;
  const run = half - pinch - taperWidth, straight = run * 0.24;
  const corner = run - straight, nose = end - corner;
  // Ease the loading lane away from the through walk and flare the
  // podium side into the junction. Keep both ends flush at the walks.
  const start = west ? 4 : 6;
  // Ease both gutters towards the unloading apron, leaving a
  // continuous brick margin along the wall and the through walk.
  const stations = [0, 0.25, 0.5, 0.75, ...Array.from({ length: 10 }, (_, i) => i + 1),
    ...Array.from({ length: 4 }, (_, i) => 11.5 + i * 1.5),
    ...Array.from({ length: 6 }, (_, i) => 16 + (nose - 32) * (i + 1) / 6),
    ...Array.from({ length: 3 }, (_, i) => nose - 14.5 + i * 1.5),
    ...Array.from({ length: 9 }, (_, i) => nose - 10 + 1.25 * i), end];
  // Neither drive is quite parallel to the north podium wall.
  // Project its surveyed ends into each drive frame, leaving room
  // for the dropped sill, brick header and base of the wall.
  const wall = ([a, b]) => [c * (a - x) + s * (b - z), sign * (c * (b - z) - s * (a - x))];
  const [t0, d0] = wall(PLAZA.ring[10]), [t1, d1] = wall(PLAZA.ring[11]);
  const wallAt = t => d0 + (t - t0) * (d1 - d0) / (t1 - t0);
  const widening = 0.4;
  const layBy = (t, delay = 0) => {
    const b = Math.max(0, Math.min(1, (Math.min(t, nose - t) - 10 - delay) / (6 - delay)));
    return b * b * (3 - 2 * b);
  };
  // Open the kerb before narrowing the asphalt. Let the flush
  // shoulder grow into the loading flags one section later,
  // leaving the approach clear for the turn.
  const shelfWidth = t => widening * layBy(t, 1.5);
  const offset = (t, side, lip = 0) => {
    const f = Math.min(t / 10, 1);
    const spread = Math.max(0, 1 - t / start);
    const flare = side > 0 ? 1.56 * spread * spread * (3 - 2 * spread) : 0;
    const u = Math.min(1, Math.max(0, 1 - (nose - t) / 10));
    const taper = taperWidth * u * u * (3 - 2 * u);
    // Meet the diagonal sill at the outside walk. Sweep the gutter
    // along the brick margin until the full kerb fits behind it.
    if (side < 0 && t < 10) {
      const q = Math.max(0, (t - start) / (10 - start));
      const mouth = west ? -0.89 : -1.63;
      const tangent = shift - half + pinch;
      const outer = tangent + (mouth + half - shift - pinch) * (1 - q) ** 2;
      return t < start ? -half - lip + (mouth + half) * t / start : outer - lip;
    }
    const line = (shift - side * pinch) * f * f * (3 - 2 * f) + side * (half - taper) + flare;
    // Open the podium bank out to the wall before the flush loading
    // strip starts. Keep the opposite gutter clear of the public walk.
    const delta = side > 0 ? wallAt(t) - 0.82 - line : west ? 0 : -0.21;
    return line + delta * layBy(t) + side * lip;
  };
  const edge = (t, side, lip) => at(t, offset(t, side, lip));

  // Tie the approach to the actual width of the crossing. The old
  // square end left a step in the asphalt beside the podium. Blend
  // from the street tangent to the dropped sill on both banks.
  const approach = edgeFrame(points[0], points[1]);
  const throat = side => {
    const start = approach.point(approach.length - 4, -sign * side * half);
    const finish = edge(0, side);
    const reach = Math.hypot(finish[0] - start[0], finish[1] - start[1]) / 3;
    const a = approach.point(approach.length - 4 + reach, -sign * side * half);
    const b = at(-reach, offset(0, side));
    const curve = Array.from({ length: 11 }, (_, i) => {
      const u = i / 10, v = 1 - u;
      return start.map((p, k) => v ** 3 * p + 3 * v * u * (v * a[k] + u * b[k]) + u ** 3 * finish[k]);
    });
    kerbs.ribbon(curve, 0.58, false);
    return [approach.point(0, -sign * side * half), ...curve];
  };
  asphalt.shape([...throat(-1), ...throat(1).reverse()]);

  // A flush concrete fan bridges each diagonal walk and the drive.
  // Skew the sill towards the street on the podium side so the
  // outside corner of the walk clears the asphalt. Both files of
  // flags follow the same section as the dropped granite edges.
  // The through walk bends in successive chords. Fit the outside
  // corners of the slabs to its brick border in drive coordinates.
  const walkEdge = west
    ? [[0.82, 0.88], [2.12, 0.01], [3.7, -0.68]]
    : [[0.89, 0.81], [2.42, -0.42], [4.3, -1.31], [5.7, -1.52]];
  // Continue the concrete under the clipped corner between the
  // first flag and the return, leaving the brick edging on top.
  // Overlap the bend all the way to the centreline. Stopping at
  // the tangent leaves a triangle of asphalt inside the crossing.
  const approachWalk = west ? at(-1.77, 2.21) : at(-1.82, 2.65);
  walks.shape([approachWalk, at(0, 0), at(...walkEdge[0]), edge(0, 1)]);
  const mouth = (t, d) => {
    const across = 0.5 - sign * d / road.width;
    const u = Math.min(1, t / (start - 0.3)) * (walkEdge.length - 1);
    const i = Math.min(Math.floor(u), walkEdge.length - 2);
    const [a, b] = walkEdge[i], [c, e] = walkEdge[i + 1];
    const outside = a + (c - a) * (u - i) + Math.max(0, t - start + 0.3);
    const lip = Math.max(0, (t - start + 0.3) / 0.3);
    const lo = b + (e - b) * (u - i) + lip * (offset(start, -1) - e);
    const inside = t * 0.75;
    return at(outside + across * (inside - outside), lo + across * (offset(inside, 1) - lo));
  };
  landings.push({ at: mouth, length: start, width: road.width });
  // Join the dropped edge of the crossing to the lower stair sill
  // with a fan of flags. Fit the ends to their different skews,
  // turning inside the planters and keeping the signals on the brick.
  const sections = west ? [
    [[-90.36, -91.35], [-87.78, -92.69]],
    [[-90.42, -89.68], [-88.16, -90.29]], [[-90.39, -87.97], [-88.57, -88.4]],
    [[-90.36, -86.39], [-88.98, -86.5]],
  ] : [
    [[60.82, -128.18], [63.84, -128.98]],
    [[62.49, -126.26], [64.81, -127.87]], [[64.05, -124.84], [66.03, -126.69]],
    [[65.55, -123.52], [67.52, -125.04]], [[66.75, -122.79], [69.15, -123.32]],
  ];
  // Share each break in the curved sill with a joint in the first row.
  const files = walkEdge.length - 1, width = west ? 2.8 : 3.6;
  const row = (i, d) => {
    if (!i) {
      const fraction = 0.5 + sign * d / width;
      return mouth(fraction * (start - 0.3), -sign * half);
    }
    const [a, b] = sections[i - 1];
    return a.map((n, k) => n + (0.5 + d / width) * (b[k] - n));
  };
  const count = sections.length;
  landings.push({ length: 1.7 * count + 0.3, width, files, at(t, d) {
    const i = Math.min(count - 1, Math.floor(t / 1.7));
    const u = (t - 1.7 * i) / (i === count - 1 ? 2 : 1.7);
    const a = row(i, d), b = row(i + 1, d);
    return a.map((n, k) => n + u * (b[k] - n));
  } });
  // The concrete channel runs from the sill to the landing.
  const gutter = 0.24;
  // Match the widening of the podium bank. A deeper concrete pour
  // here used to narrow the blacktop precisely at the loading bay.
  const channelWidth = (t, side) => gutter * Math.min(1, t / start) + (side > 0 ? shelfWidth(t) : 0);
  const bank = side => stations.filter(t => t < nose).map(t =>
    edge(t, side, -channelWidth(t, side)));
  // Sweep the drain along both returns into the sill.
  const quadrant = side => Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return d => at(nose + (corner + d) * Math.sin(a), shift + side * (straight + (corner + d) * Math.cos(a)));
  });
  const channel = [...quadrant(-1), ...quadrant(1).reverse()];
  const joint = inset => channel.map(point => point(-inset));
  asphalt.shape([...bank(-1), ...joint(gutter), ...bank(1).reverse()]);
  // Carry the brick backing up to the wall behind both flares.
  const cornerAt = Math.min(t0, t1);
  const margin = [at(2, -1.55), at(length + 2, -1.55), at(length + 2, wallAt(length + 2)),
    at(cornerAt, wallAt(cornerAt)), at(2, 3.8)];
  brick.shape(west ? margin : margin.reverse());
  const curbStart = side => side > 0 ? start : west ? 6 : 8;
  for (const side of [-1, 1]) {
    // Stop the flat crossing pour where the raised kerb starts.
    // Beyond it the jointed banks follow the flares and returns.
    kerbs.ribbon(stations.filter(t => t <= curbStart(side)).map(t => edge(t, side)), 0.58, false);
  }
  if (west) {
    // Follow the splayed cheek below the Monticello steps. The grey
    // landing extends to the outer walk across a field of red brick.
    brick.shape([[-95.18, -94.8], [-88.3, -99.1], [-75.09, -96.46], [-74.52, -85.02],
      [-83.77, -85.4], [-83.7, -82.38], [-94.98, -84.3]]);
    const outer = [[-88.16, -90.29], [-81.64, -89.68], [-75.12, -88.92]];
    const inner = [[-88.98, -86.5], [-82, -86.53], [-75, -85.77]];
    walks.shape([[-92.72, -93.68], [-88.79, -93.9], ...outer, ...inner.slice().reverse(), [-92.79, -88.35]]);
    walks.shape([[-90.62, -87.41], [-87.37, -87.79], [-83.76, -86.62],
      [-83.78, -79.62], [-88.83, -79.93], [-91.72, -79.66]]);
    // Bend at the fourth slab joint to clear the projecting wall.
    // Leave the final cross band square to the foot of the stair.
    landings.push({ length: 14, width: 3.5, at(t, d) {
      const bend = (14 - 0.3) / 2;
      const along = ([a, b, c], i) => t < bend ? a[i] + (b[i] - a[i]) * t / bend
        : b[i] + (c[i] - b[i]) * (t - bend) / (14 - bend);
      const v = 0.5 - d / 3.5;
      return [0, 1].map(i => (1 - v) * along(outer, i) + v * along(inner, i));
    } });
  }

  // Hold the crown of the apron at the pre-existing end of the
  // loading bay as the corners open out to the public walk.
  const capWidth = half - pinch + (west ? 0.06 : 0.29);
  const radius = capWidth * 0.68, sill = capWidth - radius;
  const crown = length - 1.42 + 0.56 * capWidth;
  const span = crown - radius - end;
  const flare = t => {
    const u = Math.min(1, Math.max(0, t / span));
    return run + (capWidth - run) * u * u * (3 - 2 * u);
  };
  const shoulder = side => Array.from({ length: 13 }, (_, i) => {
    const t = span * i / 12;
    return lip => at(end + t, shift + side * (flare(t) + lip));
  });
  const tip = Array.from({ length: 17 }, (_, i) => d => {
    const j = Math.min(i, 16 - i), side = i < 8 ? 1 : -1;
    const a = Math.min(j, 6) * Math.PI / 12, r = radius + d;
    const width = j > 6 ? (8 - j) * sill / 2 : sill + r * Math.cos(a);
    return at(end + span + r * Math.sin(a), shift + side * width);
  });
  const apron = inset => {
    const bend = tip.map(p => p(-inset));
    const side = dir => shoulder(dir).map(p => p(-inset));
    // The paved field meets the outside of the gutter. Bring the
    // shoulders in only after clearing the full width of the nose.
    return [...joint(0), ...side(1), ...bend, ...side(-1).reverse()];
  };
  kerbs.shape(apron(0));
  walks.shape(apron(0.24));
  // Carry the gutter all the way around the asphalt. The apron
  // meets its outer edge flush at the foot of each stair landing.
  kerbs.ribbon(joint(gutter / 2), gutter + 0.04, false);
  // Keep the channel a constant width and fill the tapered gap
  // between it and the podium kerb with flush concrete.
  const drain = side => stations.filter(t => t >= start && t < nose)
    .map(t => d => edge(t, side, d + gutter - channelWidth(t, side)));
  const rim = [...drain(-1), ...channel, ...drain(1).reverse()];
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i];
    const section = inset => {
      const ring = [a(-inset), b(-inset), b(inset - gutter), a(inset - gutter)];
      return west ? ring : ring.reverse();
    };
    const bed = section(0);
    kerbs.shape(bed);
    mass.loft(bed, section(0.019), 0, 0.014, FRONTAGE.cornice, { cap: true });
  }
  for (const side of [-1, 1]) {
    const bankStations = stations.filter(t => t >= curbStart(side));
    const line = bankStations.map(t => d => edge(t, side, d));
    line.push(...shoulder(side).slice(1));
    const turn = side > 0 ? tip.slice(0, 9) : tip.slice(8).reverse();
    if (side > 0) {
      // Drop the podium bank between the two tapers. A flush sill
      // fills the break without extending a kerb across the opening.
      const low = bankStations.findIndex(t => layBy(t) === 1);
      const high = bankStations.findLastIndex(t => layBy(t) === 1);
      sidewalkCurb(mass, line.slice(0, low + 1), 0.32);
      sidewalkCurb(mass, line.slice(high), 0.32);
      const first = bankStations[low], width = 0.32 + widening;
      // Include the two zero-width cuts so the concrete closes
      // against the drain at both ends without square gaps.
      const shelf = bankStations.filter(t => t >= 10 && t <= nose - 10);
      walks.shape([...shelf.map(t => edge(t, side, -shelfWidth(t))),
        ...shelf.reverse().map(t => edge(t, side, 0.32))]);
      landings.push({ length: bankStations[high] - first, width, files: 1,
        at: (t, d) => edge(first + t, side, 0.32 - width / 2 - sign * d) });
    } else sidewalkCurb(mass, line, 0.32);
    // Only the flush gutter and border turn the corner. Leave the
    // end of the landing open across the full pedestrian desire line.
    line.push(...turn.slice(1));
    kerbs.ribbon(line.map(p => p(0.16)), 0.52, false);
    borders.push({ stations: line, width: 0.32 });
  }
  // Keep the last joint straight, then fan the granite header out to
  // the same stations as the curved border. At the asphalt end cut
  // the first course to the chords of the poured gutter.
  const header = span - 0.3;
  landings.push({ length: span, width: 2 * (run - gutter), files: 8, at(t, d) {
    const across = -sign * d / (run - gutter);
    if (t > header) {
      const index = 8 * (1 - across), i = Math.min(15, Math.floor(index));
      const a = tip[i](-gutter), b = tip[i + 1](-gutter);
      const joint = at(end + header, shift + across * (flare(header) - gutter));
      return joint.map((v, k) => v + (a[k] + (b[k] - a[k]) * (index - i) - v) * (t - header) / 0.3);
    }
    const inset = Math.abs(d) - straight;
    let cut = 0;
    if (inset > 0) {
      const step = Math.PI / 16;
      const mid = (Math.floor(Math.acos(inset / corner) / step) + 0.5) * step;
      cut = corner - (corner * Math.cos(step / 2) - inset * Math.cos(mid)) / Math.sin(mid);
    }
    return at(end + t - cut * (1 - t / header), shift + across * (flare(t) - gutter));
  } });
  if (!west) {
    // Extend the brick into the wide landing below the northeast
    // stairs. The mapped walk and the drive both cross it flush.
    brick.shape([at(14, 1.7), at(14, 4.55), at(12.82, 13.26), at(5.89, 12.47),
      at(5.49, 15.72), at(-6.25, 14.28), at(-8.86, 3.6), at(-8.86, 1.7)]);
    // The scored turn and matching stair sill are laid by exhibitionWalk.
  }
}

const bend = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
  const t = i / 8, u = 1 - t;
  return a.map((v, j) => v * u * u + 2 * b[j] * t * u + c[j] * t * t);
});

// Fan the corner flags out from the existing post footing. The two
// straight cuts follow the inside edges of the crossing ramps. The
// remaining joints pick up the stones on the curved back of the curb.
function shelterPaving(mass, shadows, street, x, z, bend) {
  const arc = bend.map(at => at(0.27));
  const rim = [];
  const span = (a, b, count) => {
    const { point, length } = edgeFrame(a, b);
    for (let j = 0; j < count; j++) rim.push(point(j * length / count));
  };
  const heel = [-115.792, -120.762], sill = [-115.53, -118.29], corner = [-115.4, -120.05];
  span(heel, arc[0], 6);
  rim.push(...arc.slice(0, -1));
  span(arc.at(-1), sill, 2);
  span(sill, corner, 4);
  span(corner, heel, 2);
  const { roofs, precast, masonry } = FRONTAGE;
  mass.block(rim, { top: 0.009, tone: roofs[1], roof: roofs[1], edges: false });
  // Close the tapered gap between the two brick borders with three
  // flags, and return the last radial stone to the dropped curb tip.
  const tip = [-117.75, -120.23];
  const close = (ring, tone) => {
    const centre = ring.reduce(([u, v], [a, b]) => [u + a / ring.length, v + b / ring.length], [0, 0]);
    const inset = ring.map(p => edgeFrame(p, centre).point(0.014));
    mass.loft(ring, inset, 0.009, 0.016, tone, { cap: true });
  };
  const cut = (p, t) => tip.map((a, i) => a + (p[i] - a) * t);
  close([tip, cut(heel, 0.44), cut(corner, 0.44)], roofs[3]);
  for (const t of [0.44, 0.72]) {
    close([cut(heel, t), cut(heel, t + 0.28), cut(corner, t + 0.28), cut(corner, t)], precast);
  }
  close([arc.at(-1), bend.at(-1)(0), sill], roofs[3]);
  const ray = p => edgeFrame([x, z], p);
  for (let i = 0; i < rim.length; i++) {
    const a = ray(rim[i]), b = ray(rim[(i + 1) % rim.length]);
    const flag = (inside, outside, tone) => {
      const cut = inset => {
        const l = a.point(inside + inset), r = b.point(inside + inset);
        const u = a.point((outside ?? a.length) - inset), v = b.point((outside ?? b.length) - inset);
        return [edgeFrame(l, r).point(inset), edgeFrame(u, v).point(inset),
          edgeFrame(v, u).point(inset), edgeFrame(r, l).point(inset)];
      };
      mass.loft(cut(0.002), cut(0.009), 0.009, 0.016, tone, { cap: true });
    };
    flag(0.31, 0.54, i % 3 ? roofs[1] : roofs[3]);
    flag(0.54, null, i % 3 ? precast : masonry[4]);
  }
  const ring = r => rim.map(p => ray(p).point(r));
  shadows.patch(0, street, 0, 0, [[ring(0.518), 0], [ring(0.54), 0.35], [ring(0.579), 0]], 0.017);
}

// The circular bus shelter sits on the small island between the two
// crossings. Keep the concrete stem on the corner apron and the whole
// disk above head height. The dark glass cube stays unlettered.
function terminalShelter(mass, walks, asphalt, { colliders, street, shadows }) {
  const x = -114.48, z = -120.07;
  // Round the small concrete nose between the two ramp sills.
  // Terminate the raised pieces before both crossing widths.
  const bend = Array.from({ length: 10 }, (_, i) => {
    const a = i * 1.27 / 9;
    return d => [-115.11 + (2.49 - d) * Math.cos(a), -121.31 + (2.49 - d) * Math.sin(a)];
  });
  const arc = bend.map(at => at(0));
  walks.shape([[-115.54, -121.31], ...arc, [-115.54, -118.69]]);
  asphalt.shape([[-112.4, -118.38], [-112.4, -121.31], ...arc, [-114.38, -118.38]]);
  sidewalkCurb(mass, bend, 0.27);
  shelterPaving(mass, shadows, street, x, z, bend);
  const { slate, silver, lintel, cornice, recess, tires } = FRONTAGE;
  const circle = (radius, cx = x, cz = z, count = 40) => Array.from({ length: count }, (_, i) => {
    const a = i * 2 * Math.PI / count;
    return [cx + radius * Math.cos(a), cz + radius * Math.sin(a)];
  });
  const section = (low, high, bottom, top, tone) => {
    mass.loft(circle(bottom), circle(top), low, high, tone, { cap: true, soffit: true });
  };
  // The slender stem meets a shallow round collar under a flat disk.
  // Keep the rolled edge and the six lamp cups inside its old radius.
  section(0, 0.048, 0.325, 0.31, cornice);
  section(0.048, 3.345, 0.204, 0.24, lintel);
  section(3.345, 3.365, 0.59, 0.626, lintel);
  section(3.365, 3.46, 0.626, 0.626, lintel);
  section(3.46, 3.48, 0.626, 0.64, cornice);
  const lamps = circle(1.39, x, z, 6);
  const apertures = lamps.map(([u, v]) => circle(0.108, u, v, 16).reverse());
  mass.block(circle(2.155), { base: 3.48, top: 3.566, tone: lintel, holes: apertures, soffit: true, edges: false });
  for (const [u, v] of lamps) {
    const rim = r => circle(r, u, v, 16);
    mass.block(rim(0.146), { base: 3.463, top: 3.48, tone: silver, holes: [rim(0.108).reverse()], soffit: true, edges: false });
    mass.loft(rim(0.108).reverse(), rim(0.084).reverse(), 3.463, 3.508, recess);
    mass.loft(rim(0.071), rim(0.086), 3.49, 3.512, lintel, { soffit: true });
    mass.block(rim(0.106), { base: 3.512, top: 3.53, tone: tires, soffit: true, edges: false });
  }
  section(3.566, 3.582, 2.155, 2.17, slate);
  section(3.582, 3.661, 2.17, 2.17, silver);
  section(3.661, 3.692, 2.17, 2.106, lintel);
  section(3.692, 3.747, 2.106, 0.51, cornice);
  section(3.747, 4.17, 0.338, 0.338, recess);
  // Set the blank charcoal faces behind a thin metal reveal. The
  // corner angles and pale perimeter are visible from either crossing.
  const cube = circle(1.354, x, z, 4);
  mass.block(cube, { base: 4.17, top: 6.18, tone: tires, roof: slate, soffit: true, edges: false });
  for (let i = 0; i < cube.length; i++) {
    const { length: w, band, panel } = face(mass, cube[i], cube[(i + 1) % 4]);
    panel(0.055, w - 0.055, 4.225, 6.125, tires, 0.008, slate);
    for (const t of [0, w - 0.046]) band(t, t + 0.046, 4.17, 6.18, 0.037, recess);
    for (const t of [0.073, w - 0.092]) band(t, t + 0.019, 4.251, 6.099, 0.027, silver);
    for (const y of [4.232, 6.099]) band(0.073, w - 0.073, y, y + 0.019, 0.027, silver);
  }
  shadows.disc(x, street, z, 0.34, 0.55, 0.74);
  colliders.push({ name: 'post', minX: x - 0.33, maxX: x + 0.33, minZ: z - 0.33, maxZ: z + 0.33 });
}

// The boarding lane opens out along the platform, then narrows again
// at Monticello. Use the same mitres for the gutter, stones and brick
// edging, dropping the last stone before the through sidewalk.
function driveCurb(mass, borders, line, side) {
  banks(mass, borders, line, 0, [side]);
  driveGutter(mass, borders.at(-1).stations, side);
}

function driveGutter(mass, stations, side) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    if (side > 0) gutter(mass, b, a, true);
    else gutter(mass, a, b, true);
  }
}

function boardingDrive({ walks, brick, borders, downtown, landings, crossingBed }, mass, drive, lane, outer, platform, path) {
  const [, , turn, east, road] = drive.pts;
  const exit = edgeFrame(turn, east), mouth = edgeFrame(east, road);
  const p = lane.point, lip = drive.width / 2;
  const walk = plan.paths.find(p => p.id === 1304315909);
  const cross = edgeFrame(walk.pts[6], east);
  const half = walk.width / 2;
  const landing = (t, d) => cross.point(cross.length + t, d);
  const north = [...outer, ...bend(outer.at(-1), p(lane.length, lip), exit.point(4, lip)).slice(1),
    landing(lip, half)];
  const south = [...bend(platform.at(-1), p(77.5, -2.36), exit.point(0, -lip)), landing(-lip, half)];
  driveCurb(mass, borders, north, 1);
  driveCurb(mass, borders, [...platform.slice(-3, -1), ...south], -1);

  // Trim the apron to both banks, including the old triangular strip
  // of asphalt that ran into the base of the curved end wall.
  crossingBed.shape([...north.slice(outer.length - 1), ...south.slice().reverse(), p(76.42, 0)]);
  walks.shape([...south, landing(-cross.length, half), [-117.1, -147.8],
    [-132.36, -145.67], p(75.48, -7.45)]);
  const route = [path.at(-1), [-133.44, -147.74], [-133.56, -149.04], [-132.88, -150.69],
    [-131.22, -151.39], exit.point(0, -4.38), landing(-4.32, half)];
  panels(downtown, route, 2.08);
  // Keep the walk continuous and score the drive crossing square
  // to the mapped sidewalk. Neither gutter passes across this strip.
  const paving = (a, b) => {
    walks.shape([landing(a, half), landing(b, half), landing(b, -half), landing(a, -half)]);
    landings.push({ length: b - a, width: walk.width, at: (t, d) => landing(t + a, d) });
  };
  paving(-cross.length, -lip);
  paving(-lip, 0);

  // The north half is already paved from the next sidewalk segment.
  // Fit both flares between the clear walk and the avenue traffic line.
  const monticello = plan.roads.find(r => r.id === 1379276007);
  const width = mouth.length - monticello.width / 2;
  const flares = [-1, 1].map(sign => {
    const flare = bend(landing(sign * lip, -half), mouth.point(width, sign * lip),
      mouth.point(width, sign * (lip + 2.08)));
    driveCurb(mass, borders, flare, sign);
    return flare;
  });
  crossingBed.shape([...flares[0], ...flares[1].slice().reverse()]);
  const edge = [flares[0].at(-1), [-112.66, -127.55]];
  driveCurb(mass, borders, edge, -1);
  brick.shape([...edge, [-112.91, -121], [-119, -120], [-119, -153]]);
}

// At the terminal the short drive from Brambleton turns back towards
// Granby. Round the centreline and both gutters together. Stop the raised
// edges short of the sidewalk nodes at either end of the turn.
export const stationDrive = 757256180;

export function terminalCourt(roads, avenues, kerbs, asphalt, mass) {
  const { walks, brick, yellow, downtown, borders, landings, brambleton } = avenues;
  const { pts, width } = roads.find(r => r.id === stationDrive);
  const [mouth, walk, corner, west, end] = pts;
  const inward = edgeFrame(walk, corner);
  const outward = edgeFrame(corner, west);
  // Sample the quadratic once. Its derivative gives the normal for
  // both edges, keeping the drive a constant width around the turn.
  const a = inward.point(inward.length - 7), b = outward.point(7);
  const cornerSections = terminalBend(a, corner, b, 12);
  const sections = gap => [d => inward.point(gap, d), ...cornerSections,
    d => outward.point(outward.length - gap, d)];
  const edge = d => sections(0).map(at => at(d));
  const half = width / 2;
  asphalt.ribbon([west, end], width, false);
  asphalt.disc(...west, half);
  asphalt.shape([...edge(half), ...edge(-half).reverse()]);
  // Offset both faces of the granite from the drive section. Carry the
  // brick soldier course around the bend and drop the ends at the walk.
  for (const sign of [-1, 1]) {
    const stations = sections(2.3).map(at => d => at(sign * (half + d)));
    kerbs.ribbon(stations.map(at => at(0.16)), 0.66, false);
    sidewalkCurb(mass, stations, 0.32);
    driveGutter(mass, stations, sign);
    borders.push({ stations, width: 0.32 });
  }

  // Round both ends of the break in the avenue gutter. The control
  // points lie on the extended drive edges. Use the front half of the
  // curves for raised kerbs and carry the walk level across the rest.
  const avenue = roads.find(r => r.id === 1070277178);
  const frontage = edgeFrame(avenue.pts[1], avenue.pts[2]);
  const street = frontage.point, edgeWidth = avenue.width / 2;
  const approach = edgeFrame(mouth, walk);
  const flares = [];
  const flareWidth = 6.05, flush = 7;
  for (const sign of [-1, 1]) {
    const start = street(frontage.length + sign * flareWidth, -avenue.width / 2);
    const control = approach.point(avenue.width / 2, sign * half);
    const end = inward.point(0, sign * half);
    const flare = terminalBend(start, control, end, 10);
    const stations = flare.slice(0, flush + 1).map(at => d => at(sign * d));
    kerbs.ribbon(stations.map(at => at(0.16)), 0.68, false);
    sidewalkCurb(mass, stations, 0.32, sign > 0);
    driveGutter(mass, stations, sign);
    borders.push({ stations, width: 0.32 });
    flares.push(flare.map(at => at(0)));
  }
  asphalt.shape([...flares[0], ...flares[1].slice().reverse()]);
  const at = inward.point;
  // Flare the concrete throat into the avenue. Keep the brick on the
  // building side of the bend, clear of the gutter and the through walk.
  walks.shape([...flares[0].slice(3), at(3.8, -half), at(3.8, half), ...flares[1].slice(3).reverse()]);
  brick.shape([at(0, -half), at(0, -10), at(29, -11), at(29, -half),
    ...cornerSections.map(section => section(-half)).reverse()]);
  // Bend the pedestrian route into the covered boarding strip. The
  // change of pitch follows the angled end wall, clear of the doors.
  const drive = roads.find(r => r.id === 757256181);
  const [, start, turn] = drive.pts;
  const lane = edgeFrame(start, turn), p = lane.point;
  const path = [at(1.2, -7.15), at(29.1, -7.8), p(25.72, -8.88), p(75.48, -7.45)];
  const pave = (a, b, width) => {
    const { point: at, length } = edgeFrame(a, b);
    const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
    downtown.push({ at, length, half: width / 2, turn, promenade: true });
  };
  for (let i = 1; i < path.length; i++) pave(path[i - 1], path[i], 2.4);
  // Square the flags to each door. The opposite edge meets the
  // angled through walk exactly, then the sides splay into the jambs.
  const { ring } = building(407402449);
  const service = serviceFront(ring);
  const walkEdge = edgeFrame(path[0], path[1]);
  const [x, z] = walkEdge.point(0, -1.2), [u, v] = walkEdge.point(1, -1.2);
  const [nx, nz] = service.point(0, 1);
  const cos = (v - z) * (nx - service.west[0]) - (u - x) * (nz - service.west[1]);
  const distance = t => {
    const [a, b] = service.point(t);
    return ((u - x) * (b - z) - (v - z) * (a - x)) / cos;
  };
  for (const { centre } of service.doors) {
    const length = distance(centre) + service.depth;
    landings.push({ length, width: service.width, at(t, d) {
      const s = 1 - t / length;
      const along = centre + d * (1 + 0.2 * s);
      return service.point(along, (distance(along) + service.depth) * s - service.depth);
    } });
  }

  // A broad paved boarding apron tapers into the through drive. The
  // eastern end meets Monticello at a much shallower angle than the bays.
  const lip = drive.width / 2;
  // The platform meets the two end walls with rounded returns. Keep
  // the stone lip on the straight boarding edge and the ends flush.
  const turnIn = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * i / 16;
    return p(27.12 - 2.26 * Math.cos(a), -8.63 + 2.26 * Math.sin(a));
  });
  // At the east end the walk continues around the corner, so fan
  // the curb out towards the drive instead of turning across the flags.
  const platform = [...turnIn, ...bend(p(74.86, -5.23), p(76.12, -5.19), p(76.42, -4.67))];
  const apron = [p(24.86, -11.73), ...platform, p(77.12, -9.97)];
  walks.shape(apron);
  const bank = platform.slice(2, -2);
  kerbs.ribbon(bank, 0.68, false);
  const stations = bank.map(([x, z], i) => {
    const [a, b] = bank[Math.max(i - 1, 0)], [c, e] = bank[Math.min(i + 1, bank.length - 1)];
    const length = Math.hypot(c - a, e - b);
    return d => [x + d * (b - e) / length, z + d * (c - a) / length];
  });
  sidewalkCurb(mass, stations, 0.32);
  borders.push({ stations, width: 0.32 });
  // A concrete turning apron fills the gap between the two Granby
  // drives. Sweep the west end into the boarding line, keeping the
  // diagonal path into the doors flush beyond the end of the kerb.
  const sweep = terminalBend(p(12, -12.76), p(19, -12.76), p(24.86, -8.63), 12);
  const returnEdge = [d => p(2.1, -12.76 - d), ...sweep.map(at => d => at(-d))];
  const returnStone = returnEdge.slice(0, 8);
  sidewalkCurb(mass, returnStone, 0.32);
  borders.push({ stations: returnStone, width: 0.32 });
  const apronEdge = returnEdge.slice(0, -1).map(at => at(0));
  kerbs.shape([p(2.1, -lip), ...apronEdge, ...platform, p(76.42, -lip)]);
  // Pick up the expansion joints of the long concrete pour. End
  // each joint at the gutter or the asphalt, clear of the bay stripes.
  const joint = (a, b, top = 0.019) => {
    const { length, rect } = face(mass, a, b);
    mass.block(rect(0, length, 0.024, -0.024), { top, tone: FRONTAGE.slate,
      roof: FRONTAGE.slate, edges: false });
  };
  joint(flares[0][3], flares[1][3]);
  joint(flares[0][3].map((v, i) => (v + flares[1][3][i]) / 2), at(-1.36));
  joint(at(1.36), at(3.8));
  joint(at(3.8, -half), at(3.8, half));
  const station = ([x, z]) => ((x - start[0]) * (turn[0] - start[0]) +
    (z - start[1]) * (turn[1] - start[1])) / lane.length;
  for (const a of [p(5.2, -12.7), p(10.4, -12.7), sweep[3](0.06), sweep[8](0.06)]) {
    joint(a, p(station(a), -lip));
  }
  joint(p(2.1, -7.26), p(21.2, -7.26));
  for (let i = 0; i < 7; i++) {
    const t = 30.12 + 7.1 * i;
    joint(p(t, -5.82 + 0.17 * i), p(t, -lip));
  }
  // Follow the boarding curb around both returns with a safety stripe.
  // Stop before the lowered ends where the walk joins the drive.
  const stripe = stations.slice(1, -1);
  yellow.shape([...stripe.map(at => at(-0.02)), ...stripe.map(at => at(-0.24)).reverse()]);
  for (let i = 0; i < 7; i++) {
    const t = 28.6 + i * 7.47;
    yellow.ribbon([p(t, -6.06 + i * 0.18), p(t - 2.85, -1.2)], 0.12, false);
  }
  const outerTurn = [...bend(p(66, 6.11), p(70, 6.14), p(74, 4.65)),
    ...bend(p(77, 3.51), p(80, lip), p(82, lip))];
  const outer = [...bend(p(6, lip), p(9, lip), p(12, 4.1)),
    ...bend(p(13, 4.7), p(15, 5.85), p(19, 5.87)), ...outerTurn];
  asphalt.shape([...outer, p(82, 0), p(6, 0)]);
  // Continue the concrete hardstand around the outside of the bend.
  // The existing parking row ends at the Granby service aisle. Keep
  // the back of the pour flush with that aisle and the return drive.
  const left = 35.31, right = 82;
  const rim = round([p(right, 4.2), [...p(right, 16.4), 1.98], [...p(75, 18.6), 2.6], p(56.6, 18.6)]);
  driveCurb(mass, borders, rim, -1);
  // Separate the three concrete pours along the camber breaks. The
  // bottom one follows the whole arc, the top one meets the service
  // aisle at grade. Only the exposed east corner takes a raised curb.
  const pour = (outline, tone) => mass.block(outline.reverse(),
    { top: 0.024, tone, roof: tone, edges: false });
  pour([p(left, 5.95), ...outerTurn, p(right, 10.24), p(left, 10.24)], FRONTAGE.roofs[0]);
  pour([p(left, 10.24), p(right, 10.24), p(right, 14.42), p(left, 14.42)], FRONTAGE.roofs[3]);
  pour([p(left, 14.42), ...rim.slice(1), p(left, 18.6)], FRONTAGE.roofs[2]);
  for (let i = 1; i <= 6; i++) {
    const t = left + i * 4.64;
    joint(p(t, 6.32), p(t, 18.12), 0.028);
  }
  for (const i of [2, 6, 10, 14]) {
    const t = station(outerTurn[i]);
    joint(outerTurn[i], p(t, 18.12 - Math.max(0, t - 74.9) * 2.2 / 7), 0.028);
  }
  for (const d of [10.24, 14.42]) joint(p(left, d), p(right - 0.48, d), 0.028);
  boardingDrive(avenues, mass, drive, lane, outer, platform, path);
  walks.shape([[-114.32, -146.5], [-114.8, -136.7], [-118.8, -136.7], [-118.6, -146.5]]);
  // Run the full Brambleton landing under the curved marquee. Leave
  // the diagonal crossing and the driveway at the west end level.
  brick.shape([street(0, -edgeWidth - 0.16), street(63, -edgeWidth - 0.16), street(63, -11), street(0, -11)]);
  walks.shape([[-116.5, -126.4], [-116.6, -121.6], [-139.5, -113.9], [-146.1, -112.1],
    [-147.45, -116.48], [-124.84, -122.6], [-120.6, -126.4]]);
  // Ease the avenue shoulder out alongside the hall, then narrow it
  // ahead of the drive. The stone and brick follow the asphalt edge.
  const profile = [...flare(5.28, 12, 0, 0.56), ...flare(15, 21, 0.56, 0),
    [frontage.length - flareWidth, 0]];
  const lipLine = profile.map(([t, extra]) => d => street(t, -edgeWidth - extra - d));
  asphalt.shape([...lipLine.map(at => at(0)), street(profile.at(-1)[0], -edgeWidth + 0.4),
    street(profile[0][0], -edgeWidth + 0.4)]);
  kerbs.ribbon(lipLine.map(at => at(0.16)), 0.68, false);
  sidewalkCurb(mass, lipLine, 0.32, true, false);
  driveGutter(mass, lipLine, -1);
  terminalVerge(brambleton.runs, profile, street, edgeWidth);
  terminalLanding(ring, landings);
}

// The terminal already has a flared roadway curb. Between it and the
// two straight sidewalk runs, fit the paving to the actual back of the
// stones. Project both edges into the street frame to find the mitre.
function terminalVerge(runs, profile, street, edgeWidth) {
  const { pts } = plan.paths.find(p => p.id === 1304315909);
  const [x, z] = street(0), [u, v] = street(1);
  const project = ([a, b]) => [(a - x) * (u - x) + (b - z) * (v - z),
    (b - z) * (u - x) - (a - x) * (v - z) - edgeWidth];
  const sides = [3, 4].map(i => {
    const run = runs.find(r => {
      const [a, b] = r.at(0, 0);
      return Math.hypot(a - pts[i][0], b - pts[i][1]) < 0.001;
    });
    const d = run.side * run.half;
    const [a, b] = project(run.at(0, d)), [c, e] = project(run.at(run.length, d));
    const slope = (e - b) / (c - a);
    const verge = { at: (t, depth) => street(t, -edgeWidth - depth), panels: [], drains: [] };
    run.terminalVerge = verge;
    return { slope, edge: t => b + slope * (t - a), verge };
  });
  const [west, east] = sides;
  const split = (east.edge(0) - west.edge(0)) / (west.slope - east.slope);
  const yaw = Math.atan2(z - v, u - x);
  for (let i = 1; i < profile.length; i++) {
    const [a, h] = profile[i - 1], [b, k] = profile[i];
    const lip = t => h + (k - h) * (t - a) / (b - a);
    // Use the same cuts as sidewalkCurb. Split just the paving at the
    // bend in the walk, keeping the curb itself on its original pitch.
    const n = Math.max(1, Math.round(Math.hypot(b - a, k - h) / 1.55));
    const pitch = (b - a) / n;
    const cuts = Array.from({ length: n + 1 }, (_, j) => a + j * pitch);
    if (a < split && split < b) cuts.splice(cuts.findIndex(t => t > split), 0, split);
    for (let j = 1; j < cuts.length; j++) {
      const l = cuts[j - 1], r = cuts[j], t = (l + r) / 2;
      const { verge, edge } = t < split ? east : west;
      // Three castings occupy whole bays along the straight section.
      // Leave the narrowest part of the flare free of ironwork.
      const drain = i === profile.length - 1 && (n - j) % 9 === 3;
      if (drain) verge.drains.push([...verge.at(t, lip(t) + 0.32 + 0.22 + 0.324), yaw, pitch]);
      verge.panels.push({ l, r, lip, edge, drain });
    }
  }
}

// The path bends opposite the recessed Brambleton doors. Project its
// back edges into the wall frame and split the apron at their meeting
// point so neither file of flags overlaps the through walk.
function terminalLanding(ring, landings) {
  const { left, right, depth } = terminalEntry;
  const { point } = edgeFrame(ring[8], ring[0]);
  const { pts, width } = plan.paths.find(path => path.id === 1304315909);
  const [x, z] = point(0), [u, v] = point(1);
  const project = ([a, b]) => [(a - x) * (u - x) + (b - z) * (v - z),
    (a - x) * (v - z) - (b - z) * (u - x)];
  const edge = i => {
    const run = edgeFrame(pts[i], pts[i + 1]);
    const [a, b] = project(run.point(0, width / 2));
    const [c, d] = project(run.point(run.length, width / 2));
    const slope = (d - b) / (c - a);
    return { slope, at: t => b + slope * (t - a) };
  };
  const west = edge(3), east = edge(4);
  const split = (east.at(0) - west.at(0)) / (west.slope - east.slope);
  for (const [a, b, bank] of [[left, split, east], [split, right, west]]) {
    const span = b - a, mid = (a + b) / 2;
    const length = depth + bank.at(mid);
    landings.push({ length, width: span, files: 3, at(t, d) {
      const along = mid + d;
      return point(along, (1 - t / length) * (depth + bank.at(along)) - depth);
    } });
  }
}

export const hotelLoop = 407837850;

function round(points) {
  return points.flatMap(([x, z, radius], i) => {
    if (!radius) return [[x, z]];
    const towards = j => edgeFrame([x, z], points[(i + j + points.length) % points.length]).point(radius);
    const [a, b] = towards(-1), [c, d] = towards(1);
    return Array.from({ length: 7 }, (_, k) => {
      const t = k / 6, u = 1 - t;
      return [a * u * u + 2 * x * t * u + c * t * t, b * u * u + 2 * z * t * u + d * t * t];
    });
  });
}

// Brambleton faces the stepped end of the pool, with a narrow
// throat towards the parking row and two short ears near the hotel.
// Inlay the outline at paving level so every line across the court
// stays open. Leave a pale coping between the tile and granite.
function terracePlan() {
  const at = (x, z) => [-28 + 0.971 * x + 0.239 * z, -207 - 0.239 * x + 0.971 * z];
  const loop = points => round(points.map(([x, z, r]) => [...at(x, z), r]));
  // Fit the apron to the inside edge of each entrance landing and
  // carry it behind the stair flights, all the way to the back wall.
  const { ring } = building(407402442);
  const entrances = [[11, 0.66, 5.26, -1], [8, 0.34, 5.36, 1]].map(([i, fraction, depth, side]) => {
    const f = edgeFrame(ring[i], ring[i + 1]);
    const site = (u, v) => f.point(f.length * fraction + u, v);
    const edge = [site(side * 3.92, 0), site(side * 3.92, depth), at(side * 17, -21.4)];
    return { site, depth, edge };
  });
  const [west, east] = entrances;
  const apron = [...west.edge.slice().reverse(), ring[11], ring[9], ...east.edge];
  // The flagstone batch ends at the stair approaches. Use concrete
  // for the flared ends beyond it, shared with the garden walks.
  const court = round([west.edge[2], at(-9, -24.6), at(0, -22), at(9, -24.6), east.edge[2],
    [...at(17, 12), 1.4], [...at(0, 17.6), 2], [...at(-17, 12), 1.4]]);
  const half = [[9.2, -10.8], [9.2, -12.2], [11.8, -12.2, 0.45], [11.8, 4.8, 0.84],
    [3.35, 8.5, 0.8], [3.35, 11.6, 1.1]];
  const outline = loop([...half, ...half.map(([x, z, r]) => [-x, z, r]).reverse()]);
  // Mitre the coping as a single surround, including the
  // concave corners at the shoulders.
  const coping = outline.map(([x, z], i) => {
    const a = outline[(i + outline.length - 1) % outline.length], b = outline[(i + 1) % outline.length];
    const normal = (dx, dz) => [dz / Math.hypot(dx, dz), -dx / Math.hypot(dx, dz)];
    const [u, v] = normal(x - a[0], z - a[1]), [r, s] = normal(b[0] - x, b[1] - z);
    const d = 0.46 / (1 + u * r + v * s);
    return [x + d * (u + r), z + d * (v + s)];
  });
  return { at, court, outline, coping, entrances, apron };
}

const pool = terracePlan();

// Cut the pale stones along the same mitres as the mosaic, including
// the two reverse curves. The inset blue lip stays flush at the tile.
function terraceCoping(mass) {
  const { outline, coping } = pool;
  const { cornice, precast, lintel, roofs, patina } = FRONTAGE;
  const warm = new Color(lintel).lerp(new Color(precast), 0.42);
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const inner = edgeFrame(outline[i], outline[j]), outer = edgeFrame(coping[i], coping[j]);
    const span = (inner.length + outer.length) / 2;
    const count = Math.max(1, Math.round(span / 0.74));
    // Interpolate between the two chords so adjacent wedge ends
    // meet exactly even where the outer chord is the shorter one.
    const cut = (u, d) => {
      const [x, z] = inner.point(u * inner.length), [a, b] = outer.point(u * outer.length);
      return [x + d * (a - x), z + d * (b - z)];
    };
    const strip = (a, b, l, r) => [cut(a, l), cut(a, r), cut(b, r), cut(b, l)];
    const seat = strip(0, 1, -0.23, 1);
    mass.loft(seat, seat, 0, 0.006, roofs[1], { cap: true });
    for (let k = 0; k < count; k++) {
      const gap = 0.005 / span, a = k / count + gap, b = (k + 1) / count - gap;
      const lip = strip(a, b, -0.23, 0);
      mass.loft(lip, lip, 0.006, 0.009, patina, { cap: true });
      const stone = strip(a, b, 0, 1);
      mass.loft(stone, stone, 0.006, 0.016, cornice);
      mass.loft(stone, strip(a + gap, b - gap, 0.035, 0.98),
        0.016, 0.024, (i + k) % 4 ? lintel : warm, { cap: true });
    }
  }
}

// Short runs of clipped hedge between capped brick piers. Keep the
// centre gap and the two garden paths clear of both masonry and leaves.
function terraceHedges(mass, { shrubs, shadows, street }) {
  const { masonry, brick, bronze, cornice, lintel } = FRONTAGE;
  const along = u => 18.62 - u * 5.6 / 17;
  for (const side of [-1, 1]) {
    const a = pool.at(3.5 * side, along(3.5)), b = pool.at(15.5 * side, along(15.5));
    const { length, point, band, rect } = face(mass, a, b);
    const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
    const pitch = length / 3;
    band(0, length, 0, 0.034, 0.68, bronze, -0.68);
    // A narrow clay edging on the terrace side of the planting bed.
    const step = length / 56, middle = side * 0.735;
    for (let i = 0; i < 56; i++) {
      const l = i * step, r = l + step - 0.009;
      const edge = rect(l, r, middle + 0.095, middle - 0.095);
      mass.loft(edge, edge, 0, 0.052, brick[i % brick.length], { cap: true });
    }
    for (let i = 0; i <= 3; i++) {
      const t = i * pitch;
      const square = w => rect(t - w, t + w, w, -w);
      mass.loft(square(0.28), square(0.28), 0, 0.13, cornice, { cap: true });
      mass.loft(square(0.23), square(0.23), 0.13, 1.08, cornice);
      for (let j = 0; j < 10; j++) {
        const h = 0.13 + j * 0.095;
        mass.loft(square(0.24), square(0.24), h, h + 0.087, masonry[(i + j) % 3], { cap: true });
      }
      mass.loft(square(0.31), square(0.31), 1.08, 1.16, cornice, { soffit: true });
      mass.loft(square(0.31), square(0.25), 1.16, 1.21, lintel, { cap: true });
      shadows.disc(...point(t), street, 0.33, 0.68, 0.6);
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) {
        const t = i * pitch + 0.76 + j * (pitch - 1.52) / 3;
        const [x, z] = point(t);
        const bush = new IcosahedronGeometry(1, 2).rotateY(t);
        // Pull the crowns into rounded boxes without squaring off the ends.
        const p = bush.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getX(k), v = p.getY(k), w = p.getZ(k);
          const r = (u ** 6 + v ** 6 + w ** 6) ** (-1 / 6);
          p.setXYZ(k, 0.55 * u * r, 0.42 * v * r, 0.56 * w * r);
        }
        bush.computeVertexNormals();
        shrubs.add(bush, x, street + 0.37 + 0.026 * Math.sin(t * 7), z, turn);
        shadows.disc(x, street, z, 0.43, 0.74, 0.54);
      }
    }
  }
}

export function hotelTerrace(walks, flags, shrubs, _shadows, street) {
  const { court, outline, coping, apron } = pool;
  walks.shape(apron);
  walks.shape(court);
  flags.shape(court, [coping]);
  // The terrace planting sits on the two solid plinths between the
  // stair flights. Keep the centre of the bowed gallery open.
  const { ring } = building(407402442);
  for (const end of [9, 11]) {
    const f = edgeFrame(ring[10], ring[end]);
    const turn = Math.atan2(ring[10][1] - ring[end][1], ring[end][0] - ring[10][0]);
    for (let i = 0; i < 5; i++) {
      const [x, z] = f.point(1.64 + i * 0.77, end === 9 ? 0.96 : -0.96);
      const rise = 0.46 + 0.18 * Math.sin(i * 0.87);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.79, rise, 0.61),
        x, street + 3.14 + rise * 0.48, z, turn);
    }
  }
  return new Flat().shape(outline);
}

// Cut the paving off at the angle bisector of each bend. Both runs
// share the same edge, including the two narrow brick courses.
function gardenWalk({ walks, landings }, path, width, start = 0, end = 0) {
  walks.ribbon(path, width, false);
  const runs = path.slice(1).map((p, i) => edgeFrame(path[i], p));
  const joints = path.map(([x, z], i) => {
    const prev = runs[Math.max(0, i - 1)], next = runs[Math.min(i, runs.length - 1)];
    const [a, b] = prev.point(prev.length, 1), [c, d] = next.point(0, 1);
    const u = a + c - 2 * x, v = b + d - 2 * z;
    const scale = 2 / (u * u + v * v);
    return offset => [x + offset * u * scale, z + offset * v * scale];
  });
  runs.forEach(({ length }, i) => {
    const skip = i ? 0 : start, stop = i === runs.length - 1 ? end : 0;
    landings.push({ length: length - skip - stop, width, at: (t, d) => {
      const [x, z] = joints[i](d), [u, v] = joints[i + 1](d);
      const k = (t + skip) / length;
      return [x + k * (u - x), z + k * (v - z)];
    } });
  });
}

// On Monticello the lane and the hotel face converge. Carry the
// paving from the threshold to the actual lane edge, not a parallel
// offset that would pinch the narrow end or spill into the lane.
function westLanding(hotel, loop, { brick, walks, borders, landings }, kerbs, mass) {
  const front = edgeFrame(hotel[14], hotel[15]);
  const drive = edgeFrame(loop[9], loop[10]);
  const mid = front.length / 2;
  const lip = (t, d = 0) => {
    const [, z] = front.point(t);
    const a = drive.point(0, 3 + d), b = drive.point(1, 3 + d);
    return drive.point((z - a[1]) / (b[1] - a[1]), 3 + d);
  };
  const end = front.length - 1.72;
  const wall = t => front.point(t, -0.04);
  brick.shape([wall(0), wall(end), lip(end), lip(0)]);
  // Splay each file of flags to the curb, keeping a broad flush
  // aisle at the doors. Trim the outer runs with lowered end stones.
  for (const [left, right, files] of [[0, mid - 4.7, 2], [mid - 4.7, mid + 4.7, 3], [mid + 4.7, end, 3]]) {
    const landing = left < mid && right > mid;
    const reach = t => lip(t, landing ? 0 : 0.31);
    const width = landing ? 3.92 : left === 0 ? 2.26 : 4.72;
    const at = (along, d) => {
      const t = left + along, a = wall(t), b = reach(t);
      return a.map((v, i) => v + (b[i] - v) * (0.5 + d / width));
    };
    landings.push({ at, length: right - left, width, files });
    if (landing) continue;
    const stations = [left, right].map(t => d => lip(t, d));
    sidewalkCurb(mass, stations, 0.28, left !== 0);
    kerbs.ribbon(stations.map(f => f(0.14)), 0.34, false);
    borders.push({ stations, width: 0.28 });
  }
  // Turn the scoring square to the side doors. Fan the last files
  // into the skew corner and stop the brick bed short of the stalls.
  const side = edgeFrame(hotel[13], hotel[14]);
  const corner = (s, d) => side.point(side.length - s, d);
  const start = side.length / 2 - 3.4;
  const depth = 4.72;
  const outer = (t, d) => lip(-t, d);
  brick.shape([lip(0), hotel[14], corner(start + 7.12, 0),
    corner(start + 7.12, depth + 0.32), corner(start, depth + 0.32), outer(depth + 0.32, 0)]);
  landings.push({ length: depth, width: 6.8, files: 4,
    at: (t, d) => side.point(side.length / 2 - d, t) });
  landings.push({ length: depth, width: 4.8, files: 3, at: (t, d) => {
    const a = outer(t, 0.31), b = corner(start, t);
    return a.map((v, i) => v + (b[i] - v) * (0.5 + d / 4.8));
  } });
  const stations = [0, depth].map(t => d => outer(t, d));
  sidewalkCurb(mass, stations, 0.28, false);
  kerbs.ribbon(stations.map(f => f(0.14)), 0.34, false);
  borders.push({ stations, width: 0.28 });
  // Carry the side landing out to the crossing opposite Monticello.
  // Fan the joints between the loop and the walk along the ballroom.
  const court = edgeFrame(hotel[12], hotel[13]);
  const back = outer(depth, 0), inner = court.point(court.length - 4.98, 2.89);
  const toe = edgeFrame(loop[10], loop[11]).point(3.16, 3);
  const turn = court.point(court.length - 10.42, 2.89);
  brick.shape([back, inner, turn, toe]);
  const length = inner[0] - back[0], width = 6.4;
  landings.push({ length, width, files: 4, at(t, d) {
    const u = t / length, v = 0.5 - d / width;
    return back.map((x, i) => (x + u * (inner[i] - x)) * (1 - v) + (toe[i] + u * (turn[i] - toe[i])) * v);
  } });
  // Continue the threshold into the inset. Its sides share the
  // chamfer of the glass, with no raised edge at the public walk.
  walks.shape([front.point(mid - 4.06), front.point(mid - 3.48, -1.62),
    front.point(mid + 3.48, -1.62), front.point(mid + 4.06)]);
}

// At the Saint Pauls bend the hotel drive runs almost into the
// ballroom corner. Fit its apron to the facade, then fan back to the
// surveyed loop on either side. Keep the walk through the mouth level.
function boulevardDrive(hotel, loop, avenues, kerbs, asphalt, mass, { turf, shadows, street }) {
  const { walks, downtown, landings } = avenues;
  const { point, length } = edgeFrame(hotel[5], hotel[6]);
  const court = [point(-2.1, 2.68), point(length, 2.68), point(length + 1.48, 2.21),
    point(length + 2.34, 1.14), point(length + 2.44, -1.05)];
  const west = plan.paths.find(p => p.id === 1018874679).pts;
  const east = plan.paths.find(p => p.id === 1018874678).pts;
  const throat = west[21];
  const drive = edgeFrame(loop[34], throat);
  const shoulder = round([loop[37], [...point(-10, 7.73), 4.6], [...point(length, 8.53), 5.2],
    [...drive.point(4.1, 3), 3], drive.point(2.93, -3)]);
  asphalt.shape([...shoulder, loop[34], ...court.slice().reverse(), loop[36]]);
  walks.shape([hotel[4], ...court, hotel[6], point(length, -2.04), point(0, -2.04)]);
  const turn = Math.atan2(hotel[5][1] - hotel[6][1], hotel[6][0] - hotel[5][0]);
  const [x, z] = point(length / 2, -0.36);
  shadows.pad(x, street, z, 14.8, 1.62, turn, 0.92, 0.56);
  shadows.pad(x, street, z, 7.86, 3.42, turn, 1.18, 0.35);
  landings.push({ at: (t, d) => point(t, d + 1.26), width: 2.52, length, files: 2 });
  const lip = court.slice(0, -1).map((p, i) => {
    const [x, z] = p, [a, b] = court[Math.max(i - 1, 0)], [u, v] = court[i + 1];
    const len = Math.hypot(u - a, v - b);
    return d => [x - d * (v - b) / len, z + d * (u - a) / len];
  });
  sidewalkCurb(mass, lip, 0.26);
  kerbs.ribbon(court, 0.56, false);

  // Order both mapped paths towards Brambleton. Keep the full clear
  // width between the brick margins and drop both ends at the drive.
  const tie = i => edgeFrame(throat, west[i]).point(4.68);
  const olney = olneyCrossing(plan.roads.find(r => r.id === 20613447));
  function boulevardBank(pts, side, reach = 2.08, turn = false) {
    const start = downtown.length;
    panels(downtown, pts, 2.4);
    for (const run of downtown.slice(start)) run.promenade = true;
    // The scored panels already have a brick edge. Use only the
    // raised stones here, on the traffic side of that border.
    const curbLine = [];
    const width = 0.31;
    banks(mass, curbLine, turn ? [olney.landing, ...pts] : pts, 2.4, [side], false);
    // Measure in from the lip, sharing the mitres between the curb,
    // the dished channel and the asphalt through the lane taper.
    const lip = curbLine[0].stations.map(at => d => at(width - d));
    if (turn) {
      const arc = olneyReturn(olney, pts[0], width);
      lip.splice(0, 1, ...arc);
      avenues.borders.push({ stations: [...arc, lip[arc.length]], width });
      walks.shape([...arc.map(at => at(width)), olney.landing, olney.bank.point(0, -olney.half - 2.35)]);
    }
    sidewalkCurb(mass, lip, width);
    const strip = d => lip.map(at => at(d));
    asphalt.shape([...strip(-0.01), ...strip(width - reach).reverse()]);
    kerbs.ribbon(strip(0.09), 0.54, false);
    if (side < 0) lip.reverse();
    for (let i = 1; i < lip.length; i++) gutter(mass, lip[i - 1], lip[i], true);
    walks.ribbon(pts, 2.54, false);
  }
  boulevardBank([...west.slice(22, 27).reverse(), tie(22)], 1);
  boulevardBank([tie(20), ...west.slice(13, 21).reverse()], 1);
  boulevardBank(east.slice(0, 9), -1, 2.08, true);

  // The north shoulder widens into Olney. Follow the same brick edge
  // all the way to the tangent, then turn the curb short of the ramp.
  const olneyWalk = plan.paths.find(p => p.id === 1272229022).pts;
  boulevardBank(olneyWalk, -1, 4.25);
  const side = edgeFrame(...olneyWalk);
  const arc = round([side.point(side.length, -1.52), [-25.16, -360.46, 3.36],
    olney.bank.point(-0.22, olney.half + 0.16)]);
  asphalt.shape([...arc, [-18.5, -357.1], [-31.6, -356.1], side.point(side.length, -5.45)]);
  curb(arc, kerbs, mass);

  // Continue the lawn around the west ends of the two terrace
  // rows. Link the existing court walks to the bend without running
  // their smaller flags over the edge course of the public sidewalk.
  turf.shape([...east.slice(1, 7), [121, -268], [110, -296], [42, -298], [33, -329]]);
  for (const [id, i] of [[407247036, 3], [407247099, 4]]) {
    const [a, b] = building(id).ring;
    const start = edgeFrame(b, a).point(0, -4.6);
    const bank = edgeFrame(east[i], east[i + 1]);
    const end = bank.point(bank.length / 2, 1.2);
    walks.ribbon([start, end], 1.35);
    panels(downtown, [start, end], 1.35);
  }

  // Two rounded planting strips separate the service lane from
  // the through walk. Leave a break aligned with the recessed doors.
  for (const [a, b] of [[-15, length / 2 - 2.24], [length / 2 + 2.24, 26]]) {
    const bed = round([[...point(a, 8.84), 1.23], [...point(b, 8.84), 1.23],
      [...point(b, 12.03), 1.32], [...point(a, 12.03), 1.32]]);
    turf.shape(bed);
    curb([...bed, bed[0]], kerbs, mass);
  }
  const link = [point(length / 2, 8.32), point(length / 2, 13.74)];
  walks.ribbon(link, 2.72, false);
  panels(downtown, link, 2.72);
  // The concrete driveway crossing lands on the sidewalk axis.
  // Use the same two tangents as the lowered stones on either side.
  const north = tie(22), south = tie(20);
  walks.ribbon([north, throat, south], 2.54, false);
  panels(downtown, [north, throat, south], 2.4);
  for (const dir of [-1, 1]) {
    const corner = round([drive.point(dir > 0 ? 4.06 : 7.4, dir * 3), [...drive.point(drive.length - 1.54, dir * 3), 1.58],
      drive.point(drive.length - 1.54, dir * 4.68)]);
    const foot = dir > 0 ? north : south;
    walks.shape([...corner, foot, drive.point(dir > 0 ? 4.06 : 7.4, dir * 4.68)]);
    curb(corner, kerbs, mass);
  }
}

function hotelCourt(roads, avenues, kerbs, asphalt, mass, gardens) {
  const { turf } = gardens;
  const { walks, white, borders } = avenues;
  // Close the two squared-off junctions with flared, paved throats.
  // The turning radius tightens at the west end of the parking row.
  const aisle = roads.find(r => r.id === 407837868).pts;
  const loop = roads.find(r => r.id === 407837853).pts;
  const { point, length } = edgeFrame(aisle[2], aisle[3]);
  // The middle row is two banks of head-in spaces. Only the end
  // islands have a raised kerb. Leave both long sides open to cars.
  const island = round([[...point(2.6, -3.03), 1.6], [...point(length - 2.6, -3.03), 1.94],
    [6.95, -165.82, 1.87], [-19.8, -161.21, 1.6], [-41.08, -154.15, 1.81]]);
  asphalt.shape([...aisle, ...loop.slice(21, 24).reverse()], [island]);
  // Leave the interior clear for surfaceLots to fit the stripes,
  // wheel stops and vehicles against the two mapped aisles.
  for (const x of [4.22, length - 4.22]) {
    const bed = round([[...point(x - 0.89, -3.53), 0.85], [...point(x + 0.89, -3.53), 0.85],
      [...point(x + 0.89, -13.63), 0.85], [...point(x - 0.89, -13.63), 0.85]]);
    turf.shape(bed);
    curb([...bed, bed[0]], kerbs, mass);
  }
  // Each garden walk meets the drive at a different angle. Swing
  // the kerb into the lawn on both sides of the flush crossing. Set
  // the sill, flares and paving out from the same walk centreline.
  const left = [[-69, -148], [-63, -181], [-59, -206], [-57.7, -231.4]];
  const right = [[32, -173], [17, -192], [2, -213], [-11.8, -242.7]];
  function crossing(start, [end, next], before, after) {
    const { length: span, point: at } = edgeFrame(start, end);
    const garden = edgeFrame(end, next).point;
    const lip = (side, t, d) => at(span + t, side * d);
    const turn = (side, corner) => {
      const edge = edgeFrame(end, corner).point;
      return round([garden(1.64, side * 1.56), [...edge(2.02), 1.06], edge(3.36)]);
    };
    const west = turn(1, before).reverse(), east = turn(-1, after);
    // Follow the same returns with the asphalt, ending at the
    // tangent to the parking row. The opening itself stays level.
    asphalt.shape([at(span - 3.6, -3.36), at(span - 3.6, 3.36), ...west, ...east]);
    const near = 4.48;
    const outline = side => [at(near, side * 1.09), at(near + 0.81, side * 1.53),
      lip(side, -1.71, 1.53), lip(side, -0.24, 1.91)];
    walks.ribbon([start, at(near, 0)], 2.18, false);
    walks.shape([...outline(1), ...west.slice(-3), garden(2.68, 0.975),
      garden(2.68, -0.975), ...east.slice(0, 3), ...outline(-1).reverse()]);
    avenues.landings.push({ width: 2.18, length: near - 1.22, at: (t, d) => at(t + 1.22, d) });
    avenues.landings.push({ width: 2.92, length: span - near - 0.8, files: 3, at: (t, d) => at(t + near + 0.8, d) });
    for (const side of [-1, 1]) {
      white.ribbon([at(near + 0.9, side * 1.79), lip(side, -1.63, 1.79)], 0.15, false);
    }
    return { west, east };
  }
  const westBend = [-74.04, -148.24], eastBend = [39.52, -174.13];
  const firstBay = [-47.66, -152.21], lastBay = [18.28, -168.74];
  const westGate = crossing([-67.4, -131.5], left, westBend, firstBay);
  const eastGate = crossing([38, -157], right, lastBay, eastBend);
  // Split the lawn edge partway along each straight so the approach
  // paving stops short of the stalls on the far side of the aisle.
  const nw = point(-1.75, 8.44), ne = point(length + 0.25, 8.44);
  const westLip = round([...westGate.east, [...firstBay, 2.65], edgeFrame(firstBay, nw).point(7)]);
  const eastLip = round([edgeFrame(lastBay, ne).point(7), [...lastBay, 2.6], ...eastGate.west]);
  const south = round([...westLip, [...nw, 2.9], [...ne, 3.4], ...eastLip]);
  asphalt.shape([...westLip, aisle[1], ...loop.slice(17, 21).reverse()]);
  asphalt.shape([...eastLip, ...loop.slice(24, 27).reverse(), aisle[4],
    edgeFrame(aisle[4], aisle[3]).point(6.6)]);
  // Return to the running lane just beyond the last planted island.
  // Follow its edge to the bend, with the parking apron on the far
  // side of the return. No diagonal join through the driving surface.
  const westReturn = round([[-75.76, -210.68], [-75.7, -160.32, 3.4],
    [...westBend, 1.26], westGate.west[0]]);
  const west = [...round([[-66.85, -223.8], [-69.42, -213.15, 1.64], [-75.78, -212.84, 1.82],
    westReturn[0]]).slice(0, -1), ...westReturn, ...westGate.west.slice(1)];
  const eastReturn = round([eastGate.east.at(-1), [...eastBend, 2.74], [40.71, -183.5, 2.2],
    [33.08, -200.55, 3.2], [9, -226, 2.38], [4.22, -236.32]]);
  const east = [...eastGate.east.slice(0, -1), ...eastReturn];
  asphalt.shape([...westReturn, ...loop.slice(11, 17).reverse(), [-79.34, -210.7]]);
  // End at the tangent before the light island on the diagonal rank.
  asphalt.shape([...eastReturn.filter(([, z]) => z >= -203), ...loop.slice(26, 33).reverse()]);
  for (const run of [south, east, west]) {
    const stations = run.map(([x, z], i) => {
      const [u, v] = run[Math.max(0, i - 1)], [r, s] = run[Math.min(run.length - 1, i + 1)];
      const len = Math.hypot(r - u, s - v);
      return d => [x + (s - v) * d / len, z - (r - u) * d / len];
    });
    // Keep the stone bed on the lawn side of the stall limits.
    kerbs.ribbon(stations.map(f => f(0.14)), 0.28, false);
    sidewalkCurb(mass, stations, 0.24);
    borders.push({ stations, width: 0.24 });
  }
  for (const path of [left, right]) gardenWalk(avenues, path, 1.95, 2.68);
  gardenWalk(avenues, [left[1], point(0, 9.8), point(length, 9.8), right[1]], 2.44, 1.65, 1.65);
  // Stop at the flagstone surround. The underlying concrete closes
  // the skew joints at the branches without doubling the paving.
  gardenWalk(avenues, [left[2], [-43, -209]], 2.1, 1.2, 3.2);
  gardenWalk(avenues, [right[2], [-13, -210]], 2.1, 1.25, 2.8);
  terraceCoping(mass);
  terraceHedges(mass, gardens);
  // Pave both shoulders up to the plinth and terminate the joints
  // at the garden paths. Leave the flagstones free of crossing seams.
  const hotel = building(407402442).ring;
  westLanding(hotel, loop, avenues, kerbs, mass);
  boulevardDrive(hotel, loop, avenues, kerbs, asphalt, mass, gardens);
  walks.shape([hotel[8], [4.22, -236.32], [-10.2, -236.76], hotel[9]]);
  walks.shape([hotel[11], hotel[12], [-66.85, -223.8], [-58.08, -223.68], left[3]]);
  const westHead = [-58.08, -224.92], eastHead = [-9.66, -238.1];
  gardenWalk(avenues, [[-67.68, -225.24], westHead], 2.48, 0, 1.12);
  gardenWalk(avenues, [[4.2, -237.66], eastHead], 2.48, 0, 0.96);
  // Carry the two entrance courts around the shoulders of the ballroom.
  // Set the door landings square to their own facades, leaving the
  // straight run between the stalls and the portals free of steps.
  for (const { site: at, depth, edge } of pool.entrances) {
    walks.shape([at(-3.92, 0), at(3.92, 0), at(3.92, depth), at(-3.92, depth)]);
    avenues.landings.push({ length: depth, width: 7.84, files: 5, at: (t, d) => at(-d, t) });
    // A splayed kerb follows each lawn edge, dying back to grade
    // before the walks meet the short sides of the door landings.
    const verge = edgeFrame(edge[1], edge[2]);
    sidewalkCurb(mass, [0.36, verge.length - 0.12].map(t => d => verge.point(t, d - 0.12)), 0.24);
  }
  for (const i of [7, 12]) {
    const f = edgeFrame(hotel[i], hotel[i + 1]);
    gardenWalk(avenues, [f.point(0, 1.52), f.point(f.length, 1.52)], 2.74);
  }
  turf.shape([...south, ...east, [-10.2, -236.76], [-19, -234.3], [-34.6, -222.94], [-49.3, -226.66], [-58.08, -223.68], ...west]);

  arrivalLoop(roads, loop, avenues, kerbs, asphalt, mass, turf);
}

function arrivalLoop(roads, loop, avenues, kerbs, asphalt, mass, turf) {
  const { grass, walks, brick, borders, landings } = avenues;
  // On the far side of the tower the mapped loop has nineteen chords.
  // Carry a continuous arc through the drop-off, with a stone apron to
  // the two short faces recessed between the guest wings.
  const cx = -48.39, cz = -290.82;
  const circle = roads.find(r => r.id === hotelLoop);
  const radius = Math.hypot(circle.pts[0][0] - cx, circle.pts[0][1] - cz);
  const arc = (r, start, span, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = start + span * i / n;
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  });
  const centre = arc(radius - 2.31, 0, 2 * Math.PI, 64).slice(0, -1);
  grass.shape(centre);
  curb([...centre, centre[0]], kerbs, mass);
  const outer = radius + 2.06;
  asphalt.ribbon(arc(radius, 0, 2 * Math.PI, 64), 4.12);
  // Work in the frame of the paired service lanes. Each outside
  // return touches both the straight lane and the circular drive.
  const north = -Math.PI / 2 - 0.226;
  const at = (t, d) => [cx + t * Math.cos(north) - d * Math.sin(north),
    cz + t * Math.sin(north) + d * Math.cos(north)];
  // The cross aisle runs at a slight angle to the divided approach.
  // Fit both flares to its near edge and stop the nose short of it.
  const [westJunction, eastJunction] = [loop[3], loop[2]];
  const across = edgeFrame(westJunction, eastJunction);
  const toLocal = ([x, z]) => [(x - cx) * Math.cos(north) + (z - cz) * Math.sin(north),
    (z - cz) * Math.cos(north) - (x - cx) * Math.sin(north)];
  const [t0, d0] = toLocal(across.point(0, -3)), [t1, d1] = toLocal(across.point(across.length, -3));
  const aisleAt = d => t0 + (t1 - t0) * (d - d0) / (d1 - d0);
  const end = aisleAt(0) - 0.48;
  // Across the cross aisle, the paired drives continue to the public
  // walk. Fit the two lanes and the median to the mapped split, leaving
  // the whole footway flush where the lanes merge into the street.
  const forks = [407837854, 407837852].map((id, i) => {
    const road = roads.find(r => r.id === id);
    return toLocal(road.pts.at(i ? -1 : 0));
  });
  const limit = Math.min(forks[0][0], forks[1][0]);
  const middle = (forks[0][1] + forks[1][1]) / 2;
  const tip = aisleAt(middle) + 6.74;
  const bed = (start, finish, centre, half) => {
    const r = half * 0.98;
    const outline = round([[...at(start, centre - half), r], [...at(finish, centre - half), r],
      [...at(finish, centre + half), r], [...at(start, centre + half), r]]);
    turf.shape(outline);
    curb([...outline, outline[0]], kerbs, mass);
    return outline;
  };
  const median = bed(tip, limit - 0.42, middle, 1.24);
  const flank = side => {
    const edge = middle + side * 5.39;
    const start = aisleAt(edge) + 6;
    // Ease around the ends of the two ranks of parked cars. Each
    // mouth turns out to the cross aisle on a tangent quarter circle.
    const bank = Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI * (10 - i) / 20;
      return at(start + 2.38 * (1 - Math.sin(a)), edge + side * 2.38 * (1 - Math.cos(a)));
    });
    bank.push(at(limit, edge), at(limit + 3.2, edge - side * 0.9));
    bed(start + 2.38, limit - 0.38, edge + side * 1.01, 0.98);
    return bank;
  };
  const left = flank(-1), right = flank(1);
  asphalt.shape([...left, ...right.reverse()], [median]);
  for (const side of [-1, 1]) {
    const half = side < 0 ? 5.74 : 5.22, bend = 3.2;
    const turn = Math.asin((half + bend) / (outer + bend));
    const tangent = (outer + bend) * Math.cos(turn);
    const bank = [];
    for (let k = 0; k <= 10; k++) {
      const a = k * Math.PI / 20;
      bank.push(d => {
        const offset = side * (half + bend - (bend - d) * Math.sin(a));
        return at(aisleAt(offset) - bend + (bend - d) * Math.cos(a), offset);
      });
    }
    for (let k = 0; k <= 10; k++) {
      const a = (Math.PI / 2 - turn) * k / 10;
      bank.push(d => at(tangent - (bend - d) * Math.sin(a),
        side * (half + bend - (bend - d) * Math.cos(a))));
    }
    asphalt.shape([at(end + 1, side * 3.3), ...bank.map(f => f(0)), at(radius, side * 3.3)]);
    // Follow the parking limit behind the west rank. On the east,
    // the road itself turns into the angled lane. Offset its chords
    // to meet the same cross-aisle kerb and stop before the paths.
    const west = side < 0;
    const parking = plan.areas.find(a => a.id === 407837865).ring;
    const axis = [loop[1], loop[0], loop.at(-2), loop.at(-3)];
    const inside = west ? parking.slice(2, 4) : vergeJoints(axis, false).slice(1).map(joint => joint(-3));
    const [t, d] = toLocal(inside.at(-2)), [u, v] = toLocal(inside.at(-1));
    const finish = at(-3.72, d + (v - d) * (-3.72 - t) / (u - t));
    const returnLine = round([bank[0](0), ...inside.slice(0, -1).map(p => [...p, 1.78]), finish]);
    const edge = vergeJoints(returnLine, false).map(joint => depth => joint(-side * depth));
    edge[0] = bank[0];
    const channel = west ? edge : edge.slice().reverse();
    sidewalkCurb(mass, edge, 0.24, false, true);
    for (let i = 1; i < channel.length; i++) gutter(mass, channel[i - 1], channel[i], true);
    const course = depth => edge.map(p => p(depth));
    if (!west) asphalt.shape([...course(0), ...course(-1.14).reverse()]);
    brick.shape([...course(0.24), ...course(0.62).reverse()]);
    const lawn = course(0.62);
    const lawnRadius = outer + 3.07;
    const arcEnd = Math.acos(-3.48 / lawnRadius);
    for (let i = 0; i <= 20; i++) {
      const angle = arcEnd + (turn - arcEnd) * i / 20;
      lawn.push(at(lawnRadius * Math.cos(angle), side * lawnRadius * Math.sin(angle)));
    }
    lawn.push(at(tangent, side * (half + 3.1)), at(aisleAt(side * (half + bend)) - 1.12, side * (half + 3.1)));
    turf.shape(lawn);

    // Follow the outer verge up to the level landing below the canopy.
    const sweep = Math.PI - turn - 0.43;
    for (let k = 1; k <= 30; k++) {
      const a = turn + sweep * k / 30;
      bank.push(d => at((outer + d) * Math.cos(a), side * (outer + d) * Math.sin(a)));
    }
    kerbs.ribbon(bank.map(f => f(0.14)), 0.42, false);
    sidewalkCurb(mass, bank, 0.24, false, true);
    borders.push({ stations: bank, width: 0.24 });
    brick.shape([...bank.map(f => f(0.24)), ...bank.map(f => f(1.64)).reverse()]);
    // Fan the scoring round the drive, with radial joints landing on
    // the outside stone edge. Leave the drop-off level under the hood.
    // Continue past the tangent, then flare the brick bed into the
    // cross aisle. Use the same inside radius as the curb returns.
    const width = 2.4, offset = 0.48 + width / 2;
    const mid = outer + offset;
    const throat = aisleAt(side * half) - bend;
    const run = throat - tangent;
    const path = (t, d) => {
      const depth = offset + side * d;
      if (t <= run) return at(throat - t, side * (half + depth));
      const a = (t - run) / (bend - offset);
      return at(tangent - (bend - depth) * Math.sin(a),
        side * (half + bend - (bend - depth) * Math.cos(a)));
    };
    const length = run + (bend - offset) * (Math.PI / 2 - turn);
    landings.push({ at: path, width, length });
    const first = bank.slice(0, 11);
    brick.shape([...first.map(f => f(1.64)), ...first.map(f => f(2.88)).reverse()]);
    const last = bank.slice(10);
    walks.shape([...last.map(f => f(0.48)), ...last.map(f => f(2.88)).reverse()]);
    const landing = (t, d) => {
      const a = side * (turn + t / mid);
      return at((mid + side * d) * Math.cos(a), (mid + side * d) * Math.sin(a));
    };
    landings.push({ at: landing, width, length: mid * sweep });
  }
  const divider = round([[...at(outer + 0.17, -1.3), 1.28], [...at(outer + 0.17, 1.3), 1.28],
    [...at(end, 1.3), 1.24], [...at(end, -1.3), 1.24]]);
  asphalt.shape([at(outer - 0.1, -3.3), at(end + 1, -3.3),
    at(end + 1, 3.3), at(outer - 0.1, 3.3)], [divider]);
  grass.shape(divider);
  curb([...divider, divider[0]], kerbs, mass);
  const apron = arc(outer + 0.26, -0.18, 3.46, 40);
  // Carry the two side walks past the setbacks to the outer aisles.
  // Join the curved apron at the ends of the glazed entrance.
  for (const side of [-1, 1]) {
    const west = side === -1;
    const start = west ? at(-5.62, -32.44) : at(-5.42, 29.61);
    // Cut the final course on the actual circle rather than ending
    // square against the curved walk or overlaying its brick border.
    const run = edgeFrame(start, at(-10.54, side * 11.26));
    const width = 2.45, radius = outer + 2.88;
    const [x, z] = start;
    const [u, v] = run.point(1);
    const proj = (cx - x) * (u - x) + (cz - z) * (v - z);
    const line = (t, d) => {
      const [a, b] = run.point(proj, d);
      const chord = Math.sqrt(radius * radius - (a - cx) ** 2 - (b - cz) ** 2);
      return run.point((proj - chord) * t / run.length, d);
    };
    landings.push({ at: line, width, length: run.length });
    walks.ribbon([start, line(run.length, 0)], width, false);
  }
  walks.shape([...apron, [-66, -276], [-51, -273], [-44.78, -273.26], [-40.09, -274.99], [-28, -283.64]]);
}

// Twin drives opposite the north forks of Scope. Each way has a
// node at the through walk. Use those nodes as the apron datum and
// measure back to the parking aisle along each actual drive.
function hotelDrives(roads, { walks, borders, brambleton }, kerbs, asphalt, mass, turf) {
  const drives = [407837866, 407837867].map(id => roads.find(r => r.id === id));
  const [[x, z], [u, v]] = drives.map(r => r.pts[1]);
  const span = Math.hypot(u - x, v - z);
  const along = (u - x) / span, slope = (v - z) / span;
  // On the two outer walks the concrete bed runs up to the parking
  // row. Stop the paving short of both driveway flares and follow the
  // slight taper of the eastern row. Distances are along each walk.
  const { runs, wells, narrow } = brambleton;
  for (const run of runs) {
    const [a, b] = run.at(run.length, 0), [p, q] = run.at(0, 0);
    if (Math.hypot(a - x, b - z) < 0.01) {
      run.hotelVerge = { start: 7.4, end: 57.65, depth: [3.23, 3.23], wells, narrow };
    } else if (Math.hypot(p - u, q - v) < 0.01) {
      run.hotelVerge = { start: 3.88, end: 59.9, depth: [3.16, 2.84], wells, narrow };
    }
  }
  const inner = [], aisle = [];
  for (const [i, road] of drives.entries()) {
    const [[a, b], [p, q]] = i ? road.pts.slice().reverse() : road.pts;
    const length = Math.hypot(a - p, b - q), half = road.width / 2;
    const at = (t, d) => [p + t * (a - p) / length + d * along, q + t * (b - q) / length + d * slope];
    const end = length - half - 0.65;
    aisle.push([a, b]);
    for (const side of [-1, 1]) {
      // Flare the apron just beyond the walk. At the aisle two
      // tangent quarter circles replace the square asphalt junction.
      const lip = side * half;
      const arc = Array.from({ length: 9 }, (_, j) => inset => {
        const angle = j * Math.PI / 16, r = 2.3 - inset;
        return at(end - 2.3 + r * Math.sin(angle), lip + side * (2.3 - r * Math.cos(angle)));
      });
      for (const [layer, inset] of [[kerbs, 0.32], [asphalt, 0]]) {
        layer.shape([at(3.04, 0), at(3.04, lip + side * inset), ...arc.map(f => f(inset)),
          at(length, lip + side * 2.3), at(length, 0)]);
      }
      const bank = [
        d => at(1.78 + d, lip + side * (1.26 + d)),
        d => at(3.04 + d, lip + side * (0.16 + d)),
        ...arc.map(f => d => f(0.16 + d)),
      ];
      if (side === (i ? -1 : 1)) {
        inner.push(bank);
      } else {
        // Return the outside kerb into the parking row, dropping
        // its ends at the through walk and the first open bay.
        sidewalkCurb(mass, bank, 0.22);
        const channel = side > 0 ? bank : bank.slice().reverse();
        for (let k = 1; k < channel.length; k++) gutter(mass, channel[k - 1], channel[k], true);
        borders.push({ stations: bank, width: 0.22 });
      }
    }
    // Fan the concrete out to the gutter between the dropped kerb
    // ends. Keep the whole crossing flush with the through walk.
    const apron = inset => {
      const bank = side => {
        const r = 0.8 - inset;
        const arc = Array.from({ length: 7 }, (_, j) => {
          const angle = j * Math.PI / 12;
          return at(-0.64 - r * Math.cos(angle), side * (half + 0.8 - r * Math.sin(angle)));
        });
        return [...arc, at(1.78, side * (half + 1.26 + inset)), at(3.04, side * (half + inset))];
      };
      return [...bank(-1), ...bank(1).reverse()];
    };
    kerbs.shape(apron(0.22));
    walks.shape(apron(0));
  }

  // Round the two flared corners against the through walk. Keep
  // the back edge tangent to the existing quarter-circle returns.
  const stations = [...inner[0], ...inner[1].slice().reverse()];
  const outer = round(stations.map((f, i) =>
    i === 0 || i === stations.length - 1 ? [...f(0), 0.86] : f(0)));
  // Bridge to the mapped aisle even where its centreline bends
  // away from the tangent between the two curb returns.
  asphalt.shape([aisle[0], inner[0].at(-1)(0.16), inner[1].at(-1)(0.16), aisle[1]]);
  turf.shape(outer);
  // Cut both kerbs and the dished drive channels on the same mitres.
  // Leave the long side along the public walk free of a road gutter.
  const stones = vergeJoints(outer).map(at => d => at(-d));
  sidewalkCurb(mass, [...stones, stones[0]], 0.22, false, false);
  for (let i = 1; i < stones.length; i++) gutter(mass, stones[i - 1], stones[i], true);
}

// A short service aisle ends in a squared loading apron. Suppress
// the round road cap where the slab meets the side of the shop.
export const poseyDrive = 407836635;

export function poseyCourt(roads, { walks, brick, grass, downtown, landings }, kerbs, asphalt, mass) {
  const road = id => roads.find(r => r.id === id);
  const lane = road(20601335);
  const drive = road(poseyDrive);
  const bay = edgeFrame(...drive.pts);
  const r = drive.width / 2;
  const lip = d => [bay.point(0, d), bay.point(bay.length, d)];
  asphalt.shape([...lip(r), ...lip(-r).reverse()]);
  walks.shape([bay.point(bay.length, r), bay.point(bay.length + 5.42, r),
    bay.point(bay.length + 5.17, -r), bay.point(bay.length, -r)]);
  // Follow the three mouth tangents rather than stopping the Posey
  // gutter square at each aisle. Leave the crossing landings flush.
  const bank = edgeFrame(lane.pts[9], lane.pts[5]).point;
  const half = lane.width / 2;
  const near = bank(6.4, half), far = bank(6.4, -half);
  // The rounded hall squeezes the west footway at the end of the
  // curve. Ease the gutter out into the lane and back at the doors.
  // The walk follows the same sections, clear of the mapped corner.
  const cuts = [[6.4, 0, 4.96], [13, 0, 4.94], [17, 0.08, 4.82], [21, 0.34, 4.56],
    [23.5, 0.55, 4.28], [25.2, 0.61, 4.22], [27.6, 0.5, 4.34], [31.4, 0.17, 4.67],
    [34.8, 0, 4.92], [39.5, 0, 5], [42.4, 0, 5.55], [45.8, 0, 6.78]];
  const gutter = cuts.map(([t, shift]) => d => bank(t, shift - half - d));
  const edge = gutter.map(at => at(0));
  asphalt.shape([...edge, ...cuts.slice().reverse().map(([t]) => bank(t, -half - 0.44))]);
  kerbs.ribbon(edge, 0.54, false);
  sidewalkCurb(mass, gutter, 0.27);
  let last = [near];
  for (const [id, index, next] of [[poseyDrive, 0, 1], [407836633, -1, -2], [407836634, 0, 1]]) {
    const { pts, width } = road(id);
    const at = edgeFrame(pts.at(index), pts.at(next)).point;
    const radius = 2.06;
    for (const side of [1, -1]) {
      const arc = Array.from({ length: 9 }, (_, j) => {
        const a = j * Math.PI / 16;
        return at(half + radius * (1 - Math.cos(a)), side * (width / 2 + radius * (1 - Math.sin(a))));
      });
      asphalt.shape([at(half - 0.6, side * (width / 2 - 0.54)), ...arc]);
      curb(arc, kerbs, mass);
      if (side > 0) {
        curb([last[0], arc[0]], kerbs, mass);
        // Fill each return up to the inside lip. Leave the end of
        // the last parking row free from the paved landing.
        if (last.length > 1) {
          const apron = [...last.slice().reverse(), ...arc];
          if (id === 407836633) walks.shape(apron);
          else grass.shape(apron);
        }
      } else last = arc;
    }
  }
  // A continuous inside walk from the crossing to the side doors.
  brick.shape([far, bank(45.9, -half), [279.7, -151.8], [277.5, -180.1], [271, -191]]);
  const path = [bank(1.73, -5.76), ...cuts.map(([t, , offset]) => bank(t, -offset))];
  walks.ribbon(path, 1.52, false);
  panels(downtown, path, 1.52);
  landings.push({ width: 3.1, length: 1.46, at: (t, d) => bank(38.4 + d, -5.76 - t) });
  walks.ribbon([[289, -195.66], [291.61, -186.24], [298.53, -187.74]], 1.8, false);
  // The splayed forecourt continues right into the shaded vestibule.
  const { ring } = building(407247331);
  const front = edgeFrame(ring[4], ring[5]).point;
  const entry = (t, d) => {
    const x = 12.38 + d * (0.71 + 0.29 * Math.min(1, t / 6.8));
    const verge = 7.23 - x * 0.0164;
    return front(x, verge - t * (verge + 2.02) / 9.05);
  };
  landings.push({ width: 6.04, length: 9.05, files: 4, at: entry });
  grass.shape([[292.3, -198.2], [297.32, -199.66], [298.54, -189.18], [293.62, -188.12]]);
}

// Tulip Lane runs obliquely behind the two Brambleton wings. The
// sidewalk continues across both driveway mouths at its mapped grade.
function tulipCourt(roads, { walks, white, grass }, kerbs, asphalt, mass) {
  const { ring } = building(407246559);
  const dock = edgeFrame(ring[4], ring[5]).point;
  const shop = edgeFrame(ring[2], ring[3]).point;
  walks.shape([shop(0, -0.1), shop(18.4, -0.1), shop(18.4, 1.62), shop(0, 1.62)]);
  walks.shape([shop(12.24, 1.6), shop(16.45, 1.6), shop(16.45, 3.21),
    shop(14.61, 7.55), shop(11.6, 7.55), shop(12.24, 3.21)]);
  walks.shape([dock(0, -0.1), dock(16.76, -0.1), dock(16.76, 1.3), dock(0, 1.3)]);
  for (let j = 0; j <= 6; j++) {
    const t = 0.67 + j * 2.64;
    white.ribbon([dock(t, 1.34), dock(t, 6.52)], 0.09, false);
  }
  // Keep the full row open to the lane. Round the two outside
  // corners back into the verges, short of the through walk.
  const turn = (x, sign) => Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return dock(x + sign * 1.56 * Math.sin(a), 7.56 + 1.56 * Math.cos(a));
  });
  const east = turn(-9.06, 1), west = turn(26.68, -1);
  asphalt.shape([dock(25.12, -0.2), dock(-7.5, -0.2), ...east.slice().reverse(),
    dock(-9.06, 11.8), dock(26.68, 11.8), ...west]);
  grass.shape([dock(-18.38, 5.5), dock(-7.5, 5.5), ...east.slice().reverse(), dock(-18.38, 9.12)]);
  curb([dock(-18.38, 9.12), ...east, dock(-7.5, 5.82)], kerbs, mass);
  curb([dock(34.2, 9.12), ...west, dock(25.12, 0.2)], kerbs, mass);

  // Carry the opposite gutter around the mouth of the mapped drive.
  const lane = roads.find(r => r.id === 20600934);
  const drive = roads.find(r => r.id === 407836622);
  const at = edgeFrame(drive.pts.at(-1), drive.pts.at(-2)).point;
  for (const sign of [-1, 1]) {
    const bend = Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI / 16;
      return at(lane.width / 2 + 2.4 * (1 - Math.cos(a)), sign * (drive.width / 2 + 2.4 * (1 - Math.sin(a))));
    });
    asphalt.shape([at(lane.width / 2 - 0.5, sign * (drive.width / 2 - 0.5)), ...bend]);
    curb(bend, kerbs, mass);
  }

  // Wrap the avenue corner walk back into the side passage.
  const front = edgeFrame(ring[6], ring[7]).point;
  walks.shape([front(-2.1, 1.97), front(6.24, 1.97), front(6.24, 0),
    front(0, 0), front(0, -9.54), front(-2.1, -9.54)]);
}

// Behind the continuous Brambleton walk, two drives bracket the end
// of the parking row. Keep their flared crossings at pavement level.
function churchCourt(roads, { grass, walks, brick, landings, borders }, kerbs, asphalt, mass) {
  const west = roads.find(r => r.id === 400696233);
  const east = roads.find(r => r.id === 400696232);
  const drive = road => edgeFrame(road.pts[1], road.pts[3]).point;
  const left = drive(west), right = drive(east);
  const island = [];
  for (const [road, at, side] of [[west, left, 1], [east, right, -1]]) {
    const r = road.width / 2;
    // Tangent returns open onto the continuous walk. Align both
    // ends of the flush crossing with the narrower drive throat.
    const apron = width => [at(-1.18, -width), at(-1.18, width),
      ...bend(at(1.25, width), at(1.25, r), at(3.73, r)),
      ...bend(at(3.73, -r), at(1.25, -r), at(1.25, -width))];
    kerbs.shape(apron(r + 1.8));
    walks.shape(apron(r + 1.46));
    const point = (t, d) => at(t, side * (r + d));
    const end = side > 0 ? 7.42 : 8.8;
    const rim = [...bend(point(2.62, 1.82), point(3.18, 0.25), point(4.72, 0.25)),
      ...bend(point(end, 0.25), point(end + 1.8, 0.25), point(end + 1.8, 2.18))];
    island.push(...(side > 0 ? rim : rim.reverse()));
  }
  grass.shape(island);
  curb([...island, island[0]], kerbs, mass);
  // The parking aisle on the west turns into the drive just short
  // of the first stalls. Ease both corners into the mapped centreline.
  const turn = edgeFrame(west.pts[2], west.pts.at(-2)).point;
  for (const side of [-1, 1]) {
    const arc = bend(left(12.89 + side * 5.3, -3.1), left(12.89 + side * 3.02, -3.1),
      turn(5.8, side * 3.02));
    asphalt.shape([west.pts[2], ...arc]);
    kerbs.ribbon(arc, 0.54, false);
  }
  // Set a narrow planted strip between the through drive and the
  // church walk. Open both ends onto the wider paved landings.
  // Use concentric returns for the gutter and stone edge. Roll
  // down the first unit at the apron and carry the other into the lane.
  const turnIn = (t, sign) => Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI / 2 * (sign < 0 ? 1 - i / 8 : i / 8);
    return d => right(t + sign * (2.55 - d) * Math.sin(a), 5.58 - (2.55 - d) * Math.cos(a));
  });
  const strip = [...turnIn(5.55, -1), ...turnIn(20.31, 1)];
  grass.shape(strip.map(at => at(0.16)));
  kerbs.ribbon(strip.map(at => at(0.14)), 0.54, false);
  sidewalkCurb(mass, strip, 0.29);
  borders.push({ stations: strip, width: 0.29 });
  const verge = [right(1.13, 7.06), right(26.4, 7.06)];
  walks.ribbon(verge, 2.36, false);
  landings.push({ length: 24.72, width: 2.36, at: (t, d) => right(t + 1.68, 7.06 + d) });
  // Continue the drive edge from the rounded planting bed to the
  // rear court. Drop the last stone before the transverse walk.
  const stations = [22.86, 26.35, 33.6, 39.1].map(t => d => right(t, 3.03 + d));
  sidewalkCurb(mass, stations, 0.29);
  borders.push({ stations, width: 0.29 });

  // Fit the apron to the skew between the three doors and the avenue.
  // The brick runs back into the open court between nave and school.
  brick.shape([[206.5, -175.7], [244.5, -185.4], [247.7, -171.8], [236.1, -147.3],
    [232.4, -146.86], [229.3, -165.45], [209.7, -162.6]]);
  const { ring } = building(407247220);
  const front = edgeFrame(ring[8], ring[9]);
  const court = edgeFrame(ring[11], ring[12]);
  const [a, b] = plan.paths.find(p => p.id === 400696231).pts;
  const slope = (b[1] - a[1]) / (b[0] - a[0]);
  // Fan each course from the skew wall to the back of the through
  // walk. The last slab meets the brick border along its full edge.
  function apron(frame, axis, width, start, length, files) {
    const at = (t, d) => {
      const [x, z] = frame.point(axis - d, start);
      const [u, v] = frame.point(axis - d, start + 1);
      const reach = (z - a[1] - (x - a[0]) * slope - 1.2 * Math.hypot(1, slope)) /
        (z - v + (u - x) * slope);
      return frame.point(axis - d, start + reach * t / length);
    };
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    landings.push({ at, width, length, files });
  }
  // Three door axes and two shoulders, from the foot of the stairs
  // to a flush granite strip cut to the angle of the avenue.
  apron(front, front.length / 2, 10.58, -0.04, 6.6, 5);
  // The court axis is parallel to the recessed gallery.
  const end = court.point(0, 1.42);
  const cross = edgeFrame(end, court.point(0, 0.42));
  apron(cross, 0, 2.48, 0, 36);
  walks.shape([court.point(0), court.point(0, -2.08),
    court.point(court.length - 2.94, -2.08), court.point(court.length - 2.94)]);
}

// The school's loop opens onto the residential street at both ends.
// Round off the mapped chords and flare into the street, keeping the
// raised lip on the island side only, away from the through walk.
function schoolDrive(road, { grass, walks }, kerbs, asphalt, mass) {
  const { pts, width } = road;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const path = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = mix(pts[i], pts[i - 1], 0.36), b = mix(pts[i], pts[i + 1], 0.36);
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      path.push(mix(mix(a, pts[i], t), mix(pts[i], b, t), t));
    }
  }
  path.push(pts.at(-1));
  grass.shape([[218, -281], [211, -353], [259, -367], [306, -353], [347, -356],
    [354, -314], [316, -304], [271, -292]]);
  walks.shape([[276, -320], [295, -325], [297, -317], [291, -316], [279, -311]]);
  walks.ribbon([[216, -299], [267, -312], [273, -307]], 2.35, false);
  walks.ribbon([[221.5, -301], [222.5, -297.4]], 4.15, false);

  const rim = (i, d) => {
    const [x, z] = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(i + 1, path.length - 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], k = d / Math.hypot(dx, dz);
    return [x - k * dz, z + k * dx];
  };
  const half = width / 2 + 0.42;
  for (const [layer, extra] of [[kerbs, 0.35], [asphalt, 0]]) {
    const side = sign => path.map((_, i) => {
      const flare = i === 0 || i === path.length - 1 ? 1.95 : 0;
      return rim(i, sign * (half + extra + flare));
    });
    const outer = side(-1);
    // Extend the outside corners into the cross street so the diagonal
    // ends of the flare don't leave a notch in the asphalt.
    const join = ([x, z]) => [x, z + 2.1];
    layer.shape([...side(1), join(outer.at(-1)), ...outer.slice().reverse(), join(outer[0])]);
  }
  for (let i = 1; i < path.length - 2; i++) {
    const strip = (l, r) => [rim(i, half + l), rim(i + 1, half + l), rim(i + 1, half + r), rim(i, half + r)];
    mass.loft(strip(0, 0.31), strip(0.04, 0.28), 0, 0.11, FRONTAGE.cornice, { cap: true });
  }
}

// East Bute's short one-way court. Both ends meet the angled street
// within eleven metres of the wall-side aisle. Turn with concentric
// arcs rather than two overlapping ribbons and round end caps.
export const courtDrive = 408753395;
function buteCourt(roads, { grass, brick, walks }, kerbs, asphalt, mass) {
  const { pts, width } = roads.find(r => r.id === courtDrive);
  const { length: w, point } = edgeFrame(pts[1], pts[2]);
  const radius = 4.65, half = width / 2;
  const edge = d => {
    const corners = [];
    for (const side of [-1, 1]) {
      const x = side < 0 ? radius : w - radius;
      const arc = Array.from({ length: 11 }, (_, i) => {
        const t = i * Math.PI / 20;
        return point(x + side * (radius + d) * Math.cos(t), (radius + d) * Math.sin(t) - radius);
      });
      corners.push(...(side > 0 ? arc.reverse() : arc));
    }
    return corners;
  };
  const outer = edge(half), inner = edge(-half);
  asphalt.shape([...outer, ...inner.slice().reverse()]);
  curb(outer, kerbs, mass);
  curb(inner, kerbs, mass);
  for (const x of [0, w]) {
    const mouth = side => Array.from({ length: 9 }, (_, j) => {
      const t = j / 8;
      const end = x ? 6.81 : 6.62;
      return point(x + side * (half + 1.94 * t * t), -radius - (end - radius) * t * (2 - t));
    });
    const left = mouth(-1), right = mouth(1);
    asphalt.shape([...left, point(x - half, -8), point(x + half, -8), ...right.slice().reverse()]);
    kerbs.ribbon(left, 0.56, false);
    kerbs.ribbon(right, 0.56, false);
  }
  grass.shape([...inner, point(w - 4.94, -6.72), point(4.94, -6.53)]);
  kerbs.ribbon([point(4.94, -6.62), point(w - 4.94, -6.81)], 0.62, false);
  // Leave a continuous apron between the parking surface and building.
  brick.shape([point(-3.5, 10.2), point(38.22, 8.9), point(35, -5), point(30.74, -5),
    point(30.9, 5.79), point(-3.5, 6.91)]);
  walks.ribbon([point(-2.43, 8.48), point(35.5, 7.18), [-116.7, 32.1]], 2.12, false);
}

// The court facing Scope across Monticello. Use the long parking
// aisle as the local axis, with positive depth towards Brambleton.
export const northCourt = 408753397;
function arenaCourt({ pts, width }, { grass, brick, walks, brambleton }, kerbs, asphalt, mass) {
  const { point, length } = edgeFrame(pts[2], pts[3]);
  const half = width / 2, radius = 4.5;
  const [x, z] = pts[2], [u, v] = pts[3];
  const station = ([a, b]) => ((a - x) * (u - x) + (b - z) * (v - z)) / length;
  const west = station(pts[1]), east = station(pts[4]);
  // Sweep the inside and outside gutters around the two bends.
  // Leave the striped parking row on the building side open.
  const bend = (centre, side, offset) => Array.from({ length: 13 }, (_, j) => {
    const a = j * Math.PI / 24;
    return point(centre + side * (radius - (radius - offset) * Math.cos(a)),
      radius - (radius - offset) * Math.sin(a));
  });
  const inner = [], outer = [];
  for (const [centre, side, walk, road] of [[west, 1, 10.41, 17.58], [east, -1, 12.63, 18.78]]) {
    const drop = walk - 1.84, throat = road - 5.11;
    for (const [edge, offset] of [[inner, half], [outer, -half]]) {
      const turn = bend(centre, side, offset);
      const at = (d, flare = 0) => point(centre + side * (offset + Math.sign(offset) * flare), d);
      curb([at(drop), ...turn], kerbs, mass);
      // The dropped apron spans the full mapped walk. Widen the
      // throat only above it where the gutter turns onto Brambleton.
      const fan = Array.from({ length: 9 }, (_, j) => {
        const t = j / 8;
        return at(drop + (throat - drop) * t * (2 - t), 2.02 * t * t);
      });
      kerbs.ribbon(fan, 0.52, false);
      const bank = [at(road, 2.02), ...fan.reverse(), ...turn];
      edge.push(...(side > 0 ? bank : bank.reverse()));
    }
    const path = (a, b) => point(centre + a, walk + a * 0.04 + b);
    walks.shape([path(-4.55, -1.54), path(-2.84, -1.24), path(2.84, -1.24), path(4.55, -1.54),
      path(4.55, 1.54), path(2.84, 1.24), path(-2.84, 1.24), path(-4.55, 1.54)]);
  }
  asphalt.shape([...outer, ...inner.slice().reverse()]);
  // Round the grass along the inside of the aisle, clear of the
  // pedestrian crossings. The tree wells sit in the brick border.
  const left = bend(west, 1, half), right = bend(east, -1, half).reverse();
  curb([left.at(-1), right[0]], kerbs, mass);
  const start = point(west + 4.21, 7.92), end = point(east - 4.21, 9.94);
  const first = point(west + half, 6.95), last = point(east - half, 8.97);
  grass.shape([...left, ...right, last, end, start, first]);

  // Use the actual lawn corners as the limits of the paving between
  // the two driveways. Measure back from the walk towards the trees.
  const run = brambleton.runs.find(r => {
    const [a, b] = r.at(0, 0);
    return a === pts[1][0] && b === pts[1][1];
  });
  if (run) {
    const [a, b] = pts[1], c = Math.cos(run.turn), s = Math.sin(run.turn);
    const local = ([x, z]) => [(x - a) * c - (z - b) * s, (x - a) * s + (z - b) * c];
    const [l, near] = local(start), [r, far] = local(end);
    const [x0, d0] = local(first), [x1, d1] = local(last);
    const lawn = t => {
      if (t < l) return near + (d0 - near) * (l - t) / (l - x0);
      if (t > r) return far + (d1 - far) * (t - r) / (x1 - r);
      return near + (far - near) * (t - l) / (r - l);
    };
    const wells = brambleton.wellBorders.map(local)
      .filter(([t, d]) => t > l && t < r && d > lawn(t) && d < lawn(t) + 2.2);
    // Stop a half stone short of the curb centre on both returns.
    run.courtVerge = { l, r, lawn, wells, start: x0 + 0.25, end: x1 - 0.25 };
  }
  brick.shape([point(west - 6.9, 6.58), point(east + 9.53, 7.76), point(east + 9.47, 13.06),
    point(west - 6.95, 10.78)]);
  // Return the brick apron along Monticello, around the end of the
  // service court. Keep the entire ramp to the corner level.
  brick.shape([point(east + half, 8), point(east + half, -3.92), point(east + 6.04, -4.13),
    [-116.17, -73.58], [-116.39, -87.2], [-119.3, -91.42], point(east + half, 11.9)]);
  const island = [point(east + 3.34, 6.43), point(east + 3.34, 0.07),
    point(east + 3.93, -0.69), point(east + 5.53, -0.68), point(east + 6.92, 5.62),
    point(east + 6.48, 6.43)];
  grass.shape(island);
  kerbs.ribbon([...island, island[0]], 0.29, false);
}

function vergeStones(outline, mass) {
  // Joint the stones through both round ends. Use the bisector
  // at each corner so consecutive lengths have the same cut face.
  const normal = outline.map(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    const len = Math.hypot(u - x, v - z);
    return [(z - v) / len, (u - x) / len];
  });
  const edges = outline.map(([x, z], i) => {
    const [u, v] = normal[(i + normal.length - 1) % normal.length], [r, s] = normal[i];
    const k = 1 / (1 + u * r + v * s);
    return d => [x + (u + r) * k * d, z + (v + s) * k * d];
  });
  for (let i = 0; i < edges.length; i++) {
    const start = edges[i], end = edges[(i + 1) % edges.length];
    const [x, z] = start(0), [u, v] = end(0);
    const count = Math.max(1, Math.round(Math.hypot(x - u, z - v) / 1.25));
    const point = (t, d) => {
      const [l, m] = start(d), [r, n] = end(d);
      return [l + (r - l) * t / count, m + (n - m) * t / count];
    };
    for (let j = 0; j < count; j++) {
      const block = (k, d) => [point(j + k, -d), point(j + 1 - k, -d),
        point(j + 1 - k, d), point(j + k, d)];
      mass.loft(block(0.004, 0.13), block(0.015, 0.116), 0, 0.024, FRONTAGE.cornice, { cap: true });
    }
  }
}

// The Monticello walk and the podium diverge below the south forks.
// Follow both edges, breaking the low verge at each paved connection.
// The long street side has a narrow, flush border of sawn stone.
export function arenaGardens(grass, shrubs, mass, shadows, street) {
  vergeStones(stairLawn, mass);
  for (const [a, b, outerA, outerB, wallA, wallB] of [
    [-78.2, -67.4, -89.67, -89.83, -84.46, -84.6],
    [-64.6, -40.8, -89.88, -90.27, -84.63, -84.97],
    [-38, -21.4, -90.19, -89.75, -84.99, -84.74],
    [-18.6, 4.12, -89.67, -89.01, -84.8, -80.36],
    [8.25, 43.9, -88.94, -87.32, -80.98, -73.12],
  ]) {
    const at = (z, across) => {
      const t = (z - a) / (b - a);
      const outer = outerA + (outerB - outerA) * t;
      const wall = wallA + (wallB - wallA) * t;
      return [outer + across * (wall - outer), z];
    };
    // Turn the turf back towards the podium around each landing.
    // Measure across the tapered verge so the two edges stay parallel
    // to the walk and to the splay of the south wall respectively.
    const end = (station, sign) => {
      const turn = Array.from({ length: 9 }, (_, i) => {
        const t = i * Math.PI / 16;
        return at(station + sign * 2.28 * (1 - Math.sin(t)), 0.39 * (1 - Math.cos(t)));
      });
      return [...turn, at(station, 0.88), at(station + sign * 0.62, 1)];
    };
    const outline = [...end(a, 1), ...end(b, -1).reverse()];
    grass.shape(outline);
    vergeStones(outline, mass);
    // Stagger two rows along the podium, tapering the canopy down at
    // each opening. Keep the entire outer half clear to the sidewalk.
    const count = Math.round((b - a - 2) / 1.18);
    for (let j = 0; j < count; j++) {
      const z = a + 1 + (b - a - 2) * (j + 0.5) / count;
      const h = (0.39 + 0.08 * Math.cos(z * 0.56)) * (j === 0 || j === count - 1 ? 0.74 : 1);
      for (const row of [0, 1]) {
        const station = z + row * 0.4;
        const [x] = at(station, row ? 0.65 : 0.81);
        const rise = h * (row ? 0.73 : 1);
        const crown = new IcosahedronGeometry(1, 1).rotateY(2.3 * j + row)
          .scale(row ? 0.62 : 0.75, rise, 0.84);
        shrubs.add(crown, x, street + rise * 0.71, station);
        shadows.pad(x, street, station, 0.96, 1.22, 0, 0.64, 0.58);
      }
    }
  }
}

function arenaVerge({ walks, landings, downtown }, north, south) {
  // Project the three openings between the lawns back to the sawn
  // walk. Follow the change of direction opposite the middle bay.
  const { pts, width: pathWidth } = plan.paths.find(path => path.id === 400696218);
  const inside = [1, 2].map(i => {
    const { point, length } = edgeFrame(pts[i], pts[i + 1]);
    return [point(0, pathWidth / 2), point(length, pathWidth / 2)];
  });
  const walkEdge = z => {
    const [[x, a], [u, b]] = z < pts[2][1] ? inside[0] : inside[1];
    return x + (u - x) * (z - a) / (b - a);
  };
  // Fit the last flags to the granite plinth, including the slight
  // changes of direction within the middle and southern landings.
  const { xAt } = westRim(PLAZA.ring);
  const plinth = z => xAt(z) - 0.225;
  for (const z of [-66, -39.4, -20]) {
    const length = plinth(z) - walkEdge(z);
    // Fan the first two courses around the lawn corners. The brick
    // margin stays the same width right up to the through sidewalk.
    const at = (t, d) => {
      const station = z - d * (1 + 0.84 * Math.max(0, 1 - t / 2.84) ** 2);
      const x = walkEdge(station);
      return [x + (plinth(station) - x) * t / length, station];
    };
    landings.push({ length, width: 2.12, at });
  }
  // Wrap the last lawn with a scored return along the splayed wall.
  // Cut the two ends to the mapped walk as it turns towards Bute.
  function tie(i, z) {
    const { point } = edgeFrame(pts[i], pts[i + 1]);
    const [x, y] = point(0, pathWidth / 2), [u, v] = point(1, pathWidth / 2);
    const slope = (u - x) / (v - y);
    return { pos: [x + (z - y) * slope, z], cut: -slope };
  }
  const start = tie(3, 6.14), end = tie(5, 45.64);
  const first = downtown.length;
  panels(downtown, [start.pos, [-81.1, 6.14], [-79.85, 7.4], [-77.8, 16.4],
    [-71.99, 43.68], [-73.1, 45.64], end.pos], 1.82);
  downtown[first].startCut = start.cut;
  downtown.at(-1).endCut = end.cut;

  // Cut the first course square to the last riser. Rotate the joints
  // through the walk, straightening them before the flush granite sill.
  const { width, clearance } = northStair;
  const { point, length } = northAxis(PLAZA);
  const toe = d => point(length - clearance, d);
  const [startX] = toe(0);
  const run = startX - north[0], throat = south[1] - north[1];
  const at = (t, d) => {
    const [x, z] = toe(d);
    const v = Math.min(1, t / (run - 1.25));
    const blend = v * v * (3 - 2 * v);
    const sill = (north[1] + south[1]) / 2 + throat * d / width;
    // Flare the two wings into the through walk, then hold the
    // curb width for the full depth of the rounded returns.
    const flare = d * 0.22 * Math.sin(Math.PI * v) ** 2;
    return [x - t + (startX - x) * blend, z + blend * (sill - z) + flare];
  };
  landings.push({ length: run, width, files: 3, at });
  const wing = side => Array.from({ length: 13 }, (_, i) => at(run * i / 12, side * width / 2));
  walks.shape([...wing(-1), ...wing(1).reverse()]);
}

// Across from Scope the sidewalk and the building are slightly skewed.
// Fan the scored granite from the two door bays into the through walk.
// The grass follows the narrowing roadway, leaving a brick header on
// both sides and a full break at each apron.
function courtWalk({ landings }, court, turf, mass) {
  const { ring } = building(407402277);
  const front = edgeFrame(ring[4], ring[6]);
  const { pts, width } = plan.paths.find(p => p.id === 392769146);
  const walk = edgeFrame(pts[1], pts[2]);
  const edge = z => walk.point((z - pts[1][1]) * walk.length / (pts[2][1] - pts[1][1]), -width / 2);
  const centres = [1.5, 13.5].map(i => front.point(front.length * i / 15));
  for (const [x, z] of centres) {
    const length = edge(z)[0] - x - 0.2;
    landings.push({ length, width: 3.12, at(t, d) {
      const u = t / length, v = z + d * (1.64 - 0.64 * u);
      const [a, b] = edge(v);
      return [a + u * (x + 0.2 - a), b + u * (v - b)];
    } });
  }
  const curb = z => {
    const i = court.findIndex(p => p[1] >= z);
    const [x, a] = court[i - 1], [u, b] = court[i];
    return x + (u - x) * (z - a) / (b - a);
  };
  for (const [a, b] of [[-78.84, centres[0][1] - 3.32], [centres[0][1] + 3.32, centres[1][1] - 3.32]]) {
    const line = [a, ...court.map(p => p[1]).filter(z => z > a && z < b), b];
    const side = z => edge(z)[0] + width + 0.28;
    const tip = (z, sign) => Array.from({ length: 13 }, (_, i) => {
      const t = Math.PI * i / 12, v = z - sign * 0.93 * Math.sin(t);
      const left = side(v), right = curb(v) - 0.55;
      return [(left + right + sign * (left - right) * Math.cos(t)) / 2, v];
    });
    const outline = [...tip(a, 1), ...line.slice(1, -1).map(z => [curb(z) - 0.55, z]),
      ...tip(b, -1), ...line.slice(1, -1).reverse().map(z => [side(z), z])];
    turf.shape(outline);
    vergeStones(outline, mass);
  }
}

function scopeCorner(roads, avenues, kerbs, asphalt, mass, turf) {
  const { brick } = avenues;
  const north = [-95.17, -85.22], south = [-95.17, -81.04];
  arenaVerge(avenues, north, south);
  const street = roads.find(r => r.id === 1379124914);
  const west = [], east = [];
  for (let i = 1; i < street.pts.length; i++) {
    const [x, z] = street.pts[i - 1], [u, v] = street.pts[i];
    const steps = Math.ceil((v - z) / 1.5);
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
      const t = j / steps, station = z + (v - z) * t, centre = x + (u - x) * t;
      const half = arenaHalfWidth(street, station);
      west.push([centre - half, station]);
      east.push([centre + half, station]);
    }
  }
  asphalt.shape([...east, ...west.slice().reverse()]);
  // The west edge opens out into Bute. Keep the entire Brambleton
  // crosswalk and the landing of the north stairs flush.
  // Form a continuous, flush concrete fan from the stair to the
  // gutter. Both wings share the actual inside edge of the granite.
  // Keep the asphalt on the through line, outside the two curves.
  const cornerReturn = ([x, z], sign) => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 24;
    return [x + 1.25 * (1 - Math.cos(a)), z + sign * 1.68 * (1 - Math.sin(a))];
  });
  const left = cornerReturn(north, -1), right = cornerReturn(south, 1).reverse();
  const before = [[-95.18, -90.6], ...left];
  const after = [...right, [-95.14, -49.93], [-95.14, -20.39], ...east];
  const rim = [...before, ...after];
  const lip = [before[0], left[0], right.at(-1), ...after.slice(right.length, after.indexOf(east[0]) + 1)];
  asphalt.shape([...lip, ...lip.map(([x, z]) => [x - 0.76, z]).reverse()]);
  avenues.walks.shape([...left, ...right]);
  kerbs.ribbon([left[0], right.at(-1)], 0.88, false);
  // Follow the same taper along the courthouse. Terminate at the
  // tangent to the Bute return and below the Brambleton crossing.
  const court = [[-112.74, -88.7], [-112.7, -49.93], [-112.69, -20.39],
    ...west.filter(([, z]) => z < 38.5), [-112.44, 38.77]];
  kerbs.ribbon(court, 0.68, false);
  // Use the same cut granite on both sidewalks down to the Bute
  // returns. Only the stair landing interrupts the raised edge.
  for (const [line, side] of [[court, -1], [before, 1], [after, 1]]) {
    const stations = line.map(([x, z], i) => {
      const [a, b] = line[Math.max(0, i - 1)], [u, v] = line[Math.min(i + 1, line.length - 1)];
      const span = Math.hypot(v - b, u - a);
      return d => [x + side * d * (v - b) / span, z - side * d * (u - a) / span];
    });
    sidewalkCurb(mass, stations, 0.32, line === after, line === before);
    avenues.borders.push({ stations, width: 0.32 });
    // Use the same cross sections for the dished gutter so the
    // stone lip meets the curb face through both tapers.
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      const [x, z] = a(0), [u, v] = b(0);
      const count = Math.max(1, Math.round(Math.hypot(u - x, v - z) / 2.4));
      const at = (t, d) => {
        const [l, m] = a(-d), [r, n] = b(-d);
        return [l + (r - l) * t / count, m + (n - m) * t / count];
      };
      for (let j = 0; j < count; j++) {
        const strip = (l, r) => {
          const ring = [at(j + 0.003, r), at(j + 0.003, l), at(j + 0.997, l), at(j + 0.997, r)];
          return side > 0 ? ring : ring.reverse();
        };
        // Broaden the channel into the asphalt. A low road-side
        // bevel and steeper curb-side return leave a recessed invert.
        // Taper at the stair cut so the landing stays level.
        const scale = line === court ? 1 : Math.min(1, Math.abs((z + v) / 2 + 83.13) / 4);
        mass.loft(strip(0, 0.46 * scale), strip(0, 0.41 * scale), 0, 0.01, FRONTAGE.roofs[1], { cap: true });
        mass.loft(strip(0.23 * scale, 0.41 * scale), strip(0.37 * scale, 0.41 * scale),
          0.01, 0.018, FRONTAGE.roofs[2], { cap: true });
        mass.loft(strip(0, 0.18 * scale), strip(0, 0.034), 0.01, 0.043 * scale, FRONTAGE.roofs[2], { cap: true });
      }
    }
  }
  kerbs.ribbon([court.at(-1), ...west.filter(([, z]) => z > 38.77)], 0.83, false);
  brick.shape([...court, [-117.7, 40], [-116.08, 26], [-116.43, -87.18]]);
  brick.shape([[-119.8, -69.89], [-116.37, -70], [-116.08, 26],
    [-119.3, 36.4], [-124.7, 36.72], [-124.8, 28.31], [-120.3, 27.31]]);
  courtWalk(avenues, court, turf, mass);
  const turn = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return [-112.74 - 4.61 * t * t, -93.61 + 4.91 * (1 - t) ** 2 + 1.31 * t * t];
  });
  asphalt.shape([[-112.58, -93.85], ...turn]);
  kerbs.ribbon(turn, 0.69, false);
  for (const run of [before, after]) kerbs.ribbon(run, 0.88, false);
  const corner = [-95.18, -98.26];
  for (const [layer, lip] of [[kerbs, 0.36], [asphalt, 0]]) {
    const arc = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return [corner[0] + 5.2 * t * t + lip, corner[1] + 5.35 * (1 - t) ** 2 - 1.26 * t * t + lip];
    });
    layer.shape([corner, ...arc]);
  }

  // Round the south side of the service mouth into Monticello.
  // Keep the entire curve level with the crossing and the stair landing.
  const drive = roads.find(r => r.id === westDrive);
  const mouth = edgeFrame(drive.pts.at(-1), drive.pts.at(-2));
  const start = rim[0], end = mouth.point(11.3, -drive.width / 2);
  const tangent = start[0], bend = end[1] + (tangent - end[0]) *
    (drive.pts.at(-2)[1] - drive.pts.at(-1)[1]) / (drive.pts.at(-2)[0] - drive.pts.at(-1)[0]);
  const arc = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return [tangent + (end[0] - tangent) * t * t,
      bend + (start[1] - bend) * (1 - t) ** 2 + (end[1] - bend) * t * t];
  });
  asphalt.shape([[tangent - 0.4, start[1]], ...arc, [end[0], end[1] - 0.42], [tangent - 0.4, bend - 0.42]]);
  kerbs.ribbon(arc, 0.74, false);

  // The sawn walk passes through the brick apron. Its cross bands
  // reach the podium wall and widen into the foot of the stairs.
  brick.shape([...rim, [-88.2, 45.44], [-89.2, 30], [-90.1, 6], [-91.4, -39], [-90.45, -90.6]]);
  brick.shape([[-90.4, -89], [-83.55, -89], [-83.55, -82.5], [-84.1, -39.4],
    [-84.1, -28.6], [-83.8, -20], [-82.95, -12.3], [-76.2, 16.4],
    [-70.17, 45.4], [-69.7, 48], [-87.85, 50.7], [-90.9, 16.4], [-92.45, -39]]);
}

// Bring the parking aisle through the open pickup roof. The two
// round-ended islands protect the columns but break at the lot walk.
function pickupLane(mass, asphalt, { walks, borders, landings }, { colliders, shadows, street }, ring, at) {
  const { wall, postDepth, posts } = pressCanopy(mass, ring);
  for (const t of posts) {
    const [x, z] = wall.point(t, postDepth);
    colliders.push({ name: 'post', minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 });
    shadows.disc(x, street, z, 0.52, 0.86, 0.68);
  }

  // Sweep in beyond the last stall, and merge back into the north
  // drive before parking resumes. The wall-side path widens at the door.
  const approach = [at(-6.56, 49.81), ...bend(at(-6.56, 54.44), at(-6.56, 57.7), at(-5.42, 59.28)),
    ...bend(at(-5.42, 59.28), at(-4.82, 60.12), at(-4.82, 61.73)).slice(1), at(-4.82, 65.52)];
  const exit = [at(-4.82, 67.96), ...bend(at(-4.82, 70.1), at(-4.82, 72.21), at(-6.08, 73.92)),
    ...bend(at(-6.08, 73.92), at(-7.14, 75.36), at(-7.26, 77.86)).slice(1)];
  asphalt.shape([at(-16.3, 50.12), at(-8.03, 50.12), ...approach, ...exit,
    at(-10.26, 77.86), at(-16.48, 69.19)]);
  for (const edge of [approach, exit]) driveCurb(mass, borders, edge, 1);
  walks.shape([...approach, ...exit, at(-2, 77.86), at(-2, 72.73), at(0.21, 71.38),
    at(0.08, 59.67), at(-3.38, 58.61), at(-3.38, 49.81)]);

  for (const [gap, tip, side] of [[65.52, 60.53, -1], [67.96, 70.77, 1]]) {
    const shoulder = tip - side * 1.04;
    const rim = [at(-12.36, gap), ...bend(at(-12.36, shoulder), at(-12.36, tip), at(-11.31, tip)),
      ...bend(at(-11.31, tip), at(-10.26, tip), at(-10.26, shoulder)).slice(1), at(-10.26, gap)];
    walks.shape(rim);
    driveCurb(mass, borders, rim, side);
  }
  landings.push({ length: 12.46, width: 2.16, files: 2, at: (t, d) => at(t - 12.36, 66.74 - d) });
  for (const [a, b] of [[61.73, 65.66], [67.82, 70.1]]) {
    landings.push({ length: b - a, width: 4.82, files: 3, at: (t, d) => at(-2.41 + d, a + t) });
  }
}

// Turn the sidewalk around the last parking bay, then tuck the
// service apron into the two steps of the low wing.
function pressReturn(mass, asphalt, { walks, borders, landings }, at) {
  const lip = [at(-1.84, 78), ...bend(at(-1.84, 93.8), at(-1.84, 95.4), at(-3.44, 95.4)),
    at(-7.81, 95.4)];
  const apron = [...bend(at(-1.84, 99.83), at(4.94, 99.83), at(4.94, 106.52)),
    ...bend(at(4.94, 121.56), at(4.94, 124.42), at(2.08, 124.42)), at(-5.32, 124.42)];
  driveCurb(mass, borders, lip, 1);
  driveCurb(mass, borders, apron, 1);
  asphalt.shape([at(-11.56, 95.4), at(-1.84, 95.4), ...apron, at(-13.5, 124.42)]);
  walks.shape([at(-1.84, 77.86), ...apron, at(-5.32, 125.86),
    at(10, 125.86), at(8.39, 108.34), at(12.1, 107.79), at(11.37, 96.58), at(1.36, 97.23), at(0.43, 77.86)]);
  landings.push({ length: 16, width: 2.24, files: 2, at: (t, d) => at(-0.72 + d, 78 + t) });
  landings.push({ length: 9.64, width: 6.12, files: 3, at: (t, d) => at(8 + d, 98.03 + t) });
  landings.push({ length: 13.22, width: 3.48, files: 2, at: (t, d) => at(6.68 + d, 108.34 + t) });
}

// Measure across the Brambleton facade and back towards the press hall.
export const pressAisle = 400665821;
function pressCourt(roads, avenues, kerbs, asphalt, mass, gardens) {
  const { brick, grass, walks, landings } = avenues;
  const { ring } = building(407403104);
  const { point, length } = edgeFrame(ring[10], ring[11]);
  const at = (x, d) => point(x, -d);
  const { pts, width } = roads.find(r => r.id === pressAisle);
  const bend = [pts[4], at(-10.84, 75.96), at(-12.26, 74.39), at(-14.68, 72.67),
    at(-15.96, 71.14), at(-16.48, 69.19), pts[6]];
  asphalt.ribbon([...pts.slice(0, 4), ...bend, ...pts.slice(7)], width);
  pickupLane(mass, asphalt, avenues, gardens, ring, at);
  pressReturn(mass, asphalt, avenues, at);
  brick.shape([at(0, 37.89), at(0.08, 61.71), at(-12.9, 61.7), at(-12.9, 50.12), at(-6.76, 48.3)]);
  walks.ribbon([at(-4.98, 39.03), at(-5.03, 41.5), at(-5.03, 51.25)], 2.4, false);
  grass.shape([at(-0.4, 25.18), at(-1.84, 25.18), at(-3.38, 39.42),
    at(-3.38, 57.83), at(-2.64, 58.59), at(-0.4, 58.59)]);
  curb([at(-6.82, 37.14), at(-6.82, 48.27), at(-7.12, 49.11), at(-7.83, 49.66),
    at(-12.58, 49.54)], kerbs, mass);
  // Finish the split in the service loop around a tapered island,
  // with a level crossing from the covered lane to the back lot.
  const island = [[-21.33, 73.37], [-19.98, 71.55], [-19.62, 71.39], [-19.14, 71.62],
    [-17.52, 73.87], [-17.72, 74.27], [-21.02, 73.95]].map(p => at(...p));
  grass.shape(island);
  curb([...island, island[0]], kerbs, mass);
  // Round off the two leftover wedges against the diagonal aisle.
  // Leave both banks of the through walk clear of the raised noses.
  const verges = [
    [[-31.1, 58.95], [-21.42, 58.73], [-20.89, 59.02], [-20.81, 59.58],
      [-24.21, 64.43], [-25.08, 64.96], [-31.37, 64.76]],
    [[-31.64, 68.39], [-27.86, 68.55], [-27.56, 68.84], [-27.61, 69.29],
      [-30.05, 72.83], [-30.72, 73.1], [-31.82, 73.08]],
  ];
  for (const outline of verges) {
    const rim = outline.map(p => at(...p));
    grass.shape(rim);
    curb([...rim, rim[0]], kerbs, mass);
  }
  // Carry the walk through the gap between the two mapped lots.
  // The aisle on its south side ends short of Magazine Lane.
  const link = [at(0.1, 66.74), at(-25.4, 66.74), at(-34, 66.37), at(-51.9, 64.46)];
  walks.ribbon(link, 2.16, false);
  grass.shape([at(-32.9, 64.34), at(-51.61, 62.17), at(-51.02, 66.83), at(-32.34, 69.41)]);
  for (const d of [-2.06, 2.06]) {
    curb([at(-34, 66.37 + d), at(-51.36, 64.53 + d)], kerbs, mass);
  }
  grass.shape([at(-49.53, 50.62), at(-50.77, 50.87), at(-51.54, 58.72),
    at(-49.55, 59.01), at(-48.93, 58.16), at(-48.4, 51.88)]);
  curb([at(-49.53, 50.62), at(-48.56, 51.09), at(-48.2, 52.14),
    at(-48.86, 58.13), at(-49.43, 58.98), at(-50.61, 59.19)], kerbs, mass);
  // A continuous walk down the Voss side, set back from both crossings.
  const side = edgeFrame(ring[13], ring[14]);
  walks.shape([side.point(0), side.point(0, 1.84), side.point(side.length, 1.84), ring[14]]);
  curb([side.point(3.98, 1.88), side.point(side.length - 12.16, 1.88)], kerbs, mass);
  walks.shape([at(length, 0), at(length + 1.71, -0.72), at(length + 2.35, 33.24),
    side.point(0, 1.84), ring[13], ring[12]]);
  // Join the recessed entrance to the through walk without narrowing it.
  walks.shape([at(length, 0), at(length, -3.52), at(0, -2.79), at(0, 0)]);
  walks.shape([at(0.94, -1.92), at(0.94, 2.88), at(-1.69, 18.28),
    at(-1.54, 22.55), at(-4.45, 22.55), at(-1.71, -1.92)]);
  // Fan the apron between the straight limestone face and the skew
  // back edge of the surveyed walk. Keep the door sill square to the wall.
  const { pts: path, width: span } = plan.paths.find(p => p.id === 400665834);
  const walk = edgeFrame(path[0], path[1]);
  const [x0, z0] = ring[10];
  const u = (ring[11][0] - x0) / length, v = (ring[11][1] - z0) / length;
  const project = ([x, z]) => [(x - x0) * u + (z - z0) * v, (x - x0) * v - (z - z0) * u];
  const [a, h] = project(walk.point(walk.length, span / 2));
  const [b, k] = project(walk.point(0, span / 2));
  const depth = s => h + (k - h) * (s - a) / (b - a);
  const { cornerCut, half, depth: recess } = pressEntry;
  const corner = length * cornerCut, mid = (length + corner) / 2;
  for (const [start, end] of [[corner, mid - half], [mid + half, length]]) {
    landings.push({ length: end - start, width: 2, files: 1,
      at: (t, d) => point(start + t, (0.5 + d / 2) * depth(start + t)) });
  }
  walks.ribbon([at(mid, recess), at(mid, -3.29)], half * 2, false);
  const run = depth(mid) + recess;
  landings.push({ length: run, width: half * 2, files: 3,
    at: (t, d) => point(mid - d, -recess + t * (depth(mid - d) + recess) / run) });

  // Bring the asphalt up to a continuous concrete gutter beneath the
  // jointed curb. Sweep into the dropped ends at Voss and the drive.
  const toe = (t, d) => walk.point(t, -span / 2 - d);
  const drive = walk.length + 7.6;
  const edge = [[-1.48, 0], [-0.56, 0.21], [0, 0.38], [0.84, 0.56], [2.3, 0.62],
    [walk.length - 0.3, 0.62], [walk.length + 2, 0.51], [walk.length + 4, 0.32],
    [walk.length + 5.5, 0.12], [drive, 0]];
  const lip = edge.map(([t, d]) => toe(t, d));
  kerbs.shape(lip);
  asphalt.shape([...lip, toe(drive, 2.3), toe(-1.48, 2.3)]);
}

// Between the two stone fronts the parking aisle crosses the public
// walk on a skew. Measure along it from the sidewalk, positive offsets
// towards the press building. Keep the two rows of cars on their lots.
function pressEntrance(roads, { walks, brick, grass, borders }, kerbs, asphalt, mass) {
  const { pts, width } = roads.find(r => r.id === 400665824);
  const at = edgeFrame(pts.at(-2), pts.at(-3)).point;
  const half = width / 2;
  const round = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return at(...a.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[j] + t * t * c[j]));
  });
  // Turn in from the avenue before the first parking stalls. Both
  // verges sweep behind the existing tree wells, past the driveway.
  const east = [...round([1.54, -half], [3.07, -half], [4.52, -3.94]),
    ...round([4.52, -3.94], [6.28, -4.84], [6.28, -6.36]).slice(1), at(6.28, -8.44)];
  const west = [...round([0.8, half], [2.09, half], [3.29, 3.89]),
    ...round([3.29, 3.89], [4.49, 4.78], [4.49, 6.23]).slice(1), at(4.49, 8.3)];
  for (const [edge, end] of [[east, -8.44], [west, 8.3]]) {
    asphalt.shape([...edge, at(8.25, end), at(8.25, 0), at(0, 0)]);
    kerbs.ribbon(edge.slice(0, 5), 0.44, false);
    curb(edge.slice(4), kerbs, mass);
  }
  brick.shape([at(-2.27, 10.67), at(0.62, -12.69), at(7.05, -12.69), ...east.slice().reverse(),
    ...west, at(5.1, 10.67)]);
  grass.shape([at(2.68, -5.24), at(3.43, -10.08), at(5.9, -10.08), at(5.9, -6.06),
    at(5.48, -5.22), at(4.38, -4.45)]);
  grass.shape([at(0.95, 6.13), at(0.68, 8.46), at(4.23, 8.46), at(4.23, 6.28),
    at(3.67, 5.14), at(2.66, 4.64)]);
  walks.shape([at(-1.54, 3.92), at(-0.79, -3.92), at(1.81, -3.92),
    at(1.17, -2.4), at(0.72, 2.39), at(0.81, 3.92)]);

  // Wrap the heads of the bays with a continuous footway to the
  // back wing. Stop the raised curb before the drive at the far end.
  const edge = [[6.28, -8.44], [27.3, -8.68], [30.55, -8.69], [47.6, -8.81]];
  const stations = edge.map(([t, d]) => offset => at(t, d - offset));
  sidewalkCurb(mass, stations, 0.29);
  borders.push({ stations, width: 0.29 });
  brick.shape([at(3, -12.73), at(3, -8.41), ...stations.map(p => p(0)), at(49.06, -8.8),
    at(49.2, -11.87), at(28.36, -11.22), at(28.36, -12.36)]);
  walks.shape([at(1.7, -12.42), at(2.56, -10.04), at(27.26, -9.91), at(29.33, -9.38),
    at(48.99, -9.6), at(49.03, -11.52), at(29.39, -11.06), at(27.44, -11.87)]);
}

// At the annex the west edge of Magazine Lane reaches the wall.
// Return the concrete walk over the road bed, narrowing the one-way
// approach gently and lowering the last curb before the crossing.
function magazineWalk(roads, { walks, landings, bars, crossingBed }, kerbs, asphalt, mass) {
  const { pts } = roads.find(r => r.id === 20606803);
  const lane = edgeFrame(pts.at(-2), pts.at(-3)).point;
  // The westbound gutter used to stop square at the last full slab.
  // Sweep its outer edge from the avenue into the narrower one-way
  // lane. Both ends of the crossing stay at the level of the asphalt.
  const turn = [lane(-2.47, 8.1), lane(-2.23, 5.64),
    ...bend(lane(-2.11, 4.39), lane(-1.89, 2.06), lane(-.58, 1.82)), lane(1.58, 1.92)];
  kerbs.ribbon(turn, .46, false);
  asphalt.shape([...turn, lane(1.58, 0), lane(-4.1, 0), lane(-4.1, 8.1)]);
  walks.shape([...turn, lane(1.58, 3.63), lane(.2, 4.18), lane(-.32, 8.1)]);
  // The mapped crossing has a node at the lane centre. Paint one
  // continuous run, square to the curb and clear of the two aprons.
  // Square off the round end of the eastern footpath before the paint.
  const crossing = edgeFrame(lane(0.39, -2.78), lane(-0.47, 4.08)).point;
  const paint = [crossing(1.23), crossing(4.82)];
  walks.ribbon([crossing(-0.12), crossing(1.23)], 2.4, false);
  landings.push({ length: 1.23, width: 2.4, at: crossing });
  // Shorten the last flag on the road side to clear the rounded corner.
  landings.push({ length: 1.94, width: 2.4, at(t, d) {
    const trim = Math.max(0, -d - 0.68);
    return crossing(6.92 - t * (1 - trim / 1.94), -d);
  } });
  crossingBed.ribbon(paint, 2.4, false);
  bars.stripes(paint, 2.4, 0.46, 0.46);
  const profile = [[1.58, 1.92], [8, 1.86], [24, 1.71], [39.88, 1.5],
    [43.12, 1.69], [45.4, 2.28], [48.35, 3.37], [50.72, 3.72]];
  const stations = profile.map(([t, d]) => offset => lane(t, d + offset));
  // The original road covers most of the tapered channel. Draw its
  // concrete on the same layer as the walk, below the upright stones.
  const gutter = stations.slice(0, 6);
  walks.shape([...gutter.map(at => at(-.34)), ...gutter.map(at => at(.04)).reverse()]);
  asphalt.shape([...gutter.map(at => at(-.34)), lane(45.4, 0), lane(1.58, 0)]);
  walks.shape([lane(-1.62, 4.12), lane(-1.52, 2.76), lane(-1.42, 2.48), lane(-1.14, 2.18),
    lane(-0.72, 2.04), lane(0.34, 1.96), ...stations.map(p => p(0)),
    lane(50.72, 4.22), lane(43.22, 4.22), lane(1.17, 3.86)]);
  sidewalkCurb(mass, stations, 0.26);
  const { ring } = building(407402895);
  // Fit each file of slabs between the back of the kerb and the skew
  // wall. End the brick course where the kerb flares into the next lot.
  const wall = edgeFrame(ring[1], ring[0]);
  for (let i = 1; i <= 4; i++) {
    const start = profile[i - 1][0], length = profile[i][0] - start;
    const a = stations[i - 1](0.26), b = stations[i](0.26);
    landings.push({ length, width: 1.45, at(t, d) {
      const back = wall.point(start + t - 1.16, -0.04);
      return a.map((v, k) => {
        const kerb = v + (b[k] - v) * t / length;
        return kerb + (back[k] - kerb) * (0.5 + d / 1.45);
      });
    } });
  }
  const front = edgeFrame(ring[1], ring[2]).point;
  walks.shape([front(0, -0.07), front(23.15, -0.07), front(24.38, 1.24), front(0.24, 1.64)]);
  // Splay the landing to match the two reveals of the recessed doors.
  const { left, right, depth, splay } = annexEntry;
  const width = right - left;
  walks.shape([front(left, .77), front(left), front(left + splay, -depth),
    front(right - splay, -depth), front(right), front(right, .77)]);
  landings.push({ length: depth + .26, width, files: 2, at(t, d) {
    const inset = Math.max(0, t - .26) * splay / depth;
    return front((left + right) / 2 - d * (1 - 2 * inset / width), .26 - t);
  } });
}

// Round the mouths of Voss, the former press drive, Magazine Lane,
// the two church drives and Posey Lane. Work in the street directions
// so each kerb meets the avenue tangentially, even at an oblique angle.
function avenueCorners(roads, kerbs, asphalt) {
  const unit = ([x, z], [u, v]) => {
    const length = Math.hypot(u - x, v - z);
    return [(u - x) / length, (v - z) / length];
  };
  const road = id => roads.find(r => r.id === id);
  const west = road(1070277178), east = road(1360818082);
  const westbound = [...west.pts, ...road(555942059).pts.slice(1)];
  const eastbound = [...east.pts, ...road(1360818083).pts.slice(1), ...road(20606327).pts.slice(1)];
  function mouth(drive, line, width, junction, next, radius) {
    const p = drive.pts.at(junction);
    const i = line.findIndex(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 0.1);
    if (i < 1 || i === line.length - 1) return;
    const [a, b] = unit(p, drive.pts.at(next));
    for (const side of [-1, 1]) {
      const [u, v] = unit(p, line[i + side]), sine = Math.abs(u * b - v * a);
      const at = (t, d) => [p[0] + u * t + a * d, p[1] + v * t + b * d];
      const t = drive.width / (2 * sine), d = width / (2 * sine);
      for (const [layer, inset] of [[kerbs, 0.35], [asphalt, 0]]) {
        const arc = Array.from({ length: 11 }, (_, j) => {
          const angle = j * Math.PI / 20, r = radius - inset;
          return at(t + radius - r * Math.cos(angle), d + radius - r * Math.sin(angle));
        });
        layer.shape([at(t, d), ...arc]);
      }
    }
  }
  for (const id of [20608935, 400665824, 20606803]) {
    const drive = road(id);
    mouth(drive, westbound, west.width, -1, -2, drive.kind === 'service' ? 1.43 : 2.54);
  }
  for (const id of [400696232, 400696233]) mouth(road(id), eastbound, east.width, 0, 1, 1.43);
  // Posey's last link crosses the median, one node past the south curb.
  mouth(road(20601335), eastbound, east.width, -2, -3, 4.55);
}

// Slot inlets along the two-metre gutter pours behind each refuge.
// Keep the grates between the sloped lip and the yellow edge stripe.
function refugeDrain(mass, { shadows, street }, a, b) {
  const { point, length } = edgeFrame(a, b);
  const start = length / 2 - .54;
  const strip = (l, r, inner, outer) => [point(start + l, outer), point(start + r, outer),
    point(start + r, inner), point(start + l, inner)];
  const frame = d => strip(-d, 1.08 + d, .265 - d, .445 + d);
  mass.loft(frame(0), frame(-.008), .005, .022, FRONTAGE.slate, { cap: true });
  const recess = strip(.038, 1.042, .289, .421);
  mass.loft(recess, recess, .022, .024, FRONTAGE.tires, { cap: true });
  for (let i = 1; i < 16; i++) {
    const x = .038 + i * 1.004 / 16;
    mass.loft(strip(x - .017, x + .017, .284, .426), strip(x - .012, x + .012, .284, .426),
      .022, .03, FRONTAGE.roofs[1], { cap: true });
  }
  shadows.patch(0, street, 0, 0, [[frame(0), .54], [frame(.044), 0]], .013);
}

// Scored stone caps follow the actual kerb sections all the way to
// the lawn. Turn the longitudinal joint with the tapered approaches.
function refugeCaps(left, right, landings) {
  for (const east of [false, true]) {
    const cap = line => east ? line.slice(-9).reverse() : line.slice(0, 9);
    const north = cap(left), south = cap(right);
    const cuts = [];
    for (let i = 2; i <= 8; i++) {
      const edge = edgeFrame(north[i], south[i]);
      const centre = edge.point(edge.length / 2);
      const prev = cuts.at(-1);
      const length = prev ? prev.length + edgeFrame(prev.centre, centre).length : 0;
      cuts.push({ centre, length, at: d => edge.point(edge.length / 2 + (east ? d : -d) * (edge.length - .25) / 3) });
    }
    landings.push({ length: cuts.at(-1).length, width: 3, files: 2, at(t, d) {
      const i = cuts.findIndex((p, j) => j && p.length >= t - .00001);
      const a = cuts[i - 1], b = cuts[i], u = (t - a.length) / (b.length - a.length);
      const [x, z] = a.at(d), [v, w] = b.at(d);
      return [x + (v - x) * u, z + (w - z) * u];
    } });
  }
}

// The two carriageways diverge slightly in front of Scope. Wrap
// both ends of the divider with asphalt right up to the rounded
// kerb, and keep the channel inside the yellow edge lines.
function dividerEnds(left, right, asphalt, walks) {
  for (const end of [false, true]) {
    const nose = line => end ? line.slice(-7) : line.slice(0, 7).reverse();
    const a = nose(left), b = nose(right);
    const [x, z] = a.at(-1);
    for (const [arc, side] of [[a, -1], [b, 1]]) {
      asphalt.shape([...arc, [x, z + side * 2.6], [arc[0][0], arc[0][1] + side * 2.6]]);
    }
    // Roll the end of the grass into the concrete apron. The return
    // follows the skew of the median instead of cutting square across it.
    const bank = line => end ? line.slice(-9) : line.slice(0, 9).reverse();
    const l = bank(left), r = bank(right);
    const [u, v] = l[0], [w, h] = r[0];
    const slope = (l[1][1] - v) / (l[1][0] - u);
    const round = Array.from({ length: 11 }, (_, i) => {
      const angle = (i + 1) * Math.PI / 12;
      const t = (1 - Math.cos(angle)) / 2;
      const dx = (end ? 1 : -1) * Math.sin(angle) * 1.48;
      return [u + (w - u) * t + dx, v + (h - v) * t + slope * dx];
    });
    walks.shape([...l, ...r.slice(0, -1).reverse(), ...round.reverse()]);
  }
}

function arenaDivider(left, right, { shrubs, shadows, street }) {
  // Keep the planting centred in the existing groups, low enough
  // to see the feet of the forks from the opposite carriageway.
  const centre = n => (left[n][1] + right[n][1]) / 2;
  for (let i = 11; i < left.length - 10; i += 16) {
    for (let j = -4; j <= 4; j++) {
      const k = i + Math.floor(j / 2), t = j % 2 ? 0.5 : 0;
      const x = left[k][0] + t * (left[k + 1][0] - left[k][0]);
      const half = (right[k][1] - left[k][1]) / 2;
      const spread = Math.min(1, (half - 0.21) / 0.94);
      const z = centre(k) + t * (centre(k + 1) - centre(k)) + 0.23 * spread * Math.cos(j * 2.6);
      const h = 0.43 - 0.042 * Math.abs(j);
      const crown = new IcosahedronGeometry(1, 1).rotateY(i + j).scale(0.87, h, 0.71 * spread);
      shrubs.add(crown, x, street + h * 0.68, z);
      shadows.pad(x, street, z, 1.18, 0.96 * spread, 0.24, 0.49, 0.52);
    }
  }
}

// Keep the six western planting groups on their existing stations.
// The two kerbs converge independently on the turn lanes, so measure
// the axis and available width at every cut through the bed.
function medianBeds(mass, left, right, { shrubs, shadows, street }) {
  const half = j => (right[j][1] - left[j][1]) / 2;
  const mid = j => left[j][1] + half(j);
  for (let i = 11; i < left.length - 10; i += 16) {
    // Check the full run of two-metre stations, including both tips.
    const width = Math.min(1.68, ...Array.from({ length: 7 }, (_, k) => half(i + k - 3) - .46));
    if (width < .68) continue;
    const at = (u, d = 0) => {
      const station = i + u / 2, j = Math.floor(station), t = station - j;
      return [left[i][0] + u, mid(j) + (mid(j + 1) - mid(j)) * t + d];
    };
    const oval = (a, inset) => {
      const c = Math.cos(a);
      return at((5.31 - inset) * c, (width - inset) * Math.sin(a) * (1 + .38 * c * c));
    };
    const rim = Array.from({ length: 48 }, (_, j) => oval(j * Math.PI / 24, 0));
    mulchBed(mass, shadows, street, rim);

    // Stagger the leaf crowns across the centre line. The lower ends
    // leave a clear view along the median from the paved refuges.
    for (let j = -4; j <= 4; j++) {
      const seed = i + j * 2.4, taper = (j / 4) ** 2;
      const [x, z] = at(j, width * (.24 - .19 * taper) * Math.sin(seed));
      const h = .36 - .036 * Math.abs(j) + .042 * Math.sin(3 * seed);
      const angle = Math.atan(at(j - .5)[1] - at(j + .5)[1]);
      const crown = new IcosahedronGeometry(1, 1).rotateY(seed).scale(.83, h, width * (.48 - .12 * taper));
      shrubs.add(crown, x, street + .032 + .72 * h, z, angle);
      shadows.disc(x, street, z, .32, .52, .61, 12, .036);
    }
    // Turn the low grass fringe around the two ends, inside the lip.
    for (let j = 0; j < 18; j++) {
      const a = j * Math.PI / 9;
      const [x, z] = oval(a + .16 * Math.sin(2 * a), .43 + .045 * Math.cos(i + 3 * j));
      vergeGrass(mass, shadows, street, x, z, i, j, 7);
    }
  }
}

function vergeJoints(lawn, closed = true) {
  // Cut adjacent bevels on the same bisector. Continue the first
  // and last normals at an open end.
  const edges = lawn.map(([x, z], i) => {
    const [u, v] = lawn[(i + 1) % lawn.length];
    const length = Math.hypot(u - x, v - z);
    return [(v - z) / length, (x - u) / length];
  });
  return lawn.map(([x, z], i) => {
    const [a, b] = edges.at(!closed && !i ? 0 : i - 1);
    const [u, v] = edges[!closed && i === lawn.length - 1 ? i - 1 : i];
    const scale = 1 / (1 + a * u + b * v);
    return d => [x + d * (a + u) * scale, z + d * (b + v) * scale];
  });
}

// The thin divider through Posey is concrete on the aerial. Use the
// same mitres as medianIsland, keeping the poured centre just below
// the kerb tops. The transverse cuts stop at the inside of each lip.
function poseyDivider(mass, left, right) {
  const loop = [...left, ...right.slice(1, -1).reverse()];
  const inside = vergeJoints(loop).map(at => at(-0.122));
  const north = inside.slice(0, left.length);
  const south = [north[0], ...inside.slice(left.length).reverse(), north.at(-1)];
  // The western turn pocket stays flush up to the end of the taper.
  const first = left.findIndex(([x], i) => i >= 6 && x >= 204);
  const last = north.length - 7;
  const tip = points => mass.block(points, {
    base: 0, top: 0.088, tone: FRONTAGE.cornice, roof: FRONTAGE.precast, edges: false,
  });
  if (first === 6) tip([...north.slice(0, 7), ...south.slice(1, 7).reverse()]);
  else mass.panel(south[first], north[first], 0, 0.071, FRONTAGE.cornice, 0);
  tip([...north.slice(last), ...south.slice(last, -1).reverse()]);
  const cut = (bank, a, b) => edgeFrame(bank[a], bank[b]).point(0.016);
  for (let i = first; i < last; i++) {
    const base = [north[i], north[i + 1], south[i + 1], south[i]];
    const slab = [cut(north, i, i + 1), cut(north, i + 1, i),
      cut(south, i + 1, i), cut(south, i, i + 1)];
    mass.loft(base, slab, 0.071, 0.088, FRONTAGE.precast, { cap: true });
  }
}

// Ease the kerb inward over 1.2 m either side of the grate centre.
function vergeRecess(u, d) {
  if (Math.abs(u) >= 1.2) return 0;
  return (d - 0.64 - 1.94) * (1 + Math.cos(u * Math.PI / 1.2)) / 2;
}

function mulchBed(mass, shadows, street, rim) {
  const joints = vergeJoints(rim);
  const inset = w => joints.map(at => at(-w));
  // A narrow metal edge with the mulch just below the lip.
  const soil = inset(0.04);
  mass.block(rim, { holes: [soil.slice().reverse()], top: 0.06,
    tone: FRONTAGE.bronze, roof: FRONTAGE.roofs[1], edges: false });
  mass.block(soil, { top: 0.032, tone: FRONTAGE.bronze, roof: FRONTAGE.hotelGlass[0], edges: false });
  shadows.patch(0, street, 0, 0, [[soil, 0], [rim, 0.32], [inset(-0.11), 0]]);
}

function vergeGrass(mass, shadows, street, x, z, seed, index, blades) {
  shadows.disc(x, street, z, 0.085, 0.22, 0.56, 8, 0.036);
  for (let j = 0; j < blades; j++) {
    const angle = seed + index + j * 2.4;
    const c = Math.cos(angle), s = Math.sin(angle);
    const h = 0.27 + 0.09 * Math.cos(angle * 1.6);
    const reach = 0.47 - h * 0.91;
    const blade = (r, w) => {
      const p = x + r * c, q = z + r * s;
      return [[p + s * w, q - c * w], [p + c * w * 0.55, q + s * w * 0.55], [p - s * w, q + c * w]];
    };
    const fold = blade(reach * 0.46, 0.032);
    mass.loft(blade(0.019, 0.018), fold, 0.032, h * 0.7, leafTints[j % 2 ? 4 : 2]);
    mass.loft(fold, blade(reach, 0.003), h * 0.7, h, leafTints[j % 4]);
    if (j < 3 && Math.cos(seed + index * 2) > 0) {
      const stem = h * 0.48 + 0.24;
      mass.loft(blade(0, 0.005), blade(0.1, 0.004), 0.032, stem, leafTints[3]);
      mass.loft(blade(0.1, 0.016), blade(0.13, 0.002), stem, stem + 0.09, flagColors[4]);
    }
  }
}

// Bend the street edge of each bed with the kerb behind its tree.
// Leave the rounded apron ends and the stretches between trees in turf.
function vergeBed(verge, { t, d }, mass, { shrubs, shadows, street }) {
  const centre = u => 0.36 + vergeRecess(u, d);
  const rim = Array.from({ length: 72 }, (_, i) => {
    const a = i * Math.PI / 36, u = -3.16 * Math.cos(a);
    return verge.point(t + u, centre(u) + 0.98 * Math.sin(a));
  });
  mulchBed(mass, shadows, street, rim);

  // The taller crowns run towards the wall. Lower, folded blades
  // trace the curve on the walk side and wrap around both ends.
  for (let i = -2; i <= 2; i++) {
    const u = i * 1.02;
    const [x, z] = verge.point(t + u, centre(u) - 0.17 + 0.09 * Math.sin(t + i * 2));
    const h = 0.39 - 0.063 * Math.abs(i) + 0.04 * Math.cos(t + i);
    const crown = new IcosahedronGeometry(1, 1).rotateY(t + i * 2).scale(0.7, h, 0.56);
    shrubs.add(crown, x, street + h * 0.75, z, -Math.asin(verge.nx));
    shadows.disc(x, street, z, 0.32, 0.51, 0.65, 12, 0.036);
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * Math.PI / 10, u = 2.78 * Math.sin(a);
    const [x, z] = verge.point(t + u, centre(u) + 0.59 * Math.cos(a) + 0.07 * Math.sin(t + i * 4));
    vergeGrass(mass, shadows, street, x, z, t, i, 11);
  }
}

function treeVerge({ brick, brambleton: { narrow } }, kerbs, mass, gardens) {
  const { turf, shadows, street } = gardens;
  // Round the verge between the two loading aprons. Keep the
  // kerb on the planted side of the continuous Brambleton walk.
  const verge = edgeFrame([-34.6, -108.91], [8.36, -119.28]);
  // Pull both noses back from the oval aprons. Keep the street
  // edge aligned to the tree wells and sweep the wall edge out
  // from the two narrower ends to a full-width planted strip.
  const endArc = (t, side) => Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 12;
    return verge.point(t + side * 1.48 * Math.sin(a), 0.46 + side * 1.48 * Math.cos(a));
  });
  // Return the kerb behind the three compact tree grates. Measure
  // along the verge so each recess follows its actual planting site.
  const pockets = [];
  const [x0, z0] = verge.point(0), [x1, z1] = verge.point(1);
  for (const [x, z] of narrow) {
    const t = (x - x0) * (x1 - x0) + (z - z0) * (z1 - z0);
    const d = (x - x0) * (z1 - z0) - (z - z0) * (x1 - x0);
    if (t > 1.24 && t < verge.length - 1.24 && Math.abs(d - 1.94) < 0.6) pockets.push({ t, d });
  }
  const lawn = endArc(0, -1);
  for (const pocket of pockets.sort((a, b) => a.t - b.t)) {
    const { t, d } = pocket;
    for (let i = -6; i <= 6; i++) {
      const u = i * 0.2;
      lawn.push(verge.point(t + u, 1.94 + vergeRecess(u, d)));
    }
    vergeBed(verge, pocket, mass, gardens);
  }
  lawn.push(...endArc(verge.length, 1));
  for (let i = 1; i < 32; i++) {
    const t = verge.length * (1 - i / 32);
    const f = Math.min(1, Math.min(t, verge.length - t) / 9);
    lawn.push(verge.point(t, -1.02 - 0.92 * f * f * (3 - 2 * f)));
  }
  // Continue the brick bed of both drives around the verge.
  const margin = 2.74;
  brick.shape([verge.point(-margin, margin), verge.point(verge.length + margin, margin),
    verge.point(verge.length + margin, -margin), verge.point(-margin, -margin)]);
  turf.shape(lawn);
  kerbs.ribbon([...lawn, lawn[0]], 0.68, false);

  const stones = vergeJoints(lawn).map(at => d => at(d - 0.16));
  sidewalkCurb(mass, [...stones, stones[0]], 0.32, false, false);
  const contour = d => stones.map(at => at(d));
  shadows.patch(0, street, 0, 0, [
    [contour(-0.14), 0], [contour(0), 0.36], [contour(0.32), 0.28], [contour(0.46), 0],
  ]);
}

// The eastbound approach gains two turn lanes on the bend. Ease the
// outside gutter through both changes of width and stop the raised
// lip before the Duke crossing. The walk follows a gentler curve.
function belmontApproach(avenues, kerbs, asphalt, mass, turf) {
  const { borders, downtown, brick } = avenues;
  const path = id => plan.paths.find(p => p.id === id).pts;
  const south = path(400602404).slice(1, 9);
  const north = path(400661294);
  const duke = path(1493522569);
  panels(downtown, south, 2.4);
  panels(downtown, north, 2.4);
  panels(downtown, duke, 2.4);
  brick.ribbon(north, 3.19, false);
  brick.ribbon(south, 3.14, false);
  brick.ribbon(duke, 3.08, false);

  const outer = [[-580.8, 112.37], [-573.44, 106.58], [-565.26, 100.4],
    [-557.37, 94.95], [-548.74, 89.62], [-539.3, 85.69], [-531.11, 81.24],
    [-522.75, 77.1], [-514.21, 74.98], [-491.28, 64.64], [-475.94, 57.95]];
  const inside = outer.map(([x, z]) => [x, z - 3.4]);
  asphalt.shape([...outer, ...inside.reverse()]);
  kerbs.ribbon(outer, 0.69, false);
  banks(mass, borders, outer, 0, [-1]);
  banks(mass, borders, [[-467.29, 61.57], [-456.18, 84.55]], 0, [1]);
  banks(mass, borders, [[-572.5, 72.58], [-563.61, 66.8], [-555.03, 61.72],
    [-547.36, 57.32], [-540.61, 53.87], [-532.72, 49.95], [-523.88, 45.74],
    [-513.93, 41.4], [-488.11, 30.41]], 0, [1]);
  turf.shape([...outer, [-473.88, 60.51], ...south]);
  turf.shape([...south, [-578.69, 120.6], [-564, 113.2], [-491.1, 74.9],
    [-472.52, 67.3], [-469.65, 63.98]]);
  // Follow the grass strip between the walk and the widening turn
  // lanes. Leave both the narrow neck and the Duke landing open.
  const { ring } = building(408753402);
  const { point } = edgeFrame(ring[2], ring[3]);
  const row = [[-4, 5.35], [7, 6.45], [18, 7.42], [29, 8.95], [40, 9.62],
    [51, 9.46], [64, 7.81], [75, 7.21], [86, 6.89], [97, 6.24]];
  row.forEach(([t, d], i) => avenues.trees.push({
    id: 408753402 + i, at: point(t, d), clearance: 4.35, size: 0.84 + 0.04 * (i % 3),
  }));

  // Outside each crossing the gutter rolls back to the side street.
  const turn = [[-476.04, 57.85], [-474.55, 57.44], [-473.11, 57.4],
    [-471.7, 57.66], [-470.31, 58.25], [-469.04, 59.14], [-467.45, 61.03]];
  kerbs.ribbon(turn, 0.65, false);
  asphalt.shape([[-473.34, 53.6], ...turn, [-465.9, 56.2]]);
}

// One lane drops out towards Duke before the opposite turn lane
// begins at Boush. Follow the shared divider through both width
// changes instead of stepping each kerb at a different road node.
export const dukeMedianRoads = new Set([1493522565, 1064302682, 1493522571, 555942060, 692049518, 1055305017]);

function dukeDivider(runs, mass, kerbs, asphalt, yellow) {
  const centre = x => {
    const edges = runs.filter(r => x >= r.start && x < r.end).map(r => r.edge(x));
    return (edges[0] + edges[1]) / 2;
  };
  const start = -462, end = -381;
  const a = centre(-445), b = centre(-396);
  const section = (x, scale) => {
    const t = Math.min(1, Math.max(0, (x + 445) / 49));
    const mid = t === 0 || t === 1 ? centre(x) : a + (b - a) * t;
    const half = (0.51 - 0.19 * t) * scale;
    return [[x, mid - half], [x, mid + half]];
  };
  // The stone strip is too narrow for a grass bed. Fill the gap
  // between the original carriageways under the bevelled coping.
  const [north, south] = medianIsland(start, end, section, kerbs, kerbs, mass);
  const loop = [...north, ...south.slice(1, -1).reverse()];
  mass.block(loop, { base: 0, top: 0.094, tone: FRONTAGE.cornice, roof: FRONTAGE.roofs[2], edges: false });
  asphalt.ribbon([[start - 3, centre(start - 3)], [-445, a], [-396, b], [end + 3, centre(end + 3)]], 5);
  for (const [edge, side] of [[north, -1], [south, 1]]) {
    yellow.ribbon(edge.slice(6, -6).map(([x, z]) => [x, z + side * 0.59]), 0.14, false);
  }
}

// Follow the narrowing median upstream of Duke. Pull the south bank
// back gradually before each added lane instead of following the abrupt
// change of road width at the survey node.
function belmontMedian(runs, mass, kerbs, asphalt, gardens, yellow) {
  const bounds = x => runs.filter(r => x >= r.start && x < r.end).map(r => r.edge(x)).sort((a, b) => a - b);
  const [left, right] = medianIsland(-578, -485, (x, scale) => {
    const [low, high] = bounds(x);
    const north = low + 0.07;
    let south = high - 0.07;
    for (const join of [-542.75, -517.87]) {
      if (x < join && x > join - 12) {
        const t = (x - join + 12) / 12;
        south -= 1.84 * t * t * (3 - 2 * t);
      }
    }
    const mid = (south + north) / 2, half = (south - north) * scale / 2;
    return [[x, mid - half], [x, mid + half]];
  }, gardens.turf, kerbs, mass);
  medianBeds(mass, left, right, gardens);
  for (const [edge, side] of [[left, -1], [right, 1]]) {
    asphalt.shape([...edge, ...edge.map(([x, z]) => [x, z + side * 4.2]).reverse()]);
    yellow.ribbon(edge.slice(6, -6).map(([x, z]) => [x, z + side * 0.58]), 0.14, false);
  }
  for (const [x, z, dx, dz] of [[...left[0], -8, 6.1], [...left.at(-1), 13, -5.65]]) {
    asphalt.shape([[x, z - 4], [x + dx, z + dz - 4], [x + dx, z + dz + 4], [x, z + 4]]);
  }
}

// Beyond the original core, carry the scored walk right up to Duke.
// Its centreline diverges from the kerb as the approach lanes widen.
function courtFrontage({ downtown, brick, walks, borders, landings, grass }, kerbs, asphalt, mass) {
  const { ring } = building(6144344);
  const { point } = edgeFrame(ring[1], ring[2]);
  const avenue = plan.paths.find(p => p.id === 400661297).pts.slice(0, 3);
  const duke = plan.paths.find(p => p.id === 400661298).pts;
  panels(downtown, avenue, 2.4);
  panels(downtown, duke, 2.4);
  brick.ribbon(duke, 3.06, false);

  // Turn the granite back into the side drive, stopping clear of
  // the crossing. Offset the gutter and apron on the same radii.
  const bend = Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return d => point(4.24 - (4 - d) * Math.cos(a), 3.87 + (4 - d) * Math.sin(a));
  });
  const straight = [[14.3, 6.18], [43.87, 4.83], [49.46, 4.6], [51.86, 4.51]]
    .map(([x, z]) => d => point(x, z - d));
  const stations = [...bend, ...straight];
  const line = stations.map(at => at(0));
  brick.shape([...line, point(54.26, 4.43), point(54.26, 0), point(0.24)]);
  kerbs.ribbon(line, 0.59, false);
  asphalt.shape([...line, ...stations.map(at => at(-2.5)).reverse()]);
  asphalt.shape([point(-3, 3.18), point(0.24, 3.18), ...line.slice(1, 9), point(4.24, 10), point(-3, 10)]);
  sidewalkCurb(mass, stations, 0.29);
  borders.push({ stations, width: 0.29 });

  // Opposite lip of the drive. Round both ends of the grass verge
  // between the two access roads, leaving the walk continuous behind.
  const verge = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const a = (side < 0 ? i : 6 - i) * Math.PI / 12;
      verge.push(d => point(-10.57 + side * (1.36 + (2.68 - d) * Math.cos(a)),
        6.12 - side * 0.1 + (2.68 - d) * Math.sin(a)));
    }
  }
  verge.unshift(d => point(-14.61 + d, 2.69));
  verge.push(d => point(-6.53 - d, 2.91));
  const lip = verge.map(at => at(0));
  grass.shape(lip);
  kerbs.ribbon(lip, 0.55, false);
  asphalt.shape([point(-16, 3), ...lip, point(-5, 3), point(-5, 10), point(-16, 10)]);
  sidewalkCurb(mass, verge, 0.29);
  borders.push({ stations: verge, width: 0.29 });

  // Broad flush flags under the skylight, with a brick margin
  // between the entrance and the angled through walk.
  walks.shape([point(0.34), point(11.8), point(11.8, -7.73), ring[0]]);
  landings.push({ length: 7.73, width: 11.44, files: 7, at: (t, d) => point(6.07 - d, t - 7.73) });
}

// Carry the Brambleton flags around Duke. The walk drifts towards
// the carriageway at the drive, so narrow the gutter with it and
// lower the granite before both branches of the corner crossing.
function hagueApproach(avenues, kerbs, asphalt, mass, { shrubs, shadows, street }) {
  const { downtown, grass, walks, brick, landings, borders } = avenues;
  const { ring } = building(hagueId);
  const { point } = edgeFrame(ring[7], ring[8]);
  const duke = plan.paths.find(p => p.id === 400661288).pts;
  const approach = [duke[0], point(-6.02, 1.71)];
  panels(downtown, approach, 2.4);
  brick.ribbon(approach, 3.12, false);
  grass.shape([point(0, 0), point(33.36, 0), point(33.36, 1.5), point(2.8, 3.02),
    point(-4.3, 1.64), point(-5.63, -29.85), ring[4], ring[5], ring[6]]);

  const edge = [point(-7.52, 1.55), point(-8.66, -26.9), point(-8.72, -28.1)];
  // Turn in towards the court with a quarter circle tangent to
  // the drive. Keep the through path flush over the return.
  const arc = Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 16;
    return point(-3.29 - 5.43 * Math.cos(a), -28.1 - 5.43 * Math.sin(a));
  });
  const line = [...edge, ...arc.slice(1), point(26.6, -33.53)];
  kerbs.ribbon(line, 0.66, false);
  asphalt.shape([...arc, point(-3.29, -35.2), point(-10, -35.2), point(-10, -28.1)]);
  walks.shape([...edge, ...arc.slice(1, 6), point(-5.26, -32.61), point(-4.58, 1.55)]);
  banks(mass, borders, [...edge, arc[1], arc[2]], 0, [1]);
  banks(mass, borders, [...arc.slice(7), line.at(-1)], 0, [1]);

  const corner = [edge[0], point(-7.39, 3.56), point(-7.22, 4.63),
    point(-6.7, 5.48), point(-5.86, 6.04), point(-4.91, 6.26), point(-3.36, 6.21)];
  kerbs.ribbon(corner, 0.54, false);
  asphalt.shape([point(-9, 1.55), ...corner, point(-3.36, 8), point(-9, 8)]);
  walks.shape([...corner, point(-3.36, 1.55)]);
  // A broad apron links the open drop-off to the avenue sidewalk.
  const court = edgeFrame(ring[11], ring[2]);
  const at = (t, d) => court.point(court.length / 2 - d, 3.3 + t);
  walks.shape([at(0, -3.9), at(0, 3.9), at(5.72, 3.9), at(5.72, -3.9)]);
  landings.push({ at, length: 5.72, width: 7.8, files: 6 });
  const link = [court.point(0, 5.8), point(35.5, -8.2), point(35.5, 2.99)];
  brick.ribbon(link, 3.35, false);
  walks.ribbon(link, 2.4, false);
  panels(downtown, link, 2.4);

  // Return the drive edge around a tapered lawn. The narrow end
  // stops short of the porch, leaving the whole side arch open.
  const bed = round([[37.35, 1.1, 1.02], [37.35, -10.75, 1.12],
    [43.86, -10.75, 1.21], [49.76, 1.1, 1.95]]).map(([t, d]) => point(t, d));
  grass.shape(bed);
  banks(mass, borders, [...bed, bed[0]], 0, [-1]);

  // Low continuous planting follows the brick plinth, below the
  // arched glazing. Break the row at the corner and the drive.
  function hedgeRow(a, b) {
    const { length, point: along } = edgeFrame(a, b);
    const count = Math.ceil(length / 0.87);
    for (let i = 0; i <= count; i++) {
      const [x, z] = along(i * length / count, 0.06 * Math.cos(i * 1.6));
      const h = 0.34 + 0.047 * Math.sin(i * 2.31);
      shrubs.add(new IcosahedronGeometry(1, 1).rotateY(i * 1.84).scale(0.62, h, 0.58),
        x, street + h * 0.71, z);
      shadows.disc(x, street, z, 0.35, 0.52, 0.56);
    }
  }
  hedgeRow(point(0.32, 0.93), point(16.08, 0.91));
  hedgeRow(point(17.83, 0.89), point(30.66, 0.8));
  hedgeRow(point(-1.08, -0.24), point(-1.08, -17.8));
  hedgeRow(point(-4.51, -22.88), point(-4.51, -28.72));
  hedgeRow(point(38.62, -9.13), point(38.62, -0.46));
}

export function brambletonStreet(roads, avenues, kerbs, asphalt, mass, gardens) {
  const { grass, walks, brick, crossingBed } = avenues;
  hagueApproach(avenues, kerbs, asphalt, mass, gardens);
  courtFrontage(avenues, kerbs, asphalt, mass);
  scopeCorner(roads, avenues, kerbs, asphalt, mass, gardens.turf);
  buteCourt(roads, avenues, kerbs, asphalt, mass);
  terminalCourt(roads, avenues, kerbs, asphalt, mass);
  terminalShelter(mass, walks, asphalt, gardens);
  hotelDrives(roads, avenues, kerbs, asphalt, mass, gardens.turf);
  hotelCourt(roads, avenues, kerbs, asphalt, mass, gardens);
  churchCourt(roads, avenues, kerbs, asphalt, mass);
  for (const road of roads) {
    if (road.id === northCourt) arenaCourt(road, avenues, kerbs, asphalt, mass);
    if (road.id === 407836648) schoolDrive(road, avenues, kerbs, asphalt, mass);
    if (scopeDrives.has(road.id)) podiumDrive(road, avenues, kerbs, asphalt, mass);
  }
  treeVerge(avenues, kerbs, mass, gardens);
  // The two westbound lanes narrow after the turn pocket. Carry the
  // asphalt shoulder to the actual kerbstones instead of leaving a
  // widening concrete shelf between the edge stripe and the drains.
  const terrace = plan.paths.find(p => p.id === 1018874678).pts;
  for (const { at, length, half, side } of avenues.brambleton.runs) {
    const [x, z] = at(0, 0);
    if (side !== -1 || x < 98 || !terrace.some(([u, v]) => x === u && z === v)) continue;
    const lip = half + 0.24;
    kerbs.ribbon([at(0, -lip), at(length, -lip)], 0.54, false);
    asphalt.shape([at(0, -lip - 0.24), at(length, -lip - 0.24),
      at(length, -lip - 2.5), at(0, -lip - 2.5)]);
  }
  avenueCorners(roads, kerbs, asphalt);
  pressCourt(roads, avenues, kerbs, asphalt, mass, gardens);
  pressEntrance(roads, avenues, kerbs, asphalt, mass);
  magazineWalk(roads, avenues, kerbs, asphalt, mass);
  const runs = [];
  for (const r of roads) {
    if (!r.oneWay || (r.name !== 'East Brambleton Avenue' && r.name !== 'West Brambleton Avenue')) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [x, z] = r.pts[i - 1], [u, v] = r.pts[i];
      if (Math.max(x, u) < -578 || Math.min(x, u) > 421 || x === u) continue;
      const slope = (v - z) / (u - x), normal = Math.hypot(1, slope);
      const centre = (t) => z + (t - x) * slope;
      const edge = (t) => {
        const half = brambletonSection(r.id, t)?.[1] ?? r.width / 2;
        return centre(t) + Math.sign(x - u) * (half + 0.16) * normal;
      };
      runs.push({ start: Math.min(x, u), end: Math.max(x, u), edge });

      if (r.id !== westboundApproach && (r.id !== 690929534 || u >= start)) continue;
      // Cut at constant x on both sides of the join, just like the
      // island below. The old round road cap ran into the median.
      const end = Math.min(x, start), steps = Math.ceil((end - u) / 1.5);
      const outer = [], inner = [];
      for (let j = 0; j <= steps; j++) {
        const t = u + (end - u) * j / steps;
        const [north, south] = brambletonSection(r.id, t);
        outer.push([t, centre(t) - north * normal]);
        inner.push([t, centre(t) + south * normal]);
      }
      kerbs.ribbon(outer, 0.56, false);
      kerbs.ribbon(inner, 0.56, false);
      asphalt.shape([...outer, ...inner.reverse()]);
    }
  }

  belmontApproach(avenues, kerbs, asphalt, mass, gardens.turf);
  belmontMedian(runs, mass, kerbs, asphalt, gardens, avenues.yellow);
  dukeDivider(runs, mass, kerbs, asphalt, avenues.yellow);

  // Carry the dished gutter and lane edge round the Posey noses.
  // Use the kerb mitres for both edges of the stripe so its width
  // stays constant through the short turns into the median break.
  const eastGutter = (mass, p, q) => {
    const x = p(0)[0];
    if (x < 202) return;
    arenaGutter(mass, p, q);
    if (x >= 247 && x <= 313) avenues.yellow.shape([p(0.41), q(0.41), q(0.55), p(0.55)]);
  };

  // Leave the Boush, Granby, Monticello and St Paul's crossings open,
  // as well as the mouth of Posey Lane on East Brambleton.
  const islands = [[-347, -221], [-190, -123], [-86, 57], [104, 274], [288, 420]];
  const boush = westMedianEnd(false), granby = westMedianEnd(true);
  for (const [from, to] of islands) {
    const west = from === -347;
    // The west approach to Monticello narrows opposite the court.
    // Carry the asphalt returns and dished gutters through both
    // halves of the junction, stopping each at its own crossing.
    const scope = from === -86 || to === -123;
    const [left, right] = medianIsland(from, to, (x, scale) => {
      const edges = runs.filter((r) => x >= r.start && x < r.end).map((r) => r.edge(x));
      if (edges.length !== 2) return;
      const mid = (edges[0] + edges[1]) / 2, half = Math.abs(edges[1] - edges[0]) * scale / 2;
      const banks = [[x, mid - half], [x, mid + half]];
      if (west && x < from + 2) return boush(x - from, scale, banks);
      if (west && x > to - 2) return granby(to - x, scale, banks);
      return banks;
    }, from > 0 ? walks : gardens.turf, kerbs, mass, from < 0 ? arenaGutter : eastGutter);
    if (west) {
      refugeCaps(left, right, avenues.landings);
      for (const i of [6, left.length - 8]) {
        refugeDrain(mass, gardens, left[i], left[i + 1]);
        refugeDrain(mass, gardens, right[i + 1], right[i]);
      }
    }
    if (from > 0) poseyDivider(mass, left, right);
    if (from === 104) {
      const [x, z] = left[0];
      // Carry the asphalt between the two median noses through
      // Saint Pauls. Mask the ends of the lane stripes below the bars.
      const junction = edgeFrame([57, -148.1], [x, z]);
      crossingBed.shape([junction.point(0.45, 2.6), [x, z - 2.6],
        [x, z + 2.6], junction.point(0.45, -2.6)]);
      for (const [line, side] of [[left, -1], [right, 1]]) {
        asphalt.shape([...line.slice(0, 7), [x + 2, z + side * 2], [x, z + side * 2]]);
      }
    }
    // At Posey the lane between carriageways is narrower than the
    // median break. Fill the shoulders right up to both rounded tips.
    if (to === 274 || from === 288) {
      const cap = line => to === 274 ? line.slice(-7).reverse() : line.slice(0, 7);
      const north = cap(left), south = cap(right);
      const tip = north[0];
      const x = to === 274 ? 281 : 280;
      const z = tip[1] - 0.267 * (x - tip[0]);
      for (const [line, side] of [[north, -1], [south, 1]]) {
        const arc = line.slice(0, 7).reverse();
        asphalt.shape([...arc, [x, z], [x, z + side * 3], [arc[0][0], arc[0][1] + side * 3]]);
      }
    }
    if (from < 0) {
      dividerEnds(left, right, asphalt, walks);
      if (scope) arenaDivider(left, right, gardens);
      else medianBeds(mass, left, right, gardens);
      // Join the two asphalt ribbons at the flat crossing apron. End
      // each pour at the nose so it cannot cover the planted interior.
      for (const [end, [x, z]] of [left[0], left.at(-1)].entries()) {
        const dx = end ? 12 : -12;
        const dz = x < -210 ? -0.45 * dx : -0.27 * dx;
        asphalt.shape([[x, z - 3], [x + dx, z + dz - 3], [x + dx, z + dz + 3], [x, z + 3]]);
      }
    }
  }

  // A flush paver strip between the narrow carriageway and sidewalk,
  // continuing across the residential side of the avenue.
  brick.ribbon([[213, -202], [342.8, -236.6], [393.7, -250.3], [420, -257.1]], 2.4, false);
  // Carry the brick apron around Posey and set the entrances
  // into the verge between the long sidewalk and the stepped facades.
  brick.shape([[271, -194], [303, -202.4], [307, -187], [275, -182]]);
  grass.shape([[246, -178.7], [244.6, -187], [273.6, -194.7], [278, -190], [282, -172], [268, -172]]);
  grass.shape([[298, -201], [422.9, -234.2], [425, -227.6], [328.6, -196.2],
    [326.4, -192], [311, -188], [308, -195], [299.2, -194]]);
  for (const [door, path, width] of [
    [[300.8, -194.35], [299, -201.3], 2.1],
    [[349.7, -205.5], [347.5, -214.3], 3.5],
    [[380.3, -215.8], [378.4, -222.54], 4.2],
  ]) {
    // Start the jointed stone at the continuous public walk and
    // finish with the short threshold course against each facade.
    const axis = edgeFrame(path, door);
    walks.ribbon([door, path], width, false);
    avenues.landings.push({ at: axis.point, length: axis.length, width, files: Math.round(width / 1.15) });
  }
  poseyCourt(roads, avenues, kerbs, asphalt, mass);
  tulipCourt(roads, avenues, kerbs, asphalt, mass);
}
