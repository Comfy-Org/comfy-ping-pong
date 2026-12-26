import { FRONTAGE as t } from '../materials.js';
import { around } from './StreetFront.js';
import { bar, fanlight, roundel } from './NorthTrim.js';

// St Paul's own churchyard photographs show a traceried wheel on
// the bell tower and another above the white pedimented west doors.
function wheel(mass, f, x, y, r) {
  roundel(mass, f, x, y, r + 0.14, 0.176, t.lintel, 24);
  roundel(mass, f, x, y, r, 0.207, t.lancet, 24);
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5;
    bar(mass, f, x, y, x + r * Math.cos(a), y + r * Math.sin(a), 0.05, 0.24, t.lintel);
  }
  roundel(mass, f, x, y, 0.162, 0.265, t.lintel, 10);
  roundel(mass, f, x, y, 0.102, 0.278, t.bronze, 10);
}

export function parishDoor(mass, f, west) {
  const { band, panel, rect } = f, x = f.length / 2;
  panel(x - 0.86, x + 0.86, 0.09, 3.43, t.lintel, 0.158);
  for (const s of [-1, 1]) {
    const a = x + s * 0.44;
    for (const y of [0.31, 1.12, 1.95, 2.72]) {
      panel(a - 0.328, a + 0.328, y, y + 0.535, t.cornice, 0.169);
      panel(a - 0.283, a + 0.283, y + 0.053, y + 0.486, t.lintel, 0.176);
    }
    band(x + s * 0.126 - 0.029, x + s * 0.126 + 0.029, 1.23, 1.49, 0.229, t.shop, 0.16);
    const j = x + s * 1.085;
    band(j - 0.124, j + 0.124, 0.1, 3.56, 0.213, t.precast);
    band(j - 0.165, j + 0.165, 3.34, 3.56, 0.266, t.lintel);
  }
  panel(x - 0.019, x + 0.019, 0.08, 3.43, t.bronze, 0.181);
  if (west) {
    const end = w => rect(x - w, x + w, 0.28, 0.01);
    mass.loft(end(1.3), end(0.012), 3.82, 4.65, t.precast);
    for (const s of [-1, 1]) {
      bar(mass, f, x + s * 1.38, 3.78, x, 4.73, 0.126, 0.38, t.lintel);
      bar(mass, f, x + s * 4.46, 7.42, x, 10.4, 0.138, 0.191, t.lintel);
    }
    wheel(mass, f, x, 5.99, 1.01);
    roundel(mass, f, x, 8.77, 0.414, 0.149, t.lintel);
    roundel(mass, f, x, 8.77, 0.308, 0.166, t.slate);
  } else {
    roundel(mass, f, x, 3.83, 0.91, 0.121, t.lancet);
    fanlight(mass, f, x, 3.83, 0.91, t.lintel);
  }
}

// The broad sides have paired round-headed vents. Narrow returns
// carry a single louvre. Recess the coping between raised merlons.
export function bellTower(mass, outline, top) {
  around(mass, outline, (f, i) => {
    const { length: w, panel, band } = f;
    band(0, w, 9.47, 9.71, 0.153, t.masonry[0]);
    band(0, w, 12.82, top, 0.24, t.masonry[2]);
    band(0, w, top, top + 0.44, 0.13, t.masonry[0], -0.31);
    const n = w > 6 ? 6 : 4;
    for (let j = 0; j <= n; j++) {
      const x = w * j / n, h = top + (j === n / 2 ? 1.23 : j % n === 0 ? 1.07 : 0.85);
      const a = Math.max(-0.1, x - 0.44), b = Math.min(w + 0.1, x + 0.44);
      band(a, b, top + 0.44, h, 0.129, t.masonry[0], -0.3);
      band(a - 0.04, b + 0.04, h, h + 0.091, 0.178, t.masonry[2], -0.35);
    }
    for (const x of w > 6 ? [w / 2 - 1.15, w / 2 + 1.15] : [w / 2]) {
      roundel(mass, f, x, 11.92, 0.687, 0.114, t.masonry[2]);
      roundel(mass, f, x, 11.92, 0.577, 0.128, t.precast);
      panel(x - 0.592, x + 0.592, 10.27, 11.92, t.recess, 0.136);
      for (let k = 0; k < 10; k++) {
        const y = 10.31 + k * 0.188;
        band(x - 0.572, x + 0.572, y, y + 0.112, 0.187, t.lintel, 0.118);
      }
    }
    // The rear face meets the transept roof.
    if (i !== 2) wheel(mass, f, w / 2, 8.46, 0.82);
  });
}

// Plain headstones and low ledgers in short groups, set out in the
// nave's coordinate frame. These are representative placements. Stop
// each row before the mapped path or the next mature tree.
export function churchyard(mass, wall) {
  const { rect, band } = wall;
  const groups = [
    [7, 3, 5], [10, 3, 5, 13], [13, 3, 5, 13, 15, 23, 25, 27, 29, 33, 35, 37],
    [16, 11, 13, 15, 17, 25, 27, 29, 35, 37, 39], [19, 9, 11, 15, 17, 27, 31, 33, 35, 39],
    [22, 7, 9, 11, 13, 15, 17, 19, 27, 29, 31, 33, 37, 39],
    [25, 5, 7, 9, 15, 17, 19, 27, 29], [28, 1, 3, 7, 9, 13, 15, 17, 19],
  ];
  for (const [z, ...stations] of groups) {
    for (const x of stations) {
      const k = x * 13 + z * 7, slab = k % 4 === 1;
      const tone = [t.precast, t.cornice, t.roofs[0], t.lintel, t.stone][k % 5];
      const y = 0.48 + 0.082 * (k % 6);
      if (slab) {
        band(x - 0.41, x + 0.41, 0, 0.16, z + 0.77, t.cornice, z - 0.77);
        band(x - 0.45, x + 0.45, 0.16, 0.24, z + 0.82, tone, z - 0.82);
      } else {
        band(x - 0.41, x + 0.41, 0, 0.126, z + 0.21, t.roofs[1], z - 0.21);
        const cut = r => rect(x - r, x + r, z + 0.096, z - 0.096);
        mass.block(cut(0.306), { base: 0.126, top: y, tone, edges: false });
        mass.loft(cut(0.306), cut(0.217), y, y + 0.106, tone);
        mass.loft(cut(0.217), cut(0.08), y + 0.106, y + 0.156, tone, { cap: true });
      }
    }
  }
}
