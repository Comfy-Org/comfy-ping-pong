import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { FRONTAGE as tones } from '../materials.js';
import { PLAZA } from '../plan.js';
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
  geometry() {
    const g = super.geometry();
    const { position, uv } = g.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) - a[0], z = position.getZ(i) - a[1];
      const d = x * uz - z * ux, t = x * ux + z * uz;
      uv.setXY(i, d / 5.4, (t - mid) / (right - left) * 2);
      const light = d < -0.01 ? 0.13 : d < 0.01 ? 0.43 : 0.82;
      colors.push(light, light, light);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }
}

// The level court wraps the entire ramp, from jamb to jamb. Split
// along the two folds where the shoulders meet the sloping lanes.
export function garageRamp(court) {
  const slab = new Ramp(), paint = new Flat();
  slab.shape([...court, at(high, run), at(low, run)]);
  const section = corners => slab.shape(corners.map(([t, d]) => at(t, d)));
  section([[low, 0], [left, 0], [low, run]]);
  section([[left, 0], [right, 0], [high, run], [low, run]]);
  section([[right, 0], [high, 0], [high, run]]);
  for (const [start, end] of [[low, left], [left, right], [right, high]]) {
    section([[start, 0], [start, -4], [end, -4], [end, 0]]);
    section([[start, -4], [start, back], [end, back], [end, -4]]);
    section([[start, back], [start, back - 1], [end, back - 1], [end, back]]);
  }
  // Ease the lane divider out of the skew ramp and back onto
  // the centre of the mapped service drive at the boulevard walk.
  const [x, z] = at(mid, run);
  const curve = new THREE.CubicBezierCurve(
    new THREE.Vector2(x, z), new THREE.Vector2(x + 12, z - 1.56),
    new THREE.Vector2(106, 11.5), new THREE.Vector2(120, 10.22));
  for (const offset of [-0.115, 0.115]) {
    const line = curve.getPoints(24).map(p => [p.x, p.y + offset]);
    paint.ribbon([at(mid + offset, 0), ...line], 0.094, false);
  }
  return { slab: slope(slab), paint: slope(paint) };
}

// Trailing planting is confined to the solid ends of the beam, leaving
// both the entry and the upper walk open.
export function garagePlanting(shrubs, green) {
  const turn = Math.atan2(-uz, ux);
  for (const [lo, hi] of [[0.28, left - 0.36], [right + 0.36, length - 0.25]]) {
    const n = Math.ceil((hi - lo) / 0.33);
    for (let i = 0; i < n; i++) {
      const t = lo + (i + 0.5) * (hi - lo) / n;
      const [x, z] = point(t, 0.07);
      const h = 0.21 + 0.08 * Math.sin(3 * t);
      green.add(new THREE.IcosahedronGeometry(1, 1).scale(0.42, h, 0.28), x, 1.04, z, turn);
      const dropLength = 0.42 + 0.25 * Math.cos(3 * t) + 0.16 * Math.sin(13 * t);
      const [px, pz] = point(t, 0.24);
      shrubs.add(new THREE.IcosahedronGeometry(1, 1).scale(0.25, dropLength, 0.13), px, 1.13 - dropLength, pz, turn);
    }
  }
}

export function garagePortal({ trim, stone, walls, cap }, turn, street) {
  const box = (batch, start, end, base, top, front, rear) => {
    const [x, z] = point((start + end) / 2, (front + rear) / 2);
    batch.box(end - start, top - base, front - rear, x, base, z, turn);
  };
  const foot = street - fall;
  // The two shoulders run back into the cut. Carry the deck on
  // tapered piers with a deep soffit over each recessed garage bay.
  for (const [start, end] of [[0, left], [right, length]]) {
    box(trim, start, end, foot, 0.77, 0.07, -1.52);
    box(walls, start + 0.09, end - 0.09, street + 0.32, 0.12, 0.17, 0.04);
    box(stone, start, end, foot, street + 0.23, 0.18, -0.24);
  }
  const spacing = (right - left) / 2;
  for (const t of [left, mid, right]) {
    const [x, z] = point(t);
    stone.pier(x, z, turn, [
      [foot, 0.68, 1.72, 0, 0.66],
      [foot + 0.36, 0.68, 1.72, 0, 0.66],
      [-0.92, 0.49, 1.66, 0, 0.66],
      [-0.22, 1.58, 1.74, 0, 0.66],
    ]);
  }
  box(stone, 0, length, -0.23, 0.03, 0.26, -1.54);
  box(trim, 0, length, 0.03, 0.87, 0.1, -0.23);
  for (const [start, end] of [[0, left], [left, mid], [mid, right], [right, length]]) {
    const n = Math.round((end - start) / (spacing / 2));
    for (let j = 0; j < n; j++) {
      const t = start + j * (end - start) / n;
      box(walls, t + 0.024, t + (end - start) / n - 0.024, 0.16, 0.78, 0.24, 0.07);
    }
    box(cap, start + 0.01, end - 0.01, 0.87, 0.99, 0.31, -0.24);
  }
}

// Only the first bays are visible from the court. Keep the divider,
// columns and clearance bar behind the existing plaza collision line.
export function garageBays(mass, street) {
  const { band } = edge(mass, a, b);
  const ceiling = -street - 0.23;
  band(left, right, -fall, ceiling, back + 0.1, tones.tires, back);
  band(left, right, ceiling, -street - 0.01, 0, tones.recess, back);
  for (const t of [left, right]) {
    band(t - 0.12, t + 0.12, -fall, ceiling, -0.14, tones.recess, back);
  }
  band(mid - 0.29, mid + 0.29, -fall, -fall + 0.18, -0.4, tones.cornice, back + 0.1);
  for (const d of [-2, -6, -10, -14]) {
    band(mid - 0.2, mid + 0.2, -fall, ceiling, d, tones.roofs[1], d - 0.45);
    band(left, right, ceiling - 0.14, ceiling, d, tones.slate, d - 0.45);
    for (const t of [(left + mid) / 2, (right + mid) / 2]) {
      band(t - 0.7, t + 0.7, ceiling - 0.19, ceiling - 0.14, d, tones.lintel, d - 0.14);
    }
  }
  for (const t of [left + 0.55, mid - 0.55]) {
    band(t - 0.015, t + 0.015, ceiling - 0.2, ceiling, -0.28, tones.bronze, -0.31);
  }
  band(left + 0.32, mid - 0.32, ceiling - 0.29, ceiling - 0.17, -0.23, tones.theatreBlock, -0.36);
}
