import * as THREE from 'three';
import { entryTimber, satinMetal } from '../materials.js';
import { Parts } from './parts.js';

// The five bays facing the fountain. Measure u along the glass and v
// towards the pool, from the same datum as the splayed entry pockets.
export function westPortico({ frames, bands, mullions, light }, west, z, floor, soffit) {
  const brass = new Parts(), wood = new Parts();
  const place = (batch, shape, u, y, v) => batch.add(shape, west - v, floor + y, z + u, -Math.PI / 2);
  const box = (batch, u, y, v, w, h, d) => batch.box(w, h, d, west - v, floor + y, z + u, -Math.PI / 2);

  // Centre each lens and its stepped bezel on a soffit slab,
  // clear of the transverse beams and joints in the concrete.
  const ceiling = soffit.y - floor;
  for (const u of soffit.centres) {
    const disc = (batch, r, h, drop) =>
      place(batch, new THREE.CylinderGeometry(r, r, h, 20), u, ceiling - drop, 2.49);
    disc(frames, 0.216, 0.038, 0.015);
    disc(brass, 0.194, 0.013, 0.039);
    disc(frames, 0.166, 0.009, 0.049);
    disc(light, 0.129, 0.008, 0.056);
  }

  function entry({ mid, bay, jamb, door, back, mouth, head, soffit: hood }) {
    // Return the walnut lining up to the existing strip light. A slim
    // metal fascia folds down over the leading edge of each canopy.
    const underside = hood - 0.18;
    const width = bay - 0.26;
    box(wood, mid, underside - 0.018, 0.077, width, 0.022, 0.97);
    box(wood, mid, underside - 0.018, -1.12, 2 * jamb, 0.022, 1.12);
    box(brass, mid, underside + 0.037, 0.752, width, 0.068, 0.024);
    for (const v of [-0.56, -0.4]) box(brass, mid, underside - 0.04, v, 2 * mouth, 0.045, 0.034);
    for (const side of [-1, 1]) {
      const leaf = mid + side * door / 2;
      const pivot = mid + side * (jamb - 0.092);
      // Paired stile caps and three hinge knuckles on each leaf.
      box(brass, mid + side * 0.048, 0.27, 0.1 - back, 0.026, head - 0.29, 0.02);
      box(frames, pivot, 0.25, -back, 0.065, head - 0.25, 0.122);
      for (const y of [0.36, 1.23, head - 0.35]) {
        place(brass, new THREE.CylinderGeometry(0.026, 0.026, 0.164, 10), pivot, y, 0.091 - back);
      }
      box(brass, leaf, 0.068, 0.077 - back, door - 0.11, 0.157, 0.012);
      box(frames, leaf, head - 0.095, -back, door, 0.095, 0.112);
      box(brass, leaf, head - 0.084, 0.06 - back, door - 0.11, 0.026, 0.016);

      // A tubular pull on two round bosses, with a panic bar inside.
      const grip = mid + side * 0.182;
      for (const y of [0.847, 1.585]) {
        const boss = (r, d) => new THREE.CylinderGeometry(r, r, d, 12).rotateX(Math.PI / 2);
        place(frames, boss(0.061, 0.035), grip, y, -back);
        place(brass, boss(0.026, 0.127), grip, y, 0.078 - back);
      }
      place(brass, new THREE.CylinderGeometry(0.026, 0.026, 0.92, 12), grip, 1.216, 0.137 - back);
      box(frames, leaf, 1.012, -back - 0.084, door - 0.14, 0.091, 0.078);
      for (const end of [-1, 1]) box(frames, leaf + end * (door / 2 - 0.115),
        0.997, -back - 0.061, 0.087, 0.12, 0.13);
    }

    // Stop the ribbed mat short of both splayed lights, level with
    // the threshold plate and inside the recessed pocket.
    const span = 2 * jamb - 0.23, depth = back - 0.2;
    box(mullions, mid, 0, -back + 0.131, 2 * jamb - 0.14, 0.013, 0.158);
    box(brass, mid, 0, -depth / 2, span, 0.008, depth);
    box(frames, mid, 0.006, -depth / 2, span - 0.07, 0.005, depth - 0.072);
    for (let i = 1; i < 24; i++) {
      box(bands, mid, 0.01, -i * depth / 24, span - 0.084, 0.004, 0.026);
    }
    box(brass, mid, 0.01, -depth / 2, 0.021, 0.005, depth - 0.072);
  }

  function counter({ pitch, slot, sill, head, depth, shelf, width }) {
    // Turn a dark skirting around the booth. Two recessed horizontal
    // beds separate the plinth, the punched wall and the head course.
    box(bands, 0, 0, depth + 0.008, width, 0.142, 0.026);
    for (const side of [-1, 1]) {
      box(bands, side * (width / 2 + 0.008), 0, depth / 2, 0.026, 0.142, depth);
    }
    for (const y of [sill - 0.151, head + 0.089]) {
      box(bands, 0, y, depth, width, 0.012, 0.014);
      for (const side of [-1, 1]) box(bands, side * width / 2, y, depth / 2, 0.014, 0.012, depth);
    }
    box(frames, 0, sill - 0.138, 2.004, shelf - 0.08, 0.035, 0.345);
    box(brass, 0, sill - 0.095, 2.221, shelf - 0.04, 0.028, 0.012);
    for (const u of [-pitch, 0, pitch]) {
      // Deep brass-lined jambs and a hood around the existing lens.
      for (const side of [-1, 1]) {
        box(brass, u + side * (slot / 2 - 0.032), sill + 0.016, 1.469, 0.044, head - sill - 0.027, 0.028);
      }
      box(frames, u, head - 0.078, 1.656, slot, 0.08, 0.05);
      box(brass, u, head - 0.08, 1.69, slot, 0.026, 0.023);
      // A dark pass tray set into a narrow folded metal surround.
      const tray = sill + 0.015;
      box(brass, u, tray, 1.728, slot - 0.15, 0.012, 0.594);
      box(frames, u, tray + 0.009, 1.687, slot - 0.213, 0.008, 0.492);
      for (const side of [-1, 1]) {
        box(brass, u + side * (slot / 2 - 0.087), tray + 0.01, 1.72, 0.024, 0.025, 0.568);
      }
      // Round speak-through grille on the pane. Shorten each louvre
      // to the chord of the opening, leaving the rim intact.
      const grille = sill + 0.62;
      const disc = (batch, r, v) => place(batch,
        new THREE.CylinderGeometry(r, r, 0.02, 24).rotateX(Math.PI / 2), u, grille, v);
      disc(brass, 0.113, 1.428);
      disc(frames, 0.095, 1.444);
      for (let j = -4; j <= 4; j++) {
        const dy = j * 0.018;
        box(brass, u, grille + dy - 0.003, 1.456, 2 * Math.sqrt(0.086 ** 2 - dy ** 2), 0.006, 0.009);
      }
    }
  }

  function build(group) {
    group.add(brass.mesh(satinMetal(), 'Hall entrance fittings'), wood.mesh(entryTimber(), 'Portico soffit lining'));
  }
  return { entry, counter, build };
}
