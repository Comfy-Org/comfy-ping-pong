import { IcosahedronGeometry } from 'three';
import { FRONTAGE as t, flagColors, leafTints } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { banks } from './WalkRuns.js';
import { shopEntry } from '../landmarks/SouthFronts.js';
import { face } from '../landmarks/StreetFront.js';
import { bar } from '../landmarks/NorthTrim.js';
import { edgeFrame } from '../landmarks/Frontage.js';

// On the wider side of the Llewellyn median, set low flowering grasses
// between the hedge and a brick mowing strip. Leave the ends in turf
// where the crossing and the turn lane pinch the island.
function medianBed(mass, a, b) {
  const { point, length, rect } = face(mass, a, b);
  mass.block(rect(0, length, 0.48, -1.14), { top: 0.034, tone: t.bronze, roof: t.bronze, edges: false });
  const count = Math.ceil(length / 0.32), pitch = length / count;
  for (let i = 0; i < count; i++) {
    const block = rect(i * pitch, (i + 1) * pitch - 0.012, -1.12, -1.27);
    mass.block(block, { top: 0.063, tone: t.bronze, roof: t.masonry[i % 3], edges: false });
  }
  for (let i = 0; i < 30; i++) {
    const x = length * (i + 0.5) / 30, d = -0.76 + 0.105 * Math.sin(2 * i);
    const h = 0.32 + 0.085 * Math.cos(i * 1.2);
    // Two-point sections give each tapered blade a front and a back.
    for (let j = 0; j < 9; j++) {
      const angle = i + j * 2.4, u = Math.cos(angle), v = Math.sin(angle);
      const cut = (r, w) => [-w, w].map(s => point(x + r * u - s * v, d + r * v + s * u));
      const rise = h * (1 - j * 0.045);
      mass.loft(cut(0.03, 0.038), cut(0.14, 0.044), 0.03, rise, leafTints[j % 3]);
      const tip = rise + 0.16 - j * 0.031;
      if (tip > rise) mass.loft(cut(0.14, 0.044), cut(0.32, 0.002), rise, tip, leafTints[3]);
      else mass.loft(cut(0.32, 0.002), cut(0.14, 0.044), tip, rise, leafTints[3]);
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.094, y = h + 0.14 + s * 0.05;
      const cut = (a, r) => [point(a - r, d + r), point(a + r, d + r), point(a, d - r)];
      mass.loft(cut(x, 0.012), cut(u, 0.009), 0.033, y, leafTints[0]);
      const tone = flagColors[i % 5 < 3 ? 2 : 4];
      mass.loft(cut(u, 0.036), cut(u + 0.043 * s, 0.007), y - 0.01, y + 0.15, tone, { cap: true });
    }
  }
}

// Double loop on the short white brick wing in the Duke Grace
// exterior. Both arches share the middle upright. Keep the feet in
// the shallow pocket behind the flower bed, off the approach.
function cycleLoops(mass, f) {
  const x = f.length - 0.91, d = 0.72, r = 0.3;
  for (const u of [x - 2 * r, x, x + 2 * r]) {
    f.band(u - 0.068, u + 0.068, 0, 0.038, d + 0.068, t.slate, d - 0.068);
    f.band(u - 0.023, u + 0.023, 0.038, 0.57, d + 0.023, t.tires, d - 0.023);
  }
  for (const mid of [x - r, x + r]) {
    const bend = i => [mid + r * Math.cos(i * Math.PI / 9), 0.567 + r * Math.sin(i * Math.PI / 9)];
    for (let i = 0; i < 9; i++) bar(mass, f, ...bend(i), ...bend(i + 1), 0.046, d + 0.023, t.tires);
  }
}

// The long white brick bed at Duke Grace has a flush coping and a
// low bank of red flowers in front of the clipped evergreen planting.
function dukeBed(mass, court, hedge) {
  const { band, rect } = court;
  const bed = rect(-1.56, 3.72, 10.61, 8.91);
  mass.block(bed, { top: 0.38, tone: t.cornice, edges: false });
  bed.forEach((p, i) => {
    const wall = face(mass, p, bed[(i + 1) % bed.length]);
    const count = Math.round(wall.length / 0.22), pitch = wall.length / count;
    for (let row = 0; row < 5; row++) {
      const y = row * 0.076;
      for (let j = 0; j < count + row % 2; j++) {
        const x = (j - (row % 2) / 2) * pitch;
        wall.panel(Math.max(0, x + 0.004), Math.min(wall.length, x + pitch - 0.004),
          y + 0.004, y + 0.073, t.lintel, 0.006);
      }
    }
  });
  band(-1.58, 3.74, 0.38, 0.436, 10.63, t.lintel, 8.89);
  band(-1.43, 3.59, 0.436, 0.448, 10.48, t.bronze, 9.04);
  hedge(court.point(-0.94, 9.56), court.point(3.1, 9.56), 0.31, 0.448);
  // Stagger two rows so the blooms read as a continuous border.
  for (let i = 0; i < 54; i++) {
    const x = -1.31 + i * 0.09, d = 10.09 + (i % 2) * 0.169 + 0.037 * Math.sin(i);
    const h = 0.604 + 0.059 * Math.sin(i * 7);
    const tuft = (u, r) => [court.point(u - r, d + r), court.point(u + r, d + r), court.point(u, d - r)];
    mass.loft(tuft(x, 0.071), tuft(x, 0.13), 0.447, h, leafTints[i % 3], { cap: true });
    const petal = i % 3 ? flagColors[3] : t.paint[3];
    mass.loft(tuft(x, 0.102), tuft(x + 0.021, 0.058), h, h + 0.079, petal, { cap: true });
  }
}

// The entrance axis misses the centre of the notch. Splay the final
// granite course to the inner edge of the angled Grace Street walk.
function dukeLanding({ point, length }, landings) {
  // Measured in the court frame along the inner edge of the walk
  // from the mapped bend to the driveway cut in SouthWalks.
  const x = length * 0.75, width = 2.53, reach = 12.44, skew = 0.02384;
  landings.push({ width, length: reach - 0.13, files: 3, at(t, d) {
    return point(x - d, 0.13 + t - skew * d * t / (reach - 0.13));
  } });
  // Carry the smooth apron under the cycle stand. End the outer
  // file before the sidewalk turns around the first white pier.
  landings.push({ width: 10.36, length: 1.56, files: 7,
    at: (t, d) => point(-4.72 - d, 7.1 + t) });
  // Turn through the gap between the beds and return to the side
  // door beside the cycle loops. All three runs are flush at grade.
  landings.push({ width: 1.86, length: x - width / 2 - 0.46, files: 2,
    at: (t, d) => point(0.46 + t, 7.6 + d) });
  landings.push({ width: 1.37, length: 1.83, files: 1,
    at: (t, d) => point(1.145 - d, 4.84 + t) });
}

// The boulevard angles away from the workshop. Square the first
// flags to the doors, then splay the last course to the sidewalk.
function shopCourt(shop, { mass, brick, grass, borders, landings, shopWalk }, planter, hedge) {
  const { point, x, end } = shopEntry(shop);
  const walk = edgeFrame(...shopWalk);
  const [a, b] = walk.point(0, -1.2), [c, e] = walk.point(walk.length, -1.2);
  const approach = (t, d) => point(x - d, t);
  const [p, q] = approach(0, 0), [u, v] = approach(1, 0);
  const span = (u - p) * (e - b) - (v - q) * (c - a);
  const reach = ((a - p) * (e - b) - (b - q) * (c - a)) / span;
  const skew = -((v - q) * (e - b) + (u - p) * (c - a)) / span;
  const pad = 2.86, length = reach - pad;
  landings.push({ at: approach, width: 3.86, length: pad, files: 3 });
  landings.push({ at: (t, d) => approach(pad + t + d * skew * t / length, d), length, width: 2.46 });

  // Wrap the display corner in brick. Keep a clear strip along the
  // glazing and set the low planters and cycle stand on its outer edge.
  const front = face(mass, shop.ring[5], shop.ring[6]);
  brick.shape([point(-0.76, -2.72), shop.ring[4], point(0), point(end), shop.ring[7],
    point(end + 3.1, -20.62), point(end + 3.1, 3.71), point(end + 2.12, 4.69),
    point(-0.76, 4.69)]);
  brick.shape([point(x - 1.62, 4.69), point(x + 1.62, 4.69),
    point(x + 1.62, reach - 1.62 * skew), point(x - 1.62, reach + 1.62 * skew)]);
  planter(front, 0.46, 4.31, 3.8);
  planter(front, 13.96, 16.9, 3.8);
  cycleLoops(mass, face(mass, point(4.77, 3.08), point(8.12, 3.08)));

  // Drop the end stones before the sidewalk. The clipped return on
  // the wider lawn leaves the corner by the service doors open.
  const left = [point(-0.76, 4.69), point(-4.47, 8.4), point(-4.47, 18.52)];
  const right = [point(end + 3.1, 3.71), point(end + 3.1, 9.76)];
  grass.shape([...left, point(x - 1.62, 12.96), point(x - 1.62, 4.69)]);
  grass.shape([...right, point(x + 1.62, 12.02), point(x + 1.62, 4.69), point(end + 2.12, 4.69)]);
  banks(mass, borders, left, 0, [-1]);
  banks(mass, borders, right, 0, [1]);
  hedge(point(-3.34, 9.04), point(-3.34, 13.76), 0.33);
  hedge(point(end + 1.98, 5.64), point(end + 1.98, 8.72), 0.33);

  // The opposite return has paired rolling doors. Score the concrete
  // between the projecting wings and drain the low edge into a grate.
  const yard = face(mass, shop.ring[2], shop.ring[3]);
  const centre = yard.length / 2, half = centre - 0.18;
  landings.push({ at: (t, d) => yard.point(centre - d, t), length: 5.45, width: half * 2, files: 8 });
  yard.band(0.18, yard.length - 0.18, 0, 0.017, 5.72, t.slate, 5.45);
  const n = Math.round(half * 2 / 0.13);
  for (let i = 0; i < n; i++) {
    const u = 0.18 + (i + 0.5) * half * 2 / n;
    yard.band(u - 0.026, u + 0.026, 0.017, 0.026, 5.68, t.silver, 5.49);
  }
}

// The two walks in front of the Grace grille run at different angles.
// Fill only the gaps between them. The last flags flare out to meet
// the dropped ends of the curb, leaving the full sidewalk continuous.
function graceDrive(plan, { mass, landings, borders, pave }, grace, bay) {
  const gate = 5.5 * bay, width = bay - 0.46;
  const road = plan.roads.find(r => r.id === 20609649);
  const [end, start] = plan.paths.find(p => p.id === 400665800).pts;
  const walk = edgeFrame(start, end), street = edgeFrame(road.pts[2], road.pts[3]);
  const axis = 4.28, half = 2.18 / 2;
  pave([grace.point(1.6, axis), grace.point(grace.length - 1.1, axis)], 2 * half);

  // Flush flags from the last tread of each Duke-end walk-up to
  // the inner edge of the continuous walk, between the brick beds.
  const toe = 1.49 + 4 * 0.284;
  for (const x of [12 * bay + 1.08, 14 * bay - 1.08]) {
    landings.push({ length: axis - half - toe, width: 1.62, at: (t, d) => grace.point(x - d, toe + t) });
  }

  // Stations measured along the mapped walk and road at the gate axis.
  const centre = 19.54, opening = 6;
  const court = depth => d => grace.point(gate - d, depth);
  const near = d => walk.point(30.14 - d, -1.2);
  const far = d => walk.point(30.14 - d, 1.2);
  const kerb = d => street.point(centre - d, -road.width / 2);

  function flags(from, to, flare = 1) {
    const [x, z] = from(0), [u, v] = to(0), length = Math.hypot(u - x, v - z);
    landings.push({ length, width, files: 3, at(t, d) {
      const [a, b] = from(d), [c, e] = to(d * flare);
      return [a + (c - a) * t / length, b + (e - b) * t / length];
    } });
  }
  flags(court(0.58), court(axis - half));
  flags(court(axis + half), near);
  flags(far, kerb, opening / width);
  banks(mass, borders, [street.point(4.64), street.point(centre - opening / 2)], road.width, [-1]);
  banks(mass, borders, [street.point(centre + opening / 2), road.pts[3], road.pts[4]], road.width, [-1]);

  // A narrow trench grate runs between the jambs, behind both walks.
  const l = gate - width / 2, r = gate + width / 2;
  grace.band(l, r, 0, 0.014, 0.58, t.tires, 0.23);
  const slots = Math.round(width / 0.108);
  for (let i = 0; i < slots; i++) {
    const u = l + (i + 0.5) * width / slots;
    grace.band(u - 0.023, u + 0.023, 0.014, 0.018, 0.55, t.roofs[1], 0.26);
  }
}

// Use the planting and shadow batches already shared by the street.
// Keep the low beds against walls or in the wide parts of the islands.
export function southCourts(plan, surfaces) {
  const { mass, shrubs, shadows, pave, brick, grass } = surfaces;
  const frame = (id, i) => {
    const r = plan.buildings.find(b => b.id === id).ring;
    return face(mass, r[i], r[(i + 1) % r.length]);
  };
  const hedge = (a, b, height, base = 0) => {
    const { length, point } = edgeFrame(a, b);
    const n = Math.ceil(length / 0.81);
    for (let i = 0; i <= n; i++) {
      const [x, z] = point(i * length / n, 0.068 * Math.sin(i * 2));
      const h = height * (1 + 0.21 * Math.sin(x + 3 * z));
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.53, h, 0.48), x, STREET + base + h * 0.64, z, x);
      shadows.disc(x, STREET, z, 0.32, 0.83, 0.68);
    }
  };
  const planter = (f, l, r, d) => {
    f.band(l, r, 0, 0.31, d + 0.69, t.precast, d - 0.69);
    f.band(l - 0.04, r + 0.04, 0.31, 0.404, d + 0.73, t.lintel, d - 0.73);
    f.band(l + 0.1, r - 0.1, 0.404, 0.43, d + 0.58, t.bronze, d - 0.58);
    hedge(f.point(l + 0.56, d), f.point(r - 0.56, d), 0.4, 0.43);
  };

  shopCourt(plan.buildings.find(b => b.id === 407401767), surfaces, planter, hedge);

  // Duke Grace has an offset door at the back of the notch. The court
  // narrows on the right. Leave the whole right side for the approach.
  cycleLoops(mass, frame(1180514588, 2));
  const duke = frame(1180514588, 4);
  brick.shape(duke.rect(0, duke.length, 13.54, 0));
  brick.shape(duke.rect(-1.86, 0, 10.92, 8.6));
  dukeLanding(duke, surfaces.landings);
  planter(duke, 0.68, 3.65, 2.26);
  planter(duke, 1.94, 3.65, 5.74);
  dukeBed(mass, duke, hedge);

  // The narrow foundation hedge follows the widening strip between
  // the white brick and the angled sidewalk. Leave gaps between clipped groups.
  const wing = frame(1180514588, 6);
  const a = wing.point(0), b = wing.point(wing.length);
  const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (const [start, count] of [[5.86, 5], [10.13, 4], [13.56, 2]]) {
    const l = start - 0.47, r = start + (count - 1) * 0.8 + 0.47;
    const bed = [wing.point(l, 0.4 + 0.03 * l), wing.point(r, 0.4 + 0.03 * r),
      wing.point(r, 0.27), wing.point(l, 0.27)];
    mass.block(bed, { top: 0.035, tone: t.bronze, edges: false });
    for (let i = 0; i < count; i++) {
      const u = start + i * 0.8, depth = 0.015 * u + 0.04;
      const [x, z] = wing.point(u, 0.29 + depth);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.47, 0.31, depth), x, STREET + 0.19, z, yaw);
      shadows.disc(x, STREET, z, 0.27, 0.48, depth);
    }
  }

  const grace = frame(1367399195, 7), bay = grace.length / 16, door = bay * 8.5;
  brick.shape(grace.rect(0, grace.length, 5.68, 0));
  pave([grace.point(door, 0.1), grace.point(door, 9.05)], 3.16);
  graceDrive(plan, surfaces, grace, bay);
  // Keep the two stair pairs and the metal gate clear. The low
  // planting returns against the wall between the projections.
  for (const [a, b] of [[5, 8.8], [19.12, 22.67], [28.41, 32], [45, 53], [65.61, 69]]) {
    planter(grace, a, b, 1.64);
  }
  const olney = frame(1367399195, 5);
  // Continuous path outside the art panels. Clip the planting at the
  // ends of each run so the return walks remain usable at both corners.
  const walk = 3.44, width = 2.21;
  pave([olney.point(0.4, walk), olney.point(olney.length - 1.4, walk)], width);
  for (const [a, b] of [[1, 13.6], [15.1, 32.55], [34.41, 47], [48.3, 61.63]]) {
    grass.shape(olney.rect(a, b, 1.95, 0.56));
    hedge(olney.point(a + 0.49, 1.23), olney.point(b - 0.49, 1.23), 0.285);
  }
  // From the last art panel to the white pier, line up the concrete
  // joints with the shop bays. Turn the stone end course towards the
  // plinth and meet the inner edge of the through walk at grade.
  const olneyBay = olney.length / 20, inside = walk - width / 2;
  for (let j = 13; j < 19; j++) {
    const centre = (j + 0.5) * olneyBay;
    const at = (t, d) => olney.point(centre + d, inside - t);
    surfaces.landings.push({ at, length: inside - 0.14, width: olneyBay, files: 3 });
  }
  const side = frame(1367399195, 6);
  const sideBay = side.length / 9, entry = side.length - sideBay / 2;
  planter(side, 22, 30, 1.44);
  planter(side, side.length - 2 * sideBay + 0.16, side.length - sideBay - 0.1, 1.44);
  const startWalk = side.point(2.46, 3.47), endWalk = side.point(side.length, 3.51);
  pave([olney.point(olney.length - 1.4, 3.44), [-472.32, -204.82],
    startWalk, endWalk, grace.point(1.6, 4.28)], 2.08);
  // Fan the final course onto the slightly skewed walk, keeping the
  // threshold joint square to the door and clear of the planter coping.
  const through = edgeFrame(startWalk, endWalk), reach = 3.51 - 1.04 - 0.28;
  surfaces.landings.push({ width: 3.88, files: 3, length: reach, at(t, d) {
    const sill = side.point(entry - d, 0.28);
    const toe = through.point(entry - d - 2.46, -1.04);
    return sill.map((v, i) => v + (toe[i] - v) * t / reach);
  } });

  // Low planting at the fork. Stop before the downpipe shoes and
  // leave both air bricks visible at the foot of each window.
  const fork = frame(407403206, 12), pitch = fork.length / 6;
  for (let i = 1; i < 5; i++) {
    const x = (i + 0.5) * pitch;
    fork.band(x - 1.75, x + 1.75, 0, 0.031, 1.29, t.bronze, 0.23);
    fork.band(x - 1.75, x + 1.75, 0, 0.067, 1.36, t.masonry[2], 1.28);
    hedge(fork.point(x - 1.13, 0.75), fork.point(x + 1.13, 0.75), 0.176);
  }

  // Plant only the broad ends of the Llewellyn islands.
  const start = [-543.3, -293.86], end = [-530.42, -299.84];
  hedge(start, end, 0.28);
  medianBed(mass, start, end);
  hedge([-521.26, -327.02], [-520.68, -324.66], 0.37);
  hedge([-531.6, -281.24], [-524.27, -284.26], 0.37);
}
