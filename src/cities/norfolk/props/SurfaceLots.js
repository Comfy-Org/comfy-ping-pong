import { Color, IcosahedronGeometry } from 'three';
import { edgeFrame } from '../frame.js';
import { FRONTAGE as tone, flagColors } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { Parts } from '../landmarks/parts.js';
import { tuft } from './MonticelloPlanters.js';
import { lotPlan } from './LotPlan.js';
import { LotPaving, accessPairs, accessible } from './LotPaving.js';
import { lotFittings, courtIsland, plantedIsland, stopBase, lampCrown } from './LotFittings.js';

// The Market Street court keeps its own approach and original bays.
const marketCourt = 1195338300;
const brambletonLot = 400696237;
const murrayLot = 400696242;
const festivalLot = 407837888;
const parishWest = 407837881, parishEast = 407837879;

// Local rectangles run along the rank, then across it into the bay.
function rect(at, w, d, t = 0, v = 0) {
  return [at(t - w, v - d), at(t + w, v - d), at(t + w, v + d), at(t - w, v + d)];
}

function wheelStop({ at, side, yaw }, mass, shadows) {
  const end = side * 1.94;
  const [x, z] = at(0, end);
  stopBase(mass, (w, d) => rect(at, w, d, 0, end));
  shadows.pad(x, STREET, z, 1.7, 0.23, yaw, 0.23, 0.55);
}

function light({ x, z, at, lot }, mass, shadows, colliders) {
  // The paired flat heads aim down the aisle. The pedestal occupies
  // the middle of the bed, never the clear pavement alongside it.
  if (lot === marketCourt) {
    const block = (ring, base, top, color) => mass.loft(ring, ring, base, top, color, { cap: true, soffit: base > 6 });
    block(rect(at, 0.29, 0.29), 0, 0.68, tone.cornice);
    block(rect(at, 0.19, 0.19), 0.68, 0.83, tone.slate);
    block(rect(at, 0.88, 0.07), 7.16, 7.29, tone.slate);
    for (const side of [-1, 1]) {
      block(rect(at, 0.39, 0.25, 0.97 * side), 7.21, 7.42, tone.recess);
      block(rect(at, 0.33, 0.21, 0.97 * side), 7.17, 7.21, tone.lintel);
    }
  } else {
    // Chamfered precast pedestal. The anchor plate in lampTrim seats
    // on the bevel, within the original square guard around the pole.
    const plinth = r => [
      at(-r + 0.05, -r), at(r - 0.05, -r), at(r, -r + 0.05), at(r, r - 0.05),
      at(r - 0.05, r), at(-r + 0.05, r), at(-r, r - 0.05), at(-r, -r + 0.05),
    ];
    const base = plinth(0.29);
    mass.loft(base, base, 0, 0.11, tone.roofs[1]);
    mass.loft(base, base, 0.11, 0.65, tone.cornice);
    mass.loft(base, plinth(0.264), 0.65, 0.68, tone.precast, { cap: true });
    lampCrown(mass, at);
  }
  mass.loft(rect(at, 0.112, 0.112), rect(at, 0.078, 0.078), 0.83, 7.44, tone.recess, { cap: true });
  shadows.disc(x, STREET, z, 0.35, 1.12, 0.7);
  colliders.push({ minX: x - 0.29, maxX: x + 0.29, minZ: z - 0.29, maxZ: z + 0.29, name: 'lamp' });
}

// Stagger the crowns and pull their lower branches back from the curb.
// Keep the same eighty triangles per plant as the street planting batch.
function islandShrub(shrubs, bay, side, direction) {
  const phase = bay.seed * 0.17 + side * 2.3 + direction;
  const [x, z] = bay.at(direction * 0.336, side * (1.17 + direction * 0.14 + 0.07 * Math.sin(phase)));
  const height = 0.36 + 0.105 * Math.cos(phase);
  const bush = new IcosahedronGeometry(1, 1);
  const p = bush.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
    const spread = 0.93 + 0.12 * v + 0.08 * Math.sin(6 * u + 4 * w + phase);
    const tip = 0.11 * Math.sin(5 * w - 4 * u + phase);
    p.setXYZ(i, u * spread, v + tip + 0.85, w * spread);
  }
  shrubs.add(bush.scale(0.52, height, 0.58), x, STREET + 0.055, z, bay.yaw);
}

function island(bay, lamp, turf, shrubs, mass, shadows, colliders, trees) {
  const { at, x, z, seed, yaw } = bay;
  const place = ([u, v]) => at(u, v);
  const { rim, kerbs } = bay.lot === marketCourt ? courtIsland : plantedIsland;
  turf.shape(rim.map(place));
  for (const [i, block] of kerbs.entries()) {
    const stone = block.map(place);
    if (bay.lot === marketCourt) mass.loft(stone, stone, 0, 0.16, i % 2 ? tone.cornice : tone.precast, { cap: true });
    else {
      // One open-topped wall per side, closed across the inlet jambs.
      for (let j = 0; j < stone.length; j++) {
        mass.panel(stone[j], stone[(j + 1) % stone.length], 0, 0.128, tone.cornice, 0);
      }
    }
  }
  if (bay.lot !== marketCourt) shadows.pad(x, STREET, z, 2.25, 4.37, yaw, 0.38, 0.45);
  if (lamp) light(bay, mass, shadows, colliders);
  else if (trees) trees.push({ id: seed, at: [x, z], size: 0.68, clearance: 2.65 });
  for (const side of [-1, 1]) {
    const [a, b] = at(0, side * 1.3);
    // The shallow Murray row has no verge between the nose and drive.
    shadows.disc(a, STREET, b, 0.51, bay.lot === murrayLot ? 0.72 : 1.08, 0.56);
    if (bay.lot !== marketCourt) {
      for (const direction of [-1, 1]) islandShrub(shrubs, bay, side, direction);
      continue;
    }
    for (const t of [-0.38, 0.35]) {
      const [px, pz] = at(t, side * (t > 0 ? 1.21 : 1.37));
      const h = 0.34 + (seed % 9) * 0.019 + 0.08 * t;
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.53, h, 0.65), px, STREET + h * 0.72, pz, yaw);
    }
  }
}

// Each curb is one casting with two sloping ends. Clip the corners
// inside the reserved strip and tilt the amber inserts with the ramp.
function entranceCurb(mass, at) {
  const reach = 1.87, shoulder = 1.39, rise = 0.112;
  const section = (end, w, cut) => [
    at(-end + cut, -w), at(end - cut, -w), at(end, -w + cut), at(end, w - cut),
    at(end - cut, w), at(-end + cut, w), at(-end, w - cut), at(-end, -w + cut),
  ];
  mass.loft(section(reach, 0.16, 0.073), section(shoulder, 0.13, 0.034),
    0, rise, tone.cornice, { cap: true });
  for (const side of [-1, 1]) {
    // Turn both local axes to keep the winding at the opposite end.
    const atEnd = (t, d) => at(side * t, side * d);
    const mark = (y, w, out) => rect(atEnd, out, w, reach - (reach - shoulder) * y / rise);
    mass.loft(mark(0.032, 0.101, 0.012), mark(0.103, 0.101, 0.012),
      0.032, 0.103, tone.roofs[1], { cap: true });
    mass.loft(mark(0.037, 0.088, 0.02), mark(0.098, 0.088, 0.02),
      0.037, 0.098, tone.theatreBlock, { cap: true });
    for (const offset of [0.35, 1.05]) {
      const cap = (w, d, cut) => [
        atEnd(offset - w, -d), atEnd(offset + w - cut, -d), atEnd(offset + w, -d + cut),
        atEnd(offset + w, d - cut), atEnd(offset + w - cut, d), atEnd(offset - w, d),
      ];
      const cut = offset > 1 ? 0.034 : 0.004;
      mass.loft(cap(0.339, 0.13, cut), cap(0.323, 0.115, cut), rise, 0.14, tone.precast, { cap: true });
    }
    const tab = rect(atEnd, 0.085, 0.11, 1.24);
    mass.loft(tab, tab, 0.14, 0.145, tone.theatreBlock, { cap: true });
  }
}

// A short centre stripe, an exit bar and paired arrows just inside
// the entrance. The asphalt layer covers everything below this paint.
function entrance({ at, half, cheeks, lot }, { white, yellow }, mass, shadows) {
  for (const lip of cheeks) {
    if (lot === marketCourt) {
      for (const side of [-1, 1]) {
        const base = rect(lip.at, 0.93, 0.16, side * 0.94);
        const bevel = rect(lip.at, 0.69, 0.13, side * 0.7);
        mass.loft(base, bevel, 0, 0.14, tone.precast, { cap: true });
      }
    } else {
      entranceCurb(mass, lip.at);
      shadows.pad(lip.x, STREET, lip.z, 3.72, 0.31, lip.yaw, 0.17, 0.35);
    }
  }
  yellow.ribbon([at(-1.86, 0), at(1.86, 0)], 0.12, false);
  white.ribbon([at(-1.78, -0.24), at(-1.78, -half + 0.36)], 0.19, false);
  for (const side of [-1, 1]) {
    const p = (t, d) => at(side * t, side * (half * 0.5 + d));
    white.ribbon([p(-1.17, 0), p(0.56, 0)], 0.16, false);
    white.shape([p(0.32, -0.49), p(1.33, 0), p(0.32, 0.49), p(0.54, 0)]);
  }
}

// Two turf panels separate the back of the south rank from the
// parallel bays. Return the curb inside each panel, keeping the gap
// between them flush for the existing shortcut to the station.
function granbyIslands(south, mass, shrubs, shadows) {
  for (const [left, right] of [[-157.55, -145.65], [-142.48, -130.14]]) {
    const stations = [];
    for (const [x, sign, start] of [[right, -1, -2], [right, 1, 0], [left, 1, 2], [left, -1, 4]]) {
      const radius = sign < 0 ? 1.62 : 1.32;
      const centre = x + (x === left ? radius : -radius);
      for (let i = 0; i <= 6; i++) {
        const a = (start + i / 3) * Math.PI / 4;
        stations.push(d => {
          const r = radius + 0.1 - d, u = centre + r * Math.cos(a);
          const edge = sign < 0 ? 210.82 : south(u) - 10.86;
          return [u, edge - sign * radius + r * Math.sin(a)];
        });
      }
    }
    sidewalkCurb(mass, [...stations, stations[0]], 0.2, false, false);
    const rim = d => stations.map(at => at(d));
    shadows.patch(0, STREET, 0, 0, [[rim(0.44), 0], [rim(0.18), 0.47], [rim(0), 0.32], [rim(-0.19), 0]]);
    // Low planting at the rounded ends leaves sight lines across
    // the central lawn and along the path between the two beds.
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const x = (side < 0 ? left : right) - side * (1.13 + 0.32 * i * i);
        const z = (210.82 + south(x) - 10.86) / 2 + 1.02 * i;
        const h = 0.34 + 0.09 * Math.cos(x + i);
        shrubs.add(new IcosahedronGeometry(1, 1).scale(0.69, h, 0.64), x, STREET + 0.77 * h, z, x);
        shadows.disc(x, STREET, z, 0.38, 0.68, 0.61);
      }
    }
  }
}

// Three low beds separate the two back-to-back rows behind the
// parish. Keep the channels on the bay dividers, between stop ends.
// Only the outer noses turn out towards the cross drives.
function parishMedian(north, mass, shrubs, shadows, drains) {
  const pitch = 2.8, centre = 3 * pitch, depth = -0.69;
  const { at, yaw } = north.site(centre, depth);
  const soil = 0.038, gap = 0.235, end = centre - 0.08;
  // Turn the two grates across the strip and splay their concrete
  // aprons towards the bay lines. Keep the channel lips exposed.
  for (const x of [-pitch, pitch]) {
    drains.push(north.site(centre + x, depth));
    for (const side of [-1, 1]) {
      const apron = inset => {
        const outer = side * (0.626 - inset), inner = side * (0.505 + inset);
        const a = 0.215 - inset, b = 0.352 - inset;
        const slab = [at(x - a, inner), at(x + a, inner), at(x + b, outer), at(x - b, outer)];
        return side > 0 ? slab : slab.reverse();
      };
      mass.loft(apron(0), apron(0.005), 0, 0.009, tone.roofs[3], { cap: true });
    }
  }
  for (const [left, right] of [[-end, -pitch - gap], [-pitch + gap, pitch - gap], [pitch + gap, end]]) {
    const cuts = [];
    for (const [x, side, start] of [[right, 1, -1], [right, 1, 0], [left, -1, 1], [left, -1, 2]]) {
      const radius = Math.abs(x) === end ? 0.49 : 0.31;
      const centre = x - side * radius;
      const back = (start === -1 || start === 2 ? -1 : 1) * (0.57 - radius);
      for (let i = 0; i <= 4; i++) {
        const angle = (start + i / 4) * Math.PI / 2;
        cuts.push(d => at(centre + (radius - d) * Math.cos(angle), back + (radius - d) * Math.sin(angle)));
      }
    }
    const rim = inset => cuts.map(c => c(inset));
    sidewalkCurb(mass, [...cuts, cuts[0]], 0.166, false, false);
    mass.block(rim(0.02), { top: soil, tone: tone.bronze, roof: tone.hotelGlass[0], edges: false });
    shadows.patch(0, STREET, 0, 0, [[rim(0.16), 0.48], [rim(0), 0.34], [rim(-0.17), 0]], 0.012);
  }
  // Nest the original end groups inside the radiused kerbs. The
  // lower centre planting keeps the view between the aisles open.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const [x, z] = at(side * (7.63 - i * 0.98), 0.044 * Math.sin(i * 2));
      const h = 0.29 + 0.075 * Math.cos(i * 2 + side);
      const bush = new IcosahedronGeometry(1, 1).rotateY(i * 1.7).scale(0.535, h, 0.344);
      shrubs.add(bush, x, STREET + soil + h * 0.74, z, yaw);
      shadows.disc(x, STREET + soil, z, 0.19, 0.34, 0.58, 10, 0.005);
    }
  }

  // Use the same folded sedges as the adjacent lamp island. Bake
  // this single strip into the lot mesh without another draw.
  const fans = new Parts();
  for (let i = -6; i <= 6; i++) {
    const [x, z] = at(i * 0.347, i % 2 ? -0.105 : 0.105);
    const size = 0.268 + 0.041 * Math.sin(i * 4.3);
    tuft(fans, x, soil, z, size, i * 1.51, i % 4 ? null : flagColors[4]);
    shadows.disc(x, STREET + soil, z, 0.098, size, 0.68, 10, 0.005);
  }
  const tint = new Color();
  for (const { attributes: { position, normal, color } } of fans.list) {
    for (let i = 0; i < position.count; i++) {
      mass._corner(position.getX(i), position.getY(i), position.getZ(i),
        normal.getX(i), normal.getY(i), normal.getZ(i), tint.fromBufferAttribute(color, i));
    }
  }
}

// Short courts have a single through lane, or take access directly
// from an aisle outside the mapped footprint. Fit their shoulders from
// the surveyed edge. Keep these ranks clear of existing car and tree sites.
function compactLots(areas, avenues, { paving, stops, beds, lamps, mass, turf, shrubs, shadows, colliders }) {
  const drains = [];
  function edge(id, index, offset, inset) {
    const { ring } = areas.find(a => a.id === id);
    const { point } = edgeFrame(ring[index], ring[(index + 1) % ring.length]);
    // The east lip of the rounded court runs due south between the
    // two arcs in SaintPauls.courtWalk. Start the pan at its toe.
    const at = id === 407837883 && index === 1
      ? (t, d) => [236.37 + 0.197 - d, ring[index][1] + offset + t]
      : (t, d) => point(offset + t, -inset - d);
    return shoulder(id, at);
  }

  function shoulder(id, at) {
    const [x, z] = at(0, 0), [a, b] = at(1, 0);
    // These courts share the street asphalt. Lay their markings
    // over that layer along with the existing bay dividers.
    const street = id === 407837883 || id === festivalLot;
    const loading = id === 407836630;
    const parishReturn = id === parishWest || id === parishEast;
    const paint = street ? avenues.white : avenues.stalls;
    const stripe = (t, d, u, v) => paint.ribbon([at(t, d), at(u, v)], 0.1, false);
    const turn = Math.atan2(z - b, a - x);
    const site = (t, d, parallel = false) => {
      const [x, z] = at(t, d);
      const yaw = turn + (parallel ? Math.PI / 2 : 0);
      return { x, z, yaw, side: -1, lot: id, seed: (id + Math.round(t * 100) * 65537) >>> 0,
        at: parallel ? (u, v) => at(t + v, d - u) : (u, v) => at(t + u, d + v) };
    };
    const plant = (bay, lamp = false) => {
      island(bay, lamp, turf, shrubs, mass, shadows, colliders);
      beds.push(bay);
      if (lamp) lamps.push(bay);
    };
    // Jointed back curb and a shallow concrete pan. Keep the pan
    // flush on loading aprons and against an existing street curb.
    function gutter(start, end, raised = !street && !loading, panHeight = 0.01) {
      const middle = (start + end) / 2;
      drains.push(site(middle, 0.415, true));
      const count = Math.round((end - start) / 1.55);
      const pitch = (end - start) / count;
      const strip = (l, r, d, e) => [at(l, d), at(r, d), at(r, e), at(l, e)];
      for (let j = 0; j < count; j++) {
        const l = start + j * pitch, r = l + pitch;
        if (raised && (id === brambletonLot || parishReturn)) {
          // Roll down the last casting at each open end of the run.
          sidewalkCurb(mass, [d => at(l, d), d => at(r, d)], 0.197, !j, j === count - 1);
        } else if (raised) {
          const foot = strip(l, r, 0, 0.197);
          mass.loft(foot, foot, 0, 0.102, tone.cornice);
          mass.loft(foot, strip(l + 0.009, r - 0.009, 0.012, 0.175),
            0.102, 0.133, j % 3 ? tone.precast : tone.roofs[2], { cap: true });
        }
        for (const [p, q] of [[l, Math.min(r, middle - 0.505)], [Math.max(l, middle + 0.505), r]]) {
          if (q - p < 0.02) continue;
          mass.loft(strip(p, q, 0.197, 0.633), strip(p + 0.006, q - 0.006, 0.202, 0.62),
            0, panHeight, tone.roofs[3], { cap: true });
        }
      }
      if (raised) {
        // Fade the shadow back from the dropped ends on the court walks.
        const shade = (cut, d, e) => {
          const inset = parishReturn ? cut : 0;
          return strip(start + inset, end - inset, d, e);
        };
        shadows.patch(0, STREET, 0, 0, [[shade(0.53, 0.16, 0.2), 0.48],
          [shade(0.31, 0.1, 0.28), 0.16], [shade(0, 0, 0.42), 0]], 0.016);
      }
    }
    return { site, stripe, gutter, plant, street, loading };
  }

  // BoushStreet and GranbyStreet already stripe these courts. Their
  // paint excludes the whole row from the automatic bay search. Work
  // between the existing dividers, leaving the lanes and cars alone.
  function boushRow() {
    // Face north along the west curb, starting short of the crossing.
    // The lot boundary sits inside the verge, behind the gutter pan.
    const { point } = edgeFrame([-342.84, 156.81], [-341.85, 208]);
    const pitch = 2.74, end = 1.86 + 17 * pitch;
    const row = shoulder(400685151, (t, d) => point(end - t, .75 + d));
    for (const [a, b] of [[0, 8], [9, 15], [16, 17]]) {
      row.gutter(a * pitch, b * pitch, false);
      row.stripe(a * pitch, .69, b * pitch, .69);
      for (let i = a; i < b; i++) {
        const t = (i + .5) * pitch;
        // Shorten the final patch where the aisle bends into Bute.
        const depth = i === 16 ? 3.74 : 3.92;
        paving.bay(row.site(t, .64 + depth / 2), undefined, pitch, depth);
        // Put both feet of the stop beyond the dished drain pan.
        stops.push(row.site(t, 2.83));
      }
    }
    // Stagger the light against the one at the opposite end of the
    // east rank. Its foot and both heads stay inside the island bay.
    row.plant(row.site(8.5 * pitch, 2.5));
    row.plant(row.site(15.5 * pitch, 2.5), true);
  }

  function wilsonCourt() {
    const lot = 1195342935;
    const { pts } = avenues.lotSegments.roads.find(s => s.road.id === 20606552).road;
    const { point } = edgeFrame(pts[0], pts[2]);
    // Leave the flared entrance open between the lawn and the first
    // island. The existing street curb doubles as the back of the row.
    const front = shoulder(lot, (t, d) => point(51.2 + t, -7.46 - d));
    front.plant(front.site(1.4, 2.54));
    front.gutter(2.8, 28, false);
    front.stripe(2.8, .69, 28, .69);
    for (let i = 1; i < 10; i++) {
      const t = 2.8 * (i + .5);
      const bay = front.site(t, 2.86);
      paving.bay(bay, undefined, 2.8, 4.44);
      stops.push(bay);
    }

    // The opposite wall rakes away from the avenue. Skew the worn
    // paving to the painted ends, but set the drains square to the
    // wall. No kerb or wheel stop across the workshop doors.
    const rear = (t, d) => point(79.2 - t, -27.9 - (39.2 - t) * .087 + d);
    const apron = shoulder(lot, rear);
    for (let i = 0; i < 14; i++) {
      paving.bay(apron.site(2.8 * (i + .5), 2.55), undefined, 2.8, 5.1);
    }
    const wall = edgeFrame(rear(0, 0), rear(39.2, 0));
    const pan = shoulder(lot, (t, d) => wall.point(t, .197 - d));
    pan.gutter(0, wall.length / 2, false);
    pan.gutter(wall.length / 2, wall.length, false);
  }

  // Magazine Lane cuts through the lot at an angle to the other
  // aisle. The east strip is too shallow for a perpendicular rank.
  // Keep the gutter parallel to the lane and rake the paint towards
  // Wilson, stopping short of both footways and the through lane.
  function magazineRow() {
    const lot = 1195335850;
    const { pts } = avenues.lotSegments.roads.find(s => s.road.id === 862462010).road;
    const { point } = edgeFrame(pts[1], pts[2]);
    const pitch = 3.56, depth = 4.2, skew = 3.1;
    const back = (t, d) => point(32 - t, d - 9.04);
    const curb = shoulder(lot, back);
    curb.gutter(-skew, 8 * pitch);
    const at = (t, d) => back(t - d * skew / depth, .64 + d);
    const row = shoulder(lot, at);
    row.stripe(0, .05, 8 * pitch, .05);
    row.stripe(0, 0, 0, depth);
    for (let i = 0; i < 8; i++) {
      const start = i * pitch;
      const centre = start + pitch / 2;
      row.stripe(start + pitch, 0, start + pitch, depth);
      paving.bay(row.site(centre, depth / 2), undefined, pitch, depth);
      // Turn the stop normal to the wheel tracks. Leave a metre
      // from the pan to its centre so both feet clear the gutter.
      const axis = edgeFrame(at(centre, 0), at(centre, depth));
      const stop = shoulder(lot, (u, v) => axis.point(v, u));
      stops.push(stop.site(0, 1.94 + 1));
    }
    // Hatch the triangular return at the end of the last bay.
    curb.stripe(8 * pitch, .64, 8 * pitch, .64 + depth);
    for (let i = 1; i <= 4; i++) {
      const d = depth * i / 5;
      curb.stripe(8 * pitch - d * skew / depth, .64 + d, 8 * pitch, .64 + d);
    }
  }
  boushRow();
  wilsonCourt();
  magazineRow();

  // GranbyStreet and MonticelloMedian lay the stripes on these
  // three courts. Match their cuts at constant easting, including
  // the shallow change of bearing in the southern drive.
  function granbyCourts() {
    const axis = id => {
      const { pts } = avenues.lotSegments.roads.find(s => s.road.id === id).road;
      const [a, b, c] = id === 408722016 ? pts.slice(-2).reverse() : pts;
      return x => {
        const [[u, v], [p, q]] = c && x > b[0] ? [b, c] : [a, b];
        return v + (x - u) * (q - v) / (p - u);
      };
    };

    // The narrow loft courts have a full service lane. Run the
    // wear along the curb and stop the paint at the concrete pan.
    // Reverse both axes on the facing row to keep the top faces up.
    for (const [lot, drive, last, left, right] of [
      [408722008, 408722006, -131.42, 5.92, 5.65],
      [408722017, 408722016, -130.42, 6.02, 6.02],
    ]) {
      const z = axis(drive);
      const first = -155.34, pitch = (last - first) / 4;
      for (const sign of [-1, 1]) {
        const depth = sign < 0 ? left : right;
        const at = (t, d) => {
          const x = (sign < 0 ? first : last) - sign * t;
          return [x, z(x) + sign * (depth + 0.197 - d)];
        };
        const row = shoulder(lot, at);
        row.gutter(0, 4 * pitch, false);
        const width = depth + 0.197 - 3.21 - 0.64;
        for (let i = 0; i < 4; i++) {
          const t = (i + 0.5) * pitch;
          paving.bay(row.site(t, 0.64 + width / 2, true), undefined, width, pitch);
          // Short returns at the back keep the inlet visible.
          row.stripe(i * pitch, 0.7, i * pitch + 0.56, 0.7);
          row.stripe((i + 1) * pitch - 0.56, 0.7, (i + 1) * pitch, 0.7);
        }
        // Carry the pan through the eight chords of the west curb
        // return. Stop it at the edge of the sidewalk crossing.
        const toe = (t, d) => {
          const x = -158.42 + 2.62 * t * t + d * Math.cos(t * Math.PI / 2);
          return [x, z(x) + sign * (depth - (depth - 3.06) * (1 - t) ** 2 - d * Math.sin(t * Math.PI / 2))];
        };
        const joint = i => d => i <= 8 ? toe(i / 8, d) : [first, z(first) + sign * (depth - d)];
        for (let i = 0; i <= 8; i++) {
          const a = joint(i), b = joint(i + 1);
          const strip = (l, r) => {
            const ring = [a(l), b(l), b(r), a(r)];
            return sign < 0 ? ring : ring.reverse();
          };
          mass.loft(strip(0, 0.436), strip(0.01, 0.423), 0, 0.01, tone.roofs[3], { cap: true });
          shadows.patch(0, STREET, 0, 0, [[strip(0.01, 0.025), 0.46],
            [strip(0, 0.1), 0.18], [strip(-0.02, 0.25), 0]], 0.016);
        }
      }
    }

    // Set the precast stops forward of the drain pans. Turn the
    // aisle ends of the dividers back inside the short head-in bays.
    const south = axis(408722019);
    granbyIslands(south, mass, shrubs, shadows);
    for (const [lot, start, pitch, count, lip] of [
      [408722017, -120.8, 2.81, 7, 4.31],
      [408722021, -156.18, 2.8, 9, 4.55],
    ]) {
      const row = shoulder(lot, (t, d) => {
        const x = start + t;
        return [x, (lot === 408722017 ? 196.12 : south(x) - 7.72) + d];
      });
      // Put the grates between stripes, clear of the stop feet.
      row.gutter(0, count * pitch, false);
      row.stripe(0, 0.69, count * pitch, 0.69);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) * pitch;
        paving.bay(row.site(t, (lip + 0.64) / 2), undefined, pitch, lip - 0.64);
        stops.push(row.site(t, 2.94));
        for (const side of [-1, 1]) {
          row.stripe(t + side * pitch / 2, lip - 0.05, t + side * (pitch / 2 - 0.38), lip - 0.05);
        }
      }
    }
    // Follow the quarter-round by the station exit. All diagonals
    // start below the crown, so they meet the straight sides.
    const corner = shoulder(408722017, (t, d) => [-101.13 + t, 198.87 + d]);
    const limit = 2.42, end = 1.51;
    const arc = Array.from({ length: 13 }, (_, i) => {
      const a = i * Math.PI / 24;
      return [-101.13 + limit * Math.sin(a), 198.87 - limit * Math.cos(a)];
    });
    avenues.stalls.ribbon(arc, 0.1, false);
    for (let d = -1.94; d < end; d += 0.72) {
      const reach = Math.min(limit, end - d);
      corner.stripe(0, d, reach, d + reach);
    }
    corner.stripe(0, end, limit, end);
    corner.stripe(limit, 0, limit, end);
  }
  granbyCourts();

  // The York drive flares into two parallel spaces. BoushStreet lays
  // the curbs and dividers on this tapered court over the lot asphalt.
  function yorkCourt() {
    const lot = 400685099;
    const [ne, se, sw, nw] = areas.find(a => a.id === lot).ring;
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const court = (u, v) => mix(mix(nw, sw, v), mix(ne, se, v), u);
    for (const [u, side] of [[0.025, -1], [0.961, 1]]) {
      const { point, length } = edgeFrame(court(u, 0.32), court(u, 0.61));
      // The existing curb projects 160 mm into the court. Seat the
      // flush pan at its foot, stopping short of the flared entrance.
      const row = shoulder(lot, (t, d) => point(side * t, side * (0.037 - d)));
      const start = -3.32, end = length - 0.1;
      // Keep the low paving visible over the drive at grazing angles.
      row.gutter(side < 0 ? -end : start, side < 0 ? -start : end, false, 0.022);

      // Leave the sight triangles beside the arrows clear. Turn the
      // white lines back into the bay at both existing dividers.
      const stripe = (t, d, a, b) => avenues.white.ribbon([
        point(t, -side * d), point(a, -side * b),
      ], 0.095, false);
      const lip = side < 0 ? 2.54 : 2.06;
      stripe(start, 0.66, start, lip);
      stripe(start, lip, side < 0 ? 0.56 : 0, lip);
      stripe(start, 0.66, 0.56, 0.66);
      for (let i = 0; i < 4; i++) {
        const t = start + 0.14 + i * 0.77;
        stripe(t, 0.66, t + 0.8, lip);
      }
      stripe(length - 0.56, 0.66, length, 0.66);
      if (side < 0) {
        stripe(length - 0.56, lip, length, lip);
        const { x, z, yaw, seed } = row.site(-length / 2, 1.45, true);
        avenues.bays.push({ x, z, yaw, seed });
      }

      // Past the drive end, nest a rain garden against each curb.
      // Lift the soil just above the street layer inside the coping.
      const bed = row.site(side * (length + 2.52), 1.45, true);
      row.plant(bed);
      const soil = plantedIsland.rim.map(([x, z]) => bed.at(x * 0.9, z * 0.94));
      mass.loft(soil, soil, 0, 0.024, tone.bronze, { cap: true });

      // Scribe the outer flags of the landing around the actual
      // coping. Stop at each inlet so its channel stays exposed.
      const arc = plantedIsland.rim.filter(([x, z]) => x < 0 && side * z > 0)
        .map(([x, z]) => bed.at(x, z));
      if (side > 0) arc.reverse();
      const joint = side < 0 ? 0.312 : 0.674;
      const flag = [court(side < 0 ? 0.236 : 0.75, 0.79), ...arc,
        court(side < 0 ? 0.168 : 0.818, 0.87), court(joint, 0.87), court(joint, 0.79)];
      mass.block(side < 0 ? flag.reverse() : flag,
        { top: 0.026, tone: tone.cornice, roof: tone.cornice, edges: false });
    }

    // Continue the rear walk between the noses. Ease the jointed
    // slabs down to the asphalt along the edge of the turning area.
    for (let i = 0; i < 3; i++) {
      const left = 0.313 + i * 0.12, right = left + 0.12;
      const slab = gap => [court(left + gap, 0.79 + gap * 8), court(right - gap, 0.79 + gap * 8),
        court(right - gap, 0.87 - gap), court(left + gap, 0.87 - gap)];
      mass.loft(slab(0), slab(0.0007), 0, 0.026, tone.cornice, { cap: true });
    }
  }
  yorkCourt();

  // Match the twelve spaces in BankStreet.rearLane. The drive
  // overlaps their open ends, so keep the full aisle free of cars.
  function festivalCourt() {
    const [nw, ne] = areas.find(a => a.id === festivalLot).ring;
    const { point, length } = edgeFrame(nw, ne);
    const count = 12, pitch = 2.78, margin = (length - count * pitch) / 2;
    const at = (t, d) => point(margin + t, -d);
    // The mapped edge is the toe of the sidewalk curb. Bring the
    // pans up to it, centring an inlet in every third space.
    const row = shoulder(festivalLot, (t, d) => at(t, d - 0.19));
    for (let j = 0; j < count; j += 3) row.gutter(j * pitch, (j + 3) * pitch, false, 0.014);
    row.stripe(0, 0.72, count * pitch, 0.72);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) * pitch;
      stops.push(row.site(t, 3.09));
      // Street asphalt covers the usual bay texture. Feather the
      // wheel tracks out before the lane, on the contact shade layer.
      const drift = 0.14 * Math.sin(j * 2.67);
      for (const side of [-1, 1]) {
        const u = t + side * 0.77;
        const track = (w, start, end) => [at(u - w, start), at(u + w, start),
          at(u + drift + w, end), at(u + drift - w, end)];
        shadows.patch(0, STREET, 0, 0, [[track(0.065, 1.32, 2.12), 0.085 + 0.035 * Math.cos(j)],
          [track(0.33, 0.97, 3.38), 0]]);
      }
    }

    // The shoulders are too short for a full island. Wrap a low
    // bed around each end of the rank, against the sidewalk curb.
    for (const end of [0, count * pitch]) {
      const x = end + (end ? 1 : -1) * margin / 2;
      const radius = margin / 2 - 0.33, tangent = 1.93;
      const arc = Array.from({ length: 13 }, (_, j) => {
        const a = j * Math.PI / 12;
        return d => at(x + (radius - d) * Math.cos(a), tangent + (radius - d) * Math.sin(a));
      });
      const stations = back => [d => at(x + radius - d, back), ...arc, d => at(x - radius + d, back)];
      sidewalkCurb(mass, stations(0.018), 0.18, false, false);
      const rim = (d, back = 0.018) => stations(back).map(p => p(d));
      mass.block(rim(0.165), { top: 0.037, tone: tone.bronze, roof: tone.bronze, edges: false });
      shadows.patch(0, STREET, 0, 0, [[rim(0.16, 0.21), 0.46], [rim(0, 0.075), 0.34], [rim(-0.19), 0]]);
      // Trace the open nose with a narrow painted return, short
      // of the service lane and the arrows on the west approach.
      const inner = rim(-0.09, 0.52), outer = rim(-0.185, 0.52);
      for (let i = 1; i < inner.length; i++) {
        avenues.white.shape([outer[i - 1], outer[i], inner[i], inner[i - 1]]);
      }
      for (const [u, d] of [[-0.39, 0.7], [0.39, 0.82], [-0.38, 1.56], [0.39, 1.67], [0, 2.29]]) {
        const [a, b] = at(x + u, d);
        const h = 0.29 + 0.085 * Math.sin(a * 4.7);
        shrubs.add(new IcosahedronGeometry(1, 1).scale(0.52, h, 0.51), a, STREET + 0.037 + h * 0.78, b, a);
        shadows.disc(a, STREET + 0.037, b, 0.32, 0.35, 0.55);
      }
    }
  }
  festivalCourt();

  // The narrow lot behind the centre follows the long brick wall.
  // Keep the four islands in their original bays and leave the gap
  // opposite the cross drive open all the way to the building walk.
  function murrayCourt() {
    const pitch = 2.8, door = 60.4, half = 3.2;
    const first = 1.75, turn = first + 16 * pitch;
    const pair = door - half - 2 * pitch, single = door + half;
    const row = edge(murrayLot, 0, 0, 0);
    // Only the pan lies in this lot. Place its back edge 4 cm
    // inside the boundary shared with the existing sidewalk.
    const pan = edge(murrayLot, 0, 0, 0.04 - 0.197);
    const head = 0.54, toe = 4.97;
    // Stop the pans at the island noses. Roll the wheel stops
    // forward of the grates, clear of the stripe across each head.
    const runs = [[first + pitch, 7], [first + 9 * pitch, 6], [pair, 2, 1], [single, 1, 0]];
    for (const [start, count, access] of runs) {
      const end = start + count * pitch;
      const split = start + Math.min(count, 3) * pitch;
      pan.gutter(start, split, false);
      if (count > 3) pan.gutter(split, end, false);
      row.stripe(start, head + 0.05, end, head + 0.05);
      for (let i = 0; i <= count; i++) {
        const t = start + i * pitch;
        row.stripe(t, head, t, toe);
        row.stripe(t - (i ? 0.38 : 0), toe - 0.05, t + (i < count ? 0.38 : 0), toe - 0.05);
        if (i === count) continue;
        const bay = row.site(t + pitch / 2, (head + toe) / 2);
        paving.bay(bay, i === access ? accessible : undefined, pitch, toe - head);
        stops.push(bay);
      }
    }
    // Keep the original planting seeds local to each rank.
    const south = edge(murrayLot, 0, first, 0.23);
    for (const i of [0, 8, 15]) south.plant(south.site((i + 0.5) * pitch, 2.37));
    const north = edge(murrayLot, 0, single, 0.23);
    north.plant(north.site(1.5 * pitch, 2.37));

    // Continue the drainage across the turning head, but end the
    // paint at the island's shoulder, well short of the lane.
    pan.gutter(turn, pair, false);
    row.stripe(turn, head + 0.05, pair, head + 0.05);
    row.stripe(turn, head, turn, toe);
    row.stripe(turn, toe - 0.05, turn + 1.21, toe - 0.05);
    row.stripe(turn + 1.21, toe - 0.05, turn, 3.21);
    row.stripe(turn + 0.63, toe - 0.05, turn, 4.04);

    // The paired access bays face the same canopy. Keep both transfer
    // strips flush and turn their hatching towards the central flags.
    const approach = edge(murrayLot, 0, door, 0);
    const { at } = approach.site(0, 0);
    for (const sign of [-1, 1]) {
      const inside = sign * 1.56, outside = sign * half;
      approach.stripe(inside, 0.23, inside, toe);
      approach.stripe(outside, 0.23, outside, head);
      approach.stripe(inside, 0.28, outside, 0.28);
      for (let i = 0; i < 5; i++) {
        const d = 0.34 + i * 0.88;
        approach.stripe(inside, d, outside, d + 1.06);
      }
    }
    // Use the sidewalk layer for the brick-edged flags so the
    // building batch's depth bias cannot hide them across the lane.
    avenues.landings.push({ width: 3, length: 5.38, at: (t, d) => at(d, 0.03 + t) });
  }
  murrayCourt();

  // Short planting islands replace full-height trees next to the
  // walls and at the turning ends.
  function rank(run, count, islands, depth = 4.74) {
    const { site, stripe, plant, street } = run;
    for (let i = 0; i < count; i++) {
      const l = 2.8 * i, r = l + 2.8;
      const bay = site(l + 1.4, depth / 2);
      if (islands.includes(i)) {
        plant(bay);
        continue;
      }
      if (!i || islands.includes(i - 1)) stripe(l, 0, l, depth);
      stripe(r, 0, r, depth);
      stripe(l, 0.05, r, 0.05);
      if (!street) paving.bay(bay, undefined, 2.8, depth);
      stops.push(bay);
    }
  }
  rank(edge(408624622, 1, 0.55, 0.2), 7, [0, 6]);
  rank(edge(407837883, 3, 3.3, 0.56), 3, []);

  // In the narrow strips, turn the wheel tracks along the drive.
  // Short returns mark the manoeuvring side, with no stop across it.
  function parallel(run, count, bedFirst, width = run.loading ? 2.22 : 2.49, parked = -1) {
    const { site, stripe, gutter, plant, street, loading } = run;
    const lip = 0.64 + width;
    const start = bedFirst ? 4.9 : 0, end = start + count * 6.2;
    plant(site(bedFirst ? 2.42 : end + 2.48, loading ? 1.46 : 1.55, true));
    gutter(start, end);
    stripe(start, 0.69, end, 0.69);
    for (let i = 0; i <= count; i++) {
      const t = start + i * 6.2;
      stripe(t, 0.64, t, lip);
      stripe(t - (i ? 0.54 : 0), lip - 0.05, t + (i < count ? 0.54 : 0), lip - 0.05);
      if (i === count || street) continue;
      const bay = site(t + 3.1, lip - width / 2, true);
      paving.bay(bay, undefined, width, 6.2);
      if (i === parked) {
        const { x, z, yaw } = bay;
        const seed = Math.imul(Math.round(x * 89 + z * 317), 2654435761) >>> 0;
        avenues.bays.push({ x, z, yaw, seed });
      }
    }
  }

  // The two courts east of the parish have separate blind aisles.
  // Keep the gap between their mapped outlines open to the rear doors.
  function parishReturns() {
    // The shallow shoulder faces the existing five head-in spaces.
    // Turn the new pair along the aisle, behind a low entrance bed.
    parallel(edge(parishWest, 3, 0.56, 0.41), 2, true);

    // The opposite edge flares away from the parked row. Follow the
    // row with the pans and take up the taper in the concrete flags.
    const ring = areas.find(a => a.id === parishWest).ring;
    const { point, length } = edgeFrame(ring[5], ring[0]);
    const start = 2.37, end = start + 14;
    const width = t => 1.64 + (t - start) * 0.025;
    const walk = shoulder(parishWest, (t, d) => point(t, -width(t) - d));
    walk.gutter(start, start + 5.6);
    walk.gutter(start + 5.6, end);
    const joints = [0.05, 1.21, start];
    for (let i = 1; i <= 10; i++) joints.push(start + i * 1.4);
    joints.push(end + 1.28, end + 2.56, end + 3.84, length - 0.06);
    for (let i = 1; i < joints.length; i++) {
      const flag = inset => {
        const a = joints[i - 1] + inset, b = joints[i] - inset;
        return [point(a, -0.024 - inset), point(b, -0.024 - inset),
          point(b, inset - width(Math.min(b, end))), point(a, inset - width(Math.min(a, end)))];
      };
      mass.loft(flag(0), flag(0.009), 0, 0.014, i % 3 ? tone.cornice : tone.roofs[2], { cap: true });
    }

    // Reserve a flush route around the southernmost stop. End the
    // hatching before the turning head and the walk along the building.
    const back = edge(parishWest, 5, 0, 0);
    back.stripe(0.27, 2.46, 0.27, 7.03);
    back.stripe(0.27, 2.46, start, 2.46);
    back.stripe(0.27, 7.03, start, 7.03);
    for (let j = 0; j < 5; j++) back.stripe(0.27, 2.55 + j * 0.86, start, 3.38 + j * 0.86);
    back.plant(back.site(19.02, 4.61));

    // The other aisle stops between two planted noses. The short
    // right-hand pan must end before the pair facing the cross drive.
    const left = edge(parishEast, 0, 0, 0.56);
    left.gutter(2.7, 11.1);
    left.gutter(11.1, 16.7);
    left.plant(left.site(19.14, 2.96));
    const right = edge(parishEast, 2, 0, 0.68);
    right.gutter(5.42, 11.02);
    right.plant(right.site(2.65, 2.78));
  }
  parishReturns();

  parallel(edge(407836632, 2, 0.4, 0.38), 2, true);
  parallel(edge(407836632, 0, 4.55, 0.12), 2, false);
  parallel(edge(407602265, 2, 1.15, 0.54), 3, false);
  parallel(edge(407837883, 1, 0.4, 0), 1, true);
  // The long leg of the L-shaped lot narrows by the loading door.
  // Stop the island and the last stripe before the roller shutter.
  parallel(edge(407836630, 4, 7.1, -0.12), 1, true);

  // The west shoulder narrows beyond the last head-in bay. Turn the
  // spaces along the boundary, then around onto the Brambleton side.
  // Stop short of the bend so the full drive stays open at the corner.
  function westShoulder() {
    const lot = brambletonLot;
    const setback = 0.45, width = 2.56;
    const middle = 84.5, half = 2.2, run = 4.9 + 3 * 6.2;
    parallel(edge(lot, 7, middle - half - run, setback), 3, true, width, 0);
    parallel(edge(lot, 7, middle + half, setback), 3, false, width, 1);
    parallel(edge(lot, 9, 2.45, setback), 3, false, width, 2);

    // Face the planted nose across the aisle. Fan the landing out
    // between the stripes, then carry it to the mapped lane edge.
    const landing = edge(lot, 7, middle, setback);
    const { at } = landing.site(0, 0);
    const lip = width + 0.64;
    const reach = d => 1.08 + 0.27 * Math.max(0, Math.min(d, lip) - 2);
    const cut = (d, inset) => [at(-reach(d) + inset, d), at(reach(d) - inset, d)];
    for (const [a, b] of [[-setback, 0.76], [0.76, 2], [2, lip], [lip, 3.96]]) {
      const slab = inset => [...cut(a + inset, inset), ...cut(b - inset, inset).reverse()];
      mass.loft(slab(0), slab(0.012), 0, 0.012, tone.cornice, { cap: true });
    }
    // A soldier course picks up the brick edging of the public walk.
    const pitch = reach(lip) / 12;
    for (let i = -12; i < 12; i++) {
      const brick = inset => rect(at, pitch / 2 - inset, 0.13 - inset, (i + 0.5) * pitch, 4.09);
      mass.loft(brick(0), brick(0.005), 0, 0.012, tone.brick[(i + 12) % 3], { cap: true });
    }
    for (const side of [-1, 1]) {
      const stripe = (u, v, t, d) => landing.stripe(side * u, v, side * t, d);
      stripe(half, 0.04, half, 0.64);
      stripe(1.18, 0.09, half, 0.09);
      stripe(1.18, 0.09, 1.18, 2);
      stripe(1.18, 2, reach(lip) + 0.1, lip);
      for (let i = 0; i < 4; i++) {
        const d = 0.2 + 0.69 * i;
        stripe(reach(d) + 0.1, d, half, d + 0.76);
      }
    }
  }
  westShoulder();

  // The two drives behind the church meet at the north court. Back
  // the short return onto the existing row across a planted median.
  const parish = 407837886;
  const { pts, width } = avenues.lotSegments.roads.find(s => s.road.id === 407837885).road;
  const { point } = edgeFrame(pts[1], pts[2]);
  const north = shoulder(parish, (t, d) => point(9.325 + t, -width / 2 - 6.55 - d));
  rank(north, 6, []);
  parishMedian(north, mass, shrubs, shadows, drains);
  // Turn the divider ends back inside the six bays. Leave the full
  // width of the turning lane clear beyond the end of the paint.
  for (let i = 0; i <= 6; i++) {
    const t = i * 2.8;
    north.stripe(t - (i ? 0.38 : 0), 4.69, t + (i < 6 ? 0.38 : 0), 4.69);
  }

  // Split both sides of the Freemason approach at the paved landing
  // in BankStreet.parishCourt. The west shoulder fits short head-in
  // stalls. Turn the narrower ranks along the loop to keep both lanes.
  rank(edge(parish, 7, 7.2, 0.31), 5, [0], 4.56);
  rank(edge(parish, 7, 24.6, 0.46), 6, [5], 4.56);
  parallel(edge(parish, 5, 33.5, 14.86), 3, true);
  parallel(edge(parish, 5, 60.86, 14.86), 1, false);
  // Start beyond the lawn on the east side and stop before the turn.
  parallel(edge(parish, 5, 28.6, 0.09), 2, true, 2.26);
  parallel(edge(parish, 5, 47.1, 0.09), 3, false, 2.26);
  return drains;
}

export function surfaceLots(plan, avenues, { mass, turf, shrubs, shadows, colliders, kerbs, roadway }) {
  const { rows, entrances } = lotPlan(plan, avenues, [kerbs, roadway, turf, avenues.crossingBed]);
  const { stalls, trees, bays } = avenues;
  for (const gate of entrances) entrance(gate, avenues, mass, shadows);

  // Reserve end caps near the entrances and break up the longer
  // ranks. Stagger trees and twin heads between neighbouring rows.
  const beds = [], lamps = [], ranks = [];
  const near = (a, b, d) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < d * d;
  for (const row of rows) {
    let rank;
    for (let i = 0; i < row.length; i++) {
      const bay = row[i];
      const { x, z, yaw, at, side, seed } = bay;
      const end = i === 0 || i === row.length - 1;
      const gateway = end && entrances.some(e => near(bay, e, 10));
      if (row.length >= 4 && (gateway || (end && row.length >= 7) || i % 12 === 11)
          && !beds.some(b => near(bay, b, gateway ? 8 : 16))) {
        const lamp = !lamps.some(b => near(bay, b, 33));
        island(bay, lamp, turf, shrubs, mass, shadows, colliders, trees);
        rank = null;
        beds.push(bay);
        if (lamp) lamps.push(bay);
        continue;
      }

      // A stripe between two bays is shared. Return it across the
      // head of the stall, leaving the opening clear to the aisle.
      for (const t of [-1.4, 1.4]) {
        if (t < 0 && rank) continue;
        stalls.ribbon([at(t, -2.37), at(t, 2.37)], 0.105, false);
      }
      stalls.ribbon([at(-1.4, side * 2.32), at(1.4, side * 2.32)], 0.105, false);
      if (!rank) {
        rank = [];
        if (bay.lot !== marketCourt) ranks.push(rank);
      }
      const radius = Math.hypot(x, z);
      const parked = seed % 100 < (radius < 350 ? 45 : radius < 465 ? 25 : 13);
      rank.push({ ...bay, parked });
      if (bay.lot === marketCourt) wheelStop(bay, mass, shadows);
      if (parked) {
        bays.push({ x, z, yaw: yaw + (seed & 256 ? Math.PI : 0), seed });
      }
    }
  }

  const paint = accessPairs(ranks, avenues.lotSegments.paths);
  const paving = new LotPaving(), stops = [];
  for (const rank of ranks) {
    for (const bay of rank) {
      if (paving.bay(bay, paint.get(bay))) stops.push(bay);
    }
  }
  const drains = compactLots(plan.areas, avenues,
    { paving, stops, beds, lamps, mass, turf, shrubs, shadows, colliders });
  const detailed = sites => sites.filter(e => e.lot !== marketCourt);
  return { paving, fittings: lotFittings(stops, detailed(entrances), detailed(beds), detailed(lamps), shadows, drains) };
}
