import { IcosahedronGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';

// Short garden beds enclosed by a low brick course. Clip the corners
// back at the gates, with the darker soil just below the coping.
export function freemasonGardens(mass, shrubs, shadows) {
  function bed(a, b) {
    const { point, length } = edgeFrame(a, b);
    const plan = inset => {
      const d = 0.64 - inset, r = length - inset, cut = 0.23 - inset / 2;
      return [point(inset, d - cut), point(inset + cut, d), point(r - cut, d), point(r, d - cut),
        point(r, cut - d), point(r - cut, -d), point(inset + cut, -d), point(inset, cut - d)];
    };
    mass.block(plan(0), { top: 0.12, tone: t.masonry[2], roof: t.bronze, edges: false });
    mass.block(plan(-0.015), { holes: [plan(0.14).reverse()], base: 0.12, top: 0.17,
      tone: t.stationBrick, roof: t.masonry[0], edges: false });
    const count = Math.ceil(length / 0.78);
    for (let i = 0; i < count; i++) {
      const [x, z] = point(0.58 + (length - 1.16) * i / (count - 1), 0.055 * Math.cos(i * 3));
      const h = 0.34 + 0.07 * Math.sin(x + 2 * z);
      shrubs.add(new IcosahedronGeometry(1, 1).scale(0.56, h, 0.49), x, STREET + 0.16 + h * 0.63, z, x);
      shadows.disc(x, STREET, z, 0.37, 0.84, 0.65);
    }
  }

  // The row houses share a building outline. Measure back from each
  // individual front path so the hedge ends clear of the handrails.
  function frontGarden(point, gate) {
    const l = gate - 6.77, r = gate - 1.27;
    bed(point(l, 2.16), point(r, 2.16));
    // A narrow mulch border with low flowers in front of the clipped
    // hedge. Keep the stone edging back from the herringbone sidewalk.
    const strip = (a, b, d, w) => [point(a, d + w), point(b, d + w), point(b, d), point(a, d)];
    mass.block(strip(l, r, 2.8, 0.51), { top: 0.026, tone: t.bronze, roof: t.bronze, edges: false });
    for (let j = 0; j < 9; j++) {
      const a = l + (r - l) * j / 9, b = l + (r - l) * (j + 1) / 9;
      mass.loft(strip(a, b, 3.25, 0.13), strip(a + 0.01, b - 0.01, 3.26, 0.11),
        0, 0.064, t.roofs[j % 3], { cap: true });
      const mid = (a + b) / 2 + 0.061 * Math.cos(gate + j);
      const h = 0.17 + 0.045 * Math.sin(gate * 2 + j * 3);
      const [x, z] = point(mid, 3.02);
      shrubs.add(new IcosahedronGeometry(1, 0).scale(0.26, h, 0.22), x, STREET + 0.085, z, mid);
      const color = j % 3 === 0 ? t.lintel : gate % 2 > 1 ? t.paint[3] : t.theatreBlock;
      for (const side of [-1, 1]) {
        const bloom = radius => Array.from({ length: 5 }, (_, k) => {
          const angle = k * 2 * Math.PI / 5 + mid;
          return point(mid + side * 0.08 + radius * Math.cos(angle), 3.02 + side * 0.05 - radius * Math.sin(angle));
        });
        mass.loft(bloom(0.022), bloom(0.067), h - 0.02, h + 0.074, color, { cap: true });
      }
    }
  }

  // The Freemason stoop walks have short strips of loose stone at
  // the foot of the planting. Stop inside the two clipped bed ends
  // so neither the stone nor its edging continues across a gate.
  function gravelBed(a, b) {
    bed(a, b);
    const { point, length } = edgeFrame(a, b);
    const strip = (l, r, d, w) => [point(l, d), point(r, d), point(r, d - w), point(l, d - w)];
    const span = length - 0.56;
    mass.block(strip(0.28, length - 0.28, -0.64, 0.51),
      { top: 0.012, tone: t.bronze, roof: t.bronze, edges: false });
    const count = Math.round(span / 0.19), pitch = span / count;
    for (let i = 0; i < count; i++) {
      const l = 0.28 + i * pitch;
      mass.loft(strip(l, l + pitch, -1.06, 0.1), strip(l + 0.008, l + pitch - 0.008, -1.07, 0.08),
        0, 0.048, t.masonry[i % 3], { cap: true });
      for (let j = 0; j < 2; j++) {
        const seed = i * 3.7 + j * 5.1;
        const x = l + pitch * (0.5 + 0.11 * Math.sin(seed));
        const d = -0.75 - j * 0.2 + 0.021 * Math.cos(seed);
        const radius = 0.086 + 0.013 * Math.cos(seed * 1.8);
        const stone = r => Array.from({ length: 6 }, (_, k) => {
          const angle = seed + k * Math.PI / 3;
          return point(x + r * Math.cos(angle), d - r * Math.sin(angle));
        });
        mass.loft(stone(radius), stone(radius * 0.58), 0.012, 0.054 + 0.016 * Math.sin(seed),
          t.roofs[(i + j) % 4], { cap: true });
      }
    }
  }

  // Beds between the Yarmouth stoops, then the two arms of the
  // open lawn inside the Mews turn. Keep the sight line across the tip.
  bed([-470.53, 367.15], [-471.98, 371.73]);
  gravelBed([-473.4, 375.2], [-474.92, 380.9]);
  gravelBed([-476.36, 384.24], [-477.67, 388.32]);
  bed([-506.56, 350.96], [-500.42, 350.88]);
  bed([-499.9, 350.92], [-492.33, 351.43]);
  bed([-492.95, 350.36], [-494.46, 344.76]);
  bed([-481.07, 332.56], [-479.25, 337.42]);
  bed([-475.78, 346.45], [-473.79, 352.35]);

  // Radial brick headers around the existing street trees. The root
  // openings sit flush with the brick field on the narrow verges.
  function well([x, z], radius = 0.76) {
    const small = radius < 0.6;
    const n = small ? 12 : 16, inner = small ? 0.33 : 0.54;
    const at = (i, r) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)];
    mass.block(Array.from({ length: n }, (_, i) => at(i, radius)),
      { top: 0.009, tone: t.bronze, roof: t.bronze, edges: false });
    for (let i = 0; i < n; i++) {
      const header = cut => [at(i + cut, inner + cut), at(i + cut, radius - cut),
        at(i + 1 - cut, radius - cut), at(i + 1 - cut, inner + cut)];
      mass.loft(header(0), header(0.02), 0.009, 0.029, i % 4 ? t.masonry[2] : t.stone, { cap: true });
    }
    shadows.disc(x, STREET, z, small ? 0.22 : 0.47, 0.43, 0.74, 24, 0.011);
  }
  return { bed, frontGarden, well };
}
