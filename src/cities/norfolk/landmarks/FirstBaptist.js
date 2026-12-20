import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';

const { cornice: stone, lintel, patina, slate, lancet, precast, bronze, sky } = FRONTAGE;

// Romanesque openings. Draw the pale surround and the recess as
// concentric semicircles in the same plane as the supporting wall.
function arch(mass, f, x, sill, spring, radius, door = false) {
  for (const [r, depth, tone] of [[radius + 0.17, 0.105, precast], [radius, 0.137, door ? bronze : lancet]]) {
    f.band(x - r, x + r, sill, spring, depth, tone);
    const section = (a) => {
      const span = Math.max(0.008, r * Math.cos(a));
      return f.rect(x - span, x + span, depth, 0);
    };
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
      mass.loft(section(a), section(b), spring + r * Math.sin(a), spring + r * Math.sin(b), tone);
    }
  }
  f.panel(x - radius + 0.07, x + radius - 0.07, sill + 0.06, spring, slate, 0.16, door ? bronze : sky);
  f.band(x - 0.053, x + 0.053, sill, spring + radius, 0.176, precast);
  f.band(x - radius, x + radius, spring - 0.07, spring + 0.08, 0.18, lintel);
}

// Larger ashlar courses use the same running bond as the brick row.
function ashlar(bricks, { point, length }, top) {
  brickFace(bricks, point(0), point(length), top, stone, 0, { scale: 4 });
}

// Unequal towers frame the entrance on Bute. The tall one has a
// pierced belfry, four corner pinnacles and a steep copper spire.
function tower(mass, bricks, front, x, width, tall) {
  const h = tall ? 27.8 : 16.48;
  const r = width / 2;
  const plan = front.rect(x - r, x + r, 0.036, -width);
  mass.block(plan, { top: h, tone: stone });
  around(mass, plan, (f, i) => {
    if (i === 2) return;
    const { band, panel } = f;
    ashlar(bricks, f, h);
    for (const y of [0.54, 4.68, 9.24, 12.66, h - 0.58]) {
      band(0, width, y, y + 0.21, y < 4 ? 0.16 : 0.36, lintel, -0.16);
    }
    for (const y of [1.14, 5.24]) {
      for (const t of [r - 1.08, r, r + 1.08]) panel(t - 0.36, t + 0.36, y, y + 3.21, slate, 0.08, lancet);
    }
    arch(mass, f, r, 9.8, 10.43, 1.69);
    if (tall) {
      arch(mass, f, r, 13.61, 19.38, 1.86);
      for (const y of [16.49, 21.86, 25.35]) band(0, width, y, y + 0.24, 0.28, precast);
      for (const t of [r - 1.34, r, r + 1.34]) {
        arch(mass, f, t, 22.64, 24.41, 0.48);
        arch(mass, f, t, 25.72, 26.61, 0.41);
      }
    }
  });
  const cap = (span) => front.rect(x - span, x + span, -r + span, -r - span);
  if (tall) mass.loft(cap(r), cap(0.074), h, h + 7.67, patina, { cap: true });
  else {
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 12, b = a + Math.PI / 12;
      mass.loft(cap(r * Math.cos(a)), cap(Math.max(0.06, r * Math.cos(b))),
        h + 3.4 * Math.sin(a), h + 3.4 * Math.sin(b), patina, { cap: j === 5 });
    }
  }
  for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const octagon = (radius) => Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return front.point(x + u * (r - 0.22) + radius * Math.cos(a), -r + v * (r - 0.22) - radius * Math.sin(a));
    });
    mass.block(octagon(0.56), { base: 12.85, top: h + 0.76, tone: stone, edges: false });
    mass.block(octagon(0.71), { base: h + 0.76, top: h + 1.16, tone: precast, edges: false });
    mass.loft(octagon(0.68), octagon(0.031), h + 1.16, h + (tall ? 4.55 : 2.51), patina, { cap: true });
  }
}

// First Baptist, Virginia DHR 122-0040. The gable of the sanctuary
// faces Bute, with the lower rear wing visible over the Murray Center.
export function firstBaptist(mass, bricks, ring) {
  const front = face(mass, ring[9], ring[10]);
  const { rect, length: w, band } = front;
  mass.block(ring, { top: 13.2, tone: stone, roof: slate });
  around(mass, ring, (f, i) => {
    const { length } = f;
    ashlar(bricks, f, 13.2);
    if (i === 9 || length < 4) return;
    f.band(0, length, 4.68, 4.95, 0.21, precast);
    f.band(0, length, 12.68, 13.21, 0.33, lintel);
    const n = Math.max(1, Math.round(length / 4.42));
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * length / n;
      arch(mass, f, t, 0.76, 2.68, 1.02);
      arch(mass, f, t, 5.56, 10.09, 1.35);
    }
  });
  const peak = (out, back) => rect(w / 2 - 0.064, w / 2 + 0.064, out, back);
  mass.loft(rect(-0.16, w + 0.16, 0, -27.24), peak(0, -27.24), 13.2, 22.16, slate, { cap: true });
  mass.loft(rect(0, w, 0.02, -0.52), peak(0.02, -0.52), 13.2, 22.42, stone, { cap: true });
  mass.loft(rect(-0.92, w + 2.79, -25, -47.28), rect(8.52, 14.22, -32, -40),
    13.2, 17.26, slate, { cap: true, soffit: true });
  const mid = w / 2;
  for (const x of [mid - 3.35, mid, mid + 3.35]) {
    arch(mass, front, x, 0.11, 2.57, 1.42, true);
    front.panel(x - 1.45, x + 1.45, 5.18, 8.2, slate, 0.13, lancet);
  }
  band(5.41, w - 5.41, 4.51, 4.96, 0.58, precast);
  band(5.41, w - 5.41, 8.4, 8.71, 0.32, lintel);
  arch(mass, front, mid, 8.78, 11.94, 3.82);
  for (const radius of [2.31, 2.01]) {
    const slice = (a) => {
      const half = Math.max(0.01, radius * Math.cos(a));
      return rect(mid - half, mid + half, radius > 2.1 ? 0.24 : 0.28, 0);
    };
    for (let j = -10; j < 10; j++) {
      const a = j * Math.PI / 20, b = a + Math.PI / 20;
      mass.loft(slice(a), slice(b), 11.94 + radius * Math.sin(a), 11.94 + radius * Math.sin(b),
        radius > 2.1 ? lintel : lancet);
    }
  }
  // The round light sits inside a larger arch with radiating stone bars.
  band(mid - 3.82, mid + 3.82, 11.87, 12.02, 0.23, lintel);
  for (let j = 1; j < 6; j++) {
    const a = j * Math.PI / 6;
    const ray = (r) => {
      const x = mid + Math.cos(a) * r;
      return rect(x - 0.073, x + 0.073, 0.23, 0.12);
    };
    mass.loft(ray(2.22), ray(3.82), 11.94 + Math.sin(a) * 2.22, 11.94 + Math.sin(a) * 3.82, lintel);
  }
  for (const x of [mid - 0.86, mid, mid + 0.86]) arch(mass, front, x, 17.13, 18.66, 0.32);
  tower(mass, bricks, front, 2.83, 5.66, true);
  tower(mass, bricks, front, w - 2.76, 5.52, false);
}
