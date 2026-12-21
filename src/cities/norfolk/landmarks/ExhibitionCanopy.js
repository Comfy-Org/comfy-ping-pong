import { FRONTAGE } from '../materials.js';
import { building, PLAZA } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { around, face } from './StreetFront.js';

const { precast, cornice, lintel, roofs, bronze, tires, windows, slate, silver } = FRONTAGE;

// Project the mapped canopy ends onto the straight St Paul's retaining
// wall. The two flanking stairs are described in DHR 122-5968, §7.
// Their widths and landings are estimated within the sidewalk setback.
export const canopyId = 407403274;
const [south, north] = building(canopyId).ring;
const rim = 14;
const origin = PLAZA.ring[rim], corner = PLAZA.ring[rim + 1];
const { point, length } = edgeFrame(origin, corner);
const along = ([x, z]) => ((x - origin[0]) * (corner[0] - origin[0]) +
  (z - origin[1]) * (corner[1] - origin[1])) / length;
const start = along(north), end = along(south);
const width = 5.8, run = 4.45;
const stairs = [start - width / 2 - 0.44, end + width / 2 + 0.44].map(t => ({
  t, top: point(t), bottom: point(t, run), width,
}));
export const exhibition = { rim, stairs, point, start, end, run };

// The lower exhibition hall stays closed. The entrance screen occupies
// the retaining strip between the flights. From the upper walk the same
// structure is a solid parapet with a ribbed back and a continuous cap.
function lowerHall(mass, glass) {
  const f = face(mass, point(start), point(end));
  const { length: w, panel, band } = f;
  const pitch = w / 4;
  band(0, w, 0, 2.56, 0.046, slate, -0.17);
  band(0, w, 2.56, 2.73, 0.68, bronze, -0.19);
  band(0, w, 2.73, 2.94, 0.72, precast, -0.22);
  band(0, w, 2.94, 3.02, 0.75, lintel, -0.24);
  for (let j = 0; j < 4; j++) {
    const left = j * pitch, right = left + pitch;
    const doors = j === 1 || j === 2;
    const sill = doors ? 0.11 : 0.56;
    const side = 0.45, pane = (pitch - 2 * side) / 4;
    band(left + 0.22, right - 0.22, 0, sill, 0.18, doors ? cornice : bronze);
    band(left + 0.22, right - 0.22, 2.12, 2.23, 0.17, bronze);
    for (let i = 0; i < 4; i++) {
      const l = left + side + i * pane, r = l + pane;
      glass.panel(f.point(l), f.point(r), sill, 2.12, windows[2], 0.093, windows[1]);
      glass.panel(f.point(l), f.point(r), 2.23, 2.56, tires, 0.093, windows[3]);
      if (i) band(l - 0.039, l + 0.039, sill, 2.56, 0.154, bronze);
      if (doors) panel(l + 0.04, r - 0.04, 0.91, 0.966, silver, 0.18);
    }
    // Paired concrete jambs return beside the stair walls.
    for (const x of [left + 0.22, right - 0.22]) {
      band(x - 0.214, x + 0.214, 0, 2.56, 0.227, precast, -0.2);
    }
    for (let i = 0; i < 8; i++) {
      const x = left + i * pitch / 8;
      band(x + 0.016, x + pitch / 8 - 0.016, 1.62, 2.73, -0.15, cornice, -0.211);
    }
  }
}

// The exhibition entrance has two inverted shells under one thin
// rectangular roof. Distribute the ribs along the four eaves so the
// coffers fan out continuously from the capital to the square perimeter.
function shell(mass, at, u, top) {
  const hub = at(u, 0.4);
  const rim = [];
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25 + j / 16, 0));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25, j / 8));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25 - j / 16, 1));
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25, 1 - j / 8));
  const level = (r) => top - 0.27 - 1.39 * (1 - r) ** 2;
  const point = (i, r) => {
    const [x, z] = rim[i % rim.length];
    return [hub[0] + r * (x - hub[0]), hub[1] + r * (z - hub[1])];
  };
  // The tapering radial webs and transverse beams have real depth,
  // with the dark inset lights just below the shell between them.
  const web = (a, b, width, y, h, rise = 0) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], w = width / (2 * Math.hypot(dx, dz));
    const side = (p, s) => [p[0] + dz * w * s, p[1] - dx * w * s];
    const loop = [side(a, 1), side(b, 1), side(b, -1), side(a, -1)];
    if (rise) {
      // Sweep the underside up the shell instead of stepping each rib.
      const start = [a[0] + dx * 0.001, a[1] + dz * 0.001];
      mass.loft([loop[0], side(start, 1), side(start, -1), loop[3]], loop, y, y + rise, precast);
    }
    mass.loft(loop, loop, y + rise, h, precast, { soffit: !rise });
  };
  const courses = [0.15, 0.28, 0.45, 0.63, 0.81, 1];
  for (let j = 1; j < courses.length; j++) {
    const r = courses[j - 1], s = courses[j];
    const lower = rim.map((_, i) => point(i, r)), upper = rim.map((_, i) => point(i, s));
    mass.loft(lower, upper, level(r), level(s), cornice, { soffit: j === 1 });
    for (let i = 0; i < rim.length; i++) {
      const a = point(i, r), b = point(i, s);
      web(b, point(i + 1, s), 0.103, level(s) - 0.14, level(s) + 0.03);
      if (j < 3 && i % 2) continue;
      web(a, b, 0.115, level(r) - 0.18, level(s) + 0.02, level(s) - level(r));
      if (j === 4 && i % 2 === 0) {
        const light = [point(i, 0.69), point(i, 0.74), point(i + 1, 0.74), point(i + 1, 0.69)];
        mass.loft(light, light, level(0.69) - 0.045, level(0.74), bronze, { soffit: true });
      }
    }
  }
}

// Keep both piers on the plaza side of the mapped sidewalk. Their
// clipped footings fit inside the original collision boxes.
export function exhibitionCanopy(mass, { ring, top }, shadows, glass, street) {
  lowerHall(mass, glass);
  const [a, b, c, d] = ring;
  const mix = (p, q, t) => p.map((n, i) => n + t * (q[i] - n));
  const at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v);
  const piers = [];
  // The shallow roof falls into two sumps directly over the piers.
  // Leave the soffit open so the square coffers read from the walk.
  mass.block(ring, { base: top - 0.27, top: top - 0.19, tone: cornice, roof: roofs[1], edges: false });
  around(mass, ring, ({ length, band }) => {
    band(-0.04, length + 0.04, top - 0.36, top - 0.1, 0.045, precast, -0.18);
    band(0, length, top - 0.1, top, 0.064, bronze, -0.16);
    band(-0.08, length + 0.08, top, top + 0.11, 0.088, lintel, -0.21);
  });
  for (const u of [0.25, 0.75]) {
    shell(mass, at, u, top);
    const [x, z] = at(u, 0.4);
    const roof = r => [
      at(u - 0.25 * r, 0.4 - 0.4 * r), at(u + 0.25 * r, 0.4 - 0.4 * r),
      at(u + 0.25 * r, 0.4 + 0.6 * r), at(u - 0.25 * r, 0.4 + 0.6 * r),
    ];
    mass.loft(roof(0.043).reverse(), roof(1).reverse(), top - 0.18, top - 0.036, roofs[0]);

    // Truncated diamond shafts flare into the shell. The two clipped
    // tips of each base remain inside the original square footing.
    const shaft = (r, cut) => [
      [-cut, -1], [cut, -1], [1, -cut], [1, cut],
      [cut, 1], [-cut, 1], [-1, cut], [-1, -cut],
    ].map(([l, d]) => at(u + l * r, 0.4 + d * 2 * r));
    mass.block(shaft(0.043, 0.26), { top: 0.26, tone: bronze, edges: false });
    mass.loft(shaft(0.042, 0.25), shaft(0.028, 0.11), 0.26, 2.94, precast);
    mass.loft(shaft(0.028, 0.11), shaft(0.057, 0.39), 2.94, top - 1.15, lintel, { cap: true });
    shadows.pad(x, street, z, 1.79, 1.79, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.9);
    const half = 1.16;
    piers.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, name: 'wall' });
  }
  return piers;
}
