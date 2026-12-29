import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { brickFace, face } from './StreetFront.js';

const { bronze, cornice, exchangeStone, lintel, precast, recess, silver, slate } = FRONTAGE;

// Turn the limestone into each opening. Carry the joints around the
// blade and into the deep slot, closing the backs against the mullions.
function reveal(mass, formwork, bank, x, side, front, back, low, high) {
  const a = bank.point(x, front), b = bank.point(x, back);
  const jamb = side > 0 ? face(mass, a, b) : face(mass, b, a);
  const pitch = (high - low) / 3;
  jamb.band(0, jamb.length, low, high, 0.018, recess, -0.026);
  for (let i = 0; i < 3; i++) {
    const y = low + i * pitch;
    jamb.band(0, jamb.length, y + 0.016, y + pitch - 0.016, 0.046, precast, 0.012);
    brickFace(formwork, jamb.point(0, 0.046), jamb.point(jamb.length, 0.046),
      y + pitch - 0.016, exchangeStone, y + 0.016, { scale: 1.8, rise: y });
  }
}

export function galleryReveal(mass, formwork, bank, left, right, lights) {
  const { band, rect } = bank;
  const pitch = (right - left) / lights;
  for (const [x, sign] of [[left, 1], [right, -1]]) {
    const front = x === 14.76 || x === 16.58 ? 1.64 : 1.34;
    reveal(mass, formwork, bank, x, sign, front, -1.71, 4.52, 13.09);
  }
  // Sloped stone pans drain over a folded bronze lip. The soffit
  // joints and recessed light slots follow the new glazing divisions.
  for (let i = 0; i < lights; i++) {
    const a = left + i * pitch + 0.012, b = a + pitch - 0.024;
    mass.loft(rect(a, b, 1.402, -1.78), rect(a, b, -1.68, -1.78),
      4.518, 4.636, cornice, { cap: true });
    band(a, b, 4.483, 4.532, 1.414, bronze, 1.31);
    band(a, b, 13.046, 13.09, 1.327, precast, -1.71);
    band(a + 0.12, b - 0.12, 13.012, 13.046, 0.96, bronze, 0.816);
    band(a + 0.16, b - 0.16, 13.004, 13.012, 0.942, lintel, 0.834);
  }
}

export function festivalEntry(mass, formwork, bank, doors) {
  const { length, band, rect } = doors;
  const pitch = length / 6, mid = length / 2;
  reveal(mass, formwork, bank, 13.68, 1, 0.065, -1.28, 0.035, 3.156);
  reveal(mass, formwork, bank, 20.56, -1, 0.065, -1.28, 0.035, 3.156);
  // Align the flags with the door leaves and sidelights. Cut around
  // the recessed mat and ease the outer edge down to the fan paving.
  for (let j = 0; j < 6; j++) {
    const a = Math.max(0.31, j * pitch + 0.009);
    const b = Math.min(length - 0.31, (j + 1) * pitch - 0.009);
    const mat = j === 2 || j === 3;
    band(a, b, 0.032, 0.041, 1.434, j % 2 ? cornice : FRONTAGE.roofs[2], mat ? 1.216 : 0.115);
    mass.loft(rect(a, b, 1.536, 1.425), rect(a, b, 1.434, 1.425), 0, 0.041, cornice, { cap: true });
    if (mat) continue;
    band(a, b, 0.04, 0.153, 0.171, slate);
    band(a, b, 0.153, 0.176, 0.188, silver);
  }
  // Tubular pulls stand off the meeting rails on short angled returns.
  for (const side of [-1, 1]) {
    const x = mid + 0.142 * side;
    const grip = (d, r) => Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return doors.point(x + Math.cos(a) * r, d + Math.sin(a) * r);
    });
    const shaft = grip(0.279, 0.024), foot = grip(0.142, 0.028);
    mass.loft(foot, shaft, 0.883, 0.949, silver, { soffit: true });
    mass.loft(shaft, shaft, 0.949, 1.628, silver);
    mass.loft(shaft, foot, 1.628, 1.694, silver, { cap: true });
    band(x - 0.046, x + 0.046, 0.845, 1.728, 0.156, bronze, 0.046);
  }
  // Shielded wall washers under the overhanging gallery.
  for (const x of [5.72, 8.93, 12.14]) {
    bank.band(x - 0.48, x + 0.48, 3.208, 3.29, 0.73, slate, 0.43);
    bank.band(x - 0.416, x + 0.416, 3.191, 3.208, 0.694, lintel, 0.46);
  }
}

// Clip the two planted strips to the widening entrance fan and the
// straight through walk. All foliage stays behind the curb and away
// from the brick header on the walker side.
export function festivalBeds(shrubs, shadows, grass, edge, walkX) {
  for (const [start, end] of [[129.3, 141.9], [151.35, 162]]) {
    const outside = z => edge(z, 0.43)[0], inside = z => walkX(z) - 1.31;
    grass.shape([[outside(start), start], [outside(end), end],
      [inside(end - 0.48), end - 0.48], [inside(start + 0.48), start + 0.48]]);
    const count = Math.round((end - start) / 0.6);
    for (let i = 1; i < count; i++) {
      const z = start + i * (end - start) / count;
      const x = (outside(z) + inside(z)) / 2;
      const r = Math.min(0.39, (inside(z) - outside(z)) * 0.47);
      const h = i <= 2 || i >= count - 2 ? 0.375 : 0.195 + 0.054 * Math.sin(2.42 * i);
      const tuft = new IcosahedronGeometry(1, 1).rotateY(i * 1.72).scale(r, h, 0.425);
      shrubs.add(tuft, x, STREET + h * 0.42, z);
      shadows.disc(x, STREET, z, r * 0.75, 0.24, 0.49);
    }
  }
}
