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
      const shade = d < -0.01 ? 0.17 : d < 0.01 ? 0.43 : d < 1.51 ? 0.79 : 1;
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
      for (const [l, r, tint] of [[0, 0.91, 0.55], [0.91, 0.94, 0.31], [0.94, 1, 0.77]]) {
        slab.pour([near(l * side), near(r * side), far(r * side), far(l * side)], tint);
      }
    }
  };
  const grade = d => row(mid, d, (right - left) / 2 + flare * Math.max(0, d / run));
  const depths = [back - 1, back, -4, 0, 1.5, run];
  for (const [t, edge] of [[low, left], [high, right]]) {
    slab.pour([at(t, 0), at(edge, 0), at(t, run)], 0.84);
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
  slab.pour([...dock, ...rows.map(at => at(1)).reverse()], 0.83);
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
  return { slab: slope(slab), paint: slope(paint) };
}

// The planted return above the grove runs from the exhibition stairs
// to the garage. Keep its foot within the existing retaining strip.
const garden = edgeFrame(PLAZA.ring[16], a);
const bays = 11;
const pitch = garden.length / bays;
const rim = i => 0.56 + 0.105 * Math.min(4, i);

export function garageWall({ walls, cap, trim, stone }, turn, street) {
  for (let i = 0; i < bays; i++) {
    const [x, z] = garden.point((i + 0.5) * pitch);
    const head = rim(i), w = pitch - 0.038;
    // Local -Z faces the drive. The moulded troughs flare over the
    // grass strip, tapering down to a continuous granite toe.
    trim.box(pitch, 0.27, 0.43, x, street, z, turn);
    stone.pier(x, z, turn, [
      [street + 0.26, pitch, 0.36], [head - 0.52, pitch, 0.36],
      [head - 0.17, pitch, 0.79, 0, -0.14], [head, pitch, 0.79, 0, -0.14],
    ]);
    const panel = casting([
      [street + 0.29, w, 0.19, 0, -0.18],
      [head - 0.69, w, 0.19, 0, -0.18],
      [head - 0.28, w, 0.57, 0, -0.32],
      [head - 0.14, w, 0.57, 0, -0.32],
    ], 0.042);
    const { uv, position } = panel.attributes;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, position.getX(j) / w + 0.5, (position.getY(j) - street) / (head - street));
    }
    walls.add(panel, x, 0, z, turn);
    const lip = garden.point((i + 0.5) * pitch, 0.18);
    cap.box(w, 0.14, 0.91, lip[0], head - 0.14, lip[1], turn);
  }
}

// Turn the stone verge around the throat on the upper plaza. Set the
// joints over the precast units without breaking the walking surface.
export function garageVerge({ slabs, seams }) {
  const turn = d => {
    const corner = garden.point(garden.length + d * 0.67, -d);
    return [garden.point(0, -d), corner, point(length - 0.13, -d)];
  };
  for (const d of [0.58, 1.56]) {
    slabs.ribbon(turn(d), 0.32, false);
    seams.ribbon(turn(d), 0.029, false);
  }
  for (let i = 1; i < bays; i++) {
    slabs.ribbon([garden.point(i * pitch, -0.58), garden.point(i * pitch, -1.56)], 0.29, false);
  }
  for (let i = 1; i < 6; i++) {
    slabs.ribbon([point(i * length / 6, -0.58), point(i * length / 6, -1.56)], 0.29, false);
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
    if (i < 4 || i === 5) continue;
    trailing(garden, i * pitch + 0.36, (i + 1) * pitch - 0.4, rim(i), 0.73, 2.17);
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
  for (const t of [left, mid, right]) {
    const [x, z] = point(t, -1.05);
    stone.pier(x, z, turn, [
      [foot, 0.48, 0.72], [foot + 0.32, 0.48, 0.72],
      [-0.61, 0.39, 0.69], [-0.21, 1.23, 1.12],
    ]);
  }
  box(trim, 0, length, -0.24, -0.11, 0.46, -1.68);
  box(stone, 0, length, -0.11, 0.04, 0.63, -1.68);
  box(trim, 0, length, 0.04, 0.85, 0.29, -0.23);
  for (let i = 0; i < 6; i++) {
    const l = i * length / 6, r = (i + 1) * length / 6;
    box(walls, l + 0.017, r - 0.017, 0.04, 0.83, 0.51, 0.25);
    box(cap, l + 0.009, r - 0.009, 0.85, 0.99, 0.62, -0.24);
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
    band(l, r, -fall, ceiling, 0, tones.recess, back);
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
