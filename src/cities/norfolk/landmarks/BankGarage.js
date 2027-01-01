import { FRONTAGE } from '../materials.js';
import { garageDeck } from '../props/Parking.js';
import { canopyTrim, exitPair } from './BankPortals.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { precast, lintel, cornice, roofs, slate, silver, recess, tires, bronze } = FRONTAGE;
const rect = (l, r, a, b) => [[l, a], [r, a], [r, b], [l, b]];

// Twin heads on the existing ramp posts. The pole and its sleeve
// share one bolt plate, clear of the stalls and both turning aisles.
function deckLamp(mass, x, z, top) {
  const post = r => rect(x - r, x + r, z - r, z + r);
  const piece = (ring, base, end, tone) => mass.block(ring, {
    base: top + base, top: top + end, tone, edges: false, soffit: true,
  });
  piece(post(0.213), 1.1, 1.17, slate);
  mass.loft(post(0.142), post(0.104), top + 1.17, top + 1.76, silver, { cap: true });
  mass.loft(post(0.082), post(0.052), top + 1.76, top + 6.38, slate);
  piece(rect(x - 0.68, x + 0.68, z - 0.067, z + 0.067), 6.26, 6.4, slate);
  for (const u of [x - 0.91, x + 0.91]) {
    piece(rect(u - 0.36, u + 0.36, z - 0.21, z + 0.21), 6.18, 6.41, slate);
    piece(rect(u - 0.285, u + 0.285, z - 0.15, z + 0.15), 6.146, 6.18, lintel);
  }
}

// On the construction aerial the dark, low end of the ramp is at
// the tower. The south turn runs straight onto the level deck.
function upperDeck(mass, ring, top, rise) {
  const opening = rect(5, 24, 176, 242);
  mass.block(ring, { holes: [opening.slice().reverse()], base: top - 0.39, top, tone: cornice, roof: roofs[2], soffit: true });
  const grade = z => top - rise * (242 - z) / 66;
  mass.loft(rect(5, 24, 176, 180.8), rect(5, 24, 242, 242.14), top - rise, top, roofs[0]);
  // Both stall rows rake towards the aisle. The uphill-facing paint
  // follows the same grade as the deck under the wheel stops.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 5.52 : 23.48;
    const stripe = (x, z) => rect(x - 0.17, x + 0.17, z, z + 0.03);
    for (let i = 0; i <= 20; i++) {
      const z = 179 + i * 2.85, end = z + 1.81;
      mass.loft(stripe(edge - side * 0.17, z), stripe(edge - side * 5.13, end),
        grade(z) + 0.022, grade(end) + 0.022, lintel, { cap: true });
      if (i === 20) break;
      const u = edge - side * 0.91, centre = z + 1.8;
      const level = grade(centre);
      const stop = d => rect(u - 0.139 + d, u + 0.139 - d, centre - 0.865 + d, centre + 0.865 - d);
      mass.loft(stop(0), stop(0.049), level - 0.053, level + 0.143, cornice, { cap: true });
      for (const v of [centre - 0.55, centre + 0.55]) {
        mass.block(rect(u - 0.095, u + 0.095, v - 0.09, v + 0.09),
          { base: level + 0.127, top: level + 0.15, tone: lintel, edges: false });
      }
    }
  }
  for (const x of [10.96, 18.04]) {
    const stripe = z => rect(x - 0.064, x + 0.064, z, z + 0.34);
    mass.loft(stripe(176), stripe(242), top - rise + 0.026, top + 0.026, lintel, { cap: true });
  }
  for (const x of [5, 24]) {
    for (let j = 0; j < 12; j++) {
      const z = 176 + j * 6;
      const lamp = j === 1 || j === 5 || j === 9;
      if (lamp) deckLamp(mass, x, z, top);
      mass.block(rect(x - 0.27, x + 0.27, z - 0.26, z + 0.26),
        { base: top - rise, top: top + (lamp ? 1.1 : 1), tone: cornice, edges: false });
    }
    // Each precast guard stops short of the next pier. Keep the
    // safety cables continuous below the panels, including the joints.
    for (const y of [0.22, 0.431]) mass.block(rect(x - 0.02, x + 0.02, 176, 242),
      { base: top + y, top: top + y + 0.039, tone: slate, edges: false });
    for (let j = 0; j < 11; j++) {
      const z = 176 + j * 6;
      const panel = (half, end) => rect(x - half, x + half, z + end, z + 6 - end);
      mass.loft(panel(0.124, 0.26), panel(0.18, 0.18), top + 0.41, top + 0.56, cornice, { soffit: true });
      mass.loft(panel(0.18, 0.18), panel(0.18, 0.18), top + 0.56, top + 1.07, precast);
      mass.loft(panel(0.206, 0.156), panel(0.173, 0.19), top + 1.07, top + 1.13, lintel,
        { cap: true, soffit: true });
    }
    // Short striped refuges protect the end posts where the lanes turn.
    for (const sign of [-1, 1]) {
      const end = sign < 0 ? 176 : 242;
      const stripe = (a, b, c, d) => {
        const length = Math.hypot(c - a, d - b), dx = (d - b) * 0.058 / length, dz = (a - c) * 0.058 / length;
        const at = (u, v) => [x + sign * u, end + sign * v];
        mass.block([at(a + dx, b + dz), at(c + dx, d + dz), at(c - dx, d - dz), at(a - dx, b - dz)],
          { base: top, top: top + 0.024, tone: lintel, roof: lintel, edges: false });
      };
      for (const side of [-1, 1]) stripe(side * 0.73, 0.33, side * 0.36, 3.18);
      stripe(-0.36, 3.18, 0.36, 3.18);
      for (let j = 0; j < 4; j++) {
        const v = 0.45 + j * 0.61;
        stripe(-0.73 + 0.13 * (v - 0.33), v, 0.73 - 0.13 * (v + 0.21), v + 0.54);
      }
    }
  }
  // Close the drop at the north turn without blocking the lane
  // running beneath the slab. The coping returns between end posts.
  const end = face(mass, [5.27, 175.74], [23.73, 175.74]);
  for (let j = 0; j < 3; j++) {
    const left = j * end.length / 3 + 0.018, right = (j + 1) * end.length / 3 - 0.018;
    end.band(left, right, top, top + 1.01, 0, precast, -0.26);
    end.band(left, right, top + 1.01, top + 1.12, 0.04, lintel, -0.3);
  }
  // Light pours cross the long aisle at the lamp bases. Stop each
  // strip at the ramp rail and keep the existing paint above it.
  const stations = [180.7, 209.2, 237.7];
  for (const z of stations) {
    mass.block(rect(-26.91, 4.79, z - 0.73, z + 0.73),
      { base: top, top: top + 0.013, tone: cornice, roof: FRONTAGE.paint[5], edges: false });
  }
  // The long stripe and the three light bases sit in the narrow
  // spine between the paired ranks, clear of both driving lanes.
  mass.block(rect(-7.08, -6.92, 175, 243.4), { base: top, top: top + 0.023, tone: lintel, edges: false });
  for (const z of stations) {
    mass.loft(rect(-7.32, -6.68, z - 0.32, z + 0.32), rect(-7.26, -6.74, z - 0.26, z + 0.26),
      top, top + 1.1, cornice, { cap: true });
    deckLamp(mass, -7, z, top);
  }
  garageDeck(mass, top);
}

// Recess the lower aisle behind the screen. The central column carries
// a transverse beam with a shielded strip either side of the bearing.
function lowerAisle(mass, { band, panel, rect }, l, r) {
  const mid = (l + r) / 2;
  for (const a of [l, mid]) {
    const span = mid - l, x = a + span / 2;
    // Reveal the pour joints and let the wall fall into shadow
    // towards the beam. These faces share the existing massing batch.
    for (const u of [a, x]) {
      panel(u + 0.017, u + span / 2 - 0.017, 1.29, 3.92, FRONTAGE.windows[3], -4.66, tires);
    }
    band(x - 1.14, x + 1.14, 3.41, 3.51, -2.57, slate, -3.09);
    mass.loft(rect(x - 1.02, x + 1.02, -2.64, -3.02), rect(x - 1.09, x + 1.09, -2.59, -3.07),
      3.345, 3.41, lintel, { soffit: true });
  }
  // Chamfered protective foot and two narrow bands around the pier.
  const foot = d => rect(mid - d, mid + d, -2.82 + d, -2.82 - d);
  band(mid - 0.34, mid + 0.34, 0, 1.08, -2.48, roofs[1], -3.16);
  mass.loft(foot(0.34), foot(0.258), 1.08, 1.21, cornice, { cap: true });
  for (const y of [1.39, 1.55]) band(mid - 0.255, mid + 0.255, y, y + 0.073, -2.545, silver, -3.095);
}

// Four removable steel screens sit behind the sill of each bay.
// Hold the diamond braces forward of the pickets, between two rails.
function bayScreens(mass, { band, rect, panel }, left, right) {
  const pitch = (right - left - 0.26) / 4;
  for (let j = 0; j <= 4; j++) {
    const x = left + 0.13 + j * pitch;
    band(x - 0.059, x + 0.059, 0.94, 3.62, -0.395, slate, -0.644);
    const shoe = d => rect(x - d, x + d, -0.52 + d, -0.52 - d);
    mass.loft(shoe(0.176), shoe(0.133), 0.94, 1.014, silver, { cap: true });
    band(x - 0.075, x + 0.075, 1.014, 1.18, -0.371, silver, -0.668);
    for (const y of [2.54, 3.48]) {
      band(x - 0.093, x + 0.093, y - 0.044, y + 0.134, -0.367, roofs[1], -0.46);
      panel(x - 0.029, x + 0.029, y + 0.016, y + 0.074, silver, -0.357);
    }
    if (j === 4) break;
    const mid = x + pitch / 2;
    // Divide the low plinth on the steel frame axes. Keep the
    // bevel under the sill and behind the pier face.
    const slab = d => rect(x + d, x + pitch - d, -0.146 - d, -0.24);
    const base = slab(0.018);
    mass.loft(base, base, 0.213, 0.738, precast, { soffit: true });
    mass.loft(base, slab(0.045), 0.738, 0.81, lintel, { cap: true });
    // Fold the louvre blades back into the dark head, with each
    // change of panel supported on the same axes as the screen.
    for (let k = 0; k < 4; k++) {
      const y = 3.67 + k * 0.132;
      const blade = d => rect(x + 0.012, x + pitch - 0.012, d, d - 0.063);
      mass.loft(blade(-0.061), blade(-0.178), y, y + 0.083, roofs[1], { cap: true, soffit: true });
    }
    for (let i = 1; i < 6; i++) {
      const u = x + i * pitch / 6;
      band(u - 0.025, u + 0.025, 1.071, 3.56, -0.553, silver, -0.624);
    }
    const brace = u => rect(u - 0.041, u + 0.041, -0.436, -0.503);
    for (const end of [x + 0.051, x + pitch - 0.051]) {
      mass.loft(brace(mid), brace(end), 2.593, 3.052, silver);
      mass.loft(brace(end), brace(mid), 3.052, 3.511, silver);
    }
  }
  for (const y of [1.03, 2.54, 3.48]) band(left, right, y, y + 0.09, -0.428, silver, -0.61);
  band(left, right, 0.14, 0.208, -0.192, precast, -0.26);
}

// Carry the joints of the ground aisle up the recessed wall. Stop
// the lighter concrete below the beam shadow and return the ribs
// from the face beam to the back wall on the two panel axes.
function upperAisle(mass, { band, panel, rect }, left, right, floor, soffit) {
  const pitch = (right - left) / 4;
  for (let j = 0; j < 4; j++) {
    const a = left + j * pitch;
    panel(a + 0.017, a + pitch - 0.017, floor + 0.25, soffit, FRONTAGE.windows[3], -4.66, tires);
  }
  band(left, right, floor, floor + 0.25, -4.49, slate, -4.72);
  band(left, right, floor + 1.2, floor + 1.29, -4.61, roofs[1], -4.7);
  const beam = soffit - 0.263;
  band(left, right, beam, soffit, -1.43, slate, -1.82);
  for (const x of [left + pitch, right - pitch]) {
    const rib = half => rect(x - half, x + half, -0.62, -4.69);
    mass.loft(rib(0.085), rib(0.15), beam + 0.012, soffit, roofs[1], { soffit: true });
  }
  const mid = (left + right) / 2;
  const cap = half => rect(mid - half, mid + half, -2.82 + half, -2.82 - half);
  mass.loft(cap(0.24), cap(0.43), soffit - 0.48, soffit - 0.13, roofs[1], { soffit: true });
  band(mid - 0.43, mid + 0.43, soffit - 0.13, soffit, -2.39, cornice, -3.25);
  for (const h of [1.39, 1.55]) {
    band(mid - 0.255, mid + 0.255, floor + h, floor + h + 0.073, -2.545, silver, -3.095);
  }

  // Fold the tray under the crossbeam. Leave a strip of housing
  // visible between the two bevelled diffusers and around their ends.
  const tray = inset => rect(mid - 1.39 + inset, mid + 1.39 - inset, -1.45 - inset, -1.8 + inset);
  mass.loft(tray(0.025), tray(0), beam - 0.082, beam, recess, { soffit: true });
  for (const x of [mid - 0.67, mid + 0.67]) {
    const lens = inset => rect(x - 0.638 + inset, x + 0.638 - inset, -1.5 - inset, -1.75 + inset);
    mass.loft(lens(0.03), lens(0), beam - 0.123, beam - 0.082, lintel, { soffit: true });
  }
}

// Fit each round riser between the coping and the underside of the
// next beam. Both sockets sit behind the continuous steel guard.
function deckRiser(mass, { point, band }, x, bottom, top) {
  const ring = radius => Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4;
    return point(x + radius * Math.cos(angle), -0.47 - radius * Math.sin(angle));
  });
  const shaft = ring(0.067), collar = ring(0.096);
  band(x - 0.126, x + 0.126, bottom, bottom + 0.037, -0.344, roofs[1], -0.596);
  mass.loft(collar, collar, bottom + 0.037, bottom + 0.129, slate);
  mass.loft(collar, shaft, bottom + 0.129, bottom + 0.165, silver);
  mass.loft(shaft, shaft, bottom + 0.165, top - 0.154, silver);
  mass.loft(shaft, collar, top - 0.154, top - 0.119, roofs[1]);
  mass.loft(collar, collar, top - 0.119, top, slate);
}

// Split the precast spandrels at their bearings. The framing and
// lights sit behind the outer guard so the openings keep their depth.
function deckBay(mass, f, start, end, top, rise) {
  const { band, rect, panel } = f;
  const left = start + 0.51, right = end - 0.51;
  const mid = (left + right) / 2;
  for (let k = 0; k <= 7; k++) {
    const y = top - (7 - k) * rise;
    if (k) {
      // Two precast panels bear between each pair of piers. Return
      // the splayed underside into the beam and leave a recessed
      // bed at each end, including under the top deck coping.
      for (const a of [left, mid]) {
        const l = a + 0.033, r = a + mid - left - 0.033;
        const face = rect(l, r, -0.037, -0.126);
        mass.loft(rect(l + 0.041, r - 0.041, -0.102, -0.126), face,
          y - 0.372, y - 0.256, cornice);
        mass.loft(face, face, y - 0.256, y + 0.582, precast);
        mass.loft(face, rect(l, r, -0.068, -0.126), y + 0.582, y + 0.63, lintel);
        band(l, r, y + 0.63, y + 0.713, 0.031, lintel, -0.676);
        mass.loft(rect(l, r, 0.031, -0.676), rect(l + 0.021, r - 0.021, -0.014, -0.654),
          y + 0.713, y + 0.759, lintel, { cap: true });
      }
      band(left, right, y - 0.472, y - 0.415, -0.094, roofs[1], -0.155);
      if (k < 7) {
        for (const x of [(left + mid) / 2, (right + mid) / 2]) {
          band(x - 0.036, x + 0.036, y + 0.75, y + 1.064, -0.228, silver, -0.319);
        }
        panel(left, right, y + 0.868, y + 0.901, silver, -0.277);
      }
    }
    if (k === 7) break;
    // Taper each beam into the pier, leaving the bearing pad
    // visible from below. The pair sits behind the precast lip.
    const soffit = y + rise - 0.39;
    for (const side of [-1, 1]) {
      const bracket = reach => side < 0 ? rect(left, left + reach, -0.27, -1.14)
        : rect(right - reach, right, -0.27, -1.14);
      mass.loft(bracket(0.11), bracket(0.54), soffit - 0.56, soffit - 0.17, precast, { soffit: true });
      const seat = bracket(0.54);
      mass.loft(seat, seat, soffit - 0.17, soffit - 0.066, precast, { cap: true });
      const pad = bracket(0.45);
      mass.loft(pad, pad, soffit - 0.066, soffit, tires);
    }
    if (!k) continue; // The taller ground aisle has its own beam and paired lights.
    upperAisle(mass, f, start, end, y, soffit);
    deckRiser(mass, f, mid, y + 0.759, soffit - 0.15);
  }
}

// A shaded parking aisle behind the precast frame, with a taller
// ground floor. Keep all the slab returns inside the surveyed wall.
function bays(mass, f, count, top, rise) {
  const { length: w, band, panel } = f;
  const pitch = w / count;
  band(0, w, 0, top - 0.39, -4.7, tires, -5);
  // The inner wall and light beam continue behind the outer piers.
  band(0, w, 0, 1.21, -4.49, slate, -4.72);
  band(0, w, 1.21, 1.29, -4.45, roofs[1], -4.72);
  band(0, w, 3.51, 3.83, -2.45, recess, -3.28);
  // A low crash wall and recessed mesh close the ground-level
  // openings without bringing the frame forward onto the lawn.
  band(0, w, 0, 0.82, -0.22, cornice, -0.85);
  band(0, w, 0.82, 0.94, -0.12, precast, -0.94);
  band(0, w, 3.62, 4.26, -0.19, slate, -0.81);
  for (let k = 1; k <= 7; k++) {
    const y = top - (7 - k) * rise;
    if (k < 7) band(0, w, y - 0.39, y, -0.28, recess, -4.72);
    band(0, w, y - 0.54, y + 0.63, -0.12, cornice, -0.62);
    band(0, w, y + 0.63, y + 0.69, -0.065, cornice, -0.62);
    if (k < 7) band(0, w, y + 1.01, y + 1.09, -0.23, silver, -0.31);
  }
  for (let i = 0; i <= count; i++) {
    const x = Math.max(0.51, Math.min(w - 0.51, i * pitch));
    band(x - 0.51, x + 0.51, 0, top + 0.77, 0.14, precast, -1.17);
    band(x - 0.34, x + 0.34, 0, top + 0.78, 0.17, lintel, 0.12);
    band(x - 0.63, x + 0.63, top + 0.78, top + 1.12, 0.28, lintel, -1.24);
    band(x - 0.54, x + 0.54, 0, 0.54, 0.196, cornice, -0.15);
    band(x - 0.56, x + 0.56, 0.54, 0.625, 0.217, lintel, -0.15);
    for (let k = 0; k < 7; k++) {
      const y = top - k * rise;
      panel(x - 0.34, x + 0.34, y - 0.32, y - 0.282, cornice, 0.185);
      for (const side of [-1, 1]) {
        const u = x + side * 0.42;
        panel(u - 0.028, u + 0.028, y - rise + 0.285, y - 0.45, cornice, 0.151);
      }
    }
    if (i < count) {
      const right = Math.min(w - 0.51, (i + 1) * pitch);
      deckBay(mass, f, x, right, top, rise);
      lowerAisle(mass, f, x, right);
      bayScreens(mass, f, x + 0.51, right - 0.51);
      const mid = (x + right) / 2;
      band(mid - 0.24, mid + 0.24, 0, top - 0.4, -2.56, slate, -3.08);
    }
  }
}

// Fix the hanger to the continuous aluminium fin over the door jamb.
// The top clevis stands proud of the glass. Its mate sits on a shoe
// just behind the folded edge, in line with the same fin.
function canopyHanger(mass, { band, point, rect }, x) {
  const foot = 3.382, head = 4.097, reach = 1.244, anchor = 0.298;
  band(x - 0.082, x + 0.082, head - 0.136, head + 0.136, 0.212, slate, 0.139);
  band(x - 0.102, x + 0.102, 3.276, 3.312, reach + 0.127, slate, reach - 0.127);
  for (const s of [-1, 1]) {
    const u = x + s * 0.046;
    band(u - 0.014, u + 0.014, head - 0.06, head + 0.06, anchor + 0.045, silver, 0.21);
    const cheek = r => rect(u - 0.014, u + 0.014, reach + r, reach - r);
    mass.loft(cheek(0.093), cheek(0.045), 3.312, foot + 0.036, silver, { cap: true });
  }
  for (const [y, d] of [[foot, reach], [head, anchor]]) {
    band(x - 0.073, x + 0.073, y - 0.021, y + 0.021, d + 0.021, slate, d - 0.021);
  }

  // Elliptical horizontal cuts keep the round tie and its two end
  // sleeves at constant thickness along the incline.
  const slope = (reach - anchor) / (head - foot), stretch = Math.hypot(1, slope);
  const ring = (y, radius) => Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4, d = reach - (y - foot) * slope;
    return point(x + radius * Math.cos(angle), d - stretch * radius * Math.sin(angle));
  });
  const tie = (low, high, radius, tone) => mass.loft(ring(low, radius), ring(high, radius),
    low, high, tone, { cap: true, soffit: true });
  tie(foot, foot + 0.092, 0.032, silver);
  tie(foot + 0.092, head - 0.092, 0.021, slate);
  tie(head - 0.092, head, 0.032, silver);
}

// Align the five folded fascia panels with the soffit trays. Carry
// the drip edge along both returns, stopping at the curtain wall.
function stairCanopy(mass, f, left, right) {
  const { band, rect } = f;
  const width = right - left, pitch = width / 5;
  band(left + 0.034, right - 0.034, 3.07, 3.252, 1.409, tires);
  canopyTrim(f, (left + right) / 2, width, 3.07, 1.43);
  for (let i = 0; i < 5; i++) {
    const x = left + i * pitch;
    band(x + 0.009, x + pitch - 0.009, 3.117, 3.252, 1.437, slate, 1.405);
    // Bevel the two lamp surrounds into the underside of the trays.
    if (i === 1 || i === 3) {
      const u = x + pitch / 2;
      const bezel = d => rect(u - 0.2 - d, u + 0.2 + d, 1.05 + d, 0.81 - d);
      mass.loft(bezel(0.012), bezel(0.044), 3.003, 3.04, silver, { soffit: true });
    }
  }
  for (const x of [left + 0.023, right - 0.023]) {
    band(x - 0.023, x + 0.023, 3.032, 3.117, 1.35, silver, 0.068);
    band(x - 0.023, x + 0.023, 3.117, 3.252, 1.41, slate, 0.068);
  }
  const cap = inset => rect(left + inset, right - inset, 1.459 - inset, 0);
  mass.loft(cap(0), cap(0.019), 3.252, 3.276, silver, { cap: true, soffit: true });
}

// The exit fills the two centre lights. Return the fixed glazing
// onto sloping metal sills and line its rails up with the push bars.
function stairExit(mass, f, left, right) {
  const mid = (left + right) / 2, half = (right - left) / 4;
  exitPair(f, mid, half, 0.179, 2.79);
  stairCanopy(mass, f, left + 0.54, right - 0.54);
  for (const s of [-1, 1]) {
    canopyHanger(mass, f, mid + s * half);
    const side = mid + s * 1.5 * half;
    const l = side - half / 2, r = side + half / 2;
    f.band(l, r, 0, 0.414, 0.136, slate);
    f.panel(l + 0.114, r - 0.114, 0.065, 0.357, recess, 0.144);
    f.band(l + 0.064, r - 0.064, 0.047, 0.068, 0.153, roofs[1], 0.129);
    const sill = d => f.rect(l + 0.064, r - 0.064, d, 0.066);
    mass.loft(sill(0.196), sill(0.139), 0.414, 0.467, silver, { cap: true, soffit: true });
    f.band(l, r, 0.96, 1.043, 0.129, slate, 0.066);
    f.band(l, r, 1.043, 1.062, 0.14, silver, 0.066);
  }
  f.band(left, right, 2.737, 2.81, 0.186, silver);
}

// Circulation behind a tall strip of glazing. Give the projecting
// shaft a separate headhouse and a lower, stepped landing roof.
function stair(mass, glass, formwork, footprint, top, rise, height) {
  const head = top + height, levels = height ? 8 : 7;
  mass.block(footprint, { top: height ? head : top - 0.39, tone: precast, roof: roofs[1] });
  around(mass, footprint, (f, i) => {
    const { length: w, band, point } = f;
    if (i === 0 || (i === 1 && height)) {
      const left = w * 0.18, right = w * 0.82;
      // Cast the corner piers proud of the glazing. Return each
      // landing joint into the jamb and stop at the aluminium fin.
      for (const [l, r] of [[0, left - 0.36], [right + 0.36, w]]) {
        band(l, r, 0, 0.414, 0.15, cornice);
        for (let k = 0; k < levels; k++) {
          const base = k ? top - (7 - k) * rise : 0.414;
          const high = k === levels - 1 ? head - 0.33 : top - (6 - k) * rise;
          band(l, r, base, high, 0.064, cornice);
          band(l, r, base + 0.023, high - 0.023, 0.135, precast, 0.064);
          brickFace(formwork, point(l, 0.135), point(r, 0.135), high - 0.023,
            precast, base + 0.023, { scale: 0.52, offset: l, rise: base + 0.023 });
        }
      }
      if (i === 0) stairExit(mass, f, left, right);
      for (let k = 0; k < levels; k++) {
        const floor = top - (7 - k) * rise;
        if (k) {
          band(left, right, floor - 0.26, floor + 0.032, 0.116, slate);
          band(left, right, floor - 0.047, floor + 0.046, 0.177, silver);
          band(left, right, floor + 0.965, floor + 1.016, 0.114, silver, 0.06);
          band(left, right, floor + 1.016, floor + 1.044, 0.086, slate, 0.06);
        }
        lights(glass, f, left, right, k ? floor : 0.16, k === levels - 1 ? head - 0.49 : floor + rise - 0.24, 4, slate, k);
      }
      for (let j = 0; j <= 4; j++) {
        const x = left + j * (right - left) / 4;
        band(x - 0.064, x + 0.064, 0, head - 0.31, 0.16, silver);
        f.panel(x - 0.027, x + 0.027, 0.22, head - 0.33, lintel, 0.163);
      }
      // Return the curtain wall into deep jambs. Break the pale
      // stone at the landings, with a shoe at the foot of each fin.
      for (const x of [left - 0.21, right + 0.21]) {
        band(x - 0.148, x + 0.148, 0, head - 0.33, 0.114, cornice);
        band(x - 0.179, x + 0.179, 0, 0.414, 0.196, slate);
        for (let k = 0; k < levels; k++) {
          const low = k ? top - (7 - k) * rise : 0.414;
          const high = k === levels - 1 ? head - 0.33 : top - (6 - k) * rise;
          band(x - 0.121, x + 0.121, low + 0.028, high - 0.028, 0.239, lintel, 0.112);
        }
      }
    } else if (height) {
      band(0.8, w - 0.8, top + 0.3, head - 0.47, 0.05, slate);
      for (let y = top + 0.44; y < head - 0.5; y += 0.219) {
        band(0.93, w - 0.93, y, y + 0.062, 0.135, roofs[1], 0.04);
      }
    }
    if (!height) {
      // The Bank stair terminates under the slab. Carry the guard
      // and the concrete lip across the last bay above the glass.
      if (i === 0) {
        band(0, w, top - 0.49, top + 1, 0.19, lintel, -0.32);
        band(0, w, top + 1, top + 1.13, 0.25, precast, -0.38);
      }
      return;
    }
    // The square headhouse has a recessed shadow line above the
    // glass. Turn the flared fascia and folded lip on common mitres.
    const rim = (out, back) => [point(-out, out), point(w + out, out),
      point(w + back, back), point(-back, back)];
    const base = rim(0.19, -0.24), lip = rim(0.45, -0.44);
    mass.loft(base, base, head - 0.33, head - 0.221, cornice, { cap: true, soffit: true });
    mass.loft(rim(0.108, -0.24), rim(0.108, -0.24), head - 0.221, head - 0.161, slate);
    mass.loft(base, rim(0.386, -0.24), head - 0.161, head, lintel, { soffit: true });
    mass.loft(lip, lip, head, head + 0.111, slate, { soffit: true });
    mass.loft(rim(0.476, -0.46), rim(0.435, -0.42), head + 0.111, head + 0.167,
      silver, { cap: true, soffit: true });
  });
  if (height) stairCap(mass, face(mass, footprint[0], footprint[1]), head);
}

// The vent housing is visible from the parking ramp as well as the
// street. Wrap the intake banks onto the short ends and fold the
// standing-seam cover down over the solid rear panels.
function stairCap(mass, { length: w, rect }, head) {
  const house = rect(0.42, w - 0.42, -0.67, -3.07);
  mass.block(house, { base: head, top: head + 0.95, tone: slate, edges: false });
  around(mass, house, ({ length, band, rect }, i) => {
    const bays = i % 2 ? 1 : 2;
    const pitch = length / bays;
    band(0, length, head, head + 0.15, 0.046, cornice);
    band(0, length, head + 0.89, head + 0.95, 0.073, silver);
    if (i === 2) {
      for (let j = 0; j < 5; j++) {
        band(j * length / 5 + 0.015, (j + 1) * length / 5 - 0.015,
          head + 0.164, head + 0.883, 0.038, cornice);
      }
      return;
    }
    for (let j = 0; j < bays; j++) {
      const l = j * pitch, r = l + pitch;
      for (const x of [l, r - 0.134]) band(x, x + 0.134, head + 0.15, head + 0.89, 0.104, precast);
      const blade = d => rect(l + 0.134, r - 0.134, d, d - 0.045);
      for (let k = 0; k < 4; k++) {
        const y = head + 0.213 + k * 0.17;
        mass.loft(blade(0.119), blade(0.048), y, y + 0.094, silver, { cap: true, soffit: true });
      }
    }
  });
  const lip = rect(0.26, w - 0.26, -0.51, -3.23);
  mass.loft(lip, lip, head + 0.95, head + 1.046, lintel, { soffit: true });
  // Both slopes meet at a narrow folded ridge. Terminate the
  // raised seams at the outside drip edges and under the ridge.
  const slope = (a, b, depth) => rect(a, b, -1.87 + depth, -1.87 - depth);
  const cover = (l, r, y, tone) => mass.loft(slope(l, r, 1.38), slope(l, r, 0.055),
    head + y, head + y + 0.195, tone, { cap: true });
  cover(0.24, w - 0.24, 1.046, roofs[1]);
  const n = Math.round((w - 0.52) / 0.69);
  for (let i = 0; i <= n; i++) {
    const x = 0.26 + i * (w - 0.52) / n;
    cover(x - 0.017, x + 0.017, 1.079, silver);
  }
  mass.block(slope(0.22, w - 0.22, 0.092), { base: head + 1.23, top: head + 1.29, tone: silver, edges: false });
}

// The west stair has a low landing roof beside a taller lift shaft.
// Keep the two roofs below the lamp heads and behind the west parapet.
function westStair(mass, wall, top) {
  const { band, rect } = wall;
  for (const [l, r, height] of [[8, 12.22, 4.26], [12.22, 19, 2.72]]) {
    const y = top + height;
    band(l, r, top, y, -0.37, precast, -5.4);
    band(l - 0.11, r + 0.11, y - 0.18, y - 0.09, -0.26, cornice, -5.51);
    band(l - 0.14, r + 0.14, y - 0.09, y + 0.04, -0.23, lintel, -5.54);
    const rim = rect(l + 0.09, r - 0.09, -0.46, -5.31);
    const well = rect(l + 0.36, r - 0.36, -0.73, -5.04);
    mass.block(rim, { base: y + 0.04, top: y + 0.068, tone: silver, roof: roofs[1], edges: false });
    mass.block(rim, { holes: [well.reverse()], base: y + 0.068, top: y + 0.22,
      tone: silver, roof: lintel, edges: false });
  }
  const side = face(mass, wall.point(19, -5.4), wall.point(8, -5.4));
  const { band: trim, panel } = side;
  trim(0, side.length, top, top + 0.21, 0.105, cornice);
  for (const x of [1.27, 3.35]) {
    trim(x - 0.78, x + 0.78, top, top + 2.37, 0.13, cornice);
    panel(x - 0.68, x + 0.68, top + 0.04, top + 2.27, slate, 0.142);
    panel(x - 0.55, x + 0.55, top + 0.19, top + 2.15, silver, 0.164);
    panel(x - 0.44, x + 0.44, top + 1.35, top + 2.02, recess, 0.179);
    trim(x - 0.5, x + 0.5, top + 0.97, top + 1.05, 0.23, slate, 0.15);
  }
  trim(0.19, 4.44, top + 2.38, top + 2.49, 1.21, lintel);
  for (const x of [7.84, 9.87]) {
    trim(x - 0.62, x + 0.62, top + 2.66, top + 3.71, 0.084, recess);
    for (let j = 0; j < 6; j++) {
      const y = top + 2.72 + j * 0.158;
      trim(x - 0.56, x + 0.56, y, y + 0.069, 0.154, roofs[1], 0.08);
    }
  }
}

// The Freemason roofline hides the lower floors. Above it a run of
// paired metal sashes continues right across the Bank stair. The lift
// breaks the coping and carries one more pair above the main course.
function southWall(mass, glass, formwork, wall, top, rise) {
  const { length: w, point, rect, band } = wall;
  const pitch = w / 15, foot = top - rise - 0.05;
  const shaft = 3 * pitch, end = 4 * pitch, shoulder = end + 5.04;
  const high = top + 4.16, low = top + 2.72;
  const stone = (a, b, y, h) => {
    band(a, b, y, h, 0.29, lintel, -0.08);
    brickFace(formwork, point(a, 0.29), point(b, 0.29), h, lintel, y,
      { scale: 0.52, offset: -b, rise: y });
  };
  const coping = (a, b, y) => {
    band(a, b, y - 0.08, y, 0.32, cornice, -0.33);
    mass.loft(rect(a, b, 0.39, -0.4), rect(a, b, 0.34, -0.36),
      y, y + 0.092, lintel, { cap: true, soffit: true });
  };
  function pair(j, sill, y, h) {
    const x = (j + 0.5) * pitch;
    const a = j * pitch + 0.018, b = (j + 1) * pitch - 0.018;
    const l = x - 1.09, r = x + 1.09, head = sill + 2.04;
    stone(a, b, y, sill - 0.12);
    stone(a, l, sill - 0.12, head);
    stone(r, b, sill - 0.12, head);
    stone(a, b, head, h);
    lights(glass, wall, l, r, sill, head, 2, slate, j);
    for (const u of [l, x, r]) band(u - 0.047, u + 0.047, sill, head, 0.158, bronze);
    band(l, r, sill + 1.16, sill + 1.24, 0.134, bronze);
    band(l, r, head - 0.06, head, 0.18, bronze);
    mass.loft(rect(l, r, 0.37, 0), rect(l, r, 0.14, 0), sill - 0.12, sill + 0.036,
      lintel, { cap: true });
  }
  band(0, w, foot, top + 1, 0.012, cornice, -0.34);
  for (let j = 0; j < 15; j++) pair(j, top - 2.71, foot, top + 1);
  coping(0, shaft, top + 1);
  coping(shoulder, w, top + 1);

  // Return the shaft along the roof edge. Both the lower stair and
  // the taller lift have a dark inset membrane inside a folded lip.
  for (const [a, b, height, depth] of [[shaft, end, high, 3.56], [end, shoulder, low, 6.18]]) {
    band(a, b, top, height, 0, precast, -depth);
    const cap = rect(a - 0.04, b + 0.04, 0.31, -depth - 0.09);
    const well = rect(a + 0.24, b - 0.24, 0.03, -depth + 0.18);
    mass.block(cap, { base: height, top: height + 0.063, tone: slate, roof: roofs[1], edges: false });
    mass.block(cap, { holes: [well.reverse()], base: height + 0.063, top: height + 0.15,
      tone: silver, roof: lintel, edges: false });
  }
  pair(3, top + 1.51, top + 1, high);
  stone(end, shoulder, top + 1, low);
  const doors = face(mass, point(shoulder, -6.18), point(end, -6.18));
  const mid = doors.length / 2;
  doors.band(mid - 1.32, mid + 1.32, top, top + 2.33, 0.09, slate);
  for (const x of [mid - 0.61, mid + 0.61]) {
    doors.band(x - 0.57, x + 0.57, top, top + 2.26, 0.12, silver);
    doors.panel(x - 0.44, x + 0.44, top + 1.24, top + 2.06, recess, 0.138);
    doors.band(x - 0.49, x + 0.49, top + 0.98, top + 1.06, 0.22, slate, 0.11);
  }
  doors.band(mid - 1.56, mid + 1.56, top + 2.38, top + 2.48, 0.86, lintel);
  // Low, open-topped return at the opposite end of the roof.
  const box = rect(w - 5.74, w, -0.36, -4.76);
  const inside = rect(w - 5.42, w - 0.32, -0.68, -4.44);
  mass.block(box, { base: top, top: top + 1.04, tone: precast, roof: slate, edges: false });
  mass.block(box, { holes: [inside.reverse()], base: top + 1.04, top: top + 2.06,
    tone: precast, roof: lintel, edges: false });
}

export function bankGarage(mass, glass, formwork, { ring, top }) {
  const rise = (top - 4.8) / 6;
  const north = face(mass, ring[5], ring[6]);
  const east = face(mass, ring[7], ring[8]);
  const south = face(mass, ring[8], ring[0]);
  // Close the party walls behind Monticello Station, leaving the
  // Charlotte lawn and the Bank Street court open to the decks.
  const core = [...ring.slice(0, 5), north.point(0.23, -4.91),
    north.point(north.length, -4.91), ring[7], east.point(0, -4.91), east.point(east.length, -4.91)];
  mass.block(core, { top: top - rise, tone: cornice, roof: recess });
  const end = north.length - 8.1;
  bays(mass, face(mass, ring[5], north.point(end)), 7, top, rise);
  bays(mass, face(mass, ring[7], east.point(east.length - 8)), 4, top, rise);
  stair(mass, glass, formwork, north.rect(end, north.length, 0, -8.1), top, rise, 3.45);
  stair(mass, glass, formwork, east.rect(east.length - 8, east.length, 0, -7.5), top, rise, 0);
  upperDeck(mass, ring, top, rise);

  // Enclosed courtyard walls and the small paired lights visible
  // above the Freemason apartments, under a continuous pale coping.
  around(mass, ring, (f, i) => {
    if (i === 5 || i === 7 || i === 8) return;
    // Stop the roof guard at the back of each projecting stair.
    // Otherwise its coping runs through the upper landing glass.
    const start = i === 6 ? 8.1 : 0;
    const w = f.length;
    f.band(start, w, top - rise - 0.05, top + 1, 0.01, precast, -0.32);
    if (i === 6) return; // jointed court elevation below
    f.band(start, w, top + 1, top + 1.17, 0.12, lintel, -0.4);
    brickFace(formwork, f.point(start, 0.01), f.point(w, 0.01), top + 1, precast, top - rise, { scale: 0.52 });
  });
  // The pale wall above the apartment roof is cast in large panels.
  // Cut the top course around the paired lights, lining up its joints
  // with the two courses below. The backing shows in the reveals.
  const court = face(mass, ring[6], ring[7]);
  const start = 8.1, count = 9, pitch = (court.length - start) / count;
  const head = top - rise - 0.05, foot = top - 3 * rise;
  const sill = top - 2.82, crown = top - 0.7;
  const panel = (l, r, y, h, depth) => {
    court.band(l, r, y, h, depth, lintel);
    brickFace(formwork, court.point(l, depth), court.point(r, depth), h, lintel,
      y, { scale: 0.52, offset: -r, rise: y });
  };
  for (let j = 0; j < count; j++) {
    const x = start + pitch * (j + 0.5);
    const a = x - pitch / 2 + 0.024, b = x + pitch / 2 - 0.024;
    for (const y of [head - 2 * rise, head - rise]) {
      panel(a, b, y + 0.023, y + rise - 0.023, 0.19);
    }
    panel(a, b, head + 0.12, sill - 0.14, 0.32);
    panel(a, x - 1.3, sill - 0.14, crown, 0.32);
    panel(x + 1.3, b, sill - 0.14, crown, 0.32);
    panel(a, b, crown, top + 1, 0.32);
    if (j && j % 3 === 0) {
      const joint = x - pitch / 2;
      court.band(joint - 0.16, joint + 0.16, foot, top + 1, 0.39, lintel);
    }

    // Two sash frames share a deep precast opening. Wrap the
    // head and jambs around the mullion, above a sloping wash.
    lights(glass, court, x - 1.18, x + 1.18, sill, crown, 2, slate, j);
    for (const u of [x - 1.24, x + 1.24]) {
      court.band(u - 0.06, u + 0.06, sill, crown, 0.16, cornice);
    }
    court.band(x - 1.3, x + 1.3, crown, crown + 0.13, 0.17, precast);
    court.band(x - 0.048, x + 0.048, sill, crown, 0.126, slate, 0.047);
    court.band(x - 1.18, x + 1.18, sill + 1.03, sill + 1.11, 0.14, slate, 0.055);
    court.band(x - 1.36, x + 1.36, sill - 0.14, sill - 0.055, 0.43, lintel);
    mass.loft(court.rect(x - 1.36, x + 1.36, 0.43, 0), court.rect(x - 1.36, x + 1.36, 0.058, 0),
      sill - 0.055, sill + 0.025, lintel, { cap: true });
  }
  court.band(start, court.length, head - 0.07, head + 0.12, 0.36, precast);
  court.band(start, court.length, top + 1, top + 1.09, 0.4, cornice, -0.34);
  court.band(start, court.length, top + 1.09, top + 1.23, 0.49, lintel, -0.4);

  southWall(mass, glass, formwork, south, top, rise);
  westStair(mass, face(mass, ring[2], ring[3]), top);
}
