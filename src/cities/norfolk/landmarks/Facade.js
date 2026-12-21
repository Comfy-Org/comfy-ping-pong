import * as THREE from 'three';
import { bronze, foyerLight, entranceGlass, glazing, granite } from '../materials.js';
import { Parts } from './parts.js';

/** Shared curtain wall batches. Chrysler Hall uses straight runs facing
 * local +Z. The arena builds the same layers around a circular gallery. */
export class Facade {
  frames = new Parts();
  glass = new Parts();
  doors = new Parts();
  bands = new Parts();
  light = new Parts();

  // Chrysler Hall's tall panes start at the gallery beam. The street
  // doors use clear glass and sit behind the fixed side lights.
  run(x, base, z, turn, width, height, bays, gallery, opening) {
    const bay = width / bays, pane = bay / 3;
    const c = Math.cos(turn), s = Math.sin(turn);
    const box = (parts, u, y, offset, w, h, d) =>
      parts.box(w, h, d, x + u * c + offset * s, base + y, z - u * s + offset * c, turn);
    const clear = (u, offset, w, h) => this.doors.add(new THREE.PlaneGeometry(w, h),
      x + u * c + offset * s, base + h / 2, z - u * s + offset * c, turn);
    const upper = height - gallery;
    box(this.bands, 0, gallery - 0.35, 0, width, 0.36, 0.58);
    box(this.bands, 0, height - 0.46, 0, width, 0.46, 0.52);
    for (const t of [0.23, 0.573, 0.876]) {
      box(this.bands, 0, gallery + t * upper, 0.034, width, 0.093, 0.19);
    }
    for (let i = 0; i <= bays; i++) {
      const left = -width / 2 + i * bay, mid = left + bay / 2;
      box(this.bands, left, 0, 0.1, 0.18, height, 0.42);
      if (i === bays) break;
      for (let j = 0; j < 3; j++) {
        // Align the tint changes with the bronze glazing bars. A small
        // rebate at each structural pier breaks the reflected skyline.
        const u = left + j * pane, depth = j === 1 ? 0 : -0.068;
        const plate = new THREE.PlaneGeometry(pane, upper);
        const uv = plate.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setX(k, (3 * i + j + uv.getX(k)) / 8);
        this.glass.add(plate, x + (u + pane / 2) * c + depth * s, base + gallery + upper / 2,
          z - (u + pane / 2) * s + depth * c, turn);
        if (j) box(this.bands, u, gallery, 0.035, 0.105, upper, 0.29);
      }
      const entry = opening(i);
      // The box office occupies the central opening on two fronts.
      if (entry === 'counter') continue;
      if (entry === 'window') {
        clear(mid, 0, bay, gallery);
        box(this.bands, mid, 0, 0, bay, 0.31, 0.24);
        for (const side of [-1, 1]) box(this.bands, mid + side * pane / 2, 0, 0, 0.1, gallery, 0.22);
        continue;
      }
      const door = 1.36, sideWidth = bay / 2 - door;
      // Close the space between the recessed doorway and the gallery
      // with a dark transom, set back behind the projecting door head.
      const transom = gallery - 0.35 - 3.54;
      this.doors.add(new THREE.PlaneGeometry(bay, transom), x + mid * c - 0.4 * s,
        base + 3.54 + transom / 2, z - mid * s - 0.4 * c, turn);
      box(this.bands, mid, 3.15, -0.14, bay, 0.39, 1.98);
      box(this.light, mid, 3.14, 0.48, bay - 0.46, 0.045, 0.09);
      for (const side of [-1, 1]) {
        const leaf = mid + side * door / 2;
        clear(mid + side * (door + sideWidth / 2), 0, sideWidth, 3.16);
        clear(leaf, -0.88, door, 3.16);
        box(this.bands, mid + side * door, 0, -0.4, 0.23, 3.16, 1.1);
        box(this.frames, leaf, 0.04, -0.88, door, 0.22, 0.15);
        box(this.frames, leaf, 2.55, -0.88, door, 0.14, 0.15);
        box(this.frames, mid + side * 0.17, 0.84, -0.76, 0.055, 0.88, 0.12);
      }
      box(this.frames, mid, 0, -0.88, 0.115, 3.16, 0.19);
    }
  }

  build(group, hall, bearing) {
    const glass = this.glass.mesh(glazing(hall), 'Foyer glazing');
    glass.castShadow = false;
    group.add(glass, this.frames.mesh(bronze(), 'Window frames'), this.bands.mesh(granite(), 'Gallery and door hoods'), this.light.mesh(foyerLight(), 'Entry lights'));
    const doors = this.doors.empty ? null : this.doors.mesh(entranceGlass(), 'Recessed lobby glazing');
    if (doors) {
      doors.castShadow = false;
      group.add(doors);
    }
    return (envMap) => {
      glass.material = glazing(hall, envMap, bearing);
      if (doors) doors.material = entranceGlass(envMap);
    };
  }
}
