import { FRONTAGE as t } from '../materials.js';
import { doors, fanlight } from './NorthTrim.js';
import { face, lights } from './StreetFront.js';
import { rainPipe } from './SouthRows.js';
import { roofSheets } from './parts.js';

// The renovated Ghent-Olney corner in Virginia Record, 1987, p. 63.
// Three tall fanlights turn the chamfer. Keep the glazing and all
// the thin divisions on their own wall bearings, including the bevel.
function archedWindow(mass, glass, f) {
  const { length: w, band, panel, rect } = f;
  const x = w / 2, radius = x - 0.48, spring = 5.07;
  band(0, w, 0, 7.46, 0.034, t.lintel, -0.17);
  lights(glass, f, 0.48, w - 0.48, 0.35, spring, 6, t.precast);
  for (const [r, depth, tone] of [[radius + 0.17, 0.104, t.precast], [radius, 0.123, t.glass]]) {
    const cut = a => {
      const half = Math.max(0.004, r * Math.cos(a));
      return rect(x - half, x + half, depth, 0.02);
    };
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
      mass.loft(cut(a), cut(b), spring + r * Math.sin(a), spring + r * Math.sin(b), tone);
    }
  }
  fanlight(mass, f, x, spring, radius, t.lintel);
  for (const u of [0.37, w - 0.37]) band(u - 0.104, u + 0.104, 0.12, spring, 0.176, t.precast);
  for (let i = 1; i < 6; i++) {
    const u = 0.48 + i * radius / 3;
    panel(u - 0.027, u + 0.027, 0.35, spring, t.lintel, 0.112);
  }
  for (const y of [0.87, 1.52, 2.17, 2.82, 3.98, 4.51]) {
    panel(0.48, w - 0.48, y, y + 0.052, t.lintel, 0.118);
  }
  band(0.41, w - 0.41, 0.19, 0.35, 0.218, t.precast);
  band(0.41, w - 0.41, 3.12, 3.53, 0.179, t.slate);
  for (const y of [3.04, 3.53, 4.94]) band(0.36, w - 0.36, y, y + 0.092, 0.218, t.lintel);
}

// A paired sash projects through the sloping roof. Return the cheeks
// well into the slope, so no sky shows through in oblique views.
function dormer(mass, f, x, y, half, depth) {
  const { band, panel, rect } = f;
  const l = x - half, r = x + half, spring = y + 1.43;
  band(l, r, y, spring, depth, t.lintel, -2.28);
  panel(l + 0.12, r - 0.12, y + 0.09, spring - 0.1, t.recess, depth + 0.014, t.sky);
  panel(x - 0.035, x + 0.035, y, spring, t.precast, depth + 0.036);
  band(l - 0.09, r + 0.09, y - 0.07, y + 0.06, depth + 0.13, t.precast, depth - 0.19);
  const section = radius => rect(x - radius, x + radius, depth + 0.14, -2.3);
  mass.loft(section(half + 0.11), section(0.012), spring, spring + half * 0.75, t.lintel);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.13);
    mass.loft(rect(u - 0.087, u + 0.087, depth + 0.19, -2.31),
      rect(x - 0.087, x + 0.087, depth + 0.19, -2.31), spring, spring + half * 0.81, t.slate);
  }
}

// The longer face has two groups of three upper windows with small
// curved heads. The continuous porch shades a separate run of shops.
function shopRange(mass, glass, f) {
  const { length: w, band, panel, rect } = f;
  band(0, w, 0, 6.89, 0.033, t.precast);
  band(0, w, 3.21, 3.44, 1.16, t.slate);
  band(0, w, 3.44, 3.56, 1.21, t.lintel);
  for (let j = 0; j < 8; j++) {
    const a = j * w / 8, b = (j + 1) * w / 8;
    lights(glass, f, a + 0.14, b - 0.14, 0.33, 3.21, 3, t.bronze, j);
    band(a + 0.09, b - 0.09, 0.22, 0.35, 0.183, t.lintel);
    band(a + 0.14, b - 0.14, 2.57, 2.65, 0.136, t.lintel);
    for (const u of [a + 0.11, b - 0.11]) band(u - 0.066, u + 0.066, 0, 3.21, 0.202, t.lintel);
    if (j === 0 || j === 7) continue;
    const x = (a + b) / 2 + (j < 4 ? -0.65 : 0.65);
    lights(glass, f, x - 0.929, x + 0.929, 4.16, 5.86, 2, t.lintel, j);
    panel(x - 0.91, x + 0.91, 5.29, 5.35, t.lintel, 0.098);
    band(x - 1.04, x + 1.04, 4.04, 4.17, 0.23, t.lintel);
    band(x - 1.09, x + 1.09, 5.84, 5.98, 0.24, t.lintel);
    const crown = angle => {
      const dx = Math.max(0.005, 0.87 * Math.cos(angle));
      return rect(x - dx, x + dx, 0.189, 0.026);
    };
    for (let k = 0; k < 5; k++) {
      const lo = k * Math.PI / 10, hi = (k + 1) * Math.PI / 10;
      mass.loft(crown(lo), crown(hi), 5.98 + 0.43 * Math.sin(lo), 5.98 + 0.43 * Math.sin(hi), t.lintel);
    }
    band(x - 0.095, x + 0.095, 5.95, 6.46, 0.218, t.cornice);
  }
}

export function olneyCorner(mass, glass, decks, ring, base) {
  const wall = i => face(mass, ring[i], ring[i + 1]);
  const front = wall(7), end = 4.18;
  shopRange(mass, glass, wall(3));
  const turn = [wall(5), wall(6), face(mass, ring[7], front.point(end))];
  for (const f of turn) archedWindow(mass, glass, f);

  // Recessed joints break the coping over each steel bay. Pick up
  // the two outer downpipes on the solid piers, clear of the vents.
  const low = wall(12), pitch = low.length / 6;
  low.band(0, low.length, base - 0.32, base - 0.18, 0.268, t.masonry[2]);
  for (let j = 0; j < 12; j++) {
    const a = j * pitch / 2;
    low.band(a + 0.009, a + pitch / 2 - 0.009, base - 0.174, base + 0.108, 0.312, t.precast, -0.22);
  }
  for (const x of [pitch, 5 * pitch]) {
    rainPipe(low, x, base);
    low.band(x - 0.134, x + 0.134, base - 0.49, base - 0.296, 0.293, t.bronze);
    low.band(x - 0.161, x + 0.161, base - 0.347, base - 0.289, 0.332, t.slate);
    low.band(x - 0.151, x + 0.151, 0, 0.047, 0.746, t.cornice, 0.09);
  }

  // A steep mansard covers only the main wing, tapering back from its mapped perimeter.
  const wing = [...ring.slice(0, 11), ring[13]];
  const centre = front.point(9.4, -21);
  const taper = (outline, pivot, factor) => outline.map(p => p.map((v, i) => v + (pivot[i] - v) * factor));
  const ridge = taper(wing, centre, 0.105);
  mass.block(wing, { base, top: 6.89, tone: t.precast, edges: false });
  mass.loft(wing, ridge, 6.89, 9.51, t.roofs[1]);
  mass.block(ridge, { base: 9.51, top: 9.68, tone: t.slate, edges: false });
  roofSheets(decks, ridge, 9.705, 3);
  const tower = [ring[5], ring[6], ring[7], front.point(end), front.point(end, -7.11)];
  const crown = taper(tower, wall(6).point(wall(6).length / 2, -3.72), 0.29);
  mass.block(tower, { base, top: 7.46, tone: t.lintel, edges: false });
  mass.loft(tower, crown, 7.46, 11.74, t.roofs[1]);
  mass.block(crown, { base: 11.74, top: 11.94, tone: t.slate, edges: false });
  roofSheets(decks, crown, 11.965, 0);
  for (const [i, f] of turn.entries()) {
    f.band(0, f.length, 7.27, 7.51, 0.31, t.cornice);
    if (i !== 1) dormer(mass, f, f.length / 2, 7.38, 1.21, 0.218);
  }

  // Retain the centred entrance and clear the full approach beneath
  // the shallow porch. The two sidelights meet the existing apron.
  const { band, length: w } = front, x = w / 2;
  band(end, w, 0, 6.89, 0.033, t.precast);
  for (const [l, r] of [[end + 0.16, x - 1.83], [x + 1.83, w - 0.21]]) {
    lights(glass, front, l, r, 0.41, 3.23, Math.round((r - l) / 0.91), t.lintel);
    band(l, r, 0.27, 0.41, 0.182, t.lintel);
    band(l, r, 2.55, 2.64, 0.117, t.lintel);
  }
  lights(glass, front, x - 1.72, x + 1.72, 0.04, 3.23, 4, t.slate);
  doors(front, x, 0.86, t.bronze);
  band(end, w, 3.21, 3.44, 1.16, t.slate);
  band(end, w, 3.44, 3.56, 1.21, t.lintel);
  for (const i of [3, 7, 9]) {
    const f = wall(i), start = i === 7 ? end : 0;
    const count = i === 3 ? 8 : Math.round((f.length - start) / 3.85);
    f.band(start, f.length, 6.67, 6.89, 0.27, t.lintel);
    for (let j = 0; j < count; j++) {
      if (i === 3 && (j === 0 || j === 7)) continue;
      const shift = i === 3 ? (j < 4 ? -0.65 : 0.65) : 0;
      const u = start + (j + 0.5) * (f.length - start) / count + shift;
      if (i === 7) {
        lights(glass, f, u - 0.98, u + 0.98, 4.17, 5.97, 3, t.lintel, j);
        f.band(u - 1.08, u + 1.08, 4.03, 4.17, 0.223, t.lintel);
        f.band(u - 1.11, u + 1.11, 5.97, 6.16, 0.244, t.lintel);
      }
      dormer(mass, f, u, 7.06, 0.719, -0.15);
    }
  }
}
