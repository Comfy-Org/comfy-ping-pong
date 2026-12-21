import * as THREE from 'three';
import { concreteDeep, galleryMetal, satinMetal, bowlLining, entryTimber, entranceGlass } from '../materials.js';
import { Flat } from '../geometry.js';
import { addEntrance } from './ArenaEntrance.js';
import { Facade } from './Facade.js';
import { Parts } from './parts.js';

// The entrance level stays within the mapped drum. Only the high
// spandrel and its sun fins project above the public walk.
const GALLERY = 3.96;
const PANES = 8; // panes between successive forks

export function buildGallery(group, cx, cz, radius, height, bays, bearing) {
  const facade = new Facade();
  const { frames, bands: reveals, light, glass: panes } = facade;
  const decks = new Parts(), lining = new Parts(), metal = new Parts(), canopy = new Parts();
  const fins = new Parts(), doors = new Parts(), apron = new Flat(), joints = new Flat();
  const step = Math.PI * 2 / bays;
  const arc = step / PANES;
  const at = (angle, depth, y) => [cx + Math.cos(angle) * (radius - depth), y, cz + Math.sin(angle) * (radius - depth)];
  const box = (parts, angle, depth, y, w, h, d) =>
    parts.box(w, h, d, ...at(angle, depth, y), Math.PI / 2 - angle);
  const course = (parts, depth, y, h, open = false) => {
    const r = radius - depth;
    const geo = new THREE.CylinderGeometry(r, r, h, bays * PANES, 1, open);
    parts.add(geo, cx, y + h / 2, cz);
  };

  // Flat sheets meet on chords, so each catches a different slice of
  // the plaza reflection. Shade the heads under the projecting slabs.
  function pane(angle, depth, bottom, top, tint) {
    const r = radius - depth;
    const sheet = new THREE.PlaneGeometry(2 * r * Math.sin(arc / 2), top - bottom, 1, 4);
    const colors = [];
    for (const level of [0.14, 0.83, 1, 0.62, 0.28]) {
      const v = tint * level;
      colors.push(v, v, v, v, v, v);
    }
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const inset = radius - r * Math.cos(arc / 2);
    panes.add(sheet, ...at(angle, inset, (top + bottom) / 2), Math.PI / 2 - angle);
  }

  course(lining, 9.5, 0, height, true);
  // An annular edge beam spans the stairwells. The concrete floor
  // returns to the glazing only between the stair flights.
  course(decks, 4.58, GALLERY - 0.52, 0.52);
  const section = [[1.67, 0], [1.67, -0.5], [-0.04, -0.5], [-0.04, 0], [1.67, 0]];
  const beam = section.map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  reveals.add(new THREE.LatheGeometry(beam, bays * PANES), cx, 0, cz);
  // A shallow return under the roof beam shades the upper row.
  // The head, intermediate rail and gallery fascia have different
  // depths. Keep the big dark panes continuous between the rails.
  const transom = GALLERY + 0.54 * (height - GALLERY);
  const profile = (parts, section) => {
    const outline = section.map(([depth, y]) => new THREE.Vector2(radius - depth, y));
    parts.add(new THREE.LatheGeometry(outline, bays * PANES), cx, 0, cz);
  };
  profile(fins, [[0.32, height - 0.28], [-0.22, height - 0.42],
    [-0.35, height - 0.27], [-0.35, height], [0.32, height]]);
  profile(fins, [[0.32, transom - 0.06], [-0.17, transom - 0.06],
    [-0.17, transom + 0.06], [0.32, transom + 0.06]]);
  course(frames, -0.174, transom + 0.02, 0.03, true);
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 8.9, height - 1.68, 0.11, true);

  const floor = [[4.61, -0.52], [1.66, -0.52], [1.66, 0], [4.61, 0]]
    .map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  for (let i = 0; i < bays; i++) {
    const axis = i * step, turn = Math.PI / 2 - axis;
    const entry = i % 6 === 4;
    const start = axis - step / 2;
    // The outer fins project clear of the wall. Their feet
    // divide the folded spandrel into panels above the recessed lobby.
    for (let j = 0; j < PANES; j++) {
      const a = start + j * arc;
      const mid = a + arc / 2;
      const tint = 0.95 + 0.12 * Math.cos(13 * i + 5 * j);
      // Two panes per vertical strip return into the aluminium stiles.
      // Interrupt the reflected skyline at the recessed transom.
      pane(mid, 0.08, GALLERY, transom, tint * 0.74);
      pane(mid, 0.19, transom, height - 0.26, tint * 0.59);
      box(fins, a, 0.08, GALLERY, 0.089, height - GALLERY, 0.38);
      if (j % 2 === 0) {
        const [x, , z] = at(a, 0, 0);
        // Broad at the anchors, narrow at the leading edge. These
        // stand clear of the glass above the gallery floor.
        fins.pier(x, z, Math.PI / 2 - a, [
          [GALLERY - 0.58, 0.19, 0.3, 0, 0.31],
          [GALLERY, 0.16, 0.68, 0, 0.26],
          [transom, 0.095, 0.57, 0, 0.22],
          [height - 0.27, 0.15, 0.69, 0, 0.28],
        ]);
        box(frames, a, -0.51, transom - 0.14, 0.11, 0.28, 0.036);
      }
      box(frames, a, 1.18, GALLERY, 0.075, 1.07, 0.075);
      if (!entry || j === 0) box(fins, a, 0.23, 0, 0.11, GALLERY - 0.43, 0.39);
      if (!entry) {
        pane(mid, 0.38, 0.16, GALLERY - 0.5, tint * 0.68);
        const width = 2 * (radius + 0.39) * Math.tan(arc / 2);
        const [x, , z] = at(mid, 0, 0);
        const w = width - 0.034;
        frames.pier(x, z, Math.PI / 2 - mid, [
          [GALLERY - 0.57, w, 0.49, 0, -0.17],
          [GALLERY - 0.49, w, 0.8, 0, -0.016],
          [GALLERY - 0.07, w, 0.46, 0, 0.16],
          [GALLERY, w, 0.32, 0, 0.08],
        ]);
        box(metal, mid, -0.28, GALLERY - 0.08, w, 0.042, 0.24);
        box(metal, mid, -0.29, GALLERY - 0.49, w, 0.03, 0.21);
        box(reveals, a, -0.365, GALLERY - 0.61, 0.136, 0.66, 0.17);
      }
    }

    // Deep concrete frames, the wood-lined bowl and ceiling coffers are
    // seen in parallax behind the thinner metalwork of the curtain wall.
    const [px, , pz] = at(start, 4.65, 0);
    decks.pier(px, pz, Math.PI / 2 - start, [
      [0, 0.76, 1], [GALLERY, 0.76, 1], [height - 2.4, 0.87, 1.4, 0, 1.2],
      [height, 1.48, 3.25, 0, 1.68],
    ]);
    for (const side of [-1, 1]) {
      const a = axis + side * step / 4;
      box(decks, a, 4.8, height - 0.95, 0.36, 0.95, 9.5);
      box(light, a, 3.62, height - 1, 0.12, 0.065, 4.2);
      box(reveals, a, 9.18, GALLERY, 3.16, 3.14, 0.45);
      box(metal, a, 8.9, GALLERY + 3.14, 3.3, 0.14, 0.6);
      // The inner vestibule sits behind the doors. Dark bronze portals
      // break up the lining and a continuous light washes the lintels.
      box(reveals, a, 9.12, 0.12, 3.52, 2.94, 0.52);
      box(frames, a, 8.81, 0.12, 0.14, 2.94, 0.16);
      box(light, a, 8.84, 3.06, 3.57, 0.085, 0.21);
      if (entry) {
        box(light, a, 4.2, GALLERY - 0.61, 3.6, 0.1, 0.44);
        box(light, a, 8.8, GALLERY + 3.07, 3.07, 0.069, 0.18);
      }
    }

    // Flights up to the gallery on both sides of each bank of doors.
    if (i % 6 === 3 || i % 6 === 5) {
      const dir = i % 6 === 3 ? -1 : 1;
      const count = 23, riser = GALLERY / count, run = 0.35;
      const [x, , z] = at(axis, 3.2, 0);
      for (let t = 0; t < count; t++) {
        const u = dir * (t - (count - 1) / 2) * run;
        const y = (t + 1) * riser;
        const sx = x + u * Math.cos(turn), sz = z - u * Math.sin(turn);
        decks.box(run, 0.32, 2.45, sx, y - 0.32, sz, turn);
        if (t % 2 === 0) frames.box(0.07, 1.05, 0.07, sx + 1.2 * Math.sin(turn), y, sz + 1.2 * Math.cos(turn), turn);
      }
      const slope = Math.atan2(dir * riser, run);
      const rail = new THREE.BoxGeometry(count * Math.hypot(run, riser), 0.105, 0.1).rotateZ(slope);
      metal.add(rail, ...at(axis, 2, GALLERY / 2 + 1.12), turn);
      const gap = Math.atan((count * run / 2) / (radius - 4.58));
      for (const from of [turn - step / 2, turn + gap]) {
        decks.add(new THREE.LatheGeometry(floor, 3, from, step / 2 - gap), cx, 0, cz);
      }
    } else {
      decks.add(new THREE.LatheGeometry(floor, PANES, turn - step / 2, step), cx, 0, cz);
    }

    if (!entry) {
      const sill = new THREE.CylinderGeometry(radius - 0.04, radius - 0.04, 0.18, PANES, 1, true, turn - step / 2, step);
      reveals.add(sill, cx, 0.09, cz);
      continue;
    }
    addEntrance({ facade, decks, metal, canopy, doors, apron, joints }, cx, cz, radius, turn, step, height);
  }

  const glass = doors.mesh(entranceGlass(), 'Arena vestibule glass');
  glass.castShadow = false;
  group.add(glass, decks.mesh(concreteDeep(), 'Concourse frames and stairs'), lining.mesh(bowlLining(), 'Bowl lining'),
    fins.mesh(galleryMetal(), 'Gallery fins and spandrels'),
    canopy.mesh(entryTimber(), 'Canopy soffits'),
    metal.mesh(satinMetal(), 'Gallery rails and door fittings'));
  const gallery = facade.build(group, false, { ...bearing, cx, cz });
  const reflect = (envMap) => {
    gallery(envMap);
    glass.material = entranceGlass(envMap);
  };
  return { reflect, apron, joints };
}
