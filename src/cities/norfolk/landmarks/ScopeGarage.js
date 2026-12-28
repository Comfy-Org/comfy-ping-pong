import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { FRONTAGE as tones } from '../materials.js';
import { PLAZA } from '../plan.js';
import { casting } from './parts.js';
import { gardenCourse, inlet } from './Terrace.js';
import { tuft } from '../props/MonticelloPlanters.js';
import { edge, edgeFrame } from './Frontage.js';

// East notch between the hall and arena. Measure across the throat from
// the arena end of the retaining wall and out towards St Paul's Boulevard.
const a = PLAZA.ring[17], b = PLAZA.ring[18];
const beam = edgeFrame(a, b);
const { point, length } = beam;
const ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length;
const run = 27, fall = 1.38, flare = 1.55, back = -15;
const left = 2, right = 10.8, mid = (left + right) / 2;
const joints = [0, left, mid, right, (right + length) / 2, length];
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
      uv.setXY(i, d / 4.5, (t + shear - mid) / (right - left) * 2);
      const shade = 0.14 + 0.21 * THREE.MathUtils.smoothstep(d, -4, 0)
        + 0.65 * THREE.MathUtils.smoothstep(d, 0, 4.5);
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
  const section = (near, far) => {
    for (const side of [-1, 1]) {
      for (const [l, r, tint] of [
        [0, 0.86, 0.43], [0.86, 0.89, 0.24], [0.89, 0.95, 0.74], [0.95, 1, 0.94],
      ]) {
        slab.pour([near(l * side), near(r * side), far(r * side), far(l * side)], tint);
      }
    }
  };
  const grade = d => row(mid, d, (right - left) / 2 + flare * Math.max(0, d / run));
  const courses = 6;
  const depths = [back - 1, back, -4, 0, 1.5, 3, 4.5, run];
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
  for (let i = 1; i < depths.length; i++) section(grade(depths[i - 1]), grade(depths[i]));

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
  for (const offset of [-0.115, 0.115]) {
    const stripe = [...line, ...neck.slice(1)].map(p => [p.x, p.y + offset]);
    paint.ribbon([at(mid + offset, 0), ...stripe], 0.094, false);
  }
  return { slab: slope(slab), paint: slope(paint), gutter };
}

// The planted return above the grove runs from the exhibition stairs
// to the garage. Keep its foot within the existing retaining strip.
const garden = edgeFrame(PLAZA.ring[16], a);
const bays = 11;
const pitch = garden.length / bays;
const rim = i => 0.56 + 0.105 * Math.min(4, i);
const divisions = span => Math.max(1, Math.round(span / 1.32));
const endStone = pitch / divisions(pitch);
const bearing = frame => {
  const [x, z] = frame.point(0), [u, v] = frame.point(1);
  return Math.atan2(z - v, u - x);
};
// The two faces meet on the bisector of the inside corner. Use
// the same cut for the coping, wall foot, drain and paving below.
const mitre = Math.tan((bearing(beam) - bearing(garden)) / 2);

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
    // The splayed ends expose a granite reveal above the plinth.
    trim.box(pitch, 0.28, 0.43, x, street, z, turn);
    trim.box(pitch, head - street - 0.39, 0.35, x, street + 0.27, z, turn);
    flutedBay(walls, x, z, turn, [
      [street + 0.28, w - 0.66, 0.24, 0, -0.22],
      [street + 0.51, w - 0.66, 0.24, 0, -0.22],
      [head - 0.59, w, 0.72, 0, -0.46],
      [head - 0.21, w, 0.72, 0, -0.46],
    ]);
    flutedBay(walls, x, z, turn, [
      [0.065, w, 0.1, 0, 0.18], [head - 0.14, w, 0.1, 0, 0.18],
    ]);
    const [px, pz] = garden.point((i + 0.5) * pitch, 0.31);
    stone.box(w, 0.09, 1.08, px, head - 0.21, pz, turn);
    if (i === bays - 1) {
      cover(cap, garden, garden.length - endStone, garden.length, head, 0.88, 0.26, -1);
    }
  }
}

// Solid, bevelled lids over the open lanes and the two ends of
// the bend. Local +Z faces the plaza, away from the drive.
function cover(cap, frame, start, end, head, out, back, corner = 0) {
  const [x, z] = frame.point((start + end) / 2);
  const section = (y, inset) =>
    [head + y, end - start - 0.018 - inset * 2, out + back - inset * 2, 0, (back - out) / 2];
  const lid = casting([section(-0.12, 0.024), section(-0.098, 0),
    section(-0.019, 0), section(0, 0.019)], 0.014);
  if (corner) {
    const p = lid.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) * corner < 0) p.setX(i, p.getX(i) - corner * p.getZ(i) * mitre);
    }
    lid.computeVertexNormals();
  }
  cap.add(lid, x, 0, z, bearing(frame));
}

// Wrap the plaza's jointed aggregate around recessed planting beds.
// Keep the full walking-side lip clear of the evergreen crowns.
function vergeBeds({ stone, flowers }, dark) {
  function bed(frame, start, end, head, out, back, count) {
    const length = end - start, w = length - 0.036, d = out + back;
    const [x, z] = frame.point((start + end) / 2, (out - back) / 2);
    const turn = bearing(frame);
    const across = Array.from({ length: count - 1 }, (_, i) => length * ((i + 1) / count - 0.5));
    gardenCourse(stone, x, z, w, d, 0.19, [
      [0.046, head - 0.12], [0, head - 0.097], [0, head - 0.021], [0.021, head],
      [0.174, head], [0.192, head - 0.018], [0.192, head - 0.12],
    ], [across, []], turn);
    dark.add(casting([[head - 0.12, w - 0.35, d - 0.35, 0, 0],
      [head - 0.076, w - 0.35, d - 0.35, 0, 0]], 0.074), x, 0, z, turn);
    const n = Math.ceil((length - 0.62) / 0.39);
    for (let j = 0; j < n; j++) {
      const t = start + 0.31 + (j + 0.5) * (length - 0.62) / n;
      const [u, v] = frame.point(t, 0.17 + 0.067 * Math.sin(t * 4));
      tuft(flowers, u, head - 0.077, v, 0.244 + 0.054 * Math.cos(8 * t), t * 1.7);
    }
  }
  for (let i = 0; i < bays; i++) {
    const count = divisions(pitch) - (i === bays - 1 ? 1 : 0);
    bed(garden, i * pitch, i * pitch + count * endStone, rim(i), 0.88, 0.26, count);
  }
  bed(beam, left / 2, left, 0.99, 0.68, 0.24, 1);
  for (let i = 4; i < joints.length; i++) {
    const l = joints[i - 1], r = joints[i];
    bed(beam, l, r, 0.99, 0.68, 0.24, divisions(r - l));
  }
}

// Mitre the upper landing around the re-entrant corner. The long
// expansion joints fan from the arena ring to the supports below.
export function garageVerge({ brick, slabs, seams }, arenaPoint, terrace, dark, shadows) {
  vergeBeds(terrace, dark);
  const corner = d => garden.point(garden.length + d * mitre, -d);
  const start = 0.04; // Keep the first saw cut inside the diagonal return.
  const turn = d => [garden.point(start, -d), corner(d), point(length - 0.13, -d)];
  const outer = 0.48, inner = 1.85;
  brick.shape([...turn(0.22), ...turn(inner + 0.24).reverse()]);
  slabs.shape([...turn(outer), ...turn(inner).reverse()]);
  for (const d of [outer, inner]) seams.ribbon(turn(d), 0.028, false);
  seams.ribbon([corner(0.23), corner(inner)], 0.032, false);
  // Place the ironwork inside the first flag of each bay, off the
  // through-joints. Turn the slot on the same bisector as the coping.
  const channel = 0.68;
  seams.ribbon(turn(channel + 0.19), 0.019, false);
  let previous;
  function grate(frame, t) {
    const at = u => frame.point(u, -channel);
    if (previous) {
      const path = [previous.end];
      if (frame !== previous.frame) path.push(corner(channel));
      seams.ribbon([...path, at(t - 0.14)], 0.036, false);
    }
    inlet(...at(t), bearing(frame), seams, shadows);
    previous = { frame, end: at(t + 0.14) };
  }
  const flags = (frame, l, r) => {
    const count = divisions(r - l), step = (r - l) / count;
    for (let j = 0; j < count; j++) {
      const t = l + step * j;
      if (t === 0 && frame === garden) continue;
      seams.ribbon([frame.point(t, j ? -outer : -0.23), frame.point(t, -inner)], j ? 0.015 : 0.033, false);
    }
    grate(frame, l + step / 2);
  };
  for (let i = 0; i < bays; i++) flags(garden, i * pitch, (i + 1) * pitch);
  for (let i = 1; i < joints.length; i++) flags(beam, joints[i - 1], joints[i]);
  grate(beam, length - 0.48);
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
    const turn = bearing(frame);
    // Bend the shoulders back over the lip and curl the tips towards
    // the sloping concrete. Offset shorter side shoots along the wall.
    function strand(t, fall, width, phase) {
      const [x, z] = frame.point(t, depth + 0.04);
      const vine = new THREE.IcosahedronGeometry(1, 1).rotateY(phase);
      const pos = vine.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const q = (1 - pos.getY(j)) / 2, spread = width * (1.22 - 0.56 * q);
        pos.setXYZ(j, pos.getX(j) * spread + 0.085 * Math.sin(5 * q + phase),
          0.17 - q * (fall + 0.17), pos.getZ(j) * spread * 0.78 + 0.22 * Math.exp(-9 * q) + 0.06 * q * q);
      }
      vine.computeVertexNormals();
      shrubs.add(vine, x, head, z, turn);
    }
    const count = Math.ceil((end - start) / 0.42);
    for (let i = 0; i < count; i++) {
      const t = start + (i + 0.5) * (end - start) / count;
      const [x, z] = frame.point(t, depth - 0.35 + 0.06 * Math.sin(5 * t));
      const h = 0.23 + 0.07 * Math.sin(3 * t);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).rotateY(t).scale(0.45, h, 0.38), x, head + h * 0.29, z, turn);
      const fall = drop * (0.58 + 0.25 * Math.sin(2.3 * t) + 0.1 * Math.cos(8 * t));
      strand(t, fall, 0.34, 5 * t);
      if (Math.sin(4 * t) > 0) strand(t + 0.16, Math.min(drop, fall + 0.31), 0.145, 3 * t);
    }
  };
  for (let i = 0; i < bays; i++) {
    if (i < 4 || i === 5) continue;
    const end = (i + 1) * pitch - (i === bays - 1 ? endStone : 0);
    trailing(garden, i * pitch + 0.36, end - 0.4, rim(i), 0.88, 1.86);
  }
  trailing(beam, left / 2 + 0.25, left - 0.24, 0.99, 0.68, 1.21);
  for (let i = 4; i < joints.length; i++) {
    trailing(beam, joints[i - 1] + 0.33, joints[i] - 0.34, 0.99, 0.68, 2.1);
  }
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
  for (const t of [left, mid, right]) {
    const [x, z] = point(t, -1.05);
    // Spread the head in both directions above the lane. The
    // shoes remain behind the plaza edge, under the upper walk.
    stone.add(casting([
      [foot, 0.48, 0.86, 0, 0], [foot + 0.35, 0.48, 0.86, 0, 0],
      [-0.78, 0.39, 0.88, 0, 0], [-0.38, 1.38, 1.84, 0, -0.42],
      [-0.21, 1.64, 2.05, 0, -0.5],
    ], 0.085), x, 0, z, turn);
  }
  // A continuous recessed beam carries a pair of folded spandrels
  // over the lanes. Return the shorter end units into the gardens.
  box(trim, 0, length, -0.24, -0.11, 0.46, -1.68);
  box(stone, 0, length, -0.11, 0.04, 0.63, -0.21);
  box(trim, 0, length, 0.04, 0.85, 0.29, -0.16);
  for (let i = 1; i < joints.length; i++) {
    const l = joints[i - 1], r = joints[i], w = r - l - 0.054;
    const [x, z] = point((l + r) / 2);
    const over = l >= left && r <= right ? 1.46 : 0.59;
    flutedBay(walls, x, z, turn, [
      [0.04, w - 0.38, 0.44, 0, -0.33],
      [0.49, w, over - 0.11, 0, -(over + 0.11) / 2],
      [0.8, w, over - 0.11, 0, -(over + 0.11) / 2],
    ]);
    flutedBay(walls, x, z, turn, [
      [0.09, w, 0.12, 0, 0.17], [0.85, w, 0.12, 0, 0.17],
    ]);
    box(stone, l + 0.02, r - 0.02, 0.8, 0.88, over + 0.02, -0.17);
    if (!l) cover(cap, beam, 0, left / 2, 0.99, 0.68, 0.24, 1);
    if (l >= left && r <= right) {
      const n = divisions(r - l);
      for (let j = 0; j < n; j++) {
        cover(cap, beam, l + j * (r - l) / n, l + (j + 1) * (r - l) / n, 0.99, over + 0.09, 0.24);
      }
    }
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
  band(mid - 0.29, mid + 0.29, -fall, -fall + 0.18, -0.64, tones.cornice, back + 0.1);
  const span = (right - left) / 2;
  for (const t of [left, mid, right]) {
    band(t - 0.1, t + 0.1, ceiling - 0.23, ceiling, -0.44, tones.cornice, back);
    if (t < right) {
      const c = t + span / 2;
      band(c - 0.07, c + 0.07, ceiling - 0.16, ceiling, -0.44, tones.cornice, back);
    }
  }
  for (let i = 0; i < 7; i++) {
    const d = -1.27 - i * 2.04;
    const tone = i < 2 ? tones.cornice : tones.roofs[1];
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
    band(t - 0.03, t + 0.03, ceiling - 0.14, ceiling, 0.32, tones.bronze, 0.26);
  }
  band(mid + 0.24, right - 0.24, ceiling - 0.28, ceiling - 0.11, 0.43, tones.theatreBlock, 0.21);
}
