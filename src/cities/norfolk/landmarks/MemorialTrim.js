import { Color, QuadraticBezierCurve, Vector2 } from 'three';
import { FRONTAGE as t, TONES } from '../materials.js';
import { circle, turned } from './MemorialDome.js';
import { porticoAzaleas } from '../props/MemorialAzaleas.js';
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
    course(0.056, 0.079, 0.247, 0.223, stone);
    course(0.079, 0.116, 0.223, 0.26, granite);
    course(0.116, 0.31, 0.26, 0.406, granite);
    course(0.31, 0.369, 0.406, 0.449, stone);
    course(0.369, 0.39, 0.449, 0.455, t.cornice);
    course(0.39, 0.438, 0.455, 0.488, stone);
    course(0.438, 0.475, 0.488, 0.476, t.lintel);
    course(0.475, 0.48, 0.476, 0.396, stone);
    mass.loft(ring(0.342).reverse(), ring(0.396).reverse(), landing + 0.38, landing + 0.48, t.cornice);
    course(0.36, 0.386, 0.35, 0.351, t.bronze, true);
    porticoAzaleas(mass, centre, landing + 0.386, i);
    shadows.disc(centre[0], STREET + landing, centre[1], 0.24, 0.58, 0.56, 20, 0.006);
  }
}

// The two bronze rails follow the pitch of the six risers. Sweep
// one round grip through the lower bend, level return and back post.
export function stairRail(mass, { point }, x, landing) {
  const first = landing / 6, top = landing + .91;
  const bronze = new Color(t.bronze);
  for (const [d, base] of [[-.1, first], [-1.49, landing]]) {
    // Turn each brass collar into its socket on the centre tread.
    const centre = point(x, d);
    const brass = new Color(t.shop);
    const courses = [
      [.079, 0, 0], [.079, .023, 0], [.062, .04, -1], [.056, .041, -1],
      [.043, .067, -.5], [.043, .093, 0], [.034, .103, -1],
      [.034, .75, 0], [.042, .755, 1], [.042, .784, 0], [.034, .793, -1],
    ];
    turned(mass, centre, 16, 0, courses.map(([r, y, slope]) => [r, base + y, slope]),
      i => i === 2 || i === 5 || i === 9 ? brass : bronze);
  }

  // The rail lies in one vertical plane. Use the stair's cross
  // direction for every section, sampling only the three elbows.
  // One long span between tangents is enough for the straight rake.
  const bottom = first + .91, slope = (top - bottom) / 1.08;
  const bends = [
    [[-.1, bottom - .124], [-.1, bottom], [-.18, bottom + .08 * slope], 5],
    [[-1.07, top - .11 * slope], [-1.18, top], [-1.29, top], 5],
    [[-1.38, top], [-1.49, top], [-1.49, top - .124], 9],
  ];
  const [u, v] = point(x), [a, b] = point(x + 1);
  const across = a - u, along = b - v;
  const stock = circle([0, 0], 1, 12);
  let prev;
  for (const [start, corner, end, count] of bends) {
    const arc = new QuadraticBezierCurve(new Vector2(...start), new Vector2(...corner), new Vector2(...end));
    for (let i = 0; i <= count; i++) {
      const { x: d, y } = arc.getPoint(i / count);
      const tangent = arc.getTangent(i / count);
      const [px, pz] = point(x, d);
      const row = stock.map(([c, s]) => {
        const nx = across * c + along * s * tangent.y, nz = along * c - across * s * tangent.y;
        const ny = -s * tangent.x;
        return [px + .034 * nx, y + .034 * ny, pz + .034 * nz, nx, ny, nz];
      });
      if (prev) for (let j = 0; j < row.length; j++) {
        const k = (j + 1) % row.length;
        for (const p of [prev[j], prev[k], row[j], row[j], prev[k], row[k]]) mass._corner(...p, bronze);
      }
      prev = row;
    }
  }
}

// The joinery sits inside the existing doorway, behind the outer
// stone jambs. The garden doors have a lower sill and shorter leaves.
export function doorTrim({ band }, x, garden) {
  const d = garden ? 0.126 : -0.28;
  const half = garden ? 0.88 : 1.08, head = garden ? 3.11 : 4.76;
  const bottom = garden ? 0.09 : 1.34, transom = garden ? 3.87 : 5.91;
  const rail = (l, r, y, h, tone) => band(l, r, y, y + h, d, tone, d - 0.07);
  rail(x - half, x + half, head - 0.055, 0.068, t.bronze);
  rail(x - half, x + half, transom, 0.061, t.stationBrick);
  for (const s of [-1, 1]) {
    const u = x + s * half;
    rail(u - 0.043, u + 0.043, bottom, head - bottom, t.bronze);
    if (garden) {
      band(u - 0.043, u + 0.043, head, transom, 0.149, t.stationBrick, 0.044);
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
