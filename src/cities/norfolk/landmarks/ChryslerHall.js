import * as THREE from 'three';
import { concrete, concreteDeep, coping, travertine, granite, lettering, walnut, roofDeck } from '../materials.js';
import { Parts } from './parts.js';
import { STREET } from './Podium.js';
import { hallRailings, RAIL_SILL } from '../props/ChryslerRailings.js';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { Facade } from './Facade.js';

const PIER_H = 17;
const STAGE_TOP = 26;
const STEPS = 7, RISE = 0.15, TREAD = 0.54;
const FLOOR = STEPS * RISE;
const GALLERY = FLOOR + 4.9;

/** A warm auditorium core, a wraparound gallery and twin flights in
 * the deep west lobby. All dimensions start at the inside of the glass. */
function foyer(group, facade, shade, x, z, w, d) {
  const wood = new Parts();
  const { frames, light } = facade;
  const west = x - w / 2;
  const balcony = GALLERY;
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

// Saint Pauls faces the travertine screen and the lower-level Little
// Hall entrance. Keep the bronze doors and ticket windows behind the
// established edge of the podium. Only the overhead hood projects.
function eastFront(panels, facade, shade, trim, caps, edge, wall, z, depth, bay) {
  const rows = 6, columns = 18;
  const h = (PIER_H - FLOOR) / rows, pitch = depth / columns;
  shade.box(0.52, PIER_H - FLOOR, depth, wall, FLOOR, z);
  for (let i = 0; i < columns; i++) {
    const t = z + (i + 0.5 - columns / 2) * pitch;
    for (let j = 0; j < rows; j++) {
      panels.box(0.12, h - 0.037, pitch - 0.042, wall + 0.295, FLOOR + j * h, t);
    }
  }
  const width = 3 * bay, side = (depth - width) / 2;
  for (const dir of [-1, 1]) {
    const t = z + dir * (width + side) / 2;
    panels.box(0.44, FLOOR - STREET, side, edge - 0.2, STREET, t);
    caps.box(0.55, 0.22, side, edge - 0.17, FLOOR, t);
    for (let i = 1; i < 8; i++) {
      shade.box(0.09, 2.31, 0.055, edge, STREET + 0.24, t + side * (i / 8 - 0.5));
    }
  }
  const { frames, glass, light } = facade;
  const band = (parts, u, w, base, h, x, d) => parts.box(d, h, w, edge + x, STREET + base, z + u);
  band(shade, 0, width, 0, 2.7, -0.97, 0.32);
  band(trim, 0, width, 0, 0.08, -0.35, 0.85);
  for (const dir of [-1, 1]) {
    band(panels, dir * (width / 2 - 0.34), 0.68, 0, 2.72, -0.43, 1);
    band(panels, dir * bay, bay - 0.78, 0, 2.7, -0.41, 0.83);
    for (const offset of [-1.38, 0, 1.38]) {
      const u = dir * bay + offset;
      band(frames, u, 1.23, 0.97, 1.48, 0.045, 0.092);
      glass.add(new THREE.PlaneGeometry(1.09, 1.31), edge + 0.1, STREET + 1.71, z + u, Math.PI / 2);
    }
    band(caps, dir * bay, 4.56, 0.93, 0.14, 0.09, 0.26);
  }
  for (let j = -2; j < 2; j++) {
    const u = (j + 0.5) * 1.38;
    band(frames, u, 1.38, 0.07, 2.57, -0.51, 0.21);
    glass.add(new THREE.PlaneGeometry(1.27, 2.14), edge - 0.39, STREET + 1.36, z + u, Math.PI / 2);
    band(light, u + (j % 2 ? -0.53 : 0.53), 0.036, 0.91, 0.72, -0.31, 0.11);
  }
  band(trim, 0, width + 0.64, 2.7, 0.34, 0.48, 2.36);
  band(caps, 0, width + 0.83, 3.04, 0.16, 0.48, 2.51);
  band(light, 0, width - 0.26, 2.67, 0.045, 1.41, 0.14);
}

/** A continuous arcade on the mapped rectangle. Its west front faces the pool. */
export function buildChryslerHall(footprint, shadows, benches) {
  const xs = footprint.map((p) => p[0]);
  const zs = footprint.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const w = x1 - x0, d = z1 - z0;
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  const group = new THREE.Group();
  group.name = 'Chrysler Hall';
  const stone = new Parts(), piers = new Parts(), trim = new Parts(), shade = new Parts();
  const facade = new Facade(), caps = new Parts();

  // Recess the centre of the street wall for the lower lobby.
  const inset = 2.6, setback = 5.3;
  const entryWidth = (d - 2 * inset) * 3 / 7;
  shade.box(w - 1, FLOOR - STREET, d, x - 0.5, STREET, z);
  for (const dir of [-1, 1]) {
    shade.box(1, FLOOR - STREET, (d - entryWidth) / 2, x1 - 0.5, STREET, z + dir * (d + entryWidth) / 4);
  }
  shadows.pad(x, STREET, z, w, d, 0, 4);
  shadows.pad(x, 0, z, w, d, 0, 5);
  shadows.pad(x, FLOOR, z, w - 10.6, d - 10.6, 0, 6.2, 0.72);
  // Stepped podium with returns on both ends of the flight. The same
  // treads drive the character's foot placement, including at the corners.
  const treads = [];
  for (let i = 0; i < STEPS; i++) {
    const run = (STEPS - i) * TREAD, span = 17 + run;
    shadows.pad(x0 - run, i * RISE, z, 0.04, span * 2, 0, 0.45);
    stone.box(run, RISE, span * 2, x0 - run / 2, i * RISE, z);
    treads.push({ edge: x0 - run, span, top: (i + 1) * RISE });
  }
  const groundAt = (px, pz) => {
    if (px > x0 + 1 || px < treads[0].edge) return 0;
    const dz = Math.abs(pz - z);
    for (let i = STEPS - 1; i >= 0; i--) if (px >= treads[i].edge && dz <= treads[i].span) return treads[i].top;
    return 0;
  };

  // Seven bays across the west elevation. The diamond section is widest
  // at the dress circle and narrows towards both ends of the column.
  const row = (ax, az, bx, bz, count) => {
    for (let i = 0; i < count; i++) {
      const px = ax + (bx - ax) * i / count, pz = az + (bz - az) * i / count;
      shadows.pad(px, FLOOR, pz, 0.63, 0.63, Math.PI / 4, 1.35);
      piers.pier(px, pz, Math.PI / 4, [
        [FLOOR, 0.61, 0.61], [GALLERY, 1.38, 1.38], [PIER_H - 0.35, 0.81, 0.81], [PIER_H, 0.85, 0.85],
      ]);
      const ox = (bz - az) / Math.hypot(bx - ax, bz - az);
      const oz = (ax - bx) / Math.hypot(bx - ax, bz - az);
      // Vertical joints and paired floodlights above the fascia.
      stone.box(0.76, 2.61, 0.76, px + ox * inset, PIER_H, pz + oz * inset);
      for (const side of [-1, 1]) {
        const fx = px + ox * inset + side * oz * 0.4, fz = pz + oz * inset - side * ox * 0.4;
        trim.box(0.12, 2.26, 0.12, fx + ox * 0.18, PIER_H + 0.26, fz + oz * 0.18);
      }
      trim.box(0.46, 0.36, 0.46, px + ox * (inset + 0.46), PIER_H + 2.36, pz + oz * (inset + 0.46));
      trim.box(0.64, 0.35, 0.64, px + ox * inset, PIER_H + 2.61, pz + oz * inset);
    }
  };
  const [a, b, c, e] = [x0 + inset, x1 - inset, z0 + inset, z1 - inset];
  row(a, c, b, c, 9);
  row(b, c, b, e, 7);
  row(b, e, a, e, 9);
  row(a, e, a, c, 7);

  // Travertine at the corners and across the back frames the three glass
  // elevations. The central west bay has a ticket booth under the balcony.
  const panels = new Parts(), signs = new Parts();
  const west = x0 + setback, height = PIER_H - FLOOR;
  const span = (e - c) * 5 / 7;
  const endWidth = (d - 2 * setback - span) / 2;
  const sideSpan = (b - a) * 7 / 9;
  const cheek = (w - 2 * setback - sideSpan) / 2;
  eastFront(panels, facade, shade, trim, caps, x1, x1 - setback, z, d - 2 * setback, entryWidth / 3);
  facade.run(west, FLOOR, z, -Math.PI / 2, span, height, 5, (i) => i !== 2);
  for (const side of [-1, 1]) {
    panels.box(0.68, height, endWidth, west, FLOOR, z + side * (span + endWidth) / 2);
    const pz = z + side * (d / 2 - setback);
    for (const dir of [-1, 1]) panels.box(cheek, height, 0.68, x + dir * (sideSpan + cheek) / 2, FLOOR, pz);
    facade.run(x, FLOOR, pz, side < 0 ? Math.PI : 0, sideSpan, height, 7, (i) => Math.abs(i - 3) === 1);
  }
  panels.box(1.7, GALLERY - FLOOR, span / 5, west - 0.81, FLOOR, z);
  for (const u of [-2, 0, 2]) {
    trim.box(0.11, 1.92, 1.08, west - 1.7, FLOOR + 1, z + u);
    stone.box(0.35, 0.14, 1.32, west - 1.8, FLOOR + 0.95, z + u);
  }
  for (const side of [-1, 1]) {
    signs.add(new THREE.PlaneGeometry(4.05, 0.58), west - 1.62, FLOOR + 3.76, z + side * span / 5, -Math.PI / 2);
    trim.box(0.18, 0.69, 4.4, west - 1.5, FLOOR + 3.41, z + side * span / 5);
  }
  group.add(signs.mesh(lettering('Chrysler Hall'), 'Chrysler Hall entrances'));

  const rail = x0 + 1.7;
  panels.box(west - rail + 0.3, 0.92, span, (west + rail) / 2, GALLERY - 0.92, z);
  // A second ticket counter faces the long Charlotte Street colonnade.
  const south = z1 - setback;
  panels.box(sideSpan / 7, GALLERY - FLOOR, 1.65, x, FLOOR, south + 0.78);
  for (const offset of [-2, 0, 2]) {
    trim.box(1.08, 1.92, 0.14, x + offset, FLOOR + 1, south + 1.64);
    stone.box(1.32, 0.14, 0.4, x + offset, FLOOR + 0.95, south + 1.72);
  }
  group.add(panels.mesh(travertine(), 'Travertine screens and dress circle'));
  foyer(group, facade, shade, x, z, w - 2 * setback, d - 2 * setback);
  // The steps are framed by low returns and thin bronze nosings, so the
  // individual risers remain legible when the whole flight is in sunlight.
  for (const { edge, span, top } of treads) {
    facade.frames.box(0.05, 0.038, 2 * span, edge + 0.02, top - 0.032, z);
  }
  const colliders = [];
  const returnOffset = 21.7, wallOffset = returnOffset - BENCH_DEPTH / 2;
  for (const side of [-1, 1]) {
    const pz = z + side * returnOffset;
    colliders.push({ minX: x0 - 3.8, maxX: x0, minZ: pz - 0.78, maxZ: pz + 0.78, name: 'wall' });
    // Recess a seat into the outside of each return. Keep the face
    // against the steps and the walking limit exactly where they were.
    const wallZ = z + side * wallOffset;
    shadows.pad(x0 - 1.85, 0, wallZ, 3.7, 1.4 - BENCH_DEPTH, 0, 0.56, 0.52);
    shade.box(3.7, RAIL_SILL - 0.12, 1.4 - BENCH_DEPTH, x0 - 1.85, 0, wallZ);
    caps.box(3.9, 0.12, 1.55 - BENCH_DEPTH, x0 - 1.85, RAIL_SILL - 0.12, wallZ);
    benches.push([x0 - 1.9, pz + side * 0.78, side]);
  }

  group.add(hallRailings(facade, shadows, {
    x0, x1, z0, z1, inset, floor: FLOOR, gallery: GALLERY, rail, span, west,
  }, {
    offset: wallOffset, first: treads[0].edge, last: treads.at(-1).edge, slope: RISE / TREAD,
  }));

  // Low continuous fascia, with a curved auditorium roof stepping up
  // to the rectangular stage house at the back.
  const roof = PIER_H + 2.55;
  shade.box(w, 0.37, d, x, PIER_H, z);
  // A recessed soffit and stepped limestone drip edge line the arcade.
  trim.box(w - 0.36, 0.24, d - 0.36, x, PIER_H - 0.19, z);
  caps.box(w + 0.64, 0.22, d + 0.64, x, PIER_H + 0.13, z);
  stone.box(w + 0.32, 2, d + 0.32, x, PIER_H + 0.37, z);
  trim.box(w + 0.48, 0.18, d + 0.48, x, roof - 0.18, z);
  const decks = new Parts().box(w - 1.2, 0.08, d - 1.2, x, roof, z);
  const sx = x + w * 0.29, sw = w * 0.29, sd = d * 0.65;
  const drum = (h, eaves = 0) => new THREE.CylinderGeometry(1, 1, h, 96).scale(w * 0.35 + eaves, 1, d * 0.36 + eaves);
  shade.add(drum(4.1), x - 5, roof + 2.05, z);
  trim.add(drum(0.28, 0.4), x - 5, roof + 4.15, z);
  decks.add(drum(0.11, 0.26), x - 5, roof + 4.34, z);
  for (let i = 0; i < 40; i++) {
    const a = Math.PI * i / 20;
    stone.box(0.13, 4.05, 0.21, x - 5 + w * 0.35 * Math.sin(a), roof + 0.06, z + d * 0.36 * Math.cos(a), a);
  }
  stone.box(sw, STAGE_TOP - roof, sd, sx, roof, z);
  // Recessed joints break the fly tower into bays above the colonnade.
  const back = sx + sw / 2;
  for (let i = -3; i <= 3; i++) {
    const pz = z + i * sd / 7;
    shade.box(0.16, STAGE_TOP - roof - 0.37, sd / 7 - 0.18, back, roof, pz);
    stone.box(0.34, STAGE_TOP - roof, 0.25, back, roof, pz - sd / 14);
  }
  trim.box(sw + 0.32, 0.32, sd + 0.32, sx, STAGE_TOP - 0.32, z);
  caps.box(sw + 0.66, 0.18, sd + 0.66, sx, STAGE_TOP, z);
  decks.box(sw + 0.46, 0.22, sd + 0.46, sx, STAGE_TOP, z);
  for (let i = -2; i <= 2; i++) {
    trim.box(4.7, 0.95, 4.2, sx, STAGE_TOP + 0.22, z + i * 6);
    shade.box(5, 0.15, 4.5, sx, STAGE_TOP + 1.17, z + i * 6);
  }
  group.add(decks.mesh(roofDeck(), 'Chrysler roof decks'));

  const reflect = facade.build(group, true);
  group.add(stone.mesh(concrete(), 'Fascia, fins and steps'), piers.mesh(concrete(), 'Chrysler Hall piers'),
    shade.mesh(concreteDeep(), 'Podium and stage house'), trim.mesh(granite(), 'Recessed courses'), caps.mesh(coping(), 'Roof coping'));
  return { group, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: STAGE_TOP, groundAt, reflect, colliders };
}
