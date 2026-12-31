import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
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
    const fascia = section(0.94, 0.84);
    mass.loft(fascia, fascia, low - 0.19, low, t.masonry[1], { soffit: true });
    mass.loft(section(0.94, 0), section(0.14, 0), low, high, t.masonry[1], { cap: true, soffit: true });
    const count = Math.round(w / 0.28);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * w / count;
      const roll = d => f.rect(x - 0.052, x + 0.052, d, d - 0.1);
      mass.loft(roll(1.01), roll(0.2), low, high, t.masonry[0], { cap: true });
    }
  }
  slope(front, length, true);
  slope(side, side.length, false);
  const hip = d => front.rect(-d * mitre - 0.105, -d * mitre + 0.105, d + 0.105, d - 0.105);
  mass.loft(hip(0.94), hip(0.14), low, high + 0.075, t.masonry[0], { cap: true });
}
