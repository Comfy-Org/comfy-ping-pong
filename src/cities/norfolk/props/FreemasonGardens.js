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
    bed(point(gate - 6.77, 2.16), point(gate - 1.27, 2.16));
  }

  // Beds between the Yarmouth stoops, then the two arms of the
  // open lawn inside the Mews turn. Keep the sight line across the tip.
  bed([-470.53, 367.15], [-471.98, 371.73]);
  bed([-473.4, 375.2], [-474.92, 380.9]);
  bed([-476.36, 384.24], [-477.67, 388.32]);
  bed([-506.56, 350.96], [-500.42, 350.88]);
  bed([-499.9, 350.92], [-492.33, 351.43]);
  bed([-492.95, 350.36], [-494.46, 344.76]);
  bed([-481.07, 332.56], [-479.25, 337.42]);
  bed([-475.78, 346.45], [-473.79, 352.35]);

  // Radial brick headers around the existing street trees. The root
  // openings sit flush with the brick field on the narrow verges.
  function well([x, z]) {
    const n = 16;
    const at = (i, r) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)];
    mass.block(Array.from({ length: n }, (_, i) => at(i, 0.76)),
      { top: 0.009, tone: t.bronze, roof: t.bronze, edges: false });
    for (let i = 0; i < n; i++) {
      const header = cut => [at(i + cut, 0.54 + cut), at(i + cut, 0.76 - cut),
        at(i + 1 - cut, 0.76 - cut), at(i + 1 - cut, 0.54 + cut)];
      mass.loft(header(0), header(0.02), 0.009, 0.029, i % 4 ? t.masonry[2] : t.stone, { cap: true });
    }
    shadows.disc(x, STREET, z, 0.47, 0.43, 0.74, 24, 0.011);
  }
  return { bed, frontGarden, well };
}
