import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { FRONTAGE as tones } from '../materials.js';
import { PLAZA } from '../plan.js';
import { casting } from './parts.js';
import { edge, edgeFrame } from './Frontage.js';

// East notch between the hall and arena. Measure across the throat from
// the arena end of the retaining wall and out towards St Paul's Boulevard.
const a = PLAZA.ring[17], b = PLAZA.ring[18];
const { point, length } = edgeFrame(a, b);
const ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length;
const run = 27, fall = 1.38, flare = 1.55, back = -15;
const left = 2, right = 10.8, mid = (left + right) / 2;
const joints = [0, left, (left + mid) / 2, mid, (mid + right) / 2, right, (right + length) / 2, length];
const low = left - flare, high = right + flare;
// The drive bends north towards the boulevard. Shear the whole ramp,
// including the feathered shoulders, before meeting the level court.
const shift = 3.4;
const at = (t, d) => point(t - shift * Math.max(0, d) / run, d);
export const garageMouth = [point(low), point(high)];

export function garageDrop(x, z, underDeck = false) {
  const d = (x - a[0]) * uz - (z - a[1]) * ux;
  if (d < (underDeck ? back - 0.01 : 0) || d >= run) return 0;
  const grade = Math.max(0, d) / run;
  const t = (x - a[0]) * ux + (z - a[1]) * uz + shift * grade;
  return fall * Math.max(0, Math.min((t - low) / flare, (high - t) / flare, 1 - grade));
}

// Project the ramp, its two shoulders and the painted lines onto the
// walker's three planes. Keep the turn beyond the crest at street level.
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

  pour(ring, tint) {
    this.shape(ring);
    while (this.tints.length < this.at.length / 3) this.tints.push(tint);
  }

  geometry() {
    const g = super.geometry();
    const { position, uv } = g.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) - a[0], z = position.getZ(i) - a[1];
      const d = x * uz - z * ux, t = x * ux + z * uz;
      const shear = shift * Math.max(0, Math.min(1, d / run));
      // The transverse pours widen with the ramp. Keep their centre
      // seam under the paint and their outer joints at the folds.
      const half = (right - left) / 2 + flare * shear / shift;
      uv.setXY(i, d / 4.5, (t + shear - mid) / half);
      const shade = 0.055 + 0.17 * THREE.MathUtils.smoothstep(d, -6, 0)
        + 0.775 * THREE.MathUtils.smoothstep(d, 0, 4.5);
      const light = this.tints[i] * shade;
      colors.push(light, light, light);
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
  // Set the width of the gutter in metres. The drainage channel
  // and edge course stay parallel through the flared approach.
  const bank = (row, side) => {
    const [x, z] = row(0), [u, v] = row(side);
    const half = Math.hypot(u - x, v - z);
    const offset = d => row(side * d / half);
    return {
      edge: [0, 0.18, 0.24, 0.58, 0.64, half].map(d => offset(half - d)),
      stripe: [offset(0.068), offset(0.162)],
    };
  };
  const section = (near, far, marked = true) => {
    for (const side of [-1, 1]) {
      const a = bank(near, side), b = bank(far, side);
      for (const [i, tint] of [0.89, 0.18, 0.61, 0.11, 0.225].entries()) {
        slab.pour([a.edge[i], a.edge[i + 1], b.edge[i + 1], b.edge[i]], tint);
      }
      // Split the divider at the same crest as the two lane surfaces.
      // A single ribbon across the fold would bridge the change of grade.
      if (marked) paint.shape([...a.stripe, ...b.stripe.reverse()]);
    }
  };
  const grade = d => row(mid, d, (right - left) / 2 + flare * Math.max(0, d / run));
  const courses = 6;
  const depths = [back - 1, back, -6, -3, 0, 1.5, 3, 4.5, run];
  for (const [t, edge] of [[low, left], [high, right]]) {
    // The battered concrete shoulders die out at the crest. Fan the
    // toe, face and coping together so none bridges the lane fold.
    const bank = (d, u) => at(t + (edge - t) * (1 - d / run) * u, d);
    for (const [l, r, tint] of [[0, 0.14, 0.96], [0.14, 0.18, 0.36],
      [0.18, 0.84, 0.66], [0.84, 0.88, 0.31], [0.88, 1, 0.52]]) {
      for (let j = 0; j < courses; j++) {
        const d = j * run / courses, end = (j + 1) * run / courses;
        const ring = [bank(d, l), bank(d, r), bank(end, r)];
        if (j + 1 < courses) ring.push(bank(end, l));
        slab.pour(ring, tint);
      }
    }
    // Carry both folds through the hidden returns all the way to
    // the back wall. This cuts the street plane out of the opening
    // even for sightlines grazing the floor from the foot of the ramp.
    slab.pour([at(t, 0), at(edge, 0), at(edge, back), at(t, back)], 0.42);
    slab.pour([at(t, back), at(edge, back), at(edge, back - 1)], 0.17);
  }
  for (let i = 1; i < depths.length; i++) section(grade(depths[i - 1]), grade(depths[i]), depths[i] > 0);

  // The lane centre turns into the boulevard drive before the
  // joint with the asphalt. Keep the same tangent across that joint.
  const [x, z] = at(mid, run);
  const [end] = grove.at(-1);
  const bend = new THREE.CubicBezierCurve(
    new THREE.Vector2(x, z), new THREE.Vector2(x + 11, z - 1.42),
    new THREE.Vector2(105.2, 12.42), new THREE.Vector2(end, 11.32));
  const line = bend.getPoints(18);
  const rows = line.map((p, i) => {
    const u = i / (line.length - 1), eased = u * u * (3 - 2 * u);
    const half = (high - low) / 2 * (1 - eased) + 3.92 * eased;
    return side => [p.x + half * side * ux * (1 - eased), p.y + half * side * (uz + (1 - uz) * eased)];
  });
  for (let i = 1; i < rows.length; i++) section(rows[i - 1], rows[i]);
  slab.pour([...grove, ...rows.map(at => at(-1)).reverse()], 0.83);
  const gutter = rows.map(at => at(1));
  slab.pour([...dock, ...gutter.slice().reverse()], 0.83);
  // Take both gutters into the narrow neck of the drive. From the
  // court to the asphalt the two kerbs flare at different rates, so
  // fit the lane edges independently on each side of the divider.
  const mouth = entryLip.at(-1), exit = exitLip.at(-1);
  const centre = new THREE.Vector2((mouth[0] + exit[0]) / 2, (mouth[1] + exit[1]) / 2);
  const turn = new THREE.CubicBezierCurve(line.at(-1), new THREE.Vector2(end + 2, 11.05),
    new THREE.Vector2(centre.x - 2, centre.y + 0.21), centre);
  const neck = turn.getPoints(10);
  const mouthHalf = (exit[1] - mouth[1]) / 2;
  let last = rows.at(-1);
  const banks = [[last(-1)], [last(1)]];
  for (let i = 1; i < neck.length; i++) {
    const t = i / (neck.length - 1), p = neck[i];
    const width = THREE.MathUtils.lerp(3.92, mouthHalf, THREE.MathUtils.smoothstep(t, 0, 0.6));
    const next = side => [p.x + side * (exit[0] - mouth[0]) * t / 2, p.y + side * width];
    section(last, next);
    if (i < neck.length - 1) {
      banks[0].push(next(-1));
      banks[1].push(next(1));
    }
    last = next;
  }
  slab.pour([...entryLip, ...banks[0].reverse()], 0.83);
  slab.pour([...exitLip, ...banks[1].reverse()], 0.83);
  return { slab: slope(slab), paint: slope(paint), gutter };
}

// The planted return above the grove runs from the exhibition stairs
// to the garage. Keep its foot within the existing retaining strip.
const garden = edgeFrame(PLAZA.ring[16], a);
const bays = 11;
const pitch = garden.length / bays;
const rim = i => 0.56 + 0.105 * Math.min(4, i);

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

export function garageWall({ walls, cap, trim, stone }, turn, street) {
  for (let i = 0; i < bays; i++) {
    const [x, z] = garden.point((i + 0.5) * pitch);
    const head = rim(i), w = pitch - 0.056;
    // The face is continuous down to the plinth. Only the head
    // kicks out to carry the planting, leaving a deep shadow line
    // and a narrow vertical contraction joint between panels.
    const [sx, sz] = garden.point((i + 0.5) * pitch, 0.12);
    trim.box(pitch, head - street - 0.15, 0.58, sx, street, sz, turn);
    stone.box(w, 0.22, 0.64, sx, street, sz, turn);
    flutedBay(walls, x, z, turn, [
      [street + 0.22, w, 0.42, 0, -0.28],
      [head - 0.78, w, 0.42, 0, -0.28],
      [head - 0.52, w, 0.73, 0, -0.44],
      [head - 0.21, w, 0.73, 0, -0.44],
    ]);
    flutedBay(walls, x, z, turn, [
      [0.065, w, 0.1, 0, 0.18], [head - 0.14, w, 0.1, 0, 0.18],
    ]);
    const [px, pz] = garden.point((i + 0.5) * pitch, 0.31);
    stone.box(w, 0.09, 1.08, px, head - 0.21, pz, turn);
    cap.box(w, 0.12, 1.14, px, head - 0.12, pz, turn);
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

// Let the vines hang in overlapping curtains on the drive side only.
// Break the planting at the expansion joints and above both lanes.
export function garagePlanting(shrubs) {
  const trailing = (frame, start, end, head, depth, drop) => {
    const count = Math.ceil((end - start) / 0.39);
    for (let i = 0; i < count; i++) {
      const t = start + (i + 0.5) * (end - start) / count;
      const [x, z] = frame.point(t, depth - 0.28);
      const h = 0.27 + 0.075 * Math.sin(3 * t);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).rotateY(t).scale(0.44, h, 0.42), x, head + h * 0.43, z);
      const fall = drop * (0.61 + 0.26 * Math.sin(2.8 * t) + 0.13 * Math.cos(11 * t));
      const [px, pz] = frame.point(t, depth);
      const vine = new THREE.IcosahedronGeometry(1, 1).rotateY(5 * t);
      const pos = vine.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j), spread = 0.22 + 0.13 * y;
        pos.setXYZ(j, pos.getX(j) * spread + 0.06 * Math.sin(y * 5 + t),
          y * (fall / 2 + 0.14), pos.getZ(j) * spread);
      }
      vine.computeVertexNormals();
      shrubs.add(vine, px, head + 0.11 - fall / 2, pz);
    }
  };
  for (let i = 0; i < bays; i++) {
    if (i === 2 || i === 5) continue;
    trailing(garden, i * pitch + 0.25, (i + 1) * pitch - 0.25, rim(i), 0.96,
      i < 4 ? 1.15 : 2.36);
  }
  const beam = edgeFrame(a, b);
  trailing(beam, 0.25, left - 0.24, 0.99, 0.68, 1.21);
  trailing(beam, right + 0.26, length - 0.34, 0.99, 0.68, 2.1);
}

export function garagePortal({ trim, stone, walls, cap }, turn, street) {
  const box = (batch, start, end, base, top, front, rear) => {
    const [x, z] = point((start + end) / 2, (front + rear) / 2);
    batch.box(end - start, top - base, front - rear, x, base, z, turn);
  };
  const foot = street - fall;
  // Set the supports back under the beam and return the wing walls
  // into the cut, leaving a single deep shadow across the entrance.
  for (const [l, r] of [[0, left], [right, length]]) {
    box(trim, l, r, foot, -0.19, -0.32, -1.62);
    box(stone, l, r, foot, street + 0.19, 0.08, -0.41);
    box(walls, l, r, street + 0.19, -0.25, 0.03, -0.42);
  }
  // Keep the full double opening clear. The two battered abutments
  // carry the transfer beam outboard of the ramp, with the first
  // centre support one structural bay back in the garage.
  for (const side of [-1, 1]) {
    const t = side < 0 ? left : right;
    const [x, z] = point(t + side * 0.31, -0.79);
    stone.add(casting([
      [foot, 0.62, 1.46, 0, 0], [foot + 0.36, 0.62, 1.46, 0, 0],
      [-0.96, 0.52, 1.38, 0, 0], [-0.49, 1.21, 1.86, -side * 0.28, -0.24],
      [-0.29, 1.21, 1.86, -side * 0.28, -0.24],
    ], 0.075), x, 0, z, turn);
  }
  // A single straight fascia spans the cut. The granite drip sits
  // under a shallow projecting sill, well above the falling drive.
  box(trim, 0, length, -0.3, -0.18, 0.69, -1.97);
  box(stone, 0, length, -0.18, -0.045, 0.87, -0.21);
  box(trim, 0, length, -0.045, 0.92, 0.59, -0.16);
  for (let i = 1; i < joints.length; i++) {
    const l = joints[i - 1], r = joints[i], w = r - l - 0.035;
    const [x, z] = point((l + r) / 2);
    flutedBay(walls, x, z, turn, [
      [-0.045, w, 0.45, 0, -0.48],
      [0.065, w, 0.55, 0, -0.53],
      [0.87, w, 0.55, 0, -0.53],
    ]);
    flutedBay(walls, x, z, turn, [
      [0.035, w, 0.12, 0, 0.17], [0.87, w, 0.12, 0, 0.17],
    ]);
    box(stone, l + 0.014, r - 0.014, 0.87, 0.93, 0.83, -0.22);
    box(cap, l + 0.012, r - 0.012, 0.93, 1.04, 0.89, -0.24);
  }
}

// Open the first two structural bays behind the entrance piers.
// A coffered soffit and staggered returns fade into the back wall.
export function garageBays(mass, street) {
  const { band } = edge(mass, a, b);
  const ceiling = -street - 0.21;
  band(0, length, -fall, ceiling, back + 0.1, tones.tires, back);
  band(0, length, ceiling, -street - 0.01, -0.11, tones.recess, back);
  for (const [l, r] of [[0, left], [right, length]]) {
    band(l, r, -fall, ceiling, -0.06, tones.recess, back);
    band(l, r, -fall, -fall + 0.29, 0.03, tones.tires, back);
  }
  for (const t of [left, right]) {
    band(t - 0.14, t + 0.14, -fall, -fall + 0.19, -0.01, tones.cornice, back);
  }
  band(mid - 0.29, mid + 0.29, -fall, -fall + 0.18, -4.92, tones.recess, back + 0.1);
  const span = (right - left) / 2;
  for (const t of [left, mid, right]) {
    band(t - 0.1, t + 0.1, ceiling - 0.23, ceiling, -0.44, tones.recess, back);
    if (t < right) {
      const c = t + span / 2;
      band(c - 0.07, c + 0.07, ceiling - 0.16, ceiling, -0.44, tones.recess, back);
    }
  }
  for (let i = 0; i < 7; i++) {
    const d = -1.27 - i * 2.04;
    const tone = i < 2 ? tones.roofs[1] : tones.recess;
    band(left - 1.1, right + 1.1, ceiling - 0.21, ceiling, d, tone, d - 0.18);
    if (i % 2 === 0) {
      if (i) {
        for (const t of [left, mid, right]) band(t - 0.22, t + 0.22, -fall, ceiling, d, tone, d - 0.46);
      }
      for (const t of [mid - span / 2, mid + span / 2]) {
        band(t - 0.61, t + 0.61, ceiling - 0.27, ceiling - 0.18, d, tones.lintel, d - 0.19);
      }
    }
  }
  for (const t of [mid + 0.54, right - 0.54]) {
    band(t - 0.03, t + 0.03, ceiling - 0.14, ceiling, 0.86, tones.bronze, 0.8);
  }
  band(mid + 0.24, right - 0.24, ceiling - 0.28, ceiling - 0.11, 0.94, tones.theatreBlock, 0.72);
}
