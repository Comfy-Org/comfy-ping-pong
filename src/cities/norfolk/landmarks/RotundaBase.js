import { Color, Vector3 } from 'three';
import { FRONTAGE, leafTints } from '../materials.js';
import { tube } from './NauticusSteel.js';
import { brickFace } from './StreetFront.js';

const { masonry, tires, silver, recess, slate, cornice, roofs, theatreBlock } = FRONTAGE;

// Warm red running bond on the entire base, including the returns.
export const drumBrick = masonry[0];

// Recess the paved strips and their iron screens between the brick
// returns. The adjoining entrance and the continuous walk stay open.
export function windowCourt(mass, bricks, f, depth, scale, screened, radius, shadows, street) {
  const { length: w, point, rect, band } = f;
  const back = 0.35 - depth;
  // Each reveal is straight, but its sill meets the curved walk.
  const setback = Math.sqrt((radius - 0.48) ** 2 - (w / 2) ** 2);
  const toe = u => Math.sqrt(radius ** 2 - (u - w / 2) ** 2) - setback;
  if (!screened) {
    // Continue the granite beneath the equipment pads. Line up the
    // joints with the glazing bars, shading the returns at the wall.
    const cuts = [0.13, w / 4, w / 2, w * 0.75, w - 0.13];
    const flag = (l, r, d, start) =>
      [point(l, toe(l) - d), point(r, toe(r) - d), point(r, start), point(l, start)];
    for (let i = 1; i < cuts.length; i++) {
      const l = cuts[i - 1], r = cuts[i];
      const tile = d => flag(l + d, r - d, d, back);
      mass.loft(tile(0), tile(0.009), 0, 0.023, cornice, { cap: true });
      const left = l + (i === 1 ? 0.116 : 0.009);
      const right = r - (i === 4 ? 0.116 : 0.009);
      mass.loft(flag(left, right, 0.04, back + 0.085), flag(left, right, 0.046, back + 0.12),
        0.023, 0.027, FRONTAGE.precast, { cap: true });
    }
    return;
  }
  patioPaving(mass, shadows, street, f, back, toe);
  // Bond the short pier returns to the front face and overhang the
  // coping on all four sides. The top rail dies into the end bricks.
  for (const mid of [0.29, w - 0.29]) {
    const l = mid - 0.22, r = mid + 0.22;
    band(l, r, 0, 1.69, 0.45, drumBrick, 0.01);
    const outline = rect(l, r, 0.45, 0.01);
    for (const [i, a] of outline.entries()) {
      brickFace(bricks, a, outline[(i + 1) % 4], 1.69, drumBrick, 0, { scale });
    }
    const cap = rect(l - 0.044, r + 0.044, 0.494, -0.034);
    band(l - 0.044, r + 0.044, 1.69, 1.751, 0.494, cornice, -0.034);
    mass.loft(cap, rect(l, r, 0.45, 0.01), 1.751, 1.785, roofs[2], { cap: true });
  }
  patioScreen(mass, f);
  patioBeds(mass, shadows, street, f);
}

// Two rows of flags drain into a narrow slot behind the ironwork.
// Continue the joints across the nosing and fan the lower stones out
// to the inside edge of the circular sidewalk, short of its brick band.
function patioPaving(mass, shadows, street, { length: w, rect, band, point }, back, toe) {
  const pitch = (w - 0.26) / 4;
  band(0.13, w - 0.13, 0, 0.094, 0.37, recess, back);
  for (let i = 0; i < 4; i++) {
    const l = 0.13 + pitch * i, r = l + pitch;
    const flags = [[-0.42, back, roofs[2 + i % 2]], [0.116, -0.42, roofs[3 - i % 2]], [0.38, 0.19, cornice]];
    for (const [front, rear, tone] of flags) {
      mass.loft(rect(l + 0.005, r - 0.005, front - 0.005, rear + 0.005),
        rect(l + 0.011, r - 0.011, front - 0.011, rear + 0.011), 0.094, 0.122, tone, { cap: true });
    }
    const a = Math.max(l, 0.51), b = Math.min(r, w - 0.51);
    const skirt = gap => [point(a + gap, toe(a + gap) - 0.055 - gap),
      point(b - gap, toe(b - gap) - 0.055 - gap), point(b - gap, 0.369), point(a + gap, 0.369)];
    mass.loft(skirt(0), skirt(0.009), 0, 0.032, roofs[1], { cap: true });
    band(a + 0.006, b - 0.006, 0.038, 0.094, 0.374, roofs[2], 0.36);
  }
  for (const d of [0.121, 0.17]) band(0.51, w - 0.51, 0.094, 0.119, d + 0.015, slate, d);
  const strip = (end, d) => rect(end, w - end, 0.29 + d, 0.29 - d);
  shadows.patch(0, street, 0, 0, [[strip(0.54, 0.018), 0.49],
    [strip(0.51, 0.054), 0.24], [strip(0.46, 0.19), 0]], 0.126);
}

// Seat the two panels on a shared shoe and bolt the three rails
// into the brick returns. The pickets pass behind the rail faces.
function patioScreen(mass, { length: w, rect, band, panel, point }) {
  const mid = w / 2, end = 0.51, run = mid - end, count = Math.round(run / 0.134);
  const post = half => rect(mid - half, mid + half, 0.29 + half, 0.29 - half);
  mass.loft(post(0.078), post(0.078), 0.122, 0.147, tires, { cap: true });
  mass.loft(post(0.054), post(0.042), 0.147, 0.207, recess, { cap: true });
  for (const u of [-0.064, 0.064]) {
    for (const d of [0.226, 0.354]) {
      const anchor = point(mid + u, d);
      tube(mass, anchor, 0.147, anchor, 0.162, 0.012, slate, 0.011, 6);
    }
  }
  band(mid - 0.038, mid + 0.038, 0.207, 1.65, 0.328, tires, 0.252);
  mass.loft(post(0.054), post(0.054), 1.65, 1.674, recess, { cap: true, soffit: true });
  mass.loft(post(0.054), post(0.014), 1.674, 1.704, slate, { cap: true });
  for (const side of [-1, 1]) {
    const jamb = mid + side * run;
    const span = (a, b) => side < 0 ? [mid - b, mid - a] : [mid + a, mid + b];
    // Return the folded cap to the brick, enclosing the picket heads.
    const [l, r] = span(0.038, run - 0.033);
    const cap = inset => rect(l, r, 0.337 - inset, 0.245 + inset);
    mass.loft(cap(0), cap(0), 1.577, 1.604, recess, { soffit: true });
    mass.loft(cap(0), cap(0.014), 1.604, 1.618, slate, { cap: true });
    for (const y of [0.238, 1.372, 1.535]) {
      band(...span(0.038, run), y, y + 0.042, 0.321, tires, 0.275);
      panel(...span(0.038, run - 0.067), y + 0.031, y + 0.042, recess, 0.322);
      band(...span(run - 0.033, run), y - 0.045, y + 0.087, 0.356, recess, 0.224);
      const bolts = y === 1.535 ? [y - 0.027] : [y - 0.027, y + 0.069];
      for (const h of bolts) {
        tube(mass, point(jamb - side * 0.033, 0.321), h,
          point(jamb - side * 0.048, 0.321), h, 0.012, roofs[1], 0.011, 6);
      }
      band(...span(run - 0.064, run), y - 0.01, y + 0.052, 0.336, tires, 0.256);
    }
    for (let j = 1; j < count; j++) {
      const t = mid + side * run * j / count;
      band(t - 0.012, t + 0.012, 0.184, 1.577, 0.284, tires, 0.26);
    }
  }
}

// Pair the planting with the outer lights, leaving the centre flags
// and drain exposed. The troughs sit entirely behind the ironwork.
function patioBeds(mass, shadows, street, { length: w, point, rect, band }) {
  const shrub = drumShrubs(mass, 0.482);
  for (const left of [true, false]) {
    const l = left ? 0.35 : w - 1.73, r = l + 1.38;
    const bed = inset => rect(l + inset, r - inset, -0.105 - inset, -0.765 + inset);
    shadows.patch(0, street, 0, 0, [[bed(0.092), 0.62], [bed(0.018), 0.31], [bed(-0.14), 0]], 0.126);
    mass.loft(bed(0.092), bed(0.092), 0.122, 0.166, recess);
    mass.loft(bed(0.068), bed(0.018), 0.166, 0.491, roofs[1], { soffit: true });
    // Slope the lip outwards and turn its inner face down to the soil.
    mass.loft(bed(0), bed(0.008), 0.491, 0.544, cornice, { soffit: true });
    mass.loft(bed(0.008), bed(0.052), 0.544, 0.552, cornice);
    mass.loft(bed(0.056).reverse(), bed(0.052).reverse(), 0.521, 0.552, roofs[1]);
    band(l + 0.035, r - 0.035, 0.491, 0.521, -0.14, FRONTAGE.bronze, -0.73);
    const seed = left ? 3 : 8;
    shrub(point(left ? l + 0.41 : r - 0.41, -0.435), 0.69, seed);
    shrub(point(left ? r - 0.35 : l + 0.35, -0.435), 0.51, seed + 1);
  }
}

// Follow the circular walk across the planted wedge on the boulevard.
// Taper the bed short of the parking turn and the through sidewalk.
export function vergeGarden(mass, shadows, at, street) {
  const start = 1.52, span = 2.34, count = 14;
  const edge = (t, offset) => at(start + span * t, offset);
  const width = t => 0.28 + 1.91 * Math.sin(Math.PI * t);
  const inner = 1.96;
  const lawn = t => inner + width(t);
  for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count;
    // The two curbs meet at the tips. Follow the changing width at
    // both ends of each stone so the joints stay radial on the bend.
    const strip = (start, end, outer, inner) => [
      edge(start, outer(start)), edge(end, outer(end)), edge(end, inner(end)), edge(start, inner(start)),
    ];
    const bed = strip(a, b, t => lawn(t) - 0.06, () => inner + 0.07);
    mass.loft(bed, bed, 0, 0.032, FRONTAGE.bronze, { cap: true });
    for (const outside of [false, true]) {
      const stone = (joint, bevel) => strip(a + joint, b - joint,
        t => (outside ? lawn(t) : inner + 0.145) - bevel,
        t => (outside ? lawn(t) - 0.135 : inner) + bevel);
      const lip = stone(0.0007, 0);
      const height = outside ? 0.046 : 0.064;
      mass.loft(lip, lip, 0, height, roofs[1]);
      mass.loft(lip, stone(0.002, 0.014), height, height + 0.014, outside ? roofs[0] : cornice, { cap: true });
      shadows.patch(0, street, 0, 0, [[lip, 0.42], [stone(-0.002, -0.081), 0]], 0.036);
    }
  }
  const shrub = drumShrubs(mass, 0, shadows, street);
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const size = Math.min(0.9 + 0.14 * Math.sin(i * 3.7), (width(t) - 0.28) / 1.34);
    shrub(edge(t, inner + 0.15 + size * 0.61), size, i);
  }
  // Stagger a low second row in the gaps, fading down to lawn level.
  for (let i = 3; i < 11; i++) {
    const t = (i + 0.5) / count;
    const size = 0.44 + 0.27 * Math.sin((t - 0.25) * 2 * Math.PI);
    shrub(edge(t, lawn(t) - 0.18 - size * 0.65), size, i + count);
  }
}

function drumShrubs(mass, lift, shadows, street) {
  // Keep the crowns and their new growth in the same opaque batch.
  // The lower leaves stay shaded even outside the live shadow map.
  const greens = leafTints.map(tone => new Color(tone));
  const shoots = greens.map(tone => tone.clone().lerp(new Color(theatreBlock), 0.16));
  return function shrub([x, z], size, seed) {
    // Only the verge needs individual shadows. The raised beds shade the flags.
    shadows?.disc(x, street, z, 0.31 * size, 0.74 * size, 0.57, 10, 0.038);
    for (let j = 0; j < 4; j++) {
      const a = seed + j * 2.09, spread = j ? 0.29 * size : 0;
      const cx = x + spread * Math.cos(a), cz = z + spread * Math.sin(a);
      const radius = (j ? 0.32 : 0.46) * size;
      const h = size * (j ? 0.59 + 0.16 * Math.cos(a) : 0.84 + 0.13 * Math.sin(seed));
      const tone = greens[(seed + j) % 3];
      const crown = (r, y, slope, twist) => Array.from({ length: 7 }, (_, k) => {
        const angle = a + (k + twist) * 2 * Math.PI / 7;
        const u = Math.cos(angle), v = Math.sin(angle);
        const reach = radius * r * (0.93 + 0.07 * Math.sin(k * 2.7 + a));
        const normal = new Vector3(u, slope, v).normalize();
        const tint = greens[4].clone().lerp(tone, y).multiplyScalar(0.58 + 0.39 * y + 0.13 * Math.sin(a + k * 5));
        return () => mass._corner(cx + reach * u, lift + 0.032 + (h - 0.032) * y, cz + reach * v,
          normal.x, normal.y, normal.z, tint);
      });
      const foot = crown(0.55, 0, -0.83, 0);
      const waist = crown(1, 0.48, 0, 0.33);
      const shoulder = crown(0.72, 0.83, 0.79, 0);
      for (let k = 0; k < waist.length; k++) {
        const n = (k + 1) % waist.length;
        foot[k](); waist[k](); foot[n]();
        foot[n](); waist[k](); waist[n]();
        waist[k](); shoulder[k](); shoulder[n]();
        waist[k](); shoulder[n](); waist[n]();
        shoulder[k](); mass._corner(cx, lift + h, cz, 0, 1, 0, tone); shoulder[n]();
      }

      // Stagger short sprays across the top and shoulder. Draw both
      // sides of each leaf in the opaque batch, with a darker reverse.
      for (let k = 0; k < 9; k++) {
        const angle = a + k * 2.4, u = Math.cos(angle), v = Math.sin(angle);
        const high = k % 2, start = high ? 0.23 : 0.68;
        const base = h * (high ? 0.87 : 0.65), rise = radius * (0.32 + 0.09 * Math.sin(k + a));
        const tip = shoots[(seed + j + k) % shoots.length];
        for (const side of [-1, 1]) {
          const vertex = (r, w, y) => new Vector3(cx + radius * (r * u - w * v),
            lift + base + y * rise, cz + radius * (r * v + w * u));
          const root = vertex(start, 0, 0);
          const edge = vertex(start + 0.24, side * 0.195, 0.52);
          const point = vertex(start + 0.45, side * 0.08, 1);
          const normal = edge.clone().sub(root).cross(point.clone().sub(root)).normalize();
          const leaf = (p, color) => mass._corner(p.x, p.y, p.z, normal.x, normal.y, normal.z, color);
          leaf(root, tone); leaf(edge, tone); leaf(point, normal.y > 0 ? tip : tone);
          normal.negate();
          leaf(root, tone); leaf(point, normal.y > 0 ? tip : tone); leaf(edge, tone);
        }
      }
    }
  };
}

// The threshold is a straight chord behind a curved walk. Start each
// concrete panel under a door stile and ease it down to the walk, leaving
// a narrow recessed joint between pours. Keep the metal saddles exposed.
export function entryPaving(mass, bricks, doors, distance, radius, street) {
  const { length, point, band } = doors;
  const files = street ? 4 : 3, pitch = length / files;
  const toe = u => point(u, Math.sqrt(radius ** 2 - (u - length / 2) ** 2) - distance);
  for (let i = 0; i < files; i++) {
    const a = i * pitch, b = a + pitch;
    const section = (l, r, front) => [front(l), front(r), point(r), point(l)];
    const ramp = (l, r, y, tone) => mass.loft(section(l, r, toe),
      section(l, r, u => point(u, 0.27)), 0, y, tone, { cap: true });
    ramp(a, b, 0.117, recess);
    ramp(a + 0.007, b - 0.007, 0.131, i % 2 ? cornice : roofs[2]);
    if (street && (i === 0 || i === files - 1)) {
      band(a, b, 0.13, 0.39, 0.122, masonry[0]);
      brickFace(bricks, point(a, 0.122), point(b, 0.122), 0.39, drumBrick, 0.13, {});
      band(a, b, 0.39, 0.418, 0.161, tires);
    }
  }
}

// The court has small ribbed condensers at the ends of the deep window
// recesses. Keep the front guards behind the outside line of the piers.
function condenser(mass, { band, rect }, mid) {
  const l = mid - 0.37, r = mid + 0.37;
  const pad = d => rect(l - 0.025 + d, r + 0.025 - d, 0.534 - d, 0.34);
  mass.loft(pad(0), pad(0.014), 0, 0.075, roofs[1], { cap: true });
  for (const x of [l + 0.083, r - 0.083]) {
    band(x - 0.048, x + 0.048, 0.075, 0.126, 0.448, tires, 0.36);
  }
  // Recess the coil inside the case. The blades fall outwards under
  // the vertical guard, leaving a dark gap between successive folds.
  band(l + 0.004, r - 0.004, 0.126, 1.114, 0.398, tires, 0.15);
  for (const x of [l, r - 0.036]) {
    band(x, x + 0.036, 0.126, 1.114, 0.481, roofs[1], 0.39);
    for (let j = 0; j < 5; j++) {
      const d = 0.166 + j * 0.046;
      band(x - 0.006, x + 0.042, 0.38, 1.114, d + 0.017, roofs[1], d);
    }
  }
  for (const y of [0.126, 1.058]) band(l, r, y, y + 0.056, 0.484, silver, 0.396);
  for (let j = 0; j < 16; j++) {
    const y = 0.187 + j * 0.054;
    mass.loft(rect(l + 0.036, r - 0.036, 0.454, 0.438),
      rect(l + 0.036, r - 0.036, 0.416, 0.4), y, y + 0.036, slate, { cap: true });
  }
  for (let j = -4; j <= 4; j++) {
    const u = mid + 0.074 * j;
    band(u - 0.009, u + 0.009, 0.182, 1.058, 0.487, silver, 0.453);
  }
  // The overhanging lid has two banks of slots above the coil.
  band(l - 0.012, r + 0.012, 1.114, 1.143, 0.488, roofs[1], 0.144);
  for (const x of [mid - 0.166, mid + 0.166]) {
    band(x - 0.146, x + 0.146, 1.143, 1.146, 0.45, tires, 0.182);
    for (let j = -3; j <= 3; j++) {
      const d = 0.316 + j * 0.039;
      band(x - 0.146, x + 0.146, 1.146, 1.159, d + 0.01, silver, d - 0.01);
    }
  }
}

export function drumSill(mass, bricks, f, i) {
  const { length: w, band, point } = f;
  band(0, w, 0, 0.29, 0.36, masonry[0], -0.56);
  brickFace(bricks, point(0, 0.36), point(w, 0.36), 0.29, drumBrick, 0, {});
  // Pitch the rowlocks away from the glass. Split the course at
  // the centre mullion and stop at the sides of the court units.
  const court = i === 12 || i === 16;
  const start = court ? 0.62 + 0.37 : 0.13;
  const count = 2 * Math.round((w / 2 - start) / 0.115);
  const pitch = (w - 2 * start) / count;
  band(0, w, 0.29, 0.33, 0.37, masonry[2], -0.19);
  band(0.13, w - 0.13, 0.33, 0.382, 0.113, slate);
  for (let j = 0; j < count; j++) {
    const x = start + j * pitch;
    const row = (inset, front) => f.rect(x + inset, x + pitch - inset, front, 0.106);
    const nose = row(0.004, 0.39);
    const tone = (i + j) % 5 ? drumBrick : masonry[2];
    mass.loft(row(0.006, 0.382), nose, 0.296, 0.344, tone, { soffit: true });
    mass.loft(nose, row(0.004, 0.114), 0.344, 0.37, tone, { cap: true });
  }
  if (court) {
    condenser(mass, f, 0.62);
    condenser(mass, f, w - 0.62);
  }
}

// Brushed metal half-round lanterns flank the boulevard blade. The
// court has a smaller pair of fittings high on each side of the hood.
export function pierLights(mass, f, street) {
  const mid = f.length / 2;
  for (const u of street ? [mid] : [mid - 0.19, mid + 0.19]) {
    const y = street ? 3.79 : 4.45, r = street ? 0.165 : 0.069;
    f.band(u - r, u + r, y - 1.25 * r, y + 1.25 * r, 0.043, roofs[1], -0.03);
    const shell = (size, bottom, top, tone) => {
      const arc = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * i / 8;
        return f.point(u - size * Math.cos(a), 0.039 + size * Math.sin(a));
      });
      mass.block(arc, { base: y + bottom * r, top: y + top * r, tone, edges: false, soffit: true });
    };
    shell(0.91 * r, -1, 1, FRONTAGE.lintel);
    for (const v of [-0.91, 0, 0.91]) shell(r, v - 0.15, v + 0.15, silver);
  }
}

// The service lane follows three curb stones per facade bay. Shorten
// each successive contour of the four end stones to form sloping wings.
function* courtStones(rim) {
  for (let i = 15; i < 59; i++) {
    const left = i === 44 || i === 15, right = i === 39 || i === 58;
    const point = (t, d) => {
      const [x, z] = rim[i](d), [u, v] = rim[i + 1](d);
      return [x + (u - x) * t, z + (v - z) * t];
    };
    const strip = (inner, outer, a = 0.005, b = 0.995) =>
      [point(a, outer), point(b, outer), point(b, inner), point(a, inner)];
    const stone = (cut, rise) => strip(1.65 + cut, 1.89 - cut,
      left ? 0.005 + rise : 0.005, right ? 0.995 - rise : 0.995);
    yield { i, strip, stone, flush: i >= 40 && i < 44 };
  }
}

// Follow the same chords as the masonry. Fade the last patch at each
// wing and leave the full width of the dropped landing free of shade.
export function courtShade(shadows, at, street) {
  // Ground the brick piers separately so the pale thresholds
  // stay visible in the recesses and across the two entries.
  for (let i = 1; i < 32; i += 2) {
    const foot = (span, d) => [at(i - span, d), at(i + span, d),
      at(i + span, -0.29), at(i - span, -0.29)];
    shadows.patch(0, street, 0, 0, [[foot(0.344, 0.012), 0.52],
      [foot(0.37, 0.105), 0.19], [foot(0.43, 0.33), 0]], 0.033);
  }
  const rim = Array.from({ length: 60 }, (_, i) => d => at(i / 3, d));
  for (const { i, strip, stone, flush } of courtStones(rim)) {
    if (i === 38 || i === 45) {
      shadows.patch(0, street, 0, 0, [[strip(1.91, 2.14, 0.18, 0.82), 0.62],
        [strip(1.87, 2.19, 0.14, 0.86), 0]], 0.017);
    }
    if (flush) continue;
    shadows.patch(0, street, 0, 0, [
      [stone(0, 0.58), 0.32], [stone(-0.062, 0.34), 0.14], [stone(-0.24, 0), 0],
    ], 0.019);
  }
}

// Slotted castings sit in the low side of the channel, outside the
// two flared returns. The long rails run parallel to the curb.
function channelDrain(mass, strip) {
  const seat = strip(1.902, 2.145, 0.17, 0.83);
  mass.loft(seat, strip(1.916, 2.131, 0.18, 0.82), 0.005, 0.022, recess, { cap: true });
  mass.block(strip(1.937, 2.11, 0.2, 0.8), { base: 0.022, top: 0.024, tone: tires, roof: tires, edges: false });
  for (const edge of [1.922, 2.108]) {
    mass.loft(strip(edge, edge + 0.018, 0.19, 0.81), strip(edge + 0.003, edge + 0.015, 0.194, 0.806),
      0.022, 0.032, roofs[1], { cap: true });
  }
  for (let j = 0; j < 12; j++) {
    const t = 0.214 + 0.05 * j;
    mass.block(strip(1.93, 2.117, t, t + 0.022),
      { base: 0.022, top: 0.03, tone: slate, roof: roofs[1], edges: false });
  }
}

// The apron ends in five granite flags over six curb stations. Carry
// their joints into the lowered channel, splitting only where a joint
// actually falls inside a stone. The shoulders drain to the two inlets.
function droppedSill(mass, i, strip) {
  const start = i === 39 ? 0.94 : 0, end = i === 44 ? 0.06 : 1;
  const cuts = [start];
  for (let j = 1; j < 5; j++) {
    const t = 39 + 6 * j / 5 - i;
    if (t > start && t < end) cuts.push(t);
  }
  cuts.push(end);
  for (let j = 1; j < cuts.length; j++) {
    const a = cuts[j - 1], b = cuts[j];
    const tile = (d, front) => strip(1.65 + d, front, a + (a ? d : 0), b - (b < 1 ? d : 0));
    mass.loft(tile(0.002, 1.907), tile(0.009, 1.855), 0.007, 0.016, FRONTAGE.precast, { cap: true });
    mass.loft(strip(1.911, 1.989, a, b), strip(1.927, 1.98, a, b), 0.007, 0.011, roofs[1], { cap: true });
  }
}

// Survey tangents with an optional cutback at each corner. Sample the
// straight pours as well as the bends so the lawn, gutter and jointed
// curb share one edge. Closed islands start and end on a straight.
export function courtEdge(points) {
  const distance = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
  const mix = ([x, z], [u, v], t) => [x + (u - x) * t, z + (v - z) * t];
  const edge = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const p = points[i], cut = p[2];
    const a = cut ? mix(p, points[i - 1], cut / distance(p, points[i - 1])) : p;
    const start = edge.at(-1), count = Math.ceil(distance(start, a) / 1.65);
    for (let j = 1; j <= count; j++) edge.push(mix(start, a, j / count));
    if (!cut) continue;
    const b = mix(p, points[i + 1], cut / distance(p, points[i + 1]));
    for (let j = 1; j <= 5; j++) {
      const t = j / 5;
      edge.push(mix(mix(a, p, t), mix(p, b, t), t));
    }
  }
  return edge;
}

// A flush cast cover in the service lane, beyond the painted
// loading margin. Keep the paving at grade through the landing.
function courtCover(mass, [x, z]) {
  const ring = r => Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  mass.loft(ring(0.54), ring(0.46), 0, 0.009, roofs[1], { cap: true });
  mass.loft(ring(0.404), ring(0.39), 0.009, 0.016, slate, { cap: true });
  mass.loft(ring(0.363), ring(0.36), 0.016, 0.018, tires, { cap: true });
  mass.loft(ring(0.349), ring(0.343), 0.018, 0.021, FRONTAGE.paint[6], { cap: true });
  for (let i = -4; i <= 4; i++) {
    const d = i * 0.064, w = Math.sqrt(0.31 ** 2 - d * d);
    const rib = half => [[x - w, z + d - half], [x + w, z + d - half],
      [x + w, z + d + half], [x - w, z + d + half]];
    mass.loft(rib(0.012), rib(0.008), 0.021, 0.025, slate, { cap: true });
  }
}

export function courtCurb(mass, rim, yellow) {
  courtCover(mass, rim[40](4.76));
  // Sweep the painted line back to the curb outside the two drains.
  const line = rim.slice(39, 46).map(at => at(3.12));
  yellow.ribbon([rim[38](2.18), ...line, rim[46](2.18)], 0.105, false);
  for (const { i, strip, stone, flush } of courtStones(rim)) {
    // Fall from the asphalt edge into the channel. Continue the
    // concrete beneath each wing so its toe meets the landing.
    const inner = i >= 39 && i <= 44 ? 1.63 : 1.87;
    mass.block(strip(inner, 2.16), { top: 0.007, tone: roofs[1], roof: cornice, edges: false });
    mass.loft(strip(1.91, 2.16), strip(2.12, 2.15), 0.007, 0.016, roofs[1], { cap: true });
    if (i >= 39 && i <= 44) droppedSill(mass, i, strip);
    if (flush) continue;
    if (i === 38 || i === 45) channelDrain(mass, strip);

    // A battered yellow face, eased over at the top to a flat cap.
    const shoulder = stone(0.008, 0.56), bevel = stone(0.017, 0.7);
    mass.loft(stone(0, 0), shoulder, 0, 0.081, theatreBlock);
    mass.loft(shoulder, bevel, 0.081, 0.101, theatreBlock);
    mass.loft(bevel, stone(0.032, 0.76), 0.101, 0.108, theatreBlock, { cap: true });
  }
}
