import { sidewalkCurb } from '../PlazaApproach.js';
import { marketRefuge } from '../WatersideDrive.js';
import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { driveFront, marketBridge } from './MarketEntrance.js';
import { marketWing } from './MarketWings.js';
import { face, lights } from './StreetFront.js';
import { riverGallery, riverSetback, riverTerrace } from './MarketGallery.js';
import { curtainWall } from './MuseumEnvelope.js';

// Keep the public edges of the columns on the surveyed outline. Move
// the storefronts in behind them, including around the clipped ends.
function setback(plan, depth) {
  const normals = plan.map(([x, z], i) => {
    const [a, b] = plan[(i + 1) % plan.length];
    const length = Math.hypot(a - x, b - z);
    return [(z - b) / length, (a - x) / length];
  });
  return plan.map(([x, z], i) => {
    const [u, v] = normals.at(i - 1), [a, b] = normals[i];
    const d = depth / (1 + a * u + b * v);
    return [x + d * (u + a), z + d * (v + b)];
  });
}

function slab(mass, ring, base, top, tone) {
  mass.block(ring, { base, top, tone, roof: tone, edges: false, soffit: true });
}

// Each facet runs to a parallel ridge or a single hip point. Standing
// seams run square to the fascia and stop at the diagonal, never fanning
// into a bundle at the peak.
function metalRoof(mass, skirt, ridge, eave, peak, color = t.silver, open = false) {
  slab(mass, skirt, eave - 0.32, eave - 0.11, t.slate);
  slab(mass, skirt, eave - 0.11, eave, t.lintel);
  mass.loft(skirt, ridge, eave, peak, color, { cap: !open });
  for (let i = 0; i < skirt.length; i++) {
    const j = (i + 1) % skirt.length;
    const { point, length } = edgeFrame(skirt[i], skirt[j]);
    const [x, z] = skirt[i], [a, b] = skirt[j];
    const station = ([u, v]) => ((u - x) * (a - x) + (v - z) * (b - z)) / length;
    const l = station(ridge[i]), r = station(ridge[j]);
    const run = ((ridge[i][1] - z) * (a - x) - (ridge[i][0] - x) * (b - z)) / length;
    if (run < 0.1) continue; // vertical gable or buried return
    const n = Math.ceil(length / 0.86);
    for (let k = 1; k < n; k++) {
      const u = k * length / n;
      const h = u < l ? u / l : u > r ? (length - u) / (length - r) : 1;
      const fold = d => [point(u - 0.027, 0.04 - d), point(u + 0.027, 0.04 - d),
        point(u + 0.027, -0.05 - d), point(u - 0.027, -0.05 - d)];
      mass.loft(fold(0), fold(run * h), eave + 0.04, eave + (peak - eave) * h + 0.04,
        color === t.silver ? t.windows[3] : t.silver);
    }
  }
}

// The ridge lights run across the two metal pitches. Seat each bank
// on a continuous curb so there is no daylight under the sloping panes.
function roofLight(mass, glass, ends, width, base, eave, peak) {
  const { length, rect } = face(mass, ...ends);
  const section = (a, b, w) => rect(a, b, w, -w);
  slab(mass, section(0, length, width), base, eave, t.slate);
  slab(mass, section(-0.09, length + 0.09, width + 0.09), eave - 0.13, eave, t.silver);
  const bays = Math.ceil(length / 1.65);
  for (let i = 0; i <= bays; i++) {
    const a = length * i / bays, b = length * (i + 1) / bays;
    if (i < bays) {
      glass.loft(section(a + 0.04, b - 0.04, width), section(a + 0.04, b - 0.04, 0.08),
        eave, peak, t.officeGlass[i % 3]);
    }
    mass.loft(section(a - 0.055, a + 0.055, width + 0.08), section(a - 0.055, a + 0.055, 0.09),
      eave, peak + 0.06, t.silver);
  }
  slab(mass, section(-0.1, length + 0.1, 0.14), peak - 0.06, peak + 0.13, t.lintel);
}

function hallRoofs(mass, glass, { ring, rect }) {
  // The west hipped roof wraps a sunken flat deck. Follow both
  // changes of direction above the clipped river glass, with a
  // deeper overhang than on the drive. The high edge hides the
  // low roof light from the public walk.
  const west = ring([[-2.15, .83], [9.4, -8.6], [22.6, -8.6], [32.6, 1.4],
    [32.6, 42.66], [21.66, 53.6], [7.62, 53.6], [0.4, 50], [-2.15, 39.8]]);
  const well = ring([[9.6, 7.2], [11, 6.06], [19.3, 6.06], [21, 7.76],
    [21, 32.3], [18.3, 35], [12.2, 35], [10, 33.9], [9.6, 32.3]]);
  metalRoof(mass, west, well, 10.54, 14.22, t.silver, true);
  slab(mass, well, 10.22, 12.36, t.roofs[2]);
  const inner = setback(well, 0.27);
  mass.block(well, { holes: [inner.slice().reverse()], base: 12.36, top: 14.26,
    tone: t.slate, roof: t.silver, edges: false });
  roofLight(mass, glass, ring([[15.3, 8.1], [15.3, 23.3]]), 3.26, 12.36, 13.05, 14.07);

  // The broad east wing wraps a recessed pale roof. Its two long
  // slopes finish against the well, leaving a lower folded edge at
  // the glass doors. Keep the bridge tower above the drive eave.
  metalRoof(mass,
    ring([[61.4, -7.7], [71.4, -17.6], [103.6, -17.6],
      [114.6, -7.7], [114.6, 6.4], [61.4, 6.4]]),
    ring([[73, -4], [73.8, -4.79], [101.2, -4.79], [102, -4.07], [102, 2], [73, 2]]), 10.54, 13.53);
  metalRoof(mass,
    ring([[62, 18.5], [114.6, 18.5], [114.6, 43.7],
      [104.7, 53.6], [72.3, 53.6], [62, 43.7]]),
    ring([[74, 25], [102, 25], [102, 34.6], [101.4, 35.2], [74.6, 35.2], [74, 34.62]]), 10.54, 14.71);
  slab(mass, rect(72, 104, 0, 27), 10.2, 12.12, t.lintel);
  for (const x of [72, 103.6]) {
    slab(mass, rect(x, x + 0.4, 0, 27), 12.12, 12.68, t.silver);
  }
  roofLight(mass, glass, ring([[82, 2], [82, 23]]), 2.96, 12.1, 13.64, 15.1);

  // Fold the river slope right up to the ridge between the two
  // hips. Only the back of the ridge opens onto the plant court.
  metalRoof(mass, rect(19.3, 73, 21.3, 41.9), rect(19.5, 72.8, 26, 29.6),
    10.55, 13.94, t.windows[3]);
  roofLight(mass, glass, ring([[32, 27.8], [62, 27.8]]), 1.72, 13.9, 14.11, 14.83);
  // A shallow uninterrupted pitch over the market entrance. The
  // high brick gate stands clear of the eaves at the street.
  metalRoof(mass, rect(22, 72, -6, 10.4), rect(22.5, 71.5, 5.1, 5.6), 10.49, 12.91);
  // Recess the louvres below the ridges in both courts.
  for (const [a, b, l, r, base] of [[35, 59, 12, 18, 10.22], [90, 100, 7, 18, 12.12]]) {
    slab(mass, rect(a, b, l, r), base, base + 1.6, t.windows[2]);
    for (let y = base + 0.24; y < base + 1.6; y += 0.31) {
      slab(mass, rect(a - 0.09, b + 0.09, l - 0.09, r + 0.09), y, y + 0.11, t.roofs[1]);
    }
    slab(mass, rect(a, b, l, r), base + 1.6, base + 1.79, t.silver);
  }
  // The east window wall rises through the saddle between the hips.
  // Fold a shallow metal cap back from its high edge to the plant well.
  slab(mass, rect(105.9, 112.43, 6.4, 18.5), 10.14, 11.81, t.slate);
  metalRoof(mass, rect(105.7, 114.82, 5.69, 19.21), rect(113.21, 113.48, 5.69, 19.21),
    11.95, 13.12, t.windows[3]);
}

// Continuous gallery slab with an open metal balustrade. Both follow
// the splayed corners of the restaurant wings above the promenade.
function balcony(mass, plan, lip, i) {
  const j = i + 1;
  const outer = face(mass, lip[i], lip[j]);
  const { length, band } = outer;
  const outline = [lip[i], lip[j], plan[j], plan[i]];
  slab(mass, outline, 4.47, 4.79, t.cornice);
  slab(mass, outline, 4.79, 4.94, t.lintel);
  for (const y of [5.12, 5.43, 5.74, 6.04]) {
    band(0, length, y, y + 0.065, 0, t.slate, -0.085);
  }
  const count = Math.ceil(length / 1.64);
  for (let j = 0; j < count; j++) {
    const u = length * j / count;
    band(u - 0.045, u + 0.045, 4.94, 6.09, 0, t.slate, -0.1);
  }
}

// Horizontal stained boards close the service bays between glazing runs.
function siding(f, a, b, base, top, seed) {
  const rows = Math.round((top - base) / 0.26);
  const dy = (top - base) / rows;
  for (let i = 0; i < rows; i++) {
    const y = base + i * dy;
    f.panel(a, b, y, y + dy - 0.018, t.masonry[(seed + i * 7) % 5 < 2 ? 1 : 0], 0.045, t.masonry[2]);
  }
  f.band(a, b, base, base + 0.19, 0.13, t.bronze);
}

export function marketHalls(mass, market, bricks, glass, shadows) {
  const { plan, ring, rect } = market;
  const lip = setback(plan, -1.22);
  const lower = riverSetback(market, setback(plan, 1.14)), upper = setback(plan, 0.69);
  // Push the glazed dining bay out over the lower arcade. Widen
  // the terrace as it turns towards the marina, then join the long
  // side deck at its existing corner. Nothing moves at street level.
  const bay = setback(plan, -0.16), terrace = setback(plan, -3.16);
  for (const i of [16, 17, 18]) {
    upper[i] = bay[i];
    lip[i] = terrace[i];
  }
  slab(mass, lower, 0, 4.49, t.masonry[2]);
  slab(mass, plan, 4.45, 4.93, t.cornice);
  slab(mass, upper, 4.93, 9.94, t.masonry[0]);
  slab(mass, plan, 9.94, 10.22, t.roofs[2]);
  for (let i = 0; i < plan.length; i++) {
    if (i >= 9 && i <= 18) riverGallery(mass, bricks, glass, shadows, plan, lower, upper, lip, i);
    else if (i === 3 || (i >= 5 && i <= 7)) driveFront(mass, bricks, glass, shadows, plan, lower, upper, i);
    else marketWing(mass, bricks, glass, shadows, plan, lip, i);
  }
  for (const i of [1, 9, 11, 15, 16, 17, 18]) balcony(mass, plan, lip, i);
  riverTerrace(mass, bricks, shadows, plan, lip);
  hallRoofs(mass, glass, { ring, rect });
  marketBridge(mass, bricks, glass, market);
}

// The detached marina pavilion has a lower folded roof and open
// restaurant lights all round. Its short ends follow the quay skew.
export function marinaPavilion(mass, plan) {
  // Pull the glass back behind a continuous covered walk on the
  // river side. Keep the outer piers at the original building line.
  const walls = setback(plan, 1.38);
  slab(mass, walls, 0, 4.58, t.bronze);
  for (let i = 0; i < walls.length; i++) {
    const f = face(mass, walls[i], walls[(i + 1) % walls.length]);
    const piers = face(mass, plan[i], plan[(i + 1) % plan.length]);
    const count = Math.round(f.length / 4.2);
    for (let k = 0; k < count; k++) {
      const l = k * f.length / count, r = (k + 1) * f.length / count;
      const door = k === Math.floor(count / 2);
      curtainWall(mass, f, l + 0.26, r - 0.26, door ? 0.04 : 0.86, 3.78,
        { doors: door ? [1] : [], pitch: 1.3 });
      const u = 0.35 + k * (piers.length - 0.7) / count;
      piers.band(u - 0.22, u + 0.22, 0, 4.54, -0.1, t.bronze, -0.54);
      piers.band(u - 0.29, u + 0.29, 0, 0.61, -0.03, t.cornice, -0.61);
      if (!door) siding(f, l, r, 0.04, 0.73, k);
      f.band(l, r, 3.96, 4.47, 0.56, t.lintel);
    }
  }
  // A low hip turns up to a glazed ridge. The ridge and the eaves
  // follow the skew of the two long walls rather than a rectangular box.
  const clerestory = setback(plan, 5.22);
  metalRoof(mass, setback(plan, -1.17), clerestory, 4.85, 6.45, t.patina);
  slab(mass, clerestory, 6.45, 7.68, t.slate);
  for (let i = 0; i < 4; i++) {
    const f = face(mass, clerestory[i], clerestory[(i + 1) % 4]);
    curtainWall(mass, f, 0.16, f.length - 0.16, 6.56, 7.52, { pitch: 1.38 });
  }
  const { point, length } = edgeFrame(plan[1], plan[2]);
  const ridge = [point(10, -8.6), point(10, -8.2), point(length - 9, -8.2), point(length - 9, -8.6)];
  metalRoof(mass, setback(plan, 4.78), ridge, 7.96, 8.92, t.silver);
}

// The drop-off follows the south carriageway, bowing into the apron
// in front of the portal. End the kerb at grade on both approaches.
export function marketCourt(mass, { plan }, paving, flags, asphalt) {
  paving.shape([[-76, 983], [38, 971], [82, 967], [108, 985], [109, 1071],
    [138, 1071], [138, 1086], [61, 1090], [55, 1095], [-18, 1089], [-25, 1081],
    [-52, 1079], [-59, 1085], [-82, 1083], [-82, 1049], [-67, 1049], [-67, 1026],
    [-67, 997], [-76, 997]]);
  const { point, length } = edgeFrame([-71.7, 976.9], [39.1, 966.8]);
  // Keep the surveyed through sidewalk as the island. Complete
  // the west turn before its tip, leaving a full lane on its south.
  const intervals = 56;
  const mouth = -2.5, start = mouth * length / intervals;
  // Ease the carriageway into the straights. Take smaller cuts at
  // the mouths so the gutter and stone joints follow the same arc.
  const bend = i => {
    const u = i * length / intervals;
    const t = Math.min(1, (u - start) / (10.7 - start), (length - u) / 17.2);
    // Hold a straight boarding edge through the centre of the
    // pull-in. Ease both shoulders to zero slope before the ramps.
    const shoulder = Math.max(0, Math.min(1, (i - 9) / 8, (40 - i) / 8));
    const bay = 2.22 * shoulder * shoulder * (3 - 2 * shoulder);
    return point(u, -3.75 - 10.7 * t * t * (3 - 2 * t) - bay);
  };
  const station = i => {
    const [x, z] = bend(i);
    const [a, b] = bend(Math.max(mouth, i - 0.05)), [u, v] = bend(Math.min(intervals, i + 0.05));
    const span = Math.hypot(u - a, v - b);
    return d => [x - d * (v - b) / span, z + d * (u - a) / span];
  };
  const run = (a, b) => {
    const line = [];
    for (let i = a; i < b; i += i < 7 || i >= 47 ? 0.5 : 1) line.push(station(i));
    return [...line, station(b)];
  };
  const stops = run(mouth, intervals);
  // Carry the road edge back to the lowered Granby crossing. The
  // enlarged brick shoulder follows the kerb into the turning lane.
  const cheek = d => [-77.83 + 0.09 * d, 981.23 + d];
  paving.shape([cheek(0), ...run(mouth, 4).map(at => at(0)), [-67, 997], [-77.83, 995]]);
  sidewalkCurb(mass, [cheek, station(mouth)], 0.32, true, false);
  asphalt.shape([...stops.map(at => at(0)), point(length, -3), point(start, -3)]);
  // Leave flush cuts from both ends of the island to the market.
  for (const [a, b] of [[mouth, 7], [9, 40], [42, intervals]]) {
    sidewalkCurb(mass, run(a, b), 0.32, a !== mouth);
  }
  // The refuge sits at a slight angle to the lane. Follow the two
  // ends of the mapped walk and ease both noses around its end caps.
  const refuge = edgeFrame(...marketRefuge);
  const radius = 2.07;
  const nose = (u, sign) => Array.from({ length: 13 }, (_, i) => d => {
    const angle = Math.PI * i / 12;
    return refuge.point(u + sign * (radius - d) * Math.sin(angle),
      sign * (radius - d) * Math.cos(angle));
  });
  const west = nose(0, -1), east = nose(refuge.length, 1);
  const cuts = [8, 41].map(i => {
    const [x, z] = bend(i);
    const [a, b] = refuge.point(0), [u, v] = refuge.point(1);
    const centre = (x - a) * (u - a) + (z - b) * (v - b);
    // Carry the stripes to the lowered side of the island, keeping
    // the full width of the scored walk clear between the cuts.
    flags.stripes([refuge.point(centre, -radius - 0.1), station(i)(-0.2)], 3.24, 0.4, 0.38);
    // Carry the crossing width to the through walk at grade.
    flags.shape([station(i - 1)(0), station(i + 1)(0), station(i + 1)(5.36), station(i - 1)(5.36)]);
    return [-2.04, 2.04].map(offset => d => refuge.point(centre + offset, d - radius));
  });
  const rim = [...west, ...east];
  flags.shape(rim.map(f => f(0.22)));
  sidewalkCurb(mass, [cuts[0][0], ...west, ...east, cuts[1][1]], 0.28);
  sidewalkCurb(mass, [cuts[1][0], cuts[0][1]], 0.28);
  flags.ribbon([...rim, west[0]].map(f => f(0)), 0.47, false);
  flags.ribbon(stops.map(at => at(0.5)), 0.43, false);
  flags.ribbon(run(7, 47).map(at => at(4.71)), 0.32, false);
  // Flush thresholds turn with the clipped bays. Carry the same
  // joints through the open court from the two central doorways.
  const border = setback(plan, -1.46);
  flags.ribbon([...border, border[0]], 0.43, false);
  // Flare the east landing into the portal, square to the doors
  // after crossing the skew line of the public through walk.
  const entrance = edgeFrame(plan[3], plan[4]);
  const mid = entrance.length / 2;
  flags.shape([station(40)(5.3), station(42)(5.3), entrance.point(mid + 3.3, 6),
    entrance.point(mid + 3.3, 1.46), entrance.point(mid - 3.3, 1.46), entrance.point(mid - 3.3, 6)]);
  for (const side of [-1, 1]) {
    const u = entrance.length * (0.5 + side * 1.5 / 7);
    flags.ribbon([entrance.point(u, 1.46), station(41 + side * 4)(4.71)], 0.42, false);
  }

  // Turn the west crossing into the restaurant doors. The last
  // straight also carries on to the cafe walk across the brick court.
  const { point: at } = edgeFrame(plan[19], plan[0]);
  const corner = station(8)(4.71);
  const turn = Array.from({ length: 17 }, (_, i) => {
    const u = i / 16, v = 1 - u;
    const mix = (a, b, c, d) => a * v ** 3 + 3 * b * v * v * u + 3 * c * v * u * u + d * u ** 3;
    const [x, z] = station(8)(19), [a, b] = at(21, 19), [c, d] = at(21, 9);
    return [mix(corner[0], x, a, c), mix(corner[1], z, b, d)];
  });
  flags.ribbon(turn, 3.36, false);
  flags.ribbon([at(21, 0), at(21, 31.5)], 3.36, false);
  flags.ribbon([at(24.4, 1.46), at(24.4, 5.1), at(36, 5.1), at(36, 1.46)], .29, false);
  flags.ribbon([at(31.2, 1.46), at(31.2, 5.1)], .24, false);
  // Flare the apron from the double doors to the east walk.
  const eastWall = edgeFrame(plan[8], plan[9]);
  flags.shape([eastWall.point(16), eastWall.point(22.9), [86.06, 1027.91], [84.43, 1017.3]]);

  // Align the west landing with the stair, then open out towards
  // the diagonal esplanade. The two flush stone margins curve back
  // around the clipped bays, leaving the brick clear at the bend.
  const westStair = edgeFrame(plan[16], plan[17]);
  const landing = (u, d) => westStair.point(westStair.length / 2 + u, d);
  flags.shape([landing(-2.1, 0), landing(2.1, 0), landing(2.85, 3.3), landing(-2.85, 3.3)]);
  for (const side of [-1, 1]) {
    const wing = side < 0 ? 15 : 17;
    const wall = edgeFrame(plan[wing], plan[wing + 1]);
    const a = landing(side * 2.72, 3.12), b = landing(side * 3.6, 6.92);
    const c = wall.point(side < 0 ? wall.length - 1.26 : 1.26, 5.2);
    const corner = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12, v = 1 - u;
      return a.map((x, j) => v * v * x + 2 * u * v * b[j] + u * u * c[j]);
    });
    flags.ribbon([...corner, wall.point(wall.length / 2, 5.2)], 0.42, false);
  }

  // Spread the stone landing into a brick carpet edged in flush
  // flags. Stop at the quay so the through walk stays continuous.
  const { point: step, length: wing } = edgeFrame(plan[10], plan[11]);
  const bay = wing / 5;
  flags.shape([step(bay), step(2 * bay), step(2 * bay + 0.6, 2.4), step(bay - 0.6, 2.4)]);
  for (const side of [-1, 1]) {
    const edge = (d, flare) => step(1.5 * bay + side * (bay / 2 + flare), d);
    flags.ribbon([edge(2.2, 0.44), edge(6.5, 1.6), edge(11.8, 1.6)], 0.38, false);
  }

  // Lay a fan of brick bays between the central stairs and the bend
  // in the river walk. The radial stone courses are flush throughout.
  const { point: quay, length: span } = edgeFrame(plan[13], plan[14]);
  const fan = (r, angle) => quay(span / 2 + r * Math.sin(angle), 17.9 - r * Math.cos(angle));
  for (const radius of [4.3, 7.6, 10.9, 14.2]) {
    const arc = Array.from({ length: 25 }, (_, j) => fan(radius, (j - 12) * Math.PI / 42));
    flags.ribbon(arc, radius === 14.2 ? 0.45 : 0.19);
  }
  for (let j = -3; j <= 3; j++) {
    const angle = j * Math.PI / 10.5;
    flags.ribbon([fan(4.3, angle), fan(14.2, angle)], 0.18);
  }
}
