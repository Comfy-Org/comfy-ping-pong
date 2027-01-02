import { Color, Vector3 } from 'three';
import { strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE, TONES } from '../materials.js';
import { circle, cupola } from './MemorialDome.js';
import { doorTrim, porticoColumn, porticoFittings, stairJoints, stairRail } from './MemorialTrim.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';
import { around, face } from './StreetFront.js';

const { cornice, lintel, precast, silver, slate, bronze, windows, recess, stationBrick, shop, roofs } = FRONTAGE;
// The pale rendered walls read cooler than the stone dressings and
// the warm shafts under the portico, even in direct afternoon light.
const [stone, granite, render] = TONES.commercial;
const stucco = new Color(render).lerp(new Color(FRONTAGE.exchangeStone), 0.78);
const ashlar = new Color(granite).lerp(new Color(FRONTAGE.exchangeStone), 0.53);
const enamel = new Color(stationBrick).lerp(new Color(FRONTAGE.paint[3]), 0.46);
const landing = 1.26, beam = 11.46, eaves = 13.46;
const end = 21.7;
const hallPeak = 16.5, porchPeak = 16.55, ridgeDepth = 13.52;
const wellHalf = 7.2, deck = 14.38;
const hallPitch = (hallPeak - eaves) / (ridgeDepth - 3.42);

// The mapped eave reaches over the avenue sidewalk. Use the same
// setback for the granite foot, the contact shadow and the walker.
function foundation(ring, point) {
  return [...ring.slice(0, 6), point(end, -3.4), point(end, -23.69)];
}

export function memorialWalls(ring) {
  const { point } = edgeFrame(ring[3], ring[4]);
  const [rear, , , ...steps] = foundation(ring, point);
  return strips([rear, point(-3.61, -11.7), point(-5.8, -11.7),
    point(-5.8, -1.14), point(0, -1.14), ...steps], { step: 0.38 });
}

// Each sash slides on its own plane inside the stone reveal. The
// lower leaf overlaps the upper one at the projecting meeting rail.
const sashHalf = 0.86, reveal = 0.28;
const lowerSill = 2.08, lowerHead = 6.1, upperSill = 8.04, upperHead = 11.03;
function sash(mass, glass, f, x, y, top, rows, seed) {
  const { point, band, panel } = f;
  const l = x - sashHalf, r = x + sashHalf, mid = (y + top) / 2;
  panel(l, r, y, top, recess, -reveal + 0.018);
  for (const [bottom, head, depth] of [[y, mid, -0.156], [mid, top, -0.211]]) {
    glass.panel(point(l + 0.06), point(r - 0.06), bottom + 0.044, head - 0.044,
      windows[seed % 3], depth, windows[3]);
    for (const u of [l + 0.035, r - 0.035]) {
      band(u - 0.035, u + 0.035, bottom, head, depth + 0.053, lintel, depth - 0.015);
    }
    // Seat the bevels in the glass. Run the horizontal bars just
    // proud of the uprights and tuck the ends under the stiles.
    const pane = (sashHalf - 0.06) / 2;
    for (const u of [x - pane, x, x + pane]) {
      raisedField(mass, f, u, 0.023, bottom + 0.045, head - 0.045,
        depth - 0.003, depth + 0.028, 0.01, lintel);
    }
    for (let i = 1; i < rows; i++) {
      const h = bottom + (head - bottom) * i / rows;
      raisedField(mass, f, x, sashHalf - 0.055, h - 0.025, h + 0.025,
        depth - 0.003, depth + 0.034, 0.011, lintel);
    }
  }
  // The upper rail steps back into the guide. Its foot disappears
  // behind the projecting lip of the lower leaf.
  band(l, r, mid - 0.017, mid + 0.084, -0.146, stone, -0.23);
  band(l, r, mid - 0.075, mid + 0.024, -0.085, lintel, -0.17);
  band(l, r, mid + 0.024, mid + 0.046, -0.071, stone, -0.16);
  band(l, r, y, y + 0.082, -0.067, lintel, -0.17);
  band(l, r, top - 0.071, top, -0.104, lintel, -0.23);
  for (const side of [-1, 1]) {
    const u = x + side * sashHalf, guide = u - side * 0.013;
    band(guide - 0.022, guide + 0.022, y, top, -0.061, cornice, -reveal);
    band(u - 0.065, u + 0.065, y, top, 0.074, stone, -0.064);
    band(u - 0.029, u + 0.029, y, top, 0.092, lintel, 0.061);
  }
  // Carry the fall from the foot of the frame to a projecting drip.
  // Both returns narrow with the slope, leaving a flat seat at the back.
  const section = (half, d) => f.rect(x - half, x + half, d, -reveal);
  const bed = section(1, 0.21), lip = section(1, 0.235);
  band(x - 0.94, x + 0.94, y - 0.205, y - 0.16, 0.149, cornice);
  mass.loft(bed, bed, y - 0.16, y - 0.084, granite, { soffit: true });
  mass.loft(bed, lip, y - 0.084, y - 0.065, cornice);
  mass.loft(lip, lip, y - 0.065, y - 0.041, lintel);
  mass.loft(lip, section(0.938, -0.06), y - 0.041, y, stone, { cap: true });
  // The high lights tuck under the architrave. Only the lower
  // windows carry a projecting stone head.
  if (top === upperHead) {
    band(l, r, top, top + 0.072, 0.074, lintel, -reveal);
  } else {
    band(x - 0.94, x + 0.94, top, top + 0.15, 0.17, granite, -reveal);
    mass.loft(section(0.94, 0.17), section(0.99, 0.212), top + 0.15, top + 0.195, stone);
    band(x - 0.99, x + 0.99, top + 0.195, top + 0.236, 0.212, lintel, -reveal);
  }
}

// A raised centre with four sloping bevels inside a darker rebate.
// The glazing bars use a narrower version of the door and tablet profile.
function raisedField(mass, { point, panel }, x, half, bottom, top, back, front, bevel, tone) {
  const edge = (inset, d) => {
    const l = point(x - half + inset, d), r = point(x + half - inset, d);
    return [new Vector3(l[0], bottom + inset, l[1]), new Vector3(r[0], bottom + inset, r[1]),
      new Vector3(r[0], top - inset, r[1]), new Vector3(l[0], top - inset, l[1])];
  };
  const rim = edge(0, back), field = edge(bevel, front);
  const color = new Color(tone);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const a = rim[i], b = field[i], c = field[j], d = rim[j];
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const v of [a, b, c, a, c, d]) mass._corner(v.x, v.y, v.z, n.x, n.y, n.z, color);
  }
  const w = half - bevel;
  panel(x - w, x + w, bottom + bevel, top - bevel, tone, front);
}

// Round pulls and turned collars on the narrow meeting stiles.
// The full backplate fits between the centre joint and panel bevel.
function memorialPull(mass, f, x, depth, low, high) {
  raisedField(mass, f, x, 0.059, low - 0.117, high + 0.117, depth, depth + 0.021, 0.012, bronze);
  const axis = d => f.point(x, depth + d);
  const grip = axis(0.139);
  for (const y of [low, high]) {
    tube(mass, axis(0.021), y, axis(0.04), y, 0.047, shop, 0.043, 16);
    tube(mass, axis(0.04), y, axis(0.068), y, 0.035, bronze, 0.021, 12);
    tube(mass, axis(0.068), y, grip, y, 0.021, shop, 0.021, 12);
    tube(mass, grip, y - 0.029, grip, y + 0.029, 0.031, shop, 0.031, 12);
    tube(mass, grip, y - 0.038, grip, y - 0.029, 0.022, shop, 0.031, 12);
    tube(mass, grip, y + 0.029, grip, y + 0.038, 0.031, shop, 0.022, 12);
  }
  tube(mass, grip, low + 0.038, grip, high - 0.038, 0.022, shop, 0.022, 12);
}

// Recess the double doors behind the two middle columns. The return
// walls and threshold are part of the cut in the hall, above the steps.
function portal(mass, glass, f, x) {
  const { band, panel, point } = f;
  doorTrim(f, x, false);
  const l = x - 1.26, r = x + 1.26;
  mass.loft(f.rect(l, r, 0.15, -0.47), f.rect(l, r, 0.054, -0.47),
    landing, landing + 0.06, stone, { cap: true });
  panel(l, r, landing + 0.06, 6.06, bronze, -0.44);
  for (const side of [-1, 1]) {
    const t = x + side * 0.54;
    band(t - 0.528, t + 0.528, 1.32, 4.76, -0.372, stationBrick, -0.44);
    // Carry both stiles past the three raised panels. The lower
    // cross rail is wider than the rail between the two tall panels.
    for (const u of [t - 0.459, t + 0.459]) {
      band(u - 0.069, u + 0.069, 1.34, 4.705, -0.32, stationBrick, -0.38);
    }
    const rail = f.rect(t - 0.39, t + 0.39, -0.324, -0.38);
    for (const [base, top] of [[1.34, 1.53], [2.19, 2.4], [3.39, 3.57], [4.56, 4.705]]) {
      mass.block(rail, { base, top, tone: stationBrick, roof: stationBrick, soffit: true, edges: false });
    }
    for (const [low, high] of [[1.53, 2.19], [2.4, 3.39], [3.57, 4.56]]) {
      panel(t - 0.39, t + 0.39, low, high, bronze, -0.359);
      raisedField(mass, f, t, 0.365, low + 0.025, high - 0.025, -0.358, -0.304, 0.061, enamel);
    }
    raisedField(mass, f, t, 0.491, 1.352, 1.478, -0.325, -0.302, 0.012, shop);
    memorialPull(mass, f, x + side * 0.081, -0.32, 2.31, 2.9);
    const jamb = x + side * 1.38;
    band(jamb - 0.12, jamb + 0.12, landing, 6.06, 0.18, stone);
    band(jamb - 0.17, jamb + 0.17, 5.86, 6.06, 0.23, lintel);
  }
  // Mitred red stops on the four transom lights. Tie the centre
  // bar to the joint in the doors and return the sill over the head.
  for (let i = -1; i <= 1; i++) {
    const u = x + i * 0.54;
    band(u - 0.03, u + 0.03, 4.9, 5.91, -0.321, bronze, -0.44);
    raisedField(mass, f, u, 0.03, 4.9, 5.91, -0.321, -0.271, 0.014, enamel);
  }
  for (let i = 0; i < 4; i++) {
    const t = x - 1.08 + i * 0.54;
    glass.panel(point(t + 0.03), point(t + 0.51), 4.93, 5.9, slate, -0.34, windows[3]);
  }
  band(l, r, 4.77, 4.9, -0.26, stationBrick, -0.44);
  band(x - 1.11, x + 1.11, 4.864, 4.93, -0.226, enamel, -0.4);
  band(x - 1.08, x + 1.08, 5.886, 5.918, -0.266, enamel, -0.4);
  band(l - 0.21, r + 0.21, 5.99, 6.06, 0.221, cornice, -0.39);
  band(l - 0.26, r + 0.26, 6.06, 6.33, 0.18, stone);
  for (let i = -7; i <= 7; i++) {
    const t = x + i * 0.2;
    band(t - 0.056, t + 0.056, 6.17, 6.33, 0.265, lintel, 0.17);
  }
  band(l - 0.36, r + 0.36, 6.33, 6.48, 0.28, lintel);
}

// The red doors sit back between stone jambs. The plinth and its
// upper moulding stop at the jambs, leaving the threshold at grade.
function gardenDoor(mass, glass, f, x) {
  const { point, band } = f;
  const inner = face(mass, point(x - 0.92, -reveal), point(x + 0.92, -reveal));
  doorTrim(inner, 0.92, true);
  inner.panel(0, 1.84, 0, 4.02, recess, 0.045);
  for (const side of [-1, 1]) {
    const t = 0.92 + side * 0.44;
    // The garden leaves have two short panels below a tall light.
    // Keep the meeting stiles wide enough to carry the bronze plates.
    inner.band(t - 0.43, t + 0.43, 0.086, 3.055, 0.066, stationBrick, 0.044);
    for (const u of [t - 0.37, t + 0.37]) {
      inner.band(u - 0.06, u + 0.06, 0.094, 3.055, 0.124, stationBrick, 0.063);
    }
    const rail = inner.rect(t - 0.31, t + 0.31, 0.118, 0.061);
    for (const [base, top] of [[0.094, 0.27], [0.81, 0.96], [1.5, 1.62], [2.97, 3.055]]) {
      mass.block(rail, { base, top, tone: stationBrick, roof: stationBrick, edges: false, soffit: true });
    }
    raisedField(mass, inner, t, 0.402, 0.108, 0.232, 0.116, 0.14, 0.012, shop);
    memorialPull(mass, inner, 0.92 + side * 0.071, 0.124, 1.053, 1.473);
    for (const y of [0.27, 0.96]) {
      inner.panel(t - 0.31, t + 0.31, y, y + 0.54, bronze, 0.085);
      raisedField(mass, inner, t, 0.29, y + 0.02, y + 0.52, 0.087, 0.124, 0.049, enamel);
    }
    // Lap the horizontal stops over the upright ends so the
    // corners stay closed when looking up from the threshold.
    for (const u of [t - 0.31, t + 0.31]) {
      raisedField(mass, inner, u, 0.025, 1.61, 2.98, 0.093, 0.143, 0.012, enamel);
    }
    for (const y of [1.62, 2.97]) {
      raisedField(mass, inner, t, 0.338, y - 0.025, y + 0.025, 0.093, 0.149, 0.012, enamel);
    }
    glass.panel(inner.point(t - 0.31), inner.point(t + 0.31), 1.62, 2.97, recess, 0.097, windows[2]);
    glass.panel(inner.point(t - 0.4), inner.point(t + 0.4), 3.25, 3.85, slate, 0.097, windows[3]);
    const jamb = x + side * 1.01;
    band(jamb - 0.095, jamb + 0.095, 0, 4.01, 0.28, stone, -reveal);
    band(jamb - 0.12, jamb + 0.12, 3.84, 4.01, 0.335, lintel);
    band(jamb - 0.104, jamb + 0.104, 0, 0.32, 0.299, granite);
  }
  // Tie the transom to the meeting joint and return its bottom
  // moulding across both leaves, just clear of the door heads.
  for (const u of [0.48, 0.92, 1.36]) {
    raisedField(mass, inner, u, 0.025, 3.25, 3.85, 0.126, 0.162, 0.011, enamel);
  }
  inner.band(0, 1.84, 3.123, 3.25, 0.146, stationBrick, 0.044);
  inner.band(0.032, 1.808, 3.205, 3.266, 0.178, enamel, 0.14);
  inner.band(0.032, 1.808, 3.838, 3.879, 0.161, enamel, 0.079);

  // Fall to the paving within the existing sill footprint.
  const sill = d => f.rect(x - 0.92, x + 0.92, d, -reveal);
  mass.loft(sill(0.305), sill(0.235), 0, 0.05, granite);
  mass.loft(sill(0.235), sill(-0.085), 0.05, 0.086, stone, { cap: true });
  // The projecting drip and sloped cap stop short of the pilasters.
  band(x - 1.14, x + 1.14, 3.974, 4.01, 0.366, cornice, -reveal);
  band(x - 1.2, x + 1.2, 4.01, 4.18, 0.414, stone, -reveal);
  const drip = f.rect(x - 1.24, x + 1.24, 0.452, -reveal);
  mass.loft(f.rect(x - 1.2, x + 1.2, 0.414, -reveal), drip, 4.18, 4.224, lintel);
  mass.loft(drip, f.rect(x - 1.04, x + 1.04, 0.053, -reveal), 4.224, 4.298, stone, { cap: true });
  band(x - 1.04, x + 1.04, 4.298, lowerHead, 0.053, granite, -reveal);
  f.panel(x - 0.87, x + 0.87, 4.45, 5.93, cornice, 0.063);
  raisedField(mass, f, x, 0.811, 4.51, 5.87, 0.066, 0.128, 0.074, stone);
}

// Recess the tablet within the same cut as the sash. Two setbacks
// expose a granite border and a deeper shadow under the top return.
const tabletBase = 6.78, tabletHead = 7.58;
function tablet(mass, f, x, low, bottom, top, high, depth) {
  const { band, panel } = f;
  const l = x - sashHalf, r = x + sashHalf;
  const rim = Math.min(0.095, (top - bottom) / 6);
  band(l, r, low, bottom, 0, stucco, -depth);
  band(l, r, top, high, 0, stucco, -depth);
  for (const u of [l, r - rim]) band(u, u + rim, bottom, top, -0.052, granite, -depth);
  band(l + rim, r - rim, bottom, bottom + rim, -0.052, stone, -depth);
  band(l + rim, r - rim, top - rim, top, -0.052, granite, -depth);
  panel(l + rim, r - rim, bottom + rim, top - rim, roofs[2], -0.16, roofs[1]);
  // Keep a narrow shadow line around the shallow foot panels.
  // The larger panels between floors have a broader, deeper bevel.
  const foot = bottom !== tabletBase;
  const gap = rim + (foot ? 0.024 : 0.068);
  raisedField(mass, f, x, sashHalf - gap - 0.005, bottom + gap, top - gap,
    -0.157, foot ? -0.119 : -0.101, foot ? 0.027 : 0.046, cornice);
}

function elevations(mass, glass, hall, center, columnPitch) {
  // Notch the solid hall behind each pair of windows. Fill in the
  // spandrels between floors, leaving the deeper portico cut intact.
  const outline = [];
  const joint = new Color(granite).lerp(new Color(cornice), 0.32);
  around(mass, hall, (f, i) => {
    const { length: w, band, panel } = f;
    const bays = i % 2 ? 5 : 7;
    // Broad stone piers frame the smooth end bays. Divide the
    // distance between the corner piers, leaving the entrance and
    // all five openings beneath the portico on their column axes.
    const corner = i === 0 ? 0.86 : 1.08;
    const pier = i % 2 ? 1.34 : 1.04;
    const margin = i === 0 ? 0 : corner - pier / 2;
    const pitch = (w - 2 * margin) / bays;
    const openings = [];
    const course = 0.63, block = w / Math.round(w / 1.48);
    const beds = Array.from({ length: 15 }, (_, j) => landing + (j + 1) * course);
    outline.push(hall[i]);
    for (let j = 0; j < bays; j++) {
      const x = i === 0 && j > 0 && j < 6 ? center + (j - 3) * columnPitch : margin + pitch * (j + 0.5);
      const main = i === 0 && j === 3, garden = i === 3 && j === 2;
      const half = main ? 1.26 : garden ? 0.92 : sashHalf, depth = main ? 0.47 : reveal;
      const [a, b, c, d] = f.rect(x - half, x + half, 0, -depth);
      outline.push(a, d, c, b);
      if (main) {
        portal(mass, glass, f, center);
      } else if (garden) {
        gardenDoor(mass, glass, f, x);
      } else {
        tablet(mass, f, x, landing, 1.42, 1.79, lowerSill, depth);
        sash(mass, glass, f, x, lowerSill, lowerHead, 3, i + j);
      }
      if (main || garden) {
        const head = main ? 6.06 : lowerHead;
        band(x - half, x - sashHalf, head, upperHead, 0, stucco, -depth);
        band(x + sashHalf, x + half, head, upperHead, 0, stucco, -depth);
      }
      band(x - half, x + half, upperHead, beam, 0, stucco, -depth);
      sash(mass, glass, f, x, upperSill, upperHead, 2, i + j + 1);
      tablet(mass, f, x, main ? 6.06 : lowerHead, tabletBase, tabletHead, upperSill, depth);
      openings.push({ x, half, door: main || garden });
    }
    // Cut the ashlar joints at the reveals, including the wider door.
    for (const [row, y] of beds.entries()) {
      // Break bond by half a block. Stop short of any reveal that
      // overlaps this course, including the tops of the lower sashes.
      const low = y - course + 0.016;
      for (let u = row % 2 ? block : block / 2; u < w - 0.1; u += block) {
        const cut = openings.some(({ x, half }) =>
          (low < lowerHead && Math.abs(u - x) < half + 0.08) ||
          (low < tabletHead && y > tabletBase && Math.abs(u - x) < sashHalf) ||
          (low < upperHead && y > upperSill && Math.abs(u - x) < sashHalf + 0.08));
        if (!cut) panel(u - 0.008, u + 0.008, low, y, joint, 0.012);
      }
      let start = 0;
      for (const { x, half, door } of openings) {
        const lower = y < lowerHead && (door || y > lowerSill);
        const upper = y > upperSill && y < upperHead;
        if (!lower && !upper && (y < tabletBase || y > tabletHead)) continue;
        const r = lower ? half : sashHalf;
        panel(start, x - r, y, y + 0.016, joint, 0.012);
        start = x + r;
      }
      panel(start, w, y, y + 0.016, joint, 0.012);
    }
    // Broad pilasters divide the end walls. The front ones are behind
    // the outer columns, clear of the open portico and its entrance.
    const piers = i === 0 ? [3.28, w - 3.07] :
      Array.from({ length: bays - 1 }, (_, j) => margin + (j + 1) * pitch);
    // Wrap the wider corner piers past the wall line. Each end
    // returns to its neighbour so the projecting faces meet in plan.
    for (const x of [0, ...piers, w]) {
      const a = x === 0 ? -0.19 : x === w ? w - corner : x - pier / 2;
      const b = x === w ? w + 0.19 : x === 0 ? corner : x + pier / 2;
      const moulding = (base, top, d, tone) => {
        const over = d - 0.19;
        band(a - over, b + over, base, top, d, tone);
      };
      band(a, b, landing, 10.92, 0.19, ashlar);
      moulding(landing, 1.59, 0.222, granite);
      moulding(1.59, 1.656, 0.246, lintel);
      for (const y of beds) panel(a, b, y, y + 0.016, cornice, 0.2);
      moulding(10.92, 11.02, 0.231, cornice);
      moulding(11.02, 11.08, 0.265, granite);
      moulding(11.08, 11.34, 0.283, stone);
      moulding(11.34, beam, 0.347, lintel);
    }
    band(0, w, 11.23, beam, 0.084, stone);
    if (i === 3) {
      band(0, w / 2 - 1.01, landing, landing + 0.08, 0.25, stone);
      band(w / 2 + 1.01, w, landing, landing + 0.08, 0.25, stone);
    } else band(0, w, landing, landing + 0.08, 0.25, stone);
  });
  mass.block(outline, { base: landing, top: beam, tone: stucco, edges: false });
}

// Carry the granite round the back to the garden door. Stop the
// projecting cap at the jamb and against the portico steps.
function graniteBase({ length: w, band, panel }) {
  const count = Math.round(w / 1.74), pitch = w / count;
  band(0, w, 0.21, 0.296, 0.042, stone);
  band(0, w, 1.137, 1.19, 0.032, cornice);
  band(0, w, 1.19, landing, 0.068, stone);
  panel(0, w, 0.713, 0.732, cornice, 0.012);
  for (let j = 1; j < 2 * count; j++) {
    const x = pitch * j / 2;
    panel(x - 0.01, x + 0.01, j % 2 ? 0.296 : 0.732, j % 2 ? 0.713 : 1.137, cornice, 0.012);
  }
}

// Wrap each course around the corners of both the hall and the porch.
// The porch has a shallower projection against the mapped step line.
function corniceCourses(mass, outline) {
  const course = (base, top, depth, tone) =>
    mass.block(outline(depth), { base, top, tone, soffit: true, edges: false });
  course(beam, 11.53, 0.042, lintel);
  course(11.53, 11.94, 0, ashlar);
  course(11.94, 12.03, 0.05, cornice);
  course(12.03, 12.17, 0.08, lintel);
  course(12.17, 12.92, 0, ashlar);
  course(12.92, 12.987, 0.035, roofs[1]);
  course(12.987, 13.048, 0.075, cornice);
  // The projecting corona sits above a dark undercut. Return the
  // bed moulding round the corners before the metal lip turns up.
  mass.loft(outline(0.075), outline(0.17), 13.048, 13.14, stone);
  course(13.14, 13.204, 0.195, granite);
  course(13.204, 13.262, 0.16, roofs[1]);
  course(13.262, 13.392, 0.232, stone);
  course(13.392, eaves, 0.254, silver);

  // Stagger the frieze joints over the architrave by half a stone.
  around(mass, outline(0), ({ length, panel }) => {
    const count = Math.round(length / 1.72), pitch = length / count;
    for (let j = 1; j < count * 2; j++) {
      const x = pitch * j / 2;
      if (j % 2) panel(x - 0.01, x + 0.01, 11.53, 11.94, cornice, 0.009);
      else panel(x - 0.01, x + 0.01, 12.17, 12.92, cornice, 0.009);
    }
  });
}

// Each course is a pair of rakes with one shared apex. Join the two
// profiles at the ridge so the roof and its reveals meet without steps.
function gable(mass, [a, b, c, d], peak, valley, wellCentre) {
  const front = edgeFrame(a, b), back = edgeFrame(c, d);
  const half = front.length / 2, pitch = (peak - eaves) / half;
  const triangle = (f, inset, depth) => {
    const at = (u, y) => {
      const [x, z] = f.point(u, -depth);
      return new Vector3(x, y, z);
    };
    return [at(inset, eaves), at(half, peak - pitch * inset), at(f.length - inset, eaves)];
  };
  const surface = (tone, p, q, r, s) => {
    const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
    const colour = new Color(tone);
    for (const v of s ? [p, q, r, p, r, s] : [p, q, r]) {
      mass._corner(v.x, v.y, v.z, n.x, n.y, n.z, colour);
    }
  };
  const [left, ridge, right] = triangle(front, 0, 0);
  const [, farRidge] = triangle(back, 0, 0);
  const metal = new Color(silver).lerp(new Color(roofs[1]), 0.14);
  const span = ridge.distanceTo(farRidge);
  const along = farRidge.clone().sub(ridge).normalize();
  const shift = (v, t) => v.clone().addScaledVector(along, t);
  // The aerial shows a square well around the drum. The porch
  // terminates at its near edge. Only the low skirts of the hall
  // roof continue between the two side pediments.
  const runs = wellCentre === undefined ? [[0, span]] :
    [[0, wellCentre - wellHalf], [wellCentre + wellHalf, span]];
  for (const [i, foot] of [left, right].entries()) {
    const pan = (a, b, head) => {
      const corners = [shift(foot, a), shift(foot, b), shift(head, b), shift(head, a)];
      surface(metal, ...(i ? corners.reverse() : corners));
    };
    for (const [a, b] of runs) pan(a, b, ridge);
    const low = foot.clone().lerp(ridge, (half - wellHalf) / half);
    if (runs.length === 2) pan(runs[0][1], runs[1][0], low);

    // Fold the metal pans up the pitch. Stop each seam at the
    // valley below and the ridge or the well flashing above.
    const courses = Math.round(span / 0.62);
    for (let j = 1; j < courses; j++) {
      const t = span * j / courses;
      const start = Math.max(eaves, valley(t, i));
      const high = runs.some(([a, b]) => a <= t && t <= b);
      // The folds slip beneath the ridge cover or into the well.
      // Flatten their feet into the pan before the valley flashing.
      const finish = high ? peak - pitch * 0.115 : low.y;
      if (finish < start + 0.09) continue;
      const fold = (y, width, rise) => {
        const v = foot.clone().lerp(ridge, (y - eaves) / (peak - eaves));
        return [-width, -0.014, 0.014, width].map((d, k) => {
          const u = shift(v, t + d);
          if (k === 1 || k === 2) u.y += rise;
          return u;
        });
      };
      const toe = fold(start + 0.006, 0.062, 0.005);
      const heel = fold(start + 0.067, 0.031, 0.048);
      const head = fold(finish, 0.031, 0.048);
      for (const [a, b] of [[toe, heel], [heel, head]]) {
        for (let k = 0; k < 3; k++) {
          const strip = [a[k], a[k + 1], b[k + 1], b[k]];
          surface(k === 0 ? roofs[1] : silver, ...(i ? strip.reverse() : strip));
        }
      }
    }
  }
  const cap = t => [-0.22, 0, 0.22].map(x => {
    const [u, v] = front.point(half + x, -t);
    return new Vector3(u, x ? peak - pitch * 0.22 : peak + 0.105, v);
  });
  // Close each cut facing into the well, including the fold of
  // the ridge cap. The exposed gables alone have stone pediments.
  const close = (frame, depth, fold) => {
    const outer = triangle(frame, 0, depth);
    const inner = triangle(frame, 0.56, depth - 0.026);
    for (let j = 0; j < 2; j++) surface(silver, inner[j], outer[j], outer[j + 1], inner[j + 1]);
    surface(roofs[1], ...inner);
    surface(silver, ...fold);
  };
  for (const [a, b] of runs) {
    const near = cap(a), far = cap(b);
    for (let j = 0; j < 2; j++) surface(silver, near[j], far[j], far[j + 1], near[j + 1]);
    if (a > 0) close(front, a, near);
    if (b < span || runs.length === 1) close(back, span - b, far.reverse());
  }

  for (const f of runs.length === 1 ? [front] : [front, back]) {
    let outer = triangle(f, 0, 0);
    // Fold the metal lip under the roof, then step the stone mouldings
    // back to the plain, recessed tympanum.
    for (const [inset, depth, tone] of [
      [0, -0.16, silver], [0.32, -0.16, silver], [0.32, -0.084, roofs[1]],
      [0.54, -0.084, cornice], [0.72, -0.132, lintel], [1.14, -0.132, stone],
      [1.14, 0.063, roofs[1]], [1.32, 0.063, granite], [1.51, 0.172, cornice],
      [1.72, 0.172, lintel], [1.72, 0.41, granite],
    ]) {
      const inner = triangle(f, inset, depth);
      for (let j = 0; j < 2; j++) surface(tone, inner[j], outer[j], outer[j + 1], inner[j + 1]);
      outer = inner;
    }
    surface(stucco, ...outer);
    // Return the sloping moulding across the bottom of the pediment.
    // Both ends die into the rakes at their own height above the eave.
    const sill = (rise, depth) => {
      const inset = 1.72 + rise / pitch;
      return [inset, f.length - inset].map(x => {
        const [u, v] = f.point(x, -depth);
        return new Vector3(u, eaves + rise, v);
      });
    };
    let lip = sill(0, 0.015);
    for (const [rise, depth, tone] of [[0.06, 0.015, silver], [0.104, 0.18, granite],
      [0.18, 0.18, stone], [0.22, 0.41, cornice]]) {
      const next = sill(rise, depth);
      surface(tone, lip[0], next[0], next[1], lip[1]);
      lip = next;
    }
  }
}

// A shallow metal roof drains to the square perimeter below the
// three ridges. Step the flashing up onto the faceted drum, keeping
// the folds aligned with the columns above.
function roofWell(mass, { rect, point, length }, axis) {
  const x = length / 2, centre = point(x, -ridgeDepth);
  const square = r => rect(x - r, x + r, -ridgeDepth + r, -ridgeDepth - r);
  const rim = (r, width, base, top, tone) => mass.block(square(r), {
    holes: [square(r - width).reverse()], base, top, tone, roof: tone, edges: false,
  });
  mass.block(square(wellHalf + 0.015), { base: eaves, top: deck, tone: roofs[1], roof: silver, edges: false });
  rim(wellHalf, 0.46, deck, deck + 0.024, roofs[1]);
  rim(wellHalf, 0.13, deck + 0.024, deck + 0.19, slate);
  rim(wellHalf + 0.04, 0.21, deck + 0.19, deck + 0.245, silver);
  const ring = r => circle(centre, r, 16, axis);
  mass.loft(ring(5.42), ring(5.03), deck, deck + 0.23, silver);
  mass.loft(ring(5.03), ring(4.9), deck + 0.23, deck + 0.32, roofs[1]);
  around(mass, ring(4.92), ({ length: w, band, panel }) => {
    const half = w / 2;
    band(half - 0.027, half + 0.027, deck + 0.3, 16.55, 0.043, silver);
    panel(0, w, 16.37, 16.55, silver, 0.008, roofs[1]);
  });
}

// Set a stone on each column axis and one in each opening. This
// keeps both pairs of rail sockets on the centre stone, clear of
// the joints. The last tread continues into the two landing courses.
const going = 0.22, rise = landing / 6, jointDepth = 0.016, landingBack = -3.34;
function porticoSteps(mass, f) {
  const { length: w, rect, panel } = f;
  const middle = w / 2;
  const cuts = stairJoints(w);

  for (let i = 0; i < 6; i++) {
    const top = (i + 1) * rise, nose = i ? -i * going + 0.03 : 0;
    const edge = nose - 0.03, bed = i === 5 ? -2.13 : -(i + 1) * going;
    // The lowest riser is the face of the foundation. Recess the
    // bedding below each cap so the stone joints have a real bottom.
    if (i) mass.block(rect(0.12, w - 0.12, edge, landingBack), {
      base: i * rise - jointDepth, top: top - jointDepth, tone: granite, roof: cornice, edges: false,
    });
    for (let j = 1; j < cuts.length; j++) {
      const l = cuts[j - 1], r = cuts[j];
      if (j > 1) panel(l - 0.009, l + 0.009, i * rise, top - 0.054, cornice, edge + 0.006);
      const finish = (i + j) % 3 ? stone : granite;
      const slab = (d, inset) => rect(l + inset, r - inset, d, bed);
      mass.loft(slab(edge, 0.007), slab(nose, 0.007), top - 0.065, top - 0.052, cornice);
      mass.loft(slab(nose, 0.007), slab(nose, 0.007), top - 0.052, top - 0.014, lintel);
      mass.loft(slab(nose, 0.007), slab(nose - 0.014, 0.012), top - 0.014, top, finish, { cap: true });
      if (i === 5) mass.block(rect(l + 0.012, r - 0.012, bed - 0.018, landingBack), {
        base: top - jointDepth, top, tone: granite, roof: j % 3 ? stone : granite, edges: false,
      });
    }
  }
  // On the exposed avenue cheek each pair of risers shares a stone.
  const cheek = face(mass, f.point(w - 0.12), f.point(w - 0.12, landingBack));
  for (let i = 0; i < 3; i++) {
    const y = i * 2 * rise, x = i === 1 ? 1.52 : 2.32;
    if (i) cheek.panel(i * 2 * going, cheek.length, y - jointDepth, y, cornice, 0.006);
    cheek.panel(x - 0.009, x + 0.009, y, y + 2 * rise - jointDepth, cornice, 0.006);
  }
  for (const x of [middle - 0.65, middle + 0.65]) stairRail(mass, f, x, landing);
}

// The projecting edge faces Bank Street. Measure along it and back
// into the hall. The full step, column bases and cornices stay within
// the eight retained OSM corners, including the two small returns.
function portico(mass, f, columnPitch, shadows) {
  const { length: w, rect } = f;
  porticoSteps(mass, f);
  porticoFittings(mass, f, shadows, columnPitch, landing, beam);
  for (let i = 0; i < 6; i++) {
    const x = 1.3 + i * columnPitch;
    porticoColumn(mass, f, x, landing, beam);
  }

  // The front fascia closes the ends of the five ceiling recesses.
  f.band(0.18, w - 0.18, beam - 0.15, beam, -0.27, stone, -0.58);
  corniceCourses(mass, d => rect(0.14 - d, w - 0.14 + d, -0.26 + d, -3.64));
  // Cross gable above the open porch. End its ridge at the roof well.
  gable(mass, rect(0.08, w - 0.08, -0.08, -ridgeDepth + wellHalf), porchPeak,
    t => eaves + hallPitch * (t + 0.08 - 3.42));
}

// The garden ramp turns onto the portico. Keep the outer wall, the
// stone flags and both runs of ironwork on the same six-bay pitch.
function gardenRamp(mass, { rect, band, point }, shadows) {
  const start = -11.7, turn = -3.29, front = -1.24;
  const outside = -5.7, inside = -3.73, last = -0.1;
  const returnPitch = (last - outside) / 4, first = start + 0.071;
  const pitch = (turn - start) / 6, grade = landing / (turn - start);
  const at = i => start + pitch * i;
  const level = d => (d - start) * grade;

  // A horizontal slice through a sloping bar is longer than its
  // thickness. Clip the two ends vertically at the posts so the
  // handrail doesn't project into the path at the foot of the ramp.
  function rake(l, r, a, b, lift, thickness, tone) {
    const run = thickness / grade, low = level(a) + lift, high = level(b) + lift;
    const foot = rect(l, r, a + run, a), head = rect(l, r, b, b - run);
    // The coping starts with a full section cut flush at grade.
    if (low >= 0) mass.loft(rect(l, r, a + 0.001, a), foot, low, low + thickness, tone, { soffit: true });
    mass.loft(foot, head, low + thickness, high, tone);
    mass.loft(head, rect(l, r, b, b - 0.001), high, high + thickness, tone, { cap: true });
  }

  // Expose the bedding between flags on the same axes as the posts.
  const section = d => rect(-5.8, -3.62, turn, d);
  mass.loft(section(start), section(turn - 0.01), 0, landing, stone, { cap: true });
  mass.block(rect(-5.8, 0.12, -1.14, turn), { top: landing, tone: stone, roof: granite });
  for (let i = 0; i < 6; i++) {
    const a = at(i) + 0.009, b = at(i + 1) - 0.009;
    rake(-5.61, -3.82, a, b, 0, 0.014, i % 3 ? granite : stone);
  }
  for (let i = 0; i < 4; i++) {
    const x = outside + i * returnPitch;
    band(x + 0.009, x + returnPitch - 0.009, landing, landing + 0.014, front - 0.09, stone, turn);
  }

  // Return the hall's granite courses around the landing. Cut each
  // joint off where it meets the sloping underside of the coping.
  const cut = y => start + (y + 0.12) / grade;
  const side = d => point(-5.8, d), endFace = x => point(x, -1.14);
  const foot = y => rect(-5.831, -5.79, -1.14, cut(y));
  mass.loft(foot(0), foot(0.21), 0, 0.21, granite);
  mass.loft(foot(0.21), foot(0.296), 0.21, 0.296, stone, { cap: true });
  band(-5.831, 0, 0, 0.21, -1.109, granite, -1.14);
  band(-5.831, 0, 0.21, 0.296, -1.109, stone, -1.14);
  mass.panel(side(cut(0.732)), side(-1.14), 0.713, 0.732, cornice, 0.008);
  mass.panel(endFace(-5.8), endFace(0), 0.713, 0.732, cornice, 0.008);
  for (const [bottom, top, offset] of [[0.296, 0.713, 0.5], [0.732, 1.14, 1]]) {
    for (let d = -1.14 - pitch * offset; d > cut(bottom); d -= pitch) {
      mass.panel(side(d - 0.009), side(d + 0.009), bottom, Math.min(top, level(d) - 0.12), cornice, 0.008);
    }
    for (let x = outside + returnPitch * offset; x < last - 0.01; x += returnPitch) {
      mass.panel(endFace(x - 0.009), endFace(x + 0.009), bottom, top, cornice, 0.008);
    }
  }
  rake(-5.84, -5.8, start, turn, -0.12, 0.12, lintel);
  band(-5.84, 0, landing - 0.12, landing, -1.09, lintel, -1.21);
  band(-5.84, -5.77, landing - 0.12, landing, -1.21, lintel, turn);
  // Fade onto the brick walk outside the two exposed faces.
  shadows.patch(0, STREET, 0, 0, [
    [rect(-5.84, -5.76, -1.14, cut(0)), 0.51],
    [rect(-5.93, -5.68, -1.1, start + 0.44), 0.18],
    [rect(-6.12, -5.6, -1.03, start), 0],
  ]);
  shadows.patch(0, STREET, 0, 0, [
    [rect(-5.8, -0.08, -1.1, -1.18), 0.51],
    [rect(-5.85, 0, -1.01, -1.26), 0.18],
    [rect(-5.99, 0.16, -0.82, -1.42), 0],
  ]);
  for (const [y, h, width, tone] of [[0, 0.054, 0.082, granite], [0.054, 0.036, 0.094, lintel]]) {
    for (const x of [outside, inside]) rake(x - width, x + width, start, turn, y, h, tone);
    band(outside - width, outside + width, landing + y, landing + y + h, front - width, tone, turn);
    band(outside - width, 0, landing + y, landing + y + h, front + width, tone, front - width);
  }

  // Seat the uprights in stepped shoes and stop the slender pickets
  // at the lower rail. The corner post serves both legs of the return.
  function post(x, d, base, upright) {
    const bar = (r, low, high, tone) => band(x - r, x + r, base + low, base + high, d + r, tone, d - r);
    if (!upright) return bar(0.0125, 0.172, 0.967, slate);
    bar(0.064, 0.078, 0.12, slate);
    bar(0.045, 0.12, 0.162, bronze);
    bar(0.033, 0.162, 1.036, slate);
    bar(0.042, 0.91, 0.95, bronze);
    bar(0.048, 1.023, 1.046, bronze);
    const cap = r => rect(x - r, x + r, d + r, d - r);
    mass.loft(cap(0.048), cap(0.024), base + 1.046, base + 1.069, slate, { cap: true });
  }
  for (let i = 0; i <= 36; i++) post(outside + i * returnPitch / 9, front, landing, i % 9 === 0);
  for (let i = 1; i < 13; i++) post(outside, front + (turn - front) * i / 13, landing, false);
  for (const x of [outside, inside]) {
    for (let i = 0; i <= 54; i++) {
      const d = i ? at(i / 9) : first;
      post(x, d, level(d), i % 9 === 0);
    }
  }
  for (const [y, h, r] of [[0.152, 0.04, 0.022], [0.95, 0.03, 0.028]]) {
    for (const x of [outside, inside]) rake(x - r, x + r, first, turn, y, h, slate);
    band(outside - r, outside + r, landing + y, landing + y + h, front - r, slate, turn);
    band(outside - r, last, landing + y, landing + y + h, front + r, slate, front - r);
  }
  // A round grip beds into the upper flat bar between the capped posts.
  const grip = landing + 1.003;
  for (const x of [outside, inside]) {
    tube(mass, point(x, first), level(first) + 1.003, point(x, turn), grip, 0.036, slate);
  }
  tube(mass, point(outside, turn), grip, point(outside, front), grip, 0.036, slate);
  tube(mass, point(outside, front), grip, point(last, front), grip, 0.036, slate);
}

// The extract's one-level estimate misses the two-storey hall and
// cupola. Proportions follow the Virginia historic register's front
// and oblique photographs of Norfolk City Hall (DHR 122-0019).
export function macArthurMemorial(mass, ring, shadows, glass) {
  const front = face(mass, ring[3], ring[4]);
  const { rect, point, length: w } = front;
  const outline = foundation(ring, point);
  const hall = rect(-3.28, end - 0.3, -3.61, -23.46);
  outline.forEach(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    shadows.pad((x + u) / 2, STREET, (z + v) / 2, Math.hypot(u - x, v - z), 0.16, Math.atan2(z - v, u - x), 1.4);
  });
  const garden = face(mass, hall[3], hall[0]);
  const mid = garden.length / 2;
  const [a, b, c, d] = garden.rect(mid - 0.92, mid + 0.92, 0.298, -reveal);
  const plinth = [ring[0], a, d, c, b, ring[1], ring[2]];
  // Leave room for the first nosing inside the mapped step line
  // and end the rear plinth flush against the landing stones.
  const base = rise - jointDepth;
  mass.block([...plinth, point(0.001, -0.03), point(w - 0.001, -0.03), ...outline.slice(5)], {
    top: base, tone: granite, roof: cornice,
  });
  mass.block([...plinth, point(0.12, landingBack), point(w - 0.12, landingBack), ...outline.slice(5)], {
    base, top: landing, tone: granite, roof: stone,
  });
  for (const i of [5, 6, 7]) graniteBase(face(mass, outline[i], outline[(i + 1) % outline.length]));
  graniteBase(face(mass, ring[0], a));
  const columnPitch = (w - 2.6) / 5;
  elevations(mass, glass, hall, 3.28 + w / 2, columnPitch);
  corniceCourses(mass, d => rect(-3.43 - d, end - 0.13 + d, -3.44 + d, -23.57 - d));
  // Turn the main ridge across the portico, from the avenue to the garden.
  const [gardenFront, avenueFront, avenueRear, gardenRear] = rect(-3.51, end - 0.04, -3.42, -23.62);
  const half = w / 2 - 0.08, porchPitch = (porchPeak - eaves) / half;
  gable(mass, [avenueFront, avenueRear, gardenRear, gardenFront], hallPeak,
    (t, rear) => rear ? eaves : porchPeak - porchPitch * Math.abs(end - 0.04 - t - w / 2),
    end - 0.04 - w / 2);
  // Valley flashing runs from each inside corner to the well.
  for (const side of [-1, 1]) {
    const flashing = rise => {
      const x = w / 2 + side * (half - rise / porchPitch), d = -3.42 - rise / hallPitch;
      return [point(x - 0.095, d), point(x + 0.095, d)];
    };
    const height = (ridgeDepth - 3.42 - wellHalf) * hallPitch, lip = eaves + 0.043;
    mass.loft(flashing(0), flashing(height), lip, lip + height, roofs[1]);
  }
  // The register's garden elevation shows a single capped stack
  // just in from the rake. Bury the foot in the rear pitch.
  const stack = d => rect(-2.18 - d, -1.13 + d, -17.11 + d, -18.24 - d);
  const foot = hallPeak - (18.24 - ridgeDepth) * hallPitch;
  mass.block(stack(0), { base: foot - 0.06, top: 16.04, tone: granite, edges: false });
  for (const [base, top, d, tone] of [[16.04, 16.12, 0.05, cornice],
    [16.12, 16.26, 0.106, stone], [16.26, 16.31, 0.134, silver]]) {
    mass.block(stack(d), { base, top, tone, roof: tone, soffit: true, edges: false });
  }
  portico(mass, front, columnPitch, shadows);
  gardenRamp(mass, front, shadows);
  const axis = Math.atan2(ring[4][1] - ring[3][1], ring[4][0] - ring[3][0]);
  roofWell(mass, front, axis);
  cupola(mass, point(w / 2, -ridgeDepth), deck, axis);
}
