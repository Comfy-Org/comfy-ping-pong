import { FRONTAGE as t, leafTints } from '../materials.js';
import { face } from './StreetFront.js';
import { circle } from './MemorialDome.js';

const iron = t.tires, seat = t.windows[1];

// Flat bars are visible from the walk and from inside the terrace.
// Use paired faces for the narrow pickets and solid rails at hand height.
function fence(mass, points, base) {
  for (let i = 1; i < points.length; i++) {
    const f = face(mass, points[i - 1], points[i]);
    const n = Math.ceil(f.length / 1.86), span = f.length / n;
    const pickets = Math.ceil(span / 0.127);
    f.band(0, f.length, base + 0.1, base + 0.145, 0.021, iron, -0.021);
    f.band(0, f.length, 1.11, 1.17, 0.037, iron, -0.037);
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const x = j * span;
      f.band(x - 0.071, x + 0.071, base, base + 0.028, 0.071, iron, -0.071);
      f.band(x - 0.033, x + 0.033, base, 1.19, 0.033, iron, -0.033);
    }
    for (let k = 1; k < n * pickets; k++) {
      if (!(k % pickets)) continue;
      const x = span * k / pickets;
      const bar = [f.point(x - 0.012), f.point(x + 0.012)];
      mass.loft(bar, bar, base + 0.145, 1.11, iron);
    }
  }
}

// Three bent benches share the round table's pedestal. Each half
// of a seat follows a chord, with a diagonal brace below the joint.
function picnicTable(mass, centre, scale, turn) {
  const [x, z] = centre;
  const disc = r => circle(centre, r * scale, 20);
  const top = disc(0.61);
  mass.loft(top, top, 0.787, 0.853, seat, { cap: true, soffit: true });
  // Narrow board seams stop just inside the rolled edge.
  const boards = face(mass, centre, [x + Math.cos(turn), z + Math.sin(turn)]);
  for (let i = -3; i <= 3; i++) {
    const d = i * 0.155, half = Math.sqrt(0.59 ** 2 - d ** 2) * scale;
    boards.band(-half, half, 0.853, 0.857, d * scale + 0.006, t.slate, d * scale - 0.006);
  }
  const stem = disc(0.089);
  mass.loft(stem, stem, 0.082, 0.787, iron);
  const at = (r, a) => [x + scale * r * Math.cos(a), z + scale * r * Math.sin(a)];
  for (let j = 0; j < 3; j++) {
    const a = turn + j * 2 * Math.PI / 3;
    const spoke = face(mass, centre, at(0.84, a));
    const end = spoke.length;
    spoke.band(0, end, 0.105, 0.174, 0.042, iron, -0.042);
    spoke.band(end - 0.035, end + 0.035, 0.082, 0.486, 0.038, iron, -0.038);
    mass.loft(spoke.rect(end - 0.08, end, 0.033, -0.033), spoke.rect(0.36, 0.44, 0.033, -0.033),
      0.17, 0.79, iron);
    for (const s of [-1, 1]) {
      const plank = [at(0.65, a), at(1.02, a), at(1.02, a + s * 0.72), at(0.65, a + s * 0.72)];
      if (s < 0) plank.reverse();
      mass.loft(plank, plank, 0.486, 0.55, seat, { cap: true, soffit: true });
      const leg = face(mass, at(0.84, a), at(0.84, a + s * 0.72));
      mass.loft(leg.rect(0, 0.068, 0.024, -0.024), leg.rect(0.39, 0.458, 0.024, -0.024),
        0.146, 0.486, iron);
    }
  }
}

// The pair of blue chairs faces down the patio. Taper the slats
// towards the seat and rake the rounded backs away from the arms.
function chair(mass, { band, rect }) {
  const blue = t.rotundaGreen;
  for (const s of [-1, 1]) {
    const x = s * 0.32;
    band(x - 0.028, x + 0.028, 0.082, 0.65, 0.55, blue, 0.49);
    mass.loft(rect(x - 0.029, x + 0.029, 0, -0.064), rect(x - 0.029, x + 0.029, 0.19, 0.126),
      0.082, 0.65, blue);
    band(x - 0.061, x + 0.061, 0.65, 0.702, 0.64, blue, 0.044);
  }
  band(-0.31, 0.31, 0.411, 0.469, 0.621, blue, 0.145);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.118;
    mass.loft(rect(x - 0.055, x + 0.055, 0.18, 0.134), rect(1.2 * x - 0.065, 1.2 * x + 0.065, -0.03, -0.076),
      0.46, 1.06 - 0.03 * i * i, blue, { cap: true });
  }
}

// The retained walk approaches the short wing at an angle. Fit the
// terrace to the wedge behind it and stop the rail at the door bay.
export function churchTerrace(mass, f) {
  const { point, length: w, band } = f;
  const pitch = w / 6, gate = 3 * pitch;
  // Inside edge of the diagonal sidewalk in the wing's local frame,
  // with a further strip left clear outside the concrete lip.
  const depth = x => 0.226 * x - 1.04;
  const bend = w - 1.3, end = w - 0.31;
  const slab = ring => mass.block(ring, { top: 0.082, tone: t.cornice, roof: t.paint[0], edges: false });
  for (let i = 0; i < 5; i++) {
    const a = gate + (bend - gate) * i / 5 + 0.011, b = gate + (bend - gate) * (i + 1) / 5 - 0.011;
    slab([point(a, depth(a)), point(b, depth(b)), point(b), point(a)]);
  }
  slab([point(bend, depth(bend)), point(end, 2.55), point(end), point(bend)]);
  fence(mass, [point(gate + 0.12, depth(gate) - 0.1), point(bend - 0.05, depth(bend) - 0.12),
    point(end - 0.12, 2.49), point(end - 0.12, 0.17)], 0.082);
  picnicTable(mass, point(14.18, 1.16), 0.81, 0.25);
  picnicTable(mass, point(17.06, 1.44), 0.96, 0.68);
  for (const d of [0.86, 1.98]) {
    const x = end - 0.74;
    chair(mass, face(mass, point(x, d), point(x, d + 1)));
  }
  // The door opens onto a level apron between the two sets of
  // paving joints. Carry its outer edge up to the existing walk.
  for (let i = 0; i < 2; i++) {
    const a = 2 * pitch + pitch * i / 2 + 0.012, b = a + pitch / 2 - 0.024;
    const ring = [point(a, depth(a) + 0.32), point(b, depth(b) + 0.32), point(b), point(a)];
    mass.block(ring, { top: 0.024, tone: t.cornice, roof: t.paint[0], edges: false });
  }
  // The glazed pair has a slim sill and a flush trench grate.
  const mid = 2.5 * pitch;
  band(mid - 0.85, mid + 0.85, 0.024, 0.068, 0.22, t.silver);
  band(mid - 1.14, mid + 1.14, 0.024, 0.031, 0.48, t.slate, 0.33);
  for (let i = -14; i <= 14; i++) {
    const x = mid + i * 0.078;
    band(x - 0.017, x + 0.017, 0.031, 0.035, 0.47, t.paint[1], 0.34);
  }
}

// On the tower side the landing has short metal returns above pale
// planter walls. Keep the full centre run of flags between them open.
export function towerLanding(mass, { length: w, point, band }) {
  const mid = w / 2;
  for (const s of [-1, 1]) {
    const inside = mid + s * 1.9, outside = mid + s * 4.89;
    const a = Math.min(inside, outside), b = Math.max(inside, outside);
    band(a, b, 0, 0.29, 2.42, t.cornice, 1.48);
    band(a - 0.035, b + 0.035, 0.29, 0.36, 2.46, t.lintel, 1.44);
    band(a + 0.14, b - 0.14, 0.36, 0.372, 2.31, t.bronze, 1.62);
    for (let i = 0; i < 5; i++) {
      const p = point(a + 0.48 + 0.51 * i, 1.96 + 0.046 * Math.cos(i * 4));
      const crown = 0.66 + 0.06 * Math.sin(i * 2);
      mass.loft(circle(p, 0.23, 7), circle(p, 0.32, 7), 0.37, crown - 0.12, leafTints[4]);
      mass.loft(circle(p, 0.32, 7), circle(p, 0.17, 7), crown - 0.12, crown, leafTints[i], { cap: true });
    }
    fence(mass, [point(outside - s * 0.1, 1.535), point(inside + s * 0.1, 1.535)], 0.36);
    // Handrails continue past the planted walls towards the walk.
    const x = mid + s * 1.81;
    band(x - 0.028, x + 0.028, 0.96, 1.023, 3.04, iron, 1.46);
    for (const d of [1.54, 2.94]) band(x - 0.027, x + 0.027, 0, 0.96, d + 0.027, iron, d - 0.027);
  }
}
