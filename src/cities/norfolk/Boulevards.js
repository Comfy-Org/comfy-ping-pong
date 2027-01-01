import { olneyFork, olneyCrossings, starkeRoad, approachWidth, hotelMouth } from './MonticelloNorth.js';
import { plazaJunction, crossesFork } from './PlazaApproach.js';
import { arcadeAxis, CIRCLE } from './MacArthurGreen.js';
import { boulevardSection, stationBay, stationTree } from './Median.js';
import { arenaHalfWidth, brambletonSection, dukeMedianRoads, hotelAvenue } from './BrambletonStreet.js';
import { clockApproach, flare, hotelSetback, studioApproach, studioFront } from './BoushStreet.js';
import { Flat } from './geometry.js';
import { CORE, WALK } from './frame.js';
import { within } from './plan.js';
import { platformCrossings } from './TransitLayout.js';
import { crossesBrambleton } from './props/BrambletonCrossings.js';
import { rotundaJoint, saintPaulsCuts } from './props/SaintPaulsCrossings.js';
import { westCrossings, westDrives } from './props/WestWalks.js';
import { eastCrossings } from './props/EastWalks.js';
import { southCrossings, southDrives } from './props/SouthCorners.js';
import { northCrossings, northDrives } from './props/NorthWalks.js';
import { nearSignal } from './props/Signals.js';
import { STOPS } from './tour.js';

const avenues = new Set(['Monticello Avenue', 'Saint Pauls Boulevard', 'East Brambleton Avenue', 'West Brambleton Avenue', 'East Charlotte Street', 'Granby Street']);

/** Oriented pieces of road. Along a one-way line the median is on the left. */
function segments(roads) {
  const out = [];
  for (const road of roads) {
    let travelled = 0;
    for (let i = 1; i < road.pts.length; i++) {
      const [x, z] = road.pts[i - 1], [bx, bz] = road.pts[i];
      const length = Math.hypot(bx - x, bz - z);
      if (length < 0.1) continue;
      const u = (bx - x) / length, v = (bz - z) / length;
      const at = (t, left) => [x + t * u + left * v, z + t * v - left * u];
      out.push({ road, x, z, length, travelled, at, u, v });
      travelled += length;
    }
  }
  return out;
}

function near({ x, z, u, v, length, road }, px, pz, clearance) {
  const t = Math.max(0, Math.min(length, (px - x) * u + (pz - z) * v));
  return (px - x - t * u) ** 2 + (pz - z - t * v) ** 2 < (road.width / 2 + clearance) ** 2;
}

/** Break lane lines at other streets and marked crossings. Keep the dash
 * spacing continuous round bends, including very short pieces of a curve. */
function mark(seg, junctions, white, yellow) {
  const { at, road, length, travelled } = seg;
  // The four short Brambleton links and the Monticello link between
  // them are inside one junction. The gap between carriageways was
  // long enough for isolated lane dashes and double yellow stubs.
  if (road.id === 1070277179 || (road.name === 'West Brambleton Avenue' &&
    Math.abs(seg.x + seg.u * length / 2 + 104) < 10)) return;
  const half = road.width / 2;
  // The undivided stretch south of Olney has one centre stripe pair.
  const monticello = road.name === 'Monticello Avenue' && road.width === 9.5;
  const lanes = road.lanes || (monticello ? 2 : Math.max(2, Math.round(road.width / 3.5)));
  const taper = road.name === 'Boush Street' && road.width === 5 && road.id !== 555199920;
  const approach = brambletonSection(road.id, seg.x + seg.u * length);
  const gaining = approach && lanes === 2;
  const arena = road.id === 1379124914;
  const starke = road.id === starkeRoad;
  // The court and Starke both taper to a single pair of centre lines.
  // At the arena keep two through lanes on each side of the pocket.
  const turnWidth = z => arena ? (arenaHalfWidth(road, z) - half) * 1.755 / 1.675 : approachWidth(z).turn;
  const boulevard = boulevardSection(road, seg.z);
  const line = (flat, left, width, dash = false, pocket = false, split = 0) => {
    // Follow the tapered median at Belmont instead of stepping the
    // yellow stripe across each change in the number of lanes.
    if (left > 0 && !dash && (dukeMedianRoads.has(road.id) ||
      (road.name === 'West Brambleton Avenue' && seg.x < -475))) return;
    // The white edge follows the wider Charlotte fork in BoushStreet.
    if (road.id === 159589316 && seg.x < -239 && left < 0 && !dash) return;
    // The jointed gutter defines the lane from Bank to the Academy.
    // A straight stripe here would cut through the curved stone pan.
    if (road.id === 1078754148 && travelled === 0 && left < 0 && !dash) return;
    // The last short shoulder ends in the curved hotel landing.
    if (road.id === 1055305017) {
      if (seg.x > -375 && !dash && left < 0) return;
      if (dash && seg.x < -375 && seg.x > -379) return;
    }
    const edge = (t) => {
      if (starke) {
        const { halfWidth, turn } = approachWidth(seg.z + t * seg.v);
        if (split) return at(t, left + split * turn);
        if (dash) return at(t, Math.sign(left) * (halfWidth - 3.51));
        return at(t, left + Math.sign(left) * (halfWidth - half));
      }
      if (arena) {
        const w = arenaHalfWidth(road, seg.z + t * seg.v);
        if (split) return at(t, left + split * turnWidth(seg.z + t * seg.v));
        return at(t, left + Math.sign(left) * (w - half));
      }
      // The westbound shoulder widens between the service drive and Duke.
      if (road.id === 1493522571 && !dash && left < 0) return at(t, left - 1.675 * t / length);
      if (taper) return at(t, left + Math.sign(left) * flare(road.id, seg.z + t * seg.v));
      const section = boulevard ? boulevardSection(road, seg.z + t * seg.v)
        : approach && brambletonSection(road.id, seg.x + t * seg.u);
      if (section) {
        const [outer, inner] = section;
        if (!dash) return at(t, left < 0 ? -outer + 0.32 : inner - 0.32);
        return at(t, (inner - outer) / 2 + (inner + outer) * left / road.width);
      }
      return at(t, left);
    };
    // The two central nodes on the hotel frontage are drive
    // mouths. Stop the shoulder stripe level with each dropped kerb.
    const atDrive = x => road.id === hotelAvenue && !dash && left < 0 &&
      (Math.abs(x - road.pts[2][0]) < 0.01 || Math.abs(x - road.pts[3][0]) < 0.01);
    // Trim the east edge to the tangents of the hotel drive. The
    // opening spans one complete short link and part of each neighbour.
    const hotelEdge = monticello && left > 4 && !dash;
    if (hotelEdge && road.id === 1215394622) return;
    let from = hotelEdge && starke && seg.z < hotelMouth.south
      ? (hotelMouth.south - edge(0)[1]) / seg.v : atDrive(seg.x) ? 3.8 : 0;
    let to = hotelEdge && road.id === 1215394623
      ? (hotelMouth.north - edge(0)[1]) / seg.v : atDrive(seg.x + length * seg.u) ? length - 3.8 : length;
    // Break the white shoulder at the fire apron on Saint Pauls.
    // Both lane widths meet inside the opening, between the returns.
    if (!dash && left < 0) {
      if (road.id === 1055886016) from = Math.max(from, (225 - edge(0)[0]) / seg.u);
      if (road.id === 1477357010) to = Math.min(to, (250 - edge(0)[0]) / seg.u);
    }
    // Leave the two Charlotte garage crossings and the tapered
    // ends of the pavilion gutter clear of shoulder paint.
    if (road.id === 20613336 && left < 0 && !dash) {
      if (seg.x < 0) to = Math.min(to, (-14.7 - edge(0)[0]) / seg.u);
      else if (seg.x < 16) return;
      else if (seg.x < 70) to = Math.min(to, (65.9 - edge(0)[0]) / seg.u);
    }
    // Charlotte runs west. End the outer stripe at the two curb
    // tangents of the Hall drive, including the short link between.
    if (road.id === 20613338 && left < 0 && !dash) {
      // Leave the short link from the Hall apron to the brick
      // crossing clear of an isolated dash beside the curb ramp.
      if (seg.x > 76.7 && seg.x < 85.14) return;
      const x = edge(0)[0];
      if (x > 151.7) to = Math.min(to, (151.7 - x) / seg.u);
      else from = Math.max(from, (139.99 - x) / seg.u);
    }
    const interval = dash ? 9 : length;
    for (let t = dash ? -(travelled % interval) : 0; t < length; t += interval) {
      const start = Math.max(from, t), end = Math.min(to, t + (dash ? 3 : length));
      // Start the additional dividers once both pockets have room.
      if (starke && dash && approachWidth(seg.z + start * seg.v).halfWidth < 6.8) continue;
      if (end <= start || (pocket && seg.x + start * seg.u > 191)) continue;
      // The outer dashes begin once the two York turn lanes fit.
      if (dash && road.id === 277422288 && left && seg.z + start * seg.v > 56) continue;
      const count = Math.ceil((end - start) / 1.5);
      let open = null;
      for (let j = 0; j <= count; j++) {
        const s = start + (end - start) * j / count;
        const [x, z] = edge(s);
        // The inner pair starts inside the open pocket so the lines
        // never cross or double back through the undivided stretch.
        const closed = hotelSetback(road.id, x, z) ||
          // The island gutter carries the inner stripe around Posey Lane.
          (!dash && left > 0 && x > 251 && x < 309 &&
            (road.id === 1360818083 || road.id === 20606327 || road.id === 690929534)) ||
          // Break the southbound edge stripe across the station service apron.
          (road.id === 794634701 && left < 0 && !dash && z > 199.3 && z < 208.55) ||
          // Stop the exchange approach stripes before the skew Bute crossing.
          (road.id === 1061019852 && z > 100.8 - (x + 305.5) * 0.445) ||
          (split * left < 0 && turnWidth(z) < 0.29) ||
          (road.id === 1585467994 && left < 0 && stationBay(z) > 0);
        // Leave space for the setback stop bars at the avenue crossings.
        if (j === count || closed || junctions.some(r => {
          // Keep the short paint fragments at Bank off the wider
          // brick crossing and the dropped curb at Chrysler Hall.
          if (r.road.id === 1478676484) return near(r, x, z, 2.5);
          const stop = dash && (saintPaulsCuts.has(r.road.id) || crossesBrambleton(r.road.id));
          return near(r, x, z, stop ? 3.4 : 1);
        })) {
          if (open !== null) {
            const points = [edge(open)];
            if (arena || taper || approach || boulevard || starke) {
              for (let d = open + 2; d < s; d += 2) points.push(edge(d));
            }
            points.push([x, z]);
            flat.ribbon(points, width, false);
          }
          open = null;
        } else if (open === null) open = s;
      }
    }
  };
  // The west edge beside the Green follows the sidewalk cutbacks.
  // From Bute to the Granby theatre the granite gutter is the lane edge.
  // At the clock tower both edge lines follow the fitted curbs.
  if (road.id !== clockApproach && (road.id !== 1217201552 || seg.z > 227.1)) {
    // The east gutter at MacArthur Green follows the event terrace.
    const terrace = road.id === 81975317 && seg.z > 400 && seg.z < 430;
    if (road.id !== 1585467992 && !terrace) line(white, -half + 0.32, 0.14);
    line(road.oneWay ? yellow : white, half - 0.32, 0.14);
  }
  if (arena || starke) {
    // Open a centre turn pocket and carry all six dividers through
    // to the adjacent five-lane sections of Monticello.
    for (const side of [-1, 1]) {
      line(white, arena ? side * half / 2 : side, 0.16, true);
      for (const offset of [-0.135, 0.135]) line(yellow, offset, 0.115, false, false, side);
    }
    return;
  }
  if (road.id === 555199920 && seg.z > 50) line(white, 0, 0.16, true);
  if (gaining) {
    for (const side of [-1, 1]) line(white, side * road.width / 4, 0.16, true, true);
  }
  for (let k = 1; k < lanes; k++) {
    const offset = road.width * (k / lanes - 0.5);
    if (road.oneWay || Math.abs(k - lanes / 2) > 0.5) line(white, offset, 0.16, true);
    else {
      line(yellow, offset - 0.135, 0.115);
      line(yellow, offset + 0.135, 0.115);
    }
  }
}

const insideBorder = ([x, z]) =>
  x > CORE.minX + 2 && x < CORE.maxX - 2 && z > CORE.minZ + 2 && z < CORE.maxZ - 2;

// Short sidewalk links around Brambleton's corners, in paving order.
// The endpoints meet the long slab runs. Reverse the Granby return so
// its last joint shares the first cut of the eastbound walk.
const cornerLinks = [
  // Boush, Pilot and Granby
  [400665837, 1, 3], [400685092, 1, 2], [400665834, 1, 2], [400665833, 0, 1],
  [400665832, 6, 8], [400685095, 3, 5], [1304315909, 0, 2], [1304315912, 2, 0],
  // Monticello and St Paul's, including the return below the Scope steps
  [1018874674, 0, 4], [1018874674, 5, 10], [1018874679, 0, 3], [1018874679, 6, 13],
  [1018874678, 8, 15], [400696230, 13, 17], [400696230, 20, 21],
];

// Follow the public sidewalks, including the split carriageways. The
// centre line of a street alone would run the kerb through the walk at
// several bends. Positive side is to the left along each mapped path.
function brambletonWalks(avenue, roads, paved, trees) {
  const paths = segments(paved);
  const cuts = roads.filter((r) => !avenue.includes(r)).concat(paths.filter(({ road }) => road.kind === 'crossing'));
  const runs = [];
  for (const path of paths) {
    const { road, at, length, u, v } = path;
    if (road.kind !== 'sidewalk' || length < 10) continue;
    const half = road.width / 2;
    if (!insideBorder(at(0, 0)) || !insideBorder(at(length, 0))) continue;
    const [x, z] = at(length / 2, 0);
    const street = avenue.find((r) => Math.abs(r.u * u + r.v * v) > 0.965 && near(r, x, z, 5.6));
    if (!street) continue;
    const side = Math.sign((street.x - x) * v - (street.z - z) * u);
    const breaks = cuts.filter((r) => near(r, x, z, length / 2 + 3));
    // Leave road mouths and crossings flush, with a half-metre margin.
    const kerbs = [];
    let start = 0.3;
    const end = length - 0.3;
    for (let t = start; t < end; t += 0.5) {
      const b = Math.min(t + 0.5, end);
      const p = at((t + b) / 2, side * (half + 0.11));
      if (!breaks.some((r) => near(r, ...p, 0.86))) continue;
      if (t - start > 1) kerbs.push([start, t]);
      start = b;
    }
    if (end - start > 1) kerbs.push([start, end]);
    runs.push({ at, length, half, side, kerbs, turn: Math.atan2(-v, u) });
  }
  // The hotel drive returns flare beyond the mapped lane. Reserve
  // their full splay plus the outer stone when sizing the tree seat.
  const hotelCuts = cuts.filter(({ road }) => road.id === 407837866 || road.id === 407837867);
  // Only fit guards to street trees behind the kerb. Keep the entire
  // 64 cm guard outside the walk, including at cross streets.
  const wells = [], narrow = [], flush = [];
  for (const tree of trees) {
    if (tree.boulevard) continue;
    const { at: [x, z] } = tree;
    if (!insideBorder(tree.at)) continue;
    if (paths.some((p) => near(p, x, z, 0.41))) continue;
    const run = runs.find(({ at, length, half, side, turn }) => {
      const [a, b] = at(0, 0);
      const t = (x - a) * Math.cos(turn) - (z - b) * Math.sin(turn);
      const offset = ((x - a) * Math.sin(turn) + (z - b) * Math.cos(turn)) * side;
      return t >= 0 && t <= length && offset >= half + 0.36 && offset <= half + 3.6;
    });
    if (run) {
      tree.guardRadius = 0.32;
      const tight = paths.some((p) => near(p, x, z, 0.76)) ||
        hotelCuts.some(r => near(r, x, z, 1.48 + 0.73));
      (tight ? narrow : wells).push([x, z, run.turn]);
    } else {
      // Short returns and the western verge have no long slab run.
      // Use flush grilles here to preserve the original trunk clearance.
      const street = avenue.find(r => near(r, x, z, 5.5));
      if (!street || paths.some(p => near(p, x, z, 0.51))) continue;
      flush.push([x, z, Math.atan2(-street.v, street.u)]);
    }
    tree.brambleton = true;
  }
  // Pave the bends flush. They carry no kerbs or new ironwork across
  // the ramps, and do not change the placement of the tree guards.
  const returns = cornerLinks.map(([id, a, b]) => {
    const path = paved.find(p => p.id === id);
    const pts = path.pts.slice(Math.min(a, b), Math.max(a, b) + 1);
    return { ...path, pts: a < b ? pts : pts.reverse() };
  });
  const corners = segments(returns).map(({ at, length, road, u, v }) =>
    ({ at, length, half: road.width / 2, turn: Math.atan2(-v, u) }));
  // A through driveway splits the sidewalk at its centreline. Pair
  // only the long, straight approaches with room for two bays on
  // either side. This includes the short link east of Saint Pauls.
  const approaches = [...runs, ...corners].filter(r => r.length >= 7);
  for (const { road, x, z } of cuts) {
    if (road.kind !== 'service') continue;
    const atDrive = ([u, v]) => Math.hypot(u - x, v - z) < 0.01;
    const before = approaches.find(r => atDrive(r.at(r.length, 0)));
    const after = approaches.find(r => atDrive(r.at(0, 0)));
    if (!before || !after) continue;
    before.driveEnd = after.driveStart = road.width / 2;
  }
  // Reserve a metre for the radial brick course plus the edge of
  // the adjoining flags. Keep the narrower wells in their fitted seats.
  const wellBorders = wells.filter(([x, z]) =>
    !paths.some(p => near(p, x, z, 1.2)) && !roads.some(r => near(r, x, z, 1.2)));
  return { runs, corners, wells, narrow, flush, wellBorders };
}

// Through walks on both sides of Granby and Boush. Order each chain
// along the walk so neighbouring pours share a mitre. Leave the ends
// at the crosswalks, before the painted bars and the turning lanes.
function downtownWalks(paths) {
  const mapped = new Map(paths.map(p => [p.id, p]));
  const runs = [];
  function pave(pts, width = 2.4, promenade = false) {
    for (const { at, length, u, v } of segments([{ pts }])) {
      // Trim the last panels on West Brambleton and south Granby
      // inside the border, allowing for their brick returns.
      let start = 0, end = length;
      while (start < end && !insideBorder(at(start, 0))) start += 0.5;
      while (end > start && !insideBorder(at(end, 0))) end -= 0.5;
      if (end - start < 1.2) continue;
      runs.push({ at: (t, d) => at(start + t, d), length: end - start, half: width / 2, turn: Math.atan2(-v, u), promenade });
    }
  }
  for (const [id, a, b, promenade] of [
    // The station forecourt and the second boarding island on Saint Pauls.
    [1324830693, 0, 2], [1324830694, 0, 2], [1324830695, 0, 1], [1324830696, 0, 1],
    [1324830697, 0, 1], [1324830709, 0, 1], [1324830706, 2, 0], [1324740273, 0, 1],
    // Bank Street between the station garage and the service court.
    [407973518, 0, 1, true],
    // The diagonal Monticello walks and the return along the showroom.
    [1272229019, 2, 0], [1304313770, 0, 1], [1304458823, 0, 1],
    [1304313771, 0, 1], [1272229018, 3, 0],
    // Monticello from the Olney fork toward Brambleton. Keep the west
    // bank split at Starke and finish both verges at the 741 crossing.
    [1304312513, 4, 7, true], [1304315910, 3, 0, true], [1304315909, 8, 7, true],
    // Turn the Brambleton slabs round the station, up to the drive.
    [1304315909, 5, 6, true],
    [1304312515, 2, 0, true], [1304315914, 3, 1, true],
    [1272229013, 1, 7], [1304315916, 1, 2], [1304315916, 4, 5],
    // Arts district to the two returns on Brambleton.
    [1272229002, 3, 0], [1304312511, 3, 5], [400665832, 2, 5, true],
    [1272229005, 0, 1], [1272229007, 1, 2], [1272229012, 1, 3, true], [1304315907, 5, 0],
    // From Brambleton to Charlotte, the theatre and Freemason.
    [400685095, 2, 3], [400685100, 0, 1], [1304315912, 3, 2], [1324738441, 0, 1],
    [400685141, 0, 4], [1312125743, 0, 2], [400685162, 4, 5],
    [400685163, 0, 1], [400685176, 1, 0],
    // The parallel lamp and railing walks down to College Place.
    [625191251, 0, 4, true], [625191260, 0, 3, true], [1492978535, 4, 8, true], [1492978534, 3, 4, true],
    // Through the curved Student Center court and along the Monticello return.
    [625191262, 0, 7, true], [625191261, 1, 3, true],
    // Both banks of Monticello below the west forks of the arena.
    [400696218, 0, 5, true], [392769146, 0, 3, true],
    // The west walk from the Bute ramp to the Charlotte return.
    [1324738438, 0, 2, true], [1324738438, 3, 5, true],
    // MacArthur Green, past the event terrace and cinema arcade.
    [392769217, 1, 3 + arcadeAxis.length, true],
    // Follow the store return along Freemason and the theatre loading side.
    [1454030439, 0, 4], [625191261, 3, 6],
    // West Brambleton across the hotel frontage and studio return.
    [400661297, 2, 4], [1493522573, 1, 0], [400685107, 1, 2],
    // The station walk turns onto Charlotte at the corner of 440.
    [407973514, 2, 5],
    // Keep the through walk jointed around the Monticello–Charlotte fan.
    [400696218, 5, 20, true],
    // Chrysler Hall, from the Charlotte steps around the Little Hall drive.
    [400696218, 20, 21],
    // Boush at the studios, York and Bute.
    [400661301, 3, 5], [400661302, 0, 3], [400661303, 0, 3],
    [400665810, 1, 0], [400665837, 0, 1], [400685094, 0, 1], [400685093, 0, 2],
    [400685106, 4, 3],
    // Carry the scored paving around both ends of the exchange.
    [400685102, 0, 4], [400685101, 3, 2],
    // Wrap the garage up to the Bute drive.
    [400685103, 5, 0, true], [400685105, 2, 0, true], [400685104, 12, 10, true],
    // Both carriageways, stopping at the Freemason and College crossings.
    [400685138, 3, 0], [400685154, 1, 0], [400685159, 2, 0], [400685158, 2, 0],
    [1492978531, 2, 0, true], [625191252, 5, 10],
    [1317014267, 2, 3, true], // College Place return at Freemason Harbour
    // From the museum steps around the East Freemason bend.
    [625191245, 6, 2, true],
    // Follow the Rotunda bend. Break the east walk at the access road.
    [392769158, 1, 13, true],
    [1324830701, 16, 18], [1324830702, 0, 1], [1324826944, 2, 0], [1324826943, 3, 0],
  ]) {
    const path = mapped.get(id);
    const pts = path.pts.slice(Math.min(a, b), Math.max(a, b) + 1);
    if (id === 392769158) pts[0] = rotundaJoint(path)(0);
    pave(a < b ? pts : pts.reverse(), path.width, promenade);
  }
  // Resume at the far side of each service drive. These short
  // sections are the hand-laid walks on the two commercial blocks.
  const granby = z => [-161.13 + (z - 134.1) * 0.008, z];
  for (const [a, b] of [[117, 130.6], [137.5, 198.6], [205.4, 223.6]]) pave([granby(a), granby(b)]);
  // The mapped crossing cuts into the lane at the garage. Keep the
  // through paving behind the gutter until it meets the festival walk.
  pave([mapped.get(407973514).pts[5], [-14.7, 122.24], [10.1, 122.4], mapped.get(407973516).pts[0]]);
  // The wider flags at the east doors are laid by hallApproach.
  // Join the two Charlotte runs across the drive and turn the brick
  // borders towards the crossing. Butt the side paths into the flags.
  const hall = mapped.get(400696218).pts;
  pave([hall[21], ...hall.slice(30, 36).reverse()]);
  // Meet the southern border of the through flags at the bay head.
  pave([[hall[35][0], hall[35][1] - 1.2], [hall[36][0], 73.93]]);
  pave([mapped.get(400696220).pts[0], [139.6, hall[22][1]]]);
  // The dock apron in hallApproach spans the break between the
  // straight runs. The east return bends towards the boulevard.
  pave([[58, 30.74], [88.6, 30.74]], 3.4);
  pave([[103.7, 30.74], [119.8, 30.74], [133.46, 27.19]], 3.4);
  // No raised edge or street furniture across the service drive.
  const crossing = mapped.get(400696226);
  pave(crossing.pts.slice(1, 4).reverse(), crossing.width);
  // Wrap the arts centre, keeping the brick edge clear of the stair.
  pave([[90, 124.7], [89.72, 163.8]]);
  pave([[92.6, 121.88], [114.92, 121.36], [141, 121.7]], 1.94);
  pave([mapped.get(400685159).pts[0], mapped.get(400685158).pts[2]]);
  return runs;
}

// Walk south on both banks of St Paul's. Stop at the Brambleton
// returns, crossing fans and the Hall loading drive. Side points to
// the traffic, so access covers always land in the kerb-side margin.
function saintPaulsWalks(paths) {
  const runs = [];
  for (const [id, from, to, side, end] of [
    [400696226, 8, 3, 1, 2.1], // Scope exhibition entrance to Bute
    [400696226, 1, 0, 1, 0],
    [400696218, 24, 27, 1, 1.8], // Little Hall to Charlotte
    [1324742401, 0, 2, -1, 0], // Wood to the engine apron
    [1324830691, 0, 1, -1, 1.8], // station lawn
    [400696230, 10, 6, -1, 2.4], // opposite the exhibition entrance
    [400696246, 21, 22, -1, 11], // apartment porches
  ]) {
    const path = paths.find(p => p.id === id);
    const pts = path.pts.slice(Math.min(from, to), Math.max(from, to) + 1);
    if (to < from) pts.reverse();
    // The mapped line converges on the edge stripe just before Bute.
    // Ease the finish back onto the concrete without moving the path.
    if (id === 400696230) {
      const [x, z] = pts.at(-1);
      pts[pts.length - 1] = [x + 0.94, z - 0.46];
    }
    const spans = segments([{ ...path, pts }]);
    for (const [i, { at, length, u, v }] of spans.entries()) {
      const trim = i === spans.length - 1 ? end : 0;
      runs.push({ at, half: path.width / 2, length: length - trim, turn: Math.atan2(-v, u), side });
    }
  }
  return { runs, margins: [] };
}

export function boulevards(plan, plaza) {
  const white = new Flat(), yellow = new Flat(), grass = new Flat(), stalls = new Flat();
  const brick = new Flat();
  const roads = segments(plan.roads);
  const paths = segments(plan.paths);
  const crossings = paths.filter((s) => s.road.kind === 'crossing');
  const streets = roads.filter((s) => s.road.kind !== 'service').concat(crossings);
  const trees = [];
  const nearBuilding = (x, z) => plan.buildings.some(({ box, ring }) => {
    if (x < box.minX - 3 || x > box.maxX + 3 || z < box.minZ - 3 || z > box.maxZ + 3) return false;
    return within(ring, x, z) || [-2.4, 2.4].some((dx) => [-2.4, 2.4].some((dz) => within(ring, x + dx, z + dz)));
  });
  const plant = (x, z, segment) => {
    // Keep the pots in the brick verge as the two turn lanes flare
    // towards the ends of the arena block. Measure from the asphalt.
    const planter = segment.road.id === 1379124914 && x > segment.x && z > 8 && z < 41;
    if (planter) {
      const axis = segment.x + (z - segment.z) * segment.u / segment.v;
      x = Math.max(x, axis + arenaHalfWidth(segment.road, z) + 1.64);
    }
    if (plaza && within(plaza.ring, x, z)) return;
    // Keep open views across Monticello to the flying buttresses and
    // avoid crowding the plaza approaches on Charlotte Street.
    if (x > -98 && x < -81 && z > -84 && z < 8) return;
    if (x > -96 && x < -68 && z > 51 && z < 76) return;
    if (nearSignal(x, z)) return;
    if (z > 97 && z < 104 && (Math.abs(x - 19) < 6 || Math.abs(x + 50) < 6 || Math.abs(x - 73) < 6)) return;
    if (STOPS.some(({ at }) => Math.hypot(x - at[0], z - at[1]) < 5)) return;
    if (nearBuilding(x, z) || roads.some((r) => near(r, x, z, 1.4)) || paths.some((p) => near(p, x, z, 0.35))) return;
    if (trees.some(({ at }) => Math.hypot(x - at[0], z - at[1]) < 9)) return;
    const tree = { id: -1000 - trees.length, at: [x, z], size: 0.88 + 0.08 * (trees.length % 4) };
    if (segment.road.name === 'Granby Street' && z > 70 && z < CORE.maxZ - 1) {
      tree.granby = { turn: Math.atan2(-segment.v, segment.u) };
    }
    if (planter && !paths.some(p => near(p, x, z, 1.4))) {
      tree.planter = true;
      tree.guardRadius = 0.94;
    }
    // Match the grate to the free verge, including the short diagonal
    // approaches to crossings. Keep the entire crown inside the map.
    if (segment.road.name === 'Saint Pauls Boulevard' &&
        x > CORE.minX + 8 && x < CORE.maxX - 8 && z > CORE.minZ + 8 && z < CORE.maxZ - 8) {
      const fits = radius => !paths.some(p => near(p, x, z, radius + 0.04));
      const radius = fits(0.94) ? 0.94 : fits(0.57) ? 0.57 : 0.34;
      // A clipped brick course fits only in the broad verges. Its
      // farthest corner stays inside the existing road clearance.
      tree.boulevard = { turn: Math.atan2(-segment.v, segment.u), radius, apron: radius > 0.6 && fits(1.34) };
      tree.clearance = 3.92;
      if (radius > 0.34) tree.guardRadius = 0.33;
    }
    trees.push(tree);
    return true;
  };

  for (const seg of roads) {
    const { road, length, at, travelled, x, z } = seg;
    // Continue the lane markings around the bend west of Duke. The
    // planted divider and curb returns there follow the widening lanes.
    const belmont = road.name === 'West Brambleton Avenue' && x < -465 &&
      Math.min(x, at(length, 0)[0]) >= WALK.minX + road.width / 2;
    if (!belmont && (Math.abs(x) > 465 || Math.abs(z) > 475)) continue;
    const boush = road.name === 'Boush Street';
    const westCharlotte = road.name === 'West Charlotte Street';
    if (!boush && !westCharlotte && !avenues.has(road.name)) continue;
    // NorthWalks carries both stripes and the median past the churchyard.
    if (road.id === 1493537471 || road.id === 690929536) continue;
    if (road.id === studioApproach || road.id === studioFront) continue; // marked with the taper on Boush
    if (boush) {
      const margin = road.width / 2;
      if ([at(0, 0), at(length, 0)].some(([px, pz]) => px < CORE.minX + margin || px > CORE.maxX - margin ||
        pz < CORE.minZ + margin || pz > CORE.maxZ - margin)) continue;
    }
    const mid = at(length / 2, 0);
    const junctions = streets.filter((r) => r.road.name !== road.name && near(r, ...mid, length / 2 + road.width));
    // The two forks share one paved intersection at the plaza.
    if (!olneyFork.has(road.id) && !plazaJunction(road.id, ...mid)) mark(seg, junctions, white, yellow);
    if (westCharlotte || belmont) continue;
    // Pave the outer verge. BoushStreet follows both carriageways to lay the median.
    if (boush) {
      if (road.oneWay && mid[1] > 152 && mid[1] < 420) {
        const offset = -road.width / 2 - 2.65;
        let start = 0;
        for (let t = 0; t < length; t++) {
          const end = Math.min(t + 1, length);
          if (!junctions.some(r => near(r, ...at((t + end) / 2, offset), 1.45))) continue;
          if (start < t) brick.ribbon([at(start, offset), at(t, offset)], 4.9, false);
          start = end;
        }
        if (start < length) brick.ribbon([at(start, offset), at(length, offset)], 4.9, false);
      }
      continue;
    }
    // Brick aprons follow Granby's bends under the mapped sidewalks.
    // Leave both the side streets and narrower service alleys open.
    if (road.name === 'Granby Street' && mid[1] > -390 && mid[1] < 410) {
      const pieces = Math.ceil(length);
      for (const side of [-1, 1]) {
        const edge = (t, d) => at(t, side * (road.width / 2 + d));
        for (let i = 0; i < pieces; i++) {
          const a = length * i / pieces, b = length * (i + 1) / pieces;
          const p = edge((a + b) / 2, 3);
          if (roads.some((r) => r.road.name !== road.name && near(r, ...p, 0.8))) continue;
          brick.shape([edge(a, 0.62), edge(b, 0.62), edge(b, 6.9), edge(a, 6.9)]);
        }
      }
    }
    // The dedicated medians stop short of the marked crossings.
    const islands = (road.name === 'Saint Pauls Boulevard' && mid[1] > -274 && mid[1] < 385) ||
      (road.name === 'West Brambleton Avenue' && mid[0] > -360);
    if (road.oneWay && road.kind === 'primary' && !islands) {
      const median = road.width / 2 + 0.8;
      grass.ribbon([at(0, median), at(length, median)], 3.6);
    }
    // Try the verge first. If the sidewalk occupies it, try its other side.
    for (const side of road.oneWay ? [-1] : [-1, 1]) {
      for (let t = (17 + side * 3 - travelled % 15) % 15; t < length; t += 15) {
        for (const setback of [2.2, 5.4]) {
          if (plant(...at(t, side * (road.width / 2 + setback)), seg)) break;
        }
      }
    }
  }
  // A mapped crossing may include a long link along the sidewalk.
  // Paint only runs that cross the roadway, leaving the rest as concrete.
  const bars = new Flat(), walks = new Flat(), crossingBed = new Flat();
  // The mapped sidewalk crosses the mouth of Posey Lane as one way.
  // End the paving and the soldier courses at the two curb ramps.
  const paved = plan.paths.flatMap(p => {
    // The hotel and tower links span Main and Atlantic above traffic.
    if (p.id === 408470349 || p.id === 408470350) return [];
    // YoungWalks follows the turn into Olney, clear of the gutter.
    if (p.id === 1304456983) return [];
    // The last three legs turn onto the brick walk at Town Point Center.
    if (p.id === 611709202) return [{ ...p, pts: p.pts.slice(0, -3) }];
    // GranbyStreet fits the narrow walks between the Plume shop
    // fronts and the gutter. Keep only the continuations beyond them.
    if (p.id === 611709199) return [{ ...p, pts: p.pts.slice(0, -1) }];
    if (p.id === 611709207) return [{ ...p, pts: p.pts.slice(6) }];
    if (p.id === 611709205 || p.id === 611709206 || p.id === 613609600) return [];
    if (p.id === 392769217) {
      return [{ ...p, pts: [...p.pts.slice(0, 3), ...arcadeAxis, ...p.pts.slice(3)] }];
    }
    // Give the arched frontage a full-width through walk. The original
    // straight link clips the brick piers towards the Bute crossing.
    if (p.id === 400685103) {
      const [bute, york, bend, ...rest] = p.pts;
      return [{ ...p, pts: [bute, [-328.45, 107.18], [-350.08, 63.55], york, bend, [-401.34, 83.52], ...rest] }];
    }
    // The straight links from the zebra cut through the Starke
    // gutters. Keep the paving parallel to the road past both lawns
    // before resuming the mapped walk towards 741 Monticello.
    if (p.id === 1272229013 || p.id === 1304315916) {
      const { at, road, length } = roads.find(s => s.road.id === 20608291 && s.travelled > 0);
      const north = p.id === 1272229013;
      const offset = (north ? 1 : -1) * (road.width / 2 + 0.66 + p.width / 2);
      const pts = [p.pts[0], at(1.94, offset), at(length, offset)];
      if (north) pts.push(p.pts[1], [-148.48, -217.58], [-143.6, -218.91], [-133.8, -220.3], p.pts[2]);
      else pts.push(...p.pts.slice(2));
      return [{ ...p, pts }];
    }
    // The straight line between the two crossings cuts into the
    // carriageway. Fit the panels behind the south curb at each bend.
    if (p.id === 1454030439) {
      const { pts, width } = plan.roads.find(r => r.id === 1585467993);
      const offset = width / 2 + 0.52 + p.width / 2;
      const bends = pts.slice(2, 5).map(([x, z]) => [x, z + offset]);
      return [{ ...p, pts: [p.pts[0], ...bends, p.pts[1]] }];
    }
    if (p.id !== 400696231) return [p];
    const [a, corner, b] = p.pts;
    const ramp = end => {
      const t = 7.64 / Math.hypot(end[0] - corner[0], end[1] - corner[1]);
      const start = corner.map((v, i) => v + (end[i] - v) * t);
      // The crossing sits back from the avenue, beyond the curb radius.
      const lip = [start[0] + 0.36 * (corner[0] - start[0]) + 0.46,
        start[1] + 0.36 * (corner[1] - start[1]) + 2.89];
      walks.ribbon([start, lip], p.width);
      return { start, lip };
    };
    const west = ramp(a), east = ramp(b);
    bars.stripes([west.lip, east.lip], p.width);
    return [{ ...p, pts: [a, west.start] }, { ...p, pts: [east.start, ...p.pts.slice(2)] }];
  });
  for (const p of paved) {
    if (p.id === 611704389) continue; // AtlanticStreet fits the walk to the folded tower walls
    if (p.id === 472377142) continue; // Monticello's ramp ends on the brick track crossing
    // Fitted paving follows the south Charlotte walk and the rail bend.
    if (p.id === 1312125737 || p.id === 1492972453) continue;
    // ButeWalk lays brick across the last leg in front of St John's.
    if (p.id === 1324744800) {
      walks.ribbon(p.pts.slice(0, -1), p.width, false);
      continue;
    }
    // Granby's short diagonal refuge is paved square to the two ladders.
    if (p.kind !== 'crossing' && p.id !== CIRCLE && p.id !== 1304315919) walks.ribbon(p.pts, p.width);
  }
  const avenue = roads.filter(({ road }) => road.name === 'West Brambleton Avenue' || road.name === 'East Brambleton Avenue');
  // Use the driveway width to end the paint at each sidewalk landing.
  // Each of these crossings is split at the service lane's centre line.
  const crossingDrives = new Map([
    ...westDrives,
    ...northDrives,
    ...southDrives,
    [1304456989, 20588064], [1304456990, 407836640], // school and community center
    [1324744806, 776894240], // Posey Lane between the townhouse rows
    [1394243327, 407555097], // Wood Street service entrance
    [1394243324, 367316759], [1394243326, 367316757], // postal drives
    [1215394584, 407973493], [1215394585, 20593380], // Bank Street
    [1215394586, 408624613], // west walk at 437 Granby
  ]);
  // Use the same split as the paint for the concrete ramp and its
  // granite sill, even on the diagonal at College Place.
  const landings = [], eastRamps = [], eastPaint = [];
  // At Charlotte some mapped paths end on the curb and others bend
  // partway across the road. Pair the sills across each return so
  // the paint stops square to both ramps and misses the signal bases.
  const charlotte = new Map([
    [1312125741, [[-173.99, 95.62, 2.62], [-166.39, 96.09, 3.02]]],
    [1454030437, [[-173.4, 113.78, 2.98], [-165.77, 113.72, 3.27]]],
    [1312125736, [[-177.3, 105.59, 1.84], [-177.7, 110.76, 1.84]]],
    [392769142, [[-162.16, 106.04, 2.6], [-162.25, 111.21, 1.88]]],
    // Stop the ladder at the Webster gutters, clear of the end wall.
    [1492972454, [[-127.73, 112.13, 2.58], [-120.07, 112.13, 2.14]]],
  ]);
  for (const [id, ends] of charlotte) {
    const width = id === 1492972454 ? 2.5 : 3.2;
    crossingBed.ribbon(ends, width, false);
    bars.stripes(ends, width, 0.55, 0.65);
    for (const [i, [x, z, length]] of ends.entries()) {
      const [a, b] = ends[1 - i], span = Math.hypot(a - x, b - z);
      const u = (a - x) / span, v = (b - z) / span;
      const at = (t, d) => [x + (t - length) * u + d * v, z + (t - length) * v - d * u];
      landings.push({ at, length, width, granby: true });
    }
  }
  // Square off the two through walks where they meet the north ramps.
  walks.ribbon([[-176.62, 96.75], [-177.16, 103.86]], 2.4, false);
  walks.ribbon([[-161.9, 99.1], [-162.08, 103.51]], 2.4, false);
  const granbyCrossings = new Set([
    1492972455, 1492972456, 1492972457, 392769147, // Bute at Granby
    392769150, 1492978521, 1492978522, 1492978523, // Freemason
  ]);
  // Retained crossings beyond the walk square still need their paint
  // cut at each carriageway, including both sides of City Hall Avenue.
  const outerCrossings = new Set([...westCrossings, ...eastCrossings, ...northCrossings, ...southCrossings,
    392769136, 1493522566, 1493522567, 1493522570, // Duke at Brambleton
    611709187, // Granby at Main
    611704381, 611704385, 1442590952, 611704384, // Main Street Tower at Atlantic and Bank
    611704396, 1493526846, 1493526847, 1493526848]);
  const downtownCrossings = new Set([
    1304456984, 1304456986, 1304456988, 1304456989, 1304456990, // Olney and Whitaker
    392769143, 1304309776, 1304309778, 1312125744, 1492961072, 1492961075, // York and Bute
    392769141, 392769221, 1492978517, 1492978519, 1492978520, // Boush
    1324744806, 1324744816, // Posey Lane at the court and Bute
    ...granbyCrossings, ...outerCrossings,
  ]);
  const splitCrossings = new Set([
    ...crossingDrives.keys(),
    1304315908, // Granby at Starke
    392769156, 1454030440, 1454030438, 407973508, 625191248, // Freemason
    1324737886, 1478676485, 1492972451, 1492972452, // Scope Plaza
    ...downtownCrossings,
  ]);
  for (const { road, at, length } of crossings) {
    if (road.id === 1304304266) continue; // one ladder from Yarmouth to the island in WestWalks
    if (road.id === 1324826984) continue; // two Market ladders and a paved refuge in MarketStreet
    if (road.id === 1454030443) continue; // brick table between the Green and the station
    // SouthWalks fits the Llewellyn ladders to the two corner fans and island.
    if (road.id === 1304305175 || road.id === 1304305177 || road.id === 1304305179) continue;
    // NicholsonWalk separates the east service crossing from the Whitaker landing.
    if (road.id === 1304464018) continue;
    // YoungWalks fits both Olney crossings to the skewed curb lines.
    if (road.id === 1304456980 || road.id === 1304458828 || road.id === 1304458829) continue;
    if (road.id === 611709211) continue; // Plume and Atlantic loop fitted to the gutters in AtlanticStreet
    if (road.id === 611704391) continue; // Plume ladder cut to both gutters in AtlanticStreet
    if (road.id === 611704390 || road.id === 1158057042) continue; // Bank and Plume refuge in AtlanticStreet
    // WatersideDrive splits the ladders at the two refuge islands.
    if (road.id === 408075476 || road.id === 612811015 || road.id === 408075475 || road.id === 1493619919) continue;
    if (road.id === 408624563 || road.id === 392769160) continue; // continuous ladders at the Tide bend in MonticelloMedian
    if (road.id === 400665838 || road.id === 1324738440) continue; // Bute and grand stair in PlazaApproach
    if (road.id === 392769157) continue; // four continuous crossings at the Baylor corner in BankStreet
    if (road.id === 1304315911 || road.id === 1304315915) continue; // fitted to the Starke and Monticello gutters
    if (olneyCrossings.has(road.id)) continue; // fitted to the refuge islands in MonticelloNorth
    if (charlotte.has(road.id) || platformCrossings.has(road.id)) continue;
    if (road.id === 408624565 || road.id === 1492977175 || road.id === 1492977177) continue; // Brooke to City Hall in GranbyStreet
    if (road.id === 1492977176 || road.id === 392769208) continue; // tower corner in GranbyStreet
    if (road.id === 392769204) continue; // all three City Hall ladders follow the Boush returns
    if (road.id === 392769202 || road.id === 1413495035) continue; // Plume corners in GranbyStreet
    if (road.id === 1492977170) continue; // full-width ladder to Monticello Arcade in AtlanticStreet
    if (road.id === 611709185 || road.id === 611709209) continue; // both Selden approaches in AtlanticStreet
    if (road.id === 611709190) continue; // skew ladder between the Main Street kerbs in GranbyStreet
    if (road.id === 625191254 || road.id === 625191256) continue; // fitted to the campus gutters in GranbyStreet
    if (road.id === 1215394612) continue; // paired Yarmouth parking cuts in WestWalks
    if (road.id === 1478676484) continue; // brick crossing at the Scope steps in PlazaApproach
    if (road.id === 1215394583 && at(0, 0)[0] > 74) continue; // one crossing between Bank's curved kerbs
    if (road.id === 1215394582) continue; // continuous walk across the two aprons at 440
    // One continuous ladder over the Boush fork, laid with the hotel kerb.
    if (road.id === 1493522574 || road.id === 1493522576) continue;
    if (road.id >= 1272229008 && road.id <= 1272229011) continue; // four Olney ladders in GranbyStreet
    if (road.id === 1493526851) continue; // skew Cumberland sills in MarketStreet
    if (road.id === 1140671179) continue; // fitted to the Magazine Lane return in BrambletonStreet
    if (road.id === 1215394591) continue; // fitted to the bank drive on Boush
    if (saintPaulsCuts.has(road.id) || crossesBrambleton(road.id)) continue;
    const pts = [at(0, 0), at(length, 0)];
    // The Duke and Olney ladders meet on the turning pad in DukeWalk.
    // Omit whole stripe pitches so the paint outside the pad stays put.
    if (road.id === 400661296) {
      const from = road.pts.findIndex(([x, z]) => x === pts[0][0] && z === pts[0][1]);
      if (from === 1) pts[1] = at(length - 3 * 1.2, 0);
      if (from === 2) pts[0] = at(4 * 1.2, 0);
    }
    // The north-south leg across the tracks is a single ladder
    // between the two fitted sills. Keep the east-west leg here.
    if (road.id === 1478676485 && pts[0][1] > 99) continue;
    // On the north side of Brambleton the last crossing link starts
    // on the offset Saint Pauls centreline, not midway across the lanes.
    if (road.id === 1018874677 && pts[0][0] === road.pts.at(-2)[0]) {
      const carriageway = roads.find(r => r.road.id === 1355600007).road;
      const [edge] = boulevardSection(carriageway, pts[0][1]);
      bars.stripes([pts[0], at(edge, 0)], road.width);
      // Fan the flags from the angled brick border to a square sill.
      const span = length - edge - 1.2;
      landings.push({ width: road.width, length: span,
        at: (t, d) => at(edge + (span - 0.56 * d) * (1 - t / span), -d) });
      continue;
    }
    // Bute and College Place are paved between the two carriageways.
    // Each of these middle links runs from one road centre to the other.
    if ((road.id === 392769143 && length > 10) || (road.id === 1312125744 && length > 11) ||
        (road.id === 392769221 && length > 10)) {
      bars.stripes(pts, road.width);
      continue;
    }
    const mid = at(length / 2, 0);
    // A long crossing can have its midpoint on the median or sidewalk.
    // Split at the actual road edges to keep the islands and ramps clear.
    if ((pts.every(insideBorder) || outerCrossings.has(road.id)) && (splitCrossings.has(road.id) || avenue.some((r) => near(r, ...mid, 12)))) {
      const drive = crossingDrives.get(road.id);
      const local = roads.filter((r) => (r.road.kind !== 'service' || r.road.id === drive) && near(r, ...mid, length / 2 + 1));
      const n = Math.ceil(length / 0.2);
      let start = 0, asphalt;
      for (let i = 0; i <= n; i++) {
        const sample = at((i + 0.5) * length / n, 0);
        const tracks = (road.id === 392769156 || road.id === 1454030440) && sample[0] > -90 && sample[0] < -78;
        const garage = road.id === 625191248 && sample[0] > 13.25 && sample[0] < 21.95;
        const onRoad = i < n && (tracks || garage || crossesFork(road.id, ...sample)
          || local.some((r) => near(r, ...sample, 0)));
        if (i && (onRoad !== asphalt || i === n)) {
          const run = [at(start, 0), at(i * length / n, 0)];
          if (asphalt && eastCrossings.has(road.id)) eastPaint.push({ id: road.id, run, width: road.width });
          else if (asphalt) bars.stripes(run, road.width);
          else {
            // The Bute and Charlotte landings in PlazaApproach fan to the
            // surveyed curb. A square-ended ribbon projects into the road.
            // On the exchange block the mitred walks meet the York
            // and Bute ramps at different offsets from the survey nodes.
            const inset = start === 0 && road.id === 1304309778 ? 0.81
              : start === 0 && road.id === 392769143 ? -1.16 : 0;
            const plazaApron = road.id === 1492972451 ||
              (road.id === 1324737886 && run[1][1] < 105);
            if (!plazaApron) walks.ribbon([at(start + inset, 0), run[1]], road.width, false);
            const span = i * length / n - start;
            if (eastCrossings.has(road.id)) eastRamps.push({ id: road.id, run, width: road.width, first: start === 0, last: i === n });
            if ((start === 0 || i === n) && span > 1.3 && span < length && downtownCrossings.has(road.id)) {
              // Face the last flag towards the asphalt. Leave
              // intermediate median refuges in their own paving.
              const edge = start;
              const point = edge ? (t, d) => at(edge + span - t, -d) : at;
              landings.push({ at: (t, d) => point(t + inset, d), length: span - inset,
                width: road.width, crossing: road.id, granby: granbyCrossings.has(road.id) });
            }
          }
          start = i * length / n;
        }
        asphalt = onRoad;
      }
    } else if (roads.some((r) => near(r, ...mid, 0))) bars.stripes(pts, road.width);
    else walks.ribbon(pts, road.width);
  }
  // Leave the station pull-off unplanted, without renumbering the
  // generated trees on subsequent blocks or leaving lawn discs behind.
  const planted = trees.filter(({ at: [x, z] }) => x < -73 || x > -70 || !stationBay(z));
  // Raise the canopy over display windows, especially the theater prow.
  for (const tree of planted) {
    const [x, z] = tree.at;
    if (x > -178 && x < -159 && z > 70 && z < 410) {
      tree.clearance = Math.hypot(x + 175, z - 198) < 4 ? 5.75 : 4.35;
    }
  }
  // Move the well out of the Queen Street stair apron before sizing
  // the grilles. Keep the tree on the same line behind the through walk.
  const stairTree = planted.find(({ at: [x, z] }) => x > 216 && x < 226 && z > -179 && z < -173);
  if (stairTree) stairTree.at = [212.55, -173.89];
  const brambleton = brambletonWalks(avenue, roads, paved, planted);
  for (const tree of planted) {
    // The station walk has rectangular planting beds inset in the brick.
    if (stationTree(tree)) continue;
    if (!tree.guardRadius && !tree.brambleton && !tree.boulevard && !tree.granby) grass.disc(...tree.at, 1.2);
  }
  return { white, yellow, grass, brick, stalls, borders: [], trees: planted, bars, walks, bays: [], lotSegments: { roads, paths }, brambleton, landings, eastRamps, eastPaint, crossingBed,
    downtown: downtownWalks(paved), saintPauls: saintPaulsWalks(paved) };
}
