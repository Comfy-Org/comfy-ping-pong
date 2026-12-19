import * as THREE from 'three';
import { concrete, concreteDeep, domeSkin, granite, lettering } from '../materials.js';
import { Parts } from './parts.js';
import { Facade } from './Facade.js';

const PIER_H = 19.5;
const STAGE_TOP = 31;
const STEPS = 7, RISE = 0.15, TREAD = 0.54;
const FLOOR = STEPS * RISE;

/** A continuous arcade on the mapped rectangle. Its west front faces the pool. */
export function buildChryslerHall(footprint) {
  const xs = footprint.map((p) => p[0]);
  const zs = footprint.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const w = x1 - x0, d = z1 - z0;
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  const group = new THREE.Group();
  group.name = 'Chrysler Hall';
  const stone = new Parts(), piers = new Parts(), trim = new Parts(), shade = new Parts();
  const facade = new Facade(), caps = new Parts();

  // Stepped podium with returns on both ends of the flight. The same
  // treads drive the character's foot placement, including at the corners.
  shade.box(w, FLOOR, d, x, 0, z);
  const treads = [];
  for (let i = 0; i < STEPS; i++) {
    const run = (STEPS - i) * TREAD, span = 17 + run;
    stone.box(run, RISE, span * 2, x0 - run / 2, i * RISE, z);
    treads.push({ edge: x0 - run, span, top: (i + 1) * RISE });
  }
  const groundAt = (px, pz) => {
    if (px > x0 + 1 || px < treads[0].edge) return 0;
    const dz = Math.abs(pz - z);
    for (let i = STEPS - 1; i >= 0; i--) if (px >= treads[i].edge && dz <= treads[i].span) return treads[i].top;
    return 0;
  };

  // Square shafts sweep out to meet the soffit, with one capital shared
  // at each corner. The deeper glass line keeps the full arcade in shade.
  const inset = 2.6, setback = 5.3;
  const row = (ax, az, bx, bz, count) => {
    for (let i = 0; i < count; i++) {
      const px = ax + (bx - ax) * i / count, pz = az + (bz - az) * i / count;
      trim.box(1.05, 0.32, 1.05, px, FLOOR, pz);
      piers.pier(px, pz, 0, [
        [FLOOR + 0.32, 0.88, 0.88], [14.6, 0.68, 0.68], [16.2, 0.88, 0.88],
        [17.6, 1.56, 1.56], [18.8, 3.04, 3.04], [PIER_H, 5.15, 5.15],
      ]);
    }
  };
  const [a, b, c, e] = [x0 + inset, x1 - inset, z0 + inset, z1 - inset];
  row(a, c, b, c, 13);
  row(b, c, b, e, 10);
  row(b, e, a, e, 13);
  row(a, e, a, c, 10);
  for (const side of [-1, 1]) {
    facade.run(x + side * (w / 2 - setback), FLOOR, z, side * Math.PI / 2, d - 2 * setback, PIER_H - FLOOR, 7, (i) => side < 0 && i > 0 && i < 6);
    facade.run(x, FLOOR, z + side * (d / 2 - setback), side < 0 ? Math.PI : 0, w - 2 * setback, PIER_H - FLOOR, 9, (i) => Math.abs(i - 4) < 2);
  }

  // A projecting cornice with a shadow line above and below the lettered fascia.
  shade.box(w + 0.6, 0.38, d + 0.6, x, PIER_H, z);
  trim.box(w, 0.38, d, x, PIER_H + 0.38, z);
  stone.box(w + 1.2, 1.94, d + 1.2, x, PIER_H + 0.76, z);
  trim.box(w + 0.7, 0.28, d + 0.7, x, PIER_H + 2.7, z);
  caps.box(w + 1.6, 0.28, d + 1.6, x, PIER_H + 2.98, z);
  const sign = new Parts().add(new THREE.PlaneGeometry(23, 1.92), x0 - 0.64, PIER_H + 1.73, z, -Math.PI / 2);
  group.add(sign.mesh(lettering('CHRYSLER HALL'), 'Chrysler Hall lettering'));

  // Fly tower over the rear of the auditorium. A recessed ventilation strip
  // runs behind the vertical fins, just below a second, thinner coping.
  const sx = x + w * 0.17, sw = w * 0.42, sd = d * 0.61;
  const roof = PIER_H + 3.26;
  trim.box(sw + 1.4, 0.56, sd + 1.4, sx, roof, z);
  shade.box(sw, STAGE_TOP - roof - 1.68, sd, sx, roof + 0.56, z);
  trim.box(sw - 0.3, 0.82, sd - 0.3, sx, STAGE_TOP - 1.12, z);
  caps.box(sw + 1.1, 0.3, sd + 1.1, sx, STAGE_TOP - 0.3, z);
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 14; i++) stone.box(0.5, STAGE_TOP - roof - 0.86, 0.28, sx + side * sw / 2, roof + 0.56, z + sd * (i / 14 - 0.5));
    for (let i = 1; i < 12; i++) stone.box(0.28, STAGE_TOP - roof - 0.86, 0.5, sx + sw * (i / 12 - 0.5), roof + 0.56, z + side * sd / 2);
  }

  const reflect = facade.build(group, true);
  group.add(stone.mesh(concrete(), 'Fascia, fins and steps'), piers.mesh(concrete(), 'Chrysler Hall piers'),
    shade.mesh(concreteDeep(), 'Podium and stage house'), trim.mesh(granite(), 'Recessed courses'), caps.mesh(domeSkin(), 'Roof coping'));
  return { group, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: STAGE_TOP, groundAt, reflect };
}
