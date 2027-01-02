import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { FRONTAGE as tones, flagColors } from '../materials.js';
import { PLAZA, plan } from '../plan.js';
import { casting } from './parts.js';
import { edgeFrame } from './Frontage.js';
import { face } from './StreetFront.js';

// East notch between the hall and arena. Measure across the throat from
// the arena end of the retaining wall and out towards St Paul's Boulevard.
const a = PLAZA.ring[17], b = PLAZA.ring[18];
const { point, length } = edgeFrame(a, b);
const ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length;
const run = 27, fall = 1.38, flare = 1.55, back = -15;
const left = 2, right = 10.8, mid = (left + right) / 2;
const joints = [0, left, (left + mid) / 2, mid, (mid + right) / 2, right, (right + length) / 2, length];
const low = left - flare, high = right + flare;
export const garageMouth = [point(low), point(high)];

// Roll through the first and last pour of the arena drive. The same
// straight chords set the slab, flared curbs and ground under the walker.
const transition = 4.5;
const cuts = [0, 1.5, 3, 4.5, 6.75, 9, 11.25, 13.5, 15.75, 18, 20.25, 22.5, 24, 25.5, run];
const rise = d => d * d / (2 * transition * (run - transition));
const levels = cuts.map(d => d < transition ? rise(d) :
  d > run - transition ? 1 - rise(run - d) : (d - transition / 2) / (run - transition));
// Ease out of the straight portal into the northward bend. Keep both
// surveyed ends and use the last chord for the tangent into the court.
// Interpolate the same cuts for the wheel paths, shoulders and walker.
const offsets = cuts.map(d => 3.4 * (d / run) * (.68 + .32 * d / run));
const tangentAtCrest = (offsets.at(-1) - offsets.at(-2)) / (run - cuts.at(-2));
function progress(d, values = levels) {
  if (d <= 0) return 0;
  if (d >= run) return values.at(-1);
  const i = cuts.findIndex(end => end >= d);
  const t = (d - cuts[i - 1]) / (cuts[i] - cuts[i - 1]);
  return THREE.MathUtils.lerp(values[i - 1], values[i], t);
}
const at = (t, d) => point(t - progress(d, offsets) - Math.max(0, d - run) * tangentAtCrest, d);

// The flat coping returns into a recessed joint over a battered
// retaining wall. Its splayed foot meets a dished gutter. All dimensions
// are fractions of the remaining width and fall at that station, so
// the walking surface follows every fold right up to the level court.
const shoulder = [
  // A projecting cap shelters a recessed vertical reveal. Splay the
  // wall out into a low curb with a distinct, nearly level shelf.
  [0, 0, .84], [.225, .006, 1], [.25, .032, .76], [.255, .115, .34],
  [.278, .132, .42], [.299, .176, .75], [.394, .697, .67],
  [.458, .826, .76], [.508, .863, .98], [.708, .871, .85],
  [.737, .892, .57], [.751, .973, .38], [.78, .996, .21],
  [.822, 1, .38], [.944, .993, .63], [1, 1],
];

export function garageDrop(x, z, underDeck = false) {
  const d = (x - a[0]) * uz - (z - a[1]) * ux;
  // Points on the skewed portal can project a fraction below zero.
  if (d < (underDeck ? back - 0.01 : -1e-7) || d >= run) return 0;
  const t = (x - a[0]) * ux + (z - a[1]) * uz + progress(d, offsets);
  const remaining = 1 - progress(d);
  const u = Math.min(t - low, high - t) / (flare * remaining);
  if (u <= 0) return 0;
  for (let i = 1; u < 1 && i < shoulder.length; i++) {
    const [r, y] = shoulder[i];
    if (u > r) continue;
    const [l, h] = shoulder[i - 1];
    return fall * remaining * THREE.MathUtils.lerp(h, y, (u - l) / (r - l));
  }
  return fall * remaining;
}

// Project the ramp, its two shoulders and the painted lines onto the
// walker's lane and both folded curbs. Keep the turn beyond the crest at street level.
function slope(flat) {
  for (let i = 0; i < flat.at.length; i += 3) {
    flat.at[i + 1] = -garageDrop(flat.at[i], flat.at[i + 2], true);
  }
  return flat;
}

// Turn the joints with the portal. Shade the slab progressively
// from the sunlit crest down to the first two structural bays.
class Ramp extends Flat {
  tints = [];
  bends = [];
  walks = [];

  // Cut the level flags between the two independent curves. Include
  // every knot on both sides so neither the curb nor the pan is bridged.
  apron(inside, outside) {
    const atX = (line, x) => {
      const i = line.findIndex(([u]) => u >= x);
      const [end, z] = line[i];
      if (end === x) return z;
      const [start, y] = line[i - 1];
      return THREE.MathUtils.lerp(y, z, (x - start) / (end - start));
    };
    const start = this.tints.length;
    const xs = new Set([...inside, ...outside].map(([x]) => x));
    let previous;
    for (const x of [...xs].sort((a, b) => a - b)) {
      const z = atX(inside, x), width = atX(outside, x) - z;
      // A flush border and isolation joint follow the gutter. Narrow
      // both together where the sidewalk pinches out at the jamb.
      const scale = width / Math.max(1.1, Math.abs(width));
      const row = [0, .29 * scale, .33 * scale, width - .19 * scale, width]
        .map(offset => [x, z + offset]);
      if (previous) {
        for (const [i, tint] of [.61, .19, .85, .64].entries()) {
          this.pour([previous[i], row[i], row[i + 1], previous[i + 1]], tint);
        }
      }
      previous = row;
    }
    this.walks.push([start, this.tints.length]);
  }

  // Store the two transverse cuts of each pour. Past the crest the
  // joints turn with the road, independently of the level forecourt.
  turn(start, near, far) {
    const cut = row => {
      const [x, z] = row(0), [a, b] = row(1);
      const dx = a - x, dz = b - z, width = Math.hypot(dx, dz);
      return { x, z, dx, dz, width };
    };
    const a = this.bends.at(-1)?.b ?? { ...cut(near), distance: run };
    const b = cut(far);
    b.distance = a.distance + Math.hypot(a.x - b.x, a.z - b.z);
    this.bends.push({ start, end: this.tints.length, a, b });
  }

  pour(ring, tint) {
    this.shape(ring);
    while (this.tints.length < this.at.length / 3) this.tints.push(tint);
  }

  // Both trailing corners of each triangle share a tint, so Flat can
  // reverse their winding on the opposite lane without reversing the wear.
  lane([a, b], [c, d], outer, inner) {
    this._tri(...a, ...c, ...d);
    this._tri(...d, ...a, ...b);
    this.tints.push(outer, inner, inner, inner, outer, outer);
  }

  geometry() {
    const g = super.geometry();
    const { position, uv } = g.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) - a[0], z = position.getZ(i) - a[1];
      const d = x * uz - z * ux, t = x * ux + z * uz;
      const shear = progress(d, offsets);
      // The transverse pours widen with the ramp. Keep their centre
      // seam under the paint and their outer joints at the folds.
      const half = (right - left) / 2 + flare * progress(d);
      uv.setXY(i, d / 4.5, (t + shear - mid) / half);
      const shade = .045 + .14 * THREE.MathUtils.smoothstep(d, back, -4)
        + .26 * THREE.MathUtils.smoothstep(d, -4, 1.5)
        + .555 * THREE.MathUtils.smoothstep(d, 0, 6);
      const light = this.tints[i] * shade;
      colors.push(light, light, light);
    }
    // Every vertex lies on one of the two cuts, including both
    // gutter edges. Keep the centre joint beneath the divider.
    for (const { start, end, a, b } of this.bends) {
      for (let i = start; i < end; i++) {
        const x = position.getX(i), z = position.getZ(i);
        const error = cut => Math.abs((x - cut.x) * cut.dz - (z - cut.z) * cut.dx) / cut.width;
        const cut = error(a) < error(b) ? a : b;
        const across = ((x - cut.x) * cut.dx + (z - cut.z) * cut.dz) / (cut.width * cut.width);
        uv.setXY(i, cut.distance / 4.5, across);
      }
    }
    // Keep the footway on a smaller module, independent of lane width.
    for (const [start, end] of this.walks) {
      for (let i = start; i < end; i++) {
        uv.setXY(i, (position.getX(i) - a[0]) / 2.25, position.getZ(i) / 1.65);
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }
}

// Carry the two darker lanes through the turning court. The narrow
// gutters change direction with the paint. On the slope the two outer
// seams must follow the exact folds of the walkable ramp.
export function garageRamp(grove, dock, entryLip, exitLip) {
  const slab = new Ramp(), paint = new Flat();
  const row = (t, d, half) => offset => at(t + offset * half, d);
  // Keep the gutter narrow as the retaining wall flattens out.
  // The lane opens into the turn, then closes at the street throat.
  // As the kerbs turn separately at the boulevard, taper the concrete
  // pan into a narrow flush edge. The last two lanes need their full
  // width where the drive crosses the footway.
  // The two southernmost corners of the dock are the ends of the
  // flush sill. Carry that opening through to the turning lane.
  const sill = Math.max(...dock.map(([, z]) => z));
  const [west, east] = dock.filter(([, z]) => z === sill).map(([x]) => x);
  const apronFlare = 3.4;
  const bank = (row, side) => {
    const [x, z] = row(0), [u, v] = row(side);
    const half = Math.hypot(u - x, v - z);
    const offset = d => row(side * d / half);
    const spread = THREE.MathUtils.smoothstep(half, (right - left) / 2, (high - low) / 2);
    const channel = .29 + .19 * spread;
    const width = THREE.MathUtils.smoothstep(half, 2.85, 4.4);
    // Fan the dropped kerb out along the rounded returns, leaving
    // just a shallow joint where the dock paving meets the drive.
    const lowered = side > 0 ? 1 - THREE.MathUtils.smoothstep(Math.max(west - u, u - east), 0, apronFlare) : 0;
    const scale = THREE.MathUtils.lerp(.24, 1, width) * (1 - .78 * lowered);
    const lane = half - (channel + .27) * scale;
    return {
      pan: [0, .085, .125, channel, channel + .048, channel + .23, channel + .27]
        .map(d => offset(half - d * scale)),
      track: t => offset((1 - t) * lane),
      stripe: [offset(0.068), offset(0.162)],
    };
  };
  const section = (near, far, marked = true, joint = false) => {
    for (const side of [-1, 1]) {
      const a = bank(near, side), b = bank(far, side);
      for (const [i, tint] of [.74, .29, .66, .22, .47, .19].entries()) {
        slab.pour([a.pan[i], a.pan[i + 1], b.pan[i + 1], b.pan[i]], joint ? .16 : tint);
      }
      // Fade the edge of each wheel path into the surrounding lane.
      // The strip widths track the road through both changes of radius.
      let prev = [a.track(0), b.track(0)], outer = joint ? .12 : .29;
      for (const [t, tint] of [[.14, .246], [.29, .211], [.5, .236], [.71, .211], [.89, .24], [1, .26]]) {
        const next = [a.track(t), b.track(t)], inner = joint ? .12 : tint;
        slab.lane(prev, next, outer, inner);
        prev = next;
        outer = inner;
      }
      // Split the divider at the same crest as the two lane surfaces.
      // A single ribbon across the fold would bridge the change of grade.
      if (marked) paint.shape([...a.stripe, ...b.stripe.reverse()]);
    }
  };
  const grade = d => row(mid, d, (right - left) / 2 + flare * progress(d));
  const jointAt = d => d > 0 && d < run && d % transition === 0 ? d - .041 : d;
  const depths = [back - 1, back, -6, -3, ...cuts];
  for (const [t, edge] of [[low, left], [high, right]]) {
    // The battered concrete shoulders die out at the crest. Fan the
    // toe, face and coping together so none bridges the lane fold.
    const bank = (d, u) => at(t + (edge - t) * (1 - progress(d)) * u, d);
    // Match the intermediate shade stations on the lanes. Cut a
    // joint across the shoulder at each change of concrete pour.
    const panel = (d, end, l, r, tint) => {
      const ring = [bank(d, l), bank(d, r), bank(end, r)];
      if (end < run) ring.push(bank(end, l));
      slab.pour(ring, tint);
    };
    for (let j = 1; j < cuts.length; j++) {
      const d = cuts[j - 1], end = cuts[j];
      const cut = jointAt(end);
      for (let i = 1; i < shoulder.length; i++) {
        const [l, , tint] = shoulder[i - 1], [r] = shoulder[i];
        panel(d, cut, l, r, tint);
        if (cut < end) panel(cut, end, l, r, 0.18);
      }
    }
    // Carry both folds through the hidden returns all the way to
    // the back wall. This cuts the street plane out of the opening
    // even for sightlines grazing the floor from the foot of the ramp.
    for (let i = 1; i < shoulder.length; i++) {
      const s = THREE.MathUtils.lerp(t, edge, shoulder[i - 1][0]);
      const e = THREE.MathUtils.lerp(t, edge, shoulder[i][0]);
      slab.pour([at(s, 0), at(e, 0), at(e, back), at(s, back)], 0.42);
      // Close each fold separately at the rear wall. One triangle
      // across the entire shoulder cuts through the foot of the curb.
      slab.pour([at(s, back), at(e, back), at(e, back - 1), at(s, back - 1)], 0.17);
    }
  }
  for (let i = 1; i < depths.length; i++) {
    const end = depths[i], cut = jointAt(end);
    section(grade(depths[i - 1]), grade(cut), end > 0);
    if (cut < end) section(grade(cut), grade(end), true, true);
  }

  // The end of the surveyed service drive lies opposite the dock.
  // Keep the ramp tangent through its crest, then take the centreline
  // through that point before turning towards the boulevard crossing.
  const [end] = grove.at(-1);
  const drive = plan.roads.find(r => r.id === 400696229).pts;
  const crest = new THREE.Vector2(...at(mid, run));
  const dockAxis = new THREE.Vector2(...drive.at(-1));
  const throat = new THREE.Vector2(...drive.at(-2));
  const tangent = new THREE.Vector2(...drive.at(-3)).sub(throat).normalize();
  const neck = throat.clone().addScaledVector(tangent, (end - throat.x) / tangent.x);
  // Match both tangent and curvature at the dock. With equal spans
  // the inner handles lie a quarter of the outer handle separation
  // either side of the mapped point. Both gutters take the same bend.
  const lead = 4.7;
  const start = new THREE.Vector2(...at(mid, run + lead));
  const finish = neck.clone().addScaledVector(tangent, -5.4);
  const handle = finish.clone().sub(start).multiplyScalar(.25);
  const lower = new THREE.CubicBezierCurve(crest, start, dockAxis.clone().sub(handle), dockAxis);
  const upper = new THREE.CubicBezierCurve(dockAxis, dockAxis.clone().add(handle), finish, neck);
  const steps = 16;
  const line = [...lower.getPoints(steps), ...upper.getPoints(steps).slice(1)];
  const flareSlope = flare * (1 - levels.at(-2)) / (run - cuts.at(-2));
  const crestScale = 1 / Math.hypot(1, tangentAtCrest);
  // Begin narrowing on the dock bend. Measure the closing rate from
  // the last straight cut to the shared sill, leaving a little flare
  // for the two unequal curb returns beyond it.
  const neckHalf = 3.92;
  const sillHalf = (exitLip.at(-1)[1] - entryLip.at(-1)[1]) / 2;
  const taper = (neckHalf - sillHalf) / (exitLip.at(-1)[0] - neck.x);
  const rows = line.map((p, i) => {
    if (i === 0) return grade(run);
    if (i === line.length - 1) return side => [neck.x, neck.y + side * neckHalf];
    const u = i / (line.length - 1), eased = u * u * (3 - 2 * u);
    const reach = (high - low) / 2 * (1 - eased) + 6 * u * (1 - u) ** 2 * lead * flareSlope;
    // Taper the width measured perpendicular to the drive. The cuts
    // stay nearly north–south to match the walks, so solve for the
    // gutter offset along each cut as the centreline changes bearing.
    const direction = i < steps ? lower.getTangent(i / steps) : upper.getTangent((i - steps) / steps);
    const turn = Math.max(0, (i - steps) / steps);
    const extra = taper * (neck.x - p.x) * turn ** 2;
    const half = reach * crestScale + (neckHalf * eased + extra) * tangent.x;
    const dx = ux * reach, dz = (half + direction.y * dx) / direction.x;
    return side => [p.x + side * dx, p.y + side * dz];
  });
  const turningLane = (near, far, marked = true) => {
    const first = slab.tints.length;
    section(near, far, marked);
    slab.turn(first, near, far);
  };
  for (let i = 1; i < rows.length; i++) turningLane(rows[i - 1], rows[i]);
  const gutter = rows.map(at => at(1));
  const rim = t => cuts.slice(0, -1).map(d => at(t, d));
  slab.apron([...rim(low), ...rows.map(row => row(-1))], grove);
  slab.apron([...rim(high), ...gutter], dock);
  // Take both gutters into the narrow neck of the drive. From the
  // court to the asphalt the two kerbs flare at different rates, so
  // fit the lane edges independently on each side of the divider.
  // A single arc to the crossing cuts across both curb returns.
  // Meet each curb before its last turn, then carry a concrete margin
  // along the actual stones, tapering to zero at the flush crossing.
  const last = rows.at(-1);
  const returnCurve = (side, lip, lead, tail) => {
    const start = new THREE.Vector2(...last(side));
    // Follow the actual curb around the last bend. Bring the channel
    // against the stone gradually, with room for the diagonal sill.
    const margin = lip.slice(-4).map(([x, z], j) => new THREE.Vector2(x, z - side * (3 - j) * 0.062));
    const out = margin[1].clone().sub(margin[0]).normalize();
    // Each gutter arrives on its own tangent as the drive narrows.
    const incoming = start.clone().sub(new THREE.Vector2(...rows.at(-2)(side))).normalize();
    const arc = new THREE.CubicBezierCurve(start, start.clone().addScaledVector(incoming, lead),
      margin[0].clone().addScaledVector(out, -tail), margin[0]);
    return [...arc.getPoints(12).slice(0, -1), ...margin];
  };
  const north = returnCurve(-1, entryLip, 1.14, 1.24);
  const south = returnCurve(1, exitLip, 1.72, 1.48);
  let previous = last;
  for (let i = 1; i < north.length; i++) {
    const next = side => north[i].clone().lerp(south[i], (side + 1) / 2).toArray();
    // Stop the yellow divider one pour back from the diagonal walk.
    turningLane(previous, next, i < north.length - 1);
    previous = next;
  }
  // Carry the footway joint and curb cap through the returns, right
  // up to the diagonal crossing where both margins vanish.
  slab.apron(north.map(p => p.toArray()), entryLip);
  slab.apron(south.map(p => p.toArray()), exitLip);
  return { slab: slope(slab), paint: slope(paint), gutter };
}

// The planted return above the grove runs from the exhibition stairs
// to the garage. Keep its foot within the existing retaining strip.
const garden = edgeFrame(PLAZA.ring[16], a);
const bays = 11;
const pitch = garden.length / bays;
const beamTop = 1.09;
const rim = i => i < 2 ? 0.68 : i < 5 ? 0.87 : beamTop;
const projection = i => i < 2 ? 0.74 : i < 5 ? 0.93 : 1.12;

// Each bay hangs from the deck. Keep the back face on the collision
// strip and cantilever the folded outer face over the grass or drive.
// Carry the flutes down the sloping faces and into the returns.
function flutedBay(walls, x, z, turn, sections) {
  const panel = casting(sections, 0.095);
  const { uv, position } = panel.attributes;
  const base = sections[0][0], [top, width] = sections.at(-1);
  for (let j = 0; j < uv.count; j++) {
    uv.setXY(j, position.getX(j) / width + 0.5, (position.getY(j) - base) / (top - base));
  }
  walls.add(panel, x, 0, z, turn);
}

// Return the first bay around the stair head. The coping wraps the
// outer corner, but the foot stays on the existing wall strip. Stop
// at the side of the cheek so the two sloping rails remain open.
export function garageReturn({ trim, walls, stone, cap }, point, start, end, turn, street) {
  const [x, z] = point((start + end) / 2);
  const span = end - start, head = rim(0);
  trim.box(span, 0.28, 0.43, x, street, z, turn);
  const section = (y, overhang, inset) =>
    [y, span + overhang - inset, 0.44, (overhang + inset) / 2, 0];
  flutedBay(walls, x, z, turn, [
    section(street + 0.28, 0.02, 0.04), section(street + 0.51, 0.02, 0.04),
    section(head - 0.59, 0.82, 0.015), section(head - 0.21, 0.82, 0.015),
  ]);
  stone.add(casting([section(head - 0.21, 0.82, 0), section(head - 0.12, 0.85, 0)], 0.07), x, 0, z, turn);
  cap.add(casting([section(head - 0.12, 0.88, 0), section(head - 0.025, 0.88, 0),
    section(head, 0.85, 0.024)], 0.08), x, 0, z, turn);
}

// The terrace edge is a continuous retaining wall with open planting
// troughs above it. Local -Z is the drive. Keep the inside face flush
// with the parapet strip even where the trough widens over the verge.
function trough({ walls, trim, cap }, at, t, turn, w, head, front) {
  const [x, z] = at(t);
  const rear = -0.23;
  const strip = (batch, l, r, from, to, base, top) => {
    const [u, v] = at(t + (l + r) / 2, (from + to) / 2);
    batch.box(r - l, top - base, to - from, u, base, v, turn);
  };
  const end = w / 2;
  strip(trim, -end, end, rear + 0.04, front - 0.04, 0.09, head - 0.19);
  // The dark bed sits below two independent runs of pale coping.
  for (const d of [rear + 0.1, front - 0.1]) {
    flutedBay(walls, x, z, turn, [
      [0.025, w, 0.19, 0, -d], [head - 0.15, w, 0.19, 0, -d],
    ]);
    cap.add(casting([[head - 0.15, w, 0.25, 0, -d], [head - 0.12, w, 0.3, 0, -d],
      [head - 0.026, w, 0.3, 0, -d], [head, w - 0.04, 0.26, 0, -d]], 0.018), x, 0, z, turn);
  }
  for (const l of [-end, end - 0.19]) {
    strip(walls, l, l + 0.19, rear + 0.19, front - 0.19, 0.025, head - 0.15);
    strip(cap, l, l + 0.19, rear + 0.25, front - 0.25, head - 0.15, head);
  }
}

export function garageWall(parts, turn, street) {
  const { walls, trim, stone } = parts;
  for (let i = 0; i < bays; i++) {
    const t = (i + 0.5) * pitch;
    const [x, z] = garden.point(t);
    const head = rim(i), w = pitch - 0.035;
    const front = projection(i);
    // Return each fluted panel into the recessed base. The upper
    // wall flares out from the vertical shaft to support the trough.
    const [sx, sz] = garden.point(t, 0.105);
    trim.box(pitch, 0.11 - street, 0.59, sx, street, sz, turn);
    stone.add(casting([
      [street, w, 0.59, 0, -0.12], [street + 0.18, w, 0.59, 0, -0.12],
      [street + 0.23, w, 0.48, 0, -0.12],
    ], 0.035), x, 0, z, turn);
    const section = (y, out) => [y, w, out + 0.14, 0, (0.14 - out) / 2];
    flutedBay(walls, x, z, turn, [
      section(street + 0.27, 0.48), section(-0.67, 0.48),
      section(-0.23, front - 0.04), section(-0.125, front - 0.04),
    ]);
    stone.add(casting([section(-0.085, front - 0.13), section(0.045, front),
      section(0.115, front)], 0.04), x, 0, z, turn);
    trough(parts, garden.point, t, turn, w, head, front);
  }
}

// Mitre the upper landing around the re-entrant corner. The long
// expansion joints fan from the arena ring to the supports below.
export function garageVerge({ brick, slabs, seams }, arenaPoint) {
  const corner = d => garden.point(garden.length + d * 0.67, -d);
  const start = 0.04; // Keep the first saw cut inside the diagonal return.
  const turn = d => [garden.point(start, -d), corner(d), point(length - 0.13, -d)];
  const outer = 0.48, inner = 1.85;
  brick.shape([...turn(0.22), ...turn(inner + 0.24).reverse()]);
  slabs.shape([...turn(outer), ...turn(inner).reverse()]);
  for (const d of [outer, inner]) seams.ribbon(turn(d), 0.028, false);
  seams.ribbon([corner(outer), corner(inner)], 0.032, false);
  const flags = (frame, l, r) => {
    const count = Math.round((r - l) / 1.32);
    for (let j = 0; j < count; j++) {
      const t = l + (r - l) * j / count;
      seams.ribbon([frame(t, -outer), frame(t, -inner)], j ? 0.015 : 0.033, false);
    }
  };
  for (let i = 0; i < bays; i++) flags(garden.point, i ? i * pitch : start, (i + 1) * pitch);
  for (let i = 1; i < joints.length; i++) flags(point, joints[i - 1], joints[i]);
  if (!arenaPoint) return;

  const ends = [3, 2, 1].map(i => garden.point(garden.length - i * pitch, -inner));
  ends.push(corner(inner), ...[mid, right, length - 0.13].map(t => point(t, -inner)));
  const rows = [[], []];
  ends.forEach((end, i) => {
    const start = arenaPoint(11 + i * 2, 2.42);
    const ray = [start, end];
    brick.ribbon(ray, 0.24, false);
    (i === 3 ? slabs : seams).ribbon(ray, i === 3 ? 0.32 : 0.032, false);
    rows.forEach((row, j) => {
      const u = (j + 1) / 3;
      row.push(start.map((v, axis) => v + (end[axis] - v) * u));
    });
  });
  for (const row of rows) {
    brick.ribbon(row, 0.22, false);
    seams.ribbon(row, 0.027, false);
  }
}

// Fill the recessed beds, with intermittent curtains hanging over
// the outer coping. Leave the two narrow troughs as low planting.
export function garagePlanting(shrubs) {
  const trailing = (frame, start, end, head, front, drop) => {
    const count = Math.ceil((end - start) / 0.42);
    for (let i = 0; i < count; i++) {
      const t = start + (i + 0.5) * (end - start) / count;
      const [x, z] = frame.point(t, front * 0.42);
      const vigor = 0.54 + 0.29 * Math.sin(1.8 * t) + 0.17 * Math.cos(4.6 * t);
      const h = 0.22 + 0.29 * vigor;
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).rotateY(t).scale(0.61, h, 0.61), x, head + h * 0.12, z);
      if (!drop || vigor < 0.19) continue;
      // Curve the upper foliage out across the cap and let its
      // lower half fall back towards the recessed concrete shaft.
      // Vary the strand lengths within each cascade so neighbouring
      // plants drape over the wall in curtains, leaving concrete visible.
      const fall = drop * (.24 + .76 * vigor) * (.89 + .11 * Math.cos(17 * t));
      const [px, pz] = frame.point(t, front);
      const vine = new THREE.IcosahedronGeometry(1, 1).rotateY(5 * t);
      const pos = vine.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j), spread = .33 + .14 * y;
        const hanging = y < 0 ? -Math.sqrt(-y) : y;
        const reach = 0.16 - 0.31 * Math.max(0, y) ** 2 - Math.max(0, -y) * 0.14;
        const [u, v] = frame.point(t + spread * pos.getX(j) + 0.1 * Math.sin(y * 5 + t),
          front + reach - spread * pos.getZ(j));
        pos.setXYZ(j, u - px, hanging * (fall / 2 + 0.21), v - pz);
      }
      vine.computeVertexNormals();
      shrubs.add(vine, px, head + 0.11 - fall / 2, pz);
    }
  };
  for (let i = 0; i < bays; i++) {
    const drop = i === 2 || i === 5 ? 0 : i < 4 ? 1.15 : 2.36;
    trailing(garden, i * pitch + 0.25, (i + 1) * pitch - 0.25, rim(i), projection(i), drop);
  }
  const beam = edgeFrame(a, b);
  trailing(beam, 0.25, left - 0.24, beamTop, 0.94, 1.21);
  trailing(beam, right + 0.26, length - 0.34, beamTop, 0.94, 2.1);
}

export function garagePortal(parts, turn, street) {
  const { trim, stone, walls, cap } = parts;
  const box = (batch, start, end, base, top, front, rear) => {
    const [x, z] = point((start + end) / 2, (front + rear) / 2);
    batch.box(end - start, top - base, front - rear, x, base, z, turn);
  };
  const foot = street - fall;
  // The outside bays are deep planter returns. Pull the end walls
  // behind the jambs so the bearings read across the falling drive.
  for (const [l, r, side] of [[0, left, -1], [right, length, 1]]) {
    const t = side < 0 ? left : right;
    const [x, z] = point(t + side * 0.41);
    const [cx, cz] = point((l + r) / 2);
    // Stop the backing inside the splayed jamb. A flush edge here
    // shows through the bevel on the face looking into the lane.
    const start = side < 0 ? l : l + 0.19, end = side < 0 ? r - 0.19 : r;
    box(trim, start, end, foot, -0.24, -0.34, -1.62);
    box(stone, start, end, foot, street + 0.19, 0.08, -0.41);
    flutedBay(walls, cx, cz, turn, [
      [street + 0.19, r - l, 0.42, 0, 0.19], [-0.85, r - l, 0.42, 0, 0.19],
      [-0.31, r - l, 0.87, 0, -0.035],
    ]);
    // The toe stays in the retaining strip. Widen the head towards
    // the planting bed, leaving a deep reveal beneath each overhang.
    trim.add(casting([
      [foot, .82, 1.76, 0, 0], [foot + .35, .82, 1.76, 0, 0],
      [foot + .46, .72, 1.61, 0, 0],
    ], .105), x, 0, z, turn);
    stone.add(casting([
      [foot + .46, .68, 1.57, 0, 0], [-1.32, .68, 1.57, 0, 0],
      [-.85, 1.08, 1.76, side * .15, -.035],
      [-.46, 1.82, 2.08, side * .48, 0], [-.31, 1.82, 2.08, side * .48, 0],
    ], .105), x, 0, z, turn);
    trough(parts, point, (l + r) / 2, turn, r - l - 0.035, beamTop, 0.94);
  }

  // A single transfer beam spans both lanes. Recess its soffit
  // and carry the fluted parapet above the two pier heads.
  box(trim, 0, length, -0.32, -0.22, 0.63, -1.97);
  // Rake the beam out over the bearings. The thin nose follows the
  // panel joints above and returns below the planter at either end.
  for (let i = 1; i < joints.length; i++) {
    const span = joints[i] - joints[i - 1] - 0.016;
    const [x, z] = point((joints[i] + joints[i - 1]) / 2);
    stone.add(casting([
      [-0.22, span, 0.86, 0, -0.22], [-0.065, span, 1.21, 0, -0.395],
      [0.063, span, 1.21, 0, -0.395], [0.105, span, 1.16, 0, -0.37],
    ], 0.025), x, 0, z, turn);
  }
  // Continue the planted returns across the portal in four precast
  // panels. Batter the two middle faces back towards the beam, with
  // the same straight coping and walk-side face over both lanes.
  const sill = .18, head = beamTop - .15;
  box(trim, left, right, sill, head, .46, -.25);
  box(stone, left, right, .105, sill, .87, -.28);
  for (let i = 1; i < 5; i++) {
    const l = joints[i], r = joints[i + 1], w = r - l - .022;
    const [x, z] = point((l + r) / 2);
    flutedBay(walls, x, z, turn, [
      [sill, w, .22, 0, .19], [head, w, .22, 0, .19],
    ]);
    const toe = i === 1 || i === 4 ? .83 : .57;
    const panel = (y, out) => [y, w, out - .38, 0, -(out + .38) / 2];
    flutedBay(walls, x, z, turn, [
      panel(sill + .058, toe), panel(head - .215, .914),
      panel(head - .038, .914), panel(head, .87),
    ]);
    cap.add(casting([
      [head, w, 1.24, 0, -.32], [head + .04, w, 1.34, 0, -.32],
      [beamTop - .025, w, 1.34, 0, -.32], [beamTop, w - .04, 1.3, 0, -.32],
    ], .024), x, 0, z, turn);
  }
}

// Open the structural bays behind the entrance piers.
// A coffered soffit and staggered returns fade into the back wall.
export function garageBays(mass, street) {
  const { band, rect, panel } = face(mass, a, b);
  const ceiling = -street - 0.21;
  // Break the far wall into staggered returns behind the last row of
  // piers. The low upstand seals the fold where the floor turns back up.
  band(0, length, -fall - .15, ceiling, back + .22, tones.tires, back);
  panel(left, right, -fall, ceiling, tones.slate, back + .24, tones.tires);
  band(0, length, ceiling, -street - .01, -.11, tones.recess, back);
  const upstand = rect(left, right, back + .56, back + .21);
  mass.loft(upstand, upstand, -fall - .06, -fall + .31, tones.paint[6], { cap: true });
  // Recess the walls between the flared portal and the rear piers.
  // The kerb remains on the old toe line. Return the concrete up
  // behind it so the sloping shoulders end against a solid plinth.
  for (const side of [-1, 1]) {
    const t = side < 0 ? left : right;
    const section = (l, r, front, rear) => {
      const lo = t + side * l, hi = t + side * r;
      return rect(Math.min(lo, hi), Math.max(lo, hi), front, rear);
    };
    const turn = side < 0 ? 1.12 : 1.84;
    const cheek = section(-1.26, .4, back + turn, back + .23);
    mass.loft(cheek, cheek, -fall, ceiling, tones.paint[6]);
    const plinth = section(-1.36, .4, back + turn + .08, back + .22);
    mass.loft(plinth, plinth, -fall, -fall + .45, tones.windows[2], { cap: true });
    const fill = (ring, base, top, tone) => mass.block(ring, { base, top, tone, edges: false });
    fill(section(0.68, 1.52, -0.06, back), -fall, ceiling, tones.recess);
    fill(section(-0.14, 0.74, 0, back), -fall, -fall + 0.19, tones.roofs[1]);
    mass.loft(section(-0.14, 0.74, 0, back), section(-0.08, 0.74, 0, back),
      -fall + 0.19, -fall + 0.26, tones.cornice, { cap: true });
    for (let i = 0; i < 4; i++) {
      const d = -.53 - i * 4.08;
      const tone = [tones.cornice, tones.roofs[0], tones.roofs[1], tones.windows[2]][i];
      const shaft = section(0.02, 0.74, d, d - 0.64);
      fill(shaft, -fall + 0.26, ceiling - 0.69, tone);
      const haunch = section(-0.09, 0.74, d + 0.27, d - 0.91);
      mass.loft(shaft, haunch, ceiling - 0.69, ceiling - 0.24, tone);
      fill(haunch, ceiling - 0.24, ceiling, tone);
      const end = Math.max(back, d - 4.08);
      // Keep the heads of the recesses dark below the slab and
      // bring reflected light up the lower part of the exposed wall.
      const near = point(t + side * .66, d - .64), far = point(t + side * .66, end);
      mass.panel(side < 0 ? near : far, side < 0 ? far : near, -fall + .8, ceiling,
        i < 2 ? tones.windows[2] : tones.recess, 0, tones.tires);
      // Splayed apron at the foot of each inset wall panel.
      const toe = section(.32, .7, d - .64, end);
      mass.loft(toe, section(.56, .7, d - .64, end),
        -fall + .26, -fall + .8, i < 2 ? tones.roofs[1] : tones.windows[2], { cap: true });
      fill(section(0.33, 0.7, d - 0.64, end), ceiling - 0.18, ceiling, tones.roofs[1]);
    }
  }
  // Fit a rounded divider beneath the central row of supports. Keep
  // the whole nose behind the threshold and inside the original strip.
  const island = r => [
    ...Array.from({ length: 13 }, (_, i) => {
      const angle = i * Math.PI / 12;
      return point(mid - r * Math.cos(angle), -5.21 + r * Math.sin(angle));
    }),
    point(mid + r, back + 0.1), point(mid - r, back + 0.1),
  ];
  mass.loft(island(0.29), island(0.29), -fall, -fall + 0.13, tones.roofs[1]);
  mass.loft(island(0.29), island(0.24), -fall + 0.13, -fall + 0.18, tones.cornice, { cap: true });
  // Paired ribs form tapered square coffers. The slab above closes
  // the pockets in shadow. Keep the beam bottoms above the yellow bar.
  const pitch = 1.36, span = (right - left) / 6;
  const rib = (shape, tone) => {
    mass.loft(shape(.064), shape(.19), ceiling - .21, ceiling, tone, { soffit: true });
  };
  for (let i = 0; i <= 10; i++) {
    const d = -1.27 - i * pitch;
    const tone = i < 3 ? tones.roofs[2] : i < 6 ? tones.roofs[1] : tones.windows[2];
    rib(w => rect(left - .64, right + .64, d + w, d - w), tone);
    if (i === 10) break;
    for (let j = 0; j <= 6; j++) {
      const t = left + j * span;
      rib(w => rect(t - w, t + w, d - w, d - pitch + w), tone);
    }
    if (i % 3) continue;
    if (i) {
      // A pedestal and spreading capital fit the existing island.
      // The first exposed face picks up light from the open ramp.
      const pier = i === 3 ? tones.cornice : tone;
      const section = (w, r) => rect(mid - w, mid + w, d + r, d - .46 - r);
      const shaft = section(.19, 0), collar = section(.32, .11);
      mass.loft(section(.23, .09), shaft, -fall + .18, -fall + .65, tones.roofs[1]);
      mass.loft(shaft, shaft, -fall + .65, ceiling - .79, pier);
      mass.loft(shaft, collar, ceiling - .79, ceiling - .56, pier);
      mass.loft(collar, section(.86, .56), ceiling - .56, ceiling - .29, pier);
      mass.loft(section(.86, .56), section(.86, .56), ceiling - .29, ceiling, pier);
    }
    for (const t of [mid - span * 1.5, mid + span * 1.5]) {
      band(t - .63, t + .63, ceiling - .26, ceiling - .18, d + .14, tones.slate, d - .14);
      band(t - .55, t + .55, ceiling - .30, ceiling - .26, d + .09, tones.lintel, d - .09);
    }
  }
  // From the boulevard the suspended clearance bar is above the
  // inbound (north) lane. Keep the high-visibility barrel unlettered.
  for (const t of [left + 0.54, mid - 0.54]) {
    band(t - 0.03, t + 0.03, ceiling - 0.21, ceiling + 0.08, 0.86, tones.bronze, 0.8);
  }
  const bar = r => rect(left + 0.24, mid - 0.24, 0.83 + r, 0.83 - r);
  const y = ceiling - 0.24;
  mass.loft(bar(0.034), bar(0.11), y - 0.11, y - 0.043, flagColors[2], { soffit: true });
  mass.loft(bar(0.11), bar(0.11), y - 0.043, y + 0.043, flagColors[2]);
  mass.loft(bar(0.11), bar(0.034), y + 0.043, y + 0.11, flagColors[2], { cap: true });
}
