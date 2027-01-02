import { curb as graniteCurb, sidewalkCurb } from './PlazaApproach.js';
import { banks, panels } from './props/WalkRuns.js';
import { courtRim } from './MarketLayout.js';
import { building, plan, within } from './plan.js';
import { Flat } from './geometry.js';
import { placeEntries } from './landmarks/MonticelloArts.js';
import { courtBays, courtDepth } from './landmarks/MonticelloCampus.js';
import { theatrePortal } from './landmarks/NorVa.js';
import { edgeFrame } from './landmarks/Frontage.js';
import { face } from './landmarks/StreetFront.js';
import { arch, greenSill, liftGate, plazaBays, terraceOpenings } from './landmarks/MacArthur.js';
import { GreenPaving, HALF_WALK, HALF_FIELD, RIM, SECTORS, seatOffsets } from './props/GreenPaving.js';
import { FRONTAGE } from './materials.js';
import { gardenSeats } from './props/GreenGardens.js';
import { STREET } from './landmarks/Podium.js';

export const GREEN = 407973532;
export const CIRCLE = 407973521;
// Ease the walk around the two tree wells between the event floor
// and the drive. Only the paving shifts, the mapped path stays put.
export const arcadeAxis = [[-71.97, 370.65], [-72.4, 374.8], [-72.26, 391.4], [-71.11, 402]];

// Both the gallery aprons and the street verge follow the bent walk.
function arcadeCentre(z) {
  const i = arcadeAxis.findLastIndex(([, start]) => start <= z);
  const [x, a] = arcadeAxis[i];
  const [u, b] = arcadeAxis[i + 1] ?? plan.paths.find(p => p.id === 392769217).pts[3];
  return x + (u - x) * (z - a) / (b - a);
}

const CX = -33.1, CZ = 326.17;
const lawnEast = [-2, 284.2], lawnWest = [-67, 284];
// A common mitre keeps both stone borders continuous past the flare.
const galleryMitre = [[10.44, 316.56], [12.02, 318.37]];
const eastLawn = [[9, 318], [8.3, 288]];
const spokes = new Set([407973523, 407973525, 407973528, 407973530, 1055784497]);

// The mapped loop surrounds the flower bed. Keep the edge flush so
// walkers can still cross the circle from any of the five approaches.
function roundel({ brick, walks }, paving, shadows) {
  const point = (r, a) => [CX + r * Math.cos(a), CZ + r * Math.sin(a)];
  const ring = r => Array.from({ length: SECTORS }, (_, i) => point(r, i * 2 * Math.PI / SECTORS));
  brick.shape(ring(3.4));
  walks.shape(ring(RIM), [ring(2.87).reverse()]);
  paving.roundel(point, shadows);
}

function monticelloAprons(paths, avenues) {
  // Set the aprons of both buildings against the same edge of the
  // mapped walk. Keep the brick edge uninterrupted across the drive.
  const { pts, width: span } = paths.find(p => p.id === 625191261);
  const [u, v] = edgeFrame(pts[2], pts[3]).point(0, span / 2);
  const slope = (pts[3][0] - pts[2][0]) / (pts[3][1] - pts[2][1]);
  const walkEdge = z => u + (z - v) * slope;
  theatreAprons(avenues, walkEdge);
  const { ring } = building(407402893);
  const wall = edgeFrame(ring[0], ring[1]);
  for (const [centre, depth, width] of [[3.99, 1.64, 5.12], [13.595, 1.33, 5.27]]) {
    const [x, z] = wall.point(centre, -depth);
    const length = walkEdge(z) - x;
    const at = (t, d) => {
      const [a, b] = wall.point(centre - d, -depth);
      return [a + t / length * (walkEdge(b) - a), b];
    };
    avenues.walks.shape([at(0, width / 2), at(length, width / 2),
      at(length, -width / 2), at(0, -width / 2)]);
    avenues.landings.push({ at, length, width, files: 4 });
  }
}

function theatreAprons(avenues, walkEdge) {
  // Set out the two aprons from the inset doors to the mapped
  // through walk. Leave a brick strip on axis with the dividing pier.
  const { ring } = building(408721998);
  const { brick, walks } = avenues;
  const wall = edgeFrame(ring[2], ring[3]);
  const [a, b, c, d] = theatrePortal(wall);
  const doors = edgeFrame(b, c);
  const fan = z => [walkEdge(z), z];
  walks.shape([a, b, c, d, fan(d[1] + 1.18), fan(a[1] - 1.18)]);
  for (const side of [-1, 1]) {
    const centre = doors.length / 2 + side * 2.76;
    const [x, z] = doors.point(centre), length = walkEdge(z) - x;
    const at = (t, offset) => {
      const [u, v] = doors.point(centre - offset);
      return [u + (walkEdge(v) - u) * t / length, v];
    };
    avenues.landings.push({ at, length, width: 4.72, files: 4 });
  }
  // The narrow passage between the buildings is open to the avenue.
  // Fit one row of flags inside the brick margins all the way back.
  const college = building(407402893).ring;
  brick.shape([ring[4], ring[3], wall.point(wall.length, 2.66), [-93.45, 381.72],
    college[0], college.at(-1)]);
  const run = edgeFrame([-123.16, 380.02], [walkEdge(380), 380]);
  walks.ribbon([run.point(0), run.point(run.length)], 1.86, false);
  avenues.landings.push({ at: run.point, length: run.length, width: 1.86 });
}

// Turn the diagonal entrance into the long walk beside the garage.
// Start on the fan itself and finish square to the skewed walk. The
// two radii share every cross joint, including the cut at the last slab.
function eastWalk(paths, avenues, paving, shadows, [toe, head], verge) {
  const { pts: [garage, bend], width: clear } = paths.find(p => p.id === 407973527);
  const link = edgeFrame(bend, garage);
  const start = 3.6;
  // Open four courses of the diagonal fan onto the approach.
  const joint = toe.map((v, i) => v + (head[i] - v) * 4 / 7);
  const approach = [[7.3, 284.05], [7.6, 286.96]];
  paving.gallery([joint, toe], approach, shadows);
  const { pts: [east, middle, west], width } = paths.find(p => p.id === 625191248);
  const cuts = [approach[0][0], west[0], 9.65, 10.62, 11.55, 12.44];
  const turn = [];
  let last = approach;
  for (let i = 1; i <= cuts.length; i++) {
    turn.push(last[0]);
    const t = i / cuts.length, u = 1 - t;
    const next = approach.map(([x, z], k) => {
      const d = (0.5 - k) * clear;
      const control = link.point(k ? 1.55 : -1.68, d), end = link.point(start, d);
      return [x, z].map((v, j) => u * u * v + 2 * u * t * control[j] + t * t * end[j]);
    });
    paving.gallery(last, next, shadows);
    last = next;
  }
  // End the straight courses just before the lane flares, then
  // cut the last flags diagonally to meet the gallery around the lift.
  const end = [clear / 2, -clear / 2].map(d => link.point(link.length - 2.18, d));
  paving.gallery(last, end, shadows);
  paving.gallery(end, galleryMitre.slice().reverse(), shadows);
  const lawn = edgeFrame(...eastLawn);
  const margin = (t, d) => lawn.point(t, d - 0.72);
  paving.verge(margin, lawn.length, 1, 13, () => 0.72, shadows);

  // Fan the last flags from the through walk onto the inside of the
  // lowered granite. The two surveyed legs have different gradients.
  for (const side of [-1, 1]) {
    const outer = side < 0 ? west : east;
    const frame = edgeFrame(outer, middle);
    const { lip, atZ } = garageReturn(side);
    const length = Math.abs(lip - outer[0]);
    const at = (t, d) => {
      const start = frame.point(0, d);
      const end = atZ(middle[1] + side * d, 0.31);
      return start.map((v, i) => v + (end[i] - v) * t / length);
    };
    avenues.landings.push({ at, length, width: Math.min(width, 2.4), files: 4 });
  }
  const sill = edgeFrame(west, middle);
  // The crossing is wider than the through walk. Return the first
  // bay to the sidewalk edge where the two paving widths meet.
  const edge = cuts.map(x => sill.point(x - west[0], -width / 2));
  const walk = [verge(west[0] - cuts[0], 0), verge(0, 0)];
  paving.crossingFan(turn, edge, walk, shadows);
}

// The last straight course and the splayed terrace flags share a cut.
function terraceThroat([a, b]) {
  const { length, point } = edgeFrame(a, b);
  return d => point(length - 1.94, d);
}

// The flags approaching each doorway and the cut stones across its
// apron share these four corners, including the two diagonal returns.
const cinemaLip = [[-38.6, 368.4], [-31.66, 361], [-26.42, 361], [-17.4, 368]];
const liftLip = [[4.04, 339.52], [-0.18, 334.25], [-0.18, 327.92], [3.73, 325.2]];

export function greenPaths(paths, avenues, shadows) {
  monticelloAprons(paths, avenues);
  // Measure the two openings along the inside edge of the same
  // sidewalk. Positive distance runs west, toward Monticello.
  const { pts: [east, west], width } = paths.find(p => p.id === 834254656);
  const { point: at, length } = edgeFrame(east, west);
  // Use the same edge for the scored through-walk and both stone fans.
  // Stop the paving at the crossing nodes, leaving the ramps at grade.
  const turn = Math.atan2(east[1] - west[1], west[0] - east[0]);
  avenues.downtown.push({ at, length, half: width / 2, turn, promenade: true });
  const mouth = offset => (d, inset) => at(offset + d * 2, width / 2 + inset);
  const { walks } = avenues, paving = new GreenPaving();

  // On Monticello keep the bond in the strip between the sidewalk
  // and the tree wells, ending before the event apron.
  const monticello = paths.find(p => p.id === 392769217);
  const edge = edgeFrame(monticello.pts[1], monticello.pts[2]);
  const margin = (t, d) => edge.point(t, monticello.width / 2 + d);
  paving.verge(margin, edge.length, 1, 21, () => 0.68, shadows);

  // Signed distance to the brick/lawn seam, skew to Freemason.
  // Clip each end of the border to the adjacent fan's outer stone.
  const slope = (lawnEast[1] - lawnWest[1]) / (lawnEast[0] - lawnWest[0]);
  const depth = ([x, z]) => lawnEast[1] + (x - lawnEast[0]) * slope - z;
  const verge = (t, d) => at(t, width / 2 + d);
  const scale = depth(verge(0, 0)) - depth(verge(0, 1));
  const ends = [];
  const cut = ([a, b]) => inset => {
    const t = (depth(a) - inset * scale) / (depth(a) - depth(b));
    return a.map((v, i) => v + t * (b[i] - v));
  };
  for (const { id, pts } of paths) {
    if (!spokes.has(id)) continue;
    const approach = id === 407973523 || id === 407973528 ? pts.slice().reverse() : pts.slice();
    if (id === 1055784497) {
      // Give the last bend to the tapered stones at the terrace.
      approach.splice(1, 2, terraceThroat(approach)(0));
    }
    // Turn the south spoke gently towards the porch. End each cut
    // stone run at its landing instead of laying a second walk across
    // the doors. Keep a continuous bed under the splayed joints.
    let seatCentres;
    if (id === 407973528) {
      const [start, bend, door] = approach;
      // Return to the mapped tangent before the paired bench bays.
      const axis = edgeFrame(bend, door);
      const straight = 6.4;
      const end = axis.point(straight);
      seatCentres = seatOffsets.map(offset => axis.length - straight - offset).reverse();
      const sweep = Array.from({ length: 5 }, (_, i) => {
        const t = (i + 1) / 6, u = 1 - t;
        return start.map((v, k) => u * u * v + 2 * t * u * bend[k] + t * t * end[k]);
      });
      const last = paving.threshold(end, door, cinemaLip[1], cinemaLip[2], shadows);
      approach.splice(1, 3, ...sweep, end, last);
    }
    if (id === 407973530) {
      // Split the sharp turn at the garage into two walks meeting
      // the same fan. Clip the diagonal against the two apron edges.
      const [lobby, porch] = approach.splice(2);
      const path = [
        paving.threshold(porch, lobby, liftLip[0], liftLip[1], shadows, { inlet: true }),
        paving.threshold(lobby, porch, cinemaLip[2], cinemaLip[3], shadows),
      ];
      walks.ribbon([lobby, porch], 2 * HALF_WALK, false);
      paving.ribbon(path, 2 * HALF_FIELD, false);
      paving.walk(path, 0, shadows);
      approach.push(paving.threshold(approach[1], lobby, liftLip[1], liftLip[2], shadows));
    }
    // Stop the straight paving at the first fan joint. The eastern
    // path already has a node here. Trim only the western drawing.
    if (id === 407973523) {
      const [x, z] = approach.at(-1), [u, v] = approach.at(-2);
      const t = 7.4 / Math.hypot(u - x, v - z);
      approach[approach.length - 1] = [x + (u - x) * t, z + (v - z) * t];
      const [inner] = paving.entrance(approach, mouth(length - 2.18), shadows);
      ends[1] = cut(inner);
    }
    if (id === 407973525) {
      const [outer, inner] = paving.entrance(approach, mouth(5.14), shadows);
      ends[0] = cut(inner);
      eastWalk(paths, avenues, paving, shadows, outer, verge);
    }
    walks.ribbon(approach, 2 * HALF_WALK, false);
    paving.ribbon(approach, 2 * HALF_FIELD, false);
    // The two eastern approaches almost touch. Tighten the facing
    // curves to leave a strip of turf between their stone borders.
    const tight = id === 407973525 ? -1 : id === 407973530 ? 1 : 0;
    const start = paving.flare(approach, CX, CZ, tight, shadows);
    paving.walk(approach, start, shadows, seatCentres);
  }
  paving.verge(verge, length, 4, 34, t => depth(verge(t, 0)) / scale, shadows, ends);
  // Finish the ring over the overlapping ends of all five flares.
  roundel(avenues, paving, shadows);
  // Keep the seven mapped trees rooted in the open turf. The grove
  // has earth cutouts rather than the iron grates on Monticello.
  const { ring } = plan.areas.find(a => a.id === GREEN);
  for (const { at: [x, z] } of plan.trees) {
    if (within(ring, x, z)) paving.treeBed(x, z, shadows);
  }
  return paving;
}

// The event floor reaches from the west tree row to the cinema wall.
// The diagonal walk fans into the floor and the long side opens directly
// onto Monticello between the tree wells. All finishes are flush.
export function greenTerrace({ brick, walks, trees }, paving, shadows) {
  const flags = new Flat();
  // Round the exposed lawn corner and ease both returns into the
  // diagonal walk. Cut the edging against the fan on each side.
  const curve = ([x, z], [cx, cz], [u, v]) => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, a = 1 - t;
    return [a * a * x + 2 * t * a * cx + t * t * u, a * a * z + 2 * t * a * cz + t * t * v];
  });
  // Meet the two sides of the diagonal on the actual granite joints.
  // Each return is cut on the skew of the fan, clear of the walk.
  const diagonal = plan.paths.find(p => p.id === 1055784497).pts;
  const throat = terraceThroat(diagonal);
  const [upper, lower] = paving.terraceFan(throat, shadows);
  const floor = [[-67.69, 333.08], [-52.48, 333.08], [-50.45, 335.11],
    [-50.45, 370.65], [-67.69, 370.65]];
  // The aerial shows a second arm from the bevel of the event floor.
  // Take both ends to the outside of the mapped diagonal, leaving a
  // triangular piece of lawn between the two ways onto the terrace.
  const { point } = edgeFrame(diagonal[0], diagonal[1]);
  const bank = t => point(t, -HALF_WALK);
  const high = curve(floor[1], [-45.86, 331.89], bank(5.9));
  const low = curve(floor[2], [-46.88, 335.3], bank(11.38));
  const north = [[-71.82, 332.21], [-53.76, 332.21], ...high];
  const island = [...low.slice().reverse(), [-49.58, 336.39],
    ...curve([-49.58, 340.18], [-49.58, 342.04], upper(0.28))];
  const lawnReturn = [...curve(lower(0.16), [-49.58, 351.2], [-49.58, 352.8]),
    ...curve([-49.58, 364.58], [-49.58, 367.6], [-46.56, 367.6])];
  brick.shape([...north, ...island, ...lawnReturn, [-66.42, 367.6], [-66.42, 371.58], [-70.92, 371.58]]);
  paving.terraceFork(high, low, shadows);
  paving.terraceEdge(north, shadows, { end: bank });
  paving.terraceEdge(island, shadows, { start: bank, end: upper });
  // Share the two tree axes between the floor keys and west landings.
  const wells = [344.8, 359.8];
  const field = [[-66.18, 335.38], [-51.96, 335.38], [-51.96, 368.35], [-66.18, 368.35]];
  // Keep the broad flagstone aprons at the ends. Cut the two long
  // strips out of this layer so it won't paint over the drain stones.
  const [nw, bevel, ne, se, sw] = paving.frame(floor);
  const startZ = field[0][1], endZ = field[2][1];
  const bays = paving.eventFloor(field, wells, shadows);
  paving.terraceApron(flags, [nw, bevel, ne, [ne[0], startZ], [nw[0], startZ]], bays, shadows);
  paving.terraceApron(flags, [[sw[0], endZ], [se[0], endZ], se, sw], bays, shadows);
  for (const { at } of trees) {
    if (wells.some(z => Math.hypot(at[0] + 69.94, at[1] - z) < 0.4)) paving.treeWell(at, shadows);
  }
  // Fan the three stone landings out from the mapped sidewalk. The
  // clipped corners leave brick around both tree wells.
  const walkEdge = z => [-72.956 + (z - 335.78) * (z < 335.78 ? -0.01784 : 0.02825) + 1.2, z];
  const landings = [
    [333.08, wells[0] - 1.67], [wells[0] + 1.67, wells[1] - 1.67], [wells[1] + 1.67, 370.65],
  ];
  const drains = landings.map(([a, b]) => (a + b) / 2);
  for (const [left, right] of [[nw[0], field[0][0]], [field[1][0], ne[0]]]) {
    paving.terraceDrain(left, right, startZ, endZ, wells, drains, shadows);
  }
  for (const [a, b] of landings) {
    const landing = [walkEdge(a + 1.3), [-69.94, a], [-67.69, a],
      [-67.69, b], [-69.94, b], walkEdge(b - 1.3)];
    paving.terraceLanding(landing, shadows);
  }
  // Keep the cross joints square on both approaches. Only the inset
  // at the turn takes the change of direction between the two walls.
  const gallery = (start, end) => paving.gallery(start, end, shadows);
  // Carry the gallery round the west corner. The clear stone strip
  // follows the shop piers while the through walk drifts toward it.
  const arcade = z => -66.26 + (z - 371.54) * 0.0053;
  const course = z => [[arcade(z) - 0.52, z], [arcade(z) - 2.1, z]];
  gallery(course(370.65), course(407.52));
  // Bring the last diagonal walk into the shop gallery. The two runs
  // meet along a common seam, then narrow together at the service bay.
  const walk = plan.paths.find(p => p.id === 392769217);
  const [[x, z], [u, v]] = walk.pts.slice(3);
  const join = [x + walk.width / 2, z], split = [u - 0.56, v];
  const corner = [course(z)[0], join];
  gallery(course(407.52), corner);
  gallery(corner, [course(v)[0], split]);
  gallery([join, [x - walk.width / 2, z]], [split, [u - 2.36, v]]);
  // Turn the flags into the three arches. Match the long outer seam
  // exactly, including the slight skew between the walk and the wall.
  const { ring } = building(407402658);
  const wall = edgeFrame(ring[25], ring[26]);
  for (const { l, r, front } of terraceOpenings(wall.length / 6)) {
    const cut = t => [course(wall.point(t)[1])[0], wall.point(t, front)];
    const a = cut(l), b = cut(r);
    walks.shape([a[0], a[1], b[1], b[0]]);
    gallery(a, b);
  }
  const landingEdge = z => [arcadeCentre(z) + 1.39, z];
  for (const [a, b] of [[376.34, 388.26], [391.34, 401.98]]) {
    const key = z => [0.5 * (landingEdge(z)[0] + course(z)[1][0]), z];
    paving.terraceLanding([landingEdge(a + 0.86), key(a), course(a)[1],
      course(b)[1], key(b), landingEdge(b - 0.86)], shadows);
  }
  for (const { at: [x, z] } of trees) {
    if (Math.abs(x + 69.65) < 0.2 && z > 371 && z < 393) paving.treeWell([x, z], shadows);
  }
  const inner = [5.38, 368.19], south = [5.38, 370.49], east = [7.68, 368.19];
  gallery([[-50.45, 368.48], [-50.45, 370.65]], [[-38.6, 368.4], [-38.6, 370.7]]);
  gallery([[-17.4, 368.33], [-17.4, 370.63]], [inner, south]);
  paving.galleryTurn([inner, east, [east[0], south[1]], south], shadows);
  gallery([inner, east], [[4.99, 339.52], [7.29, 339.52]]);
  // Wrap the gallery around the corner of the lift hall to the
  // driveway crossing. Both borders follow the same concentric turn.
  const bend = i => [2.35, 0.54].map(r => {
    const a = Math.PI * i / 12;
    return [7.15 - r * Math.cos(a), 318.91 - r * Math.sin(a)];
  });
  gallery([[4.8, 325.2], [6.61, 325.2]], bend(0));
  for (let i = 0; i < 6; i++) gallery(bend(i), bend(i + 1));
  gallery(bend(6), galleryMitre);
  // Fan out to the cinema wall, then taper the flags back to the
  // glass. The outer course shares its tangent with the sill.
  const [l, r, backL, backR] = greenSill(ring);
  const front = edgeFrame(l, r);
  const cinema = [front.point(-6.89), ...cinemaLip, front.point(front.length + 6.79)];
  // Cut the gallery edging against both wings of the cinema apron.
  // Follow the skew of the gallery to the lift, just outside its flags.
  const wing = (a, b) => t => a.map((v, k) => v + t * (b[k] - v));
  const west = wing(cinema[1], cinema[2]), eastWing = wing(cinema[4], cinema[3]);
  const meet = side => side((367.6 - side(0)[1]) / (side(1)[1] - side(0)[1]));
  paving.terraceEdge([...lawnReturn, meet(west)], shadows, { start: lower, end: west });
  const eastReturn = curve([1.68, 367.6], [5.03, 367.6], [4.99, 364.58]);
  brick.shape([...eastReturn, [5.03, 367.6]]);
  paving.terraceEdge([meet(eastWing), ...eastReturn, [4.65, 339.52]], shadows, { start: eastWing });
  walks.shape(cinema);
  paving.landing(cinema, shadows, { crossCourse: true });
  walks.shape([l, r, backR, backL]);
  gallery([l, backL], [r, backR]);
  // Keep the outer corners on the two gallery tangents and the
  // inside edge on the lift wall, even where the survey line skews.
  const { at } = liftGate(building(407402259).ring);
  const lift = [at(-7.17, 0), ...liftLip, at(7.15, 0)];
  walks.shape(lift);
  paving.landing(lift, shadows);
  const sill = d => [at(2.4, d), at(-2.4, d)];
  walks.shape([...sill(0), ...sill(-1.69).reverse()]);
  gallery(sill(0), sill(-1.57));
  for (const sign of [-1, 1]) {
    const [x, z] = at(sign * 2.93, -0.47);
    shadows.pad(x, STREET, z, 0.76, 0.76, 0, 0.56, 0.63);
  }
  return flags;
}

// The alley between the two theatres opens across the concrete walk.
// Flare only the kerbside ends, leaving the full mapped walk flush.
function theatreDrive(avenues, kerbs, roadway, mass) {
  const { brick, walks } = avenues;
  // Remove the automatically planted verge tree from the loading lane.
  avenues.trees = avenues.trees.filter(({ at: [x, z] }) => !(x > -100 && x < -95 && z > 343 && z < 352));
  // Roll both lips to grade before they reach the mapped path. The
  // walk changes bearing in the drive so the two radii differ.
  function turn(x, z, side, radius) {
    const stations = Array.from({ length: 9 }, (_, i) => d => {
      const a = i * Math.PI / 16;
      return [x - radius + (radius - d) * Math.cos(a), z + side * (radius - d) * Math.sin(a)];
    });
    sidewalkCurb(mass, stations, 0.3);
    const line = stations.map(at => at(0));
    kerbs.ribbon(line, 0.57, false);
    return line;
  }
  const north = turn(-91.88, 342.94, 1, 0.71);
  const south = turn(-91.26, 352.83, -1, 0.79);
  const { ring } = building(408722003);
  const { length, point } = edgeFrame(ring[4], ring[5]);
  const bays = courtBays(length);
  const gutter = 1.68;
  const lower = [[-96.38, 350.48], [-126.9, 350.76]];
  const lip = [point(length, gutter), point(0, gutter)];
  brick.shape([ring[5], ring[4], [-96.38, 352], [-126.9, 352.31]]);
  roadway.shape([...lip, ...north.slice().reverse(), [-90.56, 342.94], [-90.56, 352.83], ...south, ...lower]);
  // Widen the concrete through the skew crossing. Both ends meet
  // the alley walks, with a clay strip at the street corners.
  walks.shape([ring[4], north.at(-1), [-92.25, 348.44], south.at(-1), [-96.38, 352]]);
  const [first, last] = [bays[1], bays[3]];
  // The apron fans out from the outer jambs to the two dropped
  // stones. Score each shutter's panel in the same frame as its sill.
  for (const { a, b, l, r, dock } of bays) {
    const lo = dock ? Math.max(first.l, a) : l;
    const hi = dock ? Math.min(last.r, b) : r;
    const width = hi - lo;
    const depth = dock ? courtDepth : 0.84;
    const run = depth + (dock ? gutter + 0.21 : gutter - 0.21);
    const at = (t, d) => {
      const flare = Math.max(0, t - depth) / (run - depth) * 0.64;
      const left = lo === first.l ? lo - flare : lo;
      const right = hi === last.r ? hi + flare : hi;
      return point((left + right) / 2 - d * (right - left) / width, t - depth);
    };
    walks.shape([at(0, -width / 2), at(0, width / 2), at(depth, width / 2),
      at(run, width / 2), at(run, -width / 2), at(depth, -width / 2)]);
    avenues.landings.push({ at, length: run, width, files: dock ? 4 : 3 });
  }
  for (const [a, b] of [[0, first.l - 0.64], [last.r + 0.64, length]]) {
    const run = [a, b].map(t => d => point(t, gutter - d));
    kerbs.ribbon(run.map(p => p(0)), 0.38, false);
    sidewalkCurb(mass, run, 0.19);
    walks.shape([point(a, 0.27), point(b, 0.27), point(b, 1.46), point(a, 1.46)]);
  }
  // Follow the opposite wall back to the stage doors.
  const edge = edgeFrame(...lower);
  const run = [0, edge.length].map(t => d => edge.point(t, d));
  kerbs.ribbon(lower, 0.38, false);
  sidewalkCurb(mass, run, 0.19);
  panels(avenues.downtown, [edge.point(0, 0.78), edge.point(edge.length, 0.78)], 1.18);
}

// The brick corner at Monticello Place runs into a straight gutter
// beside the tracks. Ease it back out where the school wall advances.
function theatreWalk({ brick, walks, downtown, white, borders, landings }, kerbs, roadway, mass) {
  const { ring } = building(408721994);
  const wall = edgeFrame(ring[2], ring[3]);
  const corner = Array.from({ length: 7 }, (_, i) => {
    const a = i * Math.PI / 12;
    return [-91.02 + 0.52 * Math.sin(a), 447.86 - 1.06 * Math.cos(a)];
  });
  const shoulder = Array.from({ length: 11 }, (_, i) => {
    const u = i / 10;
    return [-90.24 + 0.14 * u + 0.68 * u * u * (3 - 2 * u), ring[3][1] + 12.94 * u];
  });
  const west = [corner.at(-1), ...shoulder, [-89.31, 490.12], [-89.19, 510.1], [-89.25, 515.28]];
  const turn = Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 24;
    return [-93.2 + 3.95 * Math.cos(a), 515.28 + 5.19 * Math.sin(a)];
  });
  const gutter = [...corner.slice(0, -1), ...west, ...turn.slice(1)];
  brick.shape([...gutter, [-99, 520.8], [-99, 446.8]]);
  // Fill to the straight road bed and keep the white line on the
  // tangent. Only flush stones turn through the crossing itself.
  roadway.shape([...gutter, [-87, 520.47], [-87.8, 446.8]]);
  kerbs.ribbon(gutter, 0.58, false);
  banks(mass, borders, corner, 0, [-1], false);
  banks(mass, borders, west, 0, [-1]);
  banks(mass, borders, turn, 0, [-1], false);
  white.ribbon(west.map(([x, z]) => [x + 0.36, z]), 0.14, false);
  const axis = [[-92.41, 446.8], [-92.17, ring[3][1]], [-91.38, 485.66],
    [-91.27, 490.12], [-91.16, 510.1], [-90.84, 517.34]];
  walks.ribbon(axis, 2.64, false);
  const start = downtown.length;
  panels(downtown, axis, 2.62);
  for (let i = start; i < downtown.length; i++) downtown[i].promenade = true;

  // End the paving at the bottom riser and both arched doors. Keep
  // the scored walk intact between the thresholds and the curb.
  const walkEdge = z => axis[0][0] - 1.32 +
    (axis[1][0] - axis[0][0]) * (z - axis[0][1]) / (axis[1][1] - axis[0][1]);
  const apron = (centre, width, depth, files) => {
    const [x, z] = wall.point(centre, -depth);
    const length = walkEdge(z) - x;
    const at = (t, d) => {
      const [u, v] = wall.point(centre - d, -depth);
      return [u + (walkEdge(v) - u) * t / length, v];
    };
    const half = width / 2;
    walks.shape([at(0, half), at(length, half), at(length, -half), at(0, -half)]);
    landings.push({ at, length, width, files });
  };
  apron(placeEntries.porch / 2, placeEntries.porch - 0.4, 0.16, 5);
  for (const x of placeEntries.arches) apron(x, 2 * placeEntries.radius, 0.42, 3);
}

// Continue the Green walk around the cinema drop-off. The short
// forecourt meets the crossing at grade. Beyond the angled drive the
// setback widens into a brick and concrete promenade under the awnings.
function arcadeWalk(avenues, kerbs, roadway, mass) {
  const { brick, walks, downtown, landings, white } = avenues;
  theatreWalk(avenues, kerbs, roadway, mass);
  const apron = [[-74.34, 428], [-74.23, 433.2], [-74.14, 440]];
  const east = [[-73.59, 505.8], [-73.46, 517.4]];
  // The gutter flares out around a brick table under the balcony.
  // Stop both runs before the crossing and carry the paving through
  // at grade. The road, curb and gutter share the same radial cuts.
  const straight = ([x, z]) => d => [x + d, z];
  const bend = (x, z, radius, side) => Array.from({ length: 13 }, (_, i) => d => {
    const a = i * Math.PI / 24;
    return [x - (radius - d) * Math.cos(a), z + side * (radius - d) * Math.sin(a)];
  });
  const north = bend(-71.84, 444.38, 2.24, 1);
  const south = bend(-70.84, 456.36, 3.16, -1).reverse();
  const lip = [...south, ...east.map(straight)];
  const line = stations => stations.map(at => at(0));
  // Lower both arcs through the diagonal footway.
  const forecourt = apron.map(straight);
  for (const stations of [forecourt, north, lip]) {
    kerbs.ribbon(line(stations), 0.56, false);
    avenues.borders.push({ stations, width: 0.28 });
    terraceChannel(walks, stations);
  }
  sidewalkCurb(mass, forecourt, 0.28, false);
  sidewalkCurb(mass, lip.slice(3), 0.28);
  roadway.shape([[-75.48, 428], ...apron, ...line(north), ...line(lip), [-74.56, 517.4]]);
  for (const run of [apron.slice(0, 2), [south.at(-1)(0), ...east]]) {
    white.ribbon(run.map(([x, z]) => [x - 0.41, z]), 0.14, false);
  }
  walks.shape([[-74.48, 423.2], ...apron, ...line(north), [-72.42, 423.12]]);
  panels(downtown, [[-73.51, 423.45], [-72.98, 445.85]], 1.66);
  brick.shape([north.at(-1)(0), ...line(lip),
    [-64.44, 517.4], [-62.78, 505.9], [-63.54, 454.54], [-64.25, 446.62]]);
  // Continue the slab walk across the drive on a flush table. Keep
  // the first shaft on the inside and splay out to the wider walk.
  const link = [[-72.88, 445.85], [-69.61, 456.94]];
  walks.ribbon(link, 1.72, false);
  panels(downtown, link, 1.68);
  const path = [[-69.61, 456.68], [-68.85, 505.84], [-68.73, 517.4]];
  walks.ribbon(path, 3.86, false);
  panels(downtown, path, 3.82);
  // Set the approach slabs out from the recessed door centres so the
  // paving reaches each sill even where the facade skews off the kerb.
  for (const { at } of plazaBays(building(407402658).ring)) {
    const length = 3.66;
    walks.shape([at(0, -1.96), at(length, -1.96), at(length, 1.96), at(0, 1.96)]);
    landings.push({ at, width: 3.92, length });
  }
  // Leave the mouth opposite the arcade open between the two returns.
  graniteCurb([[-90.68, 427.6], [-90.61, 432.11], [-90.82, 433.35],
    [-91.46, 434.32], [-92.71, 435.05]], kerbs, mass);
}

// Cut the gutter stones directly into the flat paving layer. Short
// curved sections take a single stone, with the joints radial to the bend.
function terraceChannel(walks, stations) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const [x, z] = a(0), [u, v] = b(0);
    const length = Math.hypot(u - x, v - z);
    const count = Math.max(1, Math.round(length / 1.2));
    const at = (t, d) => {
      const [ax, az] = a(d), [bx, bz] = b(d);
      return [ax + t * (bx - ax), az + t * (bz - az)];
    };
    for (let j = 0; j < count; j++) {
      const l = j / count + 0.009 / length, r = (j + 1) / count - 0.009 / length;
      walks.shape([at(l, 0), at(r, 0), at(r, -0.3), at(l, -0.3)]);
    }
  }
}

// From the Green the auditorium is a continuous precast screen over
// two brick bands. Let lawnWall's textured leaves and the recessed
// metal gable of cinemaRoof show all the way across the porch axis.
function terraceElevation(mass, { ring, top }) {
  const { precast, slate, lintel, silver, recess } = FRONTAGE;
  const cap = top + 3.24;
  for (const west of [true, false]) {
    const f = west ? face(mass, ring[26], ring[27]) : face(mass, ring[27], ring[0]);
    const start = west ? 6.38 : 0; // the gallery turns onto the lawn here
    const span = f.length - start, count = Math.round(span / 2.94);
    const pitch = span / count;
    // Carry the panel joints up over the sloped head of the wall.
    // A folded coping projects just beyond the rain groove.
    const lip = (out, back) => f.rect(start, f.length, out, back);
    mass.loft(lip(0.68, -0.45), lip(0.76, -0.54), cap + 0.37, cap + 0.48, slate, { soffit: true });
    mass.loft(lip(0.76, -0.54), lip(0.76, -0.54), cap + 0.48, cap + 0.55, silver, { cap: true });
    for (let i = 0; i < count; i++) {
      const l = start + i * pitch, r = l + pitch;
      f.panel(l + 0.022, r - 0.022, cap - 0.24, cap + 0.18, precast, 0.634, lintel);
      // Keep the filler in the reveal between adjacent bevels.
      if (i) f.panel(l - 0.027, l + 0.027, 12.6, cap - 0.41, FRONTAGE.roofs[1], 0.32, FRONTAGE.roofs[0]);
      // Small recessed vents in the top brick course. Leave the
      // projecting entrance and its pediment free of wall fittings.
      const t = (l + r) / 2;
      if ((west ? count - i : i + 1) % 3 || (west ? f.length - t : t) < 6.2) continue;
      f.band(t - 0.24, t + 0.24, 10.78, 11.15, 0.22, FRONTAGE.masonry[2], 0.12);
      f.panel(t - 0.19, t + 0.19, 10.82, 11.1, recess, 0.24, slate);
    }
  }

  // The gallery wraps around the corner. Match both openings to
  // the existing stone arches on the lawn and Monticello elevations.
  const end = face(mass, ring[26], ring[27]);
  const centre = (6.38 - 0.8) / 2;
  galleryLouvres(mass, end, centre, 2.86);
  for (const x of [centre - 2.92, centre + 2.92]) {
    end.band(x - 0.15, x + 0.15, 18.64, 19.52, 0.92, lintel, 0.42);
  }
  mass.loft(end.rect(centre - 0.22, centre + 0.22, 1.02, 0.73),
    end.rect(centre - 0.38, centre + 0.38, 1.12, 0.73), 21.98, 22.62, precast, { cap: true, soffit: true });
}

// Follow the same parabola as the six courses of each arch. Keep
// the dark bed forward of both returns but behind the blades.
function galleryLouvres(mass, f, centre, half) {
  const base = 18.64, spring = 19.52, rise = 2.73;
  const width = y => half * Math.sqrt(1 - Math.max(0, y - spring) / rise);
  const section = (y, front) => f.rect(centre - width(y), centre + width(y), front, 0.66);
  f.band(centre - half, centre + half, base, spring + rise, 0.69, FRONTAGE.recess, 0.48);
  for (let i = 0; i < 12; i++) {
    const low = base + (spring + rise - base) * i / 12;
    mass.loft(section(low, 0.86), section(low + 0.24, 0.72), low, low + 0.24,
      FRONTAGE.patina, { cap: true, soffit: true });
  }
  f.band(centre - 0.12, centre + 0.12, base, spring + rise, 0.89, FRONTAGE.patina, 0.63);
}

// Carry the balcony out to the end shops. The inner two edges follow
// the existing mitre on the cinema slab, including its offset courses.
function terraceReturn(mass, f, pier, side) {
  const { lintel, precast, cornice, bronze, masonry, shop } = FRONTAGE;
  const at = (t, d) => f.point(pier + side * t, d);
  const course = (base, top, offset, tone) => {
    const shift = (Math.SQRT2 - 1) * offset;
    const ring = [at(shift, 2.24 + offset), at(4.7 + offset, 0.86 + offset),
      at(4.7 + offset, 0), at(1.42 + offset, 0), at(1.42 + offset, 0.82 + shift)];
    mass.block(side < 0 ? ring.reverse() : ring, { base, top, tone, edges: false, soffit: true });
  };
  course(3.98, 5.26, 0, lintel);
  course(5.26, 5.62, 0.24, cornice);
  course(5.62, 6.47, 0.14, lintel);
  course(6.47, 10.29, 0, masonry[0]);
  course(10.29, 10.49, 0.31, cornice);
  course(10.49, 11.13, 0.23, lintel);
  course(11.13, 11.26, 0.34, bronze);

  const along = (a, b) => side < 0 ? face(mass, b, a) : face(mass, a, b);
  const wall = along(at(0, 2.24), at(4.7, 0.86));
  const w = wall.length;
  // Stagger the head joints across the splay. The close and distant
  // views use the same brick colour as the main terrace.
  const rise = (10.29 - 6.47) / 24, pitch = w / 12;
  for (let j = 0; j < 24; j++) {
    const y = 6.47 + j * rise;
    if (j) wall.panel(0, w, y, y + 0.012, masonry[2], 0.012);
    for (let t = j % 2 ? pitch / 2 : pitch; t < w - 0.01; t += pitch)
      wall.panel(t - 0.006, t + 0.006, y + 0.012, y + rise, masonry[2], 0.012);
  }
  wall.band(0, w, 11.26, 11.47, 0.13, precast, -0.22);
  wall.band(0, w, 11.47, 12.29, 0.04, lintel, -0.19);
  wall.band(0, w, 12.29, 12.42, 0.11, shop, -0.24);
  const end = along(at(4.7, 0.86), at(4.7, 0));
  end.band(0, end.length, 11.26, 12.42, 0.11, lintel, -0.24);
}

// Two sunken ceiling panels in each bay, split by the beam above
// the round columns. The rear tray runs all the way to the shop head.
function terraceSoffit(f, { l, r, front }) {
  const { cornice, precast, shop } = FRONTAGE;
  const a = l + 0.42, b = r - 0.42;
  for (const [back, out] of [[front + 0.34, -0.82], [-0.28, 1.47]]) {
    f.band(a, b, 4.83, 5.16, back + 0.22, precast, back);
    f.band(a, b, 4.83, 5.16, out, precast, out - 0.22);
    for (const t of [a, b - 0.36]) f.band(t, t + 0.36, 4.83, 5.16, out - 0.22, precast, back + 0.22);
    f.band(a + 0.36, b - 0.36, 5.07, 5.16, out - 0.22, cornice, back + 0.22);
    f.band(a + 0.51, b - 0.51, 5.04, 5.07, out - 0.36, shop, back + 0.36);
  }
}

// The blank marquee faces sit in stone reveals over the two grilles.
// Keep the horizontal bronze dividers, with no lettering or artwork.
function terraceFascia(f, centre) {
  const { bronze, lintel, precast, cornice } = FRONTAGE;
  const strip = (half, y, h, out, tone) => f.band(centre - half, centre + half, y, h, out, tone, 2.28);
  strip(3, 6.74, 10.02, 2.33, bronze);
  for (let i = 0; i < 3; i++) {
    const y = 6.87 + i * 1.05;
    f.panel(centre - 2.87, centre + 2.87, y, y + 0.89, lintel, 2.35, precast);
  }
  for (const t of [centre - 3.08, centre + 3.08]) {
    f.band(t - 0.12, t + 0.12, 6.74, 10.02, 2.44, cornice, 2.32);
    f.band(t - 0.28, t + 0.28, 9.78, 10.19, 2.51, lintel, 2.2);
  }
  strip(3.48, 10.19, 10.33, 2.57, lintel);
  strip(3.38, 6.49, 6.74, 2.54, precast);
}

// Group the opal globes on the existing stone piers, with the centre
// one standing above the four arms. All five stay in the facade batch.
function terraceLamps(mass, f, t) {
  const { lintel, patina } = FRONTAGE;
  const shaft = r => f.rect(t - r, t + r, 2 + r, 2 - r);
  mass.loft(shaft(0.21), shaft(0.09), 12.64, 12.98, patina);
  mass.loft(shaft(0.09), shaft(0.06), 12.98, 14.12, patina);
  const globe = (u, d, base) => {
    const ring = r => Array.from({ length: 7 }, (_, i) => {
      const a = i * 2 * Math.PI / 7;
      return f.point(u + r * Math.cos(a), d - r * Math.sin(a));
    });
    const foot = ring(0.08), belly = ring(0.225);
    mass.loft(foot, belly, base, base + 0.19, lintel, { soffit: true });
    mass.loft(belly, foot, base + 0.19, base + 0.4, lintel, { cap: true });
  };
  globe(t, 2, 14.12);
  for (const [u, d] of [[0.51, 0], [-0.51, 0], [0, 0.51], [0, -0.51]]) {
    const cup = f.rect(t + u - 0.08, t + u + 0.08, 2 + d + 0.08, 2 + d - 0.08);
    mass.loft(shaft(0.05), cup, 13.27, 13.71, patina);
    globe(t + u, 2 + d, 13.71);
  }
}

// A light stone drum with a band of deeply set panes under the
// flared copper hip. Its centre follows the ridge of the pavilion.
function terraceLantern(mass, f) {
  const { patina, shop, lintel, precast, recess, sky } = FRONTAGE;
  const mid = f.length / 2;
  const hip = r => f.rect(mid - r, mid + r, -6.14 + r, -6.14 - r);
  const drum = hip(1.65);
  mass.loft(drum, drum, 25.92, 26.96, lintel);
  mass.loft(hip(1.71), hip(1.71), 26.96, 27.12, precast, { cap: true, soffit: true });
  mass.loft(drum, drum, 27.12, 28.18, recess);
  for (let i = 0; i < drum.length; i++) {
    const wall = face(mass, drum[i], drum[(i + 1) % drum.length]);
    const pitch = wall.length / 4;
    for (let j = 0; j < 4; j++) {
      const u = j * pitch;
      wall.band(u - 0.11, u + 0.11, 27.12, 28.18, 0.11, lintel, -0.11);
      wall.panel(u + 0.12, u + pitch - 0.12, 27.16, 28.14, sky, 0.012, recess);
    }
  }
  mass.loft(hip(1.78), hip(2.14), 28.18, 28.42, lintel, { soffit: true });
  mass.loft(hip(2.23), hip(2.23), 28.42, 28.57, patina, { soffit: true });
  mass.loft(hip(2.23), hip(1.64), 28.57, 28.73, patina);
  mass.loft(hip(1.64), hip(0.16), 28.73, 29.69, patina, { cap: true });
  mass.loft(hip(0.13), hip(0.035), 29.69, 30.54, shop, { cap: true });
}

// The terrace bears on three shallow arches. Carry the stone courses
// directly around their heads, leaving daylight under the balcony.
function cinemaFrontage(mass, ring) {
  const f = face(mass, ring[25], ring[26]);
  const { band, rect, length } = f;
  const { lintel, precast, cornice, shop } = FRONTAGE;
  const bay = length / 6;
  galleryLouvres(mass, f, length - bay / 2, bay / 2 - 0.58);
  const openings = terraceOpenings(bay);
  terraceReturn(mass, f, openings[0].l, -1);
  terraceReturn(mass, f, openings[2].r, 1);
  for (const centre of [bay + 5.46, 5 * bay - 5.46]) terraceFascia(f, centre);
  const piers = [bay + 1.6, 2 * bay, 4 * bay, 5 * bay - 1.6];
  piers.forEach((t, i) => {
    terraceLamps(mass, f, t);
    if (i) band(piers[i - 1] + 0.51, t - 0.51, 12.32, 12.44, 2.35, shop, 2.13);
  });
  for (const opening of openings) {
    terraceSoffit(f, opening);
    const { l, r } = opening;
    const x = (l + r) / 2, half = (r - l) / 2;
    // Set each moulding back from the one above, following the
    // spring line of the arcade behind the facing.
    arch(mass, f, x, half - 0.46, 3.94, 0.77, 2.31, 2.18, cornice, 12);
    arch(mass, f, x, half - 0.36, 4.03, 0.81, 2.38, 2.18, precast, 12);
    arch(mass, f, x, half - 0.26, 4.12, 0.84, 2.45, 2.18, lintel, 12);
  }
  for (const x of [openings[0].l, ...openings.map(o => o.r)]) {
    mass.loft(rect(x - 0.41, x + 0.41, 2.19, 1.44), rect(x - 0.49, x + 0.49, 2.48, 1.44),
      3.72, 3.94, cornice, { soffit: true });
    band(x - 0.47, x + 0.47, 3.94, 4.12, 2.51, precast, 2.2);
    band(x - 0.055, x + 0.055, 4.12, 5.62, 2.46, lintel, 2.22);
  }

  terraceLantern(mass, f);
}

function arcadeDrive(avenues, kerbs, roadway, mass, [x, z], ring) {
  const { white } = avenues;
  const door = edgeFrame(ring[21], ring[23]);
  const width = door.length - 2 * 0.78, depth = 1.46, half = width / 2;
  const at = (t, d) => door.point(door.length / 2 - d, t);
  const [startX, startZ] = at(depth, -half + 0.3);
  // The drive leaves the tangent beside the last tree. Continue the
  // avenue gutter through a circular return, then drop it at the walk.
  // Solve the tangent from the shutter jamb to the curb circle so
  // the asphalt cannot kink where the diagonal meets the last arc.
  const radius = 5.6, dx = startX - (x + radius), dz = startZ - z;
  const angle = Math.atan2(dz, -dx) - Math.acos(radius / Math.hypot(dx, dz));
  const turnIn = Array.from({ length: 10 }, (_, i) => d => {
    const a = angle * i / 9;
    return [x + radius - (radius - d) * Math.cos(a), z + (radius - d) * Math.sin(a)];
  });
  turnIn.push(d => [startX + d * Math.cos(angle), startZ - d * Math.sin(angle)]);
  const entry = turnIn.map(at => at(0));
  kerbs.ribbon(entry, 0.56, false);
  sidewalkCurb(mass, turnIn, 0.3, false, true);
  avenues.borders.push({ stations: turnIn, width: 0.3 });
  terraceChannel(avenues.walks, turnIn);
  white.ribbon(turnIn.slice(0, -1).map(at => at(-0.41)), 0.14, false);

  // Ease the opposite curb back around the narrow brick nose. Lower
  // both lips into the concrete apron at the diagonal service doors.
  const [endX, endZ] = at(depth, half - 0.31);
  const r = 0.76, cx = -74.52 + r;
  // Set the circle back from the sill so its tangent meets the jamb.
  const cz = endZ + r * Math.sin(angle) - (endX - cx - r * Math.cos(angle)) / Math.tan(angle);
  const nose = [[-74.34, 428], [cx - r, cz]];
  const out = nose.map(([u, v]) => d => [u + d, v]);
  for (let i = 1; i <= 12; i++) {
    const a = (Math.PI - angle) * i / 12;
    out.push(d => [cx - (r - d) * Math.cos(a), cz - (r - d) * Math.sin(a)]);
  }
  out.push(d => [endX - d * Math.cos(angle), endZ + d * Math.sin(angle)]);
  const exit = out.map(at => at(0));
  kerbs.ribbon(exit, 0.56, false);
  sidewalkCurb(mass, out, 0.31, false, true);
  avenues.borders.push({ stations: out, width: 0.31 });
  terraceChannel(avenues.walks, out);
  roadway.shape([[-76, z], ...entry, ...exit.slice().reverse(), [-76, 428]]);
  // Meet the recessed shutter with a flush concrete apron. Return
  // the arcade paving around the short wall to the lowered curb.
  avenues.walks.shape([at(0, -half), at(0, half), at(depth, half), at(depth, -half)]);
  avenues.landings.push({ at, length: depth, width, files: 5 });
  avenues.walks.shape([[-70.87, 409.81], ring[24], ring[23], at(0, -half),
    at(depth, -half), [-70.62, 415.8]]);
  white.ribbon(out.slice(0, -1).map(at => at(-0.41)), 0.14, false);
}

// The two crossings share a lowered corner. Cut the rectangular road
// and sidewalk ribbons back to the same radius as the fan of granite.
// Keep the whole arc flush between the two upright curb ends.
function greenCorner({ walks, crossingBed }, mass) {
  const turn = Array.from({ length: 7 }, (_, i) => {
    const a = i * Math.PI / 12;
    return d => [-71.3 - (2.4 - d) * Math.cos(a), 278.85 - (2.4 - d) * Math.sin(a)];
  });
  const sill = [d => [-73.7 + d, 282.36], ...turn, d => [-65.2, 276.45 + d]];
  const edge = sill.map(at => at(0));
  walks.shape([...edge, [-65.2, 277.92], [-67.25, 277.92], [-67.25, 280.34],
    [-70.54, 280.51], [-71.16, 282.36]]);
  crossingBed.shape([...edge, [-65.2, 275.88], [-74.27, 275.88], [-74.27, 282.36]]);
  flushCurb(mass, sill);
}

function flushCurb(mass, sill) {
  for (let i = 1; i < sill.length; i++) {
    const a = sill[i - 1], b = sill[i];
    const [x, z] = a(0), [u, v] = b(0);
    const count = Math.max(1, Math.round(Math.hypot(x - u, z - v) / 1.2));
    const point = (t, d) => {
      const [l, m] = a(d), [r, n] = b(d);
      return [l + (r - l) * t / count, m + (n - m) * t / count];
    };
    for (let j = 0; j < count; j++) {
      const block = gap => [point(j + gap, gap), point(j + 1 - gap, gap),
        point(j + 1 - gap, 0.3 - gap), point(j + gap, 0.3 - gap)];
      mass.loft(block(0.003), block(0.016), 0, 0.009, FRONTAGE.cornice, { cap: true });
    }
  }
}

// A herringbone crossing connects the Green to the corner shop. Its
// ends follow the two gutters, while the white edges follow the skew
// of the walk. Use the same paving batches as the other brick tables.
export function greenCrossing({ crossingBed, walks, landings, bars }, { tables, trim, plates }, mass) {
  const turn = Array.from({ length: 9 }, (_, i) => d => {
    const a = i * Math.PI / 16;
    return [-69.69 - (3.74 - d) * Math.cos(a), 265.37 + (3.74 - d) * Math.sin(a)];
  });
  const sill = [...turn, d => [-66.4, 269.11 - d]];
  flushCurb(mass, sill);
  // Trim the rectangular asphalt and the end of the rail crossing
  // back to the same curve as the granite fan.
  crossingBed.shape([...sill.map(at => at(0)), [-66.4, 270], [-74, 270], [-74, 265.37]]);
  const ends = [[-68.82, 269.11], [-69.77, 276.45]];
  const sides = d => ends.map(([x, z]) => [x + d, z]);
  const half = 1.88;
  tables.shape([...sides(-half), ...sides(half).reverse()]);
  for (const s of [-1, 1]) {
    bars.ribbon(sides(s * (half - 0.095)), 0.19, false);
    trim.curbBorder({ width: 0, stations: ends.map(([x, z]) =>
      d => [x + s * (half - 0.19 - d), z]) });
    const [x, z] = ends[s < 0 ? 0 : 1];
    const length = s < 0 ? 1.98 : 2.86;
    const at = (t, d) => [x - s * d, z + s * (length - t)];
    walks.shape([at(0, -half), at(length, -half), at(length, half), at(0, half)]);
    landings.push({ at, length, width: 2 * half, files: 3 });
    plates.push([x, z + s * 0.91, 0]);
  }
  bars.ribbon([[-65.81, 269.5], [-65.81, 272.37]], 0.36, false);
}

function terraceCurb({ walks, borders, landings, white }, kerbs, roadway, mass, turf) {
  // One continuous tangent past the event pad. Open the granite
  // opposite the middle landing and flare the apron into the walk.
  const apronZ = 352.3, half = 3, flare = 3.6, depth = 1.16;
  const walk = z => -72.956 + (z - 335.78) * 0.02825 - 1.2;
  // Join the two surveyed tangents with a parabola, keeping the
  // granite outside the asphalt at the end of the lawn.
  const bendZ = 329.38, bendX = -75.38, radius = 7, grade = 0.00628;
  const approachSlope = (bendX + 73.7) / (bendZ - 284.3);
  const tangent = z => {
    const dz = z - bendZ;
    if (dz <= -radius) return bendX + approachSlope * dz;
    if (dz >= radius) return bendX + grade * dz;
    return bendX + approachSlope * dz + (grade - approachSlope) * (dz + radius) ** 2 / (4 * radius);
  };
  const { ring } = building(407402658);
  const wall = edgeFrame(ring[25], ring[26]);
  // Start the dropped curb opposite the clipped corner of the
  // landing past the tree well. Finish just inside the south jamb.
  const { l } = terraceOpenings(wall.length / 6)[1];
  const start = arcadeAxis[2][1] + 0.8, end = wall.point(l + 0.8)[1];
  const entryZ = (start + end) / 2, clear = (end - start) / 2;
  const returnLength = 5.6, recess = 0.56;
  const turnRadius = (returnLength ** 2 + recess ** 2) / (4 * recess);
  const verge = z => {
    // Widen the footway where the arcade bends around the trees.
    // Bring the curb back to the lane tangent at the service return.
    const t = Math.min(1, Math.max(0, (z - 328) / 16), Math.max(0, (379 - z) / 14));
    // Two tangent arcs ease the lane edge into the recessed stop.
    const run = Math.min(returnLength, Math.max(0, Math.abs(z - entryZ) - clear));
    const chord = Math.min(run, returnLength - run);
    const shift = turnRadius - Math.sqrt(turnRadius ** 2 - chord ** 2);
    return tangent(z) + (run < returnLength / 2 ? recess - shift : shift)
      + 0.13 * (1 - Math.cos(Math.PI * t));
  };
  const sill = z => walk(z) - depth;
  const curb = z => {
    if (z < 284.3) return -73.7;
    const t = Math.min(1, Math.max(0, (Math.abs(z - apronZ) - half) / flare));
    return sill(z) + (verge(z) - sill(z)) * t * t * (3 - 2 * t);
  };
  // All courses use the same normals, including the edge stripe.
  const station = z => {
    const x = curb(z), slope = (curb(z + 0.01) - curb(z - 0.01)) / 0.02;
    const scale = 1 / Math.hypot(1, slope);
    return d => [x + d * scale, z - d * scale * slope];
  };
  const turn = side => Array.from({ length: 9 }, (_, i) => station(apronZ + side * (half + flare * i / 8)));
  const taper = start => Array.from({ length: 9 }, (_, i) => station(start + 2 * i));
  const upper = [station(282.36), station(284.3), station(bendZ - radius), station(324), station(326),
    ...taper(328), ...turn(-1).reverse()];
  // The centre arch has its own dropped landing. Sample both
  // shoulders right up to the tangent where the level stones begin.
  const shoulder = side => Array.from({ length: 9 }, (_, i) =>
    station(entryZ + side * (clear + returnLength * i / 8)));
  const middle = [...turn(1), station(361), station(363), ...taper(365), ...shoulder(-1).reverse()];
  const lower = [...shoulder(1), station(404.3), station(408.16)];
  const gutter = [...upper, ...middle, ...lower];
  const lip = gutter.map(at => at(0));
  const lane = lip.map(([x, z]) => [(Math.abs(z - apronZ) <= half + flare ? verge(z) : x) - 1.15, z]);
  roadway.shape([...lip, ...lane.reverse()]);
  terraceChannel(walks, gutter);
  kerbs.ribbon(lip, 0.54, false);
  // The two end stones drop before the flags. Carry the channel
  // across the opening but leave out the curb, brick edge and paint.
  for (const run of [upper, middle, lower]) {
    sidewalkCurb(mass, run, 0.3, true, run !== lower);
    borders.push({ stations: run, width: 0.3 });
    white.ribbon(run.map(at => at(-0.41)), 0.14, false);
  }
  const apron = (t, d) => {
    const z = apronZ + d * (1 + 0.28 * (1 - t / depth));
    return [walk(z) - t, z];
  };
  walks.shape([apron(0, -half), apron(depth, -half), apron(depth, half), apron(0, half)]);
  landings.push({ length: depth, width: 2 * half, files: 5, at: apron });
  flushCurb(mass, [lower[0], middle.at(-1)]);
  cinemaVerge({ walks, landings }, turf, curb, entryZ, clear);
  return lip.at(-1);
}

function cinemaVerge({ walks, landings }, turf, curb, entryZ, clear) {
  // Flare the stone fan to the bend in the walk. The two long edges
  // stay on their respective tangents, with no seam across the fan.
  const length = 2 * clear, width = arcadeCentre(entryZ) - 1.2 - curb(entryZ) - 0.3;
  const at = (t, d) => {
    const u = d / width + 0.5;
    const z = entryZ + (t - clear) * (1 + 0.8 * u / clear);
    const l = curb(entryZ - clear + t) + 0.3;
    return [l + u * (arcadeCentre(z) - 1.2 - l), z];
  };
  landings.push({ at, length, width, files: 1 });
  walks.shape([at(0, -width / 2), at(0, width / 2), at(length, width / 2), at(length, -width / 2)]);
  // Round the ends of the grass strips within the leftover brick,
  // leaving a clear approach from the curb opposite the centre doors.
  for (const [a, b] of [[376, entryZ - clear - 1], [entryZ + clear + 1, 406.5]]) {
    const section = (z, trim) => {
      const l = curb(z) + 0.61, r = arcadeCentre(z) - 1.36;
      // The north strip narrows with the curb. Keep both ends
      // within their own section even at the tightest point.
      const inset = Math.min(0.23, (r - l) * 0.45) * trim;
      return [[l + inset, z], [r - inset, z]];
    };
    const end = (z, dir) => Array.from({ length: 5 }, (_, i) => {
      const angle = i * Math.PI / 8;
      return section(z + dir * 0.32 * (1 - Math.cos(angle)), 1 - Math.sin(angle));
    });
    const rows = end(a, 1);
    for (let z = a + 1; z < b - 0.5; z++) rows.push(section(z, 0));
    rows.push(...end(b, -1).reverse());
    turf.shape([...rows.map(row => row[0]), ...rows.map(row => row[1]).reverse()]);
  }
}

// Rounded returns at Freemason, with brick bordering the mapped sidewalks.
// Keep the crosswalks, service entrances and tracks at grade.
export function greenStreets(avenues, kerbs, roadway, mass, turf = avenues.grass) {
  const { brick, walks, white, yellow } = avenues;
  gardenSeats(mass);
  greenCorner(avenues, mass);
  garageApproach(avenues, kerbs, roadway, mass, turf);
  serviceLane(avenues, kerbs, roadway, mass);
  brick.shape([[-94, 278], [-69.6, 278], [-69.9, 336], [-69.2, 371], [-66, 371],
    [-66, 415], [-72.5, 423.2], [-74.7, 428], [-75, 405], [-95.9, 405], [-96.5, 281]]);
  brick.shape([[-73, 277], [13, 278], [13, 318], ...eastLawn, [-3, 289.4],
    lawnEast, lawnWest, [-71, 289]]);
  const driveStart = terraceCurb(avenues, kerbs, roadway, mass, turf);
  // From Freemason the mapped lane flares away from the track.
  // Close the wedge between that lane and the narrower paved edge.
  const north = [[-93.91, 281], [-93.71, 282.74], [-93.06, 284.12],
    [-92.52, 285.68], [-92.36, 287.51], [-92.32, 315.9], [-92.01, 333.44], [-91.88, 342.94]];
  const bankEdge = d => north.map(([x, z]) => [x + d, z]);
  roadway.shape([...north, ...bankEdge(0.86).reverse()]);
  walks.shape([...north, ...bankEdge(-1.84).reverse()]);
  const stones = north.slice(2).map(([x, z]) => d => [x - d, z]);
  kerbs.ribbon(north, 0.54, false);
  sidewalkCurb(mass, stones, 0.3);
  avenues.borders.push({ stations: stones, width: 0.3 });
  white.ribbon(north.slice(2).map(([x, z]) => [x + 0.32, z]), 0.14, false);

  // Stone thresholds under Walker and both ends of the theatre.
  // Stop the scored landings at the inside of the brick border.
  for (const [x, z, depth] of [[-97.23, 289.4, 2.17], [-97.19, 312.61, 1.98], [-96.94, 339.17, 1.8]]) {
    walks.shape([[x, z - 2.4], [x + depth, z - 2.4], [x + depth, z + 2.4], [x, z + 2.4]]);
    avenues.landings.push({ at: (t, d) => [x + t, z - d], length: depth, width: 4.38 });
  }

  // One continuous gutter from the theatre around the Student Center.
  // Interrupt both granite and paint at the loading drive and the mouth
  // of the promenade. The scored north-south walk stays level across both.
  const south = [[-91.26, 352.83], [-91.16, 353.4], [-91.02, 355], [-90.96, 357.8],
    [-90.86, 381.47], [-90.85, 389.39], [-90.84, 403.4], [-90.83, 412.4], [-90.68, 427.6]];
  const courtEdge = d => south.map(([x, z]) => [x + d, z]);
  // Roll the granite into the loading apron within the narrow strip
  // outside the through walk. Both lips meet the flush sill at grade.
  // Match the clear width of the shutter. Start with straight
  // granite, then turn in a quarter circle short of the path edge.
  const turn = ([x, z], side) => {
    const radius = 0.46, start = z + side * (1.4 - radius);
    const bend = Array.from({ length: 7 }, (_, i) => {
      const angle = i * Math.PI / 12;
      return d => [x - radius + (radius - d) * Math.cos(angle),
        start + side * (radius - d) * Math.sin(angle)];
    });
    return [d => [x - d, z], ...bend];
  };
  const left = turn(south[4], 1), right = turn(south[5], -1);
  const throat = [...left, ...right.slice().reverse()].map(at => at(0));
  const gutter = [...south.slice(0, 4), ...throat, ...south.slice(6)];
  roadway.shape([...gutter, ...courtEdge(0.72).reverse()]);
  walks.shape([...gutter, ...courtEdge(-1.54).reverse()]);
  kerbs.ribbon(throat, 0.24, false);
  for (const stations of [left, right]) sidewalkCurb(mass, stations, 0.3, false, true);
  for (const run of [south.slice(0, 5), south.slice(5, 7), south.slice(7)]) {
    const stations = run.map(([x, z]) => d => [x - d, z]);
    sidewalkCurb(mass, stations, 0.3, run[0] !== south[5], run.at(-1) !== south[4]);
    avenues.borders.push({ stations, width: 0.3 });
    white.ribbon(stations.map(at => at(-0.32)), 0.14, false);
  }
  theatreDrive(avenues, kerbs, roadway, mass);
  arcadeWalk(avenues, kerbs, roadway, mass);

  // The arcade walk follows the facade, then splays toward the diagonal
  // service bay. Round both lips of the drive away from the track bed.
  walks.shape([[-68.34, 371.6], [-65.92, 371.6], [-65.76, 414.98], [-67.24, 415.12],
    [-70.87, 409.81], [-69.38, 408.12], [-68.08, 407.52]]);
  const cinema = building(407402658);
  terraceElevation(mass, cinema);
  cinemaFrontage(mass, cinema.ring);
  arcadeDrive(avenues, kerbs, roadway, mass, driveStart, cinema.ring);

  const bend = (x, z, r, side) => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 24;
    return [x - side * r * Math.cos(a), z - r * Math.sin(a)];
  });
  for (const [x, z, r, side] of [[-68.35, 281.9, 5.35, 1], [-98, 280.9, 4, -1]]) {
    const corner = [x - side * (r + 0.4), z - r - 0.4];
    kerbs.shape([corner, ...bend(x, z, r - 0.36, side)]);
    roadway.shape([corner, ...bend(x, z, r, side)]);
  }
  // Continuous granite edge on the long north boundary of the lawn.
  const centre = [[-65.2, 272.7], [-10.05, 272.59], [-5.98, 272.75], [-2.82, 273.06],
    [0.37, 273.69], [4.57, 274.44], [8.1, 274.8]];
  const edge = (line, d) => line.map(([x, z]) => [x, z + d]);
  const stations = centre.map(([x, z]) => d => [x, z + 3.75 + d]);
  // Carry the channel past the lawn to the garage turn. Cut the
  // stones on the same curve as the curb and keep the paint clear.
  terraceChannel(walks, stations);
  sidewalkCurb(mass, stations, 0.29);
  avenues.borders.push({ stations, width: 0.29 });
  white.ribbon(edge(centre, 3.31), 0.14, false);
  const bank = [[33.2, 275.02], [74.7, 275.38]];
  // Across the second crossing the curb stays at grade all the way
  // to the first raised stone on the Bank Street side.
  const link = [d => [27.84, 278.75 + d], d => [33.2, 278.77 + d]];
  flushCurb(mass, link);
  terraceChannel(walks, link);
  white.ribbon(edge(bank, 3.43), 0.14, false);
  white.ribbon([[-65.2, 269.27], [-10, 269.16], [-3, 269.63]], 0.14, false);
  white.ribbon([[4.55, 270.96], [8.1, 271.37], [12.5, 271.57], [27.7, 271.57]], 0.14, false);
  white.ribbon([[35, 271.6], [74.7, 271.95]], 0.14, false);
  for (const line of [[...centre, [12.47, 274.96]], [[22.7, 274.97], [31.21, 274.99], [74.7, 275.38]]]) {
    for (const d of [-0.135, 0.135]) yellow.ribbon(edge(line, d), 0.115, false);
  }
}

// Tangent to Freemason at the far ends and to the straight sides of
// the drive just beyond the zebra. Use the same ellipse for the flags,
// gutter and asphalt so the crossing is full width at its south edge.
function garageReturn(side) {
  const lip = 17.6 + side * 4.35;
  const span = side < 0 ? 5.15 : 5.89, south = 283.61;
  const rise = south - (side < 0 ? 278.55 : 278.75);
  const arc = (a, d) => [lip + side * (span - (span - d) * Math.cos(a)),
    south - (rise - d) * Math.sin(a)];
  const atZ = (z, d) => arc(Math.asin((south - z) / (rise - d)), d);
  return { lip, atZ, arc };
}

// Bring the drive into the centre of the arched bay with a gradual
// flare. The footway across the mouth and the path beside the lawn
// stay flush where they meet the two lanes.
function garageApproach({ brick, walks, white, yellow, downtown, borders, crossingBed, bars }, kerbs, roadway, mass, turf) {
  const ease = (z, a, b) => {
    const t = Math.min(1, Math.max(0, (z - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // End both gutters on the actual skew of the arch. Aim the
  // island at the centre pier behind the apron.
  const { ring } = building(407402259);
  const gate = edgeFrame(ring[23], ring[0]);
  const [axis, end] = gate.point(9.45);
  const turn = 317.27, nose = 309, radius = 0.4;
  const crossing = 316.45, rampStart = crossing - 1.5;
  const [corner, depth] = galleryMitre[1];
  const sections = [274.96, 283.61, 288, 292, 296, 300, 302,
    ...Array.from({ length: 12 }, (_, i) => 303 + i), rampStart, 315.5, 316, crossing, 316.56,
    ...Array.from({ length: 6 }, (_, i) => turn + i * (depth - turn) / 6),
    ...Array.from({ length: 7 }, (_, i) => depth + i * (end - depth) / 6)];
  // Bring the west lane past the clipped corner of the gallery.
  // A parabola from the crossing and a cubic into the arch share
  // one tangent at the mitre. The opposite lane can flare earlier.
  const inside = corner + 0.48;
  const westEdge = z => 13.25 + 0.42 * ease(z, 283.61, 300) - 0.31 * ease(z, 300, crossing);
  const slope = 2 * (inside - westEdge(crossing)) / (depth - crossing);
  const westLip = z => {
    if (z <= crossing) return westEdge(z);
    if (z < depth) return westEdge(crossing) + (inside - westEdge(crossing)) * ((z - crossing) / (depth - crossing)) ** 2;
    const u = (z - depth) / (end - depth);
    return inside + (axis - 5.99 - inside) * ease(z, depth, end) + slope * (end - depth) * u * (1 - u) ** 2;
  };
  const edge = (side, d) => sections.map(z => {
    if (z === end) return gate.point(9.45 + side * (5.99 + d));
    const lip = side < 0 ? westLip(z) : 21.95 + (axis + 5.99 - 21.95) * ease(z, 306, end);
    return [lip + side * d, z];
  });
  const drive = d => [...edge(1, d), ...edge(-1, d).reverse()];
  kerbs.shape(drive(0.36));
  roadway.shape(drive(0));
  // Separate the centre stripes before the rounded nose. Both
  // shoulders then taper to the width of the island inside the arch.
  const split = (side, run) => run.map(z => {
    const t = ease(z, nose, crossing);
    const half = 0.14 + (radius - 0.14) * ease(z, 300, nose) + (0.7 - radius) * t;
    return [17.6 + (axis - 17.6) * t + side * half, z];
  });
  const paint = sections.slice(1, sections.indexOf(crossing) + 1);
  const island = paint.filter(z => z >= nose && z <= rampStart).concat(crossing);
  const right = split(1, island), left = split(-1, island);
  const toe = inset => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * i / 12, r = radius - inset;
    return [17.6 - r * Math.cos(a), nose - r * Math.sin(a)];
  });
  walks.shape([...toe(0), ...right.slice(1), ...left.slice(1).reverse()]);
  const stone = section => {
    const bed = section(0.02);
    mass.loft(bed, bed, 0, 0.15, FRONTAGE.cornice);
    mass.loft(bed, section(0.05), 0.15, 0.19, FRONTAGE.lintel, { cap: true });
  };
  stone(toe);
  // Drop the median to the level of the gallery before the east walk.
  // The raised part resumes inside the portal, behind the crossing.
  const lip = (i, inset) => [[left[i][0] + inset, left[i][1]],
    [right[i][0] - inset, right[i][1]]];
  const last = island.length - 1;
  for (let i = 0; i < last - 1; i++)
    stone(d => [...lip(i, d), ...lip(i + 1, d).reverse()]);
  // Keep a full stone at the shoulder. Fit the ramp between the
  // diverging paint lines as it rounds down to the flush crossing.
  const ramp = (t, inset) => {
    const base = lip(last - 1, inset);
    const end = lip(last, inset).map(([x, z], i) => [
      base[i][0] + (x - base[i][0]) * t, rampStart + (z - rampStart) * t,
    ]);
    return [...base, ...end.reverse()];
  };
  mass.loft(ramp(1, 0.02), ramp(0.81, 0.027), 0, 0.035, FRONTAGE.cornice);
  mass.loft(ramp(0.81, 0.027), ramp(0.24, 0.045), 0.035, 0.17, FRONTAGE.lintel);
  mass.loft(ramp(0.24, 0.045), ramp(0.12, 0.05), 0.17, 0.19, FRONTAGE.lintel, { cap: true });

  // Fan a jointed concrete apron between the two flush returns. Use
  // the very same cuts as the gutters, including the skewed last row.
  const verge = side => edge(side, 0).filter(([, z]) => z >= crossing);
  const west = verge(-1), east = verge(1);
  const courses = [0, west.findIndex(([, z]) => z >= crossing + 2.3), west.length - 1];
  for (let i = 1; i < courses.length; i++) {
    const start = courses[i - 1], stop = courses[i];
    const seam = (col, gap) => west.slice(start, stop + 1).map(([x, z], j) => {
      const [u, v] = east[start + j], t = col / 6;
      const joint = j === 0 ? 0.018 : start + j === stop ? -0.018 : 0;
      return [x + (u - x) * t + gap, z + (v - z) * t + joint];
    });
    for (let j = 0; j < 6; j++)
      walks.shape([...seam(j, 0.016), ...seam(j + 1, -0.016).reverse()]);
  }
  const asphalt = [];
  for (const side of [-1, 1]) {
    const { arc } = garageReturn(side);
    const bend = Array.from({ length: 17 }, (_, i) => d => arc(i * Math.PI / 32, d));
    // The mapped square-ended sidewalks cover the asphalt here.
    // Cut them back to the same arc before the crossing bars go on.
    flushCurb(mass, side < 0 ? bend.slice().reverse() : bend);
    terraceChannel(walks, bend);
    // Narrow the gutter beside the outer bars of the zebra.
    const rim = bend.map(at => {
      const z = at(0)[1];
      return at(-0.3 * (ease(z, 282.35, 279.6) + ease(z, 282.35, 283.61)));
    });
    asphalt.push(...(side < 0 ? rim.reverse() : rim));
    // Take both gutters all the way to the arch. Keep the last
    // stones flush across the full width of the gallery turn.
    const bank = edge(side, 0).filter(([, z]) => z > 283.61);
    const drop = bank.findIndex(([, z]) => z === 316);
    // Run the channel parallel to the lane. Ease the offset back
    // onto the gate chord and the flat crossing at either end.
    const cuts = bank.map(([x, z], i) => {
      const [a, b] = bank[Math.max(i - 1, 0)], [u, v] = bank[Math.min(i + 1, bank.length - 1)];
      const slope = i && i < bank.length - 1 ? (u - a) / (v - b) : 0;
      const scale = side / Math.hypot(1, slope);
      return d => [x + d * scale, z - d * slope * scale];
    });
    const stations = [bend[0], ...cuts.slice(0, drop + 1)];
    const apron = cuts.slice(drop);
    flushCurb(mass, apron);
    terraceChannel(walks, apron);
    sidewalkCurb(mass, stations, 0.31);
    borders.push({ stations, width: 0.31 });
    terraceChannel(walks, stations);
    white.ribbon(stations.map(at => at(-0.41)), 0.13, false);
    yellow.ribbon(split(side, paint).map(([x, z]) => [x + side * 0.07, z]), 0.13, false);
  }
  crossingBed.shape([[asphalt[0][0], 278.1], ...asphalt, [asphalt.at(-1)[0], 278.1]]);
  // Lay the stop line with the zebra, above the curved asphalt mask.
  bars.ribbon([[13.7, 282.95], [17.4, 282.95]], 0.43, false);
  // Brick at the garage entry and a lawn between the approach and
  // the stepped Bank Street frontage. Paths remain on the top layer.
  brick.shape([[7.5, 278.6], [78.7, 279], [78.9, 305.6], [88.2, 315], [86, 319.6], [8, 319.6]]);
  const quarter = (x, z, r, start) => Array.from({ length: 9 }, (_, i) => {
    const t = (start + i / 8) * Math.PI / 2;
    return [x + r * Math.cos(t), z + r * Math.sin(t)];
  });
  const lawn = [...quarter(26.61, 286.46, 4.15, 2), ...quarter(44.01, 284.4, 2.09, 3),
    ...quarter(40.9, 302.23, 5.2, 0), ...quarter(25.83, 304.06, 3.37, 1)];
  turf.shape(lawn);
  kerbs.ribbon([...lawn, lawn[0]], 0.28, false);
  const court = [[50.2, 305.7], [58.3, 300.3], [74.4, 300.3], [74.4, 304],
    [69.4, 309], [51.36, 309], [50.2, 307.84]];
  turf.shape(court);
  kerbs.ribbon([...court, court[0]], 0.28, false);
  // Connect the diagonal Green walk and the two garage doors without
  // painting an extension of the path out into the flared lane.
  const bend = quarter(7.15, 318.91, 2.77, 2);
  // Ease the exposed brick corner back onto the long grass seam.
  const returnEdge = quarter(7.56, 314.74, 1.4, 0).reverse();
  brick.shape([[3.1, 323.8], [4.38, 322.52], ...bend, ...returnEdge, [9.5, 314.74], [9.5, 325.2], [3.1, 325.2]]);
  walks.shape([galleryMitre[0], ...edge(-1, 0.3).filter(([, z]) => z >= 316.56), [9.93, end]]);
  walks.ribbon([[10.44, 317.46], ...quarter(7.15, 318.91, 1.45, 2).reverse(), [5.7, 325.2]], 2.13, false);
  // Turn behind the house and join the diagonal ramp at Bank. The
  // short return meets the side of the walk at the garage entrance.
  panels(downtown, [[47.37, 281.97], [47.42, 303.2], [48.45, 311.2],
    [73.4, 311.2], [78.03, 306.26]], 2.3);
  panels(downtown, [[23.62, 317.6], [45.2, 317.6], [47.04, 316.12], [48.31, 312.35]], 2.3);
  // Cut the angled return parallel to the southern edge of the flags.
  downtown.at(-1).endCut = -1.27 / 3.77;
}

// Behind the Bank Street court the end of the standard service-road
// ribbon cuts through the garage. Fit its turning head to the available
// width and follow the change of direction near the Market Street ramp.
export const garageLane = 366844086;

function serviceLane({ brick, walks, borders, landings }, kerbs, asphalt, mass) {
  const north = [[227.4, 308.2], [156, 309.59], [122, 310.22]];
  // Flatten the turning head alongside the lift walk. Ease the
  // taper into both tangencies instead of kinking the gutter at the
  // two ends of the arc. Positive offsets point away from the road.
  const head = (a, d = 0) => [114.44 - (4.12 + d) * Math.sin(a), 313.74 - (3.05 + d) * Math.cos(a)];
  const taper = (a, b) => Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t)];
  });
  const turn = Array.from({ length: 17 }, (_, i) => head(Math.PI * i / 16));
  const south = [[122.36, 316.31], [156, 315.97], [224.4, 315.3], [230.13, 315.48],
    [235, 316.89], [241.18, 317.22], [242.9, 317.44], [243.73, 317.72]];
  const lead = taper(north[2], turn[0]);
  const tail = taper(turn.at(-1), south[0]);
  const rim = [...north.slice(0, -1), ...lead, ...turn.slice(1, -1), ...tail, ...south.slice(1)];
  brick.shape([[91, 308], [106, 305.6], [229, 301.8], [242, 307],
    [244, 318], [92, 319.5]]);
  courtRim(rim, 1, kerbs, mass, borders);
  asphalt.shape([...rim, [246.8, 319.9], [250, 317.22], [248.84, 312.93], [234, 308.31]]);
  // Follow the tapered road on both sides. The two files of concrete
  // share the curb tangents and stop before the flush Market apron.
  const path = (a, b, width, offset = 0) => {
    const { point, length } = edgeFrame(a, b);
    const at = (t, d) => point(t, d + offset);
    walks.shape([at(0, width / 2), at(length, width / 2), at(length, -width / 2), at(0, -width / 2)]);
    landings.push({ at, length, width });
    return at;
  };
  path(north[2], north[0], 2.16, 1.66);
  const apron = path(south[0], south[2], 1.72, -1.43);
  // Fit the inner and outer edges of the flags to the same arc
  // as the curb. Narrow the outer edge against the garage piers.
  const width = 1.72, length = Math.PI * 4.98;
  const fan = (t, d) => head(t / length * Math.PI, 1.41 - d);
  landings.push({ at: fan, length, width });
  const arc = d => turn.map((_, i) => fan(length * i / (turn.length - 1), d));
  walks.shape([...arc(-width / 2), ...arc(width / 2).reverse()]);
  for (const [t, line, sign] of [[0, lead.slice().reverse(), -1], [length, tail, 1]]) {
    const run = line.at(-1)[0] - line[0][0];
    const at = (u, d) => {
      const [x, z] = fan(t, sign * d);
      const f = u / run;
      const end = sign < 0 ? north[2][1] - 1.66 - d * 2.16 / width : apron(0, d)[1];
      return [x + u, z + (end - z) * f * f * (3 - 2 * f)];
    };
    landings.push({ at, length: run, width });
    const edge = d => line.map(([x]) => at(x - line[0][0], d));
    walks.shape([...edge(width / 2), ...edge(-width / 2).reverse()]);
  }
  // Cut the two incoming walks to the outer ellipse. A square end
  // here would leave a wedge of brick across the pedestrian route.
  const join = (x, z, span) => {
    const outer = 1.41 + width / 2;
    const end = d => head(Math.acos((313.74 - z + d) / (3.05 + outer)), outer)[0];
    const run = end(0) - x;
    const at = (u, d) => [x + u / run * (end(d) - x), z - d];
    landings.push({ at, length: run, width: span });
    const w = span / 2;
    walks.shape([at(0, w), at(run, w), at(run, 0), at(run, -w), at(0, -w)]);
  };
  walks.ribbon([[94, 306.4], [102, 310.1], [103, 310.1]], 2.16, false);
  join(103, 310.1, 2.16);
  join(92.31, 315.95, 2.04);
}
