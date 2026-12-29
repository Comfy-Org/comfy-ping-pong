import * as THREE from 'three';
import { building } from '../plan.js';
import { FRONTAGE, planting } from '../materials.js';
import { panels } from '../props/WalkRuns.js';
import { edgeFrame } from './Frontage.js';
import { brickPanel, casting } from './parts.js';
import { stairSlab } from './PlazaSteps.js';
import { roundel } from './NorthTrim.js';
import { around, face } from './StreetFront.js';

export const academyId = 407402140;
const { lintel, cornice, precast, slate, bronze, recess, windows, stationBrick: red } = FRONTAGE;
const stucco = FRONTAGE.paint[0];
const field = new THREE.Color(stucco).lerp(new THREE.Color(FRONTAGE.silver), 0.52);
const shadow = field.clone().lerp(new THREE.Color(FRONTAGE.roofs[3]), 0.62);
const steps = 7, rise = 0.15, tread = 0.32, floor = steps * rise;
const deck = 15.75, foot = deck + steps * tread, span = 5.66;
const columnPitch = 2.54;
const wallEnd = 12.3, doorInset = 0.18, pier = .54;

const rect = (x, z, a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];

// Virginia DHR, Norfolk Academy, side elevation and portico photographs.
// The upper sash slides behind the lower one. Keep the fine bronze
// grid on the tall lights, clear of the overlapping red meeting rails.
function academySash(mass, { panel, band, point, rect }, glass, x, sill, head, lower) {
  const l = x - 0.65, r = x + 0.65, mid = (sill + head) / 2;
  panel(l - 0.025, r + 0.025, sill - 0.036, head + 0.024, recess, 0.012);
  for (const upper of [false, true]) {
    const base = upper ? mid : sill, top = upper ? head : mid;
    const depth = upper ? 0.054 : 0.096;
    const a = base + (upper ? 0.043 : 0.084), b = top - (upper ? 0.065 : 0.043);
    glass.panel(point(l + 0.064), point(r - 0.064), a, b,
      upper ? windows[0] : windows[2], depth, upper ? FRONTAGE.sky : windows[3]);
    for (const u of [l, r - 0.064]) band(u, u + 0.064, base, top, depth + 0.028, red, 0.015);
    band(l + 0.064, r - 0.064, base, a, depth + 0.028, red, 0.015);
    band(l + 0.064, r - 0.064, b, top, depth + 0.028, red, 0.015);
    if (lower) {
      const y = (a + b) / 2;
      for (const u of [x - 0.195, x + 0.195]) {
        band(u - 0.013, u + 0.013, a, b, depth + 0.021, bronze, depth - 0.004);
      }
      band(l + 0.064, r - 0.064, y - 0.014, y + 0.014, depth + 0.025, bronze, depth);
    }
  }
  for (const u of [l - 0.025, r - 0.018]) band(u, u + 0.043, sill, head, 0.151, red, 0.012);
  band(l, r, mid - 0.039, mid + 0.01, 0.146, red, 0.121);
  // Pitch the stone out past the stucco, with a drip below the nose.
  const nose = lower ? 0.288 : 0.251;
  const cut = d => rect(l - 0.083, r + 0.083, d, 0.01);
  band(l - 0.056, r + 0.056, sill - 0.136, sill - 0.112, nose - 0.03, cornice);
  mass.loft(cut(nose), cut(nose), sill - 0.112, sill - 0.049, stucco, { soffit: true });
  mass.loft(cut(nose), cut(0.14), sill - 0.049, sill, stucco, { cap: true });
}

// A shallow blind panel separates each pair of red sashes. Pitch the
// wash out to the wall and turn the reveals in under the upper sill.
function blindPanel(mass, { point, rect, panel }, a, b) {
  const bottom = 4.88, top = 5.92;
  const section = depth => rect(a, b, depth, 0);
  mass.loft(section(.19), section(.045), bottom, bottom + .035, field, { cap: true });
  mass.panel(point(a, .19), point(a + .034, .045), bottom, top, field, 0, shadow);
  mass.panel(point(b - .034, .045), point(b, .19), bottom, top, field, 0, shadow);
  panel(a, b, bottom + .035, top - .11, field, .045, shadow);
  panel(a, b, top - .11, top, shadow, .045, FRONTAGE.roofs[1]);
  mass.loft(section(.045), section(.19), top - .036, top, shadow);
}

// The same five courses turn the two corners below each pediment.
// Each projection is measured from the shaft face on that elevation.
const capital = [
  [7.98, 8.04, 0.03, cornice], [8.04, 8.12, 0.06, lintel],
  [8.12, 8.22, 0.03, stucco], [8.22, 8.3, 0.1, lintel],
  [8.3, 8.36, 0.12, stucco],
];

function sideWall(mass, f, glass) {
  const { band, panel, length, rect } = f;
  const pitch = (length - 2 * pier) / 8;
  for (let i = 0; i <= 8; i++) {
    const p = pier + i * pitch;
    // The pilasters finish flush with the architrave. Ease the two
    // leading arrises and shade the returns beside the recessed bays.
    const l = p - pier, r = p + pier;
    // At the ends the portico return carries the bevel and the cap.
    const shaft = [
      ...(i ? [f.point(l, .335), f.point(l + .025, .36)] : [f.point(l, .36)]),
      ...(i < 8 ? [f.point(r - .025, .36), f.point(r, .335)] : [f.point(r, .36)]),
      f.point(r, 0), f.point(l, 0),
    ];
    mass.block(shaft, { base: floor, top: 7.98, tone: stucco, edges: false });
    if (i) mass.panel(f.point(l, .19), f.point(l, .335), floor, 7.98, field, .004, shadow);
    if (i < 8) mass.panel(f.point(r, .335), f.point(r, .19), floor, 7.98, field, .004, shadow);
    for (const [y, h, over, tone] of capital) {
      band(Math.max(0, l - over), Math.min(length, r + over), y, h, 0.36 + over, tone);
    }
    if (i === 8) break;
    const u = p + pitch / 2;
    // One continuous reveal, with two short spandrels defining the
    // blind panel. The upper light sits tight to the architrave.
    const a = u - 0.675, b = u + 0.675;
    const lower = [2.11, 4.56], upper = [6.19, 7.94], head = upper[1] + .024;
    band(p + pier, a, floor, head, 0.19, field);
    band(b, p + pitch - pier, floor, head, 0.19, field);
    for (const [lo, hi] of [[floor, lower[0] - 0.036], [lower[1] + 0.024, 4.88],
      [5.92, upper[0] - 0.036]]) {
      band(a, b, lo, hi, 0.19, field);
    }
    blindPanel(mass, f, a, b);
    // Carry the shadow of the architrave down to the upper frame.
    panel(p + pier, p + pitch - pier, head, 8.36, field, .19, shadow);
    band(a, b, head, head + .018, .186, shadow);
    academySash(mass, f, glass, u, ...lower, true);
    academySash(mass, f, glass, u, ...upper, false);
    // Jointed water table and a narrow drip over the basement.
    const course = d => rect(p + .008, p + pitch - .008, d, .18);
    mass.loft(course(.55), course(.55), floor - .155, floor - .035, stucco);
    mass.loft(course(.55), course(.46), floor - .035, floor, lintel, { cap: true });
    band(p, p + pitch, floor - 0.19, floor - 0.155, 0.531, cornice, 0.445);
    // Recess the basement lights behind the face of the plinth. The
    // jambs carry the water table, with a pitched sill below each grille.
    const left = i === 0 ? 0 : p, right = i === 7 ? length : p + pitch;
    band(left, a, 0.43, floor - 0.17, 0.46, stucco, 0.3);
    band(b, right, 0.43, floor - 0.17, 0.46, stucco, 0.3);
    mass.loft(rect(a, b, 0.49, 0.3), rect(a, b, 0.35, 0.3), 0.43, 0.47, cornice, { cap: true });
    band(a, b, 0.85, floor - 0.17, 0.46, stucco, 0.3);
    panel(a, b, 0.47, 0.85, FRONTAGE.tires, 0.31, recess);
    for (let j = 0; j <= 6; j++) {
      const t = a + j * (b - a) / 6;
      band(t - 0.018, t + 0.018, 0.47, 0.85, 0.379, red, 0.345);
    }
    for (const y of [0.47, 0.643, 0.819]) band(a, b, y, y + 0.031, 0.39, red, 0.354);
  }
}

// The folded shutters stand proud of the stucco, while the working pair
// sits behind it. Turn the hardware in the local frame of each portico.
function doorHardware(mass, f, c, side, stile, shutter) {
  const { point, band, rect } = f;
  const pull = c + side * 0.072, hinge = c + side * 1.215;
  const oval = (x, d, w, r) => Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5;
    return point(x + w * Math.sin(a), d + r * Math.cos(a));
  });
  // A bevelled backplate bears on the meeting stile. Roll the ends
  // of the brass grip back to the two bosses instead of a square bar.
  const plate = w => rect(pull - w, pull + w, stile + 0.008, stile);
  mass.loft(plate(0.022), plate(0.043), 1.901, 1.935, bronze, { soffit: true });
  mass.loft(plate(0.043), plate(0.043), 1.935, 2.435, bronze);
  mass.loft(plate(0.043), plate(0.022), 2.435, 2.469, bronze, { cap: true });
  for (const y of [2.005, 2.365]) {
    roundel(mass, f, pull, y, 0.035, stile + 0.017, FRONTAGE.stone, 12);
    roundel(mass, f, pull, y, 0.027, stile + 0.027, bronze, 12);
  }
  const cuts = [[1.985, 0.053, 0.03], [2.003, 0.061, 0.039],
    [2.025, 0.086, 0.021], [2.052, 0.095, 0.018], [2.185, 0.1, 0.018],
    [2.318, 0.095, 0.018], [2.345, 0.086, 0.021], [2.367, 0.061, 0.039], [2.385, 0.053, 0.03]];
  const grip = ([, d, r]) => oval(pull, stile + d, 0.018, r);
  for (let i = 1; i < cuts.length; i++) {
    mass.loft(grip(cuts[i - 1]), grip(cuts[i]), cuts[i - 1][0], cuts[i][0], FRONTAGE.shop,
      { soffit: i === 1, cap: i === cuts.length - 1 });
  }

  // Offset straps reach from the jamb around the open shutter.
  // The two leaves of each hinge alternate on the same vertical pin.
  for (const y of [1.45, 2.65, 3.86]) {
    const pin = oval(hinge, shutter + 0.014, 0.013, 0.013);
    mass.block(pin, { base: y - 0.077, top: y + 0.077, tone: FRONTAGE.tires, edges: false, soffit: true });
    for (const j of [-1, 0, 1]) {
      const h = y + j * 0.048;
      const sleeve = oval(hinge, shutter + 0.014, 0.021, 0.021);
      mass.block(sleeve, { base: h - 0.022, top: h + 0.022, tone: bronze, edges: false, soffit: true });
    }
    band(hinge - 0.012, hinge + 0.012, y - 0.063, y + 0.063, shutter, bronze, 0.013);
    const end = hinge + side * 0.117;
    band(Math.min(hinge, end), Math.max(hinge, end), y - 0.02, y + 0.02, shutter + 0.017, bronze, shutter);
  }
}

// The pilasters behind each portico line up with the free-standing
// columns. Sink the wall between them to keep the folded leaves on
// their original plane. The outer pair wraps the garden elevation.
function porticoWall(mass, { point, length, band, panel }, opening) {
  const c = length / 2, inset = -0.09;
  const backing = (l, r, base) => {
    band(l, r, base, 8.36, inset, field, -doorInset);
    panel(l, r, 7.84, 8.36, field, inset + 0.003, shadow);
  };
  backing(0, c - opening, floor);
  backing(c - opening, c + opening, 7.03);
  backing(c + opening, length, floor);

  for (const side of [-1, 1]) {
    const at = x => c + side * x;
    const course = (a, b) => side < 0 ? [at(b), at(a)] : [at(a), at(b)];
    // Close the recess against the end of the garden wall. The
    // projecting corner then meets both faces on the same plane.
    band(...course(2.5 * columnPitch - pier, c), floor, 8.36, 0, stucco, inset);
    for (const [i, depth] of [0, 0.05, 0.18].entries()) {
      const axis = (i + 0.5) * columnPitch;
      const a = i === 0 ? opening : axis - pier;
      const b = i === 2 ? c + 0.36 : axis + pier;
      const [l, r] = course(a, b);
      const back = i === 2 ? 0 : inset;
      const bevel = 0.018;
      const shaft = [point(l, depth - bevel), point(l + bevel, depth),
        point(r - bevel, depth), point(r, depth - bevel), point(r, back), point(l, back)];
      mass.block(shaft, { base: floor, top: 7.98, tone: stucco, edges: false });
      for (const [y, h, over, tone] of capital) {
        band(l - over, r + over, y, h, depth + over, tone, back);
      }
    }
  }
}

function entrance(mass, f) {
  const { length, band, point } = f;
  const c = length / 2;
  // The return leaves fold against the stucco. Only the central pair
  // and the panels above them sit back in the full-height opening.
  const back = -doorInset;
  porticoWall(mass, f, 1.23);
  band(c - 1.23, c + 1.23, floor, 7.03, back + 0.012, bronze, back);
  band(c - 1.23, c + 1.23, 6.97, 7.03, -0.016, red, back);
  band(c - 1.23, c + 1.23, 4.18, 4.28, -0.028, red, back);
  const paint = new THREE.Color(red).lerp(new THREE.Color(FRONTAGE.awnings[0]), 0.42);
  const leaf = (x, y, h, depth) => {
    const l = x - 0.573, r = x + 0.573;
    band(l, r, y, h, depth, red, depth - 0.066);
    for (const a of [l, r - 0.106]) band(a, a + 0.106, y, h, depth + 0.044, red, depth);
    for (const a of [y, (y + h) / 2 - 0.06, h - 0.12]) {
      band(l + 0.106, r - 0.106, a, a + 0.12, depth + 0.043, red, depth);
    }
    // Each horizontal cut retains the previous mouldings at its ends.
    // Only the centre span slopes up to the next cut, so the narrow
    // bead and the broad bevel meet in a mitre at all four corners.
    const profile = [[0.009, 0.004], [0.024, 0.04], [0.037, 0.012], [0.089, 0.031]];
    const section = (i, start = false) => {
      const half = profile.slice(0, i + 1);
      // Start just along the bevel to give the tip a nonzero normal.
      if (start) half[i] = half[i - 1].map((v, k) => v + (half[i][k] - v) * 0.005);
      return [...half.map(([u, v]) => point(l + 0.106 + u, depth + v)),
        ...half.reverse().map(([u, v]) => point(r - 0.106 - u, depth + v))];
    };
    for (const a of [y + 0.12, (y + h) / 2 + 0.06]) {
      const b = a + (h - y) / 2 - 0.18;
      band(l + 0.106, r - 0.106, a, b, depth + 0.004, FRONTAGE.tires, depth);
      for (let i = 1; i < profile.length; i++) {
        const j = profile[i - 1][0], k = profile[i][0];
        const outer = section(i, true), inner = section(i);
        mass.loft(outer, inner, a + j, a + k, paint);
        mass.loft(inner, outer, b - k, b - j, paint);
      }
      const middle = section(profile.length - 1), inset = profile.at(-1)[0];
      mass.loft(middle, middle, a + inset, b - inset, paint);
    }
  };
  const closed = back + 0.068, folded = 0.065;
  for (const side of [-1, 1]) {
    leaf(c + side * 0.59, floor + 0.025, 4.18, closed);
    leaf(c + side * 0.59, 4.28, 6.97, closed);
    leaf(c + side * 1.82, floor + 0.075, 4.22, folded);
    const hinge = c + side * 1.215;
    band(hinge - 0.032, hinge + 0.032, floor, 7.03, 0.016, red, back);
    doorHardware(mass, f, c, side, closed + 0.044, folded + 0.044);
  }
  band(c - 1.23, c + 1.23, floor, floor + 0.021, 0.226, slate, back);
}

// Recess the lights behind the capitals. The two small square grilles
// and the round bezels share the same line across each portico.
function porticoCeiling(mass, x, z) {
  const holes = [];
  for (const sign of [-1, 1]) {
    const u = x + sign * 13.64;
    for (let i = -2; i <= 2; i++) {
      const v = z + i * columnPitch;
      if (Math.abs(i) === 1) {
        holes.push(rect(u, v, 0.247, 0.247).reverse());
        mass.block(rect(u, v, 0.246, 0.246), { base: 8.385, top: 8.42, tone: recess, soffit: true, edges: false });
        for (let j = -5; j <= 5; j++) {
          mass.block(rect(u, v + j * 0.044, 0.245, 0.009),
            { base: 8.367, top: 8.387, tone: shadow, soffit: true, edges: false });
        }
        continue;
      }
      const ring = r => Array.from({ length: 16 }, (_, j) => {
        const a = j * Math.PI / 8;
        return [u + r * Math.cos(a), v + r * Math.sin(a)];
      });
      holes.push(ring(0.125).reverse());
      mass.block(ring(0.148), { holes: [ring(0.112).reverse()], base: 8.347, top: 8.36,
        tone: field, soffit: true, edges: false });
      mass.loft(ring(0.112).reverse(), ring(0.075).reverse(), 8.347, 8.436, recess);
      mass.block(ring(0.076), { base: 8.436, top: 8.45, tone: lintel, soffit: true, edges: false });
    }
  }
  mass.block(rect(x, z, 15.65, 7.04), { base: 8.36, top: 8.97, holes, tone: stucco, soffit: true, edges: false });
}

// The Virginia DHR side view shows the return at the eave. The deep
// raking cornice dies into the horizontal one above the column heads.
function pediments(mass, x, z, ridge) {
  const sill = 9.98, eave = 7.57, fall = (ridge - 10.09) / eave;
  const sheet = v => ridge - v * fall;
  for (const [a, b, base, top, tone] of [
    [15.71, 7.1, 8.97, 9.02, cornice],
    [15.78, 7.17, 9.02, 9.11, stucco], [15.68, 7.07, 9.11, 9.65, field],
    [15.76, 7.15, 9.65, 9.71, stucco], [15.78, 7.17, 9.71, 9.75, shadow],
    [15.99, 7.38, 9.75, 9.9, lintel], [16.04, 7.43, 9.9, 9.947, stucco],
    [16.05, 7.44, 9.947, sill, FRONTAGE.roofs[1]],
  ]) mass.block(rect(x, z, a, b), { base, top, tone, soffit: true, edges: false });

  // Cut a horizontal slice through each pair of sloping mouldings.
  // Above the mitre the two halves share one triangular crown, so
  // nothing projects through the opposite slope at the ridge.
  const layers = [
    [16.11, 0.042, slate], [16.09, 0.068, stucco], [16.04, 0.032, shadow],
    [16.065, 0.043, field], [16.035, 0.167, lintel], [15.85, 0.038, shadow],
    [15.81, 0.064, stucco],
  ];
  let peak = ridge;
  for (const [a, thickness, tone] of layers) {
    const width = thickness / fall;
    const run = Math.min(eave, (peak - sill) / fall);
    const strip = (sign, v) => rect(x, z + sign * (v - width / 2), a, width / 2);
    for (const sign of [-1, 1]) {
      mass.loft(strip(sign, run), strip(sign, width), peak - run * fall, peak - thickness,
        tone, { soffit: true });
    }
    mass.loft(rect(x, z, a, width), rect(x, z, a, 0.001), peak - thickness, peak, tone, { cap: true });
    peak -= thickness;
  }
  mass.loft(rect(x, z, 15.74, (peak - sill) / fall), rect(x, z, 15.74, 0.001), sill, peak, field);

  for (const j of [-1, 1]) {
    // Close the ends of the sloping strips with a flush fascia and
    // fold the slate-coloured drip over its outer edge.
    const edge = (a, d, w, base, top, tone) => mass.block(rect(x, z + j * d, a, w),
      { base, top, tone, edges: false, soffit: true });
    edge(16.09, 7.36, 0.2, sill, sheet(eave) - 0.042, stucco);
    edge(16.11, eave - 0.02, 0.02, 10.017, sheet(eave), slate);
    for (let i = -21; i <= 21; i++) {
      const seam = v => rect(x + i * 0.742, z + j * v, 0.014, 0.066);
      mass.loft(seam(eave - 0.066), seam(0.14), sheet(eave - 0.066) + 0.013,
        sheet(0.14) + 0.013, windows[3], { cap: true, soffit: true });
    }
    // Step the flashing with the pitch instead of burying a flat
    // block in the roof. The flue sits inside a raised stone lip.
    const stack = (a, b) => rect(x + j * 6.29, z - 3.57, a, b);
    const apron = v => rect(x + j * 6.29, z - v, 0.66, 0.095);
    mass.loft(apron(4.06), apron(3.08), sheet(4.06) + 0.026, sheet(3.08) + 0.026,
      slate, { cap: true });
    for (const [a, b, low, high, tone] of [
      [0.57, 0.42, sheet(4), 11.64, slate], [0.54, 0.39, 11.64, 12.81, stucco],
      [0.58, 0.43, 12.81, 12.86, cornice], [0.63, 0.47, 12.86, 12.94, lintel],
    ]) mass.block(stack(a, b), { base: low, top: high, tone, roof: recess, soffit: true, edges: false });
    mass.block(stack(0.63, 0.47), { holes: [stack(0.47, 0.31).reverse()],
      base: 12.94, top: 13.03, tone: lintel, edges: false });
  }
  mass.loft(rect(x, z, 16.12, 0.165), rect(x, z, 16.12, 0.095),
    ridge - 0.054, ridge + 0.03, slate, { cap: true });
}

// Smooth Doric shafts with a slight swell below mid-height. Turn the
// neck rings and rounded capital in the same skin, without internal caps.
function column() {
  const profile = [
    [0.6, floor], [0.59, 3.1], [0.55, 5.45], [0.49, 7.8],
    [0.49, 7.84], [0.514, 7.84], [0.514, 7.867], [0.498, 7.867],
    [0.498, 7.891], [0.527, 7.891], [0.527, 7.916], [0.51, 7.916],
    [0.51, 7.94], [0.563, 7.97], [0.619, 8.027], [0.651, 8.083], [0.66, 8.14],
  ];
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);
}

// Twenty arching blades per clump. Wind both sides of the bend so
// the grass reads from the steps and the walk. Each clump occupies
// exactly one 80-triangle part in the existing planting batch.
function borderGrass(seed) {
  const xyz = [], uv = [];
  for (let i = 0; i < 20; i++) {
    const angle = seed + i * 2.4, u = Math.cos(angle), v = Math.sin(angle);
    const reach = .095 + .007 * i, h = .29 - .005 * i + .041 * Math.cos(angle * 3);
    const at = (d, w, y) => [u * d - v * w, y, v * d + u * w];
    const root = at(.034, 0, 0), tip = at(reach, 0, h * (1.23 - i * .03));
    const l = at(reach * .48, -.017, h * .88), r = at(reach * .48, .017, h * .88);
    xyz.push(...root, ...l, ...r, ...tip, ...r, ...l, ...root, ...r, ...l, ...tip, ...l, ...r);
    uv.push(.5, 0, 0, .6, 1, .6, .5, 1, 1, .6, 0, .6,
      .5, 0, 1, .6, 0, .6, .5, 1, 0, .6, 1, .6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// The DHR side view has a low grassy edge below the basement lights
// and a taller evergreen at each end, behind the stone stair cheeks.
export function academyGarden(shrubs, shadows, street) {
  const { box } = building(academyId);
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  for (const sign of [-1, 1]) {
    const bed = z + sign * 8.47;
    const tuft = (u, v, a, h, b) => {
      const crown = new THREE.IcosahedronGeometry(1, 1);
      const p = crown.attributes.position;
      // Break up the silhouette without splitting coincident vertices.
      for (let i = 0; i < p.count; i++) {
        const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i);
        const k = 1 + .085 * Math.sin(8 * dx + u) * Math.cos(7 * dz + dy);
        p.setXYZ(i, dx * k, dy * k, dz * k);
      }
      shrubs.add(crown.scale(a, h, b), x + u, street + .378 + h * .62, bed + sign * v, u * 2.7);
      shadows.disc(x + u, street + .38, bed + sign * v, b * .56, b * .65, .57);
    };
    // Keep the taller clusters on the pilaster axes so the low
    // basement grilles remain visible between them.
    const pitch = (wallEnd - pier) / 4;
    for (let i = -3; i <= 3; i++) {
      const u = pitch * i;
      tuft(u - .22, -.39, .49, .31 + .09 * Math.sin(i * 3.7), .45);
      tuft(u + .21, -.26, .42, .21, .4);
    }
    for (let i = -23; i <= 23; i++) {
      const u = i * .72;
      tuft(u, .466 + .045 * Math.sin(i * 4), .56, .102 + .025 * Math.cos(i * 2), .48);
      if (Math.abs(u) > 11.7) continue; // The end shrubs cover the full bed.
      for (let j = -1; j <= 1; j++) {
        const seed = (i * 3 + j) * 1.79 + sign;
        shrubs.add(borderGrass(seed), x + u + .24 * j, street + .37, bed + sign * (.77 + .094 * Math.cos(seed)));
      }
    }
    for (const s of [-1, 1]) {
      const centre = s * 13.17;
      tuft(centre, -.11, .82, 1.41, .79);
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4 + sign;
        tuft(centre + .61 * Math.cos(a), -.1 + .57 * Math.sin(a), .43, 1.07 + .29 * Math.sin(j * 4), .45);
      }
      for (const [u, v, w, h] of [[11.7, .19, .77, .44], [12.1, -.43, .59, .65],
        [14.45, -.36, .79, .46], [15.18, .08, .68, .31], [16.3, -.34, .81, .64],
        [16.86, .36, .61, .49], [17.26, -.44, .43, .38]]) tuft(s * u, v, w, h, w * .86);
    }
  }
}

// Carry both courses and the coping around the ends of the beds.
// The short returns stop square against the stone stair cheeks.
function gardenWall(mass, stone, x, bed, sign) {
  const p = (u, v) => [x - sign * u, bed + sign * v];
  const a = p(-foot, 1.32), b = p(foot, 1.32);
  gardenRun(mass, stone, face(mass, p(-foot, -1.32), a), 2, false, true);
  gardenRun(mass, stone, face(mass, a, b), 24, true, true);
  gardenRun(mass, stone, face(mass, b, p(foot, -1.32)), 2, true, false);
}

// Split stone below the smooth coping. Leave the margins on the
// joint plane, and keep relief behind the lips of the screened weeps.
function stoneFace(stone, [a, b], y, tone, seed, weep) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 3);
  const { position, uv } = g.attributes;
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const colors = [];
  const tint = new THREE.Color(FRONTAGE.exchangeStone).lerp(tone, .14);
  for (let i = 0; i < position.count; i++) {
    const u = 1 - uv.getX(i), v = uv.getY(i);
    const rough = Math.sin(seed * 13 + i * 3.8) * Math.cos(seed + i * .97);
    const edge = u === 0 || u === 1 || v === 0 || v === 1;
    const d = edge ? 0 : (.57 + .43 * rough) * (weep ? .006 : .023);
    position.setXYZ(i, a[0] + dx * u + dz * d / length, y + v * .119, a[1] + dz * u - dx * d / length);
    // Keep the grain within one strip of the same cast stone as the steps.
    uv.setXY(i, (seed + .5) / 16 + (v - .5) * .05, seed * .37 + u * length * .4);
    const light = 1.14 + v * .27 + rough * .155;
    colors.push(tint.r * light, tint.g * light, tint.b * light);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  stone.add(g);
}

function gardenRun(mass, stone, f, caps, turnStart, turnEnd) {
  const pitch = f.length / caps, unit = pitch / 3;
  // Cut both ends on the same diagonal through the corner, including
  // the bevel. Measure the joint width perpendicular to that cut.
  const cut = (a, b, front, back, d) => {
    const left = v => f.point(turnStart && a === 0 ? d * Math.SQRT2 - v : a + d, v);
    const right = v => f.point(turnEnd && b === f.length ? b - d * Math.SQRT2 + v : b - d, v);
    return [left(front), right(front), right(back), left(back)];
  };
  const tones = [stucco, FRONTAGE.paint[5], field, lintel].map(t => new THREE.Color(stucco).lerp(new THREE.Color(t), 0.52));
  for (let row = 0; row < 2; row++) {
    const y = 0.009 + row * 0.14;
    for (let j = -row; j < caps * 3; j++) {
      const u = (j + row / 2) * unit;
      const a = Math.max(0, u), b = j === caps * 3 - 1 ? f.length : u + unit;
      const corner = (turnStart && a === 0) || (turnEnd && b === f.length);
      const depth = corner ? 0.028 : 0.024 + 0.008 * Math.cos(j * 3.7 + row);
      const course = d => cut(a, b, depth - d, -0.004, d);
      const front = course(0.004), tone = tones[(j + row * 3) % tones.length];
      const weep = !row && j % 12 === 3;
      stoneFace(stone, front, y, tone, j + row * 19, weep);
      mass.panel(front[3], front[0], y, y + .119, tone, 0);
      mass.panel(front[1], front[2], y, y + .119, tone, 0);
      mass.loft(front, course(0.012), y + 0.119, y + 0.132, tone, { cap: true });
      // Set each screened weep in a single lower stone, below the bevel.
      if (weep) {
        const mid = a + unit / 2;
        roundel(mass, f, mid, 0.071, 0.047, depth + 0.004, slate, 8);
        roundel(mass, f, mid, 0.071, 0.036, depth + 0.007, FRONTAGE.tires, 8);
        for (const y of [0.056, 0.082]) {
          f.band(mid - 0.035, mid + 0.035, y, y + 0.005, depth + 0.011, cornice, depth);
        }
      }
    }
  }
  for (let i = 0; i < caps; i++) {
    const a = pitch * i, b = i === caps - 1 ? f.length : a + pitch;
    const cap = d => cut(a, b, 0.058 - d, -0.2 + d, d);
    mass.loft(cap(0.006), cap(0.006), 0.29, 0.394, lintel, { soffit: true });
    mass.loft(cap(0.006), cap(0.016), 0.394, 0.404, lintel, { cap: true });
  }
}

// Dressed grey stone continues from the stair faces under the
// colonnade. Use the existing aggregate batch and keep the joints
// in the geometry so the tread returns stay sharp at walking height.
function portico(mass, { brick, formwork }, x, z, sign) {
  const along = d => x + sign * d;
  const tint = new THREE.Color(FRONTAGE.exchangeStone).lerp(new THREE.Color(stucco), 0.26);
  const stone = (g, u, v, tone, turn = 0) => {
    const { position, uv, color } = g.attributes;
    const rgb = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    // Take the grain from within one form board. Carry it around
    // each stair nose without printing board seams across the stone.
    const strip = (Math.round(u * 7 + v * 3) + 0.5) / 16;
    for (let i = 0; i < position.count; i++) {
      const a = uv.getX(i), b = uv.getY(i);
      const k = tone * (color ? color.getX(i) : b > 0.38 ? 1.08 : b < 0.26 ? 0.88 : 1);
      rgb.setXYZ(i, tint.r * k, tint.g * k, tint.b * k);
      if (color) uv.setXY(i, strip + a * 0.04, b + u / 8);
      else uv.setXY(i, strip + (b - 0.5) * 0.052, (position.getX(i) + v) / 7);
    }
    g.setAttribute('color', rgb);
    formwork.add(g, along(u), 0, z + v, turn);
  };
  const block = (a, b, l, r, low, high, tone) => {
    const section = (h, d) => [h, b - a - 2 * d, r - l - 2 * d, 0, 0];
    const g = casting([section(low, 0.009), section(low + 0.009, 0.003),
      section(high - 0.009, 0.003), section(high, 0.01)], 0.008, [0.62, 0.9, 1, 1.06]);
    stone(g, (a + b) / 2, (l + r) / 2, tone);
  };

  // Six full stones meet the six cuts in the landing sill. Break
  // alternate courses on half stones, with the joint bed set back
  // behind the recessed riser and the nose on the walking profile.
  const pitch = span / 3;
  for (let i = 0; i < steps; i++) {
    const h = (steps - i) * rise, u = deck + i * tread;
    mass.block(rect(along(u + tread / 2 - 0.014), z, tread / 2 - 0.014, span),
      { base: 0, top: h - 0.017, tone: recess, edges: false });
    const shift = i % 2 ? 0.5 : 0;
    for (let j = 0; j < 6 + i % 2; j++) {
      const l = Math.max(-span, (j - 3 - shift) * pitch);
      const r = Math.min(span, (j - 2 - shift) * pitch);
      const g = stairSlab(i ? -0.025 : 0, tread, h, h, rise, r - l - 0.009);
      stone(g, u, (l + r) / 2, 0.67 + 0.037 * Math.sin(j * 4 + i), sign * Math.PI / 2);
    }
  }

  // Place each shaft on one stone. Behind them the warm brick
  // field stops at the door sill and the narrow stone returns.
  const seam = 14.27;
  for (let j = 0; j < 6; j++) {
    const l = j ? (j - 3) * columnPitch : -7.2, r = j < 5 ? (j - 2) * columnPitch : 7.2;
    block(seam, deck, l, r, floor - 0.164, floor, 0.72);
  }
  const paving = brickPanel(13.36, seam - wallEnd, FRONTAGE.masonry[0]).rotateX(-Math.PI / 2);
  brick.add(paving, along((seam + wallEnd) / 2), floor, z, sign * Math.PI / 2);
  for (const side of [-1, 1]) {
    const v = side * (span + 0.74);
    block(wallEnd, seam, 6.94 * side - 0.26, 6.94 * side + 0.26, floor - 0.164, floor, 0.72);
    // Turn the coping down the stair cheeks at the level of the
    // column seats. The backing shows only in the narrow bed joints.
    mass.block(rect(along((deck + foot) / 2), z + v, (foot - deck) / 2 - 0.018, 0.729),
      { base: 0, top: floor - 0.014, tone: FRONTAGE.roofs[1], edges: false });
    const mid = (deck + foot) / 2;
    for (const [a, b] of [[deck, mid], [mid, foot]]) {
      block(a, b, v - 0.74, v + 0.74, 0, 0.432, 0.59);
      block(a, b, v - 0.74, v + 0.74, 0.432, floor - 0.17, 0.67);
      block(a, b, v - 0.762, v + 0.762, floor - 0.17, floor, 0.73);
    }
  }
}

// The survey includes the porticoes. Leave both of them open, with a
// wall only behind the colonnade and along the two raised side edges.
export function buildAcademy(mass, { box, top }, parts, glass, shadows, street) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const colliders = [];
  const wall = (u, v, a, b) => colliders.push({ name: 'wall', minX: u - a, maxX: u + a, minZ: v - b, maxZ: v + b });
  const slab = (u, v, a, b, base, top, tone) =>
    mass.block(rect(u, v, a, b), { base, top, tone, edges: false });
  slab(x, z, deck, 7.14, 0, 0.43, stucco);
  slab(x, z, wallEnd, 6.98, 0.43, floor - 0.17, stucco);
  for (const s of [-1, 1]) {
    const u = x + s * (deck + wallEnd) / 2;
    slab(u, z, (deck - wallEnd) / 2, 7.14, 0.43, floor - 0.17, stucco);
    slab(u, z, (deck - wallEnd) / 2, 7.14, floor - 0.17, floor - 0.012, FRONTAGE.roofs[1]);
  }
  slab(x, z, wallEnd, 7.2, floor - 0.17, floor, lintel);
  shadows.pad(x, street, z, deck * 2, 14.28, 0, 2.3);
  const core = rect(x, z, wallEnd - doorInset, 6.68);
  mass.block(core, { base: floor, top: 8.36, tone: field, edges: false });
  wall(x, z, 12.53, 7.04);
  around(mass, rect(x, z, wallEnd, 6.68), (f, i) => {
    if (i % 2) entrance(mass, f);
    else sideWall(mass, f, glass);
  });
  porticoCeiling(mass, x, z);
  pediments(mass, x, z, top);

  // Low planted terraces step down from the plinth to the two lawns.
  // Stop at the ends of the cheek walls, clear of the axial walks.
  const green = planting().color;
  for (const sign of [-1, 1]) {
    const bed = z + sign * 8.47;
    slab(x, bed, foot, 1.32, 0, 0.29, cornice);
    slab(x, bed, foot, 1.31, 0.29, 0.37, lintel);
    slab(x, bed, foot - 0.21, 1.13, 0.37, 0.378, green);
    gardenWall(mass, parts.formwork, x, bed, sign);
    wall(x, bed, foot, 1.32);
    shadows.pad(x, street, bed, 2 * foot, 2.64, 0, 1.12, 0.4);

    const u = x + sign * 15;
    portico(mass, parts, x, z, sign);
    for (let i = 0; i < 6; i++) {
      const v = z + (i - 2.5) * columnPitch;
      parts.stone.add(column(), u, 0, v);
      mass.block(rect(u, v, 0.69, 0.69), { base: 8.14, top: 8.36, tone: stucco, edges: false, soffit: true });
      shadows.disc(u, street + floor, v, 0.56, 0.48, 0.47);
      wall(u, v, 0.55, 0.55);
    }
    const mid = x + sign * (deck + foot) / 2;
    shadows.pad(mid, street, z, foot - deck, span * 2, 0, 0.76, 0.34);
    for (const side of [-1, 1]) {
      const v = z + side * (span + 0.74);
      wall(mid, v, (foot - deck) / 2, 0.74);
      wall(x + sign * 14, z + side * 7.07, 1.75, 0.12);
    }
  }
  function groundAt(px, pz) {
    const d = Math.abs(px - x), w = Math.abs(pz - z);
    if (d <= deck && w <= 7.2) return street + floor;
    if (d < foot && w <= span) return street + Math.ceil((foot - d) / tread) * rise;
    return 0;
  }
  return { groundAt, colliders };
}

// Carry the kerb joints into the concrete gutter. Interpolate between
// the same mitres as the curb so the outer lip closes on the bend.
export function gutter(mass, start, end, dished = false) {
  const { length } = edgeFrame(start(0), end(0));
  const count = Math.max(1, Math.round(length / 1.55));
  const at = (t, d) => {
    const [x, z] = start(-d), [u, v] = end(-d);
    return [x + t * (u - x), z + t * (v - z)];
  };
  const pan = (a, b, d, back = 0) => [at(a, d), at(b, d), at(b, back), at(a, back)];
  mass.block(pan(0, 1, 0.465), { base: 0, top: 0.005, tone: slate, roof: slate, edges: false });
  for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count, gap = 0.009 / length;
    const bed = pan(a, b, 0.437), top = pan(a + gap, b - gap, 0.429);
    if (!dished) {
      mass.loft(bed, top, 0.005, 0.013, FRONTAGE.roofs[1], { cap: true });
      continue;
    }
    // The granite at the garden has a shallow trough below the
    // inlet lips. Carry both sloping shoulders through each mitre.
    const course = (front, back) => pan(a + gap, b - gap, front, back);
    mass.loft(bed, top, 0.005, 0.011, FRONTAGE.roofs[1], { cap: true });
    mass.loft(course(0.429, 0.232), course(0.417, 0.39), 0.011, 0.019,
      FRONTAGE.roofs[3], { cap: true });
    mass.loft(course(0.124, 0), course(0.042, 0), 0.011, 0.027,
      FRONTAGE.roofs[0], { cap: true });
  }
}

// Twin castings line up with the two openings either side of the
// centre support. Seat them on the existing flared inlet apron.
export function inletGrates(mass, { band, rect }, lip = 0.386) {
  for (const left of [0.205, 0.925]) {
    const right = left + 0.61;
    mass.block(rect(left, right, lip, 0.095), {
      base: 0.018, top: 0.023, tone: FRONTAGE.tires, roof: FRONTAGE.tires, edges: false,
    });
    for (const d of [0.095, lip - 0.032]) band(left, right, 0.023, 0.036, d + 0.032, slate, d);
    for (let i = 0; i <= 8; i++) {
      const x = left + i * 0.072;
      band(x, x + 0.034, 0.023, 0.035, lip - 0.032, FRONTAGE.roofs[1], 0.127);
    }
    const centre = (0.095 + lip) / 2;
    band(left, right, 0.023, 0.032, centre + 0.0105, slate, centre - 0.0105);
  }
}

// Rise from the flush Bank crossing over the first curved stone.
// Use the gutter's radial joints through the bend and the same slab
// pitch on the straight. A battered face rolls into a pale eased crown.
export function charlotteCurb(mass, stations, dropStart = false, width = 0.3) {
  for (let i = 1; i < stations.length; i++) {
    const start = stations[i - 1], end = stations[i];
    const { length } = edgeFrame(start(0), end(0));
    const count = Math.max(1, Math.round(length / 1.55));
    const at = (t, d) => {
      const [x, z] = start(d), [u, v] = end(d);
      return [x + t * (u - x), z + t * (v - z)];
    };
    for (let j = 0; j < count; j++) {
      const foot = j / count, heel = (j + 1) / count;
      const ramp = dropStart && i === 1 && j === 0 ? 0.52 / length : 0;
      const section = (rise, face, back, gap) => {
        const a = foot + ramp * rise + gap / length, b = heel - gap / length;
        return [at(a, face), at(b, face), at(b, back), at(a, back)];
      };
      const base = section(0, 0, width, 0.006);
      const shoulder = section(0.7, 0.009, width, 0.006);
      const lip = section(0.9, 0.022, width - 0.001, 0.009);
      const crown = section(1, 0.044, width - 0.018, 0.014);
      mass.loft(base, shoulder, 0, 0.078, cornice);
      mass.loft(shoulder, lip, 0.078, 0.098, precast);
      mass.loft(lip, crown, 0.098, 0.108, lintel, { cap: true });
    }
  }
}

// The iron frame follows the granite crown, with the covers bedded
// flush in it. Align both mouths with the grates and the centre rib.
function gardenInlet(mass, { band, rect }) {
  const { tires, roofs } = FRONTAGE;
  band(.066, 1.674, .013, .079, -.026, tires, -.04);
  for (const [a, b] of [[.066, .205], [.815, .925], [1.535, 1.674]]) {
    mass.loft(rect(a, b, .095, -.026), rect(a + .012, b - .012, .043, -.026),
      .013, .079, slate);
  }
  band(.078, 1.662, .082, .092, .057, roofs[3], .04);
  const frame = d => rect(.067 + d, 1.673 - d, .057 - d, -.294 + d);
  mass.loft(frame(0), frame(.01), .079, .098, slate, { cap: true, soffit: true });
  for (const a of [.091, .877]) {
    const b = a + .772;
    const lid = d => rect(a + d, b - d, .023 - d, -.266 + d);
    mass.loft(lid(0), lid(.008), .098, .105, roofs[0]);
    const slots = [a + .09, b - .09].map(x => rect(x - .043, x + .043, -.094, -.135));
    for (const slot of slots) mass.block(slot, { base: .098, top: .105, tone: tires, roof: tires, edges: false });
    mass.block(lid(.008), {
      base: .105, top: .108, holes: slots.map(loop => loop.reverse()), tone: slate, roof: roofs[1], edges: false,
    });
  }
}

// Shared by the Academy and West Charlotte. The local frame starts
// on the left cut in the granite and faces out over the gutter.
export function pairedInlet(mass, frame) {
  const { rect, band } = frame;
  band(0, 1.74, 0, 0.005, 0.465, slate, -0.3);
  // Tie into the gutter bevel at each end and splay the two stones
  // around the iron frame. A shared centre rib seats both grates.
  const pan = d => rect(d, 1.74 - d, 0.437 - d, -0.3);
  mass.loft(pan(0), pan(0.009), 0.005, 0.013, FRONTAGE.roofs[1], { cap: true });
  band(0, 1.74, 0.012, 0.079, -0.04, slate, -0.3);
  for (const left of [true, false]) {
    const part = (a, b, d, back) => left ? rect(a, b, d, back) : rect(1.74 - b, 1.74 - a, d, back);
    mass.loft(part(0.009, 0.17, 0.428, 0), part(0.017, 0.158, 0.409, 0.014),
      0.013, 0.027, cornice, { cap: true });
    const cheek = part(0.006, 0.067, 0.038, -0.3);
    mass.loft(part(0.006, 0.12, 0.071, -0.3), cheek, 0.019, 0.084, cornice);
    mass.loft(cheek, part(0.015, 0.066, 0.008, -0.274), 0.084, 0.108, lintel, { cap: true });
  }
  for (const [l, r] of [[0.17, 0.205], [0.815, 0.925], [1.535, 1.57]]) {
    mass.loft(rect(l, r, 0.407, 0.066), rect(l + 0.005, r - 0.005, 0.401, 0.071),
      0.017, 0.034, slate, { cap: true });
  }
  band(0.17, 1.57, 0.017, 0.031, 0.407, slate, 0.386);
  gardenInlet(mass, frame);
  inletGrates(mass, frame);
}

// Joint both banks of the flags at the same points as the granite.
// Offset each station along the bisector so the joints stay closed
// as Charlotte curves away from the garden towards the boulevard.
function gardenBend({ downtown, borders }, edge, corner, kerbs, mass) {
  const angles = edge.slice(1).map(([x, z], i) => Math.atan2(z - edge[i][1], x - edge[i][0]));
  const stations = edge.map(([x, z], i) => {
    const before = angles[i - 1] ?? angles[0], after = angles[i] ?? before;
    const angle = (before + after) / 2;
    const scale = 1 / Math.cos((after - before) / 2);
    return d => [x - (d - 0.15) * scale * Math.sin(angle), z + (d - 0.15) * scale * Math.cos(angle)];
  });
  // Share the exact final radial cut with the straight pan and flags.
  stations[0] = corner.at(-1);
  charlotteCurb(mass, corner, true);
  kerbs.ribbon(edge, 0.68, false);
  borders.push({ stations, width: 0.3 });
  const run = (a, b) => {
    charlotteCurb(mass, [a, b]);
    gutter(mass, a, b, true);
  };
  for (let i = 0; i < stations.length - 1; i++) {
    const start = stations[i], end = stations[i + 1];
    if (![0, 1, 3, 7].includes(i)) {
      run(start, end);
      continue;
    }
    // Break the kerb and pan at the inlet. Square the cuts to the
    // casting, leaving the original mitres at both ends of the curve.
    const { point, length } = edgeFrame(start(0), end(0));
    // Catch the studio frontage just beyond the Bank radius. Keep a
    // full granite stone between the grate and the crossing ramp.
    const cut = i === 0 ? 1.55 : length - 2.6;
    const frame = face(mass, point(cut), point(cut + 2));
    const { point: at } = frame;
    run(start, d => at(0, -d));
    run(d => at(1.74, -d), end);
    pairedInlet(mass, frame);
  }
  // Start at the last joint of the arts centre walk. Bow the flags
  // around the signal base to meet the diagonal path beyond it.
  const points = [[141, 121.7], ...stations.slice(3, -1).map(at => at(1.5)),
    [180.34, 113.92], [182.63, 113.63], [184.9, 111.83], [187.24, 108.4]];
  const first = downtown.length;
  panels(downtown, points, 1.94);
  for (const run of downtown.slice(first)) run.promenade = true;
  return stations;
}

// Turn the south gutter of East Charlotte towards St Paul's. Leave the
// crossing at Bank and the diagonal across the boulevard at grade.
export function academyGround(avenues, kerbs, asphalt, mass, corner) {
  const { brick, walks, grass, landings, downtown } = avenues;
  // Bow the gutter outward at the glazed stair to leave the full
  // width of the Charlotte flags clear on the way to the garden.
  const edge = [corner.at(-1)(0.15), [115, 120.05], [141, 120.44], [150, 120.05],
    [156, 119.4], [162.6, 118.17], [167, 116.83], [171.2, 115.42], [177, 112.76], [182.4, 109.96]];
  const stations = gardenBend(avenues, edge, corner, kerbs, mass);
  asphalt.shape([...edge, [181.3, 108.1], [169.1, 114.51], [162, 116.76], [150, 118.5], [90.14, 118.6]]);
  walks.shape([...stations.map(at => at(0.29)), [184.15, 111.08], [185.82, 112.48],
    [183.16, 114.66], [180.41, 115.08], ...stations.slice(2, -1).reverse().map(at => at(3.08)),
    [115, 123.07], [90.14, 123.28]]);

  // Brick courts connect the two porticoes to the garden walks.
  brick.shape([[116, 122], [152, 121], [169, 116.7], [189, 107.6], [204, 121],
    [225, 149], [201, 166], [116, 165.9]]);
  grass.shape([[117, 124.6], [147, 124.03], [161, 122.63], [173.6, 118.69],
    [178.4, 116.54], [181, 115.62], [183.42, 115.17], [186.21, 113.1], [190, 110.45], [193, 111.42], [200.36, 120.62], [190.21, 128.73], [117, 129.84]]);
  grass.shape([[189, 133.27], [192, 133.23], [203.1, 124.63], [219.4, 144.52],
    [218.22, 145.84], [190.3, 145.1], [189, 143.8]]);
  grass.shape([[189.22, 151.38], [190.49, 150.08], [218.4, 150.69], [199, 163.1], [189.25, 162.88]]);
  grass.shape([[142, 133], [184.42, 132.57], [184.42, 139.1], [181.9, 141.62],
    [178.2, 141.62], [175.85, 139.29], [146.14, 139.29], [143.91, 141.52], [142, 141.52]]);
  grass.shape([[141.3, 153.73], [143.97, 153.73], [146.2, 156], [175.8, 156],
    [178.13, 153.73], [182, 153.73], [184.61, 156.34], [184.61, 162.96], [141.3, 162.5]]);
  // At the boulevard the pavement passes south of the existing tree.
  walks.ribbon([[210.15, 148.05], [226.1, 148.4]], 2.4, false);
  // Carry the garden walks to the stair sills. The long files go
  // through each junction and the branches stop on their brick edge.
  panels(downtown, [[116.46, 131.91], [190.93, 130.9], [202.24, 122.1]], 2.4);
  panels(downtown, [[186.42, 132.16], [186.55, 146.34]], 2.4);
  panels(downtown, [[186.58, 148.74], [186.8, 163.63]], 2.4);
  panels(downtown, [[180.34, 147.72], [186.56, 147.54], [210.15, 148.05]], 2.4);
  // Measure the sills from the actual stair toes, keeping the far
  // edges on the two existing path ends.
  const { box } = building(academyId);
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  for (const [end, sign] of [[141.34, -1], [180.34, 1]]) {
    const length = sign * (end - x) - foot;
    landings.push({ length, width: span * 2, files: 6,
      at: (t, d) => [end - sign * t, z + sign * d] });
  }
}
