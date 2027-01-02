import { Color } from 'three';
import { FRONTAGE as t, TONES } from '../materials.js';
import { circle, turned } from './MemorialDome.js';
import { STREET } from './PodiumLevels.js';

const [stone, granite, stucco] = TONES.commercial;
const shaft = new Color(t.precast).lerp(new Color(t.hotelGlass[0]), 0.39).lerp(new Color(t.exchangeStone), 0.14);
const bedJoint = shaft.clone().lerp(new Color(t.hotelGlass[0]), 0.42);

// The register views show smooth, gently tapering shafts with fine
// joints between the granite drums. Turn the mouldings around the same
// axis as the shaft so the highlights continue through the neck.
export function porticoColumn(mass, { point, rect, band }, x, landing, beam) {
  const centre = point(x, -2.13);
  const ring = radius => circle(centre, radius, 32);
  const square = rect(x - 1, x + 1, -1.13, -3.13);
  // Ease the bottom and top of the square pedestal into narrow
  // bevels, with a recessed bed below the shaft's round mouldings.
  const bed = rect(x - 0.974, x + 0.974, -1.156, -3.104);
  mass.loft(bed, square, landing, landing + 0.038, t.cornice);
  mass.loft(square, square, landing + 0.038, landing + 0.246, stone);
  mass.loft(square, bed, landing + 0.246, landing + 0.272, t.lintel, { cap: true });
  mass.loft(ring(0.934), ring(0.94), landing + 0.272, landing + 0.3, granite);
  const profile = (y, r, courses) => {
    for (const [height, radius, tone] of courses) {
      mass.loft(ring(r), ring(radius), y, y + height, tone);
      y += height;
      r = radius;
    }
  };
  profile(landing + 0.3, 0.94, [
    [0.04, 0.985, granite], [0.064, 0.99, t.lintel], [0.058, 0.949, stone],
    [0.035, 0.897, t.cornice], [0.045, 0.927, granite], [0.045, 0.909, stucco],
    [0.033, 0.88, stone],
  ]);
  // A slight convexity above the plinth softens the taper.
  const foot = landing + 0.62, height = beam - 0.82 - foot;
  const sections = [0, 0.214, 0.216, 0.493, 0.495, 0.772, 0.774, 1].map(u => [
    0.88 - 0.12 * u + 0.036 * Math.sin(Math.PI * u), foot + u * height,
    (-0.12 + 0.036 * Math.PI * Math.cos(Math.PI * u)) / height,
  ]);
  turned(mass, centre, 32, 0, sections, i => i % 2 ? shaft : bedJoint);
  profile(beam - 0.82, 0.76, [
    [0.033, 0.811, stone], [0.045, 0.811, t.lintel], [0.022, 0.765, t.cornice],
    [0.134, 0.765, shaft], [0.04, 0.822, granite], [0.042, 0.822, t.lintel],
    [0.036, 0.794, t.cornice], [0.114, 0.945, stone], [0.062, 0.98, stucco],
    [0.052, 0.98, t.lintel],
  ]);
  // The broad square cap carries a narrower beam back to the hall.
  mass.loft(bed, square, beam - 0.24, beam - 0.19, granite, { soffit: true });
  mass.block(square, { base: beam - 0.19, top: beam - 0.115, tone: t.lintel, edges: false });
  band(x - 0.88, x + 0.88, beam - 0.115, beam, -0.58, stone, -3.44);
}

// The apron and stair share a half-bay bond. Keep a full stone
// beneath each column and both rail sockets on the middle block.
export function stairJoints(length) {
  const pitch = (length - 2.6) / 5;
  const cuts = [0.12];
  for (let i = 0; i < 10; i++) cuts.push(length / 2 + (i - 4.5) * pitch / 2);
  cuts.push(length - 0.12);
  return cuts;
}

// Return the moulding around all four edges of each ceiling recess.
// The bronze light stays on the column centreline, slightly behind
// the middle of the coffer to leave room for the front architrave.
function porticoCeiling(mass, { rect }, x, pitch, beam, ring) {
  const half = pitch / 2 - 0.88;
  const field = d => rect(x - half + d, x + half - d, -0.58 - d, -3.44 + d);
  const opening = d => field(d).reverse();
  mass.block(field(0), { holes: [opening(0.076)], base: beam - 0.108, top: beam - 0.02,
    tone: t.lintel, soffit: true, edges: false });
  mass.loft(opening(0.076), opening(0.133), beam - 0.108, beam - 0.061, granite);
  mass.loft(opening(0.133), opening(0.168), beam - 0.061, beam - 0.056, t.lintel);
  mass.loft(opening(0.168), opening(0.168), beam - 0.056, beam - 0.02, t.cornice);
  mass.block(field(0), { base: beam - 0.02, top: beam, tone: t.precast, soffit: true, edges: false });

  // The shallow lens projects below a stepped bezel and mounting ring.
  mass.loft(ring(0.249), ring(0.272), beam - 0.054, beam - 0.02, stone, { soffit: true });
  mass.loft(ring(0.214), ring(0.228), beam - 0.086, beam - 0.054, t.bronze, { soffit: true });
  mass.loft(ring(0.188), ring(0.199), beam - 0.098, beam - 0.086, t.shop, { soffit: true });
  mass.loft(ring(0.116), ring(0.166), beam - 0.118, beam - 0.098, t.lintel, { soffit: true });
}

// Low tapered stone bowls on the landing to either side of the stair.
export function porticoFittings(mass, f, shadows, pitch, landing, beam) {
  for (let i = -2; i <= 2; i++) {
    const x = f.length / 2 + i * pitch, centre = f.point(x, -2.13);
    const ring = r => circle(centre, r, 20);
    porticoCeiling(mass, f, x, pitch, beam, ring);
    if (Math.abs(i) !== 1) continue;

    // Turn the rim back down inside the bowl. Keep the whole foot
    // on the square landing, clear of the stair nosings and ramp.
    const course = (lo, hi, a, b, tone, cap = false) =>
      mass.loft(ring(a), ring(b), landing + lo, landing + hi, tone, { cap });
    course(0, 0.056, 0.247, 0.247, t.cornice);
    course(0.056, 0.39, 0.247, 0.455, granite);
    course(0.39, 0.438, 0.455, 0.488, stone);
    course(0.438, 0.475, 0.488, 0.476, t.lintel);
    course(0.475, 0.48, 0.476, 0.396, stone);
    mass.loft(ring(0.342).reverse(), ring(0.396).reverse(), landing + 0.38, landing + 0.48, t.cornice);
    course(0.36, 0.386, 0.35, 0.351, t.bronze, true);
    shadows.disc(centre[0], STREET + landing, centre[1], 0.24, 0.58, 0.56, 20, 0.006);
  }
}

// Each bronze rail bends over the bottom riser and levels out on
// the landing. Elliptical cuts keep the inclined handhold as thick
// as the upright where it turns. The sockets stay on the treads.
export function stairRail(mass, { point, rect }, x, landing) {
  const section = (d, radius, stretch = 1) => Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * i / 5;
    return point(x + radius * Math.cos(a), d - radius * stretch * Math.sin(a));
  });
  for (const [d, base] of [[-0.1, landing / 6], [-1.49, landing]]) {
    const socket = (r, y, h, tone) => mass.block(section(d, r), {
      base: base + y, top: base + y + h, tone, edges: false,
    });
    socket(0.079, 0, 0.039, t.bronze);
    socket(0.058, 0.039, 0.068, t.shop);
    socket(0.034, 0.107, 0.746, t.bronze);
    socket(0.044, 0.823, 0.052, t.shop);
  }
  const grip = (d, stretch) => section(d, 0.034, stretch);
  mass.loft(grip(-0.1, 1), grip(-0.119, 1.12), 1.064, 1.113, t.bronze);
  mass.loft(grip(-0.119, 1.12), grip(-0.154, 1.4), 1.113, 1.153, t.bronze);
  mass.loft(grip(-0.154, 1.4), grip(-1.168, 1.4), 1.153, 2.145, t.bronze);
  mass.loft(grip(-1.168, 1.4), grip(-1.224, 1.85), 2.145, 2.18, t.bronze, { cap: true });
  const level = r => rect(x - r, x + r, -1.18, -1.526);
  mass.loft(level(0.019), level(0.034), 2.139, 2.163, t.bronze, { soffit: true });
  mass.loft(level(0.034), level(0.02), 2.163, 2.202, t.bronze, { cap: true });
  mass.loft(grip(-1.49, 1), grip(-1.49, 1), 2.12, 2.165, t.bronze);
}

// The joinery sits inside the existing doorway, behind the outer
// stone jambs. The garden doors have a lower sill and shorter leaves.
export function doorTrim({ panel, band }, x, garden) {
  const d = garden ? 0.126 : -0.28;
  const half = garden ? 0.88 : 1.08, head = garden ? 3.11 : 4.76;
  const bottom = garden ? 0.09 : 1.34, transom = garden ? 3.87 : 5.91;
  const rail = (l, r, y, h, tone) => band(l, r, y, y + h, d, tone, d - 0.07);
  rail(x - half, x + half, head - 0.055, 0.068, t.bronze);
  rail(x - half, x + half, transom, 0.061, t.stationBrick);
  for (const s of [-1, 1]) {
    const u = x + s * half;
    rail(u - 0.043, u + 0.043, bottom, head - bottom, t.bronze);
    const a = x + s * half / 2;
    if (garden) {
      for (const z of [1.62, head - 0.17]) rail(a - 0.31, a + 0.31, z - 0.034, 0.048, t.bronze);
      for (const v of [a - 0.31, a + 0.31]) panel(v - 0.022, v + 0.022, 1.62, head - 0.17, t.bronze, d);
      const pull = x + s * 0.102;
      rail(a - 0.41, a + 0.41, 0.09, 0.126, t.shop);
      for (const h of [1.03, 1.49]) rail(pull - 0.039, pull + 0.039, h, 0.059, t.bronze);
      band(pull - 0.022, pull + 0.022, 1.04, 1.54, 0.165, t.shop, 0.118);
    } else {
      // Inner red casing and returns in the deep stone reveal.
      band(u - 0.045, u + 0.045, head, transom, -0.24, t.stationBrick, -0.44);
      const jamb = x + s * 1.194;
      band(jamb - 0.063, jamb + 0.063, bottom, 6.06, -0.085, t.stationBrick, -0.46);
      band(jamb - 0.038, jamb + 0.038, bottom, 5.99, -0.063, t.bronze, -0.085);
    }
  }
  if (!garden) return;
  for (let i = -1; i <= 1; i++) {
    const a = x + i * half / 2;
    rail(a - 0.025, a + 0.025, head + 0.07, transom - head - 0.07, t.stationBrick);
  }
}
