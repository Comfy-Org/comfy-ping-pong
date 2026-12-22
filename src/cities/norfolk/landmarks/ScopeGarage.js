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
const run = 16, fall = 0.91, flare = 1.5, back = -10;
const left = 1.95, right = 10.8, mid = (left + right) / 2;
const low = left - flare, high = right + flare;
export const garageMouth = [point(low), point(high)];

// Three planes meet at the jambs. The shoulders feather out to zero
// against the level kerbs. The deck above stays at plaza level.
export function garageDrop(x, z, underDeck = false) {
  const d = (x - a[0]) * uz - (z - a[1]) * ux;
  if (d < (underDeck ? back - 0.01 : 0) || d >= run) return 0;
  const t = (x - a[0]) * ux + (z - a[1]) * uz;
  return fall * Math.max(0, Math.min((t - low) / flare, (high - t) / flare, 1 - Math.max(0, d) / run));
}

// Shape in local coordinates first, then project the vertices onto
// the same grade as the walker, including the two painted stripes.
function slope(flat) {
  for (let i = 0; i < flat.at.length; i += 3) {
    flat.at[i + 1] = -garageDrop(flat.at[i], flat.at[i + 2], true);
  }
  return flat;
}

export function garageRamp() {
  const flat = new Flat();
  const section = corners => flat.shape(corners.map(([t, d]) => point(t, d)));
  section([[low, 0], [left, 0], [low, run]]);
  section([[left, 0], [right, 0], [high, run], [low, run]]);
  section([[right, 0], [high, 0], [high, run]]);
  // Close both shoulders behind the retaining wall.
  for (const [start, end] of [[low, left], [left, right], [right, high]]) {
    section([[start, 0], [start, back], [end, back], [end, 0]]);
    // Return to street level behind the rear wall so the underlying
    // land cannot show through at grazing angles.
    section([[start, back], [start, back - 1], [end, back - 1], [end, back]]);
  }
  return slope(flat);
}

export function garageLines() {
  const paint = new Flat();
  for (const t of [mid - 0.115, mid + 0.115]) {
    paint.ribbon([point(t), point(t, run)], 0.094, false);
    paint.ribbon([point(t, run), point(t, run + 5)], 0.094, false);
  }
  return slope(paint);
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
  // Return the ribbed cheeks into the cut and carry the terrace over
  // both lanes on one continuous beam with recessed aggregate panels.
  for (const [start, end] of [[0, left], [right, length]]) {
    box(walls, start, end, foot, 0.88, 0.11, -0.23);
    box(stone, start, end, foot, street + 0.18, 0.16, -0.24);
  }
  box(trim, 0, length, -0.19, 0.87, 0.13, -0.23);
  for (let i = 0; i < 6; i++) {
    box(walls, i * length / 6 + 0.012, (i + 1) * length / 6 - 0.012, -0.075, 0.79, 0.2, -0.235);
  }
  box(cap, 0, length, 0.87, 0.99, 0.24, -0.24);
  for (const t of [left - 0.22, right + 0.22]) {
    const [x, z] = point(t);
    stone.pier(x, z, turn, [[foot, 0.44, 0.44, 0, 0], [-0.62, 0.44, 0.44, 0, 0],
      [-0.19, 0.92, 0.44, 0, 0]]);
  }
}

// Only the first bays are visible from the court. Keep the divider,
// columns and clearance bar behind the existing plaza collision line.
export function garageBays(mass, street) {
  const { band } = edge(mass, a, b);
  const ceiling = -street - 0.19;
  band(left, right, -fall, ceiling, back + 0.1, tones.tires, back);
  band(left, right, ceiling, -street - 0.01, 0, tones.recess, back);
  for (const t of [left, right]) {
    band(t - 0.12, t + 0.12, -fall, ceiling, -0.14, tones.recess, back);
  }
  band(mid - 0.29, mid + 0.29, -fall, -fall + 0.18, -0.4, tones.cornice, back + 0.1);
  for (const d of [-1.5, -5.5, -9]) {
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
