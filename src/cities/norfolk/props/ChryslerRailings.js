import * as THREE from 'three';
import { satinMetal } from '../materials.js';
import { Parts } from '../landmarks/parts.js';

const HEIGHT = 1.09;
export const RAIL_SILL = 0.87;

// Straight runs are measured in plan. The top two members follow the
// nosings on the stair, while the shoes stay on the stone bench return.
function guard({ bronze, trim, bright, shadows, pickets = bronze }, a, b, base, bays, options = {}) {
  const { start = base + HEIGHT, end = start, skipFirst, sillBreak } = options;
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz), turn = Math.atan2(-dz, dx);
  const pitch = length / bays, slope = Math.atan2(end - start, length);
  const at = (t) => [a[0] + t * dx, a[1] + t * dz];
  const high = (t) => start + t * (end - start);
  const low = (t) => sillBreak ? RAIL_SILL + t * (base - RAIL_SILL) : base;
  const [cx, cz] = at(0.5);
  const bar = (batch, line, offset, height, width) => {
    const rise = line(1) - line(0);
    const section = new THREE.BoxGeometry(Math.hypot(length, rise), height, width);
    section.rotateZ(Math.atan2(rise, length));
    batch.add(section, cx, line(0.5) + offset, cz, turn);
  };
  // A narrow highlight above the darker bronze channel keeps the
  // two parallel top rails distinct against both the glass and sky.
  bar(bronze, high, -0.025, 0.047, 0.078);
  bar(bright, high, 0, 0.014, 0.086);
  bar(bronze, high, -0.145, 0.034, 0.045);
  bar(bronze, low, 0.116, 0.044, 0.048);
  if (sillBreak) {
    // The metal bridges the change in level. Split the shade at the
    // stone joint so neither half floats above the coping.
    shadows.pad(a[0] + sillBreak / 2, RAIL_SILL, cz, sillBreak, 0.038, 0, 0.1, 0.18);
    shadows.pad(cx + sillBreak / 2, base, cz, length - sillBreak, 0.038, 0, 0.1, 0.18);
  } else shadows.pad(cx, base, cz, length, 0.038, turn, 0.13, 0.2);

  const divisions = Math.max(2, Math.round(pitch / 0.148));
  for (let i = 0; i <= bays; i++) {
    const t = i / bays, [x, z] = at(t);
    if (i || !skipFirst) {
      // The square shoe casts onto its own sill, even on the balcony.
      shadows.pad(x, base, z, 0.164, 0.164, turn, 0.13, 0.66);
      trim.box(0.174, 0.035, 0.174, x, base, z, turn);
      bronze.pier(x, z, turn, [
        [base + 0.035, 0.146, 0.146], [base + 0.058, 0.116, 0.116],
        [base + 0.105, 0.096, 0.096],
      ]);
      bright.box(0.105, 0.014, 0.105, x, base + 0.082, z, turn);
      bronze.box(0.063, high(t) - base - 0.122, 0.068, x, base + 0.097, z, turn);
      const saddle = new THREE.BoxGeometry(0.096, 0.044, 0.092).rotateZ(slope);
      bronze.add(saddle, x, high(t) - 0.055, z, turn);
      if (start !== end || i === 0 || i === bays) {
        // Countersunk hex heads in the four exposed corners of the shoe.
        for (const u of [-0.066, 0.066]) for (const v of [-0.066, 0.066]) {
          bright.add(new THREE.CylinderGeometry(0.009, 0.01, 0.008, 6), x + u, base + 0.039, z + v);
        }
      }
    }
    if (i === bays) break;
    for (let j = 1; j < divisions; j++) {
      const u = (i + j / divisions) / bays;
      const [px, pz] = at(u);
      pickets.box(0.023, high(u) - 0.264 - low(u), 0.034, px, low(u) + 0.128, pz, turn);
    }
  }
}

// A round grip on the stair side of each guard. Both ends sweep
// back into the uprights. The short brackets leave room for fingers.
function handrail({ bronze, bright }, x, z, side, run, start, end) {
  const offset = -side * 0.134;
  const point = (t, out = offset) => new THREE.Vector3(x + run * t, start + (end - start) * t, z + out);
  const tube = (curve, n) => bright.add(new THREE.TubeGeometry(curve, n, 0.029, 12));
  const r = 0.107 / run;
  tube(new THREE.LineCurve3(point(r), point(1 - r)), 1);
  const socket = (t, y) => {
    const p = point(t, -side * 0.041);
    bronze.add(new THREE.CylinderGeometry(0.055, 0.055, 0.026, 12).rotateX(Math.PI / 2), p.x, p.y + y, p.z);
    bright.add(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 12).rotateX(Math.PI / 2), p.x, p.y + y, p.z - side * 0.018);
  };
  for (const i of [0, 1]) {
    socket(i, 0);
    const tip = point(i ? 1 - r : r);
    tube(new THREE.QuadraticBezierCurve3(point(i, 0), point(i), tip), 8);
  }
  for (const t of [1 / 3, 2 / 3]) {
    const p = point(t);
    socket(t, -0.11);
    const bracket = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(p.x, p.y - 0.11, z), new THREE.Vector3(p.x, p.y - 0.11, p.z), p);
    bronze.add(new THREE.TubeGeometry(bracket, 6, 0.016, 8));
    const collar = new THREE.CylinderGeometry(0.035, 0.035, 0.076, 12);
    bright.add(collar.rotateZ(Math.atan2(end - start, run) - Math.PI / 2), p.x, p.y, p.z);
  }
}

export function hallRailings({ frames, bands, mullions }, shadows, hall, stairs) {
  const { x0, x1, z0, z1, inset, floor, gallery, rail, span, west } = hall;
  const z = (z0 + z1) / 2;
  const bright = new Parts();
  const parts = { bronze: frames, trim: bands, bright, shadows };

  // Silver perimeter rails frame the darker pickets on the dress
  // circle. Break at the tapered piers and return the ends to the glass.
  const balcony = { ...parts, bronze: mullions, pickets: frames };
  const bay = span / 5;
  for (let i = 0; i < 5; i++) {
    const t = z - span / 2 + i * bay;
    guard(balcony, [rail, t + 0.19], [rail, t + bay - 0.19], gallery, 4);
  }
  for (const side of [-1, 1]) {
    const edge = z + side * (span / 2 - 0.19);
    guard(balcony, [rail + 0.54, edge], [west - 0.2, edge], gallery, 1);

    // Stay entirely on the two seat walls. The grip ends at the same
    // pitch break as the last riser, well outside the clear stair run.
    const wall = z + side * stairs.offset;
    const foot = stairs.first + 0.26, head = stairs.last;
    const high = floor + HEIGHT, low = high - (head - foot) * stairs.slope;
    guard(parts, [foot, wall], [head, wall], RAIL_SILL, 3, { start: low, end: high });
    handrail(parts, foot, wall, side, head - foot, low - 0.18, high - 0.18);

    // Turn the guards along the ends of the arcade, leaving the doors
    // and the approach from Charlotte open. Share each corner post.
    // Allow for the slight skew of the mapped walls within the
    // rectangular podium, including the outside corners of each shoe.
    const setback = 0.61;
    const front = x0 + setback, back = x1 - setback;
    const flank = side < 0 ? z0 + setback : z1 - setback;
    const endBay = inset + 2 * (x1 - x0 - 2 * inset) / 9;
    guard(parts, [head, wall], [front, wall], floor, 1, { skipFirst: true, sillBreak: x0 - head });
    guard(parts, [front, wall], [front, flank], floor, 4, { skipFirst: true });
    guard(parts, [front, flank], [x0 + endBay, flank], floor, 10, { skipFirst: true });
    guard(parts, [x1 - endBay, flank], [back, flank], floor, 10);
    guard(parts, [back, flank], [back, z + side * stairs.offset], floor, 4, { skipFirst: true });
  }
  return bright.mesh(satinMetal(), 'Chrysler Hall rail caps and grips');
}
