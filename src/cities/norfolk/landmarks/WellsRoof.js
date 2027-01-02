import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, roundel } from './NorthTrim.js';

// The surviving acroterion in the renovation views. The leaf faces
// meet above a flared square foot at the arcade end of the ridge.
function crest(mass, f, x, z, y) {
  const foot = r => f.rect(x - r, x + r, z + r, z - r);
  mass.loft(foot(0.58), foot(0.4), y - 0.32, y + 0.18, t.masonry[0]);
  mass.loft(foot(0.4), foot(0.49), y + 0.18, y + 0.31, t.stone, { cap: true });
  const [a, b, c, d] = foot(0.38);
  for (const wall of [face(mass, a, b), face(mass, b, c), face(mass, d, a)]) {
    const leaf = r => wall.rect(0.38 - r, 0.38 + r, 0, -0.14);
    mass.loft(leaf(0.36), leaf(0.4), y + 0.31, y + 0.84, t.stone);
    mass.loft(leaf(0.4), leaf(0.29), y + 0.84, y + 1.13, t.stone);
    mass.loft(leaf(0.29), leaf(0.012), y + 1.13, y + 1.44, t.stone, { cap: true });
    roundel(mass, wall, 0.38, y + 0.79, 0.325, 0.014, t.bronze, 10);
    for (let i = -3; i <= 3; i++) {
      const angle = i * 0.46;
      bar(mass, wall, 0.38, y + 0.65, 0.38 + 0.33 * Math.sin(angle),
        y + 0.71 + 0.53 * Math.cos(angle), 0.052, 0.044, t.precast);
    }
    roundel(mass, wall, 0.38, y + 0.64, 0.093, 0.081, t.shop, 8);
  }
}

// In the early oblique view the pantiles run straight up each slope
// and stop at the hips. Lay the courses across all four pitches at once.
export function loggiaRoof(mass, f, left, top) {
  const { length: w, rect, band } = f;
  const x = (left + w) / 2, z = -2.35;
  const eave = top + 0.26, rise = 3.12;
  const half = (w - left) / 2 + 0.51, ridge = (w - left) / 2 - 2.12;
  band(left - 0.55, w + 0.55, top, eave, 1.03, t.cornice, -5.7);
  const section = (u, lip) => {
    const dx = half - u * (half - ridge) + lip, dz = 3.41 - u * 3.33 + lip;
    return rect(x - dx, x + dx, z + dz, z - dz);
  };
  const rows = 13;
  for (let i = 0; i < rows; i++) {
    const a = i / rows, b = (i + 1) / rows;
    mass.loft(section(a, 0.045), section(b, 0), eave + rise * a, eave + rise * b,
      t.masonry[2], { soffit: true, cap: i === rows - 1 });
  }
  const roll = (u, d, r) => rect(u - r, u + r, d + r, d - r);
  for (const s of [-1, 1]) {
    for (let i = -22; i <= 22; i++) {
      const dx = i * 0.25, u = Math.min(1, (half - Math.abs(dx)) / (half - ridge));
      const tile = v => roll(x + dx, z + s * (3.43 - v * 3.33), 0.073);
      mass.loft(tile(0), tile(u), eave, eave + rise * u, t.masonry[0], { cap: true });
    }
    for (let i = -13; i <= 13; i++) {
      const dz = i * 0.25, u = Math.min(1, (3.41 - Math.abs(dz)) / 3.33);
      const tile = v => roll(x + s * (half + 0.02 - v * (half - ridge)), z + dz, 0.073);
      mass.loft(tile(0), tile(u), eave, eave + rise * u, t.masonry[0], { cap: true });
    }
    for (const side of [-1, 1]) {
      mass.loft(roll(x + s * half, z + side * 3.41, 0.12), roll(x + s * ridge, z + side * 0.08, 0.12),
        eave, eave + rise + 0.1, t.masonry[1], { cap: true });
    }
  }
  band(x - ridge - 0.13, x + ridge + 0.13, eave + rise - 0.04, eave + rise + 0.16, z + 0.21, t.masonry[0], z - 0.21);
  crest(mass, f, x - ridge, z, eave + rise);
}

// Follow the surveyed turn onto the short shop return, sharing a
// single diagonal hip between the two runs of clay rolls.
export function arcadeRoof(mass, front, side, length) {
  const angle = f => {
    const [x, z] = f.point(0), [u, v] = f.point(1);
    return Math.atan2(v - z, u - x);
  };
  const mitre = Math.tan((angle(front) - angle(side)) / 2);
  const low = 8.06, high = 8.88;
  function slope(f, w, start) {
    const section = (out, back) => start
      ? [f.point(-out * mitre, out), f.point(w, out), f.point(w, back), f.point(-back * mitre, back)]
      : [f.point(0, out), f.point(w + out * mitre, out), f.point(w + back * mitre, back), f.point(0, back)];
    // Mitre both projecting courses on the roof hip. The lower one
    // shelters the glass and the upper one bears on the brackets.
    const course = (y, h, depth, tone) => {
      const plan = section(depth, 0);
      mass.loft(plan, plan, y, h, tone, { cap: true, soffit: true });
    };
    course(3.61, 3.81, 0.46, t.precast);
    course(3.81, 4.01, 0.51, t.lintel);
    course(7.78, 7.93, 0.85, t.precast);
    course(7.93, low, 0.94, t.lintel);
    mass.loft(section(0.94, 0), section(0.14, 0), low, high, t.masonry[1], { cap: true, soffit: true });
    // Shorten the last few rolls where they run into the hip cap.
    const count = Math.round(w / 0.28);
    for (let i = -3; i < count; i++) {
      const u = (i + 0.5) * w / count;
      const x = start ? u : w - u;
      const depth = Math.max(0.2, -u / mitre + 0.04);
      const roll = d => f.rect(x - 0.052, x + 0.052, d, d - 0.1);
      mass.loft(roll(1.01), roll(depth), low, high - (depth - 0.2) * (high - low) / 0.81,
        t.masonry[0], { cap: true });
    }
  }
  slope(front, length, true);
  slope(side, side.length, false);
  const hip = d => front.rect(-d * mitre - 0.105, -d * mitre + 0.105, d + 0.105, d - 0.105);
  mass.loft(hip(0.94), hip(0.14), low, high + 0.075, t.masonry[0], { cap: true });
}

// The auditorium is slightly skew. Pitch each membrane to the midpoint
// of its ridge edge. The hip and ridge flashing cover the small variation
// in height (just over a centimetre at the ends of the long runs).
export function hallRoof(mass, decks, eaves, ridge, low, high) {
  mass.loft(eaves, ridge, low, high, t.roofs[0], { cap: true });
  const cap = ([x, z]) => [[x - 0.08, z - 0.08], [x + 0.08, z - 0.08],
    [x + 0.08, z + 0.08], [x - 0.08, z + 0.08]];
  for (const [i, a] of eaves.entries()) {
    const j = (i + 1) % eaves.length, b = eaves[j];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const run = ([x, z]) => ((z - a[1]) * dx - (x - a[0]) * dz) / Math.hypot(dx, dz);
    const pitch = (high - low) / ((run(ridge[i]) + run(ridge[j])) / 2);
    roofSheets(decks, [a, b, ridge[j], ridge[i]], low + 0.035, 0, 0.87, pitch);
    mass.loft(cap(a), cap(ridge[i]), low + 0.055, high + 0.085, t.slate, { cap: true });
  }
  mass.block(ridge, { base: high, top: high + 0.11, tone: t.slate, edges: false });
}

// Keep the inferred pair of metal smoke vents low behind the fly
// parapet. Run their hinges along the stage, parallel to Monticello.
export function flyRoof(mass, stage, top) {
  const wall = face(mass, stage[3], stage[0]);
  const { rect, band, length } = wall;
  const depth = face(mass, stage[0], stage[1]).length / 2;
  for (const fraction of [0.31, 0.69]) {
    const x = length * fraction;
    band(x - 2.56, x + 2.56, top, top + 0.13, 1.92 - depth, t.slate, -depth - 1.92);
    band(x - 2.39, x + 2.39, top + 0.13, top + 0.54, 1.75 - depth, t.roofs[1], -depth - 1.75);
    band(x - 2.46, x + 2.46, top + 0.5, top + 0.58, 1.82 - depth, t.silver, -depth - 1.82);
    const lid = (a, b, half, rise, tone) => {
      mass.loft(rect(a, b, half - depth, -depth - half), rect(a, b, 0.06 - depth, -depth - 0.06),
        top + 0.58, top + rise, tone, { cap: true });
    };
    lid(x - 2.4, x + 2.4, 1.77, 1.19, t.slate);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.18;
      lid(u - 0.042, u + 0.042, 1.81, 1.25, t.silver);
    }
    band(x - 2.44, x + 2.44, top + 1.17, top + 1.29, 0.11 - depth, t.roofs[1], -depth - 0.11);
    for (const side of [-1, 1]) {
      const hinge = side * 1.76 - depth;
      for (const dx of [-1.77, -0.59, 0.59, 1.77]) {
        band(x + dx - 0.19, x + dx + 0.19, top + 0.52, top + 0.66, hinge + 0.12, t.bronze, hinge - 0.12);
      }
    }
  }

  // Turn the membrane up the inside of the four parapets. Terminate
  // the counterflashing under the existing stone coping.
  for (const [i, a] of stage.entries()) {
    const f = face(mass, a, stage[(i + 1) % stage.length]);
    f.band(0, f.length, top, top + 0.34, 0.02, t.slate, -0.18);
    f.band(0, f.length, top + 0.3, top + 0.37, -0.15, t.roofs[1], -0.22);
  }
}
