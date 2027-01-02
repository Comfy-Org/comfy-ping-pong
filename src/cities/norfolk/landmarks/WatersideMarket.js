import { sidewalkCurb } from '../PlazaApproach.js';
import { marketRefuge } from '../WatersideDrive.js';
import { FRONTAGE as t, leafTints } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { driveFront, gate, gateRecess, marketBridge, shopBank } from './MarketEntrance.js';
import { eastDoors, marketWing, siding } from './MarketWings.js';
import { brickFace, face, lights } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';
import { eastCourt, eastStair, riverGallery, riverSetback, riverTerrace, westCourt } from './MarketGallery.js';
import { riverFascia } from './MarketRiverSteps.js';
import { marketStage, stageCourt } from './MarketQuay.js';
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
function metalRoof(mass, skirt, ridge, eave, peak, color = t.paint[1], { open = false, hips = false } = {}) {
  slab(mass, skirt, eave - 0.32, eave - 0.11, t.slate);
  slab(mass, skirt, eave - 0.11, eave, t.lintel);
  mass.loft(skirt, ridge, eave, peak, color, { cap: !open });
  if (hips) {
    // The wide hip folds start in the fascia and overlap both slopes.
    // Size the lap along the run for the same upstand on every corner.
    skirt.forEach((corner, i) => {
      const { length, rect } = face(mass, corner, ridge[i]);
      const lap = 0.09 * length / (peak - eave);
      const cap = u => rect(u - lap, u + 0.06, 0.14, -0.14);
      mass.loft(cap(0), cap(length), eave, peak, t.silver, { cap: true });
    });
  }
  const rib = hips ? t.slate : color === t.silver || color === t.paint[1] ? t.windows[3] : t.roofs[1];
  for (let i = 0; i < skirt.length; i++) {
    const j = (i + 1) % skirt.length;
    const { point, length } = edgeFrame(skirt[i], skirt[j]);
    const [x, z] = skirt[i], [a, b] = skirt[j];
    const station = ([u, v]) => ((u - x) * (a - x) + (v - z) * (b - z)) / length;
    const l = station(ridge[i]), r = station(ridge[j]);
    const run = ((ridge[i][1] - z) * (a - x) - (ridge[i][0] - x) * (b - z)) / length;
    if (run < 0.1) continue; // vertical gable or buried return
    // Sink the back of each fold into its pitch, even on the shallow
    // slopes over the river. Keep the outer edge just above the sheet.
    const depth = Math.min(0.32, 0.06 * run / (peak - eave));
    const n = Math.ceil(length / (hips ? 0.68 : 0.86));
    for (let k = 1; k < n; k++) {
      const u = k * length / n;
      const h = u < l ? u / l : u > r ? (length - u) / (length - r) : 1;
      const fold = d => [point(u - 0.036, -d), point(u + 0.036, -d),
        point(u + 0.036, -d - depth), point(u - 0.036, -d - depth)];
      mass.loft(fold(0), fold(run * h), eave + 0.04, eave + (peak - eave) * h + 0.04, rib);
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
  // The panes have a dark inner leaf. Close the triangular ends and
  // the narrow gaps between reflected panes against it.
  mass.loft(section(0, length, width - 0.12), section(0, length, 0.06),
    eave, peak - 0.06, t.recess, { cap: true });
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

// Fold a dark soffit back to the glass line. Cut the fascia on
// the hip bisectors so the clipped faces join both long elevations.
// The exposed ends of the rafters drop towards the wall.
function hipEaves(mass, skirt, sides) {
  const throat = setback(skirt, 0.34), back = setback(skirt, 3.32);
  for (const i of sides) {
    const j = (i + 1) % skirt.length;
    const edge = line => [line[i], line[j], back[j], back[i]];
    mass.loft(edge(throat), edge(skirt), 10.06, 10.23, t.recess, { soffit: true });
    const { band, rect, length } = face(mass, skirt[i], skirt[j]);
    band(0, length, 10.37, 10.52, 0.065, t.silver, -0.05);
    const bays = Math.round((length - 2.4) / 1.52);
    for (let k = 0; k <= bays; k++) {
      const u = 1.2 + k * (length - 2.4) / bays;
      const tail = (l, r) => rect(u - 0.085, u + 0.085, -l, -r);
      mass.loft(tail(1.82, 3.16), tail(0.21, 3.16), 9.64, 10.07, t.slate, { soffit: true });
    }
  }
}

// One standing-seam pitch between the two hips on Waterside Drive.
// Cut back only the eave behind the brick portal. All three runs meet
// the same ridge, with the outer seams dying into the hip valleys.
// https://www.buffaloconstruction.com/projects/waterside-district
function driveRoof(mass, rect) {
  const front = -6.35, ridge = 5.86, eave = 10.56, peak = 13.84;
  const slope = (peak - eave) / (ridge - front);
  const height = z => eave + slope * (z - front);
  const centre = (24 + 63) / 2, a = centre - gate.half, b = centre + gate.half;
  const cut = -5 + gate.beam - 0.92;
  const sheet = (l, r, start, left, right) => {
    const y = height(start);
    mass.loft(rect(l, r, start, start + 1.28), rect(left, right, ridge, ridge + 1.28),
      y, peak, t.roofs[0], { cap: true, soffit: true });
    slab(mass, rect(l, r, start, start + 1.28), 10.2, y - 0.11, t.slate);
    slab(mass, rect(l, r, start - 0.08, start + 1.28), y - 0.11, y, t.lintel);
  };
  const west = 25.76, east = 60.95, left = 23.68, right = 68.52;
  sheet(west, a, front, left, a);
  sheet(a, b, cut, a, b);
  sheet(b, east, front, b, right);
  // Close both rakes down to the return masonry inside the opening.
  for (const x of [a, b]) {
    const lip = z => rect(x - 0.09, x + 0.09, z, z + 1.36);
    mass.loft(lip(front), lip(cut), eave + 0.035, height(cut) + 0.035, t.silver);
  }
  const pitch = 0.68;
  for (let i = Math.ceil((left - centre) / pitch); i * pitch < right - centre; i++) {
    const u = centre + i * pitch;
    const valley = Math.max(0, (west - u) / (west - left), (u - east) / (right - east));
    const z = Math.max(u > a && u < b ? cut : front, front + valley * (ridge - front));
    const seam = d => rect(u - 0.036, u + 0.036, d, d + 0.31);
    mass.loft(seam(z), seam(ridge), height(z) + 0.073, peak + 0.073, t.slate);
  }
  // The back pitch lands on the flat deck short of the glazed monitor.
  mass.loft(rect(28.9, 63.4, 8.49, 9.68), rect(left, right, ridge, ridge + 1.28),
    11.56, peak, t.roofs[1]);
  slab(mass, rect(left, right, ridge - 0.13, ridge + 1.39), peak, peak + 0.12, t.silver);
}

// The canopy folds round the clipped west corner. Use the same hip
// cuts for the soffit, drip edge and roof so there is no open wedge
// where the short drive awning meets the long promenade frontage.
function westCanopy(mass, shadows, plan) {
  const west = face(mass, plan[19], plan[0]);
  const corner = face(mass, plan[0], plan[1]), drive = face(mass, plan[1], plan[2]);
  const line = d => {
    const ring = setback(plan, -d);
    return [west.point(17.6, d), ring[0], ring[1], drive.point(drive.length, d)];
  };
  const edge = line(2.93), back = line(-0.48), high = line(0.11);
  for (let i = 0; i < 3; i++) {
    const j = i + 1;
    const fascia = face(mass, edge[i], edge[j]);
    const p = back[i], q = back[j];
    const apron = [edge[i], edge[j], q, p];
    slab(mass, apron, 4.34, 4.57, t.bronze);
    mass.loft(apron, [high[i], high[j], q, p], 4.57, 4.95, t.roofs[1], { cap: true });
    fascia.band(0, fascia.length, 4.3, 4.59, 0.04, t.silver, -0.16);
    const wall = face(mass, p, q);
    const bays = Math.round(fascia.length / 1.48);
    for (let k = 0; k < bays; k++) {
      const t0 = (k + 0.5) / bays;
      const beam = face(mass, wall.point(t0 * wall.length), fascia.point(t0 * fascia.length, -0.11));
      beam.band(0, beam.length, 4.13, 4.35, 0.078, t.bronze, -0.078);
    }
    if (i === 2) continue; // shadow already laid with the drive bays
    const shade = d => fascia.rect(-d, fascia.length + d, d, -3.32 - d);
    shadows.patch(0, STREET, 0, 0, [[shade(0), 0.27], [shade(0.86), 0.12], [shade(1.64), 0]]);
  }
  for (const [f, cuts] of [[west, [17.86, 24.4, 31.2, west.length - 0.34]],
    [corner, [0.36, corner.length / 2, corner.length - 0.36]]]) {
    for (const u of cuts) tube(mass, f.point(u, 2.78), 4.58, f.point(u), 8.41, 0.05, t.slate);
  }
}

// Low cross gable at the change from the glazed balcony to brick.
// Die both pitches into the long roof and leave the metal rake
// projecting over the louvres, clear of the glazed ridge behind.
function westGable(mass, { rect, band }) {
  const mid = 17.6, span = 3.84, eave = 10.56, peak = 12.41;
  band(mid - span, mid + span, 10.32, eave, 2.64, t.slate, 1.96);
  const pitch = (width, d) => rect(mid - width, mid + width, d, -3.47);
  mass.loft(pitch(span, 2.62), pitch(0.09, 2.62), eave, peak, t.slate, { cap: true, soffit: true });
  for (const side of [-1, 1]) {
    const fold = (x, l, r) => rect(mid + side * x - 0.13, mid + side * x + 0.13, r, l);
    mass.loft(fold(span, -3.53, 2.96), fold(0, -3.53, 2.96), eave, peak + 0.05, t.roofs[0]);
    mass.loft(fold(span, 2.88, 3), fold(0, 2.88, 3), eave, peak + 0.05, t.silver);
  }
  for (let i = 0; i < 7; i++) {
    const y = eave + i * 0.23, half = (span - 0.36) * (peak - y - 0.11) / (peak - eave);
    band(mid - half, mid + half, y, y + 0.09, 2.73, t.windows[1], 2.59);
  }
  band(mid - 0.16, mid + 0.16, peak, peak + 0.12, 3.04, t.silver, -3.48);
}

function hallRoofs(mass, glass, { ring, rect }) {
  // The west pitches stop at the two sides of the glass lantern.
  // Keep a hipped apron at each end instead of running metal up
  // through the middle of the glazing.
  const west = ring([[-2.15, .83], [9.4, -9.65], [22.6, -9.65], [32.6, 0.35],
    [32.6, 42.66], [21.66, 53.6], [7.62, 53.6], [0.4, 50], [-2.15, 39.8]]);
  const spine = ring([[11.1, 6.5], [13.3, 4.5], [17.34, 4.5], [19.34, 6.5],
    [19.34, 33.1], [15.58, 36.86], [14.9, 36.86], [11.55, 35.19], [11.1, 33.39]]);
  // Pinch the river end down to a short ridge. The lantern stops
  // behind the hips so the standing seams meet above the corner bay.
  const westPeak = 15.64;
  metalRoof(mass, west, spine, 10.54, westPeak, t.roofs[0], { hips: true });
  hipEaves(mass, west, [0, 1, 2, 4, 5, 6, 7, 8]);
  roofLight(mass, glass, ring([[15.22, 6.5], [15.22, 33.1]]), 4.12, westPeak, 16, 17.36);

  // Run a single hip from the bridge around the long east wall.
  // The south pitch is deeper than the flanks. Its clipped corners
  // stay parallel to the corresponding edges of the recessed court.
  const east = setback(ring([[61.5, -8.6], [71.4, -18.5], [104.7, -18.5], [114.6, -8.6],
    [114.6, 44.35], [104.5, 54.45], [72, 54.45], [61.5, 43.95]]), -0.72);
  const court = ring([[72.5, -5], [76.5, -9], [101, -9], [105, -5],
    [105, 31], [97, 39], [80.5, 39], [72.5, 31]]);
  const shoulder = 15.68;
  metalRoof(mass, east, court, 10.54, shoulder, t.roofs[0], { hips: true, open: true });
  hipEaves(mass, east, [0, 1, 2, 3, 4, 5, 6]);
  slab(mass, court, 10.22, 12.44, t.paint[0]);
  // The service well has a high screened back and a lower river
  // edge. Let the raised monitor show above the pale forward coping.
  const inner = setback(court, 0.38);
  mass.block(court, { holes: [inner.slice().reverse()], base: 12.44, top: shoulder + 0.04,
    tone: t.paint[1], roof: t.lintel, edges: false });
  // Wrap the cut edge of the metal in one continuous pale coping.
  mass.block(setback(court, -0.13), { holes: [setback(court, 0.5).reverse()],
    base: shoulder + 0.04, top: shoulder + 0.24, tone: t.lintel, roof: t.silver, edges: false, soffit: true });
  const rear = face(mass, court[1], court[2]);
  rear.band(0, rear.length, shoulder, 16.06, 0, t.paint[0], -0.38);
  rear.band(-0.09, rear.length + 0.09, 16.06, 16.19, 0.1, t.silver, -0.49);
  for (const i of [0, 2]) {
    const f = face(mass, court[i], court[i + 1]);
    const tall = i === 0 ? f.length : 0;
    mass.loft(f.rect(0, f.length, 0, -0.38), f.rect(tall - 0.04, tall + 0.04, 0, -0.38),
      shoulder, 16.12, t.paint[0], { cap: true });
  }
  roofLight(mass, glass, ring([[86, -3], [86, 29.5]]), 3.85, 12.44, 14.23, 16.15);
  // Carry the raised seams across the pale floor of the light well.
  for (let x = 74; x < 104; x += 2) {
    const rearCut = Math.max(0, 77 - x, x - 100);
    const riverCut = Math.max(0, 80.7 - x, x - 96.8);
    slab(mass, rect(x, x + 0.06, -8.55 + rearCut, 38.55 - riverCut), 12.44, 12.48, t.roofs[0]);
  }

  // The central gallery sits low between the two projecting wings.
  // Its short river pitch backs onto a flat roof with a strip of
  // glazing along the far side of the plant enclosure.
  const crest = 12.32;
  slab(mass, rect(26, 66, 6, 36), 10.22, 11.58, t.roofs[3]);
  for (let u = 29; u < 66; u += 2.42) {
    slab(mass, rect(u, u + 0.055, 7, 35.7), 11.58, 11.61, t.roofs[1]);
  }
  metalRoof(mass, rect(26, 66, 33.4, 41.9), rect(26.5, 65.5, 35.6, 36.6),
    10.55, crest);
  roofLight(mass, glass, ring([[33.24, 11.9], [60.84, 11.9]]), 2.12, 11.58, 13.34, 14.71);
  // A continuous service enclosure behind the river cornice. Its
  // ends step back from the hip valleys, leaving the catwalk clear.
  const bank = ring([[32.94, 15.3], [60.9, 15.3], [60.9, 22.2], [56.04, 22.2],
    [56.04, 25.2], [41.63, 25.2], [41.63, 23.2], [32.94, 23.2]]);
  slab(mass, bank, 11.58, 12.17, t.recess);
  slab(mass, bank, 12.17, 12.34, t.silver);
  for (let j = 0; j < bank.length; j++) {
    const f = face(mass, bank[j], bank[(j + 1) % bank.length]);
    f.band(0, f.length, 12.34, 13.48, 0.04, t.paint[2], -0.21);
    f.band(-0.04, f.length + 0.04, 13.48, 13.59, 0.09, t.silver, -0.28);
    const bays = Math.ceil(f.length / 2.75);
    for (let k = 0; k < bays; k++) {
      const x = k * f.length / bays;
      f.band(x, x + 0.1, 11.58, 13.48, 0.12, t.slate, -0.21);
    }
  }

  // The open steel frame sits on the low ridge directly above the
  // awnings. Tie it back to the flat deck, clear of the plant screens.
  const rack = face(mass, ...ring([[61, 36.1], [33, 36.1]]));
  const bays = 9, pitch = rack.length / bays, head = crest + 5.32;
  rack.band(0, rack.length, crest, crest + 0.17, 0.45, t.slate, -0.45);
  for (let i = 0; i <= bays; i++) {
    const x = i * pitch;
    rack.band(x - 0.075, x + 0.075, crest, head, 0.08, t.slate, -0.1);
    if (i % 3 === 0) {
      const foot = d => rack.rect(x - 0.09, x + 0.09, d + 0.12, d - 0.12);
      mass.loft(foot(-3.85), foot(-0.08), 11.58, head - 0.14, t.slate);
    }
  }
  for (const h of [0.72, 2.22, 3.72, 5.21]) {
    rack.band(0, rack.length, crest + h, crest + h + 0.11, 0.16, t.slate, 0.04);
  }

  // The high river screen is a light silhouette against the skyline.
  // Mount paired folded aluminium blades on the existing steel rack,
  // leaving the sky visible between them and through the end frames.
  rack.band(-0.14, rack.length + 0.14, head, head + 0.14, 0.28, t.silver, -0.23);
  rack.band(-0.14, rack.length + 0.14, crest + 0.17, crest + 0.36, 0.32, t.silver, -0.23);
  for (let i = 0; i < bays; i++) {
    for (const side of [-1, 1]) {
      const u = (i + 0.5) * pitch + side * 0.61;
      const fold = (w, depth) => [rack.point(u - w, depth - side * 0.26),
        rack.point(u + w, depth + side * 0.26), rack.point(u + w, 0.15), rack.point(u - w, 0.15)];
      mass.loft(fold(0.44, 0.51), fold(0.4, 0.79), crest + 0.44, head - 0.18,
        t.paint[0], { cap: true, soffit: true });
    }
  }

  driveRoof(mass, rect);

  // Break the high screens into stepped banks. A recessed dark
  // plinth and an inset pitched hood separate each from the roof.
  const screen = (a, b, l, r, base, h) => {
    slab(mass, rect(a + .23, b - .23, l + .23, r - .23), base, base + .31, t.recess);
    slab(mass, rect(a, b, l, r), base + .29, base + h, t.windows[2]);
    for (let y = base + .43; y < base + h - .1; y += .29) {
      slab(mass, rect(a - .09, b + .09, l - .09, r + .09), y, y + .11, t.roofs[1]);
    }
    mass.loft(rect(a - .12, b + .12, l - .12, r + .12), rect(a + .48, b - .48, l + .48, r - .48),
      base + h, base + h + .35, t.paint[1], { cap: true });
    // Dark louvred crowns break up the broadest of the pale hoods.
    const n = Math.floor((b - a) / 3.6);
    for (let i = 0; i < n; i++) {
      const x = a + 0.81 + (b - a - 1.62) * i / n, w = (b - a - 1.62) / n;
      const y = base + h + 0.35;
      slab(mass, rect(x, x + w - 0.13, l + 0.84, r - 0.84), y, y + 0.13, t.slate);
      for (let z = l + 1.05; z < r - 1; z += 0.46) {
        slab(mass, rect(x, x + w - 0.13, z, z + 0.13), y + 0.13, y + 0.2, t.windows[3]);
      }
    }
  };
  screen(34, 42, 16, 22, 12.34, 1.44);
  screen(42.5, 55, 16, 24, 12.34, 1.82);
  screen(56, 60, 16, 20.5, 12.34, 1.12);
  screen(93, 99, 2, 14, 12.44, 1.52);
  screen(93, 98, 14.6, 20, 12.44, 1.18);
  screen(75, 79, 19, 27, 12.44, 1.34);
  screen(75, 79, 27.6, 31, 12.44, 0.94);
}

// Continuous gallery slab with an open metal balustrade. Both follow
// the splayed corners of the restaurant wings above the promenade.
function balcony(mass, glass, plan, lip, i) {
  const j = i + 1;
  const outer = face(mass, lip[i], lip[j]);
  const { length, band } = outer;
  const outline = [lip[i], lip[j], plan[j], plan[i]];
  const east = i === 9 || i === 11;
  slab(mass, outline, 4.47, 4.79, east ? t.precast : t.cornice);
  slab(mass, outline, 4.79, 4.94, t.lintel);
  if (i >= 15) {
    // Pale fascia with a dark timber soffit and a low glazed wind
    // screen. Keep the upper rail open against the recessed bays.
    slab(mass, outline, 4.39, 4.47, t.bronze);
    band(0, length, 4.47, 4.94, 0.04, t.lintel, -0.16);
    band(0, length, 4.94, 5.04, 0, t.slate, -0.14);
    band(0, length, 6, 6.09, 0.03, t.bronze, -0.13);
    const n = Math.ceil(length / 1.55);
    for (let j = 0; j < n; j++) {
      const l = length * j / n, r = length * (j + 1) / n;
      band(l - 0.04, l + 0.04, 5.04, 6, 0, t.slate, -0.1);
      glass.panel(outer.point(l + 0.04), outer.point(r - 0.04), 5.04, 5.57,
        t.windows[3], -0.05, t.sky);
    }
    band(0, length, 5.57, 5.63, 0, t.slate, -0.11);
    return;
  }
  riverFascia(glass, outer, 4.94);
}

// The clipped drive corner has a projecting window wall under the
// hip. Tilt the glass back to the brick header and return it at both
// jambs, with all the depth carried above the clear storefront.
function cornerBay(mass, glass, f) {
  const { length, band, rect } = f;
  const l = 0.54, r = length - l, sill = 5.17, head = 8.96;
  const bottom = 1.57, top = 0.28;
  const depth = y => bottom + (top - bottom) * (y - sill) / (head - sill);
  mass.loft(rect(l, r, 0.41, -0.52), rect(l, r, bottom, -0.52),
    4.22, 4.76, t.slate, { soffit: true });
  band(l, r, 4.76, sill, bottom, t.bronze, -0.72);
  band(l - 0.12, r + 0.12, 4.94, 5.11, bottom + 0.46, t.silver, -0.78);
  band(l, r, head, 9.26, top + 0.12, t.bronze, -0.73);
  // Recess the darker transoms under the overhang. The two end panes
  // return to the masonry, the intermediate ones stop at the mullions.
  const bays = 5;
  for (let i = 0; i <= bays; i++) {
    const x = l + (r - l) * i / bays;
    if (i < bays) {
      const pane = y => {
        const d = depth(y);
        return rect(x, x + (r - l) / bays, d, i === 0 || i === bays - 1 ? -0.32 : d - 0.07);
      };
      glass.loft(pane(sill), pane(8.24), sill, 8.24, i % 2 ? t.lancet : t.windows[2]);
      glass.loft(pane(8.24), pane(head), 8.24, head, t.paint[2]);
    }
    const stile = d => rect(x - 0.08, x + 0.08, d + 0.12, d - 0.09);
    mass.loft(stile(bottom), stile(top), sill, head, t.slate);
    if (i % 2 === 0 || i === bays) {
      tube(mass, f.point(x, bottom + 0.38), 5.09, f.point(x, 0.1), 9.66, 0.044, t.bronze);
    }
  }
  for (const y of [sill, 8.18, head - 0.12]) {
    band(l - 0.08, r + 0.08, y, y + 0.12, depth(y) + 0.11, t.slate, depth(y) - 0.16);
  }
}

// The drive elevation in the contractor's exterior photographs has a
// deep steel canopy below a continuous brick head. The gallery turns
// the corner to meet the pedestrian bridge above the recessed shops.
// https://www.buffaloconstruction.com/projects/waterside-district
function bridgeShops(mass, bricks, glass, shadows, plan, i) {
  const f = face(mass, plan[i], plan[i + 1]);
  const { point, band, rect, length } = f;
  const along = i === 6;
  // The bridge core begins at station 95 on the east roof plan.
  const width = along ? length - 8 : length, bays = along ? 4 : 2;
  const pitch = width / bays;
  const brick = (l, r, y, h, out, back, tone) => {
    band(l, r, y, h, out, tone, back);
    brickFace(bricks, point(l, out), point(r, out), h, tone, y, { offset: l, rise: y });
  };
  const wall = d => face(mass, point(0, d), point(width, d));
  const shop = wall(-0.51), hall = wall(-0.63);
  const pier = 0.47, tone = along ? t.masonry[0] : t.masonry[2];
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch, a = Math.max(0, x - pier), b = Math.min(width, x + pier);
    brick(a, b, 0.54, 10.22, 0, -1.27, tone);
    band(a, b, 0, 0.54, 0.05, t.bronze, -1.27);
    for (const u of [a, b]) {
      const ends = [point(u, 0), point(u, -1.2)];
      if (u === a) ends.reverse();
      brickFace(bricks, ...ends, 10.2, tone, 0.54, { rise: 0.54 });
    }
    if (j === bays) break;
    const l = b, r = x + pitch - pier;
    // Alternate recessed paired entries with raised display windows.
    // Run the painted frames and stone stools around the clipped end.
    const frame = t.paint[3];
    if (j % 2) {
      shopBank(mass, glass, f, l, r, -1.14, j, frame);
    } else {
      brick(l, r, 0, 0.61, -0.38, -1.22, t.masonry[2]);
      band(l, r, 0.61, 0.76, -0.23, t.stone, -1.16);
      lights(glass, shop, l, r, 0.76, 4.2, 4, frame, j);
      for (let k = 0; k <= 4; k++) {
        const u = l + (r - l) * k / 4;
        shop.band(u - 0.072, u + 0.072, 0.76, 4.2, 0.18, frame, -0.63);
      }
      shop.band(l, r, 2.86, 3.09, 0.2, frame);
      band(l, r, 4.2, 4.49, -0.31, frame, -1.16);
    }
    if (!along) {
      brick(l, r, 9.19, 10.22, 0, -0.76, tone);
      continue;
    }
    // Deep timber surrounds below a continuous masonry head. Keep
    // the high transoms visible over the steel gallery rail.
    lights(glass, hall, l, r, 5.08, 8.88, 3, t.bronze, j + 1);
    band(l, r, 4.93, 5.12, -0.06, t.stone, -0.74);
    for (let k = 0; k <= 3; k++) {
      const u = l + (r - l) * k / 3;
      hall.band(u - 0.085, u + 0.085, 5.08, 8.88, 0.29, t.brick[1], -0.09);
    }
    hall.band(l, r, 7.74, 7.94, 0.33, t.brick[1], -0.09);
    hall.band(l, r, 8.71, 8.88, 0.31, t.brick[1], -0.09);
    brick(l, r, 8.88, 10.22, 0, -0.76, tone);
    band(l, r, 8.82, 8.96, 0.09, t.bronze, -0.76);
  }
  const depth = along ? 2.31 : 1.82;
  const shade = d => rect(-d, width + d, depth + d, -1.1 - d);
  shadows.patch(0, STREET, 0, 0, [[shade(0), 0.37], [shade(0.84), 0.15], [shade(1.62), 0]]);
  if (!along) return cornerBay(mass, glass, f);

  // End the deck at the last pier, clear of the raking window wall.
  const start = point(0, 3.1), end = point(width, 3.1);
  const deck = [start, end, point(width), point(0)];
  slab(mass, deck, 4.36, 4.75, t.slate);
  slab(mass, deck, 4.75, 4.95, t.lintel);
  const edge = face(mass, start, end);
  for (let j = 0; j <= bays; j++) {
    const u = Math.min(width - 0.18, Math.max(0.18, j * pitch));
    const v = edge.length * u / width;
    tube(mass, edge.point(v, -0.18), 4.86, point(u, -0.06), 8.98, 0.047, t.slate);
    const beam = face(mass, point(u, -0.28), edge.point(v, -0.08));
    beam.band(0, beam.length, 4.16, 4.4, 0.11, t.bronze, -0.11);
  }
  for (const rail of [face(mass, point(0), start), edge, face(mass, end, point(width))]) {
    for (const y of [5.22, 5.52, 5.82, 6.08]) rail.band(0, rail.length, y, y + 0.057, 0, t.slate, -0.09);
  }
  for (let j = 0; j <= bays * 3; j++) {
    const x = edge.length * j / (bays * 3);
    edge.band(x - 0.047, x + 0.047, 4.94, 6.13, 0.014, t.slate, -0.09);
  }
}

export function marketHalls(mass, market, bricks, glass, shadows) {
  const { plan, ring, rect } = market;
  const lip = setback(plan, -1.22);
  const lower = riverSetback(market, setback(plan, 1.14)), upper = setback(plan, 0.69);
  // Mitre the dark soffit at the same corners as the balcony.
  // Independent square cuts would expose the slab under each hip.
  const neck = setback(plan, -0.14), overhang = setback(plan, -1.17);
  for (let i = 15; i <= 18; i++) {
    const back = [upper[i + 1], upper[i]];
    const sill = [neck[i], neck[i + 1], ...back];
    slab(mass, sill, 9.65, 9.82, t.bronze);
    mass.loft(sill, [overhang[i], overhang[i + 1], ...back], 9.82, 10.22, t.slate, { soffit: true });
  }
  // Continue the inset upper wall around the hip, widening the
  // balcony towards the marina without moving the piers at grade.
  const terrace = setback(plan, -3.16);
  for (const i of [16, 17, 18]) lip[i] = terrace[i];
  // Carry the east balcony around the two splays, tapering back
  // to the existing gallery at the sides.
  const wrap = setback(plan, -2.12);
  lip[10] = wrap[10];
  lip[11] = wrap[11];
  const ledge = gateRecess(plan, plan, 0, gate.beam);
  const west = westCourt(mass, bricks, glass, plan, lower);
  const base = eastCourt(mass, bricks, glass, shadows, plan, west, lip);
  slab(mass, gateRecess(plan, base, 1.14, gate.doors), 0, 4.49, t.masonry[2]);
  slab(mass, ledge, 4.45, 4.93, t.cornice);
  slab(mass, gateRecess(plan, upper, 0.69, gate.sash), 4.93, 9.94, t.masonry[0]);
  slab(mass, ledge, 9.94, 10.22, t.roofs[2]);
  for (let i = 0; i < plan.length; i++) {
    if (i >= 9 && i <= 18) riverGallery(mass, bricks, glass, shadows, plan, lower, upper, lip, i);
    else if (i === 5 || i === 6) bridgeShops(mass, bricks, glass, shadows, plan, i);
    else if (i === 3 || i === 7) driveFront(mass, bricks, glass, shadows, plan, i);
    else marketWing(mass, bricks, glass, shadows, plan, lip, i);
  }
  for (const i of [9, 11, 15, 16, 17, 18]) balcony(mass, glass, plan, lip, i);
  westCanopy(mass, shadows, plan);
  riverTerrace(mass, bricks, shadows, plan, lip);
  hallRoofs(mass, glass, { ring, rect });
  westGable(mass, face(mass, plan[19], plan[0]));
  marketBridge(mass, bricks, glass, market);
  marketStage(mass, shadows, market.quay);
}

// Measure along both eaves independently. The quay cuts back across
// the east end, so the riverside porch gets shallower on that side.
export function marinaPavilion(mass, plan) {
  const north = face(mass, plan[1], plan[2]), south = face(mass, plan[3], plan[0]);
  const width = north.length;
  const river = (x, d) => south.point((1 - x / width) * south.length, d);
  const strip = (a, b, front, back) => [
    north.point(a, front), north.point(b, front), river(b, back), river(a, back),
  ];
  const left = 11.6, right = width - left;
  // Recess the hall behind both wings. Return the warm cladding
  // down the jambs so the glazing reads through the deep openings.
  const hall = strip(left, right, -2.54, -3.46);
  const west = strip(1.46, left, -1.24, -1.68);
  const east = strip(right, width - 1.46, -1.24, -1.68);
  const elevation = (ring, i) => face(mass, ring[i], ring[(i + 1) % 4]);
  for (const [wing, end] of [[west, 3], [east, 1]]) {
    slab(mass, wing, 0, 4.39, t.bronze);
    for (const i of [0, 2, end]) {
      const f = elevation(wing, i);
      const n = i === end ? 3 : 2;
      const pitch = f.length / n;
      for (let j = 0; j < n; j++) {
        const a = j * pitch, b = a + pitch, door = i === end && j === 1;
        if (!door) {
          siding(f, a, b, 0.04, 0.83, j);
          f.band(a, b, 0.83, 0.96, 0.28, t.precast);
        }
        curtainWall(mass, f, a + 0.31, b - 0.31, door ? 0.04 : 1, 3.64,
          { doors: door ? [1] : [], pitch: 1.38 });
        f.band(a, a + 0.22, 0, 4.24, 0.26, t.bronze);
      }
      siding(f, 0, f.length, 3.8, 4.36, i);
    }
    const jamb = elevation(wing, end === 3 ? 1 : 3);
    siding(jamb, 0, jamb.length, 0.04, 4.34, end);
  }

  // The low standing-seam hips die into the raised central bay.
  // Keep the ridges level and leave the broad side eaves open below.
  const mid = (x, fraction) => {
    const a = north.point(x), b = river(x, 0);
    return a.map((v, i) => v + fraction * (b[i] - v));
  };
  for (const [a, b, l, r] of [[-1.16, left, 6.4, left], [right, width + 1.16, right, width - 5.6]]) {
    metalRoof(mass, strip(a, b, 1.09, 1.32),
      [mid(l, .48), mid(r, .48), mid(r, .52), mid(l, .52)], 4.68, 6.77, t.silver);
  }

  // Full-height glass above a sheltered entry on each long face.
  // The clerestory wraps the exposed ends above the wing ridges.
  slab(mass, hall, 0, 4.33, t.recess);
  const lantern = strip(left, right, -0.18, -0.18);
  slab(mass, lantern, 4.33, 4.69, t.bronze);
  slab(mass, lantern, 4.69, 7.66, t.slate);
  for (let i = 0; i < 4; i++) {
    const upper = elevation(lantern, i);
    if (i % 2) {
      curtainWall(mass, upper, 0.24, upper.length - 0.24, 6.95, 7.44, { pitch: 1.55 });
      continue;
    }
    const f = elevation(hall, i);
    curtainWall(mass, f, 0.16, f.length - 0.16, 0.04, 4.13, { pitch: 1.27, doors: [3, 4, 5] });
    curtainWall(mass, upper, 0.18, upper.length - 0.18, 4.82, 7.46, { pitch: 1.28 });
    for (let j = 0; j <= 3; j++) {
      const u = 0.14 + (upper.length - 0.28) * j / 3;
      upper.band(u - 0.11, u + 0.11, 4.62, 7.7, 0.29, t.lintel);
    }
  }
  const cap = strip(left - 0.88, right + 0.88, 1.32, 1.54);
  const centre = width / 2;
  metalRoof(mass, cap, strip(centre - 0.11, centre + 0.11, -3.55, -3.55), 7.96, 10.26, t.patina);

  // Carry the deep eaves over the promenade on paired knee braces.
  // Keep every bearing and plinth inside the surveyed footprint.
  for (const f of [north, south]) {
    f.band(0.21, f.length - 0.21, 4.08, 4.38, -0.15, t.bronze, -0.56);
    for (const x of [0.51, 6.43, left, right, width - 6.43, width - 0.51]) {
      const u = x * f.length / width;
      f.band(u - 0.31, u + 0.31, 0, 0.72, -0.06, t.stone, -0.68);
      f.band(u - 0.35, u + 0.35, 0.72, 0.86, -0.02, t.lintel, -0.72);
      f.band(u - 0.19, u + 0.19, 0.86, 4.11, -0.16, t.bronze, -0.54);
      for (const dir of [-1, 1]) {
        const brace = x => f.rect(x - 0.12, x + 0.12, -0.21, -0.49);
        const tip = u + dir * 1.22;
        if (tip > 0 && tip < f.length) mass.loft(brace(u), brace(tip), 2.98, 4.11, t.bronze);
      }
    }
  }
}

// The drop-off follows the south carriageway, bowing into the apron
// in front of the portal. End the kerb at grade on both approaches.
export function marketCourt(mass, { plan, quay: court }, paving, flags, asphalt) {
  stageCourt(court, flags);
  paving.shape([[-76, 983], [38, 971], [82, 967], [108, 985], [109, 1071],
    [138, 1071], [138, 1086], [61, 1090], [55, 1095], [-18, 1089], [-25, 1081],
    [-52, 1079], [-59, 1085], [-82, 1083], [-82, 1049], [-67, 1049], [-67, 1026],
    [-67, 997], [-76, 997]]);
  const { point, length } = edgeFrame([-71.7, 976.9], [39.1, 966.8]);
  // Keep the surveyed through sidewalk as the island. Complete
  // the west turn before its tip, leaving a full lane on its south.
  const intervals = 56;
  // Past the island, merge onto the next surveyed leg. Turn tangent
  // to both kerbs and carry the full lane width past the refuge nose.
  // Meet the existing Atlantic crossing curb at its west end. Its
  // first stones used to run through the last part of the turn.
  const exit = edgeFrame([39.7, 970.5], [55.58, 968.26]);
  const merge = 47, finish = intervals + 5;
  const entrance = edgeFrame(plan[3], plan[4]);
  const mid = entrance.length / 2;
  const [gx, gz] = entrance.point(mid), [x0, z0] = point(0), [x1, z1] = point(1);
  // Project the portal onto the through lane. The end of the boarding
  // bay is tangent to the straight before the full width of the ramp.
  const ramp = ((gx - x0) * (x1 - x0) + (gz - z0) * (z1 - z0)) * intervals / length;
  const half = 2.62 * intervals / length;
  const roadHalf = 3.75, pullIn = 10.7, turnStart = merge * length / intervals;
  const startTurn = point(turnStart, -roadHalf - pullIn), endTurn = exit.point(0);
  const lead = point(turnStart + 9.4, -roadHalf - pullIn), tail = exit.point(-7.2);
  // Start at the lowered Granby landing. Turn off the through road
  // before the refuge nose and meet the boarding edge tangentially.
  const mouth = -3.2, straight = 6.6;
  const start = [-77.92, 981.64], end = straight * length / intervals;
  const curve = (a, b, c, d, u) => {
    const v = 1 - u;
    return a.map((x, k) => x * v ** 3 + 3 * u * v * (v * b[k] + u * c[k]) + d[k] * u ** 3);
  };
  const bend = i => {
    if (i >= merge) return curve(startTurn, lead, tail, endTurn, (i - merge) / (finish - merge));
    if (i < straight) {
      return curve(start, [-70.04, 980.92], point(end - 8.6, -roadHalf - pullIn),
        point(end, -roadHalf - pullIn), (i - mouth) / (straight - mouth));
    }
    const u = i * length / intervals;
    // Bow the boarding edge towards the market on a single curve.
    // The tangent returns to the road bearing before either ramp.
    const bow = 9 * length / intervals + 2.4;
    const stop = (ramp - half) * length / intervals - 3.5;
    const phase = Math.max(0, Math.min(1, (u - bow) / (stop - bow)));
    const bay = 2.16 * Math.sin(Math.PI * phase) ** 2;
    return point(u, -roadHalf - pullIn - bay);
  };
  const station = i => {
    const [x, z] = bend(i);
    const [a, b] = bend(Math.max(mouth, i - 0.05)), [u, v] = bend(Math.min(finish, i + 0.05));
    const span = Math.hypot(u - a, v - b);
    return d => [x - d * (v - b) / span, z + d * (u - a) / span];
  };
  // Sample the asphalt and kerb at the same stations, including
  // both edges of the skew crossing and the tangent at the merge.
  const run = (a, b, step = 1) => {
    const n = Math.ceil((b - a) / step);
    return Array.from({ length: n + 1 }, (_, j) => station(a + (b - a) * j / n));
  };
  // The diagonal park walk ends on this bend. Drop the entire
  // return opposite its rounded end, including both gutter shoulders.
  const entry = run(mouth, 2.05, 0.5), parkCut = run(2.05, 4.6, 0.5), turnOut = run(4.6, 7, 0.5);
  const approach = [...entry.slice(0, -1), ...parkCut, ...turnOut.slice(1)];
  const boarding = run(9, ramp - half, 0.5);
  const departure = [...run(ramp + half, merge).slice(0, -1), ...run(merge, finish, 0.5)];
  const stops = [...approach, ...boarding, ...departure];
  for (const bank of [entry, turnOut]) sidewalkCurb(mass, bank, 0.32);
  // Cover the rounded brick end with a flush concrete apron. The
  // two outside corners meet the curb exactly at its dropped ends.
  const apron = parkCut.map((at, j) => at(-1.04 * Math.sin(Math.PI * j / (parkCut.length - 1)) ** 2));
  flags.shape([...apron, station(4.14)(2.86), station(2.19)(2.86)]);
  sidewalkCurb(mass, boarding, 0.32);
  sidewalkCurb(mass, departure, 0.32, true, false);

  // Two low grass panels between the turn and the bridge. Follow the
  // actual turning kerb on the west and leave the Atlantic walk open
  // from the crossing through to the five-metre market promenade.
  const verge = ring => {
    const inner = setback(ring, 0.23);
    // Let the clipped grass rise gently from the darker cut edge.
    const crown = setback(inner, 0.34);
    mass.block(ring, { top: 0.082, tone: t.cornice, roof: t.lintel, edges: false });
    mass.loft(inner, crown, 0.083, 0.14, leafTints[1]);
    mass.block(crown, { base: 0.081, top: 0.14, tone: leafTints[1], roof: leafTints[3], edges: false });
  };
  const turnEdge = run(merge + 5, finish, 0.5).map(at => at(1.14));
  verge([...turnEdge, exit.point(12.8, -1.14), [53.42, 970.35], [53.94, 971.21],
    [54.04, 981.2], [53.55, 982.22], [52.66, 982.64], [33.51, 983.38],
    [31.66, 983.05], [30.41, 981.96], [29.99, 980.91]]);
  verge([[61.42, 970.47], [61.85, 969.55], [62.82, 969.1], [73.43, 968.6],
    [76.14, 968.99], [77.88, 970.44], [79.46, 971.95], [79.61, 972.76],
    [79.08, 973.41], [62.89, 981.51], [61.94, 981.37], [61.52, 980.47]]);
  // Turn the stone landing into the main path. The two edges splay
  // around the grass instead of ending in the middle of the brick.
  flags.shape([[56.2, 981.54], [59.8, 981.54], [60.33, 982.97], [63.1, 985.44],
    [52.86, 985.68], [55.65, 983.14]]);

  // Carry the road edge back to the lowered Granby crossing. The
  // enlarged brick shoulder follows the kerb into the turning lane.
  paving.shape([...approach.map(at => at(0)), [-57, 997], [-79.64, 995], [-78, 982]]);
  asphalt.shape([...stops.map(at => at(0)), exit.point(0, 0.82), [-77.92, 980.34]]);
  // The crossing lands on a skew walk. Splay its end into the
  // brick-bordered promenade instead of stopping short of the turn.
  flags.shape([[-82.96, 989.8], [-79.04, 990.2], [-78.44, 993.88], [-84.14, 993.1]]);
  // The refuge sits at a slight angle to the lane. Follow the two
  // ends of the mapped walk and ease both noses around its end caps.
  const refuge = edgeFrame(...marketRefuge);
  const radius = 2.07;
  const nose = (u, sign) => Array.from({ length: 13 }, (_, i) => d => {
    const angle = Math.PI * i / 12;
    // Keep the west cap short at the turn. Lengthen the downstream
    // nose along the merge without narrowing the walk on the island.
    const reach = sign < 0 ? 1.22 : 2.85;
    return refuge.point(u + sign * (reach - d) * Math.sin(angle),
      sign * (radius - d) * Math.cos(angle));
  });
  const west = nose(0, -1), east = nose(refuge.length, 1);
  const cuts = [[8, 1], [ramp, half]].map(([i, width]) => {
    const [x, z] = bend(i);
    const [a, b] = refuge.point(0), [u, v] = refuge.point(1);
    const centre = (x - a) * (u - a) + (z - b) * (v - b);
    // Carry the stripes to the lowered side of the island, keeping
    // the full width of the scored walk clear between the cuts.
    const span = width * length / intervals;
    flags.stripes([refuge.point(centre, -radius - 0.1), station(i)(-0.2)], 2 * span - 0.72, 0.4, 0.38);
    // Carry the crossing width to the through walk at grade.
    const l = station(i - width), r = station(i + width);
    const flare = i === 8 ? 0.42 : 0;
    flags.shape([l(0), r(0), r(2.62), station(i + width + flare)(5.36),
      station(i - width - flare)(5.36), l(2.62)]);
    const opening = span + 0.06;
    return [-opening, opening].map(offset => d => refuge.point(centre + offset, d - radius));
  });
  const rim = [...west, ...east];
  flags.shape(rim.map(f => f(0.22)));
  sidewalkCurb(mass, [cuts[0][0], ...west, ...east, cuts[1][1]], 0.28);
  sidewalkCurb(mass, [cuts[1][0], cuts[0][1]], 0.28);
  flags.ribbon([...rim, west[0]].map(f => f(0)), 0.47, false);
  // Let the drainage pan turn with both elliptical noses, then
  // taper it out before the dropped kerbs on the straight runs.
  for (const cap of [west, east]) {
    const channel = cap.map((at, i) => d => at(-d * (0.12 + 0.88 * Math.sin(Math.PI * i / (cap.length - 1)))));
    for (let i = 1; i < channel.length; i++) {
      const a = channel[i - 1], b = channel[i];
      const section = (l, r) => [a(l), b(l), b(r), a(r)];
      const pan = section(0.48, 0);
      mass.loft(pan, pan, 0, 0.008, t.roofs[1], { cap: true });
      mass.loft(section(0.21, 0), section(0.04, 0), 0.008, 0.036, t.cornice, { cap: true });
      mass.loft(section(0.48, 0.32), section(0.48, 0.45), 0.008, 0.019, t.roofs[0], { cap: true });
    }
  }
  // Keep the wide concrete pan at the diagonal walk, then narrow
  // the gutter along the bay. Taper to asphalt at each crossing.
  for (const [kerb, width] of [[entry, 0.77], [turnOut, 0.48], [boarding, 0.48], [departure, 0.42]]) {
    const pan = kerb.map((at, i) => {
      const u = i / (kerb.length - 1);
      const flare = Math.min(1, u * 4, (1 - u) * 4);
      const reach = width * flare * flare * (3 - 2 * flare);
      return d => at(-reach * d);
    });
    flags.shape([...kerb.map(at => at(0.04)), ...pan.map(at => at(1)).reverse()]);
    // Fold the concrete down to the asphalt. Stop the raised edge
    // one station before each ramp, leaving the crossing at grade.
    for (let i = 2; i < pan.length - 1; i++) {
      const a = pan[i - 1], b = pan[i];
      const strip = d => [a(0), a(d), b(d), b(0)];
      mass.loft(strip(1), strip(0.13), 0.004, 0.042, t.cornice, { cap: true });
    }
  }
  // Keep the edge bands separate across the ramps. Let the
  // apron widen gradually between the loading edge and the through walk.
  for (const kerb of [entry, turnOut, boarding, departure]) flags.ribbon(kerb.map(at => at(0.5)), 0.43, false);
  const depth = 4.71;
  flags.ribbon(boarding.map(at => at(depth)), 0.32, false);
  // Divide the boarding apron into complete bays between the landings.
  const baySpan = ramp - half - 9;
  const bays = Math.round(baySpan * length / intervals / 6);
  const pitch = baySpan / bays;
  for (let j = 1; j < bays; j++) {
    const at = station(9 + j * pitch);
    flags.ribbon([at(0.65), at(depth)], 0.17, false);
  }
  const border = setback(plan, -1.46);
  flags.ribbon([...border, border[0]], 0.43, false);
  // A flush fan turns from the skew crossing into both pairs of
  // doors. End the outer joints on the brick returns of the portal.
  const gateLanding = side => {
    const at = station(ramp + side * half);
    const u = mid + side * 4.86;
    return Array.from({ length: 13 }, (_, j) =>
      curve(at(5.3), at(8.1), entrance.point(u, 9), entrance.point(u, 3.8), j / 12))
      .concat([entrance.point(u, 0)]);
  };
  flags.shape([...gateLanding(-1), ...gateLanding(1).reverse()]);
  for (const side of [-1, 1]) {
    const u = mid + side * (gate.half + 0.41);
    const joint = ramp + side * (half + pitch);
    const at = station(joint);
    if (side > 0) flags.ribbon(run(ramp + half, joint).map(f => f(depth)), 0.32, false);
    flags.ribbon([at(depth), entrance.point(u, 1.46)], 0.32, false);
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
  // Broaden the threshold across the full door bank and turn a
  // second flush landing south to meet the diagonal cafe walk.
  flags.shape([at(17.6, 0), at(24.4, 0), at(24.4, 5.1), at(22.68, 8.1),
    at(19.32, 8.1), at(17.6, 5.1)]);
  flags.ribbon([at(21, 7.9), at(21, 32.45)], 3.36, false);
  const link = [at(19.32, 15.5), at(19.32, 19.4), at(14.6, 19.4),
    [-58.51, 1033.94], [-55.36, 1036.48], at(13.1, 15.5)];
  flags.shape(link);
  // The stair lands directly on the brick court. Sweep the two
  // stone sides into the cafe link without a kerb across either path.
  const stairFan = side => Array.from({ length: 13 }, (_, j) =>
    curve(at(11.8 + side * 2.68, 2.74), at(11.8 + side * 2.68, 8.3),
      at(14.86 + side * 1.82, 10.46), at(14.86 + side * 1.82, 15.64), j / 12));
  const leftFan = stairFan(-1), rightFan = stairFan(1);
  flags.shape([at(9.12, 0), at(14.48, 0), rightFan[0], leftFan[0]]);
  for (const line of [leftFan, rightFan]) flags.ribbon(line, 0.34, false);
  flags.ribbon([at(6, 1.46), at(6, 5.1), leftFan[2]], 0.32, false);
  flags.ribbon([rightFan[2], at(17.6, 5.1), at(17.6, 1.46)], 0.32, false);
  flags.ribbon([at(24.4, 1.46), at(24.4, 5.1), at(36, 5.1), at(36, 1.46)], .29, false);
  flags.ribbon([at(31.2, 1.46), at(31.2, 5.1)], .24, false);
  // Branch from the surveyed cafe walk to the recessed hall.
  // Fan the brick approach out to the north doors and return a flush
  // stone margin along the two wings. Leave the quay path continuous.
  const hall = edgeFrame([-79.66, 1051.53], [-44.74, 1052.22]);
  const sill = (u, d) => hall.point(hall.length / 2 + u, d);
  const fork = [-67.53, 1025.94];
  const approachEdge = side => Array.from({ length: 17 }, (_, j) => {
    const t = j / 16, v = 1 - t;
    const a = sill(side * 3.54, 0), b = sill(side * 2.24, 11);
    return a.map((x, k) => v ** 2 * x + 2 * v * t * b[k] + t ** 2 * (fork[k] + (k ? 0 : side * 1.95)));
  });
  const left = approachEdge(-1), right = approachEdge(1);
  flags.shape([sill(-3.54, -2.54), ...left.slice(0, 5), ...right.slice(0, 5).reverse(), sill(3.54, -2.54)]);
  for (const edge of [left, right]) flags.ribbon(edge, 0.4, false);
  flags.ribbon([sill(-16, 1.28), sill(16, 1.28)], 0.36, false);
  flags.shape([[-46.42, 1057.3], [-40, 1056.7], [-39.4, 1062.2], [-46.58, 1061.6]]);
  flags.shape([[-66, 1065.07], [-58.8, 1064.36], [-58.8, 1067.85],
    [-56, 1071.8], [-65, 1078.9], [-66, 1068.56]]);

  // Flare the apron from the double doors to the east walk.
  // Turn two flush stone courses north to the bridge entrance.
  const eastWall = edgeFrame(plan[8], plan[9]);
  const { start: doorStart, end: doorEnd } = eastDoors;
  const stair = (u, d) => eastWall.point(eastStair + u, d);
  // Keep the full crossing throat flush. Sweep the paving from the
  // shop doors around the timber wall to the foot of the new stair.
  flags.shape([eastWall.point(doorStart), eastWall.point(doorEnd), eastWall.point(doorEnd, 3.8),
    [85.8, 1031.6], [97.3, 1031.6], [97.3, 1027.4], [93.1, 1027.4],
    [89.6, 1025.8], [87.7, 1015.6], eastWall.point(doorStart, 4.6)]);
  flags.shape([stair(-2.68, 0), stair(2.68, 0), stair(3.19, 3.7), stair(-3.19, 3.7)]);
  const splay = side => Array.from({ length: 13 }, (_, j) =>
    curve(stair(side * 3.19, 3.7), stair(side * 3.86, 8.6),
      [86.9, 1042.9 + side * 3.1], [90.32, 1042.9 + side * 3.1], j / 12));
  for (const side of [-1, 1]) flags.ribbon(splay(side), 0.42, false);
  flags.ribbon([stair(-3.19, 3.7), stair(-6.5, 3.7), eastWall.point(doorEnd, 3.8)], 0.42, false);
  const bridge = edgeFrame(plan[6], plan[7]);
  for (const d of [4.3, 7.7]) {
    flags.ribbon([eastWall.point(doorStart, d), eastWall.point(-1.8, d),
      bridge.point(bridge.length + 2.1, d), bridge.point(bridge.length - 4, d)], .42, false);
  }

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

  // Flare the stair apron into the two angled legs of the quay.
  // Stop the stone at the inland edge of the through paving. The
  // clipped west return follows the front of the raised dining court.
  const { point: step, length: wing } = edgeFrame(plan[10], plan[11]);
  const bay = wing / 5;
  const foot = [step(bay, 0), step(bay - 0.6, 2.4), step(bay - 1.7, 6.5), step(bay - 1.7, 13.12)];
  const returnEdge = [step(2 * bay, 0), step(2 * bay + 0.6, 2.4),
    step(2 * bay + 1.7, 6.5), step(2 * bay + 1.7, 14.02)];
  // Run the outer course through to the landing on the river face.
  flags.ribbon([stair(3.19, 3.7), eastWall.point(48.6, 3.7),
    [79.1, 1056.2], [69.7, 1064.5], [65.7, 1066.2], foot[2]], 0.42, false);
  flags.shape([foot[0], returnEdge[0], returnEdge[1], foot[1]]);
  flags.shape([foot[3], returnEdge[3], step(2 * bay + 1.7, 11.96), step(bay - 1.7, 11.44)]);
  for (const edge of [foot, returnEdge]) flags.ribbon(edge.slice(1), 0.42, false);
  // Lay a fan of brick bays between the central stairs and the bend
  // in the river walk. The radial stone courses are flush throughout.
  const { point: quay, length: span } = edgeFrame(plan[13], plan[14]);
  flags.shape([quay(span / 2 - 4.4), quay(span / 2 + 4.4),
    quay(span / 2 + 4.4, 4.34), quay(span / 2, 3.7), quay(span / 2 - 4.4, 4.34)]);
  const fan = (r, angle) => quay(span / 2 + r * Math.sin(angle), 17.9 - r * Math.cos(angle));
  flags.ribbon([returnEdge[2], step(17.8, 9.68), step(28.4, 9.68),
    step(wing + 7.8, 4.1), fan(14.2, -Math.PI / 3.5)], 0.46, false);
  for (const radius of [4.3, 7.6, 10.9, 14.2]) {
    const arc = Array.from({ length: 25 }, (_, j) => fan(radius, (j - 12) * Math.PI / 42));
    flags.ribbon(arc, radius === 14.2 ? 0.45 : 0.19);
  }
  for (let j = -3; j <= 3; j++) {
    const angle = j * Math.PI / 10.5;
    flags.ribbon([fan(4.3, angle), fan(14.2, angle)], 0.18);
  }
}
