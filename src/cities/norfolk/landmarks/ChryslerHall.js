import * as THREE from 'three';
import { concrete, concreteDeep, domeSkin, granite, lettering, walnut, roofDeck } from '../materials.js';
import { Parts } from './parts.js';
import { Facade } from './Facade.js';

const PIER_H = 19.5;
const STAGE_TOP = 31;
const STEPS = 7, RISE = 0.15, TREAD = 0.54;
const FLOOR = STEPS * RISE;

/** A warm auditorium core, a wraparound gallery and twin flights in
 * the deep west lobby. All dimensions start at the inside of the glass. */
function foyer(group, facade, shade, x, z, w, d) {
  const wood = new Parts();
  const { frames, light } = facade;
  const west = x - w / 2;
  const balcony = FLOOR + (PIER_H - FLOOR) * 0.42;
  const coreX = x + 3;
  wood.box(w - 16, PIER_H - FLOOR, d - 10, coreX, FLOOR, z);
  shade.box(w - 7, 0.46, d - 2.8, x + 2.1, balcony - 0.46, z);
  for (const dir of [-1, 1]) {
    light.box(w - 7, 0.13, 0.14, x + 2.1, balcony - 0.39, z + dir * (d / 2 - 1.4));
    // The flights climb outwards to landings at opposite ends of the gallery.
    const steps = 40, run = 0.355, rise = (balcony - FLOOR) / steps;
    for (let i = 0; i < steps; i++) {
      const pz = z + dir * (3 + (i + 0.5) * run);
      const y = FLOOR + rise * (i + 1);
      shade.box(3.15, 0.48, run, west + 4, y - 0.48, pz);
      if (i % 3 === 0) frames.box(0.085, 1.02, 0.085, west + 2.5, y, pz);
    }
    const slope = Math.atan2(rise, run);
    frames.add(new THREE.BoxGeometry(0.12, 0.13, steps * Math.hypot(rise, run)).rotateX(-dir * slope),
      west + 2.5, (balcony + FLOOR) / 2 + 1.1, z + dir * (3 + steps * run / 2));
    shade.box(4, 0.46, 4.3, west + 4.4, balcony - 0.46, z + dir * (3 + steps * run + 2.15));
  }
  light.box(0.12, 0.15, d - 2.8, west + 5.6, balcony - 0.4, z);
  for (let j = -10; j <= 10; j++) {
    frames.box(0.36, PIER_H - FLOOR, 0.25, west + 11, FLOOR, z + j * 1.75);
  }
  // Two staggered tiers of luminous rods, visible between the piers.
  const pendant = (px, pz) => {
    frames.box(0.055, 4.4, 0.055, px, PIER_H - 4.4, pz);
    frames.add(new THREE.CylinderGeometry(0.84, 0.84, 0.13, 16), px, PIER_H - 4.4, pz);
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * i / 6, h = i % 2 ? 1.55 : 2.3;
      light.box(0.13, h, 0.13, px + Math.cos(a) * 0.68, PIER_H - 4.4 - h, pz + Math.sin(a) * 0.68, a);
    }
  };
  for (let i = -3; i <= 3; i++) {
    pendant(west + 3.6, z + i * d / 7);
    for (const side of [-1, 1]) pendant(x + i * w / 8, z + side * (d / 2 - 2.4));
  }
  group.add(wood.mesh(walnut(), 'Auditorium lining'));
}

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

  foyer(group, facade, shade, x, z, w - 2 * setback, d - 2 * setback);
  // The steps are framed by low returns and thin bronze nosings, so the
  // individual risers remain legible when the whole flight is in sunlight.
  for (const { edge, span, top } of treads) {
    facade.frames.box(0.05, 0.038, 2 * span, edge + 0.02, top - 0.032, z);
  }
  const colliders = [];
  for (const side of [-1, 1]) {
    const pz = z + side * 21.7;
    colliders.push({ minX: x0 - 3.8, maxX: x0, minZ: pz - 0.78, maxZ: pz + 0.78, name: 'wall' });
    shade.box(3.7, FLOOR + 0.38, 1.4, x0 - 1.85, 0, z + side * 21.7);
    caps.box(3.9, 0.16, 1.55, x0 - 1.85, FLOOR + 0.38, z + side * 21.7);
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
  const decks = new Parts();
  decks.box(w - 1.6, 0.1, d - 1.6, x, roof, z);
  decks.box(sw - 1, 0.1, sd - 1, sx, STAGE_TOP, z);
  for (const side of [-1, 1]) {
    stone.box(w + 0.4, 0.58, 0.42, x, roof, z + side * d / 2);
    stone.box(0.42, 0.58, d - 0.42, x + side * w / 2, roof, z);
    trim.box(4.6, 0.9, sd * 0.32, x - w * 0.23, roof + 0.1, z + side * sd * 0.22);
    shade.box(4.9, 0.18, sd * 0.34, x - w * 0.23, roof + 1, z + side * sd * 0.22);
  }
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));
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
  return { group, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: STAGE_TOP, groundAt, reflect, colliders };
}
