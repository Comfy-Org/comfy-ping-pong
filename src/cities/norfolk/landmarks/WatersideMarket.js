import { sidewalkCurb } from '../PlazaApproach.js';
import { marketRefuge } from '../WatersideDrive.js';
import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { driveFront, marketBridge } from './MarketEntrance.js';
import { brickFace, face, lights } from './StreetFront.js';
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
function metalRoof(mass, skirt, ridge, eave, peak, color = t.silver) {
  slab(mass, skirt, eave - 0.32, eave - 0.11, t.slate);
  slab(mass, skirt, eave - 0.11, eave, t.lintel);
  mass.loft(skirt, ridge, eave, peak, color, { cap: true });
  for (let i = 0; i < skirt.length; i++) {
    const j = (i + 1) % skirt.length;
    const { point, length } = edgeFrame(skirt[i], skirt[j]);
    const [x, z] = skirt[i], [a, b] = skirt[j];
    const station = ([u, v]) => ((u - x) * (a - x) + (v - z) * (b - z)) / length;
    const l = station(ridge[i]), r = station(ridge[j]);
    const run = ((ridge[i][1] - z) * (a - x) - (ridge[i][0] - x) * (b - z)) / length;
    const n = Math.ceil(length / 0.86);
    for (let k = 1; k < n; k++) {
      const u = k * length / n;
      const h = u < l ? u / l : u > r ? (length - u) / (length - r) : 1;
      const fold = d => [point(u - 0.027, 0.04 - d), point(u + 0.027, 0.04 - d),
        point(u + 0.027, -0.05 - d), point(u - 0.027, -0.05 - d)];
      mass.loft(fold(0), fold(run * h), eave + 0.04, eave + (peak - eave) * h + 0.04, t.windows[3]);
    }
  }
}

// The long west ridge turns across the river. Two shorter east hips
// wrap an open, low service roof, with a glazed monitor over the market.
function hallRoofs(mass, glass, { ring, rect }) {
  const west = ring([[-1.6, 1.3], [9.4, -8.6], [22.6, -8.6], [32.6, 1.4],
    [32.6, 42.6], [21.6, 53.6], [7.6, 53.6], [-1.6, 47]]);
  const spine = ring([[15.35, 6], [15.55, 5.8], [15.75, 5.8], [15.95, 6],
    [15.95, 37], [15.75, 37.2], [15.55, 37.2], [15.35, 37]]);
  metalRoof(mass, west, spine, 10.54, 15.05);
  for (const [front, back] of [[-17.6, 6.4], [18.5, 53.6]]) {
    const far = back > 40;
    const mid = (front + back) / 2;
    const eaves = far
      ? [[62, front], [114.6, front], [114.6, 43.7], [104.7, back], [72.3, back], [62, 43.7]]
      : [[61.4, -7.7], [71.4, front], [103.6, front], [114.6, -7.7], [114.6, back], [61.4, back]];
    const crown = far
      ? [[74, mid - 0.2], [102, mid - 0.2], [102, mid], [101.8, mid + 0.2], [74.2, mid + 0.2], [74, mid]]
      : [[74, mid], [74.2, mid - 0.2], [101.8, mid - 0.2], [102, mid], [102, mid + 0.2], [74, mid + 0.2]];
    metalRoof(mass, ring(eaves), ring(crown), 10.54, far ? 15.82 : 14.16);
  }
  // A continuous pitched roof over the shopfronts. Bury the two
  // short hips in the adjoining roofs. Its eave passes behind the
  // brick gate and the rear slope drains into the service court.
  metalRoof(mass, rect(24, 69, -6, 10.4), rect(27, 66, 2.6, 3.1), 10.49, 13.28);
  // Drop the river eave between the two hips. Carry the standing
  // seams up the shallow apron to the sill of the glazed roof monitor.
  metalRoof(mass, rect(27, 67, 33, 41.9), rect(27, 67, 33, 33.18), 10.53, 11.72, t.windows[3]);
  const monitor = rect(31, 63, 22.4, 33.3);
  slab(mass, monitor, 10.15, 14.28, t.slate);
  for (const i of [0, 2]) {
    const f = face(mass, monitor[i], monitor[i + 1]);
    const sill = i ? 11.79 : 10.96;
    for (let j = 0; j < 8; j++) {
      const a = j * 4;
      lights(glass, f, a + 0.12, a + 3.88, sill, 14.15, 3, t.slate, j);
      f.band(a, a + 4, 13.52, 13.62, 0.15, t.slate);
      f.band(a, a + 0.14, sill, 14.28, 0.22, t.slate, -0.05);
    }
    f.band(0, f.length, sill - 0.13, sill, 0.29, t.silver);
  }
  metalRoof(mass, rect(30.6, 63.4, 21.7, 34), rect(33, 61, 27.6, 28.1), 14.57, 15.92);
  // The service court stays below the hips. Screen the roof plant
  // behind long banks of louvres and a raised glazed ventilation ridge.
  for (const [a, b, l, r] of [[37, 57, 12, 18], [86, 104, 10, 16]]) {
    slab(mass, rect(a, b, l, r), 10.1, 11.82, t.windows[2]);
    for (let y = 10.47; y < 11.82; y += 0.31) {
      slab(mass, rect(a - 0.09, b + 0.09, l - 0.09, r + 0.09), y, y + 0.11, t.roofs[1]);
    }
    slab(mass, rect(a, b, l, r), 11.82, 12, t.cornice);
  }
  slab(mass, rect(72, 78, 8, 17.4), 10.1, 11, t.roofs[0]);
  metalRoof(mass, rect(71.8, 78.2, 7.8, 17.6), rect(74.9, 75.1, 7.8, 17.6), 11.3, 12.94, t.glass);
  // Return the east roof around the open well. The shallow standing
  // seam pitch falls towards the long wall above the service court.
  metalRoof(mass, rect(106, 114.6, 6.4, 18.5), rect(106.1, 106.4, 6.4, 18.5), 10.54, 12.53);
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

function marketFront(mass, bricks, glass, plan, lower, upper, i) {
  const j = (i + 1) % plan.length;
  const { band, length, point } = face(mass, plan[i], plan[j]);
  const bays = Math.max(1, Math.round(length / 5.4));
  const w = length / bays;
  if (length < 3.6) return;
  for (const [points, high] of [[lower, false], [upper, true]]) {
    const f = face(mass, points[i], points[j]);
    const pitch = f.length / bays;
    for (let k = 0; k < bays; k++) {
      const a = k * pitch, b = a + pitch;
      if ((i === 19 || i === 8) && k % 3 === 1) {
        siding(f, a, b, high ? 4.98 : 0.13, high ? 9.93 : 4.45, k);
        continue;
      }
      const central = Math.abs(k + 0.5 - bays / 2);
      const door = !high && central < 0.6;
      const margin = 0.29;
      const sill = high ? 5.39 : door ? 0.04 : 0.55;
      const head = high ? 9.48 : 4.08;
      // Dark storefront below a steel lintel, sky reflected in the
      // tall restaurant lights above. Alternate wood and brick piers.
      if (high) {
        lights(glass, f, a + margin, b - margin, sill, head, 3, t.slate, k);
        f.band(a + margin, b - margin, 8.51, 8.63, 0.16, t.slate);
      } else {
        curtainWall(mass, f, a + margin, b - margin, sill, head,
          { rows: 2, pitch: 1.52, doors: door ? [1] : [] });
      }
      f.band(a, b, head + 0.13, head + 0.33, 0.24, t.slate);
    }
  }
  for (let k = 0; k <= bays; k++) {
    const a = k * w, l = Math.max(0, a - 0.27), r = Math.min(length, a + 0.27);
    if (k % 2 === 0 || k === bays) {
      for (const [base, head, depth] of [[0, 4.45, 0], [4.93, 10.18, 0.07]]) {
        const left = Math.max(0, l - 0.23), right = Math.min(length, r + 0.23);
        band(left, right, base, head, depth, t.masonry[0], -1.18);
        brickFace(bricks, point(left, depth), point(right, depth), head, t.masonry[0], base, { rise: base });
      }
    } else {
      band(l, r, 0, 4.59, -0.21, t.slate, -1.2);
      band(l, r, 4.93, 10.18, -0.15, t.slate, -0.8);
    }
    band(l, r, 0, 0.54, 0.04, t.cornice, -1.22);
  }
  if (i !== 1) band(0, length, 4.42, 4.97, 0.6, t.lintel, -0.24);
}

export function marketHalls(mass, market, bricks, glass, shadows) {
  const { plan, ring, rect } = market;
  const lower = riverSetback(market, setback(plan, 1.14)), upper = setback(plan, 0.69);
  slab(mass, lower, 0, 4.49, t.masonry[2]);
  slab(mass, plan, 4.45, 4.93, t.cornice);
  slab(mass, upper, 4.93, 9.94, t.masonry[0]);
  slab(mass, plan, 9.94, 10.22, t.roofs[2]);
  for (let i = 0; i < plan.length; i++) {
    if (i >= 9 && i <= 18) riverGallery(mass, bricks, glass, shadows, plan, lower, upper, i);
    else if (i === 3 || (i >= 5 && i <= 7)) driveFront(mass, bricks, glass, shadows, plan, lower, upper, i);
    else marketFront(mass, bricks, glass, plan, lower, upper, i);
  }
  const lip = setback(plan, -1.22);
  for (const i of [1, 9, 10, 11, 15, 16, 17, 18]) balcony(mass, plan, lip, i);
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
  // Ease the carriageway into the straights. Take smaller cuts at
  // the mouths so the gutter and stone joints follow the same arc.
  const bend = i => {
    const u = i * length / intervals;
    const t = Math.min(1, u / 13.6, (length - u) / 17.2);
    return point(u, -3.75 - 10.7 * t * t * (3 - 2 * t));
  };
  const station = i => {
    const [x, z] = bend(i);
    const [a, b] = bend(Math.max(0, i - 0.05)), [u, v] = bend(Math.min(intervals, i + 0.05));
    const span = Math.hypot(u - a, v - b);
    return d => [x - d * (v - b) / span, z + d * (u - a) / span];
  };
  const run = (a, b) => {
    const line = [];
    for (let i = a; i < b; i += i < 7 || i >= 47 ? 0.5 : 1) line.push(station(i));
    return [...line, station(b)];
  };
  const stops = run(0, intervals);
  asphalt.shape([...stops.map(at => at(0)), point(length, -3), point(0, -3)]);
  // Leave flush cuts from both ends of the island to the market.
  for (const [a, b] of [[0, 7], [9, 40], [42, intervals]]) {
    sidewalkCurb(mass, run(a, b), 0.32);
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
  const entrance = edgeFrame(plan[3], plan[4]);
  for (const side of [-1, 1]) {
    const u = entrance.length * (0.5 + side * 1.5 / 7);
    flags.ribbon([entrance.point(u, 1.46), station(41 + side * 4)(4.71)], 0.42, false);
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
