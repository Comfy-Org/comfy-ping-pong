import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { building, PLAZA } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { casting } from './parts.js';
import { around, face } from './StreetFront.js';

const { precast, cornice, lintel, roofs, bronze, tires, windows, slate, silver } = FRONTAGE;

// Project the mapped canopy ends onto the straight St Paul's retaining
// wall. The two flanking stairs are described in DHR 122-5968, §7.
// Their widths and landings are estimated within the sidewalk setback.
export const canopyId = 407403274;
const canopy = building(canopyId);
const [innerSouth, innerNorth, outerNorth, outerSouth] = canopy.ring;
const bearings = [0.25, 0.75];
const mix = (p, q, t) => p.map((n, i) => n + t * (q[i] - n));
const at = (u, v) => mix(mix(innerSouth, innerNorth, u), mix(outerSouth, outerNorth, u), v);
const rim = 14;
const origin = PLAZA.ring[rim], corner = PLAZA.ring[rim + 1];
const { point, length } = edgeFrame(origin, corner);
const along = ([x, z]) => ((x - origin[0]) * (corner[0] - origin[0]) +
  (z - origin[1]) * (corner[1] - origin[1])) / length;
const start = along(innerNorth), end = along(innerSouth);
const width = 5.8, run = 4.45;
const stairs = [start - width / 2 - 0.44, end + width / 2 + 0.44].map(t => ({
  t, top: point(t), bottom: point(t, run), width,
}));
export const exhibition = { rim, stairs, point, along, start, end, run, landing: 3.52 };

// Both inverted shells bear on square fluted plinths. Build these
// with the podium batches, using the same centres as the roof drains
// and the walker's existing pier boxes.
export function exhibitionSupports({ walls, trim, stone, cap }, street) {
  const turn = Math.atan2(innerSouth[1] - innerNorth[1], innerNorth[0] - innerSouth[0]);
  for (const u of bearings) {
    const [x, z] = at(u, 0.4);
    trim.box(1.58, 0.12, 1.58, x, street, z, turn);
    walls.box(1.68, 1.51, 1.68, x, street + 0.12, z, turn);
    cap.add(casting([
      [1.63, 1.74, 1.74, 0, 0], [1.79, 1.74, 1.74, 0, 0],
      [1.83, 1.66, 1.66, 0, 0],
    ], 0.045), x, street, z, turn);
    trim.box(1.49, 0.045, 1.49, x, street + 1.83, z, turn);
    const throat = canopy.top - 1.87;
    const column = casting([
      [1.875, 1.56, 1.56, 0, 0], [throat, 0.94, 0.94, 0, 0],
      [throat + 0.13, 1.36, 1.36, 0, 0],
    ], 0.19);
    // Castings use centred board coordinates. Fit the aggregate within
    // one tile so the clamped texture does not streak across half a face.
    const { uv } = column.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + 2 * uv.getX(i), 0.4 + 1.6 * uv.getY(i));
    stone.add(column, x, street, z, turn);
    trim.box(1.41, 0.08, 1.41, x, street + throat + 0.13, z, turn);
  }

  // The rear of the glazed screen faces the terrace. Fit two ribbed
  // panels behind each bay, recessed under the projecting lintel.
  const span = (end - start) / 8;
  const [ax, az] = point(start), [bx, bz] = point(end);
  const angle = Math.atan2(az - bz, bx - ax);
  for (let i = 0; i < 8; i++) {
    const [x, z] = point(start + (i + 0.5) * span, -0.18);
    walls.box(span - 0.018, 2.72 + street, 0.068, x, 0, z, angle);
  }
}

// On the boulevard the corrugated aggregate continues above the
// terrace, with a single pale coping. Drop its last panels to meet
// the stair cheeks. Both faces stay within the retaining strip.
export function exhibitionWall({ walls, cap, trim }, point, first, length, turn, street, shadows) {
  const count = Math.ceil(length / 2.6), span = length / count;
  const [cx, cz] = point(first + length / 2);
  trim.box(length, 0.13, 0.36, cx, street, cz, turn);
  trim.box(length, 0.56 - street, 0.32, cx, street + 0.13, cz, turn);
  shadows.pad(cx, 0, cz, length, 0.34, turn, 0.86, 0.53);
  for (let i = 0; i < count; i++) {
    const [x, z] = point(first + (i + 0.5) * span);
    const end = Math.min(i, count - i - 1);
    const head = end === 0 ? 0.69 : end === 1 ? 0.78 : 0.86;
    walls.box(span - 0.017, head - street - 0.13, 0.42, x, street + 0.13, z, turn);
    trim.box(span, 0.035, 0.39, x, head, z, turn);
    cap.add(casting([
      [head + 0.035, span - 0.012, 0.48, 0, 0],
      [head + 0.17, span - 0.012, 0.48, 0, 0],
      [head + 0.19, span - 0.036, 0.44, 0, 0],
    ], 0.012), x, 0, z, turn);
  }
}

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
  }
}

// The exhibition entrance has two inverted shells under one thin
// rectangular roof. Distribute the ribs along the four eaves so the
// coffers fan out continuously from the capital to the square perimeter.
function shell(mass, u, top) {
  const hub = at(u, 0.4);
  const rim = [];
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25 + j / 16, 0));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25, j / 8));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25 - j / 16, 1));
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25, 1 - j / 8));
  // A shallow inverted shell carries the outer corners. Flatten the
  // lip over the last bay so the ribs disappear behind the fascia.
  const level = r => top - 0.22 - 1.7 * (1 - r) * (1 - r * 0.46);
  const point = (i, r) => {
    const [x, z] = rim[i % rim.length];
    // Circular coffer rings at the throat straighten into the
    // rectangular eaves. The bearings sit nearer the plaza than the road.
    const radius = Math.hypot(x - hub[0], z - hub[1]);
    return mix(hub, [x, z], r * THREE.MathUtils.lerp(5.2 / radius, 1, r * r));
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
  const courses = [0.128, 0.24, 0.37, 0.51, 0.66, 0.82, 1];
  for (let j = 1; j < courses.length; j++) {
    const r = courses[j - 1], s = courses[j];
    const lower = rim.map((_, i) => point(i, r)), upper = rim.map((_, i) => point(i, s));
    mass.loft(lower, upper, level(r), level(s), cornice, { soffit: j === 1 });
    for (let i = 0; i < rim.length; i++) {
      const a = point(i, r), b = point(i, s);
      const depth = 0.31 - s * 0.19;
      web(b, point(i + 1, s), 0.095, level(s) - depth, level(s) + 0.03);
      if (j < 3 && i % 2) continue;
      web(a, b, 0.18 - 0.1 * r, level(r) - depth, level(s) + 0.02, level(s) - level(r));
      if ((j === 4 || j === 5) && i % 2 === 0) {
        const t = (r + s) / 2, p = mix(point(i, t), point(i + 1, t), 0.5);
        const light = Array.from({ length: 10 }, (_, k) => {
          const angle = k * Math.PI / 5;
          return [p[0] + 0.108 * Math.cos(angle), p[1] + 0.108 * Math.sin(angle)];
        });
        mass.loft(light, light, level(r) - 0.3, level(s), tires, { soffit: true });
      }
    }
  }
}

// Four pitches meet at the drain over each capital. Lay the membrane
// in strips parallel to each eave, with a dark return at the sump.
function canopyRoof(decks, rim, sump, top) {
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const points = [rim[i], rim[j], sump[i], sump[j]];
    const sheet = new THREE.PlaneGeometry();
    const { position, uv } = sheet.attributes;
    const tint = [];
    const [x, z] = rim[i], dx = rim[j][0] - x, dz = rim[j][1] - z;
    const length = Math.hypot(dx, dz);
    points.forEach(([a, b], k) => {
      const y = k < 2 ? top - 0.052 : top - 0.19;
      position.setXYZ(k, a, y, b);
      uv.setXY(k, ((a - x) * dx + (b - z) * dz) / (32 * length),
        ((b - z) * dx - (a - x) * dz) / (32 * length));
      const value = k < 2 ? 1.24 : 0.61;
      tint.push(value, value, value);
    });
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    sheet.computeVertexNormals();
    decks.add(sheet);
  }
}

// Keep both piers on the plaza side of the mapped sidewalk. Their
// clipped footings fit inside the original collision boxes.
export function exhibitionCanopy(mass, { ring, top }, shadows, glass, street, decks) {
  lowerHall(mass, glass);
  const [a, b] = ring;
  const piers = [];
  // The shallow roof falls into two sumps directly over the piers.
  // Leave the soffit open so the square coffers read from the walk.
  mass.block(ring, { base: top - 0.3, top: top - 0.22, tone: cornice, roof: roofs[1], edges: false });
  around(mass, ring, ({ length, band }) => {
    band(0, length, top - 0.32, top - 0.21, -0.08, bronze, -0.31);
    band(0, length, top - 0.22, top + 0.03, 0.038, precast, -0.17);
    band(-0.046, length + 0.046, top + 0.03, top + 0.076, 0.054, lintel, -0.21);
  });
  for (const u of bearings) {
    shell(mass, u, top);
    const [x, z] = at(u, 0.4);
    const roof = r => [
      at(u - 0.25 * r, 0.4 - 0.4 * r), at(u + 0.25 * r, 0.4 - 0.4 * r),
      at(u + 0.25 * r, 0.4 + 0.6 * r), at(u - 0.25 * r, 0.4 + 0.6 * r),
    ];
    canopyRoof(decks, roof(1), roof(0.052), top);

    shadows.pad(x, street, z, 1.79, 1.79, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.9);
    const half = 1.16;
    piers.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, name: 'wall' });
  }
  return piers;
}
